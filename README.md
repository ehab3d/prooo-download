# PROOO — صفحة تحميل التطبيق

صفحة تحميل احترافية لتطبيق PROOO بالهوية البصرية الرسمية (أندرويد APK + آيفون)، جاهزة للنشر على GitHub Pages.

## التعديل
كل الإعدادات في ملف `config.js`: الإصدار، الحجم، تاريخ التحديث، رابط الـ APK، ورابط الآيفون.

- **صورة من التطبيق:** حط صورة باسم `assets/screenshot.png` وهتظهر جوه الموبايل تلقائياً.
- **اللوجو:** `assets/logo.png` (الشعار الكامل) و `assets/icon.png` (أيقونة التاب).

## رفع ملف الـ APK
- **ملف أقل من 100MB:** حطه في `downloads/PROOO-HQ.apk` (الملف الحالي: إصدار 2.6.1).
- **الأفضل:** ارفعه في **GitHub Releases** وحط الرابط في `config.js`:
  `https://github.com/USER/REPO/releases/latest/download/prooo.apk`

## النشر على GitHub Pages
1. ارفع الملفات على ريبو جديد.
2. Settings → Pages → Source: `Deploy from a branch` → `main` / `(root)`.
3. الصفحة هتكون على: `https://USER.github.io/REPO/`

## بعد أي تعديل في CSS أو JS
غيّر رقم `?v=` في روابط `style.css` و `main.js` و `config.js` في `index.html`، عشان المتصفحات تجيب النسخة الجديدة على طول بدل النسخة القديمة المحفوظة عندها.
