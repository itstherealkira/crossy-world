/*
 * Jae: Dollhouse Town (originally "Poppenstad")
 * ------------------------------------------------------------
 * A free-roaming open map for Crossy Worlds, in a pastel "dark-cute" doll aesthetic
 * (baby pink, baby blue, mint, lilac with black accents, toy blocks, milk bottles,
 * dollhouses, a carousel and lollipop trees).
 * Opened from the Jae card in the character grid, which fires
 * `window.dispatchEvent(new CustomEvent("jae:open"))` (or visit /minigames#jae).
 *
 * Jae: a singer with split black / baby-pink hair, big doll eyes, a baby-blue
 * babydoll dress with a white collar and black mary-janes.
 *
 * Activities on the map (every activity pays out XP + coins, see REWARD / grant()):
 *  1. Karaoke club "Club Lullaby" — walk through the front door to go INSIDE.
 *     Walk to the microphone on the stage to pick a karaoke song (SONGS),
 *     each with its own synthesised accompaniment style (waltz, pop, disco, rock, lo-fi, synth).
 *     Keys: D F J K  (or ← ↓ ↑ →).  Phone: tap / hold anywhere in a lane column.
 *  2. Teddy Hunt — find 8 lost teddies before the time runs out.
 *  3. Balloon Stand — 30 s balloon popping.
 *  4. Doll Memory (Dollhouse) — find the 8 pairs.
 *  5. Milk Bottle Catch (Nursery) — catch falling bottles, dodge nightmare balls.
 *  6. Block Tower (J-A-E blocks) — stack sliding blocks as high as you can.
 *  7. Wish Toss (Wishing Fountain) — toss 10 coins into a floating wish ring.
 *  8. Cupcake Rush (Cupcake Café) — add toppings in the order on the ticket, 45 s.
 *  9. Pony Melody (Carousel) — repeat the growing melody of the four ponies (Simon-style).
 * Karaoke has 10 free songs plus 2 premium songs (SONGS[id].price) that cost coins per play
 * and are sung with the concert effects (lasers, confetti, fireworks) and a bigger reward.
 * Shop: the Candy Shop sells outfits, hats, trail effects, pets and boosts (SHOP).
 * Exclusive activities in the VIP District (east, behind the golden gate) cost coins per play (EXCLUSIVE):
 *  - VIP Star Concert   (karaoke with lasers, fireworks, confetti, diamond notes)
 *  - Haunted Dollhouse (flashlight in the dark, lightning, ghost dolls)
 *  - Dream Balloon Flight (hot-air balloon flight under the northern lights)
 *  - Starlight Runway (fashion-show pose timing with spotlights and camera flashes)
 *  - Crystal Cave (grab popping gems, avoid shadow bats, combo multiplier)
 * All buildings are drawn on the map (drawTown) and listed on the minimap (MAP_MARKERS, toggle with M).
 * Controls on the map: WASD / arrows to walk, E / Space / Enter to interact.
 * Phone: drag anywhere to walk (floating joystick), big action button to interact.
 */
(() => {
  "use strict";

  // ---------- Jae art (shared by the card SVG and the canvas sprite) ----------
  // Coordinates are in the 150x140 card space; feet at about (76,124).
  const C = {
    ink: "#1b1220", pink: "#ffb3d1", hot: "#ff6fae", blue: "#a8dcff", mint: "#b8f0d8",
    lilac: "#cdb6ff", cream: "#fff4f8", skin: "#f8e1d4", blush: "#ff9ec7",
  };
  const JAE_BODY = [
    // back hair: split black / pink
    { d: "M76 24 Q45 23 45 56 L45 80 Q55 84 62 74 L76 74 Z", fill: C.ink },
    { d: "M76 24 Q107 23 107 56 L107 80 Q97 84 90 74 L76 74 Z", fill: C.pink },
    // dress + lace hem
    { d: "M60 76 Q76 70 92 76 L106 110 Q76 119 46 110 Z", fill: C.blue, role: "dress" },
    { d: "M47 106 Q76 115 105 106 L107 111 Q76 121 45 111 Z", fill: "#ffffff" },
    { d: "M52 98 Q76 104 100 98", stroke: "#7fbfe8", w: 2, role: "line" },
    // collar + bow
    { d: "M62 75 Q69 85 76 78 Q83 85 90 75 Q76 69 62 75 Z", fill: "#ffffff" },
    { d: "M70 84 L76 88 L82 84 L82 92 L76 88 L70 92 Z", fill: C.hot },
    // arms
    { d: "M60 80 Q48 92 51 103", stroke: C.skin, w: 7 },
    { d: "M92 80 Q106 88 103 72", stroke: C.skin, w: 7 },
    // microphone
    { d: "M99 74 L104 58", stroke: C.ink, w: 5 },
    { d: "M106 52 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0", fill: "#d9cfe3" },
    // face
    { d: "M76 52 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0", fill: C.skin },
    // blunt bangs, split
    { d: "M54 50 Q52 27 76 27 L76 43 Q64 43 54 50 Z", fill: C.ink },
    { d: "M98 50 Q100 27 76 27 L76 43 Q88 43 98 50 Z", fill: C.pink },
    // big doll eyes
    { d: "M67 56 m-4.6 0 a4.6 5.8 0 1 0 9.2 0 a4.6 5.8 0 1 0 -9.2 0", fill: C.ink },
    { d: "M85 56 m-4.6 0 a4.6 5.8 0 1 0 9.2 0 a4.6 5.8 0 1 0 -9.2 0", fill: C.ink },
    { d: "M68.6 53.6 m-1.7 0 a1.7 1.7 0 1 0 3.4 0 a1.7 1.7 0 1 0 -3.4 0", fill: "#fff" },
    { d: "M86.6 53.6 m-1.7 0 a1.7 1.7 0 1 0 3.4 0 a1.7 1.7 0 1 0 -3.4 0", fill: "#fff" },
    { d: "M62.4 52 L59 49.5 M63.4 50.2 L61.2 47 M89.6 52 L93 49.5 M88.6 50.2 L90.8 47", stroke: C.ink, w: 1.4 },
    // tear, blush, heart mouth
    { d: "M63 63 Q60.6 67 63 68.4 Q65.4 67 63 63 Z", fill: "#8fd0ff" },
    { d: "M60 63 m-4 0 a4 2.4 0 1 0 8 0 a4 2.4 0 1 0 -8 0", fill: C.blush, a: 0.7 },
    { d: "M92 63 m-4 0 a4 2.4 0 1 0 8 0 a4 2.4 0 1 0 -8 0", fill: C.blush, a: 0.7 },
    { d: "M73.6 65 Q75.8 62.6 76 65 Q76.2 62.6 78.4 65 Q78.4 67.4 76 68.8 Q73.6 67.4 73.6 65 Z", fill: "#e0457b" },
    // bow on the pink side
    { d: "M92 26 L102 20 L102 32 Z M92 26 L83 20 L83 32 Z", fill: C.ink },
    { d: "M92 26 m-2.6 0 a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0", fill: C.hot },
  ];
  const svgPart = (p) =>
    p.stroke
      ? `<path d="${p.d}" fill="none" stroke="${p.stroke}" stroke-width="${p.w}" stroke-linecap="round"/>`
      : `<path d="${p.d}" fill="${p.fill}"${p.a ? ` opacity="${p.a}"` : ""}/>`;

  window.JAE_CARD_SVG = `
    <ellipse cx="76" cy="127" rx="40" ry="8" fill="#2a1630" opacity=".22"/>
    <path d="M24 34 l3 -6 3 6 -3 6z" fill="#ffd1e6"/><path d="M128 46 l2.4 -5 2.4 5 -2.4 5z" fill="#a8dcff"/>
    <path d="M118 22 q4 -5 7 0 q3 -5 7 0 q0 5 -7 10 q-7 -5 -7 -10z" fill="#ff8cc0"/>
    <circle cx="30" cy="70" r="3" fill="#cdb6ff"/><circle cx="124" cy="90" r="2.5" fill="#b8f0d8"/>
    <rect x="62" y="106" width="8" height="17" rx="4" fill="#fff"/><rect x="82" y="106" width="8" height="17" rx="4" fill="#fff"/>
    <ellipse cx="66" cy="123" rx="7.5" ry="4.2" fill="#1b1220"/><ellipse cx="86" cy="123" rx="7.5" ry="4.2" fill="#1b1220"/>
    ${JAE_BODY.map(svgPart).join("")}
  `;

  let BODY_PATHS = null;
  const bodyPaths = () =>
    (BODY_PATHS ||= JAE_BODY.map((p) => ({ ...p, path: new Path2D(p.d) })));

  // Draw Jae with feet at (x, y). s = scale (1 = card size).
  function drawJae(c, x, y, s, walk, bob = 0, look = null) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = "rgba(42,22,48,.2)";
    c.beginPath(); c.ellipse(0, 2, 34, 8, 0, 0, Math.PI * 2); c.fill();
    const l = Math.sin(walk) * 4, r = -Math.sin(walk) * 4;
    c.translate(-76, -124 - Math.abs(bob));
    c.fillStyle = "#fff";
    rr(c, 62, 106 - Math.max(0, l), 8, 17, 4); c.fill();
    rr(c, 82, 106 - Math.max(0, r), 8, 17, 4); c.fill();
    c.fillStyle = C.ink;
    c.beginPath(); c.ellipse(66, 123 - Math.max(0, l), 7.5, 4.2, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(86, 123 - Math.max(0, r), 7.5, 4.2, 0, 0, Math.PI * 2); c.fill();
    for (const p of bodyPaths()) {
      c.globalAlpha = p.a || 1;
      if (p.stroke) {
        c.strokeStyle = (p.role === "line" && look?.line) || p.stroke; c.lineWidth = p.w; c.lineCap = "round"; c.stroke(p.path);
      } else { c.fillStyle = (p.role === "dress" && look?.dress) || p.fill; c.fill(p.path); }
    }
    c.globalAlpha = 1;
    if (look?.sparkle) {
      for (let i = 0; i < 6; i++) {
        const tw = 0.5 + Math.sin((look.t || 0) * 4 + i * 1.7) * 0.5;
        c.globalAlpha = tw; c.fillStyle = i % 2 ? "#fff" : "#ffe066";
        star(c, 58 + hash(i) * 40, 84 + hash(i + 7) * 22, 2.6, 1.1, 5); c.fill();
      }
      c.globalAlpha = 1;
    }
    if (look?.hat) drawHat(c, look.hat, look.t || 0);
    c.restore();
  }

  // Hats are drawn in the same 150x140 card space as the body.
  function drawHat(c, id, t) {
    c.save();
    switch (id) {
      case "hat-kat":
        c.fillStyle = C.ink;
        c.beginPath(); c.moveTo(52, 38); c.lineTo(55, 9); c.lineTo(71, 27); c.closePath(); c.moveTo(100, 38); c.lineTo(97, 9); c.lineTo(81, 27); c.closePath(); c.fill();
        c.fillStyle = C.hot;
        c.beginPath(); c.moveTo(56, 31); c.lineTo(57.5, 17); c.lineTo(65, 26); c.closePath(); c.moveTo(96, 31); c.lineTo(94.5, 17); c.lineTo(87, 26); c.closePath(); c.fill();
        break;
      case "hat-konijn":
        for (const [x, r] of [[64, -0.22], [88, 0.22]]) {
          c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, 6, 7, 20, r, 0, Math.PI * 2); c.fill();
          c.strokeStyle = C.ink; c.lineWidth = 1.5; c.stroke();
          c.fillStyle = C.pink; c.beginPath(); c.ellipse(x, 8, 3.4, 13, r, 0, Math.PI * 2); c.fill();
        }
        break;
      case "hat-kroon":
        c.fillStyle = "#ffd34d"; c.strokeStyle = "#b8860b"; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(60, 31); c.lineTo(59, 11); c.lineTo(67, 20); c.lineTo(76, 6); c.lineTo(85, 20); c.lineTo(93, 11); c.lineTo(92, 31); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = "#ff4f9a"; c.beginPath(); c.arc(76, 23, 3, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#8fd0ff"; c.beginPath(); c.arc(66, 26, 2.2, 0, Math.PI * 2); c.arc(86, 26, 2.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = "rgba(255,255,255,.8)"; star(c, 70 + Math.sin(t * 2) * 6, 14, 2.4, 0.9, 4); c.fill();
        break;
      case "hat-halo": {
        const y = 8 + Math.sin(t * 3) * 2;
        c.shadowColor = "#fff3a0"; c.shadowBlur = 12;
        c.strokeStyle = "#ffe066"; c.lineWidth = 4.5; c.beginPath(); c.ellipse(76, y, 22, 6, 0, 0, Math.PI * 2); c.stroke();
        c.shadowBlur = 0; c.strokeStyle = "#fff"; c.lineWidth = 1.4; c.stroke();
        break;
      }
      case "hat-bloem":
        for (let i = 0; i <= 6; i++) {
          const a = Math.PI + (i / 6) * Math.PI, fx = 76 + Math.cos(a) * 27, fy = 44 + Math.sin(a) * 21;
          c.fillStyle = ["#ff8cc0", "#fff", "#cdb6ff", "#ffd59e"][i % 4];
          for (let k = 0; k < 5; k++) { const b = (k / 5) * Math.PI * 2; c.beginPath(); c.arc(fx + Math.cos(b) * 3.4, fy + Math.sin(b) * 3.4, 2.8, 0, Math.PI * 2); c.fill(); }
          c.fillStyle = "#ffe066"; c.beginPath(); c.arc(fx, fy, 2, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = "#6fbf73"; c.beginPath(); c.ellipse(52, 40, 5, 2.2, -0.8, 0, Math.PI * 2); c.ellipse(100, 40, 5, 2.2, 0.8, 0, Math.PI * 2); c.fill();
        break;
      case "hat-hoed":
        c.fillStyle = C.ink; rr(c, 61, -6, 30, 32, 4); c.fill();
        rr(c, 50, 22, 52, 7, 3.5); c.fill();
        c.fillStyle = C.hot; c.fillRect(61, 14, 30, 6);
        c.fillStyle = "#fff"; heart(c, 84, 18, 4); c.fill();
        break;
    }
    c.restore();
  }

  // ---------- helpers ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function heart(c, x, y, s) {
    c.beginPath();
    c.moveTo(x, y + s * 0.35);
    c.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.35, y - s, x, y - s * 0.45);
    c.bezierCurveTo(x + s * 0.35, y - s, x + s, y - s * 0.4, x, y + s * 0.35);
    c.closePath();
  }
  function star(c, x, y, R, r, n = 5, rot = -Math.PI / 2) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i / (n * 2)) * Math.PI * 2, d = i % 2 ? r : R;
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    c.closePath();
  }
  const STORE = "jae-world-v1";
  const DEFAULT_SAVE = () => ({
    stars: 0, best: {}, xp: 0, coins: 50, owned: ["outfit-blue"],
    equip: { outfit: "outfit-blue", hat: null, trail: null, pet: null }, boosts: { xp: 0, coins: 0 },
  });
  const loadSave = () => {
    const d = DEFAULT_SAVE();
    try {
      const s = { ...d, ...JSON.parse(localStorage.getItem(STORE) || "{}") };
      s.best = s.best || {}; s.equip = { ...d.equip, ...(s.equip || {}) }; s.boosts = { ...d.boosts, ...(s.boosts || {}) };
      if (!Array.isArray(s.owned)) s.owned = d.owned;
      if (!s.owned.includes("outfit-blue")) s.owned.push("outfit-blue");
      return s;
    } catch { return d; }
  };
  const writeSave = (s) => { try { localStorage.setItem(STORE, JSON.stringify(s)); } catch {} };

  // ---------- Rewards: [base XP, base munten] per activity (scaled by stars) ----------
  const REWARD = {
    karaoke: [30, 24], teddy: [26, 20], balloons: [22, 18], memory: [24, 18], catch: [24, 18], stack: [26, 20],
    wish: [22, 18], cupcake: [26, 20], pony: [24, 18],
    concert: [110, 60], haunt: [95, 50], fly: [90, 45], runway: [105, 58], cave: [92, 48],
  };
  const levelInfo = (total) => {
    let xp = total || 0, lvl = 1, need = 100;
    while (xp >= need) { xp -= need; lvl++; need = 100 + (lvl - 1) * 60; }
    return { lvl, into: xp, need };
  };

  // ---------- Shop ----------
  const SHOP_TABS = [["outfit", "👗 Dresses"], ["hat", "🎀 Hats"], ["trail", "✨ Effects"], ["pet", "🐾 Pets"], ["extra", "🧃 Extras"]];
  const SHOP = [
    { id: "outfit-blue", cat: "outfit", name: "Baby-blue dress", price: 0, dress: "#a8dcff", line: "#7fbfe8", desc: "Jae's trusty favourite dress." },
    { id: "outfit-mint", cat: "outfit", name: "Mint dress", price: 60, dress: "#b8f0d8", line: "#6fcfa6", desc: "Fresh as peppermint." },
    { id: "outfit-lilac", cat: "outfit", name: "Lilac party dress", price: 90, dress: "#cdb6ff", line: "#9b7bdc", desc: "For a party at the club." },
    { id: "outfit-roze", cat: "outfit", name: "Sugar-pink dress", price: 110, dress: "#ff8cc0", line: "#e0457b", desc: "As sweet as candy floss." },
    { id: "outfit-goth", cat: "outfit", name: "Gothic doll dress", price: 160, dress: "#2b2030", line: "#ff8cc0", desc: "Black with pink stitching." },
    { id: "outfit-gold", cat: "outfit", name: "Golden gala gown", price: 320, lvl: 5, dress: "#ffd34d", line: "#d99a00", desc: "Shines on every stage." },
    { id: "outfit-star", cat: "outfit", name: "Starry-night dress", price: 480, lvl: 8, dress: "#2c3570", line: "#a8dcff", sparkle: true, desc: "With twinkling little stars." },
    { id: "hat-kat", cat: "hat", name: "Kattenoortjes", price: 70, icon: "🐱", desc: "Miauw!" },
    { id: "hat-konijn", cat: "hat", name: "Bunny ears", price: 90, icon: "🐰", desc: "Long, soft ears." },
    { id: "hat-bloem", cat: "hat", name: "Flower crown", price: 120, icon: "🌸", desc: "Freshly picked in Dollhouse Town." },
    { id: "hat-hoed", cat: "hat", name: "Top hat", price: 170, icon: "🎩", desc: "Very fancy, with a little heart." },
    { id: "hat-kroon", cat: "hat", name: "Tiara", price: 260, lvl: 4, icon: "👑", desc: "For the queen of karaoke." },
    { id: "hat-halo", cat: "hat", name: "Halo", price: 380, lvl: 6, icon: "😇", desc: "A floating, glowing ring." },
    { id: "trail-hart", cat: "trail", name: "Heart trail", price: 120, icon: "💗", desc: "Hearts wherever you walk." },
    { id: "trail-bubbel", cat: "trail", name: "Soap bubbles", price: 150, icon: "🫧", desc: "Shiny bubbles float up." },
    { id: "trail-ster", cat: "trail", name: "Stardust", price: 200, icon: "⭐", desc: "Golden stars following you." },
    { id: "trail-regenboog", cat: "trail", name: "Rainbow trail", price: 420, lvl: 7, icon: "🌈", desc: "A trail in every colour." },
    { id: "pet-teddy", cat: "pet", name: "Teddy bear", price: 220, icon: "🧸", desc: "Follows you everywhere." },
    { id: "pet-konijn", cat: "pet", name: "Bunny", price: 280, icon: "🐇", desc: "Hops along behind you." },
    { id: "pet-eenhoorn", cat: "pet", name: "Mini unicorn", price: 650, lvl: 9, icon: "🦄", desc: "Floats and leaves glitter behind." },
    { id: "extra-skates", cat: "extra", name: "Roller skates", price: 240, icon: "🛼", desc: "Walk faster on the map, forever." },
    { id: "extra-xp", cat: "extra", name: "XP potion", price: 100, icon: "🧪", boost: "xp", desc: "Double XP for your next 3 activities." },
    { id: "extra-munt", cat: "extra", name: "Coin magnet", price: 120, icon: "🧲", boost: "coins", desc: "Double coins for your next 3 activities." },
  ];
  const ITEM = Object.fromEntries(SHOP.map((i) => [i.id, i]));

  // ---------- Exclusive activities (cost munten per play) ----------
  const EXCLUSIVE = {
    concert: {
      emoji: "💎", name: "VIP Star Concert", price: 150, color: "#ffd34d",
      desc: "Jae gives a huge concert on the Star Stage with the exclusive song “Diamond Dream”.",
      fx: ["Laser beams and a crowd waving glow sticks", "Fireworks every 10 combo", "Confetti cannon on PERFECT, shaking stage on long notes", "Diamond notes · loads of extra XP"],
    },
    haunt: {
      emoji: "🕯️", name: "Haunted Dollhouse", price: 120, color: "#9b7bdc",
      desc: "Sneak through the dark dollhouse with your flashlight and find 7 lost music boxes before the ghost dolls find you.",
      fx: ["Flickering flashlight in pitch darkness", "Lightning flashes that light up the room", "Ghost dolls with glowing eyes", "Creepy music"],
    },
    fly: {
      emoji: "🎈", name: "Dream Balloon Flight", price: 100, color: "#8fd0ff",
      desc: "Fly a hot-air balloon through the night sky. Catch stars and dodge the storm clouds.",
      fx: ["Shimmering northern lights and shooting stars", "Burner with a real flame glow", "Storm clouds with lightning", "Rainbow gems = +5"],
    },
    runway: {
      emoji: "👠", name: "Starlight Runway", price: 130, color: "#ff6fae",
      desc: "Jae walks the catwalk of the big fashion show. Strike the right pose exactly when the ring closes and the cameras go wild!",
      fx: ["Sweeping spotlights and a cheering crowd", "Camera flashes on every PERFECT pose", "Confetti rain on long combos", "Fame meter · loads of extra XP"],
    },
    cave: {
      emoji: "💠", name: "Crystal Cave", price: 110, color: "#7fe3ff",
      desc: "Deep under the VIP District glitters a secret cave. Grab the gems that pop out of the crystal holes, but don't touch the shadow bats!",
      fx: ["Glowing crystals that pulse with the music", "Rainbow gems = +3, golden crowns = +5", "Combo multiplier up to ×3", "Shadow bats steal points"],
    },
  };

  // ---------- Music theory ----------
  const NOTE_RE = /^([A-G])(#|b)?(\d)$/;
  const noteToMidi = (n) => {
    const m = NOTE_RE.exec(n);
    if (!m) throw new Error("bad note " + n);
    return 12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
  };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = {
    C: [60, 64, 67], Am: [57, 60, 64], F: [53, 57, 60], G: [55, 59, 62],
    Em: [52, 55, 59], Dm: [50, 53, 57], D: [50, 54, 57],
  };
  const laneOf = (midi) => (midi < 72 ? 0 : midi <= 74 ? 1 : midi <= 77 ? 2 : 3);

  // ---------- The two karaoke songs (original melodies + lyrics) ----------
  // Token format: "syllable|note|beats". A syllable ending in "-" joins the next one.
  // "~|-|n" is a rest of n beats.
  const SONGS = {
    ballad: {
      id: "ballad",
      title: "Milk Bottle Moon Song",
      kind: "Lullaby waltz · 3/4",
      diff: "Easy",
      desc: "A soft music-box lullaby. Calm tempo and only tap notes: perfect for practising.",
      bpm: 92, meter: 3, travel: 1.9, holds: false, color: "#a8dcff", emoji: "🍼", style: "waltz",
      intro: ["C", "G"], outro: ["F", "C"],
      lines: {
        L1: { c: ["C", "Am", "F", "G"], m: "Sleep|E5|2 now|D5|1 lit-|C5|1 tle|D5|1 doll|E5|1 in|G5|1 your|E5|1 card-|D5|1 board|C5|1 house|D5|2" },
        L2: { c: ["C", "F", "Am", "C"], m: "the|G4|1 moon|E5|1 is|E5|1 sweet|D5|1 as|C5|1 su-|A4|1 gar,|G4|1 the|A4|1 night|C5|1 is|D5|1 fluff|C5|2" },
        L3: { c: ["F", "C", "G", "Am"], m: "Tick|A5|1 tock,|G5|1 the|E5|1 clock|G5|2 on|E5|1 the|D5|1 shelf|C5|2 ~|-|3" },
        L4: { c: ["Am", "C", "G", "C"], m: "hug|A4|1 your|C5|1 ted-|D5|1 dy|E5|2 close|G5|1 and|E5|1 hold|D5|2 tight|C5|3" },
        L5: { c: ["C", "Am", "C", "F"], m: "Your|G4|1 eyes|E5|1 are|E5|1 but-|D5|1 tons,|C5|1 and|D5|1 your|E5|1 heart|G5|1 is|E5|1 cot-|D5|1 ton|C5|2" },
        L6: { c: ["C", "F", "Am", "C"], m: "I'll|G4|1 sing|E5|2 you|D5|1 a|C5|1 lul-|A4|1 la-|G4|1 by|A4|1 till|C5|1 mor-|D5|1 ning|C5|2" },
        L7: { c: ["C", "C", "G", "C"], m: "Sleep|E5|2 now,|D5|1 sleep|E5|2 now,|D5|1 dol-|C5|1 ly|D5|1 of|E5|1 mine|C5|3" },
      },
      order: ["L1", "L2", "L3", "L4", "L5", "L6", "L3", "L4", "L7"],
    },
    pop: {
      id: "pop",
      title: "Candy Floss Siren",
      kind: "Pop song · 4/4 · hold notes",
      diff: "Hard",
      desc: "Fast, sweet and a little dark. With drums, bass and long notes you have to hold.",
      bpm: 118, meter: 4, travel: 1.45, holds: true, color: "#ff8cc0", emoji: "🍭", style: "pop",
      intro: ["Am", "F", "C", "G"], outro: ["Am", "F", "Am"],
      lines: {
        V1: { c: ["Am", "F"], m: "I|A4|.5 am|A4|.5 a|C5|.5 doll|E5|1.5 of|D5|.5 pa-|C5|.5 per|D5|1 and|C5|1 glue|A4|2" },
        V2: { c: ["Am", "C"], m: "but|A4|.5 in|A4|.5 my|C5|.5 head|E5|1.5 spins|G5|.5 a|E5|.5 car-|D5|.5 ou-|E5|.5 sel|E5|3" },
        V3: { c: ["F", "Am"], m: "my|A4|.5 bed-|A4|.5 room|C5|.5 is|C5|.5 ro-|E5|1 sy,|D5|1 my|C5|.5 tears|C5|.5 are|D5|.5 all|C5|.5 blue|A4|2" },
        V4: { c: ["F", "G"], m: "and|A4|.5 no-|A4|.5 bo-|C5|.5 dy|C5|.5 sees|E5|1 what|G5|1 I|E5|.5 real-|D5|.5 ly|C5|.5 want-|D5|.5 ed|E5|2" },
        C1: { c: ["Am", "F"], m: "Can-|A5|.5 dy|G5|.5 floss,|E5|1 su-|G5|.5 per-|E5|.5 star|D5|3 ~|-|2" },
        C2: { c: ["C", "G"], m: "I|E5|.5 sing|E5|.5 it|D5|.5 loud-|E5|1 er|G5|.5 and|E5|.5 loud-|D5|.5 er|C5|2 ~|-|2" },
        C3: { c: ["Am", "F"], m: "smile|A5|1 on|G5|.5 with|E5|.5 your|G5|.5 plas-|A5|.5 tic|G5|1 mouth|E5|2 ~|-|2" },
        C4: { c: ["G", "Am"], m: "I|E5|.5 spin|G5|.5 the|E5|.5 whole|D5|.5 world|C5|.5 round|D5|1 and|C5|.5 round|A4|3 ~|-|1" },
        B1: { c: ["F", "C"], m: "An-|C5|.5 gry|C5|.5 cloud,|E5|1 an-|D5|.5 gry|D5|.5 cloud,|F5|1 go|E5|.5 a-|D5|.5 way|C5|3" },
        B2: { c: ["F", "Am"], m: "to-|C5|.5 day|E5|.5 I|G5|.5 am|G5|.5 the|A5|.5 boss|G5|1.5 of|E5|.5 the|D5|.5 day|E5|3" },
      },
      order: ["V1", "V2", "V3", "V4", "C1", "C2", "C3", "C4", "B1", "B2", "C1", "C2", "C3", "C4"],
    },
    lofi: {
      id: "lofi",
      title: "Lollipop Lo-fi",
      kind: "Lo-fi · 4/4 · rainy",
      diff: "Easy",
      desc: "A lazy, warm song for a rainy afternoon under a blanket.",
      bpm: 80, meter: 4, travel: 2.0, holds: false, color: "#ffd59e", emoji: "☔", style: "lofi",
      intro: ["F", "Em"], outro: ["F", "Em", "F"],
      lines: {
        F1: { c: ["F", "Em"], m: "Rain|C5|1 up-|D5|1 on|E5|1 the|D5|1 glass,|C5|2 ~|-|2" },
        F2: { c: ["Dm", "G"], m: "lol-|A4|1 ly|C5|1 in|D5|1 my|E5|1 hand|D5|3 ~|-|1" },
        F3: { c: ["F", "Em"], m: "blan-|E5|1 ket|D5|1 to|C5|1 my|D5|1 nose,|E5|1 tea|G5|1 with|E5|1 cream|D5|1" },
        F4: { c: ["Dm", "C"], m: "no-|A4|1 bo-|C5|1 dy|D5|1 goes|C5|1 home|C5|2 ~|-|2" },
        F5: { c: ["Am", "Em"], m: "Slow-|E5|2 ly,|D5|2 soft|C5|1 and|D5|1 round|E5|2" },
        F6: { c: ["F", "G"], m: "the|C5|1 whole|D5|1 world|E5|1 can|G5|1 sleep|E5|1 a|D5|1 while|C5|2" },
      },
      order: ["F1", "F2", "F3", "F4", "F5", "F6", "F1", "F2", "F5", "F6"],
    },
    disco: {
      id: "disco",
      title: "Teddy Disco",
      kind: "Disco · 4/4 · hold notes",
      diff: "Medium",
      desc: "Glitter ball on, teddies on the dance floor! Cheerful tempo with a few long notes.",
      bpm: 120, meter: 4, travel: 1.6, holds: true, color: "#cdb6ff", emoji: "🪩", style: "disco",
      intro: ["Am", "Dm", "G", "C"], outro: ["F", "G", "C"],
      lines: {
        D1: { c: ["Am", "Dm"], m: "Dance|A4|1 with|C5|.5 your|C5|.5 ted-|E5|1 dy|D5|1 on|C5|.5 the|D5|.5 floor|E5|3" },
        D2: { c: ["G", "C"], m: "the|G4|.5 dis-|G4|.5 co|D5|1 ball|E5|1 spins|G5|1 more|E5|.5 and|D5|.5 more|C5|3" },
        D3: { c: ["Am", "Dm"], m: "soft|A4|1 paws|C5|1 to|E5|.5 the|E5|.5 beat|G5|1 of|E5|1 the|D5|1 night|C5|2" },
        D4: { c: ["F", "G"], m: "ev-|C5|.5 ery-|D5|.5 one|E5|1 joins|F5|1 in,|E5|1 ev-|D5|.5 ery-|C5|.5 one|D5|1 laughs|G4|2" },
        K1: { c: ["C", "G"], m: "Ted-|G5|.5 dy|G5|.5 dis-|A5|1 co,|G5|1 spin|E5|1 a-|D5|1 round|E5|3" },
        K2: { c: ["Am", "F"], m: "hand|E5|1 in|D5|.5 hand|C5|.5 till|D5|1 the|E5|1 sun|G5|1 comes|E5|1 up|C5|2" },
        K3: { c: ["C", "G"], m: "Ted-|G5|.5 dy|G5|.5 dis-|A5|1 co,|G5|1 glit-|E5|.5 ter|D5|.5 on|E5|1 your|G5|1 nose|A5|2" },
        K4: { c: ["F", "C"], m: "we|F5|1 are|E5|1 the|D5|1 stars|C5|1 of|D5|1 the|E5|1 whole|D5|.5 house|C5|1.5" },
      },
      order: ["D1", "D2", "D3", "D4", "K1", "K2", "K3", "K4", "D3", "D4", "K1", "K2", "K3", "K4"],
    },
    rock: {
      id: "rock",
      title: "Rainbow Rock",
      kind: "Rock · 4/4 · fast",
      diff: "Hard",
      desc: "Cardboard guitar, rubber bands for strings and jumping on the bed. Fast and loud!",
      bpm: 138, meter: 4, travel: 1.3, holds: true, color: "#ff9a6b", emoji: "🎸", style: "rock",
      intro: ["Em", "C", "G", "D"], outro: ["Em", "C", "Em"],
      lines: {
        R1: { c: ["Em", "C"], m: "Gui-|E5|.5 tar|E5|.5 of|G5|.5 card-|E5|.5 board,|D5|1 strings|E5|.5 of|D5|.5 rub-|C5|.5 ber|D5|.5 ~|-|1 hey!|A5|2" },
        R2: { c: ["G", "D"], m: "I|G4|.5 play|C5|.5 so|D5|.5 loud|E5|1.5 the|D5|.5 clo-|C5|.5 set|D5|1 ex-|E5|1 plodes|G5|2" },
        R3: { c: ["Em", "C"], m: "Rain-|G5|.5 bow|G5|.5 rock-|A5|1 ing,|G5|1 jump-|E5|.5 ing|E5|.5 on|D5|1 the|E5|1 bed|G5|2" },
        R4: { c: ["G", "D"], m: "loud-|A5|.5 er|G5|.5 than|E5|1 the|D5|.5 neigh-|C5|.5 bors|D5|1 ev-|E5|1 er|D5|.5 would|C5|.5 al-|A4|.5 low|G4|1.5" },
        R5: { c: ["C", "D"], m: "Hey!|A5|1 ~|-|1 Hey!|A5|1 ~|-|1 ev-|G5|.5 ery-|E5|.5 one|D5|1 jumps|E5|2" },
        R6: { c: ["Em", "Em"], m: "yeah,|E5|.5 rain-|G5|.5 bow|A5|1 rock!|G5|4 ~|-|2" },
      },
      order: ["R1", "R2", "R1", "R2", "R3", "R4", "R5", "R3", "R4", "R6"],
    },
    synth: {
      id: "synth",
      title: "Mirror Palace",
      kind: "Synthpop · 4/4 · super fast",
      diff: "Expert",
      desc: "Dark and glittering, with lightning-fast notes. Only for true karaoke stars!",
      bpm: 144, meter: 4, travel: 1.15, holds: true, color: "#7fe3ff", emoji: "🪞", style: "synth",
      intro: ["Am", "F", "C", "G"], outro: ["Am", "F", "Am"],
      lines: {
        S1: { c: ["Am", "F"], m: "Mir-|A4|.5 ror,|C5|.5 mir-|E5|.5 ror|A5|.5 on|G5|.5 the|E5|.5 wall,|D5|1 ~|-|.5 who's|C5|.5 the|D5|.5 pret-|E5|.5 ti-|G5|.5 est|A5|.5 doll|G5|1" },
        S2: { c: ["C", "G"], m: "glass|E5|.5 and|E5|.5 glit-|G5|.5 ter|E5|.5 in|D5|.5 my|C5|.5 hand,|D5|1 ~|-|.5 I|C5|.5 see|D5|.5 me|E5|.5 end-|G5|.5 less-|E5|.5 ly|C5|1" },
        S3: { c: ["Dm", "Am"], m: "spin|D5|1 and|E5|.5 spin|F5|.5 and|E5|1 spin|D5|1 and|C5|.5 spin|D5|.5 ~|-|1 and|A4|.5 spin|C5|1.5" },
        S4: { c: ["F", "G"], m: "till|C5|.5 I|D5|.5 shat-|E5|1 ter|G5|.5 in-|A5|.5 to|G5|1 shards|E5|1 of|D5|1 glass|C5|2" },
        S5: { c: ["Am", "F"], m: "Mir-|A5|.5 ror|A5|.5 pal-|G5|.5 ace,|A5|1.5 the|E5|.5 key|G5|.5 be-|E5|1 longs|D5|.5 to|C5|.5 me|D5|2" },
        S6: { c: ["C", "G"], m: "break|E5|.5 the|E5|.5 mir-|G5|.5 ror,|A5|1.5 run|G5|.5 to|E5|.5 the|D5|.5 light|E5|1 ~|-|.5 of|D5|.5 the|C5|.5 night|A4|1" },
      },
      order: ["S1", "S2", "S3", "S4", "S5", "S6", "S1", "S2", "S5", "S6", "S5", "S6"],
    },
    bubble: {
      id: "bubble",
      title: "Bubble Bath Bop",
      kind: "Disco-pop · 4/4 · bouncy",
      diff: "Easy",
      desc: "Rubber ducks, strawberry shampoo and a bathtub full of foam. Cheerful and easy to sing along.",
      bpm: 104, meter: 4, travel: 1.8, holds: false, color: "#8fe0ff", emoji: "🫧", style: "disco",
      intro: ["C", "Am", "F", "G"], outro: ["F", "G", "C"],
      lines: {
        B1: { c: ["C", "Am"], m: "Bub-|E5|1 bles|G5|1 in|E5|1 the|D5|1 bath-|C5|1 tub,|D5|1 pop|E5|2" },
        B2: { c: ["F", "G"], m: "rub-|G4|1 ber|A4|1 duck|E5|1 goes|F5|1 quack|E5|1 quack|D5|1 quack|C5|2" },
        B3: { c: ["C", "Am"], m: "Splash|G5|1 splash|G5|1 splash,|A5|1 the|G5|1 foam|E5|1 is|D5|1 high|E5|2" },
        B4: { c: ["F", "G"], m: "wash|C5|1 my|D5|1 hair|E5|1 with|D5|1 straw-|A4|1 ber-|C5|1 ry|G4|2" },
        B5: { c: ["Am", "F"], m: "Bop|A5|1 bop|G5|1 bop,|E5|1 ~|-|1 bub-|E5|1 ble|D5|1 bop|C5|2" },
        B6: { c: ["G", "C"], m: "squeak-|D5|1 y|E5|1 clean|G5|1 from|E5|1 top|D5|1 to|D5|1 toe|C5|2" },
      },
      order: ["B1", "B2", "B3", "B4", "B5", "B6", "B1", "B2", "B5", "B6"],
    },
    crown: {
      id: "crown",
      title: "Paper Crown Waltz",
      kind: "Royal waltz · 3/4 · hold notes",
      diff: "Medium",
      desc: "A swirling ballroom waltz about a crown made of paper and glue. Hold the long notes like a real queen.",
      bpm: 100, meter: 3, travel: 1.7, holds: true, color: "#ffe066", emoji: "👑", style: "waltz",
      intro: ["C", "G", "C"], outro: ["F", "C"],
      lines: {
        P1: { c: ["C", "G"], m: "I|E5|1 made|G5|1 a|E5|1 crown|D5|3" },
        P2: { c: ["Am", "F"], m: "out|C5|1 of|D5|1 pa-|E5|1 per|D5|1 and|C5|1 glue|A4|1" },
        P3: { c: ["C", "G"], m: "glit-|G5|1 ter|A5|1 on|G5|1 the|E5|1 points|D5|2" },
        P4: { c: ["F", "C"], m: "now|C5|1 I'm|D5|1 queen|E5|1 for|D5|1 you|C5|2" },
        P5: { c: ["Am", "Em"], m: "Bow|A5|1 to|G5|1 me,|E5|1 lit-|G5|1 tle|E5|1 bears|D5|1" },
        P6: { c: ["F", "G"], m: "dance|C5|1 in|D5|1 the|E5|1 hall|G5|3" },
        P7: { c: ["C", "C"], m: "long|E5|1 live|D5|1 the|C5|1 doll|C5|3" },
      },
      order: ["P1", "P2", "P3", "P4", "P5", "P6", "P1", "P2", "P3", "P4", "P5", "P6", "P7"],
    },
    sleepover: {
      id: "sleepover",
      title: "Sleepover Secrets",
      kind: "Lo-fi · 4/4 · hold notes",
      diff: "Medium",
      desc: "A whispery song from inside a pillow fort, with fairy lights and secrets until dawn.",
      bpm: 88, meter: 4, travel: 1.8, holds: true, color: "#d8b8ff", emoji: "🏰", style: "lofi",
      intro: ["Am", "F"], outro: ["Am", "F", "Am"],
      lines: {
        O1: { c: ["Am", "F"], m: "Pil-|A4|1 low|C5|1 fort|E5|1 and|D5|1 fair-|C5|1 y|D5|1 lights|E5|2" },
        O2: { c: ["C", "G"], m: "whis-|G5|1 per|E5|1 so|D5|1 the|C5|1 grown-|D5|1 ups|E5|1 sleep|D5|2" },
        O3: { c: ["Am", "F"], m: "Tell|E5|1 me|G5|1 your|A5|1 se-|G5|1 cret,|E5|2 ~|-|2" },
        O4: { c: ["C", "G"], m: "I|C5|1 will|D5|1 nev-|E5|1 er|D5|1 tell|C5|4" },
        O5: { c: ["F", "G"], m: "flash-|C5|1 light|D5|1 un-|E5|1 der|F5|1 blan-|E5|1 kets,|D5|1 shh|C5|2" },
        O6: { c: ["Am", "Am"], m: "se-|A4|1 crets|C5|1 till|D5|1 the|E5|1 dawn|A4|4" },
      },
      order: ["O1", "O2", "O3", "O4", "O1", "O2", "O5", "O6", "O3", "O4", "O5", "O6"],
    },
    ribbon: {
      id: "ribbon",
      title: "Nightmare Ribbon",
      kind: "Dark synth · 4/4 · fast",
      diff: "Hard",
      desc: "Black and pink velvet, tied tight around every bad dream. Fast notes with tricky rests.",
      bpm: 132, meter: 4, travel: 1.25, holds: true, color: "#ff5c9e", emoji: "🎀", style: "synth",
      intro: ["Em", "C", "G", "D"], outro: ["Em", "C", "Em"],
      lines: {
        N1: { c: ["Em", "C"], m: "Tie|E5|.5 a|E5|.5 rib-|G5|.5 bon|E5|.5 round|D5|1 my|E5|.5 night-|G5|.5 mares,|A5|2 ~|-|1 tight|G5|1" },
        N2: { c: ["G", "D"], m: "pull|D5|.5 it|E5|.5 hard|G5|1 and|E5|.5 make|D5|.5 a|B4|.5 bow|A4|1.5 ~|-|1 so|C5|.5 they|D5|.5 stay|E5|1" },
        N3: { c: ["Em", "C"], m: "Black|E5|.5 and|G5|.5 pink|A5|1 and|G5|.5 vel-|E5|.5 vet|G5|1 dreams|A5|2 ~|-|2" },
        N4: { c: ["G", "D"], m: "no|D5|.5 more|E5|.5 mon-|G5|.5 sters|E5|.5 un-|D5|.5 der|C5|.5 my|A4|1 bed|E5|4" },
      },
      order: ["N1", "N2", "N1", "N2", "N3", "N4", "N3", "N4", "N1", "N2", "N3", "N4"],
    },
    // ---- Premium songs: cost munten per play (price), sung with concert effects ----
    gala: {
      id: "gala",
      price: 60,
      title: "Golden Gala",
      kind: "Ballroom pop · 4/4 · premium",
      diff: "Medium",
      desc: "Chandeliers, velvet gowns and a golden spotlight. Premium song with stage lasers, confetti and double-shine rewards.",
      bpm: 112, meter: 4, travel: 1.5, holds: true, color: "#ffc94d", emoji: "🥇", style: "vip",
      intro: ["C", "Am", "F", "G"], outro: ["F", "G", "C"],
      lines: {
        G1: { c: ["C", "Am"], m: "Gold-|E5|.5 en|E5|.5 lights|G5|1 on|E5|.5 the|D5|.5 ball-|A4|.5 room|C5|.5 floor,|E5|2 ~|-|2" },
        G2: { c: ["F", "G"], m: "dol-|G4|.5 lies|A4|.5 in|C5|1 their|F5|1 vel-|E5|.5 vet|D5|.5 gowns|C5|2 ~|-|2" },
        G3: { c: ["Am", "F"], m: "Spin|A5|1 me|G5|1 round|E5|1 the|G5|.5 chan-|A5|.5 de-|G5|1 lier|E5|3" },
        G4: { c: ["G", "C"], m: "to-|D5|.5 night|E5|.5 I|G5|1 shine|A5|1 like|G5|1 gold|C6|4" },
      },
      order: ["G1", "G2", "G1", "G2", "G3", "G4", "G3", "G4"],
    },
    neon: {
      id: "neon",
      price: 90,
      title: "Neon Heartbeat",
      kind: "Electro-pop · 4/4 · premium",
      diff: "Expert",
      desc: "Pink and blue neon, a pounding beat and lightning-fast notes. The ultimate premium challenge with full concert effects.",
      bpm: 136, meter: 4, travel: 1.2, holds: true, color: "#5ee0ff", emoji: "💗", style: "synth",
      intro: ["Am", "F", "C", "G"], outro: ["Am", "F", "Am"],
      lines: {
        H1: { c: ["Am", "F"], m: "Ne-|A4|.5 on|C5|.5 hearts|E5|.5 are|E5|.5 beat-|G5|.5 ing|E5|.5 fast,|D5|1 ~|-|.5 boom|C5|.5 boom|D5|.5 boom|E5|2.5" },
        H2: { c: ["C", "G"], m: "pink|G5|.5 and|E5|.5 blue|G5|.5 the|A5|.5 lights|G5|1 go|E5|.5 by|D5|.5 so|C5|.5 fast|D5|1.5 ~|-|2" },
        H3: { c: ["Dm", "Am"], m: "dance|D5|.5 dance|F5|.5 dance|A5|1 in|G5|.5 the|F5|.5 e-|E5|.5 lec-|D5|.5 tric|E5|.5 night|C5|1.5 ~|-|2" },
        H4: { c: ["F", "G"], m: "my|C5|.5 heart|E5|.5 is|G5|.5 a|A5|.5 dis-|G5|.5 co|E5|.5 light|D5|1 shin-|E5|.5 ing|G5|.5 bright|A5|3" },
      },
      order: ["H1", "H2", "H1", "H2", "H3", "H4", "H3", "H4", "H1", "H2"],
    },
    diamant: {
      id: "diamant",
      exclusive: true,
      title: "Diamond Dream",
      kind: "Stadium pop · 4/4 · exclusive",
      diff: "VIP",
      desc: "The exclusive concert song of the Star Stage.",
      bpm: 124, meter: 4, travel: 1.4, holds: true, color: "#ffd34d", emoji: "💎", style: "vip",
      intro: ["F", "G", "Em", "Am"], outro: ["F", "G", "C"],
      lines: {
        V1: { c: ["F", "G"], m: "Lights|C5|1 up-|D5|.5 on|E5|.5 the|G5|1 stage|E5|.5 now,|D5|.5 ev-|C5|1 ery-|D5|1 thing|E5|1 sparkles|D5|1" },
        V2: { c: ["Em", "Am"], m: "thou-|E5|.5 sand|E5|.5 dol-|G5|.5 lies|E5|.5 call-|D5|1 ing|C5|1 my|D5|1 name|A4|3" },
        V3: { c: ["F", "G"], m: "Di-|A5|1 a-|G5|.5 mond|E5|.5 dream,|G5|2 I'm|E5|.5 float-|G5|.5 ing|A5|1 right|G5|1 through|E5|1" },
        V4: { c: ["C", "C"], m: "this|E5|.5 is|D5|.5 my|C5|1 mo-|D5|1 ment,|E5|1 here|G5|1 is|A5|1 my|G5|.5 home|C6|1.5" },
      },
      order: ["V1", "V2", "V1", "V2", "V3", "V4", "V3", "V4"],
    },
  };
  const SONG_IDS = Object.keys(SONGS).filter((id) => !SONGS[id].exclusive);
  const DIFF_MULT = { Easy: 1, Medium: 1.2, Hard: 1.4, Expert: 1.7, VIP: 1 };

  function buildSong(def) {
    const spb = 60 / def.bpm;
    let beat = 0;
    const notes = [], lines = [], bars = [], guide = [];
    const pushBars = (list) => list.forEach((ch) => { bars.push({ beat, chord: ch }); beat += def.meter; });
    pushBars(def.intro);
    for (const key of def.order) {
      const L = def.lines[key];
      const start = beat;
      const line = { start: start * spb, syl: [] };
      L.c.forEach((ch, i) => bars.push({ beat: start + i * def.meter, chord: ch }));
      for (const tok of L.m.split(" ")) {
        const [syl, nn, b] = tok.split("|");
        const dur = parseFloat(b);
        if (syl !== "~") {
          const midi = noteToMidi(nn);
          const hold = def.holds && dur >= 2;
          const n = {
            // hold notes end half a beat early so the next note in the same lane can be pressed again
            time: beat * spb, end: (beat + dur - (hold ? 0.5 : 0)) * spb, dur: dur * spb, midi, lane: laneOf(midi), hold,
            judged: false, holding: false, result: null,
          };
          notes.push(n);
          guide.push(n);
          line.syl.push({ text: syl, time: n.time, end: n.end });
        }
        beat += dur;
      }
      const expected = L.c.length * def.meter;
      if (Math.abs(beat - start - expected) > 1e-6) console.warn(`[jae] line ${key} has ${beat - start} beats, expected ${expected}`);
      line.end = beat * spb;
      lines.push(line);
    }
    pushBars(def.outro);
    for (const b of bars) b.time = b.beat * spb;
    return { def, spb, notes, lines, bars, guide, length: beat * spb };
  }
  window.__jaeSongs = { SONGS, buildSong };

  // ---------- Audio ----------
  class Sound {
    constructor() {
      this.ac = null;
      this.muted = (() => { try { return localStorage.getItem("jae-muted") === "1"; } catch { return false; } })();
    }
    ensure() {
      if (!this.ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ac = new AC();
        this.master = this.ac.createGain();
        this.master.gain.value = this.muted ? 0 : 0.9;
        this.master.connect(this.ac.destination);
        this.sfxBus = this.ac.createGain(); this.sfxBus.gain.value = 0.7; this.sfxBus.connect(this.master);
        const len = this.ac.sampleRate;
        this.noiseBuf = this.ac.createBuffer(1, len, this.ac.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ac.state === "suspended" && !this.paused) this.ac.resume();
      return this.ac;
    }
    get now() { return this.ac ? this.ac.currentTime : 0; }
    setMuted(m) {
      this.muted = m;
      try { localStorage.setItem("jae-muted", m ? "1" : "0"); } catch {}
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ac.currentTime, 0.03);
    }
    pause(p) {
      this.paused = p;
      if (!this.ac) return;
      if (p) this.ac.suspend(); else this.ac.resume();
    }
    bus(vol = 1) {
      const g = this.ac.createGain(); g.gain.value = vol; g.connect(this.master); return g;
    }
    // A plucked/held tone.
    tone({ t, f, dur = 0.3, type = "sine", vol = 0.1, a = 0.005, r = null, dest, lp, vib = 0, detune = 0 }) {
      const ac = this.ac; if (!ac) return null;
      t = Math.max(t, ac.currentTime);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
      let node = o;
      if (lp) { const fl = ac.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = lp; o.connect(fl); node = fl; }
      node.connect(g); g.connect(dest || this.sfxBus);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + a);
      if (r == null) g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      else { g.gain.setValueAtTime(vol, t + Math.max(a, dur - r)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
      let lfo = null;
      if (vib) {
        lfo = ac.createOscillator(); const lg = ac.createGain();
        lfo.frequency.value = 5.5; lg.gain.value = vib; lfo.connect(lg); lg.connect(o.frequency);
        lfo.start(t + 0.12); lfo.stop(t + dur + 0.05);
      }
      o.start(t); o.stop(t + dur + 0.05);
      return { o, g, lfo };
    }
    noise({ t, dur = 0.1, vol = 0.2, hp = 0, lp = 0, dest }) {
      const ac = this.ac; if (!ac) return;
      t = Math.max(t, ac.currentTime);
      const s = ac.createBufferSource(); s.buffer = this.noiseBuf;
      let node = s;
      if (hp) { const f = ac.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp; node.connect(f); node = f; }
      if (lp) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; node.connect(f); node = f; }
      const g = ac.createGain(); node.connect(g); g.connect(dest || this.sfxBus);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    }
    kick(t, dest, vol = 0.55) {
      const ac = this.ac; if (!ac) return;
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.35);
    }
    snare(t, dest, vol = 0.22) {
      this.noise({ t, dur: 0.17, vol, hp: 1400, dest });
      this.tone({ t, f: 196, dur: 0.1, type: "triangle", vol: vol * 0.6, dest });
    }
    hat(t, dest, vol = 0.06) { this.noise({ t, dur: 0.04, vol, hp: 7000, dest }); }
    sfx(name) {
      const ac = this.ensure(); if (!ac) return;
      const t = ac.currentTime + 0.005;
      const T = (f, d, v, type = "sine", dt = 0) => this.tone({ t: t + dt, f, dur: d, vol: v, type });
      switch (name) {
        case "door": T(523, 0.15, 0.12, "triangle"); T(784, 0.25, 0.1, "triangle", 0.08); this.noise({ t, dur: 0.2, vol: 0.05, lp: 900 }); break;
        case "teddy": [784, 988, 1175, 1568].forEach((f, i) => T(f, 0.25, 0.09, "sine", i * 0.06)); break;
        case "pop": this.noise({ t, dur: 0.09, vol: 0.32, hp: 600 }); T(rand(700, 1100), 0.12, 0.12, "triangle"); break;
        case "gold": this.noise({ t, dur: 0.09, vol: 0.25, hp: 600 }); [1046, 1318, 1568].forEach((f, i) => T(f, 0.2, 0.08, "sine", i * 0.05)); break;
        case "sad": T(330, 0.3, 0.12, "sawtooth"); T(262, 0.4, 0.1, "sawtooth", 0.15); break;
        case "win": [523, 659, 784, 1046, 1318].forEach((f, i) => T(f, 0.35, 0.1, "triangle", i * 0.09)); break;
        case "lose": [392, 349, 330, 262].forEach((f, i) => T(f, 0.35, 0.1, "triangle", i * 0.14)); break;
        case "click": T(880, 0.06, 0.06, "square"); break;
        case "count": T(660, 0.12, 0.1, "triangle"); break;
        case "go": T(988, 0.25, 0.12, "triangle"); break;
        case "tap": T(1320, 0.05, 0.03, "sine"); break;
        case "miss": this.noise({ t, dur: 0.08, vol: 0.06, lp: 500 }); break;
        case "coin": T(1318, 0.08, 0.08, "square"); T(1760, 0.22, 0.07, "square", 0.07); break;
        case "buy": [784, 1046, 1318, 1568, 2093].forEach((f, i) => T(f, 0.2, 0.07, "triangle", i * 0.05)); this.noise({ t, dur: 0.15, vol: 0.05, hp: 5000 }); break;
        case "levelup": [523, 659, 784, 1046, 784, 1046, 1318, 1568].forEach((f, i) => T(f, 0.3, 0.09, "square", i * 0.08)); break;
        case "flip": this.noise({ t, dur: 0.05, vol: 0.12, hp: 2000 }); T(660, 0.06, 0.04, "triangle"); break;
        case "match": [880, 1175].forEach((f, i) => T(f, 0.2, 0.09, "sine", i * 0.07)); break;
        case "stack": T(220, 0.14, 0.18, "triangle"); this.noise({ t, dur: 0.06, vol: 0.12, lp: 1200 }); break;
        case "perfect": [1046, 1568, 2093].forEach((f, i) => T(f, 0.18, 0.07, "sine", i * 0.04)); break;
        case "hurt": T(180, 0.25, 0.14, "sawtooth"); this.noise({ t, dur: 0.2, vol: 0.1, lp: 800 }); break;
        case "thunder": this.noise({ t, dur: 1.4, vol: 0.35, lp: 300 }); this.noise({ t: t + 0.05, dur: 0.25, vol: 0.2, hp: 1500 }); break;
        case "ghost": this.tone({ t, f: 440, dur: 0.9, vol: 0.06, type: "sine", vib: 30 }); this.tone({ t, f: 466, dur: 0.9, vol: 0.04, type: "sine", vib: 24 }); break;
        case "chime": [1568, 2093, 2637].forEach((f, i) => T(f, 0.4, 0.05, "sine", i * 0.05)); break;
        case "firework": this.noise({ t, dur: 0.5, vol: 0.18, hp: 400 }); T(120, 0.3, 0.2, "sine"); break;
        case "whoosh": this.noise({ t, dur: 0.3, vol: 0.06, hp: 900, lp: 3000 }); break;
      }
    }
  }

  // Background loops for the open map (music box) and inside the club (soft disco).
  const LOOPS = {
    town: { bpm: 84, meter: 4, chords: ["C", "Am", "F", "G", "C", "Em", "F", "G"] },
    club: { bpm: 108, meter: 4, chords: ["Am", "F", "C", "G"] },
    spooky: { bpm: 60, meter: 4, chords: ["Am", "Dm", "Am", "Em"] },
    sky: { bpm: 72, meter: 4, chords: ["F", "C", "Am", "G"] },
  };
  class Ambient {
    constructor(snd, kind) {
      this.snd = snd; this.kind = kind; this.def = LOOPS[kind];
      this.bar = 0; this.next = snd.now + 0.15;
      this.out = snd.bus(0.55);
    }
    update() {
      const s = this.snd, ac = s.ac; if (!ac) return;
      const spb = 60 / this.def.bpm;
      if (this.next < ac.currentTime - 0.1) this.next = ac.currentTime + 0.05; // after a pause: don't replay missed bars
      while (this.next < ac.currentTime + 0.4) {
        const ch = CHORDS[this.def.chords[this.bar % this.def.chords.length]];
        const t0 = this.next;
        if (this.kind === "town") {
          s.tone({ t: t0, f: mtof(ch[0] - 12), dur: spb * 3.5, vol: 0.06, dest: this.out });
          for (let i = 0; i < 8; i++) {
            const n = ch[[0, 1, 2, 1, 0, 2, 1, 2][i]] + 24 - (i === 4 ? 12 : 0);
            s.tone({ t: t0 + i * spb * 0.5, f: mtof(n), dur: 0.9, vol: 0.035, dest: this.out });
          }
        } else if (this.kind === "spooky") {
          s.tone({ t: t0, f: mtof(ch[0] - 24), dur: spb * 4.2, type: "sawtooth", vol: 0.04, lp: 260, a: 0.8, r: 1, dest: this.out });
          s.tone({ t: t0, f: mtof(ch[0] - 23), dur: spb * 4.2, type: "sine", vol: 0.03, a: 1, r: 1, dest: this.out });
          for (let i = 0; i < 3; i++) s.tone({ t: t0 + rand(0, spb * 4), f: mtof(ch[i % 3] + 24 + pick([0, 1, 6])), dur: 1.6, vol: 0.018, vib: 8, dest: this.out });
        } else if (this.kind === "sky") {
          ch.forEach((n) => s.tone({ t: t0, f: mtof(n), dur: spb * 4.2, type: "triangle", vol: 0.022, a: 0.8, r: 1, dest: this.out }));
          for (let i = 0; i < 8; i++) s.tone({ t: t0 + i * spb * 0.5, f: mtof(ch[[0, 2, 1, 2][i % 4]] + 24), dur: 1.4, vol: 0.022, dest: this.out });
          s.tone({ t: t0, f: mtof(ch[0] - 12), dur: spb * 4, vol: 0.05, dest: this.out });
        } else {
          for (let b = 0; b < 4; b++) {
            s.kick(t0 + b * spb, this.out, 0.22);
            s.hat(t0 + (b + 0.5) * spb, this.out, 0.035);
            s.tone({ t: t0 + b * spb, f: mtof(ch[0] - 24), dur: spb * 0.45, type: "triangle", vol: 0.08, dest: this.out });
            s.tone({ t: t0 + (b + 0.5) * spb, f: mtof(ch[0] - 12), dur: spb * 0.4, type: "triangle", vol: 0.05, dest: this.out });
          }
          ch.forEach((n) => s.tone({ t: t0, f: mtof(n), dur: spb * 4, type: "triangle", vol: 0.018, a: 0.3, r: 0.4, dest: this.out }));
          s.tone({ t: t0 + spb * 2, f: mtof(ch[2] + 12), dur: 0.8, vol: 0.03, dest: this.out });
        }
        this.next += spb * this.def.meter;
        this.bar++;
      }
    }
    stop() {
      const ac = this.snd.ac; if (!ac) return;
      this.out.gain.setTargetAtTime(0, ac.currentTime, 0.12);
      const o = this.out; setTimeout(() => o.disconnect(), 1500);
    }
  }

  // ---------- Map layout ----------
  const TOWN = { w: 3900, h: 1900 };
  const CLUB = { x: 1080, y: 330, w: 440, h: 190, door: { x: 1300, y: 520 } };
  const TENT = { x: 1980, y: 790, w: 220, h: 110, spot: { x: 2090, y: 960 } };
  const BASKET = { x: 520, y: 1000, r: 42 };
  const FOUNTAIN = { x: 1300, y: 1000, r: 78 };
  const CAROUSEL = { x: 650, y: 1560, r: 130 };
  const HOUSES = [
    { x: 180, y: 330, w: 300, h: 160, wall: "#f6d2dc", trim: "#e8a0b8", roof: "#8a4a52", name: "Dollhouse", spot: { x: 330, y: 530 } },
    { x: 2120, y: 330, w: 300, h: 160, wall: "#d4e8f2", trim: "#8fbcd6", roof: "#4b5d78", name: "Nursery", spot: { x: 2270, y: 530 } },
    { x: 1980, y: 1520, w: 300, h: 160, wall: "#e4daf4", trim: "#b9a2e0", roof: "#5e4b7a", name: "Candy Shop", shop: true, spot: { x: 2130, y: 1720 } },
  ];
  const BLOCKS = [
    { x: 1150, y: 1520, s: 86, letter: "J", color: "#ff8cc0" },
    { x: 1250, y: 1545, s: 86, letter: "A", color: "#a8dcff" },
    { x: 1350, y: 1520, s: 86, letter: "E", color: "#b8f0d8" },
  ];
  const BLOCK_SPOT = { x: 1250, y: 1610 };
  // New everyday activities: Wishing Fountain toss, Cupcake Café, Pony Melody at the carousel.
  const WISH_SPOT = { x: 1300, y: 1112 };
  const PONY_SPOT = { x: 650, y: 1718 };
  const CAFE = { x: 1560, y: 1300, w: 280, h: 150, spot: { x: 1700, y: 1495 } };
  const CUPCAKE_TOPS = [
    { ic: "🍓", name: "Strawberry", c: "#ff8cc0" }, { ic: "🍫", name: "Chocolate", c: "#8a5a44" },
    { ic: "🌈", name: "Sprinkles", c: "#cdb6ff" }, { ic: "🍒", name: "Cherry", c: "#ff4f6e" },
  ];
  const PONIES = [
    { ic: "🦄", c: "#ff8cc0", midi: 72 }, { ic: "🐴", c: "#a8dcff", midi: 76 },
    { ic: "🦓", c: "#b8f0d8", midi: 79 }, { ic: "🎠", c: "#cdb6ff", midi: 84 },
  ];
  const POSES = [{ ic: "💋", name: "Kiss" }, { ic: "✌️", name: "Peace" }, { ic: "💖", name: "Heart" }, { ic: "⭐", name: "Star" }];
  // VIP district (east of the golden gate): exclusive activities, paid with munten.
  const GATE = { x: 2600, y: 1000 };
  const STAGE = { x: 2720, y: 330, w: 380, h: 190, spot: { x: 2910, y: 565 } };
  const HAUNT = { x: 2720, y: 1380, w: 340, h: 180, spot: { x: 2890, y: 1605 } };
  const BALLOON = { x: 3200, y: 1000, r: 66, spot: { x: 3200, y: 1110 } };
  const RUNWAY = { x: 3420, y: 360, w: 340, h: 160, spot: { x: 3590, y: 590 } };
  const CAVE = { x: 3440, y: 1420, w: 300, h: 150, spot: { x: 3590, y: 1640 } };
  // golden VIP paths (drawn on top of the pastel ground)
  const VIP_PATHS = [
    { x: 2600, y: 950, w: 500, h: 100 }, { x: 2880, y: 520, w: 60, h: 430 }, { x: 2860, y: 1050, w: 60, h: 510 },
    { x: 3266, y: 965, w: 334, h: 70 }, { x: 3560, y: 520, w: 60, h: 900 },
  ];
  const PATHS = [
    { x: 280, y: 950, w: 2820, h: 100 }, { x: 1250, y: 520, w: 100, h: 1300 },
    { x: 300, y: 490, w: 60, h: 460 }, { x: 2240, y: 490, w: 60, h: 460 }, { x: 1350, y: 1690, w: 810, h: 60 },
    { x: 2880, y: 520, w: 60, h: 430 }, { x: 2860, y: 1050, w: 60, h: 510 },
    { x: 3266, y: 965, w: 334, h: 70 }, { x: 3560, y: 520, w: 60, h: 900 },
  ];
  const LAMPS = [
    [420, 930], [800, 1070], [1100, 930], [1540, 1070], [1820, 930], [2180, 1070], [2470, 930], [2760, 1070], [3040, 930],
    [1230, 700], [1370, 1300], [1370, 1650], [1700, 1770], [2000, 1770], [2860, 700], [2840, 1300],
    [3400, 1060], [3540, 760], [3640, 1300], [1530, 1480], [560, 1700],
  ].map(([x, y]) => ({ x, y, r: 9 }));
  const BENCHES = [{ x: 1030, y: 1160, w: 64, h: 18 }, { x: 1510, y: 820, w: 64, h: 18 }, { x: 2400, y: 1080, w: 64, h: 18 }, { x: 3000, y: 1080, w: 64, h: 18 }, { x: 3700, y: 1080, w: 64, h: 18 }];
  const BUSHES = [
    [210, 505], [450, 505], [2150, 505], [2390, 505], [2010, 1695], [2250, 1695], [1050, 535], [1550, 535],
    [2700, 545], [3120, 545], [2700, 1575], [3080, 1575], [3320, 880], [3320, 1120], [2560, 880], [2560, 1120],
    [3410, 545], [3770, 545], [3420, 1595], [3760, 1595], [1580, 1475], [1820, 1475],
  ].map(([x, y], i) => ({ x, y, s: 0.8 + hash(i * 5.3) * 0.5, flower: i % 3 === 0 }));
  const TREES = [
    [150, 600], [640, 600], [860, 740], [1720, 660], [1880, 720], [2460, 620], [150, 1460], [980, 1720],
    [1080, 1340], [1480, 1500], [1900, 1250], [2480, 1720], [1640, 1580], [420, 1820], [880, 1850], [2300, 1150],
    [760, 280], [1820, 260], [2480, 1300], [130, 1220],
    [2660, 180], [3300, 260], [3330, 640], [2700, 800], [3020, 720], [2760, 1220], [3300, 1340], [3250, 1760], [2660, 1820], [3050, 1820],
    [3860, 300], [3850, 700], [3380, 780], [3850, 1250], [3350, 1280], [3820, 1800], [3380, 1800], [3700, 220],
  ].map(([x, y], i) => ({ x, y, r: 20, kind: ["oak", "blossom", "pine", "oak", "birch"][i % 5], seed: i, sway: hash(i * 2.2) * 6 }));
  const TEDDY_SPOTS = [[240, 760], [900, 240], [1750, 240], [2450, 840], [2400, 1400], [1660, 1800], [960, 1250], [300, 1330]];
  const NPC_DEFS = [
    { name: "Lotje", dress: "#ff8cc0", ears: true, home: [900, 1000], say: `Have you seen the karaoke club yet? There are ${SONG_IDS.length} songs to sing now, and two golden premium songs!` },
    { name: "Mimi", dress: "#b8f0d8", ears: false, home: [1700, 1000], say: "Every activity gives XP and coins. Spend your coins on goodies in the Candy Shop!" },
    { name: "Pip", dress: "#cdb6ff", ears: true, home: [600, 820], say: "All my teddies are lost… Start the Teddy Hunt at the basket!" },
    { name: "Bo", dress: "#a8dcff", ears: false, home: [1300, 1350], say: "At the J-A-E blocks you can build a mega tower. How high can you go?" },
    { name: "Noor", dress: "#ffd59e", ears: true, home: [1900, 1700], say: "The Candy Shop sells tiaras, pets and even roller skates!" },
    { name: "Fien", dress: "#ffe066", ears: false, home: [2450, 1000], say: "Behind the golden gate is the VIP District. You can play exclusive activities there with coins!" },
    { name: "Juul", dress: "#9b7bdc", ears: true, home: [3000, 1000], say: "It's pitch dark in the Haunted Dollhouse… Bring your flashlight!" },
    { name: "Coco", dress: "#ffc2d9", ears: false, home: [1700, 1580], say: "The Cupcake Café needs a helper! Make the orders in the right order, quick quick!" },
    { name: "Wren", dress: "#7fe3ff", ears: true, home: [880, 1700], say: "Each carousel pony sings its own note. Can you remember the melody?" },
    { name: "Stella", dress: "#ff6fae", ears: false, home: [3500, 1000], say: "The Starlight Runway and the Crystal Cave are brand new in the VIP District. So fancy!" },
  ];
  const ROOM = { w: 1000, h: 780 };
  const MIC = { x: 500, y: 265 };
  const TABLES = [[180, 450], [820, 450], [230, 640], [770, 640]].map(([x, y]) => ({ x, y, r: 46 }));
  // Spookpoppenhuis interior
  const HROOM = { w: 1400, h: 1000 };
  const HFURN = [
    { x: 0, y: 0, w: 1400, h: 120, kind: "wall" },
    { x: 160, y: 190, w: 180, h: 120, kind: "bed" }, { x: 560, y: 150, w: 120, h: 60, kind: "ward" },
    { x: 980, y: 200, w: 200, h: 110, kind: "bed" }, { x: 250, y: 560, w: 140, h: 140, kind: "table" },
    { x: 620, y: 460, w: 180, h: 70, kind: "sofa" }, { x: 1000, y: 560, w: 90, h: 200, kind: "ward" },
    { x: 520, y: 760, w: 220, h: 70, kind: "piano" }, { x: 1180, y: 820, w: 120, h: 90, kind: "box" },
    { x: 60, y: 860, w: 120, h: 90, kind: "box" },
  ];
  const HBOX_SPOTS = [[90, 170], [460, 260], [1300, 200], [130, 480], [860, 360], [700, 640], [1250, 600], [380, 900], [880, 920], [1150, 420]];

  // Icons on the minimap (bottom-left while exploring). vip = golden badge.
  const MAP_MARKERS = [
    { icon: "🎤", x: 1300, y: 420 }, { icon: "🧩", x: 330, y: 420 }, { icon: "🍼", x: 2270, y: 420 }, { icon: "🛍️", x: 2130, y: 1600 },
    { icon: "🎈", x: 2090, y: 850 }, { icon: "🧸", x: 520, y: 1000 }, { icon: "🧱", x: 1250, y: 1520 }, { icon: "🪙", x: 1300, y: 1000 },
    { icon: "🎠", x: 650, y: 1560 }, { icon: "🧁", x: 1700, y: 1380 },
    { icon: "💎", x: 2910, y: 420, vip: true }, { icon: "🕯️", x: 2890, y: 1470, vip: true }, { icon: "🌙", x: 3200, y: 960, vip: true },
    { icon: "👠", x: 3590, y: 440, vip: true }, { icon: "💠", x: 3590, y: 1490, vip: true },
  ];

  const LANE_COLORS = ["#ff8cc0", "#a8dcff", "#b8f0d8", "#cdb6ff"];
  const LANE_KEYS = ["D", "F", "J", "K"];
  const KEY_LANE = { d: 0, f: 1, j: 2, k: 3, arrowleft: 0, arrowdown: 1, arrowup: 2, arrowright: 3 };

  // ---------- Game ----------
  class JaeGame {
    constructor(root) {
      this.root = root;
      this.canvas = root.querySelector(".jw-canvas");
      this.c = this.canvas.getContext("2d");
      this.snd = new Sound();
      this.save = loadSave();
      this.keys = new Set();
      this.mode = "intro";
      this.scene = "town";
      this.jae = { x: 1300, y: 700, walk: 0, moving: false };
      this.t = 0;
      this.joy = null;
      this.ambient = null;
      this.hunt = null;
      this.toast = null;
      this.particles = [];
      this.npcs = NPC_DEFS.map((d, i) => ({ ...d, x: d.home[0], y: d.home[1], tx: d.home[0], ty: d.home[1], wait: hash(i) * 3, walk: 0 }));
      this.flowers = Array.from({ length: 240 }, (_, i) => ({
        x: 60 + hash(i * 3.1) * (TOWN.w - 120), y: 60 + hash(i * 7.7) * (TOWN.h - 120),
        c: ["#ff8cc0", "#ffffff", "#a8dcff", "#cdb6ff", "#ffe066"][i % 5], s: 2 + hash(i) * 2.2,
      })).filter((f) => !this.inPath(f.x, f.y, 20));
      this.grassTufts = Array.from({ length: 420 }, (_, i) => ({ x: hash(i * 1.37) * TOWN.w, y: hash(i * 9.1) * TOWN.h, s: 0.7 + hash(i * 4.4) * 0.7 }))
        .filter((g) => !this.inPath(g.x, g.y, 10));
      this.pet = { x: 1260, y: 740, walk: 0, face: 1 };
      this.trailT = 0;
      this.shopTab = "outfit";
      this.bind();
      this.resize();
      this.updateHud();
      this.last = performance.now();
      this.loop = this.loop.bind(this);
      this.raf = requestAnimationFrame(this.loop);
    }

    // ---- input ----
    bind() {
      this.onKey = (e) => {
        const k = e.key.toLowerCase();
        const down = e.type === "keydown";
        const handled = ["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "w", "a", "s", "d", "e", "f", "j", "k", "enter", "escape", "p", "m", "1", "2", "3", "4"].includes(k);
        if (!handled) return;
        if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
        e.stopPropagation(); e.stopImmediatePropagation?.();
        if (k === " " || k.startsWith("arrow") || (k === "enter" && this.mode === "explore")) e.preventDefault();
        if (down) this.snd.ensure();
        if (this.mode === "karaoke") {
          if (k in KEY_LANE) { e.preventDefault(); if (down && !e.repeat) this.press(KEY_LANE[k]); else if (!down) this.release(KEY_LANE[k]); }
          if (down && (k === "escape" || k === "p")) this.pause();
          return;
        }
        if (down) {
          if (k === "escape" && ["shop", "vip", "songs"].includes(this.mode)) { this.setMode("explore"); return; }
          if (k === "escape" || k === "p") { if (this.mode === "paused") this.resume(); else this.pause(); return; }
          if ((k === "e" || k === " " || k === "enter") && this.mode === "explore" && !e.repeat) { this.interact(); return; }
          if ((k === "e" || k === " " || k === "enter") && this.mode === "stack") { e.preventDefault(); if (!e.repeat) this.dropBlock(); return; }
          if ((k === "e" || k === " " || k === "enter") && this.mode === "wish") { e.preventDefault(); if (!e.repeat) this.tossCoin(); return; }
          if (["cupcake", "pony", "runway"].includes(this.mode)) {
            const lane = k in KEY_LANE ? KEY_LANE[k] : "1234".indexOf(k);
            if (lane >= 0) { e.preventDefault(); if (!e.repeat) this.padInput(lane); return; }
          }
          if (k === "m" && this.mode === "explore") { this.showMap = !this.showMap; return; }
          this.keys.add(k);
        } else this.keys.delete(k);
      };
      window.addEventListener("keydown", this.onKey, true);
      window.addEventListener("keyup", this.onKey, true);
      this.onResize = () => this.resize();
      window.addEventListener("resize", this.onResize);
      this.onBlur = () => {
        this.keys.clear();
        if (["explore", "karaoke", "balloons", "memory", "catch", "stack", "haunt", "fly", "wish", "cupcake", "pony", "runway", "cave"].includes(this.mode)) this.pause();
      };
      window.addEventListener("blur", this.onBlur);

      const cv = this.canvas;
      this.lanePointers = new Map();
      cv.addEventListener("pointerdown", (e) => {
        this.snd.ensure();
        const x = e.offsetX, y = e.offsetY;
        if (this.mode === "karaoke") {
          e.preventDefault();
          const lane = this.laneAt(x);
          if (lane >= 0) { this.lanePointers.set(e.pointerId, lane); cv.setPointerCapture(e.pointerId); this.press(lane); }
          return;
        }
        if (this.mode === "balloons") { this.popAt(x, y); return; }
        if (this.mode === "memory") { this.flipAt(x, y); return; }
        if (this.mode === "stack") { this.dropBlock(); return; }
        if (this.mode === "catch" && this.cat) { this.catchPtr = e.pointerId; cv.setPointerCapture(e.pointerId); this.cat.target = x; return; }
        if (this.mode === "fly") { this.flyPtr = e.pointerId; cv.setPointerCapture(e.pointerId); return; }
        if (this.mode === "wish") { this.tossCoin(); return; }
        if (this.mode === "cupcake" || this.mode === "pony" || this.mode === "runway") { e.preventDefault(); const i = this.padAt(x, y); if (i >= 0) this.padInput(i); return; }
        if (this.mode === "cave") { this.caveTap(x, y); return; }
        if ((this.mode !== "explore" && this.mode !== "haunt") || this.joy) return;
        cv.setPointerCapture(e.pointerId);
        this.joy = { id: e.pointerId, x, y, dx: 0, dy: 0 };
      });
      cv.addEventListener("pointermove", (e) => {
        if (this.joy && e.pointerId === this.joy.id) { this.joy.dx = e.offsetX - this.joy.x; this.joy.dy = e.offsetY - this.joy.y; }
        if (this.catchPtr === e.pointerId && this.cat) this.cat.target = e.offsetX;
      });
      const end = (e) => {
        if (this.joy && e.pointerId === this.joy.id) {
          const tap = Math.hypot(this.joy.dx, this.joy.dy) < 8;
          this.joy = null;
          if (tap && this.prompt && this.mode === "explore") this.interact();
        }
        if (this.catchPtr === e.pointerId) this.catchPtr = null;
        if (this.flyPtr === e.pointerId) this.flyPtr = null;
        if (this.lanePointers.has(e.pointerId)) { this.release(this.lanePointers.get(e.pointerId)); this.lanePointers.delete(e.pointerId); }
      };
      cv.addEventListener("pointerup", end);
      cv.addEventListener("pointercancel", end);
      cv.addEventListener("contextmenu", (e) => e.preventDefault());

      const on = (sel, fn) => this.root.querySelectorAll(sel).forEach((b) => b.addEventListener("click", (e) => { this.snd.ensure(); fn(e); }));
      on("[data-act=start]", () => this.start());
      on("[data-act=pause]", () => (this.mode === "paused" ? this.resume() : this.pause()));
      on("[data-act=resume]", () => this.resume());
      on("[data-act=close]", () => closeJae());
      on("[data-act=interact]", () => this.interact());
      on("[data-act=mute]", () => { this.snd.setMuted(!this.snd.muted); this.updateHud(); });
      on("[data-act=leave-song]", () => this.setMode("explore"));
      on("[data-song]", (e) => this.pickSong(e.currentTarget.dataset.song));
      on("[data-act=res-primary]", () => this.resPrimary?.());
      on("[data-act=res-secondary]", () => this.resSecondary?.());
      on("[data-act=quit-activity]", () => this.quitActivity());
      on("[data-tab]", (e) => { this.shopTab = e.currentTarget.dataset.tab; this.snd.sfx("click"); this.renderShop(); });
      on("[data-act=close-shop]", () => this.setMode("explore"));
      on("[data-act=vip-play]", () => this.playVip());
      on("[data-act=vip-back]", () => this.setMode("explore"));
      this.$("[data-shop-list]")?.addEventListener("click", (e) => {
        const b = e.target.closest("[data-item]");
        if (b && !b.disabled) { this.snd.ensure(); this.useItem(b.dataset.item); }
      });
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener("keydown", this.onKey, true);
      window.removeEventListener("keyup", this.onKey, true);
      window.removeEventListener("resize", this.onResize);
      window.removeEventListener("blur", this.onBlur);
      this.ambient?.stop();
      try { this.snd.ac?.close(); } catch {}
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = this.root.clientWidth; this.h = this.root.clientHeight; this.dpr = dpr;
      this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr);
      this.zoom = clamp(Math.min(this.w, this.h) / 680, 0.62, 1.25);
      this.touch = window.matchMedia("(pointer: coarse)").matches || (navigator.maxTouchPoints > 0 && !window.matchMedia("(hover: hover)").matches);
    }

    $(s) { return this.root.querySelector(s); }

    setMode(m) {
      if (m !== "result" && m !== "paused") this.resultFrom = null;
      this.mode = m;
      this.root.dataset.mode = m;
      this.keys.clear();
      this.joy = null;
      if (m === "explore") this.startAmbient(this.scene);
      this.updateHud();
    }

    start() {
      this.snd.ensure();
      this.scene = "town";
      this.jae.x = 1300; this.jae.y = 700;
      this.setMode("explore");
      this.say("Welcome to Dollhouse Town! Play activities for XP and coins, and visit the Candy Shop or the VIP District in the east.", 5);
    }

    pause() {
      if (this.mode === "paused" || this.mode === "intro") return;
      this.prevMode = this.mode;
      this.mode = "paused"; this.root.dataset.mode = "paused";
      this.keys.clear(); this.joy = null;
      if (this.prevMode === "karaoke") this.snd.pause(true);
      this.updateHud();
    }
    // "Stop activiteit" in the pause menu: end karaoke / balloons / teddy hunt and keep walking.
    leaveActivity() {
      const pm = this.prevMode;
      if (pm === "karaoke") {
        this.snd.pause(false); this.quitKaraoke();
        if (this.k?.vip) { this.jae.x = STAGE.spot.x; this.jae.y = STAGE.spot.y + 30; }
        this.k = null;
      }
      if (pm === "balloons") { this.bal = null; this.jae.y = Math.max(this.jae.y, TENT.spot.y + 20); }
      if (pm === "memory") this.mem = null;
      if (pm === "catch") this.cat = null;
      if (pm === "stack") this.stk = null;
      if (pm === "haunt") this.hnt = null;
      if (pm === "fly") this.fly = null;
      if (pm === "wish") this.wsh = null;
      if (pm === "cupcake") this.cup = null;
      if (pm === "pony") this.pny = null;
      if (pm === "runway") this.rwy = null;
      if (pm === "cave") this.cav = null;
      this.hunt = null;
      this.prevMode = null;
      this.setMode("explore");
    }
    resume() {
      if (this.mode !== "paused") return;
      const m = this.prevMode || "explore";
      this.mode = m; this.root.dataset.mode = m;
      if (m === "karaoke") this.snd.pause(false);
      this.last = performance.now();
      this.updateHud();
    }

    startAmbient(kind) {
      if (!this.snd.ac) return;
      if (this.ambient && this.ambient.kind === kind) return;
      this.ambient?.stop();
      this.ambient = new Ambient(this.snd, kind);
    }
    stopAmbient() { this.ambient?.stop(); this.ambient = null; }

    say(text, time = 3.2) { this.toast = { text, time }; }

    addStars(n) { this.save.stars = (this.save.stars || 0) + n; writeSave(this.save); this.updateHud(); }

    level() { return levelInfo(this.save.xp); }
    // Pay out XP + munten for an activity. stars 0..3, mult scales (song difficulty etc.).
    grant(kind, stars, mult = 1) {
      const [bx, bc] = REWARD[kind] || [20, 10];
      const f = (0.4 + stars * 0.4) * mult;
      let xp = Math.round(bx * f), coins = Math.round(bc * f);
      const B = this.save.boosts;
      let bx2 = false, bc2 = false;
      if (B.xp > 0) { xp *= 2; B.xp--; bx2 = true; }
      if (B.coins > 0) { coins *= 2; B.coins--; bc2 = true; }
      const before = this.level().lvl;
      this.save.xp = (this.save.xp || 0) + xp;
      this.save.coins = (this.save.coins || 0) + coins;
      const after = this.level().lvl;
      let bonus = 0;
      for (let l = before + 1; l <= after; l++) bonus += l * 10;
      this.save.coins += bonus;
      writeSave(this.save);
      this.updateHud();
      return { xp, coins, bx2, bc2, lvlUp: after > before ? after : 0, bonus };
    }
    look() {
      const E = this.save.equip, o = ITEM[E.outfit] || ITEM["outfit-blue"];
      return { dress: o.dress, line: o.line, sparkle: o.sparkle, hat: E.hat, t: this.t };
    }
    drawMe(c, x, y, s = 0.62) {
      const j = this.jae;
      drawJae(c, x, y, s, j.moving ? j.walk : 0, j.moving ? Math.sin(j.walk) * 2 : 0, this.look());
    }

    // ---- Shop ----
    owns(id) { return this.save.owned.includes(id); }
    isEquipped(i) { return i.cat !== "extra" && this.save.equip[i.cat] === i.id; }
    openShop() {
      this.setMode("shop");
      this.renderShop();
    }
    renderShop() {
      const S = this.save, lvl = this.level().lvl, tab = this.shopTab;
      const set = (sel, v) => { const el = this.$(sel); if (el) el.textContent = v; };
      set("[data-shop-coins]", `🪙 ${S.coins}`);
      set("[data-shop-level]", `Level ${lvl}`);
      const bt = [];
      if (S.boosts.xp) bt.push(`🧪 ×2 XP ${S.boosts.xp}× left`);
      if (S.boosts.coins) bt.push(`🧲 ×2 coins ${S.boosts.coins}× left`);
      set("[data-shop-boosts]", bt.join(" · "));
      this.root.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("is-on", b.dataset.tab === tab));
      const list = this.$("[data-shop-list]");
      if (list) list.innerHTML = SHOP.filter((i) => i.cat === tab).map((i) => {
        const owned = this.owns(i.id), eq = this.isEquipped(i), locked = i.lvl && lvl < i.lvl;
        let btn, state = "";
        if (i.boost) { btn = `🪙 ${i.price}`; if (S.coins < i.price) state = "is-poor"; }
        else if (eq) { btn = i.cat === "outfit" ? "Worn ✓" : "Worn ✓ · take off"; state = "is-eq"; }
        else if (owned) btn = i.id === "extra-skates" ? "Active ✓" : "Wear";
        else if (locked) { btn = `🔒 Level ${i.lvl}`; state = "is-locked"; }
        else { btn = i.price ? `🪙 ${i.price}` : "Free"; if (S.coins < i.price) state = "is-poor"; }
        const icon = i.cat === "outfit" ? `<i class="jw-swatch" style="--sw:${i.dress};--ln:${i.line}"></i>` : i.icon;
        return `<button type="button" class="jw-item ${state}" data-item="${i.id}" ${locked || (owned && i.id === "extra-skates") ? "disabled" : ""}>
          <span class="jw-item-icon">${icon}</span>
          <span class="jw-item-body"><b>${i.name}</b><small>${i.desc}</small></span>
          <span class="jw-item-btn">${btn}</span></button>`;
      }).join("");
      this.drawPreview();
    }
    drawPreview() {
      const cv = this.$("[data-shop-preview]"); if (!cv) return;
      const c = cv.getContext("2d"), d = 2;
      cv.width = 150 * d; cv.height = 150 * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      const g = c.createRadialGradient(75, 80, 10, 75, 80, 80);
      g.addColorStop(0, "#fff"); g.addColorStop(1, "#ffd1e6");
      c.fillStyle = g; c.fillRect(0, 0, 150, 150);
      drawJae(c, 75, 138, 0.95, 0, 0, this.look());
      const pet = this.save.equip.pet;
      if (pet) this.drawPet(c, 128, 140, pet, 0.75);
    }
    useItem(id) {
      const i = ITEM[id], S = this.save; if (!i) return;
      if (i.boost) {
        if (S.coins < i.price) { this.snd.sfx("sad"); this.shopMsg(`You need ${i.price - S.coins} more coins.`); return; }
        S.coins -= i.price; S.boosts[i.boost] += 3;
        this.snd.sfx("buy"); this.shopMsg(`${i.name} bought! Works for your next 3 activities.`);
      } else if (!this.owns(id)) {
        if (i.lvl && this.level().lvl < i.lvl) return;
        if (S.coins < i.price) { this.snd.sfx("sad"); this.shopMsg(`You need ${i.price - S.coins} more coins.`); return; }
        S.coins -= i.price; S.owned.push(id);
        if (i.cat !== "extra") S.equip[i.cat] = id;
        this.snd.sfx("buy"); this.shopMsg(`${i.name} bought${i.cat !== "extra" ? " and put on" : ""}! ✨`);
      } else if (i.cat !== "extra") {
        if (S.equip[i.cat] === id) { if (i.cat !== "outfit") S.equip[i.cat] = null; }
        else S.equip[i.cat] = id;
        this.snd.sfx("click");
      }
      writeSave(S);
      this.updateHud();
      this.renderShop();
    }
    shopMsg(text) {
      const el = this.$("[data-shop-msg]"); if (!el) return;
      el.textContent = text; el.classList.remove("is-on"); void el.offsetWidth; el.classList.add("is-on");
    }

    // ---- Exclusive (paid) activities ----
    openVip(id) {
      const X = EXCLUSIVE[id]; this.vipId = id;
      const set = (sel, v) => { const el = this.$(sel); if (el) el.textContent = v; };
      set("[data-vip-emoji]", X.emoji); set("[data-vip-title]", X.name); set("[data-vip-desc]", X.desc);
      set("[data-vip-price]", `Price: 🪙 ${X.price} per play`); set("[data-vip-coins]", `🪙 ${this.save.coins}`);
      const fx = this.$("[data-vip-fx]"); if (fx) fx.innerHTML = X.fx.map((f) => `<li>✨ ${f}</li>`).join("");
      const best = this.save.best[id];
      set("[data-vip-best]", best ? `Record: ${best}` : "");
      const play = this.$("[data-act=vip-play]");
      const short = X.price - this.save.coins;
      play.disabled = short > 0;
      play.textContent = short > 0 ? `Need ${short} more coins` : `Play for 🪙 ${X.price}`;
      this.$("[data-vip-panel]").style.setProperty("--vip", X.color);
      this.setMode("vip");
    }
    playVip() {
      const id = this.vipId, X = EXCLUSIVE[id];
      if (!X || this.save.coins < X.price) return;
      this.save.coins -= X.price; writeSave(this.save); this.updateHud();
      this.snd.sfx("coin");
      if (id === "concert") this.startKaraoke("diamant", true);
      else if (id === "haunt") this.startHaunt();
      else if (id === "fly") this.startFly();
      else if (id === "runway") this.startRunway();
      else if (id === "cave") this.startCave();
    }
    // "Play again" on an exclusive result pays again.
    replayVip(id) {
      if (this.save.coins < EXCLUSIVE[id].price) { this.openVip(id); return; }
      this.vipId = id; this.playVip();
    }

    updateHud() {
      const set = (sel, v) => { const el = this.$(sel); if (el) el.textContent = v; };
      set("[data-stars]", `★ ${this.save.stars || 0}`);
      set("[data-coins]", `🪙 ${this.save.coins || 0}`);
      const L = this.level();
      set("[data-level]", `Lv ${L.lvl}`);
      const bar = this.$("[data-xpbar]");
      if (bar) bar.style.width = `${Math.round((L.into / L.need) * 100)}%`;
      const xpb = this.$("[data-xp-wrap]");
      if (xpb) xpb.title = `${L.into} / ${L.need} XP to level ${L.lvl + 1}`;
      set("[data-place]", this.scene === "club" ? "Club Lullaby" : this.jae.x > GATE.x ? "VIP District" : "Dollhouse Town");
      const mute = this.$("[data-act=mute]");
      if (mute) { mute.textContent = this.snd.muted ? "🔇" : "🔊"; mute.setAttribute("aria-label", this.snd.muted ? "Sound on" : "Sound off"); }
      const pb = this.$("[data-act=pause]");
      if (pb) pb.textContent = this.mode === "paused" ? "Resume" : "Pause";
      for (const id of [...SONG_IDS, "diamant"]) set(`[data-best-${id}]`, this.save.best?.[id] ? `Best score: ${this.save.best[id]}` : "Not sung yet");
      this.root.querySelectorAll("[data-song]").forEach((b) => { const p = SONGS[b.dataset.song]?.price; b.classList.toggle("is-poor", !!p && (this.save.coins || 0) < p); });
      const q = this.$("[data-act=quit-activity]");
      if (q) q.hidden = !(this.mode === "explore" && this.hunt);
    }

    // ---- world helpers ----
    inPath(x, y, pad = 0) {
      for (const p of PATHS) if (x > p.x - pad && x < p.x + p.w + pad && y > p.y - pad && y < p.y + p.h + pad) return true;
      return Math.hypot(x - 1300, y - 1000) < 210 + pad;
    }
    solids() {
      if (this.scene === "club") {
        return (this._clubSolids ||= {
          rects: [
            { x: 0, y: 0, w: ROOM.w, h: 230 }, // stage + back wall
            { x: 30, y: 230, w: 70, h: 260 }, // bar counter
          ],
          circles: TABLES,
          bounds: { x0: 40, y0: 0, x1: ROOM.w - 40, y1: ROOM.h - 30 },
        });
      }
      return (this._townSolids ||= {
        rects: [CLUB, TENT, ...HOUSES, CAFE, STAGE, HAUNT, RUNWAY, CAVE, ...BENCHES, ...BLOCKS.map((b) => ({ x: b.x - b.s / 2, y: b.y - b.s * 0.55, w: b.s, h: b.s * 0.55 }))],
        circles: [FOUNTAIN, CAROUSEL, BASKET, BALLOON, ...TREES, ...LAMPS, { x: GATE.x, y: GATE.y - 72, r: 22 }, { x: GATE.x, y: GATE.y + 72, r: 22 }],
        bounds: { x0: 50, y0: 70, x1: TOWN.w - 50, y1: TOWN.h - 40 },
      });
    }
    collide(p, r) { this.collideWith(p, r, this.solids()); }
    collideWith(p, r, S) {
      for (const b of S.rects) {
        const cx = clamp(p.x, b.x, b.x + b.w), cy = clamp(p.y, b.y, b.y + b.h);
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
        if (d < r) {
          if (d > 0.001) { p.x = cx + (dx / d) * r; p.y = cy + (dy / d) * r; }
          else {
            const opts = [[p.x - b.x + r, -1, 0], [b.x + b.w - p.x + r, 1, 0], [p.y - b.y + r, 0, -1], [b.y + b.h - p.y + r, 0, 1]].sort((a, b2) => a[0] - b2[0]);
            p.x += opts[0][1] * opts[0][0]; p.y += opts[0][2] * opts[0][0];
          }
        }
      }
      for (const o of S.circles) {
        const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy), min = o.r + r;
        if (d < min) { const k = d > 0.001 ? d : 1; p.x = o.x + (dx / k) * min; p.y = o.y + (dy / k) * min; }
      }
      p.x = clamp(p.x, S.bounds.x0, S.bounds.x1);
      p.y = clamp(p.y, S.bounds.y0, S.bounds.y1);
    }

    findPrompt() {
      const j = this.jae;
      const near = (x, y, d) => Math.hypot(j.x - x, j.y - y) < d;
      if (this.scene === "club") {
        if (near(MIC.x, MIC.y, 120)) return { id: "mic", label: "🎤 Sing karaoke" };
        return null;
      }
      if (near(TENT.spot.x, TENT.spot.y, 110)) return { id: "tent", label: "🎈 Pop balloons" };
      if (near(BASKET.x, BASKET.y + 40, 120)) return this.hunt ? { id: "basket-busy", label: "🧸 Teddy Hunt in progress…" } : { id: "basket", label: "🧸 Start the Teddy Hunt" };
      if (near(CLUB.door.x, CLUB.door.y + 30, 90)) return { id: "door", label: "🚪 Go inside" };
      if (near(HOUSES[0].spot.x, HOUSES[0].spot.y, 95)) return { id: "memory", label: "🧩 Doll Memory" };
      if (near(HOUSES[1].spot.x, HOUSES[1].spot.y, 95)) return { id: "catch", label: "🍼 Milk Bottle Catch" };
      if (near(HOUSES[2].spot.x, HOUSES[2].spot.y, 95)) return { id: "shop", label: "🛍️ Enter the shop" };
      if (near(BLOCK_SPOT.x, BLOCK_SPOT.y, 100)) return { id: "stack", label: "🧱 Build the Block Tower" };
      if (near(WISH_SPOT.x, WISH_SPOT.y, 85)) return { id: "wish", label: "🪙 Wish Toss" };
      if (near(PONY_SPOT.x, PONY_SPOT.y, 110)) return { id: "pony", label: "🎠 Pony Melody" };
      if (near(CAFE.spot.x, CAFE.spot.y, 100)) return { id: "cupcake", label: "🧁 Cupcake Rush" };
      if (near(RUNWAY.spot.x, RUNWAY.spot.y, 110)) return { id: "vip", vip: "runway", label: `👠 Starlight Runway · 🪙${EXCLUSIVE.runway.price}` };
      if (near(CAVE.spot.x, CAVE.spot.y, 110)) return { id: "vip", vip: "cave", label: `💠 Crystal Cave · 🪙${EXCLUSIVE.cave.price}` };
      if (near(STAGE.spot.x, STAGE.spot.y, 110)) return { id: "vip", vip: "concert", label: `💎 VIP Star Concert · 🪙${EXCLUSIVE.concert.price}` };
      if (near(HAUNT.spot.x, HAUNT.spot.y, 110)) return { id: "vip", vip: "haunt", label: `🕯️ Haunted Dollhouse · 🪙${EXCLUSIVE.haunt.price}` };
      if (near(BALLOON.spot.x, BALLOON.spot.y, 110)) return { id: "vip", vip: "fly", label: `🎈 Dream Balloon Flight · 🪙${EXCLUSIVE.fly.price}` };
      for (const n of this.npcs) if (near(n.x, n.y, 80)) return { id: "npc", npc: n, label: `💬 Talk to ${n.name}` };
      return null;
    }

    interact() {
      if (this.mode !== "explore") return;
      const p = this.prompt;
      if (!p) return;
      this.snd.sfx("click");
      if (p.id === "mic") this.setMode("songs");
      else if (p.id === "tent") this.startBalloons();
      else if (p.id === "basket") this.startHunt();
      else if (p.id === "basket-busy") this.say("Find the teddies! Follow the pink arrow.");
      else if (p.id === "door") this.enterClub();
      else if (p.id === "npc") this.say(`${p.npc.name}: ${p.npc.say}`, 4);
      else if (this.hunt && ["memory", "catch", "stack", "vip", "shop", "wish", "pony", "cupcake"].includes(p.id)) this.say("Finish or stop the Teddy Hunt first!");
      else if (p.id === "wish") this.startWish();
      else if (p.id === "pony") this.startPony();
      else if (p.id === "cupcake") this.startCupcake();
      else if (p.id === "memory") this.startMemory();
      else if (p.id === "catch") this.startCatch();
      else if (p.id === "stack") this.startStack();
      else if (p.id === "shop") this.openShop();
      else if (p.id === "vip") this.openVip(p.vip);
    }

    enterClub() {
      if (this.hunt) { this.say("Finish or stop the Teddy Hunt first!"); this.jae.y = CLUB.door.y + 70; return; }
      this.snd.sfx("door");
      this.scene = "club";
      this.jae.x = ROOM.w / 2; this.jae.y = ROOM.h - 90;
      this.fade = 1;
      this.startAmbient("club");
      this.say("Club Lullaby! Walk to the microphone on the stage.");
      this.updateHud();
    }
    exitClub() {
      this.snd.sfx("door");
      this.scene = "town";
      this.jae.x = CLUB.door.x; this.jae.y = CLUB.door.y + 95;
      this.fade = 1;
      this.startAmbient("town");
      this.updateHud();
    }

    // ---- main loop ----
    loop(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      if (this.mode !== "paused") this.update(dt);
      this.draw();
      this.raf = requestAnimationFrame(this.loop);
    }

    update(dt) {
      this.t += dt;
      if (this.fade > 0) this.fade = Math.max(0, this.fade - dt * 2.5);
      if (this.toast) { this.toast.time -= dt; if (this.toast.time <= 0) this.toast = null; }
      this.particles = this.particles.filter((p) => (p.life -= dt) > 0);
      for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; if (p.vr) p.rot += p.vr * dt; }
      if (this.mode === "explore") { this.ambient?.update(); this.updateExplore(dt); }
      else if (this.mode === "karaoke") this.updateKaraoke(dt);
      else {
        this.ambient?.update();
        if (this.mode === "balloons") this.updateBalloons(dt);
        else if (this.mode === "memory") this.updateMemory(dt);
        else if (this.mode === "catch") this.updateCatch(dt);
        else if (this.mode === "stack") this.updateStack(dt);
        else if (this.mode === "haunt") this.updateHaunt(dt);
        else if (this.mode === "fly") this.updateFly(dt);
        else if (this.mode === "wish") this.updateWish(dt);
        else if (this.mode === "cupcake") this.updateCupcake(dt);
        else if (this.mode === "pony") this.updatePony(dt);
        else if (this.mode === "runway") this.updateRunway(dt);
        else if (this.mode === "cave") this.updateCave(dt);
      }
    }

    // Movement input (keys + floating joystick) → normalised vector.
    readMove() {
      let mx = 0, my = 0;
      const K = this.keys;
      if (K.has("a") || K.has("arrowleft")) mx -= 1;
      if (K.has("d") || K.has("arrowright")) mx += 1;
      if (K.has("w") || K.has("arrowup")) my -= 1;
      if (K.has("s") || K.has("arrowdown")) my += 1;
      if (this.joy) {
        const d = Math.hypot(this.joy.dx, this.joy.dy);
        if (d > 8) { const k = Math.min(1, d / 55); mx = (this.joy.dx / d) * k; my = (this.joy.dy / d) * k; }
      }
      const len = Math.hypot(mx, my);
      if (len > 1) { mx /= len; my /= len; }
      return { mx, my, len: Math.min(1, len) };
    }

    updateExplore(dt) {
      const j = this.jae;
      const { mx, my, len } = this.readMove();
      const speed = this.owns("extra-skates") ? 360 : 270;
      j.moving = len > 0.05;
      if (j.moving) {
        j.x += mx * speed * dt; j.y += my * speed * dt;
        j.walk += dt * 12 * Math.min(1, len);
        this.collide(j, 18);
        if (Math.abs(mx) > 0.2) j.face = Math.sign(mx);
      }
      this.updatePetTrail(dt);
      const vip = this.scene === "town" && j.x > GATE.x;
      if (vip !== this.inVip) {
        this.inVip = vip; this.updateHud();
        if (vip) this.say("✨ Welcome to the VIP District! Here you play exclusive activities with your coins.", 3.5);
      }
      // automatic doors
      if (this.scene === "town" && Math.abs(j.x - CLUB.door.x) < 46 && j.y < CLUB.door.y + 24 && my < 0) this.enterClub();
      else if (this.scene === "club" && Math.abs(j.x - ROOM.w / 2) < 70 && j.y > ROOM.h - 36 && my > 0) this.exitClub();

      if (this.scene === "town") {
        for (const n of this.npcs) {
          if (Math.hypot(n.x - j.x, n.y - j.y) < 70) { n.walk = 0; continue; }
          n.wait -= dt;
          const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
          if (d > 4) { n.x += (dx / d) * 55 * dt; n.y += (dy / d) * 55 * dt; n.walk += dt * 9; }
          else if (n.wait <= 0) { n.tx = n.home[0] + rand(-160, 160); n.ty = n.home[1] + rand(-110, 110); n.wait = rand(1.5, 4); if (this.inBlocked(n.tx, n.ty)) { n.tx = n.home[0]; n.ty = n.home[1]; } }
        }
        if (this.hunt) this.updateHunt(dt);
      }
      this.prompt = this.findPrompt();
      const btn = this.$("[data-act=interact]");
      if (btn) {
        const show = !!this.prompt && this.prompt.id !== "door";
        btn.hidden = !show;
        if (show && btn.dataset.label !== this.prompt.label) { btn.dataset.label = this.prompt.label; btn.textContent = this.prompt.label; }
      }
    }
    inBlocked(x, y) {
      const p = { x, y }; const ox = x, oy = y; this.collide(p, 20); return p.x !== ox || p.y !== oy;
    }

    // ---- Activity: Knuffeljacht ----
    startHunt() {
      this.hunt = { time: 100, total: TEDDY_SPOTS.length, teddies: TEDDY_SPOTS.map(([x, y], i) => ({ x, y, found: false, ph: i })) };
      this.say("Teddy Hunt! Find all 8 teddies within 100 seconds. Follow the pink arrow.", 4);
      this.snd.sfx("go");
      this.updateHud();
    }
    updateHunt(dt) {
      const h = this.hunt;
      h.time -= dt;
      for (const t of h.teddies) {
        if (!t.found && Math.hypot(t.x - this.jae.x, t.y - this.jae.y) < 46) {
          t.found = true; this.snd.sfx("teddy");
          this.burst(t.x, t.y - 20, ["#ff8cc0", "#fff", "#cdb6ff"], 14);
          const left = h.teddies.filter((q) => !q.found).length;
          this.say(left ? `Teddy found! ${left} to go.` : "All teddies found!", 2);
        }
      }
      const found = h.teddies.filter((q) => q.found).length;
      if (found === h.total) {
        const used = 100 - h.time;
        const stars = used < 55 ? 3 : used < 80 ? 2 : 1;
        const isBest = !this.save.best.teddy || used < this.save.best.teddy;
        if (isBest) this.save.best.teddy = Math.round(used * 10) / 10;
        this.hunt = null; this.addStars(stars); this.snd.sfx("win");
        this.showResult({
          eyebrow: "TEDDY HUNT", title: "All the teddies are back!", stars, reward: this.grant("teddy", stars),
          text: `You found all 8 teddies in ${used.toFixed(1)} seconds.${isBest ? " New record!" : ` Record: ${this.save.best.teddy} s.`}`,
          primary: ["Play again", () => { this.setMode("explore"); this.startHunt(); }],
          secondary: ["Keep playing", () => this.setMode("explore")],
        });
      } else if (h.time <= 0) {
        this.hunt = null; this.snd.sfx("lose");
        this.showResult({
          eyebrow: "TEDDY HUNT", title: "Time's up…", stars: 0, reward: this.grant("teddy", 0, Math.max(0.25, found / 8)),
          text: `You found ${found} of the 8 teddies. Try again — the pink arrow always points to the nearest teddy.`,
          primary: ["Try again", () => { this.setMode("explore"); this.startHunt(); }],
          secondary: ["Keep playing", () => this.setMode("explore")],
        });
      }
    }
    quitActivity() {
      if (this.hunt) { this.hunt = null; this.say("Teddy Hunt stopped."); this.updateHud(); }
    }

    // ---- result panel ----
    showResult({ eyebrow, title, text, stars, primary, secondary, reward }) {
      this.resultFrom = this.mode;
      if (this.mode === "karaoke") this.quitKaraoke();
      this.$("[data-res-eyebrow]").textContent = eyebrow;
      this.$("[data-res-title]").textContent = title;
      this.$("[data-res-text]").textContent = text;
      this.$("[data-res-stars]").textContent = stars > 0 ? "★".repeat(stars) + "☆".repeat(3 - stars) : "☆☆☆";
      this.$("[data-act=res-primary]").textContent = primary[0];
      this.$("[data-act=res-secondary]").textContent = secondary[0];
      this.resPrimary = primary[1]; this.resSecondary = secondary[1];
      const rw = this.$("[data-res-reward]");
      if (rw) {
        rw.hidden = !reward;
        if (reward) {
          rw.innerHTML = `<span class="jw-rw-xp">+${reward.xp} XP${reward.bx2 ? " <em>×2</em>" : ""}</span>`
            + `<span class="jw-rw-coin">+${reward.coins} 🪙${reward.bc2 ? " <em>×2</em>" : ""}</span>`
            + (reward.lvlUp ? `<span class="jw-rw-up">⬆ LEVEL ${reward.lvlUp}! +${reward.bonus} 🪙</span>` : "");
          rw.classList.remove("is-anim"); void rw.offsetWidth; rw.classList.add("is-anim");
        }
      }
      this.setMode("result");
      if (reward) setTimeout(() => this.snd.sfx(reward.lvlUp ? "levelup" : "coin"), 450);
      this.$("[data-act=res-primary]").focus();
    }

    // ---- Activity: Ballonnenkraam ----
    startBalloons() {
      this.stopAmbient();
      this.bal = { time: 30, score: 0, list: [], spawn: 0, ready: 1.6, popped: 0 };
      this.setMode("balloons");
    }
    updateBalloons(dt) {
      const B = this.bal;
      if (B.ready > 0) {
        const before = Math.ceil(B.ready);
        B.ready -= dt;
        if (Math.ceil(B.ready) !== before && B.ready > 0) this.snd.sfx("count");
        if (B.ready <= 0) this.snd.sfx("go");
        return;
      }
      B.time -= dt;
      const prog = 1 - B.time / 30;
      B.spawn -= dt;
      if (B.spawn <= 0) {
        B.spawn = 0.5 - prog * 0.25;
        const r = clamp(Math.min(this.w, this.h) * 0.055, 26, 44);
        const roll = Math.random();
        B.list.push({
          x: rand(r + 10, this.w - r - 10), y: this.h + r * 1.6, r,
          vy: -rand(80, 140) * (1 + prog * 0.9) * (this.h / 700), sway: rand(0, 6), kind: roll < 0.08 ? "gold" : roll < 0.22 ? "cry" : "normal",
          color: pick(["#ff8cc0", "#a8dcff", "#b8f0d8", "#cdb6ff", "#ffd59e"]),
        });
      }
      for (const b of B.list) { b.y += b.vy * dt; b.x += Math.sin(this.t * 2 + b.sway) * 20 * dt; }
      B.list = B.list.filter((b) => b.y > -b.r * 3 && !b.dead);
      if (B.time <= 0) {
        const s = B.score, stars = s >= 40 ? 3 : s >= 26 ? 2 : s >= 14 ? 1 : 0;
        const isBest = !this.save.best.balloons || s > this.save.best.balloons;
        if (isBest && s > 0) this.save.best.balloons = s;
        this.addStars(stars);
        this.snd.sfx(stars ? "win" : "lose");
        this.showResult({
          eyebrow: "BALLOON STAND", title: stars ? "Pop-tastic!" : "Almost!", stars, reward: this.grant("balloons", stars),
          text: `You scored ${s} points (${B.popped} balloons popped).${isBest && s > 0 ? " New record!" : this.save.best.balloons ? ` Record: ${this.save.best.balloons}.` : ""}`,
          primary: ["Another round", () => this.startBalloons()],
          secondary: ["Back to Dollhouse Town", () => { this.jae.y = TENT.spot.y + 40; this.setMode("explore"); }],
        });
      }
    }
    popAt(x, y) {
      const B = this.bal; if (!B || B.ready > 0) return;
      for (let i = B.list.length - 1; i >= 0; i--) {
        const b = B.list[i];
        if (Math.hypot(x - b.x, y - b.y) < b.r * 1.15) {
          b.dead = true;
          if (b.kind === "cry") { B.score = Math.max(0, B.score - 3); this.snd.sfx("sad"); this.floatText(b.x, b.y, "−3", "#1b1220"); }
          else { const pts = b.kind === "gold" ? 3 : 1; B.score += pts; B.popped++; this.snd.sfx(b.kind === "gold" ? "gold" : "pop"); this.floatText(b.x, b.y, `+${pts}`, b.kind === "gold" ? "#d99a00" : "#ff4f9a"); }
          this.burst(b.x, b.y, b.kind === "cry" ? ["#1b1220", "#8fd0ff"] : [b.kind === "gold" ? "#ffd34d" : b.color, "#fff"], 12, true);
          return;
        }
      }
    }
    burst(x, y, colors, n, screen = false) {
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), s = rand(60, 220);
        this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 300, life: rand(0.4, 0.8), c: pick(colors), screen, size: rand(3, 6) });
      }
    }
    floatText(x, y, text, color) { this.particles.push({ x, y, vx: 0, vy: -70, life: 0.8, text, c: color, screen: true }); }

    // ---- Activity: Karaoke ----
    // Song picker: premium songs (with a price) cost munten per play.
    pickSong(id) {
      const s = SONGS[id]; if (!s) return;
      if (s.price && !this.snd.ensure()) { this.songMsg("Your browser doesn't support sound."); return; }
      if (s.price) {
        if (this.save.coins < s.price) {
          this.snd.sfx("sad");
          if (this.mode !== "songs") this.setMode("songs");
          this.songMsg(`“${s.title}” costs 🪙 ${s.price}. You need ${s.price - this.save.coins} more coins — play some activities first!`);
          return;
        }
        this.save.coins -= s.price; writeSave(this.save); this.updateHud();
        this.snd.sfx("coin");
      }
      this.startKaraoke(id);
    }
    songMsg(text) {
      const el = this.$("[data-song-msg]"); if (!el) return;
      el.textContent = text; el.classList.remove("is-on"); void el.offsetWidth; el.classList.add("is-on");
    }
    startKaraoke(id, vip = false) {
      const ac = this.snd.ensure();
      if (!ac) { this.say("Your browser doesn't support sound."); return; }
      this.stopAmbient();
      const song = buildSong(SONGS[id]);
      this.k = {
        song, id, start: ac.currentTime + 2.6, schedBar: 0, schedGuide: 0,
        score: 0, combo: 0, maxCombo: 0, hits: { perfect: 0, good: 0, ok: 0, miss: 0 }, acc: 0,
        held: [false, false, false, false], flash: [0, 0, 0, 0], judge: null, voices: new Map(), bounce: 0, counted: 3,
        vip, premium: !!SONGS[id].price, shake: 0, lastFw: 0,
      };
      this.k.out = this.snd.bus(1);
      this.k.guideBus = this.snd.bus(0.05);
      this.lanePointers.clear();
      this.setMode("karaoke");
    }
    songTime() { return this.snd.now - this.k.start; }
    scheduleSong() {
      const K = this.k, s = this.snd, S = K.song, def = S.def, spb = S.spb, horizon = this.songTime() + 0.35;
      while (K.schedBar < S.bars.length && S.bars[K.schedBar].time < horizon) {
        const bar = S.bars[K.schedBar++], t0 = K.start + bar.time, ch = CHORDS[bar.chord], out = K.out;
        const st = def.style;
        if (st === "lofi") {
          // lazy beat, soft electric-piano chords and vinyl crackle
          s.kick(t0, out, 0.32); s.kick(t0 + 2.5 * spb, out, 0.24);
          s.snare(t0 + spb, out, 0.07); s.snare(t0 + 3 * spb, out, 0.07);
          for (let b = 0; b < 4; b++) { s.hat(t0 + b * spb, out, 0.022); s.hat(t0 + (b + 0.62) * spb, out, 0.018); }
          ch.forEach((n, i) => s.tone({ t: t0 + i * 0.03, f: mtof(n), dur: spb * 3.6, type: "triangle", vol: 0.03, a: 0.02, r: 1.2, lp: 1400, vib: 1.5, dest: out }));
          s.tone({ t: t0 + 2 * spb, f: mtof(ch[1] + 12), dur: spb * 1.6, vol: 0.022, dest: out });
          s.tone({ t: t0, f: mtof(ch[0] - 24), dur: spb * 1.8, vol: 0.12, dest: out });
          s.tone({ t: t0 + 2.5 * spb, f: mtof(ch[0] - 17), dur: spb * 1.2, vol: 0.08, dest: out });
          for (let i = 0; i < 6; i++) s.noise({ t: t0 + Math.random() * spb * 4, dur: 0.02, vol: 0.02, hp: 3000, dest: out });
        } else if (st === "disco") {
          for (let b = 0; b < 4; b++) {
            s.kick(t0 + b * spb, out, 0.45);
            s.noise({ t: t0 + (b + 0.5) * spb, dur: 0.12, vol: 0.05, hp: 6000, dest: out });
            if (b % 2) s.snare(t0 + b * spb, out, 0.15);
            for (const h of [0, 0.5]) s.tone({ t: t0 + (b + h) * spb, f: mtof(ch[0] - 24 + (h ? 12 : 0)), dur: spb * 0.4, type: "sawtooth", vol: 0.06, lp: 900, dest: out });
          }
          ch.forEach((n) => s.tone({ t: t0, f: mtof(n + 12), dur: spb * 4, type: "sawtooth", vol: 0.011, a: 0.25, r: 0.5, lp: 2500, dest: out }));
          for (const off of [0.5, 1.5, 2.5, 3.5]) s.tone({ t: t0 + off * spb, f: mtof(ch[(off * 2) % 3 | 0] + 12), dur: spb * 0.25, type: "square", vol: 0.014, lp: 3000, dest: out });
        } else if (st === "rock") {
          for (let b = 0; b < 4; b++) {
            s.kick(t0 + b * spb, out, b % 2 ? 0.3 : 0.55);
            if (b % 2) s.snare(t0 + b * spb, out, 0.26);
            s.hat(t0 + b * spb, out, 0.05); s.hat(t0 + (b + 0.5) * spb, out, 0.05);
            for (const h of [0, 0.5]) {
              const f = mtof(ch[0] - 12), tt = t0 + (b + h) * spb;
              s.tone({ t: tt, f, dur: spb * 0.45, type: "sawtooth", vol: 0.045, lp: 1600, dest: out });
              s.tone({ t: tt, f: f * 1.498, dur: spb * 0.45, type: "sawtooth", vol: 0.035, lp: 1600, dest: out });
              s.tone({ t: tt, f: mtof(ch[0] - 24), dur: spb * 0.4, type: "triangle", vol: 0.08, dest: out });
            }
          }
          s.noise({ t: t0, dur: 0.6, vol: 0.045, hp: 5000, dest: out });
        } else if (st === "synth") {
          for (let b = 0; b < 4; b++) {
            s.kick(t0 + b * spb, out, 0.5);
            if (b % 2) s.snare(t0 + b * spb, out, 0.2);
            s.hat(t0 + (b + 0.5) * spb, out, 0.06);
            s.tone({ t: t0 + (b + 0.5) * spb, f: mtof(ch[0] - 24), dur: spb * 0.45, type: "sawtooth", vol: 0.07, lp: 700, dest: out });
          }
          for (let i = 0; i < 16; i++) s.tone({ t: t0 + i * spb * 0.25, f: mtof(ch[i % 3] + (i % 8 < 4 ? 12 : 24)), dur: spb * 0.22, type: "square", vol: 0.013, lp: 3500, dest: out });
        } else if (st === "waltz") {
          s.tone({ t: t0, f: mtof(ch[0] - 12), dur: spb * 2.8, vol: 0.13, dest: out });
          s.tone({ t: t0, f: mtof(ch[0] - 24), dur: spb * 2.8, type: "triangle", vol: 0.05, dest: out });
          for (const b of [1, 2]) for (const n of [ch[1], ch[2]]) s.tone({ t: t0 + b * spb, f: mtof(n), dur: 0.5, type: "triangle", vol: 0.035, dest: out });
          for (let i = 0; i < 6; i++) s.tone({ t: t0 + i * spb * 0.5, f: mtof(ch[[0, 1, 2, 1, 2, 1][i]] + 24), dur: 1.1, vol: 0.03, dest: out });
          ch.forEach((n) => s.tone({ t: t0, f: mtof(n), dur: spb * 3, type: "sine", vol: 0.02, a: 0.4, r: 0.5, dest: out }));
        } else {
          const intro = bar.beat < def.intro.length * def.meter * 0.5;
          for (let b = 0; b < 4; b++) {
            if (!intro || b % 2 === 0) s.kick(t0 + b * spb, out, b % 2 ? 0.35 : 0.5);
            if (!intro && b % 2 === 1) s.snare(t0 + b * spb, out);
            s.hat(t0 + b * spb, out, 0.04); s.hat(t0 + (b + 0.5) * spb, out, 0.07);
            for (const h of [0, 0.5]) s.tone({ t: t0 + (b + h) * spb, f: mtof(ch[0] - 24), dur: spb * 0.42, type: "sawtooth", vol: 0.07, lp: 650, dest: out });
            s.tone({ t: t0 + (b + 0.5) * spb, f: mtof(ch[1]), dur: spb * 0.3, type: "square", vol: 0.018, lp: 2000, dest: out });
            s.tone({ t: t0 + (b + 0.5) * spb, f: mtof(ch[2]), dur: spb * 0.3, type: "square", vol: 0.018, lp: 2000, dest: out });
          }
          if (!intro) s.kick(t0 + 2.5 * spb, out, 0.32);
          s.tone({ t: t0, f: mtof(ch[0] + 24), dur: 1.2, vol: 0.04, dest: out });
          s.tone({ t: t0 + spb * 1.5, f: mtof(ch[2] + 12), dur: 0.8, vol: 0.03, dest: out });
          if (st === "vip") {
            // stadium pad + sparkling arpeggio
            ch.forEach((n) => s.tone({ t: t0, f: mtof(n + 12), dur: spb * 4, type: "triangle", vol: 0.02, a: 0.4, r: 0.5, dest: out }));
            for (let i = 0; i < 8; i++) s.tone({ t: t0 + i * spb * 0.5, f: mtof(ch[[0, 1, 2, 1][i % 4]] + 36), dur: 0.3, vol: 0.012, dest: out });
          }
        }
      }
      while (K.schedGuide < S.guide.length && S.guide[K.schedGuide].time < horizon) {
        const n = S.guide[K.schedGuide++];
        s.tone({ t: K.start + n.time, f: mtof(n.midi), dur: Math.max(0.18, n.dur * 0.95), type: "sine", vol: 1, a: 0.02, r: 0.08, dest: K.guideBus });
      }
    }
    sing(n, from) {
      const s = this.snd, ac = s.ac, K = this.k;
      const t = ac.currentTime, dur = Math.max(0.16, K.start + n.end - t);
      const v = [
        s.tone({ t, f: mtof(n.midi), dur, type: "triangle", vol: 0.16, a: 0.03, r: 0.1, lp: 2400, vib: 4, dest: K.out }),
        s.tone({ t, f: mtof(n.midi + 12), dur, type: "sine", vol: 0.05, a: 0.04, r: 0.1, vib: 6, dest: K.out }),
        s.tone({ t, f: mtof(n.midi), dur, type: "sawtooth", vol: 0.025, a: 0.04, r: 0.1, lp: 1100, detune: 8, dest: K.out }),
      ];
      K.voices.set(n, v);
    }
    hush(n) {
      const v = this.k.voices.get(n); if (!v) return;
      const t = this.snd.now;
      for (const x of v) if (x) { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0.0001, t, 0.03); }
      this.k.voices.delete(n);
    }
    judge(label, color) { this.k.judge = { label, color, t: 0.6 }; }
    press(lane) {
      if (this.mode !== "karaoke") return;
      const K = this.k, t = this.songTime();
      K.held[lane] = true; K.flash[lane] = 0.18;
      let best = null, bd = 1;
      for (const n of K.song.notes) {
        if (n.time - t > 0.3) break;
        if (n.lane !== lane || n.judged) continue;
        const d = Math.abs(n.time - t);
        if (d < bd) { bd = d; best = n; }
      }
      if (!best || bd > 0.2) { this.snd.sfx("tap"); return; }
      best.judged = true;
      let pts, key;
      if (bd <= 0.07) { key = "perfect"; pts = 100; this.judge("PERFECT!", "#ff4f9a"); }
      else if (bd <= 0.14) { key = "good"; pts = 70; this.judge("GOOD", "#5aa9e6"); }
      else { key = "ok"; pts = 40; this.judge("OK", "#9b7bdc"); }
      best.result = key;
      K.hits[key]++;
      K.combo++; K.maxCombo = Math.max(K.maxCombo, K.combo);
      K.score += Math.round(pts * (1 + Math.min(1, Math.floor(K.combo / 10) * 0.1)));
      K.bounce = 1;
      if (best.hold) best.holding = true;
      this.sing(best);
      this.hitBurst(lane, key);
      if (K.vip || K.premium) this.vipFx(key);
    }
    // VIP concert: confetti on PERFECT, fireworks every 10 combo.
    vipFx(key) {
      const K = this.k;
      if (key === "perfect") this.confetti(14, this.w / 2, this.h * 0.55);
      if (K.combo > 0 && K.combo % 10 === 0 && K.combo !== K.lastFw) {
        K.lastFw = K.combo;
        for (let i = 0; i < 3; i++) setTimeout(() => this.firework(rand(this.w * 0.15, this.w * 0.85), rand(this.h * 0.12, this.h * 0.35)), i * 220);
      }
    }
    confetti(n, x = this.w / 2, y = this.h * 0.4) {
      for (let i = 0; i < n; i++) {
        const a = rand(-Math.PI, 0), sp = rand(200, 520);
        this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 520, life: rand(0.9, 1.6), c: pick(["#ffd34d", "#ff8cc0", "#a8dcff", "#b8f0d8", "#cdb6ff", "#fff"]), screen: true, size: rand(4, 7), shape: "rect", rot: rand(0, 6), vr: rand(-12, 12) });
      }
    }
    firework(x, y) {
      if (this.mode !== "karaoke") return;
      this.snd.sfx("firework");
      const col = pick(["#ffd34d", "#ff8cc0", "#7fe3ff", "#b8f0d8", "#cdb6ff"]);
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * Math.PI * 2, sp = rand(140, 260);
        this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 90, life: rand(0.9, 1.4), c: i % 4 ? col : "#fff", screen: true, size: rand(2, 3.5), shape: "spark" });
      }
    }
    release(lane) {
      if (!this.k) return;
      const K = this.k; K.held[lane] = false;
      if (this.mode !== "karaoke") return;
      const t = this.songTime();
      for (const n of K.song.notes) {
        if (n.lane === lane && n.holding) {
          n.holding = false;
          if (t < n.end - 0.15) { n.broken = true; K.combo = 0; this.judge("LET GO", "#8a7a95"); this.hush(n); }
          else this.completeHold(n);
        }
      }
    }
    completeHold(n) {
      const K = this.k;
      n.holding = false; n.held = true;
      K.score += 120; K.combo++; K.maxCombo = Math.max(K.maxCombo, K.combo);
      this.judge("HELD!", "#2fb38a");
      this.hitBurst(n.lane, "perfect");
      if (K.vip || K.premium) { K.shake = 0.35; this.confetti(24, this.laneGeom().x0 + (n.lane + 0.5) * this.laneGeom().lw, this.laneGeom().hitY); }
    }
    hitBurst(lane, key) {
      const L = this.laneGeom();
      const x = L.x0 + (lane + 0.5) * L.lw;
      this.burst(x, L.hitY, [LANE_COLORS[lane], "#fff", key === "perfect" ? "#ffe066" : LANE_COLORS[lane]], key === "perfect" ? 12 : 6, true);
    }
    laneGeom() {
      const lw = this.w < 640 ? this.w / 4 : Math.min(130, this.w * 0.14);
      const x0 = (this.w - lw * 4) / 2;
      const hitY = this.h - (this.touch ? 120 : 100);
      const topY = Math.min(this.h * 0.36, 250);
      return { lw, x0, hitY, topY };
    }
    laneAt(x) {
      const L = this.laneGeom();
      const i = Math.floor((x - L.x0) / L.lw);
      return i >= 0 && i < 4 ? i : -1;
    }
    updateKaraoke(dt) {
      const K = this.k, t = this.songTime();
      this.scheduleSong();
      if (t < 0) {
        const c = Math.ceil(-t);
        if (c !== K.counted && c <= 3 && c >= 1) { K.counted = c; this.snd.sfx("count"); }
      }
      K.flash = K.flash.map((f) => Math.max(0, f - dt));
      K.bounce = Math.max(0, K.bounce - dt * 4);
      K.shake = Math.max(0, (K.shake || 0) - dt);
      if (K.judge) { K.judge.t -= dt; if (K.judge.t <= 0) K.judge = null; }
      for (const n of K.song.notes) {
        if (!n.judged && t > n.time + 0.2) {
          n.judged = true; n.result = "miss"; K.hits.miss++; K.combo = 0; this.judge("MISS", "#8a7a95"); this.snd.sfx("miss");
        }
        if (n.holding && t >= n.end) this.completeHold(n);
        if (n.time - t > 3) break;
      }
      const H = K.hits, total = H.perfect + H.good + H.ok + H.miss;
      K.acc = total ? (H.perfect + H.good * 0.7 + H.ok * 0.4) / total : 1;
      if (t > K.song.length + 0.8) this.finishKaraoke();
    }
    finishKaraoke() {
      const K = this.k, H = K.hits;
      const total = K.song.notes.length;
      const acc = (H.perfect + H.good * 0.7 + H.ok * 0.4) / total;
      const grade = acc >= 0.95 ? "S" : acc >= 0.85 ? "A" : acc >= 0.7 ? "B" : acc >= 0.5 ? "C" : "D";
      const stars = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : acc >= 0.45 ? 1 : 0;
      const prev = this.save.best[K.id] || 0;
      if (K.score > prev) this.save.best[K.id] = K.score;
      this.addStars(stars);
      this.snd.sfx(stars ? "win" : "lose");
      const def = K.song.def;
      if (K.vip) this.save.best.concert = Math.max(this.save.best.concert || 0, K.score);
      const reward = K.vip ? this.grant("concert", stars) : this.grant("karaoke", stars, (DIFF_MULT[def.diff] || 1) * (def.price ? 1.8 : 1));
      if (K.vip && stars) this.burst(this.w / 2, this.h / 2, ["#ffd34d", "#fff", "#ff8cc0", "#a8dcff"], 50, true);
      this.showResult({
        eyebrow: `${K.vip ? "VIP STAR CONCERT" : def.price ? "PREMIUM KARAOKE" : "KARAOKE"} · ${def.title.toUpperCase()}`,
        title: `Grade ${grade} — ${stars >= 3 ? "What a star!" : stars === 2 ? "Beautifully sung!" : stars === 1 ? "Nice start!" : "Keep practising!"}`,
        stars, reward,
        text: `Score ${K.score} · ${Math.round(acc * 100)}% accuracy · longest combo ${K.maxCombo}. Perfect ${H.perfect} · Good ${H.good} · OK ${H.ok} · Miss ${H.miss}.${K.score > prev ? " New record!" : ` Record: ${prev}.`}`,
        primary: K.vip ? [`Another concert (🪙${EXCLUSIVE.concert.price})`, () => this.replayVip("concert")]
          : def.price ? [`Sing again (🪙${def.price})`, () => this.pickSong(K.id)] : ["Sing again", () => this.startKaraoke(K.id)],
        secondary: K.vip
          ? ["Back to the VIP District", () => { this.jae.x = STAGE.spot.x; this.jae.y = STAGE.spot.y + 30; this.setMode("explore"); }]
          : ["Pick another song", () => { this.setMode("explore"); this.setMode("songs"); }],
      });
    }
    quitKaraoke() {
      if (!this.k) return;
      this.k.out.gain.setTargetAtTime(0, this.snd.now, 0.05);
      this.k.guideBus.gain.setTargetAtTime(0, this.snd.now, 0.05);
    }

    // ---- Pet + trail effects (bought in the shop) ----
    updatePetTrail(dt) {
      const j = this.jae, P = this.pet, E = this.save.equip;
      if (E.pet) {
        const side = j.face || 1;
        const tx = j.x - side * 46, ty = j.y + 8;
        const dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy);
        if (d > 320) { P.x = tx; P.y = ty; }
        else if (d > 6) {
          const sp = Math.min(d * 6, 440);
          P.x += (dx / d) * sp * dt; P.y += (dy / d) * sp * dt; P.walk += dt * 12;
          if (Math.abs(dx) > 3) P.face = Math.sign(dx);
        }
        if (E.pet === "pet-eenhoorn" && Math.random() < 0.25) {
          this.particles.push({ x: P.x + rand(-12, 12), y: P.y - 34, vx: rand(-10, 10), vy: rand(-30, -10), life: 0.7, c: pick(["#ffd34d", "#ff8cc0", "#a8dcff"]), size: rand(2, 3.5), shape: "star" });
        }
      }
      if (E.trail && j.moving) {
        this.trailT -= dt;
        if (this.trailT <= 0) {
          this.trailT = 0.06;
          const T = E.trail, x = j.x + rand(-10, 10), y = j.y - rand(0, 10);
          if (T === "trail-hart") this.particles.push({ x, y: y - 10, vx: rand(-15, 15), vy: rand(-50, -25), life: 0.9, c: pick(["#ff8cc0", "#ff4f9a", "#ffd1e6"]), size: rand(5, 8), shape: "heart" });
          else if (T === "trail-bubbel") this.particles.push({ x, y: y - 20, vx: rand(-20, 20), vy: rand(-60, -30), life: 1.2, c: "#fff", size: rand(4, 8), shape: "bubble" });
          else if (T === "trail-ster") this.particles.push({ x, y: y - 6, vx: rand(-25, 25), vy: rand(-40, -10), g: 40, life: 0.8, c: pick(["#ffd34d", "#ffe066", "#fff"]), size: rand(4, 7), shape: "star", rot: rand(0, 6), vr: rand(-4, 4) });
          else if (T === "trail-regenboog") this.particles.push({ x, y: y - 4, vx: 0, vy: -8, life: 0.9, c: `hsl(${(this.t * 240) % 360} 90% 70%)`, size: 7 });
        }
      }
    }
    drawPet(c, x, y, id, s = 1) {
      const hop = Math.abs(Math.sin(this.t * 7)) * 5;
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = "rgba(27,18,32,.18)"; c.beginPath(); c.ellipse(0, 2, 16, 5, 0, 0, Math.PI * 2); c.fill();
      if (id === "pet-teddy") { c.restore(); this.drawTeddy(c, x, y - hop * s * 0.4, 0.8 * s); return; }
      if (id === "pet-konijn") {
        c.translate(0, -hop);
        c.fillStyle = "#fff"; c.strokeStyle = "#1b1220"; c.lineWidth = 1.5;
        c.beginPath(); c.ellipse(0, -12, 13, 11, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); c.arc(0, -28, 10, 0, Math.PI * 2); c.fill(); c.stroke();
        for (const ex of [-5, 5]) { c.fillStyle = "#fff"; c.beginPath(); c.ellipse(ex, -46, 3.6, 10, ex * 0.04, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = "#ffb3d1"; c.beginPath(); c.ellipse(ex, -46, 1.6, 7, 0, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = "#1b1220"; c.beginPath(); c.arc(-3.5, -29, 1.6, 0, Math.PI * 2); c.arc(3.5, -29, 1.6, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#ff8cc0"; c.beginPath(); c.arc(0, -25, 1.6, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.arc(-12, -8, 4, 0, Math.PI * 2); c.fill();
      } else if (id === "pet-eenhoorn") {
        const fl = Math.sin(this.t * 3) * 4 - 10;
        c.translate(0, fl);
        c.fillStyle = "#fff"; c.strokeStyle = "#1b1220"; c.lineWidth = 1.5;
        c.beginPath(); c.ellipse(0, -18, 18, 11, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        for (const lx of [-11, -4, 5, 12]) { c.fillStyle = "#fff"; c.fillRect(lx - 2, -10, 4, 10); c.strokeRect(lx - 2, -10, 4, 10); }
        c.beginPath(); c.ellipse(15, -34, 8, 10, 0.3, 0, Math.PI * 2); c.fill(); c.stroke();
        const mane = ["#ff8cc0", "#ffd59e", "#b8f0d8", "#a8dcff", "#cdb6ff"];
        mane.forEach((m, i) => { c.fillStyle = m; c.beginPath(); c.arc(8 - i * 3, -40 + i * 4, 4, 0, Math.PI * 2); c.fill(); });
        mane.forEach((m, i) => { c.fillStyle = m; c.beginPath(); c.arc(-18 - i * 2, -20 + i * 3, 3.5, 0, Math.PI * 2); c.fill(); });
        c.fillStyle = "#ffd34d"; c.beginPath(); c.moveTo(16, -43); c.lineTo(22, -60); c.lineTo(21, -41); c.closePath(); c.fill();
        c.fillStyle = "#1b1220"; c.beginPath(); c.arc(18, -34, 1.6, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
    backTo(spot) { this.jae.x = spot.x; this.jae.y = spot.y + 24; this.setMode("explore"); }
    countdown(S, dt) {
      const before = Math.ceil(S.ready);
      S.ready -= dt;
      if (Math.ceil(S.ready) !== before && S.ready > 0) this.snd.sfx("count");
      if (S.ready <= 0) this.snd.sfx("go");
    }
    hudPill(c, text, top = this.w < 700 ? 74 : 20, bg = "rgba(27,18,32,.88)") {
      c.font = "800 24px 'Barlow Condensed', 'DM Sans', sans-serif";
      const tw = Math.max(220, c.measureText(text).width + 40);
      c.fillStyle = bg; rr(c, this.w / 2 - tw / 2, top, tw, 50, 18); c.fill();
      c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText(text, this.w / 2, top + 34);
    }
    readyOverlay(c, big, lines) {
      c.fillStyle = "rgba(27,18,32,.55)"; c.fillRect(0, 0, this.w, this.h);
      c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "900 64px 'Barlow Condensed', sans-serif"; c.fillText(big, this.w / 2, this.h / 2);
      c.font = "600 17px 'DM Sans', sans-serif";
      lines.forEach((l, i) => c.fillText(l, this.w / 2, this.h / 2 + 40 + i * 26, this.w - 24));
    }

    // ---- Activity: Poppen-memory (Poppenhuis) ----
    startMemory() {
      this.stopAmbient();
      const icons = ["🧸", "🍼", "🎀", "🍭", "🎤", "🦄", "🐰", "🧁"];
      const deck = [...icons, ...icons].map((ic) => ({ ic, open: false, done: false, f: 1 }));
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      this.mem = { deck, first: null, lock: 0, pending: null, moves: 0, time: 0, matched: 0, ready: 2.2, finishIn: 0 };
      this.setMode("memory");
    }
    memLayout() {
      const top = this.w < 700 ? 140 : 96;
      const size = Math.min((this.w - 20) / 4, (this.h - top - 24) / 4, 132);
      const x0 = (this.w - size * 4) / 2, y0 = top + Math.max(0, (this.h - top - 24 - size * 4) / 2);
      return { size, pad: size * 0.06, x0, y0 };
    }
    flipAt(x, y) {
      const M = this.mem; if (!M || M.lock > 0 || M.ready > 0 || M.finishIn > 0) return;
      const L = this.memLayout();
      const col = Math.floor((x - L.x0) / L.size), row = Math.floor((y - L.y0) / L.size);
      if (col < 0 || col > 3 || row < 0 || row > 3) return;
      const card = M.deck[row * 4 + col];
      if (card.open || card.done) return;
      card.open = true; this.snd.sfx("flip");
      if (!M.first) { M.first = card; return; }
      M.moves++;
      const a = M.first; M.first = null;
      if (a.ic === card.ic) {
        a.done = card.done = true; M.matched++;
        this.snd.sfx("match");
        const cx = L.x0 + (col + 0.5) * L.size, cy = L.y0 + (row + 0.5) * L.size;
        this.burst(cx, cy, ["#ff8cc0", "#ffd34d", "#fff"], 14, true);
        if (M.matched === 8) M.finishIn = 0.8;
      } else { M.lock = 0.85; M.pending = [a, card]; }
    }
    updateMemory(dt) {
      const M = this.mem;
      if (M.ready > 0) { M.ready -= dt; if (M.ready <= 0) this.snd.sfx("go"); }
      else if (M.finishIn <= 0) M.time += dt;
      for (const cd of M.deck) { const tgt = cd.open || cd.done || M.ready > 0 ? 1 : 0; cd.f += (tgt - cd.f) * Math.min(1, dt * 12); }
      if (M.lock > 0) { M.lock -= dt; if (M.lock <= 0 && M.pending) { M.pending.forEach((cd) => (cd.open = false)); M.pending = null; } }
      if (M.finishIn > 0) { M.finishIn -= dt; if (M.finishIn <= 0) this.finishMemory(); }
    }
    finishMemory() {
      const M = this.mem;
      const stars = M.moves <= 12 ? 3 : M.moves <= 17 ? 2 : M.moves <= 24 ? 1 : 0;
      const prev = this.save.best.memory;
      const isBest = !prev || M.moves < prev;
      if (isBest) this.save.best.memory = M.moves;
      this.addStars(stars); this.snd.sfx("win");
      this.showResult({
        eyebrow: "DOLL MEMORY", title: stars >= 3 ? "What a memory!" : stars ? "All pairs found!" : "Done!", stars, reward: this.grant("memory", stars),
        text: `You found all 8 pairs in ${M.moves} moves (${M.time.toFixed(1)} s).${isBest ? " New record!" : ` Record: ${prev} moves.`}`,
        primary: ["Play again", () => this.startMemory()],
        secondary: ["Back to Dollhouse Town", () => this.backTo(HOUSES[0].spot)],
      });
    }
    drawMemory(c) {
      const M = this.mem, W = this.w, H = this.h, L = this.memLayout();
      // dollhouse room: striped wallpaper, wainscot and a wooden floor
      for (let x = 0; x < W; x += 36) { c.fillStyle = (x / 36) % 2 ? "#fbe3ea" : "#f6d2dc"; c.fillRect(x, 0, 36, H); }
      c.fillStyle = "rgba(255,255,255,.35)"; for (let x = 18; x < W; x += 72) for (let y = 30; y < H * 0.7; y += 60) { heart(c, x, y, 5); c.fill(); }
      c.fillStyle = "#e8b9c6"; c.fillRect(0, H * 0.7, W, 10);
      const fg = c.createLinearGradient(0, H * 0.72, 0, H); fg.addColorStop(0, "#c89a74"); fg.addColorStop(1, "#9c714f");
      c.fillStyle = fg; c.fillRect(0, H * 0.72, W, H * 0.28);
      c.strokeStyle = "rgba(60,35,20,.25)"; c.lineWidth = 2;
      for (let y = H * 0.72; y < H; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      // cards
      M.deck.forEach((cd, i) => {
        const x = L.x0 + (i % 4) * L.size + L.pad, y = L.y0 + Math.floor(i / 4) * L.size + L.pad, w = L.size - L.pad * 2;
        const sx = Math.abs(Math.cos(cd.f * Math.PI)), front = cd.f > 0.5;
        c.save(); c.translate(x + w / 2, y + w / 2); c.scale(Math.max(0.02, sx), 1);
        c.fillStyle = "rgba(27,18,32,.25)"; rr(c, -w / 2 + 3, -w / 2 + 5, w, w, 14); c.fill();
        if (front) {
          c.fillStyle = cd.done ? "#fff8d6" : "#fff"; rr(c, -w / 2, -w / 2, w, w, 14); c.fill();
          c.strokeStyle = cd.done ? "#ffd34d" : "#1b1220"; c.lineWidth = 3; c.stroke();
          c.font = `${Math.round(w * 0.5)}px serif`; c.textAlign = "center"; c.textBaseline = "middle";
          c.fillText(cd.ic, 0, 3); c.textBaseline = "alphabetic";
        } else {
          c.fillStyle = "#ff8cc0"; rr(c, -w / 2, -w / 2, w, w, 14); c.fill();
          c.strokeStyle = "#1b1220"; c.lineWidth = 3; c.stroke();
          c.fillStyle = "#ffb3d1"; rr(c, -w / 2 + 7, -w / 2 + 7, w - 14, w - 14, 9); c.fill();
          c.fillStyle = "#fff"; heart(c, 0, 4, w * 0.18); c.fill();
          c.fillStyle = "#1b1220"; c.font = `900 ${Math.round(w * 0.14)}px 'Barlow Condensed', sans-serif`; c.textAlign = "center"; c.fillText("JAE", 0, w * 0.36);
        }
        c.restore();
      });
      this.hudPill(c, `🧩 ${M.matched}/8   ·   moves ${M.moves}   ·   ⏱ ${Math.floor(M.time)} s`, this.w < 700 ? 74 : 20);
      if (M.ready > 0) {
        c.fillStyle = "rgba(27,18,32,.88)"; rr(c, W / 2 - 170, H - 70, 340, 44, 16); c.fill();
        c.fillStyle = "#fff"; c.font = "700 16px 'DM Sans', sans-serif"; c.textAlign = "center";
        c.fillText("Remember the pictures… they're about to flip!", W / 2, H - 42, 320);
      }
    }

    // ---- Activity: Melkflessen vangen (Babykamer) ----
    startCatch() {
      this.stopAmbient();
      this.cat = { time: 40, score: 0, lives: 3, list: [], spawn: 0.4, ready: 1.6, x: this.w / 2, target: null, hurt: 0, caught: 0, walk: 0 };
      this.catchPtr = null;
      this.setMode("catch");
    }
    updateCatch(dt) {
      const C = this.cat;
      if (C.ready > 0) { this.countdown(C, dt); return; }
      C.time -= dt; C.hurt = Math.max(0, C.hurt - dt);
      const prog = clamp(1 - C.time / 40, 0, 1), K = this.keys, sp = 560;
      let mx = 0;
      if (K.has("a") || K.has("arrowleft")) mx -= 1;
      if (K.has("d") || K.has("arrowright")) mx += 1;
      if (mx) { C.x += mx * sp * dt; C.target = null; }
      else if (C.target != null) { const d = C.target - C.x; C.x += clamp(d, -sp * dt, sp * dt); if (Math.abs(d) > 4) mx = Math.sign(d); }
      C.x = clamp(C.x, 40, this.w - 40);
      C.walk = mx ? C.walk + dt * 14 : 0;
      C.spawn -= dt;
      if (C.spawn <= 0) {
        C.spawn = 0.72 - prog * 0.38;
        const roll = Math.random();
        const kind = roll < 0.06 ? "star" : roll < 0.27 ? "spike" : roll < 0.48 ? "lolly" : "bottle";
        C.list.push({ kind, x: rand(30, this.w - 30), y: -40, vy: rand(150, 220) * (1 + prog * 0.9) * (this.h / 700), rot: rand(0, 6), vr: rand(-2, 2) });
      }
      const catchY = this.h - 40 - 70;
      for (const it of C.list) {
        it.y += it.vy * dt; it.rot += it.vr * dt;
        if (!it.dead && Math.abs(it.y - catchY) < 30 && Math.abs(it.x - C.x) < 54) {
          it.dead = true;
          if (it.kind === "spike") {
            if (C.hurt <= 0) { C.lives--; C.hurt = 1; this.snd.sfx("hurt"); this.floatText(it.x, it.y, "−♥", "#1b1220"); this.burst(it.x, it.y, ["#1b1220", "#6b5a66"], 12, true); }
          } else {
            const pts = it.kind === "star" ? 5 : it.kind === "lolly" ? 2 : 1;
            C.score += pts; C.caught++;
            this.snd.sfx(it.kind === "star" ? "gold" : "pop");
            this.floatText(it.x, it.y - 20, `+${pts}`, it.kind === "star" ? "#d99a00" : "#ff4f9a");
            this.burst(it.x, it.y, it.kind === "star" ? ["#ffd34d", "#fff"] : ["#fff", "#ffb3d1", "#a8dcff"], 10, true);
          }
        }
      }
      C.list = C.list.filter((it) => !it.dead && it.y < this.h + 60);
      if (C.time <= 0 || C.lives <= 0) this.finishCatch();
    }
    finishCatch() {
      const C = this.cat, s = C.score;
      const stars = s >= 45 ? 3 : s >= 28 ? 2 : s >= 12 ? 1 : 0;
      const isBest = !this.save.best.catch || s > this.save.best.catch;
      if (isBest && s > 0) this.save.best.catch = s;
      this.addStars(stars); this.snd.sfx(stars ? "win" : "lose");
      this.showResult({
        eyebrow: "MILK BOTTLE CATCH", title: C.lives <= 0 ? "Oops, nightmare balls!" : stars ? "What a catch!" : "Almost!", stars, reward: this.grant("catch", stars),
        text: `You caught ${C.caught} things and scored ${s} points.${isBest && s > 0 ? " New record!" : this.save.best.catch ? ` Record: ${this.save.best.catch}.` : ""}`,
        primary: ["Another round", () => this.startCatch()],
        secondary: ["Back to Dollhouse Town", () => this.backTo(HOUSES[1].spot)],
      });
    }
    drawFallItem(c, it) {
      c.save(); c.translate(it.x, it.y);
      if (it.kind === "bottle") {
        c.rotate(Math.sin(it.rot) * 0.4);
        c.fillStyle = "#fff"; rr(c, -11, -18, 22, 36, 8); c.fill(); c.strokeStyle = "#1b1220"; c.lineWidth = 2; c.stroke();
        c.fillStyle = "#ffd1e6"; rr(c, -11, -2, 22, 20, 7); c.fill();
        c.fillStyle = "#ff8cc0"; c.fillRect(-8, -24, 16, 7); c.beginPath(); c.ellipse(0, -28, 5, 6, 0, 0, Math.PI * 2); c.fill();
      } else if (it.kind === "lolly") {
        c.rotate(it.rot);
        c.strokeStyle = "#fff"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 10); c.lineTo(0, 30); c.stroke();
        c.fillStyle = "#ff8cc0"; c.beginPath(); c.arc(0, 0, 15, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); for (let a = 0; a < Math.PI * 5; a += 0.3) c.lineTo(Math.cos(a) * a * 0.95, Math.sin(a) * a * 0.95); c.stroke();
      } else if (it.kind === "star") {
        c.rotate(it.rot);
        c.shadowColor = "#ffe066"; c.shadowBlur = 16; c.fillStyle = "#ffd34d"; star(c, 0, 0, 20, 9); c.fill(); c.shadowBlur = 0;
        c.strokeStyle = "#b8860b"; c.lineWidth = 2; c.stroke();
      } else {
        c.rotate(it.rot);
        c.fillStyle = "#1b1220";
        star(c, 0, 0, 22, 13, 9); c.fill();
        c.rotate(-it.rot);
        c.fillStyle = "#ff4f6e"; c.beginPath(); c.arc(-5, -2, 3, 0, Math.PI * 2); c.arc(5, -2, 3, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
    drawCatch(c) {
      const C = this.cat, W = this.w, H = this.h, groundY = H - 40;
      // nursery: baby-blue wall with clouds, window, wooden floor
      const wg = c.createLinearGradient(0, 0, 0, H); wg.addColorStop(0, "#cfe9fa"); wg.addColorStop(1, "#b5dcf3");
      c.fillStyle = wg; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 7; i++) {
        const x = (hash(i) * W + this.t * 8 * (1 + i % 2)) % (W + 160) - 80, y = 60 + hash(i + 3) * H * 0.5;
        c.fillStyle = "rgba(255,255,255,.7)";
        c.beginPath(); c.arc(x, y, 22, 0, Math.PI * 2); c.arc(x + 24, y - 10, 28, 0, Math.PI * 2); c.arc(x + 52, y, 22, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = "#fff"; c.fillRect(0, groundY - 64, W, 8);
      const fg = c.createLinearGradient(0, groundY - 56, 0, H); fg.addColorStop(0, "#d9b48f"); fg.addColorStop(1, "#b48b66");
      c.fillStyle = fg; c.fillRect(0, groundY - 56, W, H);
      c.strokeStyle = "rgba(80,50,30,.18)"; c.lineWidth = 2;
      for (let x = 0; x < W; x += 90) { c.beginPath(); c.moveTo(x, groundY - 56); c.lineTo(x, H); c.stroke(); }
      for (const it of C.list) this.drawFallItem(c, it);
      // Jae with a basket
      c.globalAlpha = C.hurt > 0 && Math.floor(C.hurt * 12) % 2 ? 0.4 : 1;
      drawJae(c, C.x, groundY, 0.75, C.walk, C.walk ? Math.sin(C.walk) * 2 : 0, this.look());
      const by = groundY - 72;
      c.fillStyle = "#e6b98a"; rr(c, C.x - 40, by - 8, 80, 30, 10); c.fill();
      c.strokeStyle = "#b88456"; c.lineWidth = 2; for (let i = -32; i <= 32; i += 10) { c.beginPath(); c.moveTo(C.x + i, by - 6); c.lineTo(C.x + i, by + 20); c.stroke(); }
      c.fillStyle = "#ff8cc0"; c.fillRect(C.x - 40, by - 10, 80, 6);
      c.globalAlpha = 1;
      this.hudPill(c, `🍼 ${C.score}   ⏱ ${Math.max(0, Math.ceil(C.time))}   ${"♥".repeat(Math.max(0, C.lives))}${"♡".repeat(3 - Math.max(0, C.lives))}`);
      if (C.ready > 0) this.readyOverlay(c, Math.ceil(C.ready) > 1 ? "Ready?" : "Catch!", [
        this.touch ? "Drag your finger to move Jae" : "Move with ← → or A / D (or the mouse)",
        "Bottle +1 · Lollipop +2 · Star +5 · Black spiky ball = −♥",
      ]);
    }

    // ---- Activity: Blokkentoren (J-A-E blocks) ----
    startStack() {
      this.stopAmbient();
      const bw = Math.min(this.w * 0.46, 240);
      this.stk = { blocks: [{ x: this.w / 2 - bw / 2, w: bw, i: 0 }], cur: null, speed: 230, cam: 0, over: false, overT: 0, falling: [], score: 0, perfect: 0, streak: 0, maxW: bw };
      this.newBlock();
      this.setMode("stack");
    }
    blockY(i) { return this.h - 70 - (i + 1) * 42 + this.stk.cam; }
    newBlock() {
      const S = this.stk, top = S.blocks[S.blocks.length - 1], dir = S.blocks.length % 2 ? 1 : -1;
      S.cur = { x: dir > 0 ? -top.w * 0.2 : this.w - top.w * 0.8, w: top.w, i: S.blocks.length, dir };
    }
    dropBlock() {
      const S = this.stk; if (!S || S.over || !S.cur) return;
      const cur = S.cur, top = S.blocks[S.blocks.length - 1];
      const l = Math.max(cur.x, top.x), r = Math.min(cur.x + cur.w, top.x + top.w), ov = r - l;
      if (ov <= 0) {
        S.falling.push({ ...cur, y: this.blockY(cur.i), vy: 0, rot: 0, vr: rand(-2, 2) });
        S.cur = null; S.over = true; S.overT = 1.1; this.snd.sfx("lose");
        return;
      }
      const cx = cur.x + cur.w / 2, cy = this.blockY(cur.i) + 21;
      if (Math.abs(cur.x - top.x) < 6) {
        cur.x = top.x; S.perfect++; S.streak++;
        this.snd.sfx("perfect");
        if (S.streak >= 3 && cur.w < S.maxW) { const grow = Math.min(12, S.maxW - cur.w); cur.w += grow; cur.x -= grow / 2; }
        this.floatText(cx, cy - 20, S.streak >= 3 ? "PERFECT! +wider" : "PERFECT!", "#ff4f9a");
        this.burst(cx, cy, ["#ffd34d", "#fff", "#ff8cc0"], 16, true);
      } else {
        S.streak = 0;
        const cutX = cur.x < top.x ? cur.x : r, cutW = cur.w - ov;
        S.falling.push({ x: cutX, w: cutW, i: cur.i, y: this.blockY(cur.i), vy: 0, rot: 0, vr: (cur.x < top.x ? -1 : 1) * rand(1, 3) });
        cur.x = l; cur.w = ov;
        this.snd.sfx("stack");
      }
      S.blocks.push(cur); S.score++; S.speed = Math.min(560, S.speed + 14);
      this.newBlock();
    }
    updateStack(dt) {
      const S = this.stk;
      if (S.cur) {
        const cur = S.cur;
        cur.x += cur.dir * S.speed * dt;
        if (cur.x + cur.w > this.w + cur.w * 0.25) cur.dir = -1;
        if (cur.x < -cur.w * 0.25) cur.dir = 1;
      }
      const rows = Math.floor((this.h * 0.5) / 42);
      const target = Math.max(0, (S.blocks.length - rows) * 42);
      S.cam += (target - S.cam) * Math.min(1, dt * 4);
      for (const f of S.falling) { f.vy += 1400 * dt; f.y += f.vy * dt; f.rot += f.vr * dt; }
      S.falling = S.falling.filter((f) => f.y < this.h + 200);
      if (S.over) { S.overT -= dt; if (S.overT <= 0) this.finishStack(); }
    }
    finishStack() {
      const S = this.stk, s = S.score;
      S.over = false; S.overT = 0; S.done = true;
      const stars = s >= 20 ? 3 : s >= 12 ? 2 : s >= 5 ? 1 : 0;
      const isBest = !this.save.best.stack || s > this.save.best.stack;
      if (isBest && s > 0) this.save.best.stack = s;
      this.addStars(stars); this.snd.sfx(stars ? "win" : "lose");
      this.showResult({
        eyebrow: "BLOCK TOWER", title: stars >= 3 ? "A skyscraper!" : stars ? "Nice tower!" : "It fell over…", stars, reward: this.grant("stack", stars),
        text: `Your tower is ${s} blocks high (${S.perfect}× perfect).${isBest && s > 0 ? " New record!" : this.save.best.stack ? ` Record: ${this.save.best.stack} blocks.` : ""}`,
        primary: ["Another tower", () => this.startStack()],
        secondary: ["Back to Dollhouse Town", () => this.backTo(BLOCK_SPOT)],
      });
    }
    drawToyBlock(c, x, y, w, i) {
      const col = LANE_COLORS[i % 4], h = 42;
      c.fillStyle = col; c.fillRect(x, y, w, h);
      c.fillStyle = "rgba(255,255,255,.45)"; c.fillRect(x, y, w, 7);
      c.fillStyle = "rgba(27,18,32,.15)"; c.fillRect(x, y + h - 7, w, 7);
      c.strokeStyle = "#1b1220"; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      if (w > 30) {
        c.fillStyle = "#1b1220"; c.font = "900 28px 'Barlow Condensed', sans-serif"; c.textAlign = "center";
        c.fillText(["J", "A", "E", "★"][i % 4], x + w / 2, y + 31);
      }
    }
    drawStack(c) {
      const S = this.stk, W = this.w, H = this.h;
      const k = clamp(S.score / 28, 0, 1);
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, k < 0.5 ? "#8fd0ff" : "#2a1650"); g.addColorStop(1, k < 0.5 ? "#ffe3ef" : "#ff9ec7");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (k > 0.3) {
        c.globalAlpha = (k - 0.3) / 0.7;
        for (let i = 0; i < 40; i++) { c.fillStyle = "#fff"; c.beginPath(); c.arc(hash(i) * W, hash(i + 5) * H * 0.7, 1 + hash(i + 9) * 1.5, 0, Math.PI * 2); c.fill(); }
        c.globalAlpha = 1;
      }
      for (let i = 0; i < 6; i++) {
        const x = (hash(i * 2) * W + this.t * 10) % (W + 200) - 100, y = ((hash(i * 4) * H * 1.6 + S.cam * 0.5) % (H * 1.6)) - H * 0.3;
        c.fillStyle = "rgba(255,255,255,.75)";
        c.beginPath(); c.arc(x, y, 26, 0, Math.PI * 2); c.arc(x + 30, y - 12, 32, 0, Math.PI * 2); c.arc(x + 62, y, 24, 0, Math.PI * 2); c.fill();
      }
      // ground with little houses
      const gy = H - 70 + S.cam;
      if (gy < H + 10) {
        c.fillStyle = "#8cc77a"; c.fillRect(0, gy, W, H);
        for (let i = 0; i < 6; i++) {
          const hx = (i / 6) * W + 20, hw = 60;
          c.fillStyle = ["#f6d2dc", "#d4e8f2", "#e4daf4"][i % 3]; c.fillRect(hx, gy - 50, hw, 50);
          c.fillStyle = ["#8a4a52", "#4b5d78", "#5e4b7a"][i % 3]; c.beginPath(); c.moveTo(hx - 6, gy - 50); c.lineTo(hx + hw / 2, gy - 80); c.lineTo(hx + hw + 6, gy - 50); c.fill();
        }
      }
      for (const b of S.blocks) { const y = this.blockY(b.i); if (y > -50 && y < H + 50) this.drawToyBlock(c, b.x, y, b.w, b.i); }
      if (S.cur) this.drawToyBlock(c, S.cur.x, this.blockY(S.cur.i), S.cur.w, S.cur.i);
      for (const f of S.falling) { c.save(); c.translate(f.x + f.w / 2, f.y + 21); c.rotate(f.rot); this.drawToyBlock(c, -f.w / 2, -21, f.w, f.i); c.restore(); }
      this.hudPill(c, `🧱 ${S.score} high   ·   ✨ ${S.perfect} perfect`);
      if (S.score < 2 && !S.over) {
        c.fillStyle = "rgba(27,18,32,.85)"; rr(c, W / 2 - 180, H - 54, 360, 40, 14); c.fill();
        c.fillStyle = "#fff"; c.font = "700 15px 'DM Sans', sans-serif"; c.textAlign = "center";
        c.fillText(this.touch ? "Tap to drop the block" : "Space, E or click to drop the block", W / 2, H - 28, 340);
      }
    }

    // ---- Shared: big tap pads for Cupcake Rush, Pony Melody and Starlight Runway ----
    laneButtons() {
      const W = this.w, H = this.h, gap = 10, bw = Math.min((W - 24 - gap * 3) / 4, 150), bh = Math.min(92, bw * 0.95);
      const x0 = (W - (bw * 4 + gap * 3)) / 2, y = H - bh - (this.touch ? 30 : 20);
      return Array.from({ length: 4 }, (_, i) => ({ x: x0 + i * (bw + gap), y, w: bw, h: bh }));
    }
    padAt(x, y) {
      const pads = this.mode === "pony" ? this.ponyPads() : this.laneButtons();
      return pads.findIndex((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    }
    padInput(i) {
      if (this.mode === "cupcake") this.cupcakeAdd(i);
      else if (this.mode === "pony") this.ponyPress(i);
      else if (this.mode === "runway") this.runwayPose(i);
    }
    drawPadRow(c, items, lit = [], dim = false) {
      this.laneButtons().forEach((b, i) => {
        const it = items[i], on = lit[i] > 0;
        c.fillStyle = "rgba(27,18,32,.35)"; rr(c, b.x + 2, b.y + 6, b.w, b.h, 18); c.fill();
        c.fillStyle = on ? "#fff" : it.c || LANE_COLORS[i]; rr(c, b.x, b.y + (on ? 4 : 0), b.w, b.h, 18); c.fill();
        c.strokeStyle = "#1b1220"; c.lineWidth = 3; c.stroke();
        c.globalAlpha = dim ? 0.45 : 1;
        c.font = `${Math.round(b.h * 0.46)}px serif`; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(it.ic, b.x + b.w / 2, b.y + b.h * 0.42 + (on ? 4 : 0));
        c.textBaseline = "alphabetic";
        if (!this.touch) { c.fillStyle = "#1b1220"; c.font = "800 13px 'DM Sans', sans-serif"; c.fillText(LANE_KEYS[i], b.x + b.w / 2, b.y + b.h - 9 + (on ? 4 : 0)); }
        c.globalAlpha = 1;
      });
    }

    // ---- Activity: Wish Toss (Wishing Fountain) ----
    startWish() {
      this.stopAmbient();
      this.wsh = { left: 10, score: 0, ready: 1.8, coin: null, ringT: rand(0, 6), markT: 0, golden: false, wishes: 0, last: null, lastT: 0, finishIn: 0 };
      this.setMode("wish");
    }
    wishGeom() {
      const W = this.w, H = this.h, rx = Math.min(W * 0.42, 380), ry = rx * 0.42;
      return { rx, ry, cx: W / 2, cy: clamp(H * 0.46, 200, H - 230), by: H - (this.touch ? 110 : 90) };
    }
    wishRing() {
      const S = this.wsh, G = this.wishGeom(), sp = 1 + (10 - S.left) * 0.09;
      return { x: G.cx + Math.sin(S.ringT * sp) * G.rx * 0.62, y: G.cy + Math.sin(S.ringT * sp * 1.7) * G.ry * 0.35, r: G.rx * 0.17 };
    }
    wishMarkX() { const G = this.wishGeom(); return G.cx + Math.sin(this.wsh.markT * 2.3) * G.rx * 0.8; }
    tossCoin() {
      const S = this.wsh; if (!S || S.ready > 0 || S.coin || S.left <= 0) return;
      S.left--;
      S.coin = { x: this.wishMarkX(), t: 0, dur: 0.6, golden: S.golden };
      this.snd.sfx("whoosh");
    }
    updateWish(dt) {
      const S = this.wsh;
      if (S.ready > 0) { this.countdown(S, dt); return; }
      S.ringT += dt; S.lastT = Math.max(0, S.lastT - dt);
      if (!S.coin) S.markT += dt;
      const C = S.coin;
      if (C && (C.t += dt) >= C.dur) {
        S.coin = null;
        const R = this.wishRing(), d = Math.abs(C.x - R.x) / R.r;
        let pts = d < 0.3 ? 3 : d < 0.65 ? 2 : d < 1 ? 1 : 0;
        if (pts && C.golden) pts *= 2;
        S.score += pts; if (d < 0.3) S.wishes++;
        S.last = d < 0.3 ? "WISH GRANTED!" : d < 0.65 ? "Lovely!" : d < 1 ? "Close!" : "Splash!"; S.lastT = 1;
        this.snd.sfx(d < 0.3 ? "chime" : pts ? "coin" : "miss");
        this.burst(C.x, R.y, pts ? (C.golden ? ["#ffd34d", "#fff", "#ffe066"] : ["#a8dcff", "#fff", "#ff8cc0"]) : ["#a8dcff", "#fff"], pts ? 18 : 8, true);
        if (pts) this.floatText(C.x, R.y - 34, `+${pts}`, C.golden ? "#d99a00" : "#ff4f9a");
        S.golden = Math.random() < 0.3;
        if (S.left <= 0) S.finishIn = 0.9;
      }
      if (S.finishIn > 0 && (S.finishIn -= dt) <= 0) this.finishWish();
    }
    finishWish() {
      const S = this.wsh, s = S.score;
      const stars = s >= 20 ? 3 : s >= 13 ? 2 : s >= 6 ? 1 : 0;
      const isBest = !this.save.best.wish || s > this.save.best.wish;
      if (isBest && s > 0) this.save.best.wish = s;
      this.addStars(stars); this.snd.sfx(stars ? "win" : "lose");
      this.showResult({
        eyebrow: "WISHING FOUNTAIN · WISH TOSS", title: stars >= 3 ? "All your wishes come true!" : stars ? "Lovely wishes!" : "The fish got your coins…", stars, reward: this.grant("wish", stars),
        text: `You scored ${s} points with 10 coins (${S.wishes}× wish granted).${isBest && s > 0 ? " New record!" : this.save.best.wish ? ` Record: ${this.save.best.wish}.` : ""}`,
        primary: ["Toss again", () => this.startWish()],
        secondary: ["Back to Dollhouse Town", () => { this.wsh = null; this.backTo(WISH_SPOT); }],
      });
    }
    drawWish(c) {
      const S = this.wsh, W = this.w, H = this.h, G = this.wishGeom(), t = this.t;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#ffd1e6"); g.addColorStop(1, "#cdb6ff");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = "rgba(255,255,255,.3)";
      for (let y = 0; y < H; y += 60) for (let x = ((y / 60) % 2) * 60; x < W; x += 120) c.fillRect(x, y, 60, 60);
      // basin
      c.fillStyle = "#1b1220"; c.beginPath(); c.ellipse(G.cx, G.cy + 14, G.rx + 28, G.ry + 28, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fff4f8"; c.beginPath(); c.ellipse(G.cx, G.cy, G.rx + 22, G.ry + 22, 0, 0, Math.PI * 2); c.fill();
      const wg = c.createRadialGradient(G.cx, G.cy, 10, G.cx, G.cy, G.rx);
      wg.addColorStop(0, "#d4f0ff"); wg.addColorStop(1, "#6fb8e8");
      c.fillStyle = wg; c.beginPath(); c.ellipse(G.cx, G.cy, G.rx, G.ry, 0, 0, Math.PI * 2); c.fill();
      c.save(); c.beginPath(); c.ellipse(G.cx, G.cy, G.rx, G.ry, 0, 0, Math.PI * 2); c.clip();
      for (let i = 0; i < 16; i++) { c.fillStyle = i % 3 ? "#ffd34d" : "#e8b84a"; c.beginPath(); c.ellipse(G.cx + (hash(i) - 0.5) * G.rx * 1.7, G.cy + (hash(i + 3) - 0.5) * G.ry * 1.6, 7, 4, 0, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 2;
      for (let i = 0; i < 5; i++) { const k = (t * 0.3 + i / 5) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(G.cx, G.cy, G.rx * k, G.ry * k, 0, 0, Math.PI * 2); c.stroke(); }
      c.globalAlpha = 1; c.restore();
      // floating wish ring
      const R = this.wishRing(), col = S.golden ? "#ffd34d" : "#ff4f9a";
      c.fillStyle = S.golden ? "rgba(255,211,77,.3)" : "rgba(255,140,192,.3)"; c.strokeStyle = col; c.lineWidth = 6;
      c.beginPath(); c.ellipse(R.x, R.y, R.r, R.r * 0.45, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.lineWidth = 3; c.beginPath(); c.ellipse(R.x, R.y, R.r * 0.65, R.r * 0.29, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = col; c.beginPath(); c.ellipse(R.x, R.y, R.r * 0.3, R.r * 0.13, 0, 0, Math.PI * 2); c.fill();
      if (S.golden) { c.fillStyle = "#fff"; star(c, R.x, R.y - R.r * 0.62, 11, 4.5, 5, t * 2); c.fill(); }
      // aim line + coin in hand
      const mx = S.coin ? S.coin.x : this.wishMarkX();
      c.strokeStyle = "rgba(27,18,32,.35)"; c.lineWidth = 2; c.setLineDash([6, 8]);
      c.beginPath(); c.moveTo(mx, G.by - 20); c.lineTo(mx, R.y); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#1b1220"; rr(c, G.cx - G.rx * 0.8 - 20, G.by + 18, G.rx * 1.6 + 40, 8, 4); c.fill();
      if (!S.coin && S.left > 0) {
        c.fillStyle = "#ffd34d"; c.strokeStyle = "#1b1220"; c.lineWidth = 3;
        c.beginPath(); c.ellipse(mx, G.by, 20, 20, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = "#d99a00"; c.font = "900 18px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.fillText("J", mx, G.by + 6);
      }
      if (S.coin) {
        const k = S.coin.t / S.coin.dur, y = G.by + (R.y - G.by) * k - Math.sin(k * Math.PI) * 120, r = 18 - k * 9;
        c.fillStyle = S.coin.golden ? "#ffe066" : "#ffd34d"; c.strokeStyle = "#1b1220"; c.lineWidth = 2;
        c.beginPath(); c.ellipse(S.coin.x, y, r, r * Math.abs(Math.cos(k * 9)) + 2, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      }
      // coins left
      for (let i = 0; i < S.left; i++) { c.fillStyle = "#ffd34d"; c.strokeStyle = "#1b1220"; c.lineWidth = 2; c.beginPath(); c.arc(W / 2 - (S.left - 1) * 11 + i * 22, H - 22, 8, 0, Math.PI * 2); c.fill(); c.stroke(); }
      this.hudPill(c, `🪙 ${S.left} left   ·   ✨ ${S.score} points`);
      if (S.lastT > 0 && S.last) {
        c.globalAlpha = Math.min(1, S.lastT * 2); c.fillStyle = S.last === "Splash!" ? "#1b1220" : "#ff4f9a";
        c.font = "900 40px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.fillText(S.last, W / 2, G.cy - G.ry - 46); c.globalAlpha = 1;
      }
      if (S.ready > 0) this.readyOverlay(c, Math.ceil(S.ready), ["Toss your coin when it lines up with the floating wish ring!", "Centre = 3 points · golden ring = double"]);
      else if (S.left === 10) {
        c.fillStyle = "rgba(27,18,32,.85)"; rr(c, W / 2 - 170, G.by - 74, 340, 36, 14); c.fill();
        c.fillStyle = "#fff"; c.font = "700 15px 'DM Sans', sans-serif"; c.textAlign = "center";
        c.fillText(this.touch ? "Tap to toss the coin" : "Space, E or click to toss the coin", W / 2, G.by - 50, 320);
      }
    }

    // ---- Activity: Cupcake Rush (Cupcake Café) ----
    startCupcake() {
      this.cup = { time: 45, ready: 1.8, score: 0, served: 0, combo: 0, order: [], step: 0, orderT: 0, shake: 0, lit: [0, 0, 0, 0], base: "#ffd1e6", wobble: 0 };
      this.newOrder();
      this.setMode("cupcake");
    }
    newOrder() {
      const S = this.cup, len = Math.min(6, 3 + Math.floor(S.served / 3));
      S.order = Array.from({ length: len }, () => Math.floor(Math.random() * 4)); S.step = 0; S.orderT = 0;
      S.base = pick(["#ffd1e6", "#c8ecff", "#d8f7e8", "#e8dcff", "#fff1c2"]);
    }
    cupcakeAdd(i) {
      const S = this.cup; if (!S || S.ready > 0 || S.time <= 0) return;
      S.lit[i] = 0.15;
      if (S.order[S.step] === i) {
        S.step++; S.wobble = 0.25; this.snd.sfx("flip");
        if (S.step >= S.order.length) {
          S.served++; S.combo++;
          const pts = S.order.length * 10 + Math.min(5, S.combo) * 5 + (S.orderT < S.order.length * 0.8 ? 15 : 0);
          S.score += pts;
          this.snd.sfx("match");
          this.floatText(this.w / 2, this.h * 0.4, `+${pts}${S.orderT < S.order.length * 0.8 ? " SPEEDY!" : ""}`, "#ff4f9a");
          this.burst(this.w / 2, this.h * 0.45, ["#ff8cc0", "#fff", "#ffd34d", "#a8dcff"], 22, true);
          this.newOrder();
        }
      } else {
        S.combo = 0; S.shake = 0.3; S.time = Math.max(0, S.time - 1.5);
        this.snd.sfx("sad"); this.floatText(this.w / 2, this.h * 0.4, "Oops! −1.5 s", "#1b1220");
      }
    }
    updateCupcake(dt) {
      const S = this.cup;
      S.lit = S.lit.map((v) => Math.max(0, v - dt)); S.shake = Math.max(0, S.shake - dt); S.wobble = Math.max(0, S.wobble - dt);
      if (S.ready > 0) { this.countdown(S, dt); return; }
      S.time -= dt; S.orderT += dt;
      if (S.time <= 0) this.finishCupcake();
    }
    finishCupcake() {
      const S = this.cup, n = S.served;
      const stars = n >= 12 ? 3 : n >= 8 ? 2 : n >= 4 ? 1 : 0;
      const isBest = !this.save.best.cupcake || S.score > this.save.best.cupcake;
      if (isBest && S.score > 0) this.save.best.cupcake = S.score;
      this.addStars(stars); this.snd.sfx(stars ? "win" : "lose");
      this.showResult({
        eyebrow: "CUPCAKE CAFÉ · CUPCAKE RUSH", title: stars >= 3 ? "Master baker!" : stars ? "Yummy work!" : "The customers are still hungry…", stars, reward: this.grant("cupcake", stars),
        text: `You served ${n} cupcakes for ${S.score} points.${isBest && S.score > 0 ? " New record!" : this.save.best.cupcake ? ` Record: ${this.save.best.cupcake}.` : ""}`,
        primary: ["Bake again", () => this.startCupcake()],
        secondary: ["Back to Dollhouse Town", () => { this.cup = null; this.backTo(CAFE.spot); }],
      });
    }
    drawCupcake(c) {
      const S = this.cup, W = this.w, H = this.h;
      // café wall: mint stripes, checker floor
      for (let x = 0; x < W; x += 40) { c.fillStyle = (x / 40) % 2 ? "#d8f7e8" : "#c4efdb"; c.fillRect(x, 0, 40, H); }
      c.fillStyle = "#1b1220"; for (let x = 0; x < W; x += 30) for (let y = Math.floor(H * 0.68); y < H; y += 30) if (((x + y) / 30) % 2 < 1) c.fillRect(x, y, 30, 30);
      c.fillStyle = "#fff"; c.fillRect(0, H * 0.68 - 6, W, 6);
      // awning
      for (let i = 0; i * 50 < W; i++) { c.fillStyle = i % 2 ? "#fff" : "#ff8cc0"; c.fillRect(i * 50, 0, 50, 36); c.beginPath(); c.arc(i * 50 + 25, 36, 25, 0, Math.PI); c.fill(); }
      // counter + cupcake
      const cx = W / 2 + (S.shake > 0 ? Math.sin(S.shake * 60) * 8 : 0), cy = H * 0.58, sc = clamp(Math.min(W, H) / 600, 0.75, 1.3), wob = 1 + S.wobble * 0.3;
      c.fillStyle = "#ffb3d1"; rr(c, W / 2 - 170 * sc, cy + 40 * sc, 340 * sc, 22 * sc, 8); c.fill();
      c.save(); c.translate(cx, cy); c.scale(sc, sc * (2 - wob));
      c.fillStyle = "#ff8cc0"; c.beginPath(); c.moveTo(-60, -10); c.lineTo(60, -10); c.lineTo(44, 44); c.lineTo(-44, 44); c.closePath(); c.fill();
      c.strokeStyle = "#1b1220"; c.lineWidth = 3; c.stroke();
      c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 4; for (let i = -40; i <= 40; i += 16) { c.beginPath(); c.moveTo(i * 1.1, -8); c.lineTo(i * 0.85, 42); c.stroke(); }
      c.fillStyle = S.base; c.strokeStyle = "#1b1220"; c.lineWidth = 3;
      c.beginPath(); c.ellipse(0, -18, 70, 26, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(0, -44, 52, 24, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(0, -66, 30, 18, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.font = "30px serif"; c.textAlign = "center"; c.textBaseline = "middle";
      const spots = [[-38, -24], [38, -24], [-18, -50], [20, -50], [0, -26], [0, -86]];
      for (let k = 0; k < S.step; k++) c.fillText(CUPCAKE_TOPS[S.order[k]].ic, spots[k][0], spots[k][1]);
      c.textBaseline = "alphabetic";
      c.restore();
      // order ticket
      const n = S.order.length, sz = Math.min(54, (W - 60) / n), tw = n * sz + 30, ty = this.w < 700 ? 136 : 84;
      c.fillStyle = "#fff"; rr(c, W / 2 - tw / 2, ty, tw, sz + 42, 14); c.fill(); c.strokeStyle = "#1b1220"; c.lineWidth = 3; c.stroke();
      c.fillStyle = "#a0306a"; c.font = "800 13px 'DM Sans', sans-serif"; c.textAlign = "center"; c.fillText(`ORDER #${S.served + 1} · add in this order`, W / 2, ty + 18);
      c.font = `${Math.round(sz * 0.62)}px serif`; c.textBaseline = "middle";
      S.order.forEach((o, k) => {
        const x = W / 2 - tw / 2 + 15 + k * sz + sz / 2, y = ty + 26 + sz / 2;
        if (k === S.step) { c.fillStyle = "#ffe066"; c.beginPath(); c.arc(x, y, sz * 0.46, 0, Math.PI * 2); c.fill(); }
        c.globalAlpha = k < S.step ? 0.3 : 1; c.fillStyle = "#1b1220"; c.fillText(CUPCAKE_TOPS[o].ic, x, y); c.globalAlpha = 1;
        if (k < S.step) { c.fillStyle = "#2fb38a"; c.font = `900 ${Math.round(sz * 0.5)}px sans-serif`; c.fillText("✓", x, y); c.font = `${Math.round(sz * 0.62)}px serif`; }
      });
      c.textBaseline = "alphabetic";
      this.drawPadRow(c, CUPCAKE_TOPS, S.lit);
      this.hudPill(c, `🧁 ${S.served} served   ·   ⏱ ${Math.max(0, Math.ceil(S.time))} s   ·   ✨ ${S.score}`, undefined, S.time < 10 && S.ready <= 0 ? "#ff6f8e" : undefined);
      if (S.ready > 0) this.readyOverlay(c, Math.ceil(S.ready), ["Add the toppings in the order on the ticket!", this.touch ? "Tap the topping buttons" : "Keys D F J K, 1–4 or click the buttons"]);
    }

    // ---- Activity: Pony Melody (Carousel) ----
    startPony() {
      this.stopAmbient();
      this.pny = { seq: [Math.floor(Math.random() * 4)], phase: "show", idx: 0, timer: 0.6, input: 0, round: 0, ready: 1.6, lit: [0, 0, 0, 0], overT: 0, wrong: -1, msg: "" };
      this.setMode("pony");
    }
    ponyPads() {
      const W = this.w, H = this.h, top = this.w < 700 ? 140 : 96, gap = 14;
      const size = Math.min((W - 40 - gap) / 2, (H - top - 70 - gap) / 2, 220);
      const x0 = (W - size * 2 - gap) / 2, y0 = top + Math.max(0, (H - top - 70 - size * 2 - gap) / 2);
      return [0, 1, 2, 3].map((i) => ({ x: x0 + (i % 2) * (size + gap), y: y0 + Math.floor(i / 2) * (size + gap), w: size, h: size }));
    }
    ponyNote(i) {
      const ac = this.snd.ensure(); if (!ac) return;
      const f = mtof(PONIES[i].midi), t = ac.currentTime + 0.01;
      this.snd.tone({ t, f, dur: 0.5, type: "triangle", vol: 0.16 });
      this.snd.tone({ t, f: f * 2, dur: 0.35, type: "sine", vol: 0.05 });
    }
    ponyPress(i) {
      const P = this.pny; if (!P || P.ready > 0 || P.phase !== "input") return;
      P.lit[i] = 0.25; this.ponyNote(i);
      if (P.seq[P.input] !== i) {
        P.phase = "over"; P.wrong = i; P.overT = 1.3; P.msg = "Wrong pony!"; this.snd.sfx("hurt");
        return;
      }
      P.input++;
      if (P.input >= P.seq.length) {
        P.round++;
        this.burst(this.w / 2, this.h / 2, ["#ff8cc0", "#a8dcff", "#b8f0d8", "#cdb6ff", "#fff"], 16, true);
        if (P.round >= 15) { P.phase = "over"; P.overT = 1; P.msg = "Perfect melody!"; this.snd.sfx("win"); return; }
        P.phase = "wait"; P.timer = 0.9; P.msg = "Lovely! Listen again…";
      }
    }
    updatePony(dt) {
      const P = this.pny;
      P.lit = P.lit.map((v) => Math.max(0, v - dt));
      if (P.ready > 0) { this.countdown(P, dt); return; }
      const gap = Math.max(0.32, 0.62 - P.round * 0.02);
      if (P.phase === "wait" && (P.timer -= dt) <= 0) { P.seq.push(Math.floor(Math.random() * 4)); P.phase = "show"; P.idx = 0; P.timer = 0.3; }
      else if (P.phase === "show" && (P.timer -= dt) <= 0) {
        if (P.idx < P.seq.length) { const i = P.seq[P.idx++]; P.lit[i] = gap * 0.75; this.ponyNote(i); P.timer = gap; }
        else { P.phase = "input"; P.input = 0; P.msg = ""; }
      } else if (P.phase === "over" && (P.overT -= dt) <= 0) this.finishPony();
    }
    finishPony() {
      const P = this.pny, r = P.round;
      P.phase = "done";
      const stars = r >= 10 ? 3 : r >= 6 ? 2 : r >= 3 ? 1 : 0;
      const isBest = !this.save.best.pony || r > this.save.best.pony;
      if (isBest && r > 0) this.save.best.pony = r;
      this.addStars(stars); this.snd.sfx(stars ? "win" : "lose");
      this.showResult({
        eyebrow: "CAROUSEL · PONY MELODY", title: r >= 15 ? "You know every note!" : stars >= 3 ? "What a memory!" : stars ? "Nice melody!" : "The ponies got mixed up…", stars, reward: this.grant("pony", stars),
        text: `You repeated a melody of ${r} notes${r ? "" : " (try again!)"}.${isBest && r > 0 ? " New record!" : this.save.best.pony ? ` Record: ${this.save.best.pony} notes.` : ""}`,
        primary: ["Play again", () => this.startPony()],
        secondary: ["Back to Dollhouse Town", () => { this.pny = null; this.backTo(PONY_SPOT); }],
      });
    }
    drawPony(c) {
      const P = this.pny, W = this.w, H = this.h, t = this.t;
      const g = c.createRadialGradient(W / 2, H * 0.45, 20, W / 2, H * 0.45, Math.max(W, H) * 0.8);
      g.addColorStop(0, "#fff4f8"); g.addColorStop(1, "#ffb3d1");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // carousel canopy rays + bulbs
      c.save(); c.translate(W / 2, -40);
      for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? "rgba(255,255,255,.4)" : "rgba(255,140,192,.25)"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, Math.max(W, H) * 1.2, (i / 24) * Math.PI * 2 + t * 0.15, ((i + 1) / 24) * Math.PI * 2 + t * 0.15); c.fill(); }
      c.restore();
      for (let i = 0; i * 34 < W + 34; i++) { c.fillStyle = (i + Math.floor(t * 4)) % 2 ? "#ffe066" : "#fff"; c.beginPath(); c.arc(i * 34 + 17, 14, 7, 0, Math.PI * 2); c.fill(); }
      this.ponyPads().forEach((b, i) => {
        const p = PONIES[i], on = P.lit[i] > 0, bad = P.phase === "over" && P.wrong === i;
        c.fillStyle = "rgba(27,18,32,.3)"; rr(c, b.x + 4, b.y + 8, b.w, b.h, 28); c.fill();
        if (on) { c.shadowColor = p.c; c.shadowBlur = 40; }
        c.fillStyle = bad ? "#1b1220" : on ? "#fff" : p.c; rr(c, b.x, b.y, b.w, b.h, 28); c.fill(); c.shadowBlur = 0;
        c.strokeStyle = "#1b1220"; c.lineWidth = 4; c.stroke();
        c.fillStyle = "#d9c06b"; c.fillRect(b.x + b.w / 2 - 3, b.y + 6, 6, b.h * 0.2);
        const bob = on ? -8 : Math.sin(t * 3 + i) * 3;
        c.font = `${Math.round(b.w * 0.45)}px serif`; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(p.ic, b.x + b.w / 2, b.y + b.h * 0.55 + bob); c.textBaseline = "alphabetic";
        if (!this.touch) { c.fillStyle = on ? "#1b1220" : "rgba(27,18,32,.6)"; c.font = "800 14px 'DM Sans', sans-serif"; c.fillText(LANE_KEYS[i], b.x + b.w - 18, b.y + b.h - 12); }
      });
      const status = P.phase === "show" || P.phase === "wait" ? (P.msg && P.phase === "wait" ? P.msg : "👀 Watch and listen…") : P.phase === "input" ? `🎵 Your turn! ${P.input}/${P.seq.length}` : P.msg;
      this.hudPill(c, `🎠 Melody ${P.seq.length}   ·   ${status}`);
      if (P.ready > 0) this.readyOverlay(c, Math.ceil(P.ready), ["Each pony sings a note. Watch the melody,", "then play it back in the same order!"]);
    }

    // ---- Exclusive: Starlight Runway (fashion show) ----
    startRunway() {
      this.stopAmbient(); this.startAmbient("club");
      this.rwy = { ready: 2, total: 26, n: 0, cue: null, gap: 0.8, score: 0, combo: 0, maxCombo: 0, hits: { perfect: 0, good: 0, miss: 0 }, pose: -1, poseT: 0, judge: null, lit: [0, 0, 0, 0], flashes: [], fame: 0, finishIn: 0 };
      this.setMode("runway");
    }
    runwayJudge(R, key) {
      R.cue = null; R.gap = 0.35;
      if (key === "miss") {
        R.hits.miss++; R.combo = 0; R.fame = Math.max(0, R.fame - 0.08); R.judge = { label: "MISSED", color: "#8a7a95", t: 0.6 }; this.snd.sfx("miss"); return;
      }
      R.hits[key]++; R.combo++; R.maxCombo = Math.max(R.maxCombo, R.combo);
      R.score += Math.round((key === "perfect" ? 100 : 60) * (1 + Math.min(1, Math.floor(R.combo / 5) * 0.2)));
      R.fame = Math.min(1, R.fame + (key === "perfect" ? 0.06 : 0.03));
      R.judge = key === "perfect" ? { label: "PERFECT POSE!", color: "#ff4f9a", t: 0.6 } : { label: "NICE", color: "#5aa9e6", t: 0.6 };
      this.snd.sfx(key === "perfect" ? "perfect" : "tap");
      if (key === "perfect") {
        for (let i = 0; i < 5; i++) R.flashes.push({ x: rand(0, this.w), y: rand(this.h * 0.25, this.h * 0.7), life: 0.35 });
        this.confetti(12, this.w / 2, this.h * 0.45);
      }
      if (R.combo > 0 && R.combo % 8 === 0) { this.confetti(40, this.w * 0.25, this.h * 0.3); this.confetti(40, this.w * 0.75, this.h * 0.3); this.snd.sfx("firework"); }
    }
    runwayPose(i) {
      const R = this.rwy; if (!R || R.ready > 0) return;
      R.lit[i] = 0.15; R.pose = i; R.poseT = 0.5;
      const q = R.cue; if (!q) return;
      if (q.life > 0.35) return; // far too early: ignore
      const d = Math.abs(q.life);
      this.runwayJudge(R, q.kind !== i ? "miss" : d <= 0.1 ? "perfect" : d <= 0.24 ? "good" : "miss");
    }
    updateRunway(dt) {
      const R = this.rwy;
      R.lit = R.lit.map((v) => Math.max(0, v - dt)); R.poseT = Math.max(0, R.poseT - dt);
      R.flashes = R.flashes.filter((f) => (f.life -= dt) > 0);
      if (Math.random() < dt * 3) R.flashes.push({ x: rand(0, this.w), y: rand(this.h * 0.3, this.h * 0.75), life: 0.15 });
      if (R.judge && (R.judge.t -= dt) <= 0) R.judge = null;
      if (R.ready > 0) { this.countdown(R, dt); return; }
      if (R.cue) { R.cue.life -= dt; if (R.cue.life < -0.24) this.runwayJudge(R, "miss"); }
      else if (R.n < R.total) { if ((R.gap -= dt) <= 0) { const D = Math.max(0.8, 1.5 - R.n * 0.03); R.cue = { kind: Math.floor(Math.random() * 4), life: D, D }; R.n++; } }
      else if (!R.finishIn) R.finishIn = 1;
      if (R.finishIn > 0 && (R.finishIn -= dt) <= 0) this.finishRunway();
    }
    finishRunway() {
      const R = this.rwy, H = R.hits, acc = (H.perfect + H.good * 0.6) / R.total;
      const stars = acc >= 0.85 ? 3 : acc >= 0.65 ? 2 : acc >= 0.4 ? 1 : 0;
      const isBest = !this.save.best.runway || R.score > this.save.best.runway;
      if (isBest && R.score > 0) this.save.best.runway = R.score;
      this.addStars(stars); this.snd.sfx(stars ? "win" : "lose");
      this.stopAmbient();
      this.showResult({
        eyebrow: "EXCLUSIVE · STARLIGHT RUNWAY", title: stars >= 3 ? "Supermodel of the year!" : stars ? "The crowd loves you!" : "Stumbled on the catwalk…", stars, reward: this.grant("runway", stars),
        text: `Score ${R.score} · ${Math.round(acc * 100)}% poses · longest combo ${R.maxCombo}. Perfect ${H.perfect} · Nice ${H.good} · Missed ${H.miss}.${isBest && R.score > 0 ? " New record!" : this.save.best.runway ? ` Record: ${this.save.best.runway}.` : ""}`,
        primary: [`Walk again (🪙${EXCLUSIVE.runway.price})`, () => this.replayVip("runway")],
        secondary: ["Back to the VIP District", () => { this.rwy = null; this.backTo(RUNWAY.spot); }],
      });
    }
    drawRunway(c) {
      const R = this.rwy, W = this.w, H = this.h, t = this.t;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1a0a2e"); g.addColorStop(1, "#3b1048");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // back wall: giant neon sign
      c.shadowColor = "#ff4f9a"; c.shadowBlur = 24; c.fillStyle = "#ffd1e6"; c.font = `900 ${Math.round(Math.min(W * 0.08, 56))}px 'Barlow Condensed', sans-serif`; c.textAlign = "center";
      c.globalAlpha = 0.35 + R.fame * 0.5; c.fillText("STARLIGHT RUNWAY", W / 2, H * 0.17); c.globalAlpha = 1; c.shadowBlur = 0;
      // catwalk in perspective
      const vy = H * 0.22, by = H, topW = W * 0.08, botW = Math.min(W * 0.7, 560);
      const cg = c.createLinearGradient(0, vy, 0, by); cg.addColorStop(0, "#5a1a4a"); cg.addColorStop(1, "#ff6fae");
      c.fillStyle = cg; c.beginPath(); c.moveTo(W / 2 - topW, vy); c.lineTo(W / 2 + topW, vy); c.lineTo(W / 2 + botW / 2, by); c.lineTo(W / 2 - botW / 2, by); c.closePath(); c.fill();
      for (let i = 0; i < 12; i++) {
        const k = ((i / 12) + t * 0.25) % 1, y = vy + (by - vy) * k * k, half = topW + (botW / 2 - topW) * k * k;
        c.fillStyle = (i + Math.floor(t * 6)) % 3 ? "#ffd34d" : "#fff"; c.globalAlpha = 0.4 + k * 0.6;
        c.beginPath(); c.arc(W / 2 - half, y, 2 + k * 4, 0, Math.PI * 2); c.arc(W / 2 + half, y, 2 + k * 4, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 1;
      // sweeping spotlights
      c.save(); c.globalCompositeOperation = "lighter";
      [["#ff4f9a", 0.1], ["#7fe3ff", 0.35], ["#ffd34d", 0.65], ["#cdb6ff", 0.9]].forEach(([col, ox], i) => {
        const x = W * ox, a = Math.sin(t * 0.9 + i * 1.7) * 0.5;
        c.save(); c.translate(x, 0); c.rotate(a);
        const lg = c.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, col + "66"); lg.addColorStop(1, col + "00");
        c.fillStyle = lg; c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.lineTo(110, H); c.lineTo(-110, H); c.closePath(); c.fill(); c.restore();
      });
      c.restore();
      // crowd silhouettes
      c.fillStyle = "#0d0616";
      for (let i = 0; i < 26; i++) {
        const side = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 13, x = W / 2 + side * (botW / 2 + 30 + k * W * 0.3), y = H * 0.55 + k * H * 0.45 + Math.sin(t * 5 + i) * (R.combo > 4 ? 6 : 2);
        c.beginPath(); c.arc(x, y - 30, 16, 0, Math.PI * 2); c.fill(); rr(c, x - 22, y - 16, 44, 60, 16); c.fill();
      }
      for (const f of R.flashes) { c.globalAlpha = f.life * 3; c.fillStyle = "#fff"; star(c, f.x, f.y, 14, 3, 4, 0); c.fill(); }
      c.globalAlpha = 1;
      // Jae on the catwalk
      const jy = H * 0.66, js = clamp(H / 520, 1, 1.8), sway = Math.sin(t * 4) * 6;
      c.save(); c.translate(W / 2 + sway, jy); if (R.poseT > 0) c.rotate([-0.12, 0.08, -0.05, 0.14][R.pose] * (R.poseT / 0.5));
      drawJae(c, 0, 0, js, R.poseT > 0 ? 0 : t * 8, Math.sin(t * 8) * 2, this.look());
      c.restore();
      if (R.poseT > 0 && R.pose >= 0) { c.font = "42px serif"; c.textAlign = "center"; c.fillText(POSES[R.pose].ic, W / 2 + 60 * js, jy - 100 * js); }
      // pose cue with shrinking ring
      const q = R.cue, qx = W / 2, qy = H * 0.3;
      if (q) {
        const k = clamp(q.life / q.D, 0, 1), rr0 = 40 + k * 120;
        c.fillStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.arc(qx, qy, 40, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#1b1220"; c.lineWidth = 4; c.stroke();
        c.strokeStyle = Math.abs(q.life) < 0.1 ? "#ffd34d" : "#ff4f9a"; c.lineWidth = 5; c.beginPath(); c.arc(qx, qy, rr0, 0, Math.PI * 2); c.stroke();
        c.font = "44px serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(POSES[q.kind].ic, qx, qy + 2); c.textBaseline = "alphabetic";
        c.fillStyle = "#fff"; c.font = "800 15px 'DM Sans', sans-serif"; c.fillText(POSES[q.kind].name.toUpperCase(), qx, qy + 62);
      }
      if (R.judge) { c.globalAlpha = Math.min(1, R.judge.t * 2.5); c.fillStyle = R.judge.color; c.font = "900 36px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.fillText(R.judge.label, W / 2, H * 0.3 - 110); c.globalAlpha = 1; }
      // fame meter
      const fw = Math.min(260, W * 0.5), fx = W / 2 - fw / 2, fy = (this.w < 700 ? 74 : 20) + 58;
      c.fillStyle = "rgba(27,18,32,.85)"; rr(c, fx - 4, fy - 4, fw + 8, 18, 9); c.fill();
      const fg = c.createLinearGradient(fx, 0, fx + fw, 0); fg.addColorStop(0, "#ff8cc0"); fg.addColorStop(1, "#ffd34d");
      c.fillStyle = fg; rr(c, fx, fy, Math.max(10, fw * R.fame), 10, 5); c.fill();
      this.drawPadRow(c, POSES.map((p, i) => ({ ...p, c: LANE_COLORS[i] })), R.lit);
      this.hudPill(c, `👠 ${Math.min(R.n, R.total)}/${R.total}   ·   ✨ ${R.score}   ·   combo ${R.combo}`);
      if (R.ready > 0) this.readyOverlay(c, Math.ceil(R.ready), ["Strike the pose shown in the circle", "exactly when the pink ring closes on it!"]);
    }

    // ---- Exclusive: Crystal Cave (gem grab) ----
    startCave() {
      this.stopAmbient(); this.startAmbient("sky");
      this.cav = { time: 35, ready: 1.8, score: 0, combo: 0, gems: 0, bats: 0, spawn: 0.3, holes: Array.from({ length: 9 }, () => ({ it: null })) };
      this.setMode("cave");
    }
    caveLayout() {
      const top = this.w < 700 ? 140 : 90, size = Math.min((this.w - 24) / 3, (this.h - top - 30) / 3, 170);
      const x0 = (this.w - size * 3) / 2, y0 = top + Math.max(0, (this.h - top - 30 - size * 3) / 2);
      return { size, x0, y0 };
    }
    caveTap(x, y) {
      const S = this.cav; if (!S || S.ready > 0 || S.time <= 0) return;
      const L = this.caveLayout(), col = Math.floor((x - L.x0) / L.size), row = Math.floor((y - L.y0) / L.size);
      if (col < 0 || col > 2 || row < 0 || row > 2) return;
      const h = S.holes[row * 3 + col], it = h.it;
      if (!it || it.hit) return;
      it.hit = true; it.outT = 0;
      const cx = L.x0 + (col + 0.5) * L.size, cy = L.y0 + (row + 0.5) * L.size;
      if (it.kind === "bat") {
        S.score = Math.max(0, S.score - 3); S.combo = 0; S.bats++;
        this.snd.sfx("hurt"); this.floatText(cx, cy - 30, "−3", "#fff"); this.burst(cx, cy, ["#1b1220", "#5e4b7a"], 12, true);
        return;
      }
      const mult = Math.min(3, 1 + Math.floor(S.combo / 5) * 0.5), base = { gem: 1, rainbow: 3, crown: 5 }[it.kind];
      const pts = Math.round(base * mult);
      S.score += pts; S.combo++; S.gems++;
      this.snd.sfx(it.kind === "gem" ? "coin" : "gold");
      this.floatText(cx, cy - 30, `+${pts}${mult > 1 ? ` ×${mult}` : ""}`, it.kind === "crown" ? "#ffd34d" : "#7fe3ff");
      this.burst(cx, cy, it.kind === "rainbow" ? ["#ff8cc0", "#ffd59e", "#b8f0d8", "#a8dcff", "#cdb6ff"] : it.kind === "crown" ? ["#ffd34d", "#fff"] : ["#7fe3ff", "#fff", "#cdb6ff"], 14, true);
    }
    updateCave(dt) {
      const S = this.cav;
      if (S.ready > 0) { this.countdown(S, dt); return; }
      S.time -= dt;
      const prog = clamp(1 - S.time / 35, 0, 1);
      if ((S.spawn -= dt) <= 0) {
        S.spawn = 0.62 - prog * 0.3;
        const free = S.holes.filter((h) => !h.it);
        if (free.length) {
          const r = Math.random();
          pick(free).it = { kind: r < 0.22 ? "bat" : r < 0.26 ? "crown" : r < 0.38 ? "rainbow" : "gem", t: 0, life: 1.25 - prog * 0.5, hit: false, outT: 0 };
        }
      }
      for (const h of S.holes) {
        const it = h.it; if (!it) continue;
        it.t += dt;
        if (it.hit) { if ((it.outT += dt) > 0.25) h.it = null; }
        else if (it.t > it.life) { if (it.kind !== "bat") S.combo = 0; h.it = null; }
      }
      if (S.time <= 0) this.finishCave();
    }
    finishCave() {
      const S = this.cav, s = S.score;
      const stars = s >= 45 ? 3 : s >= 30 ? 2 : s >= 15 ? 1 : 0;
      const isBest = !this.save.best.cave || s > this.save.best.cave;
      if (isBest && s > 0) this.save.best.cave = s;
      this.addStars(stars); this.snd.sfx(stars ? "win" : "lose");
      this.stopAmbient();
      this.showResult({
        eyebrow: "EXCLUSIVE · CRYSTAL CAVE", title: stars >= 3 ? "A treasure fit for a queen!" : stars ? "Sparkling haul!" : "The bats were sneaky…", stars, reward: this.grant("cave", stars),
        text: `You collected ${S.gems} treasures for ${s} points${S.bats ? ` (${S.bats}× bitten by a shadow bat)` : ""}.${isBest && s > 0 ? " New record!" : this.save.best.cave ? ` Record: ${this.save.best.cave}.` : ""}`,
        primary: [`Dig again (🪙${EXCLUSIVE.cave.price})`, () => this.replayVip("cave")],
        secondary: ["Back to the VIP District", () => { this.cav = null; this.backTo(CAVE.spot); }],
      });
    }
    drawCave(c) {
      const S = this.cav, W = this.w, H = this.h, t = this.t, L = this.caveLayout();
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#120a24"); g.addColorStop(1, "#3a1d5c");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      // glowing crystals from ceiling and floor
      c.save(); c.globalCompositeOperation = "lighter";
      const cols = ["#7fe3ff", "#ff8cc0", "#cdb6ff", "#b8f0d8"];
      for (let i = 0; i < 18; i++) {
        const x = hash(i * 1.7) * W, hgt = 50 + hash(i * 3.3) * 110, w = 16 + hash(i * 5.1) * 22, top = i % 2 === 0, col = cols[i % 4];
        const pulse = 0.25 + 0.2 * Math.sin(t * 2 + i);
        c.fillStyle = col; c.globalAlpha = pulse;
        c.beginPath();
        if (top) { c.moveTo(x - w / 2, 0); c.lineTo(x + w / 2, 0); c.lineTo(x, hgt); }
        else { c.moveTo(x - w / 2, H); c.lineTo(x + w / 2, H); c.lineTo(x, H - hgt); }
        c.closePath(); c.fill();
      }
      c.globalAlpha = 1; c.restore();
      for (let i = 0; i < 30; i++) { c.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i)); c.fillStyle = "#fff"; star(c, hash(i * 9) * W, hash(i * 4.4) * H, 3, 1.2, 4, 0); c.fill(); }
      c.globalAlpha = 1;
      // holes + treasures
      const icons = { gem: "💎", rainbow: "🌈", crown: "👑", bat: "🦇" };
      S.holes.forEach((h, i) => {
        const cx = L.x0 + ((i % 3) + 0.5) * L.size, cy = L.y0 + (Math.floor(i / 3) + 0.62) * L.size, rw = L.size * 0.38, rh = rw * 0.42;
        c.fillStyle = "#cdb6ff"; c.beginPath(); c.ellipse(cx, cy + 4, rw + 8, rh + 6, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#0b0614"; c.beginPath(); c.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2); c.fill();
        const it = h.it;
        if (it) {
          const up = it.hit ? 1 - it.outT * 4 : Math.min(1, it.t * 6) * (it.t > it.life - 0.15 ? Math.max(0, (it.life - it.t) / 0.15) : 1);
          c.save(); c.beginPath(); c.rect(cx - rw - 10, cy - L.size, rw * 2 + 20, L.size); c.ellipse(cx, cy, rw, rh, 0, 0, Math.PI); c.clip();
          if (it.kind !== "bat") { c.shadowColor = it.kind === "crown" ? "#ffd34d" : "#7fe3ff"; c.shadowBlur = 24; }
          c.font = `${Math.round(L.size * 0.4)}px serif`; c.textAlign = "center"; c.textBaseline = "middle";
          c.globalAlpha = it.hit ? Math.max(0, 1 - it.outT * 4) : 1;
          c.fillText(icons[it.kind], cx, cy - L.size * 0.22 * up + (1 - up) * L.size * 0.3);
          c.restore(); c.textBaseline = "alphabetic";
        }
      });
      const mult = Math.min(3, 1 + Math.floor(S.combo / 5) * 0.5);
      this.hudPill(c, `💠 ${S.score}   ·   ⏱ ${Math.max(0, Math.ceil(S.time))} s   ·   combo ${S.combo}${mult > 1 ? ` ×${mult}` : ""}`, undefined, S.time < 8 && S.ready <= 0 ? "#ff6f8e" : undefined);
      if (S.ready > 0) this.readyOverlay(c, Math.ceil(S.ready), ["Tap the gems that pop up! 🌈 = +3 · 👑 = +5", "Don't touch the shadow bats 🦇 (−3)"]);
    }

    // ---- Exclusive: Spookpoppenhuis ----
    startHaunt() {
      this.stopAmbient(); this.startAmbient("spooky");
      const spots = [...HBOX_SPOTS].sort(() => Math.random() - 0.5).slice(0, 7);
      this.hnt = {
        p: { x: 700, y: 930, walk: 0, moving: false },
        boxes: spots.map(([x, y], i) => ({ x, y, found: false, ph: i })),
        ghosts: [[300, 420], [1150, 700], [820, 250]].map(([x, y], i) => ({ x, y, ph: i * 2.1, cd: 0, trail: [] })),
        time: 75, hurt: 0, flash: 0, nextFlash: rand(3, 6), found: 0, flick: 1, intro: 3,
      };
      this.joy = null;
      this.setMode("haunt");
    }
    hauntSolids() {
      return (this._hauntSolids ||= { rects: HFURN, circles: [], bounds: { x0: 30, y0: 130, x1: HROOM.w - 30, y1: HROOM.h - 30 } });
    }
    updateHaunt(dt) {
      const H = this.hnt, p = H.p;
      H.intro = Math.max(0, H.intro - dt);
      H.time -= dt; H.hurt = Math.max(0, H.hurt - dt); H.flash = Math.max(0, H.flash - dt * 2.2);
      H.nextFlash -= dt;
      if (H.nextFlash <= 0) { H.flash = 1; H.nextFlash = rand(6, 11); this.snd.sfx("thunder"); }
      H.flick = Math.random() < 0.05 ? rand(0.55, 0.85) : Math.min(1, H.flick + dt * 3);
      const { mx, my, len } = this.readMove();
      p.moving = len > 0.05;
      if (p.moving) { p.x += mx * 240 * dt; p.y += my * 240 * dt; p.walk += dt * 12 * len; this.collideWith(p, 18, this.hauntSolids()); }
      for (const b of H.boxes) {
        if (!b.found && Math.hypot(b.x - p.x, b.y - p.y) < 46) {
          b.found = true; H.found++; this.snd.sfx("chime");
          this.burst(b.x, b.y - 20, ["#ffd34d", "#fff", "#cdb6ff"], 18);
          this.say(H.found < 7 ? `Music box found! ${7 - H.found} left.` : "All music boxes found!", 1.8);
        }
      }
      const angry = 1 + (75 - H.time) / 60;
      for (const g of H.ghosts) {
        g.ph += dt;
        const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy);
        if (d < 440) { const sp = 62 * angry; g.x += (dx / d) * sp * dt + Math.sin(g.ph * 2) * 30 * dt; g.y += (dy / d) * sp * dt + Math.cos(g.ph * 1.7) * 30 * dt; }
        else { g.x += Math.sin(g.ph * 0.7) * 60 * dt; g.y += Math.cos(g.ph * 0.5) * 50 * dt; }
        g.x = clamp(g.x, 40, HROOM.w - 40); g.y = clamp(g.y, 150, HROOM.h - 30);
        g.trail.push({ x: g.x, y: g.y }); if (g.trail.length > 10) g.trail.shift();
        g.cd -= dt;
        if (d < 200 && g.cd <= 0) { g.cd = rand(3, 5); this.snd.sfx("ghost"); }
        if (d < 38 && H.hurt <= 0) {
          H.hurt = 1.4; H.time -= 6; this.snd.sfx("hurt");
          this.say("Boo! A ghost doll! −6 seconds", 1.6);
          const far = [[60, 160], [HROOM.w - 60, 160], [60, HROOM.h - 60], [HROOM.w - 60, HROOM.h - 60]].sort((a, b) => Math.hypot(b[0] - p.x, b[1] - p.y) - Math.hypot(a[0] - p.x, a[1] - p.y))[0];
          g.x = far[0]; g.y = far[1]; g.trail = [];
        }
      }
      if (this.toast) { this.toast.time -= 0; }
      if (H.found >= 7) this.finishHaunt(true);
      else if (H.time <= 0) this.finishHaunt(false);
    }
    finishHaunt(win) {
      const H = this.hnt, left = Math.max(0, H.time);
      const stars = win ? (left >= 35 ? 3 : left >= 18 ? 2 : 1) : 0;
      if (win) { const prev = this.save.best.haunt; if (!prev || Math.round(left) > prev) this.save.best.haunt = Math.round(left); }
      this.addStars(stars); this.snd.sfx(win ? "win" : "lose");
      this.stopAmbient();
      this.showResult({
        eyebrow: "EXCLUSIVE · HAUNTED DOLLHOUSE", title: win ? "You escaped!" : "The ghost dolls were faster…", stars, reward: this.grant("haunt", stars),
        text: win ? `You found all 7 music boxes with ${left.toFixed(1)} seconds to spare.` : `You found ${H.found} of the 7 music boxes.`,
        primary: [`Play again (🪙${EXCLUSIVE.haunt.price})`, () => this.replayVip("haunt")],
        secondary: ["Back to the VIP District", () => { this.hnt = null; this.backTo(HAUNT.spot); }],
      });
    }
    drawHauntFurniture(c, f) {
      const { x, y, w, h, kind } = f;
      c.fillStyle = "rgba(0,0,0,.4)"; c.fillRect(x + 8, y + h - 4, w, 12);
      if (kind === "wall") return;
      if (kind === "bed") {
        c.fillStyle = "#3b2530"; c.fillRect(x, y - 40, w, h + 40);
        c.fillStyle = "#5a3a6a"; c.fillRect(x + 8, y + 10, w - 16, h - 18);
        c.fillStyle = "#e9dcef"; rr(c, x + 14, y - 30, w * 0.38, 30, 10); c.fill(); rr(c, x + w * 0.52, y - 30, w * 0.38, 30, 10); c.fill();
        c.fillStyle = "#2a1a22"; c.fillRect(x - 6, y - 60, 12, h + 60); c.fillRect(x + w - 6, y - 60, 12, h + 60);
      } else if (kind === "ward") {
        c.fillStyle = "#2e1d26"; c.fillRect(x, y - 140, w, h + 140);
        c.strokeStyle = "#1a0f15"; c.lineWidth = 3; c.strokeRect(x + 8, y - 130, w / 2 - 12, h + 120); c.strokeRect(x + w / 2 + 4, y - 130, w / 2 - 12, h + 120);
        c.fillStyle = "#c9a227"; c.beginPath(); c.arc(x + w / 2 - 8, y - 60, 3, 0, Math.PI * 2); c.arc(x + w / 2 + 8, y - 60, 3, 0, Math.PI * 2); c.fill();
      } else if (kind === "table") {
        c.fillStyle = "#3b2530"; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2.4, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#6b2737"; c.beginPath(); c.ellipse(x + w / 2, y + h / 2 - 4, w / 2.3, h / 2.8, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#efe6d8"; c.fillRect(x + w / 2 - 5, y + h / 2 - 40, 10, 34);
        const fl = Math.sin(this.t * 13) * 1.5;
        c.fillStyle = "#ffb347"; c.beginPath(); c.ellipse(x + w / 2 + fl * 0.3, y + h / 2 - 46, 4, 8 + fl, 0, 0, Math.PI * 2); c.fill();
      } else if (kind === "sofa") {
        c.fillStyle = "#4a2440"; rr(c, x, y - 30, w, h + 30, 14); c.fill();
        c.fillStyle = "#5e2f52"; rr(c, x + 14, y, w - 28, h - 14, 10); c.fill();
      } else if (kind === "piano") {
        c.fillStyle = "#16090f"; c.fillRect(x, y - 70, w, h + 70);
        c.fillStyle = "#efe6d8"; c.fillRect(x + 10, y - 6, w - 20, 16);
        c.fillStyle = "#16090f"; for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) c.fillRect(x + 16 + i * ((w - 30) / 14), y - 6, 7, 9);
      } else if (kind === "box") {
        c.fillStyle = "#5b3a26"; c.fillRect(x, y - 30, w, h + 30);
        c.fillStyle = "#7a5034"; c.fillRect(x, y - 40, w, 16);
        c.fillStyle = "#c9a227"; c.fillRect(x + w / 2 - 6, y - 30, 12, 14);
      }
    }
    drawGhost(c, g) {
      const bob = Math.sin(g.ph * 3) * 6;
      g.trail.forEach((t, i) => { c.globalAlpha = (i / g.trail.length) * 0.15; c.fillStyle = "#e8e2ff"; c.beginPath(); c.arc(t.x, t.y - 40, 20, 0, Math.PI * 2); c.fill(); });
      c.globalAlpha = 0.78;
      c.save(); c.translate(g.x, g.y - 30 + bob);
      c.fillStyle = "#f1edff";
      c.beginPath(); c.arc(0, -16, 22, Math.PI, 0); c.lineTo(22, 22);
      for (let i = 0; i <= 6; i++) c.lineTo(22 - (i * 44) / 6, 22 + (i % 2 ? 8 : 0) + Math.sin(g.ph * 6 + i) * 2);
      c.closePath(); c.fill();
      c.fillStyle = "#3b2a33"; c.beginPath(); c.arc(0, -22, 23, Math.PI, Math.PI * 2); c.fill();
      c.fillStyle = "#1b1220"; c.beginPath(); c.ellipse(-8, -12, 5, 7, 0, 0, Math.PI * 2); c.ellipse(8, -12, 5, 7, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(0, 4, 4, 6, 0, 0, Math.PI * 2); c.fill();
      c.restore(); c.globalAlpha = 1;
    }
    drawHaunt(c) {
      const H = this.hnt, p = H.p, W = this.w, Hh = this.h;
      const cam = this.camera(HROOM.w, HROOM.h, p), z = cam.z;
      c.fillStyle = "#07040b"; c.fillRect(0, 0, W, Hh);
      c.save();
      if (H.hurt > 1) c.translate(rand(-8, 8), rand(-8, 8));
      c.scale(z, z); c.translate(-cam.cx, -cam.cy);
      // floor planks
      for (let y = 120; y < HROOM.h; y += 40) {
        c.fillStyle = (y / 40) % 2 ? "#2d1f27" : "#281b22"; c.fillRect(0, y, HROOM.w, 40);
        c.fillStyle = "rgba(0,0,0,.35)"; for (let x = ((y / 40) % 3) * 70; x < HROOM.w; x += 210) c.fillRect(x, y, 3, 40);
      }
      c.fillStyle = "#3d1a2c"; rr(c, 420, 360, 560, 320, 30); c.fill();
      c.strokeStyle = "#5a2a40"; c.lineWidth = 6; rr(c, 440, 380, 520, 280, 24); c.stroke();
      // back wall with damask wallpaper, windows and portraits whose eyes follow Jae
      c.fillStyle = "#24132a"; c.fillRect(0, 0, HROOM.w, 130);
      c.fillStyle = "rgba(120,70,140,.18)"; for (let x = 20; x < HROOM.w; x += 50) for (let y = 16; y < 120; y += 40) { c.beginPath(); c.ellipse(x + ((y / 40) % 2) * 25, y, 7, 11, 0, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = "#14080f"; c.fillRect(0, 118, HROOM.w, 14);
      for (const wx of [380, 1060]) {
        c.fillStyle = "#1a0f15"; c.fillRect(wx - 6, 14, 92, 96);
        const mg = c.createLinearGradient(0, 20, 0, 104); mg.addColorStop(0, "#2c3a6b"); mg.addColorStop(1, "#141a33");
        c.fillStyle = H.flash > 0.2 ? "#e8f0ff" : mg; c.fillRect(wx, 20, 80, 84);
        c.fillStyle = "#f4f1d0"; c.beginPath(); c.arc(wx + 58, 40, 9, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#1a0f15"; c.fillRect(wx + 38, 20, 4, 84); c.fillRect(wx, 60, 80, 4);
      }
      for (const px of [180, 740, 1260]) {
        c.fillStyle = "#c9a227"; c.fillRect(px - 34, 18, 68, 86);
        c.fillStyle = "#3a2a33"; c.fillRect(px - 27, 25, 54, 72);
        c.fillStyle = "#e9d6cf"; c.beginPath(); c.arc(px, 58, 16, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#1b1220"; c.beginPath(); c.arc(px, 50, 17, Math.PI, 0); c.fill();
        const a = Math.atan2(p.y - 58, p.x - px);
        for (const ex of [-6, 6]) { c.fillStyle = "#fff"; c.beginPath(); c.arc(px + ex, 58, 4, 0, Math.PI * 2); c.fill(); c.fillStyle = "#c0143c"; c.beginPath(); c.arc(px + ex + Math.cos(a) * 1.8, 58 + Math.sin(a) * 1.8, 2, 0, Math.PI * 2); c.fill(); }
      }
      // cobwebs
      c.strokeStyle = "rgba(220,220,240,.25)"; c.lineWidth = 1;
      for (const [wx, sx] of [[0, 1], [HROOM.w, -1]]) { for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(wx, 132); c.lineTo(wx + sx * (40 + i * 22), 132 + (5 - i) * 18); c.stroke(); } for (let r = 20; r < 120; r += 22) { c.beginPath(); c.arc(wx, 132, r, sx > 0 ? 0 : Math.PI / 2, sx > 0 ? Math.PI / 2 : Math.PI); c.stroke(); } }
      const items = [];
      for (const f of HFURN) items.push({ y: f.y + f.h, d: () => this.drawHauntFurniture(c, f) });
      for (const b of H.boxes) if (!b.found) items.push({ y: b.y, d: () => {
        c.fillStyle = "#ff8cc0"; rr(c, b.x - 16, b.y - 26, 32, 24, 5); c.fill();
        c.fillStyle = "#ffd34d"; c.fillRect(b.x - 16, b.y - 30, 32, 6); c.fillRect(b.x + 14, b.y - 18, 8, 3);
        c.fillStyle = "#fff"; heart(c, b.x, b.y - 12, 6); c.fill();
      } });
      for (const g of H.ghosts) items.push({ y: g.y, d: () => this.drawGhost(c, g) });
      items.push({ y: p.y, d: () => { c.globalAlpha = H.hurt > 0 && Math.floor(H.hurt * 12) % 2 ? 0.45 : 1; drawJae(c, p.x, p.y, 0.62, p.moving ? p.walk : 0, p.moving ? Math.sin(p.walk) * 2 : 0, this.look()); c.globalAlpha = 1; } });
      items.sort((a, b) => a.y - b.y).forEach((i) => i.d());
      for (const q of this.particles) if (!q.screen) { c.globalAlpha = clamp(q.life * 2, 0, 1); this.drawParticle(c, q); }
      c.globalAlpha = 1;
      c.restore();
      // darkness with a flickering flashlight around Jae
      const S = (wx, wy) => [(wx - cam.cx) * z, (wy - cam.cy) * z];
      const [sx, sy] = S(p.x, p.y - 40);
      const R = 230 * z * H.flick;
      const dg = c.createRadialGradient(sx, sy, R * 0.15, sx, sy, R);
      dg.addColorStop(0, "rgba(6,3,12,0)"); dg.addColorStop(0.65, "rgba(6,3,12,.62)"); dg.addColorStop(1, "rgba(6,3,12,.975)");
      c.globalAlpha = 1 - H.flash * 0.85;
      c.fillStyle = dg; c.fillRect(0, 0, W, Hh);
      c.globalAlpha = 1;
      c.save(); c.globalCompositeOperation = "lighter";
      const lg = c.createRadialGradient(sx, sy, 0, sx, sy, R * 0.8);
      lg.addColorStop(0, "rgba(255,220,150,.16)"); lg.addColorStop(1, "rgba(255,220,150,0)");
      c.fillStyle = lg; c.fillRect(0, 0, W, Hh);
      // candle glow on the table
      const tb = HFURN.find((f) => f.kind === "table"), [tx, ty] = S(tb.x + tb.w / 2, tb.y + tb.h / 2 - 46);
      const cg = c.createRadialGradient(tx, ty, 0, tx, ty, 120 * z * (0.9 + Math.sin(this.t * 11) * 0.08));
      cg.addColorStop(0, "rgba(255,170,80,.45)"); cg.addColorStop(1, "rgba(255,170,80,0)");
      c.fillStyle = cg; c.fillRect(0, 0, W, Hh);
      // faint twinkle hints for the music boxes
      for (const b of H.boxes) if (!b.found) {
        const [bx, by] = S(b.x, b.y - 16), tw = 0.35 + Math.sin(this.t * 4 + b.ph) * 0.3;
        const bg = c.createRadialGradient(bx, by, 0, bx, by, 26 * z);
        bg.addColorStop(0, `rgba(255,210,120,${tw})`); bg.addColorStop(1, "rgba(255,210,120,0)");
        c.fillStyle = bg; c.fillRect(bx - 30 * z, by - 30 * z, 60 * z, 60 * z);
      }
      c.restore();
      // glowing ghost eyes in the dark
      for (const g of H.ghosts) {
        const [gx, gy] = S(g.x, g.y - 42 + Math.sin(g.ph * 3) * 6);
        c.save(); c.shadowColor = "#ff2a5f"; c.shadowBlur = 14; c.fillStyle = "#ff5c86";
        c.beginPath(); c.arc(gx - 8 * z, gy, 3.2 * z, 0, Math.PI * 2); c.arc(gx + 8 * z, gy, 3.2 * z, 0, Math.PI * 2); c.fill(); c.restore();
      }
      if (H.flash > 0) {
        c.fillStyle = `rgba(230,240,255,${H.flash * 0.55})`; c.fillRect(0, 0, W, Hh);
        if (H.flash > 0.7) {
          c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath();
          let bx = W * (0.2 + hash(Math.floor(this.t)) * 0.6), by = 0; c.moveTo(bx, by);
          while (by < Hh * 0.5) { bx += rand(-30, 30); by += rand(20, 50); c.lineTo(bx, by); }
          c.stroke();
        }
      }
      if (H.hurt > 0) {
        const vg = c.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * 0.3, W / 2, Hh / 2, Math.max(W, Hh) * 0.7);
        vg.addColorStop(0, "rgba(180,0,40,0)"); vg.addColorStop(1, `rgba(180,0,40,${H.hurt * 0.4})`);
        c.fillStyle = vg; c.fillRect(0, 0, W, Hh);
      }
      this.hudPill(c, `🎵 ${H.found}/7   ⏱ ${Math.max(0, Math.ceil(H.time))} s`, this.w < 700 ? 74 : 20, H.time < 15 ? "rgba(160,20,60,.9)" : "rgba(27,18,32,.88)");
      if (H.intro > 0) {
        c.globalAlpha = Math.min(1, H.intro);
        c.fillStyle = "rgba(27,18,32,.85)"; rr(c, W / 2 - 200, Hh - 96, 400, 64, 16); c.fill();
        c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "700 15px 'DM Sans', sans-serif";
        c.fillText("Find 7 glowing music boxes in the dark.", W / 2, Hh - 70, 380);
        c.fillText("Stay away from the ghost dolls with red eyes!", W / 2, Hh - 48, 380);
        c.globalAlpha = 1;
      }
      if (this.toast) this.drawToast(c, this.toast.text);
      if (this.joy) this.drawJoy(c);
    }
    drawJoy(c) {
      c.globalAlpha = 0.5; c.fillStyle = "#fff"; c.beginPath(); c.arc(this.joy.x, this.joy.y, 52, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 0.9; c.fillStyle = "#ff8cc0";
      const d = Math.hypot(this.joy.dx, this.joy.dy), k = d > 52 ? 52 / d : 1;
      c.beginPath(); c.arc(this.joy.x + this.joy.dx * k, this.joy.y + this.joy.dy * k, 24, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 1;
    }

    // ---- Exclusive: Droomballonvlucht ----
    startFly() {
      this.stopAmbient(); this.startAmbient("sky");
      this.flyPtr = null;
      this.fly = { y: this.h * 0.45, vy: 0, time: 50, score: 0, lives: 3, hurt: 0, items: [], clouds: [], spawn: 0.5, cspawn: 1.6, dist: 0, speed: 200, ready: 1.8, shoot: [], flame: 0, gems: 0 };
      this.setMode("fly");
    }
    updateFly(dt) {
      const F = this.fly;
      const hold = this.keys.has(" ") || this.keys.has("w") || this.keys.has("arrowup") || this.flyPtr != null;
      F.flame = hold ? Math.min(1, F.flame + dt * 8) : Math.max(0, F.flame - dt * 5);
      if (Math.random() < dt * 0.5) F.shoot.push({ x: rand(this.w * 0.3, this.w * 1.1), y: rand(0, this.h * 0.35), life: 1 });
      F.shoot = F.shoot.filter((s) => (s.life -= dt * 1.4) > 0);
      if (F.ready > 0) { this.countdown(F, dt); return; }
      F.time -= dt; F.hurt = Math.max(0, F.hurt - dt);
      F.speed = 200 + (50 - F.time) * 3;
      F.dist += F.speed * dt;
      F.vy = clamp(F.vy + (hold ? -640 : 380) * dt, -300, 280);
      F.y += F.vy * dt;
      const top = 110, bottom = this.h - 80;
      if (F.y < top) { F.y = top; F.vy = 0; }
      if (F.y > bottom) { F.y = bottom; F.vy = Math.min(0, F.vy); }
      F.spawn -= dt;
      if (F.spawn <= 0) {
        F.spawn = rand(0.35, 0.7);
        const gem = Math.random() < 0.12, y0 = rand(top, bottom - 20);
        const n = gem ? 1 : 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) F.items.push({ x: this.w + 30 + i * 46, y: y0 + Math.sin(i) * 20, kind: gem ? "gem" : "star", rot: rand(0, 6) });
      }
      F.cspawn -= dt;
      if (F.cspawn <= 0) { F.cspawn = rand(1.4, 2.4) - (50 - F.time) * 0.012; F.clouds.push({ x: this.w + 120, y: rand(top + 10, bottom - 30), r: rand(46, 66), zap: 0, ph: rand(0, 6) }); }
      const bx = this.w * 0.28, by = F.y - 34;
      for (const it of F.items) {
        it.x -= F.speed * dt; it.rot += dt * 2;
        if (!it.dead && Math.hypot(it.x - bx, it.y - by) < 50) {
          it.dead = true;
          const pts = it.kind === "gem" ? 5 : 1; F.score += pts; if (it.kind === "gem") F.gems++;
          this.snd.sfx(it.kind === "gem" ? "gold" : "chime");
          this.floatText(it.x, it.y - 16, `+${pts}`, it.kind === "gem" ? "#7fe3ff" : "#ffd34d");
          this.burst(it.x, it.y, it.kind === "gem" ? ["#ff8cc0", "#ffd59e", "#b8f0d8", "#a8dcff", "#cdb6ff"] : ["#ffd34d", "#fff"], 12, true);
        }
      }
      for (const cl of F.clouds) {
        cl.x -= F.speed * 1.1 * dt; cl.ph += dt; cl.zap = Math.max(0, cl.zap - dt);
        if (!cl.hit && Math.hypot(cl.x - bx, cl.y - by) < cl.r + 26 && F.hurt <= 0) {
          cl.hit = true; cl.zap = 0.5; F.lives--; F.hurt = 1.5; this.snd.sfx("thunder");
          this.burst(bx, by, ["#fff", "#ffe066"], 16, true);
        }
      }
      F.items = F.items.filter((i) => !i.dead && i.x > -40);
      F.clouds = F.clouds.filter((cl) => cl.x > -160);
      if (F.time <= 0 || F.lives <= 0) this.finishFly();
    }
    finishFly() {
      const F = this.fly, s = F.score;
      const stars = s >= 40 ? 3 : s >= 25 ? 2 : s >= 10 ? 1 : 0;
      const isBest = !this.save.best.fly || s > this.save.best.fly;
      if (isBest && s > 0) this.save.best.fly = s;
      this.addStars(stars); this.snd.sfx(stars ? "win" : "lose");
      this.stopAmbient();
      this.showResult({
        eyebrow: "EXCLUSIVE · DREAM BALLOON FLIGHT", title: F.lives <= 0 ? "The storm was too strong…" : stars >= 3 ? "A starry flight!" : "Soft landing!", stars, reward: this.grant("fly", stars),
        text: `You caught ${s} points of stars (${F.gems} rainbow gems).${isBest && s > 0 ? " New record!" : this.save.best.fly ? ` Record: ${this.save.best.fly}.` : ""}`,
        primary: [`Another flight (🪙${EXCLUSIVE.fly.price})`, () => this.replayVip("fly")],
        secondary: ["Back to the VIP District", () => { this.fly = null; this.backTo(BALLOON.spot); }],
      });
    }
    drawFly(c) {
      const F = this.fly, W = this.w, H = this.h, t = this.t;
      const sky = c.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#070b26"); sky.addColorStop(0.55, "#1d1450"); sky.addColorStop(1, "#4a2a6a");
      c.fillStyle = sky; c.fillRect(0, 0, W, H);
      // twinkling stars (parallax)
      for (let i = 0; i < 110; i++) {
        const x = ((hash(i * 1.7) * W * 1.5 - F.dist * 0.03) % (W * 1.5) + W * 1.5) % (W * 1.5), y = hash(i * 3.9) * H * 0.75;
        c.globalAlpha = 0.4 + Math.sin(t * 2 + i) * 0.35; c.fillStyle = "#fff";
        c.fillRect(x, y, 1.6 + (i % 3) * 0.6, 1.6 + (i % 3) * 0.6);
      }
      c.globalAlpha = 1;
      // northern lights: gradient ribbons drawn as moving vertical strips
      c.save(); c.globalCompositeOperation = "lighter";
      const bands = [["#3dffb0", 0.22, 0], ["#7f5cff", 0.3, 2], ["#ff6fd0", 0.16, 4]];
      for (const [col, yk, off] of bands) {
        const hgt = 130;
        const g = c.createLinearGradient(0, -hgt, 0, hgt * 0.3);
        g.addColorStop(0, col + "00"); g.addColorStop(0.6, col + "3a"); g.addColorStop(1, col + "00");
        c.fillStyle = g;
        for (let x = 0; x < W; x += 10) {
          const y = H * yk + Math.sin(x * 0.004 + t * 0.6 + off) * 46 + Math.sin(x * 0.013 + t * 1.3 + off) * 16;
          const sc = 0.7 + Math.sin(x * 0.009 + t * 0.9 + off) * 0.35;
          c.setTransform(this.dpr, 0, 0, this.dpr * sc, x * this.dpr, y * this.dpr);
          c.fillRect(0, -hgt, 11, hgt * 1.3);
        }
      }
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.restore();
      // moon
      const mg = c.createRadialGradient(W * 0.82, H * 0.16, 10, W * 0.82, H * 0.16, 110);
      mg.addColorStop(0, "rgba(255,248,220,.5)"); mg.addColorStop(1, "rgba(255,248,220,0)");
      c.fillStyle = mg; c.fillRect(W * 0.82 - 110, H * 0.16 - 110, 220, 220);
      c.fillStyle = "#fff6dc"; c.beginPath(); c.arc(W * 0.82, H * 0.16, 34, 0, Math.PI * 2); c.fill();
      c.fillStyle = "rgba(220,205,170,.5)"; c.beginPath(); c.arc(W * 0.82 - 10, H * 0.16 - 6, 7, 0, Math.PI * 2); c.arc(W * 0.82 + 12, H * 0.16 + 10, 5, 0, Math.PI * 2); c.fill();
      // shooting stars
      for (const s of F.shoot) {
        const x = s.x - (1 - s.life) * 300, y = s.y + (1 - s.life) * 120;
        const g = c.createLinearGradient(x, y, x + 80, y - 32); g.addColorStop(0, `rgba(255,255,255,${s.life})`); g.addColorStop(1, "rgba(255,255,255,0)");
        c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 80, y - 32); c.stroke();
      }
      // hills with Poppenstad lights (parallax)
      const hills = [["#2a1d4d", 0.12, H * 0.78, 40], ["#170f30", 0.3, H * 0.88, 30]];
      hills.forEach(([col, par, base, amp], li) => {
        c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
        for (let x = 0; x <= W; x += 12) c.lineTo(x, base + Math.sin((x + F.dist * par) * 0.006 + li) * amp + Math.sin((x + F.dist * par) * 0.017) * amp * 0.3);
        c.lineTo(W, H); c.fill();
        if (li === 1) for (let i = 0; i < 14; i++) {
          const x = ((i * 137 - F.dist * par) % (W + 100) + W + 100) % (W + 100);
          c.fillStyle = `rgba(255,214,120,${0.6 + Math.sin(t * 3 + i) * 0.3})`; c.fillRect(x, base + 14 + (i % 3) * 6, 3, 3);
        }
      });
      // storm clouds
      for (const cl of F.clouds) {
        const flick = cl.zap > 0 || Math.sin(cl.ph * 7) > 0.97;
        c.fillStyle = flick ? "#8a86a8" : "#3a3552";
        c.beginPath(); c.arc(cl.x, cl.y, cl.r * 0.7, 0, Math.PI * 2); c.arc(cl.x - cl.r * 0.6, cl.y + 8, cl.r * 0.5, 0, Math.PI * 2); c.arc(cl.x + cl.r * 0.6, cl.y + 6, cl.r * 0.55, 0, Math.PI * 2); c.arc(cl.x + 6, cl.y - cl.r * 0.4, cl.r * 0.55, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#26223a"; c.fillRect(cl.x - cl.r, cl.y + 8, cl.r * 2, cl.r * 0.35);
        if (flick) {
          c.strokeStyle = "#ffe066"; c.lineWidth = 3; c.beginPath();
          let x = cl.x, y = cl.y + cl.r * 0.3; c.moveTo(x, y);
          for (let i = 0; i < 4; i++) { x += rand(-14, 14); y += 16; c.lineTo(x, y); }
          c.stroke();
        }
      }
      // collectibles
      for (const it of F.items) {
        c.save(); c.translate(it.x, it.y);
        if (it.kind === "gem") {
          c.rotate(Math.sin(it.rot) * 0.3);
          c.fillStyle = `hsl(${(t * 200) % 360} 90% 70%)`; c.shadowColor = c.fillStyle; c.shadowBlur = 18;
          c.beginPath(); c.moveTo(0, -18); c.lineTo(14, -4); c.lineTo(0, 18); c.lineTo(-14, -4); c.closePath(); c.fill();
          c.shadowBlur = 0; c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.moveTo(0, -18); c.lineTo(6, -4); c.lineTo(-6, -4); c.closePath(); c.fill();
        } else {
          c.rotate(it.rot); c.shadowColor = "#ffe066"; c.shadowBlur = 12;
          c.fillStyle = "#ffd34d"; star(c, 0, 0, 13, 6); c.fill(); c.shadowBlur = 0;
        }
        c.restore();
      }
      // the balloon
      const bx = W * 0.28, by = F.y, sway = Math.sin(t * 1.5) * 0.05 + F.vy * -0.0003;
      c.save(); c.translate(bx, by); c.rotate(sway);
      c.globalAlpha = F.hurt > 0 && Math.floor(F.hurt * 10) % 2 ? 0.45 : 1;
      if (F.flame > 0) {
        c.save(); c.globalCompositeOperation = "lighter";
        const fg = c.createRadialGradient(0, 4, 0, 0, 4, 70);
        fg.addColorStop(0, `rgba(255,170,60,${0.5 * F.flame})`); fg.addColorStop(1, "rgba(255,120,40,0)");
        c.fillStyle = fg; c.beginPath(); c.arc(0, 4, 70, 0, Math.PI * 2); c.fill();
        c.restore();
      }
      c.strokeStyle = "#6b4a2e"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(-26, -10); c.lineTo(-14, 26); c.moveTo(26, -10); c.lineTo(14, 26); c.stroke();
      // envelope with stripes
      c.save();
      c.beginPath(); c.moveTo(-22, -6); c.bezierCurveTo(-70, -40, -60, -130, 0, -132); c.bezierCurveTo(60, -130, 70, -40, 22, -6); c.closePath();
      c.clip();
      const stripes = ["#ff8cc0", "#fff4f8", "#a8dcff", "#fff4f8", "#cdb6ff", "#fff4f8", "#ffd59e"];
      stripes.forEach((col, i) => { c.fillStyle = col; c.fillRect(-70 + i * 20, -140, 20, 140); });
      const sg = c.createLinearGradient(-60, 0, 60, 0); sg.addColorStop(0, "rgba(0,0,0,.25)"); sg.addColorStop(0.4, "rgba(255,255,255,.15)"); sg.addColorStop(1, "rgba(0,0,0,.35)");
      c.fillStyle = sg; c.fillRect(-70, -140, 140, 140);
      c.restore();
      c.strokeStyle = "#1b1220"; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(-22, -6); c.bezierCurveTo(-70, -40, -60, -130, 0, -132); c.bezierCurveTo(60, -130, 70, -40, 22, -6); c.closePath(); c.stroke();
      c.fillStyle = "#fff"; heart(c, 0, -76, 14); c.fill();
      // flame
      if (F.flame > 0) {
        const fh = 14 + F.flame * 16 + Math.sin(t * 30) * 3;
        c.fillStyle = "#ffb347"; c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(0, -fh, 6, 0); c.fill();
        c.fillStyle = "#fff3a0"; c.beginPath(); c.moveTo(-3, 0); c.quadraticCurveTo(0, -fh * 0.6, 3, 0); c.fill();
      }
      c.fillStyle = "#555"; c.fillRect(-7, -2, 14, 6);
      // Jae in the basket
      drawJae(c, 0, 52, 0.36, 0, 0, this.look());
      c.fillStyle = "#a8743f"; rr(c, -18, 24, 36, 26, 5); c.fill();
      c.strokeStyle = "#7a5230"; c.lineWidth = 1.5; for (let i = -14; i <= 14; i += 7) { c.beginPath(); c.moveTo(i, 26); c.lineTo(i, 48); c.stroke(); }
      c.fillStyle = "#7a5230"; c.fillRect(-19, 23, 38, 4);
      c.restore();
      c.globalAlpha = 1;
      this.hudPill(c, `⭐ ${F.score}   ⏱ ${Math.max(0, Math.ceil(F.time))}   ${"♥".repeat(Math.max(0, F.lives))}${"♡".repeat(3 - Math.max(0, F.lives))}`);
      if (F.ready > 0) this.readyOverlay(c, Math.ceil(F.ready) > 1 ? "Ready?" : "Lift off!", [
        this.touch ? "Hold your finger on the screen to rise, let go to sink" : "Hold space (or ↑ / W / the mouse) to rise",
        "Star +1 · Rainbow gem +5 · Dodge the storm clouds!",
      ]);
    }

    // ---- drawing ----
    draw() {
      const c = this.c;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const view = this.mode === "paused" ? this.prevMode : this.mode === "result" ? this.resultFrom : this.mode;
      if (view === "karaoke" && this.k) this.drawKaraoke(c);
      else if (view === "balloons" && this.bal) this.drawBalloons(c);
      else if (view === "memory" && this.mem) this.drawMemory(c);
      else if (view === "catch" && this.cat) this.drawCatch(c);
      else if (view === "stack" && this.stk) this.drawStack(c);
      else if (view === "haunt" && this.hnt) this.drawHaunt(c);
      else if (view === "fly" && this.fly) this.drawFly(c);
      else if (view === "wish" && this.wsh) this.drawWish(c);
      else if (view === "cupcake" && this.cup) this.drawCupcake(c);
      else if (view === "pony" && this.pny) this.drawPony(c);
      else if (view === "runway" && this.rwy) this.drawRunway(c);
      else if (view === "cave" && this.cav) this.drawCave(c);
      else this.drawWorld(c);
      // screen particles
      for (const p of this.particles) {
        if (!p.screen) continue;
        c.globalAlpha = clamp(p.life * 2, 0, 1);
        if (p.text) { c.fillStyle = p.c; c.font = "800 26px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.fillText(p.text, p.x, p.y); }
        else this.drawParticle(c, p);
      }
      c.globalAlpha = 1;
      if (this.fade > 0) { c.fillStyle = `rgba(27,18,32,${this.fade})`; c.fillRect(0, 0, this.w, this.h); }
    }

    drawParticle(c, p) {
      c.fillStyle = p.c;
      switch (p.shape) {
        case "rect":
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot || 0); c.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); c.restore(); break;
        case "heart": heart(c, p.x, p.y, p.size); c.fill(); break;
        case "star": star(c, p.x, p.y, p.size, p.size * 0.42, 5, p.rot || 0); c.fill(); break;
        case "bubble":
          c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 1.5;
          c.fillStyle = "rgba(190,230,255,.25)"; c.beginPath(); c.arc(p.x, p.y, p.size, 0, Math.PI * 2); c.fill(); c.stroke();
          c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.arc(p.x - p.size * 0.35, p.y - p.size * 0.35, p.size * 0.22, 0, Math.PI * 2); c.fill(); break;
        case "spark": {
          c.strokeStyle = p.c; c.lineWidth = p.size; c.lineCap = "round";
          c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); c.stroke(); break;
        }
        default: c.beginPath(); c.arc(p.x, p.y, p.size, 0, Math.PI * 2); c.fill();
      }
    }

    camera(W, H, f = this.jae) {
      const z = this.zoom, vw = this.w / z, vh = this.h / z;
      const cx = W <= vw ? (W - vw) / 2 : clamp(f.x - vw / 2, 0, W - vw);
      const cy = H <= vh ? (H - vh) / 2 : clamp(f.y - vh / 2 - 30, 0, H - vh);
      return { cx, cy, z, vw, vh };
    }

    drawWorld(c) {
      const club = this.scene === "club";
      const W = club ? ROOM.w : TOWN.w, H = club ? ROOM.h : TOWN.h;
      const cam = this.camera(W, H);
      c.fillStyle = club ? "#1b1220" : "#e9bfd6";
      c.fillRect(0, 0, this.w, this.h);
      c.save();
      c.scale(cam.z, cam.z);
      c.translate(-cam.cx, -cam.cy);
      if (club) this.drawClubInside(c, cam); else this.drawTown(c, cam);
      // world particles
      for (const p of this.particles) {
        if (p.screen) continue;
        c.globalAlpha = clamp(p.life * 2, 0, 1) * (p.alpha || 1);
        this.drawParticle(c, p);
      }
      c.globalAlpha = 1;
      // prompt bubble above Jae
      if (this.mode === "explore" && this.prompt) {
        const label = this.prompt.label + (this.touch ? "" : this.prompt.id === "door" ? " ↑" : "  [E]");
        c.font = "700 15px 'DM Sans', sans-serif";
        const tw = c.measureText(label).width + 22;
        const bx = this.jae.x - tw / 2, by = this.jae.y - 112 + Math.sin(this.t * 4) * 2;
        c.fillStyle = "rgba(27,18,32,.88)"; rr(c, bx, by, tw, 30, 15); c.fill();
        c.fillStyle = "#fff4f8"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, this.jae.x, by + 15);
        c.textBaseline = "alphabetic";
      }
      c.restore();

      if (!club && this.hunt) this.drawHuntHud(c, cam);
      if (!club && this.mode === "explore") this.drawMinimap(c, cam);
      // joystick
      if (this.joy) {
        c.globalAlpha = 0.5; c.fillStyle = "#fff"; c.beginPath(); c.arc(this.joy.x, this.joy.y, 52, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 0.9; c.fillStyle = "#ff8cc0";
        const d = Math.hypot(this.joy.dx, this.joy.dy), k = d > 52 ? 52 / d : 1;
        c.beginPath(); c.arc(this.joy.x + this.joy.dx * k, this.joy.y + this.joy.dy * k, 24, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 1;
      } else if (this.mode === "explore" && this.touch && this.t < 12) {
        c.fillStyle = "rgba(27,18,32,.55)"; c.font = "700 14px 'DM Sans', sans-serif"; c.textAlign = "center";
        c.fillText("Drag your finger to walk", this.w / 2, this.showMap === false ? this.h - 30 : this.h * 0.8);
      }
      if (this.toast && this.mode === "explore") this.drawToast(c, this.toast.text);
    }

    drawToast(c, text) {
      c.font = `600 ${this.w < 560 ? 14 : 16}px 'DM Sans', sans-serif`;
      const maxW = Math.min(this.w - 32, 620);
      const words = text.split(" "), lines = [];
      let cur = "";
      for (const w of words) { const n = cur ? cur + " " + w : w; if (c.measureText(n).width > maxW - 32) { lines.push(cur); cur = w; } else cur = n; }
      if (cur) lines.push(cur);
      const lh = 21, bh = lines.length * lh + 20;
      const by = this.w < 700 ? 150 : 96;
      c.fillStyle = "rgba(255,244,248,.95)"; rr(c, (this.w - maxW) / 2, by, maxW, bh, 16); c.fill();
      c.strokeStyle = "#1b1220"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#1b1220"; c.textAlign = "center";
      lines.forEach((l, i) => c.fillText(l, this.w / 2, by + 26 + i * lh));
    }

    drawHuntHud(c, cam) {
      const h = this.hunt, found = h.teddies.filter((t) => t.found).length;
      const text = `🧸 ${found}/${h.total}   ⏱ ${Math.max(0, Math.ceil(h.time))} s`;
      c.font = "800 18px 'Barlow Condensed', 'DM Sans', sans-serif";
      const tw = c.measureText(text).width + 30, y = this.h - (this.touch ? 160 : 70);
      c.fillStyle = h.time < 15 ? "#ff6f8e" : "rgba(27,18,32,.85)"; rr(c, (this.w - tw) / 2, y, tw, 36, 18); c.fill();
      c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText(text, this.w / 2, y + 24);
      // arrow to nearest teddy
      let best = null, bd = 1e9;
      for (const t of h.teddies) if (!t.found) { const d = Math.hypot(t.x - this.jae.x, t.y - this.jae.y); if (d < bd) { bd = d; best = t; } }
      if (best && bd > 160) {
        const sx = (this.jae.x - cam.cx) * cam.z, sy = (this.jae.y - 40 - cam.cy) * cam.z;
        const a = Math.atan2(best.y - this.jae.y, best.x - this.jae.x);
        c.save(); c.translate(sx + Math.cos(a) * 70, sy + Math.sin(a) * 70); c.rotate(a);
        c.fillStyle = "#ff4f9a"; c.strokeStyle = "#fff"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(18, 0); c.lineTo(-10, -12); c.lineTo(-4, 0); c.lineTo(-10, 12); c.closePath(); c.stroke(); c.fill();
        c.restore();
      }
    }

    drawTown(c, cam) {
      const x0 = cam.cx - 40, y0 = cam.cy - 40, x1 = cam.cx + cam.vw + 40, y1 = cam.cy + cam.vh + 40;
      // checkered pastel ground
      const T = 120;
      for (let gy = Math.max(0, Math.floor(y0 / T)) * T; gy < Math.min(TOWN.h, y1); gy += T) {
        for (let gx = Math.max(0, Math.floor(x0 / T)) * T; gx < Math.min(TOWN.w, x1); gx += T) {
          c.fillStyle = ((gx + gy) / T) % 2 ? "#f6d3e3" : "#f1c7da";
          c.fillRect(gx, gy, T, T);
        }
      }
      // paths (milk white with checkered border)
      c.fillStyle = "#fff6ee";
      c.fillRect(280, 950, 2320, 100);
      c.fillRect(1250, 520, 100, 1300);
      c.beginPath(); c.arc(1300, 1000, 210, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#1b1220";
      for (let x = 280; x < 2600; x += 20) { if (x > 1080 && x < 1520) continue; c.fillRect(x, (x / 20) % 2 ? 946 : 950, 20, 4); c.fillRect(x, (x / 20) % 2 ? 1046 : 1050, 20, 4); }
      for (let y = 520; y < 1820; y += 20) { if (y > 780 && y < 1220) continue; c.fillRect((y / 20) % 2 ? 1246 : 1250, y, 4, 20); c.fillRect((y / 20) % 2 ? 1346 : 1350, y, 4, 20); }
      c.strokeStyle = "#1b1220"; c.lineWidth = 4; c.setLineDash([14, 10]);
      c.beginPath(); c.arc(1300, 1000, 210, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      // flowers
      for (const f of this.flowers) {
        if (f.x < x0 || f.x > x1 || f.y < y0 || f.y > y1) continue;
        c.fillStyle = f.c;
        for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; c.beginPath(); c.arc(f.x + Math.cos(a) * f.s, f.y + Math.sin(a) * f.s, f.s * 0.7, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = "#ffe066"; c.beginPath(); c.arc(f.x, f.y, f.s * 0.6, 0, Math.PI * 2); c.fill();
      }
      // fence
      c.fillStyle = "#fff"; c.strokeStyle = "#1b1220"; c.lineWidth = 2;
      for (let x = 10; x < TOWN.w; x += 36) { for (const y of [24, TOWN.h - 22]) { if (y < y0 - 60 || y > y1 + 60 || x < x0 || x > x1) continue; c.beginPath(); c.moveTo(x, y + 20); c.lineTo(x, y - 10); c.lineTo(x + 8, y - 20); c.lineTo(x + 16, y - 10); c.lineTo(x + 16, y + 20); c.closePath(); c.fill(); c.stroke(); } }
      for (let y = 40; y < TOWN.h - 30; y += 36) { for (const x of [14, TOWN.w - 30]) { if (y < y0 || y > y1 || x < x0 - 40 || x > x1) continue; c.beginPath(); c.moveTo(x, y + 20); c.lineTo(x, y - 10); c.lineTo(x + 8, y - 20); c.lineTo(x + 16, y - 10); c.lineTo(x + 16, y + 20); c.closePath(); c.fill(); c.stroke(); } }
      // VIP district: lilac tint + golden paths
      if (x1 > GATE.x) {
        c.fillStyle = "rgba(205,182,255,.35)"; c.fillRect(GATE.x, 0, TOWN.w - GATE.x, TOWN.h);
        c.fillStyle = "rgba(255,211,77,.18)";
        for (let gy = Math.max(0, Math.floor(y0 / T)) * T; gy < Math.min(TOWN.h, y1); gy += T)
          for (let gx = Math.max(GATE.x, Math.floor(x0 / T) * T); gx < Math.min(TOWN.w, x1); gx += T) if (((gx + gy) / T) % 2) { c.beginPath(); star(c, gx + 60, gy + 60, 9, 4); c.fill(); }
        for (const p of VIP_PATHS) {
          c.fillStyle = "#fff1c2"; c.fillRect(p.x, p.y, p.w, p.h);
          c.strokeStyle = "#d99a00"; c.lineWidth = 4; c.setLineDash([14, 10]); c.strokeRect(p.x, p.y, p.w, p.h); c.setLineDash([]);
        }
        c.fillStyle = "#fff1c2"; c.beginPath(); c.ellipse(BALLOON.x, BALLOON.y + 12, 96, 46, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#d99a00"; c.lineWidth = 4; c.setLineDash([14, 10]); c.stroke(); c.setLineDash([]);
      }
      // signposts on the ground
      this.groundLabel(c, BASKET.x, BASKET.y + 92, "TEDDY HUNT");
      this.groundLabel(c, TENT.spot.x, TENT.spot.y + 40, "BALLOON STAND");
      this.groundLabel(c, WISH_SPOT.x, WISH_SPOT.y + 44, "WISH TOSS");
      this.groundLabel(c, PONY_SPOT.x, PONY_SPOT.y + 40, "PONY MELODY");
      this.groundLabel(c, CAFE.spot.x, CAFE.spot.y + 40, "CUPCAKE RUSH");
      this.groundLabel(c, HOUSES[0].spot.x, HOUSES[0].spot.y + 40, "DOLL MEMORY");
      this.groundLabel(c, HOUSES[1].spot.x, HOUSES[1].spot.y + 40, "MILK BOTTLE CATCH");
      this.groundLabel(c, BLOCK_SPOT.x, BLOCK_SPOT.y + 44, "BLOCK TOWER");
      this.vipLabel(c, STAGE.spot.x, STAGE.spot.y + 40, `💎 VIP STAR CONCERT · 🪙${EXCLUSIVE.concert.price}`);
      this.vipLabel(c, HAUNT.spot.x, HAUNT.spot.y + 40, `🕯️ HAUNTED DOLLHOUSE · 🪙${EXCLUSIVE.haunt.price}`);
      this.vipLabel(c, BALLOON.spot.x, BALLOON.spot.y + 40, `🎈 DREAM BALLOON FLIGHT · 🪙${EXCLUSIVE.fly.price}`);
      this.vipLabel(c, RUNWAY.spot.x, RUNWAY.spot.y + 40, `👠 STARLIGHT RUNWAY · 🪙${EXCLUSIVE.runway.price}`);
      this.vipLabel(c, CAVE.spot.x, CAVE.spot.y + 40, `💠 CRYSTAL CAVE · 🪙${EXCLUSIVE.cave.price}`);

      // y-sorted drawables
      const items = [];
      items.push({ y: CLUB.y + CLUB.h, d: () => this.drawClub(c) });
      items.push({ y: TENT.y + TENT.h, d: () => this.drawTent(c) });
      for (const h of HOUSES) items.push({ y: h.y + h.h, d: () => this.drawHouse(c, h) });
      items.push({ y: CAFE.y + CAFE.h, d: () => this.drawCafe(c) });
      if (x1 > GATE.x - 200) {
        items.push({ y: GATE.y - 72, d: () => this.drawGate(c, true) });
        items.push({ y: GATE.y + 72, d: () => this.drawGate(c, false) });
        items.push({ y: STAGE.y + STAGE.h, d: () => this.drawStarStage(c) });
        items.push({ y: HAUNT.y + HAUNT.h, d: () => this.drawHauntHouse(c) });
        items.push({ y: BALLOON.y + 20, d: () => this.drawHotAirBalloon(c) });
        items.push({ y: RUNWAY.y + RUNWAY.h, d: () => this.drawRunwayHall(c) });
        items.push({ y: CAVE.y + CAVE.h, d: () => this.drawCrystalCave(c) });
      }
      for (const b of BLOCKS) items.push({ y: b.y, d: () => this.drawBlock(c, b) });
      for (const t of TREES) if (t.x > x0 - 60 && t.x < x1 + 60 && t.y > y0 && t.y < y1 + 160) items.push({ y: t.y, d: () => this.drawTree(c, t) });
      items.push({ y: FOUNTAIN.y + 30, d: () => this.drawFountain(c) });
      items.push({ y: CAROUSEL.y + 40, d: () => this.drawCarousel(c) });
      items.push({ y: BASKET.y + 20, d: () => this.drawBasket(c) });
      for (const n of this.npcs) items.push({ y: n.y, d: () => this.drawDoll(c, n.x, n.y, n.dress, n.ears, n.walk) });
      if (this.hunt) for (const t of this.hunt.teddies) if (!t.found) items.push({ y: t.y, d: () => this.drawTeddy(c, t.x, t.y + Math.sin(this.t * 3 + t.ph) * 3, 0.9, true) });
      items.push({ y: this.jae.y, d: () => drawJae(c, this.jae.x, this.jae.y, 0.62, this.jae.moving ? this.jae.walk : 0, this.jae.moving ? Math.sin(this.jae.walk) * 2 : 0) });
      items.sort((a, b) => a.y - b.y).forEach((i) => i.d());

      // floating pastel hearts
      for (let i = 0; i < 14; i++) {
        const hx = (hash(i) * TOWN.w + this.t * 12 * (i % 3 + 1)) % TOWN.w;
        const hy = (hash(i + 40) * TOWN.h - this.t * 18 + TOWN.h * 4) % TOWN.h;
        if (hx < x0 || hx > x1 || hy < y0 || hy > y1) continue;
        c.globalAlpha = 0.35; c.fillStyle = i % 2 ? "#fff" : "#ff8cc0"; heart(c, hx, hy, 9); c.fill();
      }
      c.globalAlpha = 1;
    }
    vipLabel(c, x, y, text) {
      c.font = "800 15px 'Barlow Condensed', 'DM Sans', sans-serif";
      const w = c.measureText(text).width + 24;
      c.fillStyle = "#1b1220"; rr(c, x - w / 2 - 2, y - 16, w + 4, 28, 8); c.fill();
      c.fillStyle = "#ffd34d"; rr(c, x - w / 2, y - 14, w, 24, 6); c.fill();
      c.fillStyle = "#1b1220"; c.textAlign = "center"; c.fillText(text, x, y + 4);
    }
    groundLabel(c, x, y, text) {
      c.font = "800 15px 'Barlow Condensed', 'DM Sans', sans-serif";
      const w = c.measureText(text).width + 20;
      c.fillStyle = "#1b1220"; rr(c, x - w / 2, y - 14, w, 24, 6); c.fill();
      c.fillStyle = "#ffb3d1"; c.textAlign = "center"; c.fillText(text, x, y + 4);
    }

    drawClub(c) {
      const { x, y, w, h } = CLUB;
      const top = y - 150;
      c.fillStyle = "rgba(27,18,32,.18)"; c.fillRect(x + 8, y + h - 6, w, 18);
      // facade
      c.fillStyle = "#ffb3d1"; c.fillRect(x, top, w, y + h - top);
      c.fillStyle = "#ff8cc0"; for (let i = 0; i < w; i += 40) c.fillRect(x + i, top, 20, y + h - top);
      // roof: black with white scallops
      c.fillStyle = "#1b1220"; c.beginPath(); c.moveTo(x - 24, top + 6); c.lineTo(x + w / 2, top - 120); c.lineTo(x + w + 24, top + 6); c.closePath(); c.fill();
      c.fillStyle = "#fff"; for (let i = 0; i <= 12; i++) { c.beginPath(); c.arc(x - 24 + i * ((w + 48) / 12), top + 6, 15, 0, Math.PI); c.fill(); }
      // neon sign
      const glow = 0.7 + Math.sin(this.t * 3) * 0.3;
      c.fillStyle = "#1b1220"; rr(c, x + 60, top + 30, w - 120, 64, 14); c.fill();
      c.shadowColor = "#ff4f9a"; c.shadowBlur = 18 * glow;
      c.fillStyle = "#ffd1e6"; c.font = "800 34px 'Barlow Condensed', 'DM Sans', sans-serif"; c.textAlign = "center";
      c.fillText("CLUB LULLABY", x + w / 2, top + 72);
      c.shadowBlur = 0;
      c.fillStyle = "#a8dcff"; c.font = "700 13px 'DM Sans', sans-serif"; c.fillText("🎤 KARAOKE · EVERY NIGHT", x + w / 2, top + 88);
      // windows with hearts
      for (const wx of [x + 50, x + w - 130]) {
        c.fillStyle = "#1b1220"; rr(c, wx, top + 120, 80, 90, 40); c.fill();
        c.fillStyle = `rgba(255,140,192,${0.5 + glow * 0.4})`; rr(c, wx + 6, top + 126, 68, 78, 34); c.fill();
        c.fillStyle = "#fff"; heart(c, wx + 40, top + 168, 14); c.fill();
      }
      // door
      const dx = CLUB.door.x;
      c.fillStyle = "#1b1220"; rr(c, dx - 52, y + h - 128, 104, 128, 50); c.fill();
      c.fillStyle = "#ff4f9a"; rr(c, dx - 44, y + h - 120, 88, 120, 44); c.fill();
      c.fillStyle = "#ffd1e6"; heart(c, dx, y + h - 78, 18); c.fill();
      c.fillStyle = "#1b1220"; c.beginPath(); c.arc(dx + 28, y + h - 50, 5, 0, Math.PI * 2); c.fill();
      // mat
      c.fillStyle = "#1b1220"; c.fillRect(dx - 56, y + h, 112, 12);
      c.fillStyle = "#fff"; for (let i = 0; i < 7; i++) c.fillRect(dx - 56 + i * 16, y + h + (i % 2) * 6, 8, 6);
    }

    drawHouse(c, hs) {
      const { x, y, w, h } = hs, top = y - 110;
      c.fillStyle = "rgba(27,18,32,.15)"; c.fillRect(x + 8, y + h - 6, w, 16);
      c.fillStyle = hs.wall; c.fillRect(x, top, w, y + h - top);
      c.fillStyle = hs.trim; c.fillRect(x, y + h - 22, w, 22);
      c.fillStyle = "#1b1220"; c.beginPath(); c.moveTo(x - 18, top + 4); c.lineTo(x + w / 2, top - 90); c.lineTo(x + w + 18, top + 4); c.closePath(); c.fill();
      c.fillStyle = "#fff"; for (let i = 0; i < 10; i++) { if (i % 2) continue; c.beginPath(); c.moveTo(x - 18 + i * ((w + 36) / 10), top + 4); c.lineTo(x + w / 2, top - 90); c.lineTo(x - 18 + (i + 1) * ((w + 36) / 10), top + 4); c.closePath(); c.globalAlpha = 0.12; c.fill(); c.globalAlpha = 1; }
      for (const wx of [x + 34, x + w - 94]) {
        c.fillStyle = "#fff"; c.fillRect(wx - 4, top + 36, 68, 68);
        c.fillStyle = "#c8ecff"; c.fillRect(wx, top + 40, 60, 60);
        c.fillStyle = "#fff"; c.fillRect(wx + 28, top + 40, 4, 60); c.fillRect(wx, top + 68, 60, 4);
        c.fillStyle = hs.trim; c.beginPath(); c.moveTo(wx - 8, top + 36); c.quadraticCurveTo(wx + 14, top + 70, wx + 4, top + 104); c.lineTo(wx - 8, top + 104); c.fill();
        c.beginPath(); c.moveTo(wx + 68, top + 36); c.quadraticCurveTo(wx + 46, top + 70, wx + 56, top + 104); c.lineTo(wx + 68, top + 104); c.fill();
      }
      c.fillStyle = "#1b1220"; rr(c, x + w / 2 - 28, y + h - 80, 56, 80, 26); c.fill();
      c.fillStyle = "#fff"; c.font = "800 15px 'Barlow Condensed', 'DM Sans', sans-serif"; c.textAlign = "center";
      c.fillText(hs.name.toUpperCase(), x + w / 2, top - 12);
    }

    // ---- New map buildings ----
    drawCafe(c) {
      const { x, y, w, h } = CAFE, top = y - 110, t = this.t;
      c.fillStyle = "rgba(27,18,32,.15)"; c.fillRect(x + 8, y + h - 6, w, 16);
      c.fillStyle = "#d8f7e8"; c.fillRect(x, top, w, y + h - top);
      c.fillStyle = "#ff8cc0"; c.fillRect(x, y + h - 22, w, 22);
      c.fillStyle = "#1b1220"; c.beginPath(); c.moveTo(x - 18, top + 4); c.lineTo(x + w / 2, top - 70); c.lineTo(x + w + 18, top + 4); c.closePath(); c.fill();
      // giant cupcake on the roof
      const cx = x + w / 2, cy = top - 70 + Math.sin(t * 2) * 3;
      c.fillStyle = "#ff8cc0"; c.beginPath(); c.moveTo(cx - 34, cy - 10); c.lineTo(cx + 34, cy - 10); c.lineTo(cx + 24, cy + 22); c.lineTo(cx - 24, cy + 22); c.closePath(); c.fill();
      c.strokeStyle = "#1b1220"; c.lineWidth = 3; c.stroke();
      c.fillStyle = "#fff4f8"; for (const [ox, oy, r] of [[0, -18, 38], [0, -36, 28], [0, -52, 16]]) { c.beginPath(); c.ellipse(cx + ox, cy + oy, r, r * 0.45, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
      c.fillStyle = "#ff4f6e"; c.beginPath(); c.arc(cx, cy - 66, 9, 0, Math.PI * 2); c.fill(); c.stroke();
      for (let i = 0; i < 10; i++) { c.fillStyle = LANE_COLORS[i % 4]; c.fillRect(cx - 30 + hash(i) * 60, cy - 30 + hash(i + 2) * 18, 6, 3); }
      // striped awning
      for (let i = 0; i < 8; i++) {
        const ax = x + (i * w) / 8, aw = w / 8;
        c.fillStyle = i % 2 ? "#fff" : "#ff8cc0"; c.fillRect(ax, top + 18, aw, 26);
        c.beginPath(); c.arc(ax + aw / 2, top + 44, aw / 2, 0, Math.PI); c.fill();
      }
      // shop window with cupcakes
      c.fillStyle = "#fff"; c.fillRect(x + 24, top + 70, 100, 76); c.fillStyle = "#c8ecff"; c.fillRect(x + 30, top + 76, 88, 64);
      for (let i = 0; i < 3; i++) { const px = x + 46 + i * 28, py = top + 122; c.fillStyle = "#ff8cc0"; c.fillRect(px - 9, py, 18, 12); c.fillStyle = ["#fff4f8", "#cdb6ff", "#ffe066"][i]; c.beginPath(); c.arc(px, py, 11, Math.PI, 0); c.fill(); }
      c.fillStyle = "#1b1220"; rr(c, x + w - 96, y + h - 84, 60, 84, 28); c.fill();
      c.fillStyle = "#ffb3d1"; rr(c, x + w - 90, y + h - 78, 48, 78, 24); c.fill();
      c.fillStyle = "#1b1220"; rr(c, x + w / 2 - 74, top - 4, 148, 22, 6); c.fill();
      c.fillStyle = "#fff"; c.font = "800 15px 'Barlow Condensed', 'DM Sans', sans-serif"; c.textAlign = "center"; c.fillText("CUPCAKE CAFÉ", x + w / 2, top + 12);
    }
    drawGate(c, upper) {
      const { x, y } = GATE, py = upper ? y - 72 : y + 72, t = this.t;
      c.fillStyle = "rgba(27,18,32,.2)"; c.beginPath(); c.ellipse(x, py + 14, 28, 9, 0, 0, Math.PI * 2); c.fill();
      if (upper) {
        // golden beam + VIP sign between the two pillars
        c.fillStyle = "#1b1220"; c.fillRect(x - 12, y - 226, 24, 160);
        c.fillStyle = "#ffd34d"; c.fillRect(x - 8, y - 222, 16, 152);
        const glow = 0.6 + Math.sin(t * 3) * 0.4;
        c.shadowColor = "#ffd34d"; c.shadowBlur = 20 * glow;
        c.fillStyle = "#1b1220"; rr(c, x - 62, y - 176, 124, 54, 14); c.fill();
        c.shadowBlur = 0;
        c.strokeStyle = "#ffd34d"; c.lineWidth = 3; c.stroke();
        c.fillStyle = "#ffd34d"; c.font = "900 30px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.fillText("✦ VIP ✦", x, y - 140);
        c.fillStyle = "#ffd1e6"; c.font = "700 11px 'DM Sans', sans-serif"; c.fillText("EXCLUSIVE DISTRICT", x, y - 127);
      }
      c.fillStyle = "#1b1220"; c.fillRect(x - 20, py - 150, 40, 166);
      c.fillStyle = "#ffd34d"; c.fillRect(x - 15, py - 145, 30, 156);
      c.fillStyle = "#d99a00"; c.fillRect(x - 15, py - 145, 8, 156);
      c.fillStyle = "#fff1c2"; c.fillRect(x + 4, py - 145, 4, 156);
      c.fillStyle = "#ffd34d"; star(c, x, py - 166, 18, 8, 5, t); c.fill(); c.strokeStyle = "#1b1220"; c.lineWidth = 2.5; c.stroke();
    }
    drawStarStage(c) {
      const { x, y, w, h } = STAGE, top = y - 150, t = this.t;
      c.fillStyle = "rgba(27,18,32,.2)"; c.fillRect(x + 8, y + h - 6, w, 18);
      const g = c.createLinearGradient(0, top, 0, y + h); g.addColorStop(0, "#2b1450"); g.addColorStop(1, "#6a2f9a");
      c.fillStyle = g; c.fillRect(x, top, w, y + h - top);
      for (let i = 0; i < 22; i++) {
        c.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 2 + i));
        c.fillStyle = i % 3 ? "#fff" : "#ffd34d"; star(c, x + 24 + hash(i * 3) * (w - 48), top + 20 + hash(i * 7) * (y + h - top - 90), 6, 2.5); c.fill();
      }
      c.globalAlpha = 1;
      // curtains
      c.fillStyle = "#c2185b";
      c.beginPath(); c.moveTo(x, top); c.lineTo(x + 70, top); c.quadraticCurveTo(x + 40, top + 120, x + 54, y + h - 46); c.lineTo(x, y + h - 46); c.fill();
      c.beginPath(); c.moveTo(x + w, top); c.lineTo(x + w - 70, top); c.quadraticCurveTo(x + w - 40, top + 120, x + w - 54, y + h - 46); c.lineTo(x + w, y + h - 46); c.fill();
      // mic stand
      c.strokeStyle = "#1b1220"; c.lineWidth = 4; c.beginPath(); c.moveTo(x + w / 2, y + h - 46); c.lineTo(x + w / 2, y + h - 120); c.stroke();
      c.fillStyle = "#ffd34d"; c.beginPath(); c.arc(x + w / 2, y + h - 126, 9, 0, Math.PI * 2); c.fill();
      // spotlight beams
      c.save(); c.globalCompositeOperation = "lighter";
      [["#ffd34d", x + 30], ["#ff4f9a", x + w - 30], ["#7fe3ff", x + w / 2]].forEach(([col, sx], i) => {
        const tx = x + w / 2 + Math.sin(t * 1.3 + i * 2) * 110;
        c.fillStyle = col + "33"; c.beginPath(); c.moveTo(sx - 6, top); c.lineTo(sx + 6, top); c.lineTo(tx + 40, y + h - 46); c.lineTo(tx - 40, y + h - 46); c.closePath(); c.fill();
      });
      c.restore();
      // stage platform
      c.fillStyle = "#ffd34d"; c.fillRect(x - 10, y + h - 46, w + 20, 46);
      c.fillStyle = "#d99a00"; c.fillRect(x - 10, y + h - 12, w + 20, 12);
      c.fillStyle = "#1b1220"; for (let i = 0; i < 9; i++) { c.beginPath(); star(c, x + 20 + i * ((w - 20) / 8), y + h - 28, 7, 3); c.fill(); }
      // marquee with bulbs
      c.fillStyle = "#1b1220"; rr(c, x + 40, top - 60, w - 80, 64, 14); c.fill();
      for (let i = 0; i < 16; i++) {
        const bx = x + 50 + i * ((w - 100) / 15);
        c.fillStyle = (i + Math.floor(t * 5)) % 2 ? "#ffd34d" : "#fff4f8";
        c.beginPath(); c.arc(bx, top - 52, 3.5, 0, Math.PI * 2); c.arc(bx, top - 4, 3.5, 0, Math.PI * 2); c.fill();
      }
      c.shadowColor = "#ffd34d"; c.shadowBlur = 16;
      c.fillStyle = "#ffd34d"; c.font = "900 30px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.fillText("★ STAR STAGE ★", x + w / 2, top - 17);
      c.shadowBlur = 0;
    }
    drawHauntHouse(c) {
      const { x, y, w, h } = HAUNT, top = y - 120, t = this.t;
      c.fillStyle = "rgba(27,18,32,.25)"; c.fillRect(x + 8, y + h - 6, w, 18);
      c.fillStyle = "#4a3a5c"; c.fillRect(x, top, w, y + h - top);
      c.fillStyle = "#3d2f4d"; for (let i = 0; i < w; i += 28) c.fillRect(x + i, top, 12, y + h - top);
      // crooked roof + chimney
      c.fillStyle = "#1b1220"; c.fillRect(x + w - 90, top - 110, 30, 80);
      c.beginPath(); c.moveTo(x - 22, top + 8); c.lineTo(x + w * 0.42, top - 104); c.lineTo(x + w + 22, top + 14); c.closePath(); c.fill();
      c.fillStyle = "#9b7bdc"; c.font = "800 15px 'Barlow Condensed', 'DM Sans', sans-serif"; c.textAlign = "center"; c.fillText("HAUNTED DOLLHOUSE", x + w / 2, top - 6);
      // flickering windows with ghost eyes
      const flick = Math.sin(t * 13) > 0.6 ? 0.35 : 0.85;
      for (const [wx, wy] of [[x + 34, top + 34], [x + w - 104, top + 34], [x + 34, top + 140]]) {
        c.fillStyle = "#1b1220"; c.fillRect(wx - 4, wy - 4, 78, 72);
        c.fillStyle = `rgba(184,240,140,${flick * 0.6})`; c.fillRect(wx, wy, 70, 64);
        c.fillStyle = "#1b1220"; c.fillRect(wx + 33, wy, 4, 64); c.fillRect(wx, wy + 30, 70, 4);
        if (Math.sin(t * 0.7 + wx) > 0.3) { c.fillStyle = "#fff"; c.beginPath(); c.arc(wx + 18, wy + 18, 4, 0, Math.PI * 2); c.arc(wx + 50, wy + 18, 4, 0, Math.PI * 2); c.fill(); }
      }
      // door with glow
      const dx = x + w / 2 + 40;
      c.fillStyle = "#1b1220"; rr(c, dx - 34, y + h - 92, 68, 92, 32); c.fill();
      const dg = c.createRadialGradient(dx, y + h - 40, 4, dx, y + h - 40, 40); dg.addColorStop(0, "rgba(205,182,255,.8)"); dg.addColorStop(1, "rgba(205,182,255,0)");
      c.fillStyle = dg; rr(c, dx - 28, y + h - 86, 56, 86, 28); c.fill();
      // cobweb
      c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x, top); c.lineTo(x + Math.cos(i * 0.39) * 60, top + Math.sin(i * 0.39) * 60); c.stroke(); }
      for (const r of [20, 38, 56]) { c.beginPath(); c.arc(x, top, r, 0, Math.PI / 2); c.stroke(); }
      // candles
      for (const cx of [x + 20, x + w - 20]) {
        c.fillStyle = "#fff4f8"; c.fillRect(cx - 5, y + h - 4, 10, 22);
        c.fillStyle = "#ffd34d"; c.beginPath(); c.ellipse(cx, y + h - 10 + Math.sin(t * 9 + cx) * 1.5, 4, 8, 0, 0, Math.PI * 2); c.fill();
      }
      // bats
      for (let i = 0; i < 3; i++) {
        const bx = x + w * 0.4 + Math.sin(t * 1.2 + i * 2) * 120, by = top - 130 + Math.cos(t * 1.7 + i) * 30, f = Math.sin(t * 14 + i) * 6;
        c.fillStyle = "#1b1220"; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - 16, by - 6 - f); c.lineTo(bx - 8, by + 2); c.lineTo(bx, by + 4); c.lineTo(bx + 8, by + 2); c.lineTo(bx + 16, by - 6 - f); c.closePath(); c.fill();
      }
    }
    drawHotAirBalloon(c) {
      const { x, y } = BALLOON, t = this.t, bob = Math.sin(t * 1.5) * 8, by = y - 200 + bob;
      c.fillStyle = "rgba(27,18,32,.2)"; c.beginPath(); c.ellipse(x, y + 16, 60, 16, 0, 0, Math.PI * 2); c.fill();
      // ropes
      c.strokeStyle = "#1b1220"; c.lineWidth = 2;
      for (const ox of [-26, 26]) { c.beginPath(); c.moveTo(x + ox, y - 30); c.lineTo(x + ox * 1.5, by + 70); c.stroke(); }
      // burner flame
      const fl = 0.6 + Math.random() * 0.4;
      c.fillStyle = `rgba(255,170,60,${fl})`; c.beginPath(); c.ellipse(x, by + 80, 8, 16 * fl, 0, 0, Math.PI * 2); c.fill();
      // envelope with stripes
      c.save(); c.beginPath(); c.ellipse(x, by, 86, 96, 0, 0, Math.PI * 2); c.clip();
      const cols = ["#ff8cc0", "#fff4f8", "#a8dcff", "#fff4f8", "#b8f0d8", "#fff4f8", "#cdb6ff"];
      for (let i = 0; i < 7; i++) { c.fillStyle = cols[i]; c.fillRect(x - 86 + i * (172 / 7), by - 100, 172 / 7 + 1, 200); }
      c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.ellipse(x - 30, by - 40, 20, 40, -0.3, 0, Math.PI * 2); c.fill();
      c.restore();
      c.strokeStyle = "#1b1220"; c.lineWidth = 3; c.beginPath(); c.ellipse(x, by, 86, 96, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = "#ffd34d"; rr(c, x - 34, by + 82, 68, 12, 6); c.fill(); c.stroke();
      c.fillStyle = "#ff4f9a"; heart(c, x, by + 6, 20); c.fill();
      // basket
      c.fillStyle = "#c89a74"; rr(c, x - 34, y - 34, 68, 46, 8); c.fill();
      c.strokeStyle = "#8a5a44"; c.lineWidth = 2; for (let i = -26; i <= 26; i += 10) { c.beginPath(); c.moveTo(x + i, y - 32); c.lineTo(x + i, y + 10); c.stroke(); }
      c.strokeStyle = "#1b1220"; c.lineWidth = 3; rr(c, x - 34, y - 34, 68, 46, 8); c.stroke();
      c.fillStyle = "#ffd34d"; for (const ox of [-40, 40]) { c.beginPath(); c.ellipse(x + ox, y - 6, 7, 10, 0, 0, Math.PI * 2); c.fill(); }
      // sparkles
      for (let i = 0; i < 4; i++) { c.globalAlpha = Math.abs(Math.sin(t * 2 + i)); c.fillStyle = "#ffd34d"; star(c, x + Math.cos(i * 1.6) * 120, by + Math.sin(i * 1.6) * 90, 6, 2.5); c.fill(); }
      c.globalAlpha = 1;
    }
    drawRunwayHall(c) {
      const { x, y, w, h } = RUNWAY, top = y - 140, t = this.t;
      c.fillStyle = "rgba(27,18,32,.2)"; c.fillRect(x + 8, y + h - 6, w, 18);
      c.fillStyle = "#1b1220"; c.fillRect(x, top, w, y + h - top);
      c.fillStyle = "#ff6fae"; for (let i = 0; i < w; i += 34) c.fillRect(x + i, top + 70, 17, y + h - top - 70);
      // flat roof with gold trim
      c.fillStyle = "#ffd34d"; c.fillRect(x - 12, top - 10, w + 24, 14);
      // neon sign
      const glow = 0.7 + Math.sin(t * 4) * 0.3;
      c.shadowColor = "#ff4f9a"; c.shadowBlur = 20 * glow;
      c.fillStyle = "#ffd1e6"; c.font = "900 32px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.fillText("STARLIGHT RUNWAY", x + w / 2, top + 40);
      c.shadowBlur = 0;
      c.fillStyle = "#ffd34d"; c.font = "700 13px 'DM Sans', sans-serif"; c.fillText("👠 FASHION SHOW · TONIGHT", x + w / 2, top + 60);
      // big doors
      c.fillStyle = "#ffd34d"; rr(c, x + w / 2 - 54, y + h - 104, 108, 104, 12); c.fill();
      c.fillStyle = "#2b1450"; rr(c, x + w / 2 - 46, y + h - 96, 92, 96, 8); c.fill();
      c.fillStyle = "#ffd34d"; c.fillRect(x + w / 2 - 2, y + h - 96, 4, 96);
      // posters
      for (const px of [x + 22, x + w - 82]) {
        c.fillStyle = "#fff"; c.fillRect(px, top + 86, 60, 80);
        c.fillStyle = "#ffd1e6"; c.fillRect(px + 4, top + 90, 52, 72);
        drawJae(c, px + 30, top + 160, 0.4, 0, 0);
      }
      // red carpet + velvet ropes
      c.fillStyle = "#e0457b"; c.fillRect(x + w / 2 - 34, y + h, 68, 46);
      c.fillStyle = "#ffd34d"; c.fillRect(x + w / 2 - 36, y + h, 3, 46); c.fillRect(x + w / 2 + 33, y + h, 3, 46);
      for (const side of [-1, 1]) {
        const px = x + w / 2 + side * 58;
        c.fillStyle = "#ffd34d"; c.fillRect(px - 3, y + h + 6, 6, 34); c.beginPath(); c.arc(px, y + h + 6, 6, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#c2185b"; c.lineWidth = 4; c.beginPath(); c.moveTo(px, y + h + 12); c.quadraticCurveTo(px + side * 40, y + h + 26, px + side * 80, y + h + 12); c.stroke();
      }
      // camera flashes
      for (let i = 0; i < 4; i++) if (Math.sin(t * 5 + i * 7.3) > 0.93) { c.fillStyle = "#fff"; star(c, x + hash(i) * w, top + 90 + hash(i + 2) * 90, 16, 3, 4, 0); c.fill(); }
    }
    drawCrystalCave(c) {
      const { x, y, w, h } = CAVE, t = this.t, peak = y - 120;
      c.fillStyle = "rgba(27,18,32,.22)"; c.beginPath(); c.ellipse(x + w / 2, y + h + 4, w / 2 + 16, 18, 0, 0, Math.PI * 2); c.fill();
      const g = c.createLinearGradient(0, peak, 0, y + h); g.addColorStop(0, "#7a66a0"); g.addColorStop(1, "#3a2d50");
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 14, y + h);
      c.quadraticCurveTo(x - 10, y + 10, x + w * 0.25, y - 50); c.quadraticCurveTo(x + w * 0.45, peak - 20, x + w * 0.62, y - 70);
      c.quadraticCurveTo(x + w + 10, y - 10, x + w + 14, y + h); c.closePath(); c.fill();
      c.strokeStyle = "#1b1220"; c.lineWidth = 3; c.stroke();
      c.fillStyle = "rgba(27,18,32,.25)"; for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(x + 30 + hash(i * 2) * (w - 60), y - 20 + hash(i * 5) * (h + 10), 16, 9, 0, 0, Math.PI * 2); c.fill(); }
      // crystals
      const cols = ["#7fe3ff", "#ff8cc0", "#cdb6ff", "#b8f0d8", "#ffd34d"];
      [[0.18, -10, 46, -0.3], [0.32, -60, 60, -0.1], [0.5, -110, 74, 0], [0.66, -70, 56, 0.15], [0.82, -14, 44, 0.35], [0.08, 50, 30, -0.5], [0.94, 54, 30, 0.5]].forEach(([fx, oy, hh, rot], i) => {
        const cx = x + w * fx, cy = y + oy, col = cols[i % 5], pulse = 0.6 + 0.4 * Math.sin(t * 2.5 + i);
        c.save(); c.translate(cx, cy); c.rotate(rot);
        c.shadowColor = col; c.shadowBlur = 18 * pulse;
        c.fillStyle = col; c.beginPath(); c.moveTo(0, -hh); c.lineTo(hh * 0.3, -hh * 0.6); c.lineTo(hh * 0.24, 0); c.lineTo(-hh * 0.24, 0); c.lineTo(-hh * 0.3, -hh * 0.6); c.closePath(); c.fill();
        c.shadowBlur = 0; c.strokeStyle = "#1b1220"; c.lineWidth = 2; c.stroke();
        c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.moveTo(0, -hh); c.lineTo(-hh * 0.12, -hh * 0.5); c.lineTo(0, -hh * 0.1); c.closePath(); c.fill();
        c.restore();
      });
      // glowing entrance
      const ex = x + w / 2, ey = y + h;
      c.fillStyle = "#0b0614"; c.beginPath(); c.moveTo(ex - 52, ey); c.quadraticCurveTo(ex - 50, ey - 96, ex, ey - 100); c.quadraticCurveTo(ex + 50, ey - 96, ex + 52, ey); c.closePath(); c.fill();
      const eg = c.createRadialGradient(ex, ey - 30, 4, ex, ey - 30, 60); eg.addColorStop(0, `rgba(127,227,255,${0.5 + Math.sin(t * 3) * 0.2})`); eg.addColorStop(1, "rgba(127,227,255,0)");
      c.fillStyle = eg; c.beginPath(); c.arc(ex, ey - 30, 60, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#1b1220"; rr(c, ex - 66, ey - 136, 132, 26, 8); c.fill();
      c.fillStyle = "#7fe3ff"; c.font = "900 18px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.fillText("CRYSTAL CAVE", ex, ey - 117);
    }
    // Minimap (bottom-left while exploring the town). Toggle with M.
    drawMinimap(c, cam) {
      if (this.showMap === false) return;
      const mw = Math.min(240, this.w * 0.36), k = mw / TOWN.w, mh = TOWN.h * k;
      const x = 12, y = this.h - mh - (this.touch ? 22 : 14);
      c.save();
      c.fillStyle = "rgba(255,244,248,.94)"; rr(c, x - 5, y - 22, mw + 10, mh + 28, 10); c.fill();
      c.strokeStyle = "#1b1220"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#1b1220"; c.font = "800 11px 'DM Sans', sans-serif"; c.textAlign = "left";
      c.fillText(this.touch ? "MAP" : "MAP · M to hide", x + 1, y - 8);
      c.textAlign = "right"; c.fillStyle = "#a0306a"; c.fillText("✦ VIP", x + mw, y - 8);
      c.fillStyle = "#f6d3e3"; c.fillRect(x, y, mw, mh);
      c.fillStyle = "#d8c6ff"; c.fillRect(x + GATE.x * k, y, mw - GATE.x * k, mh);
      c.fillStyle = "#fff"; for (const p of PATHS) if (p.x < GATE.x) c.fillRect(x + p.x * k, y + p.y * k, Math.max(1.5, Math.min(p.w, GATE.x - p.x) * k), Math.max(1.5, p.h * k));
      c.fillStyle = "#ffe39a"; for (const p of VIP_PATHS) c.fillRect(x + p.x * k, y + p.y * k, Math.max(1.5, p.w * k), Math.max(1.5, p.h * k));
      c.fillStyle = "#d99a00"; c.fillRect(x + GATE.x * k - 1, y + (GATE.y - 80) * k, 2.5, 160 * k);
      // camera view
      c.strokeStyle = "rgba(27,18,32,.5)"; c.lineWidth = 1; c.strokeRect(x + cam.cx * k, y + cam.cy * k, cam.vw * k, cam.vh * k);
      const fs = mw < 170 ? 9 : 12;
      c.font = `${fs}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
      for (const m of MAP_MARKERS) {
        const mx = x + m.x * k, my = y + m.y * k;
        if (m.vip) { c.fillStyle = "#ffd34d"; c.beginPath(); c.arc(mx, my, fs * 0.72, 0, Math.PI * 2); c.fill(); c.strokeStyle = "#1b1220"; c.lineWidth = 1; c.stroke(); }
        c.fillText(m.icon, mx, my + 0.5);
      }
      const jx = x + this.jae.x * k, jy = y + this.jae.y * k;
      c.fillStyle = "#ff4f9a"; c.strokeStyle = "#fff"; c.lineWidth = 2;
      c.beginPath(); c.arc(jx, jy, 4.5 + Math.sin(this.t * 6), 0, Math.PI * 2); c.fill(); c.stroke();
      c.textBaseline = "alphabetic";
      c.restore();
    }

    drawTent(c) {
      const { x, y, w, h } = TENT, top = y - 90;
      c.fillStyle = "rgba(27,18,32,.15)"; c.fillRect(x + 6, y + h - 4, w, 14);
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#fff" : "#ff8cc0"; c.fillRect(x + (i * w) / 8, top + 40, w / 8 + 1, y + h - top - 40); }
      c.fillStyle = "#1b1220"; c.fillRect(x - 10, y + h - 50, w + 20, 50);
      c.fillStyle = "#ffd1e6"; c.font = "800 18px 'Barlow Condensed', 'DM Sans', sans-serif"; c.textAlign = "center";
      c.fillText("🎈 POP & WIN", x + w / 2, y + h - 18);
      c.fillStyle = "#1b1220"; c.beginPath(); c.moveTo(x - 20, top + 44); c.lineTo(x + w / 2, top - 30); c.lineTo(x + w + 20, top + 44); c.closePath(); c.fill();
      c.fillStyle = "#ff8cc0"; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(x - 20 + i * ((w + 40) / 9), top + 44); c.lineTo(x - 20 + (i + 0.5) * ((w + 40) / 9), top + 62); c.lineTo(x - 20 + (i + 1) * ((w + 40) / 9), top + 44); c.fill(); }
      // balloons tied on top
      const cols = ["#a8dcff", "#b8f0d8", "#cdb6ff", "#ffd59e", "#1b1220"];
      cols.forEach((col, i) => {
        const bx = x + 30 + i * 40, by = top - 50 - (i % 2) * 18 + Math.sin(this.t * 2 + i) * 4;
        c.strokeStyle = "#1b1220"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, by + 18); c.lineTo(x + w / 2, top - 20); c.stroke();
        c.fillStyle = col; c.beginPath(); c.ellipse(bx, by, 14, 18, 0, 0, Math.PI * 2); c.fill();
      });
    }

    drawBlock(c, b) {
      const s = b.s, x = b.x - s / 2, y = b.y - s;
      c.fillStyle = "rgba(27,18,32,.18)"; c.fillRect(x + 6, b.y - 6, s, 12);
      c.fillStyle = b.color; c.fillRect(x, y, s, s);
      c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(x, y, s, 10);
      c.strokeStyle = "#1b1220"; c.lineWidth = 4; c.strokeRect(x + 2, y + 2, s - 4, s - 4);
      c.fillStyle = "#1b1220"; c.font = `900 ${s * 0.62}px 'Barlow Condensed', 'DM Sans', sans-serif`; c.textAlign = "center";
      c.fillText(b.letter, b.x, b.y - s * 0.24);
    }

    drawTree(c, t) {
      c.fillStyle = "rgba(27,18,32,.15)"; c.beginPath(); c.ellipse(t.x, t.y + 4, 22, 7, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fff"; c.fillRect(t.x - 4, t.y - 70, 8, 74);
      c.fillStyle = t.color; c.beginPath(); c.arc(t.x, t.y - 96, 36, 0, Math.PI * 2); c.fill();
      c.strokeStyle = t.swirl ? "#fff" : "#1b1220"; c.lineWidth = 5; c.beginPath();
      for (let a = 0; a < Math.PI * 6; a += 0.2) { const r = a * 1.8; c.lineTo(t.x + Math.cos(a) * r, t.y - 96 + Math.sin(a) * r); }
      c.stroke();
      c.fillStyle = "#1b1220"; c.beginPath(); c.moveTo(t.x, t.y - 62); c.lineTo(t.x - 12, t.y - 70); c.lineTo(t.x - 12, t.y - 54); c.closePath(); c.moveTo(t.x, t.y - 62); c.lineTo(t.x + 12, t.y - 70); c.lineTo(t.x + 12, t.y - 54); c.closePath(); c.fill();
    }

    drawFountain(c) {
      const { x, y, r } = FOUNTAIN;
      c.fillStyle = "#1b1220"; c.beginPath(); c.ellipse(x, y + 10, r + 10, (r + 10) * 0.55, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ffd1e6"; c.beginPath(); c.ellipse(x, y + 4, r, r * 0.52, 0, 0, Math.PI * 2); c.fill();
      // giant milk bottle
      c.fillStyle = "#fff"; rr(c, x - 28, y - 120, 56, 120, 18); c.fill();
      c.fillStyle = "#ffb3d1"; rr(c, x - 28, y - 70, 56, 70, 14); c.fill();
      c.fillStyle = "#fff"; c.fillRect(x - 16, y - 146, 32, 30);
      c.fillStyle = "#ff8cc0"; rr(c, x - 12, y - 176, 24, 34, 12); c.fill();
      c.strokeStyle = "#1b1220"; c.lineWidth = 3; rr(c, x - 28, y - 120, 56, 120, 18); c.stroke();
      c.fillStyle = "#1b1220"; c.font = "800 14px 'Barlow Condensed', sans-serif"; c.textAlign = "center"; c.fillText("MILK", x, y - 88);
      // milk splashes
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + this.t, d = 40 + ((this.t * 40 + i * 13) % 30);
        c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, 5, 0, Math.PI * 2); c.fill();
      }
    }

    drawCarousel(c) {
      const { x, y, r } = CAROUSEL;
      c.fillStyle = "rgba(27,18,32,.2)"; c.beginPath(); c.ellipse(x, y + 12, r + 8, (r + 8) * 0.45, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "#1b1220"; c.lineWidth = 4; c.stroke();
      const rot = this.t * 0.8;
      const horses = [];
      for (let i = 0; i < 6; i++) {
        const a = rot + (i / 6) * Math.PI * 2;
        horses.push({ a, hx: x + Math.cos(a) * (r - 30), hy: y + Math.sin(a) * (r - 30) * 0.42, col: LANE_COLORS[i % 4] });
      }
      horses.sort((a, b) => a.hy - b.hy);
      const drawPoleHorse = (h) => {
        const bob = Math.sin(this.t * 3 + h.a * 3) * 8;
        c.fillStyle = "#d9c06b"; c.fillRect(h.hx - 2, y - 170, 4, h.hy - y + 170);
        c.fillStyle = h.col; c.beginPath(); c.ellipse(h.hx, h.hy - 40 + bob, 22, 12, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(h.hx + 18 * Math.sign(Math.cos(h.a + Math.PI / 2) || 1), h.hy - 56 + bob, 8, 12, 0.4, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#1b1220"; c.fillRect(h.hx - 14, h.hy - 30 + bob, 4, 12); c.fillRect(h.hx + 10, h.hy - 30 + bob, 4, 12);
      };
      horses.forEach(drawPoleHorse);
      c.fillStyle = "#ffb3d1"; c.fillRect(x - 10, y - 170, 20, 170);
      // canopy
      c.fillStyle = "#1b1220"; c.beginPath(); c.ellipse(x, y - 170, r + 10, 34, 0, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2;
        c.fillStyle = i % 2 ? "#ff8cc0" : "#fff";
        c.beginPath(); c.moveTo(x, y - 230); c.lineTo(x + Math.cos(a0) * (r + 10), y - 170 + Math.sin(a0) * 34); c.lineTo(x + Math.cos(a1) * (r + 10), y - 170 + Math.sin(a1) * 34); c.closePath(); c.fill();
      }
      c.fillStyle = "#ff4f9a"; heart(c, x, y - 236, 14); c.fill();
    }

    drawBasket(c) {
      const { x, y } = BASKET;
      c.fillStyle = "rgba(27,18,32,.18)"; c.beginPath(); c.ellipse(x, y + 26, 52, 12, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#e6b98a"; rr(c, x - 48, y - 20, 96, 50, 14); c.fill();
      c.strokeStyle = "#b88456"; c.lineWidth = 3;
      for (let i = -40; i <= 40; i += 12) { c.beginPath(); c.moveTo(x + i, y - 18); c.lineTo(x + i, y + 28); c.stroke(); }
      c.strokeStyle = "#e6b98a"; c.lineWidth = 6; c.beginPath(); c.arc(x, y - 18, 44, Math.PI, 0); c.stroke();
      if (!this.hunt) { this.drawTeddy(c, x - 18, y - 16, 0.7); this.drawTeddy(c, x + 18, y - 18, 0.65); }
      c.fillStyle = "#ff8cc0"; c.beginPath(); c.moveTo(x + 40, y - 20); c.lineTo(x + 54, y - 30); c.lineTo(x + 54, y - 10); c.closePath(); c.fill();
    }

    drawTeddy(c, x, y, s = 1, glow = false) {
      c.save(); c.translate(x, y); c.scale(s, s);
      if (glow) { c.fillStyle = "rgba(255,140,192,.35)"; c.beginPath(); c.arc(0, -22, 34 + Math.sin(this.t * 5) * 4, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = "#b07a55";
      c.beginPath(); c.arc(0, -14, 15, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(0, -36, 13, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(-10, -46, 5.5, 0, Math.PI * 2); c.arc(10, -46, 5.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#f0d2b6"; c.beginPath(); c.ellipse(0, -32, 6, 4.5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#1b1220"; c.beginPath(); c.arc(-5, -39, 1.8, 0, Math.PI * 2); c.arc(5, -39, 1.8, 0, Math.PI * 2); c.arc(0, -33, 1.6, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ff4f9a"; c.beginPath(); c.moveTo(0, -24); c.lineTo(-8, -29); c.lineTo(-8, -19); c.closePath(); c.moveTo(0, -24); c.lineTo(8, -29); c.lineTo(8, -19); c.closePath(); c.fill();
      c.restore();
    }

    drawDoll(c, x, y, dress, ears, walk, seated = false) {
      c.save(); c.translate(x, y);
      c.fillStyle = "rgba(27,18,32,.18)"; c.beginPath(); c.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2); c.fill();
      if (!seated) {
        const l = Math.sin(walk) * 3;
        c.fillStyle = "#fff"; c.fillRect(-8, -16 + Math.min(0, l), 5, 16); c.fillRect(3, -16 + Math.min(0, -l), 5, 16);
        c.fillStyle = "#1b1220"; c.fillRect(-9, -3, 7, 4); c.fillRect(2, -3, 7, 4);
      }
      c.fillStyle = dress; c.beginPath(); c.moveTo(-8, -44); c.lineTo(8, -44); c.lineTo(17, -14); c.lineTo(-17, -14); c.closePath(); c.fill();
      c.fillStyle = "#fff"; c.fillRect(-17, -17, 34, 4);
      c.fillStyle = "#f8e1d4"; c.beginPath(); c.arc(0, -56, 14, 0, Math.PI * 2); c.fill();
      if (ears) { c.fillStyle = "#fff"; c.beginPath(); c.ellipse(-7, -78, 4.5, 12, -0.2, 0, Math.PI * 2); c.ellipse(7, -78, 4.5, 12, 0.2, 0, Math.PI * 2); c.fill(); c.fillStyle = "#ffb3d1"; c.beginPath(); c.ellipse(-7, -78, 2, 8, -0.2, 0, Math.PI * 2); c.ellipse(7, -78, 2, 8, 0.2, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = "#3b2a33"; c.beginPath(); c.arc(0, -60, 14.5, Math.PI, 0); c.fill();
      c.fillStyle = "#1b1220"; c.beginPath(); c.arc(-5, -55, 2.6, 0, Math.PI * 2); c.arc(5, -55, 2.6, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ff9ec7"; c.globalAlpha = 0.7; c.beginPath(); c.arc(-9, -50, 2.6, 0, Math.PI * 2); c.arc(9, -50, 2.6, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
      c.restore();
    }

    drawClubInside(c, cam) {
      // checkered floor
      const T = 80;
      for (let y = 220; y < ROOM.h; y += T) for (let x = 0; x < ROOM.w; x += T) { c.fillStyle = ((x + y) / T) % 2 ? "#1b1220" : "#ffb3d1"; c.fillRect(x, y, T, T); }
      // disco light spots
      for (let i = 0; i < 9; i++) {
        const a = this.t * 0.6 + i * 0.7;
        const sx = 500 + Math.cos(a) * (150 + i * 30), sy = 480 + Math.sin(a * 1.3) * 180;
        c.fillStyle = `${LANE_COLORS[i % 4]}55`; c.beginPath(); c.ellipse(sx, sy, 40, 22, 0, 0, Math.PI * 2); c.fill();
      }
      // back wall
      c.fillStyle = "#2a1630"; c.fillRect(0, 0, ROOM.w, 230);
      for (let x = 0; x < ROOM.w; x += 50) { c.fillStyle = "#331b3b"; c.fillRect(x, 0, 25, 230); }
      // string lights
      c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.beginPath();
      for (let x = 0; x <= ROOM.w; x += 10) c.lineTo(x, 26 + Math.sin(x / 80) * 10); c.stroke();
      for (let x = 20; x < ROOM.w; x += 40) { c.fillStyle = LANE_COLORS[(x / 40) % 4 | 0]; c.globalAlpha = 0.6 + Math.sin(this.t * 4 + x) * 0.4; c.beginPath(); c.arc(x, 30 + Math.sin(x / 80) * 10, 5, 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = 1;
      // stage
      c.fillStyle = "#ff8cc0"; c.fillRect(260, 120, 480, 110);
      c.fillStyle = "#1b1220"; c.fillRect(260, 214, 480, 16);
      c.fillStyle = "#fff"; for (let x = 260; x < 740; x += 24) c.fillRect(x, 216, 12, 6);
      // curtains
      c.fillStyle = "#b3124f";
      for (const side of [0, 1]) {
        c.beginPath();
        const x = side ? 740 : 260, d = side ? -1 : 1;
        c.moveTo(x, 40); c.quadraticCurveTo(x + d * 70, 120, x + d * 20, 230); c.lineTo(x - d * 30, 230); c.lineTo(x - d * 30, 40); c.closePath(); c.fill();
      }
      c.fillStyle = "#1b1220"; c.fillRect(230, 36, 540, 14);
      // speakers
      for (const sx of [180, 760]) {
        c.fillStyle = "#1b1220"; rr(c, sx, 110, 60, 110, 8); c.fill();
        const pulse = 1 + Math.sin(this.t * 11) * 0.06;
        c.fillStyle = "#4a3352"; c.beginPath(); c.arc(sx + 30, 140, 14 * pulse, 0, Math.PI * 2); c.arc(sx + 30, 186, 20 * pulse, 0, Math.PI * 2); c.fill();
      }
      // neon sign
      c.shadowColor = "#ff4f9a"; c.shadowBlur = 16;
      c.fillStyle = "#ffd1e6"; c.font = "800 30px 'Barlow Condensed', 'DM Sans', sans-serif"; c.textAlign = "center";
      c.fillText("♥ KARAOKE ♥", 500, 98);
      c.shadowBlur = 0;
      // disco ball
      const bx = 500, by = 70;
      c.strokeStyle = "#ddd"; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, 0); c.lineTo(bx, by - 18); c.stroke();
      c.fillStyle = "#d8d3e8"; c.beginPath(); c.arc(bx, by - 2, 18, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 10; i++) { c.fillStyle = (i + Math.floor(this.t * 6)) % 3 ? "#fff" : "#a8dcff"; c.fillRect(bx - 14 + (i % 4) * 7, by - 14 + Math.floor(i / 4) * 8, 5, 5); }
      // bar
      c.fillStyle = "#1b1220"; c.fillRect(30, 230, 70, 260);
      c.fillStyle = "#ff8cc0"; c.fillRect(30, 230, 70, 10);
      for (let i = 0; i < 4; i++) { c.fillStyle = "#fff"; rr(c, 48 + (i % 2) * 22, 260 + i * 55, 14, 30, 5); c.fill(); c.fillStyle = "#ffb3d1"; c.fillRect(48 + (i % 2) * 22, 276 + i * 55, 14, 14); }
      c.fillStyle = "#ffd1e6"; c.font = "800 13px 'Barlow Condensed', sans-serif"; c.save(); c.translate(66, 400); c.rotate(-Math.PI / 2); c.fillText("MILK BAR", 0, 0); c.restore();
      // exit door
      c.fillStyle = "#fff"; c.fillRect(430, ROOM.h - 14, 140, 14);
      c.fillStyle = "#1b1220"; c.font = "800 14px 'Barlow Condensed', sans-serif"; c.fillText("EXIT ↓", 500, ROOM.h - 2);

      const items = [];
      for (const tb of TABLES) items.push({ y: tb.y, d: () => {
        c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(tb.x, tb.y + 10, tb.r, tb.r * 0.4, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.ellipse(tb.x, tb.y - 10, tb.r, tb.r * 0.45, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#ff8cc0"; c.beginPath(); c.ellipse(tb.x, tb.y - 10, tb.r * 0.7, tb.r * 0.3, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#fff"; rr(c, tb.x - 6, tb.y - 34, 12, 22, 4); c.fill();
      } });
      const seated = [[120, 430, "#a8dcff", true], [880, 430, "#b8f0d8", false], [290, 640, "#cdb6ff", true], [710, 640, "#ffd59e", false]];
      for (const [sx, sy, col, ears] of seated) items.push({ y: sy + 1, d: () => this.drawDoll(c, sx, sy + Math.abs(Math.sin(this.t * 4 + sx)) * -3, col, ears, 0, true) });
      items.push({ y: MIC.y, d: () => {
        c.fillStyle = "#1b1220"; c.fillRect(MIC.x - 2, MIC.y - 70, 4, 70);
        c.fillRect(MIC.x - 16, MIC.y - 3, 32, 4);
        c.fillStyle = "#d9cfe3"; c.beginPath(); c.arc(MIC.x, MIC.y - 76, 9, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 0.3 + Math.sin(this.t * 4) * 0.2; c.fillStyle = "#ff8cc0";
        c.beginPath(); c.ellipse(MIC.x, MIC.y, 46, 16, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
      } });
      items.push({ y: this.jae.y, d: () => drawJae(c, this.jae.x, this.jae.y, 0.62, this.jae.moving ? this.jae.walk : 0, this.jae.moving ? Math.sin(this.jae.walk) * 2 : 0) });
      items.sort((a, b) => a.y - b.y).forEach((i) => i.d());
    }

    drawBalloons(c) {
      const B = this.bal;
      for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? "#fff4f8" : "#ffd1e6"; c.fillRect((i * this.w) / 12, 0, this.w / 12 + 1, this.h); }
      c.fillStyle = "rgba(27,18,32,.06)"; c.fillRect(0, 0, this.w, this.h);
      for (const b of B.list) {
        c.strokeStyle = "#1b1220"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(b.x, b.y + b.r * 1.15);
        c.quadraticCurveTo(b.x + 8, b.y + b.r * 1.6, b.x, b.y + b.r * 2.2); c.stroke();
        c.fillStyle = b.kind === "gold" ? "#ffd34d" : b.kind === "cry" ? "#1b1220" : b.color;
        c.beginPath(); c.ellipse(b.x, b.y, b.r, b.r * 1.15, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(b.x - 5, b.y + b.r * 1.2); c.lineTo(b.x + 5, b.y + b.r * 1.2); c.lineTo(b.x, b.y + b.r * 1.08); c.fill();
        c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(b.x - b.r * 0.35, b.y - b.r * 0.45, b.r * 0.18, b.r * 0.3, -0.5, 0, Math.PI * 2); c.fill();
        if (b.kind === "cry") {
          c.fillStyle = "#fff"; c.beginPath(); c.arc(b.x - b.r * 0.3, b.y - b.r * 0.1, b.r * 0.14, 0, Math.PI * 2); c.arc(b.x + b.r * 0.3, b.y - b.r * 0.1, b.r * 0.14, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y + b.r * 0.45, b.r * 0.25, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
          c.fillStyle = "#8fd0ff"; c.beginPath(); c.ellipse(b.x - b.r * 0.3, b.y + b.r * 0.2, b.r * 0.08, b.r * 0.16, 0, 0, Math.PI * 2); c.fill();
        } else if (b.kind === "gold") {
          c.fillStyle = "#fff"; c.font = `800 ${b.r * 0.7}px 'Barlow Condensed', sans-serif`; c.textAlign = "center"; c.fillText("+3", b.x, b.y + b.r * 0.25);
        } else { c.fillStyle = "rgba(255,255,255,.8)"; heart(c, b.x, b.y + 4, b.r * 0.3); c.fill(); }
      }
      // HUD
      const top = this.w < 700 ? 74 : 20;
      c.fillStyle = "rgba(27,18,32,.88)"; rr(c, this.w / 2 - 130, top, 260, 54, 18); c.fill();
      c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "800 26px 'Barlow Condensed', 'DM Sans', sans-serif";
      c.fillText(`🎈 ${B.score}    ⏱ ${Math.max(0, Math.ceil(B.time))}`, this.w / 2, top + 36);
      if (B.ready > 0) {
        c.fillStyle = "rgba(27,18,32,.55)"; c.fillRect(0, 0, this.w, this.h);
        c.fillStyle = "#fff"; c.font = "900 64px 'Barlow Condensed', sans-serif"; c.fillText(Math.ceil(B.ready) > 1 ? "Ready?" : "Pop!", this.w / 2, this.h / 2);
        c.font = "600 17px 'DM Sans', sans-serif";
        c.fillText(this.touch ? "Tap the balloons" : "Click the balloons", this.w / 2, this.h / 2 + 40);
        c.fillText("Gold = +3 · Black crying balloon = −3", this.w / 2, this.h / 2 + 66);
      }
    }

    drawKaraoke(c) {
      const K = this.k; if (!K) return;
      const sh = K.shake > 0 ? K.shake * 22 : 0;
      c.save();
      if (sh) c.translate(rand(-sh, sh), rand(-sh, sh));
      this.drawKaraokeInner(c, K);
      c.restore();
    }
    // VIP concert backdrop: sweeping lasers, spotlights and a crowd with glow sticks.
    drawConcertFx(c, t, beat, pulse) {
      const W = this.w, H = this.h;
      c.save();
      c.globalCompositeOperation = "lighter";
      const cols = ["#ffd34d", "#ff4f9a", "#7fe3ff", "#b8f0d8", "#cdb6ff", "#ff9a6b"];
      const origins = [[W * 0.06, H], [W * 0.94, H], [W * 0.3, 0], [W * 0.7, 0], [0, H * 0.45], [W, H * 0.45]];
      origins.forEach(([ox, oy], i) => {
        const base = Math.atan2(H * 0.45 - oy, W / 2 - ox);
        const a = base + Math.sin(t * (0.7 + i * 0.13) + i * 1.3) * 0.55;
        const len = Math.hypot(W, H) * 1.2, spread = 0.012 + pulse * 0.01;
        const g = c.createLinearGradient(ox, oy, ox + Math.cos(a) * len, oy + Math.sin(a) * len);
        g.addColorStop(0, cols[i] + "cc"); g.addColorStop(1, cols[i] + "00");
        c.fillStyle = g;
        c.beginPath(); c.moveTo(ox, oy);
        c.lineTo(ox + Math.cos(a - spread) * len, oy + Math.sin(a - spread) * len);
        c.lineTo(ox + Math.cos(a + spread) * len, oy + Math.sin(a + spread) * len);
        c.closePath(); c.fill();
      });
      // spotlight cones
      for (let i = 0; i < 3; i++) {
        const x = W * (0.25 + i * 0.25) + Math.sin(t * 0.8 + i * 2) * W * 0.12;
        const g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, "rgba(255,240,200,.18)"); g.addColorStop(1, "rgba(255,240,200,0)");
        c.fillStyle = g;
        c.beginPath(); c.moveTo(W * (0.25 + i * 0.25) - 10, 0); c.lineTo(x - 120, H); c.lineTo(x + 120, H); c.lineTo(W * (0.25 + i * 0.25) + 10, 0); c.fill();
      }
      c.restore();
      // sparkling stars
      for (let i = 0; i < 24; i++) {
        const tw = 0.5 + Math.sin(t * 3 + i * 2.1) * 0.5;
        c.globalAlpha = tw * 0.8; c.fillStyle = "#fff";
        star(c, hash(i * 3.3) * W, hash(i * 8.1) * H * 0.5, 3 + tw * 2, 1.2, 4); c.fill();
      }
      c.globalAlpha = 1;
      // crowd silhouettes with glow sticks
      const n = Math.ceil(W / 38);
      for (let i = 0; i < n; i++) {
        const x = i * 38 + 19 + (i % 2) * 6, jump = Math.abs(Math.sin(beat * Math.PI + i)) * 10 * (0.4 + pulse);
        const y = H - 18 - (i % 3) * 8 - jump;
        c.fillStyle = "#0b0610";
        c.beginPath(); c.arc(x, y - 26, 13, 0, Math.PI * 2); c.fill();
        rr(c, x - 17, y - 14, 34, 60, 14); c.fill();
        if (i % 2 === 0) {
          const a = -Math.PI / 2 + Math.sin(beat * Math.PI + i) * 0.6;
          c.save(); c.globalCompositeOperation = "lighter";
          c.strokeStyle = cols[i % cols.length]; c.lineWidth = 5; c.lineCap = "round";
          c.shadowColor = cols[i % cols.length]; c.shadowBlur = 12;
          c.beginPath(); c.moveTo(x + 12, y - 14); c.lineTo(x + 12 + Math.cos(a) * 30, y - 14 + Math.sin(a) * 30); c.stroke();
          c.restore();
        }
      }
    }
    drawKaraokeInner(c, K) {
      const S = K.song, def = S.def, t = this.songTime(), L = this.laneGeom(), W = this.w, H = this.h;
      // background: stage glow
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, K.vip || K.premium ? "#2b1450" : "#2a1630"); g.addColorStop(1, K.vip || K.premium ? "#07040f" : "#140b18");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const beat = t / S.spb, pulse = t > 0 ? Math.pow(1 - (beat % 1), 3) : 0;
      const rg = c.createRadialGradient(W / 2, H * 0.1, 10, W / 2, H * 0.1, H * 0.9);
      rg.addColorStop(0, `${def.color}${Math.round(60 + pulse * 60).toString(16).padStart(2, "0")}`); rg.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
      if (K.vip || K.premium) this.drawConcertFx(c, t, beat, pulse);
      // curtains on wide screens
      if (W > 760) {
        c.fillStyle = "#7d0e3a";
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(110, H * 0.4, 50, H); c.lineTo(0, H); c.fill();
        c.beginPath(); c.moveTo(W, 0); c.quadraticCurveTo(W - 110, H * 0.4, W - 50, H); c.lineTo(W, H); c.fill();
      }
      // lanes
      for (let i = 0; i < 4; i++) {
        const x = L.x0 + i * L.lw;
        c.fillStyle = K.held[i] ? `${LANE_COLORS[i]}33` : "rgba(255,255,255,.04)";
        c.fillRect(x + 2, L.topY - 30, L.lw - 4, H - L.topY + 30);
        c.fillStyle = "rgba(255,255,255,.08)"; c.fillRect(x, L.topY - 30, 2, H);
      }
      // hit pads
      for (let i = 0; i < 4; i++) {
        const cx = L.x0 + (i + 0.5) * L.lw, r = Math.min(L.lw * 0.38, 38);
        c.fillStyle = K.held[i] ? LANE_COLORS[i] : "rgba(255,255,255,.1)";
        c.strokeStyle = LANE_COLORS[i]; c.lineWidth = 4;
        c.beginPath(); c.arc(cx, L.hitY, r + K.flash[i] * 30, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = K.held[i] ? "#1b1220" : "#fff"; c.font = `800 ${Math.round(r * 0.75)}px 'Barlow Condensed', sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(this.touch ? ["♥", "♪", "★", "✿"][i] : LANE_KEYS[i], cx, L.hitY + 1);
        c.textBaseline = "alphabetic";
      }
      // notes
      const span = L.hitY - L.topY;
      const yOf = (time) => L.hitY - ((time - t) / def.travel) * span;
      for (const n of S.notes) {
        if (n.time - t > def.travel * 1.05) break;
        if (n.result && n.result !== "miss" && !n.holding) continue;
        if (n.hold && n.end < t - 0.2) continue;
        if (!n.hold && n.time < t - 0.35) continue;
        const cx = L.x0 + (n.lane + 0.5) * L.lw, r = Math.min(L.lw * 0.34, 32);
        const col = LANE_COLORS[n.lane];
        const missed = n.result === "miss" || n.broken;
        if (n.hold) {
          const y0 = n.holding ? L.hitY : yOf(n.time), y1 = Math.max(L.topY - 30, yOf(n.end));
          c.fillStyle = missed ? "rgba(140,120,150,.4)" : `${col}aa`;
          rr(c, cx - r * 0.45, y1, r * 0.9, Math.max(0, y0 - y1), r * 0.45); c.fill();
          if (n.holding) continue;
        }
        const y = yOf(n.time);
        if (y < L.topY - 40) continue;
        c.globalAlpha = missed ? 0.35 : 1;
        if (K.vip) {
          // diamond notes with a golden rim and a glint
          c.fillStyle = col; c.beginPath(); c.moveTo(cx, y - r * 1.1); c.lineTo(cx + r, y); c.lineTo(cx, y + r * 1.1); c.lineTo(cx - r, y); c.closePath(); c.fill();
          c.strokeStyle = "#ffd34d"; c.lineWidth = 3; c.stroke();
          c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.moveTo(cx, y - r * 1.1); c.lineTo(cx + r * 0.45, y - r * 0.1); c.lineTo(cx, y); c.lineTo(cx - r * 0.45, y - r * 0.1); c.closePath(); c.fill();
          c.fillStyle = "#fff"; c.globalAlpha *= 0.5 + Math.sin(this.t * 10 + n.time) * 0.5; star(c, cx + r * 0.35, y - r * 0.5, 5, 1.5, 4); c.fill();
        } else {
          c.fillStyle = col; c.beginPath(); c.arc(cx, y, r, 0, Math.PI * 2); c.fill();
          c.strokeStyle = "#1b1220"; c.lineWidth = 3; c.stroke();
          c.fillStyle = "#fff"; heart(c, cx, y + 3, r * 0.42); c.fill();
        }
        c.globalAlpha = 1;
      }
      // Jae singing at the top
      const jy = Math.min(L.topY - 50, 210), jx = W < 640 ? 54 : L.x0 - 80;
      if (W >= 420) drawJae(c, jx, jy + 40, W < 640 ? 0.5 : 0.75, 0, K.bounce * 8 + Math.sin(this.t * 6) * 1.5, this.look());
      // lyrics box
      const line = S.lines.find((l) => t < l.end + 0.2 && t > l.start - 1.6) || S.lines.find((l) => l.start > t);
      const ly = this.w < 700 ? 92 : 64;
      if (line) {
        c.font = `800 ${W < 560 ? 20 : 28}px 'DM Sans', sans-serif`;
        const parts = line.syl.map((s, i) => {
          const join = s.text.endsWith("-");
          return { text: join ? s.text.slice(0, -1) : s.text + (i < line.syl.length - 1 ? " " : ""), s };
        });
        const total = parts.reduce((a, p) => a + c.measureText(p.text).width, 0);
        const scale = total > W - 24 ? (W - 24) / total : 1;
        c.save(); c.translate(W / 2, ly); c.scale(scale, scale); c.translate(-W / 2, -ly);
        let x = W / 2 - total / 2;
        c.textAlign = "left";
        for (const p of parts) {
          const w = c.measureText(p.text).width;
          const done = t >= p.s.end, active = t >= p.s.time && t < p.s.end;
          c.fillStyle = done ? "#ff8cc0" : "rgba(255,244,248,.85)";
          if (active) {
            const f = clamp((t - p.s.time) / (p.s.end - p.s.time), 0, 1);
            c.fillStyle = "rgba(255,244,248,.85)"; c.fillText(p.text, x, ly);
            c.save(); c.beginPath(); c.rect(x, ly - 40, w * f, 60); c.clip(); c.fillStyle = "#ff4f9a"; c.fillText(p.text, x, ly); c.restore();
          } else c.fillText(p.text, x, ly);
          x += w;
        }
        c.restore();
        const next = S.lines[S.lines.indexOf(line) + 1];
        if (next) {
          c.font = `600 ${W < 560 ? 14 : 18}px 'DM Sans', sans-serif`; c.fillStyle = "rgba(255,244,248,.45)"; c.textAlign = "center";
          c.fillText(next.syl.map((s, i) => (s.text.endsWith("-") ? s.text.slice(0, -1) : s.text + (i < next.syl.length - 1 ? " " : ""))).join(""), W / 2, ly + 32, W - 20);
        }
      } else if (t > 0 && t < S.length) {
        c.font = "700 20px 'DM Sans', sans-serif"; c.fillStyle = "rgba(255,244,248,.6)"; c.textAlign = "center"; c.fillText("♪ ♫ ♪", W / 2, ly);
      }
      // stats
      c.textAlign = "right"; c.fillStyle = "#fff"; c.font = "800 22px 'Barlow Condensed', sans-serif";
      const sx = W - 16, sy = this.w < 700 ? ly + 66 : 130;
      c.fillText(`${K.score}`, sx, sy);
      c.font = "600 13px 'DM Sans', sans-serif"; c.fillStyle = "rgba(255,244,248,.7)";
      c.fillText(`${Math.round(K.acc * 100)}% · combo ${K.combo}`, sx, sy + 18);
      c.textAlign = "left"; c.fillStyle = "rgba(255,244,248,.8)"; c.font = "700 13px 'DM Sans', sans-serif";
      c.fillText(`${def.emoji} ${def.title} · ${def.diff}`, 16, sy + 18);
      // progress bar
      const prog = clamp(t / S.length, 0, 1);
      c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(0, H - 6, W, 6);
      c.fillStyle = def.color; c.fillRect(0, H - 6, W * prog, 6);
      // judgement
      if (K.judge) {
        c.globalAlpha = clamp(K.judge.t * 2.2, 0, 1);
        c.fillStyle = K.judge.color; c.textAlign = "center";
        c.font = `900 ${34 + (0.6 - K.judge.t) * 20}px 'Barlow Condensed', sans-serif`;
        c.fillText(K.judge.label, W / 2, L.hitY - span * 0.45);
        if (K.combo >= 5) { c.font = "800 18px 'DM Sans', sans-serif"; c.fillStyle = "#fff"; c.fillText(`${K.combo} combo`, W / 2, L.hitY - span * 0.45 + 26); }
        c.globalAlpha = 1;
      }
      // count-in
      if (t < 0) {
        const n = Math.ceil(-t);
        c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "900 90px 'Barlow Condensed', sans-serif";
        c.fillText(n > 3 ? "" : n, W / 2, H * 0.52);
        c.font = "600 16px 'DM Sans', sans-serif"; c.fillStyle = "rgba(255,244,248,.85)";
        c.fillText(this.touch ? "Tap the lanes when a heart hits the circle" : "Press D F J K (or ← ↓ ↑ →) when a heart hits the circle", W / 2, H * 0.52 + 36, W - 24);
        if (def.holds) c.fillText("Long tail? Hold the key or your finger down!", W / 2, H * 0.52 + 60, W - 24);
      }
    }
  }

  // ---------- Overlay ----------
  let game = null, overlay = null;

  function songCard(id) {
    const s = SONGS[id];
    return `
      <button type="button" class="jw-song${s.price ? " is-premium" : ""}" data-song="${id}" style="--song:${s.color}">
        <span class="jw-song-emoji">${s.emoji}</span>
        <span class="jw-song-body">
          <b>${s.title}</b>
          <em>${s.price ? "✨ PREMIUM · " : ""}${s.kind} · <strong>${s.diff}</strong></em>
          <span>${s.desc}</span>
          <small data-best-${id}></small>
        </span>
        <span class="jw-song-go">${s.price ? `🪙 ${s.price} ▶` : "Sing ▶"}</span>
      </button>`;
  }

  function openJae() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.className = "jw-overlay";
    overlay.dataset.mode = "intro";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Jae in Dollhouse Town");
    overlay.innerHTML = `
      <canvas class="jw-canvas" aria-label="Dollhouse Town. Walk with WASD or the arrow keys, E to interact."></canvas>
      <div class="jw-hud jw-top">
        <div class="jw-who">
          <svg viewBox="0 0 150 140" aria-hidden="true">${window.JAE_CARD_SVG}</svg>
          <div><div class="jw-name">JAE <small>· <span data-place>Dollhouse Town</span></small></div><div class="jw-stars"><span data-stars>★ 0</span> · <span class="jw-coins" data-coins>🪙 0</span></div></div>
        </div>
        <div class="jw-lvl" data-xp-wrap><b data-level>Lv 1</b><span class="jw-xpbar"><i data-xpbar></i></span></div>
        <div class="jw-actions">
          <button type="button" class="jw-chip" data-act="quit-activity" hidden>Stop hunt</button>
          <button type="button" data-act="mute" aria-label="Sound off">🔊</button>
          <button type="button" data-act="pause">Pause</button>
          <button type="button" data-act="close" aria-label="Back to Crossy Worlds">✕</button>
        </div>
      </div>
      <button type="button" class="jw-action" data-act="interact" hidden>Action</button>

      <div class="jw-panel jw-intro">
        <svg class="jw-portrait" viewBox="0 0 150 140" aria-hidden="true">${window.JAE_CARD_SVG}</svg>
        <p class="jw-eyebrow">NEW CHARACTER · OPEN MAP</p>
        <h2>Jae in Dollhouse Town</h2>
        <p class="jw-lead">Jae is a singer with half-black, half-pink hair and big doll eyes. She lives in Dollhouse Town: a pastel doll world full of toy blocks, milk bottles, dollhouses and a carousel. Roam freely, play activities, earn XP and coins and buy cute things in the shop:</p>
        <div class="jw-cards">
          <div><b>🎤 Karaoke club</b><span>Walk through the pink door of Club Lullaby, head to the microphone and choose from ${SONG_IDS.length} songs: from waltz and pop to disco, rock, lo-fi and synth. Two golden premium songs cost coins and come with full concert effects.</span></div>
          <div><b>🧸 Teddy Hunt</b><span>Start at the teddy basket and find 8 lost teddies before time runs out.</span></div>
          <div><b>🎈 Balloon Stand</b><span>Pop as many balloons as you can in 30 seconds. Gold = +3, watch out for the crying balloons!</span></div>
          <div><b>🧩 Doll Memory · 🍼 Milk Bottles · 🧱 Block Tower</b><span>Find the 8 pairs in the dollhouse, catch milk bottles in the nursery and build the tallest J-A-E tower.</span></div>
          <div><b>🪙 Wish Toss · 🧁 Cupcake Rush · 🎠 Pony Melody</b><span>Toss coins into the floating wish ring at the fountain, bake orders in the Cupcake Café and repeat the melody of the carousel ponies.</span></div>
          <div><b>🛍️ Candy Shop</b><span>Buy dresses, hats, effects, pets and boosts with your coins.</span></div>
          <div><b>💎 VIP District (east)</b><span>Exclusive, costs coins: VIP Star Concert, Haunted Dollhouse, Dream Balloon Flight, Starlight Runway and Crystal Cave. Follow the golden paths through the VIP gate — the minimap shows the way.</span></div>
        </div>
        <ul class="jw-controls">
          <li>💻 <kbd>WASD</kbd>/<kbd>←↑↓→</kbd> walk · <kbd>E</kbd> or <kbd>space</kbd> interact · <kbd>M</kbd> minimap · karaoke: <kbd>D</kbd><kbd>F</kbd><kbd>J</kbd><kbd>K</kbd></li>
          <li>📱 Drag your finger to walk · tap the big button · karaoke: tap the 4 lanes</li>
        </ul>
        <div class="jw-row">
          <button type="button" class="jw-primary" data-act="start">Enter Dollhouse Town</button>
          <button type="button" class="jw-ghost" data-act="close">Back to Crossy Worlds</button>
        </div>
      </div>

      <div class="jw-panel jw-songs">
        <p class="jw-eyebrow">CLUB LULLABY · KARAOKE</p>
        <h2>Pick your song</h2>
        <p class="jw-lead">Hearts fall down. Hit them right as they touch the circle and Jae sings along!</p>
        <p class="jw-shop-msg" data-song-msg aria-live="polite"></p>
        <div class="jw-song-list">${SONG_IDS.map(songCard).join("")}</div>
        <div class="jw-keys" aria-label="Keys">
          <span style="--k:#ff8cc0"><kbd>D</kbd> ←</span><span style="--k:#a8dcff"><kbd>F</kbd> ↓</span><span style="--k:#b8f0d8"><kbd>J</kbd> ↑</span><span style="--k:#cdb6ff"><kbd>K</kbd> →</span>
        </div>
        <p class="jw-note">📱 On your phone: tap the 4 coloured lanes with your thumbs. For long notes, keep your finger down.</p>
        <div class="jw-row"><button type="button" class="jw-ghost" data-act="leave-song">Back to the club</button></div>
      </div>

      <div class="jw-panel jw-paused">
        <h2>Paused</h2>
        <div class="jw-row">
          <button type="button" class="jw-primary" data-act="resume">Resume</button>
          <button type="button" class="jw-ghost" data-act="leave">Stop activity</button>
          <button type="button" class="jw-ghost" data-act="close">Back to Crossy Worlds</button>
        </div>
      </div>

      <div class="jw-panel jw-shop">
        <p class="jw-eyebrow">DOLLHOUSE TOWN · CANDY SHOP</p>
        <h2>Candy Shop</h2>
        <div class="jw-shop-head">
          <canvas class="jw-preview" data-shop-preview width="300" height="300" aria-label="Preview of Jae"></canvas>
          <div class="jw-shop-stats">
            <b data-shop-coins>🪙 0</b>
            <span data-shop-level>Level 1</span>
            <small data-shop-boosts></small>
          </div>
        </div>
        <div class="jw-tabs" role="tablist">${SHOP_TABS.map(([id, label]) => `<button type="button" data-tab="${id}">${label}</button>`).join("")}</div>
        <p class="jw-shop-msg" data-shop-msg aria-live="polite"></p>
        <div class="jw-shop-list" data-shop-list></div>
        <div class="jw-row"><button type="button" class="jw-ghost" data-act="close-shop">Back to Dollhouse Town</button></div>
      </div>

      <div class="jw-panel jw-vip" data-vip-panel>
        <p class="jw-eyebrow">VIP DISTRICT · EXCLUSIVE</p>
        <div class="jw-vip-emoji" data-vip-emoji></div>
        <h2 data-vip-title></h2>
        <p class="jw-lead" data-vip-desc></p>
        <ul class="jw-vip-fx" data-vip-fx></ul>
        <p class="jw-vip-meta"><b data-vip-price></b> · You have <b data-vip-coins></b> <small data-vip-best></small></p>
        <div class="jw-row">
          <button type="button" class="jw-primary" data-act="vip-play">Play</button>
          <button type="button" class="jw-ghost" data-act="vip-back">Back</button>
        </div>
      </div>

      <div class="jw-panel jw-result">
        <p class="jw-eyebrow" data-res-eyebrow></p>
        <div class="jw-big-stars" data-res-stars></div>
        <h2 data-res-title></h2>
        <p class="jw-lead" data-res-text></p>
        <div class="jw-reward" data-res-reward hidden></div>
        <div class="jw-row">
          <button type="button" class="jw-primary" data-act="res-primary"></button>
          <button type="button" class="jw-ghost" data-act="res-secondary"></button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    document.documentElement.classList.add("jw-open");
    game = new JaeGame(overlay);
    overlay.querySelector("[data-act=leave]").addEventListener("click", () => game.leaveActivity());
    overlay.querySelector("[data-act=start]").focus();
  }

  function closeJae() {
    if (!overlay) return;
    game?.destroy();
    game = null;
    overlay.remove();
    overlay = null;
    document.documentElement.classList.remove("jw-open");
  }

  window.addEventListener("jae:open", openJae);
  if (location.hash === "#jae") {
    const tryOpen = () => (document.body ? openJae() : setTimeout(tryOpen, 50));
    setTimeout(tryOpen, 300);
  }
})();
