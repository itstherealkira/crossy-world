/*
 * Collection-systeem (Crossy Road-stijl)
 * ------------------------------------------------------------
 *  - CollectionSection : overzicht met horizontale themabalken + detailpagina met kaarten
 *  - CharCard          : eigen kaartontwerp per character (scène per character, kleurstelling, vorm)
 *                        Limited Characters krijgen een exclusieve foliekaart.
 *  - GrabIcon          : Grabbel Machine-icoon voor pauze en game over (grijs → groen per Closed Map)
 *  - installCollection : koppelt React, de kaartart en het register uit character-maps.js
 *
 * Karakter-illustraties komen uit de bestaande kaartart (`pt` in de bundle voor lane-characters,
 * de eigen svg's voor open maps); er worden geen character-modellen aangepast.
 */

import {
  CATEGORIES,
  LIMITED_KEYS,
  UNLOCK_DISTANCE,
  ctx,
  h,
  useCollection,
  entryOf,
  displayName,
  collected,
  isLimited,
  isLocked,
  owned,
  ownedList,
  remainingPrizes,
  mapBest,
  mapUnlocked,
  recordDistance,
  seenUnlock,
  markSeen,
  isClosedMap,
  categoryOf,
  CharArt,
  isoBox,
  rng,
} from "./collection-core.js";
import { GrabbelMachine } from "./grabbel-machine.js";

/* ================================================================== kaartscènes */

const stars = (seed, n, fill, w = 200, hgt = 130) => {
  const r = rng(seed);
  let o = "";
  for (let i = 0; i < n; i++)
    o += `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * hgt).toFixed(0)}" r="${(r() * 1.5 + 0.5).toFixed(1)}" fill="${fill}" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`;
  return o;
};
const cloud = (x, y, s, f = "#fff", o = 0.9) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="${f}" opacity="${o}"><circle cx="0" cy="0" r="10"/><circle cx="12" cy="-5" r="13"/><circle cx="26" cy="0" r="10"/><rect x="-10" y="0" width="46" height="10" rx="5"/></g>`;
const flake = (x, y, s, c = "#fff") =>
  `<g transform="translate(${x} ${y}) scale(${s})" stroke="${c}" stroke-width="1.6" stroke-linecap="round"><path d="M0-8V8M-7-4L7 4M-7 4L7-4"/></g>`;
const petal = (x, y, rot, c = "#ffc6dc") =>
  `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="2.6" fill="${c}" transform="rotate(${rot} ${x} ${y})"/>`;
const bubble = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff22" stroke="#ffffff99" stroke-width="1"/>`;
const leaf = (x, y, rot, c) =>
  `<path d="M0 0 Q6-8 0-16 Q-6-8 0 0Z" fill="${c}" transform="translate(${x} ${y}) rotate(${rot})"/>`;
const heart = (x, y, s, c) =>
  `<path d="M0 4C-9-3-5-11 0-6 5-11 9-3 0 4Z" fill="${c}" transform="translate(${x} ${y}) scale(${s})"/>`;
const gear = (x, y, r, c) => {
  let t = "";
  for (let i = 0; i < 8; i++)
    t += `<rect x="${-r * 0.18}" y="${-r * 1.25}" width="${r * 0.36}" height="${r * 0.5}" fill="${c}" transform="rotate(${i * 45})"/>`;
  return `<g transform="translate(${x} ${y})">${t}<circle r="${r}" fill="${c}"/><circle r="${r * 0.42}" fill="#0004"/></g>`;
};

