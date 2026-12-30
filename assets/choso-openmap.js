/*
 * Choso: Cursed Shibuya open map
 * ------------------------------------------------------------
 * A free-roaming top-down survival map for Crossy Worlds.
 * Opened from the Choso card in the character grid, which fires
 * `window.dispatchEvent(new CustomEvent("choso:open"))`.
 *
 * - Choso has an auto-firing basic attack (Blood Edge) and 2 skills:
 *     Q  Piercing Blood: a charged, piercing blood beam
 *     E  Supernova: blood orbs burst outward and explode
 * - Cursed spirits spawn at random spots across the whole map.
 * - Every wave the curses get stronger (HP, damage, speed, new types,
 *   a special-grade boss every 5 waves).
 * - Choso levels up from cursed-energy fragments: more HP, attack,
 *   speed, faster cooldowns and extra blood shards.
 * - Limited skin "Taiga" (earned at distance 450 in the chicken world)
 *   swaps both skills for two unique ones:
 *     Q  Blood River: a wide wave of blood that sweeps forward
 *     E  Crimson Whirlpool: a vortex that drags curses in, drains them
 *        (healing Choso) and then bursts
 * - Two extra playable sorcerers with their own cursed techniques:
 *     Raiko (brawler)   Q Black Flash: a lightning dash-strike with a huge critical hit
 *                       E Boogie Woogie: clap to swap places with a far curse and stun everything around
 *     Sora (shadows)    Q Divine Dogs: two shikigami wolves hunt curses for a while
 *                       E Domain Expansion: a sure-hit domain that slows and grinds down every curse inside
 * - Map extras: Charger curses (wave 6+), cursed-tool crates with temporary buffs
 *   (Rage / Swift / Barrier), healing sanctuaries at the two shrines, wrecked cars and puddles.
 */
