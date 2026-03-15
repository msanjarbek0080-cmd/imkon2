from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from typing import Optional
import os
import base64

class ChangePasswordRequest(BaseModel):
    new_password: str

class UpdateUserRequest(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    mentor_share: Optional[float] = None
    active: Optional[bool] = None

class UploadFaceRequest(BaseModel):
    face_image: str  # Base64 encoded image

from ..core.database import get_db, SessionLocal
from ..core.security import get_password_hash
from ..schemas.user import UserRead
from ..models import User, Course, Payment, Student, Enrollment
from .deps import require_role, get_current_user, require_admin_or_mentor, require_admin_only
from ..models.user import UserRole

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/profile", response_model=UserRead)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Joriy foydalanuvchi profilini olish"""
    return current_user


@router.get("/me/courses")
def get_mentor_courses(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != UserRole.mentor:
        raise HTTPException(status_code=403, detail="Only mentors can access this endpoint")
    
    # Faqat o'chirilmagan kurslarni ko'rsatish
    courses = db.query(Course).filter(
        Course.mentor_id == current_user.id,
        Course.deleted_at == None
    ).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "price": c.price,
            "total_lessons": c.total_lessons,
        }
        for c in courses
    ]


@router.get("", response_model=list[UserRead], dependencies=[Depends(get_current_user)])
def list_users(db: Session = Depends(get_db)):
    # do not return soft-deleted users
    return db.query(User).filter(User.deleted_at == None).all()


@router.get("/{user_id}")
def get_user_detail(user_id: int, db: Session = Depends(get_db)):
    from datetime import datetime, timedelta
    
    user = db.get(User, user_id)
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Faqat o'chirilmagan kurslarni olish
    courses = db.query(Course).filter(
        Course.mentor_id == user_id,
        Course.deleted_at == None
    ).all()
    
    total_earned = 0.0
    last_month_earned = 0.0
    course_details = []
    
    # Bir oy oldingi sana
    one_month_ago = datetime.now() - timedelta(days=30)
    
    for course in courses:
        # Kursdan umumiy daromad (barcha vaqt uchun)
        total_payments = db.query(func.coalesce(func.sum(Payment.amount), 0)).join(
            Student, Payment.student_id == Student.id
        ).join(
            Enrollment, Student.id == Enrollment.student_id
        ).filter(
            Enrollment.course_id == course.id
        ).scalar() or 0
        
        # Oxirgi bir oy ichida kursdan daromad
        last_month_payments = db.query(func.coalesce(func.sum(Payment.amount), 0)).join(
            Student, Payment.student_id == Student.id
        ).join(
            Enrollment, Student.id == Enrollment.student_id
        ).filter(
            Enrollment.course_id == course.id,
            Payment.created_at >= one_month_ago
        ).scalar() or 0
        
        mentor_share = user.mentor_share or 0.4
        course_total_income = total_payments * mentor_share
        course_last_month_income = last_month_payments * mentor_share
        
        total_earned += course_total_income
        last_month_earned += course_last_month_income
        
        course_details.append({
            "id": course.id,
            "name": course.name,
            "price": course.price,
            "total_lessons": course.total_lessons,
            "total_income": round(course_total_income, 2),
            "last_month_income": round(course_last_month_income, 2),
            "total_payments": round(total_payments, 2),
            "last_month_payments": round(last_month_payments, 2)
        })
    
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "phone": user.phone,
        "role": user.role.value if user.role else "admin",
        "active": user.active,
        "mentor_share": user.mentor_share or 0.4,
        "courses": course_details,
        "total_earned": round(total_earned, 2),
        "last_month_earned": round(last_month_earned, 2),
    }


