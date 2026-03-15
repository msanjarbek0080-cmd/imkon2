import enum
from sqlalchemy import Column, Integer, String, Enum, Float, Boolean, DateTime
from sqlalchemy.orm import relationship

from ..core.database import Base


class UserRole(str, enum.Enum):
    admin = "admin"
    manager = "manager"
    mentor = "mentor"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(UserRole, native_enum=False), nullable=False, default=UserRole.admin)
    active = Column(Boolean, default=True)
    mentor_share = Column(Float, default=0.4)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    # Mentor yuz rasmi yo'li (face recognition uchun)
    face_reference_image = Column(String, nullable=True)

    courses = relationship("Course", back_populates="mentor")
