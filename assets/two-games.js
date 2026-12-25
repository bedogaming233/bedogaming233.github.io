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