@router.put("/{user_id}", response_model=UserRead, dependencies=[Depends(require_admin_or_mentor())])
def update_user(user_id: int, payload: UpdateUserRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="User not found")
    
    changes = {}
    
    if payload.full_name:
        user.full_name = payload.full_name
        changes['full_name'] = payload.full_name
    
    if payload.phone is not None:
        user.phone = payload.phone
        changes['phone'] = payload.phone
    
    if payload.email is not None and payload.email.strip():
        # Email uniqueness check
        existing = db.query(User).filter(User.email == payload.email, User.id != user_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Bu email allaqachon ishlatilmoqda")
        user.email = payload.email
        changes['email'] = payload.email
    
    if payload.mentor_share is not None:
        old_share = user.mentor_share or 0.4
        user.mentor_share = payload.mentor_share
        changes['mentor_share'] = f"{old_share*100:.0f}% → {payload.mentor_share*100:.0f}%"
    
    if payload.active is not None:
        user.active = payload.active
        changes['active'] = "Faol" if payload.active else "Nofaol"
    
    db.commit()
    db.refresh(user)
    
    # Activity log qo'shish (alohida session-da)
    if changes:
        try:
            db_log = SessionLocal()
            from ..models import ActivityLog
            from ..services.activity_logger import log_activity
            log_activity(
                db=db_log,
                action="UPDATE",
                resource_type="user",
                user_id=current_user.id,
                details={"user_id": user_id, "changes": changes, "user_name": user.full_name}
            )
            db_log.close()
        except Exception as e:
            print(f"Activity log error (non-critical): {e}")
    
    return user


@router.delete("/{user_id}", dependencies=[Depends(require_admin_or_mentor())])
def delete_user(user_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Soft-delete a user. Only admin may remove other users (including mentors/managers).
    Mentors/managers themselves cannot delete users to avoid abuse.
    """
    # only admin is allowed to delete users
    if current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Only admin can delete users")

    user = db.get(User, user_id)
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="User not found")

    # set deleted_at timestamp (soft delete)
    from datetime import datetime
    user.deleted_at = datetime.utcnow()
    db.commit()
    # log activity
    try:
        from ..services.activity_logger import log_activity
        db_log = SessionLocal()
        log_activity(
            db=db_log,
            action="DELETE",
            resource_type="user",
            user_id=current_user.id,
            details={"user_id": user_id, "user_name": user.full_name}
        )
        db_log.close()
    except Exception as e:
        print(f"Activity log error (non-critical): {e}")

    return {"message": "User deleted"}


@router.post("/{user_id}/assign-course/{course_id}", dependencies=[Depends(require_admin_or_mentor())])
def assign_course_to_mentor(user_id: int, course_id: int, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    course = db.get(Course, course_id)
    
    if not user or not course:
        raise HTTPException(status_code=404, detail="User or course not found")
    
    if user.role.value != "mentor":
        raise HTTPException(status_code=400, detail="Only mentors can be assigned courses")
    
    course.mentor_id = user_id
    db.commit()
    db.refresh(course)
    return {"message": f"Course {course.name} assigned to {user.full_name}"}


@router.put("/{user_id}/change-password", dependencies=[Depends(require_admin_only())])
def change_user_password(user_id: int, request: ChangePasswordRequest, db: Session = Depends(get_db)):
    """Only admin can change other users' passwords"""
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if len(request.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    user.hashed_password = get_password_hash(request.new_password)
    db.commit()
    db.refresh(user)
    return {"message": "Password updated successfully"}


# ============ MENTOR YUZ RASMI BOSHQARISH ============

@router.post("/{user_id}/upload-face", dependencies=[Depends(require_admin_only())])
def upload_mentor_face(user_id: int, payload: UploadFaceRequest, db: Session = Depends(get_db)):
    """
    Admin tomonidan mentor yuz rasmini yuklash.
    Bu rasm keyinchalik mentor tasdiqlashida solishtirish uchun ishlatiladi.
    """
    user = db.get(User, user_id)
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi")
    
    if user.role != UserRole.mentor:
        raise HTTPException(status_code=400, detail="Faqat mentorlar uchun yuz rasmi yuklanishi mumkin")
    
    face_image = payload.face_image
    if not face_image:
        raise HTTPException(status_code=400, detail="Yuz rasmi taqdim etilmadi")
    
    try:
        # Rasmlar papkasini yaratish
        uploads_dir = os.path.join(os.path.dirname(__file__), '..', '..', 'uploads', 'mentor_faces')
        os.makedirs(uploads_dir, exist_ok=True)
        
        # Base64 dan rasmni saqlash
        image_data = face_image.split(',')[1] if ',' in face_image else face_image
        image_bytes = base64.b64decode(image_data)
        
        # Eski rasmni o'chirish (agar mavjud bo'lsa)
        if user.face_reference_image and os.path.exists(user.face_reference_image):
            try:
                os.remove(user.face_reference_image)
            except:
                pass
        
        # Yangi rasmni saqlash
        filename = f"mentor_{user_id}_face.jpg"
        face_image_path = os.path.join(uploads_dir, filename)
        
        with open(face_image_path, 'wb') as f:
            f.write(image_bytes)
        
        # Yuz mavjudligini tekshirish (DeepFace orqali)
        face_found = False
        detection_backends = ["opencv", "ssd", "mtcnn", "retinaface"]
        
        for backend in detection_backends:
            try:
                from deepface import DeepFace
                faces = DeepFace.extract_faces(
                    img_path=face_image_path,
                    detector_backend=backend,
                    enforce_detection=True
                )
                if faces and len(faces) > 0:
                    face_found = True
                    print(f"Yuz topildi ({backend} backend bilan)")
                    break
            except ValueError as e:
                print(f"{backend} backend bilan yuz topilmadi: {e}")
                continue
            except Exception as e:
                print(f"{backend} backend xatosi: {e}")
                continue
        
        # Agar hech qaysi backend bilan topilmasa, OpenCV Haar cascade bilan tekshirish
        if not face_found:
            try:
                import cv2
                img = cv2.imread(face_image_path)
                if img is not None:
                    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
                    face_cascade = cv2.CascadeClassifier(
                        cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
                    )
                    faces = face_cascade.detectMultiScale(
                        gray, 
                        scaleFactor=1.05,
                        minNeighbors=3,
                        minSize=(50, 50)
                    )
                    if len(faces) > 0:
                        face_found = True
                        print("Yuz topildi (Haar cascade bilan)")
            except Exception as e:
                print(f"Haar cascade xatosi: {e}")
        
        if not face_found:
            os.remove(face_image_path)
            raise HTTPException(
                status_code=400, 
                detail="Rasmda yuz topilmadi. Iltimos, yuzingiz to'liq va aniq ko'rinadigan rasm yuklang. Yaxshi yoritilgan joyda suratga oling."
            )
        
        # Bazaga yo'lni saqlash
        user.face_reference_image = face_image_path
        db.commit()
        
        return {
            "success": True,
            "message": f"Mentor {user.full_name} uchun yuz rasmi muvaffaqiyatli yuklandi",
            "face_image_path": face_image_path
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Rasmni saqlashda xato: {str(e)}")


@router.delete("/{user_id}/face", dependencies=[Depends(require_admin_only())])
def delete_mentor_face(user_id: int, db: Session = Depends(get_db)):
    """Mentor yuz rasmini o'chirish"""
    user = db.get(User, user_id)
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi")
    
    if not user.face_reference_image:
        raise HTTPException(status_code=400, detail="Mentor uchun yuz rasmi mavjud emas")
    
    # Faylni o'chirish
    if os.path.exists(user.face_reference_image):
        try:
            os.remove(user.face_reference_image)
        except:
            pass
    
    user.face_reference_image = None
    db.commit()
    
    return {"success": True, "message": "Yuz rasmi o'chirildi"}


@router.get("/{user_id}/face-status", dependencies=[Depends(get_current_user)])
def get_mentor_face_status(user_id: int, db: Session = Depends(get_db)):
    """Mentor yuz rasmi holati"""
    user = db.get(User, user_id)
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Foydalanuvchi topilmadi")
    
    has_face = bool(user.face_reference_image and os.path.exists(user.face_reference_image))
    
    return {
        "user_id": user_id,
        "full_name": user.full_name,
        "has_face_reference": has_face,
        "face_image_url": f"/api/uploads/mentor_faces/mentor_{user_id}_face.jpg" if has_face else None
    }


@router.get("/mentors/faces", dependencies=[Depends(require_admin_only())])
def get_all_mentors_face_status(db: Session = Depends(get_db)):
    """Barcha mentorlarning yuz rasmi holati"""
    mentors = db.query(User).filter(
        User.role == UserRole.mentor,
        User.deleted_at == None
    ).all()
    
    result = []
    for mentor in mentors:
        has_face = bool(mentor.face_reference_image and os.path.exists(mentor.face_reference_image))
        result.append({
            "user_id": mentor.id,
            "full_name": mentor.full_name,
            "email": mentor.email,
            "has_face_reference": has_face,
            "face_image_url": f"/api/uploads/mentor_faces/mentor_{mentor.id}_face.jpg" if has_face else None
        })
    
    return result
