from typing import Optional
from sqlalchemy.orm import Session

from ..core.security import verify_password, get_password_hash, create_access_token
from ..models import User, UserRole


def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
    # Faqat o'chirilmagan foydalanuvchilarni tekshirish
    user = db.query(User).filter(
        User.email == email,
        User.deleted_at == None
    ).first()
    if not user or not verify_password(password, user.hashed_password):
        return None
    return user


def create_user(db: Session, *, email: str, full_name: str, password: str, role: UserRole, mentor_share: Optional[float] = None, phone: Optional[str] = None) -> User:
    hashed_password = get_password_hash(password)
    user = User(email=email, full_name=full_name, phone=phone, hashed_password=hashed_password, role=role, mentor_share=mentor_share)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def create_token_for_user(user: User) -> str:
    return create_access_token({"sub": str(user.id), "role": user.role.value})
