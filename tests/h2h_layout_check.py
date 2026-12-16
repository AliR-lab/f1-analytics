"""Layout check of the "Cara a cara" page (docs/head-to-head/), without screenshots.

Run (Playwright comes in only for this run, it is not a project dependency; it uses
the installed Google Chrome):

    uv run --with playwright python tests/h2h_layout_check.py            # everything
    uv run --with playwright python tests/h2h_layout_check.py --quick    # 1 lang, 1 theme

It serves docs/ on a free local port and goes through
ES/EN/FR x day/night x sizes 390x844 and 820x1180 (phone layout), and 1000x700, 1180x820 (iPad
landscape), 1280x720, 1440x775 (MacBook with bookmarks bar), 1920x1080 (dashboard):
  - the card of each of the 27 drivers (on phones, front and back),
  - head to head of 2, 3 and 4 drivers (long names, Alonso's two-row road;
    on phones, every tab with "¿Cómo se calcula?" open).
In each view it measures:
  cut      text cut (ellipsis or scrollWidth > clientWidth)
  overlap  two texts / 🏁 / pills / rings drawn over each other
  out      an element that leaves its box, or a box that leaves the panel
  scroll   in the dashboard: the panel, the left column or the page scrolls, or the
           scaled canvas does not fit whole in the window (any number of drivers);
           anywhere: the page scrolls sideways (the phone layout may scroll down)
  layout   a window that should get the dashboard got the phone layout, or the other
           way round (dashboard = wider than tall and min(w/1440, h/900) >= 0.65)
  top      in the dashboard, the panel's top edge moves between 1, 2, 3 and 4 drivers
  es       Spanish text left when the page is in EN or FR
Problems that differ only in numbers or driver names are grouped: one line per type,
with how many views have it and one example.
Exit code 1 if anything was found.
"""
import argparse
import functools
import http.server
import json
import re
import unicodedata
import socket
import sys
import threading
from collections import defaultdict
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"

LANGS = {"es": "es-ES", "en": "en-GB", "fr": "fr-FR"}
THEMES = ["light", "dark"]
SIZES = [(390, 844), (820, 1180), (1000, 700), (1180, 820), (1280, 720), (1440, 775), (1920, 1080)]
CANVAS_W, CANVAS_H, MIN_SCALE = 1440, 900, 0.65   # same as h2h-app.js / h2h.css


def dashboard(w, h):
    return w > h and min(w / CANVAS_W, h / CANVAS_H) >= MIN_SCALE
# (every view, 1 to 4 drivers, must get the desktop at or above it: 4 drivers hide "Próximamente")
COMBOS = [
    ["rubens-barrichello", "kimi-raikkonen"],
    ["keke-rosberg", "nico-rosberg"],
    ["fernando-alonso", "emerson-fittipaldi"],
    ["rubens-barrichello", "kimi-raikkonen", "emerson-fittipaldi"],
    ["fernando-alonso", "keke-rosberg", "nico-rosberg"],
    ["rubens-barrichello", "kimi-raikkonen", "keke-rosberg", "nico-rosberg"],
    ["fernando-alonso", "emerson-fittipaldi", "rubens-barrichello", "kimi-raikkonen"],
]

