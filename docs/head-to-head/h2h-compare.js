/* =====================================================================
   h2h-compare.js: the head to head of 2-4 drivers (cara a cara).

   H2H.Compare.render(root, ids, opts)
     opts.desk      wide screens: everything at once, one screen (12-column grid)
     opts.onRemove  called with an id when a slot's × is pressed (wide screens)

   Phones: tabs (Ritmo, Percances, Remontadas, Hitos, Trazados, Palmarés), one at a
   time, and "Próximamente" as loose text over the background.
   Wide screens: row 1 slots + Ritmo; row 2 Remontadas + Hitos; row 3 Percances,
   Palmarés, Trazados with the "Próximamente" window cut out below it.

   Winners (🏁): H2H.winners() in h2h-data.js. The flag goes in the line, right after
   the winning value, so it never covers text; the winner's box also gets a soft
   tint of its colour (.is-win).
   Each driver's colour is its slot colour (--c, inline); --cl is lighter at night.
   ===================================================================== */
(function () {
  "use strict";

  var H2H = window.H2H, Card = H2H.Card, esc = Card.esc, add = Card.add;
  var t = function (k, v) { return H2H.t(k, v); };
  var TABS = ["ritmo", "percances", "remontadas", "hitos", "trazados", "palmares"];
  // View state kept across re-renders (selection, language, theme changes).
  // mode: Palmarés on phones, "pct" (per race) or "tot" (counts).
  var state = { tab: "ritmo", session: "q", axis: "year", how: false, age: "", mode: "pct" };

  // ---------- Helpers ----------
  function night() { return document.documentElement.dataset.theme === "dark"; }
  // Slot colour as drawn in SVG: readable on the glass (same idea as --cl).
  function lc(k) { return H2H.readable(H2H.SLOT[k], night()); }
  function cvar(k) { return ' style="--c:' + H2H.SLOT[k] + '"'; }
  // The 🏁: always in the flow of the line, right after the winning value, so it never covers text.
  function flag(on) { return on ? '<span class="stamp" role="img" aria-label="' + esc(t("winner")) + '">🏁</span>' : ""; }
  function r1(v) { return Math.round(v * 10) / 10; }
  // Winner flags for one metric: an array of booleans in slot order.
  function wins(ids, key) {
    var w = H2H.winners(ids, key);
    return ids.map(function (id) { return w.indexOf(id) >= 0; });
  }
  function title(label, titleTxt, lead) { return Card.head(label, titleTxt, lead); }
  function shortGp(name) { return H2H.gpShort(name); }

  // ---------- Ritmo: Elo curves of everyone ----------
  function ritmoControls() {
    return '<div class="seg-row">' +
      '<span class="seg seg--color">' +
      '<button type="button" data-act="sess" data-v="q" aria-pressed="' + (state.session === "q") + '">' + t("quali") + '</button>' +
      '<button type="button" data-act="sess" data-v="r" aria-pressed="' + (state.session === "r") + '">' + t("race") + '</button></span>' +
      '<span class="seg seg--grey">' +
      '<button type="button" data-act="axis" data-v="year" aria-pressed="' + (state.axis === "year") + '">' + t("year") + '</button>' +
      '<button type="button" data-act="axis" data-v="career" aria-pressed="' + (state.axis === "career") + '">' + t("season") + '</button></span></div>';
  }
  function ritmoLegend(ids) {
    return '<div class="legend">' + ids.map(function (id, k) {
      var d = H2H.byId[id], ok = d.elo[state.session].length > 0;
      return '<span class="legend__item"' + cvar(k) + '>' + Card.img(H2H.face(id), "legend__face") +
        esc(ok ? d.short : t("no_curve_short", { name: d.short })) + '</span>';
    }).join("") + '</div>';
  }
  // Draws at the SVG's real size (no distortion), so it is called after insertion.
  function drawRitmo(svg, ids, desk) {
    var W = Math.max(200, svg.clientWidth), H = Math.max(90, svg.clientHeight);
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = "";
    var sers = ids.map(function (id, k) {
      return { k: k, pts: H2H.byId[id].elo[state.session].map(function (p, i) { return { x: state.axis === "year" ? p[0] : i + 1, y: p[1] }; }) };
    }).filter(function (s) { return s.pts.length; });
    if (!sers.length) return;
    var xs = [], ys = [];
    sers.forEach(function (s) { s.pts.forEach(function (p) { xs.push(p.x); ys.push(p.y); }); });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    var y0 = Math.min.apply(null, ys) - 15, y1 = Math.max.apply(null, ys) + 15;
    var L = 34, R = W - 8, T = 6, B = H - 16;
    var X = function (v) { return L + (x1 === x0 ? 0.5 : (v - x0) / (x1 - x0)) * (R - L); };
    var Y = function (v) { return B - (v - y0) / (y1 - y0) * (B - T); };
    for (var v = Math.ceil(y0 / 100) * 100; v <= y1; v += 100) {
      add(svg, "line", { x1: L - 4, x2: R, y1: r1(Y(v)), y2: r1(Y(v)), class: "grid-line" });
      add(svg, "text", { x: L - 7, y: r1(Y(v) + 3), "font-size": 9, "text-anchor": "end", class: "svg-soft mono" }, v);
    }
    var step = Math.max(1, Math.round((x1 - x0) / (desk ? 6 : 4)));
    for (var x = x0; x <= x1; x += step) {
      add(svg, "text", { x: r1(X(x)), y: H - 3, "font-size": 9, "text-anchor": "middle", class: "svg-soft mono" },
        state.axis === "year" ? x : t("season_tick", { n: x }));
    }
    sers.forEach(function (s) {
      var col = lc(s.k), pts = s.pts.map(function (p) { return r1(X(p.x)) + "," + r1(Y(p.y)); }).join(" ");
      add(svg, "polyline", { points: pts, fill: "none", stroke: col, "stroke-width": 7, "stroke-opacity": 0.18, "stroke-linejoin": "round", "stroke-linecap": "round" });
      add(svg, "polyline", { points: pts, fill: "none", stroke: col, "stroke-width": desk ? 2.4 : 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" });
      var last = s.pts[s.pts.length - 1];
      add(svg, "circle", { cx: r1(X(last.x)), cy: r1(Y(last.y)), r: 3.5, fill: col, stroke: "#fff", "stroke-width": 1.5 });
    });
  }

  // ---------- Percances: one white pill per driver with its two figures ----------
  function percances(ids, desk) {
    var groups = [["crashPct", "crashPct"], ["failurePct", "failurePct"]].map(function (g) {
      var vals = ids.map(function (id) { return H2H.byId[id][g[0]]; });
      return { vals: vals, max: Math.max.apply(null, vals) * 1.08, win: wins(ids, g[1]) };
    });
    function cell(gi, i) {
      var g = groups[gi], v = g.vals[i], w = g.max ? Math.max(2, v / g.max * 100) : 0;
      return '<div class="perc-cell' + (g.win[i] ? " is-win-txt" : "") + '"><span class="perc-val">' + H2H.pct(v) + flag(g.win[i]) + '</span>' +
        '<div class="bar bar--xs"><div style="width:' + w.toFixed(1) + '%"></div></div></div>';
    }
    return '<div class="perc-table">' +
      '<span></span><span class="perc-head"><strong>' + t("accidents") + '</strong><span>' + t("acc_lead") + '</span></span>' +
      '<span class="perc-head"><strong>' + t("setbacks") + '</strong><span>' + t("set_lead") + '</span></span>' +
      ids.map(function (id, i) {
        var d = H2H.byId[id];
        return '<div class="perc-row"' + cvar(i) + '><div class="who">' + Card.img(H2H.face(id), "who__face") + '<span>' + esc(d.short) + '</span></div>' +
          cell(0, i) + cell(1, i) + '</div>';
      }).join("") + '</div>';
  }

  // ---------- Remontadas ----------
  function arrows(ids) {
    var maxP = 20;
    ids.forEach(function (id) { maxP = Math.max(maxP, H2H.byId[id].bestFrom || 0); });
    var pos = function (p) { return (maxP - p) / (maxP - 1) * 100; };
    var win = wins(ids, "bestGained");
    return '<div class="arrows arrows--' + ids.length + '">' + ids.map(function (id, i) {
      var d = H2H.byId[id], a = pos(d.bestFrom), e = pos(d.bestTo);
      return '<div class="arrow' + (win[i] ? " is-win" : "") + '"' + cvar(i) + '>' +
        '<span class="arrow__name">' + esc(d.short) + '</span>' +
        '<div class="arrow__track"><span class="arrow__line"></span>' +
        '<span class="arrow__seg" style="left:' + r1(a) + '%;width:' + r1(Math.max(0, e - a)) + '%"></span>' +
        '<span class="arrow__dot" style="left:' + r1(a) + '%"></span><span class="arrow__head" style="left:' + r1(e) + '%"></span></div>' +
        '<span class="arrow__gain">+' + d.bestGained + flag(win[i]) + '</span>' +
        '<span class="arrow__sub">P' + d.bestFrom + ' → P' + d.bestTo + ' · ' + esc(shortGp(d.bestGP)) + ' ' + d.bestYear + '</span></div>';
    }).join("") + '</div>';
  }
  // Pole conversion rings: the real %, the 🏁 decided by poleConvAdj.
  function drawRings(svg, ids, desk) {
    var W = Math.max(150, svg.parentNode.clientWidth), n = ids.length;
    // One row whenever the % fits inside with its margin (font ≥ 9px, 4px each side) and
    // the rings keep ≥14px between them (winner's halo included); else 2×2.
    var longest = Math.max.apply(null, ids.map(function (id) { return H2H.pct(H2H.byId[id].poleConvPct).length; }));
    var needR = (longest * 0.56 * 9 + 8) / 2 + 2.5;                 // smallest radius for the % (thin 5px track)
    var rowR = function (cw) { return (cw - 14 - 2.75 - 5) / 2; };  // halo (sw/2 + 2 + its stroke) + 14px + neighbour's track
    var cols = (n > 2 && rowR(W / n) < needR) ? 2 : n,
        rowsN = Math.ceil(n / cols), cw = W / cols;
    var rr = n <= 2 ? Math.max(16, Math.min(44, cw / 2 - 18))
           : rowsN > 1 ? Math.max(16, Math.min(desk ? 20 : 34, cw / 2 - 18))
           : Math.min(34, rowR(cw));
    var sw = n > 2 && rowsN === 1 ? 5 : rr > 24 ? 8 : rr > 18 ? 6 : 5;
    var row3 = n > 2 && rowsN === 1;              // tight row: the 🏁 goes above the ring, not beside it
    var top = row3 ? 22 : n > 3 ? 4 : 8, C = 2 * Math.PI * rr, cellH = rr * 2 + 34 + top;   // 4 drivers: tighter rows
    var win = wins(ids, "poleConv");
    svg.innerHTML = "";
    svg.setAttribute("viewBox", "0 0 " + W + " " + rowsN * cellH);
    svg.setAttribute("height", rowsN * cellH);
    ids.forEach(function (id, i) {
      var d = H2H.byId[id], col = lc(i), raw = H2H.SLOT[i];
      var cx = cw * (i % cols) + cw / 2, cy = Math.floor(i / cols) * cellH + rr + top, pc = d.poles ? d.polesWon / d.poles : 0;
      if (win[i]) add(svg, "circle", { cx: r1(cx), cy: r1(cy), r: r1(rr + sw / 2 + 2), fill: raw, "fill-opacity": night() ? 0.22 : 0.13, stroke: raw, "stroke-opacity": 0.5, "stroke-width": 1.5 });
      add(svg, "circle", { cx: r1(cx), cy: r1(cy), r: rr, fill: "none", "stroke-width": sw, class: "ring-track" });
      add(svg, "circle", { cx: r1(cx), cy: r1(cy), r: rr, fill: "none", stroke: col, "stroke-width": sw, "stroke-linecap": "round",
        "stroke-dasharray": r1(pc * C) + " " + r1(C), transform: "rotate(-90 " + r1(cx) + " " + r1(cy) + ")" });
      var lbl = H2H.pct(d.poleConvPct), inner = 2 * (rr - sw / 2) - 8;   // 4px margin each side
      var fs = Math.max(9, Math.min(rr > 38 ? 19 : rr > 24 ? 15 : rr > 18 ? 12 : 10, inner / (lbl.length * 0.56)));
      add(svg, "text", { x: r1(cx), y: r1(cy + fs * 0.36), "font-size": r1(fs), "text-anchor": "middle", "font-weight": 700, class: "svg-ink" }, lbl);
      add(svg, "text", { x: r1(cx), y: r1(cy + rr + 17), "font-size": 10.5, "text-anchor": "middle", "font-weight": 700, fill: col, class: "sans" }, d.short);
      add(svg, "text", { x: r1(cx), y: r1(cy + rr + 29), "font-size": 9, "text-anchor": "middle", class: "svg-soft" }, t("poles_short", { a: d.polesWon, b: d.poles }));
      // 🏁 just outside the ring's top-right, clear of the ring and of the % inside
      var fx = row3 ? cx + rr * 0.5 : cx + rr + sw / 2 + 11, fy = row3 ? cy - rr - sw / 2 - 5 : cy - rr * 0.55;
      if (win[i]) add(svg, "text", { x: r1(fx), y: r1(fy), "font-size": 13, "text-anchor": "middle", transform: "rotate(14 " + r1(fx) + " " + r1(fy) + ")" }, "🏁");
    });
  }
  // Average places gained: a counter of digit tiles.
  function counter(ids) {
    var win = wins(ids, "avgGained");
    return '<div class="counter counter--' + ids.length + '">' + ids.map(function (id, i) {
      var s = H2H.signed(H2H.byId[id].avgGained);
      return '<div class="count' + (win[i] ? " is-win" : "") + '"' + cvar(i) + '><span class="count__name wrap-flag"><span>' + esc(H2H.byId[id].short) + '</span>' + flag(win[i]) + '</span>' +
        '<span class="count__digits">' + s.split("").map(function (ch) {
          return /[0-9+−-]/.test(ch) ? '<span class="digit">' + ch + '</span>' : '<span class="digit-sep">' + ch + '</span>';
        }).join("") + '</span></div>';
    }).join("") + '</div>';
  }

  // ---------- Hitos: ages (whole years; the youngest wins) + "A tu edad" ----------
  function hitos(ids, desk) {
    var rows = [["first_win", "ageFirstWin"], ["first_pole", "ageFirstPole"], ["first_title", "ageFirstTitle"]];
    return '<div class="ages-table">' + rows.map(function (r) {
      var win = wins(ids, r[1]);
      return '<div class="ages-row"><span class="ages-row__label">' + t(r[0]) + '</span><div class="ages-cells ages-cells--' + ids.length + '">' +
        ids.map(function (id, i) {
          var a = H2H.age(H2H.byId[id][r[1]]);
          return '<div class="age-cell' + (win[i] ? " is-win" : "") + '"' + cvar(i) + '>' +
            (desk ? "" : '<span class="age-cell__who">' + esc(H2H.byId[id].short) + '</span>') +
            '<span class="age-cell__val wrap-flag"><span class="nw">' + (a == null ? "—" : a + ' <span class="unit">' + t("years_unit") + '</span>') + '</span>' + flag(win[i]) + '</span></div>';
        }).join("") + '</div></div>';
    }).join("") + '</div>';
  }
  function ageGame(ids, desk) {
    return '<div class="age-game">' +
      '<div class="age-game__top"><strong>' + t("age_game") + '</strong>' +
      '<label class="age-game__field"><span>' + t(desk ? "your_age" : "your_age_long") + '</span>' +
      '<input type="number" min="10" max="99" step="1" inputmode="numeric" placeholder="27" value="' + esc(state.age) + '" data-age></label></div>' +
      '<div class="age-game__lines" aria-live="polite">' + ageLines(ids, desk) + '</div></div>';
  }
  // Counts events before turning A+1 ("27" means "while 27 years old").
  function ageLines(ids, desk) {
    var A = parseFloat(String(state.age).replace(",", "."));
    if (!(A > 0)) return "";
    var lim = Math.floor(A) + 1, cnt = function (l) { return l.filter(function (x) { return x < lim; }).length; };
    var pl = function (k, a, b) { return k + " " + t(k === 1 ? a : b); };
    var html = ids.map(function (id, i) {
      var d = H2H.byId[id];
      return '<div class="age-line"' + cvar(i) + '><span class="age-line__dot"></span><span><strong>' + esc(d.short) + '</strong> ' +
        esc(t("age_line", { w: pl(cnt(d.winAges), "win_1", "win_n"), p: pl(cnt(d.poleAges), "pole_1", "pole_n"), t: pl(cnt(d.titleAges), "title_1", "title_n") })) + '</span></div>';
    }).join("");
    if (!desk) {
      var n = H2H.drivers.filter(function (d) { return cnt(d.winAges) > 0; }).length;
      html += '<p class="muted-xs">' + esc(t("age_total", { n: n, a: Math.floor(A) })) + '</p>';
    }
    return html;
  }

  // ---------- Trazados: real %, winner by streetWinAdj / permWinAdj ----------
  function trazados(ids) {
    var ws = wins(ids, "street"), wp = wins(ids, "permanent");
    function box(pct, w, n, on) {
      return '<span class="tra-box' + (on ? " is-win" : "") + '"><span class="tra-box__val">' + H2H.pct(pct) + flag(on) + '</span>' +
        '<span class="tra-box__sub">' + esc(t("races_short", { a: w, b: n })) + '</span></span>';
    }
    return '<div class="tra-table"><span></span><span class="tra-head">' + t("street") + '</span><span class="tra-head">' + t("perm_short") + '</span>' +
      ids.map(function (id, i) {
        var d = H2H.byId[id];
        return '<span class="tra-name"' + cvar(i) + '>' + esc(d.short) + '</span>' +
          '<span class="tra-cell"' + cvar(i) + '>' + box(d.streetWinPct, d.streetWins, d.streetStarts, ws[i]) + '</span>' +
          '<span class="tra-cell"' + cvar(i) + '>' + box(d.permWinPct, d.permWins, d.permStarts, wp[i]) + '</span>';
      }).join("") + '</div>';
  }

  // ---------- Palmarés: bars per race (or totals, phones only) + titles ----------
  function drawPalmares(svg, ids, desk) {
    var W = Math.max(200, svg.parentNode.clientWidth), n = ids.length;
    var base = 132, hMax = 92;
    if (desk) {   // fit the free height of the box: value (12) + 🏁 (14) above the tallest bar, labels (22) below
      var cs = getComputedStyle(svg.parentNode), H = svg.parentNode.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      base = Math.max(70, H - 22); hMax = base - 30;
    }
    var tot = !desk && state.mode === "tot";
    // [label key, field shown and used for the 🏁]
    var groups = tot ? [["wins", "wins"], ["podiums", "podiums"], ["poles", "poles"]]
                     : [["wins", "winsPct"], ["podiums", "podiumsPct"], ["poles", "polesPct"]];
    var mx = 1;
    ids.forEach(function (id) { groups.forEach(function (g) { mx = Math.max(mx, H2H.byId[id][g[1]] || 0); }); });
    var gw = W / 3, bw = Math.min(18, (gw - 16) / n - 4);
    svg.innerHTML = "";
    svg.setAttribute("viewBox", "0 0 " + W + " " + (base + 22));
    svg.setAttribute("height", base + 22);
    groups.forEach(function (g, gi) {
      var gx = gi * gw + gw / 2, totalW = n * bw + (n - 1) * 4, win = wins(ids, g[1]);
      ids.forEach(function (id, i) {
        var v = H2H.byId[id][g[1]] || 0, hh = v / mx * hMax, x = gx - totalW / 2 + i * (bw + 4);
        add(svg, "rect", { x: r1(x), y: r1(base - hh), width: r1(bw), height: r1(hh), rx: 4, fill: lc(i), opacity: 0.9 });
        add(svg, "text", { x: r1(x + bw / 2), y: r1(base - hh - 4), "font-size": 8.5, "text-anchor": "middle", "font-weight": 700, fill: lc(i), class: "mono" }, Math.round(v));
        if (win[i] && v > 0) add(svg, "text", { x: r1(x + bw / 2), y: r1(base - hh - 15), "font-size": 10, "text-anchor": "middle" }, "🏁");
      });
      add(svg, "text", { x: r1(gx), y: base + 14, "font-size": 10, "text-anchor": "middle", "font-weight": 600, class: "svg-ink" }, t(g[0]) + (tot ? "" : " %"));
    });
    add(svg, "line", { x1: 0, x2: W, y1: base, y2: base, class: "grid-line" });
  }
  function titles(ids, compact) {
    var win = wins(ids, "titles");
    return '<div class="titles"><strong class="titles__label">' + t("world_titles") + '</strong><div class="titles__list">' +
      ids.map(function (id, i) {
        var d = H2H.byId[id];
        // Compact chip (colour dot + number), all in one row; the name goes in title and
        // aria-label. Used with 3-4 drivers, and on wide screens always (the Palmarés box is
        // too narrow for two chips with names in one row). Phones, 2 drivers: chips with names.
        if (ids.length > 2 || compact) {
          var lbl = d.short + ": " + d.titles + (win[i] ? " · " + t("winner") : "");
          return '<span class="title-pill title-pill--dot' + (win[i] ? " is-win" : "") + '"' + cvar(i) + ' role="img" title="' + esc(d.short) + '" aria-label="' + esc(lbl) + '">' +
            '<span class="title-pill__dot" aria-hidden="true"></span><span class="title-pill__n" aria-hidden="true">' + d.titles + '</span>' +
            (win[i] ? '<span class="stamp" aria-hidden="true">🏁</span>' : "") + '</span>';
        }
        return '<span class="title-pill' + (win[i] ? " is-win" : "") + '"' + cvar(i) + '>' + esc(d.short) +
          '<span class="title-pill__n">' + d.titles + '</span>' + flag(win[i]) + '</span>';
      }).join("") + '</div></div>';
  }

  // ---------- Phones: tabs ----------
  var TAB_DEF = {
    ritmo: ["c_ritmo_title", "c_ritmo_lead", "how_ritmo"],
    percances: ["c_perc_title", "c_perc_lead", "how_percances"],
    remontadas: ["c_rem_title", "c_rem_lead", "how_remontadas"],
    hitos: ["c_hitos_title", "c_hitos_lead", "how_hitos"],
    trazados: ["c_tra_title", "", "how_trazados"],
    palmares: ["c_pal_title", "c_pal_lead", "how_palmares"]
  };

  function mobile(ids) {
    var tab = state.tab, def = TAB_DEF[tab], body = "";
    var tabs = '<div class="tabs" role="tablist">' + TABS.map(function (k) {
      return '<button type="button" role="tab" class="tab" data-act="tab" data-v="' + k + '" aria-selected="' + (k === tab) + '">' + t("tab_" + k) + '</button>';
    }).join("") + '</div>';
    var head = '<div class="cmp-head"><h3>' + t(def[0]) + '</h3>' +
      (def[1] || tab === "ritmo" ? '<p class="muted-sm">' + (def[1] ? t(def[1]) : "") + (tab === "ritmo" ? ' <a href="../drivers/report.html">' + t("more_info") + '</a>' : "") + '</p>' : "") +
      (tab !== "ritmo" ? '<button type="button" class="how-btn" data-act="how" aria-expanded="' + state.how + '">' + t(state.how ? "how_hide" : "how_label") + '</button>' +
        (state.how ? '<p class="how-box">' + t(def[2]) + '</p>' : "") : "") + '</div>';

    if (tab === "ritmo") {
      body = '<p class="muted-xs">' + t("axis_help") + '</p>' + ritmoControls() +
        '<div class="inner"><svg class="cmp-elo cmp-elo--m" role="img" aria-label="' + esc(t("chart_aria", { name: names(ids) })) + '"></svg></div>' + ritmoLegend(ids);
    } else if (tab === "percances") {
      body = '<div class="inner">' + percances(ids, false) + '</div>';
    } else if (tab === "remontadas") {
      body = '<div class="inner"><strong class="sec-title">' + t("q_best") + '</strong>' + arrows(ids) + '</div>' +
        '<div class="inner inner--pop"><strong class="sec-title">' + t("q_poles") + '</strong><svg class="rings" aria-hidden="true"></svg>' +
        Card.bayes("pole", t("bayes_ranking"), t("bayes_pole_cmp")) + '</div>' +
        '<div class="inner"><div class="sec-head"><strong class="sec-title">' + t("q_avg") + '</strong><p class="sec-lead">' + t("avg_lead") + '</p></div>' + counter(ids) + '</div>';
    } else if (tab === "hitos") {
      body = '<div class="inner">' + hitos(ids, false) + ageGame(ids, false) + '</div>';
    } else if (tab === "trazados") {
      body = '<div class="inner inner--pop">' + trazados(ids) + Card.bayes("tra", t("bayes_winner"), t("bayes_tra_cmp")) + '</div>';
    } else {
      body = '<div class="mode-row">' +
        '<button type="button" class="tab" data-act="mode" data-v="pct" aria-pressed="' + (state.mode === "pct") + '">' + t("by_race") + '</button>' +
        '<button type="button" class="tab" data-act="mode" data-v="tot" aria-pressed="' + (state.mode === "tot") + '">' + t("totals") + '</button></div>' +
        '<div class="inner"><svg class="pal-chart" aria-hidden="true"></svg>' + titles(ids) + '</div>';
    }
    return '<div class="cmp-m">' + tabs + '<div class="cmp-panel">' + head + body + '</div>' +
      '<p class="soon-text">' + t("soon") + '</p></div>';
  }

  // ---------- Wide screens: one-screen grid ----------
  function desktop(ids) {
    var n = ids.length;
    var slots = '<div class="d-slots">' + ids.map(function (id, k) {
      var d = H2H.byId[id];
      return '<button type="button" class="slot slot--d" data-remove="' + id + '"' + cvar(k) + ' aria-label="' + esc(t("remove", { name: d.name })) + '">' +
        Card.img(H2H.body(id), "fig slot__fig") + '<span class="slot__name">' + esc(d.short) + '</span><span class="slot__x" aria-hidden="true">×</span></button>';
    }).join("") + '</div>';
    var ritmo = '<div class="d-box d-frost d-ritmo"><div class="d-ritmo__chart">' +
      '<svg class="cmp-elo" role="img" aria-label="' + esc(t("chart_aria", { name: names(ids) })) + '"></svg></div>' +
      '<div class="d-ritmo__text"><span class="eyebrow">' + t("s_ritmo") + '</span><strong class="sec-title">' + t("c_ritmo_title") + '</strong>' +
      '<p class="sec-lead">' + t("c_ritmo_lead") + ' <a href="../drivers/report.html">' + t("more_info") + '</a></p>' + ritmoControls() + '</div></div>';

    return '<div class="cmp-d cmp-d--' + n + '">' +
      '<div class="d-row1">' + slots + ritmo + '</div>' +
      '<div class="d-box d-light d-rem">' + title(t("s_remontadas"), t("c_rem_title")) +
      '<div class="d-rem__cols"><div class="d-rem__col"><strong class="q">' + t("q_best") + '</strong>' + arrows(ids) + '</div>' +
      '<div class="d-rem__col d-rem__col--sep"><strong class="q">' + t("q_poles") + '</strong><div class="d-rings"><svg class="rings" aria-hidden="true"></svg></div>' +
      Card.bayes("pole", t("bayes_ranking"), t("bayes_pole_cmp")) + '</div>' +
      '<div class="d-rem__col d-rem__col--sep"><strong class="q">' + t("q_avg") + '<span>' + t("avg_lead") + '</span></strong>' + counter(ids) + '</div></div></div>' +
      '<div class="d-box d-tint d-hitos">' + title(t("s_hitos"), t("c_hitos_title")) + hitos(ids, true) + ageGame(ids, true) + '</div>' +
      '<div class="d-box d-clear d-perc">' + title(t("s_percances"), t("c_perc_title"), t("c_perc_lead")) + percances(ids, true) + '</div>' +
      '<div class="d-box d-blur d-pal">' + title(t("s_palmares"), t("c_pal_title"), t("c_pal_lead")) +
      '<div class="d-pal__chart"><svg class="pal-chart" aria-hidden="true"></svg></div>' + titles(ids, true) + '</div>' +
      '<div class="d-col3"><div class="d-box d-clear d-tra">' + title(t("s_trazados"), t("c_tra_title")) + trazados(ids) +
      Card.bayes("tra", t("bayes_winner"), t("bayes_tra_cmp")) + '</div>' +
      '<div class="cutout"><p>' + t("soon") + '</p></div></div>' +
      '</div>';
  }

  function names(ids) { return ids.map(function (id) { return H2H.byId[id].name; }).join(", "); }

  // ---------- Render ----------
  function render(root, ids, opts) {
    var desk = !!opts.desk;
    var oldTabs = root.querySelector(".tabs"), tabsX = oldTabs ? oldTabs.scrollLeft : 0;
    root.innerHTML = desk ? desktop(ids) : mobile(ids);
    // Phones: the tab bar stays where it was, and moves only as needed to show the chosen tab
    var tabs = root.querySelector(".tabs"), on = tabs && tabs.querySelector('[aria-selected="true"]');
    if (tabs) {
      tabs.scrollLeft = tabsX;
      if (on) {
        var l = on.offsetLeft - tabs.offsetLeft, r = l + on.offsetWidth, pad = 16;
        if (l - pad < tabs.scrollLeft) tabs.scrollLeft = l - pad;
        else if (r + pad > tabs.scrollLeft + tabs.clientWidth) tabs.scrollLeft = r + pad - tabs.clientWidth;
      }
    }
    draw(root, ids, desk);

    root.onclick = function (e) {
      var rm = e.target.closest("[data-remove]");
      if (rm && opts.onRemove) return opts.onRemove(rm.dataset.remove);
      var b = e.target.closest("[data-act]");
      if (!b) return;
      var act = b.dataset.act;
      if (act === "info") return Card.togglePop(b.parentNode, b.getAttribute("aria-expanded") !== "true");
      if (act === "close") return Card.togglePop(b.closest(".bayes"), false);
      if (act === "tab") { state.tab = b.dataset.v; state.how = false; }
      if (act === "how") state.how = !state.how;
      if (act === "sess") state.session = b.dataset.v;
      if (act === "axis") state.axis = b.dataset.v;
      if (act === "mode") state.mode = b.dataset.v;
      render(root, ids, opts);
    };
    // "A tu edad": only the lines change, so the input keeps focus.
    root.oninput = function (e) {
      if (!e.target.matches("[data-age]")) return;
      state.age = e.target.value;
      root.querySelector(".age-game__lines").innerHTML = ageLines(ids, desk);
    };
  }

  // SVG charts need the boxes' real sizes, so they are drawn after insertion.
  function draw(root, ids, desk) {
    root.querySelectorAll("svg.cmp-elo").forEach(function (s) { drawRitmo(s, ids, desk); });
    root.querySelectorAll("svg.rings").forEach(function (s) { drawRings(s, ids, desk); });
    root.querySelectorAll("svg.pal-chart").forEach(function (s) { drawPalmares(s, ids, desk); });
  }

  H2H.Compare = { render: render };
})();
