/*
 * Collection · Grabbel Machine — gedeelde kern
 * ------------------------------------------------------------
 * - Opslag (localStorage):
 *     cw-limited-v1       { v, owned: [key], wins: [{ key, at }] }   gewonnen Limited Characters
 *     cw-grabbel-best-v1  { [worldId]: beste afstand in DIE map }    per Closed Map apart bijgehouden
 *     cw-grabbel-seen-v1  { [worldId]: true }                        overgang grijs → groen al getoond
 * - Categorieën: ieder character staat in precies één categorie.
 * - Hulpfuncties voor de React-componenten (h, hooks).
 *
 * Er worden geen betaalmiddelen of kosten toegevoegd: de enige voorwaarde is
 * afstand 350 in de betreffende Closed Map.
 */

export const UNLOCK_DISTANCE = 350;

export const LIMITED_KEYS = ["lewis", "glitch", "missha", "nova", "necro", "layla"];

/** Weergavenamen waar de spelling van de opdracht afwijkt van het project (Mischa = Missha). */
export const LIMITED_LABEL = {
  lewis: "Lewis",
  glitch: "Glitch",
  missha: "Missha",
  nova: "Nova",
  necro: "Necro",
  layla: "Layla",
};

/**
 * Categorieën, bedacht op basis van uiterlijk, map en sfeer van de bestaande characters.
 * Limited Characters staat altijd bovenaan en is een vaste categorie.
 */
export const CATEGORIES = [
  {
    id: "limited",
    name: "LIMITED CHARACTERS",
    short: "Limited",
    hero: "nova",
    colors: ["#ffcf3a", "#ff8a1f", "#7a3b00"],
    fixed: true,
    blurb: "Alleen te winnen in de Grabbel Machine.",
    keys: LIMITED_KEYS,
  },
  {
    id: "animals",
    name: "ANIMAL FRIENDS",
    short: "Dieren",
    hero: "chicken",
    colors: ["#8fdc6a", "#4fae45", "#245c2a"],
    blurb: "Boerderij, bos, bamboe en ijs: de dierenvrienden.",
    keys: ["chicken", "frog", "fox", "panda", "penguin"],
  },
  {
    id: "anime",
    name: "ANIME LEGENDS",
    short: "Anime",
    hero: "dragon",
    colors: ["#8d6bff", "#5b3fd0", "#241a63"],
    blurb: "Neon Tokyo, Shibuya en Hueco Mundo.",
    keys: ["dragon", "choso", "zain"],
  },
  {
    id: "dreams",
    name: "SWEET DREAMS",
    short: "Dromen",
    hero: "angel",
    colors: ["#ffb3d4", "#f27fb0", "#8c3a68"],
    blurb: "Hemelhof, poppenstad en een knusse slaapkamer.",
    keys: ["angel", "jae", "sally"],
  },
  {
    id: "city",
    name: "CITY & SCHOOL",
    short: "Stad",
    hero: "emko",
    colors: ["#59b8ff", "#2f86e0", "#143f7a"],
    blurb: "Neon City, Kleurenstad, de schoolgangen en een neon-arcade.",
    keys: ["robot", "emko", "bram", "maggs"],
  },
  {
    id: "horror",
    name: "HORROR NIGHTS",
    short: "Horror",
    hero: "abby",
    colors: ["#9a6bd6", "#5a3a91", "#1c1233"],
    blurb: "Een verlaten fabriek, een station vol anomalieën en een duistere nachtwandelaar.",
    keys: ["abby", "hollow", "taiga"],
  },
];

/* ------------------------------------------------------------------ opslag */

const LIMITED_KEY = "cw-limited-v1";
const BEST_KEY = "cw-grabbel-best-v1";
const SEEN_KEY = "cw-grabbel-seen-v1";

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    return v && typeof v === "object" ? v : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function emit() {
  try {
    window.dispatchEvent(new CustomEvent("cw:collection"));
  } catch {}
}

export const isLimited = (key) => LIMITED_KEYS.includes(key);

export function ownedList() {
  const raw = read(LIMITED_KEY, { owned: [] });
  return (Array.isArray(raw.owned) ? raw.owned : []).filter(isLimited);
}

export const owned = (key) => ownedList().includes(key);

/** Een Limited Character is vergrendeld totdat hij in de Grabbel Machine is gewonnen. */
export const isLocked = (key) => isLimited(key) && !owned(key);

export function addOwned(key) {
  if (!isLimited(key) || owned(key)) return false;
  const raw = read(LIMITED_KEY, { v: 1, owned: [], wins: [] });
  const list = ownedList();
  list.push(key);
  const wins = Array.isArray(raw.wins) ? raw.wins : [];
  wins.push({ key, at: Date.now() });
  write(LIMITED_KEY, { v: 1, owned: list, wins });
  emit();
  return true;
}

export function remainingPrizes() {
  const have = ownedList();
  return LIMITED_KEYS.filter((k) => !have.includes(k));
}

