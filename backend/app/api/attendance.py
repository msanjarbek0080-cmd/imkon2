from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, case
from datetime import datetime, date

from ..core.database import get_db
from ..schemas.attendance import AttendanceCreate, AttendanceRead, AttendanceUpdate
from ..models import Attendance, Student, Course, AttendanceStatus, User
from .deps import require_role, get_current_user
from ..models.user import UserRole

router = APIRouter(prefix="/attendance", tags=["attendance"], dependencies=[Depends(get_current_user)])


@router.post("", response_model=AttendanceRead, dependencies=[Depends(require_role(UserRole.admin, UserRole.manager, UserRole.mentor))])
def record_attendance(payload: AttendanceCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    student = db.get(Student, payload.student_id)
    course = db.get(Course, payload.course_id)
    if not student or not course:
        raise HTTPException(status_code=404, detail="Student or course not found")
    
    # Mentor faqat o'z kursiga davomat saqlashi mumkin, lekin admin/manager barchasiga
    if current_user.role == UserRole.mentor and course.mentor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Siz faqat o'z kursiga davomat saqlashingiz mumkin")
    
    # Kurga student yozilganligini tekshirish
    from ..models import Enrollment
    enrollment = db.query(Enrollment).filter(
        Enrollment.student_id == payload.student_id,
        Enrollment.course_id == payload.course_id
    ).first()
    
    if not enrollment:
        raise HTTPException(status_code=400, detail="Student bu kursga yozilmagan")

    item = Attendance(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.post("/lesson/{course_id}/{lesson_date}/{student_id}", response_model=AttendanceRead, dependencies=[Depends(require_role(UserRole.admin, UserRole.manager, UserRole.mentor))])
def create_attendance_for_lesson(
    course_id: int, 
    lesson_date: str,
    student_id: int,
    payload: dict,
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    """Darsga talaba uchun davomat yozuvi yaratish"""
    from datetime import datetime
    
    student = db.get(Student, student_id)
    course = db.get(Course, course_id)
    if not student or not course:
        raise HTTPException(status_code=404, detail="Student or course not found")
    
    # Mentor faqat o'z kursiga davomat saqlashi mumkin
    if current_user.role == UserRole.mentor and course.mentor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Siz faqat o'z kursiga davomat saqlashingiz mumkin")
    
    # Kurga student yozilganligini tekshirish
    from ..models import Enrollment
    enrollment = db.query(Enrollment).filter(
        Enrollment.student_id == student_id,
        Enrollment.course_id == course_id
    ).first()
    
    if not enrollment:
        raise HTTPException(status_code=400, detail="Student bu kursga yozilmagan")
    
    # Tarix formati
    try:
        date_obj = datetime.strptime(lesson_date, '%Y-%m-%d').date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    
    # Davomatni tekshirish - agar mavjud bo'lsa xato
    existing = db.query(Attendance).filter(
        Attendance.student_id == student_id,
        Attendance.course_id == course_id,
        func.date(Attendance.lesson_date) == date_obj
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="This student's attendance for this date already exists")
    
    # Yangi davomat yozuvi yaratish
    status = payload.get('status', 'present')
    notes = payload.get('notes', '')
    
    attendance = Attendance(
        student_id=student_id,
        course_id=course_id,
        lesson_date=date_obj,
        status=status,
        notes=notes
    )
    db.add(attendance)
    db.commit()
    db.refresh(attendance)
    return attendance


@router.put("/{attendance_id}", response_model=AttendanceRead, dependencies=[Depends(require_role(UserRole.admin, UserRole.manager, UserRole.mentor))])
def update_attendance(attendance_id: int, payload: AttendanceUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Davomatni tahrirlash - faqat shu kuni tahrirlanishi mumkin"""
    attendance = db.query(Attendance).filter(Attendance.id == attendance_id).first()
    
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    
    # Kurs ma'lumotlarini olish
    course = db.get(Course, attendance.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Mentor faqat o'z kursidagi davomatni tahrirlashi mumkin
    if current_user.role == UserRole.mentor and course.mentor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Siz faqat o'z kursiga davomat tahrirlay olasiz")
    
    # Shu kuni tahrirlanganligini tekshirish
    today = date.today()
    lesson_date = attendance.lesson_date
    
    if isinstance(lesson_date, datetime):
        lesson_date = lesson_date.date()
    
    if lesson_date != today:
        raise HTTPException(status_code=400, detail="Davomatni faqat qayd etilgan kuni tahrirlay olasiz")
    
    # Davomatni tahrirlash
    attendance.status = payload.status
    if payload.notes is not None:
        attendance.notes = payload.notes
    
    db.commit()
    db.refresh(attendance)
    return attendance


@router.get("/course/{course_id}", response_model=list[AttendanceRead])
def list_for_course(course_id: int, db: Session = Depends(get_db)):
    return db.query(Attendance).filter(Attendance.course_id == course_id).all()


@router.get("/mentor-monitoring", dependencies=[Depends(require_role(UserRole.admin, UserRole.manager))])
def get_mentor_attendance_monitoring(db: Session = Depends(get_db)):
    """Mentorlarning davomat monitoringi - faqat admin va manager uchun"""
    from sqlalchemy import func, text
    from datetime import datetime, timedelta
    
    # Mentorlar va kurslar bo'yicha davomat ma'lumotlarini olish
    query = db.query(
        Course.id.label('course_id'),
        Course.name.label('course_name'),
        User.id.label('mentor_id'),
        User.full_name.label('mentor_name'),
        func.date(Attendance.lesson_date).label('lesson_date'),
        func.count(Attendance.id).label('total_records'),
        func.sum(case((Attendance.status == AttendanceStatus.present, 1), else_=0)).label('present_count'),
        func.sum(case((Attendance.status == AttendanceStatus.absent, 1), else_=0)).label('absent_count')
    ).join(
        User, Course.mentor_id == User.id
    ).join(
        Attendance, Course.id == Attendance.course_id
    ).group_by(
        Course.id, Course.name, User.id, User.full_name, func.date(Attendance.lesson_date)
    ).order_by(
        User.full_name, Course.name, Attendance.lesson_date.desc()
    ).all()
    
    # Mentorlar bo'yicha guruhlash
    result = {}
    for record in query:
        mentor_key = f"{record.mentor_id}_{record.mentor_name}"
        if mentor_key not in result:
            result[mentor_key] = {
                'mentor_id': record.mentor_id,
                'mentor_name': record.mentor_name,
                'courses': {}
            }
        
        course_key = f"{record.course_id}_{record.course_name}"
        if course_key not in result[mentor_key]['courses']:
            result[mentor_key]['courses'][course_key] = {
                'course_id': record.course_id,
                'course_name': record.course_name,
                'lessons': []
            }
        
        result[mentor_key]['courses'][course_key]['lessons'].append({
            'lesson_date': str(record.lesson_date),
            'total_records': record.total_records,
            'present_count': record.present_count or 0,
            'absent_count': record.absent_count or 0
        })
    
    return {
        'mentors': [{
            'mentor_id': data['mentor_id'],
            'mentor_name': data['mentor_name'],
            'courses': list(data['courses'].values())
        } for data in result.values()]
    }


@router.get("/lesson-details/{course_id}/{lesson_date}", dependencies=[Depends(require_role(UserRole.admin, UserRole.manager, UserRole.mentor))])
def get_lesson_attendance_details(course_id: int, lesson_date: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Muayyan darsning davomat tafsilotlari"""
    from datetime import datetime
    
    try:
        date_obj = datetime.strptime(lesson_date, '%Y-%m-%d').date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    
    # Kurs va mentor ma'lumotlarini olish
    course = db.query(Course).join(User, Course.mentor_id == User.id).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Mentor faqat o'z kursini ko'rishi mumkin
    if current_user.role == UserRole.mentor and course.mentor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Siz faqat o'z kurslaringiz davomatini ko'rishingiz mumkin")
    
    # Kursga yozilgan barcha o'quvchilarni olish
    from ..models import Enrollment
    enrolled_students = db.query(Student).join(
        Enrollment, Student.id == Enrollment.student_id
    ).filter(Enrollment.course_id == course_id).all()
    
    # Shu dars uchun davomat yozuvlarini olish
    attendance_records = db.query(Attendance).filter(
        Attendance.course_id == course_id,
        func.date(Attendance.lesson_date) == date_obj
    ).all()
    
    attendance_dict = {a.student_id: a for a in attendance_records}
    
    # Tafsilotlar
    students_list = []
    present_count = 0
    absent_count = 0
    
    for student in enrolled_students:
        if student.id in attendance_dict:
            att = attendance_dict[student.id]
            status = "present" if att.status == AttendanceStatus.present else "absent"
            if att.status == AttendanceStatus.present:
                present_count += 1
            else:
                absent_count += 1
            students_list.append({
                'student_id': student.id,
                'student_name': student.full_name,
                'status': status,
                'notes': att.notes or ""
            })
        else:
            # Davomatda qayd etilmagan
            students_list.append({
                'student_id': student.id,
                'student_name': student.full_name,
                'status': 'not_recorded',
                'notes': ""
            })
    
    # O'quvchilarni nomlar bo'yicha tartiblash
    students_list.sort(key=lambda x: x['student_name'])
    
    return {
        'course_id': course.id,
        'course_name': course.name,
        'mentor_name': course.mentor.full_name if course.mentor else 'Unknown',
        'lesson_date': lesson_date,
        'total_students': len(enrolled_students),
        'present_count': present_count,
        'absent_count': absent_count,
        'not_recorded_count': len(enrolled_students) - len(attendance_dict),
        'students': students_list
    }


@router.get("/my-attendance", dependencies=[Depends(require_role(UserRole.mentor))])
def get_my_attendance(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Mentor o'z kurslaridagi davomat statistikasini ko'rish"""
    # Mentor o'z kurslarini olish (faqat o'chirilmaganlar)
    courses = db.query(Course).filter(
        Course.mentor_id == current_user.id,
        Course.deleted_at == None
    ).all()
    
    if not courses:
        return {
            'mentor_id': current_user.id,
            'mentor_name': current_user.full_name,
            'courses': []
        }
    
    course_ids = [c.id for c in courses]
    
    # Mentorning barcha kurslaridagi davomatlarni olish
    query = db.query(
        Course.id.label('course_id'),
        Course.name.label('course_name'),
        func.date(Attendance.lesson_date).label('lesson_date'),
        func.count(Attendance.id).label('total_records'),
        func.sum(case((Attendance.status == AttendanceStatus.present, 1), else_=0)).label('present_count'),
        func.sum(case((Attendance.status == AttendanceStatus.absent, 1), else_=0)).label('absent_count')
    ).join(
        Attendance, Course.id == Attendance.course_id
    ).filter(
        Course.id.in_(course_ids)
    ).group_by(
        Course.id, Course.name, func.date(Attendance.lesson_date)
    ).order_by(
        Course.name, Attendance.lesson_date.desc()
    ).all()
    
    # Kurslar bo'yicha guruhlash
    result = {}
    for record in query:
        course_key = f"{record.course_id}_{record.course_name}"
        if course_key not in result:
            result[course_key] = {
                'course_id': record.course_id,
                'course_name': record.course_name,
                'lessons': []
            }
        
        result[course_key]['lessons'].append({
            'lesson_date': str(record.lesson_date),
            'total_records': record.total_records,
            'present_count': record.present_count or 0,
            'absent_count': record.absent_count or 0
        })
    
    return {
        'mentor_id': current_user.id,
        'mentor_name': current_user.full_name,
        'courses': list(result.values())
    }


# ============ MENTOR GEOLOKATSIYA TASDIQLASH ============

def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Ikki nuqta orasidagi masofani Haversine formulasi yordamida hisoblash.
    Natija metrda qaytariladi.
    """
    from math import radians, cos, sin, asin, sqrt
    
    # Yer radiusi metrda
    R = 6371000
    
    # Graduslarni radianlarga aylantirish
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    
    # Farqlar
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    
    # Haversine formulasi
    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c = 2 * asin(sqrt(a))
    
    return R * c


@router.post("/verify-mentor-location", dependencies=[Depends(require_role(UserRole.mentor))])
def verify_mentor_location(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Mentor joylashuvini tekshirish - 100 metr radiusda bo'lishi kerak.
    Agar bu vaqtda mentorning kursi bo'lsa va filial geolokatsiyasi to'g'ri bo'lsa,
    mentor kurs paytida o'z joylashuvini tasdiqlashi mumkin.
    """
    from datetime import datetime, timedelta
    from ..models import Branch, Schedule
    from ..models.schedule import DayOfWeek
    
    course_id = payload.get('course_id')
    mentor_lat = payload.get('latitude')
    mentor_lon = payload.get('longitude')
    
    if not course_id or mentor_lat is None or mentor_lon is None:
        raise HTTPException(status_code=400, detail="course_id, latitude va longitude majburiy")
    
    # Kursni olish
    course = db.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Kurs topilmadi")
    
    # Mentor faqat o'z kursini tasdiqlashi mumkin
    if course.mentor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Bu sizning kursingiz emas")
    
    # Hozirgi vaqtni olish
    now = datetime.now()
    current_day = str(now.weekday() + 1)  # 1-7 (du-yak)
    current_time = now.time()
    
    # Kursning jadvalini olish
    schedule = db.query(Schedule).filter(
        Schedule.course_id == course_id,
        Schedule.day_of_week == current_day,
        Schedule.is_active == 1,
        Schedule.deleted_at.is_(None)
    ).first()
    
    if not schedule:
        return {
            'verified': False,
            'message': f"Bugun bu kurs uchun dars jadvali yo'q",
            'distance_meters': None,
            'branch_name': None,
            'course_name': course.name
        }
    
    # Vaqtni tekshirish (dars vaqtidan 15 daqiqa oldin va keyin ham ruxsat)
    start_time = schedule.start_time
    end_time = schedule.end_time
    
    # datetime.time ni datetime ga aylantirish (solishtirish uchun)
    today = datetime.now().date()
    start_datetime = datetime.combine(today, start_time) - timedelta(minutes=15)
    end_datetime = datetime.combine(today, end_time) + timedelta(minutes=15)
    current_datetime = datetime.combine(today, current_time)
    
    if not (start_datetime <= current_datetime <= end_datetime):
        return {
            'verified': False,
            'message': f"Dars vaqti emas. Dars {start_time.strftime('%H:%M')} - {end_time.strftime('%H:%M')} oralig'ida",
            'distance_meters': None,
            'branch_name': None,
            'course_name': course.name
        }
    
    # Filialni olish
    branch = db.get(Branch, schedule.branch_id)
    if not branch:
        raise HTTPException(status_code=404, detail="Filial topilmadi")
    
    # Filial geolokatsiyasi tekshirish
    if branch.latitude is None or branch.longitude is None:
        return {
            'verified': False,
            'message': f"Filial '{branch.name}' uchun geolokatsiya belgilanmagan. Admin bilan bog'laning.",
            'distance_meters': None,
            'branch_name': branch.name,
            'course_name': course.name
        }
    
    # Masofani hisoblash
    distance = calculate_distance(
        mentor_lat, mentor_lon,
        branch.latitude, branch.longitude
    )
    
    # 50 metr radius
    ALLOWED_RADIUS = 50
    
    if distance <= ALLOWED_RADIUS:
        return {
            'verified': True,
            'message': f"✅ Tasdiqlandi! Siz '{branch.name}' filialida, {course.name} kursida.",
            'distance_meters': round(distance, 2),
            'branch_name': branch.name,
            'course_name': course.name
        }
    else:
        return {
            'verified': False,
            'message': f"❌ Siz filialdan {round(distance)} metr uzoqdasiz. {ALLOWED_RADIUS} metr radiusda bo'lishingiz kerak.",
            'distance_meters': round(distance, 2),
            'branch_name': branch.name,
            'course_name': course.name
        }


@router.get("/mentor/current-schedule", dependencies=[Depends(require_role(UserRole.mentor))])
def get_mentor_current_schedule(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Mentorning bugungi dars jadvalini olish
    """
    from datetime import datetime
    from ..models import Branch, Schedule, Room
    
    now = datetime.now()
    current_day = str(now.weekday() + 1)
    
    # Mentorning barcha kurslarini olish
    courses = db.query(Course).filter(
        Course.mentor_id == current_user.id,
        Course.deleted_at.is_(None)
    ).all()
    
    if not courses:
        return {'schedules': [], 'message': 'Sizda kurslar yo\'q'}
    
    course_ids = [c.id for c in courses]
    
    # Bugungi jadvallarni olish
    schedules = db.query(Schedule).filter(
        Schedule.course_id.in_(course_ids),
        Schedule.day_of_week == current_day,
        Schedule.is_active == 1,
        Schedule.deleted_at.is_(None)
    ).all()
    
    result = []
    for s in schedules:
        course = next((c for c in courses if c.id == s.course_id), None)
        branch = db.get(Branch, s.branch_id)
        room = db.get(Room, s.room_id)
        
        result.append({
            'schedule_id': s.id,
            'course_id': s.course_id,
            'course_name': course.name if course else 'Noma\'lum',
            'branch_id': s.branch_id,
            'branch_name': branch.name if branch else 'Noma\'lum',
            'branch_has_location': branch.latitude is not None and branch.longitude is not None if branch else False,
            'room_name': room.name if room else 'Noma\'lum',
            'start_time': s.start_time.strftime('%H:%M') if s.start_time else None,
            'end_time': s.end_time.strftime('%H:%M') if s.end_time else None
        })
    
    return {
        'schedules': result,
        'today': now.strftime('%Y-%m-%d'),
        'day_of_week': current_day
    }


# ============ MENTOR TO'LIQ TASDIQLASH (GEO + FACE) ============

@router.post("/mentor/verify-full", dependencies=[Depends(require_role(UserRole.mentor))])
def verify_mentor_full(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Mentor to'liq tasdiqlash - Geolokatsiya + Face verification.
    50 metr radius, dars vaqtidan 15 daqiqa oldin/keyin.
    """
    from datetime import datetime, timedelta
    from ..models import Branch, Schedule, MentorVerification, VerificationStatus
    import base64
    import os
    
    course_id = payload.get('course_id')
    mentor_lat = payload.get('latitude')
    mentor_lon = payload.get('longitude')
    face_image = payload.get('face_image')  # Base64 encoded image
    device_info = payload.get('device_info', '')
    
    if not course_id or mentor_lat is None or mentor_lon is None:
        raise HTTPException(status_code=400, detail="course_id, latitude va longitude majburiy")
    
    # Kursni olish
    course = db.get(Course, course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Kurs topilmadi")
    
    # Mentor faqat o'z kursini tasdiqlashi mumkin
    if course.mentor_id != current_user.id:
        raise HTTPException(status_code=403, detail="Bu sizning kursingiz emas")
    
    # Hozirgi vaqt
    now = datetime.now()
    today_str = now.strftime('%Y-%m-%d')
    current_day = str(now.weekday() + 1)
    current_time = now.time()
    
    # Jadval olish
    schedule = db.query(Schedule).filter(
        Schedule.course_id == course_id,
        Schedule.day_of_week == current_day,
        Schedule.is_active == 1,
        Schedule.deleted_at.is_(None)
    ).first()
    
    if not schedule:
        return {
            'success': False,
            'geo_verified': False,
            'face_verified': False,
            'message': "Bugun bu kurs uchun dars jadvali yo'q"
        }
    
    # Filial
    branch = db.get(Branch, schedule.branch_id)
    if not branch:
        raise HTTPException(status_code=404, detail="Filial topilmadi")
    
    # Vaqtni tekshirish (15 daqiqa oldin/keyin)
    today = now.date()
    start_datetime = datetime.combine(today, schedule.start_time) - timedelta(minutes=15)
    end_datetime = datetime.combine(today, schedule.end_time) + timedelta(minutes=15)
    current_datetime = datetime.combine(today, current_time)
    
    if not (start_datetime <= current_datetime <= end_datetime):
        return {
            'success': False,
            'geo_verified': False,
            'face_verified': False,
            'message': f"Dars vaqti emas. Dars {schedule.start_time.strftime('%H:%M')} - {schedule.end_time.strftime('%H:%M')} oralig'ida"
        }
    
    # Mentor uchun yuz rasmi mavjudligini tekshirish
    if not current_user.face_reference_image or not os.path.exists(current_user.face_reference_image):
        return {
            'success': False,
            'geo_verified': False,
            'face_verified': False,
            'message': "Sizning yuz rasmingiz admin tomonidan hali yuklanmagan. Iltimos, admin bilan bog'laning.",
            'no_face_reference': True
        }
    
    # Bugungi tasdiqlash mavjudmi?
    existing = db.query(MentorVerification).filter(
        MentorVerification.mentor_id == current_user.id,
        MentorVerification.course_id == course_id,
        MentorVerification.lesson_date == today_str
    ).first()
    
    if existing and existing.status == VerificationStatus.verified:
        return {
            'success': True,
            'geo_verified': True,
            'face_verified': True,
            'message': "Siz bugun allaqachon tasdiqlagansiz",
            'verification_id': existing.id,
            'verified_at': existing.verification_date.isoformat() if existing.verification_date else None
        }
    
    # Geolokatsiya tekshirish
    geo_verified = False
    distance = None
    geo_message = ""
    
    if branch.latitude is None or branch.longitude is None:
        geo_message = f"Filial '{branch.name}' uchun geolokatsiya belgilanmagan"
    else:
        distance = calculate_distance(mentor_lat, mentor_lon, branch.latitude, branch.longitude)
        ALLOWED_RADIUS = 50
        
        if distance <= ALLOWED_RADIUS:
            geo_verified = True
            geo_message = f"Joylashuv tasdiqlandi ({round(distance)}m)"
        else:
            geo_message = f"Siz filialdan {round(distance)}m uzoqdasiz. {ALLOWED_RADIUS}m radiusda bo'lishingiz kerak"
    
    # Face verification - YUZ SOLISHTIRISHNI TEKSHIRISH
    face_verified = False
    face_image_path = None
    face_similarity = 0.0
    face_message = ""
    
    if face_image and geo_verified:
        try:
            # Rasmlar papkasini yaratish
            uploads_dir = os.path.join(os.path.dirname(__file__), '..', '..', 'uploads', 'face_verifications')
            os.makedirs(uploads_dir, exist_ok=True)
            
            # Base64 dan rasmni saqlash
            image_data = face_image.split(',')[1] if ',' in face_image else face_image
            image_bytes = base64.b64decode(image_data)
            
            filename = f"{current_user.id}_{course_id}_{today_str}_{now.strftime('%H%M%S')}.jpg"
            face_image_path = os.path.join(uploads_dir, filename)
            
            with open(face_image_path, 'wb') as f:
                f.write(image_bytes)
            
            # Yuzlarni solishtirish (DeepFace)
            from ..services.face_verification import verify_mentor_face
            face_verified, face_similarity, face_message = verify_mentor_face(
                reference_image_path=current_user.face_reference_image,
                captured_image_base64=face_image
            )
            
            # Agar yuz mos kelmasa, saqlangan rasmni saqlab qo'yamiz (tekshirish uchun)
            if not face_verified:
                face_message = f"❌ {face_message}"
            else:
                face_message = f"✅ {face_message}"
                
        except Exception as e:
            print(f"Face verification xato: {e}")
            face_verified = False
            face_message = f"Yuz tekshirishda xato: {str(e)}"
    
    # Verification yozuvi
    if existing:
        verification = existing
        verification.mentor_latitude = mentor_lat
        verification.mentor_longitude = mentor_lon
        verification.distance_meters = distance
        verification.geo_status = VerificationStatus.verified if geo_verified else VerificationStatus.failed
        verification.geo_verified_at = now if geo_verified else None
        verification.face_status = VerificationStatus.verified if face_verified else VerificationStatus.failed
        verification.face_image_path = face_image_path
        verification.face_verified_at = now if face_verified else None
        verification.face_similarity = face_similarity
        verification.status = VerificationStatus.verified if (geo_verified and face_verified) else VerificationStatus.failed
        verification.device_info = device_info
        verification.updated_at = now
    else:
        verification = MentorVerification(
            mentor_id=current_user.id,
            course_id=course_id,
            schedule_id=schedule.id,
            branch_id=branch.id,
            lesson_date=today_str,
            verification_date=now,
            mentor_latitude=mentor_lat,
            mentor_longitude=mentor_lon,
            distance_meters=distance,
            geo_status=VerificationStatus.verified if geo_verified else VerificationStatus.failed,
            geo_verified_at=now if geo_verified else None,
            face_status=VerificationStatus.verified if face_verified else VerificationStatus.failed,
            face_image_path=face_image_path,
            face_verified_at=now if face_verified else None,
            face_similarity=face_similarity,
            status=VerificationStatus.verified if (geo_verified and face_verified) else VerificationStatus.failed,
            device_info=device_info
        )
        db.add(verification)
    
    db.commit()
    db.refresh(verification)
    
    success = geo_verified and face_verified
    
    # Natija xabari
    if success:
        final_message = f"✅ To'liq tasdiqlandi! Yuz mosligi: {face_similarity:.1f}%"
    elif not geo_verified:
        final_message = geo_message
    else:
        final_message = face_message
    
    return {
        'success': success,
        'geo_verified': geo_verified,
        'face_verified': face_verified,
        'face_similarity': round(face_similarity, 1),
        'distance_meters': round(distance, 2) if distance else None,
        'message': final_message,
        'verification_id': verification.id,
        'branch_name': branch.name,
        'course_name': course.name,
        'verified_at': now.isoformat()
    }


# ============ ADMIN UCHUN TASDIQLASH RO'YXATI ============

@router.get("/admin/verifications", dependencies=[Depends(require_role(UserRole.admin, UserRole.manager))])
def get_all_verifications(
    date_from: str = None,
    date_to: str = None,
    mentor_id: int = None,
    branch_id: int = None,
    status: str = None,
    db: Session = Depends(get_db)
):
    """
    Barcha mentor tasdiqlashlarini olish (Admin/Manager uchun)
    """
    from ..models import MentorVerification, VerificationStatus, Branch
    
    query = db.query(MentorVerification)
    
    # Filterlar
    if date_from:
        query = query.filter(MentorVerification.lesson_date >= date_from)
    if date_to:
        query = query.filter(MentorVerification.lesson_date <= date_to)
    if mentor_id:
        query = query.filter(MentorVerification.mentor_id == mentor_id)
    if branch_id:
        query = query.filter(MentorVerification.branch_id == branch_id)
    if status:
        query = query.filter(MentorVerification.status == status)
    
    verifications = query.order_by(MentorVerification.verification_date.desc()).limit(100).all()
    
    result = []
    for v in verifications:
        mentor = db.get(User, v.mentor_id)
        course = db.get(Course, v.course_id)
        branch = db.get(Branch, v.branch_id)
        
        result.append({
            'id': v.id,
            'mentor_id': v.mentor_id,
            'mentor_name': mentor.full_name if mentor else 'Noma\'lum',
            'course_id': v.course_id,
            'course_name': course.name if course else 'Noma\'lum',
            'branch_id': v.branch_id,
            'branch_name': branch.name if branch else 'Noma\'lum',
            'lesson_date': v.lesson_date,
            'verification_date': v.verification_date.isoformat() if v.verification_date else None,
            'geo_status': v.geo_status.value if v.geo_status else None,
            'geo_verified_at': v.geo_verified_at.strftime('%H:%M:%S') if v.geo_verified_at else None,
            'distance_meters': round(v.distance_meters, 2) if v.distance_meters else None,
            'mentor_latitude': v.mentor_latitude,
            'mentor_longitude': v.mentor_longitude,
            'face_status': v.face_status.value if v.face_status else None,
            'face_verified_at': v.face_verified_at.strftime('%H:%M:%S') if v.face_verified_at else None,
            'face_image_path': v.face_image_path,
            'face_similarity': round(v.face_similarity, 1) if v.face_similarity else None,
            'status': v.status.value if v.status else None,
            'device_info': v.device_info
        })
    
    return result


@router.get("/admin/verifications/today", dependencies=[Depends(require_role(UserRole.admin, UserRole.manager))])
def get_today_verifications(db: Session = Depends(get_db)):
    """
    Bugungi barcha tasdiqlashlarni olish
    """
    from datetime import datetime
    from ..models import MentorVerification, Branch
    
    today = datetime.now().strftime('%Y-%m-%d')
    
    verifications = db.query(MentorVerification).filter(
        MentorVerification.lesson_date == today
    ).order_by(MentorVerification.verification_date.desc()).all()
    
    result = []
    for v in verifications:
        mentor = db.get(User, v.mentor_id)
        course = db.get(Course, v.course_id)
        branch = db.get(Branch, v.branch_id)
        
        result.append({
            'id': v.id,
            'mentor_name': mentor.full_name if mentor else 'Noma\'lum',
            'course_name': course.name if course else 'Noma\'lum',
            'branch_name': branch.name if branch else 'Noma\'lum',
            'geo_status': v.geo_status.value if v.geo_status else 'pending',
            'geo_verified_at': v.geo_verified_at.strftime('%H:%M') if v.geo_verified_at else '-',
            'distance_meters': round(v.distance_meters, 2) if v.distance_meters else None,
            'face_status': v.face_status.value if v.face_status else 'pending',
            'face_verified_at': v.face_verified_at.strftime('%H:%M') if v.face_verified_at else '-',
            'status': v.status.value if v.status else 'pending',
            'verification_time': v.verification_date.strftime('%H:%M:%S') if v.verification_date else '-'
        })
    
    return {
        'date': today,
        'total': len(result),
        'verified': sum(1 for v in result if v['status'] == 'verified'),
        'failed': sum(1 for v in result if v['status'] == 'failed'),
        'pending': sum(1 for v in result if v['status'] == 'pending'),
        'verifications': result
    }


@router.get("/admin/verifications/stats", dependencies=[Depends(require_role(UserRole.admin, UserRole.manager))])
def get_verification_stats(
    days: int = 7,
    db: Session = Depends(get_db)
):
    """
    Tasdiqlash statistikasi
    """
    from datetime import datetime, timedelta
    from ..models import MentorVerification, VerificationStatus
    
    start_date = (datetime.now() - timedelta(days=days)).strftime('%Y-%m-%d')
    
    verifications = db.query(MentorVerification).filter(
        MentorVerification.lesson_date >= start_date
    ).all()
    
    # Kunlik statistika
    daily_stats = {}
    for v in verifications:
        date = v.lesson_date
        if date not in daily_stats:
            daily_stats[date] = {'verified': 0, 'failed': 0, 'pending': 0}
        
        if v.status == VerificationStatus.verified:
            daily_stats[date]['verified'] += 1
        elif v.status == VerificationStatus.failed:
            daily_stats[date]['failed'] += 1
        else:
            daily_stats[date]['pending'] += 1
    
    return {
        'period_days': days,
        'total_verifications': len(verifications),
        'total_verified': sum(1 for v in verifications if v.status == VerificationStatus.verified),
        'total_failed': sum(1 for v in verifications if v.status == VerificationStatus.failed),
        'daily_stats': daily_stats
    }
