"""
Mentor tasdiqlash modeli - Geolokatsiya va Face verification
"""
import enum
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from datetime import datetime

from ..core.database import Base


class VerificationStatus(str, enum.Enum):
    """Tasdiqlash holati"""
    pending = "pending"       # Kutilmoqda
    verified = "verified"     # Tasdiqlangan
    failed = "failed"         # Muvaffaqiyatsiz
    expired = "expired"       # Muddati o'tgan


class MentorVerification(Base):
    """
    Mentor tasdiqlash yozuvlari.
    Har bir dars uchun mentor joylashuv va yuz orqali tasdiqlaydi.
    """
    __tablename__ = "mentor_verifications"

    id = Column(Integer, primary_key=True, index=True)
    
    # Mentor va kurs
    mentor_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    schedule_id = Column(Integer, ForeignKey("schedules.id"), nullable=True)
    branch_id = Column(Integer, ForeignKey("branches.id"), nullable=False)
    
    # Tasdiqlash sanasi
    verification_date = Column(DateTime(timezone=True), default=datetime.utcnow)
    lesson_date = Column(String, nullable=False)  # YYYY-MM-DD formatda
    
    # Geolokatsiya tasdiqlash
    geo_status = Column(Enum(VerificationStatus), default=VerificationStatus.pending)
    mentor_latitude = Column(Float, nullable=True)
    mentor_longitude = Column(Float, nullable=True)
    distance_meters = Column(Float, nullable=True)  # Filialdan masofa
    geo_verified_at = Column(DateTime(timezone=True), nullable=True)
    
    # Face (yuz) tasdiqlash
    face_status = Column(Enum(VerificationStatus), default=VerificationStatus.pending)
    face_image_path = Column(String, nullable=True)  # Rasmning yo'li
    face_verified_at = Column(DateTime(timezone=True), nullable=True)
    face_similarity = Column(Float, nullable=True)  # Yuz mosligi foizda (0-100)
    
    # Umumiy holat
    status = Column(Enum(VerificationStatus), default=VerificationStatus.pending)
    
    # Qo'shimcha ma'lumotlar
    notes = Column(Text, nullable=True)
    device_info = Column(String, nullable=True)  # Qurilma ma'lumoti
    
    # Audit
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    mentor = relationship("User", foreign_keys=[mentor_id])
    course = relationship("Course", foreign_keys=[course_id])
    branch = relationship("Branch", foreign_keys=[branch_id])
