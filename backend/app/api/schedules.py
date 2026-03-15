"""
Jadval (Schedule) API endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..core.database import SessionLocal
from ..api.deps import get_db, get_current_user
from ..models.schedule import Schedule
from ..models.user import User, UserRole
from ..schemas.schedule import (
    ScheduleCreate, ScheduleUpdate, ScheduleResponse, ScheduleConflictInfo
)
from ..services.schedule import (
    check_room_conflict, create_schedule, get_branch_schedule, 
    get_room_schedule_by_day, generate_full_schedule
)
from ..services.schedule_view import get_weekly_schedule, get_day_schedule
from ..services.activity_logger import log_activity

router = APIRouter(prefix="/schedules", tags=["Schedules"])


@router.post("/create", response_model=dict)
def create_new_schedule(
    schedule_data: ScheduleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Yangi jadval yaratish. 
    Faqat administrator va manager huquqiga ega.
    """
    
    # Ruxsatni tekshirish
    if current_user.role not in [UserRole.ADMIN, UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Sizda bu amalni bajarish huquqi yo'q")
    
    # Konflikt tekshirish
    conflict = check_room_conflict(
        db, 
        schedule_data.room_id, 
        schedule_data.day_of_week.value,
        schedule_data.start_time, 
        schedule_data.end_time
    )
    
    if conflict["has_conflict"]:
        raise HTTPException(
            status_code=400, 
            detail=f"Shu vaqtda boshqa kurs mavjud: {conflict['existing_schedule']}"
        )
    
    # Yaratish
    result = create_schedule(
        db,
        schedule_data.course_id,
        schedule_data.room_id,
        schedule_data.branch_id,
        schedule_data.day_of_week.value,
        schedule_data.start_time,
        schedule_data.end_time,
        schedule_data.lesson_number
    )
    
    if result["success"]:
        # Log yozish
        log_activity(
            db, current_user.id, current_user.full_name, current_user.role,
            "CREATE", "SCHEDULE", result["schedule"].id,
            f"Jadval yaratildi: kurs {schedule_data.course_id}, xona {schedule_data.room_id}"
        )
        return {"success": True, "message": "Jadval muvaffaqiyatli yaratildi", "schedule_id": result["schedule"].id}
    else:
        raise HTTPException(status_code=400, detail=result["error"])


@router.get("/check-conflict", response_model=ScheduleConflictInfo)
def check_conflict(
    room_id: int = Query(...),
    day_of_week: str = Query(...),
    start_time: str = Query(...),
    end_time: str = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Xona va vaqt uchun konflikt tekshirish.
    """
    
    from datetime import datetime, time
    
    try:
        start = datetime.strptime(start_time, "%H:%M").time()
        end = datetime.strptime(end_time, "%H:%M").time()
    except:
        raise HTTPException(status_code=400, detail="Vaqt formati noto'g'ri: HH:MM")
    
    conflict = check_room_conflict(db, room_id, day_of_week, start, end)
    
    return ScheduleConflictInfo(
        has_conflict=conflict["has_conflict"],
        message="Konflikt mavjud" if conflict["has_conflict"] else "Bo'sh",
        existing_schedule=conflict.get("existing_schedule")
    )


@router.get("/branch/{branch_id}", response_model=list)
def get_branch_schedules(
    branch_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Filial bo'yicha jadvallarni olish"""
    
    schedules = get_branch_schedule(db, branch_id)
    
    return [
        {
            "id": s.id,
            "course_id": s.course_id,
            "room_id": s.room_id,
            "day_of_week": s.day_of_week.value,
            "start_time": str(s.start_time),
            "end_time": str(s.end_time),
            "lesson_number": s.lesson_number,
            "course_name": s.course.name if s.course else "N/A",
            "room_name": s.room.name if s.room else "N/A"
        }
        for s in schedules
    ]


@router.get("/room/{room_id}/day/{day_of_week}", response_model=list)
def get_room_schedule(
    room_id: int,
    day_of_week: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Xonaning kun bo'yicha jadvalini olish"""
    
    schedules = get_room_schedule_by_day(db, room_id, day_of_week)
    
    return [
        {
            "id": s.id,
            "course_id": s.course_id,
            "start_time": str(s.start_time),
            "end_time": str(s.end_time),
            "lesson_number": s.lesson_number,
            "course_name": s.course.name if s.course else "N/A"
        }
        for s in schedules
    ]


@router.post("/generate/{course_id}", response_model=dict)
def generate_course_schedule(
    course_id: int,
    branch_id: int = Query(...),
    room_id: int = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Kurs uchun to'liq 13 darsli jadvalni avtomatik yaratish.
    Kursning dars kunlari va vaqtini hisobga olib 1-13 raqamlaydi.
    """
    
    if current_user.role not in [UserRole.ADMIN, UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Ruxsat yo'q")
    
    result = generate_full_schedule(db, course_id, branch_id, room_id)
    
    if result["success"]:
        log_activity(
            db, current_user.id, current_user.full_name, current_user.role,
            "CREATE", "SCHEDULE", course_id,
            f"13 darsli jadval avtomatik yaratildi"
        )
        return {"success": True, "message": f"{result['created']} ta jadval yaratildi"}
    else:
        raise HTTPException(status_code=400, detail=result["error"])


@router.put("/{schedule_id}", response_model=dict)
def update_schedule(
    schedule_id: int,
    schedule_data: ScheduleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Jadvalni o'zgartirish"""
    
    if current_user.role not in [UserRole.ADMIN, UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Ruxsat yo'q")
    
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Jadval topilmadi")
    
    # Konflikt tekshirish (agar vaqt o'zgarsa)
    if schedule_data.start_time or schedule_data.end_time:
        start = schedule_data.start_time or schedule.start_time
        end = schedule_data.end_time or schedule.end_time
        day = schedule_data.day_of_week.value if schedule_data.day_of_week else schedule.day_of_week.value
        
        conflict = check_room_conflict(db, schedule.room_id, day, start, end, schedule_id)
        if conflict["has_conflict"]:
            raise HTTPException(status_code=400, detail="Shu vaqtda boshqa kurs mavjud")
    
    # O'zgartirish
    if schedule_data.day_of_week:
        schedule.day_of_week = schedule_data.day_of_week
    if schedule_data.start_time:
        schedule.start_time = schedule_data.start_time
    if schedule_data.end_time:
        schedule.end_time = schedule_data.end_time
    if schedule_data.lesson_number:
        schedule.lesson_number = schedule_data.lesson_number
    if schedule_data.is_active is not None:
        schedule.is_active = schedule_data.is_active
    
    db.commit()
    
    log_activity(
        db, current_user.id, current_user.full_name, current_user.role,
        "UPDATE", "SCHEDULE", schedule_id,
        "Jadval o'zgartirildi"
    )
    
    return {"success": True, "message": "Jadval o'zgartirildi"}


@router.delete("/{schedule_id}", response_model=dict)
def delete_schedule(
    schedule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Jadvalni o'chirish (soft delete)"""
    
    if current_user.role not in [UserRole.ADMIN, UserRole.MANAGER]:
        raise HTTPException(status_code=403, detail="Ruxsat yo'q")
    
    from datetime import datetime
    
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Jadval topilmadi")
    
    schedule.deleted_at = datetime.utcnow()
    schedule.is_active = 0
    db.commit()
    
    log_activity(
        db, current_user.id, current_user.full_name, current_user.role,
        "DELETE", "SCHEDULE", schedule_id,
        "Jadval o'chirildi"
    )
    
    return {"success": True, "message": "Jadval o'chirildi"}


@router.get("/weekly/{branch_id}", response_model=dict)
def get_weekly_schedule_api(
    branch_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Haftalik jadvalni olish - 7 kun × barcha xonalar.
    Agar kun-xona bo'sh bo'lsa: "Bu xona bo'sh" javob.
    """
    
    schedule_data = get_weekly_schedule(db, branch_id)
    
    return schedule_data


@router.get("/day/{branch_id}/{day_of_week}", response_model=list)
def get_day_schedule_api(
    branch_id: int,
    day_of_week: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Shu kun uchun jadvalni olish"""
    
    if day_of_week not in ["1", "2", "3", "4", "5", "6", "7"]:
        raise HTTPException(status_code=400, detail="Kun 1-7 oralig'ida bo'lishi kerak")
    
    schedule_data = get_day_schedule(db, branch_id, day_of_week)
    
    return schedule_data

