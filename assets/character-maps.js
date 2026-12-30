/*
 * Character ↔ Map koppeling
 * ------------------------------------------------------------
 * Elk character hoort bij precies één bestaande map. Dit bestand maakt van die
 * koppeling één systeem:
 *
 *  - REGISTER: `entries()` bevat ieder character met zijn eigen map.
 *      · Lane-characters (Chicken … Emko) gebruiken hun wereld uit `ke` in de bundle
 *        (dezelfde data die de engine speelt). Luffy hoort bij Sunny Farm.
 *      · Open-map-characters (Choso, Necro, Layla, Jae, Sally, Zain, Maggs) horen bij hun
 *        eigen open map; die wordt geopend met het bestaande `<id>:open` event.
 *    Er worden geen maps gemaakt of aangepast: het register verwijst alleen naar wat
 *    er al is.
 *  - OPSLAAN: `save(key)` / `load()` bewaren het laatst gekozen character samen met
 *    zijn map in localStorage (`cw-character-map-v1`). Bij het laden wordt de map
 *    altijd opnieuw uit het register afgeleid, zodat een character nooit met een
 *    verkeerde map kan terugkomen.
 *  - UI: `Carousel` (horizontale Crossy-Road-achtige character-carousel + map-kaart + SELECT), `MapPreview` (live engine-preview voor
 *    lane-maps, echte schermafbeelding voor open maps), `OpenStage` / `OpenAside`
 *    (speelbord en zijpaneel als het gekozen character een open map heeft).
 *
 * De bundle roept `installCharacterMaps({...})` één keer aan en gebruikt daarna
 * `window.CrossyMaps` niet; alles gaat via de export `CM`.
 */

import { isLocked as limitedLocked, useCollection, UNLOCK_DISTANCE } from "./collection-core.js";

const STORAGE_KEY = "cw-character-map-v1";

const OPEN_MAPS = [
  {
    id: "choso",
    name: "Choso",
    map: "Cursed Shibuya",
    mapId: "cursed-shibuya",
    tag: "OPEN MAP",
    color: "#b3262f",
    svg: "CHOSO_CARD_SVG",
    subtitle:
      "Vrij rondlopen door een vervloekt Shibuya. Vervloekte geesten verschijnen overal en worden elke golf sterker.",
    watch: "Vervloekte geesten in golven · shrines genezen je",
  },
  {
    id: "necro",
    name: "Necro",
    map: "Twilight Pizzeria",
    mapId: "twilight-pizzeria",
    tag: "NIGHT SHIFT",
    color: "#1f3a2a",
    svg: "NECRO_CARD_SVG",
    subtitle:
      "Overleef vijf nachten als nachtwaker in de beveiligingskamer van Twilight Pizzeria.",
    watch: "Animatronics bij de deuren · stroom raakt op",
  },
  {
    id: "layla",
    name: "Layla",
    map: "Moonlight Reef",
    mapId: "moonlight-reef",
    tag: "UNDERWATER",
    color: "#0f4a63",
    svg: "LAYLA_CARD_SVG",
    subtitle:
      "Zwem door een gloeiend maanlicht-rif, verzamel parels en duik steeds een niveau dieper.",
    watch: "Zeedieren · zuurstof bijvullen bij luchtbellen",
  },
  {
    id: "jae",
    name: "Jae",
    map: "Dollhouse Town",
    mapId: "dollhouse-town",
    tag: "KARAOKE",
    color: "#f6a9c8",
    svg: "JAE_CARD_SVG",
    subtitle:
      "Een pastelkleurige poppenstad met karaoke, een teddyjacht, een ballonnenkraam en een VIP-district.",
    watch: "Activiteiten op tijd · munten en XP verdienen",
  },
  {
    id: "sally",
    name: "Sally",
    map: "Slaapkamer",
    mapId: "sally-bedroom",
    tag: "DECORATE",
    color: "#f7a8c4",
    svg: "SALLY_CARD_SVG",
    subtitle:
      "Sally's 3D-slaapkamer: loop rond, verplaats en draai meubels, kies kleuren en sla je kamer op.",
    watch: "Geen gevaar · richt je kamer in en sla op in 3 slots",
  },
  {
    id: "zain",
    name: "Zain",
    map: "Hueco Mundo",
    mapId: "hueco-mundo",
    tag: "HUECO MUNDO",
    color: "#6d4bd8",
    svg: "ZAIN_CARD_SVG",
    subtitle:
      "Hollows breken door Gargantas in de witte woestijn. Haal 120 m en stap door naar Hueco Mundo.",
    watch: "Hollows uit Gargantas · bazen in Hueco Mundo",
  },
  {
    id: "maggs",
    name: "Maggs",
    map: "Neon Arcade",
    mapId: "maggs-neon-arcade",
    tag: "ARCADE",
    color: "#1f93a8",
    svg: "MAGGS_CARD_SVG",
    subtitle:
      "Besturen maar: Maggs rent door een neon-arcade. Verzamel sterren, spring over glitch-orbs en houd je combo vast.",
    watch: "Glitch-orbs · spring ertoverheen · hartjes geven extra leven",
  },
  {
    id: "taiga",
    name: "Taiga",
    map: "The Last Night",
    mapId: "taiga-last-night",
    mapType: "closed",
    tag: "CLOSED MAP",
    color: "#c4101e",
    svg: "TAIGA_CARD_SVG",
    subtitle:
      "A platform-fighter arena under the red moon. After his intro, fight as Taiga (Death Note), Hisoka, Akuma or Kage against the CPU, or battle locally with two players.",
    watch: "Platform fighter · knockback groeit met je schade · finisher bij ≤ 25% HP",
  },
  {
    id: "hollow",
    name: "Hollow",
    map: "Hollow's Last Station",
    mapId: "hollows-last-station",
    mapType: "closed",
    tag: "CLOSED MAP",
    color: "#8a63ff",
    svg: "HOLLOW_CARD_SVG",
    subtitle:
      "Een verlaten treinstation vol anomalieën. Onthoud hoe alles eruitziet, onderzoek de trein en meld wat er niet klopt.",
    watch: "Geen vijanden · observeer, vergelijk en meld anomalieën",
  },
];

