/* =====================================================================
   scale.js: the two layouts of the site, shared by every page that uses them
   (index.html, head-to-head/). Load it in <head>, before the page's own scripts.

   - Dashboard: a landscape window (wider than tall) where a fixed 1440×900 canvas,
     scaled whole to the window, is at least 0.65 of its size:
       scale = min(width / 1440, height / 900) >= 0.65   (i.e. at least 936 × 585).
     The page is designed on that canvas and <html> gets CSS zoom = scale, so it fills
     the window and the text stays sharp. The canvas is centred; what is left over at
     the sides or above and below shows the page background.
   - Otherwise (phones, iPad in portrait, very small windows): the phone layout, no zoom.

   Pages that are not dashboards (the reports) load it with data-layout="breakpoint":
   no zoom, and "wide" is simply a window of 1024px or more.

   It sets <html class="site-wide"> when the wide layout is on, before the first paint
   (this file is in <head>): the site bar (nav.css, nav.js) reads that class, so bar and
   page always match. The page CSS uses the same media query, written out in each file.
   Public: window.SiteScale = { W, H, QUERY, dashboard, mq, apply(), zoom() }.
   ===================================================================== */
(function () {
  "use strict";

  var W = 1440, H = 900;
  var QUERY = "(min-aspect-ratio: 1001/1000) and (min-width: 936px) and (min-height: 585px)";
  var me = document.currentScript;
  var dashboard = !(me && me.dataset.layout === "breakpoint");
  var mq = window.matchMedia(dashboard ? QUERY : "(min-width: 1024px)");
  var root = document.documentElement;

  function apply() {
    root.classList.toggle("site-wide", mq.matches);
    if (dashboard) root.style.zoom = mq.matches ? Math.min(window.innerWidth / W, window.innerHeight / H) : "";
  }

  apply();
  window.addEventListener("resize", apply);
  if (mq.addEventListener) mq.addEventListener("change", apply);

  window.SiteScale = {
    W: W, H: H, QUERY: QUERY, dashboard: dashboard, mq: mq, apply: apply,
    // The zoom now (1 without it): window px / zoom = CSS px of the page.
    zoom: function () { return parseFloat(root.style.zoom) || 1; }
  };
})();
