import enum
from sqlalchemy import Column, Integer, ForeignKey, Date, Enum, String
from sqlalchemy.orm import relationship

from ..core.database import Base


class AttendanceStatus(str, enum.Enum):
    present = "present"
    absent = "absent"


class Attendance(Base):
    __tablename__ = "attendance"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    lesson_date = Column(Date, nullable=False)
    status = Column(Enum(AttendanceStatus, native_enum=False), nullable=False, default=AttendanceStatus.present)
    notes = Column(String, nullable=True)

    student = relationship("Student", back_populates="attendances")
    course = relationship("Course", back_populates="attendances")
