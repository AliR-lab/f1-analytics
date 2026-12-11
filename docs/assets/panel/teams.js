/* =====================================================================
   panel/teams.js: the Teams section of the panel (#escuderias).

   Built from the files notebooks/01_dominant_teams.ipynb will export to
   docs/teams/data/. Until a file exists, every block that needs it says "Data not
   exported yet" (Panel.pending): no number is ever written here by hand. The team
   descriptions and the era names are words, not data: they live in the page's
   dictionaries (window.TEAMS_TEXT in index.html), in es/en/fr, with no figures.

   Four blocks: the key figures (kpis.json), the chart of races won per season with
   its moving-average window and team chips (win_share.json, peaks.json, eras.json),
   and three peak cards with "See all" (peaks.json). The header shows the years and
   two counts (key_figures.json).

   ---------------------------------------------------------------------
   THE FILES THIS SCRIPT EXPECTS (docs/teams/data/). Percentages are numbers from 0 to
   100 rounded to one decimal (86.3, not 0.863 or "86,3 %"); years are integers; ids
   are F1DB ids (constructorId, engineManufacturerId). "Dominant" means a moving
   average of at least threshold_pct (>= 40) in some season, with the 3-year window.

   1. key_figures.json: one object.
        first_year       int    first season (1950)
        last_year        int    last season (2026)
        seasons          int    number of seasons
        races            int    races counted: one winner each, without the
                                Indianapolis 500
        teams_with_wins  int    constructors with at least one win
        engines_with_wins int   engine manufacturers with at least one win
        threshold_pct    number the dominance threshold (40)
        windows          int[]  the moving-average windows, in order ([1, 3, 5, 10])
      Example: {"first_year": 1950, "last_year": 2026, "seasons": 77, "races": 1150,
                "teams_with_wins": 34, "engines_with_wins": 22, "threshold_pct": 40,
                "windows": [1, 3, 5, 10]}

   2. win_share.json: a list of rows (DataFrame.to_json(orient="records")), one per
      dominant team, window and season, every season from first_year to last_year
      (0 when the team won nothing), every window in key_figures.windows. The window
      is centred, as in the notebook: rolling(window, center=True, min_periods=1).
        team     str    constructorId
        window   int    1, 3, 5 or 10
        year     int    season
        win_pct  number % of that season's races won (smoothed over the window)
      Example row: {"team": "mercedes", "window": 3, "year": 2015, "win_pct": 86.3}

   3. peaks.json: one object with three lists of rows.
        teams      one row per dominant team AND per window (1, 3, 5 and 10)
        engines    one row per dominant engine manufacturer, window 3 only
        factories  one row per dominant factory, window 3 only
      Every row:
        id             str    F1DB id (for a factory: the id of its first name)
        name           str    display name ("Red Bull"; a factory: "Tyrrell → Mercedes")
        window         int    1, 3, 5 or 10 (engines and factories: always 3)
        peak_year      int    season of the highest moving average
        peak_pct       number that highest moving average
        seasons_above  int    seasons with a moving average >= threshold_pct
      Example row: {"id": "mercedes", "name": "Mercedes", "window": 3,
                    "peak_year": 2015, "peak_pct": 86.3, "seasons_above": 8}

   4. eras.json: a list of rows, in time order. The era's name is a word, so it is
      not here: it comes from the page's dictionary by id. Known ids: "pioneers",
      "garagistes", "no-leader", "mclaren-williams", "schumacher-ferrari",
      "red-bull-mercedes" (a new id needs its names in TEAMS_TEXT).
        id     str    era id
        from   int    first season
        to     int    last season
        teams  str[]  constructorIds that led it, in order ([] = no clear leader)
      Example row: {"id": "pioneers", "from": 1950, "to": 1958,
                    "teams": ["alfa-romeo", "ferrari", "mercedes"]}

   5. kpis.json: one object; every KPI carries its window.
        threshold_pct  number  40
        team_record    {id, name, pct, year, window}   highest team peak
        engine_record  {id, name, pct, year, window}   highest engine peak
        dominant_teams {count, window}                 teams that reached the threshold
        most_constant  {id, name, seasons, window}     most seasons >= threshold_pct,
                                                       with the 3-year window
      Example: {"threshold_pct": 40,
                "team_record": {"id": "mercedes", "name": "Mercedes", "pct": 86.3,
                                "year": 2015, "window": 3},
                "engine_record": {"id": "ford", "name": "Ford", "pct": 87.8,
                                  "year": 1973, "window": 3},
                "dominant_teams": {"count": 10, "window": 3},
                "most_constant": {"id": "ferrari", "name": "Ferrari", "seasons": 12,
                                  "window": 3}}
   ===================================================================== */
