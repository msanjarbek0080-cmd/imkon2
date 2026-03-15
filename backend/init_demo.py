#!/usr/bin/env python3
"""
Database schema, admin va demo ma'lumotlarni yaratish
"""

import sys
sys.path.insert(0, '/Users/sanjarbek/plan2')

from backend.app.core.database import SessionLocal, Base, engine
from backend.app.models import User, Branch, Course, Student, Enrollment, Attendance, Schedule, Room
from backend.app.models.user import UserRole
from backend.app.models.attendance import AttendanceStatus
from backend.app.core.security import get_password_hash
from datetime import datetime, timedelta

db = SessionLocal()

try:
    # ===== SCHEMA YARATISH =====
    print("🔧 Database schema yaratilmoqda...\n")
    Base.metadata.create_all(bind=engine)
    print("✅ Schema yaratildi!\n")
    
    # ===== ADMIN FOYDALANUVCHI YARATISH =====
    print("👤 Foydalanuvchilar yaratilmoqda...\n")
    
    # Admin
    existing_admin = db.query(User).filter(User.email == "admin@example.com").first()
    if not existing_admin:
        admin = User(
            email="admin@example.com",
            hashed_password=get_password_hash("admin123"),
            full_name="Admin User",
            role=UserRole.admin,
            phone="+998901234567"
        )
        db.add(admin)
        db.flush()
    else:
        admin = existing_admin
    
    # Mentor
    existing_mentor = db.query(User).filter(User.email == "mentor@example.com").first()
    if not existing_mentor:
        mentor = User(
            email="mentor@example.com",
            hashed_password=get_password_hash("mentor123"),
            full_name="Mentor User",
            role=UserRole.mentor,
            phone="+998911234567"
        )
        db.add(mentor)
        db.flush()
    else:
        mentor = existing_mentor
    
    # Manager
    existing_manager = db.query(User).filter(User.email == "manager@example.com").first()
    if not existing_manager:
        manager = User(
            email="manager@example.com",
            hashed_password=get_password_hash("manager123"),
            full_name="Manager User",
            role=UserRole.manager,
            phone="+998921234567"
        )
        db.add(manager)
        db.flush()
    else:
        manager = existing_manager
    
    db.commit()
    print("✅ Foydalanuvchilar yaratildi!\n")
    
    # ===== FILIAL YARATISH =====
    print("🏢 Filial yaratilmoqda...\n")
    existing_branch = db.query(Branch).filter(Branch.name == "Imkon Education").first()
    if not existing_branch:
        branch = Branch(
            name="Imkon Education",
            center="Tashkent",
            address="Tashkent City"
        )
        db.add(branch)
        db.flush()
    else:
        branch = existing_branch
    
    db.commit()
    print("✅ Filial yaratildi!\n")
    
    # ===== XONA YARATISH =====
    print("🏛️  Xona yaratilmoqda...\n")
    existing_room = db.query(Room).filter(Room.name == "101").first()
    if not existing_room:
        room = Room(
            name="101",
            capacity=30,
            branch_id=branch.id
        )
        db.add(room)
        db.flush()
    else:
        room = existing_room
    
    db.commit()
    print("✅ Xona yaratildi!\n")
    
    # ===== KURS YARATISH =====
    print("📚 Kurs yaratilmoqda...\n")
    existing_course = db.query(Course).filter(Course.name == "Python Asoslari").first()
    if not existing_course:
        course = Course(
            name="Python Asoslari",
            price=500000,
            mentor_id=mentor.id,
            total_lessons=8
        )
        db.add(course)
        db.flush()
    else:
        course = existing_course
    
    db.commit()
    print("✅ Kurs yaratildi!\n")
    
    # ===== O'QUVCHI YARATISH =====
    print("👨‍🎓 O'quvchilar yaratilmoqda...\n")
    students = []
    for i in range(1, 6):
        existing_student = db.query(Student).filter(Student.phone == f"+9989{10000000+i}").first()
        if not existing_student:
            student = Student(
                full_name=f"Student {i}",
                phone=f"+9989{10000000+i}",
                balance=0.0
            )
            db.add(student)
            db.flush()
            students.append(student)
        else:
            students.append(existing_student)
    
    db.commit()
    print(f"✅ {len(students)} o'quvchi yaratildi!\n")
    
    # ===== RO'YXAT YARATISH =====
    print("📝 Ro'yxat (Enrollment) yaratilmoqda...\n")
    for student in students:
        existing_enrollment = db.query(Enrollment).filter(
            Enrollment.student_id == student.id,
            Enrollment.course_id == course.id
        ).first()
        if not existing_enrollment:
            enrollment = Enrollment(
                student_id=student.id,
                course_id=course.id
            )
            db.add(enrollment)
    
    db.commit()
    print("✅ Ro'yxat yaratildi!\n")
    
    # ===== DARS JAdvAL YARATISH =====
    print("📅 Dars jadvali yaratilmoqda...\n")
    from backend.app.models.schedule import DayOfWeek
    from datetime import time as dt_time
    base_date = datetime.now()
    times = [(dt_time(9, 0), dt_time(10, 30)), (dt_time(10, 30), dt_time(12, 0)), (dt_time(14, 0), dt_time(15, 30))]
    for i in range(1, 4):
        existing_schedule = db.query(Schedule).filter(
            Schedule.course_id == course.id,
            Schedule.lesson_number == i
        ).first()
        if not existing_schedule:
            start_t, end_t = times[i-1]
            schedule = Schedule(
                course_id=course.id,
                room_id=room.id,
                branch_id=branch.id,
                day_of_week=DayOfWeek.MONDAY,
                start_time=start_t,
                end_time=end_t,
                lesson_number=i
            )
            db.add(schedule)
    
    db.commit()
    print("✅ Dars jadvali yaratildi!\n")
    
    # ===== DAVOMAT YARATISH =====
    print("✅ Davomat ma'lumotlari yaratilmoqda...\n")
    statuses = [AttendanceStatus.present, AttendanceStatus.absent]
    base_date = datetime.now()
    for i, student in enumerate(students):
        for j in range(3):
            lesson_date = (base_date - timedelta(days=j)).date()
            existing_attendance = db.query(Attendance).filter(
                Attendance.student_id == student.id,
                Attendance.course_id == course.id,
                Attendance.lesson_date == lesson_date
            ).first()
            if not existing_attendance:
                attendance = Attendance(
                    student_id=student.id,
                    course_id=course.id,
                    lesson_date=lesson_date,
                    status=statuses[i % 2]  # Ayrim present, ayrim absent
                )
                db.add(attendance)
    
    db.commit()
    print("✅ Davomat ma'lumotlari yaratildi!\n")
    
    # ===== NATIJALAR =====
    print("=" * 60)
    print("✅ DATABASE TAYYOR!")
    print("=" * 60 + "\n")

    print("📋 KIRIШ PARAOLLARI:\n")
    print("👨‍💼 ADMIN:")
    print("   Email: admin@example.com")
    print("   Parol: admin123\n")
    
    print("�‍🏫 MENTOR:")
    print("   Email: mentor@example.com")
    print("   Parol: mentor123\n")
    
    print("👨‍💼 MANAGER:")
    print("   Email: manager@example.com")
    print("   Parol: manager123\n")


except Exception as e:
    db.rollback()
    print(f"❌ Xato: {e}")
    import traceback
    traceback.print_exc()
finally:
    db.close()
