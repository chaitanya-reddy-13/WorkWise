"""
Document processing service for PDF, text, and docx files
"""
import os
import PyPDF2
from docx import Document as DocxDocument
from app.config import settings
# Use local embeddings (no Gemini quota) for document ingestion
from app.services.embedding_service_local import local_embedding_service as embedding_service
from app.services.vector_service import vector_service
from app.database import prisma
import logging
from typing import List, Dict
import uuid

logger = logging.getLogger(__name__)


class DocumentService:
    """Service for processing and ingesting documents"""
    
    def __init__(self):
        self.chunk_size = settings.CHUNK_SIZE
        self.chunk_overlap = settings.CHUNK_OVERLAP
    
    async def process_document(self, filepath: str, filename: str) -> str:
        """
        Process a document: extract text, chunk, embed, and store
        
        Returns:
            Document ID
        """
        try:
            # Determine file type
            file_ext = os.path.splitext(filename)[1].lower()
            
            # Extract text
            if file_ext == '.pdf':
                text = self._extract_pdf_text(filepath)
            elif file_ext == '.txt':
                text = self._extract_text_file(filepath)
            elif file_ext in ['.docx', '.doc']:
                text = self._extract_docx_text(filepath)
            else:
                raise ValueError(f"Unsupported file type: {file_ext}")

            # Basic validation: ensure we actually have text
            if not text or not text.strip():
                raise ValueError("Document contains no extractable text. Please upload a file with readable text content.")
            
            # Create document record
            file_size = os.path.getsize(filepath)
            document = await prisma.document.create(
                data={
                    "filename": filename,
                    "filepath": filepath,
                    "fileType": file_ext[1:],  # Remove dot
                    "fileSize": file_size,
                    "status": "processing"
                }
            )
            
            # Chunk text
            chunks = self._chunk_text(text)
            # Filter out any empty chunks to avoid embedding errors
            chunks = [c for c in chunks if c and c.strip()]
            if not chunks:
                raise ValueError("No non-empty text chunks were found in the document.")
            
            # Generate embeddings and store
            vectors_to_upsert = []
            for i, chunk in enumerate(chunks):
                # Generate embedding
                embedding = await embedding_service.generate_embedding(chunk)
                
                # Create chunk record
                chunk_record = await prisma.documentchunk.create(
                    data={
                        "documentId": document.id,
                        "content": chunk,
                        "chunkIndex": i,
                        "embedding": str(embedding)  # Store as JSON string
                    }
                )
                
                # Prepare vector for Pinecone
                vectors_to_upsert.append({
                    "id": chunk_record.id,
                    "values": embedding,
                    "metadata": {
                        "documentId": document.id,
                        "chunkIndex": i,
                        "filename": filename,
                        "content": chunk[:500]  # Store first 500 chars for preview
                    }
                })
            
            # Upsert to Pinecone
            await vector_service.upsert_vectors(vectors_to_upsert)
            
            # Update document status
            from datetime import datetime
            await prisma.document.update(
                where={"id": document.id},
                data={"status": "processed", "processedAt": datetime.now()}
            )
            
            logger.info(f"Processed document {document.id} with {len(chunks)} chunks")
            return document.id
        
        except Exception as e:
            logger.error(f"Error processing document: {e}")
            # Update document status to failed
            if 'document' in locals():
                await prisma.document.update(
                    where={"id": document.id},
                    data={"status": "failed"}
                )
            raise
    
    def _extract_pdf_text(self, filepath: str) -> str:
        """Extract text from PDF"""
        text = ""
        with open(filepath, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"
        return text
    
    def _extract_text_file(self, filepath: str) -> str:
        """Extract text from plain text file"""
        with open(filepath, 'r', encoding='utf-8') as file:
            return file.read()
    
    def _extract_docx_text(self, filepath: str) -> str:
        """Extract text from DOCX file"""
        doc = DocxDocument(filepath)
        text = ""
        for paragraph in doc.paragraphs:
            text += paragraph.text + "\n"
        return text
    
    def _chunk_text(self, text: str) -> List[str]:
        """Split text into overlapping chunks"""
        chunks = []
        start = 0
        text_length = len(text)
        
        while start < text_length:
            end = start + self.chunk_size
            chunk = text[start:end]
            chunks.append(chunk.strip())
            
            # Move start position with overlap
            start = end - self.chunk_overlap
        
        return chunks


# Singleton instance
document_service = DocumentService()

