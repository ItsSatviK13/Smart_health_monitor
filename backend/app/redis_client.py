import redis.asyncio as redis
from app.config import settings

# Global async redis connection
redis_client = redis.from_url(settings.redis_url, decode_responses=True)
