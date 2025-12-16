"""
Local embedding service using sentence-transformers (No API needed!)
"""
from sentence_transformers import SentenceTransformer
from app.config import settings
import logging
from typing import List
import asyncio

logger = logging.getLogger(__name__)


class LocalEmbeddingService:
    """Service for generating embeddings locally (no API needed)"""
    
    def __init__(self):
        self._initialized = False
        self.model = None
        self.model_name = "all-MiniLM-L6-v2"  # Fast, good quality, 384 dimensions
    
    def _ensure_initialized(self):
        """Lazy initialization - loads model on first use"""
        if not self._initialized:
            try:
                logger.info(f"Loading local embedding model: {self.model_name}")
                self.model = SentenceTransformer(self.model_name)
                self._initialized = True
                logger.info("Local embedding model loaded successfully")
            except Exception as e:
                logger.error(f"Error loading embedding model: {e}")
                raise
    
    async def generate_embedding(self, text: str) -> List[float]:
        """Generate embedding for a single text"""
        try:
            self._ensure_initialized()
            
            # Run in thread pool since model.encode is synchronous
            embedding = await asyncio.to_thread(
                self.model.encode,
                text,
                convert_to_numpy=True
            )
            
            # Convert numpy array to list
            return embedding.tolist()
        
        except Exception as e:
            logger.error(f"Error generating local embedding: {e}")
            raise
    
    async def generate_embeddings_batch(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for multiple texts (more efficient)"""
        try:
            self._ensure_initialized()
            
            # Batch encoding is more efficient
            embeddings = await asyncio.to_thread(
                self.model.encode,
                texts,
                convert_to_numpy=True
            )
            
            return embeddings.tolist()
        
        except Exception as e:
            logger.error(f"Error generating batch embeddings: {e}")
            raise


# Singleton instance
local_embedding_service = LocalEmbeddingService()

