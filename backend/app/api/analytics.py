from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from ..core.database import get_db
from ..models import Payment, Student, Course, Attendance, Enrollment, Branch
from .deps import require_role, get_current_user
from ..models.user import UserRole, User

router = APIRouter(prefix="/analytics", tags=["analytics"], dependencies=[Depends(require_role(UserRole.admin, UserRole.manager, UserRole.mentor))])


@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role == UserRole.mentor:
        # Mentor uchun faqat o'z kurslariga tegishli ma'lumotlar
        mentor_courses = db.query(Course).filter(Course.mentor_id == current_user.id).all()
        course_ids = [course.id for course in mentor_courses]
        
        if not course_ids:
            # Agar mentorga kurs biriktirilmagan bo'lsa
            return {
                "total_income": 0.0,
                "mentor_net_income": 0.0,
                "mentor_share_percentage": round((current_user.mentor_share or 0.4) * 100, 0),
                "total_debt": 0.0,
                "active_students": 0,
                "attendance_records": 0,
                "mentor_courses_count": 0,
                "course_details": [],
                "is_mentor": True
            }
        
        # Mentor kurslaridagi talabalar
        mentor_students = db.query(Student).join(Enrollment).filter(
            Enrollment.course_id.in_(course_ids)
        ).distinct().all()
        student_ids = [student.id for student in mentor_students]
        
        # Mentor kurslaridagi to'lovlar (faqat o'chirilmaganlar)
        mentor_total_income = 0
        if student_ids:
            mentor_total_income = db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
                Payment.student_id.in_(student_ids),
                Payment.course_id.in_(course_ids),  # Qo'shimcha: faqat mentor kurslaridagi to'lovlar
                Payment.deleted_at == None
            ).scalar() or 0
        
        # Mentorning sof daromadi (mentor_share foizi)
        mentor_net_income = mentor_total_income * (current_user.mentor_share or 0.4)
        
        # Mentor talabalarining qarzi - kurs bo'yicha balanslar asosida
        mentor_total_debt = 0
        if student_ids:
            # Har bir talabaning kurs bo'yicha balanslarini yig'ib, qarzni hisoblaymiz
            from ..models.student_course_balance import StudentCourseBalance
            course_balances = db.query(StudentCourseBalance).filter(
                StudentCourseBalance.student_id.in_(student_ids),
                StudentCourseBalance.course_id.in_(course_ids)  # Faqat mentor kurslari
            ).all()
            
            # Manfiy balanslar (qarz) yig'indisi
            mentor_total_debt = sum(abs(cb.balance) for cb in course_balances if cb.balance < 0)
        
        # Mentor kurslaridagi davomat yozuvlari
        mentor_attendance = db.query(Attendance).filter(
            Attendance.course_id.in_(course_ids)
        ).count()
        
        # Har bir kurs uchun tushum va mentor oyligi faqat shu kursga bog'langan to'lovlar bo'yicha
        course_income_data = []
        for course in mentor_courses:
            course_students = db.query(Student).join(Enrollment).filter(
                Enrollment.course_id == course.id
            ).distinct().all()
            # Faqat shu kursga va shu kurs talabalariga bog'langan to'lovlar
            course_total_income = db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
                Payment.course_id == course.id,
                Payment.student_id.in_([s.id for s in course_students]),
                Payment.deleted_at == None
            ).scalar() or 0
            course_mentor_income = course_total_income * (current_user.mentor_share or 0.4)
            course_income_data.append({
                'course_id': course.id,
                'course_name': course.name,
                'course_price': course.price,
                'total_lessons': course.total_lessons,
                'students_count': len(course_students),
                'total_income': round(float(course_total_income), 2),
                'mentor_income': round(float(course_mentor_income), 2)
            })
        
        return {
            "total_income": round(float(mentor_total_income), 2),
            "mentor_net_income": round(float(mentor_net_income), 2),
            "mentor_share_percentage": round((current_user.mentor_share or 0.4) * 100, 0),
            "total_debt": round(abs(float(mentor_total_debt)), 2),
            "active_students": len(mentor_students),
            "attendance_records": mentor_attendance,
            "mentor_courses_count": len(mentor_courses),
            "course_details": course_income_data,
            "is_mentor": True
        }
    
    elif current_user.role == UserRole.manager:
        # Manager uchun barcha ma'lumotlar + kurs bo'yicha tafsilotlar
        total_income = db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
            Payment.deleted_at == None,
            Payment.course_id != None
        ).scalar() or 0
        
        # To'g'ri qarz hisobi - StudentCourseBalance asosida
        total_debt = 0
        from ..models.student_course_balance import StudentCourseBalance
        all_course_balances = db.query(StudentCourseBalance).all()
        total_debt = sum(abs(cb.balance) for cb in all_course_balances if cb.balance < 0)
        
        active_students = db.query(Student).count()
        lessons_logged = db.query(Attendance).count()
        total_courses = db.query(Course).count()
        
        # Barcha kurslar bo'yicha tafsilotlar
        all_courses = db.query(Course).all()
        course_details = []
        
        for course in all_courses:
            course_students = db.query(Student).join(Enrollment).filter(
                Enrollment.course_id == course.id
            ).distinct().all()
            # Faqat shu kursga va shu kurs talabalariga bog'langan to'lovlar
            course_total_income = db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
                Payment.course_id == course.id,
                Payment.student_id.in_([s.id for s in course_students]),
                Payment.deleted_at == None
            ).scalar() or 0
            course_details.append({
                'course_id': course.id,
                'course_name': course.name,
                'course_price': course.price,
                'total_lessons': course.total_lessons,
                'students_count': len(course_students),
                'total_income': round(float(course_total_income), 2),
                'mentor_name': course.mentor.full_name if course.mentor else 'Mentor tayinlanmagan'
            })
        
        return {
            "total_income": round(float(total_income), 2),
            "total_debt": round(abs(float(total_debt)), 2),
            "active_students": active_students,
            "attendance_records": lessons_logged,
            "total_courses": total_courses,
            "course_details": course_details,
            "is_mentor": False,
            "is_manager": True
        }
    
    else:
        # Admin uchun barcha ma'lumotlar (faqat o'chirilmagan to'lovlar)
        total_income = db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
            Payment.deleted_at == None,
            Payment.course_id != None
        ).scalar() or 0
        
        # To'g'ri qarz hisobi - StudentCourseBalance asosida
        total_debt = 0
        from ..models.student_course_balance import StudentCourseBalance
        all_course_balances = db.query(StudentCourseBalance).all()
        total_debt = sum(abs(cb.balance) for cb in all_course_balances if cb.balance < 0)
        
        active_students = db.query(Student).count()
        lessons_logged = db.query(Attendance).count()
        total_courses = db.query(Course).count()
        
        return {
            "total_income": round(float(total_income), 2),
            "total_debt": round(abs(float(total_debt)), 2),
            "active_students": active_students,
            "attendance_records": lessons_logged,
            "total_courses": total_courses,
            "is_mentor": False,
            "is_manager": False
        }