(function () {
  "use strict";

  var P = window.Panel;
  var body = document.getElementById("teams-body");
  if (!P || !body) return;
  var fmt = P.fmt;
  var BASE = "teams/data/";

  // The notebook's main window: 3 years (notebook 01, cell 27, id 5680cf96,
  // rolling(window=3, center=True, min_periods=1)). The chart opens on it, and the
  // peak cards and the KPIs use it.
  var DEFAULT_WINDOW = 3;

  // ---------- 1. Texts ----------
  // Glossary (es → en → fr): escudería = team = écurie; motor = engine = moteur;
  // fábrica = factory = usine; media móvil = moving average = moyenne mobile;
  // umbral de dominio = dominance threshold = seuil de domination.
  var STR = {
    es: {
      years: function (w) { return w === 1 ? "1 año" : w + " años"; },
      avg: function (w) { return w === 1 ? "temporada a temporada" : "media de " + w + " años"; },
      winLong: function (w) { return w === 1 ? "sin suavizar, temporada a temporada" : "media móvil de " + w + " años"; },
      kTeam: "RÉCORD DE UNA ESCUDERÍA",
      kTeamText: function (k, a) { return "de las carreras las ganó " + k.name + " en torno a " + k.year + " (" + a + ")"; },
      kEngine: "RÉCORD DE UN MOTOR",
      kEngineText: function (k, a) { return "de las carreras se ganaron con motor " + k.name + " en torno a " + k.year + " (" + a + ")"; },
      kDominant: "ESCUDERÍAS DOMINANTES",
      kDominantText: function (t, a) { return "llegaron a ganar el " + t + " de las carreras o más en alguna época (" + a + ")"; },
      kConstant: "LA MÁS CONSTANTE",
      kConstantText: function (k, t, a) { return "temporadas de " + k.name + " con el " + t + " de victorias o más, más que ninguna (" + a + ")"; },
      chartTitle: "Porcentaje de carreras ganadas por cada escudería",
      chartLead: function (n, t) { return "Las " + n + " que llegaron al " + t + ": a partir de ahí hablamos de dominio, ganar casi una de cada dos carreras."; },
      smoothing: "Media móvil",
      pickTeam: "Elige una escudería",
      threshold: function (t) { return t + ": umbral de dominio"; },
      thresholdShort: function (t) { return t + ": dominio"; },
      seasonsAbove: function (n, t) { return (n === 0 ? "ninguna temporada" : n === 1 ? "1 temporada" : n + " temporadas") + " en el " + t + " o más"; },
      info: function (name, p, y) { return name + ": pico del " + p + " en " + y; },
      chartAria: function (name, w, p, y) { return "Porcentaje de carreras ganadas por año, " + w + ". Destacada: " + name + ", con su pico del " + p + " en " + y + "."; },
      eras: "Eras",
      peaks: {
        teams: ["Escuderías", "Su mejor momento", "El mejor momento de cada escudería: su pico de carreras ganadas."],
        engines: ["Motores", "Un motor suma las victorias de todos sus equipos", "El mismo cálculo por fabricante de motor: un motor gana con todos los equipos que lo montan."],
        factories: ["Fábricas", "Una sede cuenta una vez aunque cambie de nombre", "Por sede: un mismo equipo que cambió de nombre cuenta como uno (por ejemplo, Tyrrell, BAR, Honda, Brawn y Mercedes)."]
      },
      rowsNote: "Cada fila muestra su mejor momento y el año en que lo alcanzó.",
      seeAll: function (n) { return "Ver todas (" + n + ")"; },
      sheetEyebrow: "PICOS DE DOMINIO",
      sheetTitle: function (t) { return t + ": todas"; },
      close: "Cerrar",
      races: function (n) { return n + " carreras"; },
      winners: function (n) { return n + " escuderías ganadoras"; }
    },
    en: {
      years: function (w) { return w === 1 ? "1 year" : w + " years"; },
      avg: function (w) { return w === 1 ? "season by season" : w + "-year average"; },
      winLong: function (w) { return w === 1 ? "unsmoothed, season by season" : w + "-year moving average"; },
      kTeam: "TEAM RECORD",
      kTeamText: function (k, a) { return "of the races won by " + k.name + " around " + k.year + " (" + a + ")"; },
      kEngine: "ENGINE RECORD",
      kEngineText: function (k, a) { return "of the races won with a " + k.name + " engine around " + k.year + " (" + a + ")"; },
      kDominant: "DOMINANT TEAMS",
      kDominantText: function (t, a) { return "won " + t + " of the races or more at some point (" + a + ")"; },
      kConstant: "THE MOST CONSISTENT",
      kConstantText: function (k, t, a) { return "seasons of " + k.name + " winning " + t + " or more, more than any other team (" + a + ")"; },
      chartTitle: "Share of races won by each team",
      chartLead: function (n, t) { return "The " + n + " that reached " + t + ": from there on we speak of dominance, winning almost one race in two."; },
      smoothing: "Moving average",
      pickTeam: "Choose a team",
      threshold: function (t) { return t + ": dominance threshold"; },
      thresholdShort: function (t) { return t + ": dominance"; },
      seasonsAbove: function (n, t) { return (n === 0 ? "no season" : n === 1 ? "1 season" : n + " seasons") + " at " + t + " or more"; },
      info: function (name, p, y) { return name + ": peak of " + p + " in " + y; },
      chartAria: function (name, w, p, y) { return "Share of races won per season, " + w + ". Highlighted: " + name + ", with its peak of " + p + " in " + y + "."; },
      eras: "Eras",
      peaks: {
        teams: ["Teams", "Their best spell", "Each team's best spell: its peak share of races won."],
        engines: ["Engines", "An engine adds up the wins of every team using it", "The same calculation by engine manufacturer: an engine wins with every team that uses it."],
        factories: ["Factories", "A factory counts once, even if its name changed", "By factory: a team that changed its name counts as one (for example, Tyrrell, BAR, Honda, Brawn and Mercedes)."]
      },
      rowsNote: "Each row shows its best spell and the season it was reached.",
      seeAll: function (n) { return "See all (" + n + ")"; },
      sheetEyebrow: "PEAKS OF DOMINANCE",
      sheetTitle: function (t) { return t + ": all"; },
      close: "Close",
      races: function (n) { return n + " races"; },
      winners: function (n) { return n + " winning teams"; }
    },
    fr: {
      years: function (w) { return w === 1 ? "1 an" : w + " ans"; },
      avg: function (w) { return w === 1 ? "saison par saison" : "moyenne sur " + w + " ans"; },
      winLong: function (w) { return w === 1 ? "sans lissage, saison par saison" : "moyenne mobile sur " + w + " ans"; },
      kTeam: "RECORD D'UNE ÉCURIE",
      kTeamText: function (k, a) { return "des courses gagnées par " + k.name + " vers " + k.year + " (" + a + ")"; },
      kEngine: "RECORD D'UN MOTEUR",
      kEngineText: function (k, a) { return "des courses gagnées avec un moteur " + k.name + " vers " + k.year + " (" + a + ")"; },
      kDominant: "ÉCURIES DOMINANTES",
      kDominantText: function (t, a) { return "ont gagné " + t + " des courses ou plus à une époque (" + a + ")"; },
      kConstant: "LA PLUS RÉGULIÈRE",
      kConstantText: function (k, t, a) { return "saisons de " + k.name + " à " + t + " de victoires ou plus, plus qu'aucune autre (" + a + ")"; },
      chartTitle: "Part des courses gagnées par chaque écurie",
      chartLead: function (n, t) { return "Les " + n + " qui ont atteint " + t + " : à partir de là, on parle de domination, gagner presque une course sur deux."; },
      smoothing: "Moyenne mobile",
      pickTeam: "Choisissez une écurie",
      threshold: function (t) { return t + " : seuil de domination"; },
      thresholdShort: function (t) { return t + " : domination"; },
      seasonsAbove: function (n, t) { return (n === 0 ? "aucune saison" : n === 1 ? "1 saison" : n + " saisons") + " à " + t + " ou plus"; },
      info: function (name, p, y) { return name + " : pic de " + p + " en " + y; },
      chartAria: function (name, w, p, y) { return "Part des courses gagnées par saison, " + w + ". En évidence : " + name + ", avec son pic de " + p + " en " + y + "."; },
      eras: "Époques",
      peaks: {
        teams: ["Écuries", "Leur meilleure période", "La meilleure période de chaque écurie : son pic de courses gagnées."],
        engines: ["Moteurs", "Un moteur cumule les victoires de toutes ses écuries", "Le même calcul par motoriste : un moteur gagne avec toutes les écuries qui l'utilisent."],
        factories: ["Usines", "Une usine compte une fois, même si elle a changé de nom", "Par usine : une écurie qui a changé de nom compte pour une seule (par exemple, Tyrrell, BAR, Honda, Brawn et Mercedes)."]
      },
      rowsNote: "Chaque ligne montre sa meilleure période et la saison où elle l'a atteinte.",
      seeAll: function (n) { return "Voir tout (" + n + ")"; },
      sheetEyebrow: "PICS DE DOMINATION",
      sheetTitle: function (t) { return t + " : toutes"; },
      close: "Fermer",
      races: function (n) { return n + " courses"; },
      winners: function (n) { return n + " écuries gagnantes"; }
    }
  };

  function S() { return STR[P.lang] || STR.es; }
  // Words from the page's dictionaries: era names [short, long] and team descriptions.
  function TX() {
    var d = window.TEAMS_TEXT || {};
    return d[P.lang] || d.es || { eras: {}, teams: {} };
  }

  // ---------- 2. Helpers ----------
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "class") node.className = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return node;
  }

  var SVGNS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs, text) {
    var n = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text !== undefined) n.textContent = text;
    return n;
  }

  // A team colour exists only for the ten teams of the mockup (theme.css, --c-<id>).
  var rootStyle = getComputedStyle(document.documentElement);
  function teamColor(id) {
    return id && rootStyle.getPropertyValue("--c-" + id).trim() ? "var(--c-" + id + ")" : null;
  }

  function dot(color) {
    var d = el("span", { "class": "tms-dot", "aria-hidden": "true" });
    if (color) d.style.background = color;
    return d;
  }

  function pct(v) { return fmt.pct(v, 1); }
  function intPct(v) { return fmt.pct(v, 0); }

  // A block that waits for its file: its title (when it has no figure) and the box.
  function pendingBlock(cls, title) {
    var box = el("div", { "class": cls });
    if (title) box.appendChild(el("h3", { "class": "tms-h", text: title }));
    var slot = el("div", { "class": "tms-wait" });
    P.pending(slot);
    box.appendChild(slot);
    return box;
  }

  // ---------- 3. State and data ----------
  var D = { key: null, share: null, peaks: null, eras: null, kpis: null };
  var state = { team: null, window: DEFAULT_WINDOW };

  // win_share rows → series[window][team] = values aligned with years.
  function prepare() {
    if (D.share) {
      var years = [], seen = {};
      D.share.forEach(function (r) { if (!seen[r.year]) { seen[r.year] = 1; years.push(r.year); } });
      years.sort(function (a, b) { return a - b; });
      var index = {};
      years.forEach(function (y, i) { index[y] = i; });
      var series = {};
      D.share.forEach(function (r) {
        var w = series[r.window] || (series[r.window] = {});
        var s = w[r.team] || (w[r.team] = years.map(function () { return 0; }));
        s[index[r.year]] = r.win_pct;
      });
      D.years = years;
      D.series = series;
      D.windows = Object.keys(series).map(Number).sort(function (a, b) { return a - b; });
      if (D.windows.indexOf(state.window) < 0) state.window = D.windows[0];
    }
    if (D.peaks) {
      // Teams in the order of their peak (3-year window), as in the notebook's charts.
      D.teamPeaks = {};
      (D.peaks.teams || []).forEach(function (r) {
        (D.teamPeaks[r.window] || (D.teamPeaks[r.window] = {}))[r.id] = r;
      });
      var main = D.peaks.teams.filter(function (r) { return r.window === DEFAULT_WINDOW; });
      D.order = main.slice().sort(function (a, b) { return a.peak_year - b.peak_year; });
      if (!state.team) {
        var top = main.slice().sort(function (a, b) { return b.peak_pct - a.peak_pct; })[0];
        state.team = top ? top.id : null;
      }
    }
  }

  function threshold() {
    return D.kpis ? D.kpis.threshold_pct : D.key ? D.key.threshold_pct : null;
  }

  // ---------- 4. The header: years and counts (key_figures.json) ----------
  function drawHeader() {
    var years = document.querySelector("[data-teams-years]");
    if (years) years.textContent = D.key ? " · " + D.key.first_year + "–" + D.key.last_year : "";
    var count = document.querySelector('[data-count="teams"]');
    if (!count) return;
    count.textContent = "";
    if (!D.key) return;
    count.appendChild(document.createTextNode(S().races(fmt.num(D.key.races)).toUpperCase()));
    count.appendChild(el("br"));
    count.appendChild(document.createTextNode(S().winners(fmt.num(D.key.teams_with_wins)).toUpperCase()));
  }

  // ---------- 5. The key figures (kpis.json) ----------
  function kpi(tag, color, value, text) {
    return el("div", { "class": "tms-kpi tms-tile" }, [
      el("p", { "class": "tms-kpi__tag" }, [color === false ? null : dot(color), el("span", { text: tag })]),
      el("p", { "class": "tms-kpi__v", text: value }),
      el("p", { "class": "tms-kpi__l", text: text })
    ]);
  }

  function drawKpis() {
    if (!D.kpis) return pendingBlock("tms-kpis tms-kpis--pending");
    var t = S(), k = D.kpis, th = intPct(k.threshold_pct);
    return el("div", { "class": "tms-kpis" }, [
      kpi(t.kTeam, teamColor(k.team_record.id), pct(k.team_record.pct), t.kTeamText(k.team_record, t.avg(k.team_record.window))),
      // An engine has no team colour: its tag keeps a neutral dot.
      kpi(t.kEngine, null, pct(k.engine_record.pct), t.kEngineText(k.engine_record, t.avg(k.engine_record.window))),
      kpi(t.kDominant, false, fmt.num(k.dominant_teams.count), t.kDominantText(th, t.avg(k.dominant_teams.window))),
      kpi(t.kConstant, teamColor(k.most_constant.id), fmt.num(k.most_constant.seasons), t.kConstantText(k.most_constant, th, t.avg(k.most_constant.window)))
    ]);
  }

  // ---------- 6. The chart (win_share.json, peaks.json; eras.json for the bands) ----------
  var chartBox = null, chartInfo = null;

  function drawChartBlock() {
    var t = S();
    if (!D.share || !D.peaks) return pendingBlock("tms-chart tms-tile", t.chartTitle);
    var th = threshold();

    var head = el("div", { "class": "tms-chart__head" }, [
      el("div", null, [
        el("h3", { "class": "tms-h", text: t.chartTitle }),
        th != null ? el("p", { "class": "tms-lead", text: t.chartLead(fmt.num(D.order.length), intPct(th)) }) : null
      ]),
      windowPicker()
    ]);

    var chips = el("div", { "class": "tms-chips", role: "group", "aria-label": t.pickTeam });
    D.order.forEach(function (r) {
      var b = el("button", { type: "button", "class": "tms-chip", "aria-pressed": String(r.id === state.team) }, [dot(teamColor(r.id)), r.name]);
      b.addEventListener("click", function () { state.team = r.id; syncChips(chips); renderChart(); });
      chips.appendChild(b);
    });
    chips.dataset.ids = D.order.map(function (r) { return r.id; }).join(",");

    chartBox = el("div", { "class": "tms-chart__plot" });
    sizes.observe(chartBox);
    chartInfo = el("p", { "class": "tms-info", "aria-live": "polite" });

    var block = el("div", { "class": "tms-chart tms-tile" }, [head, chips, chartBox]);
    if (D.eras) block.appendChild(eraLegend());
    block.appendChild(chartInfo);
    return block;
  }

  function syncChips(chips) {
    var ids = chips.dataset.ids.split(",");
    [].forEach.call(chips.children, function (b, i) { b.setAttribute("aria-pressed", String(ids[i] === state.team)); });
  }

  // The window: a radio group (arrows move the choice, as in any radio group).
  function windowPicker() {
    var t = S();
    var wrap = el("div", { "class": "tms-win" }, [el("span", { "class": "tms-win__label", id: "tms-win-label", text: t.smoothing })]);
    var group = el("div", { "class": "tms-win__group", role: "radiogroup", "aria-labelledby": "tms-win-label" });
    var buttons = D.windows.map(function (w) {
      var on = w === state.window;
      var b = el("button", { type: "button", role: "radio", "class": "tms-win__opt", "aria-checked": String(on), tabindex: on ? "0" : "-1", text: t.years(w) });
      b.addEventListener("click", function () { pick(w, false); });
      b.addEventListener("keydown", function (e) {
        var i = D.windows.indexOf(state.window);
        var next = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : null;
        if (next === null) return;
        e.preventDefault();
        pick(D.windows[(next + D.windows.length) % D.windows.length], true);
      });
      group.appendChild(b);
      return b;
    });
    function pick(w, focus) {
      state.window = w;
      buttons.forEach(function (b, i) {
        var on = D.windows[i] === w;
        b.setAttribute("aria-checked", String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      renderChart();
    }
    wrap.appendChild(group);
    return wrap;
  }

  function eraLegend() {
    var names = TX().eras || {};
    var list = el("ol", { "class": "tms-eras only-narrow", "aria-label": S().eras });
    D.eras.forEach(function (e, i) {
      var n = names[e.id];
      list.appendChild(el("li", null, [el("span", { "class": "tms-eras__n", text: String(i + 1) }), " " + (n ? n[0] : e.from + "–" + e.to)]));
    });
    return list;
  }

  function renderChart() {
    if (!chartBox) return;
    var W = chartBox.clientWidth, H = chartBox.clientHeight;
    if (!W || !H) return;
    var t = S();
    var narrow = W < 560;
    var years = D.years, first = years[0], last = years[years.length - 1];
    var L = narrow ? 28 : 36, R = 8, T = 16, B = H - (narrow ? 40 : 48);
    var step = (W - L - R) / Math.max(1, last - first);
    function X(y) { return L + (y - first) * step; }
    function Y(v) { return B - v / 100 * (B - T); }
    var series = D.series[state.window] || {};
    var peak = (D.teamPeaks[state.window] || {})[state.team];
    var th = threshold();

    var s = svg("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, "class": "tms-svg", role: "img" });

    // Era bands and their labels (numbers on phones, names when they fit).
    if (D.eras) {
      var names = TX().eras || {};
      D.eras.forEach(function (e, i) {
        var x1 = X(e.from) - step / 2, x2 = X(e.to) + step / 2;
        s.appendChild(svg("rect", { x: x1.toFixed(1), y: T - 4, width: (x2 - x1).toFixed(1), height: (B - T + 4).toFixed(1), rx: 5, "class": "tms-band" }));
        s.appendChild(svg("path", { d: "M" + (x1 + 2).toFixed(1) + " " + (B + 22) + " V" + (B + 26) + " H" + (x2 - 2).toFixed(1) + " V" + (B + 22), "class": "tms-bracket" }));
        var label = String(i + 1);
        var n = names[e.id];
        if (!narrow && n && n[0].length * 6.2 < x2 - x1) label = n[0];
        s.appendChild(svg("text", { x: ((x1 + x2) / 2).toFixed(1), y: H - 6, "text-anchor": "middle", "class": "tms-t tms-t--era" }, label));
      });
    }

    // Grid and axis labels.
    (narrow ? [0, 50, 100] : [0, 25, 50, 75, 100]).forEach(function (v) {
      s.appendChild(svg("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), "class": "tms-grid" }));
      s.appendChild(svg("text", { x: L - 6, y: Y(v) + 3.5, "text-anchor": "end", "class": "tms-t tms-t--mono" }, intPct(v)));
    });
    var every = narrow ? 20 : 10;
    for (var y = Math.ceil(first / every) * every; y <= last; y += every) {
      s.appendChild(svg("text", { x: X(y), y: B + 15, "text-anchor": "middle", "class": "tms-t tms-t--mono" }, String(y)));
    }

    // The threshold.
    if (th != null) {
      s.appendChild(svg("line", { x1: L, x2: W - R, y1: Y(th), y2: Y(th), "class": "tms-threshold" }));
      s.appendChild(svg("text", { x: W - R - 2, y: Y(th) - 5, "text-anchor": "end", "class": "tms-t tms-t--note" }, narrow ? t.thresholdShort(intPct(th)) : t.threshold(intPct(th))));
    }

    // The lines: the chosen team last, on top. A stretch of zeros is not drawn.
    D.order.map(function (r) { return r.id; })
      .sort(function (a, b) { return (a === state.team) - (b === state.team); })
      .forEach(function (id) {
        var v = series[id];
        if (!v) return;
        var d = "", pen = false;
        v.forEach(function (val, i) {
          var on = val > 0 || (i > 0 && v[i - 1] > 0) || (i < v.length - 1 && v[i + 1] > 0);
          if (!on) { pen = false; return; }
          d += (pen ? " L" : " M") + X(years[i]).toFixed(1) + " " + Y(val).toFixed(1);
          pen = true;
        });
        var path = svg("path", { d: d.trim(), "class": "tms-line" + (id === state.team ? " is-picked" : "") });
        path.style.stroke = teamColor(id) || "var(--ds-text-muted)";
        s.appendChild(path);
      });

    // The peak of the chosen team (from peaks.json, never computed here).
    var info = chartInfo;
    info.textContent = "";
    if (peak) {
      var px = X(peak.peak_year), py = Y(peak.peak_pct), right = px > W * 0.78;
      var c = svg("circle", { cx: px.toFixed(1), cy: py.toFixed(1), r: narrow ? 4.5 : 5.5, "class": "tms-peak" });
      c.style.fill = teamColor(peak.id) || "var(--ds-text)";
      s.appendChild(c);
      s.appendChild(svg("text", { x: (right ? px - 10 : px + 10).toFixed(1), y: Math.max(T + 8, py + 4).toFixed(1), "text-anchor": right ? "end" : "start", "class": "tms-t tms-t--peak" }, pct(peak.peak_pct) + " · " + peak.peak_year));
      s.setAttribute("aria-label", t.chartAria(peak.name, t.winLong(state.window), pct(peak.peak_pct), peak.peak_year));

      var desc = (TX().teams || {})[peak.id];
      info.appendChild(dot(teamColor(peak.id)));
      var p = el("span", null, [
        el("b", { text: t.info(peak.name, pct(peak.peak_pct), peak.peak_year) + (th != null ? " · " + t.seasonsAbove(peak.seasons_above, intPct(th)) : "") + "." }),
        desc ? el("span", { "class": "tms-info__desc", text: " " + desc }) : null,
        el("span", { "class": "tms-muted", text: " (" + t.winLong(state.window) + ")" })
      ]);
      info.appendChild(p);
    }

    // Hover: the season under the pointer and the chosen team's value.
    var hover = svg("g", { "class": "tms-hover", visibility: "hidden" });
    var hl = svg("line", { y1: T - 4, y2: B, "class": "tms-hover__line" });
    var ht = svg("text", { y: T - 6, "class": "tms-t tms-t--hover" });
    hover.appendChild(hl);
    hover.appendChild(ht);
    s.appendChild(hover);
    function move(e) {
      var box = s.getBoundingClientRect();
      var x = e.clientX - box.left;
      if (x < L - step || x > W - R + step) { hover.setAttribute("visibility", "hidden"); return; }
      var i = Math.max(0, Math.min(years.length - 1, Math.round((x - L) / step)));
      var gx = X(years[i]);
      hl.setAttribute("x1", gx); hl.setAttribute("x2", gx);
      var v = (series[state.team] || [])[i] || 0;
      var name = peak ? peak.name : state.team;
      ht.textContent = years[i] + " · " + name + " " + pct(v);
      var anchor = gx > W * 0.7 ? "end" : gx < W * 0.3 ? "start" : "middle";
      ht.setAttribute("x", anchor === "end" ? gx - 4 : anchor === "start" ? gx + 4 : gx);
      ht.setAttribute("text-anchor", anchor);
      hover.setAttribute("visibility", "visible");
    }
    s.addEventListener("pointermove", move);
    s.addEventListener("pointerdown", move);
    s.addEventListener("pointerleave", function () { hover.setAttribute("visibility", "hidden"); });

    chartBox.textContent = "";
    chartBox.appendChild(s);
  }

  // ---------- 7. The peak cards and "See all" (peaks.json) ----------
  function peakRows(kind) {
    return (D.peaks[kind] || [])
      .filter(function (r) { return r.window === DEFAULT_WINDOW; })
      .sort(function (a, b) { return b.peak_pct - a.peak_pct; });
  }

  function peakRow(r, i, withPos) {
    var bar = el("span", { "class": "tms-bar", "aria-hidden": "true" }, [el("span")]);
    bar.firstChild.style.width = Math.max(0, Math.min(100, r.peak_pct)) + "%";
    return el("li", { "class": "tms-prow" }, [
      withPos ? el("span", { "class": "tms-prow__pos", text: String(i + 1) }) : null,
      el("span", { "class": "tms-prow__name", text: r.name }),
      bar,
      el("span", { "class": "tms-prow__val", text: pct(r.peak_pct) + " · " + r.peak_year })
    ]);
  }

  function drawPeaks() {
    var t = S();
    var wrap = el("div", { "class": "tms-peaks" });
    ["teams", "engines", "factories"].forEach(function (kind) {
      var words = t.peaks[kind];
      if (!D.peaks) { wrap.appendChild(pendingBlock("tms-pcard tms-tile", words[0])); return; }
      var rows = peakRows(kind);
      var open = el("button", { type: "button", "class": "tms-pcard__all", "aria-haspopup": "dialog", text: t.seeAll(fmt.num(rows.length)) });
      open.addEventListener("click", function () { openSheet(kind, open); });
      var list = el("ol", { "class": "tms-plist" });
      rows.slice(0, 3).forEach(function (r, i) { list.appendChild(peakRow(r, i, false)); });
      wrap.appendChild(el("div", { "class": "tms-pcard tms-tile" }, [
        el("div", { "class": "tms-pcard__top" }, [el("h3", { "class": "tms-h", text: words[0] }), open]),
        el("p", { "class": "tms-pcard__short", text: words[1] + " · " + t.avg(DEFAULT_WINDOW) }),
        list
      ]));
    });
    return wrap;
  }

  // The full list: a modal dialog (focus stays inside; Escape or ✕ closes it and the
  // focus goes back to the button). panel/core.js leaves Escape to an open dialog.
  var sheet = null;
  function openSheet(kind, opener) {
    if (sheet) sheet.remove();
    var t = S(), words = t.peaks[kind], rows = peakRows(kind);
    var title = el("h3", { "class": "tms-sheet__title", id: "tms-sheet-title", text: t.sheetTitle(words[0]) });
    var close = el("button", { type: "button", "class": "tms-sheet__close", "aria-label": t.close, text: "✕" });
    var list = el("ol", { "class": "tms-plist tms-plist--all" });
    rows.forEach(function (r, i) { list.appendChild(peakRow(r, i, true)); });
    sheet = el("dialog", { "class": "tms-sheet", "aria-labelledby": "tms-sheet-title" }, [
      el("div", { "class": "tms-sheet__top" }, [
        el("div", null, [el("p", { "class": "eyebrow", text: t.sheetEyebrow + " · " + words[0].toUpperCase() }), title]),
        close
      ]),
      el("p", { "class": "tms-sheet__context", text: words[2] + " " + t.rowsNote }),
      list,
      el("p", { "class": "tms-sheet__foot", text: t.winLong(DEFAULT_WINDOW).toUpperCase() })
    ]);
    close.addEventListener("click", function () { sheet.close(); });
    sheet.addEventListener("click", function (e) { if (e.target === sheet) sheet.close(); });
    sheet.addEventListener("close", function () { if (opener && opener.isConnected) opener.focus(); });
    document.body.appendChild(sheet);
    sheet.showModal();
    close.focus();
  }

  // ---------- 8. Everything ----------
  function draw() {
    if (sheet && sheet.open) sheet.close();
    drawHeader();
    body.textContent = "";
    if (chartBox) sizes.unobserve(chartBox);
    chartBox = chartInfo = null;
    body.appendChild(drawKpis());
    body.appendChild(drawChartBlock());
    body.appendChild(drawPeaks());
    renderChart();
  }

  // The chart is drawn in pixels (text never stretched): redrawn when its box changes.
  var queued = false;
  var sizes = new ResizeObserver(function () {
    if (queued) return;
    queued = true;
    setTimeout(function () { queued = false; renderChart(); }, 0);
  });
  P.onView(function (view) { if (view === "teams") renderChart(); });

  var files = ["key_figures.json", "win_share.json", "peaks.json", "eras.json", "kpis.json"];
  Promise.allSettled(files.map(function (f) { return P.getJSON(BASE + f); }))
    .then(function (res) {
      res.forEach(function (r, i) { if (r.status === "rejected") console.warn("Teams: " + files[i] + " not exported yet"); });
      function v(i) { return res[i].status === "fulfilled" ? res[i].value : null; }
      D.key = v(0); D.share = v(1); D.peaks = v(2); D.eras = v(3); D.kpis = v(4);
      prepare();
      draw();
    });

  P.onLang(draw);
})();
