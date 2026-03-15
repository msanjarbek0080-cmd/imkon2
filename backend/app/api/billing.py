from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, date

from ..core.database import get_db
from ..services.billing import calculate_monthly_billing, get_billing_preview
from .deps import require_role, get_current_user
from ..models.user import UserRole
from ..models import User, Course, Payment, Student
from ..models.enrollment import Enrollment

router = APIRouter(prefix="/billing", tags=["billing"])


@router.get("/preview", dependencies=[Depends(require_role(UserRole.admin, UserRole.manager))])
def get_monthly_billing_preview(
    db: Session = Depends(get_db),
    month: Optional[int] = Query(None, description="Oy raqami (1-12)"),
    year: Optional[int] = Query(None, description="Yil")
):
    """
    Oylik to'lov hisobini ko'rish (hali bajarmasdan)
    Talabalarning to'lovlari + Mentorlarning daromadlari
    """
    from sqlalchemy import extract
    
    # Joriy oy va yil
    today = date.today()
    target_month = month or today.month
    target_year = year or today.year
    
    try:
        preview = get_billing_preview()
        
        # Mentorlarning daromadlarini hisoblash
        mentor_earnings = {}
        
        # Oylik to'lovlarni filtrirovat qiling
        monthly_payments = db.query(Payment).filter(
            extract('month', Payment.created_at) == target_month,
            extract('year', Payment.created_at) == target_year,
            Payment.deleted_at == None
        ).all()
        
        total_charges = sum(p.amount for p in monthly_payments)
        
        # Faqat oylik ko'rsatkich
        for payment in monthly_payments:
            student = db.query(Student).filter(Student.id == payment.student_id).first()
            # Payment dan course_id orqali to'g'ri courseni olish
            course = db.query(Course).filter(Course.id == payment.course_id).first() if payment.course_id else None
            
            if course and course.mentor_id:
                mentor = db.query(User).filter(User.id == course.mentor_id).first()
                if mentor:
                    mentor_share = mentor.mentor_share or 0.4
                    mentor_earned = payment.amount * mentor_share
                    
                    if mentor.id not in mentor_earnings:
                        mentor_earnings[mentor.id] = {
                            'mentor_name': mentor.full_name,
                            'mentor_share_percent': round(mentor_share * 100, 0),
                            'total_earned': 0
                        }
                    mentor_earnings[mentor.id]['total_earned'] += mentor_earned
        
        return {
            "status": "success",
            "month": target_month,
            "year": target_year,
            "preview": preview,
            "total_students": len(preview),
            "total_charges": total_charges,
            "mentor_earnings": mentor_earnings
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Billing preview error: {str(e)}")


@router.post("/process", dependencies=[Depends(require_role(UserRole.admin, UserRole.manager))])
def process_monthly_billing(db: Session = Depends(get_db)):
    """
    Oylik to'lovlarni bajarish + Mentorlarning daromadlarini qayd etish
    """
    try:
        results = calculate_monthly_billing()
        
        # Mentorlarning daromadlarini hisoblash
        mentor_earnings = {}
        for item in results:
            course = db.query(Course).filter(Course.id == item['course_id']).first()
            if course and course.mentor_id:
                mentor = db.query(User).filter(User.id == course.mentor_id).first()
                if mentor:
                    mentor_share = mentor.mentor_share or 0.4
                    mentor_earned = item['charge_amount'] * mentor_share
                    
                    if mentor.id not in mentor_earnings:
                        mentor_earnings[mentor.id] = {
                            'mentor_name': mentor.full_name,
                            'mentor_share_percent': round(mentor_share * 100, 0),
                            'total_earned': 0
                        }
                    mentor_earnings[mentor.id]['total_earned'] += mentor_earned
        
        return {
            "status": "success",
            "message": "Oylik to'lovlar muvaffaqiyatli bajarildi",
            "processed_students": len(results),
            "total_charges": sum(item['charge_amount'] for item in results),
            "mentor_earnings": mentor_earnings,
            "details": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Billing process error: {str(e)}")


@router.get("/history", dependencies=[Depends(require_role(UserRole.admin, UserRole.manager))])
def get_billing_history(
    db: Session = Depends(get_db),
    month: Optional[int] = Query(None, description="Oy raqami (1-12)"),
    year: Optional[int] = Query(None, description="Yil")
):
    """
    To'lov tarixi oylik filtri bilan
    """
    from sqlalchemy import desc, extract
    
    # Joriy oy va yil
    today = date.today()
    target_month = month or today.month
    target_year = year or today.year
    
    # Oylik to'lovlarni filtrirovat qiling
    recent_payments = db.query(Payment).filter(
        extract('month', Payment.created_at) == target_month,
        extract('year', Payment.created_at) == target_year,
        Payment.deleted_at == None
    ).order_by(desc(Payment.created_at)).all()
    
    history = []
    for payment in recent_payments:
        student = db.get(Student, payment.student_id)
        history.append({
            'id': payment.id,
            'student_name': student.full_name if student else f"Student #{payment.student_id}",
            'amount': float(payment.amount),
            'method': payment.method,
            'created_at': payment.created_at.isoformat() if payment.created_at else None
        })
    
    return {
        "status": "success",
        "month": target_month,
        "year": target_year,
        "history": history
    }


@router.get("/mentor-salary")
def get_mentor_salary_calculation(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    month: Optional[int] = Query(None, description="Oy raqami (1-12)"),
    year: Optional[int] = Query(None, description="Yil")
):
    """
    Mentorlar uchun oylik hisob-kitob:
    - Mentor oyligi (talabalarning monthly_rate asosida)
    - Mentor o'zi qabul qilgan to'lovlar
    - Admin/Manager qabul qilgan to'lovlar
    - Farq (qaytarish yoki olish kerak)
    
    MUHIM: Mentor oyligi faqat talabalarning belgilangan oylik to'lovi (monthly_rate) 
    asosida hisoblanadi. Agar talaba ortiqcha to'lasa, bu ortiqcha summa mentor 
    oyligiga ta'sir qilmaydi - faqat talaba balansida qoladi.
    """
    from sqlalchemy import extract
    
    # Joriy oy va yil
    today = date.today()
    target_month = month or today.month
    target_year = year or today.year
    
    # Barcha mentorlarni olish
    mentors = db.query(User).filter(
        User.role == UserRole.mentor,
        User.deleted_at == None
    ).all()
    
    result = []
    
    for mentor in mentors:
        # Mentor kurslari
        mentor_courses = db.query(Course).filter(
            Course.mentor_id == mentor.id,
            Course.deleted_at == None
        ).all()
        
        if not mentor_courses:
            continue
        
        course_ids = [c.id for c in mentor_courses]
        
        # Mentor kurslaridagi talabalar (enrollment orqali)
        enrollments = db.query(Enrollment).filter(
            Enrollment.course_id.in_(course_ids)
        ).all()
        
        student_ids = list(set([e.student_id for e in enrollments]))
        
        if not student_ids:
            continue
        
        # Talabalarni olish (monthly_rate uchun)
        students = db.query(Student).filter(
            Student.id.in_(student_ids),
            Student.deleted_at == None
        ).all()
        
        # Jami oylik to'lov miqdori (barcha talabalarning monthly_rate yig'indisi)
        total_monthly_rate = sum(s.monthly_rate or 0 for s in students)
        
        # Oy bo'yicha to'lovlar (faqat shu mentor kurslari uchun)
        payments_query = db.query(Payment).filter(
            Payment.student_id.in_(student_ids),
            Payment.course_id.in_(course_ids),  # Qo'shimcha: faqat shu mentor kurslari uchun
            Payment.deleted_at == None,
            extract('month', Payment.created_at) == target_month,
            extract('year', Payment.created_at) == target_year
        ).all()
        
        # Mentor o'zi qabul qilgan to'lovlar
        mentor_collected = sum(
            p.amount for p in payments_query if p.created_by == mentor.id
        )
        
        # Admin/Manager qabul qilgan to'lovlar
        others_collected = sum(
            p.amount for p in payments_query if p.created_by != mentor.id
        )
        
        # Jami tushum (haqiqiy to'lovlar)
        total_collected = mentor_collected + others_collected
        
        # Mentor ulushi (oyligi)
        mentor_share = mentor.mentor_share or 0.4
        mentor_salary = total_collected * mentor_share  # Haqiqiy tushum asosida!
        
        # Markaz ulushi - jami tushum dan
        center_share = total_collected * (1 - mentor_share)
        
        # Ortiqcha to'lov (belgilangan oylikdan ko'p to'lagan hollarda)
        overpayment = max(0, total_collected - total_monthly_rate)
        
        # Hisob-kitob:
        # Mentor oyligi = jami tushum × ulushi %
        # Mentor haqiqatda olishi kerak = jami tushum × ulushi %
        # Farq = mentor olgan - olishi kerak
        difference = mentor_collected - mentor_salary
        
        result.append({
            'mentor_id': mentor.id,
            'mentor_name': mentor.full_name,
            'mentor_share_percent': round(mentor_share * 100),
            'courses': [c.name for c in mentor_courses],
            'students_count': len(students),
            'total_monthly_rate': round(total_monthly_rate, 2),
            'total_collected': round(total_collected, 2),
            'overpayment': round(overpayment, 2),
            'mentor_collected': round(mentor_collected, 2),
            'others_collected': round(others_collected, 2),
            'mentor_salary': round(mentor_salary, 2),
            'center_share': round(center_share, 2),
            'difference': round(difference, 2),
            'action': 'qaytarish' if difference > 0 else 'olish' if difference < 0 else 'hisob teng',
            'action_amount': abs(round(difference, 2))
        })
    
    return {
        "status": "success",
        "month": target_month,
        "year": target_year,
        "mentors": result,
        "summary": {
            "total_mentors": len(result),
            "total_collected": sum(m['total_collected'] for m in result),
            "total_mentor_salary": sum(m['mentor_salary'] for m in result),
            "total_center_share": sum(m['center_share'] for m in result)
        }
    }