# Imkon Education Platform - Arxitektura

## 📋 Loyiha Tasnifi

**Imkon Education** - ta'lim markazlarini boshqarish uchun web-platforma. Talabalarga kurslarni belgilash, to'lov boshqarish, davomatni qayd etish va tahliliy ma'lumotlarni ko'rish imkoniyatini beradi.

---

## 🏗️ Umumiy Arxitektura

```
┌─────────────────────────────────────────────────────────────┐
│                     Client (React + Vite)                   │
│              Frontend: Tailwind CSS styling                 │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS/HTTP
                         │
┌─────────────────────────┴────────────────────────────────────┐
│                    FastAPI Backend (8000)                    │
│              RESTful API + JWT Authentication                │
└────────────────────────┬────────────────────────────────────┘
                         │ SQLAlchemy ORM
                         │
┌─────────────────────────┴────────────────────────────────────┐
│             PostgreSQL Database (5432)                       │
│                   Relational Data Store                      │
└──────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Texnologiya Staketi

### Backend
- **Framework**: FastAPI 0.110.0
  - Tez va zamonaviy REST API
  - Automatic OpenAPI/Swagger dokumentatsiya
  - Type hints qo'llab-quvvatlaydi

- **Database ORM**: SQLAlchemy 2.0.29
  - Python-native database abstraction
  - Relationship management
  - Query builder

- **Authentication**: JWT + Passlib + Bcrypt
  - Stateless token-based auth
  - Password hashing
  
- **Scheduler**: APScheduler 3.10.4
  - Oylik to'lovlarni avtomatik bajarish
  - Cron triggers

- **Server**: Uvicorn 0.27.1
  - ASGI server
  - Async/await qo'llab-quvvatlaydi

### Database
- **PostgreSQL 15**
- Docker konteynerda running
- Volume bilan persistent storage

### Frontend
- **Framework**: React 18.2.0
  - Component-based UI
  - Hooks va state management

- **Build Tool**: Vite 5.1.0
  - Lightning-fast development server
  - Production-ready bundling

- **Styling**: Tailwind CSS 3.4.1
  - Utility-first CSS
  - Responsive design

- **HTTP Client**: Axios
  - Request/response interceptor
  - JWT token management

### Deployment
- **Docker Compose**: Multi-container orchestration
  - Database, Backend, Frontend containerized
  - Easy local development va production deployment

---

## 📁 Backend Struktura

```
backend/
├── app/
│   ├── main.py                      # FastAPI app initialization
│   │                                 # Routes registration
│   │                                 # Scheduler setup
│   │                                 # CORS middleware
│   │
│   ├── core/
│   │   ├── config.py                # Settings va environment variables
│   │   ├── database.py              # SQLAlchemy setup
│   │   └── security.py              # JWT va password utilities
│   │
│   ├── models/                       # SQLAlchemy ORM models
│   │   ├── user.py                  # User roles (admin/manager/mentor)
│   │   ├── course.py                # Course definition
│   │   ├── student.py               # Student profile
│   │   ├── enrollment.py            # Student-Course relationship
│   │   ├── attendance.py            # Lesson attendance records
│   │   ├── payment.py               # Payment transactions
│   │   ├── schedule.py              # Class schedules
│   │   ├── room.py                  # Classroom info
│   │   ├── branch.py                # Branch/location
│   │   └── activity_log.py          # Audit logs
│   │
│   ├── schemas/                      # Pydantic request/response models
│   │   ├── user.py
│   │   ├── course.py
│   │   ├── student.py
│   │   ├── payment.py
│   │   ├── attendance.py
│   │   ├── auth.py
│   │   ├── schedule.py
│   │   ├── room.py
│   │   └── branch.py
│   │
│   ├── api/                          # Route handlers
│   │   ├── deps.py                  # Dependency injections
│   │   ├── auth.py                  # Login/logout endpoints
│   │   ├── users.py                 # User CRUD operations
│   │   ├── courses.py               # Course management
│   │   ├── students.py              # Student registration
│   │   ├── enrollment.py            # Course enrollment
│   │   ├── attendance.py            # Attendance recording
│   │   ├── payments.py              # Payment tracking
│   │   ├── billing.py               # Billing operations
│   │   ├── analytics.py             # Dashboard data
│   │   ├── activity_logs.py         # Audit trail
│   │   ├── schedules.py             # Schedule management
│   │   ├── branches.py              # Branch operations
│   │   └── rooms.py                 # Room management
│   │
│   └── services/                     # Business logic
│       ├── auth.py                  # Authentication logic
│       ├── billing.py               # Billing calculations
│       ├── finance.py               # Financial calculations
│       ├── schedule.py              # Schedule processing
│       ├── schedule_view.py         # Schedule formatting
│       └── activity_logger.py       # Logging service
│
├── requirements.txt                  # Python dependencies
├── Dockerfile                        # Container image
├── create_admin.py                   # Admin user creation script
└── init_demo.py                      # Demo data initialization
```

---

## 📊 Database Schema

### Asosiy Jadvallar

#### `users` (Foydalanuvchilar)
```
id (PK) | email | full_name | phone | role | hashed_password | 
active | mentor_share | deleted_at
```
- **Roller**: admin, manager, mentor
- mentor_share: Mentorning daromad ulushi (40% default)

#### `courses` (Kurslar)
```
id (PK) | name | price | total_lessons | mentor_id (FK) | 
branch_id (FK) | created_at
```
- Price: Butun kurs narxi
- total_lessons: Darslar soni (13 default)

#### `students` (Talabalar)
```
id (PK) | first_name | last_name | phone | email | 
branch_id (FK) | created_at | deleted_at
```

#### `enrollments` (Ro'yxatga olish)
```
id (PK) | student_id (FK) | course_id (FK) | starting_lesson | 
debt | enrollment_date | status
```
- **starting_lesson**: Birinchi dars raqami (debt hisoblash uchun)
- **debt hisoblash formulasi**:
  ```
  Dars narxi = course.price / course.total_lessons
  Debt = dars_narxi × (total_lessons - starting_lesson + 1)
  ```

#### `attendance` (Davomat)
```
id (PK) | enrollment_id (FK) | lesson_number | 
marked_by_id (FK) | marked_at | status
```
- **status**: present, absent, excused

#### `payments` (To'lovlar)
```
id (PK) | enrollment_id (FK) | amount | payment_date | 
method | reference_number | created_by_id (FK)
```

#### `schedules` (Jadvallar)
```
id (PK) | course_id (FK) | room_id (FK) | 
day_of_week | start_time | end_time | created_at
```

#### `rooms` (Xonalar)
```
id (PK) | name | capacity | branch_id (FK) | created_at
```

#### `branches` (Filiallar)
```
id (PK) | name | address | phone | created_at
```

#### `activity_logs` (Aktivlik jurnali)
```
id (PK) | user_id (FK) | action | entity_type | 
entity_id | timestamp | ip_address
```

---

## 🔐 Authentication va Authorization

### JWT Token Flow
1. **Login**: `POST /api/auth/login` (email + password)
2. **Token Generation**: Server JWT token yaratadi (default 24 soat)
3. **Token Storage**: Frontend localStorage-da saqlaydi
4. **API Requests**: Header-ga `Authorization: Bearer <token>` qo'shadi
5. **Token Verification**: Backend har request-da verify qiladi

### Role-Based Access Control (RBAC)
- **Admin**: Barcha operatsiyalarga kirish, to'liq admin paneli
- **Manager**: Filialni boshqarish, to'lovlarni ko'rish
- **Mentor**: O'z kurslarini boshqarish, davomat qayd etish

---

## 🔄 Asosiy API Endpoints

### Authentication
```
POST   /api/auth/login              # Kirish
POST   /api/auth/logout             # Chiqish
GET    /api/auth/me                 # Joriy foydalanuvchi
```

### Users
```
GET    /api/users                   # Barcha foydalanuvchilar
POST   /api/users                   # Yangi foydalanuvchi yaratish
GET    /api/users/{id}              # Foydalanuvchi details
PUT    /api/users/{id}              # Foydalanuvchini tahrirlash
DELETE /api/users/{id}              # Foydalanuvchini o'chirish
```

### Courses
```
GET    /api/courses                 # Barcha kurslar
POST   /api/courses                 # Yangi kurs
GET    /api/courses/{id}            # Kurs details
PUT    /api/courses/{id}            # Kursni tahrirlash
```

### Students
```
GET    /api/students                # Barcha talabalar
POST   /api/students                # Talaba ro'yxatga olish
GET    /api/students/{id}           # Talaba details
PUT    /api/students/{id}           # Talabani tahrirlash
```

### Enrollment (Ro'yxatga olish)
```
POST   /api/students/{id}/enroll    # Talabani kursga qo'shish
GET    /api/enrollments             # Barcha ro'yxatlar
GET    /api/enrollments/{id}        # Ro'yxat details
PUT    /api/enrollments/{id}        # Ro'yxatni tahrirlash
```

### Attendance
```
POST   /api/attendance              # Davomat qayd etish
GET    /api/attendance              # Davomat rekordlari
GET    /api/attendance/{id}         # Davomat details
```

### Payments
```
POST   /api/payments                # To'lov kiritish
GET    /api/payments                # To'lovlar listi
GET    /api/payments/student/{id}   # Talaba to'lovlari
```

### Billing
```
GET    /api/billing/monthly-summary # Oylik hisoboti
POST   /api/billing/calculate       # Hisoblashni boshlash
```

### Analytics
```
GET    /api/analytics/dashboard     # Asosiy statistika
GET    /api/analytics/revenue       # Daromad tahlili
GET    /api/analytics/attendance    # Davomat tahlili
```

### Schedules
```
GET    /api/schedules               # Barcha jadvallar
POST   /api/schedules               # Yangi jadval
GET    /api/schedules/{id}          # Jadval details
```

### Branches
```
GET    /api/branches                # Barcha filiallar
POST   /api/branches                # Yangi filial
GET    /api/branches/{id}           # Filial details
```

### Rooms
```
GET    /api/rooms                   # Barcha xonalar
POST   /api/rooms                   # Yangi xona
GET    /api/rooms/{id}              # Xona details
```

---

## 💰 Billing va Debt Logic

### Hisoblash Algoritmi

1. **Kurs narxi hisoblash**:
   ```
   Dars narxi = Kurs narxi / Darslar soni (13)
   Misol: 1,000,000 / 13 = 76,923 UZS
   ```

2. **Talaba qarzi hisoblash**:
   ```
   Talaba qarzi = Dars narxi × (Jami darslar - Boshlanish dersi + 1)
   Misol: 76,923 × (13 - 3 + 1) = 846,153 UZS
   ```

3. **Oylik avtomatik billing** (APScheduler):
   - Har oy 1-kunida soat 00:00 da
   - Barcha aktiv ro'yxatlar uchun hisobot yaratiladi
   - Mentorning daromadi hisoblash: `to'lov × mentor_share`

