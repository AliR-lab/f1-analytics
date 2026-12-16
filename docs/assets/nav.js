/* =====================================================================
   nav.js: the one top bar of Still Point Lab (the panel's bar, on every page).

   How a page uses it:
     <html data-langs="es,en,fr">            languages that page is written in
     (optional) data-nav="home" on <html>    the panel (docs/index.html): its sections
                                             are states of the same page (#pilotos...)
     <header id="site-nav" class="site-nav"></header>   first thing in <body>
     ...page content...
     <script src="assets/nav.js"></script>   (or ../assets/nav.js) after the
                                             content, BEFORE the page's own scripts

   Wide screens: logo, sections (Inicio · Escuderías · Pilotos · Cara a cara), "About
   me" with an "AR" circle, GitHub, language and day/night. On the reports the bar
   turns into a smaller floating pill once the page scrolls.
   Phones (< 1024px, the panel's breakpoint): one line, small logo and name, then AR,
   GitHub, language, day/night and a ☰ menu with the five sections.

   What it gives back to the page:
   - window.SiteNav.lang (current language) and window.SiteNav.langs;
   - a "sitenav:langchange" event on document when the visitor picks a language;
   - a "sitenav:themechange" event on document when light/dark mode changes;
   - window.SiteNav.setTheme(theme);
   - window.SiteNav.translatePage(dict): ready-made translation for simple pages;
   - window.SiteNav.goHome(): on the panel, back to the start without reloading.
   ===================================================================== */
