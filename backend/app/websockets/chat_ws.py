import json
import asyncio
from datetime import datetime
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from jose import JWTError, jwt
from beanie import PydanticObjectId
from app.config import settings
from app.redis_client import redis_client
from app.models.connection import Connection, ConnectionStatus
from app.models.message import Message
import redis.asyncio as aioredis

router = APIRouter()

async def authenticate_ws(token: str):
    """Validate JWT from WebSocket query param."""
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        user_id = payload.get("sub")
        if user_id is None:
            return None
        return user_id
    except JWTError:
        return None

@router.websocket("/ws/chat/{connection_id}")
async def chat_websocket(websocket: WebSocket, connection_id: str, token: str = Query(...)):
    user_id = await authenticate_ws(token)
    if not user_id:
        await websocket.close(code=4001, reason="Authentication failed")
        return
    
    # Verify user belongs to this connection
    conn = await Connection.get(PydanticObjectId(connection_id), fetch_links=True)
    if not conn or conn.status != ConnectionStatus.active:
        await websocket.close(code=4003, reason="Invalid or inactive connection")
        return
    
    patient_id_str = str(conn.patient_id.id)
    consultant_id_str = str(conn.consultant_id.id)
    
    if user_id not in [patient_id_str, consultant_id_str]:
        await websocket.close(code=4003, reason="Not a member of this connection")
        return
    
    # Determine receiver
    receiver_id = consultant_id_str if user_id == patient_id_str else patient_id_str
    
    await websocket.accept()
    
    # Create a dedicated Redis connection for pub/sub
    pubsub_redis = aioredis.from_url(settings.redis_url, decode_responses=True)
    pubsub = pubsub_redis.pubsub()
    
    channel = f"chat:{connection_id}"
    await pubsub.subscribe(channel)
    
    async def listen_redis():
        """Background task: forward Redis messages to the WebSocket client."""
        try:
            while True:
                message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
                if message and message["type"] == "message":
                    data = json.loads(message["data"])
                    # Only forward messages NOT sent by this user (avoid echo)
                    if data.get("sender_id") != user_id:
                        await websocket.send_text(message["data"])
                await asyncio.sleep(0.1)
        except Exception:
            pass
    
    # Start the Redis listener as a background task
    redis_task = asyncio.create_task(listen_redis())
    
    try:
        while True:
            # Receive message from WebSocket client
            raw = await websocket.receive_text()
            data = json.loads(raw)
            content = data.get("content", "").strip()
            
            if not content:
                continue
            
            now = datetime.utcnow()
            
            # Persist to MongoDB
            msg = Message(
                connection_id=connection_id,
                sender_id=user_id,
                receiver_id=receiver_id,
                content=content,
                sent_at=now
            )
            await msg.insert()
            
            # Publish to Redis so the other participant gets it
            payload = json.dumps({
                "id": str(msg.id),
                "connection_id": connection_id,
                "sender_id": user_id,
                "receiver_id": receiver_id,
                "content": content,
                "sent_at": now.isoformat(),
                "is_bot_msg": False
            })
            await redis_client.publish(channel, payload)
            
            # Also send back to the sender for confirmation
            await websocket.send_text(payload)
            
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        redis_task.cancel()
        await pubsub.unsubscribe(channel)
        await pubsub.close()
        await pubsub_redis.close()
