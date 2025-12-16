"""
Embedding service using HuggingFace Inference API (Free alternative)
"""
import httpx
from app.config import settings
import logging
from typing import List

logger = logging.getLogger(__name__)


class HuggingFaceEmbeddingService:
    """Service for generating embeddings using HuggingFace"""
    
    def __init__(self):
        self._initialized = False
        self.api_key = None
        self.model = "sentence-transformers/all-MiniLM-L6-v2"  # Free, fast, good quality
        self.base_url = "https://api-inference.huggingface.co/pipeline/feature-extraction"
    
    def _ensure_initialized(self):
        """Lazy initialization"""
        if not self._initialized:
            if not settings.HUGGINGFACE_API_KEY:
                raise ValueError("HUGGINGFACE_API_KEY not set in environment")
            self.api_key = settings.HUGGINGFACE_API_KEY
            self._initialized = True
    
    async def generate_embedding(self, text: str) -> List[float]:
        """Generate embedding for a single text"""
        try:
            self._ensure_initialized()
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/{self.model}",
                    headers={
                        "Authorization": f"Bearer {self.api_key}"
                    },
                    json={"inputs": text},
                    timeout=30.0
                )
                response.raise_for_status()
                embedding = response.json()
                
                # HuggingFace returns a list, ensure it's a flat list
                if isinstance(embedding, list) and len(embedding) > 0:
                    if isinstance(embedding[0], list):
                        return embedding[0]  # Take first if nested
                    return embedding
                return embedding
        
        except Exception as e:
            logger.error(f"Error generating HuggingFace embedding: {e}")
            raise


# Singleton instance
huggingface_embedding_service = HuggingFaceEmbeddingService()

