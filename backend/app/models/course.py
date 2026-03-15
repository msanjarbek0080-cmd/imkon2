from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Time
from sqlalchemy.orm import relationship

from ..core.database import Base


class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    total_lessons = Column(Integer, default=13)
    price = Column(Float, default=0.0)  # Kurs narxi
    mentor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=True)
    center = Column(String, nullable=True)
    branch = Column(String, nullable=True)
    lesson_days = Column(String, nullable=True)  # "1,3,5" formatida saqlash (JSON o'rniga String)
    start_time = Column(Time, nullable=True)
    end_time = Column(Time, nullable=True)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    mentor = relationship("User", back_populates="courses")
    room = relationship("Room", back_populates="courses")
    enrollments = relationship("Enrollment", back_populates="course", cascade="all, delete-orphan")
    attendances = relationship("Attendance", back_populates="course", cascade="all, delete-orphan")
    schedules = relationship("Schedule", back_populates="course", cascade="all, delete-orphan")