### To'lov Statusi
- **Qisman to'langan**: Qarzi > 0 va to'lov > 0
- **To'liq to'langan**: Qarzi = 0
- **To'llanmagan**: Qarzi > 0 va to'lov = 0

---

## 🎨 Frontend Struktura

```
frontend/
├── public/                          # Static assets
│
├── src/
│   ├── main.jsx                     # React entry point
│   ├── App.jsx                      # Root component
│   ├── index.css                    # Global styles
│   ├── api.js                       # Axios instance + interceptors
│   │
│   └── components/
│       ├── Sidebar.jsx              # Navigation menu
│       ├── AdminAttendanceMonitoring.jsx  # Attendance tracking
│       ├── MentorAttendance.jsx     # Mentor attendance interface
│       ├── Schedule.jsx             # Class schedule display
│       ├── Cards.jsx                # Dashboard cards
│       └── [other components]       # Additional UI components
│
├── package.json                     # Dependencies
├── vite.config.js                   # Vite configuration
├── tailwind.config.js               # Tailwind settings
├── postcss.config.js                # PostCSS config
├── index.html                       # HTML template
└── Dockerfile                       # Container image
```

### Asosiy Components

1. **Sidebar**: Navigation va user menu
2. **Dashboard**: Asosiy statistic va cardlar
3. **Attendance Monitoring**: Davomat qayd etish interfeysi
4. **Schedule View**: Dars jadvallarini ko'rish
5. **Student Management**: Talaba ro'yxatlari
6. **Payment Tracking**: To'lovlar monitoringi

