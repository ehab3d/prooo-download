(function () {
  var c = window.APP_CONFIG || {};

  // Fill text values
  document.querySelectorAll("[data-app]").forEach(function (el) {
    var v = c[el.getAttribute("data-app")];
    if (v) el.textContent = v;
  });

  // Android button
  var android = document.getElementById("btn-android");
  if (c.androidUrl) android.href = c.androidUrl;

  // iOS button
  var ios = document.getElementById("btn-ios");
  if (c.iosUrl) {
    ios.href = c.iosUrl;
  } else {
    ios.removeAttribute("href");
    ios.classList.add("disabled");
    ios.setAttribute("aria-disabled", "true");
    document.getElementById("ios-soon").hidden = false;
    document.getElementById("ios-small").textContent = "قريباً على";
  }

  // Highlight the button for the visitor's device
  var ua = navigator.userAgent || "";
  var hint = document.getElementById("device-hint");
  if (/android/i.test(ua)) {
    android.classList.add("recommended");
    hint.textContent = "✓ اكتشفنا إن جهازك أندرويد — زرار التحميل المناسب متعلّم.";
  } else if (/iphone|ipad|ipod/i.test(ua)) {
    ios.classList.add("recommended");
    hint.textContent = "✓ اكتشفنا إن جهازك آيفون — زرار التحميل المناسب متعلّم.";
  }

  // Tabs
  var tabs = document.querySelectorAll(".tab");
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      tabs.forEach(function (x) { x.classList.remove("active"); });
      document.querySelectorAll(".tab-panel").forEach(function (p) { p.classList.remove("active"); });
      t.classList.add("active");
      document.querySelector('[data-panel="' + t.dataset.tab + '"]').classList.add("active");
    });
  });
  if (/iphone|ipad|ipod/i.test(ua)) document.querySelector('[data-tab="ios"]').click();

  // Reveal on scroll
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".ess, .vis, .mission, .steps, .faq, .cta, .section-head").forEach(function (el) {
    el.classList.add("reveal");
    io.observe(el);
  });

  document.getElementById("year").textContent = new Date().getFullYear();
})();
