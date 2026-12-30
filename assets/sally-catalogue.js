/*
 * Sally's catalogus-uitbreiding: twee kleuruitvoeringen per object, vijf nieuwe objecten en
 * de koppeling "welke reparatie speelt welk object vrij" (alleen in de verlaten slaapkamer).
 * Wordt vóór sally-bedroom.js geladen; sally-bedroom.js roept `extend(DEFS, helpers)` aan.
 *
 * Kleurvarianten zijn geen losse objecten: een geplaatst object heeft `c: 0|1`. Variant 0 is
 * het originele ontwerp, variant 1 herkleurt dezelfde geometrie via `tint(type, 1)`.
 */
(() => {
  "use strict";
  const SK = window.SallyKit;
  if (!SK) return;
  const { TAU, rgb, push, pop, mmul, mT, mRZ, rbox, ell, cyl, disc, discXY, glow } = SK;

  /* ---------------------------------------------------------------- herkleuren */
  const toHsl = ([r, g, b]) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, Math.min(1, s), l];
  };
  const fromHsl = (h, s, l) => {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  };
  const PAL = {
    blue: { hue: 212, sat: 0.9, cream: "#dcedff", swatch: "#8cc4ff" },
    lila: { hue: 263, sat: 0.85, cream: "#ece3ff", swatch: "#b79cff" },
    mint: { hue: 155, sat: 0.7, cream: "#dcf7ea", swatch: "#8fdcc0" },
    yellow: { hue: 46, sat: 0.95, cream: "#fff3c4", swatch: "#ffd95e" },
  };
  const BOOKS_LILA = { "#ff8fb3": "#9b7be8", "#7fd0ff": "#d4c6ff", "#ffd36b": "#fff0a8", "#b79cff": "#7fb8ff", "#8ee6a8": "#c9a6ff", "#ff9a8a": "#8f9cf0", "#ffc2d6": "#e6dcff" };

  // [naam variant 0, staaltje 0, naam variant 1, palet, extra {uit: naar}, extra opties]
  const V = (a, sa, b, pal, special = {}, opt = {}) => ({ names: [a, b], pal, special, opt, swatches: [sa, opt.swatch || PAL[pal].swatch] });
  const VARIANTS = {
    bed: V("Roze", "#ffb3cb", "Lichtblauw", "blue"),
    nightstand: V("Crème", "#fff3e4", "Lila", "lila"),
    wardrobe: V("Crème & roze", "#fff3e4", "Mint", "mint"),
    vanity: V("Crème", "#fff3e4", "Lila", "lila"),
    stool: V("Roze", "#ffa6c1", "Geel", "yellow"),
    desk: V("Crème", "#fff3e4", "Lichtblauw", "blue"),
    chair: V("Roze", "#ffa6c1", "Blauw", "blue"),
    bookcase: V("Crème", "#fff3e4", "Lila", "lila", BOOKS_LILA),
    bench: V("Aardbei", "#ff9fbd", "Mint", "mint"),
    tea_table: V("Roze", "#ffb8cf", "Lichtblauw", "blue"),
    bookcase_small: V("Wit", "#fffaf3", "Lila", "lila", { ...BOOKS_LILA, "#fffaf3": "#c9b3ff", "#f3e6da": "#b096ec" }),
    rug_cloud: V("Wit", "#fff7ee", "Lila & geel", "lila", { "#fff7ee": "#dcd0ff", "#f1dfcc": "#b9a3f0", "#ffa6c1": "#fff0a8" }),
    rug_round: V("Roze", "#ffb8cf", "Blauw", "blue"),
    rug_gingham: V("Roze", "#ffb3cb", "Mint", "mint"),
    rug_flower: V("Roze", "#ffb3cb", "Geel & lila", "yellow", { "#ffb3cb": "#ffe58c", "#ffd0e0": "#fff4bf", "#fff3b0": "#b79cff", "#9edfa8": "#b79cff" }),
    plant_big: V("Crème pot", "#fff3e4", "Donkerroze pot", "blue", { "#fff3e4": "#e0558a" }, { swatch: "#e0558a" }),
    plant_small: V("Witte bloemen", "#fffafa", "Lila bloemen", "lila", { "#fffafa": "#a987ff", "#fff3e4": "#d9ccff" }),
    floor_lamp: V("Roze", "#ffc2d6", "Lichtblauw", "blue", { "#fff1df": "#cfe6ff", "#ffe3ec": "#b3d6ff" }),
    lamp_strawberry: V("Aardbei", "#ff6c86", "Bosbes", "lila"),
    teddy: V("Honing", "#e0b088", "Lila", "lila", { "#e0b088": "#b9a0ea", "#f6dcc0": "#eee6ff", "#ff8fb3": "#ffd95e" }),
    cat: V("Wit", "#fffafa", "Lichtblauw", "blue", { "#fffafa": "#b9dcff" }),
    bunny: V("Roze-wit", "#fff4f8", "Lila", "lila", { "#fff4f8": "#d3c0ff" }),
    cushion: V("Rood", "#ff5c73", "Geel", "yellow", { "#ff5c73": "#ffd02e", "#ffe27a": "#fffafa" }),
    books: V("Pastelmix", "#ff8fb3", "Lilamix", "lila", BOOKS_LILA),
    vase: V("Roze vaas", "#ffd9e6", "Blauwe vaas", "blue", { "#ffd9e6": "#6fb4ff", "#fffafa": "#fff0a8" }),
    basket: V("Riet & roze", "#e8c08d", "Wit & paars", "lila", { "#e8c08d": "#fbf7ff", "#d6a46d": "#a987ff" }),
    jar: V("Roze", "#ff9fbd", "Mint", "mint", { "#ffe9f1": "#dcf7ea" }),
    frame_strawberry: V("Aardbei", "#ffc9d9", "Blauwe bes", "blue", { "#e9a463": "#fffaf3" }),
    frame_bow: V("Roze strik", "#ffe3ec", "Lila strik", "lila", { "#e9a463": "#fffaf3" }),
    frame_sally: V("Roze", "#fff3f6", "Mint", "mint", { "#e9a463": "#fffaf3" }),
    shelf_books: V("Pastel", "#ff8fb3", "Lila", "lila", { ...BOOKS_LILA, "#e9b27d": "#a987ff" }),
    shelf_plush: V("Crème", "#fff3e4", "Lichtblauw", "blue", { "#fffafa": "#b9dcff", "#e9b27d": "#7fb8ff" }),
    shelf_plant: V("Crème", "#fff3e4", "Donkerroze", "blue", { "#fff3e4": "#e0558a", "#e9b27d": "#b9356a" }, { swatch: "#e0558a" }),
    clock: V("Roze", "#ff9fbd", "Lichtblauw", "blue"),
    garland: V("Warm", "#ffd36b", "Lila & mint", "lila", { "#ffd36b": "#b794ff", "#ff8fb3": "#74e6b8", "#9ee6ff": "#ff8fd8", "#fff0b0": "#dcc8ff" }),
    mirror_wall: V("Roze", "#ff9fbd", "Geel", "yellow", { "#e6f6ff": "#fffbe8" }),
    window: V("Roze gordijnen", "#ffb3cb", "Blauwe gordijnen", "blue"),
    wall_lamp: V("Roze", "#ff9fbd", "Lila", "lila", { "#fff1df": "#eadfff" }),
    wreath: V("Roze bloemen", "#ff9fbd", "Wit & paars", "lila", { "#ff9fbd": "#9b6ee8", "#fffafa": "#ffffff", "#ff6f9f": "#7d4fd0" }),
  };

  /** Kleurfunctie voor (type, variant); `null` voor het originele ontwerp. */
  const tintCache = new Map();
  function tint(type, c) {
    const v = VARIANTS[type];
    if (!c || !v) return null;
    let f = tintCache.get(type);
    if (f) return f;
    const pal = PAL[v.pal];
    const special = new Map(Object.entries(v.special).map(([from, to]) => [rgb(from).join(), rgb(to)]));
    const cream = rgb(pal.cream);
    f = (color) => {
      const c3 = rgb(color), s = special.get(c3.join());
      if (s) return s;
      const [h, sat, l] = toHsl(c3);
      if ((h >= 318 || h <= 14 || (h <= 20 && l > 0.6)) && sat > 0.3) return fromHsl(pal.hue, sat * pal.sat, l);
      if (h > 14 && h <= 55 && l > 0.86) return cream.map((x) => x * Math.min(1, 0.4 + l * 0.62));
      return c3;
    };
    tintCache.set(type, f);
    return f;
  }
  /** Herkleur een nog niet gebakken SallyKit-object (vlakken, lijnen en gloed; omlijning blijft). */
  function recolor(o, type, c) {
    const f = tint(type, c);
    if (!f) return;
    for (const face of o.faces) face.c = f(face.c);
    for (const l of o.lines) l.color = f(l.color);
    for (const g of o.glows) g.color = SK.hex(f(g.color));
  }

  /* ---------------------------------------------------------------- vrijspelen */
  // reparatie-id -> objecten die daarna in de verlaten slaapkamer geplaatst mogen worden
  const UNLOCKS = {
    webs: ["garland", "window"],
    bugs: ["basket", "clock"],
    boxes: ["books"],
    deepclean: ["teddy", "cat", "bunny", "cushion", "jar"],
    floor: ["rug_cloud", "rug_round", "rug_gingham", "rug_flower"],
    walls: ["frame_strawberry", "frame_bow", "frame_sally", "wreath", "mirror_wall"],
    ceiling: ["floor_lamp", "lamp_strawberry", "wall_lamp"],
    furniture: ["bed", "nightstand", "wardrobe", "vanity", "stool", "desk", "chair", "bookcase", "bench", "tea_table", "bookcase_small"],
    plants: ["plant_big", "plant_small", "vase"],
    decor: ["shelf_books", "shelf_plush", "shelf_plant"],
  };
  const repairFor = (type) => Object.keys(UNLOCKS).find((k) => UNLOCKS[k].includes(type)) || null;

  /* ---------------------------------------------------------------- vijf nieuwe objecten */
  const NEW_IDS = ["rug_flower", "wall_lamp", "wreath", "tea_table", "bookcase_small"];
  function extend(DEFS, { books, heart }) {
    Object.assign(DEFS, {
      rug_flower: { name: "Bloemenkleed", emoji: "🌸", cat: "floor", rug: true, w: 3.8, d: 3.8, h: 0.06, top: 0.06, build(o) {
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; disc(o, Math.cos(a) * 1.15, 0.02 + i * 0.0006, Math.sin(a) * 1.15, 0.78, 0.78, "#ffb3cb", 8, 20); }
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; disc(o, Math.cos(a) * 1.15, 0.03, Math.sin(a) * 1.15, 0.5, 0.5, "#ffd0e0", 8, 18); }
        disc(o, 0, 0.04, 0, 0.95, 0.95, "#fff3b0", 8, 22);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5; disc(o, Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5, 0.12, 0.12, "#9edfa8", 8, 9); }
      } },
      tea_table: { name: "Theetafeltje", emoji: "🫖", cat: "furniture", w: 1.6, d: 1.6, h: 1.25, top: 0.86, solid: true, build(o) {
        cyl(o, 0, 0.05, 0, 0.45, 0.1, "#fff3e4", { seg: 14 }); cyl(o, 0, 0.42, 0, 0.1, 0.68, "#fff3e4", { seg: 8 });
        cyl(o, 0, 0.8, 0, 0.8, 0.12, "#ffb8cf", { seg: 18 }); cyl(o, 0, 0.865, 0, 0.62, 0.02, "#fffafa", { seg: 18, noOutline: true });
        ell(o, -0.18, 1.05, 0, 0.21, 0.18, 0.21, "#ffd0e0", { lat: 5, lon: 10 }); ell(o, -0.18, 1.24, 0, 0.06, 0.05, 0.06, "#ff8fb3", { lat: 3, lon: 6 });
        push(o, mmul(mT(0.07, 1.07, 0), mRZ(-0.7))); cyl(o, 0, 0.04, 0, 0.035, 0.2, "#ffd0e0", { seg: 6 }); pop(o);
        for (const [x, z] of [[0.35, 0.22], [0.28, -0.3]]) { cyl(o, x, 0.9, z, 0.16, 0.03, "#fff3e4", { seg: 12, noOutline: true }); cyl(o, x, 0.99, z, 0.09, 0.15, "#ff9fbd", { seg: 10, rt: 0.11 }); }
      } },
      bookcase_small: { name: "Klein boekenkastje", emoji: "📔", cat: "furniture", w: 1.7, d: 0.7, h: 1.55, top: 1.52, solid: true, build(o) {
        for (const s of [-1, 1]) rbox(o, s * 0.8, 0, 0, 0.1, 1.45, 0.7, "#fffaf3", { r: 0.03 });
        rbox(o, 0, 0, -0.31, 1.7, 1.45, 0.07, "#f3e6da", { r: 0.02, noOutline: true });
        for (const y of [0, 0.68]) rbox(o, 0, y, 0, 1.64, 0.09, 0.68, "#fffaf3", { r: 0.03 });
        rbox(o, 0, 1.4, 0, 1.8, 0.12, 0.78, "#fffaf3", { r: 0.05 });
        books(o, -0.7, 0.09, -0.02, 7, 21.7); books(o, -0.7, 0.77, -0.02, 4, 33.1);
        heart(o, 0.45, 1.08, 0.1, "#ff7a9c"); ell(o, 0.45, 0.87, 0.05, 0.16, 0.11, 0.16, "#ffb3cb", { lat: 4, lon: 8 });
      } },
      wall_lamp: { name: "Wandlamp", emoji: "🏮", cat: "wall", wall: true, w: 0.9, h: 1.2, v: 3.0, build(o) {
        cyl(o, 0, -0.2, 0.05, 0.24, 0.08, "#ff9fbd", { axis: "z", seg: 14 });
        cyl(o, 0, -0.2, 0.25, 0.045, 0.4, "#ffe27a", { axis: "z", seg: 6 });
        cyl(o, 0, -0.1, 0.45, 0.045, 0.24, "#ffe27a", { seg: 6 });
        cyl(o, 0, 0.24, 0.45, 0.38, 0.46, "#fff1df", { seg: 12, rt: 0.22 });
        cyl(o, 0, 0.0, 0.45, 0.39, 0.07, "#ff9fbd", { seg: 12, noOutline: true });
        ell(o, 0, 0.5, 0.45, 0.08, 0.07, 0.08, "#ff9fbd", { lat: 3, lon: 7 });
        glow(o, 0, 0.1, 0.6, 2.0, "#fff0b8", 0.36);
      } },
      wreath: { name: "Bloemenkrans", emoji: "🌺", cat: "wall", wall: true, w: 1.3, h: 1.5, v: 2.9, build(o) {
        for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; ell(o, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.08, 0.15, 0.15, 0.07, i % 2 ? "#7bd18c" : "#5fbf78", { lat: 3, lon: 7, noOutline: true }); }
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + 0.35, x = Math.cos(a) * 0.5, y = Math.sin(a) * 0.5;
          for (let p = 0; p < 5; p++) { const q = (p / 5) * TAU; discXY(o, x + Math.cos(q) * 0.09, y + Math.sin(q) * 0.09, 0.17, 0.08, 0.08, i % 2 ? "#fffafa" : "#ff9fbd", 1, 1, 8); }
          discXY(o, x, y, 0.18, 0.055, 0.055, "#ffe27a", 1, 1, 8);
        }
        for (const s of [-1, 1]) { push(o, mmul(mT(s * 0.14, -0.55, 0.2), mRZ(-s * 0.4))); discXY(o, 0, 0, 0, 0.17, 0.1, "#ff6f9f", 1, 1, 10); pop(o); push(o, mmul(mT(s * 0.1, -0.76, 0.19), mRZ(s * 0.35))); discXY(o, 0, 0, 0, 0.05, 0.2, "#ff6f9f", 1, 1, 8); pop(o); }
        discXY(o, 0, -0.55, 0.21, 0.07, 0.07, "#ff6f9f", 1, 1, 8);
      } },
    });
    return DEFS;
  }

  window.SallyCatalogue = { VARIANTS, UNLOCKS, NEW_IDS, extend, tint, recolor, repairFor };
})();
