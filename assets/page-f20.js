// Football 2020 page. Every number here comes from the game server; when it has nothing, the page says so.
(function () {
  "use strict";
  var API = "https://api.bedogaming.com/pes2020/api/public/", root = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var ar = function () { return root.lang !== "en"; }, say = function (a, e) { return ar() ? a : e; };
  var el = function (tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };   // names come from players: text only, never HTML
  var n = function (v) { v = Number(v); return isFinite(v) && v > 0 ? Math.floor(v) : 0; }, fmt = function (v) { return n(v).toLocaleString("en-US"); };
  var sum = null, rows = null, top = 10;

  // ---------- clubs ----------
  // Only clubs whose own crest is in the sheet are drawn
  var EG = ["الأهلي", "الزمالك", "بيراميدز", "المصري", "سيراميكا كليوباترا", "إنبي", "سموحة", "زد", "وادي دجلة", "المقاولون العرب", "الاتحاد السكندري", "غزل المحلة", "الجونة", "بتروجت", "البنك الأهلي", "مودرن سبورت", "طلائع الجيش"];
  var AF = ["الوداد", "الرجاء", "الترجي", "صن داونز", "مازيمبي", "نهضة بركان", "الجيش الملكي", "شباب بلوزداد", "اتحاد العاصمة", "مولودية الجزائر", "وفاق سطيف", "أورلاندو بايرتس", "كايزر تشيفز", "سيمبا", "يانج أفريكانز", "الهلال السوداني", "النجم الساحلي", "الأفريقي", "بترو أتلتيكو", "فيتا كلوب"];
  function crests(box, list, cls) { list.forEach(function (name, i) { var li = el("li"), c = el("span", "cr " + cls); c.style.setProperty("--c", i % 5); c.style.setProperty("--r", Math.floor(i / 5)); c.setAttribute("role", "img"); c.setAttribute("aria-label", name); li.title = name; li.append(c); box.append(li); }); }

  // ---------- live numbers ----------
  function live() {
    var box = $("live"); if (!sum) { box.hidden = true; return; }
    box.hidden = false; $("lvOnline").textContent = fmt(sum.online_now); $("lvSearch").textContent = fmt(sum.searching_now); $("lvMatch").textContent = fmt(sum.active_matches); $("lvAll").textContent = fmt(sum.players_total);
  }
  function matchdays() {
    var box = $("mdBox"), list = sum && Array.isArray(sum.matchdays) ? sum.matchdays.slice(0, 3) : [];
    if (!list.length) list = [{ home_name: "FC Barcelona", away_name: "Real Madrid" }];
    box.replaceChildren();
    list.forEach(function (m) {
      var h = n(m.home_point), a = n(m.away_point), all = h + a, w = el("div", "f-md"), names = el("div", "f-md__n"), bar = el("div", "f-md__bar"), i = el("i");
      var hb = el("b", "", String(m.home_name || "").slice(0, 28)), ab = el("b", "", String(m.away_name || "").slice(0, 28)); hb.dir = ab.dir = "ltr"; names.append(hb, ab);
      i.style.width = (all ? Math.max(6, Math.min(94, h / all * 100)) : 50) + "%"; bar.append(i); w.append(names, bar);
      if (all) { var pts = el("div", "f-md__p"); pts.append(el("span", "num", fmt(h)), el("span", "num", fmt(a))); w.append(pts); }
      else w.append(el("p", "f-note", say("لسه محدش سجّل نقط. أول فوز بيميّل الكفة.", "No points yet. The first win tips it.")));
      box.append(w);
    });
  }

  // ---------- ranking ----------
  function ranking() {
    var box = $("rankBox"), list = (rows || []).slice(0, top); box.replaceChildren();
    if (!list.length) {
      var e = el("div", "f-empty"), pod = el("div", "f-pod"); pod.setAttribute("aria-hidden", "true"); [2, 1, 3].forEach(function (k) { var s = el("span", "p" + k); s.append(el("b", "num", k)); pod.append(s); });
      var t = el("div"); t.append(el("h3", "", say("المركز الأول لسه فاضي.", "First place is still open.")), el("p", "", say("العب أول ماتش أونلاين بالتقييم، واسمك يظهر هنا.", "Play your first rated online match and your name shows here.")));
      var a = el("a", "btn btn--primary", say("خد مكانك", "Take your place")); a.href = "./download.html?id=2"; a.setAttribute("data-play", ""); t.append(a); e.append(pod, t); box.append(e); links(); return;
    }
    var tb = el("table", "f-tab"), th = el("thead"), hr = el("tr"); [["#", "#"], ["اللاعب", "Player"], ["التقييم", "Rating"], ["فوز", "Won"], ["تعادل", "Drawn"], ["خسارة", "Lost"]].forEach(function (h) { var c = el("th", "", say(h[0], h[1])); c.scope = "col"; hr.append(c); }); th.append(hr);
    var b = el("tbody"); list.forEach(function (r, i) {
      var tr = el("tr", i < 3 ? "top" : ""), who = el("td", "who"), nm = el("b", "", String(r.user_name || "").slice(0, 32)); nm.dir = "auto"; who.append(nm);
      if (r.team_name) { var tm = el("span", "", String(r.team_name).slice(0, 32)); tm.dir = "auto"; who.append(tm); }
      tr.append(el("td", "num pos", n(r.rank) || i + 1), who, el("td", "num rt", fmt(r.rating)), el("td", "num", fmt(r.win)), el("td", "num", fmt(r.draw)), el("td", "num", fmt(r.lose))); b.append(tr);
    });
    tb.append(th, b); box.append(tb);
  }
  function get(path) { var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 9000); return fetch(API + path, { signal: c.signal }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { return d && d.ok ? d : null; }).catch(function () { return null; }).finally(function () { clearTimeout(t); }); }
  var asked = 0, at = 0;
  function loadRank() { if (rows && asked >= top) return ranking(); asked = top; get("ranking?limit=" + top).then(function (d) { rows = d && Array.isArray(d.rows) ? d.rows : rows; ranking(); }); }
  function loadSum() { at = Date.now(); get("summary").then(function (d) { sum = d || sum; live(); matchdays(); }); }

  // ---------- "play": opens the installed game on Android, otherwise the download page ----------
  function links() {
    if (!/Android/i.test(navigator.userAgent)) return;
    var back = new URL("./download.html?id=2", location.href).href;
    document.querySelectorAll("a[data-play]").forEach(function (a) { a.href = "intent://open/#Intent;scheme=pesactionmobile;package=jp.bedogaming.pesan;S.browser_fallback_url=" + encodeURIComponent(back) + ";end"; });
  }

  // ---------- modes ----------
  var tabs = [].slice.call(document.querySelectorAll('.f-modes [role="tab"]'));
  function pick(i, focus) { tabs.forEach(function (t, k) { var on = k === i; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; $("mp" + k).hidden = !on; }); if (focus) tabs[i].focus(); }
  tabs.forEach(function (t, i) { t.addEventListener("click", function () { pick(i); }); t.addEventListener("keydown", function (e) { var d = { ArrowDown: 1, ArrowUp: -1, ArrowLeft: ar() ? 1 : -1, ArrowRight: ar() ? -1 : 1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } }); });
  document.querySelectorAll("[data-top]").forEach(function (b) { b.addEventListener("click", function () { top = +b.dataset.top; document.querySelectorAll("[data-top]").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); loadRank(); }); });

  // ---------- film: starts by itself on a fast, unmetered connection; the button always works. Rests while off screen ----------
  var film = $("film"), btn = $("filmBtn"), net = navigator.connection || {}, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var want = !calm && !net.saveData && !/2g|3g/.test(net.effectiveType || ""), seen = true;
  function face() { btn.querySelector("path").setAttribute("d", want ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5.2v13.6L19 12z"); btn.setAttribute("aria-label", want ? say("وقّف الحركة", "Pause the film") : say("شغّل الحركة", "Play the film")); }
  function run() { if (want && seen) { if (!film.src) film.src = innerWidth < 768 || innerHeight > innerWidth ? film.dataset.tall : film.dataset.wide; var p = film.play(); if (p) p.catch(function (e) { if (e && e.name === "NotAllowedError") { want = false; face(); } }); } else film.pause(); }
  film.addEventListener("playing", function () { film.classList.add("on"); });
  btn.addEventListener("click", function () { want = !want; face(); run(); });
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; run(); }, { threshold: .1 }).observe(film);
  btn.hidden = false; face();
  // ---------- theme and language ----------
  function icon() { $("themeIco").innerHTML = root.dataset.theme !== "light" ? '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>' : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>'; }
  function words() { root.dir = ar() ? "rtl" : "ltr"; $("langBtn").textContent = say("EN", "العربية"); document.querySelectorAll("[data-ar][data-en]").forEach(function (e) { e.textContent = e.getAttribute(ar() ? "data-ar" : "data-en"); }); matchdays(); ranking(); face(); }
  $("themeBtn").addEventListener("click", function () { root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light"; try { localStorage.setItem("bedo_theme", root.dataset.theme); } catch (e) {} icon(); });
  $("langBtn").addEventListener("click", function () { root.lang = ar() ? "en" : "ar"; try { localStorage.setItem("bedo_lang", root.lang); } catch (e) {} words(); });

  crests($("crEg"), EG, "eg"); crests($("crAf"), AF, "af"); icon(); words(); links(); loadSum(); loadRank();
  setInterval(function () { if (!document.hidden && sum && Date.now() - at > 55000) loadSum(); }, 60000);
})();
