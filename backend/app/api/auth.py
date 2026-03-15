from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..schemas.auth import LoginRequest, Token
from ..schemas.user import UserRead, UserCreate
from ..services import auth as auth_service
from ..core.database import get_db
from ..core.config import get_settings
from ..models.user import UserRole, User
from .deps import require_role, require_admin_or_mentor

router = APIRouter(prefix="/auth", tags=["auth"])
settings = get_settings()


@router.post("/login", response_model=Token)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = auth_service.authenticate_user(db, data.email, data.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
    token = auth_service.create_token_for_user(user)
    return Token(access_token=token)


@router.post(
    "/users",
    response_model=UserRead,
    dependencies=[Depends(require_admin_or_mentor())],
)
def create_user(payload: UserCreate, db: Session = Depends(get_db), current_user: User = Depends(require_admin_or_mentor())):
    # Only admin can create other admins
    if payload.role == UserRole.admin and current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Only admin can create other admins")
    
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Set default mentor_share if not provided and role is mentor
    mentor_share = payload.mentor_share
    if payload.role == UserRole.mentor and mentor_share is None:
        mentor_share = 0.4
    
    user = auth_service.create_user(
        db,
        email=payload.email,
        full_name=payload.full_name,
        password=payload.password,
        role=payload.role,
        mentor_share=mentor_share,
        phone=payload.phone,
    )
    return user
