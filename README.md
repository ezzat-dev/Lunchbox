# 🍱 LunchBox

موقع بسيط لأولياء الأمور يطلبوا لانش بوكس بسعر ثابت، والطفل يستلمه من ريسيبشن المدرسة.

## التشغيل على جهازك

```bash
npm install
npm run dev
```

- الموقع: http://localhost:3000
- لوحة الأدمن: http://localhost:3000/admin (الباسورد الافتراضي `admin`)

مش محتاج قاعدة بيانات للتجربة. لو `DATABASE_URL` فاضي الموقع بيستخدم Postgres مدمج بيتحفظ في `.data/`.

## النشر (Vercel + Supabase): مجاني في البداية

1. **Supabase:** اعمل مشروع جديد ← Project Settings ← Database ← Connection string ← اختار **Transaction pooler** (port 6543) وانسخ الرابط.
2. **GitHub:** ارفع الكود على repo.
3. **Vercel:** Import للـ repo وحط الـ Environment Variables دي:

| المتغير | القيمة |
|---|---|
| `DATABASE_URL` | رابط Supabase من الخطوة 1 |
| `ADMIN_PASSWORD` | باسورد قوي للأدمن |
| `SESSION_SECRET` | أي نص عشوائي طويل |

4. Deploy. الجداول والمنيو المبدئي بيتعملوا لوحدهم أول مرة.
5. ادخل `/admin/settings` وحط: اسم المدرسة، عنوان Instapay، رقم واتساب، قائمة الفصول.

الصور (صور الأصناف وscreenshots التحويل) بتتصغر على الموبايل قبل الرفع وبتتخزن في قاعدة البيانات نفسها، فمش محتاج خدمة تخزين منفصلة.

## الشاشات

| ولي الأمر | الأدمن |
|---|---|
| `/` الرئيسية | `/admin/orders` الأوردرات + تأكيد الدفع + Excel |
| `/order` الطلب (5 خطوات) | `/admin/kitchen` ملخص المطبخ |
| `/track` متابعة / تعديل / إلغاء | `/admin/labels` ليبلز للطباعة |
| | `/admin/menu` الأقسام والأصناف |
| | `/admin/settings` السعر، Instapay، المواعيد، الإجازات، الفصول |
