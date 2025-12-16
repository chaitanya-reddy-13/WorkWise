"""
Configuration management using Pydantic Settings
"""
from pydantic_settings import BaseSettings
from typing import List
import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env file from project root
project_root = Path(__file__).parent.parent
env_path = project_root / ".env"

# Load .env file - this must happen before Settings class is instantiated
# Try multiple paths to ensure we find it
load_dotenv(dotenv_path=env_path, override=True)  # Try project root first
if not os.getenv('GOOGLE_API_KEY'):  # If not loaded, try current directory
    load_dotenv(dotenv_path=".env", override=True)


class Settings(BaseSettings):
    """Application settings"""
    
    # Server
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    PORT: int = 8000
    
    # Database
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/crewmind"
    
    # AI Services
    GOOGLE_API_KEY: str = ""
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "openai/gpt-oss-20b"  # Default Groq model (current Groq example)
    DEEPGRAM_API_KEY: str = ""
    HUGGINGFACE_API_KEY: str = ""  # Optional: for HuggingFace embeddings
    
    # Vector Database
    PINECONE_API_KEY: str = ""
    PINECONE_ENVIRONMENT: str = ""
    PINECONE_INDEX_NAME: str = "crewmind-index"
    
    # Application Settings
    MAX_FILE_SIZE_MB: int = 50
    UPLOAD_DIR: str = "./uploads"
    CHUNK_SIZE: int = 1000
    CHUNK_OVERLAP: int = 200
    
    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173"]
    
    class Config:
        # Pydantic Settings reads from os.environ (populated by load_dotenv above)
        # Also try reading from file directly as fallback
        env_file = str(env_path) if env_path.exists() else ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True
        extra = "ignore"
        # Force reading from environment variables
        populate_by_name = True


settings = Settings()

# Create upload directory if it doesn't exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

