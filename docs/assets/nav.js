/* =====================================================================
   nav.js: the shared floating navigation of the whole site.

   How a page uses it:
     <html data-langs="en,es,fr">            languages that page is written in
     <header id="site-nav" class="site-nav"></header>   first thing in <body>
     ...page content...
     <script src="assets/nav.js"></script>   (or ../assets/nav.js) after the
                                             content, BEFORE the page's own scripts

   Why it is loaded after the content and before the page scripts:
   - after the content, so elements marked [data-nav-slot] already exist and can
     be moved into the pill;
   - before the page scripts, so they can read window.SiteNav.lang straight away.

   What it gives back to the page:
   - window.SiteNav.lang (current language) and window.SiteNav.langs;
   - a "sitenav:langchange" event on document when the visitor picks a language;
   - a "sitenav:themechange" event on document when light/dark mode changes.
   The page translates its own content; nav.js only translates the bar.
   ===================================================================== */
(function () {
  "use strict";

  // ---------- 1. Site map: THE list to edit when a new case is added ----------
  // href is relative to the site root (the docs/ folder).
  // href: null means "coming soon": the entry is shown but is not a link.
  // When Case 2 is published, give it href: "case-2/" and it becomes a normal link.
  var PAGES = [
    {
      href: "",
      label: { en: "Home", es: "Inicio", fr: "Accueil", it: "Home" }
    },
    {
      href: "case-1/",
      label: { en: "Case 1", es: "Caso 1", fr: "Cas 1", it: "Caso 1" },
      title: {
        en: "Which teams dominated each era of F1?",
        es: "¿Qué equipos dominaron cada era de la F1?",
        fr: "Quelles équipes ont dominé chaque ère de la F1 ?",
        it: "Quali squadre hanno dominato ogni era della F1?"
      }
    },
    {
      href: null,
      label: { en: "Case 2", es: "Caso 2", fr: "Cas 2", it: "Caso 2" },
      title: {
        en: "Who is the best driver once you remove the effect of the car?",
        es: "¿Quién es el mejor piloto si quitamos el efecto del coche?",
        fr: "Qui est le meilleur pilote une fois l'effet de la voiture retiré ?",
        it: "Chi è il pilota migliore se togliamo l'effetto della macchina?"
      }
    }
  ];

  var REPO_URL = "https://github.com/AliR-lab/f1-analytics";

  // ---------- 2. Texts of the bar itself ----------
  // Italian is here too because the Case 1 dashboard offers it; on pages
  // without Italian the bar simply never uses it.
  var UI = {
    en: { brand: "F1 Analytics", home: "F1 Analytics: home", nav: "Site", menu: "Menu",
          language: "Language", theme: "Dark mode", soon: "Soon",
          github: "GitHub", github_title: "Source code on GitHub (opens in a new tab)" },
    es: { brand: "F1 Analytics", home: "F1 Analytics: inicio", nav: "Sitio", menu: "Menú",
          language: "Idioma", theme: "Modo oscuro", soon: "Pronto",
          github: "GitHub", github_title: "Código fuente en GitHub (se abre en otra pestaña)" },
    fr: { brand: "F1 Analytics", home: "F1 Analytics : accueil", nav: "Site", menu: "Menu",
          language: "Langue", theme: "Mode sombre", soon: "Bientôt",
          github: "GitHub", github_title: "Code source sur GitHub (s'ouvre dans un nouvel onglet)" },
    it: { brand: "F1 Analytics", home: "F1 Analytics: home", nav: "Sito", menu: "Menu",
          language: "Lingua", theme: "Modalità scura", soon: "Presto",
          github: "GitHub", github_title: "Codice sorgente su GitHub (si apre in una nuova scheda)" }
  };

  // Each language is written in its own language, so anyone can find theirs.
  var LANG_NAMES = { en: "English", es: "Español", fr: "Français", it: "Italiano" };

  // Same keys the Case 1 pages already used, so visitors keep their saved choices.
  var KEY_LANG = "lang";
  var KEY_THEME = "theme";

  var html = document.documentElement;

  // ---------- 3. Site root ----------
  // This file lives in <root>/assets/, so the root is one level up from its own URL.
  // Working from the script URL (not from the page URL) makes links correct from any
  // folder depth, both locally and on GitHub Pages under /f1-analytics/.
  var script = document.currentScript;
  var ROOT = new URL("../", script ? script.src : location.href);

  // Path of the current page relative to the root: "", "index.html", "case-1/report.html"...
  var here = location.pathname.indexOf(ROOT.pathname) === 0
    ? location.pathname.slice(ROOT.pathname.length)
    : "";

  function isCurrent(page) {
    if (page.href === null) return false;
    if (page.href === "") return here === "" || here === "index.html";
    return here.indexOf(page.href) === 0;   // any page inside case-1/ marks "Case 1"
  }

  // ---------- 4. Storage helpers ----------
  // localStorage can throw (private mode, blocked cookies): the site must still work.
  function load(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* not remembered, still works */ }
  }

  // ---------- 5. Language ----------
  var pageLangs = (html.dataset.langs || "en").split(",").map(function (s) { return s.trim(); });

  // Rule agreed for the whole site:
  // - a language chosen before (on any page) is used if this page has it;
  // - if this page does not have it, English is shown, WITHOUT overwriting the saved
  //   choice, so the next page that has it opens in it again;
  // - with no choice yet, the browser language is tried, then English.
  function resolveLang() {
    var saved = load(KEY_LANG);
    if (saved) return pageLangs.indexOf(saved) !== -1 ? saved : "en";

    var browser = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < browser.length; i++) {
      var code = String(browser[i]).slice(0, 2).toLowerCase();   // "es-ES" -> "es"
      if (pageLangs.indexOf(code) !== -1) return code;
    }
    return "en";
  }

  var currentLang = resolveLang();
  html.lang = currentLang;

  // Bar texts: current language, falling back to English if a key is missing.
  function ui(key) {
    return (UI[currentLang] && UI[currentLang][key]) || UI.en[key];
  }

  function pick(dict) {
    return dict ? dict[currentLang] || dict.en : "";
  }

  // ---------- 6. DOM helpers ----------
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (name) {
      if (name === "text") node.textContent = attrs[name];
      else node.setAttribute(name, attrs[name]);
    });
    (children || []).forEach(function (child) { if (child) node.appendChild(child); });
    return node;
  }

  // Icons are inline SVG drawn for this site: no icon fonts or third-party assets.
  function icon(paths) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = paths;
    return svg;
  }

  var ICONS = {
    // Brand mark: a rounded tile with a racing line through it (own shape).
    brand: '<rect x="2.5" y="2.5" width="19" height="19" rx="6"/><path d="M6 16c3-0.5 4-7 7-8s4 2 5 1"/>',
    code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12"/>',
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>'
  };

  // Elements whose text depends on the language, re-filled by renderTexts().
  var textNodes = [];   // { node, fn } pairs: fn() returns the current text
  var attrNodes = [];   // { node, attr, fn }
  var langButtons = [];

  function bindText(node, fn) { textNodes.push({ node: node, fn: fn }); return node; }
  function bindAttr(node, attr, fn) { attrNodes.push({ node: node, attr: attr, fn: fn }); return node; }

  // ---------- 7. Building blocks ----------
  // The list of links is built twice (pill on desktop, panel on mobile) from the
  // same PAGES list, so it is still written only once.
  function buildLinks() {
    var list = el("ul");

    PAGES.forEach(function (page) {
      var item;
      if (page.href === null) {
        // Not a link yet: aria-disabled tells screen readers it is unavailable.
        var badge = bindText(el("span", { "class": "site-nav__soon" }), function () { return ui("soon"); });
        item = el("span", { "class": "site-nav__link is-soon", "aria-disabled": "true" },
          [bindText(el("span"), function () { return pick(page.label); }), badge]);
      } else {
        item = el("a", { "class": "site-nav__link", href: new URL(page.href, ROOT).href });
        bindText(item, function () { return pick(page.label); });
        if (isCurrent(page)) item.setAttribute("aria-current", "page");
      }
      if (page.title) bindAttr(item, "title", function () { return pick(page.title); });
      list.appendChild(el("li", {}, [item]));
    });

    var repo = el("a", { "class": "site-nav__link", href: REPO_URL, target: "_blank", rel: "noopener" },
      [icon(ICONS.code), bindText(el("span"), function () { return ui("github"); })]);
    bindAttr(repo, "title", function () { return ui("github_title"); });
    list.appendChild(el("li", {}, [repo]));

    return list;
  }

  // Only the languages this page is written in are offered.
  function buildLangSwitch() {
    var group = el("div", { "class": "site-nav__langs", role: "group" });
    bindAttr(group, "aria-label", function () { return ui("language"); });

    pageLangs.forEach(function (code, i) {
      if (i > 0) group.appendChild(el("span", { "class": "site-nav__langs-sep", "aria-hidden": "true", text: "·" }));
      var btn = el("button", {
        type: "button", lang: code, "data-lang": code,
        title: LANG_NAMES[code] || code, "aria-label": LANG_NAMES[code] || code,
        text: code.toUpperCase()
      });
      btn.addEventListener("click", function () { setLang(code); });
      langButtons.push(btn);
      group.appendChild(btn);
    });

    return group;
  }

  // ---------- 8. Assemble the pill ----------
  // The page provides an empty <header id="site-nav"> so the space is reserved
  // before this script runs; if it forgot, one is created.
  var host = document.getElementById("site-nav");
  if (!host) {
    host = el("header", { id: "site-nav", "class": "site-nav" });
    document.body.insertBefore(host, document.body.firstChild);
  }
  host.classList.add("site-nav");

  var brand = el("a", { "class": "site-nav__brand", href: ROOT.href },
    [icon(ICONS.brand), bindText(el("span", { "class": "site-nav__brand-text" }), function () { return ui("brand"); })]);
  bindAttr(brand, "aria-label", function () { return ui("home"); });

  var mainNav = el("nav", { "class": "site-nav__links" }, [buildLinks()]);
  bindAttr(mainNav, "aria-label", function () { return ui("nav"); });

  // Page-specific controls marked with data-nav-slot are moved (not copied) into the
  // pill, so their own scripts and listeners keep working unchanged.
  var slot = el("div", { "class": "site-nav__slot" });
  Array.prototype.forEach.call(document.querySelectorAll("[data-nav-slot]"), function (node) {
    slot.appendChild(node);
  });

  var hasLangs = pageLangs.length > 1;

  // aria-pressed = "dark mode is on": one toggle, its state announced by screen readers.
  var themeBtn = el("button", { type: "button", "class": "site-nav__icon-btn site-nav__theme" });
  var moon = icon(ICONS.moon); moon.classList.add("site-nav__moon");
  var sun = icon(ICONS.sun); sun.classList.add("site-nav__sun");
  themeBtn.appendChild(moon);
  themeBtn.appendChild(sun);
  bindAttr(themeBtn, "aria-label", function () { return ui("theme"); });
  bindAttr(themeBtn, "title", function () { return ui("theme"); });

  var menuBtn = el("button", {
    type: "button", "class": "site-nav__icon-btn site-nav__menu-btn",
    "aria-expanded": "false", "aria-controls": "site-nav-panel"
  });
  var menuIcon = icon(ICONS.menu);
  var closeIcon = icon(ICONS.close);
  closeIcon.style.display = "none";
  menuBtn.appendChild(menuIcon);
  menuBtn.appendChild(closeIcon);
  bindAttr(menuBtn, "aria-label", function () { return ui("menu"); });

  var end = el("div", { "class": "site-nav__end" },
    [slot, hasLangs ? buildLangSwitch() : null, themeBtn, menuBtn]);

  // Mobile panel: same links and language switch, stacked with large touch targets.
  var panelNav = el("nav", {}, [buildLinks()]);
  bindAttr(panelNav, "aria-label", function () { return ui("nav"); });
  var panel = el("div", { "class": "site-nav__panel", id: "site-nav-panel", hidden: "" },
    [panelNav, hasLangs ? buildLangSwitch() : null]);

  var bar = el("div", { "class": "site-nav__bar" }, [brand, mainNav, end, panel]);
  host.appendChild(bar);

  // ---------- 9. Texts ----------
  function renderTexts() {
    textNodes.forEach(function (b) { b.node.textContent = b.fn(); });
    attrNodes.forEach(function (b) { b.node.setAttribute(b.attr, b.fn()); });
    langButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.lang === currentLang ? "true" : "false");
    });
  }

  // Announces a change on document, so any page script can listen without knowing
  // anything about how the nav is built.
  function emit(name, detail) {
    document.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }

  // A click on a language button is an explicit choice, so it is saved; the page is
  // then told to translate its own content.
  function setLang(lang) {
    if (pageLangs.indexOf(lang) === -1) return;
    save(KEY_LANG, lang);
    if (lang === currentLang) return;
    currentLang = lang;
    html.lang = lang;
    renderTexts();
    emit("sitenav:langchange", { lang: lang });
  }

  // ---------- 10. Theme ----------
  // The initial theme was already set by the inline script in <head> (before first
  // paint); here only the toggle and its state are handled.
  function syncThemeButton() {
    themeBtn.setAttribute("aria-pressed", html.dataset.theme === "dark" ? "true" : "false");
  }

  function setTheme(theme) {
    html.dataset.theme = theme;
    save(KEY_THEME, theme);
    syncThemeButton();
    // Pages with charts (Plotly) must recolour them; plain pages can ignore this.
    emit("sitenav:themechange", { theme: theme });
  }

  themeBtn.addEventListener("click", function () {
    setTheme(html.dataset.theme === "dark" ? "light" : "dark");
  });

  // ---------- 11. Mobile menu ----------
  // Same breakpoint as nav.css (where the links leave the pill for the panel).
  var wide = window.matchMedia("(min-width: 960px)");

  function setMenu(open, returnFocus) {
    panel.hidden = !open;
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuIcon.style.display = open ? "none" : "";
    closeIcon.style.display = open ? "" : "none";
    if (open) {
      // Focus goes to the current page's link (or the first one) for keyboard users.
      var target = panel.querySelector('[aria-current="page"]') || panel.querySelector("a, button");
      if (target) target.focus();
    } else if (returnFocus) {
      menuBtn.focus();
    }
  }

  menuBtn.addEventListener("click", function () { setMenu(panel.hidden); });

  // Following a link closes the panel (matters for same-page links and the back button).
  panel.addEventListener("click", function (event) {
    if (event.target.closest("a")) setMenu(false);
  });

  // A tap outside the panel and its button closes it. pointerdown, not click, so it
  // also works when the tap lands on a chart that swallows clicks.
  document.addEventListener("pointerdown", function (event) {
    if (!panel.hidden && !panel.contains(event.target) && !menuBtn.contains(event.target)) setMenu(false);
  });

  // Escape closes it and gives the focus back to the menu button.
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !panel.hidden) setMenu(false, true);
  });

  // Rotating the phone or widening the window shows the full pill: the panel goes away.
  if (wide.addEventListener) {
    wide.addEventListener("change", function (event) { if (event.matches) setMenu(false); });
  }

  // ---------- 12. Start ----------
  renderTexts();
  syncThemeButton();

  // Public API for the page scripts (read-only language info plus the two setters).
  window.SiteNav = {
    get lang() { return currentLang; },
    langs: pageLangs.slice(),
    pages: PAGES,
    setLang: setLang,
    setTheme: setTheme
  };
})();