@router.get("/branches")
def get_branches_analytics(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Har bir filial uchun alohida statistika + umumiy statistika
    """
    
    # Umumiy statistika
    total_income = db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
        Payment.deleted_at == None,
        Payment.course_id != None
    ).scalar() or 0
    total_debt = db.query(func.coalesce(func.sum(Student.balance), 0)).filter(Student.balance < 0).scalar() or 0
    total_students = db.query(Student).count()
    total_courses = db.query(Course).count()
    
    # Filiallar va ularning statistikasi - faqat o'chirilmaganlar
    # Avval aktiv filiallar nomlarini olish
    active_branches = db.query(Branch).filter(Branch.deleted_at == None).all()
    active_branch_names = [b.name for b in active_branches]
    
    # Faqat aktiv filiallardagi kurslarni ko'rish
    branches = db.query(Course.branch).distinct().filter(
        Course.branch.isnot(None),
        Course.branch.in_(active_branch_names)
    ).all()
    
    branch_stats = []
    for branch_row in branches:
        branch_name = branch_row[0]
        
        # Shu filialga tegishli kurslar
        branch_courses = db.query(Course).filter(Course.branch == branch_name).all()
        course_ids = [course.id for course in branch_courses]
        
        # Shu filial kurslaridagi talabalar
        branch_students = db.query(Student).join(Enrollment).filter(
            Enrollment.course_id.in_(course_ids)
        ).distinct().all() if course_ids else []
        student_ids = [student.id for student in branch_students]
        
        # Filial tushumi
        branch_income = 0
        if course_ids:
            branch_income = db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
                Payment.course_id.in_(course_ids),
                Payment.deleted_at == None
            ).scalar() or 0
        
        # Filial qarzi
        branch_debt = 0
        if student_ids:
            branch_debt = db.query(func.coalesce(func.sum(Student.balance), 0)).filter(
                Student.id.in_(student_ids),
                Student.balance < 0
            ).scalar() or 0
        
        # Mentor daromadi (mentor_share percentage bilan)
        mentor_income = 0
        if course_ids:
            # Shu filialga tegishli mentorlarni topish
            branch_mentors = db.query(User).filter(User.id.in_(
                db.query(Course.mentor_id).filter(Course.id.in_(course_ids))
            )).all()
            
            # Har bir mentor uchun daromadi hisoblash
            for mentor in branch_mentors:
                mentor_share = mentor.mentor_share or 0.4
                mentor_courses = db.query(Course).filter(
                    Course.mentor_id == mentor.id,
                    Course.id.in_(course_ids)
                ).all()
                mentor_course_ids = [c.id for c in mentor_courses]
                
                if mentor_course_ids:
                    mentor_students = db.query(Student).join(Enrollment).filter(
                        Enrollment.course_id.in_(mentor_course_ids)
                    ).distinct().all()
                    mentor_student_ids = [s.id for s in mentor_students]
                    
                    if mentor_student_ids:
                        mentor_course_income = db.query(func.coalesce(func.sum(Payment.amount), 0)).filter(
                            Payment.student_id.in_(mentor_student_ids)
                        ).scalar() or 0
                        mentor_income += mentor_course_income * mentor_share
        
        # Sof foyda = jami tushum - mentor daromadi
        net_profit = branch_income - mentor_income
        
        branch_stats.append({
            "branch_name": branch_name,
            "courses_count": len(branch_courses),
            "students_count": len(branch_students),
            "total_income": round(float(branch_income), 2),
            "mentor_income": round(float(mentor_income), 2),
            "net_profit": round(float(net_profit), 2),
            "total_debt": round(abs(float(branch_debt)), 2),
            "average_student_income": round(float(branch_income) / len(branch_students), 2) if branch_students else 0
        })
    
    return {
        "total": {
            "total_income": round(float(total_income), 2),
            "total_debt": round(abs(float(total_debt)), 2),
            "active_students": total_students,
            "total_courses": total_courses
        },
        "branches": branch_stats
    }

