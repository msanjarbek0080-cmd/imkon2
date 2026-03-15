from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
import calendar

from ..models import Student, Enrollment, Course, Payment
from ..core.database import SessionLocal


def calculate_monthly_billing():
    """
    Har oy uchun avtomatik to'lov hisobini yaratish
    - Birinchi oy: qolgan darslar uchun proporsional hisob
    - Keyingi oylar: to'liq oylik narx
    """
    db = SessionLocal()
    try:
        current_date = datetime.now()
        
        # Faqat o'chirilmagan talabalar va enrollmentlarni olish
        enrollments = db.query(Enrollment).join(
            Student, Enrollment.student_id == Student.id
        ).join(
            Course, Enrollment.course_id == Course.id
        ).filter(
            Student.deleted_at.is_(None)
        ).all()
        
        billing_results = []
        
        for enrollment in enrollments:
            student = db.get(Student, enrollment.student_id)
            course = db.get(Course, enrollment.course_id)
            
            if not student or not course:
                continue
            
            # Enrollment sanasini olish
            enrollment_date = enrollment.created_at if enrollment.created_at else current_date
            
            # Necha oy o'tganini hisoblash
            months_since_enrollment = (current_date.year - enrollment_date.year) * 12 + (current_date.month - enrollment_date.month)
            
            # Birinchi oyda: proporsional, keyingi oylarda: to'liq
            if months_since_enrollment == 0:
                # Birinchi oy - qolgan darslar uchun hisob (bu allaqachon create_student da bajarilgan)
                # Shuning uchun birinchi oyda billing qilmaymiz
                continue
            else:
                # Keyingi oylar: to'liq oylik narx
                monthly_charge = student.monthly_rate
            
            # Talaba balansidan ayirish
            student.balance -= monthly_charge
            
            billing_results.append({
                'student_id': student.id,
                'student_name': student.full_name,
                'course_id': course.id,
                'course_name': course.name,
                'charge_amount': monthly_charge,
                'months_since_enrollment': months_since_enrollment,
                'new_balance': student.balance
            })
        
        db.commit()
        return billing_results
        
    except Exception as e:
        db.rollback()
        raise e
    finally:
        db.close()


def calculate_student_monthly_charge(student_id: int, course_id: int, db: Session):
    """
    Bitta talaba uchun oylik to'lovni hisoblash
    """
    enrollment = db.query(Enrollment).filter(
        Enrollment.student_id == student_id,
        Enrollment.course_id == course_id
    ).first()
    
    if not enrollment:
        return 0
    
    student = db.get(Student, student_id)
    course = db.get(Course, course_id)
    if not course or not student:
        return 0
    
    current_date = datetime.now()
    enrollment_date = enrollment.created_at if hasattr(enrollment, 'created_at') else current_date
    
    # Birinchi oyda yozilgan talabalarni aniqlash
    months_since_enrollment = (current_date.year - enrollment_date.year) * 12 + (current_date.month - enrollment_date.month)
    
    if months_since_enrollment == 0:
        # Birinchi oy: faqat qolgan darslar uchun hisob
        remaining_lessons = course.total_lessons - (enrollment.starting_lesson - 1)
        monthly_charge = (student.monthly_rate / course.total_lessons) * remaining_lessons
    else:
        # Keyingi oylar: talabaning oylik narxi
        monthly_charge = student.monthly_rate
    
    return monthly_charge


def get_billing_preview():
    """
    Joriy oy uchun to'lov hisobini ko'rish (hali bajarmasdan)
    """
    db = SessionLocal()
    try:
        current_date = datetime.now()
        enrollments = db.query(Enrollment).join(Student).join(Course).all()
        
        preview_results = []
        
        for enrollment in enrollments:
            student = db.get(Student, enrollment.student_id)
            course = db.get(Course, enrollment.course_id)
            
            if not student or not course:
                continue
            
            enrollment_date = enrollment.created_at if hasattr(enrollment, 'created_at') else current_date
            months_since_enrollment = (current_date.year - enrollment_date.year) * 12 + (current_date.month - enrollment_date.month)
            
            # Birinchi oyning to'lovini hisoblash (qolgan darslar uchun)
            remaining_lessons = course.total_lessons - (enrollment.starting_lesson - 1)
            first_month_charge = (student.monthly_rate / course.total_lessons) * remaining_lessons
            
            # Bu oyning to'lovini hisoblash
            if months_since_enrollment == 0:
                monthly_charge = first_month_charge
            else:
                monthly_charge = student.monthly_rate
            
            # Joriy oy uchun to'lovlarni hisobga olish
            from sqlalchemy import extract
            current_month_payments = db.query(Payment).filter(
                Payment.student_id == student.id,
                Payment.course_id == course.id,
                extract('month', Payment.created_at) == current_date.month,
                extract('year', Payment.created_at) == current_date.year,
                Payment.deleted_at.is_(None)
            ).all()
            
            paid_this_month = sum(p.amount for p in current_month_payments)
            
            # Haqiqiy qarzni hisoblash (oylik to'lov - bu oy to'langan summa)
            # Agar ortiqcha to'lov bo'lsa, qarz 0 bo'ladi
            if paid_this_month >= monthly_charge:
                actual_monthly_debt = 0  # Qarz yo'q, to'liq to'langan
            else:
                actual_monthly_debt = monthly_charge - paid_this_month  # Qolgan qarz
            
            # Kurs bo'yicha balansni olish
            from ..models.student_course_balance import StudentCourseBalance
            scb = db.query(StudentCourseBalance).filter_by(
                student_id=student.id, 
                course_id=course.id
            ).first()
            course_balance = scb.balance if scb else 0.0
            
            # Joriy balansni to'g'ri hisoblash
            # Agar qarz bor bo'lsa, qarzni ko'rsatamiz
            # Agar ortiqcha to'lov bo'lsa, ortiqchasini ko'rsatamiz
            if paid_this_month >= monthly_charge:
                # Ortiqcha to'lov bor
                current_balance = paid_this_month - monthly_charge
            else:
                # Qarz bor
                current_balance = actual_monthly_debt
            
            preview_results.append({
                'student_id': student.id,
                'student_name': student.full_name,
                'course_id': course.id,
                'course_name': course.name,
                'monthly_rate': student.monthly_rate,
                'current_balance': current_balance,  # To'g'ri hisoblangan joriy balans
                'course_balance': course_balance,   # Kurs bo'yicha balans
                'monthly_charge': monthly_charge,
                'paid_this_month': paid_this_month,
                'actual_monthly_debt': actual_monthly_debt,
                'first_month_charge': first_month_charge,
                'this_month_charge': monthly_charge,
                'new_balance': current_balance,
                'months_since_enrollment': months_since_enrollment
            })
        
        return preview_results
        
    finally:
        db.close()