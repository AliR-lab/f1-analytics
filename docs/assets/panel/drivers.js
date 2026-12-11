/* =====================================================================
   panel/drivers.js: the Drivers section of the panel (#pilotos).

   Built from the files that notebooks/02_best_driver.ipynb exports to
   docs/drivers/data/ (section 11): rankings.json, drivers.json, key_figures.json,
   robustness.json and race_retirements.json. A few figures are not in those files;
   they are written here, each with a comment naming its notebook cell.

   Four parts: "The path" (five steps; tap one for its problem and decision), the
   ranking (three tabs; tap a driver for the details), three surprises (one open at a
   time) and the rules and limits. Redrawn on a language change, keeping what is open.
   ===================================================================== */
(function () {
  "use strict";

  var P = window.Panel;
  var body = document.getElementById("drivers-body");
  if (!P || !body) return;
  var fmt = P.fmt;

  // ---------- 1. Texts ----------
  // Glossary (es → en → fr): clasificación = qualifying = qualifications; carrera =
  // race = course; compañero de equipo = teammate = coéquipier; equipo inscrito =
  // entrant = écurie engagée; mejor etapa = best stretch = meilleure période;
  // compañero más duro = toughest teammate = coéquipier le plus redoutable.
  var STR = {
    es: {
      path: "EL CAMINO", swipe: " · DESLIZA →",
      pathLead: "Cómo se llegó al método, en cinco pasos: en cada uno, el problema que apareció y la decisión que lo resolvió. Toca un paso.",
      problem: "PROBLEMA", decision: "DECISIÓN",
      steps: [
        ["El compañero", "Para medir al piloto hay que quitar el coche de la ecuación.", "La única comparación justa es con quien llevaba el mismo coche: su compañero de equipo."],
        ["Mismo equipo", "En los primeros años, equipos distintos compraban el mismo chasis y el mismo motor.", "Por eso solo cuenta como compañero quien corre en el mismo equipo inscrito."],
        ["Sistema Elo", "Ganar a un compañero poco competitivo no demuestra lo mismo que ganar a uno muy rápido.", "Cada duelo se puntúa con el sistema Elo, el del ajedrez: cuanto más fuerte es el rival, más puntos da la victoria."],
        ["Cinco temporadas", "Una temporada aislada puede deberse a la suerte o a un compañero débil.", "Cada piloto se valora por su mejor etapa de cinco temporadas disputadas."],
        ["Clasificación y carrera", "La clasificación mide la velocidad a una vuelta; la carrera añade la salida, los adelantamientos, los neumáticos y la fiabilidad.", "Por eso hay un ranking de cada una y uno general que combina los dos."]
      ],
      ranking: "El ranking",
      tabs: { combined: "General", qualifying: "Clasificación", race: "Carrera" },
      notes: {
        combined: function (n) { return "Posición media en los dos rankings (menos es mejor). " + n + " pilotos."; },
        qualifying: function (n) { return "Elo de su mejor etapa de cinco temporadas, solo clasificación. " + n + " pilotos."; },
        race: function (n) { return "Elo de su mejor etapa de cinco temporadas, solo carrera. " + n + " pilotos."; }
      },
      tapRow: "Toca un piloto para ver el detalle.",
      more: function (n) { return "Ver los " + n; }, less: function (n) { return "Ver solo el top " + n + " ↑"; },
      places: "PUESTOS POR SEPARADO",
      placesText: function (q, r) { return q + " en clasificación · " + r + " en carrera"; },
      wonQ: "DUELOS GANADOS EN CLASIFICACIÓN", wonR: "DUELOS GANADOS EN CARRERA", won: "DUELOS GANADOS",
      stretch: "MEJOR ETAPA", rival: "COMPAÑERO MÁS DURO",
      of: function (a, b) { return a + " de " + b; },
      rivalText: function (rival, who, a, b) { return rival + ": " + who + " ganó " + a + " de " + b; },
      noRival: "Ningún compañero con 10 duelos o más",
      rivalNote: "El compañero al que ganó en menor proporción, entre los que tuvo al menos 10 duelos.",
      rowAvg: function (pos, name, v) { return pos + ", " + name + ", posición media " + v; },
      rowElo: function (pos, name, v) { return pos + ", " + name + ", " + v + " puntos Elo"; },
      surprises: "SORPRESAS · CADA TARJETA SE DESPLIEGA", tapOpen: "TOCA PARA DESPLEGAR",
      s1: "La clasificación no predice la carrera",
      sameNone: "Ningún piloto del top 10 de clasificación ocupa el mismo puesto en el de carrera.",
      sameOne: "Solo un piloto del top 10 de clasificación ocupa el mismo puesto en el de carrera.",
      sameMany: function (n) { return "Solo " + n + " pilotos del top 10 de clasificación ocupan el mismo puesto en el de carrera."; },
      clearest: function (name, q, r) { return " " + name + " es el caso más claro: " + q + " a una vuelta y " + r + " en carrera."; },
      slopeQ: "CLASIFICACIÓN", slopeR: "CARRERA",
      slopeLabel: "Top 10 de clasificación frente a top 10 de carrera. Las líneas unen a quien aparece en los dos.",
      slopeHint: "Toca un piloto o su línea.",
      // The picked driver: their place in each full ranking (rankings.json).
      pick: function (name, q, r) { return name + ": " + q + " en clasificación y " + r + " en carrera."; },
      pickNoQ: function (name, r) { return name + ": fuera del ranking de clasificación y " + r + " en carrera."; },
      pickNoR: function (name, q) { return name + ": " + q + " en clasificación y fuera del ranking de carrera."; },
      up: function (n) { return n === 1 ? " Sube 1 puesto." : " Sube " + n + " puestos."; },
      down: function (n) { return n === 1 ? " Baja 1 puesto." : " Baja " + n + " puestos."; },
      same: " Mismo puesto en los dos rankings.",
      inQ: function (name, q) { return name + ", " + q + " en clasificación"; },
      inR: function (name, r) { return name + ", " + r + " en carrera"; },
      // Russell: notebooks/02_best_driver.ipynb, cell 108 (id 7fc2a47c), "Final
      // conclusions", list "Surprises", first item: 55 of 57, 19 of 24 in 2024, 39 years.
      // Not in the exported JSON files.
      s2big: "55 de 57",
      s2text: "Duelos de clasificación que ganó en Williams. En 2024 superó a Hamilton en 19 de 24, aunque ese Hamilton tenía 39 años y vivía su última temporada en Mercedes.",
      oneIn: { 2: "dos", 3: "tres", 4: "cuatro", 5: "cinco", 6: "seis", 7: "siete", 8: "ocho", 9: "nueve", 10: "diez" },
      s3title: function (w) { return "Uno de cada " + w + " duelos no era entre compañeros"; },
      s3titleAlt: "Una parte de los duelos no era entre compañeros",
      s3text: "Duelos entre pilotos de equipos distintos que solo compartían modelo de coche.",
      clark: function (name, a, b) { return " Al descartarlos, " + name + " pasa del " + a + " al " + b + " puesto."; },
      rulesEyebrow: "REGLAS Y LÍMITES", rulesTitle: "Las reglas del estudio", limitsTitle: "Lo que no puede medir",
      rules: [
        ["DUELOS", "Mismo equipo inscrito"], ["PUNTUACIÓN", "Sistema Elo"],
        ["ETAPA", "Mejor media de cinco temporadas"], ["MÍNIMO", "30 carreras"],
        ["CARRERA", "Solo duelos con un ganador claro"], ["FUERA", "Las 500 Millas de Indianápolis"]
      ],
      limits: [
        ["Órdenes de equipo", "Si el equipo pide a un piloto que deje pasar a su compañero, el duelo no refleja quién era más rápido."],
        ["Coches no del todo iguales", "Dentro de un mismo equipo, un piloto puede estrenar piezas antes o correr con otra estrategia."],
        ["Menos datos en carrera", function (share) { return "Solo " + share + " de los duelos de carrera tiene un ganador claro."; }]
      ],
      share: function (p, pct) {
        var exact = " (" + pct + ")";
        if (p >= 48 && p <= 52) return "la mitad" + exact;
        if (p > 52 && p < 60) return "algo más de la mitad" + exact;
        if (p >= 40 && p < 48) return "algo menos de la mitad" + exact;
        return "el " + pct;
      }
    },

    en: {
      path: "THE PATH", swipe: " · SWIPE →",
      pathLead: "How the method was reached, in five steps: in each, the problem that came up and the decision that solved it. Tap a step.",
      problem: "PROBLEM", decision: "DECISION",
      steps: [
        ["The teammate", "To measure the driver, the car has to be taken out of the equation.", "The only fair comparison is with whoever drove the same car: their teammate."],
        ["Same entrant", "In the early years, different teams bought the same chassis and the same engine.", "That is why only a driver of the same entrant counts as a teammate."],
        ["Elo rating", "Beating an uncompetitive teammate does not prove the same as beating a very fast one.", "Each duel is scored with the Elo rating, the one used in chess: the stronger the rival, the more points a win earns."],
        ["Five seasons", "A single season may come down to luck or to a weak teammate.", "Each driver is rated by their best five-season stretch, counting only the seasons raced."],
        ["Qualifying and race", "Qualifying measures one-lap pace; the race adds the start, overtaking, tyres and reliability.", "That is why there is a ranking for each, and an overall ranking that combines both."]
      ],
      ranking: "The ranking",
      tabs: { combined: "Overall", qualifying: "Qualifying", race: "Race" },
      notes: {
        combined: function (n) { return "Average position in the two rankings (lower is better). " + n + " drivers."; },
        qualifying: function (n) { return "Elo rating of the best five-season stretch, qualifying only. " + n + " drivers."; },
        race: function (n) { return "Elo rating of the best five-season stretch, races only. " + n + " drivers."; }
      },
      tapRow: "Tap a driver to see the details.",
      more: function (n) { return "See all " + n; }, less: function (n) { return "Show only the top " + n + " ↑"; },
      places: "PLACES IN EACH RANKING",
      placesText: function (q, r) { return q + " in qualifying · " + r + " in the race"; },
      wonQ: "QUALIFYING DUELS WON", wonR: "RACE DUELS WON", won: "DUELS WON",
      stretch: "BEST STRETCH", rival: "TOUGHEST TEAMMATE",
      of: function (a, b) { return a + " of " + b; },
      rivalText: function (rival, who, a, b) { return rival + ": " + who + " won " + a + " of " + b; },
      noRival: "No teammate with 10 duels or more",
      rivalNote: "The teammate beaten least often, among those with at least 10 duels.",
      rowAvg: function (pos, name, v) { return pos + ", " + name + ", average position " + v; },
      rowElo: function (pos, name, v) { return pos + ", " + name + ", " + v + " Elo points"; },
      surprises: "SURPRISES · EACH CARD OPENS", tapOpen: "TAP TO OPEN",
      s1: "Qualifying does not predict the race",
      sameNone: "No driver in the qualifying top 10 holds the same place in the race top 10.",
      sameOne: "Only one driver in the qualifying top 10 holds the same place in the race top 10.",
      sameMany: function (n) { return "Only " + n + " drivers in the qualifying top 10 hold the same place in the race top 10."; },
      clearest: function (name, q, r) { return " " + name + " is the clearest case: " + q + " over one lap and " + r + " in races."; },
      slopeQ: "QUALIFYING", slopeR: "RACE",
      slopeLabel: "Qualifying top 10 against race top 10. Lines join the drivers who appear in both.",
      slopeHint: "Tap a driver or their line.",
      pick: function (name, q, r) { return name + ": " + q + " in qualifying and " + r + " in the race."; },
      pickNoQ: function (name, r) { return name + ": outside the qualifying ranking and " + r + " in the race."; },
      pickNoR: function (name, q) { return name + ": " + q + " in qualifying and outside the race ranking."; },
      up: function (n) { return n === 1 ? " Up 1 place." : " Up " + n + " places."; },
      down: function (n) { return n === 1 ? " Down 1 place." : " Down " + n + " places."; },
      same: " Same place in both rankings.",
      inQ: function (name, q) { return name + ", " + q + " in qualifying"; },
      inR: function (name, r) { return name + ", " + r + " in the race"; },
      // Cell 108 (id 7fc2a47c), as above.
      s2big: "55 of 57",
      s2text: "Qualifying duels won at Williams. In 2024 he beat Hamilton in 19 of 24, although that Hamilton was 39 and in his final season with Mercedes.",
      oneIn: { 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten" },
      s3title: function (w) { return "One in " + w + " duels was not between teammates"; },
      s3titleAlt: "Part of the duels were not between teammates",
      s3text: "Duels between drivers of different teams who only shared the same car model.",
      clark: function (name, a, b) { return " Once they are removed, " + name + " drops from " + a + " to " + b + "."; },
      rulesEyebrow: "RULES AND LIMITS", rulesTitle: "The rules of the study", limitsTitle: "What it cannot measure",
      rules: [
        ["DUELS", "Same entrant"], ["SCORING", "Elo rating"],
        ["STRETCH", "Best five-season average"], ["MINIMUM", "30 races"],
        ["RACE", "Only duels with a clear winner"], ["EXCLUDED", "The Indianapolis 500"]
      ],
      limits: [
        ["Team orders", "If the team asks a driver to let their teammate past, the duel does not show who was faster."],
        ["Cars not entirely equal", "Within the same team, one driver may get new parts first or race with a different strategy."],
        ["Less race data", function (share) { return "Only " + share + " of race duels have a clear winner."; }]
      ],
      share: function (p, pct) {
        var exact = " (" + pct + ")";
        if (p >= 48 && p <= 52) return "half" + exact;
        if (p > 52 && p < 60) return "just over half" + exact;
        if (p >= 40 && p < 48) return "just under half" + exact;
        return pct;
      }
    },

    fr: {
      path: "LE CHEMIN", swipe: " · FAITES DÉFILER →",
      pathLead: "Comment la méthode a été construite, en cinq étapes : à chacune, le problème rencontré et la décision qui l'a résolu. Touchez une étape.",
      problem: "PROBLÈME", decision: "DÉCISION",
      steps: [
        ["Le coéquipier", "Pour mesurer le pilote, il faut retirer la voiture de l'équation.", "La seule comparaison juste est avec celui qui avait la même voiture : son coéquipier."],
        ["Même écurie", "Dans les premières années, des équipes différentes achetaient le même châssis et le même moteur.", "C'est pourquoi seul compte comme coéquipier le pilote de la même écurie engagée."],
        ["Système Elo", "Battre un coéquipier peu compétitif ne prouve pas la même chose que battre un coéquipier très rapide.", "Chaque duel est noté avec le système Elo, celui des échecs : plus l'adversaire est fort, plus la victoire rapporte de points."],
        ["Cinq saisons", "Une saison isolée peut tenir à la chance ou à un coéquipier faible.", "Chaque pilote est évalué sur sa meilleure période de cinq saisons disputées."],
        ["Qualifications et course", "Les qualifications mesurent la vitesse sur un tour ; la course ajoute le départ, les dépassements, les pneus et la fiabilité.", "C'est pourquoi il y a un classement pour chacune, et un classement général qui combine les deux."]
      ],
      ranking: "Le classement",
      tabs: { combined: "Général", qualifying: "Qualifications", race: "Course" },
      notes: {
        combined: function (n) { return "Position moyenne dans les deux classements (plus bas, c'est mieux). " + n + " pilotes."; },
        qualifying: function (n) { return "Elo de la meilleure période de cinq saisons, qualifications seules. " + n + " pilotes."; },
        race: function (n) { return "Elo de la meilleure période de cinq saisons, course seule. " + n + " pilotes."; }
      },
      tapRow: "Touchez un pilote pour voir le détail.",
      more: function (n) { return "Voir les " + n; }, less: function (n) { return "Voir seulement le top " + n + " ↑"; },
      places: "PLACES DANS CHAQUE CLASSEMENT",
      placesText: function (q, r) { return q + " en qualifications · " + r + " en course"; },
      wonQ: "DUELS GAGNÉS EN QUALIFICATIONS", wonR: "DUELS GAGNÉS EN COURSE", won: "DUELS GAGNÉS",
      stretch: "MEILLEURE PÉRIODE", rival: "COÉQUIPIER LE PLUS REDOUTABLE",
      of: function (a, b) { return a + " sur " + b; },
      rivalText: function (rival, who, a, b) { return rival + " : " + who + " en a gagné " + a + " sur " + b; },
      noRival: "Aucun coéquipier avec 10 duels ou plus",
      rivalNote: "Le coéquipier battu le moins souvent, parmi ceux qui comptent au moins 10 duels.",
      rowAvg: function (pos, name, v) { return pos + ", " + name + ", position moyenne " + v; },
      rowElo: function (pos, name, v) { return pos + ", " + name + ", " + v + " points Elo"; },
      surprises: "SURPRISES · CHAQUE CARTE SE DÉPLIE", tapOpen: "TOUCHEZ POUR DÉPLIER",
      s1: "Les qualifications ne prédisent pas la course",
      sameNone: "Aucun pilote du top 10 des qualifications n'occupe la même place dans celui de la course.",
      sameOne: "Un seul pilote du top 10 des qualifications occupe la même place dans celui de la course.",
      sameMany: function (n) { return "Seuls " + n + " pilotes du top 10 des qualifications occupent la même place dans celui de la course."; },
      clearest: function (name, q, r) { return " " + name + " en est l'exemple le plus net : " + q + " sur un tour et " + r + " en course."; },
      slopeQ: "QUALIFICATIONS", slopeR: "COURSE",
      slopeLabel: "Top 10 des qualifications face au top 10 de la course. Les lignes relient les pilotes présents dans les deux.",
      slopeHint: "Touchez un pilote ou sa ligne.",
      pick: function (name, q, r) { return name + " : " + q + " en qualifications et " + r + " en course."; },
      pickNoQ: function (name, r) { return name + " : hors du classement des qualifications et " + r + " en course."; },
      pickNoR: function (name, q) { return name + " : " + q + " en qualifications et hors du classement de la course."; },
      up: function (n) { return n === 1 ? " Gagne 1 place." : " Gagne " + n + " places."; },
      down: function (n) { return n === 1 ? " Perd 1 place." : " Perd " + n + " places."; },
      same: " Même place dans les deux classements.",
      inQ: function (name, q) { return name + ", " + q + " en qualifications"; },
      inR: function (name, r) { return name + ", " + r + " en course"; },
      // Cell 108 (id 7fc2a47c), as above.
      s2big: "55 sur 57",
      s2text: "Duels de qualifications gagnés chez Williams. En 2024, il a battu Hamilton dans 19 sur 24, même si ce Hamilton avait 39 ans et disputait sa dernière saison chez Mercedes.",
      oneIn: { 2: "deux", 3: "trois", 4: "quatre", 5: "cinq", 6: "six", 7: "sept", 8: "huit", 9: "neuf", 10: "dix" },
      s3title: function (w) { return "Un duel sur " + w + " n'opposait pas des coéquipiers"; },
      s3titleAlt: "Une partie des duels n'opposait pas des coéquipiers",
      s3text: "Des duels entre pilotes d'équipes différentes qui partageaient seulement le même modèle de voiture.",
      clark: function (name, a, b) { return " Une fois ces duels écartés, " + name + " passe de la " + a + " à la " + b + " place."; },
      rulesEyebrow: "RÈGLES ET LIMITES", rulesTitle: "Les règles de l'étude", limitsTitle: "Ce qu'elle ne peut pas mesurer",
      rules: [
        ["DUELS", "Même écurie engagée"], ["NOTATION", "Système Elo"],
        ["PÉRIODE", "Meilleure moyenne sur cinq saisons"], ["MINIMUM", "30 courses"],
        ["COURSE", "Seulement les duels avec un vainqueur net"], ["EXCLUES", "Les 500 Miles d'Indianapolis"]
      ],
      limits: [
        ["Consignes d'équipe", "Si l'équipe demande à un pilote de laisser passer son coéquipier, le duel ne montre pas qui était le plus rapide."],
        ["Des voitures pas tout à fait identiques", "Dans une même équipe, un pilote peut recevoir de nouvelles pièces avant l'autre ou suivre une autre stratégie."],
        ["Moins de données en course", function (share) { return "Seule une partie des duels de course a un vainqueur net : " + share + "."; }]
      ],
      share: function (p, pct) {
        var exact = " (" + pct + ")";
        if (p >= 48 && p <= 52) return "la moitié" + exact;
        if (p > 52 && p < 60) return "un peu plus de la moitié" + exact;
        if (p >= 40 && p < 48) return "un peu moins de la moitié" + exact;
        return "une part de " + pct;
      }
    }
  };
  // The method parameters in the rules (30 races, five seasons, the Indianapolis 500)
  // are analysis decisions of notebook 02, not results: 30 races, cell 39 (id f13b8fed,
  // races >= 30) and cell 51 (id 14dc4af7, best five seasons); 10 duels for the
  // toughest teammate, cell 121 (id 84e2e8d6, HAVING COUNT(*) >= 10).

  function S() { return STR[P.lang] || STR.es; }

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
  function svg(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  // Drawn, not a "▾" character: Saira has no such glyph.
  function chevron(cls) {
    var s = svg("svg", { viewBox: "0 0 24 24", "class": cls, "aria-hidden": "true" });
    s.appendChild(svg("path", { d: "M6 9l6 6 6-6", fill: "none", stroke: "currentColor", "stroke-width": "2.4", "stroke-linecap": "round", "stroke-linejoin": "round" }));
    return s;
  }

  function bar(share, cls) {
    var inner = el("span");
    inner.style.width = Math.max(0, Math.min(1, share)) * 100 + "%";
    return el("span", { "class": cls || "drv-bar", "aria-hidden": "true" }, [inner]);
  }

  // "Max Verstappen" → "Verstappen"; drops "Jr." and keeps particles ("de la Rosa").
  function surname(full) {
    var words = full.replace(/\s+(Jr|Sr)\.?$/, "").split(" ");
    var i = words.length - 1;
    while (i > 1 && /^(de|da|di|del|la|van|von|der|dos)$/.test(words[i - 1])) i--;
    return words.slice(i).join(" ");
  }

  function pctOf(a, b) { return Math.round(a / b * 100); }

  // ---------- 3. State (kept across language changes) ----------
  var TOP = 10;
  var state = { step: 0, tab: "combined", all: false, open: null, surprise: 0 };
  var D = null;   // the data

  // ---------- 4. The path ----------
  function drawPath() {
    var s = S();
    var steps = el("div", { "class": "drv-steps", role: "group", "aria-label": s.path });
    // Every step's problem and decision, stacked in the same grid cell: the cell is as
    // tall as the longest one, so the block never changes height. Only the current
    // step is visible; screen readers get it from the live line below.
    var stack = el("div", { "class": "drv-qa", "aria-hidden": "true" });
    s.steps.forEach(function (st, i) {
      stack.appendChild(el("div", { "class": "drv-qa__step" + (i === state.step ? " is-current" : "") }, [
        el("div", { "class": "drv-qa__col" }, [el("p", { "class": "drv-tag", text: s.problem }), el("p", { "class": "drv-q", text: st[1] })]),
        el("div", { "class": "drv-qa__col" }, [el("p", { "class": "drv-tag drv-tag--accent", text: s.decision }), el("p", { "class": "drv-a", text: st[2] })])
      ]));
    });
    var live = el("p", { "class": "ds-sr-only", "aria-live": "polite" });

    // Phones: the steps scroll sideways; keep the chosen one in sight (only the strip
    // moves, never the page).
    function showStep(b) {
      var wrap = steps.parentNode;
      if (!wrap || wrap.scrollWidth <= wrap.clientWidth) return;
      var left = b.offsetLeft - (wrap.clientWidth - b.offsetWidth) / 2;
      wrap.scrollTo({ left: Math.max(0, left), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }

    function fillQA() {
      var st = s.steps[state.step];
      stack.querySelectorAll(".drv-qa__step").forEach(function (n, i) { n.classList.toggle("is-current", i === state.step); });
      live.textContent = s.problem + ": " + st[1] + " " + s.decision + ": " + st[2];
    }

    s.steps.forEach(function (st, i) {
      var b = el("button", { type: "button", "class": "drv-step", "aria-pressed": String(i === state.step) }, [
        el("span", { "class": "drv-step__n", "aria-hidden": "true", text: "0" + (i + 1) }),
        el("span", { "class": "drv-step__label", text: st[0] })
      ]);
      b.addEventListener("click", function () {
        state.step = i;
        steps.querySelectorAll(".drv-step").forEach(function (x, j) { x.setAttribute("aria-pressed", String(j === i)); });
        fillQA();
        showStep(b);
      });
      steps.appendChild(b);
    });
    fillQA();

    return el("section", { "class": "drv-path drv-tile", "aria-label": s.path }, [
      el("div", { "class": "drv-path__head" }, [
        el("p", { "class": "eyebrow" }, [s.path, el("span", { "class": "only-narrow", text: s.swipe })]),
        el("p", { "class": "drv-path__lead", text: s.pathLead })
      ]),
      el("div", { "class": "drv-steps-wrap" }, [steps]),
      stack, live
    ]);
  }

  // ---------- 5. The ranking ----------
  // Bar length, relative to the leader of each list:
  // - Elo: points won above the starting rating of every driver, 1500 (notebook 02,
  //   Elo cells: ratings.get(driver, 1500)); a driver below 1500 gets an empty bar.
  // - General: inversely proportional to the average position.
  var ELO_START = 1500;
  function barScale(tab) {
    var rows = D.rankings[tab];
    if (tab === "combined") {
      var best = Math.min.apply(null, rows.map(function (r) { return r.avg_position; }));
      return function (r) { return best / r.avg_position; };
    }
    var max = Math.max.apply(null, rows.map(function (r) { return r.elo; }));
    return function (r) { return (r.elo - ELO_START) / (max - ELO_START); };
  }

  function block(label, value, share) {
    var line = el("span", { "class": "drv-detail__line" }, [el("span", { "class": "drv-detail__value", text: value })]);
    if (share !== undefined) {
      line.appendChild(bar(share, "drv-bar drv-bar--detail"));
      line.appendChild(el("span", { "class": "drv-detail__pct", text: fmt.pct(Math.round(share * 100)) }));
    }
    return el("div", { "class": "drv-detail__block" }, [el("span", { "class": "drv-detail__label", text: label }), line]);
  }

  function detailFor(tab, row) {
    var s = S(), out = [];
    function duel(d) { return s.of(fmt.num(d.won), fmt.num(d.duels)); }
    if (tab === "combined") {
      var q = D.details.qualifying[row.driver], r = D.details.race[row.driver];
      out.push(block(s.places, s.placesText(fmt.ord(row.position_quali), fmt.ord(row.position_race))));
      if (q) out.push(block(s.wonQ, duel(q), q.won / q.duels));
      if (r) out.push(block(s.wonR, duel(r), r.won / r.duels));
    } else {
      var d = D.details[tab][row.driver];
      if (!d) return out;
      out.push(block(s.won, duel(d), d.won / d.duels));
      out.push(block(s.stretch, d.first_year + "–" + d.last_year));
      out.push(block(s.rival, d.rival ? s.rivalText(d.rival_name, surname(d.name), fmt.num(d.rival_won), fmt.num(d.rival_duels)) : s.noRival));
      out.push(el("p", { "class": "drv-detail__note", text: s.rivalNote }));
    }
    return out;
  }

  function drawRanking() {
    var s = S();
    var TABS = ["combined", "qualifying", "race"];
    var TOTALS = { combined: D.key.drivers_combined, qualifying: D.key.drivers_qualifying, race: D.key.drivers_race };

    var tablist = el("div", { "class": "drv-tabs", role: "tablist", "aria-label": s.ranking });
    var list = el("ol", { "class": "drv-list", id: "drv-list", role: "tabpanel" });
    var note = el("p", { "class": "drv-note" });
    var more = el("button", { type: "button", "class": "drv-more" });
    var tabs = TABS.map(function (t, i) {
      var b = el("button", { type: "button", role: "tab", "class": "drv-tab", id: "drv-tab-" + t, "aria-controls": "drv-list", text: s.tabs[t] });
      b.addEventListener("click", function () { select(t); });
      // Arrow keys move between tabs (WAI-ARIA tabs pattern); Home/End jump to the ends.
      b.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowRight") n = (i + 1) % 3;
        else if (e.key === "ArrowLeft") n = (i + 2) % 3;
        else if (e.key === "Home") n = 0;
        else if (e.key === "End") n = 2;
        if (n !== null) { e.preventDefault(); select(TABS[n]); tabs[n].focus(); }
      });
      tablist.appendChild(b);
      return b;
    });

    function drawList() {
      var tab = state.tab, rows = D.rankings[tab];
      var shown = state.all ? rows : rows.slice(0, TOP);
      var scale = barScale(tab), general = tab === "combined";
      tabs.forEach(function (b, i) {
        var on = TABS[i] === tab;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        if (on) list.setAttribute("aria-labelledby", b.id);
      });
      note.textContent = s.notes[tab](fmt.num(TOTALS[tab])) + " " + s.tapRow;
      list.textContent = "";
      shown.forEach(function (row) {
        var open = state.open === row.driver;
        var id = "drv-d-" + tab + "-" + row.driver;
        var value = general ? fmt.num(row.avg_position, 1) : fmt.num(row.elo, 0);
        var btn = el("button", {
          type: "button", "class": "drv-row", "aria-expanded": String(open), "aria-controls": id,
          "aria-label": general ? s.rowAvg(fmt.ord(row.position), row.name, value) : s.rowElo(fmt.ord(row.position), row.name, value)
        }, [
          el("span", { "class": "drv-row__pos", text: String(row.position) }),
          el("span", { "class": "drv-row__name", text: row.name }),
          bar(scale(row)),
          el("span", { "class": "drv-row__val", text: value }),
          chevron("drv-chev")
        ]);
        var detail = el("div", { "class": "drv-detail", id: id }, open ? detailFor(tab, row) : []);
        detail.hidden = !open;
        var li = el("li", { "class": "drv-li" + (open ? " is-open" : "") }, [btn, detail]);
        btn.addEventListener("click", function () {
          var opening = !li.classList.contains("is-open");
          // One row open at a time.
          list.querySelectorAll(".drv-li.is-open").forEach(function (o) {
            o.classList.remove("is-open");
            o.querySelector(".drv-row").setAttribute("aria-expanded", "false");
            o.querySelector(".drv-detail").hidden = true;
          });
          if (opening) {
            detail.textContent = "";
            detailFor(tab, row).forEach(function (n) { detail.appendChild(n); });
            detail.hidden = false;
            li.classList.add("is-open");
            btn.setAttribute("aria-expanded", "true");
          }
          state.open = opening ? row.driver : null;
        });
        list.appendChild(li);
      });
      more.hidden = rows.length <= TOP;
      more.textContent = state.all ? s.less(TOP) : s.more(fmt.num(rows.length));
    }

    function select(t) {
      if (state.tab !== t) { state.tab = t; state.open = null; list.scrollTop = 0; }
      drawList();
    }

    more.addEventListener("click", function () {
      state.all = !state.all;
      drawList();
      if (!state.all) list.scrollTop = 0;
    });

    drawList();
    return el("section", { "class": "drv-rank drv-tile", "aria-labelledby": "drv-rank-title" }, [
      el("div", { "class": "drv-rank__head" }, [el("h3", { "class": "drv-h", id: "drv-rank-title", text: s.ranking }), tablist]),
      note, list, more
    ]);
  }

  // ---------- 6. Surprises ----------
  // 01: slope chart of the two top 10s. The highlighted driver is the one in both top
  // 10s who gains the most places from qualifying to the race (computed, not chosen).
  function slope() {
    var s = S(), N = 10;
    var q = D.rankings.qualifying, r = D.rankings.race;
    var qPos = {}, rPos = {};
    q.forEach(function (d) { qPos[d.driver] = d.position; });
    r.forEach(function (d) { rPos[d.driver] = d.position; });
    var qTop = q.slice(0, N), rTop = r.slice(0, N);
    var inR = {}, inQ = {};
    rTop.forEach(function (d) { inR[d.driver] = true; });
    qTop.forEach(function (d) { inQ[d.driver] = true; });
    var both = qTop.filter(function (d) { return inR[d.driver]; });
    var same = qTop.filter(function (d) { return rPos[d.driver] === d.position; }).length;
    var star = null;
    both.forEach(function (d) {
      var gain = qPos[d.driver] - rPos[d.driver];
      if (gain > 0 && (!star || gain > star.gain)) star = { d: d, gain: gain };
    });

    var text = same === 0 ? s.sameNone : same === 1 ? s.sameOne : s.sameMany(same);
    if (star) text += s.clearest(star.d.name, fmt.ord(qPos[star.d.driver]), fmt.ord(rPos[star.d.driver]));

    // Picked driver: the computed one by default; kept across language changes.
    if (state.pick === undefined) state.pick = star ? star.d.driver : null;
    var names = {};
    q.forEach(function (d) { names[d.driver] = d.name; });
    r.forEach(function (d) { names[d.driver] = d.name; });

    // Two columns of buttons (one per driver, names from the data) and, between them,
    // the lines, in a 100 × 10 box stretched to the columns (strokes keep their width).
    var colQ = el("div", { "class": "drv-slope__col drv-slope__col--q" });
    var colR = el("div", { "class": "drv-slope__col" });
    var lines = svg("svg", { "class": "drv-slope__lines", viewBox: "0 0 100 " + N, preserveAspectRatio: "none", "aria-hidden": "true" });
    var buttons = [], paths = [];

    function nameButton(d, side) {
      var solo = side === "q" ? !inR[d.driver] : !inQ[d.driver];
      var num = el("span", { "class": "drv-slope__pos", text: String(d.position) });
      var nm = el("span", { text: surname(d.name) });
      var b = el("button", {
        type: "button", "class": "drv-slope__name" + (solo ? " is-solo" : ""),
        "aria-label": side === "q" ? s.inQ(d.name, fmt.ord(d.position)) : s.inR(d.name, fmt.ord(d.position))
      }, side === "q" ? [nm, num] : [num, nm]);
      b.addEventListener("click", function () { pick(d.driver); });
      buttons.push({ node: b, id: d.driver });
      return b;
    }
    qTop.forEach(function (d) { colQ.appendChild(nameButton(d, "q")); });
    rTop.forEach(function (d) { colR.appendChild(nameButton(d, "r")); });

    both.forEach(function (d) {
      var a = qPos[d.driver] - 0.5, b = rPos[d.driver] - 0.5;
      var dPath = "M0 " + a + " C50 " + a + " 50 " + b + " 100 " + b;
      var line = svg("path", { d: dPath, "class": "drv-slope__line", "vector-effect": "non-scaling-stroke" });
      // A wide invisible stroke on top: an easy target for a finger or the mouse.
      var hit = svg("path", { d: dPath, "class": "drv-slope__hit", "vector-effect": "non-scaling-stroke" });
      hit.addEventListener("click", function () { pick(d.driver); });
      lines.appendChild(line);
      paths.push({ node: line, hit: hit, id: d.driver });
    });
    paths.forEach(function (p) { lines.appendChild(p.hit); });

    var info = el("p", { "class": "drv-slope__info", "aria-live": "polite" });

    function sentence(id) {
      var qp = qPos[id], rp = rPos[id], name = names[id];
      if (!qp) return s.pickNoQ(name, fmt.ord(rp));
      if (!rp) return s.pickNoR(name, fmt.ord(qp));
      var gain = qp - rp;
      return s.pick(name, fmt.ord(qp), fmt.ord(rp)) + (gain > 0 ? s.up(gain) : gain < 0 ? s.down(-gain) : s.same);
    }

    function pick(id) {
      state.pick = id;
      buttons.forEach(function (b) { b.node.setAttribute("aria-pressed", String(b.id === id)); });
      paths.forEach(function (p) {
        var on = p.id === id;
        p.node.classList.toggle("is-picked", on);
        p.node.classList.toggle("is-faded", !!id && !on);
        if (on && paths.length) lines.insertBefore(p.node, paths[0].hit);   // last of the lines, on top
      });
      info.textContent = id ? sentence(id) : "";
    }
    pick(state.pick);

    var chart = el("div", { "class": "drv-slope", role: "group", "aria-label": s.slopeLabel }, [
      el("p", { "class": "drv-slope__head drv-slope__head--q", "aria-hidden": "true", text: s.slopeQ }),
      el("span", { "aria-hidden": "true" }),
      el("p", { "class": "drv-slope__head", "aria-hidden": "true", text: s.slopeR }),
      colQ, lines, colR
    ]);

    return [
      el("p", { "class": "drv-s__text", text: text }),
      chart,
      el("p", { "class": "drv-slope__hint", text: s.slopeHint }),
      info
    ];
  }

  function drawSurprises() {
    var s = S();
    var russell = D.rankings.combined.filter(function (r) { return r.driver === "george-russell"; })[0];
    var clark = D.robustness.filter(function (r) { return r.driver === "jim-clark"; })[0];
    var pct = Math.round(D.key.false_duels_pct);
    var oneIn = s.oneIn[Math.round(100 / D.key.false_duels_pct)];
    var s3text = s.s3text + (clark ? s.clark(clark.name, fmt.ord(clark.old_teammate_rule), fmt.ord(clark.main)) : "");

    var cards = [
      { n: "01", title: s.s1, body: function () { return slope(); } },
      { n: "02", title: russell ? russell.name + ", " + fmt.ord(russell.position) : "George Russell",
        body: function () { return [el("p", { "class": "drv-s__big", text: s.s2big }), el("p", { "class": "drv-s__text", text: s.s2text })]; } },
      { n: "03", title: oneIn ? s.s3title(oneIn) : s.s3titleAlt,
        body: function () { return [el("p", { "class": "drv-s__big", text: fmt.pct(pct) }), el("p", { "class": "drv-s__text", text: s3text })]; } }
    ];

    var wrap = el("section", { "class": "drv-sur", "aria-labelledby": "drv-sur-title" }, [
      el("p", { "class": "eyebrow drv-sur__title", id: "drv-sur-title", text: s.surprises })
    ]);
    cards.forEach(function (c, i) {
      var open = state.surprise === i;
      var id = "drv-s-" + c.n;
      var btn = el("button", { type: "button", "class": "drv-s__head", "aria-expanded": String(open), "aria-controls": id }, [
        el("span", { "class": "drv-s__n", text: c.n }),
        el("span", { "class": "drv-s__title", text: c.title }),
        el("span", { "class": "drv-s__chev", "aria-hidden": "true" }, [chevron("drv-chev")]),
        el("span", { "class": "drv-s__hint", text: s.tapOpen })
      ]);
      var content = el("div", { "class": "drv-s__body", id: id }, open ? c.body() : []);
      content.hidden = !open;
      var card = el("article", { "class": "drv-s drv-tile" + (open ? " is-open" : "") }, [btn, content]);
      btn.addEventListener("click", function () {
        state.surprise = state.surprise === i ? -1 : i;   // one open at a time
        redrawSurprises();
      });
      wrap.appendChild(card);
    });
    return wrap;
  }

  function redrawSurprises() {
    var old = body.querySelector(".drv-sur");
    var focused = document.activeElement && old.contains(document.activeElement)
      ? [].indexOf.call(old.querySelectorAll(".drv-s__head"), document.activeElement) : -1;
    var fresh = drawSurprises();
    old.replaceWith(fresh);
    if (focused >= 0) fresh.querySelectorAll(".drv-s__head")[focused].focus();
  }

  // ---------- 7. Rules and limits ----------
  function drawRules() {
    var s = S();
    var rd = D.retirements.race_duels;
    var p = pctOf(rd.with_winner, rd.all_duels);
    var share = s.share(p, fmt.pct(p));
    var dl = el("dl", { "class": "drv-rules" });
    s.rules.forEach(function (r) {
      dl.appendChild(el("div", {}, [el("dt", { text: r[0] }), el("dd", { text: r[1] })]));
    });
    var ul = el("ul", { "class": "drv-limits" });
    s.limits.forEach(function (l) {
      ul.appendChild(el("li", {}, [el("b", { text: l[0] }), el("span", { text: typeof l[1] === "function" ? l[1](share) : l[1] })]));
    });
    return el("section", { "class": "drv-rulebox drv-tile", "aria-labelledby": "drv-rules-title" }, [
      el("p", { "class": "eyebrow", text: s.rulesEyebrow }),
      el("h3", { "class": "drv-h", id: "drv-rules-title", text: s.rulesTitle }),
      dl,
      el("h3", { "class": "drv-h", text: s.limitsTitle }),
      ul
    ]);
  }

  // ---------- 8. Everything ----------
  function draw() {
    if (!D) return;
    var scroll = body.querySelector(".drv-list");
    var keep = scroll ? scroll.scrollTop : 0;
    body.textContent = "";
    body.appendChild(drawPath());
    body.appendChild(el("div", { "class": "drv-grid" }, [drawRanking(), drawSurprises(), drawRules()]));
    var list = body.querySelector(".drv-list");
    if (list) list.scrollTop = keep;
  }

  var base = "drivers/data/";
  Promise.all(["rankings.json", "drivers.json", "key_figures.json", "robustness.json", "race_retirements.json"]
    .map(function (f) { return P.getJSON(base + f); }))
    .then(function (f) {
      var details = { qualifying: {}, race: {} };
      f[1].forEach(function (d) { details[d.session][d.driver] = d; });
      D = { rankings: f[0], details: details, key: f[2], robustness: f[3], retirements: f[4] };
      draw();
    })
    .catch(function (err) {
      console.warn("Drivers:", err);
      P.pending(body);
    });

  P.onLang(draw);
})();
