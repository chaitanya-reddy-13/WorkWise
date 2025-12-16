"""
Embedding service using Google Gemini
"""
import google.generativeai as genai
from app.config import settings
import logging
from typing import List

logger = logging.getLogger(__name__)


class EmbeddingService:
    """Service for generating embeddings using Gemini"""
    
    def __init__(self):
        self._initialized = False
        self._api_key = None
    
    def _ensure_initialized(self):
        """Lazy initialization"""
        if not self._initialized:
            if not settings.GOOGLE_API_KEY:
                raise ValueError("GOOGLE_API_KEY not set in environment")
            genai.configure(api_key=settings.GOOGLE_API_KEY)
            self._initialized = True
    
    async def generate_embedding(self, text: str) -> List[float]:
        """Generate embedding for a single text"""
        try:
            self._ensure_initialized()
            # Gemini embedding API is synchronous, but we wrap it in async
            import asyncio
            from google.api_core import exceptions as google_exceptions
            
            result = await asyncio.to_thread(
                genai.embed_content,
                model='models/embedding-001',
                content=text,
                task_type="retrieval_document"
            )
            return result['embedding']
        except Exception as e:
            error_msg = str(e)
            # Check for quota errors
            if "429" in error_msg or "quota" in error_msg.lower() or "ResourceExhausted" in str(type(e)):
                logger.error(f"Google API quota exceeded: {e}")
                raise ValueError(
                    "Google Gemini API quota exceeded. Please:\n"
                    "1. Wait for quota to reset (daily/monthly limits)\n"
                    "2. Upgrade your Google Cloud plan\n"
                    "3. Check usage at: https://ai.dev/usage?tab=rate-limit\n"
                    f"Original error: {error_msg[:200]}"
                )
            logger.error(f"Error generating embedding: {e}")
            raise
    
    async def generate_embeddings_batch(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for multiple texts"""
        try:
            embeddings = []
            for text in texts:
                embedding = await self.generate_embedding(text)
                embeddings.append(embedding)
            return embeddings
        except Exception as e:
            logger.error(f"Error generating batch embeddings: {e}")
            raise


# Singleton instance
embedding_service = EmbeddingService()

