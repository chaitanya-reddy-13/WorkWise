"""
Text-to-Speech service using Deepgram
"""
from deepgram import DeepgramClient
from app.config import settings
import logging
from typing import Optional, Dict, Any

logger = logging.getLogger(__name__)


class TTSService:
    """Service for text-to-speech using Deepgram"""
    
    def __init__(self):
        self._initialized = False
        self.client = None
    
    def _ensure_initialized(self):
        """Lazy initialization"""
        if not self._initialized:
            if not settings.DEEPGRAM_API_KEY:
                raise ValueError("DEEPGRAM_API_KEY not set in environment")
            self.client = DeepgramClient(settings.DEEPGRAM_API_KEY)
            self._initialized = True
    
    async def synthesize_speech(
        self,
        text: str,
        voice: str = "aura-asteria-en",
        model: str = "aura"
    ) -> bytes:
        """
        Convert text to speech
        
        Args:
            text: Text to convert
            voice: Voice model to use
            model: TTS model to use
        
        Returns:
            Audio bytes
        """
        try:
            self._ensure_initialized()
            # Deepgram SDK uses options as a dictionary
            options: Dict[str, Any] = {
                "model": model,
                "voice": voice
            }
            
            response = self.client.speak.v("1").synthesize(
                text,
                options
            )
            
            return response
        except Exception as e:
            logger.error(f"Error synthesizing speech: {e}")
            raise


# Singleton instance
tts_service = TTSService()

