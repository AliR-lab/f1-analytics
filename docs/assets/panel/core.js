/* =====================================================================
   panel/core.js: the panel's engine (docs/index.html).

   - Routes: each section is a state in the URL (#escuderias, #pilotos,
     #cifras), so the Back button works. <html data-view> says which one is open; the
     CSS (panel.css) reads it.
   - Back to the start: the chosen card again, the logo, "Home" (nav.js) or Escape.
   - Numbers in each language's style, a helper for "data not exported yet" and a
     hook for texts that depend on the language.
   - The cards' contents, read from the JSON files the notebooks export. A number that
     is not in a JSON file is never written here.

   Public API (for the section scripts of the later parts): window.Panel =
     { lang, view, fmt, getJSON, pending, onLang(fn), onView(fn), flapRow(text, animate,
       delay), reduceMotion, t(dict) }.
   ===================================================================== */
(function () {
  "use strict";

  var html = document.documentElement;
  var nav = window.SiteNav;

  // ---------- 1. Routes ----------
  var ROUTES = { "#escuderias": "teams", "#pilotos": "drivers", "#cifras": "figures" };
  var HASH = { teams: "#escuderias", drivers: "#pilotos", figures: "#cifras" };
  // Sections that are their own page: their card links there instead of opening a
  // state of the panel (and #cara-a-cara, typed or from an old link, goes there too).
  var PAGES = { h2h: "head-to-head/" };
  window.addEventListener("hashchange", function () {
    if (location.hash === "#cara-a-cara") location.replace(PAGES.h2h);
  });

  // ---------- 2. Texts written by this script ----------
  var STR = {
    es: {
      more: "Ver más →", close: "Cerrar ✕",
      close_label: "Cerrar {name} y volver al inicio",
      pending: "Datos pendientes de exportar",
      avg: "posición media", tied: "{names}, empatados en cabeza", leader: "{name}, en cabeza", and: " y ",
      races: "CARRERAS", duels: "DUELOS", seasons: "TEMPORADAS", teams: "ESCUDERÍAS", engines: "MOTORES",
      duels_hook: "{n} duelos analizados",
      drivers_count: "{n} pilotos", duels_count: "{n} duelos",
      record: "Récord: {name} ganó el {pct} de las carreras (media de {w} años, {year}).",
      teams_hook: "{name} llegó a ganar el {pct} de las carreras",
      eras_label: "Eras"
    },
    en: {
      more: "See more →", close: "Close ✕",
      close_label: "Close {name} and go back to the start",
      pending: "Data not exported yet",
      avg: "average position", tied: "{names}, tied at the top", leader: "{name}, at the top", and: " and ",
      races: "RACES", duels: "DUELS", seasons: "SEASONS", teams: "TEAMS", engines: "ENGINES",
      duels_hook: "{n} duels analysed",
      drivers_count: "{n} drivers", duels_count: "{n} duels",
      record: "Record: {name} won {pct} of the races ({w}-year average, {year}).",
      teams_hook: "{name} won up to {pct} of the races",
      eras_label: "Eras"
    },
    fr: {
      more: "Voir plus →", close: "Fermer ✕",
      close_label: "Fermer {name} et revenir à l'accueil",
      pending: "Données pas encore exportées",
      avg: "position moyenne", tied: "{names}, à égalité en tête", leader: "{name}, en tête", and: " et ",
      races: "COURSES", duels: "DUELS", seasons: "SAISONS", teams: "ÉCURIES", engines: "MOTEURS",
      duels_hook: "{n} duels analysés",
      drivers_count: "{n} pilotes", duels_count: "{n} duels",
      record: "Record : {name} a gagné {pct} des courses (moyenne sur {w} ans, {year}).",
      teams_hook: "{name} a gagné jusqu'à {pct} des courses",
      eras_label: "Époques"
    }
  };

  var lang = nav ? nav.lang : "es";
  function t(dict) { return dict[lang] || dict.es; }
  function s(key, vars) {
    var text = t(STR)[key];
    Object.keys(vars || {}).forEach(function (k) { text = text.replace("{" + k + "}", vars[k]); });
    return text;
  }

  // ---------- 3. Numbers in each language's style ----------
  // es 1.161 · 2,5 · 94,4 %   en 1,161 · 2.5 · 94.4%   fr 1 161 · 2,5 · 94,4 %
  // (by hand: Intl in Spanish does not group four-digit numbers, "1161").
  var SEP = {
    es: { dec: ",", thou: ".", pct: " %" },
    en: { dec: ".", thou: ",", pct: "%" },
    fr: { dec: ",", thou: " ", pct: " %" }
  };

  var fmt = {
    num: function (n, digits) {
      var sep = SEP[lang] || SEP.es;
      var parts = Number(n).toFixed(digits || 0).split(".");
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, sep.thou);
      return parts.join(sep.dec);
    },
    pct: function (n, digits) { return fmt.num(n, digits) + (SEP[lang] || SEP.es).pct; },
    // 1.º / 1st, 2nd, 3rd, 11th / 1er, 2e
    ord: function (n) {
      if (lang === "en") {
        var t = n % 100, u = n % 10;
        return n + (t >= 11 && t <= 13 ? "th" : u === 1 ? "st" : u === 2 ? "nd" : u === 3 ? "rd" : "th");
      }
      if (lang === "fr") return n + (n === 1 ? "er" : "e");
      return n + ".º";
    }
  };

  // ---------- 4. Data ----------
  var cache = {};
  function getJSON(path) {
    if (!cache[path]) {
      cache[path] = fetch(path).then(function (r) {
        if (!r.ok) throw new Error(path + ": " + r.status);
        return r.json();
      });
    }
    return cache[path];
  }

  // Puts "Data not exported yet" in a box (and keeps it translated).
  function pending(el) {
    el.textContent = "";
    var box = document.createElement("p");
    box.className = "pending";
    box.dataset.pending = "";
    box.textContent = s("pending");
    el.appendChild(box);
  }

  var langHooks = [];
  var viewHooks = [];
  function onLang(fn) { langHooks.push(fn); }
  function onView(fn) { viewHooks.push(fn); fn(view, null); }

  // ---------- 5. Card states ----------
  var view = "home";

  function readView() { return ROUTES[location.hash] || "home"; }

  function cardName(link) {
    var card = link.closest("[data-view]");
    var h = card && card.querySelector("h2, .mini__title");
    return h ? h.textContent.trim() : "";
  }

  // The card's link: "See more →" leads to its section; on the chosen card it reads
  // "Close ✕" and leads back to the start.
  function syncLinks() {
    document.querySelectorAll("[data-view] .pcard__go, a.mini[data-view]").forEach(function (link) {
      var owner = link.closest("[data-view]");
      if (PAGES[owner.dataset.view]) { link.setAttribute("href", PAGES[owner.dataset.view]); return; }
      var here = owner.dataset.view === view;
      var round = link.classList.contains("pcard__go--round");
      if (owner.classList.contains("pcard")) {
        if (!round) link.textContent = here ? s("close") : s("more");
        else link.textContent = here ? "✕" : "→";
      }
      if (link.classList.contains("mini")) {
        var icon = link.querySelector(".mini__icon");
        if (owner.dataset.view === "home") icon.textContent = here ? "●" : "⌂";
        else icon.textContent = here ? "✕" : "→";
      }
      if (here && owner.dataset.view !== "home") {
        link.setAttribute("href", "./");
        link.setAttribute("aria-label", s("close_label", { name: cardName(link) }));
      } else {
        link.setAttribute("href", owner.dataset.view === "home" ? "./" : HASH[owner.dataset.view]);
        link.removeAttribute("aria-label");
      }
      if (here) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function render(fromUser) {
    var prev = view;
    view = readView();
    html.dataset.view = view;

    document.querySelectorAll(".pcard[data-view], .mini[data-view]").forEach(function (card) {
      card.classList.toggle("is-current", card.dataset.view === view);
    });
    document.querySelector(".home").hidden = view !== "home";
    document.querySelectorAll(".dash[data-view]").forEach(function (d) { d.hidden = d.dataset.view !== view; });
    syncLinks();

    // Phones: keep the chosen compact card in sight.
    var mini = document.querySelector(".mini.is-current");
    if (mini && mini.scrollIntoView) {
      var row = mini.closest(".minis");
      var r = row.getBoundingClientRect(), m = mini.getBoundingClientRect();
      if (m.left < r.left || m.right > r.right) row.scrollTo({ left: row.scrollLeft + m.left - r.left - 12, behavior: fromUser ? "smooth" : "auto" });
    }

    // When the user opens a section: the focus goes to its title (screen readers hear
    // where they are), and on phones the frame comes into view.
    if (fromUser && view !== prev) {
      var target = view === "home" ? null : document.querySelector('.dash[data-view="' + view + '"] .dash__title');
      if (target) target.focus({ preventScroll: true });
      if (!window.SiteScale.mq.matches && window.scrollY > 0) window.scrollTo(0, 0);
    }

    viewHooks.forEach(function (fn) { fn(view, prev); });
  }

  function goHome() {
    if (nav) nav.goHome();
    else { history.pushState(null, "", location.pathname + location.search); render(true); }
  }

  // The chosen card (or "Home" in the phone row) again: back to the start, without
  // reloading. The other cards only change the hash.
  document.addEventListener("click", function (event) {
    var link = event.target.closest(".pcard__go, a.mini");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    var owner = link.closest("[data-view]");
    if (owner.dataset.view === "home" || owner.dataset.view === view) {
      event.preventDefault();
      goHome();
    }
  });

  // Escape: back to the start. nav.js runs first and keeps Escape for itself when one
  // of its floating cards (menu, languages, "About me") is open.
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape" || view === "home") return;
    if (document.querySelector("dialog[open]")) return;   // a dialog closes first (teams.js)
    if (event.target.closest && event.target.closest("input, select, textarea")) return;
    var current = document.querySelector('.pcard.is-current .pcard__go');
    goHome();
    if (current && window.SiteScale.mq.matches) current.focus({ preventScroll: true });
  });

  window.addEventListener("hashchange", function () { render(true); });

  // ---------- 6. The cards' contents ----------
  // "Max Verstappen" → "Verstappen"; drops "Jr." and keeps particles ("de la Rosa").
  function surname(full) {
    var words = full.replace(/\s+(Jr|Sr)\.?$/, "").split(" ");
    var i = words.length - 1;
    while (i > 1 && /^(de|da|di|del|la|van|von|der|dos)$/.test(words[i - 1])) i--;
    return words.slice(i).join(" ");
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function joinNames(names) {
    if (names.length === 1) return names[0];
    return names.slice(0, -1).join(", ") + s("and") + names[names.length - 1];
  }

  var DATA = { rankings: null, key: null, eras: null, kpis: null, teamsKey: null };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // -- Drivers: timing tower, top 5 of the combined ranking (rankings.json). The bar:
  //    (6 − average) / 3.5, as in the mockup, kept between 0 and 100%.
  function renderTower() {
    var list = document.getElementById("tower");
    var slot = document.querySelector("[data-slot=tower]");
    list.hidden = !DATA.rankings;
    if (!DATA.rankings) { pending(slot); return; }
    slot.textContent = "";
    list.textContent = "";
    DATA.rankings.combined.slice(0, 5).forEach(function (r) {
      var li = el("li");
      var tab = el("span", "tower__tab"); tab.setAttribute("aria-hidden", "true");
      var bar = el("span", "tower__bar"); bar.setAttribute("aria-hidden", "true");
      var fill = el("span");
      fill.style.width = Math.max(0, Math.min(100, Math.round((6 - r.avg_position) / 3.5 * 100))) + "%";
      bar.appendChild(fill);
      var value = el("span", "tower__avg");
      value.appendChild(el("span", "ds-sr-only", s("avg") + " "));
      value.appendChild(document.createTextNode(fmt.num(r.avg_position, 1)));
      li.appendChild(tab);
      li.appendChild(el("span", "tower__name", surname(r.name)));
      li.appendChild(bar);
      li.appendChild(value);
      list.appendChild(li);
    });
    fitTower();
  }

  // Wide screens: the card is as tall as the screen allows. Rows that do not fit are
  // hidden, from the bottom; the note stays.
  function fitTower() {
    var list = document.getElementById("tower");
    var card = list.closest(".pcard");
    var rows = list.children;
    for (var i = 0; i < rows.length; i++) rows[i].hidden = false;
    if (!window.SiteScale.mq.matches) return;
    // The last thing in the card (the note) must end above the card's bottom padding.
    // Layout px (offsets), not window px: under scale.js's zoom both stay in one unit.
    var last = card.lastElementChild;
    function overflows() {
      var limit = card.clientHeight - parseFloat(getComputedStyle(card).paddingBottom);
      return last.offsetTop + last.offsetHeight > limit + 0.5;
    }
    for (var j = rows.length - 1; j > 0 && overflows(); j--) rows[j].hidden = true;
  }

  // Again whenever the card changes size (window, fonts arriving, language).
  if (window.ResizeObserver) {
    var fitQueued = false;
    new ResizeObserver(function () {
      if (fitQueued || !DATA.rankings) return;
      fitQueued = true;
      requestAnimationFrame(function () { fitQueued = false; fitTower(); });
    }).observe(document.querySelector('.pcard[data-view="drivers"]'));
  }
  if (document.fonts) document.fonts.ready.then(function () { if (DATA.rankings) fitTower(); });

  function leaders() {
    return DATA.rankings.combined.filter(function (r) { return r.position === 1; })
      .map(function (r) { return surname(r.name); });
  }

  // -- The study in figures: split-flap rows (drivers/data/key_figures.json; teams and
  //    engines with at least one win from teams/data/key_figures.json, notebook 01).
  function figureRows() {
    var k = DATA.key, tk = DATA.teamsKey;
    var rows = [
      ["races", k.races_analysed],
      ["duels", k.qualifying_duels + k.race_duels],
      ["seasons", k.seasons]
    ];
    if (tk) rows.push(["teams", tk.teams_with_wins], ["engines", tk.engines_with_wins]);
    return rows;
  }

  // One figure as split-flap tiles: digits on a flap, separators bare and narrow (a
  // monospace space is as wide as a digit, so the French space is drawn as an empty
  // gap). aria-hidden: the caller writes the figure for screen readers. With animate,
  // each digit spins and stops on its real value after `delay` ms (plus 100 ms a digit).
  function flapRow(text, animate, delay) {
    var tiles = el("span", "flap-row");
    tiles.setAttribute("aria-hidden", "true");
    var i = 0;
    text.split("").forEach(function (ch) {
      var digit = /\d/.test(ch);
      var kind = digit ? " flap--d" : /\s/.test(ch) ? " flap--space" : " flap--sep";
      var face = digit && animate ? String(Math.floor(Math.random() * 10)) : kind === " flap--space" ? "" : ch;
      var tile = el("span", "flap" + kind, face);
      tiles.appendChild(tile);
      if (digit && animate) spin(tile, ch, (delay || 0) + i++ * 100);
    });
    return tiles;
  }

  function spin(tile, ch, stopAt) {
    var start = performance.now();
    var timer = setInterval(function () {
      var done = performance.now() - start >= stopAt;
      tile.textContent = done ? ch : String(Math.floor(Math.random() * 10));
      tile.classList.remove("is-flipping");
      void tile.offsetWidth;   // restart the flip animation
      tile.classList.add("is-flipping");
      if (done) clearInterval(timer);
    }, 70);
  }

  function renderFlaps(animate) {
    var list = document.getElementById("flaps");
    if (!DATA.key) { list.hidden = true; pending(document.querySelector("[data-slot=flaps]")); return; }
    list.hidden = false;
    document.querySelector("[data-slot=flaps]").textContent = "";
    list.textContent = "";
    figureRows().forEach(function (row, r) {
      var text = fmt.num(row[1]);
      var li = el("li");
      li.appendChild(el("span", "ds-sr-only", text + " " + s(row[0]).toLowerCase()));
      var label = el("span", "flaps__label", s(row[0]));
      label.setAttribute("aria-hidden", "true");
      li.appendChild(label);
      li.appendChild(flapRow(text, animate, 600 + r * 220));
      list.appendChild(li);
    });
  }

  // -- Texts that carry a number: the phone row's hooks and the Drivers header.
  function renderHooks() {
    var drv = document.querySelector('[data-hook="drivers"]');
    var fig = document.querySelector('[data-hook="figures"]');
    drv.textContent = DATA.rankings ? (leaders().length > 1 ? s("tied", { names: joinNames(leaders()) }) : s("leader", { name: leaders()[0] })) : s("pending");
    fig.textContent = DATA.key ? s("duels_hook", { n: fmt.num(DATA.key.qualifying_duels + DATA.key.race_duels) }) : s("pending");
    var rec = DATA.kpis && DATA.kpis.team_record;
    document.querySelectorAll('[data-hook="teams"]').forEach(function (n) {
      n.textContent = rec ? s("teams_hook", { name: rec.name, pct: fmt.pct(rec.pct, 1) }) : s("pending");
    });

    // The years of the study (eyebrows "PILOTOS · 1950–2026").
    document.querySelectorAll("[data-years]").forEach(function (n) {
      n.textContent = DATA.key ? " · " + DATA.key.first_year + "–" + DATA.key.last_year : "";
    });

    // The count: under the title on phones, after the eyebrow on wide screens.
    var line = document.querySelector('[data-count-line="drivers"]');
    if (line) {
      line.textContent = DATA.key ? (" · " + s("drivers_count", { n: fmt.num(DATA.key.drivers_qualifying) }) +
        " · " + s("duels_count", { n: fmt.num(DATA.key.qualifying_duels + DATA.key.race_duels) })).toUpperCase() : "";
    }
    var count = document.querySelector('[data-count="drivers"]');
    if (count) {
      count.textContent = "";
      if (DATA.key) {
        count.appendChild(document.createTextNode(s("drivers_count", { n: fmt.num(DATA.key.drivers_qualifying) }).toUpperCase()));
        count.appendChild(el("br"));
        count.appendChild(document.createTextNode(s("duels_count", { n: fmt.num(DATA.key.qualifying_duels + DATA.key.race_duels) }).toUpperCase()));
      }
    }
  }

  // -- Teams: its JSON files are not exported yet (docs/teams/data). Until they are,
  //    the card says so; the strip, the eras and the record come in part 5.
  // -- Teams: the era strip, the eras and the record (docs/teams/data: eras.json,
  //    kpis.json; key_figures.json for the stretch after the last era). The era names
  //    are words: they come from the page's dictionary (window.TEAMS_TEXT).
  function shortYears(a, b) {
    return a + "–" + (Math.floor(a / 100) === Math.floor(b / 100) ? String(b % 100).padStart(2, "0") : b);
  }

  function renderTeamsCard() {
    var slot = document.querySelector("[data-slot=teams]");
    if (!DATA.eras) { pending(slot); return; }
    slot.textContent = "";
    var words = (window.TEAMS_TEXT || {})[lang] || (window.TEAMS_TEXT || {}).es || { eras: {} };

    // The strip: one segment per era (as wide as its seasons), split into its leaders'
    // colours; no leader = hatched; a gap between eras, or after the last one, dashed.
    var strip = el("div", "era-strip");
    strip.setAttribute("aria-hidden", "true");
    function gap(years) {
      if (years <= 0) return;
      var g = el("span", "era-strip__gap");
      g.style.flex = String(years);
      strip.appendChild(g);
    }
    DATA.eras.forEach(function (e, i) {
      if (i > 0) gap(e.from - DATA.eras[i - 1].to - 1);
      var seg = el("span", "era-strip__seg" + (e.teams.length ? "" : " is-open"));
      seg.style.flex = String(e.to - e.from + 1);
      e.teams.forEach(function (id) {
        var c = el("span");
        c.style.background = "var(--c-" + id + ", var(--ds-text-muted))";
        seg.appendChild(c);
      });
      strip.appendChild(seg);
    });
    if (DATA.teamsKey) gap(DATA.teamsKey.last_year - DATA.eras[DATA.eras.length - 1].to);
    slot.appendChild(strip);

    var list = el("ol", "era-list");
    list.setAttribute("aria-label", s("eras_label"));
    DATA.eras.forEach(function (e) {
      var li = el("li");
      li.appendChild(el("span", "era-list__years", shortYears(e.from, e.to)));
      var name = (words.eras || {})[e.id];
      li.appendChild(el("b", null, name ? name[1] : ""));
      list.appendChild(li);
    });
    slot.appendChild(list);

    if (DATA.kpis) {
      var r = DATA.kpis.team_record;
      slot.appendChild(el("p", "era-record", s("record", { name: r.name, pct: fmt.pct(r.pct, 1), w: r.window, year: r.year })));
    }
  }

  function renderCards(animate) {
    renderTower();
    renderFlaps(animate);
    renderHooks();
    renderTeamsCard();
    fitReportButtons();   // the count beside the button has just changed
  }

  // The flaps wait a moment for the data, so they spin only once and stop on the
  // real figure; with no data, the boxes say so.
  // The teams files (notebook 01) may not be exported yet: then their boxes say so.
  Promise.allSettled([getJSON("drivers/data/rankings.json"), getJSON("drivers/data/key_figures.json"),
    getJSON("teams/data/eras.json"), getJSON("teams/data/kpis.json"), getJSON("teams/data/key_figures.json")])
    .then(function (res) {
      function v(i) { return res[i].status === "fulfilled" ? res[i].value : null; }
      DATA.rankings = v(0); DATA.key = v(1); DATA.eras = v(2); DATA.kpis = v(3); DATA.teamsKey = v(4);
      res.forEach(function (r) { if (r.status === "rejected") console.warn("Panel:", r.reason); });
      renderCards(!reduceMotion);
    });

  // ---------- 7. Language ----------
  // nav.js translates the data-i18n texts first (its listener was registered first);
  // then this redraws what it built itself.
  document.addEventListener("sitenav:langchange", function (event) {
    lang = event.detail.lang;
    syncLinks();
    renderCards(false);
    document.querySelectorAll("[data-pending]").forEach(function (n) { n.textContent = s("pending"); });
    langHooks.forEach(function (fn) { fn(lang); });
  });

  // -- "Full report": the short label when the long one does not fit on one line
  //    (French on phones: "Rapport (en anglais)").
  function fitReportButtons() {
    document.querySelectorAll(".report-btn").forEach(function (btn) {
      btn.classList.remove("is-short");
      var box = btn.closest(".dash");
      if (!box || box.hidden) return;
      var limit = box.getBoundingClientRect().right - parseFloat(getComputedStyle(box).paddingRight);
      if (btn.getBoundingClientRect().right > limit + 0.5) btn.classList.add("is-short");
    });
  }

  window.addEventListener("resize", fitReportButtons);
  onView(function () { requestAnimationFrame(fitReportButtons); });
  onLang(fitReportButtons);
  if (document.fonts) document.fonts.ready.then(fitReportButtons);

  // -- Phones: when the section's "Full report" pill is about to scroll under the bar
  //    (IntersectionObserver), .report-dock takes over: it starts on the pill and
  //    folds to the right into a glass ball fixed under the bar; scrolling back up,
  //    it unfolds onto the pill and hands back. The move is drawn frame by frame
  //    (size and place), both ways with the same curve and duration (--ds-ease, 0.3s).
  //    Unfolding, it aims every frame at where the pill is now (the page may still be
  //    scrolling), and the pill shows only once the ball has reached it. A new move
  //    starts from wherever the dock is. Reduced motion: only a fade (panel.css).
  var dock = document.querySelector(".report-dock");
  var dockLabel = dock && dock.querySelector(".report-btn__label");
  var narrowMQ = window.matchMedia("not all and " + window.SiteScale.QUERY);   // the phone layout (scale.js)
  var dockIO = null, dockPill = null, docked = false, dockAnim = 0;
  var DOCK_MS = 300;

  // cubic-bezier(0.2, 0.7, 0.2, 1) = --ds-ease (theme.css).
  function ease(x) {
    var x1 = 0.2, y1 = 0.7, x2 = 0.2, y2 = 1;
    function b(t, p1, p2) { var u = 1 - t; return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t; }
    var lo = 0, hi = 1, t = x;
    for (var i = 0; i < 20; i++) { t = (lo + hi) / 2; if (b(t, x1, x2) < x) lo = t; else hi = t; }
    return b(t, y1, y2);
  }

  // The ball at rest (CSS size and place), and the dock drawn at any box.
  function dockRest() {
    dock.style.transform = dock.style.width = dock.style.height = "";
    return dock.getBoundingClientRect();
  }

  function placeDock(r, rest) {
    dock.style.width = r.width + "px";
    dock.style.height = r.height + "px";
    // Its right edge and top are anchored (panel.css): move them onto the box.
    dock.style.transform = "translate(" + (r.right - rest.right) + "px," + (r.top - rest.top) + "px)";
  }

  function tweenDock(from, target, rest, done) {
    cancelAnimationFrame(dockAnim);
    var t0 = null;
    function step(now) {
      if (t0 === null) t0 = now;
      var k = Math.min(1, (now - t0) / DOCK_MS), e = ease(k), to = target();
      placeDock({
        right: from.right + (to.right - from.right) * e,
        top: from.top + (to.top - from.top) * e,
        width: from.width + (to.width - from.width) * e,
        height: from.height + (to.height - from.height) * e
      }, rest);
      if (k < 1) dockAnim = requestAnimationFrame(step);
      else done();
    }
    dockAnim = requestAnimationFrame(step);
  }

  function setDock(pill, on, animate) {
    if (!dock || (docked === on && dockPill === pill)) return;
    docked = on;
    var flip = animate && !reduceMotion;
    cancelAnimationFrame(dockAnim);
    // Where the dock is drawn right now (mid-move, or the ball), before resetting it.
    var now = dock.classList.contains("is-on") ? dock.getBoundingClientRect() : null;
    var rest = dockRest();

    if (on) {
      dockPill = pill;
      dock.href = pill.getAttribute("href");
      // The words the pill shows ("Informe completo", es/en/fr): the ball's name.
      var shown = pill.classList.contains("is-short") ? ".report-btn__short" : ".report-btn__long";
      dockLabel.textContent = pill.querySelector(shown).textContent;
      dock.setAttribute("aria-label", pill.querySelector(".report-btn__long").textContent);
      if (flip) {
        // From the pill (or from where the dock is) to the ball; the words fade as it folds.
        var from = now || pill.getBoundingClientRect();
        if (!now) dock.classList.remove("is-folded");
        placeDock(from, rest);
        void dock.offsetWidth;
        tweenDock(from, function () { return rest; }, rest, dockRest);
      }
      dock.classList.add("is-on", "is-folded");
      dock.tabIndex = 0;
      dock.setAttribute("aria-hidden", "false");
      pill.style.visibility = "hidden";
      return;
    }

    // Back onto the pill: the ball unfolds to where the pill is, then hands back.
    var finish = function () {
      dock.classList.remove("is-on", "is-folded");
      dockRest();
      dock.tabIndex = -1;
      dock.setAttribute("aria-hidden", "true");
      pill.style.visibility = "";
      if (dockPill === pill) dockPill = null;
    };
    if (!flip) { finish(); return; }
    var start = now || rest;
    placeDock(start, rest);
    dock.classList.remove("is-folded");
    tweenDock(start, function () { return pill.getBoundingClientRect(); }, rest, finish);
  }

  function watchDock() {
    if (!dock) return;
    if (dockIO) dockIO.disconnect();
    dockIO = null;
    // Start again folded away: a new section, or a wide screen.
    if (dockPill) setDock(dockPill, false, false);
    if (!narrowMQ.matches || !("IntersectionObserver" in window)) return;
    var bar = document.querySelector(".site-nav__bar");
    var top = Math.round(bar ? bar.getBoundingClientRect().bottom : 0);
    html.style.setProperty("--dock-top", (top + 20) + "px");   // 20px under the bar: it never touches it
    dockIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var pill = e.target.querySelector(".report-btn");
        if (!pill || e.target.closest(".dash").hidden || !e.rootBounds) return;
        // About to leave = no longer whole, and its top already under the bar.
        var gone = e.intersectionRatio < 1 && e.boundingClientRect.top < e.rootBounds.top;
        setDock(pill, gone, true);
      });
    }, { rootMargin: -top + "px 0px 0px 0px", threshold: [0, 1] });
    var dash = document.querySelector('.dash[data-view="' + view + '"]');
    var side = dash && dash.querySelector(".report-btn") && dash.querySelector(".dash__side");
    if (side) dockIO.observe(side);
  }

  onView(function () { requestAnimationFrame(watchDock); });
  narrowMQ.addEventListener("change", watchDock);
  onLang(function () { if (dockPill) { var p = dockPill; setDock(p, false, false); setDock(p, true, false); } });

  // -- Drivers: the video, in a dialog. It opens playing and closes with ✕, Escape (the
  //    browser's own; section 5 leaves it to an open dialog) or a click outside. Closed,
  //    it stops, goes back to the start and the focus returns to the button.
  var vid = document.querySelector(".vid");
  var vidBtn = document.querySelector(".video-btn");
  if (vid && vidBtn && vid.showModal) {
    var film = vid.querySelector("video"), pressedOutside = false;
    vidBtn.addEventListener("click", function () {
      // ✕: at least 44 real px, also when the page is zoomed out (scale.js).
      vid.style.setProperty("--vid-hit", Math.max(44, Math.ceil(44 / window.SiteScale.zoom())) + "px");
      vid.showModal();
      var playing = film.play();
      if (playing) playing.catch(function () {});   // closed before it could start
    });
    // Stopped at once, without waiting for the "close" event (it can come late).
    var stopFilm = function () { film.pause(); film.currentTime = 0; };
    var closeVid = function () { stopFilm(); vid.close(); };
    vid.querySelector(".vid__close").addEventListener("click", closeVid);
    vid.addEventListener("cancel", function (e) { if (e.target === vid) stopFilm(); });   // Escape
    // Only a press that starts and ends outside: dragging the video's bar out does not close it.
    vid.addEventListener("pointerdown", function (e) { pressedOutside = e.target === vid; });
    vid.addEventListener("click", function (e) { if (e.target === vid && pressedOutside) closeVid(); });
    vid.addEventListener("close", function () {
      stopFilm();
      vidBtn.focus({ preventScroll: true });
    });
    onView(function () { if (vid.open) closeVid(); });   // the browser's Back button
  }

  // -- The day/night switch at the start: a second control for the bar's theme
  //    button. Same setting, through nav.js (SiteNav.setTheme: localStorage and the
  //    "sitenav:themechange" event, which either control fires), so both stay in step.
  var themeSwitch = document.querySelector(".theme-switch");
  function syncSwitch() {
    if (themeSwitch) themeSwitch.setAttribute("aria-checked", html.dataset.theme === "dark" ? "true" : "false");
  }
  if (themeSwitch) {
    themeSwitch.addEventListener("click", function () {
      if (window.SiteNav) window.SiteNav.setTheme(html.dataset.theme === "dark" ? "light" : "dark");
    });
    document.addEventListener("sitenav:themechange", syncSwitch);
    syncSwitch();
  }

  // -- Phones, at the start: the background photo scaled so the circuit (x 419–1828,
  //    y 1751–2408 in the 2160 × 3840 photo) is the frame's width + 4%, centred on
  //    the frame and, in height, on the stage above the title. Measured on the real
  //    boxes (any width from 320 to 1023px, and on turning the phone). The photo
  //    layer is fixed: placed for the top of the page.
  var photoBox = document.querySelector(".photo");
  var frameBox = document.querySelector(".frame");
  var stageBox = document.querySelector(".frame__stage");
  // The stage as it is at the start, relative to the frame's top: measured on the
  // page at the start; in a section (the stage is hidden there), on an invisible copy
  // of the start's frame (stage, text, credits) at the frame's width, off screen, so
  // the circuit keeps the start's scale and place without touching the section.
  function homeStage(f) {
    if (view === "home") {
      var st = stageBox.getBoundingClientRect();
      return st.height ? { top: st.top - f.top, height: st.height } : null;
    }
    var probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;left:-10000px;top:0;visibility:hidden;pointer-events:none;" +
      "display:flex;flex-direction:column;box-sizing:border-box;border:1px solid transparent;" +
      "container-type:inline-size;width:" + f.width + "px;" +
      "min-height:max(440px, calc(100svh - var(--bar-h) - 140px))";   // = the start's frame (panel.css)
    var stage = stageBox.cloneNode(false), home = document.querySelector(".home").cloneNode(true);
    var caption = document.querySelector(".caption").cloneNode(true);
    stage.style.display = "block";
    home.hidden = false;
    home.removeAttribute("id");
    home.querySelectorAll("[id]").forEach(function (n) { n.removeAttribute("id"); });
    caption.style.display = "block";
    probe.append(stage, home, caption);
    document.body.appendChild(probe);
    var p = probe.getBoundingClientRect(), r = stage.getBoundingClientRect();
    probe.remove();
    return r.height ? { top: r.top - p.top, height: r.height } : null;
  }

  function placePhoto() {
    if (!photoBox || !frameBox || !stageBox) return;
    var f = frameBox.getBoundingClientRect();
    var st = narrowMQ.matches && f.width ? homeStage(f) : null;
    if (!st) { photoBox.classList.remove("is-placed"); return; }
    var s = f.width * 1.04 / 1408;          // CSS px per photo px
    // The stage's room under the switch's row (its padding-top).
    var pad = parseFloat(getComputedStyle(stageBox).paddingTop) || 0;
    // Placed for the top of the page (the layer is fixed): the frame's top there.
    var top = f.top + window.scrollY + st.top + pad, height = st.height - pad;
    photoBox.style.setProperty("--m-w", (2160 * s).toFixed(1) + "px");
    photoBox.style.setProperty("--m-left", (f.left + f.width / 2 - (419 + 1408 / 2) * s).toFixed(1) + "px");
    photoBox.style.setProperty("--m-top", (top + height / 2 - (1751 + 656 / 2) * s).toFixed(1) + "px");
    photoBox.classList.add("is-placed");
  }
  onView(function () { requestAnimationFrame(placePhoto); });
  if ("ResizeObserver" in window && frameBox && stageBox) {
    var photoRO = new ResizeObserver(function () { placePhoto(); });
    photoRO.observe(frameBox);
    photoRO.observe(stageBox);
    // The row of cards above it: when its texts arrive it grows, and moves the frame.
    var minisRow = document.querySelector(".minis");
    if (minisRow) photoRO.observe(minisRow);
  }
  window.addEventListener("resize", placePhoto);
  if (document.fonts) document.fonts.ready.then(placePhoto);   // the title's height

  // ---------- 8. Photo: the other theme's version, once the page has loaded ----------
  window.addEventListener("load", function () {
    var ready = function () { html.classList.add("bg-ready"); };
    if ("requestIdleCallback" in window) requestIdleCallback(ready, { timeout: 3000 });
    else setTimeout(ready, 1500);
  });

  // ---------- 9. Start ----------
  render(false);

  window.Panel = {
    get lang() { return lang; },
    get view() { return view; },
    fmt: fmt,
    getJSON: getJSON,
    pending: pending,
    onLang: onLang,
    onView: onView,
    flapRow: flapRow,
    reduceMotion: reduceMotion,
    t: t
  };
})();
