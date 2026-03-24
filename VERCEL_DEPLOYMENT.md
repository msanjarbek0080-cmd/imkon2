# 🚀 Vercel Deployment Guide - TAYYORLANGAN

## ✅ Tayyorlik Status

Bu loyiha **100% Vercel uchun tayyor**:
- ✅ `vercel.json` - Konfiguratsiya sozlangan
- ✅ `backend/api/index.py` - Serverless function
- ✅ `frontend/vite.config.js` - Build optimallashgan
- ✅ `frontend/src/api.js` - API routing Vercel uchun
- ✅ `.vercelignore` - Kerak bo'lmagan fayllar olib tashlangan

---

## 📋 Deployment Qadamlari

### 1️⃣ **Vercel Account Yaratish**
```
1. https://vercel.com ga kiring
2. GitHub bilan sign up qiling
3. Vercel uchun permission bering
```

### 2️⃣ **Project Import Qilish**
```
1. Vercel Dashboard -> "Add New" -> "Project"
2. GitHub repository tanlang: "Imkon-education"
3. Root directory: "/" (default)
4. Framework: "Other" (monorepo)
5. "Import Project" tugmasini bosing
```

### 3️⃣ **Environment Variables O'rnatish**

Vercel Dashboard -> Project Settings -> Environment Variables

**Qo'shish kerak bo'lgan variables:**

```bash
# Database (Neon.tech, Supabase yoki Vercel Postgres)
DATABASE_URL=postgresql://username:password@host:port/database

# JWT Configuration
JWT_SECRET=your_super_secret_key_256bit_or_longer_required
JWT_ALGORITHM=HS256

# Tokens
ACCESS_TOKEN_EXPIRE_MINUTES=1440

# Admin Credentials
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_secure_password_change_this

# Optional: API URL (agarda needed bo'lsa)
VITE_API_URL=https://your-vercel-domain.vercel.app
```

### 4️⃣ **Database Setup**

#### Variant A: Vercel Postgres (Tavsiya etiladi)
```
1. Project Settings -> Storage
2. "Create Database" -> PostgreSQL
3. "Connect" tugmasini bosing
4. DATABASE_URL avtomatik qo'shiladi
```

#### Variant B: Neon.tech (Free)
```
1. https://neon.tech ga kiring
2. Yangi project yarating
3. Connection string oling
4. DATABASE_URL ga qo'shing
```

#### Variant C: Supabase (Free)
```
1. https://supabase.com ga kiring
2. Yangi project yarating
3. Project Settings -> Database -> Connection strings
4. DATABASE_URL ga qo'shing
```

### 5️⃣ **Deploy**

```bash
1. Environment Variables barcha qo'shilganini tekshiring
2. "Deploy" tugmasini bosing
3. Build jarayoni 3-5 minut davom etadi
4. Deployment complete! 🎉
```

---

## 🔗 **URLs**

Deployment muvaffaqiyatli bo'lgandan so'ng:

- **Frontend**: `https://your-project.vercel.app`
- **Backend API**: `https://your-project.vercel.app/api`
- **Health Check**: `https://your-project.vercel.app/api/health`

---

## 🧪 **Testing**

### 1. Frontend oching
```
https://your-project.vercel.app
```

### 2. Login qiling
```
Email: admin@example.com
Password: (o'rnatgan parol)
```

### 3. API Health Check
```bash
curl https://your-project.vercel.app/api/health
```

### 4. Backend Logs Tekshirish
```
Vercel Dashboard -> Project -> Deployments -> Logs
```

---

## ⚠️ **Muhim Notes**

1. **JWT_SECRET** - Production da qat'iy sirli qiymat bo'lishi kerak (256+ bit)
2. **ADMIN_PASSWORD** - `admin123` o'z parolingiz bilan almashtiring
3. **DATABASE_URL** - SSL mode bilan to'g'ri ishlatish kerak
4. **CORS** - Vercel domain avtomatik qo'shiladi
5. **Build Time** - Birinchi deployment 5-10 minut vaqt olishi mumkin

---

## 🔧 **Troubleshooting**

### ❌ 502 Bad Gateway
- Database ulanish string tekshiring
- Environment variables o'zgarmaganini tekshiring
- Backend logs ni ko'ring

### ❌ 404 API Errors
- `/api` endpoints ishlashini tekshiring
- CORS sozlamalari tekshiring
- Vercel routes tekshiring

### ❌ Deployment Fails
- Build logs ni ko'ring: Vercel Dashboard -> Deployments
- Python dependencies tekshiring
- Node.js version tekshiring

### ❌ Frontend Login ishlamasa
- Database connection tekshiring
- JWT_SECRET to'g'ri formatda ekanligini tekshiring
- Admin user seed qilinganini tekshiring

---

## 📊 **Deployment Muvaffaqiyatlik Checklist**

- [ ] GitHub account bilan Vercel connect qilgan
- [ ] Repository Vercel ga import qilgan
- [ ] Environment variables barcha qo'shgan
- [ ] Database setup qilgan va ulanish string o'rnatgan
- [ ] Build muvaffaqiyatli bo'lgan
- [ ] Frontend ochilyapti
- [ ] Login ishlaydi
- [ ] API endpoints ishlaydi

---

## 🎉 **Muvaffaqiyatli Deployment!**

Agar hammasi to'g'ri bo'lsa, loyiha global tarmoqda ishlamoqda! 🚀

Faqat o'zgartirishlar push qilib qo'ying, Vercel avtomatik deploy qiladi.

```bash
git push origin main
# Vercel avtomatik deploy qiladi!
```

---

## 📞 **Support**

- Vercel Docs: https://vercel.com/docs
- FastAPI Docs: https://fastapi.tiangolo.com
- React Docs: https://react.dev
