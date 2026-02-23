# Imkon Education Scaffold

Minimal stack with FastAPI, PostgreSQL, React + Tailwind, and Docker Compose. Covers auth (Admin/Manager/Mentor), 13-lesson debt logic, attendance, payments, and dashboard stubs.

## Stack
- Backend: FastAPI + SQLAlchemy, JWT auth
- DB: PostgreSQL (in Compose)
- Frontend: React (Vite) + Tailwind
- Orchestration: Docker Compose

## Quick start
1) Copy `.env.example` to `.env` and adjust secrets.
2) Build and run:
```
docker compose up --build
```
3) Backend: http://localhost:8000/docs
4) Frontend: http://localhost:5173 (served via Nginx).

## Default admin
- Email: admin@example.com
- Password: admin123

## Key endpoints
- POST /api/auth/login
- POST /api/students (assign course + compute debt)
- POST /api/attendance (mentor/admin/manager)
- GET  /api/analytics/dashboard (admin/manager)

## Debt formula
Price per lesson = price / total_lessons (default 13). Debt = per_lesson * (total_lessons - starting_lesson + 1).

## Development (optional)
- Backend local: `uvicorn app.main:app --reload --host 0.0.0.0 --port 8000` inside backend/ (requires virtualenv, install `pip install -r requirements.txt`).
- Frontend local: `npm install && npm run dev -- --host` inside frontend/.

## Notes
- JWT stored in localStorage (demo). Protect in production.
- CORS is open for local testing.
# Imkon-education
# Imkon-education