/** Selectors of the overlays the open maps mount while they are running. */
const OPEN_OVERLAYS =
  ".choso-overlay, .nk-overlay, .nk-night, .lr-overlay, .jw-overlay, .sb-overlay, .zain-overlay, .hl-overlay, .mg-overlay, .tg-overlay";

const NOOP_EVENTS = {
  score() {},
  end() {},
  warning() {},
  sfx() {},
  power() {},
  gift() {},
  skills() {},
};

let React = null;
let J = null; // jsx runtime: { jsx, jsxs, Fragment }
let Engine = null;
let worlds = [];
let luffyWorld = null;
let registry = [];
let byKey = new Map();

function buildRegistry() {
  registry = [];
  worlds.forEach((w, index) => {
    registry.push({
      key: w.id,
      name: w.name,
      kind: "lane",
      map: w.world,
      mapId: w.id,
      index,
      world: w,
      card: true,
    });
    if (w.id === "chicken" && luffyWorld) {
      registry.push({
        key: "luffy",
        name: luffyWorld.name,
        kind: "lane",
        map: w.world,
        mapId: w.id,
        index,
        world: { ...w, ...luffyWorld, id: "chicken" },
        skin: "luffy",
        card: false,
      });
    }
  });
  for (const o of OPEN_MAPS)
    registry.push({ key: o.id, kind: "open", event: `${o.id}:open`, card: true, ...o, name: o.name });
  byKey = new Map(registry.map((e) => [e.key, e]));
}

/* ------------------------------------------------------------------ storage */

function readRaw() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Last saved selection, validated against the register (map always follows the character). */
function load() {
  const raw = readRaw();
  if (!raw || typeof raw.character !== "string") return null;
  const entry = byKey.get(raw.character);
  // Limited Characters (Lewis, Glitch, Missha, Nova, Necro, Layla) bestaan pas na een Grabbel-win
  if (entry && limitedLocked(entry.key)) return null;
  return entry || null;
}

function save(key) {
  const entry = byKey.get(key);
  if (!entry) return;
  try {
    const prev = readRaw();
    if (prev && prev.character === entry.key && prev.map === entry.mapId) return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        v: 1,
        character: entry.key,
        map: entry.mapId,
        mapName: entry.map,
        kind: entry.kind,
        savedAt: Date.now(),
      }),
    );
  } catch {}
}

/* ------------------------------------------------------------------ helpers */

function get(key) {
  return byKey.get(key) || null;
}

/** Characters in the order of the cards in the grid (used for ‹ › browsing). */
function browseList() {
  return registry.filter((e) => e.card);
}

