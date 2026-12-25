// The two-game choice. Films play on computers only; phones keep the still pictures (no extra data).
(function () {
  "use strict";
  var id = new URLSearchParams(location.search).get("id") || "1";
  document.querySelectorAll(".gm-switch a").forEach(function (a) { if (a.dataset.item === id) a.setAttribute("aria-current", "page"); });
  var net = navigator.connection || {}, wide = matchMedia("(min-width: 1024px) and (hover: hover)").matches, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!wide || net.saveData || /2g|3g/.test(net.effectiveType || "")) return;
  document.querySelectorAll(".gm-film video").forEach(function (v) {
    v.addEventListener("playing", function () { v.classList.add("on"); }, { once: true });
    if (calm) {
      var side = v.closest(".gm");
      side.addEventListener("pointerenter", function () { if (!v.src) v.src = v.dataset.src; var p = v.play(); if (p) p.catch(function () {}); });
      side.addEventListener("pointerleave", function () { v.pause(); });
      return;
    }
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) { if (!v.src) v.src = v.dataset.src; var p = v.play(); if (p) p.catch(function () {}); } else v.pause(); }, { threshold: .1 }).observe(v);
  });
})();

// One line under Football 2020: who is playing right now. Real matches only; with none, the plain link stays.
(function () {
  "use strict";
  var a = document.querySelector("[data-live]"); if (!a) return;
  var root = document.documentElement, rest = [a.getAttribute("data-ar"), a.getAttribute("data-en")], timer;
  function name(x) { var s = String((x && x.user_name) || ""); return "\u2068" + (s.length > 14 ? s.slice(0, 13) + "\u2026" : s) + "\u2069"; }
  function show(t, on) {
    a.setAttribute("data-ar", t[0]); a.setAttribute("data-en", t[1]); a.classList.toggle("on", on);
    a.textContent = t[root.lang === "en" ? 1 : 0];
  }
  function draw(d) {
    var n = +d.active_matches || 0, m = (d.matches || [])[0], w = (d.waiting || [])[0], c = +d.searching_now || 0;
    if (n === 1 && m) return show(["لايف: " + name(m.home) + " ضد " + name(m.away), "Live: " + name(m.home) + " vs " + name(m.away)], true);
    if (n > 1) return show([(n === 2 ? "ماتشين شغالين" : n < 11 ? n + " ماتشات شغالة" : n + " ماتش شغال") + " دلوقتي، ادخل شوفهم", n + " matches live now, see them"], true);
    if (c && w) return show([name(w) + " مستني خصم دلوقتي", name(w) + " is waiting for an opponent"], true);
    show(rest, false);
  }
  function load() {
    clearTimeout(timer);
    if (document.hidden) return;
    fetch("https://api.bedogaming.com/pes2020/api/public/live").then(function (r) { return r.json(); }).then(function (d) { if (d && d.ok) draw(d); }).catch(function () {}).then(function () { timer = setTimeout(load, 45000); });
  }
  document.addEventListener("visibilitychange", load);
  new MutationObserver(function () { a.textContent = a.getAttribute(root.lang === "en" ? "data-en" : "data-ar"); }).observe(root, { attributes: true, attributeFilter: ["lang"] });
  load();
})();
