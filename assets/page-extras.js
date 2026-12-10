/* Bedo 3 — small extras shared by download / library / community (load with defer, after bedo3.js).
   Adds only; never touches the page's own logic.
   - [data-ar][data-en]: static labels added by the redesign follow the page language (watches <html lang>).
   - count-up: numbers matching body[data-count] roll up once when they first appear (also inside JS-rendered markup).
     Stops at once if the page's own script rewrites the number. Skipped under reduced motion.
   - .scroll-bar inside the header: reading progress (only if the page script does not already drive #scrollBar). */
(function () {
  "use strict";
  var root = document.documentElement;
  var still = root.classList.contains("still") ||
    !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* 1) bilingual static labels */
  function syncLabels() {
    var en = (root.getAttribute("lang") || "ar") === "en";
    document.querySelectorAll("[data-ar][data-en]").forEach(function (el) {
      var v = el.getAttribute(en ? "data-en" : "data-ar");
      if (el.textContent !== v) el.textContent = v;
    });
    document.querySelectorAll("[data-ar-label][data-en-label]").forEach(function (el) {
      el.setAttribute("aria-label", el.getAttribute(en ? "data-en-label" : "data-ar-label"));
    });
  }
  new MutationObserver(syncLabels).observe(root, { attributes: true, attributeFilter: ["lang"] });

  /* 2) count-up */
  var done = new Set();
  function countUp(el) {
    if (el._cu) return;
    var txt = (el.textContent || "").trim();
    var m = txt.match(/^([\d][\d,]*(?:\.\d+)?)(.*)$/);
    if (!m) return;
    var key = (el.id || el.className) + "|" + txt;
    if (done.has(key)) return;
    done.add(key);
    el._cu = 1;
    var raw = m[1], tail = m[2];
    var target = parseFloat(raw.replace(/,/g, ""));
    if (!isFinite(target) || target < 2) return;
    var dec = (raw.split(".")[1] || "").length;
    var commas = raw.indexOf(",") > -1;
    var fmt = function (v) {
      var s = dec ? v.toFixed(dec) : String(Math.round(v));
      if (commas) s = Number(s).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
      return s + tail;
    };
    var t0 = performance.now(), dur = 1100, last = fmt(0);
    el.textContent = last;
    (function step(now) {
      if (el.textContent !== last) return; /* the page wrote a new value: stop */
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      last = p < 1 ? fmt(target * e) : txt;
      el.textContent = last;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  function scan() {
    var sel = document.body && document.body.getAttribute("data-count");
    if (!sel || still) return;
    document.querySelectorAll(sel).forEach(countUp);
  }

  /* 3) reading progress */
  function progress() {
    var bar = document.querySelector(".b-nav .scroll-bar");
    if (!bar || bar.hasAttribute("data-driven")) return;
    var h = document.documentElement;
    bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight))).toFixed(4) + ")";
  }

  function init() {
    syncLabels();
    scan();
    new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("scroll", progress, { passive: true });
    progress();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
