/* =====================================================================
   h2h-data.js: loads and prepares the data of the "Cara a cara" page.

   Sources (no number is written by hand on this page):
   - data/cards.json                     27 driver cards (notebook 02b)
   - data/texts.json                     "En pocas palabras" and quote (empty = pending)
   - ../drivers/data/elo_seasons_27.json Elo at the end of each season (notebook 02)
   - ../drivers/data/rankings.json       combined ranking: the "#X del ranking"

   Gives window.H2H:
   - H2H.load() -> Promise; then H2H.drivers (sorted by surname), H2H.byId, H2H.max
   - H2H.t(key, vars), H2H.lang(), H2H.country(id), H2H.gp(name)
   - formatters: H2H.pct(v), H2H.num(v), H2H.signed(v), H2H.age(v)
   - images: H2H.face(id), H2H.body(id), H2H.icon(kind) -> { src, srcset }
   - winner rules for the head to head: H2H.METRICS and H2H.winners(ids, key)
   ===================================================================== */
(function () {
  "use strict";

  var H2H = window.H2H = window.H2H || {};
  var I18N = window.H2H_I18N;

  // ---------- 1. Language and texts ----------
  H2H.lang = function () {
    var l = window.SiteNav && window.SiteNav.lang;
    return I18N.text[l] ? l : "es";
  };
  // t("key", {n: 3}) -> text with {n} replaced; falls back to Spanish.
  H2H.t = function (key, vars) {
    var s = I18N.text[H2H.lang()][key];
    if (s === undefined) s = I18N.text.es[key];
    if (s === undefined) return key;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    return s;
  };
  H2H.country = function (id) { return I18N.countries[H2H.lang()][id] || id; };
  H2H.gp = function (name) { return I18N.gp[H2H.lang()][name] || name; };
  // Short GP name for tight places: "GP de Bélgica" / "Belgian GP" / "GP de Belgique" → the place only.
  // Long Beach hosted the "United States GP West": its short name is the place, in every language.
  var GP_PLACE = { "United States GP West": "Long Beach" };
  H2H.gpShort = function (name) { return GP_PLACE[name] || H2H.gp(name).replace(I18N.gpShort[H2H.lang()], ""); };

  // ---------- 2. Number formats ----------
  // ES and FR: decimal comma and a space before %; EN: point, no space.
  function dec(v) {
    var s = String(v);
    return H2H.lang() === "en" ? s : s.replace(".", ",");
  }
  H2H.num = function (v) { return v == null ? "—" : dec(v); };
  H2H.pct = function (v) { return v == null ? "—" : dec(v) + (H2H.lang() === "en" ? "%" : " %"); };
  // Signed number with a real minus sign and always one decimal: +1,0 / −0,4 / 0,0
  H2H.signed = function (v) {
    if (v == null) return "—";
    return (v > 0 ? "+" : v < 0 ? "−" : "") + dec(Math.abs(v).toFixed(1));
  };
  // Ages: always whole years (years completed), never decimals.
  H2H.age = function (v) { return v == null ? null : Math.floor(v); };

  // ---------- 3. Images (built by src/make_head_to_head_images.py) ----------
  function pair(folder, name) {
    var base = "img/" + folder + "/" + name;
    return { src: base + ".webp", srcset: base + ".webp 1x, " + base + "@2x.webp 2x" };
  }
  H2H.face = function (id) { return pair("faces", id); };
  H2H.body = function (id) { return pair("bodies", id); };
  // kind: "street" | "permanent"; follows the site theme.
  H2H.icon = function (kind) {
    var night = document.documentElement.dataset.theme === "dark";
    return pair("icons", "icon-" + kind + "-" + (night ? "night" : "day"));
  };

  // ---------- 4. Flags and colours ----------
  // Flags: SVG files of flag-icons (MIT, see img/flags/LICENSE), only the
  // nationalities of the 27 drivers, named by ISO 3166 code. Not emoji: Windows
  // shows emoji flags as two letters.
  var ISO = {
    argentina: "ar", australia: "au", austria: "at", brazil: "br", finland: "fi", france: "fr",
    germany: "de", monaco: "mc", netherlands: "nl", spain: "es", sweden: "se", "united-kingdom": "gb"
  };
  H2H.flag = function (countryId) { return ISO[countryId] ? "img/flags/" + ISO[countryId] + ".svg" : null; };

  // Team colours: plain colours for the dots of "Su camino" (no logos).
  H2H.TEAM_COL = {
    "ATS": "#d8c24a", "Alfa Romeo": "#9b2335", "Alpine": "#3a78c9", "Arrows": "#e07a3f",
    "Aston Martin": "#2f6e5c", "BAR": "#b8bcc4", "BMW Sauber": "#4a76b5", "BRM": "#4f6e4a",
    "Benetton": "#3aa36a", "Brabham": "#3e5fa3", "Brawn": "#c4d64f", "Ensign": "#d14b4b",
    "Ferrari": "#cc3a3a", "Fittipaldi": "#d8b24a", "Honda": "#c8c8cc", "Jaguar": "#2f6b48",
    "Jordan": "#e6c13d", "Lotus": "#2f6045", "March": "#e46b4b", "Maserati": "#a33b3b",
    "Matra": "#3c64b0", "McLaren": "#e08a2e", "Mercedes": "#3fa79c", "Minardi": "#4a4a52",
    "Prost": "#3c5fb0", "Red Bull": "#2c3e7d", "Renault": "#e3c23a", "Sauber": "#4b7bb6",
    "Stewart": "#d9dde2", "Theodore": "#7a5aa8", "Toleman": "#6aa0d8", "Toro Rosso": "#314a8a",
    "Tyrrell": "#2f4f8f", "Williams": "#3366b2", "Wolf": "#3b3b6b"
  };
  // Each driver's colour on their card (badge, tints, curve, bars).
  // DESIGN DECISION, NOT DATA: the team each driver is most associated with,
  // chosen by hand (e.g. Senna -> McLaren, even though he also drove for Toleman,
  // Lotus and Williams). It does not come from cards.json and no figure depends on
  // it. To change a colour, change the team here; colours are in TEAM_COL above.
  var DRIVER_TEAM = {
    "alain-prost": "McLaren", "ayrton-senna": "McLaren", "carlos-sainz-jr": "Ferrari",
    "charles-leclerc": "Ferrari", "emerson-fittipaldi": "Lotus", "fernando-alonso": "Renault",
    "george-russell": "Mercedes", "gerhard-berger": "Ferrari", "jackie-stewart": "Tyrrell",
    "jean-alesi": "Ferrari", "jenson-button": "Brawn", "jim-clark": "Lotus",
    "juan-manuel-fangio": "Mercedes", "keke-rosberg": "Williams", "kimi-raikkonen": "Ferrari",
    "lando-norris": "McLaren", "lewis-hamilton": "Mercedes", "mark-webber": "Red Bull",
    "max-verstappen": "Red Bull", "michael-schumacher": "Ferrari", "nelson-piquet": "Brabham",
    "nico-rosberg": "Mercedes", "nigel-mansell": "Williams", "niki-lauda": "Ferrari",
    "ronnie-peterson": "Lotus", "rubens-barrichello": "Ferrari", "sebastian-vettel": "Red Bull"
  };
  // Colours of the 2-4 slots in the head to head (from the mockup).
  // A colour that reads on the glass: darkened by day / lightened at night in small
  // steps until its luminance passes a fixed limit (same idea as --cl in h2h.css).
  H2H.readable = function (hex, night) {
    var n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
    var lum = function (v) { return v.reduce(function (s, x, i) { x /= 255; x = x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); return s + x * [0.2126, 0.7152, 0.0722][i]; }, 0); };
    for (var k = 0; k < 12 && (night ? lum(c) < 0.32 : lum(c) > 0.13); k++)
      c = c.map(function (x) { return Math.round(night ? x + (255 - x) * 0.12 : x * 0.9); });
    return "rgb(" + c.join(",") + ")";
  };
  H2H.SLOT = ["#d63f4c", "#2f6fd0", "#d98a1c", "#13958a"];

  // ---------- 5. Loading ----------
  function getJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + ": " + r.status);
      return r.json();
    });
  }

  // Best stage: the best average over 5 consecutive seasons (rows), the same window
  // as the ranking (notebook 02, Decision 7). null with fewer than 5 seasons.
  function bestWindow(pts) {
    var W = 5, best = null;
    for (var i = W - 1; i < pts.length; i++) {
      var sum = 0;
      for (var j = i - W + 1; j <= i; j++) sum += pts[j][1];
      if (!best || sum / W > best.avg) best = { avg: sum / W, from: pts[i - W + 1][0], to: pts[i][0] };
    }
    return best;
  }

  // Rank among the 27: 1 + how many are strictly better (ties share the place).
  function rankOf(list, get, d) {
    var v = get(d);
    if (v == null) return null;
    return 1 + list.filter(function (x) { var w = get(x); return w != null && w > v; }).length;
  }

  H2H.load = function () {
    return Promise.all([
      getJSON("data/cards.json"),
      getJSON("data/texts.json"),
      getJSON("../drivers/data/elo_seasons_27.json"),
      getJSON("../drivers/data/rankings.json")
    ]).then(function (res) {
      var cards = res[0], texts = res[1], elo = res[2], rankings = res[3];

      var rank = {};
      rankings.combined.forEach(function (r) { rank[r.driver] = r.position; });

      var series = {};
      elo.forEach(function (r) {
        var s = series[r.driver] || (series[r.driver] = { q: [], r: [] });
        s[r.session === "qualifying" ? "q" : "r"].push([r.year, r.elo]);
      });

      // Surnames: last word of the name, without "Jr."
      cards.forEach(function (d) {
        var parts = d.name.replace(/ Jr\.?$/, "").split(" ");
        d.last = parts[parts.length - 1];
        d.first = parts.slice(0, -1).join(" ");
      });
      // Short label in the carousel: the surname, with the initial when two share it.
      cards.forEach(function (d) {
        var same = cards.filter(function (x) { return x.last === d.last; }).length > 1;
        d.short = same ? d.first.charAt(0) + ". " + d.last : d.last;
      });

      cards.forEach(function (d) {
        var s = series[d.id] || { q: [], r: [] };
        s.q.sort(function (a, b) { return a[0] - b[0]; });
        s.r.sort(function (a, b) { return a[0] - b[0]; });
        d.elo = s;
        d.window = { q: bestWindow(s.q), r: bestWindow(s.r) };
        d.rank = rank[d.id] || null;
        d.color = H2H.TEAM_COL[DRIVER_TEAM[d.id]] || "#b8323f";
        d.teamList = d.teams.split(" → ");
        d.text = texts[d.id] || null;
      });
      // Rank of the best comeback (cards.json has no field for it).
      cards.forEach(function (d) {
        d.bestGainedRank = rankOf(cards, function (x) { return x.bestGained; }, d);
      });

      H2H.drivers = cards.slice().sort(function (a, b) {
        return (a.last + " " + a.first).localeCompare(b.last + " " + b.first, "es");
      });
      H2H.byId = {};
      cards.forEach(function (d) { H2H.byId[d.id] = d; });

      // Bar scales: the largest value among the 27, so the longest bar is that driver.
      function max(f) { return Math.max.apply(null, cards.map(function (d) { return d[f] || 0; })); }
      H2H.max = {
        crashPct: max("crashPct"), failurePct: max("failurePct"),
        palmares: Math.max(max("winsPct"), max("podiumsPct"), max("polesPct"), max("fastestLapsPct"))
      };
      return H2H;
    });
  };

  // ---------- 6. Winner rules (the 🏁 in the head to head) ----------
  // show: the field displayed; decide: the field that picks the winner;
  // low: the smallest value wins (ages: the youngest).
  // Pole conversion and circuit types are decided by the Bayesian average (…Adj),
  // while the real % is shown.
  H2H.METRICS = {
    crashPct:     { show: "crashPct",     decide: "crashPct" },     // percances: who has more
    failurePct:   { show: "failurePct",   decide: "failurePct" },
    bestGained:   { show: "bestGained",   decide: "bestGained" },
    poleConv:     { show: "poleConvPct",  decide: "poleConvAdj" },
    avgGained:    { show: "avgGained",    decide: "avgGained" },
    ageFirstWin:  { show: "ageFirstWin",  decide: "ageFirstWin",   low: true },
    ageFirstPole: { show: "ageFirstPole", decide: "ageFirstPole",  low: true },
    ageFirstTitle:{ show: "ageFirstTitle",decide: "ageFirstTitle", low: true },
    street:       { show: "streetWinPct", decide: "streetWinAdj" },
    permanent:    { show: "permWinPct",   decide: "permWinAdj" },
    winsPct:      { show: "winsPct",      decide: "winsPct" },
    podiumsPct:   { show: "podiumsPct",   decide: "podiumsPct" },
    polesPct:     { show: "polesPct",     decide: "polesPct" },
    titles:       { show: "titles",       decide: "titles" },
    // Palmarés "Totales" (phones): counts instead of % per race
    wins:         { show: "wins",         decide: "wins" },
    podiums:      { show: "podiums",      decide: "podiums" },
    poles:        { show: "poles",        decide: "poles" }
  };
  // Ids of the winners of one metric (ties: all of them; no data: not a candidate).
  // Ages are shown in whole years, but the winner is decided with the exact age
  // (decimals): there is only a tie when the exact ages are equal.
  H2H.winners = function (ids, key) {
    var m = H2H.METRICS[key];
    var val = function (id) { return H2H.byId[id][m.decide]; };
    var vals = ids.map(val).filter(function (v) { return v != null; });
    if (!vals.length) return [];
    var best = m.low ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
    if (!m.low && best <= 0 && key === "titles") return [];   // nobody has a title
    return ids.filter(function (id) { return val(id) === best; });
  };
})();
