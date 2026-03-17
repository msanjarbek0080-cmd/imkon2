# Vercel Deployment Setup

## 1. Vercel Dashboard Sozlash

### Environment Variables (Vercel Dashboard -> Project -> Settings -> Environment Variables):
```
DATABASE_URL=postgresql://username:password@host:port/database
JWT_SECRET=sizning_super_secret_keyingiz_256_bitdan_kam_bo'lmasin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

## 2. Database Sozlash

### Variant 1: Vercel Postgres (Tavsiya etiladi)
1. Vercel Dashboard -> Storage -> Create Database
2. PostgreSQL tanlang
3. Region: "Washington D.C (East Coast USA)" yoki eng yaqin
4. DATABASE_URL ni Environment Variables ga qo'shing

### Variant 2: Neon.tech
1. https://neon.tech da ro'yxatdan o'ting
2. Yangi project yarating
3. Connection string ni oling
4. DATABASE_URL ga qo'shing

### Variant 3: Supabase
1. https://supabase.com da ro'yxatdan o'ting
2. Yangi project yarating
3. Project Settings -> Database -> Connection string
4. DATABASE_URL ga qo'shing

## 3. Backend Konfiguratsiyasi

Backend allaqachon sozlangan:
- ✅ FastAPI app
- ✅ CORS yoqilgan
- ✅ API routes
- ✅ Environment variables
- ✅ Database ulanishi

## 4. Frontend Konfiguratsiyasi

Frontend allaqachon sozlangan:
- ✅ API URL moslash
- ✅ Build konfiguratsiyasi
- ✅ Vercel build

## 5. Deployment Qadamlari

### 1-usul: GitHub Integration
1. Vercel dashboard ga kiring
2. "Add New" -> "Project"
3. GitHub repository ni tanlang
4. "Deploy" tugmasini bosing

### 2-usul: Vercel CLI (agar o'rnatilsa)
```bash
vercel login
vercel --prod
```

## 6. Testlash

Deployment dan so'ng:
1. Frontend URL oching
2. Login qiling: admin@example.com / admin123
3. API ishlashini tekshiring: `/api/health`

## 7. Troubleshooting

### Agar login ishlamasa:
1. Environment variables tekshiring
2. Database ulanishini tekshiring
3. Backend loglarini ko'ring

### Agar 404 xatosi bo'lsa:
1. Vercel routes tekshiring
2. API path mosligini tekshiring

### Agar CORS xatosi bo'lsa:
1. Frontend URL ni CORS ga qo'shing

## 8. Muhim Narsalar

- JWT_SECRET 256+ bit bo'lishi kerak
- Database URL to'g'ri formatda bo'lishi kerak
- Admin parolini o'zgartirish tavsiya etiladi
- HTTPS mandatory (Vercel avtomatik qiladi)