/** Eigen scène per character, getekend op een 200 × 260 vlak. */
const SCENES = {
  chicken: () =>
    `<circle cx="158" cy="48" r="26" fill="#fff6a8"/>` +
    [...Array(10)].map((_, i) => `<rect x="156" y="12" width="4" height="14" rx="2" fill="#fff6a8" transform="rotate(${i * 36} 158 48)"/>`).join("") +
    cloud(30, 50, 1) + cloud(100, 28, 0.7) +
    `<ellipse cx="50" cy="250" rx="140" ry="70" fill="#8fcf5a"/><ellipse cx="190" cy="262" rx="120" ry="70" fill="#74bb47"/>` +
    `<path d="M10 206h70M10 220h70" stroke="#c28b52" stroke-width="5"/>` +
    [18, 38, 58, 78].map((x) => `<rect x="${x}" y="196" width="6" height="34" fill="#a97040"/>`).join(""),
  frog: () =>
    `<rect y="120" width="200" height="140" fill="#2f9aa6"/>` +
    [0, 1, 2, 3].map((i) => `<ellipse cx="${40 + i * 44}" cy="${150 + (i % 2) * 40}" rx="${30 - i * 3}" ry="6" fill="none" stroke="#ffffff66" stroke-width="2"/>`).join("") +
    `<ellipse cx="46" cy="200" rx="24" ry="8" fill="#3f9d3a"/><ellipse cx="156" cy="168" rx="20" ry="6" fill="#4fb84a"/><path d="M156 168 l8-3" stroke="#b5f0a0" stroke-width="2"/>` +
    [30, 168, 188].map((x, i) => `<rect x="${x}" y="${60 + i * 10}" width="4" height="${80 - i * 10}" fill="#2f7a3c"/><ellipse cx="${x + 2}" cy="${58 + i * 10}" rx="5" ry="11" fill="#7a4a2a"/>`).join("") +
    bubble(110, 220, 5) + bubble(120, 208, 3) + bubble(70, 232, 4),
  fox: () =>
    `<ellipse cx="60" cy="262" rx="160" ry="64" fill="#8c4b25"/><ellipse cx="200" cy="270" rx="120" ry="70" fill="#a85d2c"/>` +
    [28, 150, 184].map((x, i) => `<rect x="${x}" y="${70 + i * 6}" width="${12 - i * 2}" height="150" fill="#5a3320"/><circle cx="${x + 5}" cy="${72 + i * 6}" r="${34 - i * 4}" fill="${["#e0762a", "#f0a030", "#c9501f"][i]}"/>`).join("") +
    [[50, 40, 30], [120, 90, 200], [90, 150, 60], [170, 30, 120], [20, 140, 250], [140, 190, 10]].map(([x, y, r], i) => leaf(x, y, r, ["#f2b03d", "#d9531e", "#f08a2e"][i % 3])).join(""),
  penguin: () =>
    `<rect y="0" width="200" height="60" fill="#79e6c8" opacity=".25"/><path d="M0 30Q50 0 100 28T200 20V0H0Z" fill="#8cffd8" opacity=".3"/>` +
    [[30, 40, 1.1], [150, 30, 1.4], [90, 70, 0.9], [170, 100, 1], [40, 120, 1.3], [120, 130, 0.8]].map(([x, y, s]) => flake(x, y, s)).join("") +
    `<polygon points="0,240 40,196 80,226 110,190 160,230 200,200 200,260 0,260" fill="#cfeefa"/><polygon points="110,190 124,206 100,214" fill="#fff"/><polygon points="40,196 56,212 30,218" fill="#fff"/>`,
  panda: () =>
    [20, 52, 150, 176].map((x, i) => `<rect x="${x}" y="0" width="${10 + (i % 2) * 4}" height="260" fill="${["#6a9a3a", "#86b84a", "#5b8a33", "#7bab42"][i]}"/>` + [40, 100, 160, 220].map((y) => `<rect x="${x - 2}" y="${y + i * 8}" width="${14 + (i % 2) * 4}" height="4" fill="#3c5e24"/>`).join("")).join("") +
    leaf(64, 80, 70, "#9ccf5a") + leaf(140, 120, -70, "#9ccf5a") + leaf(60, 170, 60, "#b7e06b") + leaf(146, 60, -50, "#b7e06b") +
    `<ellipse cx="100" cy="258" rx="110" ry="26" fill="#4d7a2c"/>`,
  dragon: () =>
    `<circle cx="140" cy="54" r="30" fill="#ffe9a6"/><circle cx="150" cy="48" r="26" fill="#4c3fc4" opacity=".75"/>` +
    stars(11, 26, "#fff", 200, 120) +
    [[0, 150, 26, 110], [26, 120, 24, 140], [52, 160, 22, 100], [76, 110, 28, 150], [108, 140, 24, 120], [134, 100, 22, 160], [158, 150, 20, 110], [178, 126, 22, 134]].map(([x, y, w, hh], i) => `<rect x="${x}" y="${y + 110 - hh + 30}" width="${w}" height="${hh}" fill="${["#2c2452", "#38306a", "#241d47"][i % 3]}"/>` + [0, 1, 2, 3, 4].map((r) => `<rect x="${x + 5}" y="${y + 110 - hh + 40 + r * 18}" width="4" height="5" fill="${i % 2 ? "#ff6bd6" : "#4ff0ff"}" opacity=".9"/>`).join("")).join("") +
    `<path d="M20 20L90 70" stroke="#ffcf5a" stroke-width="2" opacity=".8"/><path d="M0 220h200" stroke="#ff6bd6" stroke-width="2" opacity=".7"/>`,
  choso: () =>
    `<circle cx="100" cy="68" r="38" fill="#d92f3c" opacity=".85"/>` +
    `<g fill="#1a0b10"><rect x="40" y="86" width="12" height="130"/><rect x="148" y="86" width="12" height="130"/><rect x="26" y="78" width="148" height="12" rx="3"/><rect x="38" y="102" width="124" height="8"/></g>` +
    [0, 1, 2, 3, 4].map((i) => `<rect x="${i * 44 - 4}" y="226" width="30" height="8" fill="#f6f0e8" transform="skewX(-20)"/>`).join("") +
    `<path d="M100 30l-8 40 14 18-10 36" stroke="#ff5b66" stroke-width="2" fill="none"/>` + stars(5, 14, "#ff8a92", 200, 60),
  zain: () =>
    `<circle cx="60" cy="56" r="34" fill="#f4f0ff"/><circle cx="48" cy="48" r="6" fill="#dcd4f5"/><circle cx="72" cy="66" r="4" fill="#dcd4f5"/>` +
    `<path d="M0 190Q50 150 100 186T200 170V260H0Z" fill="#efe9ff"/><path d="M0 220Q60 190 120 222T200 210V260H0Z" fill="#d6caf6"/>` +
    `<path d="M120 190q10-50 40-44" stroke="#fff" stroke-width="7" fill="none"/><path d="M150 214q14-36 38-30" stroke="#fff" stroke-width="5" fill="none"/>` +
    stars(8, 22, "#ffffff", 200, 120),
  angel: () =>
    `<ellipse cx="100" cy="70" rx="46" ry="12" fill="none" stroke="#ffe27a" stroke-width="5"/>` +
    [...Array(7)].map((_, i) => `<path d="M100 120L${20 + i * 27} 0" stroke="#fff" stroke-width="10" opacity=".13"/>`).join("") +
    cloud(20, 214, 1.8) + cloud(130, 226, 1.5) + cloud(64, 244, 1.9, "#f7efff") + stars(21, 24, "#fff7c2", 200, 150) +
    `<path d="M170 40l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#ffe27a"/>`,
  jae: () =>
    `<path d="M0 30Q100 70 200 30" stroke="#d98aab" stroke-width="2" fill="none"/>` +
    [18, 46, 74, 102, 130, 158].map((x, i) => `<polygon points="${x},${42 + Math.sin(i) * 4} ${x + 20},${46 + Math.sin(i) * 4} ${x + 9},${70 + Math.sin(i) * 4}" fill="${["#ff8fb8", "#ffd86b", "#8fd8ff", "#c9a2ff", "#9be8b0", "#ffa7a7"][i]}"/>`).join("") +
    heart(30, 120, 1.6, "#ff9ec1") + heart(168, 108, 1.3, "#fff") + heart(150, 150, 1, "#ffb6d2") +
    `<polygon points="0,260 0,200 40,168 80,200 80,260" fill="#ffd6e6"/><polygon points="120,260 120,196 160,160 200,196 200,260" fill="#ffc2dc"/><rect x="26" y="214" width="16" height="22" fill="#fff"/><rect x="146" y="212" width="16" height="22" fill="#fff"/>`,
  sally: () =>
    [...Array(10)].map((_, i) => `<rect x="${i * 22}" y="0" width="11" height="260" fill="#ffffff2e"/>`).join("") +
    `<rect x="124" y="40" width="58" height="70" rx="4" fill="#bfe6ff" stroke="#fff" stroke-width="5"/><circle cx="160" cy="66" r="12" fill="#fff6c9"/><path d="M153 40v70M124 75h58" stroke="#fff" stroke-width="3"/>` +
    `<rect y="214" width="200" height="46" fill="#d77aa3"/><rect x="14" y="170" width="86" height="52" rx="8" fill="#fff"/><rect x="14" y="168" width="28" height="22" rx="8" fill="#ffd6e6"/>` +
    stars(3, 10, "#fff", 200, 40) + heart(60, 60, 1.4, "#fff"),
  maggs: () =>
    `<g stroke="#ff7fb2" stroke-width="1.2" opacity=".5">${[...Array(10)].map((_, i) => `<path d="M${i * 22} 150V260M0 ${150 + i * 12}H200"/>`).join("")}</g>` +
    `<rect y="214" width="200" height="46" fill="#2b1f4d"/><path d="M0 214h200" stroke="#3bd0e6" stroke-width="3"/>` +
    stars(14, 31, "#fff", 200, 140) +
    `<path d="M150 46l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="#ffd93a" stroke="#b36a00" stroke-width="2"/>` +
    `<path d="M40 70l5 10 11 2-8 8 2 11-10-6-10 6 2-11-8-8 11-2z" fill="#ffd93a" opacity=".85"/>` +
    heart(34, 150, 1.3, "#ff5c93") + `<circle cx="168" cy="170" r="14" fill="#c23bff"/><circle cx="168" cy="170" r="7" fill="#fff"/>`,
  robot: () =>
    `<g stroke="#4ff0ff" stroke-width="1.5" fill="none" opacity=".75"><path d="M0 60h60l20 20h60M0 120h40l30-30h50l20 20h40M30 0v50M150 0v70M0 180h90l20 20h90"/></g>` +
    [[60, 60], [140, 80], [40, 120], [170, 110], [90, 180], [110, 200]].map(([x, y]) => `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="#c5ed96"/>`).join("") +
    `<g stroke="#ff6bd6" stroke-width="1" opacity=".6">${[...Array(8)].map((_, i) => `<path d="M${100 + (i - 3.5) * 8} 200L${100 + (i - 3.5) * 40} 260"/>`).join("")}${[210, 224, 240].map((y) => `<path d="M0 ${y}H200"/>`).join("")}</g>`,
  emko: () =>
    [[0, 90, 40, 170, "#ff8a2a"], [38, 60, 36, 200, "#46e0b8"], [72, 110, 44, 150, "#ff5fa2"], [114, 70, 40, 190, "#ffd23f"], [152, 100, 48, 160, "#7a6cff"]].map(([x, y, w, hh, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${c}"/>` + [0, 1, 2, 3].map((r) => `<rect x="${x + 6}" y="${y + 12 + r * 24}" width="${w - 12}" height="10" fill="#ffffff88"/>`).join("")).join("") +
    `<rect y="226" width="200" height="34" fill="#565b78"/><path d="M0 243h200" stroke="#ffd23f" stroke-width="3" stroke-dasharray="14 10"/>` +
    `<path d="M20 60Q100-20 180 60" stroke="#ff5fa2" stroke-width="5" fill="none" opacity=".7"/><path d="M30 60Q100-6 170 60" stroke="#ffd23f" stroke-width="5" fill="none" opacity=".7"/>`,
  bram: () =>
    `<rect x="14" y="22" width="172" height="74" rx="4" fill="#244a40" stroke="#c89648" stroke-width="5"/><path d="M30 48q20-12 40 0t40 0M30 72h70" stroke="#ffffffaa" stroke-width="3" fill="none"/>` +
    [0, 1, 2, 3, 4].map((i) => `<rect x="${i * 40}" y="140" width="36" height="120" fill="${i % 2 ? "#4d8591" : "#3b6e7a"}"/><rect x="${i * 40 + 6}" y="150" width="24" height="5" fill="#0003"/><rect x="${i * 40 + 26}" y="190" width="4" height="12" rx="2" fill="#e8dfc8"/>`).join("") +
    `<circle cx="168" cy="118" r="14" fill="#fff"/><path d="M168 108v10l7 4" stroke="#222" stroke-width="2" fill="none"/>`,
  abby: () =>
    gear(40, 60, 24, "#7a4bc2") + gear(150, 40, 18, "#e2406b") + gear(160, 150, 28, "#5a3a91") +
    [[20, 150, "#e2406b"], [60, 176, "#ffd23f"], [30, 206, "#46c0ff"]].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="30" height="30" rx="3" fill="${c}"/><circle cx="${x + 15}" cy="${y + 15}" r="6" fill="#fff6"/>`).join("") +
    `<rect y="238" width="200" height="22" fill="#2c2c35"/><path d="M0 249h200" stroke="#e2406b" stroke-width="3" stroke-dasharray="10 8"/>`,
  taiga: () =>
    stars(40, 17, "#dfe8ff", 200, 130) +
    `<circle cx="70" cy="64" r="44" fill="#9db8ff" opacity=".16"/><circle cx="70" cy="64" r="24" fill="#fffbea"/>` +
    `<path d="M0 214h200v46H0z" fill="#05070d"/><path d="M14 214v-48l24-22 24 22v48zM140 214v-40l20-18 20 18v40z" fill="#0b1020"/>` +
    `<rect x="30" y="180" width="8" height="12" fill="#ffb54f"/><rect x="156" y="184" width="8" height="12" fill="#ffb54f"/>` +
    `<path d="M96 160h40M100 160v-22h32v22" stroke="#1b2133" stroke-width="5" fill="none"/>` +
    `<circle cx="110" cy="150" r="3" fill="#d3162b" opacity=".85"/><circle cx="122" cy="150" r="3" fill="#d3162b" opacity=".85"/>`,
  hollow: () =>
    `<g stroke="#8a63ff" stroke-width="2" opacity=".8">${[...Array(7)].map((_, i) => `<path d="M${100 + (i - 3) * 6} 120L${100 + (i - 3) * 56} 260"/>`).join("")}${[150, 176, 210, 250].map((y) => `<path d="M${100 - (y - 120) * 0.43} ${y}H${100 + (y - 120) * 0.43}"/>`).join("")}</g>` +
    [[36, 70], [166, 70]].map(([x, y]) => `<rect x="${x - 2}" y="${y}" width="4" height="90" fill="#2a2440"/><circle cx="${x}" cy="${y}" r="16" fill="#8a63ff" opacity=".35"/><circle cx="${x}" cy="${y}" r="6" fill="#d9ccff"/>`).join("") +
    `<ellipse cx="100" cy="150" rx="120" ry="24" fill="#d9ccff" opacity=".12"/>`,
  lewis: () =>
    `<g stroke="#3ef0a1" stroke-width=".8" opacity=".35">${[...Array(10)].map((_, i) => `<path d="M${i * 22} 0V260M0 ${i * 28}H200"/>`).join("")}</g>` +
    `<g transform="translate(100 150)">${isoBox(-50, -10, 0, 40, 40, 36, "#3ef0a1", "#1fa874", "#168a5d")}${isoBox(0, -30, 0, 36, 36, 56, "#7dffd0", "#2fcf92", "#1fa874")}${isoBox(-20, 20, 0, 30, 30, 22, "#e3e6fb", "#aab2e8", "#8790d0")}</g>` +
    `<path d="M150 60l0 30 8-7 6 12 5-2-6-12 10-1z" fill="#fff" stroke="#2a2550" stroke-width="2"/>`,
  glitch: () =>
    [...Array(9)].map((_, i) => `<rect x="${(i * 53) % 150}" y="${14 + i * 28}" width="${40 + ((i * 37) % 80)}" height="${4 + (i % 3) * 3}" fill="${i % 2 ? "#29f0ff" : "#ff2bd6"}" opacity=".75"/>`).join("") +
    `<g opacity=".16">${[...Array(52)].map((_, i) => `<rect y="${i * 5}" width="200" height="1.5" fill="#fff"/>`).join("")}</g>` +
    `<rect x="130" y="96" width="46" height="30" fill="#29f0ff" opacity=".5"/><rect x="24" y="170" width="38" height="22" fill="#ff2bd6" opacity=".5"/>` +
    `<path d="M150 214l12 20h-24z" fill="none" stroke="#ff4d4d" stroke-width="3"/>`,
  missha: () =>
    [...Array(11)].map((_, i) => `<path d="M0 ${34 + i * 22}H200" stroke="#8fb4e8" stroke-width="1.4" opacity=".7"/>`).join("") +
    `<path d="M34 0V260" stroke="#ff7a59" stroke-width="1.6" opacity=".8"/>` +
    [...Array(10)].map((_, i) => `<circle cx="10" cy="${18 + i * 26}" r="5" fill="#2f3d78"/>`).join("") +
    heart(150, 60, 1.6, "#ff7a59") + `<path d="M120 190l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z" fill="none" stroke="#2f3d78" stroke-width="2"/>` +
    `<path d="M70 120q10-14 20 0t20 0" stroke="#5b8def" stroke-width="3" fill="none"/><path d="M168 214l-40 20" stroke="#ffcf5a" stroke-width="7" stroke-linecap="round"/><path d="M128 234l-8 4 4-9z" fill="#2f3d78"/>`,
  necro: () =>
    `<g>${[...Array(9)].map((_, r) => [...Array(7)].map((_, c) => ((r + c) % 2 ? `<rect x="${c * 34 - 20 + r * 4}" y="${150 + r * 14}" width="34" height="14" fill="#0e1f16"/>` : "")).join("")).join("")}</g>` +
    `<path d="M70 0L10 160H190L130 0Z" fill="#c9ffd0" opacity=".08"/>` +
    `<rect x="64" y="36" width="72" height="110" rx="4" fill="#0b130e" stroke="#2a5a3a" stroke-width="4"/><circle cx="84" cy="76" r="6" fill="#ffe35a"/><circle cx="116" cy="76" r="6" fill="#ffe35a"/><circle cx="84" cy="76" r="14" fill="#ffe35a" opacity=".2"/><circle cx="116" cy="76" r="14" fill="#ffe35a" opacity=".2"/>` +
    `<circle cx="168" cy="40" r="18" fill="#0b130e" stroke="#4a8a5a" stroke-width="3"/><path d="M168 40v-10M168 40l8 4" stroke="#8fe0a0" stroke-width="2"/>`,
  layla: () =>
    [...Array(6)].map((_, i) => `<path d="M${30 + i * 28} 0L${i * 36 - 10} 200" stroke="#bff6ff" stroke-width="12" opacity=".12"/>`).join("") +
    bubble(40, 170, 7) + bubble(52, 140, 4) + bubble(150, 100, 8) + bubble(140, 70, 4) + bubble(100, 210, 5) + bubble(176, 160, 3) +
    `<path d="M0 260V220q10-30 20 0t20-18 20 18v40zM130 260v-36q8-30 18 0t16-26 16 26v36z" fill="#ff7aa8"/><path d="M60 260v-26q6-20 14 0t12-14v40z" fill="#ffb26b"/>` +
    `<path d="M150 190q14-10 28 0-14 10-28 0zM178 190l8-6v12z" fill="#ffffff55"/>`,
  nova: () =>
    stars(31, 40, "#fff", 200, 160) +
    `<circle cx="150" cy="48" r="20" fill="#f7a3c7"/><ellipse cx="150" cy="48" rx="34" ry="7" fill="none" stroke="#ffe27a" stroke-width="3" transform="rotate(-20 150 48)"/>` +
    [[30, 60, 20], [70, 120, 80], [120, 160, 150], [40, 190, 40], [170, 130, 110], [100, 40, 60], [150, 210, 10]].map(([x, y, r]) => petal(x, y, r, "#ffc6dc")).join("") +
    `<path d="M0 120L90 90" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M0 130L60 106" stroke="#ffe27a" stroke-width="2" opacity=".6"/>` +
    `<path d="M0 260V230Q50 216 100 232T200 226V260Z" fill="#7a4a8a" opacity=".7"/>`,
};

/** Kleurstelling per character: [boven, onder, accent, frame]. */
const THEME = {
  chicken: ["#9fdcff", "#d8f3a8", "#e35c3e", "#6aa84f"],
  frog: ["#79d4e0", "#238a99", "#b5f0a0", "#2f7a3c"],
  fox: ["#ffc57a", "#d9692a", "#fff0c8", "#9a4a1f"],
  penguin: ["#bfe8ff", "#6aa9d6", "#eab556", "#436974"],
  panda: ["#e6f3c6", "#8fbf55", "#3c4842", "#536441"],
  dragon: ["#3b2f86", "#12102e", "#ffcf5a", "#7a6cf0"],
  choso: ["#6a1018", "#1a0b10", "#ff5b66", "#b3262f"],
  zain: ["#8d6bff", "#2c1f6a", "#fff", "#6d4bd8"],
  angel: ["#e6d4ff", "#a8d8ff", "#ffe27a", "#a88acb"],
  jae: ["#ffe1ee", "#ffb1d1", "#fff", "#e57fa8"],
  sally: ["#ffc6dc", "#f08ab0", "#fff", "#c75d8a"],
  maggs: ["#2f2a6b", "#150f26", "#ffd93a", "#1f93a8"],
  robot: ["#2c3256", "#0e1228", "#4ff0ff", "#505879"],
  emko: ["#b6e2ff", "#6dc2ff", "#ff8a2a", "#2b2a6b"],
  bram: ["#e8dfc8", "#a9b9a4", "#c89648", "#294b52"],
  abby: ["#6b3fb0", "#2a1646", "#e2406b", "#3a2556"],
  hollow: ["#3a2c6b", "#0d0a1c", "#d9ccff", "#8a63ff"],
  taiga: ["#0b1030", "#05060f", "#c4101e", "#7a0f1e"],
  lewis: ["#2a2550", "#0e0c26", "#3ef0a1", "#3ef0a1"],
  glitch: ["#1b1834", "#04030d", "#29f0ff", "#ff2bd6"],
  missha: ["#fff7e0", "#ffe9bf", "#ff7a59", "#5b8def"],
  necro: ["#14301f", "#040a06", "#ffe35a", "#4a8a5a"],
  layla: ["#2fc6d8", "#0a4b72", "#bff6ff", "#7ee8f4"],
  nova: ["#5a2c7a", "#1b1040", "#ffc6dc", "#ffd9a0"],
};

const SHAPES = ["a", "b", "c", "d"];

/* ================================================================== kaart */

export function CharCard({ k, got, best, onClick, big }) {
  const e = entryOf(k);
  if (!e) return null;
  const th = THEME[k] || ["#ddd", "#aaa", "#fff", "#888"];
  const ltd = isLimited(k);
  const lane = e.kind === "lane";
  const need = lane && !ltd ? e.world.at : 0;
  const shape = ltd ? "ltd" : SHAPES[(k.charCodeAt(0) + k.length) % SHAPES.length];
  const open = lane ? "" : e.tag;
  const sub = got
    ? ltd
      ? "LIMITED"
      : lane
        ? e.world.world
        : e.map
    : ltd
      ? "GRABBEL MACHINE"
      : need
        ? `${need} m nodig`
        : "";
  return h(
    "button",
    {
      type: "button",
      className: `cl-card cl-shape-${shape} ${got ? "cl-got" : "cl-miss"}${ltd ? " cl-ltd" : ""}${big ? " cl-big" : ""}`,
      style: { "--c1": th[0], "--c2": th[1], "--ca": th[2], "--cf": th[3] },
      "data-key": k,
      onClick,
      "aria-label": `${displayName(k)}${got ? "" : " (nog niet verzameld)"}`,
    },
    h("svg", {
      className: "cl-bg",
      viewBox: "0 0 200 260",
      preserveAspectRatio: "xMidYMid slice",
      "aria-hidden": "true",
      dangerouslySetInnerHTML: { __html: SCENES[k] ? SCENES[k]() : "" },
    }),
    ltd && h("span", { className: "cl-foil", "aria-hidden": "true" }),
    h("div", { className: "cl-art" }, h(CharArt, { k })),
    ltd && h("span", { className: "cl-ribbon" }, got ? "LIMITED" : "LIMITED · ???"),
    got && !ltd && h("span", { className: "cl-check", "aria-hidden": "true" }, "✓"),
    !got && h("span", { className: "cl-lock", "aria-hidden": "true" }, ltd ? "★" : "🔒"),
    h(
      "div",
      { className: "cl-plate" },
      h("strong", null, displayName(k)),
      sub && h("small", null, sub),
    ),
  );
}

/* ================================================================== collectiepagina */

function Bar({ cat, best, onOpen }) {
  const total = cat.keys.length;
  const have = cat.keys.filter((k) => collected(k, best)).length;
  const pct = Math.round((have / total) * 100);
  const e = entryOf(cat.hero);
  const alert = cat.fixed ? remainingPrizes().length > 0 : false;
  return h(
    "button",
    {
      type: "button",
      className: `cl-bar${cat.fixed ? " cl-bar-ltd" : ""}${have === total ? " cl-bar-full" : ""}`,
      style: { "--b1": cat.colors[0], "--b2": cat.colors[1], "--b3": cat.colors[2] },
      onClick: onOpen,
      "aria-label": `${cat.name}: ${have} van ${total} verzameld`,
    },
    h("span", { className: "cl-bar-hero" }, e && h(CharArt, { k: cat.hero })),
    h(
      "span",
      { className: "cl-bar-main" },
      h("strong", null, cat.name),
      h("span", { className: "cl-bar-blurb" }, cat.blurb),
    ),
    h(
      "span",
      { className: "cl-bar-progress", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": total, "aria-valuenow": have },
      h("i", { style: { width: `${Math.max(pct, have ? 8 : 0)}%` } }),
      h("b", null, `${have}/${total}`),
    ),
    cat.fixed && h("span", { className: "cl-bar-tag" }, "★ VAST"),
    alert && h("span", { className: "cl-bar-alert", "aria-hidden": "true" }, "!"),
  );
}

/** Teaser-kaart onder de Limited-categorie: hoe kom je aan de Grabbel Machine. */
function GrabbelHint({ best }) {
  const maps = ctx.worlds.map((w) => w.id).filter((id) => mapUnlocked(id)).length;
  return h(
    "div",
    { className: "cl-hint" },
    h("span", { className: "cl-hint-icon", dangerouslySetInnerHTML: { __html: miniMachine("green") } }),
    h(
      "p",
      null,
      h("strong", null, "Alleen via de Grabbel Machine."),
      ` Haal ${UNLOCK_DISTANCE} m in een Closed Map en open de machine via pauze of game over. `,
      maps ? `Al vrijgespeeld in ${maps} map${maps === 1 ? "" : "s"}.` : "Nog in geen enkele map vrijgespeeld.",
    ),
  );
}

export function CollectionSection({ best, onPick }) {
  const { React } = ctx;
  useCollection();
  const [catId, setCatId] = React.useState(null);
  const cat = CATEGORIES.find((c) => c.id === catId) || null;
  const all = CATEGORIES.flatMap((c) => c.keys);
  const have = all.filter((k) => collected(k, best)).length;
  const top = React.useRef(null);

  const goto = (id) => {
    setCatId(id);
    setTimeout(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  };

  return h(
    "section",
    { className: "cl-section", id: "collection", ref: top, "aria-label": "Collection" },
    h(
      "div",
      { className: "section-heading cl-head" },
      cat
        ? h("button", { type: "button", className: "cl-back", onClick: () => goto(null), "aria-label": "Terug naar Collection" }, h("span", null, "◀"))
        : null,
      h(
        "div",
        null,
        h("div", { className: "eyebrow" }, "VERZAMEL ZE ALLEMAAL"),
        h("h2", null, "Collection", h("span", null, ".")),
      ),
      h("span", { className: "cl-total" }, h("b", null, have), ` / ${all.length}`),
    ),
    !cat
      ? h(
          "div",
          { className: "cl-bars" },
          CATEGORIES.map((c) => h(Bar, { key: c.id, cat: c, best, onOpen: () => goto(c.id) })),
        )
      : h(
          "div",
          { className: "cl-detail", key: cat.id },
          h(Bar, { cat, best, onOpen: () => {} }),
          cat.fixed && h(GrabbelHint, { best }),
          h(
            "div",
            { className: "cl-grid" },
            cat.keys.map((k, i) =>
              h(CharCard, {
                key: k,
                k,
                got: collected(k, best),
                best,
                onClick: () => onPick && onPick(k),
              }),
            ),
          ),
        ),
  );
}

/* ================================================================== Grabbel Machine-icoon */

/** Klein blokkenmachientje voor in het icoon (en in de hint). */
export function miniMachine(tone) {
  const c =
    tone === "green"
      ? { body: ["#3fd16a", "#2da955", "#23863f"], glass: ["#b7ffd0", "#7fe8a6", "#55c982"], lid: ["#7dffa0", "#3fd16a", "#2da955"], trim: ["#ffe56b", "#e8c93f", "#b9a02e"] }
      : { body: ["#b8bcc4", "#9aa0aa", "#7e838d"], glass: ["#e4e7ec", "#cdd2da", "#b4bac4"], lid: ["#cfd3da", "#b8bcc4", "#9aa0aa"], trim: ["#d6d9df", "#bfc3cb", "#a4a9b3"] };
  const cap = (x, y, z, i) => isoBox(x, y, z, 14, 14, 14, c.glass[0], c.glass[1], c.glass[2], `opacity="${0.95 - i * 0.05}"`);
  return (
    `<svg viewBox="-74 -128 148 168" aria-hidden="true">` +
    `<g transform="translate(0 40)">` +
    isoBox(-6, -6, 0, 76, 76, 6, c.trim[0], c.trim[1], c.trim[2]) +
    isoBox(8, 8, 6, 48, 48, 46, c.body[0], c.body[1], c.body[2]) +
    cap(14, 14, 54, 0) + cap(30, 20, 54, 1) + cap(20, 32, 54, 2) + cap(34, 36, 62, 3) +
    isoBox(4, 4, 52, 56, 56, 2, "#ffffff55", "#ffffff33", "#ffffff22") +
    isoBox(2, 2, 90, 60, 60, 7, c.lid[0], c.lid[1], c.lid[2]) +
    isoBox(46, 56, 6, 16, 3, 22, "#6b4a2c", "#5a3c22", "#4a301b") +
    `</g></svg>`
  );
}

/**
 * Icoon voor pauze en game over (alleen Closed Maps).
 * Grijs onder 350 m in DEZE map, groen vanaf 350 m. Klik (groen) opent de machine.
 */
export function GrabIcon({ world, onOpen }) {
  const { React } = ctx;
  useCollection();
  const id = world?.id;
  const closed = !!id && isClosedMap(id);
  const dist = closed ? mapBest(id) : 0;
  const open = dist >= UNLOCK_DISTANCE;
  const fresh = open && !seenUnlock(id);
  const [phase, setPhase] = React.useState(fresh ? "grey" : open ? "green" : "grey");
  const [tip, setTip] = React.useState(false);

  React.useEffect(() => {
    if (!closed) return;
    if (open && fresh) {
      setPhase("grey");
      const t1 = setTimeout(() => setPhase("unlocking"), 380);
      const t2 = setTimeout(() => {
        setPhase("green");
        markSeen(id);
      }, 1900);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
    setPhase(open ? "green" : "grey");
  }, [id, open]);

  React.useEffect(() => {
    if (!tip) return;
    const t = setTimeout(() => setTip(false), 2600);
    return () => clearTimeout(t);
  }, [tip]);

  if (!closed) return null;
  const green = phase === "green" || phase === "unlocking";
  const pct = Math.min(100, Math.round((dist / UNLOCK_DISTANCE) * 100));
  return h(
    "div",
    { className: `gm-icon-wrap gm-${phase}` },
    h(
      "button",
      {
        type: "button",
        className: "gm-icon",
        "aria-label": green ? "Open de Grabbel Machine" : `Grabbel Machine vergrendeld: haal ${UNLOCK_DISTANCE} m in ${world.world}`,
        "aria-disabled": !green,
        onClick: () => (green && phase === "green" ? onOpen?.(world) : setTip(true)),
      },
      h("span", { className: "gm-icon-art gm-icon-grey", dangerouslySetInnerHTML: { __html: miniMachine("grey") } }),
      h("span", { className: "gm-icon-art gm-icon-green", dangerouslySetInnerHTML: { __html: miniMachine("green") } }),
      h("span", { className: "gm-icon-burst", "aria-hidden": "true" }),
      !green && h("span", { className: "gm-icon-lock", "aria-hidden": "true" }, "🔒"),
    ),
    h(
      "span",
      { className: "gm-icon-label" },
      green ? h("strong", null, phase === "unlocking" ? "VRIJGESPEELD!" : "GRABBEL MACHINE") : h("strong", null, "GRABBEL MACHINE"),
      !green &&
        h(
          "span",
          { className: "gm-icon-meter", "aria-hidden": "true" },
          h("i", { style: { width: `${pct}%` } }),
        ),
      h("small", null, green ? `Beschikbaar in ${world.world}` : `${dist} / ${UNLOCK_DISTANCE} m in ${world.world}`),
    ),
    tip &&
      !green &&
      h("span", { className: "gm-icon-tip", role: "status" }, `Haal ${UNLOCK_DISTANCE} m in ${world.world} om de machine in deze map vrij te spelen. Nog ${Math.max(0, UNLOCK_DISTANCE - dist)} m.`),
  );
}

/* ================================================================== installatie */

export function installCollection(opts) {
  ctx.React = opts.React;
  ctx.J = opts.jsx;
  ctx.Art = opts.Art;
  ctx.CM = opts.CM;
  ctx.worlds = opts.worlds || [];
  ctx.Card = CharCard;
  // integriteitscheck: ieder character in precies één categorie
  const seen = new Set();
  for (const c of CATEGORIES)
    for (const k of c.keys) {
      if (seen.has(k)) console.warn("[collection] dubbel character", k);
      seen.add(k);
    }
}

export { GrabbelMachine };

export const CL = {
  isLocked,
  isLimited,
  owned,
  ownedList,
  recordDistance,
  mapBest,
  mapUnlocked,
  isClosedMap,
  categoryOf,
  collected,
  UNLOCK_DISTANCE,
  LIMITED_KEYS,
  CollectionSection,
  GrabIcon,
  GrabbelMachine,
  CharCard,
};