/** Beste afstand per Closed Map. */
export function mapBest(worldId) {
  const v = read(BEST_KEY, {})[worldId];
  return typeof v === "number" && v > 0 ? v : 0;
}

export function mapUnlocked(worldId) {
  return mapBest(worldId) >= UNLOCK_DISTANCE;
}

/**
 * Registreert de afstand voor één map. Geeft "unlocked" terug op het moment dat
 * 350 voor het eerst in DEZE map wordt gehaald; andere maps blijven ongemoeid.
 */
export function recordDistance(worldId, distance) {
  if (!worldId || !(distance > 0)) return null;
  const all = read(BEST_KEY, {});
  const prev = typeof all[worldId] === "number" ? all[worldId] : 0;
  if (distance <= prev) return null;
  all[worldId] = Math.floor(distance);
  write(BEST_KEY, all);
  emit();
  return prev < UNLOCK_DISTANCE && distance >= UNLOCK_DISTANCE ? "unlocked" : null;
}

export const seenUnlock = (worldId) => !!read(SEEN_KEY, {})[worldId];
export function markSeen(worldId) {
  const all = read(SEEN_KEY, {});
  if (all[worldId]) return;
  all[worldId] = true;
  write(SEEN_KEY, all);
}

/* ------------------------------------------------------------------ react-helpers */

export const ctx = { React: null, J: null, Art: null, CM: null, Card: null, worlds: [] };

export function h(type, props, ...children) {
  const { J } = ctx;
  const kids = children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false);
  const p = { ...(props || {}) };
  if (kids.length === 1) p.children = kids[0];
  else if (kids.length > 1) p.children = kids;
  const key = p.key;
  delete p.key;
  return kids.length > 1 ? J.jsxs(type, p, key) : J.jsx(type, p, key);
}

/** Herrenderen wanneer de collectie of een per-map-afstand verandert. */
export function useCollection() {
  const { React } = ctx;
  const [, force] = React.useState(0);
  React.useEffect(() => {
    const f = () => force((n) => n + 1);
    window.addEventListener("cw:collection", f);
    window.addEventListener("storage", f);
    return () => {
      window.removeEventListener("cw:collection", f);
      window.removeEventListener("storage", f);
    };
  }, []);
}

export function entryOf(key) {
  return ctx.CM?.get(key) || null;
}

export function displayName(key) {
  return LIMITED_LABEL[key] || entryOf(key)?.name || key;
}

/** Is dit character al verzameld? Limited: gewonnen. Lane: afstand gehaald. Open map: altijd. */
export function collected(key, best) {
  if (isLimited(key)) return owned(key);
  const e = entryOf(key);
  if (!e) return false;
  if (e.kind === "lane") return e.world.at <= best;
  return true;
}

/** Alle Closed Maps = alle lane-werelden (met een eigen pauze- en game-over-scherm). */
export function isClosedMap(worldId) {
  return ctx.worlds.some((w) => w.id === worldId);
}

export function categoryOf(key) {
  return CATEGORIES.find((c) => c.keys.includes(key)) || null;
}

/** Karakter-illustratie (lane: canvas-kaartart uit de bundle; open map: eigen svg). */
export function CharArt({ k, className }) {
  const { Art } = ctx;
  const e = entryOf(k);
  if (!e) return null;
  if (e.kind === "lane") return h(Art, { world: e.world, className });
  return h("svg", {
    className,
    viewBox: "0 0 150 140",
    "aria-hidden": "true",
    dangerouslySetInnerHTML: { __html: window[e.svg] || "" },
  });
}

/* ------------------------------------------------------------------ iso-voxels (blokkenstijl) */

const P = (a, b, c) => [(a - b) * 0.866, (a + b) * 0.5 - c];
const pt = (a, b, c) => P(a, b, c).map((n) => n.toFixed(1)).join(",");

/** Een isometrisch blok: top, linker- en rechterzijde. */
export function isoBox(x, y, z, w, d, hh, top, left, right, attrs = "") {
  return (
    `<g ${attrs}>` +
    `<polygon points="${pt(x, y, z + hh)} ${pt(x + w, y, z + hh)} ${pt(x + w, y + d, z + hh)} ${pt(x, y + d, z + hh)}" fill="${top}"/>` +
    `<polygon points="${pt(x, y + d, z + hh)} ${pt(x + w, y + d, z + hh)} ${pt(x + w, y + d, z)} ${pt(x, y + d, z)}" fill="${left}"/>` +
    `<polygon points="${pt(x + w, y, z + hh)} ${pt(x + w, y + d, z + hh)} ${pt(x + w, y + d, z)} ${pt(x + w, y, z)}" fill="${right}"/>` +
    `</g>`
  );
}

export const isoPoint = pt;

/** Deterministische pseudo-random (zodat kaarten niet iedere render anders zijn). */
export const rng = (seed) => {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
