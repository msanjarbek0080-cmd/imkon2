"""
Xizmatlar: Haftalik jadval
"""
from sqlalchemy.orm import Session
from datetime import time
from ..models.schedule import Schedule, DayOfWeek
from ..models.room import Room
from ..models.course import Course


def get_weekly_schedule(db: Session, branch_id: int) -> dict:
    """
    Haftalik jadvalni olish (7 kun × barcha xonalar)
    
    Returns: {
        "branch_id": 1,
        "days": ["1", "2", "3", "4", "5", "6", "7"],
        "rooms": [
            {
                "id": 1,
                "name": "101",
                "capacity": 30,
                "schedule_by_day": {
                    "1": [{"course": "IELTS", "start": "09:00", "end": "10:30", ...}],
                    "2": [],  # Bo'sh
                    ...
                }
            }
        ]
    }
    """
    
    days_order = ["1", "2", "3", "4", "5", "6", "7"]  # Du-Yak
    day_names = {
        "1": "Dushanba",
        "2": "Seshanba",
        "3": "Chorshanba",
        "4": "Payshanba",
        "5": "Juma",
        "6": "Shanba",
        "7": "Yakshanba"
    }
    
    # Barcha xonalarni olish
    rooms = db.query(Room).filter(Room.branch_id == branch_id).all()
    
    result = {
        "branch_id": branch_id,
        "days": days_order,
        "day_names": day_names,
        "rooms": []
    }
    
    # Har bir xona uchun haftalik jadval
    for room in rooms:
        room_schedules = db.query(Schedule).filter(
            Schedule.room_id == room.id,
            Schedule.deleted_at.is_(None),
            Schedule.is_active == 1
        ).all()
        
        # Kun bo'yicha guruhlash
        schedule_by_day = {}
        for day in days_order:
            schedule_by_day[day] = []
        
        for schedule in room_schedules:
            day_key = schedule.day_of_week.value
            
            # Faqat o'chirilmagan kurslarni ko'rsatish
            course = db.query(Course).filter(
                Course.id == schedule.course_id,
                Course.deleted_at == None
            ).first()
            
            # Agar kurs o'chirilgan bo'lsa, jadvalni ko'rsatmaslik
            if not course:
                continue
            
            schedule_by_day[day_key].append({
                "id": schedule.id,
                "course_id": schedule.course_id,
                "course_name": course.name if course else "N/A",
                "start_time": str(schedule.start_time),
                "end_time": str(schedule.end_time),
                "lesson_number": schedule.lesson_number,
                "mentor_id": course.mentor_id if course else None,
                "mentor_name": course.mentor.full_name if course and course.mentor else "N/A"
            })
        
        # Vaqtga qarab saralash
        for day in days_order:
            schedule_by_day[day].sort(key=lambda x: x['start_time'])
        
        result["rooms"].append({
            "id": room.id,
            "name": room.name,
            "capacity": room.capacity,
            "schedule_by_day": schedule_by_day
        })
    
    return result


def get_day_schedule(db: Session, branch_id: int, day_of_week: str) -> list:
    """
    Shu kun uchun jadvalni olish (barcha xonalar)
    """
    
    schedules = db.query(Schedule).filter(
        Schedule.branch_id == branch_id,
        Schedule.day_of_week == DayOfWeek(day_of_week),
        Schedule.deleted_at.is_(None),
        Schedule.is_active == 1
    ).all()
    
    result = []
    for schedule in schedules:
        # Faqat o'chirilmagan kurslarni ko'rsatish
        course = db.query(Course).filter(
            Course.id == schedule.course_id,
            Course.deleted_at == None
        ).first()
        
        # Agar kurs o'chirilgan bo'lsa, jadvalni ko'rsatmaslik
        if not course:
            continue
        
        room = db.query(Room).filter(Room.id == schedule.room_id).first()
        
        result.append({
            "id": schedule.id,
            "room_id": schedule.room_id,
            "room_name": room.name if room else "N/A",
            "course_name": course.name if course else "N/A",
            "start_time": str(schedule.start_time),
            "end_time": str(schedule.end_time),
            "lesson_number": schedule.lesson_number
        })
    
    # Vaqtga qarab saralash
    result.sort(key=lambda x: x['start_time'])
    
    return result
