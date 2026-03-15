from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
from datetime import datetime, timedelta

from ..core.database import get_db
from ..schemas.course import CourseCreate, CourseRead, CourseUpdate
from ..models import Course, Student, Enrollment, Payment, User
from ..models.branch import Branch
from ..models.schedule import Schedule, DayOfWeek
from .deps import require_role, get_current_user
from ..models.user import UserRole

router = APIRouter(prefix="/courses", tags=["courses"])


@router.get("/mentor-students", response_model=list, dependencies=[Depends(require_role(UserRole.mentor))])
def get_mentor_courses_with_students(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Mentor o'z kurslarini talabalar bilan ko'radi"""
    from ..models import Enrollment
    
    print(f"🔍 DEBUG: Mentor {current_user.id} kurslarini olish boshlandi")
    
    courses = db.query(Course).filter(
        Course.mentor_id == current_user.id,
        Course.deleted_at == None
    ).all()
    
    print(f"📚 DEBUG: Topilgan kurslar: {len(courses)} ta")
    
    result = []
    for course in courses:
        enrollments = db.query(Enrollment).filter(
            Enrollment.course_id == course.id
        ).all()
        
        print(f"  📖 Kurs: {course.name} - Yozilganlar: {len(enrollments)} ta")
        
        students = []
        for enrollment in enrollments:
            student = db.query(Student).filter(Student.id == enrollment.student_id).first()
            if student:
                students.append({
                    'id': student.id,
                    'full_name': student.full_name,
                    'phone': student.phone,
                    'enrollment_id': enrollment.id
                })
                print(f"    ✅ Talaba qo'shildi: {student.full_name}")
        
        result.append({
            'course_id': course.id,
            'course_name': course.name,
            'total_lessons': course.total_lessons,
            'price': course.price,
            'branch': course.branch,
            'students': students
        })
    
    print(f"✅ DEBUG: Qaytarish natijasi: {len(result)} kurs, {sum(len(c['students']) for c in result)} ta talaba")
    return result


@router.get("/all-with-students", response_model=list, dependencies=[Depends(require_role(UserRole.admin, UserRole.manager))])
def get_all_courses_with_students(db: Session = Depends(get_db)):
    """Admin/Manager barcha kurslarni talabalar bilan ko'radi"""
    from ..models import Enrollment
    
    courses = db.query(Course).filter(Course.deleted_at == None).all()
    
    result = []
    for course in courses:
        enrollments = db.query(Enrollment).filter(
            Enrollment.course_id == course.id
        ).all()
        
        students = []
        for enrollment in enrollments:
            student = db.query(Student).filter(Student.id == enrollment.student_id).first()
            if student:
                students.append({
                    'id': student.id,
                    'full_name': student.full_name,
                    'phone': student.phone,
                    'enrollment_id': enrollment.id
                })
        
        result.append({
            'course_id': course.id,
            'course_name': course.name,
            'total_lessons': course.total_lessons,
            'price': course.price,
            'branch': course.branch,
            'students': students
        })
    
    return result


@router.post("", response_model=CourseRead, dependencies=[Depends(require_role(UserRole.admin, UserRole.manager, UserRole.mentor))])
def create_course(payload: CourseCreate, db: Session = Depends(get_db)):
    course = Course(**payload.model_dump())
    db.add(course)
    db.commit()
    db.refresh(course)
    
    schedule_created = 0
    schedule_conflicts = []
    
    # Avtomatik jadval yaratish (agar room_id va lesson_days mavjud bo'lsa)
    print(f"DEBUG: room_id={course.room_id}, lesson_days={course.lesson_days}, start_time={course.start_time}, end_time={course.end_time}, branch={course.branch}")
    
    if course.room_id and course.lesson_days and course.start_time and course.end_time:
        print(f"DEBUG: Jadval yaratish boshlandi")
        # Branch ni topish
        branch = db.query(Branch).filter(Branch.name == course.branch).first()
        print(f"DEBUG: Branch topildi: {branch}")
        if branch:
            # Dars kunlarini olish - "1,3,5" string-ni list-ga o'tkazish
            try:
                days = sorted([int(d.strip()) for d in course.lesson_days.split(',') if d.strip()])
                print(f"DEBUG: Days: {days}")
            except (ValueError, AttributeError) as e:
                print(f"DEBUG: Days parse error: {e}")
                days = []
            
            lesson_num = 1
            
            for day in days:
                day_str = str(day)
                # Enum qiymatini olish
                day_enum = DayOfWeek(day_str)
                print(f"DEBUG: Creating schedule for day {day_str}, enum: {day_enum}")
                
                # Konflikt tekshirish
                existing = db.query(Schedule).filter(
                    Schedule.room_id == course.room_id,
                    Schedule.day_of_week == day_enum,
                    Schedule.start_time == course.start_time,
                    Schedule.deleted_at == None
                ).first()
                
                if existing:
                    # Konflikt - bu kunda xona band
                    schedule_conflicts.append(day_str)
                    continue
                
                # Har bir kun uchun jadval yaratish
                schedule = Schedule(
                    course_id=course.id,
                    room_id=course.room_id,
                    branch_id=branch.id,
                    day_of_week=day_enum,
                    start_time=course.start_time,
                    end_time=course.end_time,
                    lesson_number=lesson_num,
                    is_active=1
                )
                db.add(schedule)
                lesson_num += 1
                schedule_created += 1
            
            db.commit()
    
    # Agar konflikt bo'lsa, xabar berish
    if schedule_conflicts:
        day_names = {"1": "Dushanba", "2": "Seshanba", "3": "Chorshanba", "4": "Payshanba", "5": "Juma", "6": "Shanba", "7": "Yakshanba"}
        conflict_days = ", ".join([day_names.get(d, d) for d in schedule_conflicts])
        raise HTTPException(
            status_code=400, 
            detail=f"Kurs yaratildi, lekin jadvalda konflikt: {conflict_days} kunlari shu xona shu vaqtda band. Boshqa vaqt yoki xona tanlang."
        )
    
    return course


@router.get("", response_model=list[CourseRead], dependencies=[Depends(get_current_user)])
def list_courses(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Mentor faqat o'z kurslarini ko'radi
    if current_user.role == UserRole.mentor:
        return db.query(Course).options(joinedload(Course.mentor)).filter(
            Course.mentor_id == current_user.id,
            Course.deleted_at == None
        ).all()
    
    # Admin va manager barcha kurslarni ko'radi
    return db.query(Course).options(joinedload(Course.mentor)).filter(Course.deleted_at == None).all()


@router.put("/{course_id}", response_model=CourseRead, dependencies=[Depends(require_role(UserRole.admin))])
def update_course(course_id: int, payload: CourseUpdate, db: Session = Depends(get_db)):
    """Kursni tahrirlash (faqat admin)"""
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Kurs topilmadi")
    
    # O'zgarishlarni tekshirish uchun eski qiymatlarni saqlash
    old_lesson_days = course.lesson_days
    old_start_time = course.start_time
    old_end_time = course.end_time
    old_room_id = course.room_id
    
    # Faqat berilgan maydonlarni yangilash
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(course, key, value)
    
    db.commit()
    db.refresh(course)
    
    # Jadval bilan bog'liq maydonlar o'zgardimi tekshirish
    schedule_fields_changed = (
        old_lesson_days != course.lesson_days or
        old_start_time != course.start_time or
        old_end_time != course.end_time or
        old_room_id != course.room_id
    )
    
    # Agar jadval bilan bog'liq maydonlar o'zgargan bo'lsa, jadvallarni yangilash
    if schedule_fields_changed and course.room_id and course.lesson_days and course.start_time and course.end_time:
        print(f"DEBUG: Kurs jadvallari yangilanmoqda: {course.id}")
        
        # Branch ni topish
        branch = db.query(Branch).filter(Branch.name == course.branch).first()
        if branch:
            # Eski jadvallarni BUTUNLAY o'chirish (hard delete)
            db.query(Schedule).filter(
                Schedule.course_id == course.id
            ).delete()
            db.commit()
            print(f"DEBUG: Eski jadvallar o'chirildi")
            
            # Yangi jadvallarni yaratish
            try:
                days = sorted([int(d.strip()) for d in course.lesson_days.split(',') if d.strip()])
            except (ValueError, AttributeError):
                days = []
            
            schedule_created = 0
            schedule_conflicts = []
            lesson_num = 1
            
            for day in days:
                day_str = str(day)
                day_enum = DayOfWeek(day_str)
                
                # Konflikt tekshirish (boshqa kurslar bilan)
                existing = db.query(Schedule).filter(
                    Schedule.room_id == course.room_id,
                    Schedule.day_of_week == day_enum,
                    Schedule.start_time == course.start_time,
                    Schedule.deleted_at == None
                ).first()
                
                if existing:
                    schedule_conflicts.append(day_str)
                    continue
                
                # Yangi jadval yaratish
                schedule = Schedule(
                    course_id=course.id,
                    room_id=course.room_id,
                    branch_id=branch.id,
                    day_of_week=day_enum,
                    start_time=course.start_time,
                    end_time=course.end_time,
                    lesson_number=lesson_num,
                    is_active=1
                )
                db.add(schedule)
                lesson_num += 1
                schedule_created += 1
            
            db.commit()
            print(f"DEBUG: {schedule_created} ta yangi jadval yaratildi")
            
            # Agar konflikt bo'lsa, xabar berish
            if schedule_conflicts:
                day_names = {"1": "Dushanba", "2": "Seshanba", "3": "Chorshanba", "4": "Payshanba", "5": "Juma", "6": "Shanba", "7": "Yakshanba"}
                conflict_days = ", ".join([day_names.get(d, d) for d in schedule_conflicts])
                raise HTTPException(
                    status_code=400, 
                    detail=f"Kurs yangilandi, lekin jadvalda konflikt: {conflict_days} kunlari shu xona shu vaqtda band."
                )
    
    return course


@router.delete("/{course_id}", dependencies=[Depends(require_role(UserRole.admin))])
def delete_course(course_id: int, db: Session = Depends(get_db)):
    """Kursni soft delete qilish (faqat admin)"""
    course = db.query(Course).filter(Course.id == course_id, Course.deleted_at == None).first()
    if not course:
        raise HTTPException(status_code=404, detail="Kurs topilmadi")
    
    # Kursga yozilgan AKTIV talabalar bormi tekshirish (o'chirilmaganlar)
    active_enrollments_count = db.query(Enrollment).join(Student).filter(
        Enrollment.course_id == course_id,
        Student.deleted_at == None  # Faqat o'chirilmagan talabalar
    ).count()
    
    if active_enrollments_count > 0:
        raise HTTPException(
            status_code=400, 
            detail=f"Bu kursga {active_enrollments_count} ta aktiv talaba yozilgan. Avval talabalarni boshqa kursga o'tkazing yoki o'chiring."
        )
    
    # Soft delete - faqat deleted_at sanasini o'rnatish
    course.deleted_at = datetime.now()
    
    # Kurs jadvallarini ham soft delete qilish
    db.query(Schedule).filter(Schedule.course_id == course_id).update({"deleted_at": datetime.now()})
    
    db.commit()
    
    return {"message": "Kurs muvaffaqiyatli o'chirildi"}


@router.get("/deleted/list", dependencies=[Depends(require_role(UserRole.admin))])
def list_deleted_courses(db: Session = Depends(get_db)):
    """O'chirilgan kurslarni ko'rish (faqat admin)"""
    deleted_courses = db.query(Course).options(joinedload(Course.mentor)).filter(Course.deleted_at != None).all()
    
    result = []
    for course in deleted_courses:
        result.append({
            'id': course.id,
            'name': course.name,
            'total_lessons': course.total_lessons,
            'branch': course.branch,
            'mentor': {'id': course.mentor.id, 'full_name': course.mentor.full_name} if course.mentor else None,
            'deleted_at': course.deleted_at.isoformat() if course.deleted_at else None
        })
    
    return result


@router.post("/{course_id}/restore", dependencies=[Depends(require_role(UserRole.admin))])
def restore_course(course_id: int, db: Session = Depends(get_db)):
    """O'chirilgan kursni tiklash (faqat admin)"""
    course = db.query(Course).filter(Course.id == course_id, Course.deleted_at != None).first()
    if not course:
        raise HTTPException(status_code=404, detail="O'chirilgan kurs topilmadi")
    
    # Kursni tiklash
    course.deleted_at = None
    
    # Kurs jadvallarini ham tiklash
    db.query(Schedule).filter(Schedule.course_id == course_id).update({"deleted_at": None})
    
    db.commit()
    
    return {"message": "Kurs muvaffaqiyatli tiklandi"}


@router.get("/{course_id}/details", dependencies=[Depends(get_current_user)])
def get_course_details(course_id: int, db: Session = Depends(get_db)):
    course = db.query(Course).options(joinedload(Course.mentor)).filter(Course.id == course_id).first()
    if not course:
        return {"error": "Course not found"}
    
    # Talabalar soni
    student_count = db.query(Student).join(Enrollment).filter(Enrollment.course_id == course_id).count()
    
    # Oxirgi 30 kun ichidagi tushum
    one_month_ago = datetime.now() - timedelta(days=30)
    recent_income = db.query(func.coalesce(func.sum(Payment.amount), 0)).join(
        Student, Payment.student_id == Student.id
    ).join(
        Enrollment, Student.id == Enrollment.student_id
    ).filter(
        Enrollment.course_id == course_id,
        Payment.created_at >= one_month_ago
    ).scalar() or 0
    
    # Umumiy tushum
    total_income = db.query(func.coalesce(func.sum(Payment.amount), 0)).join(
        Student, Payment.student_id == Student.id
    ).join(
        Enrollment, Student.id == Enrollment.student_id
    ).filter(
        Enrollment.course_id == course_id
    ).scalar() or 0
    
    # Kursdagi talabalar ro'yxati
    students_in_course = db.query(Student, Enrollment.starting_lesson).join(
        Enrollment, Student.id == Enrollment.student_id
    ).filter(
        Enrollment.course_id == course_id
    ).all()
    
    students_data = []
    for student, starting_lesson in students_in_course:
        students_data.append({
            "id": student.id,
            "full_name": student.full_name,
            "phone": student.phone,
            "balance": float(student.balance),
            "starting_lesson": starting_lesson
        })
    
    return {
        "course": {
            "id": course.id,
            "name": course.name,
            "total_lessons": course.total_lessons,
            "mentor": {
                "id": course.mentor.id,
                "full_name": course.mentor.full_name
            } if course.mentor else None
        },
        "statistics": {
            "student_count": student_count,
            "recent_income": float(recent_income),
            "total_income": float(total_income)
        },
        "students": students_data
    }
