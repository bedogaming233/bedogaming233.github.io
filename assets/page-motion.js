/* Page motion for vip.html, buy-vip.html, support.html (load with defer, after bedo3.js).
   [data-count] : the final number stays in the HTML; it counts up once (hero: on load, elsewhere: when first seen).
   Nothing runs under prefers-reduced-motion (html.still from bedo3.js) — the final number simply shows. */
(function () {
  "use strict";
  var root = document.documentElement;
  var still = root.classList.contains("still") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  function run(el) {
    if (el._done) return;
    el._done = true;
    var txt = el.textContent.trim();
    var m = txt.match(/^([^0-9]*)([0-9]+(?:\.[0-9]+)?)(.*)$/);
    if (!m) return;
    var pre = m[1], target = parseFloat(m[2]), post = m[3];
    var dec = (m[2].split(".")[1] || "").length;
    var small = el.querySelector("small");
    var smallHtml = small ? small.outerHTML : "";
    if (small) post = post.replace(small.textContent, "");
    el.style.setProperty("--cw", el.getBoundingClientRect().width + "px");
    var dur = 1400, t0 = null;
    function ease(p) { return 1 - Math.pow(1 - p, 3); }
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var v = (target * ease(p)).toFixed(dec);
      el.innerHTML = "";
      el.appendChild(document.createTextNode(pre + v + post));
      if (smallHtml) el.insertAdjacentHTML("beforeend", smallHtml);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function init() {
    if (still) return;
    var els = [].slice.call(document.querySelectorAll("[data-count]"));
    if (!els.length) return;
    if (!("IntersectionObserver" in window)) { els.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); setTimeout(function () { run(e.target); }, e.target.closest("[data-enter]") ? 450 : 0); }
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
