/* =====================================================================
   h2h-app.js: the page itself. Selection (up to 4 drivers), the carousel /
   drawer of faces, the selection box, and which view is shown:
   0 drivers: prompt · 1: the card (h2h-card.js) · 2-4: head to head (h2h-compare.js).

   - The selection lives in the URL (#ayrton-senna,alain-prost): shareable, and
     the Back button works.
   - Wide screens (>= 1024px, the site's breakpoint): one screen, no scroll.
   - Re-renders on language, theme and screen-size changes.
   - Body figures load only for the selected drivers (<img> created on selection).
   ===================================================================== */
(function () {
  "use strict";

  var H2H = window.H2H, Card = H2H.Card;

  // Refraction (progressive enhancement): an SVG filter in backdrop-filter only
  // renders in Chromium. Safari and Firefox may accept the syntax but draw an empty
  // or broken backdrop, so CSS.supports() alone is not enough: we also require the
  // Chromium engine (navigator.userAgentData only exists there). Without both, the
  // class is not set and the glass stays exactly as it is.
  (function () {
    var uad = navigator.userAgentData;
    var chromium = !!(uad && uad.brands && uad.brands.some(function (b) { return b.brand === "Chromium"; }));
    var css = window.CSS && CSS.supports && CSS.supports("backdrop-filter", "url(#h2h-refract) blur(1px)");
    if (chromium && css) document.documentElement.classList.add("has-refraction");
  })();
  var t = function (k, v) { return H2H.t(k, v); };
  var MAX = 4;
  var wide = window.matchMedia("(min-width: 1024px)");
  var state = { sel: [], flipped: false };

  var $ = function (id) { return document.getElementById(id); };
  var picker = $("picker"), stage = $("stage"), selbox = $("selbox"), hint = $("pick-hint"), compact = $("compact");

  // ---------- Static texts (data-i18n) ----------
  function translateStatic() {
    document.documentElement.lang = H2H.lang();
    document.querySelectorAll("[data-i18n]").forEach(function (n) { n.innerHTML = t(n.dataset.i18n); });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (n) {
      n.dataset.i18nAttr.split(";").forEach(function (pair) {
        var p = pair.split(":");
        n.setAttribute(p[0], t(p[1]));
      });
    });
  }

  // ---------- URL <-> selection ----------
  function readHash() {
    var ids = decodeURIComponent(location.hash.slice(1)).split(",").filter(function (id) { return H2H.byId[id]; });
    return ids.filter(function (id, i) { return ids.indexOf(id) === i; }).slice(0, MAX);
  }
  function writeHash() {
    var h = state.sel.length ? "#" + state.sel.join(",") : "";
    history.replaceState(null, "", location.pathname + location.search + h);
  }

  function pick(id) {
    var i = state.sel.indexOf(id);
    if (i >= 0) state.sel.splice(i, 1);
    else if (state.sel.length < MAX) state.sel.push(id);
    else return;
    state.flipped = false;
    writeHash();
    render(true);
  }

  // ---------- Pieces ----------
  function chipText() {
    var n = state.sel.length;
    return n === 0 ? t("chip_none") : n === 1 ? t("chip_one") : t("chip_many", { n: n });
  }
  function slotColor(k) { return state.sel.length === 1 ? H2H.byId[state.sel[0]].color : H2H.SLOT[k]; }

  function renderPicker() {
    var n = state.sel.length;
    picker.innerHTML = H2H.drivers.map(function (d) {
      var k = state.sel.indexOf(d.id), on = k >= 0;
      return '<button type="button" class="bubble' + (on ? " is-on" : "") + (n >= MAX && !on ? " is-dim" : "") + '"' +
        ' data-id="' + d.id + '" aria-pressed="' + on + '" aria-label="' + Card.esc(d.name) + '"' +
        (on ? ' style="--c:' + slotColor(k) + '"' : "") + '>' +
        '<span class="bubble__ball">' + Card.img(H2H.face(d.id), "bubble__face", ' width="54" height="54" loading="lazy"') + '</span>' +
        '<span class="bubble__name">' + Card.esc(d.short) + '</span></button>';
    }).join("");
  }

  // Phones: the box with the mode chip and the slots (hidden with one driver).
  function renderSelbox() {
    var n = state.sel.length;
    selbox.hidden = n === 1;
    if (n === 1) return;
    var top = '<div class="selbox__top"><span class="chip">' + chipText() + '</span>' +
      (n >= 2 ? '<span class="selbox__free">' + (n < MAX ? t("free_slots", { n: MAX - n }) : t("full_slots")) + '</span>' : "") + '</div>';
    var body;
    if (n === 0) {
      body = '<div class="slots slots--empty">' + [0, 1, 2, 3].map(function () { return '<div class="slot-empty" aria-hidden="true">+</div>'; }).join("") + '</div>';
    } else {
      body = '<div class="slots slots--' + n + '">' + state.sel.map(function (id, k) {
        var d = H2H.byId[id];
        return '<button type="button" class="slot" data-id="' + id + '" style="--c:' + H2H.SLOT[k] + '" aria-label="' + Card.esc(t("remove", { name: d.name })) + '">' +
          Card.img(H2H.body(id), "fig slot__fig") + '<span class="slot__name">' + Card.esc(d.short) + '</span><span class="slot__x" aria-hidden="true">×</span></button>';
      }).join("") + '</div>';
    }
    selbox.innerHTML = top + body;
  }

  function renderCompact() {
    compact.innerHTML = '<span class="chip">' + chipText() + '</span>' + state.sel.map(function (id, k) {
      var d = H2H.byId[id];
      return '<span class="compact__who" style="--c:' + slotColor(k) + '">' + Card.img(H2H.face(id), "compact__face") + '<span>' + Card.esc(d.short) + '</span></span>';
    }).join("");
  }

  // Desktop (one fixed screen) only where it really fits; otherwise the tablet layout
  // (boxes in 2 columns, page scroll), from 1024px wide. Two checks:
  //  1. the window is at least DESK_W × DESK_H (below that the desktop boxes are too narrow
  //     or too short even with the tightened spaces of h2h.css section 12);
  //  2. after drawing, the panel must not scroll; if it does (e.g. 4 drivers in a
  //     ~1440×790 window), that view is drawn again as tablet.
  var DESK_W = 1360, DESK_H = 740;
  function render(animate) {
    var root = document.documentElement, desk = wide.matches;
    root.classList.toggle("h2h-tablet", desk && (window.innerWidth < DESK_W || window.innerHeight < DESK_H));
    draw(animate);
    if (desk && !root.classList.contains("h2h-tablet")) {
      var m = document.querySelector(".h2h-main");
      var over = m ? m.scrollHeight - m.clientHeight : 0;
      root.dataset.deskOver = over;          // px missing for the desktop (read by tests/h2h_layout_check.py)
      if (over > 1) { root.classList.add("h2h-tablet"); draw(false); }
    }
  }

  function draw(animate) {
    var n = state.sel.length, desk = wide.matches;
    document.body.dataset.mode = n === 0 ? "none" : n === 1 ? "one" : "many";
    document.querySelectorAll("[data-chip]").forEach(function (c) { c.textContent = chipText(); });
    renderPicker();
    renderSelbox();
    renderCompact();
    hint.hidden = n !== 1;
    if (n === 1) hint.style.setProperty("--c", H2H.byId[state.sel[0]].color);

    stage.style.removeProperty("--c");
    if (n === 0) {
      stage.innerHTML = desk ? '<div class="stage-empty"><strong>' + t("empty_title") + '</strong><span>' + t("empty_sub") + '</span></div>' : "";
    } else if (n === 1) {
      Card.render(stage, state.sel[0], {
        desk: desk, flipped: state.flipped, animate: animate,
        onFlip: function () {
          state.flipped = !state.flipped;
          render(true);
          stage.scrollIntoView({ block: "start", behavior: "smooth" });
        }
      });
    } else {
      H2H.Compare.render(stage, state.sel.slice(), { desk: desk, onRemove: pick });
    }
  }

  // ---------- Events ----------
  picker.addEventListener("click", function (e) {
    var b = e.target.closest("[data-id]");
    if (b) pick(b.dataset.id);
  });
  selbox.addEventListener("click", function (e) {
    var b = e.target.closest("[data-id]");
    if (b) pick(b.dataset.id);
  });
  window.addEventListener("hashchange", function () { state.sel = readHash(); state.flipped = false; render(true); });
  document.addEventListener("sitenav:langchange", function () { translateStatic(); render(false); });
  document.addEventListener("sitenav:themechange", function () { render(false); });
  wide.addEventListener("change", function () { render(false); });
  // Width always matters (the road and chart sizes); height only on wide screens (it
  // chooses desktop or tablet). Phones fire resize on scroll too, so not their height.
  var rt, lastW = window.innerWidth, lastH = window.innerHeight;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      var w = window.innerWidth, h = window.innerHeight;
      if (w === lastW && (!wide.matches || h === lastH)) return;
      lastW = w; lastH = h;
      render(false);
    }, 200);
  });

  // Phones: a small bar with the chosen drivers once the carousel scrolls away.
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var show = !wide.matches && state.sel.length > 0 && picker.getBoundingClientRect().bottom < 60;
      document.body.classList.toggle("show-compact", show);
      ticking = false;
    });
  }, { passive: true });

  // ---------- Start ----------
  translateStatic();
  H2H.load().then(function () {
    state.sel = readHash();
    document.body.classList.remove("is-loading");
    render(true);
    // Phones: bring the first chosen driver into view in the carousel.
    var on = picker.querySelector(".is-on");
    if (on && !wide.matches) on.parentNode.parentNode.scrollLeft = on.offsetLeft - 20;
  }).catch(function (err) {
    console.error(err);
    stage.innerHTML = '<p class="load-error">' + t("load_error") + '</p>';
  });
})();
