"""
Voice API endpoints for speech-to-text and text-to-speech
"""
from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
import json

from app.services.tts_service import tts_service
from app.services.rag_service import rag_service
from app.database import prisma
import logging

logger = logging.getLogger(__name__)

router = APIRouter()


class VoiceQueryRequest(BaseModel):
    audio_file: Optional[str] = None  # Base64 encoded or file path
    session_id: Optional[str] = None
    user_id: Optional[str] = None


class VoiceResponse(BaseModel):
    text_response: str
    audio_url: Optional[str] = None
    session_id: str
    query_id: str


@router.post("/query")
async def voice_query(
    audio_file: UploadFile = File(...),
    session_id: Optional[str] = None,
    user_id: Optional[str] = None
):
    """
    Process voice query: STT -> RAG -> TTS
    
    Note: This endpoint expects audio file upload.
    For Deepgram STT integration, you would process the audio here.
    """
    try:
        # TODO: Integrate Deepgram STT to convert audio to text
        # For now, this is a placeholder
        # audio_content = await audio_file.read()
        # transcribed_text = await deepgram_stt_service.transcribe(audio_content)
        
        # Placeholder: In production, use Deepgram STT
        transcribed_text = "What is the safety procedure for equipment X?"
        
        # Create or get session
        if session_id:
            session = await prisma.session.find_unique(
                where={"id": session_id}
            )
            if not session:
                raise HTTPException(status_code=404, detail="Session not found")
        else:
            session = await prisma.session.create(
                data={"userId": user_id} if user_id else {}
            )
        
        # Create query record
        query_record = await prisma.query.create(
            data={
                "sessionId": session.id,
                "userId": user_id,
                "query": transcribed_text,
                "queryType": "voice",
                "status": "processing",
                "metadata": {"audio_file": audio_file.filename}
            }
        )
        
        # Get response from RAG service
        text_response = await rag_service.query(
            user_query=transcribed_text
        )
        
        # Generate TTS audio
        audio_bytes = await tts_service.synthesize_speech(text_response)
        
        # Update query record
        await prisma.query.update(
            where={"id": query_record.id},
            data={
                "response": text_response,
                "status": "completed"
            }
        )
        
        # Return audio as streaming response
        return StreamingResponse(
            iter([audio_bytes]),
            media_type="audio/mpeg",
            headers={
                "X-Text-Response": text_response,
                "X-Session-Id": session.id,
                "X-Query-Id": query_record.id
            }
        )
    
    except Exception as e:
        logger.error(f"Error in voice query: {e}")
        if 'query_record' in locals():
            await prisma.query.update(
                where={"id": query_record.id},
                data={"status": "failed"}
            )
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/tts")
async def text_to_speech(text: str, voice: str = "aura-asteria-en"):
    """Convert text to speech"""
    try:
        audio_bytes = await tts_service.synthesize_speech(text, voice=voice)
        return StreamingResponse(
            iter([audio_bytes]),
            media_type="audio/mpeg"
        )
    except Exception as e:
        logger.error(f"Error in TTS: {e}")
        raise HTTPException(status_code=500, detail=str(e))

