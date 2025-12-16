"""
Document management API endpoints
"""
from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel
from typing import List, Optional
import os
import uuid

from app.services.document_service import document_service
from app.services.vector_service import vector_service
from app.config import settings
from app.database import prisma
import logging

logger = logging.getLogger(__name__)

router = APIRouter()


class DocumentResponse(BaseModel):
    id: str
    filename: str
    fileType: str
    status: str
    uploadedAt: str


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(file: UploadFile = File(...)):
    """Upload and process a document"""
    try:
        # Validate file size
        file_size = 0
        file_content = await file.read()
        file_size = len(file_content)
        
        max_size = settings.MAX_FILE_SIZE_MB * 1024 * 1024
        if file_size > max_size:
            raise HTTPException(
                status_code=400,
                detail=f"File size exceeds maximum of {settings.MAX_FILE_SIZE_MB}MB"
            )
        
        # Validate file type
        allowed_extensions = ['.pdf', '.txt', '.docx', '.doc']
        file_ext = os.path.splitext(file.filename)[1].lower()
        if file_ext not in allowed_extensions:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type. Allowed: {', '.join(allowed_extensions)}"
            )
        
        # Save file
        file_id = str(uuid.uuid4())
        filepath = os.path.join(settings.UPLOAD_DIR, f"{file_id}{file_ext}")
        
        with open(filepath, 'wb') as f:
            f.write(file_content)
        
        # Process document (async, can be done in background)
        document_id = await document_service.process_document(filepath, file.filename)
        
        # Get document record
        document = await prisma.document.find_unique(where={"id": document_id})
        
        return DocumentResponse(
            id=document.id,
            filename=document.filename,
            fileType=document.fileType,
            status=document.status,
            uploadedAt=document.uploadedAt.isoformat()
        )
    
    except HTTPException:
        raise
    except ValueError as e:
        # Validation errors from document processing (e.g., empty content)
        logger.error(f"Document validation error: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error uploading document: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/", response_model=List[DocumentResponse])
async def list_documents(skip: int = 0, limit: int = 20):
    """List all documents"""
    try:
        documents = await prisma.document.find_many(
            skip=skip,
            take=limit,
            order={"uploadedAt": "desc"}
        )
        
        return [
            DocumentResponse(
                id=doc.id,
                filename=doc.filename,
                fileType=doc.fileType,
                status=doc.status,
                uploadedAt=doc.uploadedAt.isoformat()
            )
            for doc in documents
        ]
    except Exception as e:
        logger.error(f"Error listing documents: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(document_id: str):
    """Get a specific document"""
    try:
        document = await prisma.document.find_unique(
            where={"id": document_id},
            include={"chunks": True}
        )
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        return DocumentResponse(
            id=document.id,
            filename=document.filename,
            fileType=document.fileType,
            status=document.status,
            uploadedAt=document.uploadedAt.isoformat()
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting document: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{document_id}")
async def delete_document(document_id: str):
    """Delete a document and its chunks"""
    try:
        document = await prisma.document.find_unique(
            where={"id": document_id},
            include={"chunks": True}
        )
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Delete from vector database
        chunk_ids = [chunk.id for chunk in document.chunks]
        if chunk_ids:
            await vector_service.delete_vectors(chunk_ids)
        
        # Delete file
        if os.path.exists(document.filepath):
            os.remove(document.filepath)
        
        # Delete from database (cascade will delete chunks)
        await prisma.document.delete(where={"id": document_id})
        
        return {"message": "Document deleted successfully"}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting document: {e}")
        raise HTTPException(status_code=500, detail=str(e))

