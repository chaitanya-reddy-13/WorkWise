"""
LLM service using Groq
"""
from groq import Groq
from app.config import settings
import logging
from typing import AsyncGenerator, List, Dict, Union

logger = logging.getLogger(__name__)


class LLMService:
    """Service for LLM interactions using Groq"""
    
    def __init__(self):
        self._initialized = False
        self.client = None
        # Use configurable model with safe default
        # Default uses current Groq example model; can be overridden via GROQ_MODEL in .env
        self.model = getattr(settings, "GROQ_MODEL", "openai/gpt-oss-20b")
    
    def _ensure_initialized(self):
        """Lazy initialization"""
        if not self._initialized:
            if not settings.GROQ_API_KEY:
                raise ValueError("GROQ_API_KEY not set in environment")
            self.client = Groq(api_key=settings.GROQ_API_KEY)
            self._initialized = True
    
    async def generate_response(
        self,
        query: str,
        context: List[Dict[str, str]] = None
    ) -> str:
        """
        Generate non-streaming response from LLM
        
        Args:
            query: User query
            context: List of context documents with 'content' and 'metadata'
        
        Returns:
            Complete response string
        """
        try:
            self._ensure_initialized()
            # Build system prompt with context
            system_prompt = self._build_system_prompt(context)
            
            messages = [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": query}
            ]
            
            return await self._generate_response(messages)
        
        except Exception as e:
            logger.error(f"Error generating LLM response: {e}")
            raise
    
    async def generate_response_stream(
        self,
        query: str,
        context: List[Dict[str, str]] = None
    ) -> AsyncGenerator[str, None]:
        """
        Generate streaming response from LLM
        
        Args:
            query: User query
            context: List of context documents with 'content' and 'metadata'
        
        Yields:
            Response chunks
        """
        try:
            self._ensure_initialized()
            # Build system prompt with context
            system_prompt = self._build_system_prompt(context)
            
            messages = [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": query}
            ]
            
            async for chunk in self._stream_response(messages):
                yield chunk
        
        except Exception as e:
            logger.error(f"Error generating streaming LLM response: {e}")
            raise
    
    def _build_system_prompt(self, context: List[Dict[str, str]] = None) -> str:
        """Build system prompt with context"""
        base_prompt = """You are WorkWise, an AI-powered assistant for frontline industrial workers. 
You help workers with:
- Equipment operation and troubleshooting
- Safety procedures and protocols
- Maintenance schedules and procedures
- Technical documentation and manuals
- Real-time problem solving

Be concise, accurate, and safety-focused in your responses."""
        
        if context:
            context_text = "\n\nRelevant Context:\n"
            for i, doc in enumerate(context, 1):
                context_text += f"\n[{i}] {doc.get('content', '')}\n"
            base_prompt += context_text
        
        return base_prompt
    
    async def _generate_response(self, messages: List[Dict]) -> str:
        """Generate non-streaming response"""
        try:
            chat_completion = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.7,
                max_tokens=2048
            )
            return chat_completion.choices[0].message.content
        except Exception as e:
            logger.error(f"Error in non-streaming response: {e}")
            raise
    
    async def _stream_response(self, messages: List[Dict]) -> AsyncGenerator[str, None]:
        """Generate streaming response"""
        try:
            stream = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.7,
                max_tokens=2048,
                stream=True
            )
            
            for chunk in stream:
                if chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content
        except Exception as e:
            logger.error(f"Error in streaming response: {e}")
            raise


# Singleton instance
llm_service = LLMService()

