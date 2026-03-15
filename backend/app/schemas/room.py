from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class RoomBase(BaseModel):
    name: str
    branch_id: int
    capacity: int = 30
    description: Optional[str] = None


class RoomCreate(RoomBase):
    pass


class RoomUpdate(BaseModel):
    name: Optional[str] = None
    capacity: Optional[int] = None
    description: Optional[str] = None


class RoomRead(RoomBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