(function () {
  "use strict";

  // ---------- 1. Site map: THE list to edit when a section is added ----------
  // The panel (docs/index.html) holds every section; each one is a state in the URL
  // (#escuderias...), so the Back button works. href is relative to the site root.
  // "report" says which folder's pages (the full reports) belong to that section.
  // menuOnly: in the phone menu, not in the wide bar ("The study in figures" has its
  // card on the panel; in the wide bar it counts as "Home").
  var PAGES = [
    { id: "home", href: "", label: { es: "Inicio", en: "Home", fr: "Accueil" } },
    {
      id: "teams", href: "#escuderias", report: "teams/",
      label: { es: "Escuderías", en: "Teams", fr: "Écuries" },
      title: {
        es: "¿Qué equipos dominaron cada era de la F1?",
        en: "Which teams dominated each era of F1?",
        fr: "Quelles équipes ont dominé chaque ère de la F1 ?"
      }
    },
    {
      id: "drivers", href: "#pilotos", report: "drivers/",
      label: { es: "Pilotos", en: "Drivers", fr: "Pilotes" },
      title: {
        es: "¿Quién es el mejor piloto si quitamos el efecto del coche?",
        en: "Who is the best driver once you remove the effect of the car?",
        fr: "Qui est le meilleur pilote une fois l'effet de la voiture retiré ?"
      }
    },
    {
      // Its own page (not a state of the panel).
      id: "h2h", href: "head-to-head/", report: "head-to-head/",
      label: { es: "Cara a cara", en: "Head to head", fr: "Face-à-face" },
      title: {
        es: "Los 27 pilotos, ficha a ficha o frente a frente",
        en: "The 27 drivers, card by card or side by side",
        fr: "Les 27 pilotes, fiche par fiche ou face à face"
      }
    },
    {
      id: "figures", href: "#cifras", menuOnly: true,
      label: { es: "El estudio en cifras", en: "The study in figures", fr: "L'étude en chiffres" }
    }
  ];

  var REPO_URL = "https://github.com/AliR-lab/f1-analytics";

  // ---------- 2. "About me" card ----------
  // Only public, professional information: no phone, no e-mail, no photo.
  // Short name here; the full name is on the LinkedIn profile.
  var ABOUT = {
    name: "Ali Reig",
    initials: "AR",
    linkedin: "https://www.linkedin.com/in/aliciareigsantamaria",
    bio: {
      en: "I've always been curious about what lies behind a decision, from a person's to a company's. Good ones rest on data, and data tells stories, if you know what to ask it.",
      es: "Siempre me ha interesado lo que hay detrás de una decisión, desde la de una persona hasta la de una empresa. Las buenas se apoyan en datos, y los datos cuentan historias, si sabes qué preguntarles.",
      fr: "Ce qui se cache derrière une décision m'a toujours intéressée, de celle d'une personne à celle d'une entreprise. Les bonnes s'appuient sur les données, et les données racontent des histoires, si l'on sait quoi leur demander."
    }
  };

  // ---------- 3. Texts of the bar itself ----------
  var UI = {
    es: { brand: "still point lab", home: "Still Point Lab: inicio", nav: "Secciones", menu: "Secciones",
          language: "Idioma", theme_dark: "Cambiar a noche", theme_light: "Cambiar a día",
          about: "Sobre mí", close: "Cerrar",
          github_title: "Código en GitHub (se abre en otra pestaña)",
          linkedin_title: "Perfil de LinkedIn (se abre en otra pestaña)" },
    en: { brand: "still point lab", home: "Still Point Lab: home", nav: "Sections", menu: "Sections",
          language: "Language", theme_dark: "Switch to night", theme_light: "Switch to day",
          about: "About me", close: "Close",
          github_title: "Code on GitHub (opens in a new tab)",
          linkedin_title: "LinkedIn profile (opens in a new tab)" },
    fr: { brand: "still point lab", home: "Still Point Lab : accueil", nav: "Sections", menu: "Sections",
          language: "Langue", theme_dark: "Passer en mode nuit", theme_light: "Passer en mode jour",
          about: "À propos", close: "Fermer",
          github_title: "Code sur GitHub (s'ouvre dans un nouvel onglet)",
          linkedin_title: "Profil LinkedIn (s'ouvre dans un nouvel onglet)" }
  };

  var LANG_NAMES = { es: "Español", en: "English", fr: "Français" };

  // Same keys the pages already used, so visitors keep their saved choices.
  var KEY_LANG = "lang";
  var KEY_THEME = "theme";

  var html = document.documentElement;
  var isPanel = html.dataset.nav === "home";

  // ---------- 4. Site root ----------
  // This file lives in <root>/assets/, so the root is one level up from its own URL:
  // links work from any folder depth, locally and on GitHub Pages (a sub-folder).
  var script = document.currentScript;
  var ROOT = new URL("../", script ? script.src : location.href);

  var here = location.pathname.indexOf(ROOT.pathname) === 0
    ? location.pathname.slice(ROOT.pathname.length)
    : "";

  // ---------- 5. Storage helpers ----------
  function load(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* not remembered, still works */ }
  }

  // ---------- 6. Language ----------
  var pageLangs = (html.dataset.langs || "en").split(",").map(function (s) { return s.trim(); });

  // Rule for the whole site: a saved choice is used if this page has it (the reports
  // have no French: a French visitor reads them in English, without losing the
  // choice); with no choice, the browser language; otherwise English.
  // A page not written in English (none today: every page lists "en" in data-langs)
  // falls back to the first language in its data-langs.
  var fallbackLang = pageLangs.indexOf("en") !== -1 ? "en" : pageLangs[0];

  function resolveLang() {
    var saved = load(KEY_LANG);
    if (saved) return pageLangs.indexOf(saved) !== -1 ? saved : fallbackLang;
    var browser = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < browser.length; i++) {
      var code = String(browser[i]).slice(0, 2).toLowerCase();
      if (pageLangs.indexOf(code) !== -1) return code;
    }
    return fallbackLang;
  }

  var currentLang = resolveLang();
  html.lang = currentLang;

  function ui(key) { return (UI[currentLang] && UI[currentLang][key]) || UI.en[key]; }
  function pick(dict) { return dict ? dict[currentLang] || dict.en : ""; }

  // ---------- 7. Current section ----------
  // On the panel it follows the #hash; on a report, the folder it lives in.
  var HASHES = {};
  PAGES.forEach(function (p) { if (p.href) HASHES[p.href] = p.id; });

  function currentId() {
    if (isPanel) return HASHES[location.hash] || "home";
    var found = "home";
    PAGES.some(function (p) {
      if (p.report && here.indexOf(p.report) === 0) { found = p.id; return true; }
      return false;
    });
    return found;
  }

  // ---------- 8. DOM helpers ----------
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (name) {
      if (name === "text") node.textContent = attrs[name];
      else node.setAttribute(name, attrs[name]);
    });
    (children || []).forEach(function (child) { if (child) node.appendChild(child); });
    return node;
  }

  function svg(paths, opts) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    if (!opts || !opts.raw) {
      s.setAttribute("fill", "none");
      s.setAttribute("stroke", "currentColor");
      s.setAttribute("stroke-width", "1.7");
      s.setAttribute("stroke-linecap", "round");
      s.setAttribute("stroke-linejoin", "round");
    }
    s.innerHTML = paths;
    return s;
  }

  function logo(path) {
    var s = svg('<path d="' + path + '"/>');
    s.setAttribute("fill", "currentColor");
    s.setAttribute("stroke", "none");
    return s;
  }

  // The pebble logo, drawn inline so it follows the site theme (black by day, white by
  // night) through --ds-ink1/--ds-ink2. Same shape as assets/brand/pebble.svg.
  var pebbleCount = 0;
  function pebble() {
    var id = "pebble-grad-" + (++pebbleCount);   // unique id per copy on the page
    return svg(
      '<defs><radialGradient id="' + id + '" cx="38%" cy="32%" r="75%">' +
      '<stop offset="0" style="stop-color:var(--ds-ink1)"/><stop offset="1" style="stop-color:var(--ds-ink2)"/>' +
      '</radialGradient></defs>' +
      '<ellipse cx="12.4" cy="21" rx="7" ry="1.6" style="fill:var(--ds-ink-shadow)"/>' +
      '<path d="M12.6 3.2c4.6.3 8.2 3.9 8 8.7-.2 4.9-3.9 8.6-8.8 8.5-4.7-.1-8.3-3.7-8.2-8.6.1-5 4-8.9 9-8.6z" fill="url(#' + id + ')"/>',
      { raw: true });
  }

  var ICONS = {
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>'
  };

  // GitHub and LinkedIn marks, used only to link to each service (Simple Icons, CC0).
  var LOGOS = {
    github: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
    linkedin: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
  };

  var textNodes = [];
  var attrNodes = [];
  var langButtons = [];
  var sectionLinks = [];

  function bindText(node, fn) { textNodes.push({ node: node, fn: fn }); return node; }
  function bindAttr(node, attr, fn) { attrNodes.push({ node: node, attr: attr, fn: fn }); return node; }

  // A round glass button: its name comes from aria-label/title.
  function round(tag, attrs, child, labelFn) {
    var node = el(tag, attrs, [child]);
    node.classList.add("ds-bubble", "site-nav__round");
    if (labelFn) {
      bindAttr(node, "aria-label", labelFn);
      bindAttr(node, "title", labelFn);
    }
    return node;
  }

  // ---------- 9. Building blocks ----------
  function sectionHref(page) { return new URL(page.href, ROOT).href; }

  function buildSectionLinks(stacked) {
    var list = el("ul", { "class": stacked ? "site-nav__list" : "site-nav__tabs ds-bubble" });
    PAGES.forEach(function (page) {
      if (page.menuOnly && !stacked) return;
      var link = el("a", { "class": stacked ? "site-nav__link" : "site-nav__tab", href: sectionHref(page), "data-section": page.id });
      var label = bindText(el("span"), function () { return pick(page.label); });
      link.appendChild(label);
      if (stacked) link.appendChild(el("span", { "class": "site-nav__mark", "aria-hidden": "true" }));
      if (page.title) bindAttr(link, "title", function () { return pick(page.title); });
      sectionLinks.push({ node: link, id: page.id, stacked: stacked });
      list.appendChild(el("li", {}, [link]));
    });
    return list;
  }

  // In the wide bar "The study in figures" counts as "Home" (its card is on the panel).
  function syncCurrent() {
    var id = currentId();
    sectionLinks.forEach(function (s) {
      var on = s.stacked ? s.id === id : s.id === (id === "figures" ? "home" : id);
      if (on) s.node.setAttribute("aria-current", "page");
      else s.node.removeAttribute("aria-current");
    });
  }

  function buildLangTabs() {
    var group = el("div", { "class": "site-nav__langs", role: "group" });
    bindAttr(group, "aria-label", function () { return ui("language"); });
    pageLangs.forEach(function (code) {
      var btn = el("button", {
        type: "button", "class": "site-nav__lang", lang: code, "data-lang": code,
        title: LANG_NAMES[code] || code
      }, [el("span", { "class": "site-nav__lang-code", text: code.toUpperCase() }),
          el("span", { text: LANG_NAMES[code] || code })]);
      btn.addEventListener("click", function () { setLang(code); setCard(langCard, false, null, true); });
      langButtons.push(btn);
      group.appendChild(btn);
    });
    return group;
  }

  // ---------- 10. Assemble the bar ----------
  var host = document.getElementById("site-nav");
  if (!host) {
    host = el("header", { id: "site-nav", "class": "site-nav" });
    document.body.insertBefore(host, document.body.firstChild);
  }
  host.classList.add("site-nav");

  var brand = el("a", { "class": "site-nav__brand", href: ROOT.href },
    [pebble(), bindText(el("span", { "class": "site-nav__brand-text" }), function () { return ui("brand"); })]);
  bindAttr(brand, "aria-label", function () { return ui("home"); });

  var mainNav = el("nav", { "class": "site-nav__links" }, [buildSectionLinks(false)]);
  bindAttr(mainNav, "aria-label", function () { return ui("nav"); });

  // Page-specific controls marked with data-nav-slot are moved (not copied) into the
  // bar, so their own scripts keep working (the reports' "Contents" button).
  var slot = el("div", { "class": "site-nav__slot" });
  Array.prototype.forEach.call(document.querySelectorAll("[data-nav-slot]"), function (node) {
    slot.appendChild(node);
  });

  var hasLangs = pageLangs.length > 1;

  // "About me": wide screens, a pill with an "AR" circle and the text (no person icon:
  // it reads as "sign in"); phones, the "AR" circle alone, named by aria-label.
  var aboutPill = el("button", { type: "button", "class": "ds-bubble site-nav__about-pill",
    "aria-expanded": "false", "aria-controls": "site-nav-about" },
    [el("span", { "class": "site-nav__initials", "aria-hidden": "true", text: ABOUT.initials }),
     bindText(el("span"), function () { return ui("about"); })]);
  var aboutRound = round("button", { type: "button", "class": "site-nav__about-round",
    "aria-expanded": "false", "aria-controls": "site-nav-about" },
    el("span", { "class": "site-nav__initials-text", "aria-hidden": "true", text: ABOUT.initials }),
    function () { return ui("about"); });

  var githubBtn = round("a", { "class": "site-nav__github", href: REPO_URL, target: "_blank", rel: "noopener" },
    logo(LOGOS.github), function () { return ui("github_title"); });

  // Language: a round button with the current code ("ES"); it opens the language card.
  var langBtn = null;
  if (hasLangs) {
    langBtn = round("button", { type: "button", "class": "site-nav__lang-btn",
      "aria-expanded": "false", "aria-controls": "site-nav-langs" },
      bindText(el("span", { "class": "site-nav__lang-code" }), function () { return currentLang.toUpperCase(); }));
    bindAttr(langBtn, "aria-label", function () { return ui("language") + ": " + (LANG_NAMES[currentLang] || currentLang); });
    bindAttr(langBtn, "title", function () { return ui("language"); });
  }

  // Day/night: moon by day (go dark), sun by night (go light).
  var themeBtn = round("button", { type: "button", "class": "site-nav__theme" }, svg(ICONS.moon), null);
  themeBtn.firstChild.classList.add("site-nav__moon");
  var sunIcon = svg(ICONS.sun);
  sunIcon.classList.add("site-nav__sun");
  themeBtn.appendChild(sunIcon);
  function themeLabel() { return html.dataset.theme === "dark" ? ui("theme_light") : ui("theme_dark"); }
  bindAttr(themeBtn, "aria-label", themeLabel);
  bindAttr(themeBtn, "title", themeLabel);

  var menuBtn = round("button", { type: "button", "class": "site-nav__menu-btn",
    "aria-expanded": "false", "aria-controls": "site-nav-panel" }, svg(ICONS.menu), function () { return ui("menu"); });
  var menuIcon = menuBtn.firstChild;
  var closeIcon = svg(ICONS.close);
  closeIcon.style.display = "none";
  menuBtn.appendChild(closeIcon);

  var end = el("div", { "class": "site-nav__end" },
    [slot, aboutPill, aboutRound, githubBtn, langBtn, themeBtn, menuBtn]);

  var langsCard = hasLangs ? el("div", { "class": "site-nav__card site-nav__langs-card", id: "site-nav-langs", hidden: "" }, [buildLangTabs()]) : null;

  // Phone menu: the five sections.
  var panelNav = el("nav", {}, [buildSectionLinks(true)]);
  bindAttr(panelNav, "aria-label", function () { return ui("nav"); });
  var panel = el("div", { "class": "site-nav__card site-nav__panel", id: "site-nav-panel", hidden: "" }, [panelNav]);

  // "About me" card: a non-modal dialog; the name is its label and takes the focus.
  var aboutName = el("p", { "class": "site-nav__about-name", id: "site-nav-about-name", tabindex: "-1", text: ABOUT.name });
  var aboutBio = bindText(el("p", { "class": "site-nav__about-bio" }), function () { return pick(ABOUT.bio); });
  var aboutLink = el("a", { "class": "site-nav__about-link", href: ABOUT.linkedin, target: "_blank", rel: "noopener" },
    [logo(LOGOS.linkedin), el("span", { text: "LinkedIn" })]);
  bindAttr(aboutLink, "title", function () { return ui("linkedin_title"); });
  bindAttr(aboutLink, "aria-label", function () { return ui("linkedin_title"); });
  var aboutClose = round("button", { type: "button", "class": "site-nav__about-close" }, svg(ICONS.close), function () { return ui("close"); });

  var about = el("div", {
    "class": "site-nav__card site-nav__about", id: "site-nav-about", role: "dialog",
    "aria-labelledby": "site-nav-about-name", hidden: ""
  }, [aboutClose, aboutName, aboutBio, aboutLink]);

  var bar = el("div", { "class": "site-nav__bar" }, [brand, mainNav, end, panel, about, langsCard]);
  host.appendChild(bar);

  // ---------- 11. Texts ----------
  function renderTexts() {
    textNodes.forEach(function (b) { b.node.textContent = b.fn(); });
    attrNodes.forEach(function (b) { b.node.setAttribute(b.attr, b.fn()); });
    langButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.lang === currentLang ? "true" : "false");
    });
    aboutBio.setAttribute("lang", ABOUT.bio[currentLang] ? currentLang : "en");
  }

  function emit(name, detail) {
    document.dispatchEvent(new CustomEvent(name, { detail: detail }));
  }

  function setLang(lang) {
    if (pageLangs.indexOf(lang) === -1) return;
    save(KEY_LANG, lang);
    if (lang === currentLang) return;
    currentLang = lang;
    html.lang = lang;
    renderTexts();
    emit("sitenav:langchange", { lang: lang });
  }

  // ---------- 12. Theme ----------
  function syncThemeButton() {
    themeBtn.setAttribute("aria-pressed", html.dataset.theme === "dark" ? "true" : "false");
    var label = themeLabel();
    themeBtn.setAttribute("aria-label", label);
    themeBtn.setAttribute("title", label);
  }

  function setTheme(theme) {
    html.dataset.theme = theme;
    save(KEY_THEME, theme);
    syncThemeButton();
    emit("sitenav:themechange", { theme: theme });
  }

  themeBtn.addEventListener("click", function () {
    setTheme(html.dataset.theme === "dark" ? "light" : "dark");
  });

  // ---------- 13. The panel's sections are states of one page ----------
  // On the panel, "Home" and the logo go back to the start without reloading: the
  // address loses its #hash through history.pushState (so Back returns to the section)
  // and a hashchange is sent so the page updates. The other links only change the
  // hash, which the browser handles by itself.
  function goHome() {
    if (!location.hash) return;
    history.pushState(null, "", location.pathname + location.search);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  if (isPanel) {
    bar.addEventListener("click", function (event) {
      var a = event.target.closest("a");
      if (!a || a.target === "_blank") return;
      if (a === brand || a.dataset.section === "home") {
        event.preventDefault();
        setCard(menuCard, false);
        goHome();
      }
    });
    window.addEventListener("hashchange", syncCurrent);
  }

  // ---------- 14. Floating cards: menu, "About me", languages ----------
  // One open at a time; closing returns the focus to the control that opened it.
  var cards = [];

  function makeCard(card, triggers, focusTarget) {
    var entry = { card: card, triggers: triggers, focus: focusTarget, back: null };
    cards.push(entry);
    return entry;
  }

  function setCard(entry, open, backTo, returnFocus) {
    if (!entry || open === !entry.card.hidden) return;
    if (open) cards.forEach(function (c) { if (c !== entry) setCard(c, false); });
    entry.card.hidden = !open;
    entry.triggers.forEach(function (t) { t.setAttribute("aria-expanded", open ? "true" : "false"); });
    if (entry === menuCard) {
      menuIcon.style.display = open ? "none" : "";
      closeIcon.style.display = open ? "" : "none";
    }
    if (open) {
      entry.back = backTo || entry.triggers[0];
      var target = typeof entry.focus === "function" ? entry.focus() : entry.focus;
      if (target) target.focus();
    } else if (returnFocus && entry.back) {
      entry.back.focus();
    }
  }

  var menuCard = makeCard(panel, [menuBtn], function () {
    return panel.querySelector('[aria-current="page"]') || panel.querySelector("a");
  });
  var aboutCard = makeCard(about, [aboutPill, aboutRound], aboutName);
  var langCard = langsCard ? makeCard(langsCard, [langBtn], function () {
    return langsCard.querySelector('[aria-pressed="true"]');
  }) : null;

  menuBtn.addEventListener("click", function () { setCard(menuCard, panel.hidden); });
  aboutPill.addEventListener("click", function () { setCard(aboutCard, about.hidden, aboutPill, true); });
  aboutRound.addEventListener("click", function () { setCard(aboutCard, about.hidden, aboutRound, true); });
  if (langBtn) langBtn.addEventListener("click", function () { setCard(langCard, langsCard.hidden, langBtn, true); });
  aboutClose.addEventListener("click", function () { setCard(aboutCard, false, null, true); });

  panel.addEventListener("click", function (event) {
    if (event.target.closest("a")) setCard(menuCard, false);
  });

  // A tap outside a card (and its buttons) closes it. pointerdown, not click, so it
  // also works over charts that swallow clicks.
  document.addEventListener("pointerdown", function (event) {
    cards.forEach(function (c) {
      if (c.card.hidden || c.card.contains(event.target)) return;
      if (c.triggers.some(function (t) { return t.contains(event.target); })) return;
      setCard(c, false);
    });
  });

  // Escape closes an open card. Only then does it stop there: with no card open, the
  // panel uses Escape to go back to the start.
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    var open = cards.filter(function (c) { return !c.card.hidden; });
    if (!open.length) return;
    event.stopImmediatePropagation();
    open.forEach(function (c) { setCard(c, false, null, true); });
  }, true);

  [aboutCard, langCard].forEach(function (c) {
    if (!c) return;
    c.card.addEventListener("focusout", function (event) {
      var next = event.relatedTarget;
      if (!c.card.hidden && next && !c.card.contains(next) && c.triggers.indexOf(next) === -1) setCard(c, false);
    });
  });

  // Wide bar or phone bar: the same rule as the page (scale.js, which sets html.site-wide
  // for nav.css); 1024px if a page does not load scale.js.
  var wide = window.SiteScale ? window.SiteScale.mq : window.matchMedia("(min-width: 1024px)");
  if (wide.addEventListener) {
    wide.addEventListener("change", function (event) { if (event.matches) setCard(menuCard, false); });
  }

  // ---------- 15. The reports: a floating pill once the page scrolls ----------
  // At the top the bar is a row on the page, as on the panel. After 80px it shrinks
  // into a smaller pill of glass, centred, so it stays readable over the text.
  // Passive listener + requestAnimationFrame: never slows scrolling down.
  var ticking = false;
  function syncScrolled() {
    html.classList.toggle("is-scrolled", !isPanel && window.scrollY > 80);
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(syncScrolled);
  }, { passive: true });
  syncScrolled();   // a page opened at an #anchor starts scrolled

  // ---------- 16. Ready-made translation for simple pages ----------
  // The page's own language lives in the HTML (data-i18n="key" for inner HTML,
  // data-i18n-attr="attribute:key;attribute:key" for attributes); the other languages
  // come in dict ({ en: {...}, fr: {...} }).
  function translatePage(dict) {
    var original = {};
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      original[node.dataset.i18n] = node.innerHTML;
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (node) {
      node.dataset.i18nAttr.split(";").forEach(function (pair) {
        var parts = pair.split(":");
        original[parts[1]] = node.getAttribute(parts[0]);
      });
    });

    function apply(lang) {
      var d = dict[lang] || {};
      function text(key) { return d[key] !== undefined ? d[key] : original[key]; }
      document.querySelectorAll("[data-i18n]").forEach(function (node) {
        node.innerHTML = text(node.dataset.i18n);
      });
      document.querySelectorAll("[data-i18n-attr]").forEach(function (node) {
        node.dataset.i18nAttr.split(";").forEach(function (pair) {
          var parts = pair.split(":");
          node.setAttribute(parts[0], text(parts[1]));
        });
      });
    }

    apply(currentLang);
    document.addEventListener("sitenav:langchange", function (event) { apply(event.detail.lang); });
  }

  // ---------- 17. Start ----------
  renderTexts();
  syncThemeButton();
  syncCurrent();

  window.SiteNav = {
    get lang() { return currentLang; },
    langs: pageLangs.slice(),
    pages: PAGES,
    setLang: setLang,
    setTheme: setTheme,
    translatePage: translatePage,
    goHome: goHome
  };
})();
