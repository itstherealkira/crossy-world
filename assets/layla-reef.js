/*
 * Layla: Het Maanlicht-rif
 * ------------------------------------------------------------
 * A free-swimming underwater map for Crossy Worlds.
 * Opened from the Layla card in the character grid, which fires
 * `window.dispatchEvent(new CustomEvent("layla:open"))`.
 *
 * - Layla is a young sea-guardian who swims through a glowing, moonlit coral reef.
 * - Collect pearls; when you have enough, the shell gate opens and you dive one level deeper.
 *   Every level has more and faster sea creatures and needs more pearls.
 * - Oxygen runs out slowly: swim through bubble vents to refill it.
 * - Sea creatures: jellyfish (drift and sting), sharks (hunt Layla), pufferfish (puff up with spikes)
 *   and moray eels (lunge out of their rock from level 3).
 * - Layla's 2 sea skills:
 *     Q  Bubbelschild   – a big bubble protects her for 4 s and bounces every creature away.
 *     E  Getijdengolf   – a tidal wave rolls out around her: stuns and pushes creatures away
 *                         and pulls every pearl nearby towards her.
 * - The map: seagrass meadows (sharks lose Layla while she hides in them), sea currents that
 *   push everything along, a sunken shipwreck with a pearl stash, ancient moon ruins, giant clams,
 *   anemones and harmless fish schools. Each level has its own colour palette and gets darker.
 * - Distance: Layla's swim distance (metres) is counted over the whole dive. From 100 m on,
 *   special events start, then a new one roughly every 70–100 m:
 *     De Maanwalvis       – a giant whale glides past, leaves air bubbles and golden pearls.
 *     Stroomversnelling   – a strong current sweeps everything in one direction.
 *     Gezonken schatkist  – a treasure chest appears; reach it in time for pearls + a heart.
 *     Kwallenzwerm        – a swarm of glowing jellyfish drifts across the reef.
 *     Maanlicht-regen     – golden pearls rain down around Layla.
 *     De Reuzeninktvis    – ink darkens the water and tentacles slam down (watch the circles!).
 *     De Draaikolk        – a whirlpool pulls everything in; gold pearls on its rim, the core hurts.
 *     Zeepaardjesrace     – swim through a chain of golden rings in order before time runs out.
 *     Zwaardvisjacht      – red lanes warn where a swordfish will dash through.
 *     Onderzeese vulkaan  – glowing rocks fall on shadow markers and leave air bubbles behind.
 *     Lichtgevende nacht  – near-total darkness, only glowing pearls shine.
 *   Events come more often on deeper levels and the hazardous ones last longer.
 * - Missions ("opdrachten"): each level needs pearls plus 1–3 missions (swim X m, stun X creatures,
 *   gold pearls, open clams, hide in seagrass, visit air vents). Targets grow every level;
 *   level 4+ has two missions, level 8+ three. See makeMissions().
 * - Bosses on every 3rd level (Haaienkoning, Koningin Kwal, Diepzee-Lantaarnvis), stronger each
 *   time they return. Damage them with the tidal wave (2), a shield bash (1) or moonstones (1).
 */
