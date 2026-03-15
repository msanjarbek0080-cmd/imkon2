from datetime import date
from pydantic import BaseModel
from typing import Optional, List
from ..models.attendance import AttendanceStatus


class AttendanceCreate(BaseModel):
    student_id: int
    course_id: int
    lesson_date: date
    status: AttendanceStatus
    notes: Optional[str] = None


class MentorLocationVerify(BaseModel):
    """Mentor joylashuvini tekshirish uchun"""
    course_id: int
    latitude: float
    longitude: float


class MentorVerificationResult(BaseModel):
    """Mentor tasdiqlash natijasi"""
    verified: bool
    message: str
    distance_meters: Optional[float] = None
    branch_name: Optional[str] = None
    course_name: Optional[str] = None


class AttendanceUpdate(BaseModel):
    status: AttendanceStatus
    notes: Optional[str] = None


class AttendanceRead(BaseModel):
    id: int
    student_id: int
    course_id: int
    lesson_date: date
    status: AttendanceStatus
    notes: Optional[str] = None

    class Config:
        from_attributes = True
