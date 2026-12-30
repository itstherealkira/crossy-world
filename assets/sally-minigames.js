/*
 * Reparatie-minigames voor Sally's verlaten slaapkamer.
 * SallyGames.play(type, { level, skin, canvas, onStatus, onEnd }) -> { stop(), state }
 * `level` = aantal al voltooide reparaties (0..9): meer onderdelen, sneller, nauwkeuriger.
 * Alle spellen werken met muis en touch op een canvas van 640 x 420.
 */
(() => {
  "use strict";
  const W = 640, H = 420, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const shuffle = (list) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };

  const rr = (g, x, y, w, h, r, fill, stroke, lw = 2) => {
    g.beginPath(); g.roundRect(x, y, w, h, r);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
  };
  const circle = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); };
  const label = (g, text, x, y, size = 15, color = "#6b2748", align = "center") => {
    g.fillStyle = color; g.font = `800 ${size}px "DM Sans", system-ui, sans-serif`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(text, x, y);
  };

  /* ====================================================================== spellen */
  const GAMES = {};

  /* ---------- schoonvegen: webben of vuil ---------- */
  GAMES.wipe = {
    title: (o) => (o.skin === "webs" ? "Veeg de webben weg" : "Boen de kamer schoon"),
    help: (o) => `Wrijf over elke ${o.skin === "webs" ? "spinnenweb" : "vuile vlek"} tot hij weg is.${o.level >= 2 ? " Veeg niet over Sally's tekeningen: dat kost tijd!" : ""}`,
    create(api) {
      const L = api.level, webs = api.skin === "webs";
      const n = Math.min(18, 6 + Math.round(L * 1.4)), keepN = L >= 2 ? Math.min(5, Math.floor(L / 2) + 1) : 0;
      const radius = Math.max(22, 36 - L * 1.6), need = 150 + L * 12;
      const spots = [], free = (x, y, d) => spots.every((s) => Math.hypot(s.x - x, s.y - y) > d);
      const place = (extra) => { let x, y, i = 0; do { x = rnd(45, W - 45); y = rnd(45, H - 45); } while (!free(x, y, radius * (i++ > 80 ? 1.4 : 2.1)) && i < 300); spots.push({ x, y, ...extra }); };
      for (let i = 0; i < n; i++) place({ r: radius, left: need, seed: Math.random() * 99 });
      for (let i = 0; i < keepN; i++) place({ r: 30, keep: true, cool: 0 });
      const s = { spots, time: Math.max(24, 34 - L), last: null, brush: null };
      const dirty = () => spots.filter((p) => !p.keep && p.left > 0).length;
      return {
        state: s,
        status: () => `Nog ${dirty()} · ⏱ ${Math.ceil(s.time)}s`,
        update(dt) { s.time -= dt; for (const p of spots) if (p.keep && p.cool > 0) p.cool -= dt; if (s.time <= 0) api.end(false, "De tijd is op."); },
        down(x, y) { s.last = [x, y]; s.brush = [x, y]; },
        move(x, y) {
          if (!s.last) return;
          const d = Math.min(60, Math.hypot(x - s.last[0], y - s.last[1]));
          s.last = [x, y]; s.brush = [x, y];
          for (const p of spots) {
            if (Math.hypot(p.x - x, p.y - y) > p.r + 6) continue;
            if (p.keep) { if (p.cool <= 0) { s.time -= 3; p.cool = 1.2; } } else if (p.left > 0) p.left -= d;
          }
          if (!dirty()) api.end(true);
        },
        up() { s.last = null; s.brush = null; },
        draw(g) {
          g.fillStyle = webs ? "#8a4f68" : "#c99a73"; g.fillRect(0, 0, W, H);
          g.strokeStyle = "rgba(60,25,30,.18)"; g.lineWidth = 2;
          for (let i = 0; i < W; i += webs ? 64 : 80) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke(); }
          for (const p of spots) {
            if (p.keep) {
              rr(g, p.x - 28, p.y - 24, 56, 48, 6, "#fffaf2", p.cool > 0 ? "#ff3b5c" : "#e9a463", 4);
              circle(g, p.x, p.y - 4, 9, "#ff7aa5"); circle(g, p.x, p.y - 4, 3.5, "#ffe27a"); rr(g, p.x - 2, p.y + 5, 4, 13, 2, "#5fbf78");
              continue;
            }
            if (p.left <= 0) continue;
            g.globalAlpha = 0.35 + 0.65 * (p.left / need);
            if (webs) {
              g.strokeStyle = "#fffaf5"; g.lineWidth = 1.5;
              for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + p.seed; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(a) * p.r, p.y + Math.sin(a) * p.r); g.stroke(); }
              for (let ring = 1; ring <= 3; ring++) { g.beginPath(); for (let k = 0; k <= 8; k++) { const a = (k / 8) * TAU + p.seed, r = (p.r * ring) / 3.2; k ? g.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r) : g.moveTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } g.stroke(); }
              circle(g, p.x + 4, p.y + 3, 4, "#2c1a24");
            } else {
              for (let k = 0; k < 7; k++) circle(g, p.x + Math.cos(k * 2.4 + p.seed) * p.r * 0.5, p.y + Math.sin(k * 2.4 + p.seed) * p.r * 0.45, p.r * (0.3 + ((k * 37) % 10) / 30), k % 2 ? "#6b4a33" : "#7d5b40");
            }
            g.globalAlpha = 1;
          }
          if (s.brush) { circle(g, s.brush[0], s.brush[1], 17, "rgba(255,190,215,.85)"); circle(g, s.brush[0], s.brush[1], 8, "#fff"); }
        },
      };
    },
  };

  /* ---------- insecten vangen ---------- */
  GAMES.catch = {
    title: () => "Vang de insecten",
    help: (o) => `Tik op elke kever en spin om ze buiten te zetten.${o.level >= 2 ? " Lieveheersbeestjes mogen blijven (aantikken kost 4s)." : ""}`,
    create(api) {
      const L = api.level, n = Math.min(18, 6 + L), size = Math.max(14, 23 - L), speed = 48 + L * 11;
      const bugs = [];
      const make = (lady) => { const a = rnd(0, TAU); bugs.push({ x: rnd(40, W - 40), y: rnd(40, H - 40), vx: Math.cos(a), vy: Math.sin(a), turn: rnd(0.4, 1.4), r: size, lady, alive: true }); };
      for (let i = 0; i < n; i++) make(false);
      for (let i = 0; i < (L >= 2 ? Math.min(5, L - 1) : 0); i++) make(true);
      const s = { bugs, time: Math.max(22, 30 - L * 0.7) };
      const left = () => bugs.filter((b) => b.alive && !b.lady).length;
      return {
        state: s,
        status: () => `Nog ${left()} · ⏱ ${Math.ceil(s.time)}s`,
        update(dt) {
          s.time -= dt;
          for (const b of bugs) {
            b.turn -= dt;
            if (b.turn <= 0) { const a = Math.atan2(b.vy, b.vx) + rnd(-1.4, 1.4); b.vx = Math.cos(a); b.vy = Math.sin(a); b.turn = rnd(0.4, 1.4); }
            b.x += b.vx * speed * dt; b.y += b.vy * speed * dt;
            if (b.x < 20 || b.x > W - 20) { b.vx *= -1; b.x = clamp(b.x, 20, W - 20); }
            if (b.y < 20 || b.y > H - 20) { b.vy *= -1; b.y = clamp(b.y, 20, H - 20); }
          }
          if (s.time <= 0) api.end(false, "De tijd is op.");
        },
        down(x, y) {
          const hit = bugs.filter((b) => b.alive).map((b) => [Math.hypot(b.x - x, b.y - y), b]).filter(([d, b]) => d < b.r + 12).sort((a, b) => a[0] - b[0])[0];
          if (!hit) return;
          hit[1].alive = false;
          if (hit[1].lady) s.time -= 4;
          if (!left()) api.end(true);
        },
        draw(g) {
          g.fillStyle = "#b77b50"; g.fillRect(0, 0, W, H);
          g.strokeStyle = "rgba(70,35,20,.35)"; g.lineWidth = 2;
          for (let y = 0; y < H; y += 42) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
          for (const b of bugs) {
            if (!b.alive) continue;
            g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx));
            g.strokeStyle = "#2e1712"; g.lineWidth = 2.5;
            for (const side of [-1, 1]) for (const k of [-0.6, 0, 0.6]) { g.beginPath(); g.moveTo(k * b.r * 0.5, 0); g.lineTo(k * b.r, side * b.r * 1.05); g.stroke(); }
            g.fillStyle = b.lady ? "#ef3b4f" : "#40201a"; g.beginPath(); g.ellipse(0, 0, b.r * 0.85, b.r * 0.62, 0, 0, TAU); g.fill();
            circle(g, b.r * 0.85, 0, b.r * 0.32, "#25120e");
            if (b.lady) { for (const [px, py] of [[-0.35, -0.25], [-0.35, 0.25], [0.2, -0.28], [0.2, 0.28]]) circle(g, px * b.r, py * b.r, b.r * 0.12, "#25120e"); g.beginPath(); g.moveTo(-b.r * 0.8, 0); g.lineTo(b.r * 0.7, 0); g.stroke(); }
            g.restore();
          }
        },
      };
    },
  };

  /* ---------- dozen sorteren ---------- */
  const BINS = [
    { name: "Boeken", icons: ["📕", "📗", "📘", "📓"] },
    { name: "Speelgoed", icons: ["🧸", "🪀", "⚽", "🧩"] },
    { name: "Kleren", icons: ["👗", "🧦", "👒", "🧣"] },
    { name: "Weggooien", icons: ["🍌", "🗞️", "🥫", "🦴"] },
  ];
  GAMES.sort = {
    title: () => "Sorteer de spullen",
    help: (o) => `Zet elk voorwerp in de juiste doos (tik op de doos of druk 1-${o.level >= 3 ? 4 : 3}) voordat de tijdbalk leeg is.`,
    create(api) {
      const L = api.level, bins = BINS.slice(0, L >= 3 ? 4 : 3), total = Math.min(24, 8 + L * 2), per = Math.max(1.7, 4.2 - L * 0.28);
      const s = { bins, total, done: 0, lives: L >= 6 ? 2 : 3, left: per, per, bin: 0, icon: "", flash: 0, good: true };
      const next = () => { s.bin = Math.floor(Math.random() * bins.length); let i; do { i = pick(bins[s.bin].icons); } while (i === s.icon); s.icon = i; s.left = per; };
      next();
      const bw = (W - 20 - (bins.length - 1) * 12) / bins.length;
      const answer = (i) => {
        s.good = i === s.bin; s.flash = 0.3;
        if (s.good) { s.done++; if (s.done >= total) return api.end(true); } else if (--s.lives <= 0) return api.end(false, "Te veel fouten.");
        next();
      };
      return {
        state: s,
        status: () => `${s.done}/${total} · fouten over: ${s.lives - 1}`,
        update(dt) { s.left -= dt; s.flash -= dt; if (s.left <= 0) answer(-1); },
        down(x, y) { if (y < 270) return; const i = Math.floor((x - 10) / (bw + 12)); if (i >= 0 && i < bins.length) answer(i); },
        key(code) { const i = Number(code.replace(/^(Digit|Numpad)/, "")) - 1; if (i >= 0 && i < bins.length) answer(i); },
        draw(g) {
          g.fillStyle = "#ffe9f1"; g.fillRect(0, 0, W, H);
          if (s.flash > 0) { g.fillStyle = s.good ? "rgba(80,200,120,.2)" : "rgba(255,60,90,.22)"; g.fillRect(0, 0, W, H); }
          rr(g, W / 2 - 80, 45, 160, 150, 22, "#fff", "#ff9cc0", 4);
          label(g, s.icon, W / 2, 124, 84);
          rr(g, W / 2 - 130, 220, 260, 14, 7, "#fff", "#ff9cc0");
          rr(g, W / 2 - 130, 220, 260 * clamp(s.left / per, 0, 1), 14, 7, "#ff7fb0");
          bins.forEach((b, i) => {
            const x = 10 + i * (bw + 12);
            rr(g, x, 280, bw, 120, 14, "#c9986a", "#8a5a38", 3); rr(g, x - 3, 268, bw + 6, 24, 8, "#ddb184", "#8a5a38", 3);
            label(g, b.icons[0], x + bw / 2, 325, 34); label(g, b.name, x + bw / 2, 365, 15, "#4d2a18"); label(g, String(i + 1), x + bw / 2, 388, 12, "#6b4028");
          });
        },
      };
    },
  };

  /* ---------- planken passend leggen ---------- */
  GAMES.planks = {
    title: () => "Leg de vloerplanken",
    help: (o) => `Sleep elke plank in het gat met precies dezelfde lengte.${o.level >= 1 ? " Let op: er liggen ook planken tussen die nergens passen." : ""}`,
    create(api) {
      const L = api.level, rows = Math.min(6, 3 + Math.floor((L + 1) / 2)), extras = Math.min(4, Math.floor((L + 1) / 2)), tol = Math.max(14, 30 - L * 2), minDiff = Math.max(13, 30 - L * 2.2);
      // vaste stappen met een kleine afwijking: altijd genoeg verschil, en nooit een eindeloze zoektocht
      const count = rows + extras, step = 160 / (count - 1), play_ = Math.max(0, step - minDiff) / 2;
      const lengths = shuffle(Array.from({ length: count }, (_, i) => Math.round(68 + i * step + rnd(-play_, play_))));
      const rowH = Math.min(44, 260 / rows);
      const gaps = lengths.slice(0, rows).map((w, i) => ({ x: Math.round(rnd(30, W - 30 - w)), y: 14 + i * rowH, w, h: rowH - 8, filled: false }));
      const cols = Math.ceil((rows + extras) / 3);
      const planks = shuffle(lengths.slice()).map((w, i) => { const cw = (W - 20) / cols, hx = 10 + (i % cols) * cw + (cw - Math.min(w, cw - 8)) / 2, hy = 292 + Math.floor(i / cols) * 42; return { w, h: rowH - 8, hx, hy, x: hx, y: hy, tw: Math.min(w, cw - 8), used: false }; });
      const s = { gaps, planks, drag: null, time: Math.max(40, 70 - L * 3), tol, mistakes: L >= 5 ? 3 : 4 };
      return {
        state: s,
        status: () => `${gaps.filter((p) => p.filled).length}/${rows} gelegd · fouten over: ${s.mistakes - 1} · ⏱ ${Math.ceil(s.time)}s`,
        update(dt) { s.time -= dt; if (s.time <= 0) api.end(false, "De tijd is op."); },
        down(x, y) {
          const p = planks.find((p) => !p.used && x >= p.x - 4 && x <= p.x + p.tw + 4 && y >= p.y - 5 && y <= p.y + p.h + 5);
          if (!p) return;
          // opgepakt = op ware lengte, vastgehouden op dezelfde relatieve plek
          const f = (x - p.x) / p.tw;
          s.drag = { p, dx: f * p.w, dy: y - p.y };
          p.x = x - s.drag.dx;
        },
        move(x, y) { if (s.drag) { s.drag.p.x = x - s.drag.dx; s.drag.p.y = y - s.drag.dy; } },
        up() {
          if (!s.drag) return;
          const p = s.drag.p; s.drag = null;
          const g = gaps.find((g) => !g.filled && Math.abs(g.y - p.y) < rowH * 0.6 && Math.abs(g.x + g.w / 2 - (p.x + p.w / 2)) < Math.max(40, tol * 2));
          if (g && g.w === p.w && Math.abs(g.x - p.x) <= tol) { g.filled = true; p.used = true; if (gaps.every((q) => q.filled)) api.end(true); return; }
          if (g && g.w !== p.w && --s.mistakes <= 0) api.end(false, "Te veel planken pasten niet.");
          p.x = p.hx; p.y = p.hy;
        },
        draw(g) {
          g.fillStyle = "#c68a5c"; g.fillRect(0, 0, W, H);
          const plank = (x, y, w, h, fill) => { rr(g, x, y, w, h, 4, fill, "#7a4528"); g.strokeStyle = "rgba(122,69,40,.4)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 8, y + h * 0.45); g.lineTo(x + w - 10, y + h * 0.55); g.stroke(); circle(g, x + 6, y + h / 2, 2, "#5a3018"); circle(g, x + w - 6, y + h / 2, 2, "#5a3018"); };
          for (const gp of gaps) {
            plank(0, gp.y, gp.x - 2, gp.h, "#d99c6b"); plank(gp.x + gp.w + 2, gp.y, W - gp.x - gp.w - 2, gp.h, "#d99c6b");
            if (gp.filled) plank(gp.x, gp.y, gp.w, gp.h, "#efb480"); else rr(g, gp.x, gp.y, gp.w, gp.h, 3, "#33190e");
          }
          rr(g, 4, 280, W - 8, H - 284, 12, "#fff3e4", "#e9a463");
          for (const p of planks) if (!p.used && s.drag?.p !== p) plank(p.x, p.y, p.tw, p.h, "#efb480");
          // alle planken in de bak op schaal, zodat de verhouding eerlijk blijft
          for (const p of planks) if (!p.used && s.drag?.p !== p) label(g, `${p.w}`, p.x + p.tw / 2, p.y + p.h / 2, 12, "#5a3018");
          for (const gp of gaps) if (!gp.filled) label(g, `${gp.w}`, gp.x + gp.w / 2, gp.y + gp.h / 2, 12, "#f6d3b0");
          if (s.drag) { const p = s.drag.p; plank(p.x, p.y, p.w, p.h, "#ffc794"); label(g, `${p.w}`, p.x + p.w / 2, p.y + p.h / 2, 12, "#5a3018"); }
        },
      };
    },
  };

  /* ---------- muurgaten dichten met passende stukken ---------- */
  GAMES.patch = {
    title: () => "Herstel de muur",
    help: (o) => `Sleep elk stuk behang in het gat met dezelfde vorm.${o.level >= 2 ? " Tik op een stuk om het te draaien tot het precies past." : ""}`,
    create(api) {
      const L = api.level, n = Math.min(6, 3 + Math.floor(L / 2)), tol = Math.max(16, 28 - L * 1.5), rotate = L >= 2;
      const cols = n <= 3 ? n : Math.ceil(n / 2), rows = n <= 3 ? 1 : 2;
      const shape = () => { const k = 5 + Math.floor(Math.random() * 3); return Array.from({ length: k }, (_, i) => { const a = (i / k) * TAU + rnd(-0.18, 0.18), r = rnd(22, 46); return [Math.cos(a) * r, Math.sin(a) * r]; }); };
      const holes = Array.from({ length: n }, (_, i) => ({ x: ((i % cols) + 0.5) * (W / cols) + rnd(-14, 14), y: rows === 1 ? 120 + rnd(-25, 25) : 68 + Math.floor(i / cols) * 128 + rnd(-8, 8), pts: shape(), filled: false }));
      const order = shuffle(holes.map((_, i) => i));
      const pieces = order.map((hole, i) => ({ hole, hx: (i + 0.5) * (W / n), hy: 355, x: (i + 0.5) * (W / n), y: 355, q: rotate ? Math.floor(Math.random() * 4) : 0, used: false }));
      const s = { holes, pieces, drag: null, time: Math.max(45, 70 - L * 2.5), tol };
      const turned = (pts, q) => pts.map(([x, y]) => (q === 1 ? [-y, x] : q === 2 ? [-x, -y] : q === 3 ? [y, -x] : [x, y]));
      const poly = (g, pts, x, y, k, fill, stroke, dash) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(x + p[0] * k, y + p[1] * k) : g.moveTo(x + p[0] * k, y + p[1] * k))); g.closePath(); g.fillStyle = fill; g.fill(); g.setLineDash(dash || []); g.strokeStyle = stroke; g.lineWidth = 3; g.stroke(); g.setLineDash([]); };
      const small = Math.min(1, (W / n - 8) / 92);
      return {
        state: s,
        status: () => `${holes.filter((h) => h.filled).length}/${n} gaten dicht · ⏱ ${Math.ceil(s.time)}s`,
        update(dt) { s.time -= dt; if (s.time <= 0) api.end(false, "De tijd is op."); },
        down(x, y) { const p = pieces.find((p) => !p.used && Math.hypot(p.x - x, p.y - y) < 46); if (p) s.drag = { p, sx: x, sy: y, moved: false }; },
        move(x, y) { const d = s.drag; if (!d) return; if (Math.hypot(x - d.sx, y - d.sy) > 7) d.moved = true; if (d.moved) { d.p.x = x; d.p.y = y; } },
        up() {
          const d = s.drag; if (!d) return; s.drag = null;
          const p = d.p;
          if (!d.moved) { if (rotate) p.q = (p.q + 1) % 4; return; }
          const h = holes[p.hole];
          if (!h.filled && p.q === 0 && Math.hypot(h.x - p.x, h.y - p.y) <= tol) { h.filled = true; p.used = true; if (holes.every((q) => q.filled)) api.end(true); return; }
          p.x = p.hx; p.y = p.hy;
        },
        draw(g) {
          g.fillStyle = "#e58aa3"; g.fillRect(0, 0, W, H);
          for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const x = 40 + i * 84 + (j % 2) * 40, y = 30 + j * 62; for (let k = 0; k < 5; k++) circle(g, x + Math.cos((k / 5) * TAU) * 8, y + Math.sin((k / 5) * TAU) * 8, 5.5, "#d2728f"); }
          for (const h of holes) h.filled ? poly(g, h.pts, h.x, h.y, 1, "#ffc7da", "#fff3e4") : poly(g, h.pts, h.x, h.y, 1, "#5b2c2e", "#c9a084");
          rr(g, 4, 296, W - 8, H - 300, 12, "#fff3e4", "#e9a463");
          for (const p of pieces) if (!p.used) { const big = s.drag?.p === p && s.drag.moved; poly(g, turned(holes[p.hole].pts, p.q), p.x, p.y, big ? 1 : small, big ? "rgba(255,199,218,.88)" : "#ffc7da", "#c04f78", big ? [7, 4] : null); }
        },
      };
    },
  };

  /* ---------- spijkers: timing ---------- */
  GAMES.hammer = {
    title: () => "Timmer het plafond dicht",
    help: () => "Tik (of druk op spatie) als de wijzer in het groene vak staat. Elke rake klap slaat een spijker in.",
    create(api) {
      const L = api.level, n = Math.min(10, 4 + Math.floor((L + 1) / 2)), speed = 0.5 + L * 0.06, zone = Math.max(0.12, 0.24 - L * 0.014);
      const s = { n, hit: 0, lives: 4, phase: 0, pos: 0, zone, at: rnd(0.15, 0.85 - zone), flash: 0, good: true };
      const strike = () => {
        if (s.flash > 0.12) return;
        s.good = s.pos >= s.at && s.pos <= s.at + zone; s.flash = 0.28;
        if (s.good) { s.hit++; s.at = rnd(0.06, 0.94 - zone); if (s.hit >= n) api.end(true); } else if (--s.lives <= 0) api.end(false, "Te vaak mis geslagen.");
      };
      return {
        state: s,
        status: () => `${s.hit}/${n} spijkers · missers over: ${s.lives - 1}`,
        update(dt) { s.phase = (s.phase + dt * speed) % 2; s.pos = s.phase < 1 ? s.phase : 2 - s.phase; s.flash -= dt; },
        down() { strike(); },
        key(code) { if (code === "Space" || code === "Enter") strike(); },
        draw(g) {
          g.fillStyle = "#f3dccb"; g.fillRect(0, 0, W, H);
          rr(g, 40, 40, W - 80, 150, 12, "#c08a60", "#7a4528", 4);
          for (let i = 0; i < n; i++) { const x = 40 + ((i + 0.5) * (W - 80)) / n, in_ = i < s.hit; rr(g, x - 3, in_ ? 108 : 70, 6, in_ ? 8 : 46, 2, "#8d8d99"); rr(g, x - 11, in_ ? 102 : 64, 22, 8, 3, in_ ? "#5fbf78" : "#a9a9b6", "#55555f"); }
          rr(g, 60, 280, W - 120, 46, 23, "#fff", "#7a2f52", 3);
          rr(g, 60 + s.at * (W - 120), 283, zone * (W - 120), 40, 8, "#7bd18c");
          rr(g, 60 + s.pos * (W - 120) - 4, 266, 8, 74, 4, "#7a2f52");
          if (s.flash > 0) label(g, s.good ? "Raak!" : "Mis!", W / 2, 230, 32, s.good ? "#2f9d55" : "#d6304f");
          label(g, "🔨  tik om te slaan", W / 2, 372, 18);
        },
      };
    },
  };

  /* ---------- meubel in elkaar zetten ---------- */
  // onderdelen van een bed met hemel, in logische bouwvolgorde (x, y, w, h in het bouwvak)
  const PARTS = [
    [140, 215, 360, 34, "Bodem"], [150, 250, 30, 55, "Poot"], [460, 250, 30, 55, "Poot"], [112, 90, 28, 215, "Hoofdbord"], [500, 140, 28, 165, "Voetbord"],
    [150, 178, 345, 36, "Matras"], [150, 138, 92, 40, "Kussen"], [260, 152, 234, 26, "Deken"], [112, 60, 120, 28, "Strik"],
  ];
  GAMES.assemble = {
    title: () => "Zet het bed in elkaar",
    help: () => "Onthoud de nummers in het bouwplan. Sleep daarna de onderdelen in die volgorde op hun plek.",
    create(api) {
      const L = api.level, n = Math.min(9, 4 + Math.floor((L + 1) / 2));
      const slots = PARTS.slice(0, n).map(([x, y, w, h, name]) => ({ x, y: y - 40, w, h, name, filled: false }));
      const order = shuffle(slots.map((_, i) => i));
      const trayCols = Math.ceil(n / 2);
      const pieces = shuffle(slots.map((sl, i) => i)).map((slot, i) => {
        const sl = slots[slot], cw = (W - 12) / trayCols, k = Math.min(1, (cw - 10) / sl.w, 52 / sl.h);
        const hx = 6 + (i % trayCols) * cw + cw / 2, hy = 306 + Math.floor(i / trayCols) * 60;
        return { slot, hx, hy, x: hx, y: hy, k, used: false };
      });
      const s = { slots, order, pieces, next: 0, show: Math.max(2.2, 5 - L * 0.3) + n * 0.25, mistakes: L >= 5 ? 3 : 4, drag: null, time: Math.max(35, 60 - L * 2), tol: Math.max(20, 34 - L * 1.6) };
      return {
        state: s,
        status: () => (s.show > 0 ? `Onthoud de volgorde… ${Math.ceil(s.show)}` : `${s.next}/${n} · fouten over: ${s.mistakes - 1} · ⏱ ${Math.ceil(s.time)}s`),
        update(dt) { if (s.show > 0) { s.show -= dt; return; } s.time -= dt; if (s.time <= 0) api.end(false, "De tijd is op."); },
        down(x, y) {
          if (s.show > 0) return;
          const p = pieces.find((p) => !p.used && Math.abs(p.x - x) < Math.max(24, (slots[p.slot].w * p.k) / 2 + 6) && Math.abs(p.y - y) < Math.max(24, (slots[p.slot].h * p.k) / 2 + 6));
          if (p) s.drag = p;
        },
        move(x, y) { if (s.drag) { s.drag.x = x; s.drag.y = y; } },
        up() {
          const p = s.drag; if (!p) return; s.drag = null;
          const own = slots[p.slot];
          // gelijke onderdelen (de twee poten) zijn onderling uitwisselbaar
          const target = slots.findIndex((t) => !t.filled && t.w === own.w && t.h === own.h && Math.hypot(t.x + t.w / 2 - p.x, t.y + t.h / 2 - p.y) <= s.tol);
          const want = slots[order[s.next]];
          if (target >= 0) {
            if (slots[target].w === want.w && slots[target].h === want.h && target === order[s.next]) { slots[target].filled = true; p.used = true; s.next++; if (s.next >= n) api.end(true); return; }
            if (own.w === want.w && own.h === want.h && slots[order[s.next]] === want && Math.hypot(want.x + want.w / 2 - p.x, want.y + want.h / 2 - p.y) <= s.tol) { want.filled = true; p.used = true; s.next++; if (s.next >= n) api.end(true); return; }
            if (--s.mistakes <= 0) return api.end(false, "Het bed viel weer uit elkaar.");
            s.show = 1.6; // even spieken
          }
          p.x = p.hx; p.y = p.hy;
        },
        draw(g) {
          g.fillStyle = "#dbeefa"; g.fillRect(0, 0, W, H);
          const part = (x, y, w, h, name) => rr(g, x, y, w, h, 7, name === "Deken" || name === "Strik" ? "#ff9fbd" : name === "Matras" || name === "Kussen" ? "#fff7ee" : "#e9b27d", "#8a4a33");
          for (const sl of slots) {
            if (sl.filled) part(sl.x, sl.y, sl.w, sl.h, sl.name);
            else { g.setLineDash([6, 5]); rr(g, sl.x, sl.y, sl.w, sl.h, 7, "rgba(255,255,255,.55)", "#5b8fb8"); g.setLineDash([]); }
          }
          if (s.show > 0) order.forEach((slot, i) => { const sl = slots[slot]; if (sl.filled) return; const x = sl.x + sl.w / 2, y = sl.y + sl.h / 2; circle(g, x, y, 13, "#7a2f52"); label(g, String(i + 1), x, y + 1, 15, "#fff"); });
          rr(g, 3, 274, W - 6, H - 277, 12, "#fff3e4", "#e9a463");
          for (const p of pieces) if (!p.used) { const sl = slots[p.slot], k = s.drag === p ? 1 : p.k; part(p.x - (sl.w * k) / 2, p.y - (sl.h * k) / 2, sl.w * k, sl.h * k, sl.name); if (s.drag !== p) label(g, sl.name, p.x, p.y + 33, 11); }
        },
      };
    },
  };

  /* ---------- planten water geven ---------- */
  GAMES.water = {
    title: () => "Vul de nieuwe bloempotten",
    help: () => "Houd een pot ingedrukt om water te geven en laat los als het water tussen de twee streepjes staat.",
    create(api) {
      const L = api.level, n = Math.min(6, 3 + Math.floor(L / 3)), rate = 0.28 + L * 0.025, tol = Math.max(0.06, 0.11 - L * 0.006);
      const pots = Array.from({ length: n }, () => ({ level: 0, target: rnd(0.4, 0.82), done: false }));
      const s = { pots, active: -1, lives: 4, tol, flash: 0, msg: "" };
      const cw = W / n, pw = Math.min(84, cw - 18);
      const release = () => {
        const p = pots[s.active]; s.active = -1;
        if (!p) return;
        if (Math.abs(p.level - p.target) <= tol) { p.done = true; s.msg = "Precies goed!"; s.flash = 0.8; if (pots.every((q) => q.done)) api.end(true); }
        else if (p.level > p.target + tol) { p.level = 0; s.msg = "Te veel water!"; s.flash = 0.9; if (--s.lives <= 0) api.end(false, "De planten zijn verzopen."); }
      };
      return {
        state: s,
        status: () => `${pots.filter((p) => p.done).length}/${n} planten · fouten over: ${s.lives - 1}`,
        update(dt) { s.flash -= dt; const p = pots[s.active]; if (p) { p.level = Math.min(1, p.level + rate * dt); if (p.level >= 1) release(); } },
        down(x) { const i = Math.floor(x / cw); if (pots[i] && !pots[i].done) s.active = i; },
        up() { if (s.active >= 0) release(); },
        draw(g) {
          g.fillStyle = "#e6f8ee"; g.fillRect(0, 0, W, H);
          if (s.flash > 0) label(g, s.msg, W / 2, 36, 24, s.msg.startsWith("P") ? "#2f9d55" : "#d6304f");
          pots.forEach((p, i) => {
            const x = i * cw + cw / 2 - pw / 2, y = 150, h = 220;
            rr(g, x, y, pw, h, 12, "#fff", "#c4684a", 4);
            if (p.level > 0) rr(g, x + 4, y + h - 4 - (h - 8) * p.level, pw - 8, (h - 8) * p.level, 6, "#7fc8ff");
            const ty = y + h - 4 - (h - 8) * p.target, band = (h - 8) * tol;
            g.fillStyle = "rgba(95,191,120,.35)"; g.fillRect(x + 3, ty - band, pw - 6, band * 2);
            g.strokeStyle = "#2f9d55"; g.lineWidth = 3; for (const yy of [ty - band, ty + band]) { g.beginPath(); g.moveTo(x - 6, yy); g.lineTo(x + pw + 6, yy); g.stroke(); }
            label(g, p.done ? "🌸" : "🌱", x + pw / 2, 112, p.done ? 54 : 34);
            if (s.active === i) label(g, "🚿", x + pw / 2, 66, 40);
          });
          label(g, "Ingedrukt houden = water geven", W / 2, 398, 14);
        },
      };
    },
  };

  /* ---------- kapotte lijst: puzzel ---------- */
  function painting(w, h) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"), sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#9fd8ff"); sky.addColorStop(1, "#ffe0ea"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    circle(g, w * 0.83, h * 0.17, 38, "#ffe27a");
    for (const [x, y] of [[0.2, 0.18], [0.52, 0.1]]) for (const [dx, r] of [[-26, 18], [0, 27], [28, 17]]) circle(g, x * w + dx, y * h, r, "#fff");
    g.fillStyle = "#8fd69a"; g.beginPath(); g.ellipse(w * 0.3, h * 1.04, w * 0.55, h * 0.36, 0, 0, TAU); g.fill();
    g.fillStyle = "#6fc27f"; g.beginPath(); g.ellipse(w * 0.85, h * 1.08, w * 0.45, h * 0.34, 0, 0, TAU); g.fill();
    rr(g, w * 0.12, h * 0.46, w * 0.27, h * 0.32, 6, "#fff3e4", "#c4684a", 4);
    g.fillStyle = "#ff7aa5"; g.beginPath(); g.moveTo(w * 0.09, h * 0.48); g.lineTo(w * 0.255, h * 0.27); g.lineTo(w * 0.42, h * 0.48); g.fill();
    rr(g, w * 0.22, h * 0.6, w * 0.07, h * 0.18, 4, "#8a4a33"); rr(g, w * 0.145, h * 0.54, w * 0.055, h * 0.08, 3, "#7fd0ff"); rr(g, w * 0.31, h * 0.54, w * 0.055, h * 0.08, 3, "#7fd0ff");
    [[0.55, 0.7, "#ff5c73"], [0.68, 0.82, "#b79cff"], [0.8, 0.68, "#ffd36b"], [0.92, 0.84, "#ff8fb3"], [0.46, 0.86, "#fff"], [0.08, 0.9, "#ffd36b"]].forEach(([x, y, col]) => {
      rr(g, x * w - 3, y * h, 6, 44, 3, "#3f9c5d");
      for (let k = 0; k < 5; k++) circle(g, x * w + Math.cos((k / 5) * TAU) * 14, y * h + Math.sin((k / 5) * TAU) * 14, 11, col);
      circle(g, x * w, y * h, 8, "#fff3b0");
    });
    return c;
  }
  const swapsNeeded = (a) => { const seen = new Array(a.length).fill(false); let cycles = 0; for (let i = 0; i < a.length; i++) if (!seen[i]) { cycles++; for (let j = i; !seen[j]; j = a[j]) seen[j] = true; } return a.length - cycles; };
  GAMES.puzzle = {
    title: () => "Herstel het kapotte schilderij",
    help: () => "Tik twee scherven aan om ze te wisselen tot de afbeelding klopt. Het voorbeeld staat rechts.",
    create(api) {
      const L = api.level;
      const [cols, rows] = L < 2 ? [3, 2] : L < 4 ? [3, 3] : L < 7 ? [4, 3] : [4, 4];
      const n = cols * rows, pw = 480, ph = 360, ox = 14, oy = 30, tw = pw / cols, th = ph / rows;
      let tiles;
      do tiles = shuffle(Array.from({ length: n }, (_, i) => i)); while (swapsNeeded(tiles) < n - 3);
      const img = painting(pw, ph);
      const s = { tiles, cols, rows, sel: -1, moves: swapsNeeded(tiles) + Math.max(2, 6 - Math.floor(L / 2)), time: 40 + n * 4 - L * 2 };
      s.centre = (i) => [ox + (i % cols + 0.5) * tw, oy + (Math.floor(i / cols) + 0.5) * th];
      return {
        state: s,
        status: () => `Wissels over: ${s.moves} · ⏱ ${Math.ceil(s.time)}s`,
        update(dt) { s.time -= dt; if (s.time <= 0) api.end(false, "De tijd is op."); },
        down(x, y) {
          const cx = Math.floor((x - ox) / tw), cy = Math.floor((y - oy) / th);
          if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;
          const i = cy * cols + cx;
          if (s.sel < 0) { s.sel = i; return; }
          if (s.sel === i) { s.sel = -1; return; }
          [tiles[i], tiles[s.sel]] = [tiles[s.sel], tiles[i]]; s.sel = -1; s.moves--;
          if (tiles.every((t, k) => t === k)) api.end(true); else if (s.moves <= 0) api.end(false, "Geen wissels meer over.");
        },
        draw(g) {
          g.fillStyle = "#7d4a39"; g.fillRect(0, 0, W, H);
          tiles.forEach((t, i) => {
            const x = ox + (i % cols) * tw, y = oy + Math.floor(i / cols) * th;
            g.drawImage(img, (t % cols) * tw, Math.floor(t / cols) * th, tw, th, x + 1, y + 1, tw - 2, th - 2);
            if (i === s.sel) rr(g, x + 3, y + 3, tw - 6, th - 6, 5, null, "#ff2f7d", 5);
          });
          rr(g, 507, 28, 120, 94, 6, "#fff3e4"); g.drawImage(img, 511, 32, 112, 84); label(g, "Voorbeeld", 567, 136, 13, "#fff3e4");
        },
      };
    },
  };

  /* ====================================================================== speler */
  function play(type, { level = 0, skin, canvas, onStatus, onEnd }) {
    const def = GAMES[type];
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;
    let over = false, raf = 0, last = performance.now();
    const api = {
      level, skin,
      end(won, why) { if (over) return; over = true; draw(); stop(); onEnd(won, why); },
    };
    const game = def.create(api);
    const draw = () => { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); game.draw(ctx); onStatus?.(game.status()); };
    const frame = (now) => {
      // tabblad op de achtergrond: tijd niet in één klap laten wegtikken
      const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
      if (over) return;
      game.update?.(dt);
      if (over) return;
      draw();
      raf = requestAnimationFrame(frame);
    };
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
    const down = (e) => { e.preventDefault(); canvas.setPointerCapture?.(e.pointerId); if (!over) game.down?.(...pos(e)); };
    const move = (e) => { if (!over) game.move?.(...pos(e)); };
    const up = (e) => { if (!over) game.up?.(...pos(e)); };
    const key = (e) => { if (!over && !e.repeat) game.key?.(e.code); };
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    window.addEventListener("keydown", key);
    function stop() {
      over = true; cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", key);
    }
    draw();
    raf = requestAnimationFrame(frame);
    return { stop, state: game.state, type, level };
  }

  window.SallyGames = {
    play, TYPES: Object.keys(GAMES),
    title: (type, o) => GAMES[type].title(o),
    help: (type, o) => GAMES[type].help(o),
  };
})();
