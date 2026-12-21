/* BEDO 3 — shared behaviour for every page (load with defer).
   - phone menu (.b-menu toggles .b-links.open, aria-expanded)
   - aria-current on the nav link of this page
   - html.still under prefers-reduced-motion
   - moments: [data-gtype] moves the photo through the giant letters (--gy),
              [data-expand] opens the photo frame to full bleed (--p), both scrubbed to the scroll inside their own section.
   - [data-count] count-up once on screen, [data-magnetic] buttons, [data-parallax="px"] photo drift,
     [data-marquee] pause button, [data-loop] week timeline (3 rounds, hover restarts). See MOTION HELPERS in bedo3.css.
   Page logic (downloads, ads, theme/lang dictionaries) stays in each page.
   window.BedoUI.resplit() is kept as a no-op hook for pages that call it after a language change. */
(function () {
  "use strict";
  var root = document.documentElement;
  var mq = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  var still = !!(mq && mq.matches);
  if (still) root.classList.add("still");

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  var gtypes = [], expands = [], parallax = [], ticking = false;

  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    if (isNaN(target)) return;
    var dec = (String(el.getAttribute("data-count")).split(".")[1] || "").length;
    var t0 = null, dur = 1400;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      var e = 1 - Math.pow(1 - k, 4);
      el.textContent = (target * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
      else el.textContent = target.toFixed(dec);
    }
    requestAnimationFrame(step);
  }

  function frame() {
    ticking = false;
    var vh = window.innerHeight;
    for (var i = 0; i < gtypes.length; i++) {
      var sec = gtypes[i], r = sec.getBoundingClientRect();
      var p = clamp((vh - r.top) / (vh + r.height));
      sec._t.style.setProperty("--gy", (85 - p * 60).toFixed(2) + "%");
    }
    for (var j = 0; j < expands.length; j++) {
      var el = expands[j], q = el.getBoundingClientRect();
      var k = clamp((vh - q.top) / (vh * 0.85));
      el.style.setProperty("--p", k.toFixed(3));
    }
    for (var n = 0; n < parallax.length; n++) {
      var im = parallax[n], box = (im.parentElement || im).getBoundingClientRect();
      if (box.bottom < -50 || box.top > vh + 50) continue;
      var pp = clamp((vh - box.top) / (vh + box.height));
      var range = parseFloat(im.getAttribute("data-parallax")) || 40;
      im.style.setProperty("--py", ((pp - 0.5) * range).toFixed(1) + "px");
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  function init() {
    var menuBtn = document.querySelector(".b-menu");
    var nav = document.querySelector(".b-links");
    if (menuBtn && nav) {
      var setOpen = function (open) {
        nav.classList.toggle("open", open);
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
        document.body.style.overflow = open ? "hidden" : "";
      };
      menuBtn.addEventListener("click", function () { setOpen(!nav.classList.contains("open")); });
      nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); menuBtn.focus(); } });
    }

    var here = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
    document.querySelectorAll(".b-links a[href]").forEach(function (a) {
      var href = a.getAttribute("href");
      if (href.charAt(0) === "#") return;
      var h = href.split("?")[0].split("#")[0].replace(/^\.\//, "").replace(/\.html$/, "") || "index";
      if (h === here) a.setAttribute("aria-current", "page");
    });

    document.querySelectorAll("[data-gtype]").forEach(function (sec) {
      var t = sec.querySelector(".gtype");
      if (!t) return;
      var img = sec.getAttribute("data-gtype");
      // resolve against the page, not the stylesheet (a url() inside a custom property resolves where it is used)
      if (img) t.style.setProperty("--gimg", 'url("' + new URL(img, document.baseURI).href + '")');
      sec._t = t;
      gtypes.push(sec);
    });
    // marquee pause buttons work in every mode
    document.querySelectorAll("[data-marquee]").forEach(function (m) {
      var b = m.querySelector(".marquee__ctl");
      if (!b) return;
      b.addEventListener("click", function () {
        var p = m.classList.toggle("is-paused");
        b.setAttribute("aria-pressed", p ? "true" : "false");
      });
    });

    if (still) return;

    // counters: count up once when on screen (the HTML already holds the final number)
    var counters = [].slice.call(document.querySelectorAll("[data-count]"));
    if (counters.length && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          io.unobserve(en.target);
          countUp(en.target);
        });
      }, { threshold: 0.4 });
      counters.forEach(function (el) { io.observe(el); });
    }

    // magnetic buttons (mouse / pen only)
    if (window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      document.querySelectorAll("[data-magnetic]").forEach(function (b) {
        b.addEventListener("pointermove", function (e) {
          var r = b.getBoundingClientRect();
          var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
          var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
          b.style.setProperty("--mx", (dx * 6).toFixed(1) + "px");
          b.style.setProperty("--my", (dy * 4).toFixed(1) + "px");
        });
        b.addEventListener("pointerleave", function () { b.style.removeProperty("--mx"); b.style.removeProperty("--my"); });
      });
    }

    // looping week timeline: runs 3 rounds when it enters, hover restarts it
    document.querySelectorAll("[data-loop]").forEach(function (w) {
      var run = function () { w.classList.remove("is-running"); void w.offsetWidth; w.classList.add("is-running"); };
      if ("IntersectionObserver" in window) {
        var o = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { o.disconnect(); run(); } }, { threshold: 0.5 });
        o.observe(w);
      } else run();
      w.addEventListener("pointerenter", run);
    });

    parallax = [].slice.call(document.querySelectorAll("[data-parallax]"));
    expands = [].slice.call(document.querySelectorAll("[data-expand]"));
    if (gtypes.length || expands.length || parallax.length) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      frame();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // the Vote link and the tour cards carry both languages; follow <html lang> on every page
  function words() { var en = root.lang === "en"; document.querySelectorAll("#n-vote [data-en], .cards [data-en]").forEach(function (e) { e.textContent = e.getAttribute(en ? "data-en" : "data-ar"); }); }
  new MutationObserver(words).observe(root, { attributes: true, attributeFilter: ["lang"] });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", words); else words();

  window.BedoUI = { resplit: function () { if (!still) frame(); } };
})();
