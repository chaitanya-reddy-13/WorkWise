"""
Chat API endpoints
"""
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional, List
import json

from app.services.rag_service import rag_service
from app.database import prisma
from app.config import settings
import logging
import traceback

logger = logging.getLogger(__name__)

router = APIRouter()


class ChatRequest(BaseModel):
    query: str
    session_id: Optional[str] = None
    user_id: Optional[str] = None
    stream: bool = False


class ChatResponse(BaseModel):
    response: str
    session_id: str
    query_id: str
    context_used: Optional[List[dict]] = None


@router.post("/", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """Handle chat query"""
    try:
        # Create or get session
        if request.session_id:
            session = await prisma.session.find_unique(
                where={"id": request.session_id}
            )
            if not session:
                raise HTTPException(status_code=404, detail="Session not found")
        else:
            # Create session - userId is optional in schema
            session_data = {}
            if request.user_id:
                session_data["userId"] = request.user_id
            session = await prisma.session.create(data=session_data)
        
        # Create query record
        query_record = await prisma.query.create(
            data={
                "sessionId": session.id,
                "userId": request.user_id,
                "query": request.query,
                "queryType": "text",
                "status": "processing"
            }
        )
        
        # Get response from RAG service
        if request.stream:
            # Return streaming response
            return StreamingResponse(
                _stream_chat_response(query_record.id, request.query),
                media_type="text/event-stream"
            )
        else:
            # Non-streaming response
            response_text = await rag_service.query(
                user_query=request.query
            )
            
            # Update query record
            await prisma.query.update(
                where={"id": query_record.id},
                data={
                    "response": response_text,
                    "status": "completed"
                }
            )
            
            return ChatResponse(
                response=response_text,
                session_id=session.id,
                query_id=query_record.id
            )
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in chat endpoint: {e}", exc_info=True)
        if 'query_record' in locals():
            try:
                await prisma.query.update(
                    where={"id": query_record.id},
                    data={"status": "failed"}
                )
            except:
                pass  # Ignore errors when updating failed status
        # Return more detailed error in development
        import traceback
        error_detail = str(e)
        if settings.DEBUG:
            error_detail += f"\n\nTraceback:\n{traceback.format_exc()}"
        raise HTTPException(status_code=500, detail=error_detail)


async def _stream_chat_response(query_id: str, query: str):
    """Stream chat response"""
    try:
        async for chunk in rag_service.query_stream(query):
            yield f"data: {json.dumps({'chunk': chunk})}\n\n"
        
        # Update query record after streaming completes
        # Note: In production, you'd want to collect the full response
        await prisma.query.update(
            where={"id": query_id},
            data={"status": "completed"}
        )
        yield f"data: {json.dumps({'done': True})}\n\n"
    except Exception as e:
        logger.error(f"Error streaming response: {e}")
        await prisma.query.update(
            where={"id": query_id},
            data={"status": "failed"}
        )
        yield f"data: {json.dumps({'error': str(e)})}\n\n"


@router.get("/sessions/{session_id}")
async def get_session(session_id: str):
    """Get session with all queries"""
    try:
        session = await prisma.session.find_unique(
            where={"id": session_id},
            include={"queries": True}
        )
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        return session
    except Exception as e:
        logger.error(f"Error getting session: {e}")
        raise HTTPException(status_code=500, detail=str(e))

