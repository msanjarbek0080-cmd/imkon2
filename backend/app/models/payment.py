import enum
from sqlalchemy import Column, Integer, Float, String, ForeignKey, Enum, DateTime, func
from sqlalchemy.orm import relationship

from ..core.database import Base


class PaymentMethod(str, enum.Enum):
    cash = "cash"
    card = "card"


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=True)  # Qaysi kurs uchun to'lov
    amount = Column(Float, nullable=False)
    method = Column(Enum(PaymentMethod, native_enum=False), nullable=False)
    receipt_number = Column(String, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    deleted_at = Column(DateTime(timezone=True), nullable=True)
    
    # Tahrirlash uchun maydonlar
    edited_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    edited_at = Column(DateTime(timezone=True), nullable=True)
    
    # O'chirish uchun maydonlar
    deleted_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    student = relationship("Student", back_populates="payments")
    course = relationship("Course", backref="payments")
    created_by_user = relationship("User", foreign_keys=[created_by])
    edited_by_user = relationship("User", foreign_keys=[edited_by])
    deleted_by_user = relationship("User", foreign_keys=[deleted_by])
    
    # Zaxira nusxalar
    history = relationship("PaymentHistory", back_populates="payment", order_by="desc(PaymentHistory.created_at)")


class PaymentHistory(Base):
    """To'lovning oldingi versiyalarini saqlash uchun jadval"""
    __tablename__ = "payment_history"

    id = Column(Integer, primary_key=True, index=True)
    payment_id = Column(Integer, ForeignKey("payments.id"), nullable=False)
    
    # Oldingi qiymatlar
    old_amount = Column(Float, nullable=False)
    old_method = Column(Enum(PaymentMethod, native_enum=False), nullable=False)
    old_student_id = Column(Integer, ForeignKey("students.id"), nullable=True)
    
    # Kim va qachon o'zgartirgan
    action = Column(String, nullable=False)  # "edit" yoki "delete"
    changed_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    payment = relationship("Payment", back_populates="history")
    changed_by_user = relationship("User", foreign_keys=[changed_by])
    old_student = relationship("Student", foreign_keys=[old_student_id])
