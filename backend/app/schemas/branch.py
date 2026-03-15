from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel


class RoomInput(BaseModel):
    """Filial yaratishda xona ma'lumotlari"""
    name: str
    capacity: int = 30


class BranchBase(BaseModel):
    name: str
    center: str
    address: Optional[str] = None
    phone: Optional[str] = None
    latitude: Optional[float] = None   # Geolokatsiya kenglik
    longitude: Optional[float] = None  # Geolokatsiya uzunlik


class BranchCreate(BranchBase):
    rooms: Optional[List[RoomInput]] = None  # Xonalar ro'yxati


class BranchUpdate(BaseModel):
    """Filial tahrirlash uchun"""
    name: Optional[str] = None
    center: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class BranchRead(BranchBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
