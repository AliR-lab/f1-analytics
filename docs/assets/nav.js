/* =====================================================================
   nav.js: the shared navigation of Still Point Lab.

   How a page uses it:
     <html data-langs="en,es,fr">            languages that page is written in
     (optional) data-nav="home" on <html>    home page: on wide screens the items sit
                                             on the page (no pill behind them) and
                                             there is no small theme button (the home
                                             page has its own big day/night switch)
     <header id="site-nav" class="site-nav"></header>   first thing in <body>
     ...page content...
     <script src="assets/nav.js"></script>   (or ../assets/nav.js) after the
                                             content, BEFORE the page's own scripts

   The bar is fixed on every page and every screen size.

   What it gives back to the page:
   - window.SiteNav.lang (current language) and window.SiteNav.langs;
   - a "sitenav:langchange" event on document when the visitor picks a language;
   - a "sitenav:themechange" event on document when light/dark mode changes;
   - window.SiteNav.setTheme(theme) (used by the home page's big switch);
   - window.SiteNav.translatePage(dict): ready-made translation for simple pages.
   ===================================================================== */
(function () {
  "use strict";

  // ---------- 1. Site map: THE list to edit when a section is added ----------
  // href is relative to the site root (the docs/ folder); "" is the home page.
  var PAGES = [
    { href: "", label: { en: "Home", es: "Inicio", fr: "Accueil", it: "Home" } },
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
      href: "case-2/",
      label: { en: "Case 2", es: "Caso 2", fr: "Cas 2", it: "Caso 2" },
      title: {
        en: "Who is the best driver once you take the car out of the equation?",
        es: "¿Quién es el mejor piloto si quitamos el efecto del coche?",
        fr: "Qui est le meilleur pilote une fois l'effet de la voiture retiré ?",
        it: "Chi è il pilota migliore se togliamo l'effetto della macchina?"
      }
    },
    {
      // Driver profiles. Temporarily points to Case 2; change href when it has its page.
      href: "case-2/",
      label: { en: "Head to head", es: "Cara a cara", fr: "Face-à-face", it: "Testa a testa" },
      title: {
        en: "One profile per driver: their duels with each teammate",
        es: "Una ficha por piloto: sus duelos con cada compañero",
        fr: "Une fiche par pilote : ses duels avec chaque coéquipier",
        it: "Una scheda per pilota: i suoi duelli con ogni compagno"
      }
    }
  ];

  // The next case, shown as a small link in the mobile menu (and in the home footer).
  var NEXT = {
    href: "https://github.com/AliR-lab/f1-analytics#cases",
    label: {
      en: "Coming soon · Case 3", es: "Próximamente · Caso 3",
      fr: "Bientôt · Cas 3", it: "Prossimamente · Caso 3"
    }
  };

  var REPO_URL = "https://github.com/AliR-lab/f1-analytics";

  // ---------- 2. "About me" card ----------
  // Only public, professional information: no phone, no e-mail, no photo.
  var ABOUT = {
    name: "Alicia Reig Santamaría",
    linkedin: "https://www.linkedin.com/in/aliciareigsantamaria",
    bio: {
      en: "I've always been curious about what lies behind a decision, from a person's to a company's. Good ones rest on data, and data tells stories, if you know what to ask it.",
      es: "Siempre me ha interesado lo que hay detrás de una decisión, desde la de una persona hasta la de una empresa. Las buenas se apoyan en datos, y los datos cuentan historias, si sabes qué preguntarles.",
      fr: "Ce qui se cache derrière une décision m'a toujours intéressée, de celle d'une personne à celle d'une entreprise. Les bonnes s'appuient sur les données, et les données racontent des histoires, si l'on sait quoi leur demander."
    }
  };

  // ---------- 3. Texts of the bar itself ----------
  var UI = {
    en: { brand: "still point lab", home: "Still Point Lab: home", nav: "Sections", menu: "Menu",
          language: "Language", theme: "Dark mode", about: "About me", close: "Close",
          github: "GitHub", github_title: "Source code on GitHub (opens in a new tab)",
          linkedin_title: "LinkedIn profile (opens in a new tab)" },
    es: { brand: "still point lab", home: "Still Point Lab: inicio", nav: "Secciones", menu: "Menú",
          language: "Idioma", theme: "Modo oscuro", about: "Sobre mí", close: "Cerrar",
          github: "GitHub", github_title: "Código fuente en GitHub (se abre en otra pestaña)",
          linkedin_title: "Perfil de LinkedIn (se abre en otra pestaña)" },
    fr: { brand: "still point lab", home: "Still Point Lab : accueil", nav: "Sections", menu: "Menu",
          language: "Langue", theme: "Mode sombre", about: "À propos", close: "Fermer",
          github: "GitHub", github_title: "Code source sur GitHub (s'ouvre dans un nouvel onglet)",
          linkedin_title: "Profil LinkedIn (s'ouvre dans un nouvel onglet)" },
    it: { brand: "still point lab", home: "Still Point Lab: home", nav: "Sezioni", menu: "Menu",
          language: "Lingua", theme: "Modalità scura", about: "Chi sono", close: "Chiudi",
          github: "GitHub", github_title: "Codice sorgente su GitHub (si apre in una nuova scheda)",
          linkedin_title: "Profilo LinkedIn (si apre in una nuova scheda)" }
  };

  var LANG_NAMES = { en: "English", es: "Español", fr: "Français", it: "Italiano" };

  // Same keys the Case 1 pages already used, so visitors keep their saved choices.
  var KEY_LANG = "lang";
  var KEY_THEME = "theme";

  var html = document.documentElement;
  var isHome = html.dataset.nav === "home";

  // ---------- 4. Site root ----------
  // This file lives in <root>/assets/, so the root is one level up from its own URL:
  // links work from any folder depth, locally and on GitHub Pages.
  var script = document.currentScript;
  var ROOT = new URL("../", script ? script.src : location.href);

  var here = location.pathname.indexOf(ROOT.pathname) === 0
    ? location.pathname.slice(ROOT.pathname.length)
    : "";

  // Current section: "Home" only on the home page; otherwise the FIRST page whose
  // folder contains this one ("Head to head" shares Case 2's folder for now).
  var currentIndex = -1;
  if (here === "" || here === "index.html") {
    currentIndex = 0;
  } else {
    PAGES.some(function (page, i) {
      if (page.href && here.indexOf(page.href) === 0) { currentIndex = i; return true; }
      return false;
    });
  }

  // ---------- 5. Storage helpers ----------
  function load(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* not remembered, still works */ }
  }

  // ---------- 6. Language ----------
  var pageLangs = (html.dataset.langs || "en").split(",").map(function (s) { return s.trim(); });

  // Rule for the whole site: a saved choice is used if this page has it; otherwise
  // English, without overwriting the choice; with no choice, the browser language.
  function resolveLang() {
    var saved = load(KEY_LANG);
    if (saved) return pageLangs.indexOf(saved) !== -1 ? saved : "en";
    var browser = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < browser.length; i++) {
      var code = String(browser[i]).slice(0, 2).toLowerCase();
      if (pageLangs.indexOf(code) !== -1) return code;
    }
    return "en";
  }

  var currentLang = resolveLang();
  html.lang = currentLang;

  function ui(key) { return (UI[currentLang] && UI[currentLang][key]) || UI.en[key]; }
  function pick(dict) { return dict ? dict[currentLang] || dict.en : ""; }

  // ---------- 7. DOM helpers ----------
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
      s.setAttribute("stroke-width", "1.6");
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
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
    next: '<path d="M7 17L17 7M9 7h8v8"/>'
  };

  // GitHub and LinkedIn marks, used only to link to each service (Simple Icons, CC0).
  var LOGOS = {
    github: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
    linkedin: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
  };

  var textNodes = [];
  var attrNodes = [];
  var langButtons = [];

  function bindText(node, fn) { textNodes.push({ node: node, fn: fn }); return node; }
  function bindAttr(node, attr, fn) { attrNodes.push({ node: node, attr: attr, fn: fn }); return node; }

  // A round glass button with an icon only: its name comes from aria-label/title.
  function round(tag, attrs, iconNode, labelFn) {
    var node = el(tag, attrs, [iconNode]);
    node.classList.add("ds-bubble", "ds-round");
    if (labelFn) {
      bindAttr(node, "aria-label", labelFn);
      bindAttr(node, "title", labelFn);
    }
    return node;
  }

  // ---------- 8. Building blocks ----------
  function buildSectionLinks(stacked) {
    var list = el("ul", { "class": stacked ? "site-nav__list" : "ds-tabs ds-bubble site-nav__tabs" });
    PAGES.forEach(function (page, i) {
      var link = el("a", { "class": stacked ? "site-nav__link" : "ds-tab", href: new URL(page.href, ROOT).href });
      bindText(link, function () { return pick(page.label); });
      if (page.title) bindAttr(link, "title", function () { return pick(page.title); });
      if (i === currentIndex) link.setAttribute("aria-current", "page");
      list.appendChild(el("li", {}, [link]));
    });
    return list;
  }

  function buildLangTabs() {
    var group = el("div", { "class": "ds-tabs site-nav__langs", role: "group" });
    bindAttr(group, "aria-label", function () { return ui("language"); });
    pageLangs.forEach(function (code) {
      var btn = el("button", {
        type: "button", "class": "ds-tab", lang: code, "data-lang": code,
        title: LANG_NAMES[code] || code, "aria-label": LANG_NAMES[code] || code,
        text: code.toUpperCase()
      });
      btn.addEventListener("click", function () { setLang(code); });
      langButtons.push(btn);
      group.appendChild(btn);
    });
    return group;
  }

  // ---------- 9. Assemble the bar ----------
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
  // bar, so their own scripts keep working.
  var slot = el("div", { "class": "site-nav__slot" });
  Array.prototype.forEach.call(document.querySelectorAll("[data-nav-slot]"), function (node) {
    slot.appendChild(node);
  });

  var hasLangs = pageLangs.length > 1;

  // "About me": a long pill with icon and text on wide screens, an icon bubble on phones.
  var aboutPill = el("button", { type: "button", "class": "ds-bubble site-nav__about-pill",
    "aria-expanded": "false", "aria-controls": "site-nav-about" },
    [svg(ICONS.person), bindText(el("span"), function () { return ui("about"); })]);
  var aboutBubble = round("button", { type: "button", "class": "site-nav__about-btn",
    "aria-expanded": "false", "aria-controls": "site-nav-about" }, svg(ICONS.person), function () { return ui("about"); });

  var githubBtn = round("a", { "class": "site-nav__github", href: REPO_URL, target: "_blank", rel: "noopener" },
    logo(LOGOS.github), function () { return ui("github_title"); });

  // Language: a bubble showing the current code ("ES"); it opens the language card.
  var langBtn = null, langCode = null;
  if (hasLangs) {
    langCode = el("span", { "class": "site-nav__lang-code" });
    langBtn = el("button", { type: "button", "class": "ds-bubble ds-round site-nav__lang-btn",
      "aria-expanded": "false", "aria-controls": "site-nav-langs" }, [langCode]);
    bindText(langCode, function () { return currentLang.toUpperCase(); });
    bindAttr(langBtn, "aria-label", function () { return ui("language") + ": " + (LANG_NAMES[currentLang] || currentLang); });
    bindAttr(langBtn, "title", function () { return ui("language"); });
  }

  // Small theme button: only on the case pages (the home page has its big switch).
  var themeBtn = null;
  if (!isHome) {
    themeBtn = round("button", { type: "button", "class": "site-nav__theme" }, svg(ICONS.moon), function () { return ui("theme"); });
    themeBtn.firstChild.classList.add("site-nav__moon");
    var sunIcon = svg(ICONS.sun);
    sunIcon.classList.add("site-nav__sun");
    themeBtn.appendChild(sunIcon);
  }

  var menuBtn = round("button", { type: "button", "class": "site-nav__menu-btn",
    "aria-expanded": "false", "aria-controls": "site-nav-panel" }, svg(ICONS.menu), function () { return ui("menu"); });
  var menuIcon = menuBtn.firstChild;
  var closeIcon = svg(ICONS.close);
  closeIcon.style.display = "none";
  menuBtn.appendChild(closeIcon);

  var end = el("div", { "class": "site-nav__end" },
    [slot, aboutPill, githubBtn, langBtn, themeBtn, aboutBubble, menuBtn]);

  var langsCard = hasLangs ? el("div", { "class": "site-nav__card site-nav__langs-card", id: "site-nav-langs", hidden: "" }, [buildLangTabs()]) : null;

  // Mobile menu: Home, the cases, GitHub, languages and the next case.
  var panelGithub = el("a", { "class": "site-nav__link", href: REPO_URL, target: "_blank", rel: "noopener" },
    [logo(LOGOS.github), bindText(el("span"), function () { return ui("github"); })]);
  bindAttr(panelGithub, "title", function () { return ui("github_title"); });

  var nextLink = el("a", { "class": "site-nav__link site-nav__next", href: NEXT.href, target: "_blank", rel: "noopener" },
    [svg(ICONS.next), bindText(el("span"), function () { return pick(NEXT.label); })]);

  var panelNav = el("nav", {}, [buildSectionLinks(true)]);
  bindAttr(panelNav, "aria-label", function () { return ui("nav"); });
  var panelExtras = el("ul", { "class": "site-nav__list" }, [el("li", {}, [panelGithub])]);
  var panelNext = el("ul", { "class": "site-nav__list" }, [el("li", {}, [nextLink])]);

  var panel = el("div", { "class": "site-nav__card site-nav__panel", id: "site-nav-panel", hidden: "" },
    [panelNav, panelExtras, hasLangs ? buildLangTabs() : null, panelNext]);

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

  // ---------- 10. Texts ----------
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

  // ---------- 11. Theme ----------
  function syncThemeButton() {
    if (themeBtn) themeBtn.setAttribute("aria-pressed", html.dataset.theme === "dark" ? "true" : "false");
  }

  function setTheme(theme) {
    html.dataset.theme = theme;
    save(KEY_THEME, theme);
    syncThemeButton();
    emit("sitenav:themechange", { theme: theme });
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      setTheme(html.dataset.theme === "dark" ? "light" : "dark");
    });
  }

  // ---------- 12. Floating cards: menu, "About me", languages ----------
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
    return panel.querySelector('[aria-current="page"]') || panel.querySelector("a, button");
  });
  var aboutCard = makeCard(about, [aboutPill, aboutBubble], aboutName);
  var langCard = langsCard ? makeCard(langsCard, [langBtn], function () {
    return langsCard.querySelector('[aria-pressed="true"]');
  }) : null;

  menuBtn.addEventListener("click", function () { setCard(menuCard, panel.hidden); });
  aboutPill.addEventListener("click", function () { setCard(aboutCard, about.hidden, aboutPill, true); });
  aboutBubble.addEventListener("click", function () { setCard(aboutCard, about.hidden, aboutBubble, true); });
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

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    cards.forEach(function (c) { if (!c.card.hidden) setCard(c, false, null, true); });
  });

  [aboutCard, langCard].forEach(function (c) {
    if (!c) return;
    c.card.addEventListener("focusout", function (event) {
      var next = event.relatedTarget;
      if (!c.card.hidden && next && !c.card.contains(next) && c.triggers.indexOf(next) === -1) setCard(c, false);
    });
  });

  var wide = window.matchMedia("(min-width: 960px)");   // same breakpoint as nav.css
  if (wide.addEventListener) {
    wide.addEventListener("change", function (event) { if (event.matches) setCard(menuCard, false); });
  }

  // ---------- 13. Bar background once the page scrolls (home page, wide screens) ----------
  // At rest the home bar has no background, like the mockup. When content scrolls
  // under it, a glass band appears so the brand and tabs stay readable.
  // Passive listener + requestAnimationFrame: never slows scrolling down.
  if (isHome) {
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        html.classList.toggle("is-scrolled", window.scrollY > 4);
        ticking = false;
      });
    }, { passive: true });
  }

  // ---------- 14. Ready-made translation for simple pages ----------
  // English lives in the HTML (data-i18n="key" for inner HTML, data-i18n-attr=
  // "attribute:key;attribute:key" for attributes); other languages come in dict.
  function translatePage(dict) {
    var english = {};
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      english[node.dataset.i18n] = node.innerHTML;
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(function (node) {
      node.dataset.i18nAttr.split(";").forEach(function (pair) {
        var parts = pair.split(":");
        english[parts[1]] = node.getAttribute(parts[0]);
      });
    });

    function apply(lang) {
      var d = dict[lang] || {};
      function text(key) { return d[key] !== undefined ? d[key] : english[key]; }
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

  // ---------- 15. Start ----------
  renderTexts();
  syncThemeButton();

  window.SiteNav = {
    get lang() { return currentLang; },
    langs: pageLangs.slice(),
    pages: PAGES,
    next: NEXT,
    setLang: setLang,
    setTheme: setTheme,
    translatePage: translatePage
  };
})();
