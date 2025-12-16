"""
RAG (Retrieval Augmented Generation) service
"""
from app.config import settings
import logging
from typing import List, Dict, AsyncGenerator, Union

logger = logging.getLogger(__name__)

# Try to use local embeddings first (no API needed), fallback to Google
try:
    from app.services.embedding_service_local import local_embedding_service
    embedding_service = local_embedding_service
    logger.info("Using local embedding service (no API needed)")
except Exception as e:
    logger.warning(f"Local embeddings not available: {e}, trying Google...")
    try:
        from app.services.embedding_service import embedding_service
        logger.info("Using Google Gemini embedding service")
    except Exception as e2:
        logger.error(f"Google embeddings not available: {e2}")
        raise

from app.services.vector_service import vector_service
from app.services.llm_service import llm_service


class RAGService:
    """Service for RAG pipeline: retrieval + generation"""
    
    def __init__(self):
        self.top_k = 5  # Number of relevant chunks to retrieve
    
    async def query(
        self,
        user_query: str
    ) -> str:
        """
        Process a query through RAG pipeline (non-streaming)
        
        Args:
            user_query: User's question
        
        Returns:
            LLM response with context
        """
        try:
            # Step 1: Generate query embedding
            query_embedding = await embedding_service.generate_embedding(user_query)
            
            # Step 2: Retrieve relevant documents
            relevant_docs = await vector_service.search(
                query_vector=query_embedding,
                top_k=self.top_k
            )
            
            # Step 3: Format context from retrieved documents
            context = self._format_context(relevant_docs)
            
            # Step 4: Generate response with context
            response = await llm_service.generate_response(
                query=user_query,
                context=context
            )
            
            return response
        
        except Exception as e:
            logger.error(f"Error in RAG query: {e}")
            raise
    
    async def query_stream(
        self,
        user_query: str
    ) -> AsyncGenerator[str, None]:
        """
        Process a query through RAG pipeline (streaming)
        
        Args:
            user_query: User's question
        
        Yields:
            Response chunks
        """
        try:
            # Step 1: Generate query embedding
            query_embedding = await embedding_service.generate_embedding(user_query)
            
            # Step 2: Retrieve relevant documents
            relevant_docs = await vector_service.search(
                query_vector=query_embedding,
                top_k=self.top_k
            )
            
            # Step 3: Format context from retrieved documents
            context = self._format_context(relevant_docs)
            
            # Step 4: Generate streaming response with context
            async for chunk in llm_service.generate_response_stream(
                query=user_query,
                context=context
            ):
                yield chunk
        
        except Exception as e:
            logger.error(f"Error in RAG streaming query: {e}")
            raise
    
    def _format_context(self, docs: List[Dict]) -> List[Dict[str, str]]:
        """Format retrieved documents as context"""
        context = []
        for doc in docs:
            context.append({
                "content": doc.get("metadata", {}).get("content", ""),
                "metadata": {
                    "filename": doc.get("metadata", {}).get("filename", ""),
                    "score": doc.get("score", 0)
                }
            })
        return context


# Singleton instance
rag_service = RAGService()