function initialIndex(fallback) {
  const e = load();
  return e && e.kind === "lane" ? e.index : fallback;
}

function initialOpen() {
  const e = load();
  return e && e.kind === "open" ? e.key : null;
}

function savedIsLuffy() {
  const e = load();
  return !!e && e.key === "luffy";
}

function openMapActive() {
  return !!document.querySelector(OPEN_OVERLAYS);
}

function startOpen(key) {
  const e = byKey.get(key);
  if (!e || e.kind !== "open" || openMapActive() || limitedLocked(key)) return false;
  window.dispatchEvent(new CustomEvent(e.event));
  return true;
}

function scrollToStage() {
  document
    .querySelector(".game-layout")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ------------------------------------------------------------------ components */

function h(type, props, ...children) {
  const kids = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  const p = { ...(props || {}) };
  if (kids.length === 1) p.children = kids[0];
  else if (kids.length > 1) p.children = kids;
  const key = p.key;
  delete p.key;
  return kids.length > 1 ? J.jsxs(type, p, key) : J.jsx(type, p, key);
}

function OpenArt({ entry }) {
  return h("svg", {
    viewBox: "0 0 150 140",
    "aria-hidden": "true",
    dangerouslySetInnerHTML: { __html: window[entry.svg] || "" },
  });
}

/**
 * Live preview of a map. Lane maps run a private, silent instance of the game
 * engine in "ready" mode (exactly the world the player will play); open maps show
 * a capture of the real map.
 */
function MapPreview({ entry, className }) {
  const canvasRef = React.useRef(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
    if (entry.kind !== "lane" || !Engine) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let engine;
    try {
      engine = new Engine(canvas, entry.world, NOOP_EVENTS);
      engine.cmPreview = true;
      engine.frogSkin = "classic";
      engine.chickenChar = entry.skin === "luffy" ? "luffy" : "chicken";
      engine.giftAvailable = false;
    } catch (err) {
      console.warn("[character-maps] preview", err);
      setFailed(true);
      return;
    }
    let raf = 0;
    let last = 0;
    let visible = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = (t) => {
      const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
      last = t;
      if (visible && !document.hidden) {
        try {
          engine.update(reduced ? 0 : dt);
          engine.draw();
        } catch (err) {
          console.warn("[character-maps] preview", err);
          setFailed(true);
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    let io;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver((list) => {
        visible = list.some((x) => x.isIntersecting);
      });
      io.observe(canvas);
    }
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
  }, [entry.key]);

  return h(
    "div",
    {
      className: `cm-map-preview cm-kind-${entry.kind}${className ? " " + className : ""}`,
      style: { "--cm-ground": entry.world?.ground || entry.color || "#ccc" },
    },
    entry.kind === "lane" && !failed
      ? h("canvas", { ref: canvasRef, "aria-label": `Preview van ${entry.map}` })
      : entry.kind === "open"
        ? h("img", {
            src: `./images/map-previews/${entry.key}.webp`,
            alt: `Preview van ${entry.map}`,
            loading: "lazy",
            draggable: false,
          })
        : h("div", { className: "cm-preview-fallback" }, entry.map),
    h(
      "span",
      { className: "cm-preview-badge" },
      h("i", null),
      entry.kind === "lane" ? "LIVE PREVIEW" : "MAP PREVIEW",
    ),
    h("span", { className: "cm-preview-name" }, entry.map),
  );
}

/** Debounces a value so heavy things (engine previews) only start once scrolling settles. */
function useSettled(value, ms) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Horizontal Crossy-Road-style character carousel + map card.
 * props: entry (active/previewed), selectedKey, best, Art (card-art component of the bundle),
 *        onSelect(entry), onBrowse(key), onPlay()
 * The character in the centre is the active one; its map is shown underneath and changes
 * automatically while swiping. Scroll-snap keeps every character exactly centred; on desktop
 * the track can also be dragged with the mouse, scrolled with the wheel/trackpad or stepped
 * with ‹ › / the arrow keys.
 */
function Carousel({ entry, selectedKey, best, Art, onSelect, onBrowse, onPlay }) {
  useCollection(); // herrender als er een Limited Character is gewonnen
  const list = browseList();
  const activeKey = entry.card ? entry.key : "chicken";
  const pos = Math.max(0, list.findIndex((e) => e.key === activeKey));
  const trackRef = React.useRef(null);
  const st = React.useRef({ emitted: activeKey, prog: 0, raf: 0, drag: null, moved: false });
  const browseRef = React.useRef(onBrowse);
  browseRef.current = onBrowse;

  const selectedEntry = get(selectedKey);
  const lim = limitedLocked(entry.key);
  const locked = lim || (entry.kind === "lane" && entry.world.at > best);
  const selected = entry.key === selectedKey;
  const shown = useSettled(entry, 140);
  const switching = shown.key !== entry.key;

  const emit = (key) => {
    if (st.current.emitted === key) return;
    st.current.emitted = key;
    browseRef.current(key);
  };

  /** Update the proximity (--p) of every item and find the one closest to the centre. */
  const measure = (report) => {
    const tr = trackRef.current;
    if (!tr) return;
    const cx = tr.scrollLeft + tr.clientWidth / 2;
    let bestEl = null;
    let bestD = Infinity;
    for (const el of tr.children) {
      const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - cx);
      el.style.setProperty("--p", Math.max(0, 1 - d / (el.offsetWidth * 1.15)).toFixed(3));
      if (d < bestD) {
        bestD = d;
        bestEl = el;
      }
    }
    if (report && bestEl && !st.current.prog) emit(bestEl.dataset.key);
    return bestEl ? bestEl.dataset.key : null;
  };

  const centerOn = (key, smooth) => {
    const tr = trackRef.current;
    const el = tr && [...tr.children].find((c) => c.dataset.key === key);
    if (!el) return;
    const left = el.offsetLeft + el.offsetWidth / 2 - tr.clientWidth / 2;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (smooth && !reduced) {
      const s = st.current;
      s.prog++;
      const mine = s.prog;
      tr.scrollTo({ left, behavior: "smooth" });
      setTimeout(() => {
        if (s.prog === mine) {
          s.prog = 0;
          measure(true);
        }
      }, 520);
    } else {
      st.current.prog = 0;
      tr.scrollTo({ left, behavior: "auto" });
      measure(false);
    }
  };

  React.useLayoutEffect(() => {
    centerOn(st.current.emitted, false);
    const tr = trackRef.current;
    const ro = "ResizeObserver" in window ? new ResizeObserver(() => centerOn(st.current.emitted, false)) : null;
    ro?.observe(tr);
    return () => ro?.disconnect();
  }, []);

  // Selection changed from outside (Nova banner, "Ander character kiezen", restore…)
  React.useEffect(() => {
    if (st.current.emitted !== activeKey) {
      st.current.emitted = activeKey;
      centerOn(activeKey, true);
    }
  }, [activeKey]);

  const onScroll = () => {
    if (st.current.raf) return;
    st.current.raf = requestAnimationFrame(() => {
      st.current.raf = 0;
      measure(true);
    });
  };

  const step = (dir) => {
    const next = list[Math.min(list.length - 1, Math.max(0, pos + dir))];
    if (next && next.key !== activeKey) {
      emit(next.key);
      centerOn(next.key, true);
    }
  };

  const onKeyDown = (e) => {
    const k = e.key;
    if (k === "ArrowLeft" || k === "ArrowRight" || k === "Home" || k === "End") {
      e.preventDefault();
      e.stopPropagation(); // arrow keys hop the lane character elsewhere
      if (k === "Home" || k === "End") {
        const t = list[k === "Home" ? 0 : list.length - 1];
        emit(t.key);
        centerOn(t.key, true);
      } else step(k === "ArrowLeft" ? -1 : 1);
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      e.stopPropagation();
      if (!selected && !locked) onSelect(entry);
      else if (selected) onPlay();
    }
  };

  // Mouse drag (touch uses native scrolling + scroll-snap)
  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const tr = trackRef.current;
    st.current.drag = { x: e.clientX, left: tr.scrollLeft, id: e.pointerId };
    st.current.moved = false;
  };
  const onPointerMove = (e) => {
    const d = st.current.drag;
    if (!d) return;
    const tr = trackRef.current;
    const dx = e.clientX - d.x;
    if (!st.current.moved && Math.abs(dx) > 5) {
      st.current.moved = true;
      st.current.prog = 0;
      tr.classList.add("cm-dragging");
      try {
        tr.setPointerCapture(d.id);
      } catch {}
    }
    if (st.current.moved) tr.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const d = st.current.drag;
    if (!d) return;
    st.current.drag = null;
    const tr = trackRef.current;
    if (st.current.moved) {
      tr.classList.remove("cm-dragging");
      const key = measure(false);
      key && (emit(key), centerOn(key, true));
      setTimeout(() => (st.current.moved = false), 0);
    }
  };

  const art = (e) => (e.kind === "lane" ? h(Art, { world: e.world }) : h(OpenArt, { entry: e }));
  const color = entry.world?.color || entry.color || "#e3e5db";

  return h(
    "section",
    {
      className: `cm-carousel${locked ? " cm-locked" : ""}${selected ? " cm-selected" : ""}`,
      style: { "--cm-color": color },
      "aria-label": "Character en map kiezen",
    },
    h(
      "div",
      { className: "cm-c-head", "aria-live": "polite" },
      h(
        "small",
        null,
        locked ? (lim ? "LIMITED · GRABBEL MACHINE" : "LOCKED") : selected ? "SELECTED" : entry.kind === "open" ? entry.tag : "LANE MAP",
      ),
      h("h3", { key: entry.key }, entry.name),
    ),
    h(
      "div",
      { className: "cm-c-stage" },
      h(
        "button",
        {
          type: "button",
          className: "cm-nav cm-prev",
          "aria-label": "Vorig character",
          disabled: pos === 0,
          onClick: () => step(-1),
        },
        "‹",
      ),
      h(
        "div",
        {
          ref: trackRef,
          className: "cm-track",
          role: "listbox",
          tabIndex: 0,
          "aria-label": "Characters",
          "aria-activedescendant": `cm-item-${activeKey}`,
          onScroll,
          onKeyDown,
          onPointerDown,
          onPointerMove,
          onPointerUp: endDrag,
          onPointerCancel: endDrag,
          onDragStart: (e) => e.preventDefault(),
        },
        list.map((e) => {
          const eLim = limitedLocked(e.key);
          const isLocked = eLim || (e.kind === "lane" && e.world.at > best);
          const isSel = e.key === selectedKey || (selectedKey === "luffy" && e.key === "chicken");
          return h(
            "div",
            {
              key: e.key,
              id: `cm-item-${e.key}`,
              role: "option",
              "aria-selected": e.key === activeKey,
              "aria-disabled": isLocked,
              "data-key": e.key,
              className: `cm-item${isLocked ? " cm-locked" : ""}${isSel ? " cm-chosen" : ""}${e.key === activeKey ? " cm-active" : ""}`,
              style: { "--card-color": e.world?.color || e.color },
              onClick: () => {
                if (st.current.moved) return;
                if (e.key !== activeKey) {
                  emit(e.key);
                  centerOn(e.key, true);
                }
              },
            },
            h(
              "div",
              { className: "cm-item-art" },
              art(e),
              isLocked
                ? h("span", { className: "cm-item-badge" }, eLim ? "LIMITED" : `${e.world.at} m`)
                : isSel
                  ? h("span", { className: "cm-item-badge cm-ok" }, "✓")
                  : null,
            ),
            h("span", { className: "cm-item-name" }, e.name),
          );
        }),
      ),
      h(
        "button",
        {
          type: "button",
          className: "cm-nav cm-next",
          "aria-label": "Volgend character",
          disabled: pos === list.length - 1,
          onClick: () => step(1),
        },
        "›",
      ),
    ),
    h(
      "div",
      { className: "cm-c-foot" },
      h("span", { className: "cm-count" }, `${pos + 1}/${list.length}`),
      h("span", { className: "cm-hint" }, "Swipe of sleep om te bladeren"),
    ),
    h(
      "div",
      { className: "cm-map-card" },
      h(MapPreview, {
        entry: shown,
        key: shown.key,
        className: switching ? "cm-switching" : "",
      }),
      h(
        "div",
        { className: "cm-map-info" },
        h("span", { className: "cm-eyebrow" }, "BIJBEHORENDE MAP"),
        h("h4", { key: entry.key }, entry.map),
        h(
          "span",
          { className: "cm-link" },
          h("i", { "aria-hidden": "true" }, "⇄"),
          " ",
          h("b", null, entry.name),
          " speelt in deze map",
        ),
        h("p", { className: "cm-subtitle" }, entry.kind === "lane" ? entry.world.subtitle : entry.subtitle),
        h(
          "div",
          { className: "cm-watch" },
          h("span", null, "WATCH OUT FOR"),
          h("p", null, entry.kind === "lane" ? entry.world.obstacle : entry.watch),
        ),
        lim &&
          h(
            "div",
            { className: "cm-lock" },
            `${entry.name} is een Limited Character en alleen te winnen in de Grabbel Machine. Haal ${UNLOCK_DISTANCE} m in een Closed Map en open de machine via pauze of game over.`,
          ),
        locked &&
          !lim &&
          h(
            "div",
            { className: "cm-lock" },
            `Haal ${entry.world.at} m in één run om ${entry.name} en ${entry.map} te ontgrendelen.`,
            h(
              "div",
              { className: "card-progress" },
              h("span", { style: { width: `${Math.min(100, (best / entry.world.at) * 100)}%` } }),
            ),
          ),
        h(
          "div",
          { className: "cm-actions" },
          selected
            ? h(
                "button",
                { type: "button", className: "cm-select cm-done", onClick: onPlay },
                h("span", { className: "cm-check", "aria-hidden": "true" }, "✓"),
                "SELECTED · PLAY",
              )
            : h(
                "button",
                {
                  type: "button",
                  className: "cm-select",
                  disabled: locked,
                  onClick: () => onSelect(entry),
                },
                locked ? (lim ? "ALLEEN GRABBEL" : "LOCKED") : "SELECT",
              ),
        ),
        h(
          "p",
          { className: "cm-current" },
          "Gekozen: ",
          h("b", null, selectedEntry ? selectedEntry.name : "–"),
          selectedEntry ? ` · ${selectedEntry.map}` : "",
        ),
      ),
    ),
  );
}

