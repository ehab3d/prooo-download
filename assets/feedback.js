(function () {
  var c = window.APP_CONFIG || {};
  var form = document.getElementById("fb-form");
  var DRAFT_KEY = "prooo-hq-feedback-draft";

  // ---- Feature ease matrix ----
  var FEATURES = [
    ["notifications", "التنبيهات"],
    ["attendance", "ساعة الحضور والبصمة"],
    ["daily_summary", "ملخص يومك"],
    ["tasks", "استلام المهام"],
    ["chats", "المحادثات"],
    ["navigation", "التنقل والبار الرئيسي"]
  ];
  var LEVELS = [["easy", "سهل"], ["medium", "متوسط"], ["hard", "صعب"], ["unused", "ما استخدمتوش"]];
  var ease = document.getElementById("ease");
  FEATURES.forEach(function (f) {
    var row = document.createElement("div");
    row.className = "ease-row";
    row.setAttribute("role", "radiogroup");
    row.setAttribute("aria-label", f[1]);
    var html = "<span>" + f[1] + "</span>";
    LEVELS.forEach(function (l) {
      html += '<label title="' + l[1] + '"><input type="radio" name="ease_' + f[0] + '" value="' + l[0] + '" aria-label="' + f[1] + ': ' + l[1] + '" /><small class="m-lbl">' + l[1] + "</small></label>";
    });
    row.innerHTML = html;
    ease.appendChild(row);
  });

  // ---- Helpers ----
  function val(name) { var el = form.querySelector('[name="' + name + '"]:checked'); return el ? el.value : null; }
  function text(id) { var v = document.getElementById(id).value.trim(); return v || null; }
  function checked(name) { return Array.prototype.map.call(form.querySelectorAll('[name="' + name + '"]:checked'), function (e) { return e.value; }); }
  function device() {
    var ua = navigator.userAgent || "";
    if (/android/i.test(ua)) { var m = ua.match(/Android\s([\d.]+)/i); return "Android" + (m ? " " + m[1] : ""); }
    if (/iphone|ipad|ipod/i.test(ua)) { var i = ua.match(/OS (\d+)[_\d]*/); return "iOS" + (i ? " " + i[1] : ""); }
    return "Desktop";
  }

  // ---- Problems: "none" is exclusive; details only when a real problem is picked ----
  var more = document.getElementById("problem-more");
  form.querySelectorAll('[name="problems"]').forEach(function (cb) {
    cb.addEventListener("change", function () {
      if (cb.checked && cb.value === "none") {
        form.querySelectorAll('[name="problems"]:not([value="none"])').forEach(function (o) { o.checked = false; });
      } else if (cb.checked) {
        form.querySelector('[name="problems"][value="none"]').checked = false;
      }
      more.hidden = !checked("problems").some(function (v) { return v !== "none"; });
      save(); progress();
    });
  });

  // ---- Star hint ----
  var HINTS = { 1: "ضعيف", 2: "محتاج شغل", 3: "كويس", 4: "كويس جداً", 5: "ممتاز" };
  form.querySelectorAll('[name="overall_rating"]').forEach(function (r) {
    r.addEventListener("change", function () {
      document.getElementById("star-hint").textContent = r.value + " / 5 — " + HINTS[r.value];
      r.closest(".q").classList.remove("invalid");
    });
  });

  // ---- Progress bar ----
  function progress() {
    var steps = [
      !!text("name"), !!val("usage_frequency"), !!val("overall_rating"),
      FEATURES.filter(function (f) { return val("ease_" + f[0]); }).length >= 3,
      !!val("first_impression"), !!val("video_helpful"), checked("problems").length > 0,
      !!(text("liked") || text("disliked") || text("wish"))
    ];
    var done = steps.filter(Boolean).length;
    document.getElementById("progress-bar").style.width = Math.round(done / steps.length * 100) + "%";
  }

  // ---- Draft (so nothing is lost if the page closes) ----
  function save() {
    try {
      var data = {};
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name) return;
        if (el.type === "radio" || el.type === "checkbox") { if (el.checked) (data[el.name] = data[el.name] || []).push(el.value); }
        else data[el.name] = el.value;
      });
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch (e) {}
  }
  function restore() {
    try {
      var data = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!data) { var n = localStorage.getItem("prooo-hq-name"); if (n) document.getElementById("name").value = n; return; }
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || !(el.name in data)) return;
        if (el.type === "radio" || el.type === "checkbox") el.checked = data[el.name].indexOf(el.value) !== -1;
        else el.value = data[el.name];
      });
      var r = val("overall_rating"); if (r) document.getElementById("star-hint").textContent = r + " / 5 — " + HINTS[r];
      more.hidden = !checked("problems").some(function (v) { return v !== "none"; });
    } catch (e) {}
  }
  form.addEventListener("input", function (e) { save(); progress(); if (e.target.id === "name") e.target.closest(".q").classList.remove("invalid"); });
  form.addEventListener("change", function () { save(); progress(); });

  // ---- Submit ----
  var btn = document.getElementById("submit-btn");
  var errBox = document.getElementById("form-error");
  function showError(msg) { errBox.textContent = msg; errBox.hidden = false; }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    errBox.hidden = true;
    var name = text("name");
    var rating = val("overall_rating");
    var firstBad = null;
    if (!name || name.length < 2) { document.getElementById("name").closest(".q").classList.add("invalid"); firstBad = firstBad || document.getElementById("name"); }
    if (!rating) { document.querySelector(".stars").closest(".q").classList.add("invalid"); firstBad = firstBad || document.querySelector(".stars"); }
    if (firstBad) { firstBad.scrollIntoView({ behavior: "smooth", block: "center" }); if (firstBad.focus) firstBad.focus({ preventScroll: true }); return; }

    if (!c.supabaseUrl || !c.supabaseAnonKey) { showError("الصفحة لسه مش متوصّلة بقاعدة البيانات. بلّغ الإدارة."); return; }

    var problems = checked("problems");
    var hasProblem = problems.some(function (v) { return v !== "none"; });
    var featureEase = {};
    FEATURES.forEach(function (f) { var v = val("ease_" + f[0]); if (v) featureEase[f[0]] = v; });

    var payload = {
      name: name,
      department: text("department"),
      usage_frequency: val("usage_frequency"),
      overall_rating: Number(rating),
      feature_ease: featureEase,
      first_impression: val("first_impression"),
      video_helpful: val("video_helpful"),
      problems: problems,
      problem_details: hasProblem ? text("problem_details") : null,
      problem_frequency: hasProblem ? val("problem_frequency") : null,
      liked: text("liked"),
      disliked: text("disliked"),
      wish: text("wish"),
      other_notes: text("other_notes"),
      device: device(),
      latest_version: c.version || null,
      user_agent: (navigator.userAgent || "").slice(0, 400)
    };

    btn.disabled = true; btn.textContent = "بيتبعت…";
    fetch(c.supabaseUrl.replace(/\/$/, "") + "/rest/v1/feedback", {
      method: "POST",
      headers: (function () {
        var h = { "Content-Type": "application/json", "apikey": c.supabaseAnonKey, "Prefer": "return=minimal" };
        // Legacy anon keys are JWTs ("eyJ…") and also go in Authorization; new sb_publishable_ keys go in apikey only.
        if (/^eyJ/.test(c.supabaseAnonKey)) h["Authorization"] = "Bearer " + c.supabaseAnonKey;
        return h;
      })(),
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { throw new Error(res.status + " " + t); });
      try { localStorage.removeItem(DRAFT_KEY); localStorage.setItem("prooo-hq-name", name); } catch (e) {}
      document.getElementById("done-name").textContent = name.split(/\s+/)[0];
      form.hidden = true;
      document.getElementById("fb-done").hidden = false;
      document.getElementById("progress-bar").style.width = "100%";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }).catch(function (err) {
      console.error(err);
      showError("ما قدرناش نبعت ردّك دلوقتي. اتأكد من النت وجرّب تاني — إجاباتك متسجّلة ومش هتضيع.");
    }).finally(function () {
      btn.disabled = false; btn.textContent = "ابعت رأيك";
    });
  });

  document.getElementById("again-btn").addEventListener("click", function () {
    var name = document.getElementById("name").value;
    form.reset(); document.getElementById("name").value = name;
    more.hidden = true; document.getElementById("star-hint").textContent = "اختار من 1 لـ 5";
    document.getElementById("fb-done").hidden = true; form.hidden = false; progress();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  restore(); progress();
  document.getElementById("year").textContent = new Date().getFullYear();
})();
