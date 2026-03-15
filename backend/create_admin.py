#!/usr/bin/env python3
"""
Birinchi admin foydalanuvchisini yaratish
"""

import sys
sys.path.insert(0, '/Users/sanjarbek/plan2')

from backend.app.core.database import SessionLocal, Base, engine
from backend.app.models import User
from backend.app.models.user import UserRole
from backend.app.core.security import get_password_hash

db = SessionLocal()

try:
    # ===== SCHEMA YARATISH =====
    print("🔧 Database schema yaratilmoqda...\n")
    Base.metadata.create_all(bind=engine)
    print("✅ Schema yaratildi!\n")
    
    # ===== ADMIN FOYDALANUVCHI YARATISH =====
    print("👤 Admin foydalanuvchi yaratilmoqda...\n")
    
    # Agar admin allaqachon mavjud bo'lsa, yashiramiz
    existing_admin = db.query(User).filter(User.email == "admin@example.com").first()
    if existing_admin:
        print("⚠️  Admin foydalanuvchi allaqachon mavjud!")
        print(f"   Email: {existing_admin.email}\n")
    else:
        admin = User(
            email="admin@example.com",
            hashed_password=get_password_hash("admin123"),
            full_name="Admin User",
            role=UserRole.admin,
            phone="+998901234567"
        )
        db.add(admin)
        db.commit()
        print("✅ Admin yaratildi!\n")
    
    # ===== NATIJALAR =====
    print("=" * 60)
    print("✅ DATABASE TAYYOR!")
    print("=" * 60 + "\n")

    print("📋 KIRIШ PARAOLLARI:\n")
    print("👨‍💼 ADMIN:")
    print("   Email: admin@example.com")
    print("   Parol: admin123\n")

except Exception as e:
    db.rollback()
    print(f"❌ Xato: {e}")
    import traceback
    traceback.print_exc()
finally:
    db.close()
