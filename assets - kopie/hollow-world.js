/*
 * Hollow's Last Station — world builder (see hollow-station.js for the game).
 * ------------------------------------------------------------------------------------------
 * Builds the three scenes the game walks through: `hall` (start), `platform` (+ parked train outside)
 * and `train` (interior). Every interactive thing is an *object*:
 *     { id, kind, scene, group, label, pos, ry, s, parts[], pick, col, st, base, ... }
 * `st` is the CURRENT state (what the player sees); `base` is a frozen copy of the NORMAL state made
 * right after building. Anomalies only ever change `st`; `resetState()` restores base. So the normal
 * situation of every object is stored separately from the anomalies. All layouts are deterministic per
 * platform number, so the normal situation of a platform is always recognisable.
 */
(() => {
  "use strict";
  const { Mesh, model, rgb } = window.HollowGL;
  const PI = Math.PI;

  const C = {
    stone: "#40375a", stoneD: "#2a2340", stoneL: "#554a73", floor: "#4b4266", iron: "#1d1a2c", iron2: "#2c2740",
    wood: "#7a5238", woodD: "#4e3424", yellow: "#e2ab2c", lamp: "#ffb15c", violet: "#6f48e0", glass: "#8a63ff",
    blue: "#34458f", blueD: "#232d63", red: "#b8323d", cream: "#a28d78", creamD: "#7d6b5b", seat: "#a03040", seatD: "#6e1f2b",
    rail: "#6d6786", ballast: "#2d2840", sleeper: "#4a3426", bin: "#2b3a38", binL: "#3c504c", machine: "#2c5db0",
  };

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const clone = (x) => JSON.parse(JSON.stringify(x));

  /* ---------------------------------------------------------------- textures (canvas → GL) */
  function mkCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

  function create(R) {
    const gl = R.gl;
    const texCache = new Map(), meshCache = new Map();
    const tex = (key, w, h, draw, repeat) => {
      let t = texCache.get(key);
      if (!t) { const c = mkCanvas(w, h); draw(c.getContext("2d"), w, h); t = R.texture(c, null, repeat); texCache.set(key, t); if (texCache.size > 160) { const k = texCache.keys().next().value; gl.deleteTexture(texCache.get(k)); texCache.delete(k); } }
      return t;
    };
    const mesh = (key, fn) => { let m = meshCache.get(key); if (!m) { const b = Mesh(); fn(b); m = b.build(gl); meshCache.set(key, m); } return m; };

    /* ---------- texture painters ---------- */
    const T = {
      tiles: () => tex("tiles", 256, 256, (g, w, h) => {
        g.fillStyle = "#4a4165"; g.fillRect(0, 0, w, h);
        const r = rng(7);
        for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
          const v = 0.9 + r() * 0.2; g.fillStyle = `rgb(${(78 * v) | 0},${(66 * v) | 0},${(104 * v) | 0})`;
          g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
          g.strokeStyle = "rgba(160,140,210,.18)"; g.strokeRect(x * 64 + 3, y * 64 + 3, 58, 58);
        }
      }, true),
      brick: () => tex("brick", 256, 256, (g, w, h) => {
        g.fillStyle = "#322a48"; g.fillRect(0, 0, w, h);
        const r = rng(11);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
          const v = 0.8 + r() * 0.4, ox = (y % 2) * 32;
          g.fillStyle = `rgb(${(70 * v) | 0},${(56 * v) | 0},${(92 * v) | 0})`; g.fillRect(x * 64 + ox + 1, y * 32 + 1, 62, 30);
        }
      }, true),
      clock: () => tex("clock", 256, 256, (g) => {
        g.fillStyle = "#f4e6cf"; g.beginPath(); g.arc(128, 128, 124, 0, PI * 2); g.fill();
        g.strokeStyle = "#2a2235"; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 116, 0, PI * 2); g.stroke();
        const rom = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
        g.fillStyle = "#2a2235"; g.font = "bold 26px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
        for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 - PI / 2; g.fillText(rom[i], 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); }
        for (let i = 0; i < 60; i++) { const a = (i / 60) * PI * 2; g.lineWidth = i % 5 ? 1.5 : 3; g.beginPath(); g.moveTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110); g.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116); g.stroke(); }
      }),
      board: (rows, hue, blink, blank) => tex(`board|${rows.join("/")}|${hue}|${blink}|${blank}`, 512, 256, (g, w, h) => {
        g.fillStyle = "#0c0a16"; g.fillRect(0, 0, w, h);
        if (blank) return;
        const col = { amber: "#ffa53a", red: "#ff5a52", cyan: "#58e0ff", green: "#7dff8a" }[hue] || "#ffa53a";
        g.font = "bold 26px 'Courier New', monospace"; g.textBaseline = "middle";
        g.fillStyle = col; g.globalAlpha = 0.65; g.fillText("TIJD   BESTEMMING        PERRON", 18, 24); g.globalAlpha = 1;
        rows.slice(0, 5).forEach((r, i) => {
          const y = 66 + i * 38; g.fillStyle = col; g.fillText(r, 18, y);
          g.fillStyle = "rgba(0,0,0,.28)"; for (let k = 0; k < 4; k++) g.fillRect(0, y - 15 + k * 8, w, 2);
        });
        if (blink) { g.fillStyle = col; g.fillRect(w - 38, 12, 14, 14); }
        g.strokeStyle = "#1f1b33"; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
      }),
      sign: (text, sub, arrow, bg = "#1c2d6b", fg = "#f4f0ff") => tex(`sign|${text}|${sub}|${arrow}|${bg}`, 256, 128, (g, w, h) => {
        g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
        g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 46px 'DM Sans', Arial, sans-serif";
        g.font = arrow ? "bold 36px 'DM Sans', Arial, sans-serif" : g.font; g.fillText(text, w / 2 + (arrow === "←" ? 22 : arrow ? -22 : 0), sub ? 50 : 66);
        if (sub) { g.font = "bold 24px 'DM Sans', Arial, sans-serif"; g.fillText(sub, w / 2, 96); }
        if (arrow) { g.font = "bold 40px Arial"; g.fillText(arrow, arrow === "←" ? 34 : w - 34, 66); }
      }),
      dest: (text, hue) => tex(`dest|${text}|${hue}`, 256, 64, (g, w, h) => {
        g.fillStyle = "#0b0814"; g.fillRect(0, 0, w, h);
        g.fillStyle = { amber: "#ffa53a", red: "#ff5a52", cyan: "#58e0ff" }[hue] || "#ffa53a";
        g.font = "bold 30px 'Courier New', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 2);
      }),
      screen: (lines, hue) => tex(`screen|${lines.join("/")}|${hue}`, 128, 128, (g, w, h) => {
        g.fillStyle = hue === "red" ? "#3b0f14" : hue === "green" ? "#0d3a22" : "#0f3a5e"; g.fillRect(0, 0, w, h);
        g.fillStyle = hue === "red" ? "#ff8f8a" : "#bfeaff"; g.font = "bold 15px 'Courier New', monospace"; g.textAlign = "center";
        lines.forEach((l, i) => g.fillText(l, w / 2, 26 + i * 22));
      }),
      poster: (v) => tex(`poster|${v}`, 128, 192, (g, w, h) => {
        const art = POSTERS[v % POSTERS.length];
        g.fillStyle = art.bg; g.fillRect(0, 0, w, h);
        art.draw(g, w, h);
        g.fillStyle = "rgba(10,6,24,.72)"; g.fillRect(0, h - 40, w, 40);
        g.fillStyle = "#ffe6b0"; g.font = "bold 17px 'DM Sans', Arial"; g.textAlign = "center"; g.fillText(art.title, w / 2, h - 18);
        g.strokeStyle = "#1c1630"; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
      }),
    };
    const POSTERS = [
      { title: "MEMORIA · KUST", bg: "#2a3f8a", draw: (g) => { g.fillStyle = "#ffcf6b"; g.beginPath(); g.arc(64, 64, 26, 0, 7); g.fill(); g.fillStyle = "#1c5a7a"; g.fillRect(0, 100, 128, 52); g.fillStyle = "#e8e0d0"; g.beginPath(); g.moveTo(20, 100); g.lineTo(52, 66); g.lineTo(84, 100); g.fill(); } },
      { title: "STILTE · BERGEN", bg: "#3a2a6a", draw: (g) => { g.fillStyle = "#cfc6ff"; g.beginPath(); g.moveTo(0, 150); g.lineTo(44, 62); g.lineTo(80, 120); g.lineTo(104, 80); g.lineTo(128, 150); g.fill(); g.fillStyle = "#fff"; g.fillRect(36, 70, 16, 8); } },
      { title: "NOVEMBER · STAD", bg: "#5a2f4a", draw: (g) => { g.fillStyle = "#1b1030"; [[10, 80], [34, 56], [60, 90], [86, 48], [108, 74]].forEach(([x, y]) => g.fillRect(x, y, 20, 152 - y)); g.fillStyle = "#ffd98a"; for (let i = 0; i < 14; i++) g.fillRect(14 + (i % 5) * 22, 70 + ((i * 7) % 60), 4, 5); } },
      { title: "ELSEWHERE · BOS", bg: "#1f4a3a", draw: (g) => { g.fillStyle = "#0d2a20"; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(20 + i * 30, 140); g.lineTo(34 + i * 30, 70 + (i % 2) * 10); g.lineTo(48 + i * 30, 140); g.fill(); } g.fillStyle = "#f6f0b0"; g.beginPath(); g.arc(96, 44, 14, 0, 7); g.fill(); } },
      { title: "VERGETEN · HAVEN", bg: "#243a5a", draw: (g) => { g.fillStyle = "#c9c2d8"; g.fillRect(24, 96, 80, 22); g.fillRect(58, 56, 6, 40); g.beginPath(); g.moveTo(64, 56); g.lineTo(100, 90); g.lineTo(64, 90); g.fill(); g.fillStyle = "#16406a"; g.fillRect(0, 118, 128, 34); } },
    ];

    /* ---------- meshes ---------- */
    const bench = () => mesh("bench", (b) => {
      for (let i = 0; i < 3; i++) { b.box(0, 0.44 + 0, -0.17 + i * 0.17, 1.7, 0.06, 0.14, C.wood); b.box(0, 0.62 + i * 0.17, 0.27 - i * 0.02, 1.7, 0.13, 0.05, C.wood); }
      for (const x of [-0.78, 0.78]) { b.box(x, 0, 0, 0.08, 0.45, 0.5, C.iron); b.box(x, 0.45, 0.24, 0.08, 0.7, 0.05, C.iron); b.box(x, 0.4, 0, 0.1, 0.05, 0.6, C.iron2); }
    });
    const binM = (col) => mesh("bin" + col, (b) => {
      b.box(0, 0, 0, 0.56, 0.82, 0.56, col); b.box(0, 0.82, 0, 0.62, 0.07, 0.62, C.iron);
      for (let i = -2; i <= 2; i++) b.box(i * 0.1, 0.1, 0.285, 0.05, 0.62, 0.02, C.binL);
    });
    const caseM = (col) => mesh("case" + col, (b) => {
      b.box(0, 0, 0, 0.72, 0.48, 0.26, col); b.box(0, 0.48, 0, 0.18, 0.05, 0.06, "#1a1424"); b.box(0, 0.12, 0.14, 0.7, 0.04, 0.02, "#241a30"); b.box(0, 0.32, 0.14, 0.7, 0.04, 0.02, "#241a30");
      for (const x of [-0.3, 0.3]) for (const y of [0, 0.44]) b.box(x, y, 0.1, 0.08, 0.05, 0.28, "#2a2030");
      b.box(0.2, 0.3, 0.135, 0.12, 0.08, 0.01, "#f1e4b8", { e: 0.2 });
    });
    const tagTex = (txt) => T.dest(txt, "amber");

    const clockM = () => mesh("clock", (b) => {
      b.cyl(0, 0, 0, 0.78, 0.2, "#2a2538", { axis: "z", seg: 24 });
      b.quad([-0.7, -0.7, 0.11], [0.7, -0.7, 0.11], [0.7, 0.7, 0.11], [-0.7, 0.7, 0.11], "#ffffff");
    });
    const faceM = () => mesh("clockface", (b) => {
      const n = 20, pts = (r) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * PI * 2) * r, Math.sin((i / n) * PI * 2) * r]);
      const p = pts(0.7);
      for (let i = 0; i < n; i++) { const a = p[i], c = p[(i + 1) % n]; const uv = (q) => [0.5 + q[0] / 1.4, 0.5 - q[1] / 1.4]; b.tri([0, 0, 0.115], [a[0], a[1], 0.115], [c[0], c[1], 0.115], [0, 0, 1], [1, 1, 1], 0.22, 0, [0.5, 0.5], uv(a), uv(c)); }
    });
    const faceBackM = () => mesh("clockfaceB", (b) => {
      const n = 20, p = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * PI * 2) * 0.7, Math.sin((i / n) * PI * 2) * 0.7]);
      for (let i = 0; i < n; i++) { const a = p[i], c = p[(i + 1) % n]; const uv = (q) => [0.5 - q[0] / 1.4, 0.5 - q[1] / 1.4]; b.tri([0, 0, -0.115], [c[0], c[1], -0.115], [a[0], a[1], -0.115], [0, 0, -1], [1, 1, 1], 0.22, 0, [0.5, 0.5], uv(c), uv(a)); }
    });
    const hand = (len, w, col) => mesh(`hand${len}${col}`, (b) => { b.box(0, -0.06, 0, w, len + 0.06, 0.02, col); });

    const lampPost = () => mesh("lamppost", (b) => {
      b.box(0, 0, 0, 0.34, 0.5, 0.34, C.iron2); b.cyl(0, 2.1, 0, 0.07, 3.6, C.iron, { seg: 8 }); b.box(0, 3.85, 0, 0.5, 0.06, 0.5, C.iron);
      b.cyl(0, 4.12, 0, 0.14, 0.5, "#3a3054", { rt: 0.46, seg: 10, open: true });
      b.cyl(0, 3.9, 0, 0.1, 0.12, "#ffcf8a", { e: 1, seg: 8 });
    });
    const lampHang = () => mesh("lamphang", (b) => {
      b.cyl(0, -0.95, 0, 0.02, 1.9, C.iron, { seg: 4 });
      b.cyl(0, -1.95, 0, 0.12, 0.34, "#3a3054", { rt: 0.4, seg: 10, open: true });
      b.cyl(0, -2.08, 0, 0.1, 0.12, "#ffcf8a", { e: 1, seg: 8 });
    });
    const pillar = () => mesh("pillar", (b) => {
      b.box(0, 0, 0, 1.1, 0.5, 1.1, C.stoneL); b.box(0, 0.5, 0, 0.82, 5.6, 0.82, C.stone, { top: C.stone }); b.box(0, 6.1, 0, 1.1, 0.4, 1.1, C.stoneL);
    });
    const machineM = () => mesh("machine", (b) => {
      b.box(0, 0, 0, 1.05, 1.95, 0.75, C.machine); b.box(0, 1.95, 0, 1.15, 0.12, 0.85, "#1f3f7a"); b.box(0, 0, 0.2, 1.0, 0.2, 0.5, "#1f3f7a");
      b.box(0.3, 0.85, 0.38, 0.28, 0.5, 0.06, "#1a2a44"); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) b.box(0.22 + j * 0.08, 1.15 + i * 0.1, 0.43, 0.05, 0.05, 0.02, "#d0d4e0");
      b.box(-0.28, 0.5, 0.38, 0.4, 0.07, 0.06, "#0b0b14");
    });
    const flatPanel = (w, h, key) => mesh(key, (b) => { b.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], "#fff", { e: 0.35 }); });
    const frame = (w, h, d, col, key) => mesh(key, (b) => { b.box(0, -h / 2, 0, w, h, d, col); });
    const speakerM = () => mesh("speaker", (b) => {
      b.cyl(0, 0.9, 0, 0.05, 1.8, C.iron, { seg: 6 }); b.cyl(0, 1.85, 0.18, 0.1, 0.35, "#4a4262", { rt: 0.26, axis: "z", seg: 10 }); b.box(0, 1.77, 0.02, 0.2, 0.2, 0.2, "#3a3454");
      b.cyl(0, 1.85, 0.36, 0.2, 0.02, "#1a1626", { axis: "z", seg: 10 });
    });
    const switchM = () => mesh("switch", (b) => { b.box(0, 0, 0, 0.26, 0.4, 0.1, "#cfc2a8"); b.box(0, 0.06, 0.06, 0.14, 0.28, 0.02, "#6b5f4a"); });
    const leverM = () => mesh("lever", (b) => { b.box(0, 0, 0, 0.05, 0.16, 0.05, "#2a2030"); b.box(0, 0.14, 0, 0.09, 0.05, 0.07, C.red); });
    const loket = () => mesh("loket", (b) => {
      b.box(0, 0, 0, 3.0, 2.8, 1.6, C.woodD); b.box(0, 2.8, 0, 3.3, 0.18, 1.9, "#2a2038");
      b.quad([-1.0, 1.1, 0.805], [1.0, 1.1, 0.805], [1.0, 2.3, 0.805], [-1.0, 2.3, 0.805], "#ffcf8a", { e: 0.85 });
      b.box(0, 1.0, 0.82, 2.2, 0.1, 0.5, C.wood);
      for (const x of [-1.05, 0, 1.05]) b.box(x, 1.1, 0.81, 0.05, 1.2, 0.03, C.iron);
    });
    const wagonM = () => mesh("wagon", (b) => {
      b.box(0, -0.7, 0, 3.2, 1.35, 10, C.blueD, { top: C.blueD }); // underframe
      b.box(0, 0.65, 0, 3.2, 1.0, 10, C.blue);
      b.box(0, 0.45, 0, 3.22, 0.28, 10.02, C.red); // red stripe
      b.box(0, 1.65, 0, 3.2, 1.0, 10, C.blue);
      b.box(0, 2.65, 0, 3.0, 0.26, 10, C.blueD); b.box(0, 2.9, 0, 2.4, 0.16, 9.6, "#222a56");
      for (const z of [-3.6, 3.6]) { b.box(-0.9, -1.0, z, 0.2, 0.55, 1.6, C.iron); b.box(0.9, -1.0, z, 0.2, 0.55, 1.6, C.iron); for (const dz of [-0.6, 0.6]) { b.cyl(-1.0, -0.9, z + dz, 0.35, 0.12, "#38334d", { axis: "x", seg: 10 }); b.cyl(1.0, -0.9, z + dz, 0.35, 0.12, "#38334d", { axis: "x", seg: 10 }); } }
      b.box(0, -0.7, 5.15, 0.4, 0.3, 0.3, C.iron); b.box(0, -0.7, -5.15, 0.4, 0.3, 0.3, C.iron);
    });
    const wagonInnerWall = () => mesh("wagonwall", (b) => b.box(0, 0, 0, 0.01, 0.01, 0.01, C.iron));

    const seatM = (col) => mesh("seat" + col, (b) => {
      b.box(0, 0, 0, 0.84, 0.4, 0.5, "#6b6a76", { top: col }); b.box(0, 0.4, 0, 0.8, 0.1, 0.46, col, { top: col });
      b.box(0, 0.5, -0.2, 0.84, 0.55, 0.12, col); b.box(0, 1.0, -0.2, 0.7, 0.1, 0.1, "#d0c8bc");
      b.box(-0.43, 0.38, 0, 0.05, 0.22, 0.5, "#6b6a76"); b.box(0.43, 0.38, 0, 0.05, 0.22, 0.5, "#6b6a76");
    });
    const rackM = () => mesh("rack", (b) => { for (let i = 0; i < 9; i++) b.box(0, 0, -4.4 + i * 1.1, 0.5, 0.04, 0.05, "#2b2438"); b.box(-0.22, 0, 0, 0.04, 0.04, 9.6, "#2b2438"); b.box(0.22, 0, 0, 0.04, 0.04, 9.6, "#2b2438"); b.box(0.24, 0.04, 0, 0.03, 0.18, 9.6, "#2b2438"); });
    const panelLight = () => mesh("tlight", (b) => b.box(0, 0, 0, 0.5, 0.06, 1.0, "#fff2cf", { e: 1 }));
    const doorM = () => mesh("door", (b) => { b.box(0, 0, 0, 0.08, 2.05, 1.18, "#394594"); b.box(0, 0.85, 0.28, 0.1, 0.9, 0.5, "#cfe8ff", { e: 0.55 }); b.box(0, 0.85, -0.28, 0.1, 0.9, 0.5, "#cfe8ff", { e: 0.55 }); b.box(0, 0, 0, 0.1, 0.35, 1.2, C.red); });
    const winM = () => mesh("win", (b) => { b.quad([0, -0.5, -0.62], [0, -0.5, 0.62], [0, 0.5, 0.62], [0, 0.5, -0.62], "#ffe3ad", { e: 0.8 }); });
    const winFrame = () => mesh("winframe", (b) => { b.box(0, -0.58, 0, 0.1, 0.08, 1.4, "#1c2250"); b.box(0, 0.5, 0, 0.1, 0.08, 1.4, "#1c2250"); b.box(0, -0.5, -0.68, 0.1, 1.0, 0.08, "#1c2250"); b.box(0, -0.5, 0.68, 0.1, 1.0, 0.08, "#1c2250"); });
    const ghostM = () => mesh("ghost", (b) => b.box(0, 0, 0, 1, 1, 1, "#ffffff"));
    const shadowM = () => mesh("shadow", (b) => { b.quad([-0.5, 0.01, 0.5], [0.5, 0.01, 0.5], [0.5, 0.01, -0.5], [-0.5, 0.01, -0.5], "#04020a"); });

    return { tex, mesh, T, POSTERS, M: { bench, binM, caseM, clockM, faceM, faceBackM, hand, lampPost, lampHang, pillar, machineM, flatPanel, frame, speakerM, switchM, leverM, loket, wagonM, seatM, rackM, panelLight, doorM, winM, winFrame, ghostM, shadowM, tagTex }, gl };
  }

  window.HollowWorldKit = { create, C, rng, clone };
})();
