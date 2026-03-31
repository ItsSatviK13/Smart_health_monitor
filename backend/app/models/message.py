from datetime import datetime
from beanie import Document, Indexed
from pydantic import Field

class Message(Document):
    connection_id: Indexed(str)
    sender_id: str
    receiver_id: str
    content: str
    is_bot_msg: bool = False
    sent_at: datetime = Field(default_factory=datetime.utcnow)
    is_read: bool = False

    class Settings:
        name = "messages"
        indexes = [
            [("connection_id", 1), ("sent_at", -1)]
        ]
