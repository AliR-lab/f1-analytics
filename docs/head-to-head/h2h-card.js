/* =====================================================================
   h2h-card.js: the card of ONE driver (la ficha).

   H2H.Card.render(root, id, opts)
     opts.desk     true in the dashboard (landscape, canvas scale >= 0.65): one grid, no flip
     opts.flipped  phones: false = front (figure, facts, road, words), true = back
     opts.animate  play the turn animation (on selection and on "Dar la vuelta")
     opts.onFlip   called by the "Dar la vuelta" button

   Inside the card, the Qualy/Carrera switch and the ⓘ cards update in place
   (no full re-render, so the turn animation does not replay).
   The driver colour comes in as CSS variables (--c, and --cl: lighter at night).
   ===================================================================== */
(function () {
  "use strict";

  var H2H = window.H2H;
  var t = function (k, v) { return H2H.t(k, v); };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c];
    });
  }
  function img(p, cls, extra) {
    return '<img class="' + cls + '" src="' + p.src + '" srcset="' + p.srcset + '" alt=""' + (extra || "") + '>';
  }

  // ---------- Small pieces ----------
  function head(label, title, lead) {
    return '<div class="sec-head"><span class="eyebrow">' + label + '</span>' +
      '<strong class="sec-title">' + title + '</strong>' +
      (lead ? '<p class="sec-lead">' + lead + '</p>' : "") + '</div>';
  }
  // Rank pill: big number + text in two lines (or one line: "wide").
  function rankPill(r, text, wide) {
    if (!r) return "";
    if (wide) return '<span class="rank-wide"><b>#' + r + '</b><span>' + esc(text) + '</span></span>';
    var w = text.split(" "), a = w.length > 2 ? w.slice(0, 2).join(" ") : w[0], b = w.length > 2 ? w.slice(2).join(" ") : w.slice(1).join(" ");
    return '<span class="rank-pill"><b>#' + r + '</b><span><span>' + esc(a) + '</span><span>' + esc(b) + '</span></span></span>';
  }
  function bar(v, max, cls) {
    var w = max ? Math.max(2, Math.min(100, (v || 0) / max * 100)) : 0;
    return '<div class="bar ' + (cls || "") + '"><div style="width:' + w.toFixed(1) + '%"></div></div>';
  }
  // "Ajuste bayesiano ⓘ" line with its floating card (hidden until clicked).
  // text: optional (the head to head passes its own wording).
  function bayes(kind, label, text) {
    var txt = text || t(kind === "pole" ? "bayes_pole_card" : "bayes_tra_card");
    return '<div class="bayes bayes--' + kind + '">' +
      '<button type="button" class="bayes__btn" data-act="info" data-info="' + kind + '" aria-expanded="false">' +
      esc(label) + ' <span class="info-dot" aria-hidden="true">i</span></button>' +
      '<div class="pop" role="dialog" aria-label="' + esc(t("bayes_head")) + '" hidden>' +
      '<div class="pop__head"><span>' + esc(t("bayes_head")) + '</span>' +
      '<button type="button" class="pop__x" data-act="close" aria-label="' + esc(t("close")) + '">×</button></div>' +
      '<p>' + esc(txt) + '</p></div></div>';
  }

  // Translation of the quote: a small outlined tag with the page language ("EN") glued to
  // the last word of the quote (they never split across lines). It opens one floating
  // pill, built on <body> by openTr() so no glass box clips it or sits on top of it.
  function trTag(text) {
    return '<button type="button" class="tr-btn" data-act="tr" aria-expanded="false" aria-label="' + esc(t("show_tr")) + '"' +
      ' data-tr="' + esc(text) + '"><span class="tr-tag" aria-hidden="true">' + esc(H2H.lang().toUpperCase()) + '</span></button>';
  }

  // ---------- Front ----------
  function facts(d, desk) {
    return '<div class="facts">' +
      (d.rank ? '<span class="rank-badge">' + esc(t("rank_eyebrow", { n: d.rank })) + '</span>' : "") +
      '<h2 class="facts__name">' + esc(d.first) + '<br>' + esc(d.last) + '</h2>' +
      '<span class="facts__nat">' + (H2H.flag(d.nationalityCountryId) ? '<img class="flag" src="' + H2H.flag(d.nationalityCountryId) + '" alt="" width="22" height="16">' : "") + esc(H2H.country(d.nationalityCountryId)) + '</span>' +
      '<span class="facts__line">' + esc(t("seasons_line", { n: d.seasons, a: d.firstYear, b: d.lastYear })) + '</span>' +
      '<span class="facts__line">' + esc(t("races_line", { n: d.starts })) + '</span></div>';
  }
  function road() {
    return '<span class="eyebrow">' + t("road") + '</span><svg class="road" data-road aria-hidden="true"></svg>';
  }
  function words(d, desk) {
    var tx = d.text || {}, lang = H2H.lang();
    var blurb = tx.blurb && (tx.blurb[lang] || tx.blurb.es);
    // Quote: always in its original language (q.lang); the source in the page language
    // (falls back to es), on one line under it. The translation opens in a floating pill
    // (same as the Bayesian ⓘ), only if the page is in another language and it exists.
    var q = tx.quote || {};
    var source = q.source && typeof q.source === "object" ? (q.source[lang] || q.source.es) : q.source;
    var src = [source, q.year].filter(Boolean).join(", ");
    var tr = q.lang && q.lang !== lang && q.translation && q.translation[lang];
    // «…last word» + tag in one unbreakable piece
    function quoteText(text, tr) {
      var cut = text.replace(/\s+$/, "").search(/\S+$/);
      return t("q_open") + esc(text.slice(0, cut)) + '<span class="nw">' + esc(text.slice(cut).trim()) + t("q_close") +
        (tr ? trTag(tr) : "") + '</span>';
    }
    var blurbHtml = blurb ? '<p class="body-txt">' + esc(blurb) + '</p>' : '<p class="body-txt pending">' + t("pending_blurb") + '</p>';
    var quoteHtml = q.text
      ? '<p class="quote" lang="' + esc(q.lang || "") + '">' + quoteText(q.text, tr) +
        (src ? '<span class="muted-xs quote__src"><span class="quote__srctxt">— ' + (q.sourceUrl ? '<a href="' + esc(q.sourceUrl) + '" target="_blank" rel="noopener">' + esc(src) + '</a>' : esc(src)) + '</span></span>' : "") + '</p>'
      : '<p class="quote pending">' + t("pending_quote") + '</p>';
    if (desk) return '<span class="eyebrow">' + t("blurb") + '</span>' + blurbHtml + quoteHtml;
    return '<div class="box box--tint"><span class="eyebrow">' + t("blurb") + '</span>' + blurbHtml + '</div>' +
      '<div class="quote-wrap">' + quoteHtml + '</div>';
  }

  // ---------- Sections ----------
  function ritmo(d, desk) {
    return '<div class="box box--light sec-ritmo">' +
      // The switch sits to the right of the title; the row wraps it below when it does not fit.
      '<div class="sec-head"><span class="eyebrow">' + t("s_ritmo") + '</span>' +
      '<div class="ritmo-top"><strong class="sec-title">' + t("ritmo_title") + '</strong>' +
      '<button type="button" class="switch" data-act="session" aria-label="' + esc(t("session_switch")) + '">' +
      '<span class="switch__q">' + t("quali") + '</span><span class="switch__track"><span class="switch__knob"></span></span><span class="switch__r">' + t("race") + '</span></button></div>' +
      '<p class="sec-lead">' + t("ritmo_lead") + '</p></div>' +
      '<div class="ritmo-chart">' +
      '<svg class="elo" viewBox="0 0 318 120" role="img" aria-label="' + esc(t("chart_aria", { name: d.name })) + '"></svg>' +
      '</div><p class="how">' + t("ritmo_how") + '</p></div>';
  }

  function percances(d) {
    function row(label, val, max, sub, rank) {
      return '<div class="mishap"><div class="mishap__top"><span class="mishap__label">' + label + '</span><span class="big lit">' + H2H.pct(val) + '</span></div>' +
        bar(val, max) + '<div class="mishap__foot"><span class="one-line">' + esc(sub) + '</span><span class="rank-badge-sm">' + esc(rank) + '</span></div></div>';
    }
    return '<div class="box box--dark sec-perc">' +
      head(t("s_percances"), t("perc_title"), t("perc_lead")) +
      row(t("accidents"), d.crashPct, H2H.max.crashPct, t("acc_sub", { a: d.accidents, b: d.collisions }), t("acc_rank", { n: d.crashRank })) +
      row(t("setbacks"), d.failurePct, H2H.max.failurePct, t("set_sub", { a: d.breakdowns, b: d.health }), t("set_rank", { n: d.failureRank })) +
      '</div>';
  }

  function remontadas(d, desk) {
    function tile(label, val, sub, pill, cls) {
      return '<div class="tile ' + (cls || "") + '"><span class="two-lines">' + esc(label) + '</span>' +
        '<span class="big">' + val + '</span><span class="two-lines">' + esc(sub) + '</span>' + pill + '</div>';
    }
    var best = "P" + d.bestFrom + " → P" + d.bestTo + "\n" + H2H.gp(d.bestGP) + " " + d.bestYear;
    return '<div class="box ' + (desk ? "box--tint" : "box--frost") + ' sec-rem">' +
      head(t("s_remontadas"), t("rem_title"), t("rem_lead")) +
      '<div class="tiles">' +
      tile(t("best_comeback"), '<span class="lit">+' + d.bestGained + '</span>', best, rankPill(d.bestGainedRank, t("rank_comebacks"))) +
      tile(t("pole_to_win"), H2H.pct(d.poleConvPct), t("poles_of", { a: d.polesWon, b: d.poles }), rankPill(d.poleConvRank, t("rank_poles"))) +
      tile(t("balance"), H2H.signed(d.avgGained), t("balance_sub"), "", "tile--plain") +
      '</div>' + bayes("pole", t("bayes_rank")) + '</div>';
  }

  function hitos(d, desk) {
    function age(label, v, lit, none) {
      var a = H2H.age(v);
      return '<div class="age"><span class="tiny">' + label + '</span><span class="big' + (lit ? " lit" : "") + (a == null && none ? " big--sm" : "") + '">' +
        (a == null ? (none || "—") : t("years", { n: a })) + '</span></div>';
    }
    return '<div class="box ' + (desk ? "box--dark" : "box--tint") + ' sec-hitos">' +
      head(t("s_hitos"), t("hitos_title")) +
      age(t("age_win"), d.ageFirstWin, true) + age(t("age_pole"), d.ageFirstPole) + age(t(d.ageFirstTitle == null ? "age_title_none" : "age_title"), d.ageFirstTitle, false, t("no_titles")) +
      '</div>';
  }

  function trazados(d, desk) {
    function row(kind, label, pct, w, n, r, rtxt, lit) {
      return '<div class="track"><div class="track__main">' + img(H2H.icon(kind), "track__icon", ' data-icon="' + kind + '"') +
        '<div class="track__nums"><span class="tiny">' + label + '</span><span class="big' + (lit ? " lit" : "") + '">' + H2H.pct(pct) + '</span>' +
        '<span class="tiny">' + esc(t("races_of", { a: w, b: n })) + '</span></div></div>' + rankPill(r, rtxt, true) + '</div>';
    }
    return '<div class="box ' + (desk ? "box--tint" : "box--dark") + ' sec-tra">' +
      head(t("s_trazados"), t("tra_title")) +
      row("street", t("street"), d.streetWinPct, d.streetWins, d.streetStarts, d.streetRank, t("rank_street"), true) +
      row("permanent", t("permanent"), d.permWinPct, d.permWins, d.permStarts, d.permRank, t("rank_perm")) +
      bayes("tra", t("bayes_short")) + '</div>';
  }

  function palmares(d) {
    var rows = [["wins", d.winsPct, d.wins], ["podiums", d.podiumsPct, d.podiums], ["poles", d.polesPct, d.poles], ["fastest_laps", d.fastestLapsPct, d.fastestLaps]];
    return '<div class="box box--light sec-pal">' +
      head(t("s_palmares"), t("pal_title"), t("pal_lead")) +
      '<span class="title-badge">' + esc(t(d.titles === 1 ? "titles_one" : "titles_many", { n: d.titles, s: d.seasons })) + '</span>' +
      '<div class="pal-rows">' + rows.map(function (r) {
        return '<div class="pal"><div class="pal__top"><span>' + t(r[0]) + '</span><span class="pal__val">' + H2H.pct(r[1]) + '<span class="muted-xs"> · ' + r[2] + '</span></span></div>' + bar(r[1], H2H.max.palmares, "bar--sm") + '</div>';
      }).join("") + '</div></div>';
  }

  // ---------- Charts (SVG drawn after the HTML is in the page) ----------
  var NS = "http://www.w3.org/2000/svg";
  function add(svg, tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    svg.appendChild(n);
    return n;
  }
  function r1(v) { return Math.round(v * 10) / 10; }
  function mixWhite(hex, t) {
    var n = parseInt(hex.slice(1), 16), m = function (c) { return Math.round(c + (255 - c) * t); };
    return "rgb(" + m(n >> 16) + "," + m((n >> 8) & 255) + "," + m(n & 255) + ")";
  }

  // "Su camino": team dots on a road; snakes into rows when it does not fit
  // (up to 7 per row on wide boxes, 4 on narrow ones; rows filled evenly).
  function drawRoad(svg, teams) {
    var W = Math.max(200, Math.round(svg.parentNode.clientWidth));
    var maxPer = W > 400 ? 7 : 4, rows = Math.ceil(teams.length / maxPer), per = Math.ceil(teams.length / rows);
    // Wide box with more teams than fit in a row: one row, labels alternating above and
    // below the dots (each label then has two spaces of room); lower than a snake.
    var zig = W > 400 && rows > 1 && teams.length <= 12;
    if (zig) { rows = 1; per = teams.length; }
    var side = 26, rowH = W > 400 ? 34 : 44, H = zig ? 50 : rows * rowH + 6;
    var night = document.documentElement.dataset.theme === "dark";
    svg.innerHTML = "";
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("height", H);
    var xs = function (i, cnt) { return cnt === 1 ? W / 2 : side + i * (W - 2 * side) / (cnt - 1); };
    var d = "", pts = [];
    for (var r = 0; r < rows; r++) {
      var items = teams.slice(r * per, r * per + per), cnt = rows > 1 ? per : items.length, y = (zig ? 25 : 16) + r * rowH, ltr = r % 2 === 0;
      items.forEach(function (tm, i) { pts.push({ x: ltr ? xs(i, cnt) : W - xs(i, cnt), y: y, tm: tm }); });
      var xa = ltr ? 6 : W - 6, xb = ltr ? W - side + 8 : side - 8;
      d += (r === 0 ? "M" + xa + " " + y : "") + " L" + (r === rows - 1 ? pts[pts.length - 1].x + (ltr ? 22 : -22) : xb) + " " + y;
      if (r < rows - 1) d += " A" + rowH / 2 + " " + rowH / 2 + " 0 0 " + (ltr ? 1 : 0) + " " + xb + " " + (y + rowH);
    }
    add(svg, "path", { d: d, fill: "none", stroke: night ? "rgba(255,255,255,0.45)" : "rgba(60,30,40,0.35)", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" });
    var last = pts[pts.length - 1], dir = (rows - 1) % 2 === 0 ? 1 : -1, ax = last.x + dir * 24;
    add(svg, "path", { d: "M" + r1(ax) + " " + last.y + " L" + r1(ax - dir * 8) + " " + (last.y - 5) + " L" + r1(ax - dir * 8) + " " + (last.y + 5) + " Z", fill: night ? "rgba(255,255,255,0.6)" : "rgba(60,30,40,0.5)" });
    pts.forEach(function (p) {
      add(svg, "circle", { cx: r1(p.x + 1), cy: p.y + 2, r: 7.5, fill: "rgba(0,0,0,0.18)" });
      add(svg, "circle", { cx: r1(p.x), cy: p.y, r: 7, fill: mixWhite(H2H.TEAM_COL[p.tm] || "#8a8a92", 0.12), stroke: "#fff", "stroke-width": 2 });
    });
    pts.forEach(function (p, i) {
      var up = zig && i % 2 === 1;
      add(svg, "text", { x: r1(p.x), y: p.y + (up ? -13 : 21), "font-size": 10.5, "text-anchor": "middle", "font-weight": 600, class: "svg-ink" }, p.tm);
    });
  }

  // Elo curve: area + line, peak dot, "Pico XX (año)" and the "Mejor etapa" band.
  function drawElo(svg, d, sess, desk) {
    // Drawn in real pixels (viewBox = the box's size), so it fills all the free
    // width and height and the text keeps its size.
    var W = Math.max(200, Math.round(svg.clientWidth || 318)), H = Math.max(110, Math.round(svg.clientHeight || 120));
    var fs = desk ? 10 : 10.5;
    svg.innerHTML = "";
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    var pts = d.elo[sess], gid = "area-" + d.id;
    if (!pts.length) {
      add(svg, "text", { x: W / 2, y: H / 2, "font-size": fs, "text-anchor": "middle", class: "svg-soft" }, t("no_curve"));
      return;
    }
    var xsA = pts.map(function (p) { return p[0]; }), ysA = pts.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xsA), x1 = Math.max.apply(null, xsA);
    var y0 = Math.min.apply(null, ysA), y1 = Math.max.apply(null, ysA);
    var top = fs + 12, base = H - fs - 8, xl = 8, xr = W - 8;          // room for "Pico" above, years below
    var X = function (v) { return xl + (x1 === x0 ? 0.5 : (v - x0) / (x1 - x0)) * (xr - xl); };
    var Y = function (v) { return base - 6 - (y1 === y0 ? 0.5 : (v - y0) / (y1 - y0)) * (base - 6 - top); };
    var defs = add(svg, "defs", {});
    var lg = document.createElementNS(NS, "linearGradient");
    lg.setAttribute("id", gid); lg.setAttribute("x1", 0); lg.setAttribute("y1", 0); lg.setAttribute("x2", 0); lg.setAttribute("y2", 1);
    add(lg, "stop", { offset: 0, "stop-opacity": 0.35, style: "stop-color:var(--c)" });
    add(lg, "stop", { offset: 1, "stop-opacity": 0, style: "stop-color:var(--c)" });
    defs.appendChild(lg);

    var w = d.window[sess];
    if (w) {
      var a = Math.max(xl - 4, X(w.from - 0.5)), b = Math.min(xr + 4, X(w.to + 0.5));
      add(svg, "rect", { x: r1(a), y: top - 6, width: r1(b - a), height: r1(base - top + 6), rx: 6, opacity: 0.12, style: "fill:var(--c)" });
      add(svg, "text", { x: r1((a + b) / 2), y: base - 4, "font-size": fs - 1, "text-anchor": "middle", "font-weight": 700, style: "fill:var(--cl)" }, t("best_stage"));
    }
    var P = pts.map(function (p) { return X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1); });
    add(svg, "path", { d: "M" + P[0] + " L" + P.join(" L") + " L" + X(x1).toFixed(1) + "," + base + " L" + X(x0).toFixed(1) + "," + base + " Z", fill: "url(#" + gid + ")" });
    add(svg, "polyline", { points: P.join(" "), fill: "none", "stroke-width": 2.6, "stroke-linejoin": "round", "stroke-linecap": "round", style: "stroke:var(--cl)" });
    var pk = pts[0];
    pts.forEach(function (p) { if (p[1] > pk[1]) pk = p; });
    add(svg, "circle", { cx: X(pk[0]).toFixed(1), cy: Y(pk[1]).toFixed(1), r: 4, stroke: "#fff", "stroke-width": 2, style: "fill:var(--cl)" });
    // "Pico XX (año)": kept whole inside the box (half its width from each side).
    var lbl = t("peak", { v: Math.round(pk[1]), y: pk[0] }), half = lbl.length * fs * 0.32 + 4;
    add(svg, "text", { x: Math.min(W - half, Math.max(half, X(pk[0]))).toFixed(1), y: Math.max(fs, Y(pk[1]) - 9).toFixed(1), "font-size": fs, "text-anchor": "middle", class: "svg-ink mono" }, lbl);
    add(svg, "text", { x: xl, y: H - 3, "font-size": fs - 1, class: "svg-soft mono" }, x0);
    add(svg, "text", { x: xr, y: H - 3, "font-size": fs - 1, "text-anchor": "end", class: "svg-soft mono" }, x1);
  }

  // ---------- Render ----------
  var state = { session: "q" };

  function render(root, id, opts) {
    var d = H2H.byId[id], desk = !!opts.desk, html;
    var bodyImg = img(H2H.body(id), "fig fig--hero");

    if (desk) {
      html = '<div class="card-desk">' +
        '<div class="box box--light sec-info"><div class="hero-fig">' + bodyImg + '</div>' + facts(d, true) +
        '<div class="info-side">' + road() + words(d, true) + '</div></div>' +
        ritmo(d, true) + percances(d) + palmares(d) + remontadas(d, true) + hitos(d, true) + trazados(d, true) +
        '</div>';
    } else if (!opts.flipped) {
      html = '<div class="card-m card-m--front">' +
        '<div class="hero">' + bodyImg + facts(d, false) + '</div>' +
        '<div class="box box--road">' + road() + '</div>' + words(d, false) +
        '<button type="button" class="flip-btn" data-act="flip"><span aria-hidden="true">↻</span> ' + t("flip") + '</button></div>';
    } else {
      html = '<div class="card-m card-m--back">' +
        '<div class="back-head">' + img(H2H.face(id), "face-sm") + '<strong>' + esc(d.name) + '</strong></div>' +
        ritmo(d, false) + percances(d) + remontadas(d, false) +
        '<div class="pair">' + hitos(d, false) + trazados(d, false) + '</div>' + palmares(d) +
        '<button type="button" class="flip-btn" data-act="flip"><span aria-hidden="true">↻</span> ' + t("flip") + '</button></div>';
    }

    root.innerHTML = html;
    root.style.setProperty("--c", d.color);
    var card = root.firstChild;
    if (opts.animate) card.classList.add(opts.flipped ? "anim-b" : "anim-a");

    root.querySelectorAll("[data-road]").forEach(function (svg) { drawRoad(svg, d.teamList); });
    var elo = root.querySelector("svg.elo");
    if (elo) {
      drawElo(elo, d, state.session, desk);
      root.querySelector(".switch").classList.toggle("is-race", state.session === "r");
    }

    // Clicks inside the card (one listener per root, set once).
    root.onclick = function (e) {
      var b = e.target.closest("[data-act]");
      if (!b) return;
      var act = b.dataset.act;
      if (act === "flip" && opts.onFlip) opts.onFlip();
      if (act === "session") {
        state.session = state.session === "q" ? "r" : "q";
        b.classList.toggle("is-race", state.session === "r");
        drawElo(root.querySelector("svg.elo"), d, state.session, desk);
      }
      if (act === "info") togglePop(b.parentNode, b.getAttribute("aria-expanded") !== "true");
      if (act === "tr") { if (b.getAttribute("aria-expanded") === "true") closeTr(); else openTr(b); }
      if (act === "close") togglePop(b.closest(".bayes"), false);
    };
  }

  // ⓘ floating cards: one open at a time; ✕, Escape or a click elsewhere closes it.
  function togglePop(box, open) {
    document.querySelectorAll(".bayes .pop:not([hidden])").forEach(function (p) {
      p.hidden = true;
      p.parentNode.querySelector(".bayes__btn").setAttribute("aria-expanded", "false");
    });
    if (!open || !box) return;
    box.querySelector(".pop").hidden = false;
    box.querySelector(".bayes__btn").setAttribute("aria-expanded", "true");
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".bayes")) togglePop(null, false);
    if (!e.target.closest(".tr-pop, .tr-btn")) closeTr();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { togglePop(null, false); closeTr(); } });

  // The translation pill: horizontal, as wide as its text (max 420px; on phones the screen
  // minus margins), title and × on top, the text under them. It goes under the quote or
  // above it, where there is room, never over the quote, and it stays inside the window
  // (in the dashboard, inside the scaled 1440×900 canvas). In the dashboard <html> is
  // zoomed, so window px are divided by the zoom to get CSS px.
  var trBtn = null;
  function closeTr() {
    var pop = document.querySelector(".tr-pop");
    if (pop) pop.remove();
    if (trBtn) { trBtn.setAttribute("aria-expanded", "false"); trBtn = null; }
  }
  function openTr(btn) {
    closeTr();
    trBtn = btn;
    var z = parseFloat(document.documentElement.style.zoom) || 1, M = 12, GAP = 8;
    var cs = getComputedStyle(btn);
    var pop = document.createElement("div");
    pop.className = "tr-pop";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", t("tr_head"));
    pop.setAttribute("lang", H2H.lang());
    pop.style.setProperty("--c", cs.getPropertyValue("--c"));
    pop.style.setProperty("--cl", cs.getPropertyValue("--cl"));
    pop.innerHTML = '<div class="pop__head"><span>' + esc(t("tr_head")) + '</span>' +
      '<button type="button" class="pop__x" aria-label="' + esc(t("close")) + '">×</button></div>' +
      '<p class="tr-pop__txt">' + esc(btn.dataset.tr) + '</p>';
    pop.querySelector(".pop__x").addEventListener("click", closeTr);
    // bounds in CSS px of the page: the canvas in the dashboard, else the visible window
    var canvas = document.documentElement.style.zoom ? document.querySelector(".h2h").getBoundingClientRect() : null;
    var sx = window.scrollX, sy = window.scrollY;
    var L = (canvas ? canvas.left : 0) / z + sx + M, R = (canvas ? canvas.right : window.innerWidth) / z + sx - M;
    var T = (canvas ? canvas.top : 0) / z + sy + M, B = (canvas ? canvas.bottom : window.innerHeight) / z + sy - M;
    pop.style.maxWidth = Math.min(420, R - L) + "px";
    document.body.appendChild(pop);
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var q = (btn.closest(".quote") || btn).getBoundingClientRect(), b = btn.getBoundingClientRect();
    var qt = q.top / z + sy, qb = q.bottom / z + sy;
    var below = B - (qb + GAP), above = (qt - GAP) - T;
    var top = below >= h || below >= above ? qb + GAP : qt - GAP - h;
    var left = (b.left + b.right) / 2 / z + sx - w / 2;
    pop.style.left = Math.round(Math.max(L, Math.min(left, R - w))) + "px";
    pop.style.top = Math.round(Math.max(T, Math.min(top, B - h))) + "px";
    btn.setAttribute("aria-expanded", "true");
  }

  H2H.Card = { render: render, togglePop: togglePop, esc: esc, img: img, bayes: bayes, head: head, add: add };
})();
