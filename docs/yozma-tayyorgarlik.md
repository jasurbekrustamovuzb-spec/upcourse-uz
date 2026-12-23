# Yozma tayyorgarlik

Testlar sahifasidagi karta 87 ta Falsafa savolini asl tartibida ochadi. Takroriy nomlar alohida savol bo‘lib qoladi. Har bir savolda o‘qish, matndan topish, test, qisqa yozish va yakuniy imtihon bosqichlari bor.

Belgilar, qaydlar, tahrirlar va natijalar brauzerning localStorage xotirasida saqlanadi. Boshqa qurilmaga avtomatik ko‘chmaydi. Matn tahrirlansa, o‘sha savolning bosqichlari qayta boshlanadi.

Yakuniy AI tekshiruvi Vercel’dagi `/api/exam-grade` orqali ishlaydi. Production muhitida `GEMINI_API_KEY` bo‘lishi kerak. Ixtiyoriy `GEMINI_MODEL` orqali model tanlanadi. Muhit o‘zgargach yangi deployment kerak bo‘ladi. AI tekshiruvi uchun foydalanuvchi hisobga kiradi. Kalitni GitHub fayliga yozmang.

Supabase’da alohida jadval yoki Edge Function yaratish talab qilinmaydi. Vite development serveri Vercel API yo‘lini bajarmaydi. To‘liq tekshirish uchun Vercel muhitidan foydalaning.

Mahalliy tekshiruv `node --test tests/examLogic.test.js` va `pnpm build`. AI bahosi taxminiy bo‘lib, manba gaplari bilan solishtirish uchun ko‘rsatiladi.
