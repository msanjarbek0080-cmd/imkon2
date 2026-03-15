-- Filial jadvaliga geolokatsiya ustunlarini qo'shish
-- Bu ustunlar mentor joylashuvini tekshirish uchun ishlatiladi

-- Latitude (kenglik) ustunini qo'shish
ALTER TABLE branches ADD COLUMN IF NOT EXISTS latitude FLOAT;

-- Longitude (uzunlik) ustunini qo'shish
ALTER TABLE branches ADD COLUMN IF NOT EXISTS longitude FLOAT;

-- Misol: Toshkent shahridagi filiallar uchun koordinatalar
-- UPDATE branches SET latitude = 41.311081, longitude = 69.240562 WHERE id = 1;
-- UPDATE branches SET latitude = 41.299496, longitude = 69.274894 WHERE id = 2;

-- Eslatma: Admin panel orqali har bir filialga haqiqiy koordinatalarni kiritish kerak