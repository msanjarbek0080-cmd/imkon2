import json
from fastapi import Request
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any

from ..models.activity_log import ActivityLog
from ..models.user import User


def log_activity(
    db: Session,
    user_id: int,
    action: str,
    resource_type: str,
    resource_id: Optional[int] = None,
    details: Optional[Dict[str, Any]] = None,
    request: Optional[Request] = None
):
    """
    Foydalanuvchi amallarini qayd qilish
    
    Args:
        db: Database session
        user_id: Foydalanuvchi ID
        action: Amal turi (CREATE, UPDATE, DELETE, RESTORE, LOGIN, etc.)
        resource_type: Resurs turi (student, payment, course, user, etc.)
        resource_id: Ta'sir qilingan resurs ID
        details: Qo'shimcha ma'lumotlar (dict formatda)
        request: FastAPI request obyekti (IP address uchun)
    """
    
    # User ma'lumotlarini olish
    user = db.get(User, user_id)
    if not user:
        return
    
    # IP address olish
    ip_address = None
    if request:
        ip_address = request.client.host if hasattr(request, 'client') and request.client else None
    
    # Details ni JSON formatga o'tkazish
    details_json = None
    if details:
        try:
            details_json = json.dumps(details, ensure_ascii=False)
        except:
            details_json = str(details)
    
    # Log yozish
    activity_log = ActivityLog(
        user_id=user_id,
        user_name=user.full_name,
        user_role=user.role.value,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details_json,
        ip_address=ip_address
    )
    
    db.add(activity_log)
    db.commit()


def get_action_description(action: str, resource_type: str, user_name: str, details: str = None) -> str:
    """
    Amal tavsifi yaratish
    """
    # Details ni parse qilish
    details_dict = {}
    if details:
        try:
            details_dict = json.loads(details)
        except:
            pass
    
    if action == "CREATE":
        if resource_type == "student":
            student_name = details_dict.get("student_name", "Noma'lum talaba")
            course_name = details_dict.get("course_name", "Noma'lum kurs")
            starting_lesson = details_dict.get("starting_lesson", "N/A")
            initial_debt = details_dict.get("initial_debt", 0)
            return f"{user_name} yangi talaba qo'shdi: {student_name} → {course_name} kursiga ({starting_lesson}-darsdan, -{initial_debt:,.0f} sum debt)"
        
        elif resource_type == "payment":
            student_name = details_dict.get("student_name", "Noma'lum talaba")
            amount = details_dict.get("amount", 0)
            method = details_dict.get("method", "N/A")
            old_balance = details_dict.get("old_balance", 0)
            new_balance = details_dict.get("new_balance", 0)
            return f"{user_name} to'lov qabul qildi: {student_name} → +{amount:,.0f} sum ({method}), balans: {old_balance:,.0f} → {new_balance:,.0f}"
        
        elif resource_type == "course":
            course_name = details_dict.get("course_name", "Noma'lum kurs")
            price = details_dict.get("price", 0)
            mentor_name = details_dict.get("mentor_name", "Mentorsiz")
            return f"{user_name} yangi kurs yaratdi: {course_name} ({price:,.0f} sum, mentor: {mentor_name})"
        
        elif resource_type == "user":
            full_name = details_dict.get("full_name", "N/A")
            role = details_dict.get("role", "N/A")
            return f"{user_name} yangi foydalanuvchi qo'shdi: {full_name} ({role} roli)"
        
        elif resource_type == "enrollment":
            student_name = details_dict.get("student_name", "N/A")
            course_name = details_dict.get("course_name", "N/A")
            return f"{user_name} talabani kursga yozdi: {student_name} → {course_name}"
    
    elif action == "DELETE":
        if resource_type == "student":
            student_name = details_dict.get("student_name", "Noma'lum talaba")
            balance = details_dict.get("balance_at_deletion", 0)
            return f"{user_name} talabani o'chirdi: {student_name} (balans: {balance:,.0f} sum)"
        
        elif resource_type == "payment":
            amount = details_dict.get("amount", 0)
            student_name = details_dict.get("student_name", "N/A")
            return f"{user_name} to'lovni o'chirdi: {student_name} → -{amount:,.0f} sum"
        
        elif resource_type == "course":
            course_name = details_dict.get("course_name", "N/A")
            return f"{user_name} kursni o'chirdi: {course_name}"
    
    elif action == "RESTORE":
        if resource_type == "student":
            student_name = details_dict.get("student_name", "Noma'lum talaba")
            return f"{user_name} talabani tikladi: {student_name}"
        
        elif resource_type == "payment":
            amount = details_dict.get("amount", 0)
            return f"{user_name} to'lovni tikladi: +{amount:,.0f} sum"
    
    elif action == "UPDATE":
        if resource_type == "student":
            student_name = details_dict.get("student_name", "N/A")
            changed_fields = details_dict.get("changed_fields", [])
            fields_str = ", ".join(changed_fields) if changed_fields else "ma'lumotlar"
            return f"{user_name} talaba ma'lumotlarini yangiladi: {student_name} ({fields_str})"
        
        elif resource_type == "course":
            course_name = details_dict.get("course_name", "N/A")
            changed_fields = details_dict.get("changed_fields", [])
            fields_str = ", ".join(changed_fields) if changed_fields else "ma'lumotlar"
            return f"{user_name} kurs ma'lumotlarini yangiladi: {course_name} ({fields_str})"
        
        elif resource_type == "user":
            target_user_name = details_dict.get("user_name", "N/A")
            changes = details_dict.get("changes", {})
            changes_str = ", ".join([f"{k}: {v}" for k, v in changes.items()]) if changes else "ma'lumotlar"
            return f"{user_name} foydalanuvchi ma'lumotlarini yangiladi: {target_user_name} ({changes_str})"
    
    elif action == "LOGIN":
        if resource_type == "auth":
            login_time = details_dict.get("login_time", "N/A")
            return f"{user_name} tizimga kirdi"
    
    elif action == "LOGOUT":
        if resource_type == "auth":
            return f"{user_name} tizimdan chiqdi"
    
    # Fallback description
    resource_names = {
        "student": "talaba",
        "payment": "to'lov", 
        "course": "kurs",
        "user": "foydalanuvchi",
        "enrollment": "yozilish"
    }
    action_names = {
        "CREATE": "yaratdi",
        "DELETE": "o'chirdi", 
        "RESTORE": "tikladi",
        "UPDATE": "yangiladi"
    }
    
    resource_name = resource_names.get(resource_type, resource_type)
    action_name = action_names.get(action, action.lower())
    
    return f"{user_name} {resource_name}ni {action_name}"