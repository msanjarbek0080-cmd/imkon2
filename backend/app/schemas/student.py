from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime


class StudentBase(BaseModel):
    full_name: str
    phone: str


class StudentCreate(StudentBase):
    course_id: int
    starting_lesson: int = 1
    monthly_rate: float = 0.0  # Oylik to'lov miqdori


class StudentUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    monthly_rate: Optional[float] = None


class EnrollmentInfo(BaseModel):
    id: int
    course_id: int
    starting_lesson: int
    course_name: Optional[str] = None

    class Config:
        from_attributes = True


class FirstPaymentInfo(BaseModel):
    id: int
    amount: float
    created_at: datetime
    method: Optional[str] = None

    class Config:
        from_attributes = True


class StudentRead(StudentBase):
    id: int
    balance: float
    monthly_rate: float
    created_at: Optional[datetime] = None
    enrollments: Optional[List[EnrollmentInfo]] = []
    first_payment: Optional[FirstPaymentInfo] = None

    class Config:
        from_attributes = True
