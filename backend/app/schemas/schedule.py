from pydantic import BaseModel, Field
from datetime import time
from enum import Enum


class DayOfWeekEnum(str, Enum):
    MONDAY = "1"
    TUESDAY = "2"
    WEDNESDAY = "3"
    THURSDAY = "4"
    FRIDAY = "5"
    SATURDAY = "6"
    SUNDAY = "7"


class ScheduleCreate(BaseModel):
    """Yangi jadval yaratish"""
    course_id: int = Field(..., description="Kurs ID")
    room_id: int = Field(..., description="Xona ID")
    branch_id: int = Field(..., description="Filial ID")
    day_of_week: DayOfWeekEnum = Field(..., description="Hafta kuni (1-7)")
    start_time: time = Field(..., description="Dars boshlanish vaqti (09:00)")
    end_time: time = Field(..., description="Dars tugash vaqti (10:30)")
    lesson_number: int = Field(default=1, ge=1, le=13)


class ScheduleUpdate(BaseModel):
    """Jadvalni o'zgartirish"""
    day_of_week: DayOfWeekEnum = None
    start_time: time = None
    end_time: time = None
    lesson_number: int = None
    is_active: int = None


class ScheduleResponse(BaseModel):
    """Jadval javobi"""
    id: int
    course_id: int
    room_id: int
    branch_id: int
    day_of_week: DayOfWeekEnum
    start_time: time
    end_time: time
    lesson_number: int
    is_active: int
    created_at: str

    class Config:
        from_attributes = True


class ScheduleConflictInfo(BaseModel):
    """Jadval konflikt ma'lumoti"""
    has_conflict: bool
    message: str = None
    existing_schedule: dict = None

