from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session, joinedload
from datetime import datetime, timezone

from ..core.database import get_db
from ..schemas.payment import PaymentCreate, PaymentRead, PaymentUpdate
from ..models import Payment, Student, User
from ..models.payment import PaymentMethod, PaymentHistory
from ..models.course import Course
from ..models.enrollment import Enrollment
from .deps import get_current_user, require_role
from ..services.activity_logger import log_activity
from ..models.user import UserRole

router = APIRouter(prefix="/payments", tags=["payments"], dependencies=[Depends(get_current_user)])


@router.post("", response_model=PaymentRead)
def create_payment(payload: PaymentCreate, request: Request, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    student = db.get(Student, payload.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Talabaning kurslarini olish
    student_enrollments = db.query(Enrollment).filter(
        Enrollment.student_id == payload.student_id
    ).all()
    
    # Agar talaba bir nechta kursga yozilgan bo'lsa, course_id majburiy
    if len(student_enrollments) > 1 and not payload.course_id:
        raise HTTPException(
            status_code=400, 
            detail="Talaba bir nechta kursga yozilgan. Qaysi kurs uchun to'lov qilayotganingizni tanlang."
        )
    
    # Agar bitta kurs bo'lsa, avtomatik o'sha kursni tanlash
    if len(student_enrollments) == 1 and not payload.course_id:
        payload.course_id = student_enrollments[0].course_id
    
    # course_id berilgan bo'lsa, talaba shu kursga yozilganmi tekshirish
    if payload.course_id:
        valid_enrollment = db.query(Enrollment).filter(
            Enrollment.student_id == payload.student_id,
            Enrollment.course_id == payload.course_id
        ).first()
        
        if not valid_enrollment:
            raise HTTPException(
                status_code=400, 
                detail="Talaba bu kursga yozilmagan"
            )

    # Mentor faqat o'z talabalaridan to'lov qabul qilishi mumkin
    if current_user.role == UserRole.mentor:
        mentor_courses = db.query(Course).filter(
            Course.mentor_id == current_user.id,
            Course.deleted_at == None
        ).all()
        
        if not mentor_courses:
            raise HTTPException(
                status_code=403, 
                detail="Sizda kurslar yo'q"
            )
        
        course_ids = [c.id for c in mentor_courses]
        
        # Agar course_id berilgan bo'lsa, shu mentor kursimi tekshirish
        if payload.course_id and payload.course_id not in course_ids:
            raise HTTPException(
                status_code=403, 
                detail="Bu kurs sizga tegishli emas"
            )
        
        # Talaba shu mentor kurslaridan biriga yozilganmi tekshirish
        student_enrolled = db.query(Enrollment).filter(
            Enrollment.student_id == payload.student_id,
            Enrollment.course_id.in_(course_ids)
        ).first()
        
        if not student_enrolled:
            raise HTTPException(
                status_code=403, 
                detail="Bu talaba sizning kurslaringizga yozilmagan. Faqat o'z talabalaringizdan to'lov qabul qilishingiz mumkin."
            )

    payment = Payment(
        student_id=payload.student_id, 
        course_id=payload.course_id,
        amount=payload.amount, 
        method=payload.method,
        created_by=current_user.id
    )
    
    # Kurs bo'yicha balansni yangilash yoki yaratish
    from ..models.student_course_balance import StudentCourseBalance
    scb = db.query(StudentCourseBalance).filter_by(student_id=payload.student_id, course_id=payload.course_id).first()
    if not scb:
        scb = StudentCourseBalance(student_id=payload.student_id, course_id=payload.course_id, balance=0.0)
        db.add(scb)
    old_course_balance = scb.balance
    scb.balance += payload.amount
    
    # Talabaning umumiy balansini yangilash
    old_student_balance = student.balance
    student.balance += payload.amount

    db.add(payment)
    db.commit()
    db.refresh(payment)
    
    # Kurs nomini olish
    course_name = None
    if payload.course_id:
        course = db.query(Course).filter(Course.id == payload.course_id).first()
        if course:
            course_name = course.name
    
    # Activity log
    log_activity(
        db=db,
        user_id=current_user.id,
        action="CREATE",
        resource_type="payment",
        resource_id=payment.id,
        details={
            "student_name": student.full_name,
            "course_name": course_name,
            "amount": float(payload.amount),
            "method": payload.method.value,
            "old_course_balance": float(old_course_balance),
            "new_course_balance": float(scb.balance),
            "old_student_balance": float(old_student_balance),
            "new_student_balance": float(student.balance)
        },
        request=request
    )
    
    # To'lov ma'lumotlarini student va yaratuvchi bilan birga yuklash
    payment_with_relations = db.query(Payment).options(
        joinedload(Payment.student),
        joinedload(Payment.course),
        joinedload(Payment.created_by_user)
    ).filter(Payment.id == payment.id).first()
    return payment_with_relations


@router.get("", response_model=list[PaymentRead])
def list_payments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = db.query(Payment).options(
        joinedload(Payment.student),
        joinedload(Payment.course),
        joinedload(Payment.created_by_user),
        joinedload(Payment.edited_by_user),
        joinedload(Payment.deleted_by_user),
        joinedload(Payment.history).joinedload(PaymentHistory.changed_by_user)
    ).filter(Payment.deleted_at == None)
    
    return query.all()


@router.get("/deleted", response_model=list[PaymentRead])
def list_deleted_payments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """O'chirilgan to'lovlar ro'yxati"""
    if current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Faqat adminlar o'chirilgan to'lovlarni ko'rishi mumkin")
    
    return db.query(Payment).options(
        joinedload(Payment.student),
        joinedload(Payment.created_by_user),
        joinedload(Payment.edited_by_user),
        joinedload(Payment.deleted_by_user),
        joinedload(Payment.history).joinedload(PaymentHistory.changed_by_user)
    ).filter(Payment.deleted_at != None).all()


@router.put("/{payment_id}", response_model=PaymentRead)
def update_payment(payment_id: int, payload: PaymentUpdate, request: Request, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """To'lovni tahrirlash (admin va mentor - o'ziga biriktirilgan talabalarning to'lovlari)"""
    payment = db.query(Payment).options(
        joinedload(Payment.student),
        joinedload(Payment.created_by_user)
    ).filter(Payment.id == payment_id).first()
    
    if not payment:
        raise HTTPException(status_code=404, detail="To'lov topilmadi")
    
    # Mentor ruxsatini tekshirish
    if current_user.role == UserRole.mentor:
        mentor_courses = db.query(Course).filter(
            Course.mentor_id == current_user.id,
            Course.deleted_at == None
        ).all()
        
        if not mentor_courses:
            raise HTTPException(
                status_code=403, 
                detail="Siz kurslarga ega emassiz"
            )
        
        course_ids = [c.id for c in mentor_courses]
        
        # Talaba shu kurslardan biriga yozilganmi tekshirish
        student_enrolled = db.query(Enrollment).filter(
            Enrollment.student_id == payment.student_id,
            Enrollment.course_id.in_(course_ids)
        ).first()
        
        if not student_enrolled:
            raise HTTPException(
                status_code=403, 
                detail="Siz faqat o'ziga biriktirilgan talabalarning to'lovlarini tahrirlasizlar ola olasiz"
            )
    elif current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Siz bu operatsiyani bajarolmaysiz")
    
    student = payment.student
    old_amount = payment.amount
    old_method = payment.method
    
    # Zaxira nusxasini saqlash
    history = PaymentHistory(
        payment_id=payment.id,
        old_amount=old_amount,
        old_method=old_method,
        old_student_id=payment.student_id,
        action="edit",
        changed_by=current_user.id
    )
    db.add(history)
    
    # Talaba balansini yangilash (eski summani ayirib, yangi summani qo'shish)
    if payload.amount is not None and payload.amount != old_amount:
        # Eski summani balansdan ayirish
        student.balance -= old_amount
        # Yangi summani balansga qo'shish
        student.balance += payload.amount
        payment.amount = payload.amount
    
    if payload.method is not None:
        payment.method = payload.method
    
    # Tahrirlash ma'lumotlarini saqlash
    payment.edited_by = current_user.id
    payment.edited_at = datetime.now(timezone.utc)
    
    db.commit()
    db.refresh(payment)
    
    # Activity log
    log_activity(
        db=db,
        user_id=current_user.id,
        action="UPDATE",
        resource_type="payment",
        resource_id=payment.id,
        details={
            "student_name": student.full_name,
            "old_amount": float(old_amount),
            "new_amount": float(payment.amount),
            "old_method": old_method.value if old_method else None,
            "new_method": payment.method.value if payment.method else None,
            "balance_after": float(student.balance)
        },
        request=request
    )
    
    # Yangilangan to'lovni qaytarish
    payment_with_relations = db.query(Payment).options(
        joinedload(Payment.student),
        joinedload(Payment.created_by_user),
        joinedload(Payment.edited_by_user),
        joinedload(Payment.history).joinedload(PaymentHistory.changed_by_user)
    ).filter(Payment.id == payment.id).first()
    
    return payment_with_relations


@router.delete("/{payment_id}")
def delete_payment(payment_id: int, request: Request, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """To'lovni o'chirish (admin va mentor - o'ziga biriktirilgan talabalarning to'lovlari)"""
    payment = db.query(Payment).options(
        joinedload(Payment.student)
    ).filter(Payment.id == payment_id, Payment.deleted_at == None).first()
    
    if not payment:
        raise HTTPException(status_code=404, detail="To'lov topilmadi")
    
    # Mentor ruxsatini tekshirish
    if current_user.role == UserRole.mentor:
        mentor_courses = db.query(Course).filter(
            Course.mentor_id == current_user.id,
            Course.deleted_at == None
        ).all()
        
        if not mentor_courses:
            raise HTTPException(
                status_code=403, 
                detail="Siz kurslarga ega emassiz"
            )
        
        course_ids = [c.id for c in mentor_courses]
        
        # Talaba shu kurslardan biriga yozilganmi tekshirish
        student_enrolled = db.query(Enrollment).filter(
            Enrollment.student_id == payment.student_id,
            Enrollment.course_id.in_(course_ids)
        ).first()
        
        if not student_enrolled:
            raise HTTPException(
                status_code=403, 
                detail="Siz faqat o'ziga biriktirilgan talabalarning to'lovlarini o'chishi olasiz"
            )
    elif current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Siz bu operatsiyani bajarolmaysiz")
    
    student = payment.student
    
    # Zaxira nusxasini saqlash
    history = PaymentHistory(
        payment_id=payment.id,
        old_amount=payment.amount,
        old_method=payment.method,
        old_student_id=payment.student_id,
        action="delete",
        changed_by=current_user.id
    )
    db.add(history)
    
    # Talaba balansidan to'lov summasini ayirish
    student.balance -= payment.amount
    
    # Soft delete
    payment.deleted_at = datetime.now(timezone.utc)
    payment.deleted_by = current_user.id
    
    db.commit()
    
    # Activity log
    log_activity(
        db=db,
        user_id=current_user.id,
        action="DELETE",
        resource_type="payment",
        resource_id=payment.id,
        details={
            "student_name": student.full_name,
            "amount": float(payment.amount),
            "method": payment.method.value,
            "balance_after": float(student.balance)
        },
        request=request
    )
    
    # Kurs bo'yicha balansdan pul ayirish
    from ..models.student_course_balance import StudentCourseBalance
    scb = db.query(StudentCourseBalance).filter_by(student_id=payment.student_id, course_id=payment.course_id).first()
    if scb:
        scb.balance -= payment.amount
        db.commit()
    return {"success": True, "message": "To'lov o'chirildi"}


@router.post("/{payment_id}/restore", response_model=PaymentRead)
def restore_payment(payment_id: int, request: Request, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """O'chirilgan to'lovni tiklash (admin va mentor - o'ziga biriktirilgan talabalarning to'lovlari)"""
    payment = db.query(Payment).options(
        joinedload(Payment.student)
    ).filter(Payment.id == payment_id, Payment.deleted_at != None).first()
    
    if not payment:
        raise HTTPException(status_code=404, detail="O'chirilgan to'lov topilmadi")
    
    # Mentor ruxsatini tekshirish
    if current_user.role == UserRole.mentor:
        mentor_courses = db.query(Course).filter(
            Course.mentor_id == current_user.id,
            Course.deleted_at == None
        ).all()
        
        if not mentor_courses:
            raise HTTPException(
                status_code=403, 
                detail="Siz kurslarga ega emassiz"
            )
        
        course_ids = [c.id for c in mentor_courses]
        
        # Talaba shu kurslardan biriga yozilganmi tekshirish
        student_enrolled = db.query(Enrollment).filter(
            Enrollment.student_id == payment.student_id,
            Enrollment.course_id.in_(course_ids)
        ).first()
        
        if not student_enrolled:
            raise HTTPException(
                status_code=403, 
                detail="Siz faqat o'ziga biriktirilgan talabalarning to'lovlarini tiklay olasiz"
            )
    elif current_user.role != UserRole.admin:
        raise HTTPException(status_code=403, detail="Siz bu operatsiyani bajarolmaysiz")
    
    student = payment.student
    
    # Talaba balansiga to'lov summasini qaytarish
    student.balance += payment.amount
    
    # Restore
    payment.deleted_at = None
    payment.deleted_by = None
    
    db.commit()
    db.refresh(payment)
    
    # Activity log
    log_activity(
        db=db,
        user_id=current_user.id,
        action="RESTORE",
        resource_type="payment",
        resource_id=payment.id,
        details={
            "student_name": student.full_name,
            "amount": float(payment.amount),
            "balance_after": float(student.balance)
        },
        request=request
    )
    
    # Qaytarilgan to'lovni yuklash
    payment_with_relations = db.query(Payment).options(
        joinedload(Payment.student),
        joinedload(Payment.created_by_user),
        joinedload(Payment.edited_by_user),
        joinedload(Payment.history).joinedload(PaymentHistory.changed_by_user)
    ).filter(Payment.id == payment.id).first()
    
    return payment_with_relations


@router.get("/{payment_id}/history")
def get_payment_history(payment_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """To'lovning o'zgarish tarixini ko'rish"""
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    
    if not payment:
        raise HTTPException(status_code=404, detail="To'lov topilmadi")
    
    # Mentor ruxsatini tekshirish
    if current_user.role == UserRole.mentor:
        mentor_courses = db.query(Course).filter(
            Course.mentor_id == current_user.id,
            Course.deleted_at == None
        ).all()
        
        if not mentor_courses:
            raise HTTPException(
                status_code=403, 
                detail="Siz kurslarga ega emassiz"
            )
        
        course_ids = [c.id for c in mentor_courses]
        
        # Talaba shu kurslardan biriga yozilganmi tekshirish
        student_enrolled = db.query(Enrollment).filter(
            Enrollment.student_id == payment.student_id,
            Enrollment.course_id.in_(course_ids)
        ).first()
        
        if not student_enrolled:
            raise HTTPException(
                status_code=403, 
                detail="Siz faqat o'ziga biriktirilgan talabalarning to'lovlari tarixini ko'rishi olasiz"
            )
    
    # To'lovning tarixini olish
    history = db.query(PaymentHistory).options(
        joinedload(PaymentHistory.changed_by_user)
    ).filter(
        PaymentHistory.payment_id == payment_id
    ).order_by(PaymentHistory.created_at.desc()).all()
    
    return history
