// =====================================================
//  إعدادات صفحة التحميل — عدّل القيم دي بس
// =====================================================
window.APP_CONFIG = {
  name: "PROOO HQ",
  tagline: "التطبيق الداخلي لفريق PROOO. التحديثات والتنبيهات وكل جديد في الشغل — يوصلك أول بأول.",
  version: "2.6.1",
  size: "4.0 MB",
  minAndroid: "7.0+",
  updated: "17 ديسمبر 2026",

  // رابط ملف الـ APK
  //  - لو حطيت الملف في فولدر downloads:  "downloads/prooo.apk"
  //  - أو رابط من GitHub Releases (مُفضّل للملفات الكبيرة):
  //    "https://github.com/USER/REPO/releases/latest/download/prooo.apk"
  androidUrl: "downloads/PROOO-HQ.apk?v=2.6.1",

  // رابط الآيفون (App Store أو TestFlight)
  // سيبه فاضي "" عشان يظهر "قريباً"
  iosUrl: "",

  // صفحة الفيدباك (feedback.html) — بتحفظ الردود في Supabase
  //  - supabaseUrl: من Supabase → Project Settings → API → Project URL
  //  - supabaseAnonKey: Project Settings → API Keys → Publishable key (sb_publishable_…) أو anon public (eyJ…)
  //    ده المفتاح العام وآمن يتحط هنا. ممنوع secret / service_role.
  supabaseUrl: "https://ztvqlzllhqseupoowocl.supabase.co",
  supabaseAnonKey: "sb_publishable_Hi862sR2tmmom0h1OO9YUw_Dz78AQqP"
};
