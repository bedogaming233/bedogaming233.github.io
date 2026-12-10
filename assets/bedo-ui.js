/* Bedo Gaming v3 — shared UI behaviour: theme, menu, and scroll-driven motion.
   Page-specific logic (downloads, catalog, VIP, community) stays in each page. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  try { if (localStorage.getItem("bedo_theme") === "light") root.setAttribute("data-theme", "light"); } catch (e) {}

  function setTheme(next) {
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("bedo_theme", next); } catch (e) {}
  }

  /* Split a paragraph into word spans for the scroll "light-up" reveal. */
  function splitWords(el) {
    var text = el.textContent.trim().replace(/\s+/g, " ");
    el.setAttribute("aria-label", text);
    el.innerHTML = text.split(" ").map(function (w) { return '<span class="w" aria-hidden="true">' + w + "</span>"; }).join(" ");
    el._words = el.querySelectorAll(".w");
  }

  var expands = [], wordEls = [], parallax = [];
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function frame() {
    var vh = window.innerHeight;
    expands.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var p = clamp((vh - r.top) / (vh * 0.9));
      el.style.setProperty("--p", p.toFixed(3));
    });
    wordEls.forEach(function (el) {
      if (!el._words) return;
      var r = el.getBoundingClientRect();
      var p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3));
      var lit = Math.round(p * el._words.length);
      for (var i = 0; i < el._words.length; i++) el._words[i].classList.toggle("on", i < lit);
    });
    parallax.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var p = clamp((vh - r.top) / (vh + r.height));
      el.style.setProperty("--py", ((p - 0.5) * -60).toFixed(1) + "px");
    });
    ticking = false;
  }
  var ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-theme-toggle]").forEach(function (b) {
      b.addEventListener("click", function () { setTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light"); });
    });

    var menuBtn = document.querySelector(".menu-btn");
    var nav = document.querySelector(".gnav-links");
    if (menuBtn && nav) {
      menuBtn.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      nav.addEventListener("click", function (e) {
        if (e.target.closest("a")) { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }
      });
    }

    var here = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
    document.querySelectorAll(".gnav-links a[href]").forEach(function (a) {
      var href = a.getAttribute("href");
      if (href.charAt(0) === "#") return;
      var h = href.split("?")[0].split("#")[0].replace(/^\.\//, "").replace(/\.html$/, "") || "index";
      if (h === here) a.setAttribute("aria-current", "page");
    });

    // one orchestrated load moment
    requestAnimationFrame(function () { root.classList.add("ready"); });

    if (reduce) { root.classList.add("still"); return; }
    expands = [].slice.call(document.querySelectorAll("[data-expand]"));
    parallax = [].slice.call(document.querySelectorAll("[data-parallax]"));
    wordEls = [].slice.call(document.querySelectorAll("[data-words]"));
    wordEls.forEach(splitWords);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    frame();
  });

  window.BedoUI = {
    resplit: function () {
      if (reduce) return;
      wordEls.forEach(splitWords);
      frame();
    }
  };
})();
