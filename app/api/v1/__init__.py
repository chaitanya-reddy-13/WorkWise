"""
API v1 routes
"""
from fastapi import APIRouter
from app.api.v1 import chat, documents, voice

router = APIRouter()

router.include_router(chat.router, prefix="/chat", tags=["chat"])
router.include_router(documents.router, prefix="/documents", tags=["documents"])
router.include_router(voice.router, prefix="/voice", tags=["voice"])

