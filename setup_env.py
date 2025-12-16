"""
Helper script to create .env file from .env.example
"""
import os
import shutil

def setup_env():
    """Create .env file from .env.example if it doesn't exist"""
    if os.path.exists('.env'):
        print(".env file already exists. Skipping...")
        return
    
    if os.path.exists('.env.example'):
        shutil.copy('.env.example', '.env')
        print("Created .env file from .env.example")
        print("Please update .env with your actual API keys and configuration.")
    else:
        print("Error: .env.example not found!")
        print("Please create .env file manually with the following variables:")
        print("- DATABASE_URL")
        print("- GOOGLE_API_KEY")
        print("- GROQ_API_KEY")
        print("- DEEPGRAM_API_KEY")
        print("- PINECONE_API_KEY")
        print("- PINECONE_ENVIRONMENT")
        print("- PINECONE_INDEX_NAME")

if __name__ == "__main__":
    setup_env()