---

## 📡 API Request/Response Flow

```
┌──────────────┐
│   Frontend   │
│  (React)     │
└──────┬───────┘
       │ 1. API call (Axios)
       │    + JWT token header
       │
┌──────▼──────────────────┐
│  FastAPI Backend        │
│  ├─ Route Handler       │
│  ├─ Dependency Inject   │
│  ├─ Auth Verify         │
│  └─ Business Logic      │
└──────┬──────────────────┘
       │ 2. Database Query
       │    (SQLAlchemy)
       │
┌──────▼──────────────────┐
│   PostgreSQL Database   │
│   ├─ tables            │
│   └─ relationships     │
└──────┬──────────────────┘
       │ 3. Return Data
       │
┌──────▼──────────────────┐
│  Response (JSON)        │
│  - Status code         │
│  - Data / Error        │
└──────┬──────────────────┘
       │
┌──────▼───────┐
│   Frontend   │
│   Display    │
└──────────────┘
```

---

## 🔧 Environment Variables

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@db:5432/edudb

# JWT
JWT_SECRET=your-secret-key-change-in-production
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440

# Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123

# Frontend
VITE_API_URL=http://localhost:8000
```

---

## 🚀 Development Workflow

### Local Running

#### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend
```bash
cd frontend
npm install
npm run dev -- --host
```

#### Docker Compose
```bash
docker compose up --build
```

### Available Tasks
```bash
# Develop mode (backend + frontend parallel)
npm run dev:all

