from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    user_name = Column(String(100), nullable=False)
    user_role = Column(String(20), nullable=False)
    action = Column(String(100), nullable=False)  # CREATE, UPDATE, DELETE, RESTORE, etc.
    resource_type = Column(String(50), nullable=False)  # student, payment, course, user, etc.
    resource_id = Column(Integer, nullable=True)  # ID of affected resource
    details = Column(Text, nullable=True)  # JSON or text details about the action
    ip_address = Column(String(45), nullable=True)  # User's IP address
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User")