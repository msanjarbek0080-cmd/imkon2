from typing import Optional, List, Union
from datetime import time
from pydantic import BaseModel, field_validator, model_validator


class CourseBase(BaseModel):
    name: str
    total_lessons: int = 13
    price: float = 0.0
    mentor_id: Optional[int] = None
    room_id: Optional[int] = None
    center: Optional[str] = None
    branch: Optional[str] = None
    lesson_days: Optional[Union[List[int], str]] = None  # List[int] yoki "1,3,5" string
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    
    @field_validator('lesson_days', mode='before')
    @classmethod
    def validate_lesson_days_format(cls, v):
        """String yoki list bo'lishi mumkin (dash yoki comma)"""
        if v is None:
            return v
        # Agar string bo'lsa (database-dan), list-ga o'tkazish
        if isinstance(v, str):
            try:
                # Dash yoki comma ikkalasini qabul qil
                separator = ',' if ',' in v else '-'
                return [int(x.strip()) for x in v.split(separator) if x.strip()]
            except ValueError:
                raise ValueError('lesson_days string formatida "1,3,5" yoki "1-3-5" bo\'lishi kerak')
        return v
    
    @field_validator('lesson_days')
    @classmethod
    def validate_lesson_days(cls, v):
        """Kunlarni 1-7 orasida tekshirish"""
        if v is not None:
            if not isinstance(v, list):
                raise ValueError('lesson_days massiv bo\'lishi kerak')
            for day in v:
                if not isinstance(day, int) or day < 1 or day > 7:
                    raise ValueError('Kunlar 1-7 orasida bo\'lishi kerak (1=Dushanba, 7=Yakshanba)')
            if len(v) != len(set(v)):
                raise ValueError('Takroriy kunlar bo\'lmasligi kerak')
        return v
    
    @model_validator(mode='after')
    def convert_lesson_days_to_string(self):
        """Database-ga string sifatida saqlash uchun massivni stringga o'tkazish"""
        if self.lesson_days and isinstance(self.lesson_days, list):
            self.lesson_days = ','.join(str(d) for d in sorted(self.lesson_days))
        return self


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    name: Optional[str] = None
    total_lessons: Optional[int] = None
    price: Optional[float] = None
    mentor_id: Optional[int] = None
    room_id: Optional[int] = None
    branch: Optional[str] = None
    lesson_days: Optional[Union[List[int], str]] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    
    @field_validator('lesson_days', mode='before')
    @classmethod
    def validate_lesson_days_format(cls, v):
        """String yoki list bo'lishi mumkin (dash yoki comma)"""
        if v is None:
            return v
        if isinstance(v, str):
            try:
                # Dash yoki comma ikkalasini qabul qil
                separator = ',' if ',' in v else '-'
                return [int(x.strip()) for x in v.split(separator) if x.strip()]
            except ValueError:
                raise ValueError('lesson_days string formatida "1,3,5" yoki "1-3-5" bo\'lishi kerak')
        return v
    
    @field_validator('lesson_days')
    @classmethod
    def validate_lesson_days(cls, v):
        """Kunlarni 1-7 orasida tekshirish"""
        if v is not None:
            if not isinstance(v, list):
                raise ValueError('lesson_days massiv bo\'lishi kerak')
            for day in v:
                if not isinstance(day, int) or day < 1 or day > 7:
                    raise ValueError('Kunlar 1-7 orasida bo\'lishi kerak')
            if len(v) != len(set(v)):
                raise ValueError('Takroriy kunlar bo\'lmasligi kerak')
        return v
    
    @model_validator(mode='after')
    def convert_lesson_days_to_string(self):
        """Database-ga string sifatida saqlash uchun massivni stringga o'tkazish"""
        if self.lesson_days and isinstance(self.lesson_days, list):
            self.lesson_days = ','.join(str(d) for d in sorted(self.lesson_days))
        return self


class MentorInfo(BaseModel):
    id: int
    full_name: str
    
    class Config:
        from_attributes = True


class CourseRead(CourseBase):
    id: int
    mentor: Optional[MentorInfo] = None

    class Config:
        from_attributes = True