# Only backend
npm run backend:dev

# Only frontend
npm run frontend:dev
```

---

## 📈 Scaling Considerations

### Database
- Indexing on frequently queried columns
- Connection pooling (SQLAlchemy pool_pre_ping)
- Backup strategies

### Backend
- Load balancing (nginx reverse proxy)
- Caching (Redis)
- Task queue (Celery)
- Rate limiting

### Frontend
- Code splitting
- Lazy loading
- CDN integration
- Service workers

---

## 🔒 Security Features

- **JWT Authentication**: Secure token-based auth
- **Password Hashing**: Bcrypt + Passlib
- **CORS Middleware**: Cross-origin requests control
- **Activity Logging**: Audit trail for all operations
- **Role-Based Access**: Fine-grained permissions
- **SQL Injection Prevention**: SQLAlchemy parameterized queries
- **XSS Protection**: React auto-escaping

---

## 📝 Logging va Monitoring

### Backend Logging
- INFO: Startup events, scheduler
- WARNING: Potential issues
- ERROR: Failed operations, exceptions

### Activity Logs Database
- Track user actions
- Entity type va ID
- Timestamp va IP address

---

## 🎯 Key Features Summary

✅ **Multi-role system** (Admin/Manager/Mentor)
✅ **Course management** with lesson-based pricing
✅ **Student enrollment** with automatic debt calculation
✅ **Attendance tracking** per lesson
✅ **Payment management** with transaction history
✅ **Automatic monthly billing** via scheduler
✅ **Dashboard analytics** for insights
✅ **Branch/location management**
✅ **Schedule management** with room assignment
✅ **Activity audit logs** for compliance
✅ **JWT-based authentication**
✅ **Responsive UI** with Tailwind CSS
✅ **Docker containerization** for easy deployment

---

## 📞 Support va Contributions

Loyihani rivojlantirish uchun:
1. `.env` faylini sozlang
2. `docker compose up --build` bilan ishga tushiring
3. Admin panel: http://localhost:8000/docs
4. Frontend: http://localhost:5173

