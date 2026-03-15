from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from ..core.database import Base


class Room(Base):
    __tablename__ = 'rooms'

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)  # Hona nomi (101, 102, 103, ...) 
    branch_id = Column(Integer, ForeignKey('branches.id'))
    capacity = Column(Integer, default=30)  # O'rindiqlar soni
    description = Column(String, nullable=True)  # Tavsif (vido, proyektor, katta taxtasi, ...)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)

    # Relationships
    branch = relationship('Branch', back_populates='rooms')
    courses = relationship('Course', back_populates='room')
    schedules = relationship('Schedule', back_populates='room', cascade='all, delete-orphan')
