from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from ..models.payment import PaymentMethod


class PaymentCreate(BaseModel):
    student_id: int
    course_id: Optional[int] = None  # Qaysi kurs uchun to'lov
    amount: float
    method: PaymentMethod


class PaymentUpdate(BaseModel):
    amount: Optional[float] = None
    method: Optional[PaymentMethod] = None


class StudentInfo(BaseModel):
    id: int
    full_name: str
    
    class Config:
        from_attributes = True


class UserInfo(BaseModel):
    id: int
    full_name: str
    role: str
    
    class Config:
        from_attributes = True


class CreatedByInfo(BaseModel):
    id: int
    full_name: str
    role: str
    
    class Config:
        from_attributes = True


class EditedByInfo(BaseModel):
    id: int
    full_name: str
    
    class Config:
        from_attributes = True


class DeletedByInfo(BaseModel):
    id: int
    full_name: str
    
    class Config:
        from_attributes = True


class PaymentHistoryInfo(BaseModel):
    id: int
    old_amount: float
    old_method: PaymentMethod
    action: str
    created_at: datetime
    changed_by_user: Optional[UserInfo] = None
    
    class Config:
        from_attributes = True


class CourseInfo(BaseModel):
    id: int
    name: str
    
    class Config:
        from_attributes = True


class PaymentRead(BaseModel):
    id: int
    student_id: int
    course_id: Optional[int] = None
    amount: float
    method: PaymentMethod
    created_at: datetime
    student: StudentInfo
    course: Optional[CourseInfo] = None
    created_by_user: CreatedByInfo
    edited_by_user: Optional[EditedByInfo] = None
    edited_at: Optional[datetime] = None
    deleted_at: Optional[datetime] = None
    deleted_by_user: Optional[DeletedByInfo] = None
    history: Optional[list[PaymentHistoryInfo]] = None

    class Config:
        from_attributes = True
