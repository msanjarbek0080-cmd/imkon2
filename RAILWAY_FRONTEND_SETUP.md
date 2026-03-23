# 🔧 Railway Frontend Environment Variables Setup

## 📋 Muammo
Frontend backendga ulana olmayotgan, chunki Railway da `VITE_API_URL` environment variable o'rnatilmagan.

## 🎯 Yechim

### 1️⃣ Railway Frontend Service Environment Variables

Railway Dashboard → Frontend Service → Variables → Add Variable:

```
VITE_API_URL=https://backend-production.up.railway.app
```

### 2️⃣ Backend URL ni Topish

1. Railway Dashboard → Backend Service
2. Service URL ni oling: `https://backend-production.up.railway.app`
3. Frontend ga shu URL ni o'rnatish

### 3️⃣ Deploy Qayta Urish

Environment variables qo'shgandan so'ng:
1. Frontend service ni qayta deploy qiling
2. Build jarayonida `VITE_API_URL` o'qiladi
3. Frontend backendga ulanadi

## 🔍 Testlash

### 1️⃣ Backend Health Check
```bash
curl https://backend-production.up.railway.app/health
```

### 2️⃣ Frontend Build Test
Frontend build jarayonida quyidagi log bo'lishi kerak:
```
VITE_API_URL=https://backend-production.up.railway.app
```

### 3️⃣ Browser Test
Frontend ochganda:
- Network tab → API so'rovlar
- URL: `https://backend-production.up.railway.app/api/auth/login`
- Status: 200 OK

## ⚠️ Muhim

1. **Environment Variable Name**: `VITE_API_URL` (Vite uchun majburiy)
2. **Backend URL**: To'liq URL bilan, `/api` siz
3. **Deploy**: Environment variable qo'shgandan so'ng qayta deploy kerak
4. **Case Sensitivity**: `VITE_API_URL` katta harflar bilan yozilishi kerak

## 🎉 Natija

Environment variable to'g'ri o'rnatilganda:
- Frontend backendga ulanadi
- Login ishlaydi
- API so'rovlar muvaffaqiyatli bo'ladi
