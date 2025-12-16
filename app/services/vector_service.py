"""
Vector database service using Pinecone
"""
from pinecone import Pinecone, ServerlessSpec
from app.config import settings
import logging
from typing import List, Dict, Optional

logger = logging.getLogger(__name__)


class VectorService:
    """Service for vector database operations using Pinecone"""
    
    def __init__(self):
        self._initialized = False
        self.pc = None
        self.index = None
        self.index_name = settings.PINECONE_INDEX_NAME
    
    def _ensure_initialized(self):
        """Lazy initialization"""
        if not self._initialized:
            if not settings.PINECONE_API_KEY:
                raise ValueError("PINECONE_API_KEY not set in environment")

            self.pc = Pinecone(api_key=settings.PINECONE_API_KEY)
            self._ensure_index()
            self.index = self.pc.Index(self.index_name)
            self._initialized = True

    def _ensure_index(self):
        """Ensure the index exists, create if not"""
        try:
            existing_indexes = [idx.name for idx in self.pc.list_indexes()]
            if self.index_name not in existing_indexes:
                logger.info(f"Creating Pinecone index: {self.index_name}")

                # Dimension: 384 for local embeddings (all-MiniLM-L6-v2)
                embedding_dim = 384

                self.pc.create_index(
                    name=self.index_name,
                    dimension=embedding_dim,
                    metric="cosine",
                    spec=ServerlessSpec(
                        cloud="aws",
                        region="us-east-1",  # match your Pinecone region
                    ),
                )

                logger.info(f"Index {self.index_name} created successfully")
        except Exception as e:
            logger.error(f"Error ensuring index exists: {e}")
            raise
    
    async def upsert_vectors(
        self,
        vectors: List[Dict],
        namespace: Optional[str] = None
    ) -> None:
        """
        Upsert vectors to Pinecone
        
        Args:
            vectors: List of dicts with 'id', 'values', and 'metadata'
            namespace: Optional namespace
        """
        try:
            self._ensure_initialized()
            self.index.upsert(vectors=vectors, namespace=namespace)
            logger.info(f"Upserted {len(vectors)} vectors")
        except Exception as e:
            logger.error(f"Error upserting vectors: {e}")
            raise
    
    async def search(
        self,
        query_vector: List[float],
        top_k: int = 5,
        namespace: Optional[str] = None,
        filter: Optional[Dict] = None
    ) -> List[Dict]:
        """
        Search for similar vectors
        
        Args:
            query_vector: Query embedding vector
            top_k: Number of results to return
            namespace: Optional namespace
            filter: Optional metadata filter
        
        Returns:
            List of matching documents with scores
        """
        try:
            self._ensure_initialized()
            results = self.index.query(
                vector=query_vector,
                top_k=top_k,
                namespace=namespace,
                filter=filter,
                include_metadata=True
            )
            
            matches = []
            for match in results.matches:
                matches.append({
                    "id": match.id,
                    "score": match.score,
                    "metadata": match.metadata
                })
            
            return matches
        except Exception as e:
            logger.error(f"Error searching vectors: {e}")
            raise
    
    async def delete_vectors(
        self,
        ids: List[str],
        namespace: Optional[str] = None
    ) -> None:
        """Delete vectors by IDs"""
        try:
            self._ensure_initialized()
            self.index.delete(ids=ids, namespace=namespace)
            logger.info(f"Deleted {len(ids)} vectors")
        except Exception as e:
            logger.error(f"Error deleting vectors: {e}")
            raise


# Singleton instance
vector_service = VectorService()

