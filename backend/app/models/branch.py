from sqlalchemy import Column, Integer, String, DateTime, Float
from sqlalchemy.orm import relationship

from ..core.database import Base


class Branch(Base):
    __tablename__ = "branches"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    center = Column(String, nullable=False)  # O'quv markazi nomi
    address = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    
    # Geolokatsiya (kenglik va uzunlik)
    latitude = Column(Float, nullable=True)   # Kenglik
    longitude = Column(Float, nullable=True)  # Uzunlik
    
    created_at = Column(DateTime(timezone=True), nullable=True)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    rooms = relationship('Room', back_populates='branch', cascade='all, delete-orphan')
    schedules = relationship('Schedule', back_populates='branch', cascade='all, delete-orphan')
