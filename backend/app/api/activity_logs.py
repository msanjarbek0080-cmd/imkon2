from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional
from datetime import datetime, timedelta

from ..core.database import get_db
from ..models.activity_log import ActivityLog
from .deps import require_role, get_current_user
from ..models.user import UserRole
from ..services.activity_logger import get_action_description


router = APIRouter(prefix="/activity-logs", tags=["activity-logs"])


@router.get("", dependencies=[Depends(require_role(UserRole.admin))])
def get_activity_logs(
    db: Session = Depends(get_db),
    limit: int = Query(50, description="Number of logs to return"),
    offset: int = Query(0, description="Number of logs to skip"),
    user_id: Optional[int] = Query(None, description="Filter by user ID"),
    action: Optional[str] = Query(None, description="Filter by action type"),
    resource_type: Optional[str] = Query(None, description="Filter by resource type"),
    date_from: Optional[str] = Query(None, description="Filter from date (YYYY-MM-DD)"),
    date_to: Optional[str] = Query(None, description="Filter to date (YYYY-MM-DD)")
):
    """
    Faqat admin barcha activity loglarni ko'ra oladi
    """
    
    query = db.query(ActivityLog).order_by(desc(ActivityLog.created_at))
    
    # Filterlar
    if user_id:
        query = query.filter(ActivityLog.user_id == user_id)
    
    if action:
        query = query.filter(ActivityLog.action == action)
    
    if resource_type:
        query = query.filter(ActivityLog.resource_type == resource_type)
    
    if date_from:
        try:
            from_date = datetime.strptime(date_from, "%Y-%m-%d")
            query = query.filter(ActivityLog.created_at >= from_date)
        except ValueError:
            pass
    
    if date_to:
        try:
            to_date = datetime.strptime(date_to, "%Y-%m-%d") + timedelta(days=1)
            query = query.filter(ActivityLog.created_at < to_date)
        except ValueError:
            pass
    
    # Pagination
    total_count = query.count()
    logs = query.offset(offset).limit(limit).all()
    
    # Response formatting
    formatted_logs = []
    for log in logs:
        description = get_action_description(log.action, log.resource_type, log.user_name, log.details)
        
        formatted_logs.append({
            "id": log.id,
            "user_id": log.user_id,
            "user_name": log.user_name,
            "user_role": log.user_role,
            "action": log.action,
            "resource_type": log.resource_type,
            "resource_id": log.resource_id,
            "description": description,
            "details": log.details,
            "ip_address": log.ip_address,
            "created_at": log.created_at.isoformat() if log.created_at else None
        })
    
    return {
        "logs": formatted_logs,
        "total_count": total_count,
        "limit": limit,
        "offset": offset
    }


@router.get("/stats", dependencies=[Depends(require_role(UserRole.admin))])
def get_activity_stats(db: Session = Depends(get_db)):
    """
    Activity logs statistikasi
    """
    
    # Oxirgi 24 soat ichidagi amallar
    last_24h = datetime.now() - timedelta(hours=24)
    recent_count = db.query(ActivityLog).filter(ActivityLog.created_at >= last_24h).count()
    
    # Top actions
    from sqlalchemy import func
    top_actions = db.query(
        ActivityLog.action,
        func.count(ActivityLog.id).label('count')
    ).group_by(ActivityLog.action).order_by(desc(func.count(ActivityLog.id))).limit(5).all()
    
    # Top users (by activity count)
    top_users = db.query(
        ActivityLog.user_name,
        ActivityLog.user_role,
        func.count(ActivityLog.id).label('count')
    ).group_by(ActivityLog.user_name, ActivityLog.user_role).order_by(desc(func.count(ActivityLog.id))).limit(5).all()
    
    # Resource type breakdown
    resource_stats = db.query(
        ActivityLog.resource_type,
        func.count(ActivityLog.id).label('count')
    ).group_by(ActivityLog.resource_type).order_by(desc(func.count(ActivityLog.id))).all()
    
    return {
        "total_logs": db.query(ActivityLog).count(),
        "recent_24h": recent_count,
        "top_actions": [{"action": action, "count": count} for action, count in top_actions],
        "top_users": [{"user_name": name, "user_role": role, "count": count} for name, role, count in top_users],
        "resource_stats": [{"resource_type": resource, "count": count} for resource, count in resource_stats]
    }