from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from sqlalchemy.sql import func
from datetime import datetime

from ..core.database import get_db
from ..schemas.student import StudentCreate, StudentRead, StudentUpdate
from ..models import Student, Enrollment, Course, Payment
from ..services.finance import compute_debt
from .deps import require_role, get_current_user
from ..models.user import UserRole
from ..services.activity_logger import log_activity

router = APIRouter(prefix="/students", tags=["students"])


@router.post("", response_model=StudentRead, dependencies=[Depends(require_role(UserRole.admin, UserRole.manager, UserRole.mentor))])
def create_student(payload: StudentCreate, request: Request, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    course = db.get(Course, payload.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    student = Student(
        full_name=payload.full_name, 
        phone=payload.phone,
        monthly_rate=payload.monthly_rate
    )
    db.add(student)
    db.flush()

    enrollment = Enrollment(student_id=student.id, course_id=course.id, starting_lesson=payload.starting_lesson)
    db.add(enrollment)

    debt = compute_debt(student, course, payload.starting_lesson)
    student.balance -= debt

    db.commit()
    db.refresh(student)
    
    # Activity log
    log_activity(
        db=db,
        user_id=current_user.id,
        action="CREATE",
        resource_type="student",
        resource_id=student.id,
        details={
            "student_name": student.full_name,
            "student_phone": student.phone,
            "course_name": course.name,
            "starting_lesson": payload.starting_lesson,
            "initial_debt": float(debt),
            "monthly_rate": float(payload.monthly_rate)
        },
        request=request
    )
    
    return student


@router.put("/{student_id}", response_model=StudentRead, dependencies=[Depends(require_role(UserRole.admin))])
def update_student(student_id: int, payload: StudentUpdate, request: Request, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    student = db.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    old_data = {
        "full_name": student.full_name,
        "phone": student.phone,
        "monthly_rate": float(student.monthly_rate)
    }
    
    # Faqat berilgan maydonlarni yangilash
    if payload.full_name is not None:
        student.full_name = payload.full_name
    if payload.phone is not None:
        student.phone = payload.phone
    if payload.monthly_rate is not None:
        student.monthly_rate = payload.monthly_rate
    
    db.commit()
    db.refresh(student)
    
    # Activity log
    log_activity(
        db=db,
        user_id=current_user.id,
        action="UPDATE",
        resource_type="student",
        resource_id=student.id,
        details={
            "old_data": old_data,
            "new_data": {
                "full_name": student.full_name,
                "phone": student.phone,
                "monthly_rate": float(student.monthly_rate)
            }
        },
        request=request
    )
    
    return student


@router.delete("/{student_id}", dependencies=[Depends(require_role(UserRole.admin, UserRole.manager))])
def delete_student(student_id: int, request: Request, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    student = db.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Soft delete - faqat deleted_at sanasini o'rnatish
    student.deleted_at = datetime.now()
    db.commit()
    
    # Activity log
    log_activity(
        db=db,
        user_id=current_user.id,
        action="DELETE",
        resource_type="student",
        resource_id=student.id,
        details={
            "student_name": student.full_name,
            "student_phone": student.phone,
            "balance_at_deletion": float(student.balance)
        },
        request=request
    )
    
    return {"message": "Student soft deleted successfully"}


@router.get("/deleted", dependencies=[Depends(require_role(UserRole.admin))])
def list_deleted_students(db: Session = Depends(get_db)):
    """
    Faqat admin ko'ra oladigan o'chirilgan talabalar ro'yxati
    """
    deleted_students = db.query(Student).filter(Student.deleted_at.isnot(None)).all()
    
    result = []
    for student in deleted_students:
        # O'chirilgan talabalar uchun ham enrollmentlarni ko'rsatish
        enrollments = db.query(Enrollment).join(Course).filter(Enrollment.student_id == student.id).all()
        enrollment_data = []
        for enrollment in enrollments:
            course = db.get(Course, enrollment.course_id)
            enrollment_data.append({
                'id': enrollment.id,
                'course_id': enrollment.course_id,
                'starting_lesson': enrollment.starting_lesson,
                'course_name': course.name if course else 'Unknown'
            })
        
        student_dict = {
            'id': student.id,
            'full_name': student.full_name,
            'phone': student.phone,
            'balance': student.balance,
            'deleted_at': student.deleted_at.isoformat() if student.deleted_at else None,
            'enrollments': enrollment_data
        }
        result.append(student_dict)
    
    return result


@router.post("/{student_id}/restore", dependencies=[Depends(require_role(UserRole.admin))])
def restore_student(student_id: int, request: Request, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """
    Faqat admin o'chirilgan talabani tiklashi mumkin
    """
    student = db.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    if student.deleted_at is None:
        raise HTTPException(status_code=400, detail="Student is not deleted")
    
    # Talabani tiklash
    student.deleted_at = None
    db.commit()
    
    # Activity log
    log_activity(
        db=db,
        user_id=current_user.id,
        action="RESTORE",
        resource_type="student",
        resource_id=student.id,
        details={
            "student_name": student.full_name,
            "student_phone": student.phone
        },
        request=request
    )
    
    return {"message": "Student restored successfully"}


@router.get("/{student_id}/courses", dependencies=[Depends(get_current_user)])
def get_student_courses(student_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """
    Talabaning yozilgan kurslarini va har bir kurs uchun qarzni olish
    """
    student = db.get(Student, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Talabaning barcha enrollmentlarini olish
    enrollments = db.query(Enrollment).filter(
        Enrollment.student_id == student_id
    ).all()
    
    courses = []
    for enrollment in enrollments:
        course = db.get(Course, enrollment.course_id)
        if course and course.deleted_at is None:
            mentor_name = None
            if course.mentor:
                mentor_name = course.mentor.full_name
            
            # Shu kurs uchun qarzni hisoblash
            total_lessons = course.total_lessons or 13
            monthly_rate = student.monthly_rate or 0
            per_lesson = float(monthly_rate) / float(total_lessons)
            starting_lesson = max(1, enrollment.starting_lesson or 1)
            remaining_lessons = total_lessons - starting_lesson + 1
            course_debt = round(per_lesson * remaining_lessons, 2)
            
            # Shu kurs uchun qilingan to'lovlarni olish
            course_payments = db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
                Payment.student_id == student_id,
                Payment.course_id == course.id,
                Payment.deleted_at == None
            ).scalar() or 0
            
            # Kurs qoldig'i (qarz - to'lovlar)
            course_balance = float(course_payments) - course_debt
            
            courses.append({
                'id': course.id,
                'name': course.name,
                'mentor_name': mentor_name,
                'branch': course.branch,
                'debt': course_debt,  # Kurs uchun hisoblangan qarz
                'paid': float(course_payments),  # Shu kursga to'langan
                'balance': course_balance,  # Qoldiq (manfiy = qarz)
                'starting_lesson': starting_lesson,
                'total_lessons': total_lessons
            })
    
    return courses


@router.get("/{student_id}", response_model=StudentRead, dependencies=[Depends(get_current_user)])
def get_student(student_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    student = db.query(Student).filter(Student.id == student_id, Student.deleted_at.is_(None)).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Mentor faqat o'z talabalarini ko'ra oladi
    if current_user.role == UserRole.mentor:
        mentor_courses = db.query(Course).filter(Course.mentor_id == current_user.id, Course.deleted_at.is_(None)).all()
        course_ids = [c.id for c in mentor_courses]
        
        student_enrollment = db.query(Enrollment).filter(
            Enrollment.student_id == student_id,
            Enrollment.course_id.in_(course_ids)
        ).first()
        
        if not student_enrollment:
            raise HTTPException(status_code=403, detail="Bu talaba sizga tegishli emas")
    
    # Enrollments ma'lumotlarini qo'shish
    enrollments = db.query(Enrollment).join(Course).filter(Enrollment.student_id == student.id).all()
    enrollment_data = []
    for enrollment in enrollments:
        course = db.get(Course, enrollment.course_id)
        enrollment_data.append({
            'id': enrollment.id,
            'course_id': enrollment.course_id,
            'starting_lesson': enrollment.starting_lesson,
            'course_name': course.name if course else 'Unknown'
        })
    
    # Birinchi to'lovni olish (eng eski to'lov)
    first_payment = db.query(Payment).filter(
        Payment.student_id == student.id,
        Payment.deleted_at.is_(None)
    ).order_by(Payment.created_at.asc()).first()
    
    return {
        "id": student.id,
        "full_name": student.full_name,
        "phone": student.phone,
        "balance": student.balance,
        "monthly_rate": student.monthly_rate,
        "created_at": student.created_at,
        "enrollments": enrollment_data,
        "first_payment_date": first_payment.created_at if first_payment else None,
        "first_payment_amount": first_payment.amount if first_payment else None
    }


@router.get("", response_model=list[StudentRead], dependencies=[Depends(get_current_user)])
def list_students(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    # Mentor faqat o'z talabalarini ko'radi
    if current_user.role == UserRole.mentor:
        # Mentor kurslari
        mentor_course_ids = db.query(Course.id).filter(
            Course.mentor_id == current_user.id,
            Course.deleted_at == None
        ).all()
        mentor_course_ids = [c[0] for c in mentor_course_ids]
        
        # Shu kurslarga yozilgan talabalar
        students = db.query(Student).join(Enrollment).filter(
            Enrollment.course_id.in_(mentor_course_ids),
            Student.deleted_at.is_(None)
        ).distinct().all()
    else:
        # Admin/Manager barcha talabalarni ko'radi
        students = db.query(Student).filter(Student.deleted_at.is_(None)).all()
    
    # Convert to response format with enrollments
    result = []
    for student in students:
        enrollments = db.query(Enrollment).join(Course).filter(Enrollment.student_id == student.id).all()
        enrollment_data = []
        for enrollment in enrollments:
            course = db.get(Course, enrollment.course_id)
            enrollment_data.append({
                'id': enrollment.id,
                'course_id': enrollment.course_id,
                'starting_lesson': enrollment.starting_lesson,
                'course_name': course.name if course else 'Unknown'
            })
        
        # Birinchi to'lovni olish (eng eski to'lov)
        first_payment = db.query(Payment).filter(
            Payment.student_id == student.id
        ).order_by(Payment.created_at.asc()).first()
        
        # Joriy balansni to'g'ri hisoblash - StudentCourseBalance asosida
        total_balance = 0
        
        student_enrollments = db.query(Enrollment).filter(Enrollment.student_id == student.id).all()
        for enrollment in student_enrollments:
            # Kurs bo'yicha balansni olish
            from ..models.student_course_balance import StudentCourseBalance
            scb = db.query(StudentCourseBalance).filter_by(
                student_id=student.id, 
                course_id=enrollment.course_id
            ).first()
            
            if scb:
                total_balance += scb.balance
        
        # Agar kurs bo'yicha balans bo'lmasa, umumiy balansdan foydalanamiz
        # Lekin faqat agar StudentCourseBalance jadvalda bo'lmasa
        has_course_balance = False
        for enrollment in student_enrollments:
            from ..models.student_course_balance import StudentCourseBalance
            scb = db.query(StudentCourseBalance).filter_by(
                student_id=student.id, 
                course_id=enrollment.course_id
            ).first()
            if scb:
                has_course_balance = True
                break
        
        if not has_course_balance:
            total_balance = student.balance
        
        first_payment_data = None
        if first_payment:
            first_payment_data = {
                'id': first_payment.id,
                'amount': first_payment.amount,
                'created_at': first_payment.created_at,
                'method': first_payment.method.value if first_payment.method else None
            }
        
        student_data = {
            'id': student.id,
            'full_name': student.full_name,
            'phone': student.phone,
            'balance': total_balance,  # Kurs bo'yicha haqiqiy balans
            'monthly_rate': student.monthly_rate,
            'created_at': student.created_at,
            'enrollments': enrollment_data,
            'first_payment': first_payment_data
        }
        
        # Debug log
        print(f"DEBUG: Student {student.id} ({student.full_name}):")
        print(f"  - Student.balance: {student.balance}")
        print(f"  - total_balance (from courses): {total_balance}")
        print(f"  - enrollments: {len(enrollment_data)}")
        if enrollment_data:
            for enroll in enrollment_data:
                print(f"    Enrollment: Course {enroll['course_id']} ({enroll['course_name']})")
        
        # Agar balans 500,000 bo'lsa, qo'shimcha ma'lumot
        if abs(total_balance - 500000) < 1000:  # 500,000 ga yaqin bo'lsa
            print(f"  *** FOUND 500K BALANCE! Student: {student.full_name} ***")
            print(f"  *** Final balance being sent: {total_balance} ***")
            print(f"  *** Balance color: {'green' if total_balance >= 0 else 'red'} ***")
        
        result.append(student_data)
    
    return result


@router.get("/by-course/{course_id}", response_model=list[StudentRead], dependencies=[Depends(get_current_user)])
def list_students_by_course(course_id: int, db: Session = Depends(get_db)):
    # Muayyan kursga yozilgan talabalarni olish
    students = db.query(Student).join(Enrollment).filter(Enrollment.course_id == course_id).all()
    return students


@router.post("/{student_id}/enroll/{course_id}", dependencies=[Depends(require_role(UserRole.admin, UserRole.manager, UserRole.mentor))])
def enroll_existing_student(
    student_id: int, 
    course_id: int, 
    starting_lesson: int = 1, 
    db: Session = Depends(get_db)
):
    """Mavjud talabani qo'shimcha kursga yozish"""
    student = db.get(Student, student_id)
    course = db.get(Course, course_id)
    
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Talaba bu kursga allaqachon yozilganligini tekshirish
    existing_enrollment = db.query(Enrollment).filter(
        Enrollment.student_id == student_id,
        Enrollment.course_id == course_id
    ).first()
    
    if existing_enrollment:
        # Eski yozuvni qaytarish
        return {
            "message": "Talaba bu kursga allaqachon qo'shilgan",
            "student_id": student.id,
            "course_id": course.id,
            "course_name": course.name,
            "student_name": student.full_name,
            "starting_lesson": existing_enrollment.starting_lesson,
            "enrolled_at": existing_enrollment.created_at.isoformat() if existing_enrollment.created_at else None
        }
    
    # Yangi yozuv yaratish
    enrollment = Enrollment(
        student_id=student_id, 
        course_id=course_id, 
        starting_lesson=starting_lesson
    )
    db.add(enrollment)
    
    # Kurs uchun qarz qo'shish
    debt = compute_debt(student, course, starting_lesson)
    student.balance -= debt
    
    db.commit()
    db.refresh(enrollment)
    
    return {
        "message": f"Student {student.full_name} enrolled in {course.name}",
        "enrollment_id": enrollment.id
    }