# Runs in the page; returns a list of [kind, signature, detail].
MEASURE = r"""(opts) => {
  const out = [];
  // Dashboard: h2h-app.js zooms the page; rects are divided by the zoom so every
  // threshold below is in canvas px (the 1440×900 design), whatever the window.
  const Z = parseFloat(document.documentElement.style.zoom) || 1;
  const S = r => ({ left: r.left / Z, right: r.right / Z, top: r.top / Z, bottom: r.bottom / Z, width: r.width / Z, height: r.height / Z });
  const R = e => S(e.getBoundingClientRect());
  const shown = e => {
    if (!e || !e.getClientRects().length) return false;
    for (let n = e; n && n !== document.documentElement; n = n.parentElement) {
      const c = getComputedStyle(n);
      if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false;
      if (n.hidden) return false;
    }
    return true;
  };
  const name = e => {
    const c = (e.className && e.className.baseVal !== undefined) ? e.className.baseVal : (e.className || '');
    return (e.tagName.toLowerCase() + (c ? '.' + String(c).trim().split(/\s+/).slice(0, 2).join('.') : ''));
  };
  const txt = e => (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const scope = document.querySelector('.stage');
  if (!scope) return out;
  const inPop = e => !!e.closest('.pop');            // floating pills are meant to float
  const box = e => e.parentElement && e.parentElement.closest('.box, .d-box, .tile, .slot, .cmp-panel, .card-m, .inner, .title-pill, .tra-box, .age-cell, .count, .arrow, .perc-row, .rank-pill, .rank-wide');

  // ---- 1. cut texts
  scope.querySelectorAll('*').forEach(e => {
    if (e.closest('svg') || inPop(e) || !shown(e)) return;
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) return;
    const c = getComputedStyle(e);
    const clips = c.textOverflow === 'ellipsis' || /hidden|clip/.test(c.overflowX);
    if (clips && e.scrollWidth > e.clientWidth + 1) out.push(['cut', name(e) + ' «' + txt(e) + '»', e.clientWidth + '/' + e.scrollWidth + 'px']);
    if (/hidden|clip/.test(c.overflowY) && c.display !== 'flex' && e.scrollHeight > e.clientHeight + 2 && !e.matches('.box,.d-box,.inner,.cmp-panel'))
      out.push(['cut', name(e) + ' «' + txt(e) + '» (height)', e.clientHeight + '/' + e.scrollHeight + 'px']);
  });

  // ---- 2. atoms that must not overlap: lines of text (ink box), 🏁, pills, rings, svg texts
  const atoms = [];
  const tw = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    const p = n.parentElement;
    if (!n.textContent.trim() || p.closest('svg') || inPop(p) || !shown(p)) continue;
    const fs = parseFloat(getComputedStyle(p).fontSize);
    const rg = document.createRange(); rg.selectNodeContents(n);
    [...rg.getClientRects()].map(S).forEach(r => {
      if (r.width < 1) return;
      const cy = r.top + r.height / 2, h = fs * 0.72;            // ink of caps/digits, not the font's line box
      atoms.push({ e: p, l: r.left + 0.5, r: r.right - 0.5, t: cy - h / 2, b: cy + h / 2, k: 'text' });
    });
  }
  scope.querySelectorAll('svg text').forEach(t => {
    if (!shown(t.ownerSVGElement) || !t.textContent.trim()) return;
    const r = R(t); if (!r.width) return;
    const fs = parseFloat(t.getAttribute('font-size') || getComputedStyle(t).fontSize), cy = r.top + r.height / 2, h = fs * 0.72;
    atoms.push({ e: t, l: r.left + 0.5, r: r.right - 0.5, t: cy - h / 2, b: cy + h / 2, k: 'svg' });
  });
  scope.querySelectorAll('svg circle.ring-track').forEach(c => {
    if (!shown(c.ownerSVGElement)) return;
    const r = R(c), sw = parseFloat(c.getAttribute('stroke-width') || 0) / 2;
    atoms.push({ e: c, l: r.left - sw, r: r.right + sw, t: r.top - sw, b: r.bottom + sw, k: 'ring' });
  });
  const contains = (a, b) => a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e);
  for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
    const a = atoms[i], b = atoms[j];
    if (contains(a, b)) continue;
    if (a.k === 'ring' && b.k === 'ring') {               // rings: at least 14px apart
      const gap = Math.max(b.l - a.r, a.l - b.r, b.t - a.b, a.t - b.b);
      if (gap < 14) out.push(['overlap', 'rings closer than 14px', Math.round(gap) + 'px']);
      continue;
    }
    if (a.k === 'ring' || b.k === 'ring') {                // text vs ring: only the % inside is allowed
      const ring = a.k === 'ring' ? a : b, t = a.k === 'ring' ? b : a;
      const cx = (ring.l + ring.r) / 2, cy = (ring.t + ring.b) / 2, rad = (ring.r - ring.l) / 2;
      const tx = (t.l + t.r) / 2, ty = (t.t + t.b) / 2;
      if (Math.hypot(tx - cx, ty - cy) < rad * 0.5) {       // the % in the middle: it needs an inner margin
        const sw = parseFloat(ring.e.getAttribute('stroke-width') || 0), inner = rad - sw;
        const corner = Math.max(...[[t.l, t.t], [t.r, t.t], [t.l, t.b], [t.r, t.b]].map(([x, y]) => Math.hypot(x - cx, y - cy)));
        if (corner > inner - 2) out.push(['overlap', 'ring % touches its ring «' + txt(t.e) + '»', Math.round(inner - corner) + 'px margin']);
        continue;
      }
    }
    if (a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1)
      out.push(['overlap', name(a.e) + ' «' + txt(a.e) + '» × ' + name(b.e) + ' «' + txt(b.e) + '»', '']);
  }

  // ---- 3. out of its box / of the panel
  scope.querySelectorAll('.stamp, .rank-pill, .rank-wide, .title-pill, .tab, .tile, .tra-box, .age-cell, .count, .arrow, .perc-cell, .bayes__btn, .switch, .seg, svg').forEach(e => {
    if (inPop(e) || !shown(e)) return;
    const b = box(e); if (!b || !shown(b)) return;
    const r = R(e), q = R(b);
    const cs = getComputedStyle(b);
    const pl = b.matches('.box, .d-box') ? 0 : 0;
    if (r.left < q.left - 1 + pl || r.right > q.right + 1 - pl || r.top < q.top - 1 || r.bottom > q.bottom + 1)
      out.push(['out', name(e) + ' «' + txt(e) + '» out of ' + name(b), [r.left - q.left, q.right - r.right, r.top - q.top, q.bottom - r.bottom].map(Math.round).join('/')]);
  });
  document.querySelectorAll('.stage .box, .stage .d-box, .stage .cmp-panel').forEach(b => {
    if (!shown(b)) return;
    const c = getComputedStyle(b);
    if (/hidden/.test(c.overflowY) && b.scrollHeight > b.clientHeight + 2) out.push(['out', name(b) + ' clips its content', (b.scrollHeight - b.clientHeight) + 'px']);
    if (/hidden/.test(c.overflowX) && b.scrollWidth > b.clientWidth + 2) out.push(['out', name(b) + ' clips its content sideways', (b.scrollWidth - b.clientWidth) + 'px']);
  });
  if (opts.desk) {
    const m = document.querySelector('.h2h-main'), q = R(m);
    document.querySelectorAll('.stage .box, .stage .d-box').forEach(b => {
      if (!shown(b)) return; const r = R(b);
      if (r.left < q.left - 1 || r.right > q.right + 1) out.push(['out', name(b) + ' leaves the panel sideways', '']);
    });
    // dashboard: nothing scrolls, whatever the number of drivers, and the scaled canvas
    // (the panel and the left column) fits whole in the window
    const side = document.querySelector('.h2h-side'), c = document.querySelector('.h2h').getBoundingClientRect();   // window px
    if (m.scrollHeight > m.clientHeight + 1) out.push(['scroll', 'panel scrolls inside', (m.scrollHeight - m.clientHeight) + 'px']);
    if (side.scrollHeight > side.clientHeight + 1) out.push(['scroll', 'left column scrolls inside', (side.scrollHeight - side.clientHeight) + 'px']);
    if (document.documentElement.scrollHeight > innerHeight + 1) out.push(['scroll', 'page scrolls', (document.documentElement.scrollHeight - innerHeight) + 'px']);
    if (c.left < -1 || c.top < -1 || c.right > innerWidth + 1 || c.bottom > innerHeight + 1)
      out.push(['scroll', 'canvas does not fit in the window', [c.left, c.top, innerWidth - c.right, innerHeight - c.bottom].map(Math.round).join('/')]);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(['scroll', 'page scrolls sideways', (document.documentElement.scrollWidth - innerWidth) + 'px']);

  // ---- 4. Spanish left in EN / FR: fragments of the ES texts that the language changes
  if (opts.lang !== 'es') {
    const I = window.H2H_I18N, L = opts.lang, frag = new Set(), mine = new Set();
    const split = s => String(s).replace(/<[^>]+>/g, ' ').split(/\{[a-z]+\}|\n/).map(x => x.trim()).filter(x => x.length >= 4);
    const add = (es, xx) => { split(xx).forEach(x => mine.add(x)); if (es !== xx) split(es).forEach(x => frag.add(x)); };
    for (const k in I.text.es) add(I.text.es[k], I.text[L][k]);
    for (const k in I.countries.es) add(I.countries.es[k], I.countries[L][k]);
    for (const k in I.gp.es) add(I.gp.es[k], I.gp[L][k]);
    const bad = [...frag].filter(f => ![...mine].some(m => m.includes(f)));
    const seen = [];
    document.querySelectorAll('.stage *, .h2h-side *, #selbox *').forEach(e => {
      if (!shown(e) || e.closest('.quote')) return;
      [...e.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) seen.push(n.textContent.trim()); });
      ['aria-label', 'title', 'placeholder'].forEach(a => { const v = e.getAttribute(a); if (v) seen.push(v); });
    });
    seen.push(document.title);
    seen.forEach(s => { const f = bad.find(x => s.includes(x)); if (f) out.push(['es', '«' + s.slice(0, 50) + '»', 'ES: ' + f]); });
  }
  return out;
}"""


