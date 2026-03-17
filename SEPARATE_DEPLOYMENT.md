# 🚀 Frontend & Backend Alohida Deployment

## 📋 Tushuncha
Frontend va backendni alohida Vercel project sifatida deploy qilamiz:
- **Frontend**: `imkon-education-frontend.vercel.app`
- **Backend**: `imkon-education-backend.vercel.app`

## 🎯 Qadam 1: Backend Deploy

### 1. Backend Repository
1. Vercel Dashboard → "Add New" → "Project"
2. GitHub repository ni tanlang
3. Root directory: `backend`
4. Framework preset: "Other"
5. Build Command: (avtomatik aniqlanadi)
6. "Deploy" tugmasini bosing

### 2. Backend Environment Variables
```
DATABASE_URL=postgresql://neondb_owner:npg_DoO6UrJtk9cz@ep-quiet-grass-ag6dv18r-pooler.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require
JWT_SECRET=EduPlatform_Aynur_Secret_2026_Key_!_907088642
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123
```

### 3. Backend Test
Backend deploy bo'lgandan so'ng:
```
https://imkon-education-backend-*.vercel.app/api/health
```

## 🎯 Qadam 2: Frontend Deploy

### 1. Frontend Repository
1. Vercel Dashboard → "Add New" → "Project"
2. GitHub repository ni tanlang (xuddi shu repository)
3. Root directory: `frontend`
4. Framework preset: "Vite"
5. Build Command: `npm run build`
6. Output Directory: `dist`
7. "Deploy" tugmasini bosing

### 2. Frontend Environment Variables
```
VITE_API_URL=https://imkon-education-backend-*.vercel.app/api
```

### 3. Frontend Test
Frontend deploy bo'lgandan so'ng:
- Login qiling: admin@example.com / admin123
- API ishlashini tekshiring

## 🔧 Konfiguratsiya Tafsilotlari

### Backend (`backend/vercel.json`)
```json
{
  "name": "imkon-education-backend",
  "builds": [
    {
      "src": "api/requirements.txt",
      "use": "@vercel/python"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/api/index.py"
    }
  ]
}
```

### Frontend (`frontend/vercel.json`)
```json
{
  "name": "imkon-education-frontend",
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "dist"
      }
    }
  ]
}
```

## 🔄 URL Manzillari

Deploy qilingandan so'ng:
- **Backend**: `https://imkon-education-backend-abc123.vercel.app`
- **Frontend**: `https://imkon-education-frontend-def456.vercel.app`

## ⚙️ Sozlash Qadamlari

### 1. Backend URL ni Frontendga o'rnatish
1. Backend deploy bo'lgandan so'ng URL ni oling
2. Frontend project settings → Environment Variables
3. `VITE_API_URL` ga backend URL + `/api` qo'shing

### 2. Backend CORS ni yangilash
1. Frontend deploy bo'lgandan so'ng URL ni oling
2. Backend `api/index.py` da CORS ga qo'shing
3. Backend ni qayta deploy qiling

## 🎉 Natija

- **Frontend**: React app alohida ishlaydi
- **Backend**: FastAPI API alohida ishlaydi
- **Scaling**: Har birini alohida scaling qilish mumkin
- **Cost**: Faqat ishlatilgan resurslar uchun to'lash

## 🔍 Testlash

1. **Backend**: `/api/health` endpoint
2. **Frontend**: Login va dashboard
3. **CORS**: Frontend backendga murojaat qila oladimi
4. **Auth**: Token ishlashi

## 📝 Eslatmalar

- Backend URL frontend environment variables da bo'lishi shart
- Frontend URL backend CORS da bo'lishi shart
- Ikkala project ham GitHub repository ulanishi kerak
- Environment Variables har bir project uchun alohida sozlanadi
