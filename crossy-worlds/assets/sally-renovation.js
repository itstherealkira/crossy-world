/*
 * Sally's renovatie: voortgang + hartjes (opslag), de lijst reparaties en het decor van de gang
 * en de verlaten slaapkamer. Beide ruimtes worden van binnenuit bekeken (voorwand = camera).
 * Coördinaten: x van links naar rechts, y omhoog, z van de achterwand (0) naar de camera.
 */
(() => {
  "use strict";
  const SK = window.SallyKit;
  if (!SK) return;
  const { TAU, clamp, hash, rgb, mix, css, mmul, mT, mS, mRX, mRY, mRZ, CAM, setCamera, project, newObj, push, pop, rbox, ell, cyl, glow, paint } = SK;

  /* ====================================================================== voortgang + hartjes */
  const KEY = "crossyworlds.sally.house.v1";
  const MAX_HEARTS = 5, REGEN_MS = 5 * 60 * 1000;
  let memory = null; // terugval als localStorage niet beschikbaar is

  const fresh = () => ({ v: 1, hearts: { n: MAX_HEARTS, at: null }, done: {}, level: 0, abandoned: null, draft: null });
  function read() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { d = memory; }
    return d && typeof d === "object" ? Object.assign(fresh(), d) : memory || fresh();
  }
  function write(d) {
    memory = d;
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; }
  }
  /** Rekent verstreken tijd om in hartjes. `at` = begin van de lopende 5 minuten. */
  function regen(h, now) {
    let n = clamp(Math.floor(Number(h?.n)), 0, MAX_HEARTS);
    if (!Number.isFinite(n)) n = MAX_HEARTS;
    if (n >= MAX_HEARTS) return { n: MAX_HEARTS, at: null };
    let at = Number(h.at) || now;
    if (at > now) at = now; // klok teruggezet: opnieuw tellen vanaf nu, nooit vastlopen
    const k = Math.floor((now - at) / REGEN_MS);
    n = Math.min(MAX_HEARTS, n + k);
    return { n, at: n >= MAX_HEARTS ? null : at + k * REGEN_MS };
  }
  const store = {
    KEY, MAX_HEARTS, REGEN_MS, read,
    patch(fn) { const d = read(); fn(d); write(d); return d; },
    /** { n, at, next (ms tot volgend hartje), full (ms tot vol) } */
    hearts(now = Date.now()) {
      const d = read(), h = regen(d.hearts, now);
      if (h.n !== d.hearts.n || h.at !== d.hearts.at) { d.hearts = h; write(d); }
      const next = h.at == null ? 0 : h.at + REGEN_MS - now;
      return { n: h.n, at: h.at, next, full: h.at == null ? 0 : next + (MAX_HEARTS - h.n - 1) * REGEN_MS };
    },
    spend(now = Date.now()) {
      const d = read(), h = regen(d.hearts, now);
      if (h.n <= 0) return false;
      d.hearts = { n: h.n - 1, at: h.at ?? now };
      write(d);
      return true;
    },
    done() { return read().done; },
    count() { return Object.keys(read().done).filter((k) => REPAIRS.some((r) => r.id === k)).length; },
    complete(id) { return this.patch((d) => { d.done[id] = true; d.level = Object.keys(d.done).length; }); },
  };

  /* ====================================================================== reparaties */
  const REPAIRS = [
    { id: "webs", name: "Spinnenwebben verwijderen", emoji: "🕸️", game: "wipe", skin: "webs", unlock: "Lichtslinger en raam met gordijnen", at: [1.0, 3.8, 0.4] },
    { id: "bugs", name: "Insecten verwijderen", emoji: "🪲", game: "catch", unlock: "Mandje en klok", at: [5.2, 0.4, 6.6] },
    { id: "boxes", name: "Stoffige dozen opruimen", emoji: "📦", game: "sort", unlock: "Boekenstapel", at: [12.4, 2.7, 2.4] },
    { id: "floor", name: "Vloer repareren", emoji: "🪵", game: "planks", unlock: "Vloerkleden en vloerkleur", at: [8.4, 0.3, 7.6] },
    { id: "walls", name: "Muren schoonmaken en herstellen", emoji: "🧱", game: "patch", unlock: "Wanddecoratie en muurkleur", at: [8.6, 2.2, 0.1] },
    { id: "ceiling", name: "Plafond herstellen", emoji: "🔨", game: "hammer", unlock: "Lampen", at: [8.0, 4.7, 2.6] },
    { id: "furniture", name: "Kapotte meubels herstellen", emoji: "🪑", game: "assemble", unlock: "Alle meubels", at: [11.0, 1.2, 6.8] },
    { id: "plants", name: "Plantenhoek herstellen", emoji: "🪴", game: "water", unlock: "Bloemen en planten", at: [2.4, 0.9, 6.0] },
    { id: "decor", name: "Oude decoratie herstellen", emoji: "🖼️", game: "puzzle", unlock: "Wandplanken", at: [5.9, 1.2, 0.4] },
    { id: "deepclean", name: "Kamer schoonmaken", emoji: "🧹", game: "wipe", skin: "dirt", unlock: "Knuffels, kussen en snoeppot", at: [3.6, 0.3, 9.0] },
  ];

  /* ====================================================================== tekenhulpjes */
  const quad = (ctx, pts, fill, stroke, lw = 1) => {
    ctx.beginPath();
    pts.forEach((p, i) => { const q = project(p[0], p[1], p[2]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.closePath();
    if (fill) { ctx.fillStyle = Array.isArray(fill) ? css(fill) : fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); ctx.lineWidth = 1; }
  };
  const stroke3 = (ctx, pts, color, lw = 1.5) => {
    ctx.beginPath();
    pts.forEach((p, i) => { const q = project(p[0], p[1], p[2]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke(); ctx.lineWidth = 1;
  };
  // een punt op een wand: u langs de wand, v hoogte
  const onWall = (W, wall) => (u, v) => (wall === "N" || wall === "A" ? [u, v, 0] : wall === "L" ? [0, v, u] : [W, v, u]);
  const rectOn = (ctx, P, u0, v0, u1, v1, fill, s, lw) => quad(ctx, [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], fill, s, lw);
  const blob = (ctx, P, u, v, ru, rv, seed, fill, s, n = 11, lw = 1) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 0.6 + hash(seed + i * 7.3) * 0.7; pts.push(P(u + Math.cos(a) * ru * k, v + Math.sin(a) * rv * k)); }
    quad(ctx, pts, fill, s, lw);
  };
  const floorP = (x, z) => [x, 0.004, z];

  const flowerPaper = (ctx, P, len, H, base, flower) => {
    rectOn(ctx, P, 0, 0, len, H, base);
    for (let i = 0; i * 1.25 < len; i++) for (let j = 0; j < 4; j++) {
      const u = 0.6 + i * 1.25 + (j % 2) * 0.6, v = 0.85 + j * 0.95;
      if (u > len - 0.3 || v > H - 0.4) continue;
      for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU + 0.3; blobCircle(ctx, P, u + Math.cos(a) * 0.12, v + Math.sin(a) * 0.12, 0.085, flower); }
      blobCircle(ctx, P, u, v, 0.055, base);
    }
  };
  const blobCircle = (ctx, P, u, v, r, fill) => {
    const pts = [];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pts.push(P(u + Math.cos(a) * r, v + Math.sin(a) * r)); }
    quad(ctx, pts, fill);
  };

  const cobweb = (ctx, centre, a, b, spokes = 6, rings = 5) => {
    // web gespannen tussen een hoekpunt en twee randrichtingen a en b
    const at = (i, r) => { const t = i / (spokes - 1); return [0, 1, 2].map((k) => centre[k] + (a[k] * (1 - t) + b[k] * t) * r); };
    for (let i = 0; i < spokes; i++) stroke3(ctx, [centre, at(i, 1)], "rgba(255,250,245,.55)", 1);
    for (let k = 1; k <= rings; k++) {
      const pts = [];
      for (let i = 0; i < spokes; i++) { pts.push(at(i, k / rings)); if (i < spokes - 1) pts.push(at(i + 0.5, (k / rings) * 0.86)); }
      stroke3(ctx, pts, "rgba(255,250,245,.45)", 1);
    }
  };

  const bug = (ctx, p, size, ang, t, spider) => {
    const q = project(p[0], p[1], p[2]), s = (size * CAM.F) / q[2];
    ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(ang);
    ctx.strokeStyle = "#3a1f1c"; ctx.lineWidth = Math.max(1, s * 0.14);
    const legs = spider ? 4 : 3;
    for (const side of [-1, 1]) for (let i = 0; i < legs; i++) {
      const x = (i - (legs - 1) / 2) * s * 0.55, w = Math.sin(t * 14 + i * 2 + side) * s * 0.18;
      ctx.beginPath(); ctx.moveTo(x * 0.5, 0); ctx.lineTo(x + w, side * s * 0.8); ctx.lineTo(x * 1.5 + w, side * s * 1.15); ctx.stroke();
    }
    ctx.fillStyle = spider ? "#352230" : "#4a2418";
    ctx.beginPath(); ctx.ellipse(0, 0, s * (spider ? 0.55 : 0.85), s * 0.55, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(s * (spider ? 0.6 : 0.9), 0, s * 0.32, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(255,220,200,.45)"; ctx.beginPath(); ctx.ellipse(-s * 0.15, -s * 0.18, s * 0.3, s * 0.14, 0, 0, TAU); ctx.fill();
    ctx.restore(); ctx.lineWidth = 1;
  };

  /* ====================================================================== 3D-rommel en herstelde dingen */
  const O = (x, y, z, ry, build) => { const o = newObj(0.022, [92, 48, 48]); push(o, mmul(mT(x, y, z), mRY(ry))); build(o); pop(o); return o; };
  const cardboard = (o, x, y, z, sx, sy, sz, open) => {
    rbox(o, x, y, z, sx, sy, sz, "#c49566", { r: 0.03, top: "#d8ab7c" });
    rbox(o, x, y + sy - 0.001, z, sx * 0.16, 0.012, sz * 0.98, "#e8cfa6", { r: 0, noOutline: true });
    rbox(o, x - sx * 0.2, y + sy * 0.3, z + sz / 2, sx * 0.3, sy * 0.25, 0.015, "#efe0c2", { r: 0, noOutline: true });
    if (open) { push(o, mmul(mT(x + sx / 2, y + sy, z), mRZ(0.9))); rbox(o, 0.3, 0, 0, 0.6, 0.05, sz, "#c89a6b", { r: 0.01 }); pop(o); }
  };
  const stick = (o, x, y, z, len, rx, ry, rz, color = "#b67c4c") => {
    push(o, mmul(mT(x, y, z), mmul(mRY(ry), mmul(mRZ(rz), mRX(rx))))); rbox(o, 0, -0.07, 0, len, 0.14, 0.14, color, { r: 0.03 }); pop(o);
  };
  const pot = (o, tipped) => {
    if (tipped) {
      push(o, mmul(mT(0, 0.34, 0), mRZ(1.62))); cyl(o, 0, 0, 0, 0.24, 0.7, "#c4684a", { seg: 11, rt: 0.36, bottom: true }); cyl(o, 0, 0.36, 0, 0.39, 0.1, "#d67a58", { seg: 11 }); pop(o);
      for (let i = 0; i < 9; i++) ell(o, -0.5 - hash(i * 3) * 0.7, 0.05, (hash(i * 5) - 0.5) * 0.8, 0.14, 0.05, 0.12, "#5c3d2c", { lat: 3, lon: 6, noOutline: true });
      for (let i = 0; i < 5; i++) { stick(o, -0.9, 0.25 + i * 0.07, (i - 2) * 0.12, 0.8, 0, (i - 2) * 0.35, -0.35 + i * 0.1, "#7a6a3a"); ell(o, -1.3, 0.32 + (i % 3) * 0.14, (i - 2) * 0.28, 0.16, 0.05, 0.1, i % 2 ? "#8a7438" : "#a08948", { lat: 3, lon: 6 }); }
    }
  };
  const brokenFrame = (o, w, h, c) => {
    push(o, mRX(-0.18));
    rbox(o, 0, 0, 0, w, h, 0.1, c, { r: 0.03 });
    rbox(o, 0, 0.12, 0.05, w - 0.24, h - 0.24, 0.02, "#8e8f96", { r: 0, noOutline: true });
    pop(o);
  };

  function junk(done) {
    const list = [];
    const add = (x, z, hx, hz, solid, o, y = 0) => list.push({ x, z, hx, hz, solid, o, y });
    if (!done.boxes) {
      add(12.5, 2.2, 1.2, 0.8, true, O(12.5, 0, 2.2, -0.12, (o) => { cardboard(o, 0, 0, 0, 2.0, 1.5, 1.3); cardboard(o, 0.15, 1.52, -0.05, 1.3, 0.95, 1.0); rbox(o, -0.7, 1.5, 0.15, 0.7, 0.16, 0.5, "#6f6a8a", { r: 0.02 }); }));
      add(13.0, 4.7, 0.8, 0.7, true, O(13.0, 0, 4.7, -0.5, (o) => cardboard(o, 0, 0, 0, 1.2, 1.1, 1.1, true)));
      add(1.2, 8.6, 0.7, 0.6, true, O(3.0, 0, 9.3, 0.5, (o) => cardboard(o, 0, 0, 0, 1.0, 0.65, 0.8, true)));
    }
    if (!done.furniture) {
      add(10.9, 5.9, 0.9, 0.8, true, O(10.9, 0, 5.9, -0.3, (o) => {
        stick(o, 0, 0.55, 0, 1.4, 0, 0, 1.05); stick(o, 0.4, 0.45, 0.35, 1.2, 0, 0, 1.25); stick(o, -0.2, 0.18, 0.5, 1.7, 0, 0.35, 0.05); stick(o, 0.1, 0.75, 0.1, 1.2, 0, 1.2, -0.2); stick(o, 0.7, 0.1, 0.7, 0.9, 0, -0.8, 0);
      }));
      add(11.6, 8.2, 1.0, 0.7, true, O(11.6, 0, 8.2, 0.25, (o) => {
        push(o, mmul(mT(0, 0.62, 0), mRZ(-0.28))); rbox(o, 0, 0, 0, 2.0, 0.16, 1.1, "#a86f43", { r: 0.04 }); pop(o);
        stick(o, -0.8, 0.4, 0.4, 0.9, 0, 0, 1.45); stick(o, -0.75, 0.4, -0.4, 0.9, 0, 0, 1.7); stick(o, 0.9, 0.12, 0.6, 1.0, 0, 0.9, 0.05); stick(o, 0.2, 0.1, 0.85, 0.8, 0, -0.3, 0);
      }));
    }
    if (!done.plants) add(2.5, 6.0, 0.6, 0.5, true, O(2.7, 0, 6.0, 0.15, (o) => pot(o, true)));
    if (!done.decor) {
      add(5.6, 0.35, 0.8, 0.2, false, O(5.9, 0, 0.45, 0.05, (o) => brokenFrame(o, 1.5, 1.1, "#c9a06f")));
      add(4.6, 0.3, 0.5, 0.2, false, O(4.7, 0, 0.35, -0.1, (o) => brokenFrame(o, 0.95, 0.75, "#a2805c")));
      add(0.4, 6.1, 0.2, 0.8, false, O(0.4, 0, 5.8, Math.PI / 2 + 0.06, (o) => brokenFrame(o, 1.3, 1.7, "#e6c9ae")));
    }
    if (!done.deepclean) {
      add(10.4, 1.2, 0.5, 0.4, false, O(10.4, 0, 1.1, 0.2, (o) => { push(o, mmul(mT(0, 0.42, 0), mRZ(1.4))); cyl(o, 0, 0.1, 0, 0.42, 0.65, "#e8a3a0", { seg: 12, rt: 0.22 }); cyl(o, 0, 0.6, 0, 0.05, 0.5, "#c9a24e", { seg: 6 }); cyl(o, 0, 0.88, 0, 0.18, 0.07, "#c9a24e", { seg: 10 }); pop(o); }));
      add(9.7, 8.1, 0.5, 0.4, false, O(9.5, 0, 8.4, 0.35, (o) => { rbox(o, 0, 0, 0, 1.0, 0.24, 0.7, "#8e5a96", { r: 0.04 }); rbox(o, 0.03, 0.04, 0.01, 1.0, 0.16, 0.72, "#efe2c6", { r: 0.01, noOutline: true }); }));
      add(12.2, 0.9, 0.5, 0.4, false, O(12.3, 0, 0.8, -0.2, (o) => { rbox(o, 0, 0, 0, 0.8, 0.16, 0.55, "#d98aa4", { r: 0.03 }); rbox(o, 0.05, 0.16, 0, 0.75, 0.15, 0.5, "#86b6bf", { r: 0.03 }); }));
      add(3.3, 10.0, 0.5, 0.4, false, O(2.9, 0, 9.9, 0.7, (o) => ell(o, 0, 0.1, 0, 0.55, 0.25, 0.35, "#b99a78", { lat: 3, lon: 7 })));
    }
    return list;
  }

  /* ====================================================================== deuren */
  function door(ctx, W, wall, u, w, h, kind) {
    const P = onWall(W, wall), a = u - w / 2, b = u + w / 2;
    const old = kind === "old";
    rectOn(ctx, P, a - 0.18, 0, b + 0.18, h + 0.18, old ? "#cdb096" : "#fff6ea", "rgba(110,55,70,.7)", 1.5);
    rectOn(ctx, P, a, 0, b, h, old ? "#9a5c58" : "#ff9fbd", "rgba(110,55,70,.8)", 1.5);
    for (const [v0, v1] of [[0.3, h * 0.42], [h * 0.5, h - 0.3]]) rectOn(ctx, P, a + 0.2, v0, b - 0.2, v1, old ? "#87504f" : "#ffbcd2", "rgba(110,55,70,.5)");
    const knob = u + (wall === "L" ? -1 : 1) * w * 0.3;
    blobCircle(ctx, P, knob, h * 0.45, 0.11, old ? "#c7a15c" : "#ffe27a");
    if (old) { stroke3(ctx, [P(a + 0.3, h - 0.5), P(a + 0.7, h - 1.3), P(a + 0.55, h - 1.9)], "rgba(50,20,20,.55)", 1.5); }
    else { for (const s of [-1, 1]) blobCircle(ctx, P, u + s * 0.16, h + 0.02, 0.15, "#ff6f9f"); blobCircle(ctx, P, u, h + 0.02, 0.09, "#e45a92"); }
  }
  /** Schermveelhoek van een deur (voor aanklikken). */
  function doorHull(W, d) {
    const P = onWall(W, d.wall), a = d.u - d.w / 2 - 0.15, b = d.u + d.w / 2 + 0.15;
    return [P(a, 0), P(b, 0), P(b, d.h + 0.2), P(a, d.h + 0.2)].map((p) => project(p[0], p[1], p[2]));
  }

  /* ====================================================================== ruimtes */
  function frontCamera(W, D, ty, dist, focal, cy) {
    return () => {
      setCamera([W / 2, ty, D / 2], 0, 0.12, dist, focal, 500, cy);
      CAM.r = [1, 0, 0]; // van binnenuit: +x is rechts op het scherm
    };
  }

  const ABANDONED = {
    id: "abandoned", title: "Verlaten slaapkamer", W: 14, D: 11, H: 5,
    camera: frontCamera(14, 11, 1.9, 12.5, 823, 305),
    doors: [{ to: "hall", wall: "N", u: 2.4, w: 1.7, h: 3.3, label: "Naar de gang", stand: [2.4, 0.7], spawnFrom: [2.4, 2.4], kind: "old" }],
    walls: { N: { u0: 0.2, u1: 13.8, vmax: 4.55 }, L: { u0: 0.4, u1: 6.2, vmax: 4.55 }, R: { u0: 0.4, u1: 6.2, vmax: 4.55 } },
  };
  // zichtbare vloerstrook: dichter bij de camera wordt het beeld smaller
  ABANDONED.xMargin = (z) => Math.max(0.45, 7 - 0.607 * (17.9 - z) + 0.55);
  ABANDONED.zMax = 10.4;

  const HALL = {
    id: "hall", title: "Verlaten gangetje", W: 6, D: 12, H: 4.6,
    camera: frontCamera(6, 12, 1.85, 14, 780, 300),
    doors: [
      { to: "bedroom", wall: "L", u: 8.4, w: 1.7, h: 3.3, label: "Naar Sally's slaapkamer", stand: [0.65, 8.4], spawnFrom: [2.2, 8.4], kind: "new" },
      { to: "abandoned", wall: "N", u: 3, w: 1.9, h: 3.4, label: "Sally's Abandoned Bedroom", stand: [3, 0.7], spawnFrom: [3, 2.4], kind: "old" },
    ],
    walls: {},
    xMargin: () => 0.5,
    zMax: 11,
  };

  /* ---------- verlaten slaapkamer ---------- */
  const WARM_FLOOR = "#c9895a";
  ABANDONED.background = function (ctx, done, design, kit) {
    const { W, H } = this, Z = this.D + 3;
    const wallCol = done.walls ? kit.WALL_COLORS[design.wall ?? 0] : null;
    const base = done.walls ? rgb(wallCol.a) : rgb("#c4687f");
    const petal = done.walls ? mix(wallCol.accent, "#ffffff", 0.25) : rgb("#aa536d");
    // plafond
    quad(ctx, [[0, H, 0], [W, H, 0], [W, H, Z], [0, H, Z]], done.ceiling ? "#fff3e6" : "#bd9c84");
    if (!done.ceiling) {
      const C = (u, v) => [u, H - 0.002, v];
      blob(ctx, C, 8.0, 3.0, 1.6, 1.5, 4, "#9a7660", "rgba(60,30,25,.55)", 13, 1.5);
      blob(ctx, C, 8.0, 3.1, 1.15, 1.0, 9, "#5b3b30", null, 11);
      for (let i = 0; i < 4; i++) stroke3(ctx, [C(7.0, 2.3 + i * 0.5), C(9.1, 2.4 + i * 0.5)], "#8d6347", 4);
      for (const [x, z, s] of [[3.5, 2, 1], [11.5, 1.5, 7], [5.6, 4.6, 13], [11, 5, 21]]) { blob(ctx, C, x, z, 0.7, 0.8, s, "rgba(120,80,50,.25)"); stroke3(ctx, [C(x - 1, z - 0.6), C(x - 0.2, z), C(x + 0.3, z - 0.3), C(x + 1.1, z + 0.7)], "rgba(70,40,30,.6)", 1.3); }
    } else {
      for (const x of [3.5, 10.5]) stroke3(ctx, [[x, H - 0.003, 0], [x, H - 0.003, Z]], "rgba(235,200,175,.55)", 2);
    }
    // wanden
    for (const [name, len] of [["N", W], ["L", Z], ["R", Z]]) {
      const P = onWall(W, name);
      const shade = name === "N" ? 0 : 0.08;
      flowerPaper(ctx, P, len, H, css(mix(base, "#5a2438", shade)), css(mix(petal, "#5a2438", shade)));
      rectOn(ctx, P, 0, 0, len, 0.34, done.walls ? "#fff6ea" : "#bd9a82", "rgba(110,60,60,.35)");
      rectOn(ctx, P, 0, H - 0.22, len, H, done.walls ? "#fff0e2" : "#c3a28a", "rgba(110,60,60,.3)");
      if (!done.walls) {
        const spots = name === "N" ? [[8.7, 1.9, 0.45, 1.0, 3], [3.9, 1.4, 0.3, 0.7, 11], [13.2, 3.6, 0.4, 0.5, 5]] : [[1.2, 1.2, 0.35, 0.7, 17], [5.6, 3.2, 0.3, 0.8, 23]];
        for (const [u, v, ru, rv, s] of spots) { blob(ctx, P, u, v, ru, rv, s, "#c9a084", "rgba(80,30,40,.6)", 13, 1.5); stroke3(ctx, [P(u - ru * 0.6, v), P(u + ru * 0.5, v)], "rgba(120,80,60,.5)", 1); stroke3(ctx, [P(u - ru * 0.4, v - rv * 0.4), P(u + ru * 0.4, v - rv * 0.4)], "rgba(120,80,60,.5)", 1); }
        for (let i = 0; i < (name === "N" ? 7 : 3); i++) {
          const u = 0.8 + hash(i * 9.7 + len) * (Math.min(len, 12) - 1.6), v = 1.6 + hash(i * 4.1 + shade) * 2.8;
          stroke3(ctx, [P(u, v), P(u + 0.18, v - 0.45), P(u - 0.05, v - 0.8), P(u + 0.2, v - 1.35)], "rgba(70,25,40,.6)", 1.4);
          stroke3(ctx, [P(u - 0.05, v - 0.8), P(u - 0.35, v - 1.05)], "rgba(70,25,40,.5)", 1);
        }
        for (let i = 0; i < 6; i++) blob(ctx, P, 0.5 + hash(i * 3.9 + len) * (Math.min(len, 13) - 1), 0.5 + hash(i) * 0.5, 0.7, 0.4, i * 11, "rgba(90,50,35,.2)");
      }
    }
    // vloer
    quad(ctx, [[0, 0, 0], [W, 0, 0], [W, 0, Z], [0, 0, Z]], done.floor ? rgb(kit.FLOORS[design.floor ?? 0].a) : "#9c633f");
    const floor = kit.FLOORS[design.floor ?? 0];
    if (done.floor && floor.kind === "tile") {
      for (let i = 0; i < W; i++) for (let j = 0; j < Z; j++) quad(ctx, [floorP(i, j), floorP(i + 1, j), floorP(i + 1, j + 1), floorP(i, j + 1)], (i + j) % 2 ? floor.b : floor.a);
    } else {
      const tone = done.floor ? rgb(floor.a === "#f1b685" ? "#e9a870" : floor.a) : rgb(WARM_FLOOR);
      for (let r = 0, z = 0; z < Z; r++, z += 0.62) {
        let x = -hash(r * 3.7) * 3;
        while (x < W) {
          const len = 2.2 + hash(r * 9.1 + x) * 2.2, x0 = Math.max(0, x), x1 = Math.min(W, x + len), h = hash(r * 5.3 + x);
          const col = done.floor ? mix(tone, h > 0.5 ? "#ffffff" : "#b9734a", 0.05 + h * 0.08) : mix(tone, "#4a2a1c", 0.08 + h * 0.34);
          if (x1 - x0 > 0.05) quad(ctx, [floorP(x0 + 0.02, z + 0.02), floorP(x1 - 0.02, z + 0.02), floorP(x1 - 0.02, z + 0.6), floorP(x0 + 0.02, z + 0.6)], col);
          x += len;
        }
      }
    }
    if (!done.floor) {
      const holes = [[7.7, 6.2, 1.0, 0.42, 2], [8.8, 8.7, 1.6, 0.6, 8], [5.0, 4.0, 0.9, 0.22, 14], [4.6, 10.2, 1.1, 0.4, 31], [11.2, 3.8, 0.8, 0.2, 19]];
      for (const [x, z, rx, rz, s] of holes) {
        blob(ctx, floorP, x, z, rx, rz, s, "#2f1710", "rgba(40,15,8,.8)", 15, 2);
        for (const k of [-0.35, 0.35]) stroke3(ctx, [floorP(x + k * rx, z - rz * 0.45), floorP(x + k * rx + 0.1, z + rz * 0.45)], "#6b4028", 4);
        quad(ctx, [floorP(x - rx * 0.9, z - rz * 0.2), floorP(x - rx * 0.2, z - rz * 0.05), floorP(x - rx * 0.35, z + rz * 0.15), floorP(x - rx * 0.95, z + rz * 0.12)], "#a96c42", "rgba(60,25,10,.6)");
      }
      for (const [x, z, a, l] of [[9.7, 6.8, 0.5, 1.6], [10.1, 6.4, -0.3, 1.1], [6.6, 9.4, 0.2, 1.4]]) {
        const c = Math.cos(a) * l / 2, s = Math.sin(a) * l / 2;
        quad(ctx, [[x - c, 0.09, z - s - 0.13], [x + c, 0.09, z + s - 0.13], [x + c, 0.09, z + s + 0.13], [x - c, 0.09, z - s + 0.13]], "#b2774a", "rgba(60,25,10,.8)", 1.5);
      }
    }
    // stof, vuil, puin en papieren
    if (!done.deepclean) {
      for (let i = 0; i < 20; i++) blob(ctx, floorP, 0.6 + hash(i * 2.3) * 12.8, 0.3 + hash(i * 6.1) * 10, 0.55, 0.38, i * 5, `rgba(70,45,30,${0.12 + hash(i) * 0.16})`);
      for (let i = 0; i < 130; i++) { const x = hash(i * 1.7) * 14, z = i % 3 ? hash(i * 4.9) * 11 : hash(i * 4.9) * 1.2, r = 0.025 + hash(i * 8) * 0.05; blob(ctx, floorP, x, z, r, r, i, i % 4 ? "#6d4a36" : "#d9c4a4", null, 5); }
      for (const [x, z, a, c] of [[6.9, 7.0, 0.4, "#e08a96"], [7.4, 7.2, -0.3, "#d77b8b"], [8.4, 10.0, 0.7, "#e7d5ad"], [10.6, 5.2, -0.5, "#ded0b4"], [3.9, 7.9, 0.2, "#e7d5ad"], [5.4, 1.6, 0.9, "#cfd8cf"]]) {
        const pts = [[-0.35, -0.22], [0.32, -0.28], [0.38, 0.2], [0.05, 0.14], [-0.3, 0.26]].map(([u, v]) => floorP(x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)));
        quad(ctx, pts, c, "rgba(80,50,30,.45)");
      }
    }
    // raam op de linkerwand
    const L = onWall(W, "L");
    rectOn(ctx, L, 2.1, 1.35, 5.1, 4.0, done.walls ? "#fffaf2" : "#d9bc93", "rgba(110,60,50,.8)", 2);
    rectOn(ctx, L, 2.3, 1.55, 4.9, 3.8, done.deepclean ? "#bfe7ff" : "#f6dfa8");
    for (const [u, v, r] of [[2.7, 1.9, 0.45], [3.4, 1.75, 0.35], [4.5, 2.0, 0.5], [4.7, 2.7, 0.3], [2.5, 3.4, 0.3]]) blob(ctx, L, u, v, r, r * 0.8, u * 9, done.deepclean ? "#7fcf86" : "#a9bd55", null, 9);
    for (const u of [3.55]) rectOn(ctx, L, u - 0.05, 1.55, u + 0.05, 3.8, done.walls ? "#fffaf2" : "#d9bc93");
    rectOn(ctx, L, 2.3, 2.62, 4.9, 2.72, done.walls ? "#fffaf2" : "#d9bc93");
    rectOn(ctx, L, 1.95, 1.15, 5.25, 1.38, done.walls ? "#fff3e4" : "#c9a67e", "rgba(110,60,50,.8)", 1.5);
    if (!done.deepclean) {
      for (let i = 0; i < 7; i++) blob(ctx, L, 2.5 + hash(i * 3) * 2.2, 1.8 + hash(i * 7) * 1.7, 0.25, 0.2, i, "rgba(120,90,50,.28)");
      stroke3(ctx, [L(4.5, 3.7), L(4.0, 3.1), L(4.15, 2.8)], "rgba(255,255,255,.8)", 1.2);
    } else {
      for (const [a, b] of [[1.7, 2.35], [4.85, 5.5]]) { rectOn(ctx, L, a, 1.4, b, 4.15, "#ff9fbd", "rgba(150,60,90,.7)"); for (let k = 1; k < 4; k++) stroke3(ctx, [L(a + k * 0.16, 1.45), L(a + k * 0.16, 4.1)], "rgba(255,255,255,.5)", 1.5); }
      stroke3(ctx, [L(1.55, 4.2), L(5.65, 4.2)], "#b9815a", 4);
    }
    // wandplank op de achterwand
    const N = onWall(W, "N");
    const tilt = done.decor ? 0 : -0.22;
    quad(ctx, [N(9.4, 2.65), N(11.6, 2.65 + tilt), N(11.6, 2.82 + tilt), N(9.4, 2.82)], done.decor ? "#fff3e4" : "#a8754f", "rgba(80,40,30,.8)", 1.5);
    for (const u of [9.65, 11.25]) quad(ctx, [N(u, 2.25), N(u + 0.14, 2.25), N(u + 0.14, 2.66), N(u, 2.66)], done.decor ? "#e9b27d" : "#85583c");
    const bookCols = done.decor ? ["#ff8fb3", "#7fd0ff", "#ffd36b", "#b79cff", "#8ee6a8", "#ff9a8a"] : ["#8a7a5a", "#6d6252", "#947263"];
    for (let i = 0; i < (done.decor ? 7 : 3); i++) rectOn(ctx, N, 9.6 + i * 0.22, 2.83 + (done.decor ? 0 : -i * 0.025), 9.78 + i * 0.22, 3.35 + hash(i) * 0.2, bookCols[i % bookCols.length], "rgba(60,30,30,.6)");
    if (done.decor) {
      // herstelde familiefoto's
      for (const [u, v, w, h, c] of [[5.0, 2.3, 1.0, 1.25, "#bfe1ff"], [6.4, 2.65, 1.35, 1.0, "#ffd9e6"]]) {
        rectOn(ctx, N, u - 0.1, v - 0.1, u + w + 0.1, v + h + 0.1, "#e9a463", "rgba(90,40,30,.8)", 1.5);
        rectOn(ctx, N, u, v, u + w, v + h, c);
        blobCircle(ctx, N, u + w / 2, v + h * 0.62, h * 0.17, "#f4bd9a"); blob(ctx, N, u + w / 2, v + h * 0.25, w * 0.3, h * 0.22, 3, "#ff7aa5"); blob(ctx, N, u + w / 2, v + h * 0.75, w * 0.2, h * 0.1, 8, "#8c4630");
      }
    }
    door(ctx, W, "N", 2.4, 1.7, 3.3, done.walls ? "new" : "old");
  };

  ABANDONED.foreground = function (ctx, done, design, t) {
    const { W, H } = this;
    if (!done.webs) {
      cobweb(ctx, [0, H, 0], [3.3, 0, 0], [0, -2.9, 0.4], 7, 6);
      cobweb(ctx, [W, H, 0], [-3.2, 0, 0], [0, -3.0, 0.3], 7, 6);
      cobweb(ctx, [0, H, 3.5], [0, 0, -2.6], [1.6, 0, 1.4]);
      cobweb(ctx, [W, H, 5], [0, -2.6, -1], [-2.4, 0, 0]);
      cobweb(ctx, [0, 0.05, 0], [1.6, 0, 0], [0, 1.5, 0], 5, 4);
      cobweb(ctx, [13.9, 0.05, 3.4], [-1.7, 0, 0], [0, 1.7, 0], 5, 4);
    }
    if (!done.bugs) {
      const crawl = [[7.2, 5.8, 0], [4.2, 7.4, 1], [8.0, 9.2, 2], [10.0, 4.4, 3], [3.4, 9.6, 4], [6.4, 3.0, 5], [9.2, 7.6, 6]];
      for (const [x, z, i] of crawl) {
        const a = t * (0.25 + hash(i) * 0.2) + i * 2, dx = Math.cos(a) * 0.8, dz = Math.sin(a * 1.3) * 0.5;
        bug(ctx, [x + dx, 0.02, z + dz], 0.14, Math.atan2(Math.cos(a * 1.3) * 0.65, -Math.sin(a) * 0.8), t + i, i % 3 === 0);
      }
      bug(ctx, [6.8 + Math.sin(t * 0.4) * 0.5, 2.0 + Math.sin(t * 0.7) * 0.2, 0.01], 0.13, -1.3, t, false);
      bug(ctx, [8.6, H - 0.01, 5 + Math.sin(t * 0.3)], 0.15, 1.4, t, false);
      const sy = 2.9 + Math.sin(t * 0.8) * 0.5;
      stroke3(ctx, [[3.9, H, 2], [3.9, sy, 2]], "rgba(255,250,245,.6)", 1);
      bug(ctx, [3.9, sy, 2], 0.18, Math.PI / 2, t * 0.4, true);
    }
  };

  /** Herstelde lamp en eindglans, na de meubels getekend. */
  ABANDONED.light = function (ctx, done, design, t, count) {
    const { W, H } = this;
    if (done.ceiling) {
      const o = newObj(0.025);
      push(o, mT(7, 3.9, 3.4));
      SK.line(o, [[0, 0.2, 0], [0, 1.1, 0]], "#fff6ea", 2);
      ell(o, 0, 0, 0, 0.55, 0.42, 0.55, "#ff7f98", { lat: 5, lon: 12 });
      ell(o, 0, -0.34, 0, 0.32, 0.17, 0.32, "#fff6c8", { lat: 4, lon: 9, e: true, noOutline: true });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ell(o, Math.cos(a) * 0.2, 0.4, Math.sin(a) * 0.2, 0.22, 0.07, 0.13, "#62c27a", { lat: 3, lon: 6, noOutline: true }); }
      pop(o);
      paint(ctx, o);
    }
    // sfeer: hoe meer hersteld, hoe lichter en warmer
    const left = 1 - count / REPAIRS.length;
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = `rgba(150,95,70,${0.42 * left})`;
    ctx.fillRect(-700, -500, 2400, 1700);
    ctx.fillStyle = `rgba(255,214,222,${0.2 * (1 - left)})`;
    ctx.fillRect(-700, -500, 2400, 1700);
    ctx.globalCompositeOperation = "lighter";
    const beam = [[0, 3.7, 2.4], [0, 1.6, 4.9], [5.6, 0.01, 8.4], [4.4, 0.01, 4.6]].map((p) => project(p[0], p[1], p[2]));
    ctx.fillStyle = `rgba(255,190,110,${done.deepclean ? 0.07 : 0.09})`;
    ctx.beginPath(); beam.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill();
    if (done.ceiling) {
      const q = project(7, 3.6, 3.4), g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 330);
      g.addColorStop(0, "rgba(255,200,150,.12)"); g.addColorStop(1, "rgba(255,225,170,0)");
      ctx.fillStyle = g; ctx.fillRect(q[0] - 330, q[1] - 330, 660, 660);
    }
    for (let i = 0; i < (done.deepclean ? 0 : 36); i++) {
      const q = project((hash(i) * 7 + t * 0.07 * (0.4 + hash(i * 3))) % 12, 0.4 + ((hash(i * 5) * 3.6 + t * 0.05) % 3.6), 1 + hash(i * 9) * 8);
      ctx.fillStyle = "rgba(255,230,190,.35)"; ctx.beginPath(); ctx.arc(q[0], q[1], 1 + hash(i * 2) * 1.4, 0, TAU); ctx.fill();
    }
    if (count === REPAIRS.length) for (let i = 0; i < 22; i++) {
      const q = project(1 + hash(i * 11) * 12, 0.6 + hash(i * 13) * 3.6, 1 + hash(i * 17) * 8), r = 2 + 4 * Math.max(0, Math.sin(t * 2 + i));
      ctx.strokeStyle = "rgba(255,245,200,.85)"; ctx.beginPath(); ctx.moveTo(q[0] - r, q[1]); ctx.lineTo(q[0] + r, q[1]); ctx.moveTo(q[0], q[1] - r); ctx.lineTo(q[0], q[1] + r); ctx.stroke();
    }
    ctx.restore();
  };

  ABANDONED.junk = junk;

  /* ---------- gang ---------- */
  HALL.background = function (ctx) {
    const { W, H } = this, Z = this.D + 5;
    quad(ctx, [[0, H, 0], [W, H, 0], [W, H, Z], [0, H, Z]], "#8d7266");
    for (const [name, len] of [["N", W], ["L", Z], ["R", Z]]) {
      const P = onWall(W, name), shade = name === "N" ? 0.04 : 0.14;
      flowerPaper(ctx, P, len, H, css(mix("#bd6b80", "#3c1b2c", shade)), css(mix("#a2546c", "#3c1b2c", shade)));
      rectOn(ctx, P, 0, 0, len, 0.32, "#a98672", "rgba(60,30,30,.5)");
      for (let i = 0; i < Math.ceil(len / 1.6); i++) {
        blob(ctx, P, 0.5 + i * 1.5 + hash(i + shade * 9), 0.5 + hash(i * 3) * 0.7, 0.55, 0.45, i * 13 + len, "rgba(70,35,30,.24)");
        if (i % 2) { const u = 0.7 + i * 1.4, v = 2.4 + hash(i * 8 + len) * 1.8; stroke3(ctx, [P(u, v), P(u + 0.2, v - 0.5), P(u - 0.05, v - 0.9), P(u + 0.15, v - 1.4)], "rgba(55,18,30,.65)", 1.3); }
      }
      if (name !== "N") blob(ctx, P, name === "L" ? 3.6 : 6.5, 2.3, 0.4, 0.8, 7, "#b48c74", "rgba(70,25,35,.6)", 13, 1.5);
    }
    quad(ctx, [[0, 0, 0], [W, 0, 0], [W, 0, Z], [0, 0, Z]], "#6f4630");
    for (let i = 0; i < 8; i++) {
      const x0 = (i / 8) * W;
      for (let z = -hash(i * 4) * 2, k = 0; z < Z; k++) {
        const len = 2 + hash(i * 7 + k) * 2;
        quad(ctx, [floorP(x0 + 0.02, Math.max(0, z)), floorP(x0 + W / 8 - 0.02, Math.max(0, z)), floorP(x0 + W / 8 - 0.02, z + len - 0.03), floorP(x0 + 0.02, z + len - 0.03)], mix("#a56d48", "#3f2418", 0.1 + hash(i * 3 + k * 5) * 0.4));
        z += len;
      }
    }
    blob(ctx, floorP, 4.4, 5.6, 0.55, 0.25, 4, "#2b150e", "rgba(30,10,5,.9)", 13, 2);
    for (let i = 0; i < 18; i++) blob(ctx, floorP, hash(i * 2.9) * 6, hash(i * 7.7) * 12, 0.45, 0.35, i * 3, "rgba(50,30,20,.3)");
    for (let i = 0; i < 70; i++) blob(ctx, floorP, i % 2 ? hash(i * 5) * 0.8 : 5.2 + hash(i * 5) * 0.8, hash(i * 1.9) * 12, 0.045, 0.045, i, i % 3 ? "#59392a" : "#bba488", null, 5);
    door(ctx, W, "N", 3, 1.9, 3.4, "old");
    door(ctx, W, "L", 8.4, 1.7, 3.3, "new");
  };
  HALL.foreground = function (ctx, done, design, t) {
    const { W, H } = this;
    cobweb(ctx, [0, H, 0], [2.0, 0, 0], [0, -1.8, 0], 6, 5);
    cobweb(ctx, [W, H, 0], [-1.7, 0, 0], [0, -2.1, 0], 6, 5);
    cobweb(ctx, [W, H, 6], [0, -1.8, 0], [-1.9, 0, 0.4]);
    cobweb(ctx, [0, H, 4.4], [0, -1.6, 0], [1.6, 0, 0.2]);
    cobweb(ctx, [W, 0.05, 2.5], [-1.1, 0, 0], [0, 1.2, 0], 5, 4);
    for (let i = 0; i < 4; i++) {
      const a = t * 0.5 + i * 1.7, x = [1.4, 4.6, 2.2, 4.2][i] + Math.cos(a) * 0.6, z = [3, 7, 9.5, 2][i] + Math.sin(a) * 0.8;
      bug(ctx, [x, 0.02, z], 0.1, Math.atan2(Math.cos(a) * 0.8, -Math.sin(a) * 0.6), t + i, i === 2);
    }
    bug(ctx, [W - 0.01, 2.4 + Math.sin(t * 0.5) * 0.4, 4.5], 0.12, -1.5, t, true);
  };
  HALL.light = function (ctx, done, design, t) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "rgba(105,70,95,.55)";
    ctx.fillRect(-700, -500, 2400, 1700);
    ctx.globalCompositeOperation = "lighter";
    const flick = 0.9 + Math.sin(t * 9) * 0.04 + Math.sin(t * 2.3) * 0.06;
    const q = project(3, 3.9, 6), g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 260);
    g.addColorStop(0, `rgba(255,205,140,${0.36 * flick})`); g.addColorStop(1, "rgba(255,205,140,0)");
    ctx.fillStyle = g; ctx.fillRect(q[0] - 260, q[1] - 260, 520, 520);
    ctx.fillStyle = "#ffe4ac"; ctx.beginPath(); ctx.arc(q[0], q[1], 7, 0, TAU); ctx.fill();
    ctx.restore();
    stroke3(ctx, [[3, 4.6, 6], [3, 4.02, 6]], "#4a3030", 2);
  };
  HALL.junk = () => [
    { x: 5.3, z: 2.2, hx: 0.6, hz: 0.5, solid: true, y: 0, o: O(5.3, 0, 2.2, -0.2, (o) => { cardboard(o, 0, 0, 0, 1.0, 0.8, 0.9); cardboard(o, -0.05, 0.82, 0, 0.7, 0.5, 0.6, true); }) },
    { x: 0.6, z: 3.6, hx: 0.5, hz: 0.5, solid: false, y: 0, o: O(0.9, 0, 3.6, 0.7, (o) => pot(o, true)) },
  ];

  window.SallyReno = { store, REPAIRS, ROOMS: { hall: HALL, abandoned: ABANDONED }, door, doorHull, quad, mS, glow };
})();
