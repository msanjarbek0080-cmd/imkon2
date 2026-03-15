"""
Jadval xizmatlari - konflikt tekshiruvi va jadval logikasi
"""
from sqlalchemy.orm import Session
from datetime import time, datetime
from ..models.schedule import Schedule
from ..models.room import Room


def check_room_conflict(
    db: Session,
    room_id: int,
    day_of_week: str,
    start_time: time,
    end_time: time,
    schedule_id: int = None  # O'zgartirishda o'z jadvalini hisoblamaslik
) -> dict:
    """
    Xona bandligini tekshirish. 
    
    Shu xona, shu kun, vaqt oralig'ida konflikt bormi?
    
    Returns: {"has_conflict": bool, "existing_schedule": dict or None}
    """
    
    # Shu xona va kun uchun mavjud jadvallarni topish
    conflicting_schedules = db.query(Schedule).filter(
        Schedule.room_id == room_id,
        Schedule.day_of_week == day_of_week,
        Schedule.deleted_at.is_(None),
        Schedule.is_active == 1
    ).all()
    
    for existing in conflicting_schedules:
        # O'z jadvalini o'tkazib yuborish (o'zgartirish uchun)
        if schedule_id and existing.id == schedule_id:
            continue
            
        # Vaqt oralig'ini tekshirish
        # Konflikt: existing.start < end AND existing.end > start
        if existing.start_time < end_time and existing.end_time > start_time:
            return {
                "has_conflict": True,
                "existing_schedule": {
                    "id": existing.id,
                    "course_id": existing.course_id,
                    "start_time": str(existing.start_time),
                    "end_time": str(existing.end_time),
                    "lesson_number": existing.lesson_number
                }
            }
    
    return {"has_conflict": False}


def create_schedule(
    db: Session,
    course_id: int,
    room_id: int,
    branch_id: int,
    day_of_week: str,
    start_time: time,
    end_time: time,
    lesson_number: int = 1
) -> dict:
    """
    Yangi jadval yaratish, konflikt tekshirilgandan keyin.
    """
    
    # Konflikt tekshirish
    conflict = check_room_conflict(db, room_id, day_of_week, start_time, end_time)
    if conflict["has_conflict"]:
        return {"success": False, "error": f"Shu vaqtda boshqa kurs: {conflict['existing_schedule']}"}
    
    # Yangi jadval yaratish
    schedule = Schedule(
        course_id=course_id,
        room_id=room_id,
        branch_id=branch_id,
        day_of_week=day_of_week,
        start_time=start_time,
        end_time=end_time,
        lesson_number=lesson_number,
        is_active=1
    )
    
    db.add(schedule)
    db.commit()
    db.refresh(schedule)
    
    return {"success": True, "schedule": schedule}


def get_branch_schedule(db: Session, branch_id: int) -> list:
    """Filial bo'yicha jadvallarni olish (faollar)"""
    
    schedules = db.query(Schedule).filter(
        Schedule.branch_id == branch_id,
        Schedule.deleted_at.is_(None),
        Schedule.is_active == 1
    ).all()
    
    return schedules


def get_room_schedule_by_day(db: Session, room_id: int, day_of_week: str) -> list:
    """Xonaning kun bo'yicha jadvalini olish"""
    
    schedules = db.query(Schedule).filter(
        Schedule.room_id == room_id,
        Schedule.day_of_week == day_of_week,
        Schedule.deleted_at.is_(None),
        Schedule.is_active == 1
    ).all()
    
    return schedules


def generate_full_schedule(db: Session, course_id: int, branch_id: int, room_id: int):
    """
    Kurs uchun to'liq 13 darsli jadvalni avtomatik yaratish
    (kursning dars kunlarini hisobga oladi)
    """
    from ..models.course import Course
    
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course or not course.lesson_days or not course.start_time or not course.end_time:
        return {"success": False, "error": "Kurs ma'lumotlari to'liq emas"}
    
    # Dars kunlarini olish (1-3-5 yoki 2-4-6)
    days = course.lesson_days.split("-")
    created_count = 0
    
    for lesson_num in range(1, 14):  # 13 dars
        day_index = (lesson_num - 1) % len(days)
        day_of_week = days[day_index]
        
        # Konflikt tekshirish va yaratish
        result = create_schedule(
            db, course_id, room_id, branch_id, 
            day_of_week, course.start_time, course.end_time, lesson_num
        )
        
        if result["success"]:
            created_count += 1
    
    return {"success": True, "created": created_count}