def _plain(w):
    return unicodedata.normalize("NFKD", w).encode("ascii", "ignore").decode().lower()


NAMES = set()


def generic(sig):
    """Same problem, other driver or other figures -> same line: numbers become #, driver
    names become NAME (e.g. «K. Rosberg 1🏁» and «Räikkönen 3🏁» both give «NAME #🏁»)."""
    def texts(m):                            # only inside «…»: element names stay as they are
        t = re.sub(r"\d+(?:[.,]\d+)?", "#", m.group())
        t = re.sub(r"\b[A-Z]\. (?=[A-ZÄÖÜ])", "", t)
        return re.sub(r"[A-Za-zÀ-ÿ]+", lambda w: "NAME" if _plain(w.group()) in NAMES else w.group(), t)
    sig = re.sub(r"«[^»]*»", texts, sig)
    return re.sub(r"\d+(?:[.,]\d+)?px", "#px", sig)


def serve():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=str(DOCS))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{port}/head-to-head/"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true", help="only ES, day")
    ap.add_argument("--lang", nargs="*", default=list(LANGS))
    ap.add_argument("--width", nargs="*", type=int, help="only these widths (all their heights)")
    args = ap.parse_args()
    langs = ["es"] if args.quick else args.lang
    themes = ["light"] if args.quick else THEMES
    sizes = [s for s in SIZES if not args.width or s[0] in args.width]
    ids = [k for k in json.load(open(DOCS / "head-to-head/data/texts.json")) if not k.startswith("_")]
    NAMES.update(part for i in ids for part in i.split("-") if part not in ("jr", "de"))

    httpd, base = serve()
    found = defaultdict(lambda: [0, ""])     # (kind, signature) -> [views, example]
    views = 0
    tops = {}                                # lang/theme/width -> panel top with the first card

    def check(pg, case, opts):
        nonlocal views
        views += 1
        what = "card" if " card " in case else f"h2h of {case.split(' h2h ')[1].split(' ')[0].count(',') + 1}"
        got = pg.evaluate("!!document.documentElement.style.zoom")     # h2h-app.js zooms only the dashboard
        if got != opts["desk"]:
            f = found[("layout", f"{'dashboard instead of phone' if got else 'phone instead of dashboard'} ({what}, {opts['w']}x{opts['h']})")]
            f[0] += 1; f[1] = f[1] or case
        if opts["desk"]:                            # the panel's top edge never moves
            top = round(pg.evaluate("document.querySelector('.h2h-main').getBoundingClientRect().top"))
            ref = tops.setdefault(case.split(" card ")[0].split(" h2h ")[0], top)
            if abs(top - ref) > 1:
                f = found[("top", f"panel top edge moves ({what})")]; f[0] += 1
                f[1] = f[1] or f"{case} · {ref}px → {top}px"
        for kind, sig, detail in pg.evaluate(MEASURE, opts):
            sig = generic(sig)
            if kind == "scroll": sig += f" ({what}, {opts['w']}px)"   # one line per case type, not one for all
            f = found[(kind, sig)]; f[0] += 1
            if not f[1]: f[1] = case + (" · " + detail if detail else "")

    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome")
        for lang in langs:
            for theme in themes:
                for w, h in sizes:
                    desk = dashboard(w, h)
                    ctx = br.new_context(locale=LANGS[lang], viewport={"width": w, "height": h}, reduced_motion="reduce")
                    ctx.add_init_script(f"localStorage.setItem('lang','{lang}');localStorage.setItem('theme','{theme}')")
                    pg = ctx.new_page(); errs = []
                    pg.on("pageerror", lambda e: errs.append(str(e)))
                    pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
                    pg.goto(base + "#" + ids[0]); pg.wait_for_selector(".sec-info, .card-m", timeout=10000)
                    pg.wait_for_timeout(900)
                    tag = f"{lang} {theme} {w}x{h}"
                    opts = {"lang": lang, "desk": desk, "w": w, "h": h}

                    def go(hash_):
                        pg.evaluate(f"location.hash = '#{hash_}'")
                        pg.wait_for_timeout(450)
                        pg.evaluate("document.fonts.ready")

                    for i in ids:                              # cards
                        go(i)
                        check(pg, f"{tag} card {i}", opts)
                        if not desk and pg.locator(".flip-btn").count():
                            pg.locator(".flip-btn").first.click(); pg.wait_for_timeout(750)
                            check(pg, f"{tag} card {i} (back)", opts)
                            pg.locator(".flip-btn").first.click(); pg.wait_for_timeout(750)
                    for combo in COMBOS:                       # head to head
                        go(",".join(combo))
                        case = f"{tag} h2h {','.join(c.split('-')[-1] for c in combo)}"
                        if desk:
                            check(pg, case, opts)
                        else:
                            for k in range(pg.locator('.tab[data-act="tab"]').count()):
                                pg.locator('.tab[data-act="tab"]').nth(k).click(); pg.wait_for_timeout(250)
                                how = pg.locator('[data-act="how"]')
                                if how.count() and how.first.get_attribute("aria-expanded") != "true":
                                    how.first.click(); pg.wait_for_timeout(150)
                                check(pg, f"{case} tab{k + 1}", opts)
                    for e in errs:
                        found[("error", e[:120])][0] += 1
                        found[("error", e[:120])][1] = found[("error", e[:120])][1] or tag
                    ctx.close()
                    print(f"· {tag}: {views} views so far, {len(found)} distinct problems", flush=True)
        br.close()
    httpd.shutdown()

    print(f"\n{views} views checked.")
    if not found:
        print("Clean: nothing found.")
        return 0
    for (kind, sig), (n, ex) in sorted(found.items(), key=lambda kv: (kv[0][0], -kv[1][0])):
        print(f"[{kind}] {sig}  ({n} views)  e.g. {ex}")
    return 1


if __name__ == "__main__":
    sys.exit(main())