(() => {
  "use strict";

  window.LAYLA_CARD_SVG = `
    <ellipse cx="76" cy="126" rx="40" ry="8" fill="#002a3a" opacity=".25"/>
    <circle cx="28" cy="40" r="7" fill="none" stroke="#9ff3ff" stroke-width="2"/>
    <circle cx="122" cy="30" r="5" fill="none" stroke="#9ff3ff" stroke-width="2"/>
    <circle cx="116" cy="58" r="3.5" fill="none" stroke="#9ff3ff" stroke-width="1.6"/>
    <path d="M46 62 Q30 92 40 120 Q52 104 58 84 Z" fill="#2fb7c9"/>
    <path d="M106 62 Q122 92 112 120 Q100 104 94 84 Z" fill="#2fb7c9"/>
    <path d="M52 82 Q76 72 100 82 L104 118 Q76 126 48 118 Z" fill="#7a5cd6"/>
    <path d="M56 100 Q76 108 96 100" stroke="#ffd6f0" stroke-width="3" fill="none"/>
    <circle cx="76" cy="110" r="5" fill="#fff7ea"/>
    <circle cx="76" cy="54" r="25" fill="#c98e6a"/>
    <path d="M50 56 Q46 22 76 22 Q106 22 102 56 Q100 40 90 36 Q80 44 62 38 Q54 44 50 56 Z" fill="#2fb7c9"/>
    <path d="M86 28 l6 -10 l4 10 l6 -6 l-2 12 z" fill="#ffd6f0"/>
    <ellipse cx="66" cy="57" rx="3" ry="3.6" fill="#1b2340"/><ellipse cx="86" cy="57" rx="3" ry="3.6" fill="#1b2340"/>
    <circle cx="67" cy="56" r="1" fill="#fff"/><circle cx="87" cy="56" r="1" fill="#fff"/>
    <path d="M70 68 Q76 72 82 68" stroke="#8a4a3a" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="60" cy="64" r="3.5" fill="#ff9cc2" opacity=".6"/><circle cx="92" cy="64" r="3.5" fill="#ff9cc2" opacity=".6"/>
  `;

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  function mulberry32(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const MAP = 3200;
  const METER = 24; // pixels per metre of swim distance
  const FIRST_EVENT = 100; // metres before the first special event
  const PALETTES = [
    { top: "#0f6a8a", bot: "#07304f", floor: "#17506a", patch: "#2a6f80", sand: "#c9b48a" },
    { top: "#2a3f8a", bot: "#0b1a44", floor: "#1d3360", patch: "#3a3f7a", sand: "#8f86b8" },
    { top: "#0b4a6e", bot: "#061a33", floor: "#123c55", patch: "#1f5168", sand: "#7d8f94" },
    { top: "#1e4a3a", bot: "#06201a", floor: "#143a30", patch: "#265444", sand: "#7a8a6a" },
    { top: "#1b1640", bot: "#040414", floor: "#0f1230", patch: "#221d4a", sand: "#5a5a88" },
  ];
  const palette = (l) => PALETTES[(l - 1) % PALETTES.length];
  const EVENTS = {
    whale: { name: "De Maanwalvis", sub: "Een reuzenwalvis zwemt voorbij: zwem door zijn bellen voor lucht en vang de gouden parels!", dur: 15, col: "#9ff3ff" },
    current: { name: "Stroomversnelling", sub: "Een sterke zeestroom sleurt alles mee. Zwem tegen de stroom in of laat je meevoeren!", dur: 10, col: "#5ef2d6" },
    treasure: { name: "Gezonken schatkist", sub: "Er is een schatkist verschenen! Volg de gouden pijl en open hem op tijd.", dur: 25, col: "#ffd36a" },
    swarm: { name: "Kwallenzwerm", sub: "Een zwerm gloeiende kwallen drijft door het rif. Ontwijk ze!", dur: 13, col: "#ff8ce0" },
    moonrain: { name: "Maanlicht-regen", sub: "Gouden parels regenen naar beneden. Pak er zoveel mogelijk!", dur: 9, col: "#fff2b0" },
    kraken: { name: "De Reuzeninktvis", sub: "Inkt kleurt het water zwart. Zwem weg uit de rode cirkels voordat de tentakels slaan!", dur: 13, col: "#ff6b8a", hard: true },
    whirl: { name: "De Draaikolk", sub: "Een draaikolk zuigt alles naar zich toe. Pak de gouden parels op de rand, maar blijf uit het midden!", dur: 12, col: "#7fd8ff", hard: true },
    seahorse: { name: "Zeepaardjesrace", sub: "Zwem op volgorde door alle gouden ringen voordat de tijd op is!", dur: 20, col: "#ffcf5a" },
    swordfish: { name: "Zwaardvisjacht", sub: "Zwaardvissen schieten door het rif. Ga snel opzij als je een rode streep ziet!", dur: 12, col: "#ff9a5a", hard: true },
    volcano: { name: "Onderzeese vulkaan", sub: "Gloeiende stenen vallen naar beneden. Ontwijk de schaduwen — waar ze landen ontstaan luchtbellen!", dur: 12, col: "#ff7a3a", hard: true },
    glow: { name: "Lichtgevende nacht", sub: "Het wordt pikdonker. Alleen Layla's licht en de gloeiende parels schijnen nog…", dur: 14, col: "#b98cff" },
  };
  // Bosses appear on every 3rd level (3, 6, 9 …) and must be defeated to open the gate.
  const BOSSES = {
    sharkking: { name: "De Haaienkoning", sub: "Hij laadt op en stormt op je af — ontwijk de rode streep! Raak hem met je golf, je bubbelschild of maanstenen.", col: "#ff6b8a", hp: 10, r: 54 },
    jellyqueen: { name: "Koningin Kwal", sub: "Ze schiet ringen van gifbollen en laat bliksem los. Blijf uit de paarse cirkel!", col: "#ff8ce0", hp: 12, r: 58 },
    angler: { name: "De Diepzee-Lantaarnvis", sub: "Hij verstopt zich in het donker. Let op zijn lampje: als het fel flitst, valt hij aan!", col: "#ffe36a", hp: 13, r: 50 },
  };
  const BOSS_ORDER = ["sharkking", "jellyqueen", "angler"];
  const isBossLevel = (l) => l % 3 === 0;
  const bossFor = (l) => BOSS_ORDER[(l / 3 - 1) % BOSS_ORDER.length];
  // Level missions ("opdrachten"): every level has its own task(s); the targets grow with each level
  // and from level 4 on you get two tasks, from level 8 on three.
  const MISSION_TYPES = ["dist", "stun", "gold", "clams", "hide", "vents"];
  const MISSION_TXT = {
    dist: (n) => `Zwem ${n} meter`,
    stun: (n) => `Verdoof ${n} zeedieren`,
    gold: (n) => `Pak ${n} gouden parels`,
    clams: (n) => `Open ${n} reuzenschelpen`,
    hide: (n) => `Verstop je ${n} s in zeegras`,
    vents: (n) => `Tank lucht bij ${n} bellenbronnen`,
    boss: () => "Versla de boss",
  };
  function makeMissions(L) {
    const list = [];
    if (isBossLevel(L)) list.push({ type: "boss", n: 1 });
    const count = Math.min(3, 1 + Math.floor((L - 1) / 4)) - (isBossLevel(L) ? 1 : 0);
    let i = (L - 1 + Math.floor(L / 3)) % MISSION_TYPES.length;
    while (list.length < count + (isBossLevel(L) ? 1 : 0)) {
      const type = MISSION_TYPES[i++ % MISSION_TYPES.length];
      if (list.some((m) => m.type === type)) continue;
      const n = {
        dist: 80 + L * 35,
        stun: 3 + L * 2,
        gold: 1 + L,
        clams: Math.min(5, 1 + Math.ceil(L / 2)),
        hide: 4 + L * 2,
        vents: Math.min(6, 1 + L),
      }[type];
      list.push({ type, n });
    }
    return list.map((m) => ({ ...m, got: 0 }));
  }
  const needPearls = (L) => (isBossLevel(L) ? 4 + L * 2 : 8 + L * 4);
  const SKILLS = {
    shield: { key: "Q", name: "Bubbelschild", cd: 12, dur: 4, col: "#9ff3ff" },
    wave: { key: "E", name: "Getijdengolf", cd: 14, col: "#5ef2d6" },
  };
  const LEVEL_NAMES = ["Het Koraaltuintje", "De Kwallengrot", "Het Haaienravijn", "De Murenerotsen", "Het Maandiep"];
  const levelName = (l) => LEVEL_NAMES[(l - 1) % LEVEL_NAMES.length] + (l > LEVEL_NAMES.length ? ` ${Math.ceil(l / LEVEL_NAMES.length)}` : "");

  function buildMap(level) {
    const r = mulberry32(7000 + level * 131);
    const rocks = [], corals = [], kelp = [], vents = [], eelRocks = [];
    for (let i = 0; i < 34; i++) {
      const x = rand(150, MAP - 150) * 1, y = rand(150, MAP - 150) * 1;
      const rr = 40 + r() * 70;
      if (dist2(x, y, MAP / 2, MAP / 2) < 300 * 300) continue;
      rocks.push({ x, y, r: rr, s: r() });
    }
    for (let i = 0; i < 160; i++) corals.push({ x: r() * MAP, y: r() * MAP, s: 0.6 + r() * 0.9, kind: Math.floor(r() * 3), col: ["#ff7ab6", "#ffb86b", "#b48cff", "#5ef2d6", "#ff5d73"][Math.floor(r() * 5)] });
    for (let i = 0; i < 90; i++) kelp.push({ x: r() * MAP, y: r() * MAP, h: 50 + r() * 70, ph: r() * 10 });
    for (let i = 0; i < 6; i++) vents.push({ x: 300 + r() * (MAP - 600), y: 300 + r() * (MAP - 600) });
    vents.push({ x: MAP / 2 + 160, y: MAP / 2 + 60 });
    for (const rk of rocks) if (r() < 0.25) eelRocks.push(rk);
    // Shell gate far from the start
    const ga = r() * TAU;
    const gate = { x: clamp(MAP / 2 + Math.cos(ga) * 1250, 200, MAP - 200), y: clamp(MAP / 2 + Math.sin(ga) * 1250, 200, MAP - 200) };
    const away = (x, y, d) => dist2(x, y, MAP / 2, MAP / 2) > d * d && dist2(x, y, gate.x, gate.y) > 260 * 260;
    const pick = (d, margin = 300) => {
      for (let i = 0; i < 40; i++) {
        const x = margin + r() * (MAP - margin * 2), y = margin + r() * (MAP - margin * 2);
        if (away(x, y, d)) return { x, y };
      }
      return { x: margin + r() * (MAP - margin * 2), y: margin + r() * (MAP - margin * 2) };
    };
    // Floor patches: light sand flats and dark trenches
    const patches = [];
    for (let i = 0; i < 26; i++) patches.push({ x: r() * MAP, y: r() * MAP, rx: 160 + r() * 260, ry: 100 + r() * 200, a: r() * TAU, dark: r() < 0.4 });
    // Sunken shipwreck (collides like rocks) with a stash of pearls around it
    const ws = pick(650), wa = r() * TAU;
    const wreck = { x: ws.x, y: ws.y, a: wa };
    for (let i = -1; i <= 1; i++) rocks.push({ x: ws.x + Math.cos(wa) * i * 70, y: ws.y + Math.sin(wa) * i * 70, r: 46, s: 0, hidden: true });
    // Ancient moon ruins: pillars that also block
    const ruins = [];
    const rs = pick(700);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + r() * 0.3, x = rs.x + Math.cos(a) * 150, y = rs.y + Math.sin(a) * 150;
      const pil = { x, y, r: 24, s: r(), pillar: true, broken: r() < 0.4 };
      rocks.push(pil); ruins.push(pil);
    }
    const ruinCenter = rs;
    // Seagrass meadows: Layla can hide from sharks here
    const grass = [];
    for (let i = 0; i < 6; i++) {
      const g = i === 0 ? { x: MAP / 2 - 260, y: MAP / 2 - 180 } : pick(380, 250);
      const rad = 130 + r() * 90, blades = [];
      for (let j = 0; j < 70; j++) { const a = r() * TAU, d = Math.sqrt(r()) * rad; blades.push({ x: g.x + Math.cos(a) * d, y: g.y + Math.sin(a) * d, h: 26 + r() * 26, ph: r() * 10 }); }
      grass.push({ x: g.x, y: g.y, r: rad, blades });
    }
    // Sea currents: long streams that push everything along
    const currents = [];
    for (let i = 0; i < 3; i++) {
      const c0 = pick(420, 400);
      currents.push({ x: c0.x, y: c0.y, a: r() * TAU, len: 700 + r() * 500, w: 120 + r() * 50, f: 260 + level * 15 });
    }
    // Giant clams (open now and then, bonus pearl inside) and anemones with clownfish
    const clams = [], anemones = [];
    for (let i = 0; i < 5; i++) { const q = pick(300, 200); clams.push({ x: q.x, y: q.y, ph: r() * 10, cd: 0 }); }
    for (let i = 0; i < 14; i++) anemones.push({ x: r() * MAP, y: r() * MAP, ph: r() * 10, col: ["#ff7ab6", "#b48cff", "#ffb86b"][i % 3] });
    return { rocks, corals, kelp, vents, eelRocks, gate, patches, wreck, ruins, ruinCenter, grass, currents, clams, anemones };
  }

  class LaylaGame {
    constructor(root) {
      this.root = root;
      this.canvas = root.querySelector("canvas");
      this.ctx = this.canvas.getContext("2d");
      this.keys = new Set();
      this.joy = null;
      this.mode = "intro";
      this.reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      this.best = { level: Number(lsGet("cw-layla-level")) || 0, pearls: Number(lsGet("cw-layla-pearls")) || 0, dist: Number(lsGet("cw-layla-dist")) || 0 };
      this.motes = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), s: rand(0.5, 2), v: rand(4, 14) }));
      this.bind();
      this.resize();
      this.newRun();
      this.last = performance.now();
      this.loop = this.loop.bind(this);
      this.raf = requestAnimationFrame(this.loop);
    }

    newRun() {
      this.level = 1;
      this.hearts = 3;
      this.totalPearls = 0;
      this.time = 0;
      this.dist = 0;
      this.nextEvent = FIRST_EVENT;
      this.eventsDone = 0;
      this.lastEvent = null;
      this.milestone100 = false;
      this.bossesBeaten = 0;
      this.setupLevel();
    }

    setupLevel() {
      const L = this.level;
      this.map = buildMap(L);
      this.p = { x: MAP / 2, y: MAP / 2, vx: 0, vy: 0, r: 16, face: 0, hurtT: 0, inv: 1.5, o2: 100, swim: 0 };
      this.skill = { shield: 0, wave: 0 };
      this.shieldT = 0;
      this.waves = [];
      this.fx = [];
      this.shots = [];
      this.bolts = [];
      this.stones = [];
      this.hazards = [];
      this.rings = null;
      this.whirl = null;
      this.shake = 0;
      this.flash = null;
      this.need = needPearls(L);
      this.got = 0;
      this.pearlsDoneShown = false;
      this.missions = makeMissions(L);
      this.levelDist = 0;
      this.gateOpen = false;
      this.pearls = [];
      for (let i = 0; i < this.need + 8; i++) this.spawnPearl();
      // Pearl stash around the shipwreck
      const wr = this.map.wreck;
      for (let i = 0; i < 4; i++) { const a = rand(0, TAU); this.pearls.push({ x: wr.x + Math.cos(a) * 120, y: wr.y + Math.sin(a) * 120, ph: Math.random() * 10 }); }
      // Gold pearl mission: scatter a few gold pearls over the map (far away = harder)
      const gm = this.missions.find((m) => m.type === "gold");
      if (gm) for (let i = 0; i < gm.n + 1; i++) { const s0 = this.freeSpot(500); this.pearls.push({ x: s0.x, y: s0.y, ph: Math.random() * 10, gold: true }); }
      this.ev = null;
      this.tentacles = [];
      this.chest = null;
      this.whale = null;
      this.fish = [];
      for (let i = 0; i < 5; i++) {
        const s0 = this.freeSpot(0), col = ["#ffd36a", "#9ff3ff", "#ff9cc2", "#b4ff8c", "#ffb86b"][i];
        const school = { x: s0.x, y: s0.y, a: rand(0, TAU), col, fish: [] };
        for (let j = 0; j < 9; j++) school.fish.push({ ox: rand(-40, 40), oy: rand(-30, 30), ph: rand(0, 10) });
        this.fish.push(school);
      }
      this.mobs = [];
      const n = { jelly: Math.min(32, 6 + L * 3), shark: L >= 2 ? Math.min(12, 1 + Math.floor(L * 1.3)) : 1, puffer: Math.min(16, 2 + L), eel: L >= 3 ? Math.min(this.map.eelRocks.length, L + 1) : 0 };
      if (isBossLevel(L)) { n.jelly = Math.ceil(n.jelly * 0.6); n.shark = Math.ceil(n.shark * 0.5); }
      for (let i = 0; i < n.jelly; i++) this.spawnMob("jelly");
      for (let i = 0; i < n.shark; i++) this.spawnMob("shark");
      for (let i = 0; i < n.puffer; i++) this.spawnMob("puffer");
      for (let i = 0; i < n.eel; i++) this.spawnMob("eel", this.map.eelRocks[i]);
      this.particles = [];
      this.texts = [];
      this.cam = { x: this.p.x, y: this.p.y };
      this.banner = { t: 0, title: `NIVEAU ${L}`, sub: `${levelName(L)} · ${this.need} parels + ${this.missions.length === 1 ? "1 opdracht" : `${this.missions.length} opdrachten`} om de schelppoort te openen` };
      this.boss = null;
      if (isBossLevel(L)) {
        const id = bossFor(L), B = BOSSES[id], s0 = this.freeSpot(750), tier = Math.floor(L / 3) - 1;
        const hp = B.hp + tier * 5;
        this.boss = { id, x: s0.x, y: s0.y, vx: 0, vy: 0, r: B.r, hp, max: hp, state: "intro", st: 2.5, ph: 0, face: 0, hurtT: 0, bashCd: 0, stun: 0, tier, summon: 0, atk: 0, stoneT: 3 };
        this.banner = { t: 0, title: `BOSS · ${B.name.toUpperCase()}`, sub: B.sub, col: B.col };
      }
      this.hidden = false;
      this.ui();
    }

    freeSpot(minFromPlayer = 350) {
      for (let i = 0; i < 60; i++) {
        const x = rand(120, MAP - 120), y = rand(120, MAP - 120);
        if (this.p && dist2(x, y, this.p.x, this.p.y) < minFromPlayer ** 2) continue;
        if (this.map.rocks.some((r) => dist2(x, y, r.x, r.y) < (r.r + 30) ** 2)) continue;
        return { x, y };
      }
      return { x: rand(120, MAP - 120), y: rand(120, MAP - 120) };
    }
    spawnPearl() {
      const s = this.freeSpot(200);
      this.pearls.push({ x: s.x, y: s.y, ph: Math.random() * 10 });
    }

    /** Adds collected pearls and opens the gate when there are enough. */
    addPearls(n) {
      this.got += n;
      this.totalPearls += n;
      if (this.got >= this.need && !this.pearlsDoneShown && !this.gateReady()) {
        this.pearlsDoneShown = true;
        this.text(this.p.x, this.p.y - 70, "Genoeg parels! Maak nu je opdracht af", "#ffd6f0");
      }
      this.checkGate();
    }

    gateReady() { return this.got >= this.need && this.missions.every((m) => m.got >= m.n); }
    checkGate() {
      if (!this.gateOpen && this.gateReady()) {
        this.gateOpen = true;
        this.banner = { t: 0, title: "DE SCHELPPOORT IS OPEN!", sub: "Zwem naar de poort (volg de pijl) om dieper te duiken" };
        this.sfx("gate");
      }
    }
    /** Advances a level mission ("opdracht"). */
    progress(type, amt = 1) {
      const m = this.missions.find((q) => q.type === type);
      if (!m || m.got >= m.n) return;
      m.got = Math.min(m.n, m.got + amt);
      if (m.got >= m.n) {
        this.text(this.p.x, this.p.y - 84, `OPDRACHT VOLTOOID: ${MISSION_TXT[type](m.n)}`, "#b4ff8c");
        this.ring(this.p.x, this.p.y, 20, 140, 0.7, "#b4ff8c", 6);
        this.sfx("mission");
        this.checkGate();
      }
    }

    // ----- Special events (from 100 m) -----
    startEvent() {
      const pool = Object.keys(EVENTS).filter((k) => k !== this.lastEvent && (!EVENTS[k].hard || this.eventsDone >= 1));
      const id = this.eventsDone === 0 ? "whale" : pool[Math.floor(Math.random() * pool.length)];
      const E = EVENTS[id], p = this.p, L = this.level;
      this.lastEvent = id;
      this.eventsDone++;
      // Harder events last longer on deeper levels; the seahorse race gets less time
      const dur = id === "seahorse" ? Math.max(12, E.dur - (L - 1) * 0.8) : E.hard ? E.dur + Math.min(6, L - 1) : E.dur;
      this.ev = { id, t: 0, dur, tick: 0.6 };
      this.banner = { t: 0, title: E.name.toUpperCase(), sub: E.sub, col: E.col };
      this.sfx("event");
      if (id === "whale") {
        const a = rand(0, TAU), side = Math.cos(a) >= 0 ? 1 : -1;
        const y = clamp(p.y + rand(-160, 160), 200, MAP - 200);
        this.whale = { x: p.x - side * 1100, y, dir: side, drop: 0 };
      } else if (id === "current") {
        this.ev.a = rand(0, TAU);
      } else if (id === "treasure") {
        let s0 = null;
        for (let i = 0; i < 40 && !s0; i++) {
          const a = rand(0, TAU), d = rand(520, 820), x = clamp(p.x + Math.cos(a) * d, 150, MAP - 150), y = clamp(p.y + Math.sin(a) * d, 150, MAP - 150);
          if (!this.map.rocks.some((r) => dist2(x, y, r.x, r.y) < (r.r + 50) ** 2)) s0 = { x, y };
        }
        this.chest = { ...(s0 || this.freeSpot(500)), open: 0 };
        for (let i = 0; i < 2; i++) {
          this.spawnMob("puffer");
          const m = this.mobs[this.mobs.length - 1];
          m.x = this.chest.x + rand(-90, 90); m.y = this.chest.y + rand(-90, 90); m.hx = m.x; m.temp = true;
        }
      } else if (id === "swarm") {
        const a = rand(0, TAU), nx = -Math.sin(a), ny = Math.cos(a);
        this.ev.a = a;
        const n = 10 + Math.min(10, this.level * 2);
        for (let i = 0; i < n; i++) {
          const off = rand(-380, 380), back = rand(650, 950);
          this.mobs.push({ kind: "jelly", swarm: true, temp: true, r: 16, speed: 70 + this.level * 6, dmg: 1, stun: 0, ph: Math.random() * 10,
            x: p.x - Math.cos(a) * back + nx * off, y: p.y - Math.sin(a) * back + ny * off, vx: 0, vy: 0, hx: 0, hy: 0 });
        }
      } else if (id === "whirl") {
        let s0 = null;
        for (let i = 0; i < 40 && !s0; i++) {
          const a = rand(0, TAU), d = rand(320, 460), x = clamp(p.x + Math.cos(a) * d, 300, MAP - 300), y = clamp(p.y + Math.sin(a) * d, 300, MAP - 300);
          if (!this.map.rocks.some((r) => dist2(x, y, r.x, r.y) < (r.r + 80) ** 2)) s0 = { x, y };
        }
        this.whirl = { ...(s0 || this.freeSpot(380)), r: 300, core: 46, force: 230 + L * 22, spin: 1 };
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; this.pearls.push({ x: this.whirl.x + Math.cos(a) * 190, y: this.whirl.y + Math.sin(a) * 190, ph: 0, gold: true, temp: true }); }
      } else if (id === "seahorse") {
        const n = 5 + Math.min(3, Math.floor(L / 3));
        let a = p.face, x = p.x, y = p.y;
        const list = [];
        for (let i = 0; i < n; i++) {
          a += rand(-0.9, 0.9);
          const d = rand(260, 340) + L * 8;
          x = clamp(x + Math.cos(a) * d, 160, MAP - 160); y = clamp(y + Math.sin(a) * d, 160, MAP - 160);
          if (x <= 160 || x >= MAP - 160 || y <= 160 || y >= MAP - 160) a += Math.PI * 0.7;
          list.push({ x, y, done: false, pop: 0 });
        }
        this.rings = { list, i: 0 };
      } else if (id === "swordfish") {
        this.ev.tick = 1;
      } else if (id === "glow") {
        for (let i = 0; i < 10; i++) { const a = rand(0, TAU), d = rand(150, 600); this.pearls.push({ x: clamp(p.x + Math.cos(a) * d, 60, MAP - 60), y: clamp(p.y + Math.sin(a) * d, 60, MAP - 60), ph: Math.random() * 10, gold: true, glow: true, temp: true }); }
      }
    }

    endEvent() {
      const ev = this.ev, p = this.p;
      if (!ev) return;
      if (ev.id === "treasure" && this.chest && !this.chest.open) this.text(p.x, p.y - 40, "De schatkist zonk weg in het zand…", "#ffd36a");
      if (ev.id === "kraken") {
        this.text(p.x, p.y - 40, "De inktvis vlucht en laat parels achter!", "#ffd36a");
        for (let i = 0; i < 3; i++) this.pearls.push({ x: p.x + rand(-120, 120), y: p.y + rand(-120, 120), ph: 0, gold: true });
      }
      if (ev.id === "seahorse" && this.rings && this.rings.i < this.rings.list.length) this.text(p.x, p.y - 40, "De zeepaardjes zwommen weg…", "#ffcf5a");
      if (ev.id === "whirl" || ev.id === "glow") this.pearls = this.pearls.filter((q) => !q.temp);
      this.mobs = this.mobs.filter((m) => !m.temp || m.minion);
      this.ev = null; this.whale = null; this.chest = null; this.tentacles = []; this.rings = null; this.whirl = null; this.hazards = [];
      // Events come faster the deeper Layla dives
      const cut = Math.min(35, (this.level - 1) * 5);
      this.nextEvent = Math.max(this.nextEvent, this.dist + rand(70 - cut, 100 - cut));
      this.ui();
    }

    updateEvent(dt) {
      const ev = this.ev, p = this.p;
      ev.t += dt; ev.tick -= dt;
      if (ev.id === "whale" && this.whale) {
        const w = this.whale;
        w.x += w.dir * 150 * dt;
        w.y += Math.sin(ev.t * 0.8) * 20 * dt;
        w.drop -= dt;
        if (w.drop <= 0) {
          w.drop = 0.9;
          const bx = w.x - w.dir * 120, by = w.y + rand(-30, 30);
          if (bx > 60 && bx < MAP - 60) {
            this.map.vents.push({ x: bx, y: by, temp: 6 });
            if (Math.random() < 0.6) this.pearls.push({ x: clamp(w.x - w.dir * 90, 60, MAP - 60), y: clamp(w.y + rand(-60, 60), 60, MAP - 60), ph: 0, gold: true });
          }
        }
        for (const m of this.mobs) {
          const d = Math.hypot(m.x - w.x, m.y - w.y) || 1;
          if (d < 260 && m.kind !== "eel") { m.stun = 1; m.vx = ((m.x - w.x) / d) * 360; m.vy = ((m.y - w.y) / d) * 360; }
        }
        if (Math.abs(w.x - p.x) > 1500 && ev.t > 3) ev.t = ev.dur;
      } else if (ev.id === "current") {
        const fx = Math.cos(ev.a) * 330, fy = Math.sin(ev.a) * 330;
        p.vx += fx * dt; p.vy += fy * dt;
        for (const m of this.mobs) if (m.kind !== "eel") { m.x += fx * 0.5 * dt; m.y += fy * 0.5 * dt; }
        for (const pr of this.pearls) { pr.x = clamp(pr.x + fx * 0.25 * dt, 40, MAP - 40); pr.y = clamp(pr.y + fy * 0.25 * dt, 40, MAP - 40); }
      } else if (ev.id === "treasure" && this.chest) {
        const ch = this.chest;
        if (ch.open) ch.open += dt;
        else if (dist2(ch.x, ch.y, p.x, p.y) < 60 * 60) {
          ch.open = 0.01;
          this.addPearls(4);
          if (this.hearts < 3) { this.hearts++; this.text(p.x, p.y - 56, "+1 HARTJE", "#ff9cc2"); }
          else { this.skill.shield = 0; this.skill.wave = 0; this.text(p.x, p.y - 56, "KRACHTEN HERLADEN", "#9ff3ff"); }
          p.o2 = 100;
          this.text(p.x, p.y - 38, "SCHAT! +4 parels", "#ffd36a");
          for (let j = 0; j < 24; j++) this.burst(ch.x, ch.y, j % 2 ? "#ffd36a" : "#fff7ea", 2);
          this.sfx("treasure");
          ev.dur = Math.min(ev.dur, ev.t + 1.5);
        }
      } else if (ev.id === "swarm") {
        for (const m of this.mobs) if (m.swarm && m.stun <= 0) { m.x += Math.cos(ev.a) * m.speed * dt; m.y += Math.sin(ev.a) * m.speed * dt; }
      } else if (ev.id === "moonrain") {
        if (ev.tick <= 0) {
          ev.tick = 0.35;
          const a = rand(0, TAU), d = rand(60, 330);
          this.pearls.push({ x: clamp(p.x + Math.cos(a) * d, 40, MAP - 40), y: clamp(p.y + Math.sin(a) * d, 40, MAP - 40), ph: 0, gold: true, fall: 1 });
        }
      } else if (ev.id === "kraken") {
        if (ev.tick <= 0 && ev.t < ev.dur - 1.2) {
          ev.tick = Math.max(0.7, 1.5 - this.level * 0.1);
          this.tentacles.push({ x: p.x + p.vx * 0.6 + rand(-40, 40), y: p.y + p.vy * 0.6 + rand(-40, 40), t: 0, warn: 1.05, r: 62, hit: false });
        }
        for (let i = this.tentacles.length - 1; i >= 0; i--) {
          const tn = this.tentacles[i];
          tn.t += dt;
          if (!tn.hit && tn.t >= tn.warn) {
            tn.hit = true;
            this.sfx("slam");
            if (dist2(tn.x, tn.y, p.x, p.y) < (tn.r + p.r * 0.5) ** 2) {
              if (this.shieldT > 0) this.text(p.x, p.y - 40, "Afgeketst!", "#9ff3ff");
              else this.hurt("Een tentakel van de reuzeninktvis!");
            }
          }
          if (tn.t > tn.warn + 0.7) this.tentacles.splice(i, 1);
        }
      } else if (ev.id === "whirl" && this.whirl) {
        const wh = this.whirl, k = clamp(Math.min(ev.t / 1.2, (ev.dur - ev.t) / 1.2), 0, 1);
        wh.spin = k;
        const pullObj = (o, f, tang) => {
          const dx = wh.x - o.x, dy = wh.y - o.y, d = Math.hypot(dx, dy) || 1;
          if (d > wh.r) return;
          const q = (1 - d / wh.r) * 0.7 + 0.3;
          o.x += ((dx / d) * f * 0.35 + (-dy / d) * tang) * q * k * dt;
          o.y += ((dy / d) * f * 0.35 + (dx / d) * tang) * q * k * dt;
        };
        pullObj(p, wh.force, wh.force * 0.9);
        for (const m of this.mobs) if (m.kind !== "eel" && !m.boss) pullObj(m, wh.force * 0.6, wh.force * 0.6);
        for (const pr of this.pearls) pullObj(pr, 40, 160);
        if (k > 0.5 && dist2(p.x, p.y, wh.x, wh.y) < (wh.core + p.r * 0.4) ** 2) {
          if (this.shieldT > 0) { const a = Math.atan2(p.y - wh.y, p.x - wh.x); p.vx = Math.cos(a) * 420; p.vy = Math.sin(a) * 420; }
          else { this.hurt("De draaikolk slingerde Layla rond!"); const a = Math.atan2(p.y - wh.y, p.x - wh.x); p.vx = Math.cos(a) * 520; p.vy = Math.sin(a) * 520; }
        }
        if (!this.reduced && Math.random() < 0.5) { const a = rand(0, TAU), d = rand(wh.core, wh.r); this.burst(wh.x + Math.cos(a) * d, wh.y + Math.sin(a) * d, "#d8fbff", 0.4, "bubble"); }
      } else if (ev.id === "seahorse" && this.rings) {
        const R = this.rings, cur = R.list[R.i];
        for (const rg of R.list) if (rg.pop) rg.pop += dt;
        if (cur && dist2(cur.x, cur.y, p.x, p.y) < 56 * 56) {
          cur.done = true; cur.pop = 0.01; R.i++;
          this.addPearls(1);
          this.ring(cur.x, cur.y, 30, 110, 0.5, "#ffcf5a", 5);
          for (let j = 0; j < 14; j++) this.burst(cur.x, cur.y, j % 2 ? "#ffcf5a" : "#fff7ea", 1.4, "spark");
          this.text(cur.x, cur.y - 40, `Ring ${R.i}/${R.list.length}`, "#ffcf5a");
          this.sfx("ring");
          if (R.i >= R.list.length) {
            this.addPearls(4);
            this.skill.shield = 0; this.skill.wave = 0;
            this.text(p.x, p.y - 56, "RACE GEWONNEN! +4 parels · krachten herladen", "#ffcf5a");
            this.sfx("treasure");
            ev.dur = Math.min(ev.dur, ev.t + 1.2);
          }
        }
      } else if (ev.id === "swordfish") {
        if (ev.tick <= 0 && ev.t < ev.dur - 1.5) {
          ev.tick = Math.max(0.65, 1.7 - this.level * 0.1);
          const a = rand(0, TAU), ox = p.x + p.vx * 0.5, oy = p.y + p.vy * 0.5;
          this.hazards.push({ kind: "sword", x0: ox - Math.cos(a) * 900, y0: oy - Math.sin(a) * 900, a, t: 0, warn: Math.max(0.65, 1.05 - this.level * 0.03), len: 1800, hit: false });
        }
      } else if (ev.id === "volcano") {
        if (ev.tick <= 0 && ev.t < ev.dur - 1.2) {
          ev.tick = Math.max(0.35, 0.85 - this.level * 0.05);
          const a = rand(0, TAU), d = Math.random() < 0.45 ? rand(0, 40) : rand(60, 300);
          this.hazards.push({ kind: "rock", x: clamp(p.x + p.vx * 0.5 + Math.cos(a) * d, 60, MAP - 60), y: clamp(p.y + p.vy * 0.5 + Math.sin(a) * d, 60, MAP - 60), t: 0, warn: 1.1, r: 44 + Math.random() * 14, hit: false });
        }
      }
      // Swordfish lanes and falling volcanic rocks
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const hz = this.hazards[i];
        hz.t += dt;
        if (hz.kind === "sword") {
          if (hz.t >= hz.warn && hz.t < hz.warn + 0.55) {
            const q = (hz.t - hz.warn) / 0.55, sx = hz.x0 + Math.cos(hz.a) * hz.len * q, sy = hz.y0 + Math.sin(hz.a) * hz.len * q;
            if (!hz.sfx) { hz.sfx = true; this.sfx("dash"); }
            if (!hz.hit && dist2(sx, sy, p.x, p.y) < (p.r + 26) ** 2) {
              hz.hit = true;
              if (this.shieldT > 0) { this.text(p.x, p.y - 40, "Afgeketst!", "#9ff3ff"); this.shieldHit(); }
              else this.hurt("Een zwaardvis prikte Layla!");
            }
          }
          if (hz.t > hz.warn + 0.8) this.hazards.splice(i, 1);
        } else if (hz.kind === "rock") {
          if (!hz.hit && hz.t >= hz.warn) {
            hz.hit = true;
            this.sfx("slam");
            this.addShake(5);
            for (let j = 0; j < 14; j++) this.burst(hz.x, hz.y, j % 2 ? "#ff9a5a" : "#ffd36a", 1.6, "spark");
            this.map.vents.push({ x: hz.x, y: hz.y, temp: 5 });
            if (dist2(hz.x, hz.y, p.x, p.y) < (hz.r + p.r * 0.5) ** 2) {
              if (this.shieldT > 0) { this.text(p.x, p.y - 40, "Afgeketst!", "#9ff3ff"); this.shieldHit(); }
              else this.hurt("Een gloeiende steen raakte Layla!");
            }
          }
          if (hz.t > hz.warn + 0.6) this.hazards.splice(i, 1);
        }
      }
      if (ev.t >= ev.dur) this.endEvent();
    }
    spawnMob(kind, rock) {
      const L = this.level, sp = Math.min(2.2, 1 + (L - 1) * 0.14);
      const s = rock ? { x: rock.x, y: rock.y } : this.freeSpot(500);
      const base = { kind, x: s.x, y: s.y, vx: 0, vy: 0, stun: 0, ph: Math.random() * 10, hx: s.x, hy: s.y };
      if (kind === "jelly") Object.assign(base, { r: 18, speed: 40 * sp, dmg: 1 });
      if (kind === "shark") Object.assign(base, { r: 26, speed: 150 * sp, dmg: 1, sense: 520 + L * 40, rest: 0 });
      if (kind === "puffer") Object.assign(base, { r: 14, speed: 60 * sp, dmg: 1, puff: 0 });
      if (kind === "eel") Object.assign(base, { r: 14, speed: 0, dmg: 1, rock, lunge: 0, cd: rand(1, 3), out: 0, a: 0 });
      this.mobs.push(base);
    }

    // ----- Input -----
    bind() {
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
          if ((k === "enter" || k === " ") && (this.mode === "intro" || this.mode === "over" || this.mode === "levelup")) {
            this.mode === "levelup" ? this.nextLevel() : this.start();
            return;
          }
          if (k === "q" || k === "j") this.cast("shield");
          if (k === "e" || k === "k") this.cast("wave");
          this.keys.add(k);
        } else this.keys.delete(k);
      };
      window.addEventListener("keydown", this.onKey, true);
      window.addEventListener("keyup", this.onKey, true);
      this.onResize = () => this.resize();
      window.addEventListener("resize", this.onResize);
      this.onBlur = () => { this.keys.clear(); if (this.mode === "playing") this.setMode("paused"); };
      window.addEventListener("blur", this.onBlur);
      const c = this.canvas;
      c.addEventListener("pointerdown", (e) => {
        if (this.joy) return;
        c.setPointerCapture(e.pointerId);
        this.joy = { id: e.pointerId, x: e.offsetX, y: e.offsetY, dx: 0, dy: 0 };
      });
      c.addEventListener("pointermove", (e) => {
        if (this.joy && e.pointerId === this.joy.id) { this.joy.dx = e.offsetX - this.joy.x; this.joy.dy = e.offsetY - this.joy.y; }
      });
      const end = (e) => { if (this.joy && e.pointerId === this.joy.id) this.joy = null; };
      c.addEventListener("pointerup", end);
      c.addEventListener("pointercancel", end);
      const $ = (s) => this.root.querySelectorAll(s);
      $("[data-skill=shield]").forEach((b) => b.addEventListener("click", () => this.cast("shield")));
      $("[data-skill=wave]").forEach((b) => b.addEventListener("click", () => this.cast("wave")));
      $("[data-act=start]").forEach((b) => b.addEventListener("click", () => this.start()));
      $("[data-act=retry]").forEach((b) => b.addEventListener("click", () => this.start()));
      $("[data-act=next]").forEach((b) => b.addEventListener("click", () => this.nextLevel()));
      $("[data-act=resume]").forEach((b) => b.addEventListener("click", () => this.setMode("playing")));
      $("[data-act=pause]").forEach((b) => b.addEventListener("click", () => {
        if (this.mode === "playing") this.setMode("paused"); else if (this.mode === "paused") this.setMode("playing");
      }));
      $("[data-act=close]").forEach((b) => b.addEventListener("click", () => closeLayla()));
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
      this.w = this.root.clientWidth; this.h = this.root.clientHeight; this.dpr = dpr;
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      this.zoom = clamp(Math.min(this.w, this.h) / 720, 0.7, 1.15);
    }

    start() { this.newRun(); this.setMode("playing"); this.sfx("start"); }
    nextLevel() { this.level++; this.setupLevel(); this.setMode("playing"); this.sfx("start"); }

    setMode(m) {
      this.mode = m;
      this.root.dataset.mode = m;
      if (m === "over") this.saveRun();
      this.ui();
    }

    saveRun() {
      const reached = this.level;
      this.newBest = reached > this.best.level;
      this.best.level = Math.max(this.best.level, reached);
      this.best.pearls = Math.max(this.best.pearls, this.totalPearls);
      lsSet("cw-layla-level", String(this.best.level));
      lsSet("cw-layla-pearls", String(this.best.pearls));
      this.best.dist = Math.max(this.best.dist || 0, Math.floor(this.dist));
      lsSet("cw-layla-dist", String(this.best.dist));
    }

    // ----- Skills -----
    cast(name) {
      if (this.mode !== "playing" || this.skill[name] > 0) return;
      const p = this.p;
      this.skill[name] = SKILLS[name].cd;
      if (name === "shield") {
        this.shieldT = SKILLS.shield.dur;
        this.shieldPop = 0; this.shieldBash = false; this.shieldHitT = 0;
        this.text(p.x, p.y - 40, "BUBBELSCHILD!", "#9ff3ff");
        // Bubble forms: a bright inward ring, then a soft outward ripple and a cloud of bubbles
        this.ring(p.x, p.y, 90, 40, 0.28, "#ffffff", 4, true);
        this.ring(p.x, p.y, 40, 130, 0.6, "#9ff3ff", 6, true);
        for (let j = 0; j < 26; j++) this.burst(p.x, p.y, j % 3 ? "#d8fbff" : "#9ff3ff", 1.6, "bubble");
        for (let j = 0; j < 12; j++) this.burst(p.x, p.y, "#ffffff", 1.2, "spark");
        this.flash = { t: 0, life: 0.25, col: "159,243,255" };
        this.sfx("shield");
      } else {
        this.waves.push({ x: p.x, y: p.y, r: 20, max: 340, hit: new Set(), seed: Math.random() * 10, t: 0 });
        this.waves.push({ x: p.x, y: p.y, r: -50, max: 300, hit: new Set(), seed: Math.random() * 10, t: 0, echo: true });
        // Pull every pearl nearby towards Layla
        for (const pr of this.pearls) if (dist2(pr.x, pr.y, p.x, p.y) < 430 * 430) pr.pull = 1;
        this.text(p.x, p.y - 40, "GETIJDENGOLF!", "#5ef2d6");
        p.spinT = 0.5;
        this.ring(p.x, p.y, 10, 70, 0.35, "#ffffff", 8, true);
        for (let j = 0; j < 30; j++) this.burst(p.x, p.y, j % 2 ? "#5ef2d6" : "#e8fffb", 2.6, "drop");
        this.addShake(7);
        this.flash = { t: 0, life: 0.3, col: "94,242,214" };
        this.sfx("wave");
      }
      this.root.querySelector(`[data-skill=${name}]`)?.classList.remove("is-cast");
      void this.root.offsetWidth;
      this.root.querySelector(`[data-skill=${name}]`)?.classList.add("is-cast");
      this.ui();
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
      const p = this.p, L = this.level;
      // Swimming with a bit of drift
      let mx = 0, my = 0;
      const k = this.keys;
      if (k.has("w") || k.has("arrowup") || k.has("z")) my -= 1;
      if (k.has("s") || k.has("arrowdown")) my += 1;
      if (k.has("a") || k.has("arrowleft")) mx -= 1;
      if (k.has("d") || k.has("arrowright")) mx += 1;
      if (this.joy) {
        const l = Math.hypot(this.joy.dx, this.joy.dy);
        if (l > 8) { mx = this.joy.dx / Math.max(l, 50); my = this.joy.dy / Math.max(l, 50); }
      }
      const ml = Math.hypot(mx, my);
      if (ml > 1) { mx /= ml; my /= ml; }
      const acc = 900;
      p.vx += mx * acc * dt; p.vy += my * acc * dt;
      const drag = Math.pow(0.08, dt);
      p.vx *= drag; p.vy *= drag;
      const sp = Math.hypot(p.vx, p.vy), max = 270;
      if (sp > max) { p.vx = (p.vx / sp) * max; p.vy = (p.vy / sp) * max; }
      if (ml > 0) { p.face = Math.atan2(my, mx); p.swim += dt * 9; }
      // Sea currents push Layla along
      for (const cu of this.map.currents) {
        const f = this.inCurrent(cu, p.x, p.y);
        if (f) { p.vx += Math.cos(cu.a) * cu.f * f * dt; p.vy += Math.sin(cu.a) * cu.f * f * dt; }
      }
      const ox = p.x, oy = p.y;
      p.x += p.vx * dt; p.y += p.vy * dt;
      this.collideRocks(p);
      // Swim distance in metres (only actual movement counts)
      const moved = Math.hypot(p.x - ox, p.y - oy) / METER;
      this.dist += moved;
      this.levelDist += moved;
      this.progress("dist", moved);
      if (!this.reduced && Math.hypot(p.vx, p.vy) > 170 && Math.random() < 0.35) this.burst(p.x - Math.cos(p.face) * 18, p.y - Math.sin(p.face) * 18, "#d8fbff", 0.3, "bubble");
      if (!this.milestone100 && this.dist >= FIRST_EVENT) {
        this.milestone100 = true;
        this.text(p.x, p.y - 60, "100 METER!", "#ffd36a");
      }
      const bossAlive = this.boss && !this.boss.dead;
      if (!this.ev && !bossAlive && this.dist >= this.nextEvent) this.startEvent();
      if (bossAlive && this.dist >= this.nextEvent) this.nextEvent = this.dist + 1;
      if (this.ev) { this.updateEvent(dt); if (this.mode !== "playing") return; }
      // Hiding in seagrass (only when not swimming at full speed)
      this.hidden = this.map.grass.some((g) => dist2(g.x, g.y, p.x, p.y) < (g.r - 10) ** 2) && Math.hypot(p.vx, p.vy) < 200;
      if (this.hidden) this.progress("hide", dt);
      // Giant clams open now and then: swim in while open for a bonus pearl
      for (const cl of this.map.clams) {
        cl.cd = Math.max(0, cl.cd - dt);
        const open = Math.sin(this.time * 0.9 + cl.ph) > 0.35 && cl.cd <= 0;
        cl.open = open;
        if (open && dist2(cl.x, cl.y, p.x, p.y) < 40 * 40) {
          cl.cd = 18;
          this.progress("clams");
          this.addPearls(1);
          this.text(cl.x, cl.y - 30, "Schelp-parel!", "#ffd6f0");
          for (let j = 0; j < 10; j++) this.burst(cl.x, cl.y, "#ffd6f0", 1.2);
          this.sfx("pearl");
        }
      }
      // Fish schools wander and scatter from Layla
      for (const sc of this.fish) {
        sc.a += Math.sin(this.time * 0.3 + sc.x * 0.001) * 0.6 * dt;
        const fd = Math.hypot(sc.x - p.x, sc.y - p.y) || 1;
        let sx = Math.cos(sc.a) * 60, sy = Math.sin(sc.a) * 60;
        if (fd < 160) { sx += ((sc.x - p.x) / fd) * 220; sy += ((sc.y - p.y) / fd) * 220; }
        sc.x += sx * dt; sc.y += sy * dt; sc.dir = Math.atan2(sy, sx);
        if (sc.x < 150 || sc.x > MAP - 150 || sc.y < 150 || sc.y > MAP - 150) { sc.a += Math.PI; sc.x = clamp(sc.x, 150, MAP - 150); sc.y = clamp(sc.y, 150, MAP - 150); }
      }
      for (let i = this.map.vents.length - 1; i >= 0; i--) {
        const v = this.map.vents[i];
        if (v.temp !== undefined && (v.temp -= dt) <= 0) this.map.vents.splice(i, 1);
      }
      p.hurtT = Math.max(0, p.hurtT - dt);
      p.inv = Math.max(0, p.inv - dt);
      const hadShield = this.shieldT > 0;
      this.shieldT = Math.max(0, this.shieldT - dt);
      this.shieldHitT = Math.max(0, (this.shieldHitT || 0) - dt);
      if (hadShield && this.shieldT <= 0) {
        // The bubble pops
        this.ring(p.x, p.y, 40, 90, 0.35, "#d8fbff", 3, true);
        for (let j = 0; j < 22; j++) this.burst(p.x + rand(-30, 30), p.y + rand(-30, 30), "#d8fbff", 1.3, "bubble");
        this.sfx("pop");
      }
      p.spinT = Math.max(0, (p.spinT || 0) - dt);
      for (const s of Object.keys(this.skill)) {
        const was = this.skill[s];
        this.skill[s] = Math.max(0, was - dt);
        if (was > 0 && this.skill[s] <= 0) {
          // Skill ready again: a little glow around Layla and the button pulses
          this.ring(p.x, p.y, 20, 60, 0.45, SKILLS[s].col, 3, true);
          this.text(p.x, p.y + 44, `${SKILLS[s].name} klaar!`, SKILLS[s].col);
          const b = this.root.querySelector(`[data-skill=${s}]`);
          b?.classList.remove("is-flash"); void this.root.offsetWidth; b?.classList.add("is-flash");
          this.sfx("ready");
        }
      }

      // Oxygen
      let atVent = false;
      for (const v of this.map.vents) if (dist2(v.x, v.y, p.x, p.y) < (v.temp !== undefined ? 70 : 90) ** 2) {
        atVent = true;
        if (v.temp === undefined && !v.visited) { v.visited = true; this.progress("vents"); }
      }
      p.o2 = clamp(p.o2 + (atVent ? 38 : -(2.1 + L * 0.32)) * dt, 0, 100);
      if (atVent && Math.random() < 0.3) this.burst(p.x, p.y - 10, "#d8fbff", 0.6);
      if (p.o2 <= 0) { p.o2 = 35; this.hurt("Je zuurstof was op!"); }

      // Pearls
      for (let i = this.pearls.length - 1; i >= 0; i--) {
        const pr = this.pearls[i];
        const d = Math.hypot(p.x - pr.x, p.y - pr.y) || 1;
        if (pr.fall) pr.fall = Math.max(0, pr.fall - dt * 1.6);
        if (pr.pull || d < 110) {
          const pull = pr.pull ? 520 : (1 - d / 110) * 400 + 60;
          pr.x += ((p.x - pr.x) / d) * pull * dt; pr.y += ((p.y - pr.y) / d) * pull * dt;
          if (pr.pull && !this.reduced && Math.random() < 0.5) this.burst(pr.x, pr.y, pr.gold ? "#ffd36a" : "#bffcf0", 0.25, "spark");
        }
        if (d < p.r + 12) {
          this.pearls.splice(i, 1);
          for (let j = 0; j < 8; j++) this.burst(pr.x, pr.y, j % 2 ? "#fff7ea" : pr.gold ? "#ffd36a" : "#ffd6f0", 1);
          if (pr.gold) { this.text(pr.x, pr.y - 20, "+2", "#ffd36a"); this.progress("gold"); }
          this.sfx("pearl");
          this.addPearls(pr.gold ? 2 : 1);
        }
      }
      if (this.pearls.length < Math.max(4, this.need - this.got + 3)) this.spawnPearl();
      const gm = this.missions.find((m) => m.type === "gold" && m.got < m.n);
      if (gm && this.pearls.filter((q) => q.gold && !q.temp).length < 2) { const s0 = this.freeSpot(450); this.pearls.push({ x: s0.x, y: s0.y, ph: 0, gold: true }); }

      // Gate
      const g = this.map.gate;
      if (this.gateOpen && dist2(g.x, g.y, p.x, p.y) < 70 * 70) {
        if (this.ev) this.endEvent();
        this.hearts = Math.min(3, this.hearts + 1);
        this.setMode("levelup");
        this.sfx("gate");
        return;
      }

      // Tidal waves
      for (let i = this.waves.length - 1; i >= 0; i--) {
        const w = this.waves[i];
        w.r += 620 * dt; w.t += dt;
        if (w.r <= 0) continue;
        // Foam spray along the crest
        if (!this.reduced && !w.echo) for (let j = 0; j < 3; j++) { const a = rand(0, TAU); this.burst(w.x + Math.cos(a) * w.r, w.y + Math.sin(a) * w.r, j ? "#e8fffb" : "#5ef2d6", 0.5, "drop"); }
        if (!w.echo) {
          for (const m of this.mobs) {
            if (w.hit.has(m)) continue;
            const d = Math.hypot(m.x - w.x, m.y - w.y) || 1;
            if (d < w.r + m.r && d > w.r - 60) {
              w.hit.add(m);
              m.stun = 2.5;
              this.progress("stun");
              for (let j = 0; j < 8; j++) this.burst(m.x, m.y, "#e8fffb", 1.2, "drop");
              this.ring(m.x, m.y, 8, 40, 0.3, "#5ef2d6", 3);
              if (m.kind !== "eel") { m.vx = ((m.x - w.x) / d) * 520; m.vy = ((m.y - w.y) / d) * 520; }
              else m.out = 0;
            }
          }
          // The wave washes away boss projectiles and hurts the boss
          for (let j = this.shots.length - 1; j >= 0; j--) {
            const sh = this.shots[j], d = Math.hypot(sh.x - w.x, sh.y - w.y);
            if (d < w.r + sh.r && d > w.r - 70) { this.burst(sh.x, sh.y, sh.col, 0.8, "spark"); this.shots.splice(j, 1); }
          }
          const b = this.boss;
          if (b && !b.dead && b.state !== "intro" && !w.hit.has(b)) {
            const d = Math.hypot(b.x - w.x, b.y - w.y) || 1;
            if (d < w.r + b.r && d > w.r - 80) {
              w.hit.add(b);
              this.damageBoss(2, "Golf!");
              b.stun = 1.2; b.vx = ((b.x - w.x) / d) * 320; b.vy = ((b.y - w.y) / d) * 320;
            }
          }
        }
        if (w.r > w.max) this.waves.splice(i, 1);
      }

      // Creatures
      for (const m of this.mobs) {
        m.ph += dt;
        const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
        if (m.stun > 0) {
          m.stun -= dt;
          m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= Math.pow(0.05, dt); m.vy *= Math.pow(0.05, dt);
          this.collideRocks(m);
          continue;
        }
        if (m.kind === "jelly" && m.swarm) {
          m.y += Math.sin(m.ph * 2) * 14 * dt;
        } else if (m.kind === "jelly") {
          m.x += Math.cos(m.ph * 0.4 + m.hx) * m.speed * dt;
          m.y += (Math.sin(m.ph * 0.7) * 0.6 - 0.2) * m.speed * dt + Math.sin(m.ph * 2) * 10 * dt;
          if (m.y < 60) m.y = MAP - 60;
        } else if (m.kind === "shark") {
          m.rest = Math.max(0, m.rest - dt);
          if (d < m.sense && m.rest <= 0 && !(this.hidden && d > 90)) {
            const s = m.speed * (this.shieldT > 0 ? 0.5 : 1);
            m.vx += ((dx / d) * s - m.vx) * Math.min(1, dt * 2.2);
            m.vy += ((dy / d) * s - m.vy) * Math.min(1, dt * 2.2);
          } else {
            m.vx += (Math.cos(m.ph * 0.3 + m.hy) * 70 - m.vx) * dt;
            m.vy += (Math.sin(m.ph * 0.3 + m.hx) * 70 - m.vy) * dt;
          }
          m.x += m.vx * dt; m.y += m.vy * dt;
        } else if (m.kind === "puffer") {
          m.puff += ((d < 150 ? 1 : 0) - m.puff) * Math.min(1, dt * 4);
          m.r = 14 + m.puff * 16;
          const s = m.speed * (1 - m.puff * 0.8);
          m.x += Math.cos(m.ph * 0.5 + m.hx) * s * dt;
          m.y += Math.sin(m.ph * 0.45 + m.hy) * s * dt;
        } else if (m.kind === "eel") {
          const rk = m.rock;
          m.cd -= dt;
          if (m.out <= 0 && m.cd <= 0 && dist2(p.x, p.y, rk.x, rk.y) < (rk.r + 200) ** 2) { m.out = 1.1; m.a = Math.atan2(p.y - rk.y, p.x - rk.x); m.cd = rand(2, 3.5) - L * 0.1; this.sfx("eel"); }
          if (m.out > 0) m.out -= dt;
          const ext = m.out > 0 ? Math.sin((1 - m.out / 1.1) * Math.PI) : 0;
          m.x = rk.x + Math.cos(m.a) * (rk.r + ext * 150);
          m.y = rk.y + Math.sin(m.a) * (rk.r + ext * 150);
          m.ext = ext;
          if (ext < 0.3) continue;
        }
        if (m.kind !== "eel") {
          for (const cu of this.map.currents) { const f = this.inCurrent(cu, m.x, m.y); if (f) { m.x += Math.cos(cu.a) * 90 * f * dt; m.y += Math.sin(cu.a) * 90 * f * dt; } }
          this.collideRocks(m);
          m.x = clamp(m.x, 30, MAP - 30); m.y = clamp(m.y, 30, MAP - 30);
        }
        // Contact
        if (d < m.r + p.r) {
          if (this.shieldT > 0) {
            if (m.kind !== "eel") { m.vx = (-dx / d) * 480; m.vy = (-dy / d) * 480; m.stun = 0.8; this.progress("stun"); }
            if (m.kind === "shark") m.rest = 2;
            this.shieldHit(m.x, m.y);
            this.sfx("boing");
          } else if (m.kind !== "puffer" || m.puff > 0.4) {
            this.hurt(m.kind === "jelly" ? "Au! Gestoken door een kwal." : m.kind === "shark" ? "Een haai beet Layla!" : m.kind === "eel" ? "Een murene schoot uit de rots!" : "Au! De stekels van een kogelvis.");
            if (m.kind === "shark") m.rest = Math.max(1, 2.5 - L * 0.12);
          }
        }
      }

      if (this.boss) { this.updateBoss(dt); if (this.mode !== "playing") return; }
      this.updateShots(dt);
      if (this.mode !== "playing") return;
      for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t += dt; if (f.t > f.life) this.fx.splice(i, 1); }
      if (this.flash) { this.flash.t += dt; if (this.flash.t > this.flash.life) this.flash = null; }
      this.shake = Math.max(0, this.shake - dt * 30);

      // Particles & texts
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const q = this.particles[i];
        q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.92; q.vy *= 0.92; q.t += dt;
        if (q.kind === "bubble") { q.vy -= 70 * dt; q.x += Math.sin(q.t * 9 + q.size) * 18 * dt; } else q.vy -= 20 * dt;
        if (q.t > q.life) this.particles.splice(i, 1);
      }
      for (let i = this.texts.length - 1; i >= 0; i--) { const t = this.texts[i]; t.t += dt; t.y -= 30 * dt; if (t.t > 1.1) this.texts.splice(i, 1); }
      if (this.banner) { this.banner.t += dt; if (this.banner.t > 3.4) this.banner = null; }
      this.cam.x += (p.x - this.cam.x) * Math.min(1, dt * 6);
      this.cam.y += (p.y - this.cam.y) * Math.min(1, dt * 6);
      this.uiT = (this.uiT || 0) - dt;
      if (this.uiT <= 0) { this.uiT = 0.1; this.ui(); }
    }

    /** 0 outside a current, up to 1 in its middle. */
    inCurrent(cu, x, y) {
      const dx = x - cu.x, dy = y - cu.y, ca = Math.cos(cu.a), sa = Math.sin(cu.a);
      const along = dx * ca + dy * sa, side = -dx * sa + dy * ca;
      if (along < 0 || along > cu.len || Math.abs(side) > cu.w / 2) return 0;
      return 1 - Math.abs(side) / (cu.w / 2) * 0.6;
    }

    hurt(msg) {
      const p = this.p;
      if (p.inv > 0 || this.shieldT > 0) return;
      this.hearts--;
      p.inv = 1.6; p.hurtT = 0.35;
      this.text(p.x, p.y - 34, msg, "#ff9cb0");
      this.sfx("hurt");
      if (this.hearts <= 0) {
        this.root.querySelector("[data-over-text]").textContent = `${msg} Layla bereikte niveau ${this.level} (${levelName(this.level)}), zwom ${Math.floor(this.dist)} meter, beleefde ${this.eventsDone} events, versloeg ${this.bossesBeaten} ${this.bossesBeaten === 1 ? "boss" : "bosses"} en verzamelde ${this.totalPearls} parels.`;
        this.setMode("over");
      }
    }

    collideRocks(o) {
      for (const r of this.map.rocks) {
        const dx = o.x - r.x, dy = o.y - r.y, d = Math.hypot(dx, dy) || 1, rr = r.r + o.r;
        if (d < rr) { o.x = r.x + (dx / d) * rr; o.y = r.y + (dy / d) * rr; if (o.vx !== undefined) { o.vx *= 0.5; o.vy *= 0.5; } }
      }
      o.x = clamp(o.x, o.r, MAP - o.r); o.y = clamp(o.y, o.r, MAP - o.r);
    }

    burst(x, y, color, power, kind = "drop") {
      if (this.particles.length > 380) return;
      const a = Math.random() * TAU, s = rand(30, 120) * power;
      const size = kind === "bubble" ? rand(2.5, 5.5) : kind === "spark" ? rand(1.5, 3.2) : rand(2, 4);
      const life = kind === "bubble" ? rand(0.6, 1.2) : kind === "spark" ? rand(0.3, 0.65) : rand(0.4, 0.9);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life, color, size, kind });
    }
    /** Expanding ring effect; `follow` keeps it centred on Layla. */
    ring(x, y, r0, r1, life, col, w = 4, follow = false) {
      if (this.fx.length > 40) this.fx.shift();
      this.fx.push({ x, y, r0, r1, life, col, w, follow, t: 0 });
    }
    addShake(n) { if (!this.reduced) this.shake = Math.max(this.shake, n); }
    /** Visual ripple when something bounces off the bubble shield. */
    shieldHit(x, y) {
      const p = this.p;
      this.shieldHitT = 0.3;
      this.ring(p.x, p.y, 38, 58, 0.3, "#ffffff", 3, true);
      const a = x === undefined ? rand(0, TAU) : Math.atan2(y - p.y, x - p.x);
      for (let j = 0; j < 8; j++) this.burst(p.x + Math.cos(a) * 40, p.y + Math.sin(a) * 40, "#d8fbff", 1, j % 2 ? "bubble" : "spark");
    }

    // ----- Bosses -----
    damageBoss(n, label) {
      const b = this.boss, p = this.p;
      if (!b || b.dead) return;
      b.hp = Math.max(0, b.hp - n);
      b.hurtT = 0.3;
      this.text(b.x, b.y - b.r - 24, `${label} −${n}`, "#fff2b0");
      this.ring(b.x, b.y, b.r * 0.6, b.r * 1.8, 0.4, "#fff2b0", 5);
      for (let j = 0; j < 16; j++) this.burst(b.x, b.y, j % 2 ? BOSSES[b.id].col : "#fff7ea", 1.8, "spark");
      this.addShake(5);
      this.sfx("bossHit");
      if (b.hp <= 0) {
        b.dead = true; b.deadT = 0; b.state = "dead";
        this.bossesBeaten++;
        this.shots = []; this.bolts = []; this.stones = [];
        this.mobs = this.mobs.filter((m) => !m.minion);
        for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; this.pearls.push({ x: clamp(b.x + Math.cos(a) * 90, 60, MAP - 60), y: clamp(b.y + Math.sin(a) * 90, 60, MAP - 60), ph: i, gold: true }); }
        if (this.hearts < 3) { this.hearts++; this.text(p.x, p.y - 56, "+1 HARTJE", "#ff9cc2"); }
        for (let j = 0; j < 60; j++) this.burst(b.x + rand(-b.r, b.r), b.y + rand(-b.r, b.r), j % 3 ? BOSSES[b.id].col : "#fff2b0", 3, j % 2 ? "spark" : "bubble");
        this.ring(b.x, b.y, 20, 320, 0.9, BOSSES[b.id].col, 10);
        this.ring(b.x, b.y, 10, 220, 0.7, "#ffffff", 5);
        this.addShake(14);
        this.flash = { t: 0, life: 0.5, col: "255,242,176" };
        this.banner = { t: 0, title: "BOSS VERSLAGEN!", sub: `${BOSSES[b.id].name} zinkt naar de bodem en laat 10 gouden parels achter`, col: "#fff2b0" };
        this.sfx("bossDie");
        this.nextEvent = Math.max(this.nextEvent, this.dist + 40);
        this.progress("boss");
        this.ui();
      }
    }

    updateBoss(dt) {
      const b = this.boss, p = this.p, B = BOSSES[b.id];
      b.ph += dt; b.hurtT = Math.max(0, b.hurtT - dt); b.bashCd = Math.max(0, b.bashCd - dt);
      if (b.dead) { b.deadT += dt; b.y += 30 * dt; if (b.deadT > 1.8) this.boss = null; return; }
      const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
      const rage = b.hp <= b.max / 2;
      const sp = 1 + b.tier * 0.15 + (rage ? 0.2 : 0);
      const steer = (tx, ty, speed, k = 2) => {
        const l = Math.hypot(tx, ty) || 1;
        b.vx += ((tx / l) * speed - b.vx) * Math.min(1, dt * k);
        b.vy += ((ty / l) * speed - b.vy) * Math.min(1, dt * k);
      };
      // Moonstones: pick them up to fire a homing moonbeam at the boss
      b.stoneT -= dt;
      if (b.state !== "intro" && b.stoneT <= 0 && this.stones.length < 2) {
        b.stoneT = Math.max(4, 7 - b.tier);
        for (let i = 0; i < 20; i++) {
          const a = rand(0, TAU), r0 = rand(200, 420), x = clamp(p.x + Math.cos(a) * r0, 80, MAP - 80), y = clamp(p.y + Math.sin(a) * r0, 80, MAP - 80);
          if (!this.map.rocks.some((r) => dist2(x, y, r.x, r.y) < (r.r + 30) ** 2)) { this.stones.push({ x, y, ph: 0 }); break; }
        }
      }
      if (rage && !b.raged) {
        b.raged = true;
        this.text(b.x, b.y - b.r - 40, `${B.name} wordt woedend!`, B.col);
        this.ring(b.x, b.y, b.r, b.r * 3, 0.6, B.col, 8);
        this.addShake(8);
        this.sfx("boss");
        const kind = b.id === "jellyqueen" ? "jelly" : b.id === "sharkking" ? "shark" : "puffer";
        for (let i = 0; i < 2 + b.tier; i++) {
          this.spawnMob(kind);
          const m = this.mobs[this.mobs.length - 1];
          m.x = clamp(b.x + rand(-120, 120), 40, MAP - 40); m.y = clamp(b.y + rand(-120, 120), 40, MAP - 40); m.temp = true; m.minion = true;
        }
      }
      if (b.stun > 0) {
        b.stun -= dt;
        b.vx *= Math.pow(0.05, dt); b.vy *= Math.pow(0.05, dt);
      } else if (b.state === "intro") {
        b.st -= dt;
        steer(dx, dy, 40);
        if (b.st <= 0) { b.state = "roam"; b.st = 2; b.atk = 2; this.sfx("boss"); }
      } else if (b.id === "sharkking") {
        b.st -= dt;
        if (b.state === "roam") {
          steer(dx, dy, 105 * sp);
          if (b.st <= 0) { b.state = "aim"; b.st = Math.max(0.5, 0.9 - b.tier * 0.08 - (rage ? 0.15 : 0)); b.aimA = Math.atan2(dy, dx); }
        } else if (b.state === "aim") {
          b.vx *= Math.pow(0.02, dt); b.vy *= Math.pow(0.02, dt);
          const ta = Math.atan2(dy, dx); let da = ta - b.aimA; da = Math.atan2(Math.sin(da), Math.cos(da));
          if (b.st > 0.3) b.aimA += da * Math.min(1, dt * 4);
          if (b.st <= 0) { b.state = "charge"; b.st = 0.8; b.vx = Math.cos(b.aimA) * 760 * sp; b.vy = Math.sin(b.aimA) * 760 * sp; this.sfx("dash"); }
        } else if (b.state === "charge") {
          if (!this.reduced && Math.random() < 0.7) this.burst(b.x, b.y, "#d8fbff", 0.5, "bubble");
          if (b.st <= 0) { b.state = "roam"; b.st = rand(1.8, 2.8) - (rage ? 0.7 : 0); }
        } else if (b.state === "dizzy") {
          b.vx *= Math.pow(0.05, dt); b.vy *= Math.pow(0.05, dt);
          if (b.st <= 0) { b.state = "roam"; b.st = 1.5; }
        }
      } else if (b.id === "jellyqueen") {
        b.atk -= dt;
        if (b.state === "zap") {
          b.st -= dt;
          b.vx *= Math.pow(0.1, dt); b.vy *= Math.pow(0.1, dt);
          if (b.st <= 0) {
            b.state = "roam";
            this.ring(b.x, b.y, b.r, b.zapR, 0.35, "#e7b8ff", 8);
            for (let j = 0; j < 20; j++) this.burst(b.x + rand(-b.zapR, b.zapR) * 0.7, b.y + rand(-b.zapR, b.zapR) * 0.7, "#f3d6ff", 1.2, "spark");
            this.addShake(6); this.sfx("zap");
            if (d < b.zapR + p.r * 0.5) { if (this.shieldT > 0) this.shieldHit(b.x, b.y); else this.hurt("Koningin Kwal liet de bliksem los!"); }
          }
        } else {
          steer(dx, dy, (d > 200 ? 60 : -30) * sp, 1);
          if (b.atk <= 0) {
            b.atk = Math.max(1.4, 2.8 - b.tier * 0.25 - (rage ? 0.7 : 0));
            b.combo = (b.combo || 0) + 1;
            if (b.combo % 3 === 0) { b.state = "zap"; b.st = 1.15; b.zapR = 190 + b.tier * 20; this.sfx("event"); }
            else {
              const n = 10 + b.tier * 2 + (rage ? 4 : 0), off = b.combo * 0.37, v = 160 + b.tier * 20;
              for (let i = 0; i < n; i++) { const a = off + (i / n) * TAU; this.shots.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, life: 5, col: "#ff8ce0" }); }
              this.ring(b.x, b.y, b.r * 0.5, b.r * 1.4, 0.3, "#ff8ce0", 4);
              this.sfx("shoot");
            }
          }
        }
      } else if (b.id === "angler") {
        b.st -= dt; b.atk -= dt;
        if (b.state === "roam") {
          // Circle around Layla in the dark
          const want = 260, side = d > want ? 1 : -0.6;
          steer(dx * side - dy * 0.8, dy * side + dx * 0.8, 120 * sp, 1.5);
          if (b.atk <= 0) {
            b.combo = (b.combo || 0) + 1;
            if (b.combo % 2 === 0 || rage) {
              for (let i = 0; i < 2 + b.tier + (rage ? 1 : 0); i++) { const a = Math.atan2(dy, dx) + (i - 1) * 0.6; this.shots.push({ x: b.x, y: b.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 10, life: 4.5, col: "#ffe36a", homing: true }); }
              this.sfx("shoot");
            }
            b.state = "aim"; b.st = Math.max(0.5, 0.85 - b.tier * 0.07); b.atk = Math.max(1.6, 3 - b.tier * 0.25 - (rage ? 0.6 : 0));
          }
        } else if (b.state === "aim") {
          b.vx *= Math.pow(0.05, dt); b.vy *= Math.pow(0.05, dt);
          b.aimA = Math.atan2(dy, dx);
          if (b.st <= 0) { b.state = "charge"; b.st = 0.5; b.vx = Math.cos(b.aimA) * 820 * sp; b.vy = Math.sin(b.aimA) * 820 * sp; this.sfx("dash"); }
        } else if (b.state === "charge") {
          if (b.st <= 0) { b.state = "roam"; b.st = 1; }
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (Math.hypot(b.vx, b.vy) > 30) b.face = Math.atan2(b.vy, b.vx);
      const pre = { x: b.x, y: b.y };
      this.collideRocks(b);
      const bumped = Math.abs(pre.x - b.x) + Math.abs(pre.y - b.y) > 0.5;
      if (b.id === "sharkking" && b.state === "charge" && bumped) {
        b.state = "dizzy"; b.st = 2; b.vx = 0; b.vy = 0;
        this.addShake(10);
        this.text(b.x, b.y - b.r - 40, "Tegen de rots geknald!", "#fff2b0");
        this.damageBoss(1, "Bonk!");
        if (!this.boss || this.boss.dead) return;
      }
      // Contact with Layla
      if (b.state !== "intro" && d < b.r + p.r) {
        if (this.shieldT > 0) {
          if (b.bashCd <= 0) {
            b.bashCd = 0.9;
            b.vx = (-dx / d) * 420; b.vy = (-dy / d) * 420; b.stun = 0.6;
            if (b.state === "charge") b.state = "roam";
            p.vx = (dx / d) * 380; p.vy = (dy / d) * 380;
            this.shieldHit(b.x, b.y);
            this.damageBoss(1, "Schildstoot!");
          }
        } else {
          this.hurt(`${B.name} raakte Layla!`);
          p.vx = (dx / d) * 460; p.vy = (dy / d) * 460;
        }
      }
    }

    updateShots(dt) {
      const p = this.p;
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const sh = this.shots[i];
        sh.life -= dt;
        if (sh.homing) {
          const dx = p.x - sh.x, dy = p.y - sh.y, d = Math.hypot(dx, dy) || 1;
          sh.vx += ((dx / d) * 160 - sh.vx) * Math.min(1, dt * 1.2); sh.vy += ((dy / d) * 160 - sh.vy) * Math.min(1, dt * 1.2);
        }
        sh.x += sh.vx * dt; sh.y += sh.vy * dt;
        if (dist2(sh.x, sh.y, p.x, p.y) < (sh.r + p.r) ** 2) {
          if (this.shieldT > 0) { this.shieldHit(sh.x, sh.y); this.sfx("pop"); }
          else this.hurt(sh.homing ? "Een lichtbol van de lantaarnvis!" : "Een gifbol van Koningin Kwal!");
          for (let j = 0; j < 6; j++) this.burst(sh.x, sh.y, sh.col, 0.8, "spark");
          this.shots.splice(i, 1);
          if (this.mode !== "playing") return;
          continue;
        }
        if (sh.life <= 0 || sh.x < 0 || sh.y < 0 || sh.x > MAP || sh.y > MAP) this.shots.splice(i, 1);
      }
      // Moonstones and moonbeams
      for (let i = this.stones.length - 1; i >= 0; i--) {
        const st = this.stones[i];
        st.ph += dt;
        if (dist2(st.x, st.y, p.x, p.y) < (p.r + 20) ** 2) {
          this.stones.splice(i, 1);
          const b = this.boss, a = b ? Math.atan2(b.y - p.y, b.x - p.x) : 0;
          this.bolts.push({ x: p.x, y: p.y, vx: Math.cos(a + rand(-1.2, 1.2)) * 300, vy: Math.sin(a + rand(-1.2, 1.2)) * 300, t: 0 });
          this.text(p.x, p.y - 40, "MAANSTRAAL!", "#e6e1ff");
          this.ring(p.x, p.y, 10, 70, 0.4, "#e6e1ff", 4, true);
          this.sfx("ring");
        }
      }
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const bo = this.bolts[i], b = this.boss;
        bo.t += dt;
        if (!b || b.dead) { this.bolts.splice(i, 1); continue; }
        const dx = b.x - bo.x, dy = b.y - bo.y, d = Math.hypot(dx, dy) || 1, v = 420 + bo.t * 600;
        bo.vx += ((dx / d) * v - bo.vx) * Math.min(1, dt * 5); bo.vy += ((dy / d) * v - bo.vy) * Math.min(1, dt * 5);
        bo.x += bo.vx * dt; bo.y += bo.vy * dt;
        if (!this.reduced) this.burst(bo.x, bo.y, "#e6e1ff", 0.2, "spark");
        if (d < b.r + 10) { this.bolts.splice(i, 1); this.damageBoss(1, "Maanstraal!"); }
      }
    }
    text(x, y, s, color) { if (this.texts.length > 20) this.texts.shift(); this.texts.push({ x, y, s, color, t: 0 }); }

    sfx(kind) {
      try {
        const ac = (this.ac ||= new AudioContext());
        if (ac.state === "suspended") ac.resume();
        const now = ac.currentTime;
        const P = {
          pearl: [880, 1760, 0.12, 0.04, "sine"], gate: [330, 990, 0.8, 0.05, "triangle"], hurt: [300, 120, 0.25, 0.06, "sawtooth"],
          shield: [400, 900, 0.4, 0.04, "sine"], wave: [120, 480, 0.6, 0.06, "triangle"], boing: [500, 250, 0.12, 0.04, "sine"],
          eel: [200, 600, 0.2, 0.03, "square"], start: [440, 880, 0.3, 0.03, "triangle"],
          event: [220, 660, 0.9, 0.05, "triangle"], treasure: [660, 1980, 0.7, 0.05, "sine"], slam: [160, 40, 0.35, 0.09, "sawtooth"],
          pop: [900, 1400, 0.08, 0.04, "sine"], ready: [[660, 990, 0.12, 0.025, "sine"], [990, 1320, 0.14, 0.02, "sine", 0.08]],
          mission: [[523, 784, 0.18, 0.04, "triangle"], [784, 1047, 0.25, 0.04, "triangle", 0.12]],
          ring: [[740, 1480, 0.15, 0.04, "sine"], [1110, 2220, 0.12, 0.02, "sine", 0.05]], dash: [900, 200, 0.3, 0.04, "sawtooth"],
          zap: [[1200, 90, 0.3, 0.05, "square"], [90, 60, 0.3, 0.06, "sawtooth", 0.02]], shoot: [600, 300, 0.18, 0.03, "triangle"],
          boss: [[110, 70, 1, 0.08, "sawtooth"], [165, 100, 1, 0.05, "triangle", 0.1]], bossHit: [[260, 120, 0.18, 0.07, "square"], [520, 260, 0.12, 0.03, "sine"]],
          bossDie: [[220, 55, 1.2, 0.08, "sawtooth"], [440, 1760, 1, 0.05, "triangle", 0.4], [660, 2640, 0.9, 0.04, "sine", 0.6]],
        };
        // Skills get layered sounds
        P.shield = [[400, 900, 0.4, 0.04, "sine"], [800, 1800, 0.3, 0.02, "sine", 0.06], [1200, 2400, 0.2, 0.015, "triangle", 0.12]];
        P.wave = [[120, 480, 0.6, 0.06, "triangle"], [80, 50, 0.7, 0.06, "sawtooth"], [600, 1200, 0.35, 0.02, "sine", 0.15]];
        let tones = P[kind] || P.pearl;
        if (!Array.isArray(tones[0])) tones = [tones];
        for (const [f0, f1, dur, vol, type, delay = 0] of tones) {
          const t0 = now + delay, o = ac.createOscillator(), g = ac.createGain();
          o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
          g.gain.setValueAtTime(0.0001, now); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          o.connect(g).connect(ac.destination); o.start(now); o.stop(t0 + dur + 0.02);
        }
      } catch {}
    }

    ui() {
      const $ = (s) => this.root.querySelector(s);
      const p = this.p;
      if (!p) return;
      $("[data-hearts]").textContent = "♥".repeat(Math.max(0, this.hearts)) + "♡".repeat(Math.max(0, 3 - this.hearts));
      $("[data-o2]").style.width = `${p.o2}%`;
      $("[data-o2]").classList.toggle("is-low", p.o2 < 25);
      $("[data-level]").textContent = this.level;
      $("[data-pearls]").textContent = `${Math.min(this.got, this.need)}/${this.need}`;
      $("[data-zone]").textContent = levelName(this.level);
      $("[data-dist]").textContent = `${Math.floor(this.dist)} m`;
      const ms = $("[data-missions]");
      if (ms) {
        const html = this.missions.map((m) => {
          const done = m.got >= m.n;
          const prog = m.type === "boss" ? (this.boss && !this.boss.dead ? `${Math.ceil(this.boss.hp)}/${this.boss.max} HP` : done ? "✓" : "") : `${Math.floor(m.got)}/${m.n}`;
          return `<li class="${done ? "is-done" : ""}${m.type === "boss" ? " is-boss" : ""}"><span>${done ? "✓" : "◆"} ${MISSION_TXT[m.type](m.n)}</span><b>${prog}</b></li>`;
        }).join("");
        if (html !== this.lastMissionHtml) { ms.innerHTML = html; this.lastMissionHtml = html; }
      }
      const evEl = $("[data-event]");
      if (this.boss && !this.boss.dead) evEl.textContent = "BOSS!";
      else if (this.ev) evEl.textContent = `${EVENTS[this.ev.id].name} · ${Math.max(0, Math.ceil(this.ev.dur - this.ev.t))}s`;
      else evEl.textContent = this.dist < FIRST_EVENT ? `over ${Math.ceil(FIRST_EVENT - this.dist)} m` : `over ${Math.max(0, Math.ceil(this.nextEvent - this.dist))} m`;
      for (const [name, s] of Object.entries(SKILLS)) {
        const btn = $(`[data-skill=${name}]`);
        const t = this.skill[name];
        btn.style.setProperty("--cd", t > 0 ? t / s.cd : 0);
        btn.classList.toggle("is-ready", t <= 0);
        btn.querySelector(".lr-skill-cd").textContent = t > 0 ? t.toFixed(1) : "";
      }
      $("[data-best]").textContent = this.best.level ? `Record: niveau ${this.best.level} · ${this.best.pearls} parels · ${this.best.dist || 0} m` : "Nog geen duik gemaakt";
      const nl = this.level + 1, nextM = makeMissions(nl).filter((m) => m.type !== "boss").map((m) => MISSION_TXT[m.type](m.n).toLowerCase());
      $("[data-up-text]").textContent = `Je hebt ${levelName(this.level)} gehaald! Een extra hartje erbij. Volgend niveau: ${levelName(nl)} — ${needPearls(nl)} parels${nextM.length ? ", " + nextM.join(" en ") : ""}${isBossLevel(nl) ? `, en de boss ${BOSSES[bossFor(nl)].name} wacht op je!` : ", met meer en snellere zeedieren."}`;
      $("[data-over-best]").textContent = this.newBest ? "Nieuw record!" : `Record: niveau ${this.best.level}`;
      $("[data-act=pause]").textContent = this.mode === "paused" ? "Verder" : "Pauze";
    }

    // ----- Rendering -----
    draw(t) {
      const c = this.ctx, p = this.p, z = this.zoom;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const pal = palette(this.level);
      const bg = c.createLinearGradient(0, 0, 0, this.h);
      bg.addColorStop(0, pal.top); bg.addColorStop(1, pal.bot);
      c.fillStyle = bg; c.fillRect(0, 0, this.w, this.h);
      c.save();
      const shx = this.shake > 0 ? rand(-this.shake, this.shake) : 0, shy = this.shake > 0 ? rand(-this.shake, this.shake) : 0;
      c.translate(this.w / 2 + shx, this.h / 2 + shy); c.scale(z, z); c.translate(-this.cam.x, -this.cam.y);
      const vx0 = this.cam.x - this.w / 2 / z - 150, vx1 = this.cam.x + this.w / 2 / z + 150;
      const vy0 = this.cam.y - this.h / 2 / z - 150, vy1 = this.cam.y + this.h / 2 / z + 150;
      const vis = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;

      // Sand floor with light caustics
      c.fillStyle = pal.floor; c.fillRect(0, 0, MAP, MAP);
      // Sand flats and dark trenches
      for (const pa of this.map.patches) {
        if (pa.x + pa.rx < vx0 || pa.x - pa.rx > vx1 || pa.y + pa.rx < vy0 || pa.y - pa.rx > vy1) continue;
        c.fillStyle = pa.dark ? "rgba(0,8,20,.28)" : pal.patch;
        c.globalAlpha = pa.dark ? 1 : 0.55;
        c.beginPath(); c.ellipse(pa.x, pa.y, pa.rx, pa.ry, pa.a, 0, TAU); c.fill();
        if (!pa.dark) {
          c.strokeStyle = pal.sand; c.globalAlpha = 0.12; c.lineWidth = 3;
          for (let k = -2; k <= 2; k++) { c.beginPath(); c.ellipse(pa.x, pa.y + k * pa.ry * 0.3, pa.rx * (0.85 - Math.abs(k) * 0.15), 8, pa.a, 0, Math.PI); c.stroke(); }
        }
        c.globalAlpha = 1;
      }
      if (!this.reduced) {
        c.strokeStyle = "rgba(160,240,255,.06)"; c.lineWidth = 6;
        for (let i = Math.floor(vy0 / 120); i < vy1 / 120; i++) {
          c.beginPath();
          for (let x = Math.max(0, vx0); x < Math.min(MAP, vx1); x += 40) c.lineTo(x, i * 120 + Math.sin(x * 0.01 + t * 1.2 + i) * 22);
          c.stroke();
        }
      }
      // Kelp
      for (const k of this.map.kelp) {
        if (!vis(k.x, k.y)) continue;
        c.strokeStyle = "#1f7a5a"; c.lineWidth = 6; c.lineCap = "round";
        c.beginPath(); c.moveTo(k.x, k.y);
        for (let i = 1; i <= 6; i++) c.lineTo(k.x + Math.sin(t * 1.4 + k.ph + i * 0.6) * i * 3, k.y - (k.h * i) / 6);
        c.stroke();
      }
      // Sea currents: drifting streaks
      for (const cu of this.map.currents) {
        const ca = Math.cos(cu.a), sa = Math.sin(cu.a), nx = -sa, ny = ca;
        const mx = cu.x + ca * cu.len / 2, my = cu.y + sa * cu.len / 2;
        if (mx + cu.len < vx0 || mx - cu.len > vx1 || my + cu.len < vy0 || my - cu.len > vy1) continue;
        c.save(); c.translate(cu.x, cu.y); c.rotate(cu.a);
        c.fillStyle = "rgba(94,242,214,.06)"; c.fillRect(0, -cu.w / 2, cu.len, cu.w);
        c.restore();
        c.strokeStyle = "rgba(200,255,245,.35)"; c.lineWidth = 2; c.lineCap = "round";
        for (let i = 0; i < 16; i++) {
          const along = ((i * 97 + t * 160) % cu.len), side = ((i * 53) % cu.w) - cu.w / 2;
          const x = cu.x + ca * along + nx * side, y = cu.y + sa * along + ny * side;
          c.beginPath(); c.moveTo(x, y); c.lineTo(x - ca * 30, y - sa * 30); c.stroke();
        }
        // Arrow heads along the middle
        c.fillStyle = "rgba(200,255,245,.25)";
        for (let d = 120; d < cu.len; d += 240) {
          const x = cu.x + ca * d, y = cu.y + sa * d;
          c.save(); c.translate(x, y); c.rotate(cu.a); c.beginPath(); c.moveTo(16, 0); c.lineTo(-8, -12); c.lineTo(-2, 0); c.lineTo(-8, 12); c.fill(); c.restore();
        }
      }
      // Anemones with clownfish
      for (const an of this.map.anemones) {
        if (!vis(an.x, an.y)) continue;
        c.strokeStyle = an.col; c.lineWidth = 4; c.lineCap = "round";
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI / 2 + (i - 4) * 0.28, sw = Math.sin(t * 2 + an.ph + i) * 0.15;
          c.beginPath(); c.moveTo(an.x, an.y); c.quadraticCurveTo(an.x + Math.cos(a + sw) * 14, an.y + Math.sin(a + sw) * 14, an.x + Math.cos(a + sw * 2) * 24, an.y + Math.sin(a + sw * 2) * 24); c.stroke();
        }
        const fx = an.x + Math.cos(t * 1.3 + an.ph) * 22, fy = an.y - 18 + Math.sin(t * 2 + an.ph) * 6;
        c.fillStyle = "#ff8a2a"; c.beginPath(); c.ellipse(fx, fy, 6, 3.5, 0, 0, TAU); c.fill();
        c.fillStyle = "#fff"; c.fillRect(fx - 1, fy - 3.5, 2, 7);
      }
      // Seagrass meadows (Layla can hide here)
      for (const g of this.map.grass) {
        if (g.x + g.r < vx0 || g.x - g.r > vx1 || g.y + g.r < vy0 || g.y - g.r > vy1) continue;
        c.fillStyle = "rgba(40,120,70,.22)"; c.beginPath(); c.arc(g.x, g.y, g.r, 0, TAU); c.fill();
        c.strokeStyle = "#3fae6a"; c.lineWidth = 3; c.lineCap = "round";
        for (const b of g.blades) {
          const sw = Math.sin(t * 1.8 + b.ph) * 6;
          c.beginPath(); c.moveTo(b.x, b.y); c.quadraticCurveTo(b.x + sw * 0.5, b.y - b.h * 0.5, b.x + sw, b.y - b.h); c.stroke();
        }
      }
      // Shipwreck
      const wr = this.map.wreck;
      if (vis(wr.x, wr.y)) {
        c.save(); c.translate(wr.x, wr.y); c.rotate(wr.a);
        c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(10, 16, 130, 50, 0, 0, TAU); c.fill();
        c.fillStyle = "#5a3e28"; c.beginPath(); c.moveTo(-130, -30); c.lineTo(110, -38); c.quadraticCurveTo(150, 0, 110, 38); c.lineTo(-130, 30); c.closePath(); c.fill();
        c.strokeStyle = "#3a2818"; c.lineWidth = 4; for (let i = -100; i < 110; i += 26) { c.beginPath(); c.moveTo(i, -34); c.lineTo(i, 34); c.stroke(); }
        c.fillStyle = "#2a1c10"; c.beginPath(); c.arc(-20, 4, 16, 0, TAU); c.fill(); c.fillRect(30, -12, 34, 22);
        c.fillStyle = "#6e5236"; c.fillRect(-60, -6, 150, 8);
        c.strokeStyle = "#7a5a3a"; c.lineWidth = 7; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-90, -70); c.stroke();
        c.fillStyle = "rgba(220,220,200,.35)"; c.beginPath(); c.moveTo(-60, -44); c.lineTo(-96, -66); c.lineTo(-70, -20); c.fill();
        c.restore();
        c.fillStyle = "rgba(255,247,234,.8)"; c.font = "700 12px 'DM Sans', sans-serif"; c.textAlign = "center"; c.fillText("SCHEEPSWRAK", wr.x, wr.y - 70);
      }
      // Moon ruins floor circle
      const rc = this.map.ruinCenter;
      if (vis(rc.x, rc.y)) {
        c.strokeStyle = "rgba(200,190,255,.25)"; c.lineWidth = 6; c.beginPath(); c.arc(rc.x, rc.y, 150, 0, TAU); c.stroke();
        c.fillStyle = "rgba(200,190,255,.12)"; c.beginPath(); c.arc(rc.x, rc.y, 60, 0, TAU); c.fill();
        c.fillStyle = `rgba(230,225,255,${0.35 + 0.15 * Math.sin(t * 2)})`; c.beginPath(); c.arc(rc.x - 8, rc.y, 26, 0, TAU); c.fill();
        c.fillStyle = "rgba(200,190,255,.12)"; c.beginPath(); c.arc(rc.x + 4, rc.y - 4, 22, 0, TAU); c.fill();
      }
      // Giant clams
      for (const cl of this.map.clams) {
        if (!vis(cl.x, cl.y)) continue;
        const o = cl.open ? 1 : 0;
        cl.anim = (cl.anim || 0) + (o - (cl.anim || 0)) * 0.15;
        c.fillStyle = "#7a5cd6"; c.beginPath(); c.ellipse(cl.x, cl.y + 6, 30, 14, 0, 0, Math.PI); c.fill();
        if (cl.anim > 0.1 && cl.cd <= 0) { c.fillStyle = "#fff7ea"; c.shadowColor = "#ffd6f0"; c.shadowBlur = 16; c.beginPath(); c.arc(cl.x, cl.y + 2, 7, 0, TAU); c.fill(); c.shadowBlur = 0; }
        c.save(); c.translate(cl.x, cl.y + 4); c.rotate(-cl.anim * 0.7);
        c.fillStyle = "#9a7cf0"; c.beginPath(); c.ellipse(0, 0, 30, 14, 0, Math.PI, 0); c.fill();
        c.strokeStyle = "#5a3ca6"; c.lineWidth = 2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(i * 12, -12); c.stroke(); }
        c.restore();
      }
      // Corals
      for (const co of this.map.corals) {
        if (!vis(co.x, co.y)) continue;
        c.fillStyle = co.col; c.globalAlpha = 0.85;
        c.shadowColor = co.col; c.shadowBlur = this.reduced ? 0 : 10;
        if (co.kind === 0) for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(co.x + Math.cos(i * 1.3) * 10 * co.s, co.y + Math.sin(i * 1.3) * 7 * co.s, 7 * co.s, 0, TAU); c.fill(); }
        else if (co.kind === 1) { c.beginPath(); c.moveTo(co.x, co.y); for (let i = 0; i < 5; i++) { c.lineTo(co.x - 16 * co.s + i * 8 * co.s, co.y - (14 + (i % 2) * 12) * co.s); c.lineTo(co.x - 12 * co.s + i * 8 * co.s, co.y); } c.fill(); }
        else { c.beginPath(); c.ellipse(co.x, co.y, 16 * co.s, 8 * co.s, 0, Math.PI, 0); c.fill(); }
        c.shadowBlur = 0; c.globalAlpha = 1;
      }
      // Bubble vents
      for (const v of this.map.vents) {
        if (!vis(v.x, v.y)) continue;
        const g = c.createRadialGradient(v.x, v.y, 5, v.x, v.y, 90);
        g.addColorStop(0, "rgba(200,250,255,.35)"); g.addColorStop(1, "rgba(200,250,255,0)");
        c.fillStyle = g; c.beginPath(); c.arc(v.x, v.y, 90, 0, TAU); c.fill();
        c.fillStyle = "#3a5a66"; c.beginPath(); c.ellipse(v.x, v.y + 10, 26, 10, 0, 0, TAU); c.fill();
        c.strokeStyle = "rgba(220,250,255,.8)"; c.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const k = ((t * 0.6 + i / 6) % 1);
          c.beginPath(); c.arc(v.x + Math.sin(t * 3 + i) * 8, v.y - k * 110, 3 + k * 5, 0, TAU); c.stroke();
        }
        c.fillStyle = "rgba(220,250,255,.75)"; c.font = "700 12px 'DM Sans', sans-serif"; c.textAlign = "center";
        if (v.temp === undefined) c.fillText("LUCHT", v.x, v.y + 34);
      }
      // Gate
      const gt = this.map.gate;
      if (vis(gt.x, gt.y)) {
        c.save(); c.translate(gt.x, gt.y);
        c.fillStyle = this.gateOpen ? "rgba(255,214,240,.35)" : "rgba(80,60,120,.3)";
        c.beginPath(); c.arc(0, 0, 90 + Math.sin(t * 2) * 6, 0, TAU); c.fill();
        c.fillStyle = this.gateOpen ? "#ffd6f0" : "#8a7aa8";
        for (let i = 0; i < 9; i++) {
          const a = Math.PI + (i / 8) * Math.PI;
          c.save(); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, -60, 12, 30, 0, 0, TAU); c.fill(); c.restore();
        }
        c.fillStyle = this.gateOpen ? "#5ef2d6" : "#2a2240";
        c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.fill();
        if (this.gateOpen && !this.reduced) {
          c.strokeStyle = "#fff"; c.lineWidth = 3; c.rotate(t * 2);
          c.beginPath(); for (let j = 0; j <= 30; j++) { const q = j / 30, rr = 40 * q; c.lineTo(Math.cos(q * 9) * rr, Math.sin(q * 9) * rr); } c.stroke();
        }
        c.restore();
        c.fillStyle = "#fff"; c.font = "800 14px 'Barlow Condensed', sans-serif"; c.textAlign = "center";
        c.fillText(this.gateOpen ? "SCHELPPOORT · OPEN" : this.got < this.need ? `SCHELPPOORT · ${this.need - this.got} parels nodig` : "SCHELPPOORT · maak je opdracht af", gt.x, gt.y - 104);
      }
      // Rocks
      for (const r of this.map.rocks) {
        if (r.hidden || !vis(r.x, r.y)) continue;
        if (r.pillar) {
          c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(r.x + 8, r.y + 10, r.r, r.r * 0.7, 0, 0, TAU); c.fill();
          c.fillStyle = "#8f88b8"; c.beginPath(); c.arc(r.x, r.y, r.r, 0, TAU); c.fill();
          c.fillStyle = "#b8b2de"; c.beginPath(); c.arc(r.x, r.y, r.r * 0.72, 0, TAU); c.fill();
          c.strokeStyle = "#6e679a"; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.beginPath(); c.moveTo(r.x + Math.cos(a) * r.r * 0.72, r.y + Math.sin(a) * r.r * 0.72); c.lineTo(r.x + Math.cos(a) * r.r, r.y + Math.sin(a) * r.r); c.stroke(); }
          if (r.broken) { c.fillStyle = "#8f88b8"; c.fillRect(r.x + r.r * 0.6, r.y + 4, 40, 14); }
          else { c.fillStyle = "#e6e1ff"; c.font = "700 14px serif"; c.textAlign = "center"; c.fillText("☾", r.x, r.y + 5); }
          continue;
        }
        c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(r.x + 10, r.y + 14, r.r, r.r * 0.8, 0, 0, TAU); c.fill();
        c.fillStyle = "#2a3e52"; c.beginPath();
        for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, rr = r.r * (0.85 + 0.15 * Math.sin(i * 2.3 + r.s * 9)); c.lineTo(r.x + Math.cos(a) * rr, r.y + Math.sin(a) * rr); }
        c.closePath(); c.fill();
        c.fillStyle = "#3b5670"; c.beginPath(); c.arc(r.x - r.r * 0.25, r.y - r.r * 0.3, r.r * 0.45, 0, TAU); c.fill();
        if (this.map.eelRocks.includes(r) && this.level >= 3) { c.fillStyle = "#0a121c"; c.beginPath(); c.arc(r.x + r.r * 0.3, r.y + r.r * 0.2, 12, 0, TAU); c.fill(); }
      }
      // Whirlpool event
      if (this.whirl) {
        const wh = this.whirl, k = wh.spin;
        const g = c.createRadialGradient(wh.x, wh.y, 0, wh.x, wh.y, wh.r);
        g.addColorStop(0, `rgba(0,6,20,${0.85 * k})`); g.addColorStop(0.25, `rgba(10,40,80,${0.5 * k})`); g.addColorStop(1, "rgba(127,216,255,0)");
        c.fillStyle = g; c.beginPath(); c.arc(wh.x, wh.y, wh.r, 0, TAU); c.fill();
        c.lineCap = "round";
        for (let arm = 0; arm < 5; arm++) {
          c.strokeStyle = `rgba(200,240,255,${0.45 * k})`; c.lineWidth = 3;
          c.beginPath();
          for (let j = 0; j <= 40; j++) { const q = j / 40, a = arm * (TAU / 5) - t * 3 + q * 5, rr = wh.core + q * (wh.r - wh.core); c.lineTo(wh.x + Math.cos(a) * rr, wh.y + Math.sin(a) * rr); }
          c.stroke();
        }
        c.strokeStyle = `rgba(255,107,138,${0.5 + 0.3 * Math.sin(t * 8)})`; c.lineWidth = 3; c.setLineDash([8, 8]);
        c.beginPath(); c.arc(wh.x, wh.y, wh.core, 0, TAU); c.stroke(); c.setLineDash([]);
      }
      // Pearls
      for (const pr of this.pearls) {
        if (!vis(pr.x, pr.y)) continue;
        const bob = Math.sin(t * 3 + pr.ph) * 3 - (pr.fall || 0) * 160;
        if (pr.fall) { c.strokeStyle = `rgba(255,242,176,${0.5 * pr.fall})`; c.lineWidth = 3; c.beginPath(); c.moveTo(pr.x, pr.y + bob - 60); c.lineTo(pr.x, pr.y + bob); c.stroke(); }
        if (!pr.gold) { c.fillStyle = "#c9a6d8"; c.beginPath(); c.ellipse(pr.x, pr.y + 8, 14, 6, 0, 0, TAU); c.fill(); }
        c.fillStyle = pr.gold ? "#ffd36a" : "#fff7ea"; c.shadowColor = pr.gold ? "#ffb800" : "#ffd6f0"; c.shadowBlur = pr.gold ? 20 : 14;
        c.beginPath(); c.arc(pr.x, pr.y + bob, pr.gold ? 9 : 8, 0, TAU); c.fill(); c.shadowBlur = 0;
        c.fillStyle = "#fff"; c.beginPath(); c.arc(pr.x - 3, pr.y - 3 + bob, 2.5, 0, TAU); c.fill();
      }
      // Fish schools
      for (const sc of this.fish) {
        if (!vis(sc.x, sc.y)) continue;
        c.fillStyle = sc.col;
        for (const f of sc.fish) {
          const fx = sc.x + f.ox + Math.sin(t * 2 + f.ph) * 6, fy = sc.y + f.oy + Math.cos(t * 2.3 + f.ph) * 5;
          c.save(); c.translate(fx, fy); c.rotate(sc.dir || 0);
          c.beginPath(); c.ellipse(0, 0, 7, 3.5, 0, 0, TAU); c.fill();
          c.beginPath(); c.moveTo(-5, 0); c.lineTo(-11, -4 + Math.sin(t * 12 + f.ph) * 1.5); c.lineTo(-11, 4 + Math.sin(t * 12 + f.ph) * 1.5); c.fill();
          c.restore();
        }
      }
      // Treasure chest event
      if (this.chest) {
        const ch = this.chest, k = Math.min(1, ch.open * 2);
        c.save(); c.translate(ch.x, ch.y);
        const glow = c.createRadialGradient(0, 0, 10, 0, 0, 90);
        glow.addColorStop(0, `rgba(255,211,106,${0.5 + 0.2 * Math.sin(t * 4)})`); glow.addColorStop(1, "rgba(255,211,106,0)");
        c.fillStyle = glow; c.beginPath(); c.arc(0, 0, 90, 0, TAU); c.fill();
        c.fillStyle = "#7a4a1e"; c.fillRect(-26, -8, 52, 30);
        c.fillStyle = "#ffd36a"; c.fillRect(-26, 2, 52, 4); c.fillRect(-4, -8, 8, 16);
        c.save(); c.translate(0, -8); c.rotate(-k * 1.1);
        c.fillStyle = "#8a5a28"; c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-26, -20, 0, -20); c.quadraticCurveTo(26, -20, 26, 0); c.fill();
        c.fillStyle = "#ffd36a"; c.fillRect(-26, -3, 52, 3);
        c.restore(); c.restore();
        if (!ch.open) {
          c.fillStyle = "#ffd36a"; c.font = "800 14px 'Barlow Condensed', sans-serif"; c.textAlign = "center";
          c.fillText(`SCHATKIST · ${Math.max(0, Math.ceil(this.ev.dur - this.ev.t))}s`, ch.x, ch.y - 44);
        }
      }
      // Kraken tentacles: warning circle, then slam
      for (const tn of this.tentacles) {
        if (!tn.hit) {
          const k = tn.t / tn.warn;
          c.strokeStyle = `rgba(255,80,110,${0.4 + 0.5 * k})`; c.lineWidth = 3;
          c.beginPath(); c.arc(tn.x, tn.y, tn.r, 0, TAU); c.stroke();
          c.fillStyle = `rgba(255,80,110,${0.12 + 0.2 * k})`; c.beginPath(); c.arc(tn.x, tn.y, tn.r * k, 0, TAU); c.fill();
        } else {
          const k = clamp((tn.t - tn.warn) / 0.7, 0, 1);
          c.globalAlpha = 1 - k;
          c.strokeStyle = "#7a2a5a"; c.lineWidth = 30 * (1 - k * 0.4); c.lineCap = "round";
          c.beginPath(); c.moveTo(tn.x - 160, tn.y - 220); c.quadraticCurveTo(tn.x - 80, tn.y - 40, tn.x, tn.y); c.stroke();
          c.fillStyle = "#e29ac0"; for (let i = 1; i < 6; i++) { const q = i / 6; c.beginPath(); c.arc(tn.x - 160 * (1 - q) + 12, tn.y - 220 * (1 - q) * (1 - q * 0.4), 5, 0, TAU); c.fill(); }
          c.globalAlpha = 1;
        }
      }
      // Creatures
      for (const m of this.mobs) if (vis(m.x, m.y) || m.kind === "eel") this.drawMob(c, m, t);
      // Seahorse race rings
      if (this.rings) {
        const R = this.rings;
        c.setLineDash([6, 12]); c.strokeStyle = "rgba(255,207,90,.3)"; c.lineWidth = 2; c.beginPath();
        for (let i = R.i; i < R.list.length; i++) c.lineTo(R.list[i].x, R.list[i].y);
        c.stroke(); c.setLineDash([]);
        R.list.forEach((rg, i) => {
          if (rg.done) {
            if (rg.pop < 0.5) { c.globalAlpha = 1 - rg.pop * 2; c.strokeStyle = "#ffcf5a"; c.lineWidth = 6; c.beginPath(); c.arc(rg.x, rg.y, 46 + rg.pop * 120, 0, TAU); c.stroke(); c.globalAlpha = 1; }
            return;
          }
          const cur = i === R.i, rr = cur ? 46 + Math.sin(t * 6) * 4 : 36;
          c.globalAlpha = cur ? 1 : 0.45;
          c.strokeStyle = "#b8862a"; c.lineWidth = 12; c.beginPath(); c.arc(rg.x, rg.y, rr, 0, TAU); c.stroke();
          c.strokeStyle = "#ffcf5a"; c.lineWidth = 6; c.shadowColor = "#ffcf5a"; c.shadowBlur = cur && !this.reduced ? 18 : 0;
          c.beginPath(); c.arc(rg.x, rg.y, rr, 0, TAU); c.stroke(); c.shadowBlur = 0;
          c.fillStyle = "#fff7ea"; c.font = "800 18px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.fillText(String(i + 1), rg.x, rg.y + 6);
          c.globalAlpha = 1;
        });
      }
      // Swordfish lanes and falling rocks
      for (const hz of this.hazards) {
        if (hz.kind === "sword") {
          const ca = Math.cos(hz.a), sa = Math.sin(hz.a);
          if (hz.t < hz.warn) {
            const k = hz.t / hz.warn;
            c.save(); c.translate(hz.x0, hz.y0); c.rotate(hz.a);
            c.fillStyle = `rgba(255,90,70,${0.1 + 0.2 * k})`; c.fillRect(0, -26, hz.len, 52);
            c.strokeStyle = `rgba(255,140,100,${0.4 + 0.5 * k})`; c.lineWidth = 2; c.setLineDash([18, 12]); c.lineDashOffset = -t * 200;
            c.beginPath(); c.moveTo(0, 0); c.lineTo(hz.len, 0); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
            c.restore();
          } else {
            const q = clamp((hz.t - hz.warn) / 0.55, 0, 1), x = hz.x0 + ca * hz.len * q, y = hz.y0 + sa * hz.len * q;
            c.strokeStyle = "rgba(220,250,255,.5)"; c.lineWidth = 10; c.lineCap = "round";
            c.beginPath(); c.moveTo(x - ca * 220, y - sa * 220); c.lineTo(x, y); c.stroke();
            c.save(); c.translate(x, y); c.rotate(hz.a);
            c.fillStyle = "#3e6fa8"; c.beginPath(); c.ellipse(0, 0, 34, 10, 0, 0, TAU); c.fill();
            c.fillStyle = "#c9e4f2"; c.beginPath(); c.ellipse(2, 4, 26, 4, 0, 0, Math.PI); c.fill();
            c.strokeStyle = "#dbe6ea"; c.lineWidth = 3; c.beginPath(); c.moveTo(30, -1); c.lineTo(70, -1); c.stroke();
            c.fillStyle = "#2c4f80"; c.beginPath(); c.moveTo(-6, -8); c.lineTo(-20, -26); c.lineTo(10, -9); c.fill();
            c.beginPath(); c.moveTo(-32, 0); c.lineTo(-48, -16); c.lineTo(-42, 0); c.lineTo(-48, 16); c.fill();
            c.fillStyle = "#0b1a24"; c.beginPath(); c.arc(22, -3, 2.5, 0, TAU); c.fill();
            c.restore();
          }
        } else if (hz.kind === "rock") {
          const k = clamp(hz.t / hz.warn, 0, 1);
          if (!hz.hit) {
            c.fillStyle = `rgba(0,0,0,${0.15 + 0.3 * k})`; c.beginPath(); c.arc(hz.x, hz.y, hz.r * (0.4 + 0.6 * k), 0, TAU); c.fill();
            c.strokeStyle = `rgba(255,122,58,${0.4 + 0.5 * k})`; c.lineWidth = 3; c.beginPath(); c.arc(hz.x, hz.y, hz.r, 0, TAU); c.stroke();
            const fy = hz.y - (1 - k) * 360;
            c.fillStyle = "#5a2a1a"; c.shadowColor = "#ff7a3a"; c.shadowBlur = this.reduced ? 0 : 16;
            c.beginPath(); c.arc(hz.x, fy, 14 + k * 6, 0, TAU); c.fill(); c.shadowBlur = 0;
            c.fillStyle = "#ffb36a"; c.beginPath(); c.arc(hz.x - 4, fy - 4, 5, 0, TAU); c.fill();
          } else {
            const q = clamp((hz.t - hz.warn) / 0.6, 0, 1);
            c.globalAlpha = 1 - q; c.fillStyle = "#ff9a5a"; c.beginPath(); c.arc(hz.x, hz.y, hz.r * (0.6 + q), 0, TAU); c.fill(); c.globalAlpha = 1;
          }
        }
      }
      // Moonstones (boss fights)
      for (const st of this.stones) {
        const pulse = 1 + Math.sin(st.ph * 5) * 0.15;
        const g = c.createRadialGradient(st.x, st.y, 2, st.x, st.y, 46 * pulse);
        g.addColorStop(0, "rgba(230,225,255,.8)"); g.addColorStop(1, "rgba(230,225,255,0)");
        c.fillStyle = g; c.beginPath(); c.arc(st.x, st.y, 46 * pulse, 0, TAU); c.fill();
        c.fillStyle = "#f4f1ff"; c.beginPath(); c.arc(st.x, st.y, 13, 0, TAU); c.fill();
        c.fillStyle = "#b8b2de"; c.beginPath(); c.arc(st.x + 5, st.y - 3, 10, 0, TAU); c.fill();
        c.fillStyle = "#e6e1ff"; c.font = "700 11px 'DM Sans', sans-serif"; c.textAlign = "center"; c.fillText("MAANSTEEN", st.x, st.y + 32);
      }
      if (this.boss) this.drawBoss(c, this.boss, t);
      // Boss projectiles and moonbeams (additive glow)
      c.save(); c.globalCompositeOperation = "lighter";
      for (const sh of this.shots) {
        if (!vis(sh.x, sh.y)) continue;
        const fl = 1 + Math.sin(t * 20 + sh.x) * 0.15;
        c.globalAlpha = 0.35; c.fillStyle = sh.col; c.beginPath(); c.arc(sh.x, sh.y, sh.r * 2 * fl, 0, TAU); c.fill();
        c.globalAlpha = 1; c.beginPath(); c.arc(sh.x, sh.y, sh.r, 0, TAU); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(sh.x, sh.y, sh.r * 0.45, 0, TAU); c.fill();
      }
      for (const bo of this.bolts) {
        c.globalAlpha = 0.4; c.fillStyle = "#b8b2ff"; c.beginPath(); c.arc(bo.x, bo.y, 22, 0, TAU); c.fill();
        c.globalAlpha = 1; c.fillStyle = "#ffffff"; c.beginPath(); c.arc(bo.x, bo.y, 8, 0, TAU); c.fill();
      }
      c.restore();
      // Moon whale event
      if (this.whale) this.drawWhale(c, this.whale, t);
      // Waves
      for (const w of this.waves) {
        if (w.r <= 4) continue;
        const k = clamp(w.r / w.max, 0, 1), fade = (1 - k) * (w.echo ? 0.5 : 1);
        const inner = Math.max(0, w.r - 56 * (1 - k * 0.5));
        // Body of the wave: a translucent band that brightens towards the crest
        const g = c.createRadialGradient(w.x, w.y, inner, w.x, w.y, w.r + 8);
        g.addColorStop(0, "rgba(94,242,214,0)"); g.addColorStop(0.65, `rgba(47,183,201,${0.3 * fade})`);
        g.addColorStop(0.9, `rgba(200,255,248,${0.75 * fade})`); g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g; c.beginPath(); c.arc(w.x, w.y, w.r + 8, 0, TAU); c.arc(w.x, w.y, inner, 0, TAU, true); c.fill();
        // Wobbly foam crest
        c.strokeStyle = `rgba(255,255,255,${0.9 * fade})`; c.lineWidth = 2 + 5 * fade; c.lineJoin = "round";
        c.beginPath();
        for (let i = 0; i <= 56; i++) { const a = (i / 56) * TAU, rr = w.r + Math.sin(a * 9 + w.seed + w.t * 14) * 6 * fade + Math.sin(a * 4 - w.t * 9) * 3; c.lineTo(w.x + Math.cos(a) * rr, w.y + Math.sin(a) * rr); }
        c.closePath(); c.stroke();
        // Curling foam blobs riding the crest
        c.fillStyle = `rgba(255,255,255,${0.8 * fade})`;
        for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + w.seed + w.t * 1.5, rr = w.r - 6 + Math.sin(i * 3.1 + w.t * 10) * 4; c.beginPath(); c.arc(w.x + Math.cos(a) * rr, w.y + Math.sin(a) * rr, 2 + 3 * fade, 0, TAU); c.fill(); }
      }
      this.drawLayla(c, p, t);
      if (this.hidden) { c.fillStyle = "#b4ff8c"; c.font = "700 11px 'DM Sans', sans-serif"; c.textAlign = "center"; c.fillText("VERSTOPT", p.x, p.y + 34); }
      for (const q of this.particles) {
        if (q.kind === "spark") continue;
        const a = 1 - q.t / q.life;
        if (q.kind === "bubble") {
          c.globalAlpha = a * 0.9; c.strokeStyle = q.color; c.lineWidth = 1.5;
          c.beginPath(); c.arc(q.x, q.y, q.size, 0, TAU); c.stroke();
          c.fillStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.arc(q.x - q.size * 0.35, q.y - q.size * 0.35, q.size * 0.3, 0, TAU); c.fill();
        } else { c.globalAlpha = a; c.fillStyle = q.color; c.beginPath(); c.arc(q.x, q.y, q.size * (0.6 + a * 0.4), 0, TAU); c.fill(); }
      }
      c.save(); c.globalCompositeOperation = "lighter";
      for (const q of this.particles) {
        if (q.kind !== "spark") continue;
        const a = 1 - q.t / q.life;
        c.fillStyle = q.color;
        c.globalAlpha = a * 0.35; c.beginPath(); c.arc(q.x, q.y, q.size * 3, 0, TAU); c.fill();
        c.globalAlpha = a; c.beginPath(); c.arc(q.x, q.y, q.size, 0, TAU); c.fill();
      }
      // Ring effects
      for (const f of this.fx) {
        const k = f.t / f.life, e = 1 - (1 - k) ** 3, x = f.follow ? p.x : f.x, y = f.follow ? p.y : f.y;
        c.globalAlpha = (1 - k) * 0.9; c.strokeStyle = f.col; c.lineWidth = f.w * (1 - k) + 1;
        c.beginPath(); c.arc(x, y, Math.max(1, f.r0 + (f.r1 - f.r0) * e), 0, TAU); c.stroke();
      }
      c.restore();
      c.globalAlpha = 1;
      c.textAlign = "center"; c.font = "700 14px 'DM Sans', sans-serif";
      for (const tx of this.texts) { c.globalAlpha = 1 - tx.t / 1.1; c.fillStyle = "#001a2a"; c.fillText(tx.s, tx.x + 1, tx.y + 1); c.fillStyle = tx.color; c.fillText(tx.s, tx.x, tx.y); }
      c.globalAlpha = 1;
      c.strokeStyle = "rgba(94,242,214,.4)"; c.lineWidth = 14; c.strokeRect(-7, -7, MAP + 14, MAP + 14);
      c.restore();

      // Depth darkness with a glow around Layla
      const px = (p.x - this.cam.x) * z + this.w / 2, py = (p.y - this.cam.y) * z + this.h / 2;
      const dg = c.createRadialGradient(px, py, 90 * z, px, py, Math.max(this.w, this.h) * 0.7);
      const deep = Math.min(0.85, 0.45 + this.level * 0.06);
      dg.addColorStop(0, "rgba(2,10,30,0)"); dg.addColorStop(1, `rgba(2,10,30,${deep})`);
      c.fillStyle = dg; c.fillRect(0, 0, this.w, this.h);
      // Moonlight rays from the surface (fainter on deeper levels)
      if (!this.reduced) {
        const ra = Math.max(0.03, 0.12 - this.level * 0.018);
        c.save(); c.globalCompositeOperation = "lighter";
        for (let i = 0; i < 5; i++) {
          const x = ((i * 0.23 + 0.1 + Math.sin(t * 0.15 + i) * 0.04) % 1) * this.w - (this.cam.x * 0.05) % 200;
          const lg = c.createLinearGradient(0, 0, 0, this.h);
          lg.addColorStop(0, `rgba(200,240,255,${ra})`); lg.addColorStop(1, "rgba(200,240,255,0)");
          c.fillStyle = lg; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 70, 0); c.lineTo(x + 220, this.h); c.lineTo(x + 90, this.h); c.fill();
        }
        c.restore();
      }
      if (this.ev?.id === "kraken") {
        const k = clamp(Math.min(this.ev.t, this.ev.dur - this.ev.t), 0, 1);
        const ig = c.createRadialGradient(px, py, 60 * z, px, py, Math.max(this.w, this.h) * 0.5);
        ig.addColorStop(0, "rgba(10,0,20,0)"); ig.addColorStop(1, `rgba(10,0,20,${0.75 * k})`);
        c.fillStyle = ig; c.fillRect(0, 0, this.w, this.h);
      }
      const toScreen = (x, y) => [(x - this.cam.x) * z + this.w / 2, (y - this.cam.y) * z + this.h / 2];
      // Glowing night & the anglerfish: almost pitch dark, only glowing things shine through
      const angler = this.boss && this.boss.id === "angler" && !this.boss.dead;
      const darkK = this.ev?.id === "glow" ? clamp(Math.min(this.ev.t, this.ev.dur - this.ev.t), 0, 1) : angler ? 0.8 : 0;
      if (darkK > 0) {
        const ng = c.createRadialGradient(px, py, 70 * z, px, py, 260 * z);
        ng.addColorStop(0, "rgba(2,0,12,0)"); ng.addColorStop(1, `rgba(2,0,12,${0.9 * darkK})`);
        c.fillStyle = ng; c.fillRect(0, 0, this.w, this.h);
        c.save(); c.globalCompositeOperation = "lighter";
        for (const pr of this.pearls) {
          if (!pr.glow && !(angler && pr.gold)) continue;
          const [sx, sy] = toScreen(pr.x, pr.y);
          if (sx < -40 || sy < -40 || sx > this.w + 40 || sy > this.h + 40) continue;
          const gg = c.createRadialGradient(sx, sy, 0, sx, sy, 30 * z);
          gg.addColorStop(0, `rgba(210,170,255,${0.8 * darkK})`); gg.addColorStop(1, "rgba(210,170,255,0)");
          c.fillStyle = gg; c.beginPath(); c.arc(sx, sy, 30 * z, 0, TAU); c.fill();
        }
        if (angler) {
          const b = this.boss, la = b.face, fl = Math.cos(la) < 0 ? -1 : 1, ux = b.r + 34, uy = -28 * fl;
          const [lx, ly] = toScreen(b.x + Math.cos(la) * ux - Math.sin(la) * uy, b.y + Math.sin(la) * ux + Math.cos(la) * uy);
          const bright = b.state === "aim" ? 1 : 0.55 + 0.2 * Math.sin(t * 4);
          const lg = c.createRadialGradient(lx, ly, 0, lx, ly, 90 * z * bright);
          lg.addColorStop(0, `rgba(255,240,150,${bright})`); lg.addColorStop(1, "rgba(255,240,150,0)");
          c.fillStyle = lg; c.beginPath(); c.arc(lx, ly, 90 * z * bright, 0, TAU); c.fill();
          for (const sh of this.shots) { const [sx, sy] = toScreen(sh.x, sh.y); c.fillStyle = "rgba(255,227,106,.8)"; c.beginPath(); c.arc(sx, sy, sh.r * z * 1.4, 0, TAU); c.fill(); }
        }
        c.restore();
      }
      if (this.flash) {
        const k = 1 - this.flash.t / this.flash.life;
        const fg = c.createRadialGradient(px, py, 0, px, py, Math.max(this.w, this.h) * 0.6);
        fg.addColorStop(0, `rgba(${this.flash.col},${0.35 * k})`); fg.addColorStop(1, `rgba(${this.flash.col},0)`);
        c.fillStyle = fg; c.fillRect(0, 0, this.w, this.h);
      }
      if (this.ev?.id === "current" && !this.reduced) {
        const a = this.ev.a, ca = Math.cos(a), sa = Math.sin(a);
        c.strokeStyle = "rgba(200,255,245,.35)"; c.lineWidth = 2;
        for (let i = 0; i < 40; i++) {
          const ph = (i * 0.6180339) % 1, q = ((t * 0.9 + ph) % 1);
          const x = (((i * 137) % this.w) + ca * q * this.w + this.w) % this.w, y = (((i * 89) % this.h) + sa * q * this.h + this.h) % this.h;
          c.beginPath(); c.moveTo(x, y); c.lineTo(x - ca * 40, y - sa * 40); c.stroke();
        }
      }
      if (p.hurtT > 0) { c.fillStyle = `rgba(255,60,90,${p.hurtT})`; c.fillRect(0, 0, this.w, this.h); }
      if (p.o2 < 25 && Math.sin(t * 8) > 0) { c.strokeStyle = "rgba(255,90,110,.6)"; c.lineWidth = 10; c.strokeRect(5, 5, this.w - 10, this.h - 10); }
      // Floating plankton
      if (!this.reduced) {
        c.fillStyle = "rgba(180,255,240,.4)";
        for (const a of this.motes) {
          a.y -= (a.v / this.h) * 0.016; a.x += Math.sin(t + a.v) * 0.0004;
          if (a.y < 0) { a.y = 1; a.x = Math.random(); }
          c.fillRect(a.x * this.w, a.y * this.h, a.s * 2, a.s * 2);
        }
      }
      // Arrow to the gate when it is open
      if (this.gateOpen) {
        const a = Math.atan2(gt.y - p.y, gt.x - p.x);
        const ax = this.w / 2 + Math.cos(a) * Math.min(this.w, this.h) * 0.36, ay = this.h / 2 + Math.sin(a) * Math.min(this.w, this.h) * 0.36;
        c.save(); c.translate(ax, ay); c.rotate(a);
        c.fillStyle = "#ffd6f0"; c.shadowColor = "#ffd6f0"; c.shadowBlur = 12;
        c.beginPath(); c.moveTo(20, 0); c.lineTo(-10, -12); c.lineTo(-4, 0); c.lineTo(-10, 12); c.fill(); c.restore();
      }
      // Gold arrow to the treasure chest
      if (this.chest && !this.chest.open) {
        const ch = this.chest, a = Math.atan2(ch.y - p.y, ch.x - p.x);
        const ax = this.w / 2 + Math.cos(a) * Math.min(this.w, this.h) * 0.3, ay = this.h / 2 + Math.sin(a) * Math.min(this.w, this.h) * 0.3;
        c.save(); c.translate(ax, ay); c.rotate(a);
        c.fillStyle = "#ffd36a"; c.shadowColor = "#ffd36a"; c.shadowBlur = 12;
        c.beginPath(); c.moveTo(20, 0); c.lineTo(-10, -12); c.lineTo(-4, 0); c.lineTo(-10, 12); c.fill(); c.restore();
      }
      // Arrow to the next seahorse ring and to the boss when it is off screen
      if (this.rings && this.rings.list[this.rings.i]) { const rg = this.rings.list[this.rings.i]; this.drawArrow(c, rg.x, rg.y, "#ffcf5a", 0.26); }
      if (this.boss && !this.boss.dead) {
        const [bx, by] = toScreen(this.boss.x, this.boss.y);
        if (bx < 0 || by < 0 || bx > this.w || by > this.h) this.drawArrow(c, this.boss.x, this.boss.y, BOSSES[this.boss.id].col, 0.4);
      }
      for (const st of this.stones) { const [sx, sy] = toScreen(st.x, st.y); if (sx < 0 || sy < 0 || sx > this.w || sy > this.h) this.drawArrow(c, st.x, st.y, "#e6e1ff", 0.22); }
      this.drawMinimap(c);
      this.drawBossBar(c, t);
      this.drawBanner(c);
      if (this.joy) {
        const j = this.joy, l = Math.min(50, Math.hypot(j.dx, j.dy)), a = Math.atan2(j.dy, j.dx);
        c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 3; c.beginPath(); c.arc(j.x, j.y, 50, 0, TAU); c.stroke();
        c.fillStyle = "rgba(94,242,214,.6)"; c.beginPath(); c.arc(j.x + Math.cos(a) * l, j.y + Math.sin(a) * l, 20, 0, TAU); c.fill();
      }
    }

    drawArrow(c, tx, ty, col, rad) {
      const p = this.p, a = Math.atan2(ty - p.y, tx - p.x);
      const ax = this.w / 2 + Math.cos(a) * Math.min(this.w, this.h) * rad, ay = this.h / 2 + Math.sin(a) * Math.min(this.w, this.h) * rad;
      c.save(); c.translate(ax, ay); c.rotate(a);
      c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 12;
      c.beginPath(); c.moveTo(20, 0); c.lineTo(-10, -12); c.lineTo(-4, 0); c.lineTo(-10, 12); c.fill(); c.restore();
    }

    drawBossBar(c, t) {
      const b = this.boss;
      if (!b) return;
      const B = BOSSES[b.id], wide = this.w >= 640;
      const bw = wide ? Math.min(420, this.w - 400) : this.w - 40, x = (this.w - bw) / 2, y = wide ? this.h - 44 : this.h - 200;
      const k = b.dead ? clamp(1 - b.deadT / 1.8, 0, 1) : b.state === "intro" ? clamp(1 - b.st / 2.5 + 0.3, 0, 1) : 1;
      c.save(); c.globalAlpha = k;
      c.fillStyle = "rgba(2,14,30,.82)"; c.fillRect(x - 6, y - 22, bw + 12, 40);
      c.font = "800 14px 'Barlow Condensed', sans-serif"; c.textAlign = "left"; c.fillStyle = B.col;
      c.fillText(`${B.name.toUpperCase()}${b.hp <= b.max / 2 && !b.dead ? " · WOEDEND" : ""}`, x, y - 6);
      c.textAlign = "right"; c.fillStyle = "#e8fbff"; c.fillText(`${Math.ceil(b.hp)} / ${b.max}`, x + bw, y - 6);
      c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(x, y, bw, 10);
      b.shownHp = b.shownHp === undefined ? b.hp : b.shownHp + (b.hp - b.shownHp) * 0.08;
      c.fillStyle = "#fff2b0"; c.fillRect(x, y, bw * (b.shownHp / b.max), 10);
      const g = c.createLinearGradient(x, 0, x + bw, 0); g.addColorStop(0, B.col); g.addColorStop(1, "#ffffff");
      c.fillStyle = g; c.fillRect(x, y, bw * (b.hp / b.max), 10);
      if (b.hurtT > 0) { c.fillStyle = `rgba(255,255,255,${b.hurtT * 2})`; c.fillRect(x, y, bw, 10); }
      c.restore();
    }

    drawBoss(c, b, t) {
      const B = BOSSES[b.id];
      const alpha = b.dead ? clamp(1 - b.deadT / 1.8, 0, 1) : b.state === "intro" ? clamp(1 - b.st / 2.5 + 0.2, 0, 1) : 1;
      // Telegraphs
      if (!b.dead && b.state === "aim" && (b.id === "sharkking" || b.id === "angler")) {
        const pulse = 0.4 + 0.4 * Math.sin(t * 24);
        c.save(); c.translate(b.x, b.y); c.rotate(b.aimA);
        c.fillStyle = `rgba(255,70,90,${0.12 + 0.12 * pulse})`; c.fillRect(0, -b.r * 0.8, b.id === "angler" ? 420 : 640, b.r * 1.6);
        c.strokeStyle = `rgba(255,120,130,${0.5 + pulse * 0.4})`; c.lineWidth = 3; c.setLineDash([16, 10]); c.lineDashOffset = -t * 260;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(b.id === "angler" ? 420 : 640, 0); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
        c.restore();
      }
      if (!b.dead && b.state === "zap") {
        const k = 1 - b.st / 1.15;
        c.fillStyle = `rgba(200,120,255,${0.08 + 0.2 * k})`; c.beginPath(); c.arc(b.x, b.y, b.zapR, 0, TAU); c.fill();
        c.strokeStyle = `rgba(231,184,255,${0.5 + 0.5 * k})`; c.lineWidth = 3 + k * 3; c.beginPath(); c.arc(b.x, b.y, b.zapR, 0, TAU); c.stroke();
        c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + t * 3; c.beginPath(); c.moveTo(b.x, b.y);
          for (let j = 1; j <= 5; j++) c.lineTo(b.x + Math.cos(a + rand(-0.2, 0.2)) * b.zapR * k * (j / 5), b.y + Math.sin(a + rand(-0.2, 0.2)) * b.zapR * k * (j / 5));
          c.stroke();
        }
      }
      c.save(); c.translate(b.x, b.y);
      c.globalAlpha = alpha;
      c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.ellipse(10, b.r * 0.9, b.r * 1.3, b.r * 0.35, 0, 0, TAU); c.fill();
      if (b.dead) c.rotate(b.deadT * 1.4);
      const hurt = b.hurtT > 0 && Math.sin(t * 60) > 0;
      if (b.id === "sharkking") {
        c.rotate(b.face);
        const flip = Math.cos(b.face) < 0 ? -1 : 1;
        c.scale(1.9, 1.9 * flip);
        const tail = Math.sin(b.ph * (b.state === "charge" ? 18 : 7)) * 0.35;
        c.fillStyle = hurt ? "#ffffff" : "#3e5a70";
        c.save(); c.translate(-26, 0); c.rotate(tail); c.beginPath(); c.moveTo(0, 0); c.lineTo(-20, -16); c.lineTo(-13, 0); c.lineTo(-20, 16); c.fill(); c.restore();
        c.beginPath(); c.ellipse(0, 0, 32, 12.5, 0, 0, TAU); c.fill();
        c.fillStyle = hurt ? "#ffffff" : "#2f475a"; c.beginPath(); c.moveTo(-4, -10); c.lineTo(-12, -25); c.lineTo(8, -10); c.fill();
        c.fillStyle = "#dbe6ea"; c.beginPath(); c.ellipse(4, 4, 24, 6, 0, 0, Math.PI); c.fill();
        // Scar and angry eye
        c.strokeStyle = "#c9d6de"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(8, -9); c.lineTo(14, -2); c.moveTo(10, -9); c.lineTo(9, -4); c.stroke();
        c.fillStyle = b.state === "aim" || b.state === "charge" ? "#ff4a5a" : "#0b1a24"; c.beginPath(); c.arc(20, -3, 2.6, 0, TAU); c.fill();
        c.strokeStyle = "#0b1a24"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(16, -7); c.lineTo(23, -5); c.stroke();
        c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(16, 5); for (let i = 0; i < 6; i++) c.lineTo(16 + i * 3, i % 2 ? 9 : 5); c.stroke();
        // Golden crown on the dorsal fin
        c.fillStyle = "#ffd36a"; c.beginPath(); c.moveTo(-10, -24); c.lineTo(-12, -32); c.lineTo(-7, -27); c.lineTo(-3, -34); c.lineTo(0, -27); c.lineTo(5, -32); c.lineTo(4, -23); c.closePath(); c.fill();
        c.fillStyle = "#ff6b8a"; c.beginPath(); c.arc(-3, -28, 1.5, 0, TAU); c.fill();
      } else if (b.id === "jellyqueen") {
        const pulse = 1 + Math.sin(b.ph * 2.6) * 0.1, R = b.r;
        c.lineCap = "round";
        for (let i = 0; i < 9; i++) {
          c.strokeStyle = i % 2 ? "rgba(255,160,230,.75)" : "rgba(200,140,255,.7)"; c.lineWidth = i % 3 === 0 ? 5 : 3;
          c.beginPath(); const x0 = -R * 0.8 + (i / 8) * R * 1.6; c.moveTo(x0, 6);
          for (let j = 1; j <= 8; j++) c.lineTo(x0 + Math.sin(b.ph * 2.4 + j * 0.7 + i) * (4 + j * 1.5), 6 + j * 13);
          c.stroke();
        }
        const g = c.createRadialGradient(-R * 0.2, -R * 0.5, 4, 0, 0, R * 1.1);
        g.addColorStop(0, hurt ? "#ffffff" : "#ffd6f5"); g.addColorStop(0.6, hurt ? "#ffffff" : "rgba(255,120,220,.85)"); g.addColorStop(1, "rgba(160,90,240,.85)");
        c.fillStyle = g; c.shadowColor = "#ff8ce0"; c.shadowBlur = this.reduced ? 0 : 30;
        c.beginPath(); c.ellipse(0, 0, R * pulse, (R * 0.78) / pulse, 0, Math.PI, 0); c.quadraticCurveTo(0, 18, -R * pulse, 0); c.fill(); c.shadowBlur = 0;
        c.fillStyle = "rgba(255,255,255,.45)"; c.beginPath(); c.ellipse(-R * 0.35, -R * 0.45, R * 0.2, R * 0.1, -0.5, 0, TAU); c.fill();
        // Pearl crown
        for (let i = -2; i <= 2; i++) { c.fillStyle = "#fff7ea"; c.beginPath(); c.arc(i * 12, -R * 0.78 / pulse - 6 - (2 - Math.abs(i)) * 5, 4 + (i === 0 ? 2 : 0), 0, TAU); c.fill(); }
        c.fillStyle = "#3a1050"; c.beginPath(); c.arc(-14, -16, 4, 0, TAU); c.arc(14, -16, 4, 0, TAU); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(-13, -17, 1.4, 0, TAU); c.arc(15, -17, 1.4, 0, TAU); c.fill();
      } else if (b.id === "angler") {
        const flip = Math.cos(b.face) < 0 ? -1 : 1;
        c.rotate(b.face); c.scale(1, flip);
        const show = b.state === "roam" ? 0.55 : 1;
        c.globalAlpha = alpha * show;
        const R = b.r;
        c.fillStyle = hurt ? "#ffffff" : "#2a2040";
        c.save(); c.translate(-R * 0.9, 0); c.rotate(Math.sin(b.ph * 6) * 0.3); c.beginPath(); c.moveTo(0, 0); c.lineTo(-30, -22); c.lineTo(-22, 0); c.lineTo(-30, 22); c.fill(); c.restore();
        c.beginPath(); c.ellipse(0, 0, R, R * 0.78, 0, 0, TAU); c.fill();
        c.fillStyle = "#3a2e58"; c.beginPath(); c.ellipse(-8, -10, R * 0.6, R * 0.35, 0, 0, TAU); c.fill();
        // Huge mouth with teeth
        const open = b.state === "charge" ? 1 : b.state === "aim" ? 0.7 : 0.35 + 0.1 * Math.sin(b.ph * 3);
        c.fillStyle = "#12001a"; c.beginPath(); c.moveTo(R * 0.2, 0); c.lineTo(R * 1.05, -R * 0.45 * open); c.lineTo(R * 1.05, R * 0.55 * open); c.closePath(); c.fill();
        c.fillStyle = "#f2efe0";
        for (let i = 0; i < 5; i++) {
          const q = 0.35 + i * 0.16;
          c.beginPath(); c.moveTo(R * q, -R * 0.42 * open * q); c.lineTo(R * (q + 0.05), -R * 0.42 * open * q + 9); c.lineTo(R * (q + 0.1), -R * 0.42 * open * (q + 0.1)); c.fill();
          c.beginPath(); c.moveTo(R * q, R * 0.5 * open * q); c.lineTo(R * (q + 0.05), R * 0.5 * open * q - 9); c.lineTo(R * (q + 0.1), R * 0.5 * open * (q + 0.1)); c.fill();
        }
        c.fillStyle = "#e8f0ff"; c.beginPath(); c.arc(R * 0.35, -R * 0.42, 6, 0, TAU); c.fill();
        c.fillStyle = "#000"; c.beginPath(); c.arc(R * 0.37, -R * 0.42, 3, 0, TAU); c.fill();
        // Lure on a stalk
        c.globalAlpha = alpha;
        const lx = R + 34, ly = -28 * flip * flip, sw = Math.sin(t * 3) * 6;
        c.strokeStyle = "#3a2e58"; c.lineWidth = 3; c.beginPath(); c.moveTo(R * 0.1, -R * 0.7); c.quadraticCurveTo(R * 0.6, -R * 1.5 + sw, lx, ly + sw); c.stroke();
        const bright = b.state === "aim" ? 1 : 0.6 + 0.25 * Math.sin(t * 4);
        c.fillStyle = `rgba(255,240,150,${bright})`; c.shadowColor = "#ffe36a"; c.shadowBlur = this.reduced ? 0 : 30 * bright;
        c.beginPath(); c.arc(lx, ly + sw, 8 + bright * 3, 0, TAU); c.fill(); c.shadowBlur = 0;
      }
      c.restore();
      if (!b.dead && (b.stun > 0 || b.state === "dizzy")) {
        c.fillStyle = "#fff2b0";
        for (let i = 0; i < 4; i++) { const a = t * 6 + (i * TAU) / 4; c.font = "16px sans-serif"; c.textAlign = "center"; c.fillText("★", b.x + Math.cos(a) * (b.r * 0.8), b.y - b.r - 14 + Math.sin(a) * 6); }
      }
    }

    drawLayla(c, p, t) {
      c.save(); c.translate(p.x, p.y);
      if (p.inv > 0 && Math.sin(t * 30) > 0 && this.shieldT <= 0) c.globalAlpha = 0.5;
      else if (this.hidden) c.globalAlpha = 0.6;
      const right = Math.cos(p.face) >= 0;
      // Soft sea-guardian glow
      if (!this.reduced) {
        const ag = c.createRadialGradient(0, 0, 4, 0, 0, 46);
        ag.addColorStop(0, "rgba(159,243,255,.22)"); ag.addColorStop(1, "rgba(159,243,255,0)");
        c.fillStyle = ag; c.beginPath(); c.arc(0, 0, 46, 0, TAU); c.fill();
      }
      // Tidal wave cast: a water vortex swirls around Layla while she spins
      if (p.spinT > 0) {
        const k = p.spinT / 0.5;
        c.save(); c.rotate(-t * 14);
        c.lineCap = "round";
        for (let i = 0; i < 3; i++) {
          c.strokeStyle = `rgba(${i === 1 ? "255,255,255" : "94,242,214"},${0.85 * k})`; c.lineWidth = 4 * k + 1;
          c.beginPath(); c.arc(0, 0, 26 + i * 8 + (1 - k) * 20, i * 2.1, i * 2.1 + 2.4); c.stroke();
        }
        c.restore();
      }
      c.save();
      if (p.spinT > 0) c.rotate((1 - p.spinT / 0.5) * TAU * (right ? 1 : -1));
      c.scale(right ? 1 : -1, 1);
      const kick = Math.sin(p.swim) * 0.4;
      // Fin tail (sea-guardian swim fins)
      c.fillStyle = "#2fb7c9";
      c.save(); c.translate(-14, 6); c.rotate(kick);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-18, -14, -28, -6); c.quadraticCurveTo(-20, 2, -28, 10); c.quadraticCurveTo(-16, 10, 0, 4); c.fill(); c.restore();
      // Body
      c.fillStyle = "#7a5cd6"; c.beginPath(); c.ellipse(0, 4, 16, 10, 0, 0, TAU); c.fill();
      c.fillStyle = "#ffd6f0"; c.fillRect(-10, 2, 20, 2.5);
      // Head
      c.fillStyle = "#c98e6a"; c.beginPath(); c.arc(14, -6, 10, 0, TAU); c.fill();
      // Flowing teal hair
      c.fillStyle = "#2fb7c9";
      c.beginPath(); c.arc(14, -9, 10.5, Math.PI * 0.95, Math.PI * 2.05); c.fill();
      c.beginPath(); c.moveTo(6, -12); c.quadraticCurveTo(-10, -16 + Math.sin(t * 4) * 3, -18, -8 + Math.sin(t * 4 + 1) * 4); c.quadraticCurveTo(-6, -6, 6, -4); c.fill();
      c.fillStyle = "#ffd6f0"; c.beginPath(); c.moveTo(16, -19); c.lineTo(19, -25); c.lineTo(21, -18); c.fill();
      c.fillStyle = "#1b2340"; c.beginPath(); c.arc(18, -6, 1.8, 0, TAU); c.fill();
      c.fillStyle = "#ff9cc2"; c.globalAlpha *= 0.6; c.beginPath(); c.arc(17, -2, 2.5, 0, TAU); c.fill();
      c.restore();
      // Bubble shield
      if (this.shieldT > 0) {
        const k = Math.min(1, this.shieldT);
        // Pop-in with a little overshoot, a wobble while swimming, a ripple on every hit and a flicker before it bursts
        const grow = clamp((SKILLS.shield.dur - this.shieldT) / 0.25, 0, 1);
        const pop = 1 + Math.sin(grow * Math.PI) * 0.18;
        const hit = (this.shieldHitT || 0) / 0.3;
        const R = (40 + Math.sin(t * 6) * 2 + hit * 7) * (0.5 + 0.5 * grow) * pop;
        c.globalAlpha = this.shieldT < 1 && Math.sin(t * 28) > 0 ? 0.45 : 1;
        const sw = Math.sin(t * 5) * 0.05 + Math.min(0.12, Math.hypot(p.vx, p.vy) / 2500);
        c.save(); c.rotate(p.face); c.scale(1 + sw, 1 - sw); c.rotate(-p.face);
        const g = c.createRadialGradient(-R * 0.3, -R * 0.35, 3, 0, 0, R);
        g.addColorStop(0, `rgba(255,255,255,${0.4 * k})`); g.addColorStop(0.65, `rgba(159,243,255,${0.1 * k})`); g.addColorStop(0.9, `rgba(159,243,255,${(0.4 + hit * 0.3) * k})`); g.addColorStop(1, `rgba(220,250,255,${0.7 * k})`);
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
        // Iridescent soap-bubble rim
        c.lineWidth = 3.5;
        for (let i = 0; i < 6; i++) {
          c.strokeStyle = `hsla(${(t * 120 + i * 60) % 360},100%,78%,${0.6 * k})`;
          c.beginPath(); c.arc(0, 0, R - 2, t * 1.6 + (i * TAU) / 6, t * 1.6 + ((i + 1) * TAU) / 6); c.stroke();
        }
        c.strokeStyle = `rgba(255,255,255,${0.55 + 0.45 * hit})`; c.lineWidth = 1.5 + hit * 3;
        c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
        // Highlights
        c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.ellipse(-R * 0.4, -R * 0.45, R * 0.24, R * 0.1, -0.75, 0, TAU); c.fill();
        c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.arc(R * 0.45, R * 0.4, R * 0.06, 0, TAU); c.fill();
        c.restore();
        // Tiny bubbles orbiting the shield
        c.strokeStyle = `rgba(220,250,255,${0.85 * k})`; c.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) { const a = t * 2.2 + (i * TAU) / 6; c.beginPath(); c.arc(Math.cos(a) * (R + 9), Math.sin(a) * (R + 7), 2.5 + (i % 3), 0, TAU); c.stroke(); }
      }
      c.restore();
    }

    drawMob(c, m, t) {
      c.save(); c.translate(m.x, m.y);
      if (m.stun > 0) c.globalAlpha = 0.75;
      if (m.kind === "jelly") {
        const pulse = 1 + Math.sin(m.ph * 3) * 0.12;
        c.strokeStyle = "rgba(255,160,230,.7)"; c.lineWidth = 2;
        for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-10 + i * 5, 4); for (let j = 1; j <= 5; j++) c.lineTo(-10 + i * 5 + Math.sin(m.ph * 3 + j + i) * 4, 4 + j * 7); c.stroke(); }
        c.fillStyle = "rgba(255,140,220,.75)"; c.shadowColor = "#ff8ce0"; c.shadowBlur = this.reduced ? 0 : 16;
        c.beginPath(); c.ellipse(0, 0, 18 * pulse, 14 / pulse, 0, Math.PI, 0); c.closePath(); c.fill(); c.shadowBlur = 0;
        c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.arc(-5, -6, 3, 0, TAU); c.fill();
      } else if (m.kind === "shark") {
        const a = Math.atan2(m.vy, m.vx);
        c.rotate(a);
        const tail = Math.sin(m.ph * 8) * 0.3;
        c.fillStyle = "#5d7a8f";
        c.save(); c.translate(-26, 0); c.rotate(tail); c.beginPath(); c.moveTo(0, 0); c.lineTo(-18, -14); c.lineTo(-12, 0); c.lineTo(-18, 14); c.fill(); c.restore();
        c.beginPath(); c.ellipse(0, 0, 32, 12, 0, 0, TAU); c.fill();
        c.fillStyle = "#4a6578"; c.beginPath(); c.moveTo(-4, -10); c.lineTo(-12, -24); c.lineTo(8, -10); c.fill();
        c.fillStyle = "#dbe6ea"; c.beginPath(); c.ellipse(4, 4, 24, 6, 0, 0, Math.PI); c.fill();
        c.fillStyle = "#0b1a24"; c.beginPath(); c.arc(20, -3, 2.5, 0, TAU); c.fill();
        c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(18, 5); for (let i = 0; i < 5; i++) c.lineTo(18 + i * 3, i % 2 ? 8 : 5); c.stroke();
      } else if (m.kind === "puffer") {
        const r = m.r;
        if (m.puff > 0.2) {
          c.strokeStyle = "#c9a23a"; c.lineWidth = 2;
          for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + 8 * m.puff), Math.sin(a) * (r + 8 * m.puff)); c.stroke(); }
        }
        c.fillStyle = "#f2c94c"; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
        c.fillStyle = "#fff2c0"; c.beginPath(); c.ellipse(0, r * 0.35, r * 0.7, r * 0.45, 0, 0, TAU); c.fill();
        c.fillStyle = "#1b2340"; c.beginPath(); c.arc(r * 0.35, -r * 0.2, 2.6, 0, TAU); c.arc(-r * 0.35, -r * 0.2, 2.6, 0, TAU); c.fill();
        c.fillStyle = "#e8933a"; c.beginPath(); c.arc(0, r * 0.2, 2.5, 0, TAU); c.fill();
      } else if (m.kind === "eel") {
        c.restore(); c.save();
        if ((m.ext || 0) > 0.02) {
          const rk = m.rock, sx = rk.x + Math.cos(m.a) * rk.r * 0.6, sy = rk.y + Math.sin(m.a) * rk.r * 0.6;
          c.strokeStyle = "#3f6b3a"; c.lineWidth = 14; c.lineCap = "round";
          c.beginPath(); c.moveTo(sx, sy);
          const nx = -Math.sin(m.a), ny = Math.cos(m.a);
          for (let i = 1; i <= 8; i++) {
            const q = i / 8, w = Math.sin(q * 8 + t * 10) * 8;
            c.lineTo(sx + (m.x - sx) * q + nx * w, sy + (m.y - sy) * q + ny * w);
          }
          c.stroke();
          c.fillStyle = "#4f8a4a"; c.beginPath(); c.arc(m.x, m.y, 10, 0, TAU); c.fill();
          c.fillStyle = "#ffe36a"; c.beginPath(); c.arc(m.x + Math.cos(m.a) * 3, m.y + Math.sin(m.a) * 3 - 3, 2.5, 0, TAU); c.fill();
        }
      }
      c.restore();
      if (m.stun > 0) {
        c.fillStyle = "#9ff3ff";
        for (let i = 0; i < 3; i++) { const a = t * 5 + (i * TAU) / 3; c.beginPath(); c.arc(m.x + Math.cos(a) * 16, m.y - m.r - 8 + Math.sin(a) * 4, 3, 0, TAU); c.fill(); }
      }
    }

    drawWhale(c, w, t) {
      c.save(); c.translate(w.x, w.y); c.scale(w.dir, 1);
      const tail = Math.sin(t * 2) * 0.25;
      c.globalAlpha = 0.95;
      c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(10, 60, 220, 40, 0, 0, TAU); c.fill();
      c.fillStyle = "#3d5a8a";
      c.save(); c.translate(-200, 0); c.rotate(tail);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-60, -70, -110, -60); c.quadraticCurveTo(-70, 0, -110, 60); c.quadraticCurveTo(-60, 70, 0, 0); c.fill(); c.restore();
      c.beginPath(); c.moveTo(-210, 0); c.quadraticCurveTo(-120, -90, 80, -80); c.quadraticCurveTo(230, -70, 240, 10); c.quadraticCurveTo(220, 80, 60, 80); c.quadraticCurveTo(-120, 70, -210, 0); c.fill();
      c.fillStyle = "#c9e4f2"; c.beginPath(); c.moveTo(-120, 30); c.quadraticCurveTo(60, 100, 230, 30); c.quadraticCurveTo(120, 60, -120, 30); c.fill();
      c.strokeStyle = "#a9c8dc"; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(20 + i * 30, 50 - i * 2); c.lineTo(40 + i * 30, 66 - i * 3); c.stroke(); }
      c.fillStyle = "#2c4570"; c.save(); c.translate(40, 50); c.rotate(0.5 + Math.sin(t * 2) * 0.2); c.beginPath(); c.ellipse(0, 30, 18, 50, 0, 0, TAU); c.fill(); c.restore();
      c.fillStyle = "#0b1a2a"; c.beginPath(); c.arc(170, -10, 7, 0, TAU); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(172, -12, 2.5, 0, TAU); c.fill();
      // Glowing moon spots
      c.fillStyle = `rgba(220,250,255,${0.5 + 0.3 * Math.sin(t * 3)})`; c.shadowColor = "#9ff3ff"; c.shadowBlur = this.reduced ? 0 : 14;
      for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(-140 + i * 45, -50 + Math.sin(i) * 12, 5, 0, TAU); c.fill(); }
      c.restore();
    }

    drawMinimap(c) {
      const size = Math.min(150, this.w * 0.28), x = 14, y = this.h - size - 14, s = size / MAP;
      c.save();
      c.fillStyle = "rgba(2,20,40,.8)"; c.strokeStyle = "rgba(94,242,214,.6)"; c.lineWidth = 1.5;
      c.fillRect(x, y, size, size); c.strokeRect(x, y, size, size);
      c.fillStyle = "rgba(63,174,106,.45)"; for (const g of this.map.grass) { c.beginPath(); c.arc(x + g.x * s, y + g.y * s, Math.max(3, g.r * s), 0, TAU); c.fill(); }
      c.strokeStyle = "rgba(94,242,214,.35)"; c.lineWidth = 2;
      for (const cu of this.map.currents) { c.beginPath(); c.moveTo(x + cu.x * s, y + cu.y * s); c.lineTo(x + (cu.x + Math.cos(cu.a) * cu.len) * s, y + (cu.y + Math.sin(cu.a) * cu.len) * s); c.stroke(); }
      c.fillStyle = "#2a3e52"; for (const r of this.map.rocks) if (!r.hidden) c.fillRect(x + r.x * s - 1.5, y + r.y * s - 1.5, 3, 3);
      c.fillStyle = "#8a5a28"; c.fillRect(x + this.map.wreck.x * s - 4, y + this.map.wreck.y * s - 2, 8, 4);
      c.fillStyle = "#b8b2de"; c.beginPath(); c.arc(x + this.map.ruinCenter.x * s, y + this.map.ruinCenter.y * s, 3, 0, TAU); c.fill();
      if (this.chest && !this.chest.open && Math.sin(this.time * 8) > -0.4) { c.fillStyle = "#ffd36a"; c.fillRect(x + this.chest.x * s - 3, y + this.chest.y * s - 3, 6, 6); }
      if (this.whale) { c.fillStyle = "#9ff3ff"; c.fillRect(x + clamp(this.whale.x, 0, MAP) * s - 5, y + this.whale.y * s - 2, 10, 4); }
      c.fillStyle = "#d8fbff"; for (const v of this.map.vents) { c.beginPath(); c.arc(x + v.x * s, y + v.y * s, 3, 0, TAU); c.fill(); }
      c.fillStyle = "#fff7ea"; for (const pr of this.pearls) c.fillRect(x + pr.x * s - 1, y + pr.y * s - 1, 2, 2);
      c.fillStyle = "#ff6b8a"; for (const m of this.mobs) if (m.kind === "shark") c.fillRect(x + m.x * s - 2, y + m.y * s - 2, 4, 4);
      if (this.rings) { c.strokeStyle = "#ffcf5a"; c.lineWidth = 1.5; this.rings.list.forEach((rg, i) => { if (!rg.done) { c.beginPath(); c.arc(x + rg.x * s, y + rg.y * s, i === this.rings.i ? 4 : 2.5, 0, TAU); c.stroke(); } }); }
      if (this.whirl) { c.strokeStyle = "#7fd8ff"; c.lineWidth = 1.5; c.beginPath(); c.arc(x + this.whirl.x * s, y + this.whirl.y * s, this.whirl.r * s, 0, TAU); c.stroke(); }
      c.fillStyle = "#e6e1ff"; for (const st of this.stones) { c.beginPath(); c.arc(x + st.x * s, y + st.y * s, 3, 0, TAU); c.fill(); }
      if (this.boss && !this.boss.dead && Math.sin(this.time * 6) > -0.5) { c.fillStyle = BOSSES[this.boss.id].col; c.beginPath(); c.arc(x + this.boss.x * s, y + this.boss.y * s, 6, 0, TAU); c.fill(); }
      c.fillStyle = this.gateOpen ? "#ffd6f0" : "#8a7aa8"; c.beginPath(); c.arc(x + this.map.gate.x * s, y + this.map.gate.y * s, 5, 0, TAU); c.fill();
      c.fillStyle = "#5ef2d6"; c.beginPath(); c.arc(x + this.p.x * s, y + this.p.y * s, 3.5, 0, TAU); c.fill();
      c.restore();
    }

    drawBanner(c) {
      const b = this.banner;
      if (!b) return;
      const k = b.t < 0.3 ? b.t / 0.3 : b.t > 2.9 ? (3.4 - b.t) / 0.5 : 1;
      c.save(); c.globalAlpha = clamp(k, 0, 1); c.textAlign = "center";
      c.fillStyle = "rgba(2,20,40,.6)"; c.fillRect(0, this.h * 0.24 - 46, this.w, 84);
      c.font = "800 38px 'Barlow Condensed', sans-serif"; c.fillStyle = b.col || "#5ef2d6"; c.shadowColor = b.col || "#5ef2d6"; c.shadowBlur = 14;
      c.fillText(b.title, this.w / 2, this.h * 0.24); c.shadowBlur = 0;
      c.font = `500 ${this.w < 560 ? 13 : 16}px 'DM Sans', sans-serif`; c.fillStyle = "#e8fbff"; c.fillText(b.sub, this.w / 2, this.h * 0.24 + 26, this.w - 24);
      c.restore();
    }
  }

  // ---------- Overlay ----------
  let game = null, overlay = null;

  function openLayla() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.className = "lr-overlay";
    overlay.dataset.mode = "intro";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Layla: Het Maanlicht-rif");
    overlay.innerHTML = `
      <canvas class="lr-canvas" aria-label="Het Maanlicht-rif. Zwem met WASD of de pijltjes, Q en E voor Layla's twee krachten."></canvas>
      <div class="lr-hud lr-top">
        <div class="lr-who">
          <span class="lr-badge" data-level>1</span>
          <div>
            <div class="lr-name">LAYLA <small>· <span data-zone></span></small></div>
            <div class="lr-hearts" data-hearts>♥♥♥</div>
            <div class="lr-bar"><span data-o2></span><em>Zuurstof</em></div>
            <ul class="lr-missions" data-missions aria-label="Opdrachten"></ul>
          </div>
        </div>
        <div class="lr-stats">
          <div><b data-pearls>0/0</b><span>Parels</span></div>
          <div><b data-dist>0 m</b><span>Afstand</span></div>
          <div class="lr-event-chip"><b data-event>over 100 m</b><span>Event</span></div>
        </div>
        <div class="lr-actions">
          <button type="button" data-act="pause">Pauze</button>
          <button type="button" data-act="close" aria-label="Terug naar Crossy Worlds">✕</button>
        </div>
      </div>
      <div class="lr-hud lr-skills">
        <button type="button" class="lr-skill" data-skill="shield" title="Bubbelschild (Q)">
          <span class="lr-skill-key">Q</span><span class="lr-skill-icon">◯</span><span class="lr-skill-name">Bubbelschild</span><span class="lr-skill-cd"></span>
        </button>
        <button type="button" class="lr-skill" data-skill="wave" title="Getijdengolf (E)">
          <span class="lr-skill-key">E</span><span class="lr-skill-icon">≋</span><span class="lr-skill-name">Getijdengolf</span><span class="lr-skill-cd"></span>
        </button>
      </div>

      <div class="lr-panel lr-intro">
        <div class="lr-emblem">🐚</div>
        <p class="lr-eyebrow">NIEUW CHARACTER · ONDERWATERWERELD</p>
        <h2>Layla in het Maanlicht-rif</h2>
        <p class="lr-lead">Layla is de beschermster van het rif. Zwem door gloeiend koraal, verzamel parels én voltooi de opdracht van elk niveau om de schelppoort te openen. Hoe dieper je duikt, hoe moeilijker de opdrachten: meer parels, grotere doelen, vanaf niveau 4 twee opdrachten en vanaf niveau 8 drie. Er komen ook steeds meer en snellere zeedieren, en je zuurstof raakt sneller op — zwem door de luchtbellen om bij te tanken.</p>
        <div class="lr-skill-cards">
          <div><b>Q · Bubbelschild</b><span>Een grote zeepbel beschermt Layla 4 seconden en kaatst elk zeedier terug. 12 s herladen.</span></div>
          <div><b>E · Getijdengolf</b><span>Een golf rolt om Layla heen: zeedieren worden weggeduwd en verdoofd en alle parels in de buurt drijven naar haar toe. 14 s herladen.</span></div>
        </div>
        <div class="lr-events lr-bosses"><b>Bosses op niveau 3, 6, 9 …</b><br>De Haaienkoning, Koningin Kwal en de Diepzee-Lantaarnvis bewaken het diepe rif. Raak ze met je Getijdengolf (2 schade), ram ze met je Bubbelschild of pak een maansteen voor een zoekende maanstraal. Elke keer dat je ze terugziet, zijn ze sterker.</div>
        <div class="lr-events"><b>Speciale events vanaf 100 meter</b><br>Zwem je 100 meter, dan begint het rif te leven: de Maanwalvis, een stroomversnelling, een gezonken schatkist, een kwallenzwerm, maanlicht-regen, de Reuzeninktvis — en nieuw: de Draaikolk, een Zeepaardjesrace, Zwaardvisjacht, een Onderzeese vulkaan en de Lichtgevende nacht. Hoe dieper, hoe vaker de events komen.</div>
        <ul class="lr-controls">
          <li>🌿 Verstop je in zeegras voor haaien · 🌊 stromingen duwen je mee · 🐚 reuzenschelpen geven een parel als ze open zijn</li>
          <li><kbd>WASD</kbd> / <kbd>←↑↓→</kbd> zwemmen · touch: slepen om te zwemmen</li>
          <li>3 hartjes · na elk niveau krijg je er één terug</li>
        </ul>
        <p class="lr-best" data-best></p>
        <div class="lr-row">
          <button type="button" class="lr-primary" data-act="start">Duik het rif in</button>
          <button type="button" class="lr-ghost" data-act="close">Terug naar Crossy Worlds</button>
        </div>
      </div>
      <div class="lr-panel lr-paused">
        <h2>Pauze</h2>
        <div class="lr-row">
          <button type="button" class="lr-primary" data-act="resume">Verder</button>
          <button type="button" class="lr-ghost" data-act="close">Terug naar Crossy Worlds</button>
        </div>
      </div>
      <div class="lr-panel lr-levelup">
        <p class="lr-eyebrow">NIVEAU GEHAALD</p>
        <h2>Dieper het rif in!</h2>
        <p class="lr-lead" data-up-text></p>
        <div class="lr-row">
          <button type="button" class="lr-primary" data-act="next">Volgend niveau</button>
          <button type="button" class="lr-ghost" data-act="close">Stoppen</button>
        </div>
      </div>
      <div class="lr-panel lr-over">
        <p class="lr-eyebrow">TERUG NAAR DE OPPERVLAKTE</p>
        <h2>Layla moest bovenkomen</h2>
        <p class="lr-lead" data-over-text></p>
        <p class="lr-best" data-over-best></p>
        <div class="lr-row">
          <button type="button" class="lr-primary" data-act="retry">Opnieuw duiken</button>
          <button type="button" class="lr-ghost" data-act="close">Terug naar Crossy Worlds</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    document.documentElement.classList.add("lr-open");
    game = new LaylaGame(overlay);
    overlay.querySelector("[data-act=start]").focus();
  }

  function closeLayla() {
    if (!overlay) return;
    game?.destroy();
    game = null;
    overlay.remove();
    overlay = null;
    document.documentElement.classList.remove("lr-open");
  }

  window.addEventListener("layla:open", openLayla);
  if (location.hash === "#layla") {
    const tryOpen = () => (document.body ? openLayla() : setTimeout(tryOpen, 50));
    setTimeout(tryOpen, 300);
  }
})();
