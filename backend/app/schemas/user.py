from typing import Optional
from pydantic import BaseModel
from ..models.user import UserRole


class UserBase(BaseModel):
    email: str
    full_name: str
    phone: Optional[str] = None
    role: UserRole
    active: bool = True


class UserCreate(UserBase):
    password: str
    mentor_share: Optional[float] = None


class UserRead(UserBase):
    id: int
    phone: Optional[str] = None
    mentor_share: Optional[float] = None

    class Config:
        from_attributes = True