/** Covers the lane board when the selected character plays on an open map. */
function OpenStage({ entry, onStart, onBrowse }) {
  // The lane touch controls (assets/touch-controls.js) don't apply to open maps.
  React.useEffect(() => {
    document.body.classList.add("cm-open-map-selected");
    return () => document.body.classList.remove("cm-open-map-selected");
  }, []);
  return h(
    "div",
    { className: "cm-open-stage", style: { "--card-color": entry.color } },
    h("img", {
      className: "cm-open-bg",
      src: `./images/map-previews/${entry.key}.webp`,
      alt: "",
      draggable: false,
    }),
    h(
      "div",
      { className: "cm-open-card" },
      h("div", { className: "cm-open-art" }, h(OpenArt, { entry })),
      h("span", { className: "stage-tag" }, `${entry.name.toUpperCase()} · ${entry.map.toUpperCase()}`),
      h("p", null, entry.subtitle),
      h(
        "button",
        { type: "button", className: "primary-button", onClick: onStart },
        "Start your adventure",
        h("span", { "aria-hidden": "true" }, " →"),
      ),
      h("p", { className: "cm-open-hint" }, "Press Space to start"),
      h(
        "button",
        { type: "button", className: "cm-open-change", onClick: onBrowse },
        "Ander character kiezen",
      ),
    ),
  );
}

