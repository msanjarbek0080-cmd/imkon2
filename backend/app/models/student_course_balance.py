from sqlalchemy import Column, Integer, Float, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from ..core.database import Base

class StudentCourseBalance(Base):
    __tablename__ = "student_course_balances"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    balance = Column(Float, default=0.0)

    __table_args__ = (UniqueConstraint('student_id', 'course_id', name='_student_course_uc'),)

    student = relationship("Student", back_populates="course_balances")
    course = relationship("Course")
