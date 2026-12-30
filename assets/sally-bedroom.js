/*
 * Sally's Slaapkamer — a cosy 3D bedroom decorating game for Crossy Worlds.
 * ------------------------------------------------------------------------------------------
 * Opened from Sally's card in the character grid (`window.dispatchEvent(new CustomEvent("sally:open"))`,
 * or visit /minigames#sally). Needs /assets/sally-3d.js (SallyKit: the small 3D toolkit).
 *
 *  - Walk around with Sally: WASD / arrow keys, or click the floor. Touch: on-screen arrows.
 *  - Inrichten (Tab): click furniture to pick it up, drag to move, R / buttons to rotate, Delete to remove.
 *  - Catalogue: furniture, floor items, knick-knacks (they stack on beds, desks, shelves...), wall items.
 *  - Colours: wall colour + pattern, floor style.
 *  - Save: 3 slots in localStorage ("crossyworlds.sally.bedroom.v1.slotN").
 *  - Three rooms: Sally's bedroom -> abandoned hallway -> Sally's Abandoned Bedroom (renovation).
 *    Needs sally-catalogue.js (variants, new items, unlocks), sally-renovation.js (rooms, hearts,
 *    progress) and sally-minigames.js. The menu only lists items that are not yet in the room.
 */
(() => {
  "use strict";
  const SK = window.SallyKit;
  const CAT = window.SallyCatalogue, RENO = window.SallyReno, GAMES = window.SallyGames;
  if (!SK || !CAT || !RENO || !GAMES) return;
  const { TAU, clamp, lerp, mod, hash, rgb, mix, hex, css, M_I, mmul, mT, mS, mRX, mRY, mRZ, mp, CAM, setCamera, project, hitY, hitAxis, newObj, push, pop, rbox, ell, cyl, cone, flat, disc, discXY, gingham, line, glow, bake, paint } = SK;

  const W = 12, D = 10, H = 4.4; // room: x 0..W along the left wall, z 0..D along the right wall
  const SAVE_KEY = "crossyworlds.sally.bedroom.v1";
  const C = { pink: "#ffb3cb", pink2: "#ff8fb3", pinkL: "#ffdbe7", cream: "#fff3e4", cream2: "#ffe6cf", wood: "#e9b27d", red: "#ff5c73", green: "#5fbf78", leaf: "#7bd18c", mint: "#bfeedd", white: "#fffafa", gold: "#ffe27a", brown: "#8a4a33" };

  /* ====================================================================== card art */
  window.SALLY_CARD_SVG = `<circle cx="75" cy="72" r="64" fill="#ffd6e5"/><circle cx="75" cy="72" r="64" fill="none" stroke="#ff9cc0" stroke-width="3"/>
    <image href="./assets/sally-card.webp" x="26" y="0" width="98" height="140" preserveAspectRatio="xMidYMid slice"/>`;

  /* ====================================================================== styles */
  const STYLE = `
html.sb-open, html.sb-open body { overflow: hidden; }
.character-card.is-sally { background: linear-gradient(180deg, #ffe3ee 0%, #ffc9dd 100%); border-color: #ff9cc0; color: #7a2f52; }
.character-card.is-sally:hover:not(:disabled) { border-color: #ff5f9f; box-shadow: 0 0 0 3px #ffd0e3; }
.character-card.is-sally .card-top span:first-child { color: #d9468c; font-weight: 800; }
.character-card.is-sally .card-world, .character-card.is-sally .card-status { color: #b4487b; }
.sb-overlay { position: fixed; inset: 0; z-index: 9999; background: linear-gradient(180deg, #ffe6ef, #ffd3e3); color: #6b2748; font-family: "DM Sans", system-ui, sans-serif; user-select: none; -webkit-user-select: none; touch-action: none; -webkit-tap-highlight-color: transparent; }
.sb-overlay button { font: inherit; cursor: pointer; }
.sb-stage { position: absolute; inset: 0; }
.sb-overlay[data-mode="edit"] .sb-stage { left: 300px; }
.sb-canvas { width: 100%; height: 100%; display: block; }
.sb-top { position: absolute; top: max(10px, env(safe-area-inset-top)); left: 10px; right: 10px; display: flex; gap: 8px; justify-content: space-between; align-items: flex-start; pointer-events: none; flex-wrap: wrap; }
.sb-top > * { pointer-events: auto; }
.sb-who { display: flex; align-items: center; gap: 8px; background: #fff; border: 3px solid #ff9cc0; border-radius: 999px; padding: 3px 16px 3px 3px; box-shadow: 0 4px 0 #ff9cc0; }
.sb-who img { width: 42px; height: 42px; border-radius: 50%; object-fit: cover; object-position: 50% 12%; background: #ffd6e5; }
.sb-who b { font: 900 17px "Barlow Condensed", "DM Sans", sans-serif; letter-spacing: .03em; display: block; line-height: 1; }
.sb-who small { color: #c5588c; font-weight: 700; font-size: 12px; }
.sb-bar { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
.sb-btn { border: 3px solid #ff9cc0; background: #fff; color: #7a2f52; border-radius: 14px; padding: 7px 12px; font-weight: 800; font-size: 14px; box-shadow: 0 3px 0 #ff9cc0; transition: transform .08s; }
.sb-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #ff9cc0; }
.sb-btn.on { background: #ff7fb0; color: #fff; border-color: #e45a92; box-shadow: 0 3px 0 #e45a92; }
.sb-btn.round { width: 42px; padding: 7px 0; }
.sb-seg { display: inline-flex; gap: 0; }
.sb-seg .sb-btn:first-child { border-radius: 14px 0 0 14px; } .sb-seg .sb-btn:last-child { border-radius: 0 14px 14px 0; border-left-width: 0; }
.sb-slot { border: 3px solid #ff9cc0; border-radius: 14px; padding: 7px 8px; font-weight: 800; background: #fff; color: #7a2f52; box-shadow: 0 3px 0 #ff9cc0; }
.sb-panel { position: absolute; top: 0; bottom: 0; left: 0; width: 300px; background: #fff7fa; border-right: 4px solid #ff9cc0; padding: 66px 10px 10px; display: none; flex-direction: column; gap: 8px; z-index: 2; }
.sb-overlay[data-mode="edit"] .sb-panel { display: flex; }
.sb-tabs { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 3px; }
.sb-tab { border: 2px solid #ffc2d8; background: #fff; border-radius: 10px; padding: 6px 0; font-size: 9px; letter-spacing: -.02em; font-weight: 800; overflow: hidden; color: #9a3f6d; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.sb-overlay .sb-tab { font-size: 10.5px; } .sb-tab span { font-size: 17px; } .sb-tab.on { background: #ff7fb0; color: #fff; border-color: #e45a92; }
.sb-list { overflow-y: auto; flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-content: start; padding: 2px 2px 14px; }
.sb-item { border: 2px solid #ffc2d8; background: #fff; border-radius: 14px; padding: 8px 4px; text-align: center; font-size: 12px; font-weight: 700; color: #7a2f52; display: flex; flex-direction: column; gap: 3px; align-items: center; }
.sb-item:hover { border-color: #ff5f9f; background: #fff0f6; }
.sb-item .sb-add { border: 0; background: none; padding: 0; color: inherit; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 2px; font-weight: 800; }
.sb-item img { width: 100px; height: 80px; pointer-events: none; }
.sb-vars { display: flex; gap: 8px; margin-top: 2px; }
.sb-vars button { width: 28px; height: 28px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 0 2px #ffc2d8; padding: 0; }
.sb-vars button.on { box-shadow: 0 0 0 3px #e4357b; }
.sb-item small { color: #a2467a; font-weight: 700; font-size: 10.5px; line-height: 1.25; }
.sb-item.locked { background: #f4eef1; border-style: dashed; } .sb-item.locked img { filter: grayscale(.85); opacity: .55; }
.sb-lock { font-size: 11px; font-weight: 800; color: #8a5a70; }
.sb-empty { grid-column: 1 / -1; text-align: center; font-size: 13px; font-weight: 700; color: #a2467a; padding: 14px 6px; }
.sb-left { display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
.sb-hearts { background: #fff; border: 3px solid #ff9cc0; border-radius: 16px; padding: 3px 12px 5px; box-shadow: 0 3px 0 #ff9cc0; line-height: 1.1; }
.sb-hearts b { display: block; font-size: 20px; letter-spacing: 2px; color: #ee3f74; } .sb-hearts b i { font-style: normal; color: #e3c4d1; }
.sb-hearts small { font-size: 11px; font-weight: 800; color: #9a3f6d; font-variant-numeric: tabular-nums; }
.sb-overlay[data-room="hall"], .sb-overlay[data-room="abandoned"] { background: #3a2229; }
.sb-overlay[data-room="hall"] .sb-hint, .sb-overlay[data-room="abandoned"] .sb-hint { color: #ffe6ef; text-shadow: 0 1px 3px #2a0f18; }
.sb-fade { position: absolute; inset: 0; background: #1d0e14; opacity: 0; pointer-events: none; z-index: 8; }
.sb-fade.go { animation: sbfade .55s ease-out; }
@keyframes sbfade { from { opacity: 1; } to { opacity: 0; } }
.sb-door { position: absolute; left: 50%; bottom: 40px; transform: translateX(-50%); z-index: 4; white-space: nowrap; }
.sb-overlay[data-mode="edit"] .sb-door { display: none; }
.sb-modal { position: absolute; inset: 0; z-index: 9; background: rgba(50,18,32,.62); display: none; align-items: center; justify-content: center; padding: 10px; }
.sb-modal.show { display: flex; }
.sb-card { background: #fff7fa; border: 4px solid #ff9cc0; border-radius: 22px; width: min(680px, 100%); max-height: 100%; overflow-y: auto; padding: 14px 16px 16px; box-shadow: 0 8px 0 #e45a92; }
.sb-card h3 { margin: 0 0 4px; font-size: 20px; color: #7a2f52; } .sb-card p { margin: 4px 0 10px; font-size: 14px; font-weight: 600; color: #8a3c61; }
.sb-card .row { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; align-items: center; }
.sb-card .sb-btn:disabled { opacity: .45; cursor: not-allowed; }
.sb-repairs { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 8px; margin-bottom: 12px; }
.sb-repair { display: flex; gap: 10px; align-items: center; text-align: left; border: 2px solid #ffc2d8; background: #fff; border-radius: 14px; padding: 8px 10px; color: #7a2f52; }
.sb-repair span { font-size: 28px; } .sb-repair b { display: block; font-size: 13.5px; } .sb-repair small { display: block; font-size: 11.5px; color: #a2467a; }
.sb-repair.done { background: #eafaf0; border-color: #8fdcab; }
.sb-play canvas { display: block; width: 100%; max-width: min(640px, calc((100vh - 210px) * 1.5238)); margin: 0 auto 8px; aspect-ratio: 640 / 420; border-radius: 14px; touch-action: none; cursor: pointer; }
.sb-status { font-weight: 800; color: #7a2f52; font-size: 14px; margin-right: auto; font-variant-numeric: tabular-nums; }
.sb-colors { overflow-y: auto; flex: 1; padding: 2px 2px 14px; display: flex; flex-direction: column; gap: 10px; }
.sb-colors h4 { margin: 4px 0 2px; font-size: 13px; color: #c5588c; text-transform: uppercase; letter-spacing: .06em; }
.sb-sw { display: flex; flex-wrap: wrap; gap: 8px; }
.sb-sw button { width: 44px; height: 44px; border-radius: 50%; border: 3px solid #fff; box-shadow: 0 0 0 2px #ffc2d8; position: relative; }
.sb-sw button.on { box-shadow: 0 0 0 3px #ff5f9f; } .sb-sw button small { position: absolute; left: 50%; bottom: -17px; transform: translateX(-50%); font-size: 9px; font-weight: 800; color: #9a3f6d; white-space: nowrap; }
.sb-pat { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; } .sb-pat .sb-btn { font-size: 12px; padding: 7px 4px; }
.sb-sel { position: absolute; left: 50%; bottom: 62px; transform: translateX(-50%); display: none; gap: 6px; align-items: center; background: #fff; border: 3px solid #ff9cc0; border-radius: 18px; padding: 6px 8px; box-shadow: 0 4px 0 #ff9cc0; z-index: 3; }
.sb-sel.show { display: flex; } .sb-sel b { padding: 0 8px; font-size: 14px; }
.sb-overlay[data-mode="edit"] .sb-sel { left: calc(50% + 150px); }
.sb-hint { position: absolute; left: 0; right: 0; bottom: max(8px, env(safe-area-inset-bottom)); text-align: center; font-size: 13px; font-weight: 700; color: #a2467a; pointer-events: none; padding: 0 12px; text-shadow: 0 1px 0 #fff; }
.sb-overlay[data-mode="edit"] .sb-hint { left: 300px; }
.sb-hint kbd { background: #fff; border: 2px solid #ff9cc0; border-bottom-width: 3px; border-radius: 6px; padding: 0 5px; font-weight: 800; font-size: 12px; }
.sb-toast { position: absolute; top: 74px; left: 50%; transform: translateX(-50%) translateY(-10px); background: #ff7fb0; color: #fff; font-weight: 800; padding: 8px 18px; border-radius: 999px; opacity: 0; transition: .25s; pointer-events: none; z-index: 5; box-shadow: 0 3px 0 #e45a92; white-space: nowrap; }
.sb-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
.sb-dpad { position: absolute; left: 14px; bottom: 44px; display: none; grid-template-columns: repeat(3, 54px); grid-template-rows: repeat(3, 54px); gap: 4px; z-index: 3; }
.sb-dpad button { border-radius: 16px; border: 3px solid #ff9cc0; background: #ffffffd0; font-size: 22px; color: #c5588c; }
@media (pointer: coarse) { .sb-dpad { display: grid; } .sb-overlay[data-mode="edit"] .sb-dpad { display: none; } }
@media (max-width: 760px) {
  .sb-overlay[data-mode="edit"] .sb-stage { left: 0; bottom: 42vh; }
  .sb-panel { top: auto; width: auto; right: 0; height: 42vh; border-right: 0; border-top: 4px solid #ff9cc0; padding-top: 8px; }
  .sb-overlay[data-mode="edit"] .sb-hint { left: 0; display: none; }
  .sb-overlay[data-mode="edit"] .sb-sel { left: 50%; bottom: calc(42vh + 8px); }
  .sb-who small { display: none; } .sb-btn { padding: 6px 9px; font-size: 13px; }
  .sb-overlay[data-mode="edit"] .sb-hearts { display: none; }
  .sb-door { bottom: 190px; }
  .sb-toast { top: 240px; font-size: 13px; }
}`;
  const st = document.createElement("style");
  st.textContent = STYLE;
  document.head.appendChild(st);

  /* ====================================================================== item catalogue */
  const heart = (o, x, y, z, c = "#ff7a9c") => { ell(o, x - 0.035, y + 0.02, z, 0.05, 0.05, 0.03, c, { lat: 3, lon: 6, noOutline: true }); ell(o, x + 0.035, y + 0.02, z, 0.05, 0.05, 0.03, c, { lat: 3, lon: 6, noOutline: true }); ell(o, x, y - 0.025, z, 0.05, 0.05, 0.03, c, { lat: 3, lon: 6, noOutline: true }); };
  const berry = (o, x, y, z, s = 1) => {
    ell(o, x, y, z, 0.38 * s, 0.42 * s, 0.38 * s, C.red, { lat: 5, lon: 10 });
    for (const [px, py] of [[-0.15, 0.08], [0.15, 0.08], [0, 0.17], [-0.09, -0.1], [0.09, -0.1], [0, -0.2], [-0.2, -0.1], [0.2, -0.1]]) discXY(o, x + px * s, y + py * s, z + 0.355 * s, 0.032 * s, 0.045 * s, C.gold, 1, 1, 6);
    for (const [dx, dz] of [[-0.12, 0], [0.12, 0], [0, 0.12], [0, -0.12]]) ell(o, x + dx * s, y + 0.4 * s, z + dz * s, 0.14 * s, 0.045 * s, 0.1 * s, C.green, { lat: 3, lon: 6, noOutline: true });
  };
  const plushCat = (o) => {
    ell(o, 0, 0.3, 0, 0.3, 0.3, 0.26, "#fffafa", { lat: 5, lon: 9 });
    ell(o, 0, 0.72, 0.03, 0.34, 0.3, 0.3, "#fffafa", { lat: 5, lon: 10 });
    for (const s of [-1, 1]) { cone(o, s * 0.22, 0.92, 0, 0.1, 0.2, "#fffafa", { seg: 5 }); cone(o, s * 0.22, 0.93, 0.03, 0.055, 0.12, C.pink, { seg: 5, noOutline: true }); ell(o, s * 0.14, 0.72, 0.29, 0.035, 0.05, 0.02, "#3a2a3a", { lat: 3, lon: 6, noOutline: true }); ell(o, s * 0.25, 0.63, 0.25, 0.06, 0.04, 0.02, C.pink, { lat: 3, lon: 6, noOutline: true }); ell(o, s * 0.15, 0.08, 0.15, 0.1, 0.08, 0.13, "#fffafa", { lat: 3, lon: 6 }); }
    ell(o, 0, 0.66, 0.31, 0.04, 0.03, 0.02, "#ff8aa5", { lat: 3, lon: 6, noOutline: true });
    ell(o, 0.3, 0.2, -0.2, 0.08, 0.08, 0.3, "#fffafa", { lat: 3, lon: 6 });
  };
  const plushBunny = (o) => {
    ell(o, 0, 0.28, 0, 0.27, 0.28, 0.24, "#fff4f8", { lat: 5, lon: 9 });
    ell(o, 0, 0.68, 0.02, 0.3, 0.27, 0.27, "#fff4f8", { lat: 5, lon: 10 });
    for (const s of [-1, 1]) { ell(o, s * 0.13, 1.05, 0, 0.09, 0.3, 0.06, "#fff4f8", { lat: 4, lon: 8 }); ell(o, s * 0.13, 1.05, 0.05, 0.05, 0.22, 0.02, C.pink, { lat: 3, lon: 6, noOutline: true }); ell(o, s * 0.12, 0.7, 0.26, 0.035, 0.05, 0.02, "#3a2a3a", { lat: 3, lon: 6, noOutline: true }); ell(o, s * 0.22, 0.6, 0.22, 0.06, 0.04, 0.02, C.pink, { lat: 3, lon: 6, noOutline: true }); ell(o, s * 0.14, 0.07, 0.14, 0.09, 0.07, 0.12, "#fff4f8", { lat: 3, lon: 6 }); }
    ell(o, 0, 0.63, 0.28, 0.04, 0.03, 0.02, "#ff8aa5", { lat: 3, lon: 6, noOutline: true });
  };
  const plushTeddy = (o) => {
    const t = "#e0b088";
    ell(o, 0, 0.3, 0, 0.3, 0.32, 0.26, t, { lat: 5, lon: 9 });
    ell(o, 0, 0.74, 0, 0.3, 0.27, 0.26, t, { lat: 5, lon: 10 });
    ell(o, 0, 0.68, 0.2, 0.13, 0.1, 0.1, "#f6dcc0", { lat: 4, lon: 8, noOutline: true });
    ell(o, 0, 0.7, 0.29, 0.04, 0.03, 0.03, "#4a2a2a", { lat: 3, lon: 6, noOutline: true });
    for (const s of [-1, 1]) { ell(o, s * 0.22, 0.97, 0, 0.1, 0.1, 0.07, t, { lat: 4, lon: 8 }); ell(o, s * 0.13, 0.78, 0.24, 0.035, 0.045, 0.02, "#3a2a3a", { lat: 3, lon: 6, noOutline: true }); ell(o, s * 0.34, 0.35, 0.05, 0.09, 0.2, 0.1, t, { lat: 4, lon: 8 }); ell(o, s * 0.16, 0.09, 0.12, 0.11, 0.09, 0.14, t, { lat: 3, lon: 8 }); }
    ell(o, 0, 0.38, 0.24, 0.07, 0.07, 0.03, C.pink2, { lat: 3, lon: 6, noOutline: true }); // bow
  };
  const flowers = (o, x, y, z, n = 3, vase = true) => {
    if (vase) cyl(o, x, y + 0.14, z, 0.1, 0.28, "#ffd9e6", { seg: 10 });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, fx = x + Math.cos(a) * 0.1, fz = z + Math.sin(a) * 0.08, fy = y + 0.46 + (i % 2) * 0.08;
      cyl(o, (x + fx) / 2, y + 0.3, (z + fz) / 2, 0.012, 0.3, C.green, { seg: 4, noOutline: true });
      for (let p = 0; p < 5; p++) { const pa = (p / 5) * TAU; ell(o, fx + Math.cos(pa) * 0.045, fy, fz + Math.sin(pa) * 0.045, 0.04, 0.03, 0.04, i % 2 ? C.white : "#ffc4d8", { lat: 3, lon: 6, noOutline: true }); }
      ell(o, fx, fy + 0.01, fz, 0.03, 0.03, 0.03, C.gold, { lat: 3, lon: 6, noOutline: true });
    }
  };
  const leafPlant = (o, x, y, z, s, n = 8, dark = false) => {
    for (let i = 0; i < n; i++) {
      push(o, mmul(mT(x, y, z), mmul(mRY((i / n) * TAU + i * 0.3), mRX(-(0.7 + (i % 3) * 0.22)))));
      ell(o, 0, 0, 0.5 * s, 0.17 * s, 0.035 * s, 0.5 * s, i % 2 ? (dark ? "#4fae6b" : C.leaf) : (dark ? "#3f9c5d" : C.green), { lat: 3, lon: 7, noOutline: true });
      pop(o);
    }
  };
  const books = (o, x, y, z, n, seed) => {
    const cols = ["#ff8fb3", "#7fd0ff", "#ffd36b", "#b79cff", "#8ee6a8", "#ff9a8a", "#ffc2d6"];
    let cx = x;
    for (let i = 0; i < n; i++) {
      const w = 0.11 + hash(seed + i * 3.1) * 0.1, h = 0.46 + hash(seed + i * 1.7) * 0.2;
      rbox(o, cx + w / 2, y, z, w, h, 0.32, cols[Math.floor(hash(seed + i * 5.9) * cols.length)], { r: 0.015, noOutline: true });
      cx += w + 0.01;
    }
    return cx;
  };
  const text = (o, str, cx, cy, size, color) => { // text laid flat on the current wall plane (z = 0 of the local frame)
    const tinted = o.tint ? SK.hex(o.tint(color)) : color;
    const m = o.m, P0 = project(...mp(m, [cx, cy, 0.01])), PX = project(...mp(m, [cx + 1, cy, 0.01])), PY = project(...mp(m, [cx, cy + 1, 0.01]));
    o.post.push((ctx) => {
      ctx.save();
      ctx.transform(PX[0] - P0[0], PX[1] - P0[1], PY[0] - P0[0], PY[1] - P0[1], P0[0], P0[1]);
      ctx.scale(0.01, -0.01);
      ctx.font = `700 ${size * 100}px "Pacifico", "Segoe Script", "Brush Script MT", cursive`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = tinted;
      ctx.fillText(str, 0, 0);
      ctx.restore();
    });
  };

  const DEFS = {
    /* ---------------- furniture ---------------- */
    bed: { name: "Bed", emoji: "🛏️", cat: "furniture", w: 3.3, d: 4.4, h: 1.3, top: 1.2, solid: true, build(o) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(o, sx * 1.5, 0.14, sz * 2.0, 0.09, 0.28, C.wood, { seg: 8 });
      rbox(o, 0, 0.25, 0, 3.3, 0.5, 4.4, C.cream, { r: 0.1 });
      rbox(o, 0, 0.7, 0.1, 3.1, 0.4, 4.0, "#fffaf6", { r: 0.15 });
      rbox(o, 0, 0.95, 0.85, 3.2, 0.22, 3.0, C.pink, { r: 0.1 });
      gingham(o, [-1.55, 1.172, -0.65], [3.1, 0, 0], [0, 0, 3.0], 8, 8, "#fff0f5", [0, 1, 0]);
      rbox(o, 0, 1.0, -0.8, 3.22, 0.2, 0.5, "#ffd3e2", { r: 0.08, noOutline: true });
      rbox(o, 0, 0.4, -2.15, 3.3, 1.5, 0.2, "#ffc2d6", { r: 0.1 });
      for (let i = -2; i <= 2; i++) { ell(o, i * 0.66, 1.9, -2.15, 0.4, 0.3, 0.13, C.cream, { lat: 4, lon: 8 }); ell(o, i * 0.66, 1.88, -2.05, 0.3, 0.22, 0.1, "#ffa8c4", { lat: 4, lon: 8, noOutline: true }); }
      rbox(o, -0.85, 1.1, -1.55, 1.0, 0.3, 0.75, C.pink, { r: 0.1, noOutline: true });
      gingham(o, [-1.35, 1.401, -1.92], [1.0, 0, 0], [0, 0, 0.75], 4, 3, "#fff0f5", [0, 1, 0]);
      rbox(o, 0.1, 1.1, -1.6, 1.0, 0.3, 0.75, "#fff0de", { r: 0.1 });
      rbox(o, 0.1, 1.2, -1.6, 1.02, 0.08, 0.2, C.pink, { r: 0.03, noOutline: true });
      berry(o, 0.95, 1.5, -1.2, 0.95);
      for (let p = 0; p < 6; p++) ell(o, 1.3 + Math.cos((p / 6) * TAU) * 0.17, 1.28, -0.55 + Math.sin((p / 6) * TAU) * 0.17, 0.11, 0.07, 0.11, C.white, { lat: 3, lon: 7, noOutline: true });
      ell(o, 1.3, 1.31, -0.55, 0.08, 0.05, 0.08, C.gold, { lat: 3, lon: 6, noOutline: true });
    } },
    nightstand: { name: "Nachtkastje", emoji: "🗄️", cat: "furniture", w: 1.5, d: 1.2, h: 1.25, top: 1.22, solid: true, build(o) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(o, sx * 0.6, 0.1, sz * 0.45, 0.07, 0.2, C.wood, { seg: 8 });
      rbox(o, 0, 0.2, 0, 1.5, 1.0, 1.1, C.cream, { r: 0.08 });
      rbox(o, 0, 1.17, 0, 1.58, 0.07, 1.18, C.cream2, { r: 0.03 });
      for (const [y, h] of [[0.28, 0.4], [0.74, 0.4]]) { rbox(o, 0, y, 0.55, 1.25, h, 0.06, C.pink, { r: 0.04, noOutline: true }); heart(o, 0, y + h / 2, 0.6); }
    } },
    wardrobe: { name: "Kledingkast", emoji: "🚪", cat: "furniture", w: 2.3, d: 1.3, h: 3.7, top: 3.7, solid: true, build(o) {
      rbox(o, 0, 0.25, 0, 2.3, 3.2, 1.3, C.cream, { r: 0.12 });
      rbox(o, 0, 3.4, 0, 2.2, 0.3, 1.2, C.cream2, { r: 0.1 });
      for (const sx of [-1, 1]) { cyl(o, sx * 0.95, 0.12, 0.45, 0.09, 0.26, C.wood, { seg: 8 }); cyl(o, sx * 0.95, 0.12, -0.45, 0.09, 0.26, C.wood, { seg: 8 }); }
      for (const sx of [-1, 1]) { rbox(o, sx * 0.55, 0.45, 0.65, 1.04, 2.8, 0.05, C.pink, { r: 0.04, noOutline: true }); rbox(o, sx * 0.55, 0.55, 0.67, 0.9, 2.6, 0.05, "#fffaf3", { r: 0.05, noOutline: true }); heart(o, sx * 0.14, 1.75, 0.74); }
    } },
    vanity: { name: "Kaptafel", emoji: "🪞", cat: "furniture", w: 2.7, d: 1.3, h: 2.6, top: 0.98, solid: true, build(o) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(o, sx * 1.2, 0.42, sz * 0.5, 0.07, 0.84, C.cream, { seg: 8 });
      rbox(o, 0, 0.84, 0, 2.7, 0.14, 1.3, C.cream, { r: 0.05, top: "#fffaf3" });
      rbox(o, 0, 0.5, 0.02, 2.2, 0.34, 1.1, C.cream2, { r: 0.05 });
      for (const sx of [-1, 1]) { rbox(o, sx * 0.55, 0.53, 0.58, 0.95, 0.27, 0.05, C.pink, { r: 0.04, noOutline: true }); heart(o, sx * 0.55, 0.665, 0.64); }
      cyl(o, 0, 1.4, -0.5, 0.82, 0.1, C.cream, { axis: "z", seg: 20 });
      cyl(o, 0, 1.4, -0.44, 0.7, 0.04, "#ffe3ec", { axis: "z", seg: 20, noOutline: true });
      push(o, M_I);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ell(o, Math.cos(a) * 0.78, 1.4 + Math.sin(a) * 0.78, -0.4, 0.06, 0.06, 0.05, "#fff3b0", { lat: 3, lon: 6, e: true, noOutline: true }); }
      pop(o);
      rbox(o, 0, 0.9, -0.5, 0.2, 0.55, 0.12, C.cream, { r: 0.04, noOutline: true });
      cyl(o, -0.8, 1.06, 0.15, 0.1, 0.24, C.pink, { seg: 8 });
      for (let i = 0; i < 4; i++) cyl(o, -0.8 + (i - 1.5) * 0.04, 1.3, 0.15, 0.012, 0.2, ["#8a4a33", "#ff8fb3", "#7fd0ff", "#ffd36b"][i], { seg: 4, noOutline: true });
      ell(o, 0.05, 1.03, 0.1, 0.07, 0.1, 0.07, "#ffb3cb", { lat: 4, lon: 8 }); ell(o, 0.05, 1.16, 0.1, 0.04, 0.04, 0.04, C.gold, { lat: 3, lon: 6, noOutline: true });
      flowers(o, 0.85, 0.91, 0.12, 3);
      glow(o, 0, 1.4, 0.2, 1.7, "#fff1b8", 0.25);
    } },
    stool: { name: "Krukje", emoji: "🪑", cat: "furniture", w: 0.9, d: 0.9, h: 0.75, top: 0.74, solid: true, build(o) {
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; cyl(o, Math.cos(a) * 0.26, 0.25, Math.sin(a) * 0.26, 0.055, 0.5, C.wood, { seg: 8 }); }
      cyl(o, 0, 0.58, 0, 0.42, 0.2, "#ffa6c1", { seg: 14 });
      ell(o, 0, 0.69, 0, 0.4, 0.07, 0.4, "#ffb8cf", { lat: 3, lon: 14, noOutline: true });
    } },
    desk: { name: "Bureau", emoji: "💻", cat: "furniture", w: 3.0, d: 1.5, h: 1.5, top: 1.0, solid: true, build(o) {
      rbox(o, 0, 0.85, 0, 3.0, 0.13, 1.5, C.cream, { r: 0.05, top: "#fffaf3" });
      rbox(o, 1.0, 0.0, 0, 0.9, 0.86, 1.3, C.cream2, { r: 0.05 });
      for (const y of [0.1, 0.45]) { rbox(o, 1.0, y, 0.67, 0.78, 0.3, 0.05, C.pink, { r: 0.04, noOutline: true }); heart(o, 1.0, y + 0.15, 0.72); }
      rbox(o, -1.38, 0.0, 0, 0.14, 0.86, 1.3, C.cream, { r: 0.04 });
      rbox(o, -0.35, 0.99, 0.1, 0.85, 0.04, 0.6, "#e9e4ec", { r: 0.02, noOutline: true });
      push(o, mmul(mT(-0.35, 1.01, -0.2), mRX(-0.25)));
      rbox(o, 0, 0, 0, 0.85, 0.58, 0.04, "#34304a", { r: 0.02, noOutline: true }); rbox(o, 0, 0.04, 0.025, 0.74, 0.48, 0.01, "#ffd3e2", { r: 0.0, noOutline: true });
      pop(o);
      cyl(o, 0.6, 1.1, -0.3, 0.12, 0.25, C.pink, { seg: 10 });
      for (let i = 0; i < 3; i++) cyl(o, 0.6 + (i - 1) * 0.05, 1.33, -0.3, 0.014, 0.25, ["#ff8fb3", "#7fd0ff", "#ffd36b"][i], { seg: 4, noOutline: true });
    } },
    chair: { name: "Strikkenstoel", emoji: "🎀", cat: "furniture", w: 1.0, d: 1.0, h: 1.8, top: 0.8, solid: true, build(o) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(o, sx * 0.36, 0.22, sz * 0.36, 0.05, 0.44, C.wood, { seg: 8 });
      rbox(o, 0, 0.42, 0, 0.95, 0.2, 0.95, "#ffa6c1", { r: 0.08 });
      rbox(o, 0, 0.62, -0.4, 0.85, 0.8, 0.13, "#ffa6c1", { r: 0.08 });
      for (const s of [-1, 1]) { push(o, mmul(mT(s * 0.2, 1.62, -0.35), mRZ(s * 0.3))); ell(o, 0, 0, 0, 0.2, 0.14, 0.06, "#ff8fb3", { lat: 4, lon: 8 }); pop(o); }
      ell(o, 0, 1.62, -0.33, 0.08, 0.08, 0.07, "#ff6f9f", { lat: 4, lon: 8 });
    } },
    bookcase: { name: "Boekenkast", emoji: "📚", cat: "furniture", w: 2.2, d: 0.8, h: 3.0, top: 3.0, solid: true, build(o) {
      rbox(o, -1.05, 0, 0, 0.1, 3.0, 0.8, C.cream, { r: 0.03 }); rbox(o, 1.05, 0, 0, 0.1, 3.0, 0.8, C.cream, { r: 0.03 });
      rbox(o, 0, 0, -0.35, 2.2, 3.0, 0.08, C.cream2, { r: 0.02, noOutline: true });
      for (let i = 0; i < 5; i++) rbox(o, 0, i * 0.72, 0, 2.2, 0.08, 0.8, C.cream, { r: 0.03 });
      for (let i = 0; i < 4; i++) { const e = books(o, -0.95, i * 0.72 + 0.08, -0.05, 6 + (i % 2), i * 11.3); if (i === 1) berry(o, e + 0.3, i * 0.72 + 0.3, 0.05, 0.5); if (i === 2) { push(o, mT(e + 0.4, i * 0.72 + 0.08, 0)); plushCat(o); pop(o); } }
    } },
    bench: { name: "Poef-bank", emoji: "🍓", cat: "furniture", w: 2.6, d: 1.2, h: 0.9, top: 0.88, solid: true, build(o) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(o, sx * 1.1, 0.08, sz * 0.45, 0.07, 0.16, C.wood, { seg: 8 });
      rbox(o, 0, 0.15, 0, 2.6, 0.5, 1.2, "#ff9fbd", { r: 0.12 });
      rbox(o, 0, 0.62, 0, 2.55, 0.26, 1.15, "#ffbcd2", { r: 0.12 });
      for (let i = 0; i < 4; i++) ell(o, -0.9 + i * 0.6, 0.9, 0, 0.05, 0.03, 0.05, "#ff8fb3", { lat: 3, lon: 6, noOutline: true });
      berry(o, 0.0, 0.42, 0.62, 0.32);
    } },
    /* ---------------- rugs ---------------- */
    rug_cloud: { name: "Wolkenkleed", emoji: "☁️", cat: "floor", rug: true, w: 5.0, d: 3.8, h: 0.06, top: 0.06, build(o) {
      for (const [x, z, rx, rz] of [[0, 0, 2.0, 1.4], [-1.5, 0.2, 1.1, 1.2], [1.5, 0.25, 1.1, 1.2], [-0.7, -1.1, 1.0, 0.8], [0.8, 1.1, 1.0, 0.8], [0.9, -1.0, 0.9, 0.8], [-0.9, 1.1, 0.9, 0.75]]) disc(o, x, 0.02, z, rx + 0.07, rz + 0.07, "#f1dfcc", 8, 18);
      for (const [x, z, rx, rz] of [[0, 0, 2.0, 1.4], [-1.5, 0.2, 1.1, 1.2], [1.5, 0.25, 1.1, 1.2], [-0.7, -1.1, 1.0, 0.8], [0.8, 1.1, 1.0, 0.8], [0.9, -1.0, 0.9, 0.8], [-0.9, 1.1, 0.9, 0.75]]) disc(o, x, 0.03, z, rx, rz, "#fff7ee", 8, 18);
      disc(o, 0.3, 0.04, 0.1, 1.2, 0.85, "#ffa6c1", 8, 18);
    } },
    rug_round: { name: "Rond kleed", emoji: "⭕", cat: "floor", rug: true, w: 3.6, d: 3.6, h: 0.06, top: 0.06, build(o) {
      disc(o, 0, 0.02, 0, 1.85, 1.85, "#f1dfcc", 8, 22); disc(o, 0, 0.03, 0, 1.78, 1.78, "#ffb8cf", 8, 22); disc(o, 0, 0.04, 0, 1.3, 1.3, "#fff7ee", 8, 22); disc(o, 0, 0.05, 0, 0.8, 0.8, "#ff9fbd", 8, 22);
    } },
    rug_gingham: { name: "Ruitjes-kleed", emoji: "🟪", cat: "floor", rug: true, w: 3.8, d: 2.8, h: 0.06, top: 0.06, build(o) {
      rbox(o, 0, 0, 0, 3.8, 0.05, 2.8, "#ffb3cb", { r: 0.02, noOutline: true });
      gingham(o, [-1.9, 0.051, -1.4], [3.8, 0, 0], [0, 0, 2.8], 12, 9, "#fff0f5", [0, 1, 0]);
    } },
    /* ---------------- plants & floor decor ---------------- */
    plant_big: { name: "Grote plant", emoji: "🪴", cat: "floor", w: 1.0, d: 1.0, h: 1.9, solid: true, build(o) {
      cyl(o, 0, 0.3, 0, 0.45, 0.6, "#fff3e4", { seg: 12, rt: 0.5 }); cyl(o, 0, 0.62, 0, 0.42, 0.05, "#7a5a44", { seg: 12, noOutline: true });
      leafPlant(o, 0, 0.62, 0, 1.2, 9);
    } },
    plant_small: { name: "Bloemenpot", emoji: "🌼", cat: "floor", w: 0.7, d: 0.7, h: 0.9, top: 0, solid: true, build(o) {
      cyl(o, 0, 0.22, 0, 0.26, 0.44, "#fff3e4", { seg: 10, rt: 0.3 }); cyl(o, 0, 0.44, 0, 0.27, 0.04, "#7a5a44", { seg: 10, noOutline: true });
      leafPlant(o, 0, 0.45, 0, 0.5, 6);
      for (let i = 0; i < 3; i++) { const a = i * 2.1, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12; cyl(o, x, 0.65, z, 0.012, 0.4, C.green, { seg: 4, noOutline: true }); for (let p = 0; p < 6; p++) ell(o, x + Math.cos((p / 6) * TAU) * 0.055, 0.85 + (i % 2) * 0.05, z + Math.sin((p / 6) * TAU) * 0.055, 0.045, 0.03, 0.045, C.white, { lat: 3, lon: 6, noOutline: true }); ell(o, x, 0.86 + (i % 2) * 0.05, z, 0.035, 0.03, 0.035, C.gold, { lat: 3, lon: 6, noOutline: true }); }
    } },
    floor_lamp: { name: "Staande lamp", emoji: "💡", cat: "floor", w: 0.8, d: 0.8, h: 2.4, solid: true, build(o) {
      cyl(o, 0, 0.04, 0, 0.3, 0.08, "#ffc2d6", { seg: 12 }); cyl(o, 0, 1.0, 0, 0.04, 1.9, C.cream, { seg: 8 });
      cyl(o, 0, 2.05, 0, 0.42, 0.55, "#fff1df", { seg: 12, rt: 0.28, open: true, alt: "#ffe3ec" });
      glow(o, 0, 2.0, 0, 2.4, "#fff0c0", 0.32);
    } },
    /* ---------------- knick-knacks (stack on furniture) ---------------- */
    lamp_strawberry: { name: "Aardbeilamp", emoji: "🍓", cat: "decor", w: 0.7, d: 0.7, h: 1.2, build(o) {
      cyl(o, 0, 0.04, 0, 0.2, 0.08, "#ff8fb3", { seg: 10 }); cyl(o, 0, 0.3, 0, 0.06, 0.5, "#ff8fb3", { seg: 8 }); ell(o, 0, 0.45, 0, 0.1, 0.1, 0.1, "#ff9fbd", { lat: 4, lon: 8 });
      ell(o, 0, 0.78, 0, 0.36, 0.34, 0.36, "#ff6c86", { lat: 5, lon: 10, e: true });
      for (const [px, py] of [[-0.14, 0.08], [0.14, 0.08], [0, 0.18], [-0.1, -0.1], [0.1, -0.1], [0, -0.04]]) discXY(o, px, 0.78 + py, 0.325, 0.03, 0.045, "#fff2a8", 1, 1, 6);
      for (const [dx, dz] of [[-0.12, 0], [0.12, 0], [0, 0.12], [0, -0.12]]) ell(o, dx, 1.12, dz, 0.14, 0.04, 0.1, C.green, { lat: 3, lon: 6, noOutline: true });
      glow(o, 0, 0.8, 0, 1.6, "#ffd9a0", 0.38);
    } },
    teddy: { name: "Teddybeer", emoji: "🧸", cat: "decor", w: 0.8, d: 0.8, h: 1.1, build(o) { plushTeddy(o); } },
    cat: { name: "Poezenknuffel", emoji: "🐱", cat: "decor", w: 0.8, d: 0.8, h: 1.1, build(o) { plushCat(o); } },
    bunny: { name: "Konijnenknuffel", emoji: "🐰", cat: "decor", w: 0.7, d: 0.7, h: 1.3, build(o) { plushBunny(o); } },
    cushion: { name: "Aardbeikussen", emoji: "❤️", cat: "decor", w: 0.8, d: 0.8, h: 0.6, build(o) { berry(o, 0, 0.4, 0, 1.0); } },
    books: { name: "Boekenstapel", emoji: "📖", cat: "decor", w: 0.7, d: 0.5, h: 0.4, build(o) {
      rbox(o, 0, 0, 0, 0.7, 0.12, 0.5, "#ff8fb3", { r: 0.03 }); rbox(o, 0.03, 0.12, 0, 0.62, 0.11, 0.46, "#7fd0ff", { r: 0.03 }); rbox(o, -0.02, 0.23, 0, 0.56, 0.1, 0.42, "#ffd36b", { r: 0.03 });
      berry(o, 0.0, 0.46, 0, 0.2);
    } },
    vase: { name: "Bloemenvaas", emoji: "💐", cat: "decor", w: 0.5, d: 0.5, h: 0.9, build(o) { flowers(o, 0, 0, 0, 4); } },
    basket: { name: "Mandje", emoji: "🧺", cat: "decor", w: 0.9, d: 0.9, h: 0.6, build(o) {
      cyl(o, 0, 0.18, 0, 0.4, 0.36, "#e8c08d", { seg: 12, rt: 0.45, open: true }); cyl(o, 0, 0.3, 0, 0.44, 0.04, "#d6a46d", { seg: 12, noOutline: true });
      ell(o, -0.08, 0.38, 0, 0.26, 0.14, 0.22, "#ffb3cb", { lat: 4, lon: 9 }); ell(o, 0.15, 0.4, 0.06, 0.12, 0.12, 0.12, "#fff0f5", { lat: 4, lon: 8 });
    } },
    jar: { name: "Snoeppot", emoji: "🍬", cat: "decor", w: 0.5, d: 0.5, h: 0.7, build(o) {
      cyl(o, 0, 0.26, 0, 0.22, 0.5, "#ffe9f1", { seg: 10, rt: 0.2 }); cyl(o, 0, 0.55, 0, 0.19, 0.08, "#ff9fbd", { seg: 10 }); ell(o, 0, 0.62, 0, 0.06, 0.05, 0.06, "#ff8fb3", { lat: 3, lon: 6 });
      for (let i = 0; i < 7; i++) ell(o, Math.cos(i * 1.9) * 0.1, 0.12 + (i % 3) * 0.12, Math.sin(i * 1.9) * 0.1, 0.06, 0.05, 0.06, ["#ff7fa8", "#7fd0ff", "#ffd36b", "#9ee6b8"][i % 4], { lat: 3, lon: 6, noOutline: true });
    } },
    /* ---------------- wall items (origin = centre of the item on the wall surface) ---------------- */
    frame_strawberry: { name: "Aardbei-schilderij", emoji: "🖼️", cat: "wall", wall: true, w: 1.4, h: 1.7, v: 2.9, build(o) {
      rbox(o, 0, -0.85, 0, 1.4, 1.7, 0.1, "#e9a463", { r: 0.05 }); rbox(o, 0, -0.72, 0.06, 1.15, 1.44, 0.05, "#ffc9d9", { r: 0.03, noOutline: true });
      push(o, mT(0, 0, 0.1)); berry(o, 0, 0, 0, 1.2); pop(o);
    } },
    frame_bow: { name: "Strik-lijstje", emoji: "🎀", cat: "wall", wall: true, w: 0.95, h: 1.05, v: 3.1, build(o) {
      rbox(o, 0, -0.52, 0, 0.95, 1.05, 0.09, "#e9a463", { r: 0.04 }); rbox(o, 0, -0.42, 0.05, 0.75, 0.85, 0.05, "#ffe3ec", { r: 0.03, noOutline: true });
      for (const s of [-1, 1]) { push(o, mmul(mT(s * 0.13, 0, 0.1), mRZ(s * 0.35))); ell(o, 0, 0, 0, 0.16, 0.11, 0.04, "#ff8fb3", { lat: 4, lon: 8, noOutline: true }); pop(o); }
      ell(o, 0, 0, 0.11, 0.06, 0.06, 0.04, "#ff6f9f", { lat: 3, lon: 7, noOutline: true });
    } },
    frame_sally: { name: "Sally-bordje", emoji: "💗", cat: "wall", wall: true, w: 2.0, h: 1.0, v: 2.6, build(o) {
      rbox(o, 0, -0.5, 0, 2.0, 1.0, 0.1, "#e9a463", { r: 0.05 }); rbox(o, 0, -0.4, 0.06, 1.8, 0.8, 0.05, "#fff3f6", { r: 0.03, noOutline: true });
      text(o, "Sally ♥", 0, 0, 0.44, "#ff5f9f");
    } },
    shelf_books: { name: "Plank (boeken)", emoji: "📕", cat: "wall", wall: true, w: 2.4, h: 1.0, v: 2.5, build(o) {
      rbox(o, 0, -0.05, 0.28, 2.4, 0.1, 0.56, "#fff3e4", { r: 0.03 }); for (const s of [-1, 1]) rbox(o, s * 0.8, -0.3, 0.05, 0.1, 0.28, 0.1, C.wood, { r: 0.02, noOutline: true });
      books(o, -1.05, 0.05, 0.28, 7, 5.5); berry(o, 0.65, 0.2, 0.3, 0.3);
    } },
    shelf_plush: { name: "Plank (knuffel)", emoji: "🧸", cat: "wall", wall: true, w: 2.4, h: 1.3, v: 2.8, build(o) {
      rbox(o, 0, -0.05, 0.28, 2.4, 0.1, 0.56, "#fff3e4", { r: 0.03 }); for (const s of [-1, 1]) rbox(o, s * 0.8, -0.3, 0.05, 0.1, 0.28, 0.1, C.wood, { r: 0.02, noOutline: true });
      push(o, mT(-0.55, 0.05, 0.3)); plushCat(o); pop(o); books(o, 0.1, 0.05, 0.28, 4, 2.2); flowers(o, 0.95, 0.05, 0.3, 3);
    } },
    shelf_plant: { name: "Plank (plant)", emoji: "🌿", cat: "wall", wall: true, w: 2.4, h: 1.8, v: 3.0, build(o) {
      rbox(o, 0, -0.05, 0.28, 2.4, 0.1, 0.56, "#fff3e4", { r: 0.03 }); for (const s of [-1, 1]) rbox(o, s * 0.8, -0.3, 0.05, 0.1, 0.28, 0.1, C.wood, { r: 0.02, noOutline: true });
      cyl(o, -0.7, 0.2, 0.3, 0.22, 0.3, "#fff3e4", { seg: 10, rt: 0.25 });
      for (let i = 0; i < 6; i++) { const x = -0.7 + (i - 2.5) * 0.12; for (let k = 0; k < 4; k++) ell(o, x + Math.sin(k + i) * 0.05, 0.3 - k * 0.2 - (i % 3) * 0.06, 0.4, 0.07, 0.1, 0.03, k % 2 ? C.leaf : C.green, { lat: 3, lon: 6, noOutline: true }); }
      leafPlant(o, 0.5, 0.0, 0.3, 0.5, 5); books(o, 0.15, 0.05, 0.28, 3, 8.4);
    } },
    clock: { name: "Klok", emoji: "🕒", cat: "wall", wall: true, w: 1.0, h: 1.0, v: 3.0, build(o) {
      cyl(o, 0, 0, 0.06, 0.5, 0.12, "#ff9fbd", { axis: "z", seg: 20 }); cyl(o, 0, 0, 0.13, 0.4, 0.03, "#fffafa", { axis: "z", seg: 20, noOutline: true });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ell(o, Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.16, 0.025, 0.025, 0.015, "#ff7aa5", { lat: 3, lon: 5, noOutline: true }); }
      rbox(o, 0.07, 0.0, 0.17, 0.14, 0.018, 0.01, "#7a2f52", { r: 0, noOutline: true }); rbox(o, -0.01, 0.1, 0.17, 0.018, 0.2, 0.01, "#7a2f52", { r: 0, noOutline: true });
    } },
    garland: { name: "Lichtslinger", emoji: "✨", cat: "wall", wall: true, w: 3.4, h: 0.8, v: 3.7, build(o) {
      const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([(u - 0.5) * 3.2, -Math.sin(u * Math.PI) * 0.5, 0.08]); }
      line(o, pts, "#fffafa", 2);
      for (let i = 1; i < 14; i += 1) { const p = pts[i]; ell(o, p[0], p[1] - 0.06, 0.1, 0.06, 0.08, 0.05, ["#ffd36b", "#ff8fb3", "#9ee6ff"][i % 3], { lat: 3, lon: 6, e: true, noOutline: true }); if (i % 4 === 2) glow(o, p[0], p[1] - 0.06, 0.1, 0.9, "#fff0b0", 0.22); }
    } },
    mirror_wall: { name: "Ronde spiegel", emoji: "🪞", cat: "wall", wall: true, w: 1.3, h: 1.3, v: 2.7, build(o) {
      cyl(o, 0, 0, 0.06, 0.65, 0.1, "#ff9fbd", { axis: "z", seg: 22 }); cyl(o, 0, 0, 0.12, 0.55, 0.03, "#e6f6ff", { axis: "z", seg: 22, noOutline: true });
      push(o, mT(0, 0, 0.14)); discXY(o, -0.15, 0.15, 0, 0.12, 0.3, "#ffffff", 1, 1, 10); pop(o);
    } },
    window: { name: "Raam + gordijnen", emoji: "🪟", cat: "wall", wall: true, w: 3.4, h: 2.9, v: 2.35, build(o) {
      rbox(o, 0, -1.2, 0, 2.5, 2.4, 0.14, C.white, { r: 0.06 });
      const gz = 0.08;
      flat(o, [[-1.1, -1.0, gz], [1.1, -1.0, gz], [1.1, 1.0, gz], [-1.1, 1.0, gz]], [0, 0, 1], "#9fd8ff", 1);
      flat(o, [[-1.1, -1.0, gz + 0.001], [1.1, -1.0, gz + 0.001], [1.1, 0.1, gz + 0.001], [-1.1, 0.1, gz + 0.001]], [0, 0, 1], "#c9ecff", 1);
      push(o, mT(0, 0, gz + 0.004));
      discXY(o, -0.5, 0.65, 0, 0.35, 0.12, "#ffffff", 1); discXY(o, 0.7, 0.8, 0, 0.3, 0.1, "#ffffff", 1);
      
      rbox(o, 0.1, -0.85, 0.002, 0.08, 0.6, 0.01, "#a86a45", { r: 0, noOutline: true }); discXY(o, 0.1, -0.1, 0.003, 0.4, 0.38, "#4fb86c", 1, 1, 12);
      pop(o);
      rbox(o, 0, -0.0, 0.06, 0.07, 2.2, 0.06, C.white, { r: 0.02, noOutline: true, }); rbox(o, 0, -0.55, 0.06, 2.3, 0.07, 0.06, C.white, { r: 0.02, noOutline: true });
      rbox(o, 0, -1.28, 0.15, 2.8, 0.1, 0.34, C.white, { r: 0.04 });
      cyl(o, 0, 1.2, 0.22, 0.04, 3.4, C.wood, { axis: "x", seg: 8 }); for (const s of [-1, 1]) ell(o, s * 1.72, 1.2, 0.22, 0.08, 0.08, 0.08, C.wood, { lat: 3, lon: 6 });
      for (const s of [-1, 1]) {
        const cx = s * 1.43;
        rbox(o, cx, -1.25, 0.2, 0.62, 2.45, 0.15, C.pink, { r: 0.07 });
        gingham(o, [cx - 0.31, -1.25, 0.285], [0.62, 0, 0], [0, 2.45, 0], 4, 14, "#fff0f5", [0, 0, 1]);
        push(o, mT(s * 1.13, -0.2, 0.32)); for (const q of [-1, 1]) { push(o, mmul(mRZ(q * 0.35), mT(q * 0.08, 0, 0))); ell(o, 0, 0, 0, 0.12, 0.08, 0.04, "#ff7aa5", { lat: 3, lon: 7, noOutline: true }); pop(o); } ell(o, 0, 0, 0.03, 0.05, 0.05, 0.04, "#ff5f9f", { lat: 3, lon: 6, noOutline: true }); pop(o);
      }
    } },
  };
  CAT.extend(DEFS, { books, heart });

  const CATS = [
    { id: "furniture", name: "Meubels", emoji: "🛏️" },
    { id: "floor", name: "Vloer", emoji: "🪴" },
    { id: "decor", name: "Spulletjes", emoji: "🧸" },
    { id: "wall", name: "Muur", emoji: "🖼️" },
    { id: "colors", name: "Kleuren", emoji: "🎨" },
  ];

  const WALL_COLORS = [
    { name: "Roze", a: "#ffc7da", b: "#ffe0ea", accent: "#ff9fc0" }, { name: "Crème", a: "#ffeed9", b: "#fff8ee", accent: "#f6d3a8" },
    { name: "Mint", a: "#bfeedd", b: "#dbf8ee", accent: "#8fdcc0" }, { name: "Lavendel", a: "#dacdff", b: "#ece5ff", accent: "#b9a3f0" },
    { name: "Hemel", a: "#bfe1ff", b: "#dff0ff", accent: "#95c8f5" }, { name: "Perzik", a: "#ffd2b8", b: "#ffe6d6", accent: "#ffb48e" },
    { name: "Citroen", a: "#fff0a8", b: "#fff8cc", accent: "#f2dc72" }, { name: "Wit", a: "#ffffff", b: "#f6eff3", accent: "#f2d4e0" },
  ];
  const WALL_PATTERNS = [{ id: "stripe-berry", name: "Strepen + aardbeien" }, { id: "stripe", name: "Strepen" }, { id: "plain", name: "Effen" }, { id: "dots", name: "Stippen" }];
  const FLOORS = [
    { name: "Warm hout", kind: "wood", a: "#f1b685" }, { name: "Licht eiken", kind: "wood", a: "#f2d3a6" }, { name: "Roze hout", kind: "wood", a: "#f6bccd" },
    { name: "Wit hout", kind: "wood", a: "#f4ede7" }, { name: "Roze tegels", kind: "tile", a: "#ffc2d6", b: "#fff1f6" }, { name: "Mint tegels", kind: "tile", a: "#bfeedd", b: "#effcf6" },
  ];

  /* ====================================================================== layout */
  const defaultDesign = () => ({
    wall: 0, pattern: 0, floor: 0,
    sally: { x: 6.5, z: 6.5 },
    items: [
      { t: "wardrobe", x: 1.55, z: 0.7, rot: 0 }, { t: "vanity", x: 0.7, z: 2.95, rot: Math.PI / 2 }, { t: "stool", x: 1.9, z: 2.95, rot: 0.4 },
      { t: "bed", x: 5.6, z: 2.3, rot: 0 }, { t: "nightstand", x: 8.3, z: 0.75, rot: 0 }, { t: "plant_big", x: 10.2, z: 0.9, rot: 0 },
      { t: "bench", x: 5.6, z: 5.25, rot: 0 }, { t: "rug_cloud", x: 6.6, z: 6.0, rot: 0 },
      { t: "desk", x: 0.8, z: 8.2, rot: Math.PI / 2 }, { t: "chair", x: 2.2, z: 8.2, rot: -Math.PI / 2 }, { t: "plant_small", x: 3.6, z: 9.3, rot: 0 },
      { t: "lamp_strawberry", x: 8.3, z: 0.7, rot: 0 }, { t: "vase", x: 8.85, z: 0.85, rot: 0 }, { t: "teddy", x: 3.35, z: 0.8, rot: 0.3, skip: true },
      { t: "window", wall: "B", u: 5.9, v: 2.35 },
      { t: "frame_strawberry", wall: "A", u: 5.0, v: 3.35 }, { t: "frame_bow", wall: "A", u: 6.75, v: 3.3 }, { t: "frame_sally", wall: "A", u: 5.9, v: 2.55 },
      { t: "shelf_plant", wall: "A", u: 3.3, v: 3.0 }, { t: "shelf_plush", wall: "B", u: 3.0, v: 3.0 }, { t: "shelf_books", wall: "B", u: 8.3, v: 2.7 },
      { t: "mirror_wall", wall: "A", u: 9.9, v: 2.7 },
    ].filter((i) => !i.skip),
  });

  /* ====================================================================== Sally (3D model) */
  function buildSally(o, P) {
    const skin = "#f4bd9a", hair = "#8c4630", hair2 = "#a35a3c", pink = "#ffb3cb", pinkD = "#ff8fb3", white = "#fffafa", hat = "#ffc3d6";
    const bob = P.moving ? Math.abs(Math.sin(P.t * 9)) * 0.05 : Math.sin(P.t * 2) * 0.012;
    push(o, mmul(mT(P.x, P.y + bob, P.z), mmul(mRY(P.yaw), mS(0.82))));
    const sw = P.moving ? Math.sin(P.t * 9) * 0.7 : 0;
    // legs, socks and sneakers
    for (const s of [-1, 1]) {
      push(o, mmul(mT(s * 0.11, 0.58, 0), mRX(s * sw)));
      cyl(o, 0, -0.1, 0, 0.055, 0.2, skin, { seg: 8 });
      cyl(o, 0, -0.3, 0, 0.075, 0.28, white, { seg: 9 });
      ell(o, 0, -0.5, 0.05, 0.12, 0.085, 0.18, white, { lat: 4, lon: 9 });
      ell(o, 0, -0.5, 0.15, 0.115, 0.07, 0.1, pinkD, { lat: 3, lon: 8, noOutline: true });
      ell(o, 0, -0.55, 0.05, 0.125, 0.03, 0.19, "#ffd0e0", { lat: 3, lon: 9, noOutline: true });
      pop(o);
    }
    // gingham skirt + blouse + apron
    cyl(o, 0, 0.74, 0, 0.36, 0.3, pink, { seg: 12, rt: 0.24, alt: "#fff0f5", cap: pink });
    cyl(o, 0, 0.6, 0, 0.375, 0.04, "#fff0f5", { seg: 12, rt: 0.37, noOutline: true });
    ell(o, 0, 1.04, 0, 0.25, 0.24, 0.2, white, { lat: 5, lon: 10 });
    rbox(o, 0, 0.66, 0.2, 0.32, 0.36, 0.05, pinkD, { r: 0.04, noOutline: true });
    rbox(o, 0, 0.98, 0.18, 0.2, 0.22, 0.05, pinkD, { r: 0.03, noOutline: true });
    ell(o, 0, 0.76, 0.24, 0.055, 0.065, 0.025, C.red, { lat: 3, lon: 7, noOutline: true });
    for (const y of [1.08, 0.98]) ell(o, 0, y, 0.2, 0.03, 0.03, 0.02, "#ff7aa5", { lat: 3, lon: 6, noOutline: true });
    for (const s of [-1, 1]) {
      // arms
      push(o, mmul(mT(s * 0.29, 1.1, 0), mmul(mRZ(s * 0.22), mRX(-s * sw * 0.9))));
      cyl(o, 0, -0.07, 0, 0.075, 0.14, white, { seg: 8 }); cyl(o, 0, -0.15, 0, 0.082, 0.05, pink, { seg: 8, noOutline: true });
      cyl(o, 0, -0.26, 0, 0.05, 0.16, skin, { seg: 8 }); ell(o, 0, -0.36, 0, 0.06, 0.06, 0.06, skin, { lat: 4, lon: 8 });
      pop(o);
    }
    // bow behind
    for (const s of [-1, 1]) { push(o, mmul(mT(s * 0.1, 0.9, -0.22), mRZ(s * 0.4))); ell(o, 0, 0, 0, 0.12, 0.07, 0.04, pinkD, { lat: 3, lon: 8, noOutline: true }); pop(o); }
    // head
    push(o, mT(0, 1.55, 0));
    ell(o, 0, 0, 0, 0.42, 0.38, 0.38, skin, { lat: 7, lon: 14 });
    ell(o, 0, 0.05, -0.1, 0.45, 0.42, 0.38, hair, { lat: 6, lon: 12 });
    ell(o, 0.05, 0.3, 0.2, 0.36, 0.1, 0.15, hair2, { lat: 3, lon: 9 });
    for (const s of [-1, 1]) { ell(o, s * 0.4, -0.12, 0.08, 0.075, 0.26, 0.13, hair, { lat: 4, lon: 8 }); ell(o, s * 0.31, 0.2, 0.2, 0.15, 0.08, 0.14, hair2, { lat: 3, lon: 8, noOutline: true }); }
    // ponytail
    ell(o, 0, 0.0, -0.46, 0.15, 0.15, 0.12, pinkD, { lat: 3, lon: 8 });
    ell(o, 0, -0.2, -0.52, 0.2, 0.3, 0.14, hair, { lat: 4, lon: 9 }); ell(o, 0.03, -0.55, -0.5, 0.17, 0.3, 0.12, hair, { lat: 4, lon: 9 });
    // face
    const blink = P.blink ? 0.1 : 1;
    for (const s of [-1, 1]) {
      ell(o, s * 0.15, -0.02, 0.345, 0.1, 0.125 * blink, 0.05, white, { lat: 4, lon: 9, noOutline: true });
      ell(o, s * 0.15, -0.025, 0.385, 0.075, 0.105 * blink, 0.03, "#6b3a28", { lat: 4, lon: 9, noOutline: true });
      ell(o, s * 0.15, -0.025, 0.405, 0.04, 0.06 * blink, 0.02, "#2c1a1a", { lat: 3, lon: 7, noOutline: true });
      if (!P.blink) { ell(o, s * 0.15 + 0.03, 0.03, 0.415, 0.022, 0.03, 0.012, white, { lat: 3, lon: 6, e: true, noOutline: true }); ell(o, s * 0.15 - 0.03, -0.07, 0.415, 0.012, 0.016, 0.01, white, { lat: 3, lon: 6, e: true, noOutline: true }); }
      push(o, mmul(mT(s * 0.16, 0.14, 0.35), mRZ(-s * 0.15))); rbox(o, 0, -0.012, 0, 0.14, 0.03, 0.03, "#7a3a24", { r: 0.01, noOutline: true }); pop(o);
      ell(o, s * 0.26, -0.14, 0.3, 0.065, 0.045, 0.025, "#ff9aa8", { lat: 3, lon: 8, noOutline: true });
    }
    ell(o, 0, -0.07, 0.385, 0.03, 0.025, 0.025, "#e7a07e", { lat: 3, lon: 6, noOutline: true });
    ell(o, 0, -0.19, 0.355, 0.1, 0.05, 0.035, "#8e2f3f", { lat: 3, lon: 10, noOutline: true });
    ell(o, 0, -0.2, 0.362, 0.05, 0.025, 0.025, "#ff7a8a", { lat: 3, lon: 8, noOutline: true });
    // chef hat with strawberry badge
    cyl(o, 0, 0.36, 0, 0.4, 0.14, "#ffb3cb", { seg: 14, rt: 0.42 });
    ell(o, 0, 0.52, 0, 0.45, 0.26, 0.45, hat, { lat: 5, lon: 12 });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; ell(o, Math.cos(a) * 0.28, 0.6, Math.sin(a) * 0.28, 0.2, 0.16, 0.2, "#ffcadb", { lat: 3, lon: 8 }); }
    ell(o, 0.2, 0.38, 0.4, 0.075, 0.085, 0.03, C.red, { lat: 3, lon: 7, noOutline: true });
    ell(o, 0.2, 0.46, 0.4, 0.07, 0.025, 0.03, C.green, { lat: 3, lon: 6, noOutline: true });
    pop(o);
    pop(o);
  }

  /* ====================================================================== game */
  const hullOf = (pts) => { // convex hull (monotone chain)
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    const up = []; for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  };
  const inPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

  /* ---------- ruimtes ---------- */
  const BEDROOM = {
    id: "bedroom", title: "Slaapkamer", W, D, H,
    doors: [{ to: "hall", wall: "A", u: 11.25, w: 1.4, h: 3.2, label: "Door de nieuwe deur", stand: [11.25, 0.6], spawnFrom: [11.1, 2.2], kind: "new" }],
    walls: { A: { u0: 0.05, u1: W - 0.05, vmax: H - 0.1 }, B: { u0: 0.05, u1: D - 0.05, vmax: H - 0.1 } },
    camera: () => setCamera([W / 2 + 0.2, 1.4, D / 2 - 0.2], 0.62, 0.5, 15.5, 880, 500, 330),
  };
  const ROOMS = { bedroom: BEDROOM, hall: RENO.ROOMS.hall, abandoned: RENO.ROOMS.abandoned };
  // vaste architectuur van de verlaten kamer waar nieuwe wanddecoratie niet automatisch op komt
  const FIXED = { abandoned: [{ wall: "L", u: 3.6, v: 2.7, w: 4.2, h: 3.1 }, { wall: "N", u: 10.5, v: 2.8, w: 2.6, h: 1.4 }, { wall: "N", u: 6.4, v: 3.0, w: 3.2, h: 1.8 }] };

  // lokaal assenstelsel van een wanddecoratie: x = rechts voor de kijker, y = omhoog, z = de kamer in
  const wallMatrix = (room, wall, u, v) => {
    if (wall === "A") return mmul(mT(u, v, 0), mS(-1, 1, 1));
    if (wall === "B") return mmul(mT(0, v, u), mmul(mRY(Math.PI / 2), mS(-1, 1, 1)));
    if (wall === "N") return mT(u, v, 0);
    return wall === "L" ? mmul(mT(0, v, u), mRY(Math.PI / 2)) : mmul(mT(room.W, v, u), mRY(-Math.PI / 2));
  };
  const wallHit = (room, wall, sx, sy) => {
    const alongX = wall === "A" || wall === "N";
    const h = alongX ? hitAxis(sx, sy, 2, 0) : hitAxis(sx, sy, 0, wall === "R" ? room.W : 0);
    if (!h) return null;
    const u = alongX ? h[0] : h[2], w = room.walls[wall];
    return u >= w.u0 && u <= w.u1 && h[1] > 0 && h[1] < room.H ? { u, v: h[1], t: h[3] } : null;
  };

  /* ---------- miniaturen voor het menu ---------- */
  const thumbs = new Map();
  function thumb(type, c) {
    const key = type + "|" + c;
    if (thumbs.has(key)) return thumbs.get(key);
    const d = DEFS[type];
    if (d.wall) { setCamera([0, 0, 0], 0.22, 0.14, 24, 900, 0, 0); CAM.r = [-CAM.r[0], -CAM.r[1], -CAM.r[2]]; }
    else setCamera([0, d.h / 2, 0], 0.62, d.rug ? 0.9 : 0.42, 24, 900, 0, 0);
    const o = newObj(d.rug ? 0 : 0.026);
    o.tint = CAT.tint(type, c);
    d.build(o, {});
    CAT.recolor(o, type, c);
    bake(o);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const f of o.done.hull.concat(o.done.faces)) for (let i = 0; i < f.pts.length; i += 2) { x0 = Math.min(x0, f.pts[i]); x1 = Math.max(x1, f.pts[i]); y0 = Math.min(y0, f.pts[i + 1]); y1 = Math.max(y1, f.pts[i + 1]); }
    const cv = document.createElement("canvas"); cv.width = 200; cv.height = 160;
    const g = cv.getContext("2d"), k = Math.min(188 / (x1 - x0), 148 / (y1 - y0));
    g.translate(100 - ((x0 + x1) / 2) * k, 80 - ((y0 + y1) / 2) * k); g.scale(k, k);
    paint(g, o);
    const url = cv.toDataURL();
    thumbs.set(key, url);
    return url;
  }

  const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

  class SallyRoom {
    constructor(root) {
      this.root = root;
      this.canvas = root.querySelector(".sb-canvas");
      this.ctx = this.canvas.getContext("2d");
      this.keys = new Set();
      this.mode = "walk";
      this.roomId = "bedroom";
      this.sel = null;
      this.drag = null;
      this.slot = Number(localStorage.getItem(SAVE_KEY + ".slot")) || 1;
      this.dirty = false;
      this.t = 0;
      this.sally = { x: 6.5, z: 6.5, yaw: 0.6, tyaw: 0.6, moving: false, target: null, via: null, blink: 3 };
      this.nextId = 1;
      this.tab = "furniture";
      this.pickColor = {};
      this.modal = null;
      this.armed = new Set(BEDROOM.doors);
      this.worlds = { bedroom: null, hall: this.makeWorld({}), abandoned: this.makeWorld(RENO.store.read().abandoned || {}) };
      this.load(this.slot, true);
      this.buildPanel();
      this.bind();
      this.resize();
      this.last = performance.now();
      this.raf = requestAnimationFrame((n) => this.frame(n));
    }
    destroy() {
      this.persist();
      this.game?.stop();
      cancelAnimationFrame(this.raf);
      for (const [t, f, o] of this.listeners) t.removeEventListener(f, o?.fn || o, o?.opt);
      this.ro?.disconnect();
      this.music?.stop();
    }

    /* ---------- design / persistence ---------- */
    get R() { return ROOMS[this.roomId]; }
    get world() { return this.worlds[this.roomId]; }
    get items() { return this.world.items; }
    set items(v) { this.world.items = v; }
    get design() { return this.world.design; }
    makeWorld(d) {
      return {
        design: { wall: d.wall ?? 0, pattern: d.pattern ?? 0, floor: d.floor ?? 0 },
        items: (d.items || []).filter((i) => DEFS[i.t]).map((i) => ({ id: this.nextId++, t: i.t, c: i.c ? 1 : 0, x: i.x ?? 6, z: i.z ?? 5, y: i.y ?? 0, rot: i.rot || 0, wall: i.wall, u: i.u, v: i.v ?? DEFS[i.t].v, ver: 1 })),
      };
    }
    applyDesign(d) { // vervangt het ontwerp van Sally's gewone slaapkamer
      const w = (this.worlds.bedroom = this.makeWorld(d));
      for (const it of w.items) if (!DEFS[it.t].wall) it.y = this.supportY(it, w.items);
      this.bedroomSpot = { x: d.sally?.x ?? 6.5, z: d.sally?.z ?? 6.5 };
      if (this.roomId === "bedroom") Object.assign(this.sally, this.bedroomSpot, { target: null, via: null });
      this.sel = null; this.shell = null;
    }
    serialise(id = this.roomId) {
      const w = this.worlds[id], pos = id === this.roomId ? this.sally : this.bedroomSpot;
      return { v: 1, wall: w.design.wall, pattern: w.design.pattern, floor: w.design.floor, sally: { x: +pos.x.toFixed(2), z: +pos.z.toFixed(2) },
        items: w.items.map((i) => (DEFS[i.t].wall ? { t: i.t, c: i.c, wall: i.wall, u: +i.u.toFixed(2), v: +i.v.toFixed(2) } : { t: i.t, c: i.c, x: +i.x.toFixed(2), z: +i.z.toFixed(2), rot: +i.rot.toFixed(3) })) };
    }
    /** Alles wordt direct bewaard: de verlaten kamer definitief, de slaapkamer als concept naast de slots. */
    persist() {
      const draft = { slot: this.slot, dirty: this.dirty, data: this.serialise("bedroom") };
      const abandoned = this.serialise("abandoned");
      RENO.store.patch((d) => { d.draft = draft; d.abandoned = abandoned; });
    }
    queuePersist() { clearTimeout(this._pt); this._pt = setTimeout(() => this.persist(), 150); }
    load(slot, silent) {
      let d = null;
      try { d = JSON.parse(localStorage.getItem(`${SAVE_KEY}.slot${slot}`) || "null"); } catch {}
      const draft = silent ? RENO.store.read().draft : null;
      const useDraft = draft?.dirty && draft.slot === slot;
      this.slot = slot; this.applyDesign(useDraft ? draft.data : d || defaultDesign()); this.dirty = !!useDraft;
      try { localStorage.setItem(SAVE_KEY + ".slot", String(slot)); } catch {}
      if (!silent) { this.persist(); this.toast(d ? `Slot ${slot} geladen` : `Slot ${slot} is nog leeg: standaardkamer`); this.updateUI(); }
    }
    save() {
      try { localStorage.setItem(`${SAVE_KEY}.slot${this.slot}`, JSON.stringify(this.serialise("bedroom"))); this.dirty = false; this.persist(); this.toast(`💾 Opgeslagen in slot ${this.slot}!`); }
      catch { this.toast("Opslaan lukte niet (opslag vol?)"); }
      this.updateUI();
    }
    touch() { if (this.roomId === "bedroom") this.dirty = true; this.queuePersist(); this.updateUI(); }

    /* ---------- kamers en deuren ---------- */
    done() { return RENO.store.done(); }
    isLocked(type) { return this.roomId === "abandoned" && !this.done()[CAT.repairFor(type)]; }
    enterRoom(door) {
      const from = this.roomId, to = door.to;
      this.persist();
      if (from === "bedroom") this.bedroomSpot = { x: this.sally.x, z: this.sally.z };
      this.roomId = to; this.sel = null; this.drag = null; this.shell = null;
      this.mode = "walk"; this.root.dataset.mode = "walk"; this.root.dataset.room = to;
      const back = this.R.doors.find((d) => d.to === from) || this.R.doors[0];
      const [x, z] = back.spawnFrom;
      const yaw = Math.atan2(x - back.stand[0], z - back.stand[1]);
      Object.assign(this.sally, { x, z, yaw, tyaw: yaw, target: null, via: null, moving: false });
      this.armed = new Set(); this.keys.clear(); this.pad = null;
      for (const it of this.items) it._k = null;
      const fade = this.q(".sb-fade"); fade.classList.remove("go"); void fade.offsetWidth; fade.classList.add("go");
      this.q(".sb-who small").textContent = this.R.title;
      this.canvas.setAttribute("aria-label", this.R.title);
      this.toast(`🚪 ${to === "abandoned" ? "Sally's Abandoned Bedroom" : this.R.title}`);
      this.updateUI(); this.resize();
    }
    doorDist(d) { return Math.hypot(this.sally.x - d.stand[0], this.sally.z - d.stand[1]); }
    nearDoor() { return this.R.doors.find((d) => this.doorDist(d) < 1.7) || null; }
    checkDoors() {
      const s = this.sally;
      if (s.via && !s.target) { const d = s.via; s.via = null; this.enterRoom(d); return; }
      for (const d of this.R.doors) {
        const dist = this.doorDist(d);
        if (dist > 1.15) this.armed.add(d);
        else if (dist < 0.6 && this.armed.has(d)) { this.enterRoom(d); return; }
      }
    }

    /* ---------- geometry helpers ---------- */
    extent(it) { // axis-aligned half extents of the footprint
      const d = DEFS[it.t], c = Math.abs(Math.cos(it.rot)), s = Math.abs(Math.sin(it.rot));
      return { hx: (c * d.w + s * d.d) / 2, hz: (s * d.w + c * d.d) / 2 };
    }
    supportY(it, items = this.items) {
      const d = DEFS[it.t];
      if (d.wall || d.rug || d.cat === "furniture" || d.cat === "floor") return 0;
      let y = 0;
      for (const o of items) {
        const od = DEFS[o.t];
        if (o === it || od.wall || !od.top) continue;
        const dx = it.x - o.x, dz = it.z - o.z, c = Math.cos(o.rot), s = Math.sin(o.rot);
        const lx = dx * c - dz * s, lz = dx * s + dz * c;
        if (Math.abs(lx) <= od.w / 2 && Math.abs(lz) <= od.d / 2) y = Math.max(y, od.top);
      }
      return y;
    }
    restack() { for (const it of this.items) { const d = DEFS[it.t]; if (!d.wall && d.cat === "decor") { const y = this.supportY(it); if (y !== it.y) { it.y = y; it.ver++; } } } }
    junk() {
      if (!this.R.junk) return [];
      const done = this.done(), key = this.roomId + "|" + Object.keys(done).join();
      if (this._junkKey !== key) { this.setupCamera(); this._junk = this.R.junk(done); this._junkKey = key; }
      return this._junk;
    }
    collides(x, z, r = 0.3) {
      for (const j of this.junk()) if (j.solid && Math.abs(x - j.x) < j.hx + r * 0.5 && Math.abs(z - j.z) < j.hz + r * 0.5) return true;
      for (const it of this.items) {
        const d = DEFS[it.t];
        if (!d.solid) continue;
        const dx = x - it.x, dz = z - it.z, c = Math.cos(it.rot), s = Math.sin(it.rot);
        const lx = dx * c - dz * s, lz = dx * s + dz * c;
        const px = clamp(lx, -d.w / 2, d.w / 2), pz = clamp(lz, -d.d / 2, d.d / 2);
        if ((lx - px) ** 2 + (lz - pz) ** 2 < r * r) return true;
      }
      return false;
    }
    walkable(x, z) { // binnen de muren (en binnen beeld) van de huidige ruimte
      const R = this.R;
      z = clamp(z, 0.45, R.zMax ?? R.D - 0.45);
      const m = R.xMargin ? R.xMargin(z) : 0.45;
      return { x: clamp(x, m, R.W - m), z };
    }

    /* ---------- items ---------- */
    keyOf(it) { return `${this.roomId}|${it.c}|${it.x}|${it.z}|${it.y}|${it.rot}|${it.wall}|${it.u}|${it.v}|${it.ver}`; }
    meshOf(it) {
      const k = this.keyOf(it);
      if (it._k === k) return it._o;
      const d = DEFS[it.t], o = newObj(0.026);
      this.setupCamera();
      o.tint = CAT.tint(it.t, it.c);
      const M = d.wall ? wallMatrix(this.R, it.wall, it.u, it.v) : mmul(mT(it.x, it.y, it.z), mRY(it.rot));
      push(o, M);
      if (d.rug) o.outline = 0;
      d.build(o, it);
      pop(o);
      CAT.recolor(o, it.t, it.c);
      bake(o);
      // screen hull of the bounding box (picking + selection outline)
      const pts = [];
      for (const sx of [-1, 1]) for (const sy of d.wall ? [-0.5, 0.5] : [0, 1]) for (const sz of d.wall ? [0, 0.4] : [-1, 1]) {
        const q = project(...mp(M, d.wall ? [sx * d.w / 2, sy * d.h, sz] : [sx * d.w / 2, sy * d.h, sz * d.d / 2]));
        pts.push([q[0], q[1]]);
      }
      it._hull = hullOf(pts);
      it._k = k; it._o = o;
      return o;
    }
    orderItems(list) {
      const info = list.map((it) => { const e = it.hx != null ? it : this.extent(it); return { it, x0: it.x - e.hx, x1: it.x + e.hx, z0: it.z - e.hz, z1: it.z + e.hz, y0: it.y, key: it.x + it.z + it.y * 0.01 + (it.id || 0) * 1e-6 }; });
      // van voren gezien is alleen de diepte (z) bepalend voor wat achter wat staat
      const front = this.roomId !== "bedroom";
      const n = info.length, adj = Array.from({ length: n }, () => []), indeg = new Array(n).fill(0), eps = 0.001;
      if (front) for (const i of info) i.key = i.it.z + i.it.y * 0.5;
      const behind = (a, b) => (!front && a.x1 <= b.x0 + eps) || a.z1 <= b.z0 + eps;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const A = info[i], B = info[j], ab = behind(A, B), ba = behind(B, A);
        let first;
        if (ab && !ba) first = i; else if (ba && !ab) first = j;
        else if (!ab && !ba && Math.abs(A.y0 - B.y0) > 0.04) first = A.y0 < B.y0 ? i : j;
        else first = A.key <= B.key ? i : j;
        const second = first === i ? j : i;
        adj[first].push(second); indeg[second]++;
      }
      const out = [], done = new Array(n).fill(false);
      for (let c = 0; c < n; c++) {
        let best = -1;
        for (let i = 0; i < n; i++) if (!done[i] && indeg[i] === 0 && (best < 0 || info[i].key < info[best].key)) best = i;
        if (best < 0) for (let i = 0; i < n; i++) if (!done[i] && (best < 0 || info[i].key < info[best].key)) best = i;
        done[best] = true; out.push(info[best].it);
        for (const k of adj[best]) indeg[k]--;
      }
      return out;
    }
    wallFree(def, wall, u, v) {
      const hit = (o) => o.wall === wall && Math.abs(o.u - u) < (o.w + def.w) / 2 && Math.abs(o.v - v) < (o.h + def.h) / 2;
      if (this.R.doors.some((d) => hit({ wall: d.wall, u: d.u, v: d.h / 2, w: d.w + 0.3, h: d.h }))) return false;
      if ((FIXED[this.roomId] || []).some(hit)) return false;
      return !this.items.some((o) => DEFS[o.t].wall && hit({ wall: o.wall, u: o.u, v: o.v, w: DEFS[o.t].w, h: DEFS[o.t].h }));
    }
    findSpot(def) {
      const R = this.R;
      if (def.wall) {
        const names = this.roomId === "bedroom" ? ["A", "B"] : ["N", "R", "L"];
        for (const v of [def.v ?? 3, 1.9]) for (const wall of names) {
          const w = R.walls[wall];
          for (let u = Math.max(w.u0 + def.w / 2, wall === "A" || wall === "B" ? 2.2 : 0); u <= w.u1 - def.w / 2; u += 0.4) if (this.wallFree(def, wall, u, v)) return { wall, u, v };
        }
        return { wall: names[0], u: 6, v: def.v ?? 3 };
      }
      const sx = this.sally.x - Math.sin(this.sally.yaw) * 1.4, sz = this.sally.z - Math.cos(this.sally.yaw) * 1.4;
      const here = this.walkable(sx, sz);
      const cands = this.roomId === "bedroom"
        ? [[clamp(sx, 1.5, W - 1.5), clamp(sz, 1.5, D - 1.5)], [6, 6.5], [4, 6.5], [8.5, 6], [6, 8], [9, 8.5], [3, 5]]
        : [[here.x, here.z], [7, 6], [4.5, 5], [9, 5], [6, 3], [8, 2], [4, 2.5], [7, 8], [5, 8.5], [3.5, 4]];
      for (const [x, z] of cands) {
        if (def.rug || def.cat === "decor") return { x, z };
        const busy = this.items.some((o) => !DEFS[o.t].wall && !DEFS[o.t].rug && Math.hypot(o.x - x, o.z - z) < 1.6) || this.junk().some((j) => Math.hypot(j.x - x, j.z - z) < 1.6);
        if (!busy) return { x, z };
      }
      return { x: R.W / 2, z: R.D / 2 };
    }
    addItem(type, c = this.pickColor[type] || 0) {
      const def = DEFS[type];
      if (this.roomId === "hall" || !def) return false;
      if (this.items.some((i) => i.t === type)) { this.toast(`${def.name} staat al in deze kamer`); return false; }
      if (this.isLocked(type)) { this.toast("🔒 Voer eerst de reparatie uit"); return false; }
      const spot = this.findSpot(def);
      const it = { id: this.nextId++, t: type, c, x: spot.x ?? 0, z: spot.z ?? 0, y: 0, rot: 0, wall: spot.wall, u: spot.u, v: spot.v, ver: 1 };
      this.items.push(it);
      this.clampItem(it);
      if (!def.wall) it.y = this.supportY(it);
      this.sel = it.id; if (this.mode !== "edit") this.setMode("edit");
      this.touch(); this.toast(`${def.emoji} ${def.name} geplaatst: sleep om te verplaatsen`);
      return true;
    }
    selected() { return this.items.find((i) => i.id === this.sel); }
    duplicateSel() {
      const it = this.selected(); if (!it) return;
      const c = { ...it, id: this.nextId++, ver: 1, _k: null, _o: null };
      if (c.wall) c.u += 0.8; else { c.x += 0.6; c.z += 0.6; }
      this.items.push(c); this.sel = c.id; this.clampItem(c);
      if (!DEFS[c.t].wall) c.y = this.supportY(c);
      this.touch();
    }
    removeSel() { const it = this.selected(); if (!it) return; this.items = this.items.filter((i) => i !== it); this.sel = null; this.restack(); this.touch(); this.toast(`${DEFS[it.t].emoji} Weggehaald`); }
    recolorSel() { const it = this.selected(); if (!it) return; it.c = it.c ? 0 : 1; it.ver++; this.touch(); this.toast(`🎨 ${CAT.VARIANTS[it.t].names[it.c]}`); }
    rotateSel(a) { const it = this.selected(); if (!it || DEFS[it.t].wall) return; it.rot = mod(it.rot + a + Math.PI, TAU) - Math.PI; it.ver++; this.clampItem(it); this.restack(); this.touch(); }
    clampItem(it) {
      const d = DEFS[it.t], R = this.R;
      if (d.wall) { const w = R.walls[it.wall]; it.u = clamp(it.u, w.u0 + d.w / 2, w.u1 - d.w / 2); it.v = clamp(it.v, d.h / 2 + 0.3, w.vmax - d.h / 2); return; }
      const e = this.extent(it);
      it.z = clamp(it.z, e.hz + 0.02, (R.zMax ?? R.D) - e.hz - 0.02);
      const m = Math.max(e.hx + 0.02, R.xMargin ? R.xMargin(it.z) + e.hx * 0.5 : 0);
      it.x = clamp(it.x, m, R.W - m);
    }
    moveItem(it, x, z) {
      const nx = Math.round(x * 20) / 20, nz = Math.round(z * 20) / 20;
      if (nx === it.x && nz === it.z) return;
      it.x = nx; it.z = nz; this.clampItem(it);
      if (DEFS[it.t].cat === "decor") it.y = this.supportY(it);
      it.ver++; this.restack(); this.touch();
    }

    /* ---------- walking ---------- */
    inputVector() {
      const k = this.keys; let ix = 0, iy = 0;
      if (k.has("KeyA") || (this.mode === "walk" && k.has("ArrowLeft"))) ix -= 1;
      if (k.has("KeyD") || (this.mode === "walk" && k.has("ArrowRight"))) ix += 1;
      if (k.has("KeyW") || (this.mode === "walk" && k.has("ArrowUp"))) iy += 1;
      if (k.has("KeyS") || (this.mode === "walk" && k.has("ArrowDown"))) iy -= 1;
      if (this.pad) { ix += this.pad.x; iy += this.pad.y; }
      return [ix, iy];
    }
    updateSally(dt) {
      const s = this.sally; let [ix, iy] = this.modal ? [0, 0] : this.inputVector();
      const fx = CAM.f[0], fz = CAM.f[2], fl = Math.hypot(fx, fz), rx = CAM.r[0], rz = CAM.r[2];
      let dx = (fx / fl) * iy + rx * ix, dz = (fz / fl) * iy + rz * ix;
      if (!dx && !dz && s.target) {
        const tx = s.target.x - s.x, tz = s.target.z - s.z, l = Math.hypot(tx, tz);
        if (l < 0.12) s.target = null; else { dx = tx / l; dz = tz / l; }
      } else if (dx || dz) { s.target = null; s.via = null; }
      const l = Math.hypot(dx, dz);
      s.moving = false;
      if (l > 0) {
        dx /= l; dz /= l;
        const sp = 3.3 * dt, was = this.collides(s.x, s.z);
        let moved = false;
        const n = this.walkable(s.x + dx * sp, s.z + dz * sp);
        const go = (x, z) => { moved = Math.hypot(x - s.x, z - s.z) > sp * 0.15; s.x = x; s.z = z; };
        if (was || !this.collides(n.x, n.z)) go(n.x, n.z);
        else if (!this.collides(n.x, s.z)) go(n.x, s.z);
        else if (!this.collides(s.x, n.z)) go(s.x, n.z);
        s.moving = moved;
        if (!moved && s.target) s.target = null;
        s.tyaw = Math.atan2(dx, dz);
      }
      s.yaw += (mod(s.tyaw - s.yaw + Math.PI, TAU) - Math.PI) * (1 - Math.exp(-dt * 12));
      s.blink -= dt; if (s.blink < -0.14) s.blink = 2 + Math.random() * 3;
    }

    /* ---------- rendering ---------- */
    setupCamera() { this.R.camera(); }
    buildShell() {
      const d = this.design, wc = WALL_COLORS[d.wall], fl = FLOORS[d.floor], pat = WALL_PATTERNS[d.pattern].id, objs = [];
      const base = newObj(0);
      // dollhouse base slab + floor
      rbox(base, W / 2 - 0.1, -0.7, D / 2 - 0.1, W + 0.5, 0.7, D + 0.5, "#fff1e2", { r: 0.12, noOutline: true });
      const up = [0, 1, 0];
      if (fl.kind === "wood") {
        flat(base, [[0, 0.001, 0], [W, 0.001, 0], [W, 0.001, D], [0, 0.001, D]], up, mix(fl.a, "#6a3b2a", 0.12));
        for (let r = 0; r < D; r++) {
          let x = -hash(r * 3.7) * 3.2;
          while (x < W) {
            const len = 2.6 + hash(r * 9.1 + x) * 2.4, x0 = Math.max(0, x), x1 = Math.min(W, x + len);
            if (x1 - x0 > 0.05) flat(base, [[x0 + 0.015, 0.002, r + 0.02], [x1 - 0.015, 0.002, r + 0.02], [x1 - 0.015, 0.002, r + 0.98], [x0 + 0.015, 0.002, r + 0.98]], up, mix(fl.a, hash(r * 5.3 + x) > 0.5 ? "#ffffff" : "#c98a62", 0.06 + hash(r + x * 1.3) * 0.08), 8);
            x += len;
          }
        }
      } else {
        for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) flat(base, [[i, 0.002, j], [i + 1, 0.002, j], [i + 1, 0.002, j + 1], [i, 0.002, j + 1]], up, (i + j) % 2 ? fl.b : fl.a, 8);
      }
      objs.push(base);
      // walls
      for (const wall of ["A", "B"]) {
        const o = newObj(0), len = wall === "A" ? W : D, M = wall === "A" ? mT(0, 0, 0) : mmul(mRY(Math.PI / 2), mS(-1, 1, 1));
        // wall A: local x -> world x, face normal +z. wall B: local x -> world z (via the mapping below), normal +x.
        const place = (lx, ly) => (wall === "A" ? [lx, ly, 0] : [0, ly, lx]);
        const nrm = wall === "A" ? [0, 0, 1] : [1, 0, 0];
        void M;
        const stripes = pat === "stripe-berry" || pat === "stripe";
        const sw = 0.6, n = Math.ceil(len / sw);
        for (let i = 0; i < n; i++) {
          const a = i * sw, b = Math.min(len, a + sw), col = stripes ? (i % 2 ? wc.b : wc.a) : pat === "dots" ? wc.a : mix(wc.a, wc.b, 0.4);
          flat(o, [place(a, 0.3), place(b, 0.3), place(b, H - 0.4), place(a, H - 0.4)], nrm, col, 8);
        }
        if (pat === "dots") for (let i = 0; i < 16; i++) for (let j = 0; j < 7; j++) { const lx = 0.4 + i * 0.75 + (j % 2) * 0.37, ly = 0.7 + j * 0.5; if (lx < len - 0.2) { const c = place(lx, ly); push(o, mT(...c)); if (wall === "A") discXY(o, 0, 0, 0.002, 0.08, 0.08, wc.b, 8, 1, 9); else { push(o, mRY(Math.PI / 2)); discXY(o, 0, 0, 0.002, 0.08, 0.08, wc.b, 8, 1, 9); pop(o); } pop(o); } }
        if (pat === "stripe-berry") for (let i = 0; i < 12; i++) {
          const lx = 0.9 + hash(i * 7.1 + (wall === "A" ? 0 : 50)) * (len - 1.8), ly = 0.8 + hash(i * 3.3 + (wall === "A" ? 1 : 9)) * 2.6;
          push(o, mT(...place(lx, ly)));
          if (wall === "B") push(o, mRY(Math.PI / 2));
          discXY(o, 0, 0, 0.003, 0.11, 0.125, "#ff7b8e", 8, 1, 9); discXY(o, 0, 0.1, 0.004, 0.07, 0.035, "#6fcf88", 8, 1, 6);
          if (wall === "B") pop(o);
          pop(o);
        }
        flat(o, [place(0, H - 0.4), place(len, H - 0.4), place(len, H), place(0, H)], nrm, wc.accent, 8);           // crown band
        flat(o, [place(0, 0), place(len, 0), place(len, 0.3), place(0, 0.3)], nrm, "#fff6ea", 8);                   // baseboard
        flat(o, [place(0, 0.3), place(len, 0.3), place(len, 0.36), place(0, 0.36)], nrm, "#ffe9d6", 8);
        // wall thickness (top and open end)
        if (wall === "A") {
          flat(o, [[-0.35, H, -0.35], [W, H, -0.35], [W, H, 0], [-0.35, H, 0]], up, "#fff8f0", 8);
          flat(o, [[W, 0, -0.35], [W, 0, 0], [W, H, 0], [W, H, -0.35]], [1, 0, 0], "#ffeadb", 8);
        } else {
          flat(o, [[-0.35, H, -0.35], [0, H, -0.35], [0, H, D], [-0.35, H, D]], up, "#fff8f0", 8);
          flat(o, [[-0.35, 0, D], [0, 0, D], [0, H, D], [-0.35, H, D]], [0, 0, 1], "#ffeadb", 8);
        }
        objs.push(o);
      }
      // ceiling light (strawberry pendant)
      const lamp = newObj(0.03);
      push(lamp, mT(5.2, 3.35, 3.4));
      line(lamp, [[0, 0.5, 0], [0, 1.05, 0]], "#fffafa", 2);
      ell(lamp, 0, 0.3, 0, 0.5, 0.42, 0.5, "#ff7089", { lat: 5, lon: 11, e: false });
      for (const [px, py] of [[-0.18, 0.18], [0.18, 0.18], [0, 0.3], [-0.12, 0.0], [0.12, 0.0]]) discXY(lamp, px, 0.2 + py - 0.15, 0.46, 0.04, 0.055, "#fff4b0", 1, 1, 6);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ell(lamp, Math.cos(a) * 0.17, 0.72, Math.sin(a) * 0.17, 0.2, 0.06, 0.12, "#62c27a", { lat: 3, lon: 6, noOutline: true }); }
      ell(lamp, 0, -0.1, 0, 0.3, 0.2, 0.3, "#fff6c8", { lat: 4, lon: 8, e: true, noOutline: true });
      glow(lamp, 0, -0.1, 0, 3.2, "#fff0c0", 0.3);
      pop(lamp);
      this.lamp = lamp;
      this.shell = objs;
    }
    sunbeam(ctx) {
      const win = this.items.find((i) => i.t === "window");
      if (!win) return;
      const z0 = win.wall === "B" ? win.u - 1.2 : 0, z1 = win.wall === "B" ? win.u + 1.2 : 0;
      let quad;
      if (win.wall === "B") quad = [[0, 0.01, z0], [0, 0.01, z1], [4.2, 0.01, z1 + 2.2], [4.2, 0.01, z0 + 2.2]];
      else quad = [[win.u - 1.2, 0.01, 0], [win.u + 1.2, 0.01, 0], [win.u + 1.2 + 2.2, 0.01, 4.2], [win.u - 1.2 + 2.2, 0.01, 4.2]];
      ctx.fillStyle = "rgba(255,246,200,.26)";
      ctx.beginPath(); quad.forEach((p, i) => { const q = project(...p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill();
    }
    shadowOf(ctx, it) {
      const d = DEFS[it.t];
      if (d.wall || d.rug || it.y > 0.01) return;
      const e = this.extent(it), pts = [];
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, q = project(it.x + Math.cos(a) * (e.hx + 0.12), 0.012, it.z + Math.sin(a) * (e.hz + 0.12)); pts.push(q); }
      ctx.fillStyle = "rgba(150,70,100,.16)";
      ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill();
    }
    frame(now) {
      const dt = clamp((now - this.last) / 1000, 0, 0.05); this.last = now; this.t += dt;
      this.setupCamera();
      this.updateSally(dt);
      if (!this.modal) this.checkDoors();
      if (this.modal !== "play") this.draw(); // de kamer is dan toch bedekt; houdt de minigame soepel
      this.updateHud();
      this.raf = requestAnimationFrame((n) => this.frame(n));
    }
    resize() {
      const rect = this.stage.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(rect.width * dpr); this.canvas.height = Math.round(rect.height * dpr);
      let k = Math.min(rect.width / 1000, rect.height / 610);
      // staande telefoon: gang en verlaten kamer groter tonen; het beeld schuift dan met Sally mee
      if (this.roomId !== "bedroom" && rect.height > rect.width) k = Math.max(k, Math.min((rect.height * 0.7) / 610, rect.width / 620));
      this.view = { w: rect.width, h: rect.height, dpr, k };
      this.view.ox = (rect.width - 1000 * this.view.k) / 2; this.view.oy = (rect.height - 610 * this.view.k) / 2 + 6;
    }
    toScene(cx, cy) { const r = this.canvas.getBoundingClientRect(); return [(cx - r.left - this.view.ox) / this.view.k, (cy - r.top - this.view.oy) / this.view.k]; }
    draw() {
      const ctx = this.ctx, v = this.view, R = this.R, front = this.roomId !== "bedroom", done = this.done();
      this.setupCamera();
      if (front && 1000 * v.k > v.w + 1) v.ox = clamp(v.w / 2 - project(this.sally.x, 1, this.sally.z)[0] * v.k, v.w - 1000 * v.k, 0);
      ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
      ctx.clearRect(0, 0, v.w, v.h);
      if (front) { ctx.fillStyle = "#3a2229"; ctx.fillRect(0, 0, v.w, v.h); }
      ctx.translate(v.ox, v.oy); ctx.scale(v.k, v.k);
      const glows = [];
      const addGlows = (o) => { for (const g of o.glowDone || []) glows.push(g); };
      if (front) R.background(ctx, done, this.design, { WALL_COLORS, FLOORS });
      else {
        const key = `${this.design.wall}|${this.design.pattern}|${this.design.floor}`;
        if (!this.shell || this._shellKey !== key) { this.buildShell(); this._shellKey = key; for (const it of this.items) it._k = null; }
        // floor + walls
        for (const o of this.shell) paint(ctx, o);
        this.sunbeam(ctx);
        for (const d of R.doors) RENO.door(ctx, R.W, "N", d.u, d.w, d.h, d.kind);
        addGlows(this.lamp);
        paint(ctx, this.lamp);
      }
      // rugs
      for (const it of this.items) if (DEFS[it.t].rug) { const o = this.meshOf(it); paint(ctx, o); addGlows(o); }
      for (const it of this.items) this.shadowOf(ctx, it);
      this.drawSelectionFloor(ctx);
      // wall items
      for (const it of this.items) if (DEFS[it.t].wall) { const o = this.meshOf(it); paint(ctx, o); addGlows(o); }
      // floor items, clutter + Sally, depth sorted
      const list = this.items.filter((i) => !DEFS[i.t].wall && !DEFS[i.t].rug);
      const sallyItem = { id: -1, t: "__sally", x: this.sally.x, z: this.sally.z, y: 0, hx: 0.35, hz: 0.35 };
      const ordered = this.orderItems(list.concat(sallyItem, this.junk()));
      this.order = [];
      for (const it of ordered) {
        if (it === sallyItem) { this.paintSally(ctx); continue; }
        if (!it.t) { paint(ctx, it.o); continue; }
        const o = this.meshOf(it); paint(ctx, o); addGlows(o); this.order.push(it);
      }
      if (front) { R.foreground(ctx, done, this.design, this.t); R.light(ctx, done, this.design, this.t, RENO.store.count()); }
      // glows
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for (const g of glows) { const gr = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r); gr.addColorStop(0, rgba(g.color, g.a * (0.92 + Math.sin(this.t * 2.2 + g.x) * 0.08))); gr.addColorStop(1, rgba(g.color, 0)); ctx.fillStyle = gr; ctx.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2); }
      ctx.restore();
      this.drawSelectionOutline(ctx);
      this.drawMarkers(ctx, done);
    }
    /** Hamerbolletjes boven alles wat nog gerepareerd moet worden. */
    drawMarkers(ctx, done) {
      this.markers = [];
      if (this.roomId !== "abandoned" || this.mode !== "walk") return;
      for (const r of RENO.REPAIRS) {
        if (done[r.id]) continue;
        const q = project(...r.at), y = q[1] - 6 + Math.sin(this.t * 2.5 + q[0]) * 3;
        const rad = Math.max(17, 15 / this.view.k); // op kleine schermen groot genoeg om aan te tikken
        this.markers.push({ id: r.id, x: q[0], y, r: rad + 7 });
        ctx.beginPath(); ctx.arc(q[0], y, rad, 0, TAU); ctx.fillStyle = "rgba(255,250,252,.94)"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#ff7fb0"; ctx.stroke(); ctx.lineWidth = 1;
        ctx.font = `${rad}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#7a2f52"; ctx.fillText(r.emoji, q[0], y + 1);
      }
    }
    paintSally(ctx) {
      const s = this.sally, o = newObj(0.03, [110, 50, 60]);
      ctx.fillStyle = "rgba(150,70,100,.22)"; ctx.beginPath();
      for (let i = 0; i < 16; i++) { const p = project(s.x + Math.cos((i / 16) * TAU) * 0.42, 0.012 + this.surfaceUnder(s.x, s.z), s.z + Math.sin((i / 16) * TAU) * 0.42); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
      ctx.closePath(); ctx.fill();
      buildSally(o, { x: s.x, y: this.surfaceUnder(s.x, s.z), z: s.z, yaw: s.yaw, moving: s.moving, t: this.t, blink: s.blink < 0 });
      paint(ctx, o);
    }
    surfaceUnder(x, z) { let y = 0; for (const o of this.items) { const d = DEFS[o.t]; if (d.rug) { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.rot), s = Math.sin(o.rot), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < d.w / 2 - 0.3 && Math.abs(lz) < d.d / 2 - 0.3) y = Math.max(y, 0.05); } } return y; }
    drawSelectionFloor(ctx) {
      const it = this.selected();
      if (!it || DEFS[it.t].wall) return;
      const d = DEFS[it.t], c = Math.cos(it.rot), s = Math.sin(it.rot), pts = [];
      for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = lx * d.w / 2, z = lz * d.d / 2; pts.push(project(it.x + x * c + z * s, 0.02 + (d.rug ? 0.05 : 0), it.z - x * s + z * c)); }
      ctx.fillStyle = "rgba(255,95,159,.18)"; ctx.strokeStyle = "rgba(255,95,159,.9)"; ctx.lineWidth = 2.5; ctx.setLineDash([8, 5]); ctx.lineDashOffset = -this.t * 18;
      ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    }
    drawSelectionOutline(ctx) {
      const it = this.selected();
      if (!it || !it._hull) return;
      ctx.strokeStyle = "rgba(255,95,159,.95)"; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]); ctx.lineDashOffset = -this.t * 14;
      ctx.beginPath(); it._hull.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    }

    /* ---------- input ---------- */
    on(target, type, fn, opt) { target.addEventListener(type, fn, opt); this.listeners.push([target, type, { fn, opt }]); }
    pick(sx, sy) {
      const cand = [];
      for (const it of this.order || []) cand.push(it);
      for (let i = cand.length - 1; i >= 0; i--) if (cand[i]._hull && inPoly(cand[i]._hull, sx, sy)) return cand[i];
      for (const it of this.items) if (DEFS[it.t].wall && it._hull && inPoly(it._hull, sx, sy)) return it;
      for (const it of this.items) if (DEFS[it.t].rug && it._hull && inPoly(it._hull, sx, sy)) return it;
      return null;
    }
    pointerFloor(sx, sy, y = 0) { const h = hitY(sx, sy, y); return h ? { x: h[0], z: h[2] } : null; }
    dragWall(it, sx, sy) {
      let best = null;
      for (const wall of Object.keys(this.R.walls)) { const h = wallHit(this.R, wall, sx, sy); if (h && (!best || h.t < best.t)) best = { ...h, wall }; }
      if (!best || (best.wall !== it.wall && it.t === "window")) return;
      it.u = Math.round((best.u + (best.wall === it.wall ? this.drag.du : 0)) * 20) / 20;
      it.wall = best.wall; it.v = Math.round(best.v * 20) / 20;
      this.clampItem(it); it.ver++; this.touch();
    }
    bind() {
      this.listeners = [];
      const c = this.canvas;
      this.on(window, "keydown", (e) => this.key(e, true));
      this.on(window, "keyup", (e) => this.key(e, false));
      this.on(c, "pointerdown", (e) => {
        c.setPointerCapture?.(e.pointerId);
        const [sx, sy] = this.toScene(e.clientX, e.clientY);
        this.startMusic();
        this.setupCamera();
        if (this.mode === "edit") {
          const hit = this.pick(sx, sy);
          if (hit) {
            this.sel = hit.id; this.updateUI();
            const d = DEFS[hit.t];
            if (d.wall) { this.drag = { id: hit.id, du: 0 }; }
            else { const f = this.pointerFloor(sx, sy, hit.y) || { x: hit.x, z: hit.z }; this.drag = { id: hit.id, dx: hit.x - f.x, dz: hit.z - f.z }; }
          } else { this.sel = null; this.updateUI(); }
          return;
        }
        const marker = (this.markers || []).find((m) => Math.hypot(m.x - sx, m.y - sy) < m.r);
        if (marker) return this.showRepair(marker.id);
        const door = this.R.doors.find((d) => inPoly(RENO.doorHull(this.R.W, d), sx, sy));
        if (door) { this.sally.target = { x: door.stand[0], z: door.stand[1] }; this.sally.via = door; return; }
        const f = this.pointerFloor(sx, sy, 0);
        if (f) { this.sally.target = this.walkable(f.x, f.z); this.sally.via = null; }
      });
      this.on(c, "pointermove", (e) => {
        if (!this.drag) return;
        const it = this.items.find((i) => i.id === this.drag.id);
        if (!it) return;
        const [sx, sy] = this.toScene(e.clientX, e.clientY);
        this.setupCamera();
        if (DEFS[it.t].wall) this.dragWall(it, sx, sy);
        else { const f = this.pointerFloor(sx, sy, it.y); if (f) this.moveItem(it, f.x + this.drag.dx, f.z + this.drag.dz); }
      });
      const up = () => { this.drag = null; };
      this.on(c, "pointerup", up); this.on(c, "pointercancel", up);
      this.on(window, "resize", () => this.resize());
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.stage);
      this.on(window, "blur", () => this.keys.clear());
      this.on(window, "pagehide", () => this.persist());
    }
    key(e, down) {
      if (e.target.closest?.("select, input")) return;
      if (down) {
        if (this.modal) { if (e.code === "Escape") this.closeModal(); else if (["Space", "ArrowUp", "ArrowDown"].includes(e.code)) e.preventDefault(); return; }
        if (e.code === "Tab") { e.preventDefault(); this.setMode(this.mode === "edit" ? "walk" : "edit"); return; }
        if (e.code === "Escape") { if (this.sel) { this.sel = null; this.updateUI(); } else this.onClose?.(); return; }
        if (e.code === "KeyE" && this.mode === "walk") { const d = this.nearDoor(); if (d) this.enterRoom(d); return; }
        const it = this.selected();
        if (this.mode === "edit" && it) {
          const step = e.shiftKey ? 0.05 : 0.25;
          const map = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
          if (map[e.code]) { // move along screen axes
            e.preventDefault();
            this.setupCamera();
            const [ix, iy] = [map[e.code][0], -map[e.code][1]];
            const fl = Math.hypot(CAM.f[0], CAM.f[2]);
            let dx = (CAM.f[0] / fl) * iy + CAM.r[0] * ix, dz = (CAM.f[2] / fl) * iy + CAM.r[2] * ix;
            if (DEFS[it.t].wall) { const along = it.wall === "A" || it.wall === "L" ? -ix : ix; it.u += along * step; it.v += (e.code === "ArrowUp" ? 1 : e.code === "ArrowDown" ? -1 : 0) * step; this.clampItem(it); it.ver++; this.touch(); }
            else this.moveItem(it, it.x + Math.sign(dx) * (Math.abs(dx) > 0.3 ? step : 0), it.z + Math.sign(dz) * (Math.abs(dz) > 0.3 ? step : 0));
            return;
          }
          if (e.code === "KeyR") { this.rotateSel(e.shiftKey ? -Math.PI / 2 : Math.PI / 2); return; }
          if (e.code === "BracketLeft") { this.rotateSel(-Math.PI / 12); return; }
          if (e.code === "BracketRight") { this.rotateSel(Math.PI / 12); return; }
          if (e.code === "KeyD" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.duplicateSel(); return; }
          if (e.code === "KeyC" && !e.ctrlKey && !e.metaKey) { this.recolorSel(); return; }
          if (e.code === "Delete" || e.code === "Backspace") { e.preventDefault(); this.removeSel(); return; }
        }
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
        this.keys.add(e.code);
        this.startMusic();
      } else this.keys.delete(e.code);
    }

    /* ---------- UI ---------- */
    get stage() { return this.root.querySelector(".sb-stage"); }
    q(sel) { return this.root.querySelector(sel); }
    toast(msg) { const t = this.q(".sb-toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove("show"), 2300); }
    setMode(m) { if (this.roomId === "hall") m = "walk"; this.mode = m; this.root.dataset.mode = m; this.sally.target = null; this.sally.via = null; if (m === "walk") { this.sel = null; } this.updateUI(); setTimeout(() => this.resize(), 30); }
    buildPanel() {
      const tabs = this.q(".sb-tabs");
      tabs.innerHTML = CATS.map((c) => `<button class="sb-tab" data-tab="${c.id}"><span>${c.emoji}</span>${c.name}</button>`).join("");
      tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { this.tab = b.dataset.tab; this.renderList(); } });
      this.q(".sb-list").addEventListener("click", (e) => {
        const v = e.target.closest("[data-v]");
        if (v) { const [id, c] = v.dataset.v.split(","); this.pickColor[id] = Number(c); this.renderList(); return; }
        const b = e.target.closest("[data-add]");
        if (!b) return;
        if (this.isLocked(b.dataset.add)) this.showRepair(CAT.repairFor(b.dataset.add)); else this.addItem(b.dataset.add);
      });
      this.q(".sb-colors").addEventListener("click", (e) => {
        const b = e.target.closest("[data-w],[data-f],[data-p]");
        if (!b) return;
        if (b.dataset.w != null) this.design.wall = Number(b.dataset.w);
        if (b.dataset.f != null) this.design.floor = Number(b.dataset.f);
        if (b.dataset.p != null) this.design.pattern = Number(b.dataset.p);
        this.touch(); this.renderList();
      });
      this.renderList();
    }
    /** Alleen wat nog niet in DEZE kamer staat (beide kleuren tellen als hetzelfde object). */
    available(cat) {
      const have = new Set(this.items.map((i) => i.t));
      return Object.keys(DEFS).filter((id) => DEFS[id].cat === cat && !have.has(id));
    }
    refreshList() {
      const sig = [this.roomId, this.tab, this.items.map((i) => i.t).sort().join(), Object.keys(this.done()).join()].join("|");
      if (sig !== this._listSig) { this._listSig = sig; this.renderList(); }
    }
    renderList() {
      for (const b of this.root.querySelectorAll(".sb-tab")) b.classList.toggle("on", b.dataset.tab === this.tab);
      const list = this.q(".sb-list"), colors = this.q(".sb-colors");
      list.style.display = this.tab === "colors" ? "none" : "grid"; colors.style.display = this.tab === "colors" ? "flex" : "none";
      const aband = this.roomId === "abandoned", done = this.done();
      if (this.tab === "colors") {
        const lock = (what) => `<div class="sb-lock">🔒 Eerst: ${what}</div>`;
        const walls = `<h4>Muurkleur</h4>${aband && !done.walls ? lock("muren herstellen") : `<div class="sb-sw" style="padding-bottom:16px">${WALL_COLORS.map((c, i) => `<button data-w="${i}" title="${c.name}" class="${this.design.wall === i ? "on" : ""}" style="background:linear-gradient(135deg,${c.a} 50%,${c.accent} 50%)"><small>${c.name}</small></button>`).join("")}</div>`}`;
        const patterns = aband ? "" : `<h4>Muurpatroon</h4><div class="sb-pat">${WALL_PATTERNS.map((p, i) => `<button class="sb-btn ${this.design.pattern === i ? "on" : ""}" data-p="${i}">${p.name}</button>`).join("")}</div>`;
        const floors = `<h4>Vloer</h4>${aband && !done.floor ? lock("vloer repareren") : `<div class="sb-sw" style="padding-bottom:16px">${FLOORS.map((f, i) => `<button data-f="${i}" title="${f.name}" class="${this.design.floor === i ? "on" : ""}" style="background:${f.kind === "tile" ? `conic-gradient(${f.a} 25%,${f.b} 0 50%,${f.a} 0 75%,${f.b} 0)` : f.a}"><small>${f.name}</small></button>`).join("")}</div>`}`;
        colors.innerHTML = walls + patterns + floors;
        return;
      }
      const ids = this.available(this.tab);
      if (aband) ids.sort((a, b) => this.isLocked(a) - this.isLocked(b));
      const scroll = list.scrollTop;
      list.innerHTML = ids.map((id) => {
        const d = DEFS[id], v = CAT.VARIANTS[id], c = this.pickColor[id] || 0, locked = this.isLocked(id);
        const rep = locked && RENO.REPAIRS.find((r) => r.id === CAT.repairFor(id));
        return `<div class="sb-item${locked ? " locked" : ""}" data-id="${id}">
          <button class="sb-add" data-add="${id}" aria-label="${d.name}, ${v.names[c]}${locked ? " (vergrendeld)" : " plaatsen"}"><img src="${thumb(id, c)}" alt="">${locked ? "🔒 " : ""}${d.name}</button>
          <div class="sb-vars">${v.swatches.map((sw, i) => `<button data-v="${id},${i}" class="${c === i ? "on" : ""}" style="background:${sw}" title="${v.names[i]}" aria-label="Kleur ${v.names[i]}"></button>`).join("")}</div>
          <small>${locked ? `Eerst: ${rep.name.toLowerCase()}` : v.names[c]}</small></div>`;
      }).join("") || `<div class="sb-empty">✓ Alles uit deze categorie staat al in deze kamer. Haal iets weg om het weer te kunnen kiezen.</div>`;
      list.scrollTop = scroll;
    }
    updateUI() {
      const it = this.selected(), bar = this.q(".sb-sel"), room = this.roomId;
      this.root.dataset.room = room;
      bar.classList.toggle("show", !!it && this.mode === "edit");
      if (it) this.q(".sb-sel b").textContent = `${DEFS[it.t].emoji} ${DEFS[it.t].name}`;
      for (const b of this.root.querySelectorAll("[data-m]")) b.classList.toggle("on", b.dataset.m === this.mode);
      this.q("[data-act=rl]").style.display = this.q("[data-act=rr]").style.display = it && DEFS[it.t].wall ? "none" : "";
      const show = (sel, on) => (this.q(sel).style.display = on ? "" : "none");
      show(".sb-seg", room !== "hall"); show(".sb-slot", room === "bedroom"); show("[data-act=save]", room === "bedroom"); show("[data-act=reset]", room !== "hall");
      show("[data-act=repairs]", room === "abandoned");
      this.q("[data-act=repairs]").textContent = `🔨 Reparaties ${RENO.store.count()}/${RENO.REPAIRS.length}`;
      this.q("[data-act=save]").textContent = this.dirty ? "💾 Opslaan •" : "💾 Opslaan";
      this.q("[data-act=reset]").title = room === "bedroom" ? "Standaardkamer" : "Geplaatste spullen weghalen";
      this.q(".sb-hint").innerHTML = this.mode === "edit"
        ? (it ? "Sleep om te verplaatsen · <kbd>R</kbd> draaien · <kbd>C</kbd> kleur · <kbd>Ctrl</kbd>+<kbd>D</kbd> kopie · <kbd>Del</kbd> weghalen · pijltjes verschuiven" : "Klik op een meubel of decoratie om het te pakken, of kies iets uit het menu")
        : room === "hall" ? "Loop naar een deur, of klik erop"
        : room === "abandoned" ? "Klik op een 🔨-bolletje om te repareren · <kbd>Tab</kbd> = inrichten · wordt automatisch opgeslagen"
        : "Loop met <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> of klik op de vloer · <kbd>Tab</kbd> = inrichten · de deur leidt naar de gang";
      this.refreshList();
    }
    updateHud() {
      const h = RENO.store.hearts();
      const text = h.n >= RENO.store.MAX_HEARTS ? "Hartjes vol" : `+1 ♥ over ${clock(h.next)}`;
      if (this._hud !== h.n + text) {
        this._hud = h.n + text;
        this.q(".sb-hearts b").innerHTML = "♥".repeat(h.n) + `<i>${"♥".repeat(RENO.store.MAX_HEARTS - h.n)}</i>`;
        this.q(".sb-hearts small").textContent = text;
        this.q(".sb-hearts").setAttribute("aria-label", `${h.n} van 5 hartjes. ${text}`);
        if (this.modal && this.modal !== "play") this.refreshModal?.();
      }
      const d = !this.modal && this.nearDoor(), b = this.q(".sb-door");
      b.hidden = !d;
      if (d && b.dataset.to !== d.to + this.roomId) { b.dataset.to = d.to + this.roomId; b.textContent = `🚪 ${d.label} (E)`; }
    }

    /* ---------- reparaties ---------- */
    openModal(kind, html) {
      this.modal = kind; this.keys.clear(); this.pad = null; this.sally.target = null; this.sally.via = null; this.drag = null;
      const m = this.q(".sb-modal"); m.classList.add("show"); m.innerHTML = `<div class="sb-card${kind === "play" ? " sb-play" : ""}" role="dialog" aria-modal="true">${html}</div>`;
    }
    closeModal() {
      this.game?.stop(); this.game = null; this.modal = null; this.refreshModal = null;
      const m = this.q(".sb-modal"); m.classList.remove("show"); m.innerHTML = "";
      this.updateUI();
    }
    heartLine() {
      const h = RENO.store.hearts();
      return h.n ? `Je hebt ${h.n} ♥. Een poging kost 1 hartje.` : `Geen hartjes meer. Het volgende komt over <b>${clock(h.next)}</b>. Je kunt intussen gewoon rondlopen.`;
    }
    showRepairs() {
      const done = this.done(), n = RENO.store.count();
      this.refreshModal = () => this.showRepairs();
      this.openModal("list", `<h3>🔨 Reparaties ${n}/${RENO.REPAIRS.length}</h3><p>${this.heartLine()}</p>
        <div class="sb-repairs">${RENO.REPAIRS.map((r) => `<button class="sb-repair${done[r.id] ? " done" : ""}" data-repair="${r.id}"${done[r.id] ? " disabled" : ""}><span>${r.emoji}</span><span style="font-size:inherit"><b>${r.name}</b><small>${done[r.id] ? "✓ Klaar · " : "🔒 "}${r.unlock}</small></span></button>`).join("")}</div>
        <div class="row"><button class="sb-btn" data-act="mclose">Sluiten</button></div>`);
    }
    showRepair(id) {
      const r = RENO.REPAIRS.find((x) => x.id === id);
      if (!r || this.done()[id]) return;
      const level = RENO.store.count(), stars = Math.min(5, level + 1);
      const names = ["Makkelijk", "Iets moeilijker", "Gemiddeld", "Moeilijk"], opt = { level, skin: r.skin };
      this.refreshModal = () => this.showRepair(id);
      this.openModal("detail", `<h3>${r.emoji} ${r.name}</h3>
        <p><b>${GAMES.title(r.game, opt)}.</b> ${GAMES.help(r.game, opt)}</p>
        <p>Moeilijkheid: <b>${"★".repeat(stars)}${"☆".repeat(5 - stars)}</b> ${names[level] || `Uitdaging ${level + 1}`}<br>Speelt vrij: <b>${r.unlock}</b></p>
        <p>${this.heartLine()}</p>
        <div class="row"><button class="sb-btn" data-act="repairs">Alle reparaties</button><button class="sb-btn" data-act="mclose">Later</button>
        <button class="sb-btn on" data-play="${id}"${RENO.store.hearts().n ? "" : " disabled"}>▶ Speel (1 ♥)</button></div>`);
    }
    startRepair(id) {
      const r = RENO.REPAIRS.find((x) => x.id === id);
      if (!r || this.done()[id] || this.game) return false;
      if (!RENO.store.spend()) { this.showRepair(id); return false; }
      const level = RENO.store.count();
      this.refreshModal = null;
      this.openModal("play", `<h3>${r.emoji} ${GAMES.title(r.game, { level, skin: r.skin })}</h3><p>${GAMES.help(r.game, { level, skin: r.skin })}</p>
        <canvas aria-label="Minigame"></canvas><div class="row"><span class="sb-status"></span><button class="sb-btn" data-act="mclose">Stoppen</button></div>`);
      const status = this.q(".sb-status");
      this.game = GAMES.play(r.game, { level, skin: r.skin, canvas: this.q(".sb-play canvas"), onStatus: (t) => { if (status.textContent !== t) status.textContent = t; }, onEnd: (won, why) => this.finishRepair(r, won, why) });
      return true;
    }
    finishRepair(r, won, why) {
      this.game = null;
      if (won) this.completeRepair(r.id);
      const all = RENO.store.count() === RENO.REPAIRS.length;
      this.refreshModal = null;
      const show = () => this.openModal("result", won
        ? `<h3>${all ? "🎉 De kamer is weer prachtig!" : "✨ Gelukt!"}</h3><p><b>${r.name}</b> is klaar. Vrijgespeeld: <b>${r.unlock}</b>.${all ? " Sally's slaapkamer is helemaal hersteld." : ""}</p><div class="row"><button class="sb-btn" data-act="repairs">Volgende reparatie</button><button class="sb-btn on" data-act="mclose">Bekijk de kamer</button></div>`
        : `<h3>💔 Niet gelukt</h3><p>${why || ""} ${this.heartLine()}</p><div class="row"><button class="sb-btn" data-act="mclose">Terug</button><button class="sb-btn on" data-play="${r.id}"${RENO.store.hearts().n ? "" : " disabled"}>↻ Opnieuw (1 ♥)</button></div>`);
      show();
      this.refreshModal = show;
    }
    completeRepair(id) {
      RENO.store.complete(id);
      // gerepareerde meubels en nieuwe plant komen als echte objecten terug in de kamer
      const restore = { furniture: [["chair", 10.9, 5.9, -0.4], ["tea_table", 11.4, 8.0, 0]], plants: [["plant_small", 2.7, 6.0, 0]] }[id] || [];
      const w = this.worlds.abandoned;
      for (const [t, x, z, rot] of restore) if (!w.items.some((i) => i.t === t)) w.items.push({ id: this.nextId++, t, c: 0, x, z, y: 0, rot, ver: 1 });
      for (const it of w.items) it._k = null;
      this.persist(); this.updateUI();
    }
    resetRoom() {
      if (this.roomId === "bedroom") {
        if (!confirm("Terug naar de standaard slaapkamer? (Opgeslagen slots blijven bestaan.)")) return;
        this.applyDesign(defaultDesign()); this.dirty = true;
      } else {
        if (!confirm("Alle geplaatste spullen uit deze kamer halen? Je reparaties blijven behouden.")) return;
        this.items = []; this.sel = null;
      }
      this.persist(); this.updateUI();
    }
    startMusic() { if (!this.music && !this.muted) { try { this.music = startLullaby(); } catch {} } }
    toggleMute() { this.muted = !this.muted; if (this.muted) { this.music?.stop(); this.music = null; } else this.startMusic(); this.q("[data-act=mute]").textContent = this.muted ? "🔇" : "🔊"; }
    photo() {
      const a = document.createElement("a"); a.download = `sally-${this.roomId === "bedroom" ? "slaapkamer" : this.roomId === "hall" ? "gang" : "verlaten-slaapkamer"}.png`;
      this.draw(); a.href = this.canvas.toDataURL("image/png"); a.click(); this.toast("📷 Foto opgeslagen");
    }
  }
  const rgba = (c, a) => { const v = rgb(c); return `rgba(${v[0]},${v[1]},${v[2]},${a})`; };

  /* ====================================================================== music box lullaby */
  function startLullaby() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain(); master.gain.value = 0.05; master.connect(ctx.destination);
    const notes = [76, 79, 83, 79, 81, 79, 76, 74, 72, 76, 79, 76, 77, 76, 74, 71, 72, 74, 76, 79, 81, 79, 76, 72, 74, 71, 72, null, 67, null, 72, null];
    const bass = [48, 55, 52, 55, 45, 52, 48, 52];
    const hz = (m) => 440 * 2 ** ((m - 69) / 12);
    let step = 0, next = ctx.currentTime + 0.1;
    const tone = (m, when, dur, vol, type) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(g); g.connect(master); o.start(when); o.stop(when + dur + 0.05);
    };
    const tick = () => {
      while (next < ctx.currentTime + 0.3) {
        const n = notes[step % notes.length];
        if (n) { tone(n, next, 0.9, 0.5, "sine"); tone(n + 12, next, 0.4, 0.12, "triangle"); }
        if (step % 4 === 0) tone(bass[(step / 4) % bass.length | 0], next, 1.4, 0.3, "sine");
        step++; next += 0.42;
      }
    };
    tick(); const timer = setInterval(tick, 100);
    return { stop() { clearInterval(timer); master.gain.setTargetAtTime(0, ctx.currentTime, 0.1); setTimeout(() => ctx.close().catch(() => {}), 500); } };
  }

  /* ====================================================================== open / close */
  let overlay = null, game = null;
  function open() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.className = "sb-overlay"; overlay.dataset.mode = "walk"; overlay.dataset.room = "bedroom";
    overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-label", "Sally's slaapkamer");
    overlay.innerHTML = `
      <div class="sb-stage"><canvas class="sb-canvas" aria-label="Sally's slaapkamer in 3D"></canvas></div>
      <div class="sb-panel"><div class="sb-tabs"></div><div class="sb-list"></div><div class="sb-colors"></div></div>
      <div class="sb-top">
        <div class="sb-left">
          <div class="sb-who"><img src="./assets/sally-card.webp" alt=""><div><b>SALLY</b><small>Slaapkamer</small></div></div>
          <div class="sb-hearts" role="status"><b></b><small></small></div>
        </div>
        <div class="sb-bar">
          <span class="sb-seg"><button class="sb-btn" data-m="walk">🚶 Wandelen</button><button class="sb-btn" data-m="edit">🛠️ Inrichten</button></span>
          <button class="sb-btn" data-act="repairs">🔨 Reparaties</button>
          <select class="sb-slot" aria-label="Opslagslot"><option value="1">Slot 1</option><option value="2">Slot 2</option><option value="3">Slot 3</option></select>
          <button class="sb-btn" data-act="save">💾 Opslaan</button>
          <button class="sb-btn round" data-act="reset" title="Standaardkamer">↺</button>
          <button class="sb-btn round" data-act="photo" title="Foto maken">📷</button>
          <button class="sb-btn round" data-act="mute" title="Geluid">🔊</button>
          <button class="sb-btn round" data-act="close" aria-label="Terug naar Crossy Worlds">✕</button>
        </div>
      </div>
      <div class="sb-sel"><button class="sb-btn round" data-act="rl" title="Draai links (Shift+R)">⟲</button><button class="sb-btn round" data-act="rr" title="Draai rechts (R)">⟳</button><b></b><button class="sb-btn round" data-act="colour" title="Andere kleur (C)">🎨</button><button class="sb-btn round" data-act="dup" title="Kopie (Ctrl+D)">⧉</button><button class="sb-btn round" data-act="del" title="Weghalen (Del)">🗑️</button></div>
      <div class="sb-dpad"><span></span><button data-d="0,1">▲</button><span></span><button data-d="-1,0">◀</button><span></span><button data-d="1,0">▶</button><span></span><button data-d="0,-1">▼</button><span></span></div>
      <button class="sb-btn sb-door" data-act="door" hidden></button>
      <div class="sb-hint"></div><div class="sb-toast"></div><div class="sb-fade"></div><div class="sb-modal"></div>`;
    document.body.appendChild(overlay);
    document.documentElement.classList.add("sb-open");
    game = new SallyRoom(overlay);
    window.SallyHouse.game = game;
    game.onClose = close;
    const slot = overlay.querySelector(".sb-slot"); slot.value = String(game.slot);
    slot.addEventListener("change", () => { if (game.dirty && !confirm("Je hebt niet-opgeslagen wijzigingen. Toch wisselen van slot?")) { slot.value = String(game.slot); return; } game.load(Number(slot.value)); });
    // Een venster kan midden onder je vinger verschijnen (minigame klaar, 🔨-bolletje aangetikt). Op touch komt
    // de "click" van diezelfde tik dan op een knop terecht: alleen knoppen die zelf ingedrukt zijn tellen.
    let pressed = null; const key = (b) => (b ? JSON.stringify(b.dataset) : null); // het venster wordt elke seconde hertekend
    overlay.addEventListener("pointerdown", (e) => { pressed = key(e.target.closest("button")); }, true);
    overlay.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (e.detail && b.closest(".sb-modal") && key(b) !== pressed) return; // detail 0 = toetsenbord
      if (b.dataset.m) return game.setMode(b.dataset.m);
      if (b.dataset.repair) return game.showRepair(b.dataset.repair);
      if (b.dataset.play) return game.startRepair(b.dataset.play);
      const a = b.dataset.act;
      if (a === "close") close(); else if (a === "save") game.save(); else if (a === "photo") game.photo(); else if (a === "mute") game.toggleMute();
      else if (a === "reset") game.resetRoom();
      else if (a === "repairs") game.showRepairs(); else if (a === "mclose") game.closeModal();
      else if (a === "door") { const d = game.nearDoor(); if (d) game.enterRoom(d); }
      else if (a === "rl") game.rotateSel(-Math.PI / 2); else if (a === "rr") game.rotateSel(Math.PI / 2); else if (a === "del") game.removeSel(); else if (a === "colour") game.recolorSel(); else if (a === "dup") game.duplicateSel();
    });
    const pad = (b, on) => { if (!b?.dataset.d) return; const [x, y] = b.dataset.d.split(",").map(Number); game.pad = on ? { x, y } : null; };
    overlay.querySelector(".sb-dpad").addEventListener("pointerdown", (e) => pad(e.target.closest("button"), true));
    for (const ev of ["pointerup", "pointerleave", "pointercancel"]) overlay.querySelector(".sb-dpad").addEventListener(ev, () => (game.pad = null));
    game.updateUI(); game.updateHud(); game.resize();
  }
  function close() {
    if (!overlay) return;
    // niets gaat verloren: de toestand wordt bij het sluiten bewaard
    game?.destroy(); game = null; window.SallyHouse.game = null;
    overlay.remove(); overlay = null;
    document.documentElement.classList.remove("sb-open");
  }
  window.SallyHouse = { DEFS, ROOMS, game: null };
  window.addEventListener("sally:open", open);
  if (location.hash === "#sally") { const tryOpen = () => (document.body ? open() : setTimeout(tryOpen, 50)); setTimeout(tryOpen, 300); }
})();
