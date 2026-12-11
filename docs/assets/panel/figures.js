/* =====================================================================
   panel/figures.js: "The study in figures" section of the panel (#cifras).

   A large split-flap board, like an airport departures board (light by day, dark by
   night), with the study's figures from docs/drivers/data/key_figures.json (exported
   by notebooks/02_best_driver.ipynb, cell 129, id c65d808b), and where the data come
   from. The board spins each time the section opens (never with reduced motion) and
   is redrawn, still, on a language change.
   ===================================================================== */
(function () {
  "use strict";

  var P = window.Panel;
  var body = document.getElementById("figures-body");
  if (!P || !body) return;
  var fmt = P.fmt;

  // The F1DB release is not in any exported file: it is written in notebook 02, cell 0
  // (id d26f1067, "Data: F1DB v2026.23.0 (CC BY 4.0)") and cell 108 (id 7fc2a47c,
  // "Data: F1DB v2026.23.0"). Change it here when the notebooks move to a new release.
  var F1DB_VERSION = "2026.23.0";

  // ---------- 1. Texts ----------
  // Glossary (es → en → fr): clasificación = qualifying = qualifications; carrera =
  // race = course; compañero de equipo = teammate = coéquipier.
  var STR = {
    es: {
      cols: ["DATO", "CIFRA", "DETALLE"],
      seasons: "TEMPORADAS", seasonsSub: function (k) { return "Todas, de " + k.first_year + " a " + k.last_year; },
      races: "CARRERAS", racesSub: function () { return "Grandes premios con al menos un duelo válido entre compañeros de equipo"; },
      duels: "DUELOS", duelsSub: function (k) { return "Entre compañeros de equipo: " + fmt.num(k.qualifying_duels) + " en clasificación y " + fmt.num(k.race_duels) + " en carrera"; },
      drivers: "PILOTOS", driversSub: function (k) { return "Con datos suficientes para el ranking de clasificación (" + fmt.num(k.drivers_race) + " en el de carrera)"; },
      srcTitle: "De dónde salen los datos",
      src: ["De ", "F1DB", ", una base de datos abierta de la Fórmula 1 (licencia CC BY 4.0, versión " + F1DB_VERSION + "). Cada cifra sale de un notebook de Python con DuckDB que cualquiera puede volver a ejecutar."],
      code: "Todo el código en GitHub ↗"
    },
    en: {
      cols: ["ITEM", "FIGURE", "DETAIL"],
      seasons: "SEASONS", seasonsSub: function (k) { return "Every season, from " + k.first_year + " to " + k.last_year; },
      races: "RACES", racesSub: function () { return "Grands Prix with at least one valid duel between teammates"; },
      duels: "DUELS", duelsSub: function (k) { return "Between teammates: " + fmt.num(k.qualifying_duels) + " in qualifying and " + fmt.num(k.race_duels) + " in the race"; },
      drivers: "DRIVERS", driversSub: function (k) { return "With enough data for the qualifying ranking (" + fmt.num(k.drivers_race) + " in the race ranking)"; },
      srcTitle: "Where the data come from",
      src: ["From ", "F1DB", ", an open Formula 1 database (CC BY 4.0 licence, version " + F1DB_VERSION + "). Every figure comes from a Python notebook with DuckDB that anyone can run again."],
      code: "All the code on GitHub ↗"
    },
    fr: {
      cols: ["DONNÉE", "CHIFFRE", "DÉTAIL"],
      seasons: "SAISONS", seasonsSub: function (k) { return "Toutes, de " + k.first_year + " à " + k.last_year; },
      races: "COURSES", racesSub: function () { return "Grands prix avec au moins un duel valable entre coéquipiers"; },
      duels: "DUELS", duelsSub: function (k) { return "Entre coéquipiers : " + fmt.num(k.qualifying_duels) + " en qualifications et " + fmt.num(k.race_duels) + " en course"; },
      drivers: "PILOTES", driversSub: function (k) { return "Avec assez de données pour le classement des qualifications (" + fmt.num(k.drivers_race) + " dans celui de la course)"; },
      srcTitle: "D'où viennent les données",
      src: ["De ", "F1DB", ", une base de données ouverte de la Formule 1 (licence CC BY 4.0, version " + F1DB_VERSION + "). Chaque chiffre provient d'un notebook Python avec DuckDB que chacun peut réexécuter."],
      code: "Tout le code sur GitHub ↗"
    }
  };

  function S() { return STR[P.lang] || STR.es; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function link(cls, href, text) {
    var a = el("a", cls, text);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  }

  // ---------- 2. The board ----------
  var K = null;

  function rows() {
    return [
      ["seasons", K.seasons],
      ["races", K.races_analysed],
      ["duels", K.qualifying_duels + K.race_duels],
      ["drivers", K.drivers_qualifying]
    ];
  }

  function drawBoard(animate) {
    var t = S();
    var board = el("div", "board");
    var head = el("div", "board__head");
    head.setAttribute("aria-hidden", "true");
    t.cols.forEach(function (c) { head.appendChild(el("span", null, c)); });
    board.appendChild(head);

    var list = el("ul", "board__rows");
    rows().forEach(function (row, r) {
      var text = fmt.num(row[1]);
      var sub = t[row[0] + "Sub"](K);
      var li = el("li", "board__row");
      // Read out once, whole: "77 temporadas: Todas, de 1950 a 2026".
      li.appendChild(el("span", "ds-sr-only", text + " " + t[row[0]].toLowerCase() + ": " + sub));
      var label = el("span", "board__label", t[row[0]]);
      label.setAttribute("aria-hidden", "true");
      var detail = el("span", "board__sub", sub);
      detail.setAttribute("aria-hidden", "true");
      li.appendChild(label);
      li.appendChild(P.flapRow(text, animate, 500 + r * 260));
      li.appendChild(detail);
      list.appendChild(li);
    });
    board.appendChild(list);
    return board;
  }

  function drawSource() {
    var t = S();
    var box = el("div", "fig-src");
    var text = el("div", "fig-src__text");
    text.appendChild(el("h3", "fig-src__title", t.srcTitle));
    var p = el("p");
    p.appendChild(document.createTextNode(t.src[0]));
    p.appendChild(el("b", null, t.src[1]));
    p.appendChild(document.createTextNode(t.src[2]));
    text.appendChild(p);
    var links = el("div", "fig-src__links");
    links.appendChild(link("fig-src__code", "https://github.com/AliR-lab/f1-analytics", t.code));
    links.appendChild(link("fig-src__db", "https://github.com/f1db/f1db", "F1DB ↗"));
    box.appendChild(text);
    box.appendChild(links);
    return box;
  }

  function draw(animate) {
    if (!K) return;
    body.textContent = "";
    body.appendChild(drawBoard(animate && !P.reduceMotion));
    body.appendChild(drawSource());
  }

  // ---------- 3. Data and events ----------
  P.getJSON("drivers/data/key_figures.json")
    .then(function (k) { K = k; draw(P.view === "figures"); })
    .catch(function (err) { console.warn("Figures:", err); P.pending(body); });

  // Each time the section opens, the board spins and stops on the real figures.
  P.onView(function (view, prev) { if (view === "figures" && prev && prev !== "figures") draw(true); });
  P.onLang(function () { draw(false); });
})();