/** Replaces the "Your character" panel content for open-map characters. */
function OpenAside({ entry, onStart }) {
  return h(
    "div",
    { className: "cm-open-aside" },
    h(
      "div",
      { className: "panel-top" },
      h("span", null, "YOUR CHARACTER"),
      h("span", { className: "cm-open-pill" }, entry.tag),
    ),
    h("div", { className: "character-portrait cm-open-portrait" }, h(OpenArt, { entry })),
    h("div", { className: "character-heading" }, h("h2", null, entry.name)),
    h("p", { className: "character-subtitle" }, entry.subtitle),
    h(
      "button",
      { type: "button", className: "world-info cm-open-world", onClick: onStart },
      h(
        "div",
        null,
        h("span", null, "YOUR WORLD"),
        h("strong", null, entry.map),
      ),
      h("span", { "aria-hidden": "true" }, "↗"),
    ),
    h(
      "div",
      { className: "obstacle-info" },
      h("span", null, "WATCH OUT FOR"),
      h("p", null, entry.watch),
    ),
  );
}

export function installCharacterMaps(opts) {
  React = opts.React;
  J = opts.jsx;
  Engine = opts.Engine;
  worlds = opts.worlds || [];
  luffyWorld = opts.luffy || null;
  buildRegistry();
}

export const CM = {
  get,
  load,
  save,
  entries: () => registry.slice(),
  browseList,
  initialIndex,
  initialOpen,
  savedIsLuffy,
  openMapActive,
  startOpen,
  scrollToStage,
  Carousel,
  MapPreview,
  OpenStage,
  OpenAside,
};
