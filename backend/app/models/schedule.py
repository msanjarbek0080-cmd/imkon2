from sqlalchemy import Column, Integer, String, Time, ForeignKey, DateTime, Enum, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime, time
import enum

from ..core.database import Base


class DayOfWeek(str, enum.Enum):
    """Hafta kunlari"""
    MONDAY = "1"
    TUESDAY = "2"
    WEDNESDAY = "3"
    THURSDAY = "4"
    FRIDAY = "5"
    SATURDAY = "6"
    SUNDAY = "7"


class Schedule(Base):
    """
    Darslar jadval (schedule) jadvali.
    Har bir kurs, xona, vaqt va kun uchun.
    """
    __tablename__ = "schedules"
    __table_args__ = (
        UniqueConstraint('room_id', 'day_of_week', 'start_time', name='unique_room_time_day'),
    )

    id = Column(Integer, primary_key=True, index=True)
    
    # Kurs va xona
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=False)
    
    # Vaqt
    day_of_week = Column(Enum(DayOfWeek), nullable=False)  # 1-7 (du - yak)
    start_time = Column(Time, nullable=False)  # 09:00
    end_time = Column(Time, nullable=False)    # 10:30
    
    # Dars raqami va status
    lesson_number = Column(Integer, default=1)  # 1, 2, 3... 13
    is_active = Column(Integer, default=1)  # 1 = faol, 0 = o'chirilgan
    
    # Audit
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    
    # Munosabatlar
    course = relationship("Course", back_populates="schedules")
    room = relationship("Room", back_populates="schedules")
    branch = relationship("Branch", back_populates="schedules")