(() => {
  "use strict";

  // ---------- Card art (used by the character grid) ----------
  window.CHOSO_CARD_SVG = `
    <ellipse cx="76" cy="123" rx="40" ry="9" fill="#000" opacity=".18"/>
    <circle cx="27" cy="88" r="8" fill="#b3121c"/><circle cx="25" cy="85" r="2.5" fill="#ff8b8b"/>
    <circle cx="126" cy="80" r="6.5" fill="#b3121c"/><circle cx="124" cy="78" r="2" fill="#ff8b8b"/>
    <path d="M46 80 Q76 70 106 80 L114 122 Q76 130 38 122 Z" fill="#ece3d2"/>
    <path d="M60 76 L76 100 L92 76 Z" fill="#2d1f33"/>
    <path d="M40 108 Q76 116 112 108 L113 114 Q76 122 39 114 Z" fill="#7c1d2a"/>
    <path d="M46 80 L36 112 L44 114 L54 86 Z M106 80 L116 112 L108 114 L98 86 Z" fill="#ddd2bf"/>
    <circle cx="76" cy="54" r="27" fill="#f0d1b9"/>
    <path d="M48 52 Q46 22 76 22 Q106 22 104 52 Q98 38 90 40 L86 32 L80 41 L72 31 L66 42 L58 36 Q52 42 48 52 Z" fill="#17141b"/>
    <ellipse cx="50" cy="28" rx="7" ry="10" transform="rotate(-30 50 28)" fill="#17141b"/>
    <ellipse cx="102" cy="28" rx="7" ry="10" transform="rotate(30 102 28)" fill="#17141b"/>
    <rect x="52" y="33" width="6" height="4" rx="1.5" transform="rotate(-30 55 35)" fill="#6b2a3a"/>
    <rect x="94" y="33" width="6" height="4" rx="1.5" transform="rotate(30 97 35)" fill="#6b2a3a"/>
    <rect x="53" y="59" width="46" height="4.5" rx="2" fill="#3a2430"/>
    <path d="M60 52 Q65 49 70 52" stroke="#2a1a22" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M82 52 Q87 49 92 52" stroke="#2a1a22" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="65" cy="54" r="2.2" fill="#6a2333"/><circle cx="87" cy="54" r="2.2" fill="#6a2333"/>
    <path d="M71 70 Q76 72 81 70" stroke="#a86f5f" stroke-width="2" fill="none" stroke-linecap="round"/>
  `;

  // ---------- Helpers ----------
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  function mulberry32(seed) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Map generation (Cursed Shibuya) ----------
  const CELL = 600;
  const ROAD = 150;
  const GRID = 7;
  const MAP = GRID * CELL + ROAD; // 4350 px square
  const SIGNS = ["渋谷", "呪", "帳", "術", "夜", "血", "駅", "109", "呪術", "東京"];

  function buildMap() {
    const r = mulberry32(1018);
    const blocks = [];
    const buildings = [];
    const props = []; // trees, torii, lamps, rubble
    for (let gy = 0; gy < GRID; gy++) {
      for (let gx = 0; gx < GRID; gx++) {
        const x = gx * CELL + ROAD;
        const y = gy * CELL + ROAD;
        const w = CELL - ROAD;
        const h = CELL - ROAD;
        let type;
        if (gx === 3 && gy === 3) type = "crossing";
        else if (gx === 3 && gy === 2) type = "station";
        else if ((gx === 1 && gy === 5) || (gx === 5 && gy === 1)) type = "shrine";
        else {
          const k = r();
          type = k < 0.62 ? "city" : k < 0.8 ? "park" : "ruins";
        }
        const block = { x, y, w, h, type, gx, gy };
        blocks.push(block);
        const pad = 22;
        if (type === "city") {
          // Split into 1-4 buildings
          const splitX = r() < 0.6;
          const splitY = r() < 0.6;
          const sx = splitX ? x + pad + (w - pad * 2) * rand(0.38, 0.62) : null;
          const sy = splitY ? y + pad + (h - pad * 2) * rand(0.38, 0.62) : null;
          const xs = sx ? [[x + pad, sx - 8], [sx + 8, x + w - pad]] : [[x + pad, x + w - pad]];
          const ys = sy ? [[y + pad, sy - 8], [sy + 8, y + h - pad]] : [[y + pad, y + h - pad]];
          for (const [x0, x1] of xs)
            for (const [y0, y1] of ys) {
              if (r() < 0.12 && xs.length * ys.length > 1) {
                props.push({ kind: "rubble", x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: r() });
                continue;
              }
              buildings.push(makeBuilding(r, x0, y0, x1 - x0, y1 - y0));
            }
        } else if (type === "station") {
          buildings.push({
            x: x + 40, y: y + 60, w: w - 80, h: h - 200,
            roof: "#2a2734", trim: "#c23a49", height: 26, sign: "渋谷駅", lights: [], station: true,
          });
          for (let i = 0; i < 6; i++) props.push({ kind: "lamp", x: x + 60 + i * 66, y: y + h - 70 });
        } else if (type === "shrine") {
          buildings.push({
            x: x + w / 2 - 70, y: y + 60, w: 140, h: 110,
            roof: "#3b1e22", trim: "#d23b3b", height: 18, sign: "", lights: [], shrine: true,
          });
          props.push({ kind: "torii", x: x + w / 2, y: y + 250 });
          props.push({ kind: "torii", x: x + w / 2, y: y + 345 });
          for (let i = 0; i < 9; i++) props.push({ kind: "tree", x: x + 30 + r() * (w - 60), y: y + 30 + r() * (h - 60), s: r(), sakura: r() < 0.5 });
        } else if (type === "park") {
          for (let i = 0; i < 14; i++) props.push({ kind: "tree", x: x + 30 + r() * (w - 60), y: y + 30 + r() * (h - 60), s: r(), sakura: r() < 0.3 });
        } else if (type === "ruins") {
          for (let i = 0; i < 7; i++) props.push({ kind: "rubble", x: x + 50 + r() * (w - 100), y: y + 50 + r() * (h - 100), s: r() });
          props.push({ kind: "crater", x: x + w / 2, y: y + h / 2, s: r() });
        }
      }
    }
    // Wrecked cars and neon puddles on the roads (decoration only)
    const carColors = ["#3d4f6b", "#6b2a33", "#cfcfd6", "#2f5a46", "#c9a23a"];
    for (let i = 0; i <= GRID; i++)
      for (let j = 0; j < GRID; j++) {
        if (r() < 0.45) props.push({ kind: "car", x: i * CELL + 30 + r() * 90, y: j * CELL + ROAD + 60 + r() * 330, a: Math.PI / 2 + rand(-0.5, 0.5), col: carColors[Math.floor(r() * carColors.length)], s: r() });
        if (r() < 0.45) props.push({ kind: "car", x: j * CELL + ROAD + 60 + r() * 330, y: i * CELL + 30 + r() * 90, a: rand(-0.5, 0.5), col: carColors[Math.floor(r() * carColors.length)], s: r() });
        if (r() < 0.5) props.push({ kind: "puddle", x: i * CELL + 20 + r() * 110, y: j * CELL + ROAD + r() * 450, s: r(), col: ["#ff4d8d", "#22d3ee", "#6b5cff"][Math.floor(r() * 3)] });
      }
    // Street lamps along roads
    for (let i = 0; i <= GRID; i++)
      for (let j = 0; j < GRID; j++) {
        if (r() < 0.5) props.push({ kind: "lamp", x: i * CELL + 14, y: j * CELL + ROAD + 70 + r() * 300 });
      }
    return { blocks, buildings, props };
  }

  function makeBuilding(r, x, y, w, h) {
    const palettes = [
      ["#24222f", "#6b5cff"], ["#1f2430", "#22d3ee"], ["#2b2130", "#ff4d8d"],
      ["#26262a", "#ffcf5a"], ["#1d2229", "#8bff9c"], ["#2c2228", "#ff5a4d"],
    ];
    const [roof, trim] = palettes[Math.floor(r() * palettes.length)];
    const lights = [];
    const n = Math.floor(3 + r() * 8);
    for (let i = 0; i < n; i++) lights.push([r(), r(), r() < 0.7 ? "#ffd98a" : "#9ae6ff"]);
    return {
      x, y, w, h, roof, trim,
      height: 14 + r() * 22,
      sign: r() < 0.45 ? SIGNS[Math.floor(r() * SIGNS.length)] : "",
      lights,
      vents: r() < 0.6,
    };
  }

  // ---------- Monster definitions ----------
  const TYPES = {
    blob:    { name: "Lesser Curse",       hp: 42,   dmg: 8,  speed: 95,  r: 16, xp: 4,   from: 1 },
    eye:     { name: "Cursed Eye",         hp: 30,   dmg: 6,  speed: 150, r: 13, xp: 5,   from: 2 },
    brute:   { name: "Brute Curse",        hp: 170,  dmg: 18, speed: 64,  r: 28, xp: 14,  from: 3 },
    spitter: { name: "Spitter Curse",      hp: 64,   dmg: 11, speed: 78,  r: 17, xp: 9,   from: 4 },
    charger: { name: "Charger Curse",      hp: 110,  dmg: 22, speed: 70,  r: 20, xp: 12,  from: 6 },
    boss:    { name: "Special Grade Curse", hp: 1500, dmg: 26, speed: 86,  r: 46, xp: 140, from: 5 },
  };

  /** How much stronger curses are in a given wave. */
  function waveScale(w) {
    return {
      hp: 1 + 0.22 * (w - 1) + 0.012 * (w - 1) ** 2,
      dmg: 1 + 0.14 * (w - 1),
      speed: Math.min(1.65, 1 + 0.035 * (w - 1)),
    };
  }

  const xpForLevel = (l) => Math.round(18 + (l - 1) * 14 + (l - 1) ** 2 * 2.2);

  // ---------- Skins ----------
  /** Distance in the chicken world that unlocks the limited skin "Taiga". */
  const TAIGA_DISTANCE = 450;
  const SKINS = {
    classic: {
      title: "Blood Manipulation",
      skills: {
        pierce: { cd: 6, key: "Q", icon: "穿血", name: "Piercing Blood", hint: "Q / left click",
          text: "Compresses his blood and fires a beam that pierces every curse in a long line." },
        nova: { cd: 11, key: "E", icon: "超新星", name: "Supernova", hint: "E / right click",
          text: "Blood orbs burst out around Choso and explode in a ring." },
      },
      // robe, sash, arms, collar, hair, hair ties, eyes, accent
      colors: ["#ece3d2", "#7c1d2a", "#ddd2bf", "#2d1f33", "#17141b", "#6b2a3a", "#2a1a22", "#ff2e3f"],
    },
    taiga: {
      title: "Taiga · Limited",
      skills: {
        pierce: { cd: 7, key: "Q", icon: "血河", name: "Blood River", hint: "Q / left click",
          text: "Unleashes a wide river of blood that sweeps forward, hitting and pushing back every curse it washes over." },
        nova: { cd: 12, key: "E", icon: "紅渦", name: "Crimson Whirlpool", hint: "E / right click",
          text: "Opens a blood vortex that drags curses in and drains them to heal Choso, then bursts." },
      },
      colors: ["#1c2a3a", "#d4a24a", "#16222f", "#b3121c", "#e9e4f0", "#d4a24a", "#d4a24a", "#ffcf5a"],
    },
    raiko: {
      char: "RAIKO",
      title: "Black Flash Brawler",
      basic: { speed: 760, life: 0.36, mul: 1.6, spread: 0.3, color: "#ffd23a", glow: "#ff3b2e", shape: "fist" },
      skills: {
        pierce: { cd: 5, key: "Q", icon: "黒閃", name: "Black Flash", hint: "Q / left click",
          text: "Dashes forward wrapped in black lightning and lands a critical blow: huge damage where he lands and to every curse in his path." },
        nova: { cd: 10, key: "E", icon: "不義遊戯", name: "Boogie Woogie", hint: "E / right click",
          text: "A clap swaps Raiko's place with a far-away curse, stunning and damaging every curse around his new position." },
      },
      colors: ["#1d2438", "#d9483b", "#1d2438", "#ffd23a", "#f2b632", "#d9483b", "#2a1a22", "#ffd23a"],
    },
    sora: {
      char: "SORA",
      title: "Ten Shadows",
      basic: { speed: 600, life: 0.8, mul: 0.9, spread: 0.2, color: "#2a1f4a", glow: "#8f7bff" },
      skills: {
        pierce: { cd: 9, key: "Q", icon: "玉犬", name: "Divine Dogs", hint: "Q / left click",
          text: "Summons two shikigami wolves from her shadow. They hunt and bite the nearest curses for 8 seconds." },
        nova: { cd: 16, key: "E", icon: "領域展開", name: "Domain Expansion", hint: "E / right click",
          text: "Expands her domain around her: every curse inside is slowed, hit by sure-hit shadow strikes and Sora attacks twice as fast." },
      },
      colors: ["#ece9f4", "#3a2f6b", "#d8d3e6", "#1c1730", "#14111c", "#8f7bff", "#3c6bff", "#8f7bff"],
    },
  };
  const charName = (skin) => SKINS[skin]?.char || "CHOSO";
  const TOOLS = {
    rage: { name: "RAGE", sub: "Cursed tool: +60% damage for 10 s", color: "#ff3b4e", time: 10 },
    swift: { name: "SWIFT", sub: "Cursed tool: +40% speed for 10 s", color: "#3ee0ff", time: 10 },
    barrier: { name: "BARRIER", sub: "Cursed tool: untouchable for 5 s", color: "#ffd23a", time: 5 },
  };

  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  const taiga = { unlocked: lsGet("cw-choso-taiga") === "1", fresh: lsGet("cw-choso-taiga-seen") === "0" };
  const syncTaigaClass = () => document.documentElement.classList.toggle("has-choso-taiga", taiga.unlocked);

  function postTaiga(distance) {
    return fetch("/api/taiga", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ world: "chicken", distance }),
    }).catch(() => {});
  }

  /** Called by Crossy Worlds when the chicken reaches a new distance. Returns true when the skin is newly unlocked. */
  window.chosoEarnTaiga = (distance) => {
    if (taiga.unlocked || !(distance >= TAIGA_DISTANCE)) return false;
    taiga.unlocked = true;
    taiga.fresh = true;
    lsSet("cw-choso-taiga", "1");
    lsSet("cw-choso-taiga-seen", "0");
    lsSet("cw-choso-taiga-distance", String(Math.floor(distance)));
    lsSet("cw-choso-skin", "taiga");
    syncTaigaClass();
    postTaiga(Math.floor(distance));
    game?.refreshSkins();
    return true;
  };

  function syncTaigaFromServer(state) {
    if (!state) return;
    if (state.chosoTaigaUnlocked && !taiga.unlocked) {
      taiga.unlocked = true;
      lsSet("cw-choso-taiga", "1");
      syncTaigaClass();
      game?.refreshSkins();
    } else if (state.chosoTaigaUnlocked === false && taiga.unlocked) {
      // Unlocked locally but the save didn't reach the server yet: retry it.
      postTaiga(Number(lsGet("cw-choso-taiga-distance")) || TAIGA_DISTANCE);
    }
  }

  // ---------- Game ----------
  class ChosoGame {
    constructor(root) {
      this.root = root;
      this.canvas = root.querySelector("canvas");
      this.ctx = this.canvas.getContext("2d");
      this.map = buildMap();
      this.keys = new Set();
      this.mouse = { x: 0, y: 0, active: false };
      this.joy = null;
      this.mode = "intro"; // intro | playing | paused | over
      this.best = loadBest();
      const saved = lsGet("cw-choso-skin");
      this.skin = saved === "taiga" ? (taiga.unlocked ? "taiga" : "classic") : SKINS[saved] ? saved : "classic";
      this.reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      this.ash = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: rand(0.4, 1.4), v: rand(8, 26) }));
      this.bindInput();
      this.resize();
      this.refreshSkins();
      this.reset();
      this.last = performance.now();
      this.loop = this.loop.bind(this);
      this.raf = requestAnimationFrame(this.loop);
      fetchRemoteBest().then((b) => {
        if (b) {
          this.best.wave = Math.max(this.best.wave, b.chosoBestWave || 0);
          this.best.level = Math.max(this.best.level, b.chosoBestLevel || 0);
          this.ui();
        }
        syncTaigaFromServer(b);
      });
    }

    // ----- Skins -----
    setSkin(id) {
      if (id === "taiga" && !taiga.unlocked) return;
      if (this.mode === "playing" || this.mode === "paused") return;
      this.skin = id;
      lsSet("cw-choso-skin", id);
      if (id === "taiga" && taiga.fresh) {
        taiga.fresh = false;
        lsSet("cw-choso-taiga-seen", "1");
      }
      this.refreshSkins();
      this.reset();
    }

    refreshSkins() {
      if (!taiga.unlocked && this.skin === "taiga") this.skin = "classic";
      const S = SKINS[this.skin];
      const root = this.root;
      root.dataset.skin = this.skin;
      root.querySelectorAll("[data-skin]").forEach((b) => {
        const on = b.dataset.skin === this.skin;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
        if (b.dataset.skin === "taiga") {
          b.disabled = !taiga.unlocked;
          b.classList.toggle("is-fresh", taiga.fresh);
        }
      });
      const lock = root.querySelector("[data-taiga-lock]");
      if (lock) lock.textContent = taiga.unlocked ? "2 unique skills" : `Locked · reach ${TAIGA_DISTANCE} on the chicken farm`;
      root.querySelector("[data-skin-title]").textContent = S.title;
      root.querySelectorAll("[data-char-name]").forEach((el) => (el.textContent = charName(this.skin)));
      for (const [slot, sk] of Object.entries(S.skills)) {
        const btn = root.querySelector(`[data-skill=${slot}]`);
        btn.title = `${sk.name} (${sk.hint})`;
        btn.querySelector(".cs-skill-icon").textContent = sk.icon;
        btn.querySelector(".cs-skill-name").textContent = sk.name;
        const card = root.querySelector(`[data-skill-card=${slot}]`);
        card.querySelector("b").textContent = `${sk.key} · ${sk.name}`;
        card.querySelector("span").textContent = sk.text;
      }
    }

    reset() {
      this.player = {
        x: 3 * CELL + ROAD / 2, y: 3 * CELL + ROAD + 225,
        r: 17, face: Math.PI / 2,
        level: 1, xp: 0,
        maxHp: 120, hp: 120, atk: 14, speed: 230,
        basicCd: 0.6, basicT: 0, shards: 1, range: 400,
        cdMul: 1, hurtT: 0, charge: 0,
        dash: null, rageT: 0, swiftT: 0, barrierT: 0,
      };
      const sk = SKINS[this.skin || "classic"].skills;
      this.skills = {
        pierce: { cd: sk.pierce.cd, t: 0 },
        nova: { cd: sk.nova.cd, t: 0 },
      };
      this.allies = []; // Sora: shikigami dogs
      this.domain = null; // Sora: Domain Expansion
      this.bolts = []; // Raiko: black lightning
      this.crates = []; // cursed-tool crates
      this.crateT = 14;
      this.healT = 0;
      this.rivers = []; // Taiga: Blood River waves
      this.vortices = []; // Taiga: Crimson Whirlpools
      this.monsters = [];
      this.projectiles = []; // player blood shards
      this.enemyShots = [];
      this.orbs = []; // supernova orbs
      this.beams = [];
      this.pickups = [];
      this.telegraphs = [];
      this.texts = [];
      this.particles = [];
      this.wave = 0;
      this.toSpawn = 0;
      this.spawnT = 0;
      this.waveBreak = 1.5;
      this.kills = 0;
      this.time = 0;
      this.shake = 0;
      this.banner = null;
      this.cam = { x: this.player.x, y: this.player.y };
      this.ui();
    }

    // ----- Input -----
    bindInput() {
      this.onKey = (e) => {
        if (!this.root.isConnected) return;
        e.stopImmediatePropagation();
        const k = (e.key || "").toLowerCase();
        if (e.type === "keydown") {
          if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
          if (k === "escape" || k === "p") {
            if (this.mode === "playing") this.setMode("paused");
            else if (this.mode === "paused") this.setMode("playing");
            return;
          }
          if ((k === "enter" || k === " ") && (this.mode === "intro" || this.mode === "over")) {
            this.start();
            return;
          }
          if (k === "q" || k === "j") this.cast("pierce");
          if (k === "e" || k === "k") this.cast("nova");
          this.keys.add(k);
        } else this.keys.delete(k);
      };
      window.addEventListener("keydown", this.onKey, true);
      window.addEventListener("keyup", this.onKey, true);
      this.onResize = () => this.resize();
      window.addEventListener("resize", this.onResize);
      this.onBlur = () => {
        this.keys.clear();
        if (this.mode === "playing") this.setMode("paused");
      };
      window.addEventListener("blur", this.onBlur);

      const c = this.canvas;
      c.addEventListener("pointermove", (e) => {
        if (e.pointerType === "mouse") {
          this.mouse.x = e.offsetX;
          this.mouse.y = e.offsetY;
          this.mouse.active = true;
        } else if (this.joy && e.pointerId === this.joy.id) {
          this.joy.dx = e.offsetX - this.joy.x;
          this.joy.dy = e.offsetY - this.joy.y;
        }
      });
      c.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse" && !this.joy) {
          c.setPointerCapture(e.pointerId);
          this.joy = { id: e.pointerId, x: e.offsetX, y: e.offsetY, dx: 0, dy: 0 };
        } else if (e.pointerType === "mouse" && this.mode === "playing") {
          // Left click = Piercing Blood, right click = Supernova
          this.cast(e.button === 2 ? "nova" : "pierce");
        }
      });
      const endJoy = (e) => {
        if (this.joy && e.pointerId === this.joy.id) this.joy = null;
      };
      c.addEventListener("pointerup", endJoy);
      c.addEventListener("pointercancel", endJoy);
      c.addEventListener("contextmenu", (e) => e.preventDefault());

      this.root.querySelector("[data-skill=pierce]").addEventListener("click", () => this.cast("pierce"));
      this.root.querySelector("[data-skill=nova]").addEventListener("click", () => this.cast("nova"));
      this.root.querySelector("[data-act=start]").addEventListener("click", () => this.start());
      this.root.querySelectorAll("[data-skin]").forEach((b) => b.addEventListener("click", () => this.setSkin(b.dataset.skin)));
      this.root.querySelector("[data-act=retry]").addEventListener("click", () => this.start());
      this.root.querySelector("[data-act=resume]").addEventListener("click", () => this.setMode("playing"));
      this.root.querySelector("[data-act=pause]").addEventListener("click", () => {
        if (this.mode === "playing") this.setMode("paused");
        else if (this.mode === "paused") this.setMode("playing");
      });
      this.root.querySelectorAll("[data-act=close]").forEach((b) => b.addEventListener("click", () => closeChoso()));
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener("keydown", this.onKey, true);
      window.removeEventListener("keyup", this.onKey, true);
      window.removeEventListener("resize", this.onResize);
      window.removeEventListener("blur", this.onBlur);
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = this.root.clientWidth;
      const h = this.root.clientHeight;
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      // Zoom out a bit on large screens so more of the map is visible
      this.zoom = clamp(Math.min(w, h) / 720, 0.7, 1.15);
    }

    start() {
      this.reset();
      this.setMode("playing");
      this.sfx("start");
    }

    setMode(m) {
      this.mode = m;
      this.root.dataset.mode = m;
      if (m === "over") this.saveRun();
      this.ui();
    }

    // ----- Skills -----
    aimAngle() {
      const p = this.player;
      if (this.mouse.active) {
        const wx = (this.mouse.x - this.w / 2) / this.zoom + this.cam.x;
        const wy = (this.mouse.y - this.h / 2) / this.zoom + this.cam.y;
        return Math.atan2(wy - p.y, wx - p.x);
      }
      const t = this.nearest(900);
      return t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face;
    }

    cast(name) {
      if (this.mode !== "playing") return;
      const s = this.skills[name];
      if (s.t > 0) return;
      const p = this.player;
      s.t = s.cd * p.cdMul;
      if (this.skin === "taiga") this.castTaiga(name);
      else if (this.skin === "raiko") this.castRaiko(name);
      else if (this.skin === "sora") this.castSora(name);
      else if (name === "pierce") {
        // Short charge, then a long piercing beam
        p.charge = 0.28;
        this.sfx("charge");
      } else {
        const n = 10;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + this.time;
          this.orbs.push({ a, x: p.x, y: p.y, t: 0, life: 0.38, dist: 175 + (i % 2) * 40 });
        }
        this.sfx("nova");
      }
      this.ui();
    }

    /** Taiga's two unique skills. */
    castTaiga(name) {
      const p = this.player;
      const a = this.aimAngle();
      p.face = a;
      if (name === "pierce") {
        // Blood River: a wide wave that travels forward and washes over curses
        this.rivers.push({ x: p.x, y: p.y, a, d: 0, speed: 760, max: 820, w: 130, hit: new Set(), dmg: p.atk * 3.6 });
        this.shake = Math.max(this.shake, 4);
        this.sfx("river");
      } else {
        // Crimson Whirlpool: placed at the cursor (or the nearest curse), pulls curses in
        let tx, ty;
        if (this.mouse.active) {
          tx = (this.mouse.x - this.w / 2) / this.zoom + this.cam.x;
          ty = (this.mouse.y - this.h / 2) / this.zoom + this.cam.y;
        } else {
          const t = this.nearest(520);
          tx = t ? t.x : p.x + Math.cos(a) * 220;
          ty = t ? t.y : p.y + Math.sin(a) * 220;
        }
        const d = Math.hypot(tx - p.x, ty - p.y);
        if (d > 460) { tx = p.x + ((tx - p.x) / d) * 460; ty = p.y + ((ty - p.y) / d) * 460; }
        this.vortices.push({ x: clamp(tx, 40, MAP - 40), y: clamp(ty, 40, MAP - 40), t: 0, life: 3.2, r: 175, tick: 0 });
        this.sfx("vortex");
      }
    }

    aimPoint(maxD) {
      const p = this.player;
      let tx, ty;
      if (this.mouse.active) {
        tx = (this.mouse.x - this.w / 2) / this.zoom + this.cam.x;
        ty = (this.mouse.y - this.h / 2) / this.zoom + this.cam.y;
      } else {
        const a = this.aimAngle();
        tx = p.x + Math.cos(a) * maxD; ty = p.y + Math.sin(a) * maxD;
      }
      return { x: tx, y: ty };
    }

    /** Raiko: Black Flash (dash strike) and Boogie Woogie (swap + stun). */
    castRaiko(name) {
      const p = this.player;
      const a = this.aimAngle();
      p.face = a;
      if (name === "pierce") {
        const len = 300;
        p.dash = { t: 0, dur: 0.2, sx: p.x, sy: p.y, a, len, hit: new Set() };
        this.sfx("flash");
      } else {
        // Swap with the farthest curse within 640 px (prefer the aim direction)
        let best = null, score = -1;
        for (const m of this.monsters) {
          const d = Math.hypot(m.x - p.x, m.y - p.y);
          if (d > 640 || d < 80) continue;
          const align = Math.cos(Math.atan2(m.y - p.y, m.x - p.x) - a);
          const sc = d * (1.2 + align);
          if (sc > score) { score = sc; best = m; }
        }
        const ox = p.x, oy = p.y;
        if (best) {
          p.x = best.x; p.y = best.y;
          best.x = ox; best.y = oy;
          best.stun = Math.max(best.stun || 0, 2);
        } else {
          const pt = this.aimPoint(260);
          this.moveCircle(p, pt.x - p.x, pt.y - p.y);
        }
        this.moveCircle(p, 0, 0);
        this.cam.x += (p.x - this.cam.x) * 0.5; this.cam.y += (p.y - this.cam.y) * 0.5;
        for (const m of [...this.monsters]) {
          if (dist2(p.x, p.y, m.x, m.y) < (230 + m.r) ** 2) {
            m.stun = Math.max(m.stun || 0, m.type === "boss" ? 0.8 : 1.8);
            this.hit(m, p.atk * 2.4, Math.atan2(m.y - p.y, m.x - p.x), 120);
          }
        }
        this.particles.push({ ring: true, x: ox, y: oy, vx: 0, vy: 0, t: 0, life: 0.3, r: 60, color: "255,210,58" });
        this.particles.push({ ring: true, x: p.x, y: p.y, vx: 0, vy: 0, t: 0, life: 0.4, r: 230, color: "255,210,58" });
        this.text(p.x, p.y - 40, "CLAP!", "#ffd23a");
        p.barrierT = Math.max(p.barrierT, 0.4);
        this.shake = Math.max(this.shake, 6);
        this.sfx("clap");
      }
    }

    /** Sora: Divine Dogs (allies) and Domain Expansion. */
    castSora(name) {
      const p = this.player;
      if (name === "pierce") {
        for (let i = 0; i < 2; i++)
          this.allies.push({ x: p.x + (i ? 24 : -24), y: p.y + 10, r: 13, t: 0, life: 8, bite: 0, white: i === 0, face: 0, walk: 0 });
        for (let k = 0; k < 18; k++) this.burst(p.x, p.y, k % 2 ? "#1c1730" : "#8f7bff", 1.6);
        this.sfx("howl");
      } else {
        this.domain = { x: p.x, y: p.y, t: 0, life: 5.5, r: 360, tick: 0 };
        this.banner = { t: 0, title: "DOMAIN EXPANSION", sub: "Chimera Shadow Garden · curses inside are slowed and take sure-hit damage" };
        this.shake = Math.max(this.shake, 8);
        this.sfx("domain");
      }
    }

    updateSorcerers(dt) {
      const p = this.player;
      // Raiko's dash
      if (p.dash) {
        const d = p.dash;
        const prevK = Math.min(1, d.t / d.dur);
        d.t += dt;
        const k = Math.min(1, d.t / d.dur);
        const step = (k - prevK) * d.len;
        this.moveCircle(p, Math.cos(d.a) * step, Math.sin(d.a) * step);
        for (const m of [...this.monsters]) {
          if (d.hit.has(m)) continue;
          if (dist2(p.x, p.y, m.x, m.y) < (m.r + p.r + 14) ** 2) { d.hit.add(m); this.hit(m, p.atk * 2.2, d.a, 200); }
        }
        if (!this.reduced) this.burst(p.x, p.y, Math.random() < 0.5 ? "#111" : "#ff3b2e", 0.8);
        if (k >= 1) {
          p.dash = null;
          const ex = p.x + Math.cos(d.a) * 30, ey = p.y + Math.sin(d.a) * 30;
          for (const m of [...this.monsters])
            if (dist2(ex, ey, m.x, m.y) < (140 + m.r) ** 2) this.hit(m, p.atk * 6.5, Math.atan2(m.y - ey, m.x - ex), 260);
          for (let i = 0; i < 6; i++) this.bolts.push(this.makeBolt(ex, ey, rand(0, TAU), rand(70, 150)));
          for (let i = 0; i < 20; i++) this.burst(ex, ey, i % 2 ? "#0a0a0a" : "#ff3b2e", 2.6);
          this.particles.push({ ring: true, x: ex, y: ey, vx: 0, vy: 0, t: 0, life: 0.35, r: 140, color: "255,59,46" });
          this.text(ex, ey - 50, "BLACK FLASH!", "#ff3b2e");
          this.shake = Math.max(this.shake, 10);
          this.sfx("boom");
        }
      }
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        this.bolts[i].t += dt;
        if (this.bolts[i].t > this.bolts[i].life) this.bolts.splice(i, 1);
      }
      // Sora's shikigami dogs
      for (let i = this.allies.length - 1; i >= 0; i--) {
        const g = this.allies[i];
        g.t += dt;
        g.bite = Math.max(0, g.bite - dt);
        let target = null, bd = 700 * 700;
        for (const m of this.monsters) { const dd = dist2(g.x, g.y, m.x, m.y); if (dd < bd) { bd = dd; target = m; } }
        let tx = target ? target.x : p.x + (g.white ? -40 : 40), ty = target ? target.y : p.y + 20;
        const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy) || 1;
        if (d > (target ? target.r + g.r - 4 : 30)) {
          const sp = 360 * dt;
          g.x += (dx / d) * Math.min(sp, d); g.y += (dy / d) * Math.min(sp, d);
          g.walk += dt * 14;
        }
        g.face = Math.atan2(dy, dx);
        if (target && d < target.r + g.r + 8 && g.bite <= 0) {
          g.bite = 0.42;
          target.stun = Math.max(target.stun || 0, 0.25);
          this.hit(target, p.atk * 1.7, g.face, 50);
        }
        if (g.t >= g.life) {
          for (let k = 0; k < 10; k++) this.burst(g.x, g.y, "#1c1730", 1.2);
          this.allies.splice(i, 1);
        }
      }
      // Sora's domain
      const dm = this.domain;
      if (dm) {
        dm.t += dt;
        dm.tick -= dt;
        if (dm.tick <= 0) {
          dm.tick = 0.35;
          for (const m of [...this.monsters])
            if (dist2(dm.x, dm.y, m.x, m.y) < (dm.r + m.r) ** 2) {
              this.hit(m, p.atk * 1.15, Math.atan2(m.y - dm.y, m.x - dm.x), 10);
              if (!this.reduced) this.burst(m.x, m.y + m.r, "#8f7bff", 1);
            }
        }
        if (dm.t >= dm.life) this.domain = null;
      }
      // Buff timers
      p.rageT = Math.max(0, p.rageT - dt);
      p.swiftT = Math.max(0, p.swiftT - dt);
      p.barrierT = Math.max(0, p.barrierT - dt);
      // Cursed-tool crates appear around the map
      this.crateT -= dt;
      if (this.crateT <= 0 && this.crates.length < 3) {
        this.crateT = rand(18, 28);
        const pt = this.randomSpawnPoint();
        const kinds = Object.keys(TOOLS);
        this.crates.push({ x: pt.x, y: pt.y, kind: kinds[Math.floor(Math.random() * kinds.length)], t: 0 });
      }
      for (let i = this.crates.length - 1; i >= 0; i--) {
        const cr = this.crates[i];
        cr.t += dt;
        if (dist2(cr.x, cr.y, p.x, p.y) < (p.r + 22) ** 2) {
          const T = TOOLS[cr.kind];
          p[cr.kind + "T"] = T.time;
          this.banner = { t: 0, title: T.name, sub: T.sub };
          for (let k = 0; k < 20; k++) this.burst(cr.x, cr.y, T.color, 2);
          this.crates.splice(i, 1);
          this.sfx("level");
        } else if (cr.t > 60) this.crates.splice(i, 1);
      }
      // Shrine sanctuaries heal slowly
      this.healT -= dt;
      const sanct = this.inSanctuary(p.x, p.y);
      if (sanct && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.035 * dt);
        if (this.healT <= 0) { this.healT = 0.8; this.text(p.x, p.y - 30, "+", "#7dff9a"); }
      }
    }

    inSanctuary(x, y) {
      for (const b of this.map.blocks)
        if (b.type === "shrine" && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true;
      return false;
    }

    makeBolt(x, y, a, len) {
      const pts = [[x, y]];
      let cx = x, cy = y;
      const n = 6;
      for (let i = 1; i <= n; i++) {
        cx += Math.cos(a) * (len / n) + rand(-14, 14);
        cy += Math.sin(a) * (len / n) + rand(-14, 14);
        pts.push([cx, cy]);
      }
      return { pts, t: 0, life: 0.28 };
    }

    updateTaiga(dt) {
      const p = this.player;
      for (let i = this.rivers.length - 1; i >= 0; i--) {
        const rv = this.rivers[i];
        rv.d += rv.speed * dt;
        rv.w = 130 + rv.d * 0.12;
        const ca = Math.cos(rv.a), sa = Math.sin(rv.a);
        for (const m of [...this.monsters]) {
          if (rv.hit.has(m)) continue;
          const rx = m.x - rv.x, ry = m.y - rv.y;
          const along = rx * ca + ry * sa;
          const side = -rx * sa + ry * ca;
          if (along > rv.d - 50 - m.r && along < rv.d + 20 + m.r && Math.abs(side) < rv.w / 2 + m.r) {
            rv.hit.add(m);
            this.hit(m, rv.dmg, rv.a, 280);
          }
        }
        if (!this.reduced || Math.random() < 0.3)
          for (let k = 0; k < 3; k++) {
            const off = rand(-rv.w / 2, rv.w / 2);
            this.burst(rv.x + ca * rv.d - sa * off, rv.y + sa * rv.d + ca * off, k % 2 ? "#ff3b4e" : "#ffcf5a", 0.6);
          }
        if (rv.d >= rv.max) this.rivers.splice(i, 1);
      }
      for (let i = this.vortices.length - 1; i >= 0; i--) {
        const v = this.vortices[i];
        v.t += dt;
        v.tick -= dt;
        const tick = v.tick <= 0;
        if (tick) v.tick = 0.3;
        let drained = 0;
        for (const m of [...this.monsters]) {
          const dx = v.x - m.x, dy = v.y - m.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > v.r + m.r) continue;
          const pull = (m.type === "boss" ? 60 : m.type === "brute" ? 140 : 260) * (0.4 + 0.6 * (1 - d / (v.r + m.r)));
          const step = Math.min(d, pull * dt);
          m.x += (dx / d) * step;
          m.y += (dy / d) * step;
          if (tick) {
            this.hit(m, p.atk * 0.85, Math.atan2(dy, dx), 0);
            drained++;
          }
        }
        if (drained > 0 && p.hp < p.maxHp) {
          const heal = Math.min(p.maxHp * 0.04, drained * (1 + p.maxHp * 0.006));
          p.hp = Math.min(p.maxHp, p.hp + heal);
          this.text(p.x, p.y - 30, `+${Math.round(heal)}`, "#7dff9a");
        }
        if (v.t >= v.life) {
          this.explode(v.x, v.y, v.r, p.atk * 3.4);
          this.vortices.splice(i, 1);
        }
      }
    }

    firePierce() {
      const p = this.player;
      const a = this.aimAngle();
      p.face = a;
      const len = 950;
      const width = 28;
      const dmg = p.atk * 4.6;
      const ex = p.x + Math.cos(a) * len;
      const ey = p.y + Math.sin(a) * len;
      this.beams.push({ x: p.x, y: p.y, ex, ey, t: 0, life: 0.32 });
      for (const m of [...this.monsters]) {
        if (pointSegDist(m.x, m.y, p.x, p.y, ex, ey) < m.r + width / 2) {
          this.hit(m, dmg, a, 140);
        }
      }
      this.shake = Math.max(this.shake, 6);
      this.sfx("pierce");
    }

    // ----- Simulation -----
    loop(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      if (this.mode === "playing") this.update(dt);
      this.draw(now / 1000);
      this.raf = requestAnimationFrame(this.loop);
    }

    update(dt) {
      this.time += dt;
      const p = this.player;

      // Movement
      let mx = 0, my = 0;
      const k = this.keys;
      if (k.has("w") || k.has("arrowup") || k.has("z")) my -= 1;
      if (k.has("s") || k.has("arrowdown")) my += 1;
      if (k.has("a") || k.has("arrowleft")) mx -= 1;
      if (k.has("d") || k.has("arrowright")) mx += 1;
      if (this.joy) {
        const l = Math.hypot(this.joy.dx, this.joy.dy);
        if (l > 8) {
          mx = this.joy.dx / Math.max(l, 50);
          my = this.joy.dy / Math.max(l, 50);
        }
      }
      const ml = Math.hypot(mx, my);
      if (ml > 0) {
        if (ml > 1) { mx /= ml; my /= ml; }
        const sp = p.speed * (p.charge > 0 ? 0.35 : 1) * (p.swiftT > 0 ? 1.4 : 1);
        if (!p.dash) this.moveCircle(p, mx * sp * dt, my * sp * dt);
        if (!this.mouse.active) p.face = Math.atan2(my, mx);
        p.walk = (p.walk || 0) + dt * 10;
      }
      if (this.mouse.active) p.face = this.aimAngle();

      // Skills & cooldowns
      for (const s of Object.values(this.skills)) s.t = Math.max(0, s.t - dt);
      if (p.charge > 0) {
        p.charge -= dt;
        if (p.charge <= 0) this.firePierce();
      }
      p.hurtT = Math.max(0, p.hurtT - dt);

      // Basic attack: Blood Edge shards auto-fire at the nearest curse
      p.basicT -= dt;
      if (p.basicT <= 0) {
        const B = SKINS[this.skin].basic || { speed: 620, life: 0.75, mul: 1, spread: 0.16, color: "#e0142c", glow: "#ff2e3f" };
        const t = this.nearest(Math.min(p.range, B.speed * B.life + 40));
        if (t) {
          const inDomain = this.domain && dist2(this.domain.x, this.domain.y, p.x, p.y) < this.domain.r ** 2;
          p.basicT = p.basicCd * (inDomain ? 0.5 : 1);
          const base = Math.atan2(t.y - p.y, t.x - p.x);
          for (let i = 0; i < p.shards; i++) {
            const a = base + (i - (p.shards - 1) / 2) * B.spread;
            this.projectiles.push({ x: p.x, y: p.y, vx: Math.cos(a) * B.speed, vy: Math.sin(a) * B.speed, life: B.life, dmg: p.atk * B.mul, a, color: B.color, glow: B.glow, shape: B.shape });
          }
          this.sfx("shard");
        }
      }

      // Waves & random spawns over the whole map
      if (this.toSpawn <= 0 && this.monsters.length === 0 && this.telegraphs.length === 0) {
        this.waveBreak -= dt;
        if (this.waveBreak <= 0) this.nextWave();
      } else if (this.toSpawn > 0) {
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.monsters.length < 70) {
          this.spawnT = Math.max(0.18, 0.9 - this.wave * 0.045);
          this.queueSpawn(this.pickType());
          this.toSpawn--;
        }
      }
      for (let i = this.telegraphs.length - 1; i >= 0; i--) {
        const tg = this.telegraphs[i];
        tg.t += dt;
        if (tg.t >= tg.life) {
          this.telegraphs.splice(i, 1);
          this.spawnMonster(tg.type, tg.x, tg.y);
        }
      }

      // Monsters
      for (const m of this.monsters) {
        const dx = p.x - m.x, dy = p.y - m.y;
        const d = Math.hypot(dx, dy) || 1;
        // Curses sense Choso from afar and drift towards him; close up they hunt at full speed
        m.flash = Math.max(0, m.flash - dt);
        if (m.stun > 0) {
          m.stun -= dt;
          m.x = clamp(m.x + m.kx * dt, 20, MAP - 20);
          m.y = clamp(m.y + m.ky * dt, 20, MAP - 20);
          m.kx *= Math.pow(0.02, dt);
          m.ky *= Math.pow(0.02, dt);
          continue;
        }
        let sp = m.speed * (d < 900 ? 1 : 0.6);
        if (this.domain && dist2(this.domain.x, this.domain.y, m.x, m.y) < this.domain.r ** 2) sp *= 0.35;
        let dirx = dx / d, diry = dy / d;
        if (m.type === "spitter" && d < 300) { dirx = -dirx; diry = -diry; sp *= 0.6; }
        m.wob += dt * (m.type === "eye" ? 6 : 3);
        let wobble = 0.25;
        if (m.type === "charger") {
          m.chT = (m.chT ?? rand(1, 2.5)) - dt;
          if (!m.ch && m.chT <= 0 && d < 460) { m.ch = "aim"; m.chT = 0.7; m.chA = Math.atan2(dy, dx); }
          else if (m.ch === "aim") { sp = 0; m.chA = Math.atan2(dy, dx); if (m.chT <= 0) { m.ch = "dash"; m.chT = 0.5; this.sfx("charge"); } }
          else if (m.ch === "dash") { sp = 680; dirx = Math.cos(m.chA); diry = Math.sin(m.chA); wobble = 0; if (m.chT <= 0) { m.ch = null; m.chT = rand(2.2, 3.4); } }
        }
        dirx += Math.cos(m.wob * 0.7 + m.seed) * wobble;
        diry += Math.sin(m.wob * 0.6 + m.seed) * wobble;
        m.x += (dirx * sp + m.kx) * dt;
        m.y += (diry * sp + m.ky) * dt;
        m.kx *= Math.pow(0.02, dt);
        m.ky *= Math.pow(0.02, dt);
        m.x = clamp(m.x, 20, MAP - 20);
        m.y = clamp(m.y, 20, MAP - 20);
        m.atkT = Math.max(0, m.atkT - dt);
        if (d < m.r + p.r && m.atkT <= 0) {
          m.atkT = 0.75;
          this.hurtPlayer(m.dmg);
        }
        if (m.type === "spitter" || m.type === "boss") {
          m.shotT -= dt;
          if (m.shotT <= 0 && d < 650) {
            m.shotT = m.type === "boss" ? 2.6 : 2.2;
            const a0 = Math.atan2(dy, dx);
            const n = m.type === "boss" ? 12 : 1;
            for (let i = 0; i < n; i++) {
              const a = m.type === "boss" ? a0 + (i / n) * TAU : a0;
              const sv = m.type === "boss" ? 230 : 300;
              this.enemyShots.push({ x: m.x, y: m.y, vx: Math.cos(a) * sv, vy: Math.sin(a) * sv, life: 3, dmg: m.dmg * 0.8 });
            }
          }
        }
      }
      // Soft separation so curses don't stack perfectly
      for (let i = 0; i < this.monsters.length; i++) {
        const a = this.monsters[i];
        for (let j = i + 1; j < this.monsters.length; j++) {
          const b = this.monsters[j];
          const rr = a.r + b.r;
          const dd = dist2(a.x, a.y, b.x, b.y);
          if (dd < rr * rr && dd > 0.01) {
            const d = Math.sqrt(dd), push = (rr - d) * 0.5;
            const nx = (a.x - b.x) / d, ny = (a.y - b.y) / d;
            a.x += nx * push; a.y += ny * push;
            b.x -= nx * push; b.y -= ny * push;
          }
        }
      }

      // Player projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const s = this.projectiles[i];
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        let dead = s.life <= 0 || this.solidAt(s.x, s.y);
        if (!dead)
          for (const m of this.monsters) {
            if (dist2(s.x, s.y, m.x, m.y) < (m.r + 6) ** 2) {
              this.hit(m, s.dmg, s.a, 60);
              dead = true;
              break;
            }
          }
        if (dead) this.projectiles.splice(i, 1);
      }
      // Enemy projectiles
      for (let i = this.enemyShots.length - 1; i >= 0; i--) {
        const s = this.enemyShots[i];
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        let dead = s.life <= 0;
        if (dist2(s.x, s.y, p.x, p.y) < (p.r + 7) ** 2) {
          this.hurtPlayer(s.dmg);
          dead = true;
        }
        if (dead) this.enemyShots.splice(i, 1);
      }
      // Supernova orbs
      for (let i = this.orbs.length - 1; i >= 0; i--) {
        const o = this.orbs[i];
        o.t += dt;
        const k2 = Math.min(1, o.t / o.life);
        const e = 1 - (1 - k2) ** 3;
        o.x = p.x + Math.cos(o.a) * o.dist * e;
        o.y = p.y + Math.sin(o.a) * o.dist * e;
        if (o.t >= o.life) {
          this.explode(o.x, o.y, 100, p.atk * 2.7);
          this.orbs.splice(i, 1);
        }
      }
      this.updateTaiga(dt);
      this.updateSorcerers(dt);
      // Beams fade
      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].t += dt;
        if (this.beams[i].t > this.beams[i].life) this.beams.splice(i, 1);
      }
      // Pickups (cursed-energy fragments & blood packs)
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const u = this.pickups[i];
        u.t += dt;
        const d = Math.hypot(p.x - u.x, p.y - u.y);
        if (d < 150) {
          const pull = (1 - d / 150) * 700 + 120;
          u.x += ((p.x - u.x) / (d || 1)) * pull * dt;
          u.y += ((p.y - u.y) / (d || 1)) * pull * dt;
        }
        if (d < p.r + 10) {
          if (u.kind === "xp") this.gainXp(u.v);
          else {
            p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.25);
            this.text(p.x, p.y - 30, "+HP", "#7dff9a");
          }
          this.pickups.splice(i, 1);
          this.sfx("pickup");
        } else if (u.t > 45) this.pickups.splice(i, 1);
      }
      // Particles & floating texts
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const q = this.particles[i];
        q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.9; q.vy *= 0.9; q.t += dt;
        if (q.t > q.life) this.particles.splice(i, 1);
      }
      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.t += dt; t.y -= 40 * dt;
        if (t.t > 0.9) this.texts.splice(i, 1);
      }
      if (this.banner) {
        this.banner.t += dt;
        if (this.banner.t > 2.8) this.banner = null;
      }
      this.shake = Math.max(0, this.shake - dt * 30);

      // Camera
      this.cam.x += (p.x - this.cam.x) * Math.min(1, dt * 8);
      this.cam.y += (p.y - this.cam.y) * Math.min(1, dt * 8);

      this.uiT = (this.uiT || 0) - dt;
      if (this.uiT <= 0) { this.uiT = 0.1; this.ui(); }
    }

    nextWave() {
      this.wave++;
      const boss = this.wave % 5 === 0;
      this.toSpawn = 8 + this.wave * 4;
      this.bossPending = boss ? Math.floor(this.wave / 5) : 0;
      this.spawnT = 0.4;
      this.waveBreak = 2.5;
      const sc = waveScale(this.wave);
      this.banner = {
        t: 0,
        title: boss ? `WAVE ${this.wave}: SPECIAL GRADE` : `WAVE ${this.wave}`,
        sub: this.wave === 1
          ? "Curses are appearing all over Shibuya."
          : `The curses grow stronger: HP ×${sc.hp.toFixed(2)} · DMG ×${sc.dmg.toFixed(2)}`,
      };
      this.sfx("wave");
    }

    pickType() {
      const w = this.wave;
      if (this.bossPending > 0 && this.toSpawn <= Math.ceil((8 + w * 4) / 2)) {
        this.bossPending--;
        return "boss";
      }
      const pool = [["blob", 5]];
      if (w >= TYPES.eye.from) pool.push(["eye", 3 + w * 0.2]);
      if (w >= TYPES.brute.from) pool.push(["brute", 1 + w * 0.15]);
      if (w >= TYPES.spitter.from) pool.push(["spitter", 1.2 + w * 0.12]);
      if (w >= TYPES.charger.from) pool.push(["charger", 0.8 + w * 0.1]);
      const total = pool.reduce((s, [, v]) => s + v, 0);
      let x = Math.random() * total;
      for (const [t, v] of pool) { x -= v; if (x <= 0) return t; }
      return "blob";
    }

    /** Picks a random free spot anywhere on the map (not inside buildings, not on top of Choso). */
    randomSpawnPoint() {
      const p = this.player;
      for (let i = 0; i < 40; i++) {
        const x = rand(60, MAP - 60);
        const y = rand(60, MAP - 60);
        if (dist2(x, y, p.x, p.y) < 380 * 380) continue;
        if (this.solidAt(x, y, 30)) continue;
        return { x, y };
      }
      const a = Math.random() * TAU;
      return { x: clamp(p.x + Math.cos(a) * 600, 60, MAP - 60), y: clamp(p.y + Math.sin(a) * 600, 60, MAP - 60) };
    }

    queueSpawn(type) {
      const pt = this.randomSpawnPoint();
      this.telegraphs.push({ type, x: pt.x, y: pt.y, t: 0, life: type === "boss" ? 1.6 : 0.8 });
    }

    spawnMonster(type, x, y) {
      const T = TYPES[type];
      const sc = waveScale(this.wave);
      const hp = Math.round(T.hp * sc.hp);
      this.monsters.push({
        type, x, y, r: T.r,
        hp, maxHp: hp,
        dmg: Math.round(T.dmg * sc.dmg),
        speed: T.speed * sc.speed * rand(0.9, 1.1),
        xp: Math.round(T.xp * (1 + 0.08 * (this.wave - 1))),
        kx: 0, ky: 0, flash: 0, atkT: 0.5, shotT: rand(0.8, 2),
        wob: Math.random() * 10, seed: Math.random() * 10,
      });
      if (type === "boss") {
        this.banner = { t: 0, title: "SPECIAL GRADE CURSE", sub: "A special-grade curse appeared. Check the minimap!" };
        this.sfx("boss");
      }
      for (let i = 0; i < 10; i++) this.burst(x, y, "#8c4dff", 1);
    }

    nearest(range) {
      const p = this.player;
      let best = null, bd = range * range;
      for (const m of this.monsters) {
        const d = dist2(p.x, p.y, m.x, m.y);
        if (d < bd) { bd = d; best = m; }
      }
      return best;
    }

    hit(m, dmg, a, knock) {
      if (m.hp <= 0) return;
      if (this.player.rageT > 0) dmg *= 1.6;
      const real = Math.round(dmg * rand(0.9, 1.1));
      m.hp -= real;
      m.flash = 0.12;
      const kb = m.type === "boss" ? knock * 0.2 : m.type === "brute" ? knock * 0.5 : knock;
      m.kx += Math.cos(a) * kb * 4;
      m.ky += Math.sin(a) * kb * 4;
      this.text(m.x, m.y - m.r, String(real), real > this.player.atk * 3 ? "#ffcf5a" : "#ffffff");
      this.burst(m.x, m.y, "#d0142a", 3);
      if (m.hp <= 0) this.kill(m);
    }

    explode(x, y, radius, dmg) {
      for (const m of [...this.monsters]) {
        if (dist2(x, y, m.x, m.y) < (radius + m.r) ** 2) {
          this.hit(m, dmg, Math.atan2(m.y - y, m.x - x), 160);
        }
      }
      for (let i = 0; i < 14; i++) this.burst(x, y, i % 2 ? "#ff2e3f" : "#7a0a14", 2.2);
      this.particles.push({ ring: true, x, y, vx: 0, vy: 0, t: 0, life: 0.35, r: radius });
      this.shake = Math.max(this.shake, 8);
    }

    kill(m) {
      const i = this.monsters.indexOf(m);
      if (i >= 0) this.monsters.splice(i, 1);
      this.kills++;
      const chunks = m.type === "boss" ? 12 : m.type === "brute" ? 3 : 1;
      for (let k = 0; k < chunks; k++)
        this.pickups.push({ kind: "xp", x: m.x + rand(-20, 20), y: m.y + rand(-20, 20), v: Math.ceil(m.xp / chunks), t: 0 });
      if (Math.random() < (m.type === "boss" ? 1 : 0.05)) this.pickups.push({ kind: "hp", x: m.x, y: m.y, t: 0 });
      for (let k = 0; k < 16; k++) this.burst(m.x, m.y, k % 2 ? "#6b3bd6" : "#1c1030", 2);
      this.sfx("kill");
    }

    hurtPlayer(dmg) {
      const p = this.player;
      if (this.mode !== "playing") return;
      if (p.dash || p.barrierT > 0) return;
      p.hp -= dmg;
      p.hurtT = 0.25;
      this.shake = Math.max(this.shake, 5);
      this.text(p.x, p.y - 30, `-${dmg}`, "#ff6b6b");
      this.sfx("hurt");
      if (p.hp <= 0) {
        p.hp = 0;
        this.setMode("over");
      }
    }

    gainXp(v) {
      const p = this.player;
      p.xp += v;
      while (p.xp >= xpForLevel(p.level)) {
        p.xp -= xpForLevel(p.level);
        this.levelUp();
      }
    }

    /** Choso grows stronger every level. */
    levelUp() {
      const p = this.player;
      p.level++;
      p.maxHp = Math.round(p.maxHp * 1.09 + 8);
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.35);
      p.atk = Math.round((p.atk * 1.11 + 1) * 10) / 10;
      p.speed = Math.min(320, p.speed + 4);
      p.basicCd = Math.max(0.24, p.basicCd * 0.96);
      p.range = Math.min(560, p.range + 6);
      p.cdMul = Math.max(0.5, p.cdMul * 0.965);
      let extra = "";
      if (p.level % 3 === 0 && p.shards < 5) { p.shards++; extra = " · +1 blood shard"; }
      this.banner = { t: 0, title: `LEVEL ${p.level}`, sub: `${charName(this.skin)[0] + charName(this.skin).slice(1).toLowerCase()} grows stronger: ATK ${Math.round(p.atk)} · HP ${p.maxHp}${extra}` };
      for (let i = 0; i < 24; i++) this.burst(p.x, p.y, i % 2 ? "#ff2e3f" : "#ffcf5a", 2.5);
      this.sfx("level");
    }

    burst(x, y, color, power) {
      if (this.reduced && this.particles.length > 60) return;
      const a = Math.random() * TAU, s = rand(40, 160) * power;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: rand(0.25, 0.6), color, size: rand(2, 4.5) });
    }

    text(x, y, s, color) {
      if (this.texts.length > 40) this.texts.shift();
      this.texts.push({ x: x + rand(-8, 8), y, s, color, t: 0 });
    }

    // ----- Collision -----
    nearbyBuildings(x, y) {
      return this.map.buildings.filter((b) => x > b.x - 80 && x < b.x + b.w + 80 && y > b.y - 80 && y < b.y + b.h + 80);
    }
    solidAt(x, y, margin = 0) {
      if (x < 0 || y < 0 || x > MAP || y > MAP) return true;
      for (const b of this.map.buildings)
        if (x > b.x - margin && x < b.x + b.w + margin && y > b.y - margin && y < b.y + b.h + margin) return true;
      return false;
    }
    moveCircle(o, dx, dy) {
      o.x = clamp(o.x + dx, o.r, MAP - o.r);
      o.y = clamp(o.y + dy, o.r, MAP - o.r);
      for (const b of this.nearbyBuildings(o.x, o.y)) {
        const cx = clamp(o.x, b.x, b.x + b.w);
        const cy = clamp(o.y, b.y, b.y + b.h);
        const ddx = o.x - cx, ddy = o.y - cy;
        const d = Math.hypot(ddx, ddy);
        if (d < o.r) {
          if (d > 0.001) {
            o.x = cx + (ddx / d) * o.r;
            o.y = cy + (ddy / d) * o.r;
          } else {
            // Center inside the rect: push out along the shortest axis
            const l = o.x - b.x, r = b.x + b.w - o.x, t = o.y - b.y, bt = b.y + b.h - o.y;
            const mn = Math.min(l, r, t, bt);
            if (mn === l) o.x = b.x - o.r; else if (mn === r) o.x = b.x + b.w + o.r;
            else if (mn === t) o.y = b.y - o.r; else o.y = b.y + b.h + o.r;
          }
        }
      }
    }

    // ----- Persistence -----
    saveRun() {
      const wave = this.wave, level = this.player.level;
      const newBest = wave > this.best.wave;
      this.best.wave = Math.max(this.best.wave, wave);
      this.best.level = Math.max(this.best.level, level);
      this.lastRunBest = newBest;
      try { localStorage.setItem("cw-choso-best", JSON.stringify(this.best)); } catch {}
      fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chosoWave: wave, chosoLevel: level }),
      }).catch(() => {});
    }

    // ----- Audio (tiny WebAudio blips, like the rest of Crossy Worlds) -----
    sfx(kind) {
      if (muted) return;
      try {
        const ac = (this.ac ||= new AudioContext());
        if (ac.state === "suspended") ac.resume();
        const now = ac.currentTime;
        const presets = {
          shard: [520, 380, 0.05, 0.012, "triangle"],
          pierce: [180, 900, 0.22, 0.05, "sawtooth"],
          charge: [200, 420, 0.25, 0.02, "sine"],
          nova: [140, 60, 0.4, 0.06, "square"],
          kill: [300, 120, 0.1, 0.02, "square"],
          hurt: [160, 90, 0.12, 0.04, "sawtooth"],
          pickup: [880, 1320, 0.05, 0.012, "sine"],
          level: [440, 1320, 0.4, 0.04, "triangle"],
          wave: [220, 330, 0.5, 0.04, "triangle"],
          boss: [90, 55, 0.9, 0.07, "sawtooth"],
          start: [330, 660, 0.25, 0.03, "triangle"],
          river: [120, 520, 0.35, 0.05, "sawtooth"],
          vortex: [600, 90, 0.7, 0.05, "triangle"],
          flash: [90, 1400, 0.18, 0.06, "sawtooth"],
          boom: [160, 40, 0.45, 0.08, "square"],
          clap: [1200, 300, 0.12, 0.07, "square"],
          howl: [300, 700, 0.5, 0.04, "triangle"],
          domain: [60, 240, 1.0, 0.07, "sine"],
        };
        const [f0, f1, dur, vol, type] = presets[kind] || presets.shard;
        if (kind === "shard" && (this.lastShard || 0) > now - 0.08) return;
        if (kind === "shard") this.lastShard = now;
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, now);
        o.frequency.exponentialRampToValueAtTime(f1, now + dur);
        g.gain.setValueAtTime(vol, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        o.connect(g).connect(ac.destination);
        o.start(now);
        o.stop(now + dur + 0.02);
      } catch {}
    }

    // ----- HUD (DOM) -----
    ui() {
      const p = this.player;
      if (!p) return;
      const $ = (s) => this.root.querySelector(s);
      $("[data-hp]").style.width = `${(p.hp / p.maxHp) * 100}%`;
      $("[data-hp-text]").textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
      $("[data-xp]").style.width = `${(p.xp / xpForLevel(p.level)) * 100}%`;
      $("[data-level]").textContent = p.level;
      $("[data-wave]").textContent = this.wave || "-";
      $("[data-kills]").textContent = this.kills;
      $("[data-alive]").textContent = this.monsters.length + this.toSpawn + this.telegraphs.length;
      $("[data-strength]").textContent = `×${waveScale(Math.max(1, this.wave)).hp.toFixed(2)}`;
      $("[data-atk]").textContent = Math.round(p.atk);
      for (const [name, s] of Object.entries(this.skills)) {
        const btn = $(`[data-skill=${name}]`);
        const max = s.cd * p.cdMul;
        btn.style.setProperty("--cd", s.t > 0 ? s.t / max : 0);
        btn.classList.toggle("is-ready", s.t <= 0);
        btn.querySelector(".cs-skill-cd").textContent = s.t > 0 ? s.t.toFixed(1) : "";
      }
      $("[data-best]").textContent = this.best.wave ? `Best: wave ${this.best.wave} · level ${this.best.level}` : "No run yet";
      $("[data-over-stats]").innerHTML =
        `<div><b>${this.wave}</b><span>wave</span></div><div><b>${p.level}</b><span>level</span></div><div><b>${this.kills}</b><span>curses exorcised</span></div>`;
      $("[data-over-best]").textContent = this.lastRunBest ? "New best wave!" : `Best: wave ${this.best.wave}`;
      $("[data-act=pause]").textContent = this.mode === "paused" ? "Resume" : "Pause";
    }

    // ----- Rendering -----
    draw(t) {
      const c = this.ctx, p = this.player, z = this.zoom;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.fillStyle = "#0b0812";
      c.fillRect(0, 0, this.w, this.h);
      const sx = this.shake && !this.reduced ? rand(-this.shake, this.shake) : 0;
      const sy = this.shake && !this.reduced ? rand(-this.shake, this.shake) : 0;
      c.save();
      c.translate(this.w / 2 + sx, this.h / 2 + sy);
      c.scale(z, z);
      c.translate(-this.cam.x, -this.cam.y);
      const vx0 = this.cam.x - this.w / 2 / z - 100, vx1 = this.cam.x + this.w / 2 / z + 100;
      const vy0 = this.cam.y - this.h / 2 / z - 100, vy1 = this.cam.y + this.h / 2 / z + 100;
      const vis = (x, y, w, h) => x + w > vx0 && x < vx1 && y + h > vy0 && y < vy1;

      this.drawGround(c, vis, t);
      for (const pr of this.map.props) if (vis(pr.x - 60, pr.y - 60, 120, 120) && pr.kind !== "tree" && pr.kind !== "torii") this.drawProp(c, pr, t);
      // Spawn telegraphs
      for (const tg of this.telegraphs) {
        const k = tg.t / tg.life, r = (tg.type === "boss" ? 70 : 34) * (0.5 + k * 0.5);
        c.save();
        c.translate(tg.x, tg.y);
        c.rotate(t * 2);
        c.strokeStyle = `rgba(150,80,255,${0.3 + k * 0.6})`;
        c.lineWidth = 3;
        c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
        c.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i * 2 * TAU) / 5;
          c.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
        }
        c.closePath(); c.stroke();
        c.restore();
      }
      // Pickups
      for (const u of this.pickups) {
        if (!vis(u.x, u.y, 1, 1)) continue;
        const bob = Math.sin(t * 5 + u.x) * 3;
        if (u.kind === "xp") {
          c.fillStyle = "#a970ff";
          c.shadowColor = "#a970ff"; c.shadowBlur = 10;
          c.beginPath();
          c.moveTo(u.x, u.y - 7 + bob); c.lineTo(u.x + 5, u.y + bob); c.lineTo(u.x, u.y + 7 + bob); c.lineTo(u.x - 5, u.y + bob);
          c.fill();
        } else {
          c.fillStyle = "#e0142c";
          c.shadowColor = "#ff2e3f"; c.shadowBlur = 12;
          c.beginPath(); c.arc(u.x, u.y + bob, 9, 0, TAU); c.fill();
          c.fillStyle = "#fff"; c.fillRect(u.x - 1.5, u.y - 5 + bob, 3, 10); c.fillRect(u.x - 5, u.y - 1.5 + bob, 10, 3);
        }
        c.shadowBlur = 0;
      }
      // Sanctuary glow at the shrines
      for (const b of this.map.blocks) {
        if (b.type !== "shrine" || !vis(b.x, b.y, b.w, b.h)) continue;
        c.save(); c.globalAlpha = 0.18 + 0.08 * Math.sin(t * 2);
        c.strokeStyle = "#7dff9a"; c.lineWidth = 6; c.setLineDash([18, 14]);
        c.strokeRect(b.x + 8, b.y + 8, b.w - 16, b.h - 16); c.restore();
        c.fillStyle = "rgba(125,255,154,.6)"; c.font = "700 16px 'Barlow Condensed', sans-serif"; c.textAlign = "center";
        c.fillText("SANCTUARY · HEALS", b.x + b.w / 2, b.y + b.h - 22);
      }
      // Sora's domain
      if (this.domain) {
        const dm = this.domain, k = Math.min(1, dm.t * 4, (dm.life - dm.t) * 3);
        c.save(); c.translate(dm.x, dm.y);
        const g = c.createRadialGradient(0, 0, 20, 0, 0, dm.r);
        g.addColorStop(0, `rgba(10,6,24,${0.55 * k})`); g.addColorStop(0.85, `rgba(40,24,90,${0.45 * k})`); g.addColorStop(1, `rgba(143,123,255,${0.5 * k})`);
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, dm.r * Math.min(1, dm.t * 3), 0, TAU); c.fill();
        c.strokeStyle = `rgba(143,123,255,${0.8 * k})`; c.lineWidth = 4;
        c.beginPath(); c.arc(0, 0, dm.r * Math.min(1, dm.t * 3), 0, TAU); c.stroke();
        c.rotate(t * 0.6);
        c.fillStyle = `rgba(20,14,40,${0.7 * k})`;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU, rr = dm.r * 0.7;
          c.beginPath(); c.ellipse(Math.cos(a) * rr, Math.sin(a) * rr, 30, 10, a, 0, TAU); c.fill();
        }
        c.restore();
      }
      // Cursed-tool crates
      for (const cr of this.crates) {
        if (!vis(cr.x - 30, cr.y - 30, 60, 60)) continue;
        const T = TOOLS[cr.kind], bob = Math.sin(t * 3 + cr.x) * 3;
        c.save(); c.translate(cr.x, cr.y + bob);
        c.shadowColor = T.color; c.shadowBlur = 18;
        c.fillStyle = "#3a2a1c"; c.fillRect(-16, -16, 32, 32);
        c.shadowBlur = 0;
        c.strokeStyle = T.color; c.lineWidth = 3; c.strokeRect(-16, -16, 32, 32);
        c.beginPath(); c.moveTo(-16, -16); c.lineTo(16, 16); c.moveTo(16, -16); c.lineTo(-16, 16); c.stroke();
        c.fillStyle = T.color; c.font = "800 11px 'Barlow Condensed', sans-serif"; c.textAlign = "center";
        c.fillText(T.name, 0, -24);
        c.restore();
      }
      // Buildings
      for (const b of this.map.buildings) if (vis(b.x, b.y - 40, b.w, b.h + 80)) this.drawBuilding(c, b, t);
      for (const pr of this.map.props) if ((pr.kind === "tree" || pr.kind === "torii") && vis(pr.x - 60, pr.y - 60, 120, 120)) this.drawProp(c, pr, t);

      // Player shadow + body
      if (p.barrierT > 0 || p.rageT > 0 || p.swiftT > 0) {
        const col = p.barrierT > 0 ? "255,210,58" : p.rageT > 0 ? "255,59,78" : "62,224,255";
        c.strokeStyle = `rgba(${col},${0.5 + 0.3 * Math.sin(t * 8)})`; c.lineWidth = 3;
        c.beginPath(); c.arc(p.x, p.y - 6, 30, 0, TAU); c.stroke();
      }
      if (this.skin === "raiko") this.drawRaiko(c, p, t);
      else if (this.skin === "sora") this.drawSora(c, p, t);
      else this.drawChoso(c, p, t);
      for (const g of this.allies) this.drawDog(c, g, t);
      for (const b of this.bolts) {
        const k = 1 - b.t / b.life;
        c.save(); c.lineJoin = "round";
        c.strokeStyle = `rgba(255,59,46,${k})`; c.lineWidth = 7 * k + 1; c.shadowColor = "#ff3b2e"; c.shadowBlur = 14;
        c.beginPath(); b.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
        c.strokeStyle = `rgba(10,10,10,${k})`; c.lineWidth = 3 * k + 0.5; c.shadowBlur = 0;
        c.beginPath(); b.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
        c.restore();
      }
      if (p.dash) {
        c.save(); c.globalAlpha = 0.5;
        c.strokeStyle = "#111"; c.lineWidth = 16; c.lineCap = "round";
        c.beginPath(); c.moveTo(p.dash.sx, p.dash.sy); c.lineTo(p.x, p.y); c.stroke();
        c.strokeStyle = "#ff3b2e"; c.lineWidth = 4;
        c.beginPath(); c.moveTo(p.dash.sx, p.dash.sy); c.lineTo(p.x, p.y); c.stroke();
        c.restore();
      }
      // Monsters
      for (const m of this.monsters) if (vis(m.x - 60, m.y - 60, 120, 120)) this.drawMonster(c, m, t);
      // Shots
      for (const s of this.projectiles) {
        c.save(); c.translate(s.x, s.y); c.rotate(s.a);
        c.fillStyle = s.color || "#e0142c"; c.shadowColor = s.glow || "#ff2e3f"; c.shadowBlur = 8;
        if (s.shape === "fist") {
          c.strokeStyle = s.color; c.lineWidth = 4;
          c.beginPath(); c.arc(0, 0, 11, -1.1, 1.1); c.stroke();
          c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill();
        } else {
          c.beginPath(); c.moveTo(10, 0); c.lineTo(-6, -4); c.lineTo(-3, 0); c.lineTo(-6, 4); c.closePath(); c.fill();
        }
        c.restore();
      }
      for (const s of this.enemyShots) {
        c.fillStyle = "#4b1fa0"; c.shadowColor = "#a066ff"; c.shadowBlur = 12;
        c.beginPath(); c.arc(s.x, s.y, 7, 0, TAU); c.fill();
        c.fillStyle = "#d8b9ff"; c.beginPath(); c.arc(s.x - 2, s.y - 2, 2.5, 0, TAU); c.fill();
        c.shadowBlur = 0;
      }
      // Taiga: Crimson Whirlpools
      for (const v of this.vortices) {
        const k = v.t / v.life;
        const fade = Math.min(1, v.t * 5, (v.life - v.t) * 4 + 0.3);
        c.save();
        c.translate(v.x, v.y);
        const g = c.createRadialGradient(0, 0, 4, 0, 0, v.r);
        g.addColorStop(0, `rgba(40,0,6,${0.85 * fade})`);
        g.addColorStop(0.6, `rgba(150,8,24,${0.45 * fade})`);
        g.addColorStop(1, "rgba(150,8,24,0)");
        c.fillStyle = g;
        c.beginPath(); c.arc(0, 0, v.r, 0, TAU); c.fill();
        c.rotate(-t * (5 + k * 6));
        c.lineCap = "round";
        for (let arm = 0; arm < 4; arm++) {
          c.strokeStyle = arm % 2 ? `rgba(255,207,90,${0.7 * fade})` : `rgba(255,59,78,${0.85 * fade})`;
          c.lineWidth = arm % 2 ? 3 : 6;
          c.beginPath();
          for (let j = 0; j <= 24; j++) {
            const q = j / 24, rr = v.r * (0.08 + q * 0.9), aa = (arm * TAU) / 4 + q * 3.4;
            c.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
          }
          c.stroke();
        }
        c.restore();
      }
      // Taiga: Blood River waves
      for (const rv of this.rivers) {
        const ca = Math.cos(rv.a), sa = Math.sin(rv.a);
        const fx = rv.x + ca * rv.d, fy = rv.y + sa * rv.d;
        const fade = Math.min(1, (rv.max - rv.d) / 200 + 0.2);
        c.save();
        c.translate(fx, fy);
        c.rotate(rv.a);
        c.shadowColor = "#ff2e3f"; c.shadowBlur = 22;
        const g = c.createLinearGradient(-120, 0, 24, 0);
        g.addColorStop(0, "rgba(120,6,20,0)");
        g.addColorStop(0.7, `rgba(170,10,28,${0.75 * fade})`);
        g.addColorStop(1, `rgba(255,90,102,${0.95 * fade})`);
        c.fillStyle = g;
        const hw = rv.w / 2;
        c.beginPath();
        c.moveTo(-120, -hw * 0.9);
        c.quadraticCurveTo(10, -hw, 24, 0);
        c.quadraticCurveTo(10, hw, -120, hw * 0.9);
        c.closePath(); c.fill();
        c.shadowBlur = 0;
        // Foam crest
        c.strokeStyle = `rgba(255,214,140,${0.8 * fade})`; c.lineWidth = 3;
        c.beginPath();
        for (let j = 0; j <= 16; j++) {
          const q = j / 16 * 2 - 1;
          c.lineTo(18 - Math.abs(q) ** 2 * 26 + Math.sin(t * 20 + j) * 3, q * hw * 0.95);
        }
        c.stroke();
        c.restore();
      }
      // Supernova orbs
      for (const o of this.orbs) {
        c.fillStyle = "#c4101e"; c.shadowColor = "#ff2e3f"; c.shadowBlur = 16;
        c.beginPath(); c.arc(o.x, o.y, 11, 0, TAU); c.fill();
        c.fillStyle = "#ff9a9a"; c.beginPath(); c.arc(o.x - 3, o.y - 3, 3.5, 0, TAU); c.fill();
        c.shadowBlur = 0;
      }
      // Piercing Blood beams
      for (const bm of this.beams) {
        const k = 1 - bm.t / bm.life;
        c.save();
        c.lineCap = "round";
        c.shadowColor = "#ff2e3f"; c.shadowBlur = 25;
        c.strokeStyle = `rgba(180,10,25,${k})`; c.lineWidth = 30 * k + 4;
        c.beginPath(); c.moveTo(bm.x, bm.y); c.lineTo(bm.ex, bm.ey); c.stroke();
        c.strokeStyle = `rgba(255,190,190,${k})`; c.lineWidth = 6 * k + 1;
        c.beginPath(); c.moveTo(bm.x, bm.y); c.lineTo(bm.ex, bm.ey); c.stroke();
        c.restore();
      }
      // Charge indicator
      if (p.charge > 0) {
        const a = this.aimAngle();
        c.save();
        c.strokeStyle = "rgba(255,46,63,.45)"; c.setLineDash([12, 10]); c.lineWidth = 3;
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + Math.cos(a) * 950, p.y + Math.sin(a) * 950); c.stroke();
        c.restore();
        c.fillStyle = "#ff2e3f"; c.shadowColor = "#ff2e3f"; c.shadowBlur = 20;
        c.beginPath(); c.arc(p.x + Math.cos(a) * 24, p.y + Math.sin(a) * 24, 6 + (0.28 - p.charge) * 30, 0, TAU); c.fill();
        c.shadowBlur = 0;
      }
      // Particles
      for (const q of this.particles) {
        const k = 1 - q.t / q.life;
        if (q.ring) {
          c.strokeStyle = `rgba(${q.color || "255,60,70"},${k})`; c.lineWidth = 6 * k;
          c.beginPath(); c.arc(q.x, q.y, q.r * (1.1 - k * 0.6), 0, TAU); c.stroke();
          continue;
        }
        c.globalAlpha = k; c.fillStyle = q.color;
        c.fillRect(q.x - q.size / 2, q.y - q.size / 2, q.size, q.size);
      }
      c.globalAlpha = 1;
      // Damage numbers
      c.textAlign = "center";
      c.font = "700 15px 'Barlow Condensed', sans-serif";
      for (const tx of this.texts) {
        c.globalAlpha = 1 - tx.t / 0.9;
        c.fillStyle = "#000"; c.fillText(tx.s, tx.x + 1, tx.y + 1);
        c.fillStyle = tx.color; c.fillText(tx.s, tx.x, tx.y);
      }
      c.globalAlpha = 1;
      // The veil (帳) at the map edge
      c.strokeStyle = "rgba(120,60,220,.55)";
      c.lineWidth = 18;
      c.strokeRect(-9, -9, MAP + 18, MAP + 18);
      c.restore();

      // Night lighting: dark vignette with a warm glow around Choso
      const px = (p.x - this.cam.x) * z + this.w / 2, py = (p.y - this.cam.y) * z + this.h / 2;
      const g = c.createRadialGradient(px, py, 80 * z, px, py, Math.max(this.w, this.h) * 0.75);
      g.addColorStop(0, "rgba(10,4,20,0)");
      g.addColorStop(1, "rgba(10,4,20,.72)");
      c.fillStyle = g;
      c.fillRect(0, 0, this.w, this.h);
      if (p.hurtT > 0) {
        c.fillStyle = `rgba(200,0,20,${p.hurtT * 0.6})`;
        c.fillRect(0, 0, this.w, this.h);
      }
      // Falling ash
      if (!this.reduced) {
        c.fillStyle = "rgba(220,200,255,.35)";
        for (const a of this.ash) {
          a.y += (a.v / this.h) * 0.016; a.x += Math.sin(t + a.v) * 0.0003;
          if (a.y > 1) { a.y = 0; a.x = Math.random(); }
          c.fillRect(a.x * this.w, a.y * this.h, a.s * 2, a.s * 2);
        }
      }
      this.drawMinimap(c);
      this.drawBanner(c);
      this.drawJoystick(c);
    }

    drawGround(c, vis, t) {
      // Asphalt
      c.fillStyle = "#1a1722";
      c.fillRect(0, 0, MAP, MAP);
      // Road markings
      c.strokeStyle = "rgba(240,220,160,.22)";
      c.lineWidth = 4;
      c.setLineDash([34, 30]);
      for (let i = 0; i <= GRID; i++) {
        const m = i * CELL + ROAD / 2;
        c.beginPath(); c.moveTo(m, 0); c.lineTo(m, MAP); c.stroke();
        c.beginPath(); c.moveTo(0, m); c.lineTo(MAP, m); c.stroke();
      }
      c.setLineDash([]);
      for (const b of this.map.blocks) {
        if (!vis(b.x - 40, b.y - 40, b.w + 80, b.h + 80)) continue;
        // Sidewalk
        c.fillStyle = "#2b2733";
        c.fillRect(b.x, b.y, b.w, b.h);
        c.strokeStyle = "#3a3445"; c.lineWidth = 3;
        c.strokeRect(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3);
        if (b.type === "park" || b.type === "shrine") {
          c.fillStyle = b.type === "shrine" ? "#1f2a22" : "#1c2b22";
          c.fillRect(b.x + 14, b.y + 14, b.w - 28, b.h - 28);
          if (b.type === "shrine") {
            c.fillStyle = "#3a3330";
            c.fillRect(b.x + b.w / 2 - 22, b.y + 170, 44, b.h - 184);
          }
        } else if (b.type === "ruins") {
          c.fillStyle = "#24212a";
          c.fillRect(b.x + 14, b.y + 14, b.w - 28, b.h - 28);
        } else if (b.type === "crossing") {
          // Shibuya scramble: plaza with a cursed seal in the middle
          c.fillStyle = "#211d29";
          c.fillRect(b.x + 10, b.y + 10, b.w - 20, b.h - 20);
          c.save();
          c.translate(b.x + b.w / 2, b.y + b.h / 2);
          c.rotate(t * 0.15);
          c.strokeStyle = "rgba(170,90,255,.35)"; c.lineWidth = 4;
          c.beginPath(); c.arc(0, 0, 150, 0, TAU); c.stroke();
          c.beginPath(); c.arc(0, 0, 110, 0, TAU); c.stroke();
          c.beginPath();
          for (let i = 0; i <= 5; i++) {
            const a = (i * 2 * TAU) / 5 - Math.PI / 2;
            c.lineTo(Math.cos(a) * 110, Math.sin(a) * 110);
          }
          c.stroke();
          c.restore();
          c.fillStyle = "rgba(200,150,255,.55)";
          c.font = "700 46px serif"; c.textAlign = "center"; c.textBaseline = "middle";
          c.fillText("渋谷", b.x + b.w / 2, b.y + b.h / 2);
          c.textBaseline = "alphabetic";
          // Zebra crossings around the plaza
          c.fillStyle = "rgba(235,235,240,.5)";
          for (let i = 0; i < 9; i++) {
            const o = 40 + i * 44;
            c.fillRect(b.x + o, b.y - ROAD + 20, 24, ROAD - 40);
            c.fillRect(b.x + o, b.y + b.h + 20, 24, ROAD - 40);
            c.fillRect(b.x - ROAD + 20, b.y + o, ROAD - 40, 24);
            c.fillRect(b.x + b.w + 20, b.y + o, ROAD - 40, 24);
          }
          // Diagonal scramble stripes
          c.save();
          c.strokeStyle = "rgba(235,235,240,.25)"; c.lineWidth = 16; c.setLineDash([14, 18]);
          c.beginPath(); c.moveTo(b.x - ROAD / 2, b.y - ROAD / 2); c.lineTo(b.x + b.w + ROAD / 2, b.y + b.h + ROAD / 2);
          c.moveTo(b.x + b.w + ROAD / 2, b.y - ROAD / 2); c.lineTo(b.x - ROAD / 2, b.y + b.h + ROAD / 2); c.stroke();
          c.restore();
        }
      }
    }

    drawBuilding(c, b, t) {
      const h = b.height;
      // Drop shadow
      c.fillStyle = "rgba(0,0,0,.4)";
      c.fillRect(b.x + 10, b.y + 12, b.w, b.h);
      // South facade (pseudo height)
      c.fillStyle = shade(b.roof, -18);
      c.fillRect(b.x, b.y + b.h - 4, b.w, h);
      c.fillStyle = "rgba(255,217,138,.55)";
      for (let wx = b.x + 10; wx < b.x + b.w - 12; wx += 22) c.fillRect(wx, b.y + b.h + 3, 10, Math.max(4, h - 12));
      // Roof
      c.fillStyle = b.roof;
      c.fillRect(b.x, b.y - h * 0.2, b.w, b.h);
      c.strokeStyle = b.trim; c.lineWidth = 2.5;
      c.globalAlpha = 0.7;
      c.strokeRect(b.x + 3, b.y - h * 0.2 + 3, b.w - 6, b.h - 6);
      c.globalAlpha = 1;
      if (b.shrine) {
        c.fillStyle = "#5a1d22";
        c.beginPath(); c.moveTo(b.x - 14, b.y + b.h * 0.4); c.lineTo(b.x + b.w / 2, b.y - 20); c.lineTo(b.x + b.w + 14, b.y + b.h * 0.4); c.closePath(); c.fill();
        c.fillStyle = "#d23b3b"; c.fillRect(b.x - 14, b.y + b.h * 0.4, b.w + 28, 6);
      }
      // Roof details
      if (b.vents) {
        c.fillStyle = shade(b.roof, 14);
        c.fillRect(b.x + b.w * 0.18, b.y + b.h * 0.2, 26, 18);
        c.fillRect(b.x + b.w * 0.62, b.y + b.h * 0.55, 34, 22);
      }
      for (const [lx, ly, col] of b.lights) {
        c.fillStyle = col;
        c.globalAlpha = 0.35 + 0.25 * Math.sin(t * 2 + lx * 20);
        c.fillRect(b.x + 12 + lx * (b.w - 30), b.y + 8 + ly * (b.h - 30), 8, 5);
      }
      c.globalAlpha = 1;
      // Neon sign
      if (b.sign) {
        const flick = Math.sin(t * 13 + b.x) > -0.92 ? 1 : 0.3;
        const fs = Math.min(40, b.w / Math.max(2, b.sign.length) * 0.8, b.h * 0.4);
        c.font = `800 ${fs}px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif`;
        c.textAlign = "center"; c.textBaseline = "middle";
        c.shadowColor = b.trim; c.shadowBlur = 18 * flick;
        c.fillStyle = b.trim; c.globalAlpha = 0.55 + 0.4 * flick;
        c.fillText(b.sign, b.x + b.w / 2, b.y + b.h / 2 - h * 0.2);
        c.shadowBlur = 0; c.globalAlpha = 1; c.textBaseline = "alphabetic";
      }
    }

    drawProp(c, pr, t) {
      if (pr.kind === "tree") {
        const r = 22 + pr.s * 14;
        c.fillStyle = "rgba(0,0,0,.35)";
        c.beginPath(); c.arc(pr.x + 8, pr.y + 10, r, 0, TAU); c.fill();
        c.fillStyle = pr.sakura ? "#a24d74" : "#1f3d2c";
        c.beginPath(); c.arc(pr.x, pr.y, r, 0, TAU); c.fill();
        c.fillStyle = pr.sakura ? "#d77aa3" : "#2c5a3e";
        c.beginPath(); c.arc(pr.x - r * 0.25, pr.y - r * 0.25, r * 0.6, 0, TAU); c.fill();
      } else if (pr.kind === "torii") {
        c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(pr.x - 60, pr.y + 6, 124, 14);
        c.fillStyle = "#c62f2f";
        c.fillRect(pr.x - 66, pr.y - 12, 132, 12);
        c.fillRect(pr.x - 56, pr.y + 4, 112, 8);
        c.fillStyle = "#1b1214"; c.fillRect(pr.x - 72, pr.y - 16, 144, 6);
        c.fillStyle = "#a82424";
        c.beginPath(); c.arc(pr.x - 44, pr.y + 8, 8, 0, TAU); c.arc(pr.x + 44, pr.y + 8, 8, 0, TAU); c.fill();
      } else if (pr.kind === "lamp") {
        const g = c.createRadialGradient(pr.x, pr.y, 0, pr.x, pr.y, 90);
        g.addColorStop(0, "rgba(255,210,140,.22)"); g.addColorStop(1, "rgba(255,210,140,0)");
        c.fillStyle = g; c.beginPath(); c.arc(pr.x, pr.y, 90, 0, TAU); c.fill();
        c.fillStyle = "#ffe2a8"; c.beginPath(); c.arc(pr.x, pr.y, 4, 0, TAU); c.fill();
      } else if (pr.kind === "rubble") {
        c.fillStyle = "#3a3540";
        for (let i = 0; i < 5; i++) {
          const a = i * 1.3 + pr.s * 6, d = 10 + i * 6;
          c.fillRect(pr.x + Math.cos(a) * d - 8, pr.y + Math.sin(a) * d - 6, 16 - i, 12 - i);
        }
        c.fillStyle = "#4a4452"; c.fillRect(pr.x - 14, pr.y - 10, 28, 18);
      } else if (pr.kind === "car") {
        c.save(); c.translate(pr.x, pr.y); c.rotate(pr.a);
        c.fillStyle = "rgba(0,0,0,.4)"; c.fillRect(-30, -12, 66, 30);
        c.fillStyle = shade(pr.col, -30); c.fillRect(-34, -16, 68, 32);
        c.fillStyle = pr.col; c.fillRect(-30, -14, 60, 28);
        c.fillStyle = "rgba(150,200,230,.35)"; c.fillRect(-14, -12, 10, 24); c.fillRect(10, -12, 8, 24);
        c.fillStyle = "rgba(20,10,20,.55)"; c.beginPath(); c.arc(-4 + pr.s * 20, -2, 8, 0, TAU); c.fill();
        if (pr.s > 0.6) { c.fillStyle = `rgba(255,140,60,${0.4 + 0.3 * Math.sin(t * 9 + pr.x)})`; c.beginPath(); c.arc(22, 0, 5, 0, TAU); c.fill(); }
        c.restore();
      } else if (pr.kind === "puddle") {
        c.save(); c.globalAlpha = 0.28 + 0.08 * Math.sin(t * 1.5 + pr.x);
        c.fillStyle = pr.col; c.beginPath(); c.ellipse(pr.x, pr.y, 34 + pr.s * 26, 12 + pr.s * 8, pr.s * 3, 0, TAU); c.fill();
        c.restore();
      } else if (pr.kind === "crater") {
        c.fillStyle = "#120e18";
        c.beginPath(); c.ellipse(pr.x, pr.y, 110, 80, pr.s, 0, TAU); c.fill();
        c.strokeStyle = `rgba(150,70,255,${0.25 + 0.15 * Math.sin(t * 2)})`; c.lineWidth = 5;
        c.beginPath(); c.ellipse(pr.x, pr.y, 92, 64, pr.s, 0, TAU); c.stroke();
      }
    }

    drawChoso(c, p, t) {
      const [robe, sash, arms, collar, hair, ties, eyes, accent] = SKINS[this.skin].colors;
      const isTaiga = this.skin === "taiga";
      const moving = (p.walk || 0) % 100;
      const bob = Math.sin(moving) * 1.6;
      c.save();
      c.translate(p.x, p.y);
      // Shadow
      c.fillStyle = "rgba(0,0,0,.45)";
      c.beginPath(); c.ellipse(0, 14, 18, 7, 0, 0, TAU); c.fill();
      // Orbiting blood orbs (shows Supernova is ready)
      if (this.skills.nova.t <= 0) {
        for (let i = 0; i < 3; i++) {
          const a = t * 2.2 + (i * TAU) / 3;
          c.fillStyle = isTaiga ? (i % 2 ? "#ffcf5a" : "#c4101e") : "#c4101e";
          c.beginPath(); c.arc(Math.cos(a) * 28, Math.sin(a) * 14 - 6, 4.5, 0, TAU); c.fill();
        }
      }
      const facingRight = Math.cos(p.face) >= 0;
      const facingUp = Math.sin(p.face) < -0.5;
      c.scale(facingRight ? 1 : -1, 1);
      c.translate(0, bob);
      if (p.hurtT > 0) c.globalAlpha = 0.6;
      // Taiga: long flowing crimson scarf behind him
      if (isTaiga) {
        const sw = Math.sin(t * 6 + moving) * 3;
        c.fillStyle = "#b3121c";
        c.beginPath(); c.moveTo(-6, -6); c.quadraticCurveTo(-18, 4 + sw, -24, 16 + sw); c.lineTo(-18, 18 + sw); c.quadraticCurveTo(-12, 6, -2, -4); c.closePath(); c.fill();
      }
      // Robe / body
      c.fillStyle = robe;
      c.beginPath(); c.moveTo(-12, -6); c.lineTo(12, -6); c.lineTo(15, 14); c.lineTo(-15, 14); c.closePath(); c.fill();
      if (isTaiga) {
        // Gold river pattern on the coat
        c.strokeStyle = "rgba(212,162,74,.85)"; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(-12, 1); c.quadraticCurveTo(-5, -2, 0, 2); c.quadraticCurveTo(6, 6, 13, 2); c.stroke();
      }
      c.fillStyle = sash; c.fillRect(-14, 6, 28, 4);
      if (!facingUp) {
        c.fillStyle = collar;
        c.beginPath(); c.moveTo(-6, -6); c.lineTo(0, 4); c.lineTo(6, -6); c.closePath(); c.fill();
      }
      // Arms
      c.fillStyle = arms;
      c.fillRect(-17, -4, 5, 13); c.fillRect(12, -4, 5, 13);
      // Head
      c.fillStyle = "#f0d1b9";
      c.beginPath(); c.arc(0, -16, 12, 0, TAU); c.fill();
      // Hair: black with two tied tufts
      c.fillStyle = hair;
      c.beginPath(); c.arc(0, -19, 12.5, Math.PI * 1.02, Math.PI * 1.98); c.fill();
      if (facingUp) { c.beginPath(); c.arc(0, -16, 12.2, 0, TAU); c.fill(); }
      c.beginPath(); c.ellipse(-11, -30, 3.5, 6, -0.6, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(11, -30, 3.5, 6, 0.6, 0, TAU); c.fill();
      c.fillStyle = ties;
      c.fillRect(-10, -27, 3, 2.5); c.fillRect(7, -27, 3, 2.5);
      if (!facingUp) {
        // Spiky fringe
        c.fillStyle = hair;
        c.beginPath(); c.moveTo(-12, -19); c.lineTo(-7, -14); c.lineTo(-4, -20); c.lineTo(0, -14); c.lineTo(4, -20); c.lineTo(8, -14); c.lineTo(12, -19); c.lineTo(12, -22); c.lineTo(-12, -22); c.fill();
        // Blood marking across the nose
        c.fillStyle = "#3a2430"; c.fillRect(-9, -12, 20, 2.2);
        // Tired eyes, looking toward the facing side
        c.fillStyle = eyes;
        if (isTaiga) { c.shadowColor = accent; c.shadowBlur = 6; }
        c.fillRect(-3, -15.5, 4, 1.8); c.fillRect(5, -15.5, 4, 1.8);
        c.shadowBlur = 0;
      }
      c.restore();
      // Level ring
      c.strokeStyle = isTaiga ? "rgba(255,207,90,.6)" : "rgba(255,46,63,.5)"; c.lineWidth = 2;
      c.beginPath(); c.ellipse(p.x, p.y + 14, 22, 9, 0, 0, TAU); c.stroke();
    }

    /** Raiko: spiky golden hair, navy uniform, red hand wraps. */
    drawRaiko(c, p, t) {
      const bob = Math.sin((p.walk || 0) % 100) * 1.6;
      c.save(); c.translate(p.x, p.y);
      c.fillStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.ellipse(0, 14, 18, 7, 0, 0, TAU); c.fill();
      if (this.skills.pierce.t <= 0 && !this.reduced) {
        c.strokeStyle = `rgba(255,59,46,${0.4 + 0.4 * Math.sin(t * 20)})`; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-18, -20); c.lineTo(-12, -10); c.lineTo(-20, -2); c.moveTo(18, -24); c.lineTo(13, -12); c.lineTo(20, -6); c.stroke();
      }
      const right = Math.cos(p.face) >= 0, up = Math.sin(p.face) < -0.5;
      c.scale(right ? 1 : -1, 1); c.translate(0, bob);
      if (p.hurtT > 0) c.globalAlpha = 0.6;
      c.fillStyle = "#1d2438"; c.beginPath(); c.moveTo(-13, -6); c.lineTo(13, -6); c.lineTo(14, 14); c.lineTo(-14, 14); c.closePath(); c.fill();
      c.fillStyle = "#ffd23a"; c.fillRect(-1.5, -4, 3, 3); c.fillRect(-1.5, 2, 3, 3);
      c.fillStyle = "#d9483b"; c.fillRect(-12, -7, 24, 4);
      c.fillStyle = "#1d2438"; c.fillRect(-18, -4, 6, 12); c.fillRect(12, -4, 6, 12);
      c.fillStyle = "#d9483b"; c.fillRect(-19, 6, 8, 6); c.fillRect(11, 6, 8, 6);
      c.fillStyle = "#e8b48f"; c.beginPath(); c.arc(0, -17, 11.5, 0, TAU); c.fill();
      c.fillStyle = "#f2b632";
      c.beginPath(); c.moveTo(-13, -16);
      for (let i = 0; i <= 6; i++) c.lineTo(-13 + i * 4.3, i % 2 ? -36 : -26);
      c.lineTo(13, -16); c.lineTo(11, -22); c.lineTo(-11, -22); c.closePath(); c.fill();
      if (up) { c.beginPath(); c.arc(0, -17, 11.8, 0, TAU); c.fill(); }
      else {
        c.fillStyle = "#2a1a22"; c.fillRect(-4, -18, 4, 2.4); c.fillRect(5, -18, 4, 2.4);
        c.fillStyle = "#b5523e"; c.fillRect(-3, -10, 8, 1.6);
        c.fillStyle = "#8a3a2a"; c.fillRect(-9, -13, 4, 1.4);
      }
      c.restore();
      c.strokeStyle = "rgba(255,210,58,.6)"; c.lineWidth = 2;
      c.beginPath(); c.ellipse(p.x, p.y + 14, 22, 9, 0, 0, TAU); c.stroke();
    }

    /** Sora: long black hair in a ponytail, white uniform, shadow at her feet. */
    drawSora(c, p, t) {
      const bob = Math.sin((p.walk || 0) % 100) * 1.6;
      c.save(); c.translate(p.x, p.y);
      c.fillStyle = "rgba(20,14,40,.7)"; c.beginPath(); c.ellipse(0, 14, 24 + Math.sin(t * 3) * 2, 9, 0, 0, TAU); c.fill();
      const right = Math.cos(p.face) >= 0, up = Math.sin(p.face) < -0.5;
      c.scale(right ? 1 : -1, 1); c.translate(0, bob);
      if (p.hurtT > 0) c.globalAlpha = 0.6;
      const sway = Math.sin(t * 4 + (p.walk || 0)) * 2;
      c.fillStyle = "#14111c";
      c.beginPath(); c.moveTo(-8, -24); c.quadraticCurveTo(-22, -10 + sway, -18, 6 + sway); c.lineTo(-12, 4); c.quadraticCurveTo(-12, -10, -2, -20); c.closePath(); c.fill();
      c.fillStyle = "#ece9f4"; c.beginPath(); c.moveTo(-12, -6); c.lineTo(12, -6); c.lineTo(16, 15); c.lineTo(-16, 15); c.closePath(); c.fill();
      c.fillStyle = "#3a2f6b"; c.fillRect(-14, 5, 28, 3.5);
      c.fillStyle = "#1c1730"; c.beginPath(); c.moveTo(-5, -6); c.lineTo(0, 2); c.lineTo(5, -6); c.closePath(); c.fill();
      c.fillStyle = "#d8d3e6"; c.fillRect(-17, -4, 5, 13); c.fillRect(12, -4, 5, 13);
      c.fillStyle = "#f1d6c4"; c.beginPath(); c.arc(0, -17, 11.5, 0, TAU); c.fill();
      c.fillStyle = "#14111c";
      c.beginPath(); c.arc(0, -19, 12.3, Math.PI * 1.0, Math.PI * 2.0); c.fill();
      c.fillRect(-12.3, -20, 4, 14);
      if (up) { c.beginPath(); c.arc(0, -17, 12, 0, TAU); c.fill(); }
      else {
        c.beginPath(); c.moveTo(-12, -19); c.lineTo(-4, -13); c.lineTo(2, -20); c.lineTo(8, -14); c.lineTo(12, -19); c.lineTo(12, -22); c.lineTo(-12, -22); c.fill();
        c.fillStyle = "#3c6bff"; c.shadowColor = "#8f7bff"; c.shadowBlur = 6;
        c.fillRect(-3, -16, 3.5, 2.6); c.fillRect(5, -16, 3.5, 2.6); c.shadowBlur = 0;
      }
      c.fillStyle = "#8f7bff"; c.fillRect(-11, -26, 4, 3);
      c.restore();
      c.strokeStyle = "rgba(143,123,255,.6)"; c.lineWidth = 2;
      c.beginPath(); c.ellipse(p.x, p.y + 14, 22, 9, 0, 0, TAU); c.stroke();
    }

    /** One of Sora's shikigami wolves. */
    drawDog(c, g, t) {
      const fade = Math.min(1, g.t * 4, (g.life - g.t) * 2);
      c.save(); c.globalAlpha = fade; c.translate(g.x, g.y);
      c.fillStyle = "rgba(0,0,0,.4)"; c.beginPath(); c.ellipse(0, 10, 16, 5, 0, 0, TAU); c.fill();
      const right = Math.cos(g.face) >= 0;
      c.scale(right ? 1 : -1, 1);
      const leg = Math.sin(g.walk) * 3;
      const body = g.white ? "#e9e6f2" : "#1d1930", dark = g.white ? "#b9b4cc" : "#0d0b16";
      c.fillStyle = dark; c.fillRect(-10, 2, 4, 8 + leg); c.fillRect(6, 2, 4, 8 - leg);
      c.fillStyle = body; c.beginPath(); c.ellipse(0, 0, 15, 8, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(-14, -2); c.lineTo(-24, -8 + Math.sin(t * 10) * 2); c.lineTo(-14, 2); c.fill();
      c.beginPath(); c.arc(13, -6, 7, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(9, -11); c.lineTo(11, -19); c.lineTo(14, -12); c.fill();
      c.beginPath(); c.moveTo(14, -12); c.lineTo(17, -19); c.lineTo(18, -10); c.fill();
      c.fillRect(16, -6, 8, 4);
      c.fillStyle = "#8f7bff"; c.shadowColor = "#8f7bff"; c.shadowBlur = 6;
      c.fillRect(14, -8, 2.5, 2); c.shadowBlur = 0;
      c.fillStyle = g.white ? "#8f7bff" : "#e9e6f2";
      c.font = "700 8px serif"; c.textAlign = "center"; c.fillText("玉", 0, 3);
      c.restore();
    }

    drawMonster(c, m, t) {
      const inWall = this.solidAt(m.x, m.y);
      c.save();
      c.translate(m.x, m.y);
      if (inWall) c.globalAlpha = 0.65;
      c.fillStyle = "rgba(0,0,0,.4)";
      c.beginPath(); c.ellipse(0, m.r * 0.8, m.r, m.r * 0.35, 0, 0, TAU); c.fill();
      const fl = m.flash > 0;
      const wob = Math.sin(m.wob) * 0.08;
      const lookA = Math.atan2(this.player.y - m.y, this.player.x - m.x);
      const lx = Math.cos(lookA), ly = Math.sin(lookA);
      if (m.type === "blob") {
        c.scale(1 + wob, 1 - wob);
        c.fillStyle = fl ? "#fff" : "#3b2363";
        c.beginPath(); c.arc(0, 0, m.r, 0, TAU); c.fill();
        c.fillStyle = fl ? "#fff" : "#55348a";
        c.beginPath(); c.arc(-m.r * 0.3, -m.r * 0.35, m.r * 0.45, 0, TAU); c.fill();
        c.fillStyle = "#f4efe0"; c.beginPath(); c.arc(lx * 3, ly * 3 - 2, 7, 0, TAU); c.fill();
        c.fillStyle = "#c01d2e"; c.beginPath(); c.arc(lx * 5, ly * 5 - 2, 3, 0, TAU); c.fill();
        c.strokeStyle = "#160c26"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-7, 8); for (let i = 0; i < 5; i++) c.lineTo(-7 + i * 3.5, 8 + (i % 2 ? 3 : 0)); c.stroke();
      } else if (m.type === "eye") {
        c.strokeStyle = fl ? "#fff" : "#5b2a4a"; c.lineWidth = 3;
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + Math.sin(m.wob + i) * 0.4;
          c.beginPath(); c.moveTo(0, 0);
          c.quadraticCurveTo(Math.cos(a + 0.4) * 18, Math.sin(a + 0.4) * 18, Math.cos(a) * 24, Math.sin(a) * 24);
          c.stroke();
        }
        c.fillStyle = fl ? "#fff" : "#efe6da";
        c.beginPath(); c.arc(0, 0, m.r, 0, TAU); c.fill();
        c.fillStyle = "#b0182a"; c.beginPath(); c.arc(lx * 4, ly * 4, 7, 0, TAU); c.fill();
        c.fillStyle = "#14070c"; c.beginPath(); c.arc(lx * 5, ly * 5, 3.5, 0, TAU); c.fill();
        c.strokeStyle = "rgba(176,24,42,.5)"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(-10, 4); c.lineTo(-4, 2); c.moveTo(9, -5); c.lineTo(4, -2); c.stroke();
      } else if (m.type === "brute") {
        c.scale(1 + wob * 0.5, 1 - wob * 0.5);
        c.fillStyle = fl ? "#fff" : "#3c4038";
        c.beginPath();
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU, rr = m.r * (0.85 + 0.15 * Math.sin(i * 2.1 + m.seed));
          c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        c.closePath(); c.fill();
        c.fillStyle = fl ? "#fff" : "#575d4e";
        c.beginPath(); c.arc(-8, -10, 12, 0, TAU); c.fill();
        // Mouths
        c.fillStyle = "#1a0a0e";
        c.beginPath(); c.ellipse(0, 8, 13, 6, 0, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(-14, -4, 5, 3, -0.4, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(14, -6, 5, 3, 0.4, 0, TAU); c.fill();
        c.fillStyle = "#e8dfcc";
        for (let i = 0; i < 6; i++) c.fillRect(-11 + i * 4, 4, 2.5, 3);
        c.fillStyle = "#ffcf5a";
        c.beginPath(); c.arc(-6, -6, 2.5, 0, TAU); c.arc(6, -8, 2.5, 0, TAU); c.fill();
      } else if (m.type === "spitter") {
        c.fillStyle = fl ? "#fff" : "#26354a";
        c.beginPath(); c.ellipse(0, 0, m.r * 0.8, m.r * 1.15, 0, 0, TAU); c.fill();
        c.fillStyle = fl ? "#fff" : "#3a5470";
        c.beginPath(); c.ellipse(-4, -6, 5, 8, 0, 0, TAU); c.fill();
        const glow = m.shotT < 0.5 ? 1 - m.shotT * 2 : 0;
        c.fillStyle = `rgb(${90 + glow * 120},${40 + glow * 40},${200})`;
        c.shadowColor = "#a066ff"; c.shadowBlur = 10 + glow * 15;
        c.beginPath(); c.arc(lx * 6, ly * 6 + 4, 6 + glow * 3, 0, TAU); c.fill();
        c.shadowBlur = 0;
        c.fillStyle = "#e8e2ff";
        c.beginPath(); c.arc(-4, -9, 2.2, 0, TAU); c.arc(4, -9, 2.2, 0, TAU); c.arc(0, -14, 2, 0, TAU); c.fill();
      } else if (m.type === "charger") {
        const a = m.chA ?? lookA;
        if (m.ch === "aim") {
          c.save(); c.strokeStyle = "rgba(255,80,60,.55)"; c.lineWidth = 3; c.setLineDash([10, 8]);
          c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 340, Math.sin(a) * 340); c.stroke(); c.restore();
        }
        c.rotate(a);
        c.fillStyle = fl ? "#fff" : m.ch === "dash" ? "#7a1f2a" : "#4a1f2e";
        c.beginPath(); c.moveTo(m.r + 6, 0); c.lineTo(-m.r, -m.r * 0.8); c.lineTo(-m.r * 0.6, 0); c.lineTo(-m.r, m.r * 0.8); c.closePath(); c.fill();
        c.fillStyle = "#e8dfcc";
        c.beginPath(); c.moveTo(m.r * 0.4, -6); c.lineTo(m.r + 12, -14); c.lineTo(m.r * 0.7, -2); c.fill();
        c.beginPath(); c.moveTo(m.r * 0.4, 6); c.lineTo(m.r + 12, 14); c.lineTo(m.r * 0.7, 2); c.fill();
        c.fillStyle = "#ffcf5a"; c.beginPath(); c.arc(4, -5, 2.5, 0, TAU); c.arc(4, 5, 2.5, 0, TAU); c.fill();
      } else if (m.type === "boss") {
        c.shadowColor = "#7c3aff"; c.shadowBlur = 30;
        c.fillStyle = fl ? "#fff" : "#1d1030";
        c.beginPath();
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU, rr = m.r * (i % 2 ? 0.82 : 1) + Math.sin(t * 3 + i) * 3;
          c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        c.closePath(); c.fill();
        c.shadowBlur = 0;
        c.strokeStyle = `rgba(160,90,255,${0.5 + 0.3 * Math.sin(t * 4)})`; c.lineWidth = 3;
        c.beginPath(); c.arc(0, 0, m.r + 10, 0, TAU); c.stroke();
        // Crown of eyes
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU - Math.PI / 2;
          const ex = Math.cos(a) * m.r * 0.55, ey = Math.sin(a) * m.r * 0.55;
          c.fillStyle = "#f2e9dc"; c.beginPath(); c.arc(ex, ey, 6, 0, TAU); c.fill();
          c.fillStyle = "#c01d2e"; c.beginPath(); c.arc(ex + lx * 2, ey + ly * 2, 3, 0, TAU); c.fill();
        }
        c.fillStyle = "#f2e9dc"; c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill();
        c.fillStyle = "#8a0f1d"; c.beginPath(); c.arc(lx * 4, ly * 4, 7, 0, TAU); c.fill();
        c.fillStyle = "#000"; c.beginPath(); c.arc(lx * 5, ly * 5, 3, 0, TAU); c.fill();
      }
      c.restore();
      if (m.stun > 0) {
        c.fillStyle = "#ffd23a";
        for (let i = 0; i < 3; i++) {
          const a = t * 5 + (i * TAU) / 3;
          c.beginPath(); c.arc(m.x + Math.cos(a) * m.r * 0.8, m.y - m.r - 6 + Math.sin(a) * 4, 3, 0, TAU); c.fill();
        }
      }
      // HP bar
      if (m.hp < m.maxHp || m.type === "boss") {
        const w = m.type === "boss" ? 90 : m.r * 2;
        c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(m.x - w / 2, m.y - m.r - 14, w, 5);
        c.fillStyle = m.type === "boss" ? "#a970ff" : "#e0142c";
        c.fillRect(m.x - w / 2, m.y - m.r - 14, (w * Math.max(0, m.hp)) / m.maxHp, 5);
      }
    }

    drawMinimap(c) {
      const size = Math.min(170, this.w * 0.3);
      const x = 14, y = this.h - size - 14;
      const s = size / MAP;
      c.save();
      c.globalAlpha = 0.9;
      c.fillStyle = "rgba(12,8,22,.85)";
      c.strokeStyle = "rgba(170,110,255,.6)"; c.lineWidth = 1.5;
      c.fillRect(x, y, size, size);
      c.strokeRect(x, y, size, size);
      for (const b of this.map.blocks) {
        c.fillStyle = b.type === "park" || b.type === "shrine" ? "#24412f" : b.type === "crossing" ? "#4a2f6e" : "#2e2a3a";
        c.fillRect(x + b.x * s, y + b.y * s, b.w * s, b.h * s);
      }
      for (const tg of this.telegraphs) {
        c.fillStyle = "#a970ff";
        c.fillRect(x + tg.x * s - 1.5, y + tg.y * s - 1.5, 3, 3);
      }
      for (const cr of this.crates) {
        c.fillStyle = TOOLS[cr.kind].color;
        c.fillRect(x + cr.x * s - 2.5, y + cr.y * s - 2.5, 5, 5);
      }
      for (const m of this.monsters) {
        c.fillStyle = m.type === "boss" ? "#ffcf5a" : "#ff3b4e";
        const r = m.type === "boss" ? 4 : 2;
        c.fillRect(x + m.x * s - r / 2, y + m.y * s - r / 2, r, r);
      }
      // View rectangle + player
      const vw = this.w / this.zoom, vh = this.h / this.zoom;
      c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1;
      c.strokeRect(x + (this.cam.x - vw / 2) * s, y + (this.cam.y - vh / 2) * s, vw * s, vh * s);
      c.fillStyle = "#fff";
      c.beginPath(); c.arc(x + this.player.x * s, y + this.player.y * s, 3.5, 0, TAU); c.fill();
      c.restore();
    }

    drawBanner(c) {
      const b = this.banner;
      if (!b) return;
      const k = b.t < 0.3 ? b.t / 0.3 : b.t > 2.3 ? (2.8 - b.t) / 0.5 : 1;
      c.save();
      c.globalAlpha = clamp(k, 0, 1);
      c.textAlign = "center";
      c.fillStyle = "rgba(10,4,20,.6)";
      c.fillRect(0, this.h * 0.24 - 46, this.w, 84);
      c.font = "800 40px 'Barlow Condensed', sans-serif";
      c.fillStyle = "#ff3b4e";
      c.shadowColor = "#ff2e3f"; c.shadowBlur = 14;
      c.fillText(b.title, this.w / 2, this.h * 0.24);
      c.shadowBlur = 0;
      c.font = "500 16px 'DM Sans', sans-serif";
      c.fillStyle = "#efe6ff";
      c.fillText(b.sub, this.w / 2, this.h * 0.24 + 26);
      c.restore();
    }

    drawJoystick(c) {
      if (!this.joy) return;
      const j = this.joy;
      const l = Math.min(50, Math.hypot(j.dx, j.dy));
      const a = Math.atan2(j.dy, j.dx);
      c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 3;
      c.beginPath(); c.arc(j.x, j.y, 50, 0, TAU); c.stroke();
      c.fillStyle = "rgba(255,46,63,.6)";
      c.beginPath(); c.arc(j.x + Math.cos(a) * l, j.y + Math.sin(a) * l, 20, 0, TAU); c.fill();
    }
  }

  function pointSegDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const l2 = dx * dx + dy * dy || 1;
    const k = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
    return Math.hypot(px - (ax + dx * k), py - (ay + dy * k));
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
    return `rgb(${r},${g},${b})`;
  }

  function loadBest() {
    try {
      const v = JSON.parse(localStorage.getItem("cw-choso-best") || "{}");
      return { wave: v.wave | 0, level: v.level | 0 };
    } catch {
      return { wave: 0, level: 0 };
    }
  }

  async function fetchRemoteBest() {
    try {
      const r = await fetch("/api/progress");
      return r.ok ? await r.json() : null;
    } catch {
      return null;
    }
  }

  let muted = false;

  // ---------- Overlay mount / unmount ----------
  let game = null;
  let overlay = null;

  function openChoso() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.className = "choso-overlay";
    overlay.dataset.mode = "intro";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Choso: Cursed Shibuya open map");
    overlay.innerHTML = `
      <canvas class="cs-canvas" aria-label="Cursed Shibuya map. Move with WASD or the arrow keys, Q and E for Choso's two skills."></canvas>

      <div class="cs-hud cs-top">
        <div class="cs-who">
          <span class="cs-badge" data-level>1</span>
          <div class="cs-bars">
            <div class="cs-name"><span data-char-name>CHOSO</span> <small>· <span data-skin-title>Blood Manipulation</span></small></div>
            <div class="cs-bar cs-hp"><span data-hp></span><em data-hp-text></em></div>
            <div class="cs-bar cs-xp"><span data-xp></span></div>
          </div>
        </div>
        <div class="cs-stats">
          <div><b data-wave>-</b><span>Wave</span></div>
          <div><b data-alive>0</b><span>Curses</span></div>
          <div><b data-kills>0</b><span>Exorcised</span></div>
          <div><b data-strength>×1.00</b><span>Curse power</span></div>
          <div><b data-atk>14</b><span>ATK</span></div>
        </div>
        <div class="cs-actions">
          <button type="button" data-act="pause">Pause</button>
          <button type="button" data-act="close" aria-label="Back to Crossy Worlds">✕</button>
        </div>
      </div>

      <div class="cs-hud cs-skills">
        <button type="button" class="cs-skill" data-skill="pierce" title="Piercing Blood (Q / left click)">
          <span class="cs-skill-key">Q</span>
          <span class="cs-skill-icon">穿血</span>
          <span class="cs-skill-name">Piercing Blood</span>
          <span class="cs-skill-cd"></span>
        </button>
        <button type="button" class="cs-skill" data-skill="nova" title="Supernova (E / right click)">
          <span class="cs-skill-key">E</span>
          <span class="cs-skill-icon">超新星</span>
          <span class="cs-skill-name">Supernova</span>
          <span class="cs-skill-cd"></span>
        </button>
      </div>

      <div class="cs-panel cs-intro">
        <div class="cs-kanji">呪</div>
        <p class="cs-eyebrow">NEW CHARACTER · OPEN MAP</p>
        <h2>Cursed Shibuya</h2>
        <p class="cs-lead">The veil has fallen over Shibuya. Curses are appearing all over the city and grow stronger every wave. Pick your sorcerer, roam the open map, grab cursed-tool crates, rest in the shrine sanctuaries and grow stronger with every level.</p>
        <div class="cs-skins" role="radiogroup" aria-label="Choso skin">
          <button type="button" role="radio" data-skin="classic"><b>Classic</b><small>Piercing Blood · Supernova</small></button>
          <button type="button" role="radio" data-skin="taiga"><em class="cs-limited">LIMITED</em><em class="cs-new">NEW</em><b>Taiga</b><small data-taiga-lock></small></button>
          <button type="button" role="radio" data-skin="raiko"><em class="cs-char-new">NEW SORCERER</em><b>Raiko</b><small>Black Flash · Boogie Woogie</small></button>
          <button type="button" role="radio" data-skin="sora"><em class="cs-char-new">NEW SORCERER</em><b>Sora</b><small>Divine Dogs · Domain Expansion</small></button>
        </div>
        <div class="cs-skill-cards">
          <div data-skill-card="pierce"><b></b><span></span></div>
          <div data-skill-card="nova"><b></b><span></span></div>
        </div>
        <ul class="cs-controls">
          <li><kbd>WASD</kbd> / <kbd>←↑↓→</kbd> move · touch: drag to move</li>
          <li>Your basic attack fires automatically at the nearest curse</li>
          <li>Cursed-tool crates give Rage, Swift or Barrier · the shrines heal you</li>
          <li>Collect <span class="cs-purple">◆ cursed energy</span> to level up</li>
        </ul>
        <p class="cs-best" data-best></p>
        <div class="cs-row">
          <button type="button" class="cs-primary" data-act="start">Enter the veil</button>
          <button type="button" class="cs-ghost" data-act="close">Back to Crossy Worlds</button>
        </div>
      </div>

      <div class="cs-panel cs-paused">
        <h2>Paused</h2>
        <div class="cs-row">
          <button type="button" class="cs-primary" data-act="resume">Resume</button>
          <button type="button" class="cs-ghost" data-act="close">Back to Crossy Worlds</button>
        </div>
      </div>

      <div class="cs-panel cs-over">
        <p class="cs-eyebrow"><span data-char-name>CHOSO</span> HAS FALLEN</p>
        <h2>The curses won this time</h2>
        <div class="cs-over-stats" data-over-stats></div>
        <p class="cs-best" data-over-best></p>
        <div class="cs-row">
          <button type="button" class="cs-primary" data-act="retry">Try again</button>
          <button type="button" class="cs-ghost" data-act="close">Back to Crossy Worlds</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    document.documentElement.classList.add("choso-open");
    game = new ChosoGame(overlay);
    overlay.querySelector("[data-act=start]").focus();
  }

  function closeChoso() {
    if (!overlay) return;
    game?.destroy();
    game = null;
    overlay.remove();
    overlay = null;
    document.documentElement.classList.remove("choso-open");
  }

  window.addEventListener("choso:open", openChoso);
  syncTaigaClass();
  // Slight delay so this doesn't race the main app's first /api/progress call (which sets the player cookie)
  setTimeout(() => fetchRemoteBest().then(syncTaigaFromServer), 2500);
  // Deep link: /minigames#choso opens the map directly
  if (location.hash === "#choso") {
    const tryOpen = () => (document.body ? openChoso() : setTimeout(tryOpen, 50));
    setTimeout(tryOpen, 300);
  }
})();
