(function () {
  var c = window.APP_CONFIG || {};
  var BASE = (c.supabaseUrl || "").replace(/\/$/, "");
  var KEY = c.supabaseAnonKey || "";
  var SESSION_KEY = "prooo-hq-report-session";
  var $ = function (id) { return document.getElementById(id); };

  // ---- Labels (must match feedback.html values) ----
  var L = {
    usage: { daily: "كل يوم", weekly: "كام مرة في الأسبوع", rarely: "نادراً" },
    first: { clear: "أيوه على طول", took_time: "أخدت شوية وقت", unclear: "لأ" },
    video: { helped: "ساعدني", no_difference: "ما فرقش", not_watched: "ما اتفرجتش عليه" },
    freq: { always: "كل مرة", sometimes: "أحياناً", once: "مرة واحدة" },
    problems: {
      crash: "التطبيق بيقفل لوحده", slow: "بطء", notifications: "الإشعارات مش بتوصل أو بتتأخر",
      attendance: "البصمة أو تسجيل الحضور", login: "مشكلة في الدخول", install_update: "التثبيت أو التحديث",
      confusing: "حاجة مش مفهومة", none: "مفيش مشاكل"
    },
    features: [
      ["notifications", "التنبيهات"], ["attendance", "ساعة الحضور والبصمة"], ["daily_summary", "ملخص يومك"],
      ["tasks", "استلام المهام"], ["chats", "المحادثات"], ["navigation", "التنقل والبار الرئيسي"]
    ],
    ideas: { wish: "نفسهم يتضاف", disliked: "مضايقهم", liked: "عاجبهم", other_notes: "ملاحظات تانية" }
  };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }
  function pct(n, d) { return d ? Math.round(n / d * 100) : 0; }
  var dateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short", year: "numeric" });
  var dtFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  // ---- Auth (Supabase GoTrue over REST) ----
  function getSession() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch (e) { return null; } }
  function setSession(s) { try { s ? sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)) : sessionStorage.removeItem(SESSION_KEY); } catch (e) {} }

  function authRequest(grant, body) {
    return fetch(BASE + "/auth/v1/token?grant_type=" + grant, {
      method: "POST", headers: { "apikey": KEY, "Content-Type": "application/json" }, body: JSON.stringify(body)
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); })
      .then(function (j) {
        var s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, email: j.user && j.user.email };
        setSession(s); return s;
      });
  }
  function validSession() {
    var s = getSession();
    if (!s) return Promise.resolve(null);
    if (s.expires_at - Date.now() > 60000) return Promise.resolve(s);
    return authRequest("refresh_token", { refresh_token: s.refresh_token }).catch(function () { setSession(null); return null; });
  }

  function showLogin(msg) {
    $("report-view").hidden = true; $("login-view").hidden = false;
    $("logout-btn").hidden = true; $("who").hidden = true;
    if (msg) { $("login-error").textContent = msg; $("login-error").hidden = false; }
  }

  $("login-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var email = $("email").value.trim(), pw = $("password").value;
    $("login-error").hidden = true;
    if (!email || !pw) { showLogin("اكتب الإيميل وكلمة السر."); return; }
    $("login-btn").disabled = true; $("login-btn").textContent = "بيدخل…";
    authRequest("password", { email: email, password: pw })
      .then(function () { $("password").value = ""; return load(); })
      .catch(function () { showLogin("الإيميل أو كلمة السر مش مظبوطين."); })
      .finally(function () { $("login-btn").disabled = false; $("login-btn").textContent = "دخول"; });
  });
  $("logout-btn").addEventListener("click", function () {
    var s = getSession();
    if (s) fetch(BASE + "/auth/v1/logout", { method: "POST", headers: { "apikey": KEY, "Authorization": "Bearer " + s.access_token } }).catch(function () {});
    setSession(null); ALL = []; showLogin();
  });

  // ---- Data ----
  var ALL = [], DAYS = 0;
  function load() {
    return validSession().then(function (s) {
      if (!s) { showLogin(); return; }
      return fetch(BASE + "/rest/v1/feedback?select=*&order=created_at.desc&limit=5000", {
        headers: { "apikey": KEY, "Authorization": "Bearer " + s.access_token }
      }).then(function (r) {
        if (r.status === 401) { setSession(null); showLogin("انتهت الجلسة، سجّل دخولك تاني."); return; }
        if (!r.ok) throw new Error(r.status);
        return r.json().then(function (rows) {
          ALL = rows;
          $("login-view").hidden = true; $("report-view").hidden = false;
          $("logout-btn").hidden = false; $("who").hidden = false; $("who").textContent = s.email || "";
          if (!rows.length && s) {
            // Logged in but nothing visible: either no responses yet, or this account is not on the admin list.
            $("rp-empty").querySelector("h2").textContent = "مفيش ردود ظاهرة";
            $("rp-empty").querySelector("p").innerHTML = 'لو التيم بعت ردود ومش ظاهرة، يبقى الإيميل ده مش متضاف في جدول <b>feedback_admins</b>. ولو لسه محدش بعت، ابعت لينك الصفحة: <a href="feedback.html" dir="ltr">ehab3d.github.io/prooo-download/feedback.html</a>';
          }
          render();
        });
      });
    }).catch(function () { showLogin("حصلت مشكلة في تحميل التقرير. جرّب تاني."); });
  }

  // ---- Rendering ----
  function filtered() {
    if (!DAYS) return ALL;
    var since = Date.now() - DAYS * 86400000;
    return ALL.filter(function (r) { return new Date(r.created_at).getTime() >= since; });
  }

  function countBy(rows, field, labels) {
    var out = {}; Object.keys(labels).forEach(function (k) { out[k] = 0; });
    rows.forEach(function (r) { if (r[field] != null && r[field] in out) out[field === null ? "" : r[field]]++; });
    return out;
  }

  function barRows(el, entries, total, unit) {
    // entries: [[label, count]] ; single series → one color; value label at end of each bar
    var max = Math.max.apply(null, entries.map(function (e) { return e[1]; }).concat([1]));
    el.innerHTML = entries.map(function (e) {
      var w = e[1] ? Math.max(2, e[1] / max * 100) : 0;
      var tipTxt = "<b>" + esc(e[0]) + "</b><br>" + e[1] + " " + unit + (total ? " · " + pct(e[1], total) + "%" : "");
      return '<div class="bar-row' + (e[1] ? "" : " zero") + '">' +
        '<span class="b-lbl">' + esc(e[0]) + "</span>" +
        '<div class="bar-track" data-tip="' + esc(tipTxt) + '"><i class="bar-fill" style="width:' + w + '%"></i></div>' +
        '<span class="b-val" dir="ltr">' + e[1] + (total ? " <small>(" + pct(e[1], total) + "%)</small>" : "") + "</span></div>";
    }).join("");
  }

  function render() {
    var rows = filtered();
    var n = rows.length;
    $("rp-empty").hidden = n > 0;
    $("rp-body").hidden = n === 0;
    var first = rows.length ? rows[rows.length - 1].created_at : null, last = rows.length ? rows[0].created_at : null;
    $("rp-sub").textContent = n ? ("من " + dateFmt.format(new Date(first)) + " لـ " + dateFmt.format(new Date(last)) + " · اتعمل " + dtFmt.format(new Date())) : "";
    if (!n) return;

    // KPIs
    var people = {}; rows.forEach(function (r) { people[(r.name || "").trim().toLowerCase()] = 1; });
    var avg = rows.reduce(function (a, r) { return a + (r.overall_rating || 0); }, 0) / n;
    var withProblems = rows.filter(function (r) { return (r.problems || []).some(function (p) { return p !== "none"; }); }).length;
    var answeredProblems = rows.filter(function (r) { return (r.problems || []).length; }).length;
    var full = Math.round(avg);
    var stars = ""; for (var i = 1; i <= 5; i++) stars += i <= full ? "★" : '<span class="off">★</span>';
    $("kpis").innerHTML =
      '<div class="kpi"><span>عدد الردود</span><b>' + n + "</b></div>" +
      '<div class="kpi"><span>عدد الأشخاص</span><b>' + Object.keys(people).length + "</b></div>" +
      '<div class="kpi"><span>متوسط التقييم</span><b dir="ltr">' + avg.toFixed(1) + ' <small>/ 5</small></b><span class="kpi-stars" aria-hidden="true">' + stars + "</span></div>" +
      '<div class="kpi"><span>قابلتهم مشاكل</span><b dir="ltr">' + pct(withProblems, answeredProblems) + '<small>%</small></b><span class="k-sub">' + withProblems + " من " + answeredProblems + " ردّ</span></div>";

    // Rating distribution 5 → 1
    var rc = [0, 0, 0, 0, 0, 0]; rows.forEach(function (r) { rc[r.overall_rating]++; });
    barRows($("rating-bars"), [5, 4, 3, 2, 1].map(function (k) { return ["★".repeat(k) + "  " + k, rc[k]]; }), n, "ردّ");
    $("rating-note").textContent = n + " ردّ";

    function dist(el, field, labels) {
      var cnt = countBy(rows, field, labels), tot = 0; Object.keys(cnt).forEach(function (k) { tot += cnt[k]; });
      barRows(el, Object.keys(labels).map(function (k) { return [labels[k], cnt[k]]; }), tot, "ردّ");
    }
    dist($("usage-bars"), "usage_frequency", L.usage);
    dist($("first-bars"), "first_impression", L.first);
    dist($("video-bars"), "video_helpful", L.video);

    // Problems (exclude "none" from the bars; it's the complement)
    var pc = {}; Object.keys(L.problems).forEach(function (k) { pc[k] = 0; });
    rows.forEach(function (r) { (r.problems || []).forEach(function (p) { if (p in pc) pc[p]++; }); });
    var pEntries = Object.keys(L.problems).filter(function (k) { return k !== "none"; })
      .map(function (k) { return [L.problems[k], pc[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    barRows($("problem-bars"), pEntries, answeredProblems, "ردّ");
    $("problems-note").textContent = "النسبة من " + answeredProblems + " ردّ جاوبوا على السؤال · «مفيش مشاكل»: " + pc.none;

    // Ease — sorted hardest first
    var ease = L.features.map(function (f) {
      var e = { k: f[0], label: f[1], easy: 0, medium: 0, hard: 0, unused: 0 };
      rows.forEach(function (r) { var v = r.feature_ease && r.feature_ease[f[0]]; if (v && v in e) e[v]++; });
      e.used = e.easy + e.medium + e.hard; return e;
    }).sort(function (a, b) { return (b.used ? b.hard / b.used : -1) - (a.used ? a.hard / a.used : -1) || b.used - a.used; });
    $("ease-chart").innerHTML = ease.map(function (e) {
      var bar;
      if (!e.used) bar = '<div class="ease-bar none">محدش قيّمه</div>';
      else {
        bar = '<div class="ease-bar">' + [["easy", "seg-e", "سهل"], ["medium", "seg-m", "متوسط"], ["hard", "seg-h", "صعب"]].map(function (s) {
          if (!e[s[0]]) return "";
          var p = pct(e[s[0]], e.used);
          return '<span class="' + s[1] + '" style="flex:' + e[s[0]] + '" data-tip="' + esc("<b>" + e.label + "</b><br>" + s[2] + ": " + e[s[0]] + " (" + p + "%)") + '">' + (p >= 12 ? p + "%" : "") + "</span>";
        }).join("") + "</div>";
      }
      return '<div class="ease-row"><span class="e-lbl">' + esc(e.label) + "</span>" + bar +
        '<span class="e-n">' + e.used + " قيّموه" + (e.unused ? "<br>" + e.unused + " ما استخدموهوش" : "") + "</span></div>";
    }).join("");

    // Problem voices
    var pv = rows.filter(function (r) { return r.problem_details; });
    $("details-count").textContent = "(" + pv.length + ")";
    $("problem-voices").innerHTML = pv.length ? pv.map(function (r) {
      var tags = (r.problems || []).filter(function (p) { return p !== "none"; }).map(function (p) { return '<span class="tag">' + esc(L.problems[p] || p) + "</span>"; }).join("");
      var fq = r.problem_frequency ? '<span class="tag' + (r.problem_frequency === "always" ? " hot" : "") + '">' + esc(L.freq[r.problem_frequency]) + "</span>" : "";
      return '<div class="voice"><p>' + esc(r.problem_details) + '</p><div class="v-meta"><b>' + esc(r.name) + "</b><span>" + dateFmt.format(new Date(r.created_at)) + "</span><span dir=\"ltr\">" + esc(r.device || "") + "</span>" + fq + tags + "</div></div>";
    }).join("") : '<p class="v-empty">محدش كتب تفاصيل مشاكل في الفترة دي.</p>';

    // Ideas
    $("idea-panels").innerHTML = Object.keys(L.ideas).map(function (k, i) {
      var list = rows.filter(function (r) { return r[k]; });
      return '<div class="voices idea-panel' + (i === 0 ? " active" : "") + '" data-k="' + k + '"><h3 class="p-title">' + L.ideas[k] + " (" + list.length + ")</h3>" + (list.length ? list.map(function (r) {
        return '<div class="voice"><p>' + esc(r[k]) + '</p><div class="v-meta"><b>' + esc(r.name) + "</b><span>" + dateFmt.format(new Date(r.created_at)) + "</span></div></div>";
      }).join("") : '<p class="v-empty">مفيش ردود هنا لسه.</p>') + "</div>";
    }).join("");
    document.querySelectorAll("#idea-tabs .tab").forEach(function (t) {
      var k = t.dataset.k; t.textContent = L.ideas[k] + " (" + rows.filter(function (r) { return r[k]; }).length + ")";
    });
    var activeTab = document.querySelector("#idea-tabs .tab.active");
    showIdea(activeTab ? activeTab.dataset.k : "wish");

    renderTable();
  }

  function showIdea(k) {
    document.querySelectorAll("#idea-tabs .tab").forEach(function (t) { t.classList.toggle("active", t.dataset.k === k); });
    document.querySelectorAll(".idea-panel").forEach(function (p) { p.classList.toggle("active", p.dataset.k === k); });
  }
  $("idea-tabs").addEventListener("click", function (e) { var t = e.target.closest(".tab"); if (t) showIdea(t.dataset.k); });

  function renderTable() {
    var q = $("search").value.trim().toLowerCase();
    var rows = filtered().filter(function (r) {
      if (!q) return true;
      return ["name", "department", "problem_details", "liked", "disliked", "wish", "other_notes", "device"].some(function (f) { return (r[f] || "").toLowerCase().indexOf(q) !== -1; });
    });
    $("all-count").textContent = "(" + rows.length + ")";
    $("rows").innerHTML = rows.map(function (r) {
      var probs = (r.problems || []).map(function (p) { return L.problems[p] || p; }).join("، ");
      return '<tr class="r" data-id="' + r.id + '" tabindex="0"><td class="num">' + dtFmt.format(new Date(r.created_at)) + "</td><td><b>" + esc(r.name) + "</b></td><td>" + esc(r.department || "—") +
        '</td><td class="num" dir="ltr">' + r.overall_rating + " / 5</td><td>" + esc(probs || "—") + '</td><td class="num" dir="ltr">' + esc(r.device || "—") + "</td></tr>";
    }).join("") || '<tr><td colspan="6" class="v-empty">مفيش نتايج.</td></tr>';
  }
  $("search").addEventListener("input", renderTable);

  function detailHtml(r) {
    function item(label, v, full) { return v ? '<div class="' + (full ? "full" : "") + '"><span>' + label + "</span><p>" + esc(v) + "</p></div>" : ""; }
    var ease = L.features.map(function (f) { var v = r.feature_ease && r.feature_ease[f[0]]; return v ? f[1] + ": " + ({ easy: "سهل", medium: "متوسط", hard: "صعب", unused: "ما استخدمتوش" })[v] : null; }).filter(Boolean).join(" · ");
    return '<div class="detail">' +
      item("بيستخدمه", L.usage[r.usage_frequency]) + item("أول انطباع", L.first[r.first_impression]) +
      item("فيديو الشرح", L.video[r.video_helpful]) + item("المشكلة بتتكرر", L.freq[r.problem_frequency]) +
      item("سهولة الأجزاء", ease, true) + item("تفاصيل المشكلة", r.problem_details, true) +
      item("عاجبه", r.liked, true) + item("مضايقه", r.disliked, true) + item("نفسه يتضاف", r.wish, true) + item("ملاحظات تانية", r.other_notes, true) +
      item("آخر إصدار وقت الرد", r.latest_version) + "</div>";
  }
  function toggleRow(tr) {
    var next = tr.nextElementSibling;
    if (next && next.classList.contains("d")) { next.remove(); tr.classList.remove("open"); return; }
    var r = ALL.filter(function (x) { return String(x.id) === tr.dataset.id; })[0]; if (!r) return;
    var d = document.createElement("tr"); d.className = "d"; d.innerHTML = '<td colspan="6">' + detailHtml(r) + "</td>";
    tr.after(d); tr.classList.add("open");
  }
  $("rows").addEventListener("click", function (e) { var tr = e.target.closest("tr.r"); if (tr) toggleRow(tr); });
  $("rows").addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.matches("tr.r")) { e.preventDefault(); toggleRow(e.target); } });

  // ---- Period filter ----
  $("period").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    document.querySelectorAll("#period button").forEach(function (x) { x.classList.toggle("on", x === b); });
    DAYS = Number(b.dataset.days); render();
  });
  $("refresh-btn").addEventListener("click", function () { load(); });
  $("print-btn").addEventListener("click", function () { window.print(); });

  // ---- CSV export (UTF-8 BOM so Excel shows Arabic correctly) ----
  $("csv-btn").addEventListener("click", function () {
    var cols = [["created_at", "التاريخ"], ["name", "الاسم"], ["department", "القسم"], ["usage_frequency", "الاستخدام"], ["overall_rating", "التقييم"]]
      .concat(L.features.map(function (f) { return ["ease:" + f[0], "سهولة: " + f[1]]; }))
      .concat([["first_impression", "أول انطباع"], ["video_helpful", "فيديو الشرح"], ["problems", "المشاكل"], ["problem_details", "تفاصيل المشكلة"], ["problem_frequency", "بتتكرر"],
        ["liked", "عاجبه"], ["disliked", "مضايقه"], ["wish", "نفسه يتضاف"], ["other_notes", "ملاحظات"], ["device", "الجهاز"], ["latest_version", "الإصدار"]]);
    var maps = { usage_frequency: L.usage, first_impression: L.first, video_helpful: L.video, problem_frequency: L.freq };
    var easeL = { easy: "سهل", medium: "متوسط", hard: "صعب", unused: "ما استخدمتوش" };
    function cell(r, k) {
      var v;
      if (k.indexOf("ease:") === 0) v = easeL[(r.feature_ease || {})[k.slice(5)]] || "";
      else if (k === "problems") v = (r.problems || []).map(function (p) { return L.problems[p] || p; }).join(" | ");
      else if (k === "created_at") v = new Date(r.created_at).toLocaleString("en-GB");
      else if (maps[k]) v = maps[k][r[k]] || "";
      else v = r[k] == null ? "" : String(r[k]);
      if (/^[=+\-@]/.test(v)) v = "'" + v; // avoid spreadsheet formula injection
      return '"' + v.replace(/"/g, '""') + '"';
    }
    var lines = [cols.map(function (c2) { return '"' + c2[1] + '"'; }).join(",")].concat(filtered().map(function (r) { return cols.map(function (c2) { return cell(r, c2[0]); }).join(","); }));
    var blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "prooo-hq-feedback-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  // ---- Tooltip for bars ----
  var tip = $("tip");
  document.addEventListener("mousemove", function (e) {
    var t = e.target.closest && e.target.closest("[data-tip]");
    if (!t) { tip.hidden = true; return; }
    tip.innerHTML = t.getAttribute("data-tip"); tip.hidden = false;
    var x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8), y = e.clientY + 16;
    if (y + tip.offsetHeight > window.innerHeight - 8) y = e.clientY - tip.offsetHeight - 12;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  });

  $("year").textContent = new Date().getFullYear();
  if (!BASE || !KEY) { showLogin("الصفحة مش متوصّلة بقاعدة البيانات."); return; }
  load();
})();
