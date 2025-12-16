"""
Database configuration and initialization
"""
from prisma import Prisma
from app.config import settings
import logging

logger = logging.getLogger(__name__)

prisma = Prisma()


async def init_db():
    """Initialize database connection"""
    global prisma
    try:
        if prisma is None:
            from prisma import Prisma
            prisma = Prisma()
        await prisma.connect()
        logger.info("Database connected successfully")
    except Exception as e:
        logger.error(f"Database connection failed: {e}")
        # Don't raise - allow server to start without database
        logger.warning("Server will continue without database connection")


async def disconnect_db():
    """Disconnect from database"""
    await prisma.disconnect()
    logger.info("Database disconnected")

