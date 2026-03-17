import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
import logging
import os

from app.core.database import Base, engine, SessionLocal
from app.core.config import get_settings
from app.core.security import get_password_hash
from app.models import User, UserRole
from app.api import auth, courses, students, payments, attendance, analytics, users, billing, activity_logs, branches, rooms, schedules
from app.services.billing import calculate_monthly_billing

logger = logging.getLogger(__name__)

settings = get_settings()
app = FastAPI(title=settings.project_name)

# Initialize scheduler
scheduler = BackgroundScheduler()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://www.imkon-education.uz",
        "https://imkon-education.uz",
        "https://imkon-education-production.up.railway.app",
        "https://backend-production.up.railway.app",
        "http://localhost:5173",
        "http://localhost:3000",
        "https://*.vercel.app",  # Vercel domains
        "https://your-frontend-url.vercel.app",  # Specific frontend URL
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files - uploads papkasi
uploads_path = os.path.join(os.path.dirname(__file__), '..', 'uploads')
os.makedirs(uploads_path, exist_ok=True)
app.mount("/api/uploads", StaticFiles(directory=uploads_path), name="uploads")


def run_monthly_billing():
    """Oylik to'lovlarni avtomatik bajarish"""
    try:
        logger.info("Starting automatic monthly billing...")
        result = calculate_monthly_billing()
        logger.info(f"✅ Monthly billing completed: {len(result)} records processed")
    except Exception as e:
        logger.error(f"❌ Monthly billing error: {str(e)}")


@app.on_event("startup")
def on_startup() -> None:
    try:
        # Jadvallarni yaratish (agar mavjud bo'lmasa)
        Base.metadata.create_all(bind=engine)
        seed_admin()
        
        # Schedulerni ishga tushirish
        if not scheduler.running:
            # Har oy 1-kunida soat 00:00 da billing bajarish
            scheduler.add_job(
                run_monthly_billing,
                CronTrigger(day=1, hour=0, minute=0),
                id='monthly_billing',
                name='Monthly Billing Job',
                replace_existing=True
            )
            scheduler.start()
            logger.info("✅ Billing scheduler started (1st day of month at 00:00)")
    except Exception as e:
        print(f"Startup warning (DB may not be available): {e}")


@app.on_event("shutdown")
def on_shutdown():
    """Scheduler-ni to'xtatish"""
    if scheduler.running:
        scheduler.shutdown()
        logger.info("Billing scheduler stopped")


def seed_admin() -> None:
    db: Session = SessionLocal()
    try:
        admin = db.query(User).filter(User.email == settings.admin_email).first()
        if not admin:
            user = User(
                email=settings.admin_email,
                full_name="Default Admin",
                hashed_password=get_password_hash(settings.admin_password),
                role=UserRole.admin,
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            logger.info(f"✅ Admin yuzer yaratildi: {settings.admin_email}")
        else:
            logger.info(f"ℹ️ Admin yuzer allaqachon mavjud: {settings.admin_email}")
    except Exception as e:
        logger.error(f"❌ Admin seed xatoli: {str(e)}")
        db.rollback()
    finally:
        db.close()


app.include_router(auth.router, prefix="/api")
app.include_router(courses.router, prefix="/api")
app.include_router(students.router, prefix="/api")
app.include_router(payments.router, prefix="/api")
app.include_router(attendance.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(billing.router, prefix="/api")
app.include_router(activity_logs.router, prefix="/api")
app.include_router(branches.router, prefix="/api")
app.include_router(rooms.router, prefix="/api")
app.include_router(schedules.router, prefix="/api")


@app.get("/health")
def health_check():
    return {"status": "healthy"}

# Vercel uchun lambda handler
handler = app
