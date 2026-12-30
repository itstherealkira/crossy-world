/*
 * Grabbel Machine
 * ------------------------------------------------------------
 * Eigen scherm met een isometrische blokkenmachine (glas, kleurrijke capsules, hendel, lampjes),
 * een algemene grabbelanimatie (8.1) en een eigen pack-opening + onthulling per Limited Character (8.2).
 *
 *  - Geen kosten of betaalmiddel: de machine is beschikbaar zodra de speler 350 m heeft gehaald
 *    in de Closed Map waarvan het icoon is aangeklikt (zie GrabIcon in collection.js).
 *  - Prijzen: alle zes Limited Characters. Er wordt uit de nog niet gewonnen characters geloot,
 *    zodat een win altijd een nieuw character oplevert.
 *  - Een gewonnen character wordt direct geregistreerd (addOwned) en verschijnt in de Collection.
 */

import {
  LIMITED_KEYS,
  ctx,
  h,
  useCollection,
  displayName,
  ownedList,
  owned,
  addOwned,
  remainingPrizes,
  isoBox,
  isoPoint,
  CharArt,
} from "./collection-core.js";

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ thema per Limited Character */

export const WIN = {
  lewis: {
    pal: ["#3ef0a1", "#2a2550", "#e3e6fb"],
    tag: "CREATORS WORLD WORDT GEBOUWD",
    line: "Blok voor blok in beeld.",
    particles: "cubes",
  },
  glitch: {
    pal: ["#29f0ff", "#ff2bd6", "#1b1834"],
    tag: "SYSTEEMFOUT GEVONDEN",
    line: "Een ontsnapte fout in de machine.",
    particles: "pixels",
  },
  missha: {
    pal: ["#ff7a59", "#5b8def", "#fff7e0"],
    tag: "GETEKEND IN HET SCHETSBOEK",
    line: "Eerst een schets, dan kleur.",
    particles: "ink",
  },
  necro: {
    pal: ["#ffe35a", "#4a8a5a", "#040a06"],
    tag: "NACHTDIENST OVERLEEFD · 6:00",
    line: "De lichten gaan weer aan.",
    particles: "motes",
  },
  layla: {
    pal: ["#7ee8f4", "#0a4b72", "#fff"],
    tag: "PAREL UIT HET MAANLICHT-RIF",
    line: "Opgestegen uit de diepte.",
    particles: "bubbles",
  },
  nova: {
    pal: ["#ffc6dc", "#5a2c7a", "#ffe27a"],
    tag: "VAN SAKURA NAAR DE STERREN",
    line: "Een heldin landt in de skyport.",
    particles: "petals",
  },
};

/* ------------------------------------------------------------------ geluid (WebAudio, geen bestanden) */

let actx = null;
const soundOn = () => {
  try {
    return localStorage.getItem("cw-gm-sound") !== "off";
  } catch {
    return true;
  }
};
function ac() {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    actx.resume?.();
    return actx;
  } catch {
    return null;
  }
}
function tone(f, at, dur, type = "sine", gain = 0.05, to) {
  const a = soundOn() && ac();
  if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function noise(at, dur, gain = 0.04, lp = 3000) {
  const a = soundOn() && ac();
  if (!a) return;
  const t = a.currentTime + at;
  const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource();
  const f = a.createBiquadFilter();
  const g = a.createGain();
  s.buffer = buf;
  f.type = "lowpass";
  f.frequency.value = lp;
  g.gain.value = gain;
  s.connect(f);
  f.connect(g);
  g.connect(a.destination);
  s.start(t);
}
const N = (n) => 440 * 2 ** ((n - 69) / 12);

const SFX = {
  rumble() {
    noise(0, 1.9, 0.05, 500);
    for (let i = 0; i < 9; i++) tone(180 + (i % 3) * 40, 0.2 + i * 0.19, 0.12, "square", 0.018);
  },
  clunk() {
    tone(150, 0, 0.16, "triangle", 0.09, 70);
    noise(0, 0.1, 0.05, 900);
  },
  lewis: {
    pack: () => [0, 4, 7, 12].forEach((s, i) => tone(N(60 + s), i * 0.28, 0.12, "square", 0.03)),
    burst: () => {
      noise(0, 0.25, 0.05, 6000);
      [72, 76, 79, 84, 88].forEach((n, i) => tone(N(n), i * 0.07, 0.16, "square", 0.04));
    },
    show: () => [79, 84, 88, 91].forEach((n, i) => tone(N(n), i * 0.1, 0.4, "triangle", 0.04)),
  },
  glitch: {
    pack: () => {
      for (let i = 0; i < 10; i++) noise(i * 0.2, 0.05, 0.05, 8000);
      tone(900, 0, 1.8, "sawtooth", 0.015, 60);
    },
    burst: () => {
      noise(0, 0.4, 0.08, 9000);
      tone(1400, 0, 0.3, "square", 0.05, 90);
    },
    show: () => [64, 67, 71, 76].forEach((n, i) => tone(N(n), i * 0.09, 0.3, "sawtooth", 0.025)),
  },
  missha: {
    pack: () => {
      for (let i = 0; i < 7; i++) noise(i * 0.26, 0.2, 0.028, 4200);
    },
    burst: () => {
      noise(0, 0.15, 0.05, 1800);
      [76, 79, 83].forEach((n, i) => tone(N(n), 0.04 + i * 0.1, 0.5, "sine", 0.05));
    },
    show: () => [84, 88, 91, 96].forEach((n, i) => tone(N(n), i * 0.12, 0.7, "sine", 0.04)),
  },
  necro: {
    pack: () => {
      tone(55, 0, 2.2, "sawtooth", 0.03);
      [0.5, 0.9, 1.3, 1.5, 1.9].forEach((t) => noise(t, 0.08, 0.05, 700));
    },
    burst: () => {
      tone(70, 0, 0.5, "square", 0.05, 30);
      noise(0, 0.3, 0.06, 500);
    },
    show: () => {
      for (let i = 0; i < 3; i++) tone(N(79), i * 0.5, 1.2, "sine", 0.05);
    },
  },
  layla: {
    pack: () => {
      for (let i = 0; i < 8; i++) tone(500 + (i % 4) * 160, i * 0.24, 0.12, "sine", 0.03, 1100 + (i % 3) * 200);
    },
    burst: () => {
      tone(300, 0, 0.5, "sine", 0.05, 1400);
      noise(0, 0.5, 0.03, 2500);
    },
    show: () => [74, 78, 81, 86].forEach((n, i) => tone(N(n), i * 0.14, 0.9, "sine", 0.04)),
  },
  nova: {
    pack: () => {
      tone(200, 0, 2, "triangle", 0.03, 1600);
      [0.4, 0.9, 1.4].forEach((t) => tone(N(95), t, 0.2, "sine", 0.025));
    },
    burst: () => {
      noise(0, 0.5, 0.05, 7000);
      tone(500, 0, 0.6, "sawtooth", 0.03, 2200);
    },
    show: () => [72, 76, 79, 84, 88, 91].forEach((n, i) => tone(N(n), i * 0.09, 0.8, "triangle", 0.04)),
  },
};

/* ------------------------------------------------------------------ deeltjes */

function startParticles(canvas, kind, pal) {
  const c = canvas.getContext("2d");
  const list = [];
  let raf = 0;
  let last = 0;
  let W = 0;
  let H = 0;
  const size = () => {
    const r = canvas.getBoundingClientRect();
    W = canvas.width = Math.max(300, Math.floor(r.width));
    H = canvas.height = Math.max(300, Math.floor(r.height));
  };
  size();
  const ro = "ResizeObserver" in window ? new ResizeObserver(size) : null;
  ro?.observe(canvas);
  const R = Math.random;
  const spawn = (x, y, burst) => {
    const a = R() * Math.PI * 2;
    const sp = burst ? 120 + R() * 360 : 10 + R() * 40;
    const p = {
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - (burst ? 80 : 0),
      life: 0,
      max: burst ? 0.9 + R() * 0.9 : 3 + R() * 3,
      s: 4 + R() * (kind === "cubes" ? 12 : 8),
      r: R() * 6.28,
      vr: (R() - 0.5) * 6,
      c: pal[Math.floor(R() * pal.length)],
      g: 0,
    };
    if (kind === "bubbles") {
      p.vy = -30 - R() * 60;
      p.vx = (R() - 0.5) * 30;
      p.g = 0;
      p.s = 3 + R() * 12;
    } else if (kind === "petals") {
      p.g = burst ? 60 : 18;
    } else if (kind === "motes") {
      p.g = -4;
    } else if (kind === "ink") {
      p.g = burst ? 380 : 0;
    } else if (kind === "cubes") {
      p.g = burst ? 420 : 14;
    } else p.g = burst ? 200 : 0;
    list.push(p);
  };
  const draw = (p) => {
    const k = p.life / p.max;
    c.globalAlpha = Math.max(0, 1 - k * k);
    c.fillStyle = p.c;
    c.strokeStyle = p.c;
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.r);
    if (kind === "cubes") {
      c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s);
      c.fillStyle = "#ffffff55";
      c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.3);
    } else if (kind === "pixels") {
      c.fillRect(-p.s, -p.s / 3, p.s * 2.2, p.s / 1.6);
    } else if (kind === "ink") {
      c.beginPath();
      c.arc(0, 0, p.s * (1 - k * 0.4), 0, 6.3);
      c.fill();
    } else if (kind === "motes") {
      c.beginPath();
      c.arc(0, 0, p.s * 0.4, 0, 6.3);
      c.fill();
    } else if (kind === "bubbles") {
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(0, 0, p.s, 0, 6.3);
      c.stroke();
      c.globalAlpha *= 0.25;
      c.fill();
    } else {
      // petals + sterren
      if (p.s > 8.5) {
        c.beginPath();
        for (let i = 0; i < 5; i++) {
          c.lineTo(Math.cos((i * 4 * Math.PI) / 5) * p.s * 0.9, Math.sin((i * 4 * Math.PI) / 5) * p.s * 0.9);
        }
        c.closePath();
        c.fillStyle = "#ffe27a";
        c.fill();
      } else {
        c.beginPath();
        c.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, 6.3);
        c.fill();
      }
    }
    c.restore();
  };
  const frame = (t) => {
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    c.clearRect(0, 0, W, H);
    if (kind === "motes" || kind === "petals" || kind === "bubbles") {
      if (list.length < 70 && R() < 0.5) spawn(R() * W, kind === "petals" ? -10 : kind === "bubbles" ? H + 10 : R() * H, false);
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life += dt;
      if (p.life >= p.max) {
        list.splice(i, 1);
        continue;
      }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.vr * dt;
      draw(p);
    }
    c.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return {
    burst(n = 90) {
      for (let i = 0; i < n; i++) spawn(W / 2, H * 0.46, true);
    },
    stop() {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    },
  };
}

/* ------------------------------------------------------------------ machine-tekening */

const CAPS = ["#3ef0a1", "#29f0ff", "#ff7a59", "#ffe35a", "#7ee8f4", "#ffc6dc"];
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
};
const tint = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.round(v + (255 - v) * f);
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
};
const P = (x, y, z) => isoPoint(x, y, z);

function machineSvg() {
  // positie [x, y, z], kleurindex
  const caps = [
    [8, 8, 76, 0], [30, 8, 76, 1], [8, 30, 76, 2], [30, 30, 76, 3],
    [18, 18, 96, 4], [34, 22, 96, 5], [10, 34, 96, 1], [26, 8, 96, 0],
    [22, 26, 116, 2], [8, 12, 116, 3],
  ]
    .sort((a, b) => a[0] + a[1] + a[2] * 0.02 - (b[0] + b[1] + b[2] * 0.02))
    .map(([x, y, z, ci], i) => {
      const c = CAPS[ci];
      const dx = ((i * 37) % 17) - 8;
      const dy = ((i * 53) % 13) - 6;
      return (
        `<g class="gm-cap" style="--dx:${dx}px;--dy:${dy}px;--r:${((i * 29) % 40) - 20}deg;--d:${(i * 0.07).toFixed(2)}s">` +
        isoBox(x, y, z, 20, 20, 10, shade(c, 0.78), shade(c, 0.62), shade(c, 0.5)) +
        isoBox(x, y, z + 10, 20, 20, 10, tint(c, 0.25), c, shade(c, 0.82)) +
        `</g>`
      );
    })
    .join("");

  const bulbs = [[2, 2, 158], [72, 2, 158], [2, 72, 158], [72, 72, 158], [37, 74, 158], [74, 37, 158]]
    .map(([x, y, z], i) => {
      const [px, py] = P(x, y, z).split(",");
      return `<circle class="gm-bulb" style="--i:${i}" cx="${px}" cy="${py}" r="3.4" fill="#fff6a8"/>`;
    })
    .join("");

  const [lx, ly] = P(68, 30, 40).split(",");
  const [dx0, dy0] = P(24, 68, 20).split(",");
  const door = (z0, z1, x0, x1, fill) => `<polygon points="${P(x0, 68.2, z0)} ${P(x1, 68.2, z0)} ${P(x1, 68.2, z1)} ${P(x0, 68.2, z1)}" fill="${fill}"/>`;

  return (
    `<svg class="gm-svg" viewBox="-112 -210 224 330" aria-hidden="true">` +
    `<g class="gm-machine">` +
    // plateau en body
    isoBox(-8, -8, 0, 86, 86, 6, "#ffd86b", "#e0b246", "#b98b2c") +
    isoBox(8, 8, 6, 60, 60, 64, "#7a4bd0", "#5a34a8", "#44267f") +
    // gele sierranden
    isoBox(6, 6, 70, 64, 64, 4, "#ffe56b", "#e8c93f", "#b9a02e") +
    // capsules in de glaskoepel
    `<g class="gm-caps">${caps}</g>` +
    // glas (halfdoorzichtig, ná de capsules)
    `<g class="gm-glass" stroke="#ffffffcc" stroke-width="1.2" stroke-linejoin="round">` +
    isoBox(6, 6, 74, 64, 64, 72, "#d6f2ff40", "#8fd4ff38", "#5fb4f055") +
    `</g>` +
    // lamp-rand en deksel
    isoBox(2, 2, 146, 72, 72, 8, "#ff7ac2", "#d9549f", "#a93a7c") +
    `<g class="gm-bulbs">${bulbs}</g>` +
    // deurtje (chute) op de linkerzijde
    door(6, 36, 14, 40, "#2a1a4a") +
    `<g class="gm-door">${door(6, 36, 14, 40, "#a982ff")}</g>` +
    // knop-paneel op de rechterzijde
    `<polygon points="${P(68.2, 16, 26)} ${P(68.2, 44, 26)} ${P(68.2, 44, 54)} ${P(68.2, 16, 54)}" fill="#ffe56b"/>` +
    `<polygon points="${P(68.3, 19, 29)} ${P(68.3, 41, 29)} ${P(68.3, 41, 51)} ${P(68.3, 19, 51)}" fill="#2a1a4a"/>` +
    // hendel
    `<g transform="translate(${lx} ${ly})"><g class="gm-lever"><rect x="-2" y="-34" width="4" height="34" fill="#ffe56b"/><rect x="-6" y="-42" width="12" height="12" fill="#ff4d6d"/><rect x="-6" y="-42" width="12" height="4" fill="#ff9aae"/></g></g>` +
    `</g>` +
    // gevallen capsule (animatie)
    `<g transform="translate(${dx0} ${dy0})"><g class="gm-drop">` +
    isoBox(-8, -8, 0, 16, 16, 8, shade("#ffe35a", 0.8), shade("#ffe35a", 0.62), shade("#ffe35a", 0.5)) +
    isoBox(-8, -8, 8, 16, 16, 8, tint("#ffe35a", 0.3), "#ffe35a", shade("#ffe35a", 0.82)) +
    `</g></g>` +
    `</svg>`
  );
}

/* ------------------------------------------------------------------ pack-opening + onthulling */

function Pack({ k }) {
  // per character een eigen capsule en eigen bouwstenen
  const { React } = ctx;
  if (k === "lewis")
    return h(
      "div",
      { className: "gm-pack gm-p-lewis" },
      [0, 1, 2, 3, 4, 5].map((i) => h("i", { key: i, className: "gm-l-cube", style: { "--i": i } })),
      h("div", { className: "gm-half gm-top" }),
      h("div", { className: "gm-half gm-bot" }),
      h("svg", { className: "gm-l-cursor", viewBox: "0 0 24 24", "aria-hidden": "true" }, h("path", { d: "M3 2l0 17 5-4 4 8 3-1-4-8 7 0z", fill: "#fff", stroke: "#2a2550", strokeWidth: 2 })),
    );
  if (k === "glitch")
    return h(
      "div",
      { className: "gm-pack gm-p-glitch" },
      h("div", { className: "gm-half gm-top" }),
      h("div", { className: "gm-half gm-bot" }),
      h("div", { className: "gm-g-scan" }),
      [0, 1, 2, 3].map((i) => h("i", { key: i, className: "gm-g-bar", style: { "--i": i } })),
      h("span", { className: "gm-g-text" }, "ERROR_404 · GLITCH.EXE"),
    );
  if (k === "missha")
    return h(
      "div",
      { className: "gm-pack gm-p-missha" },
      h("svg", { className: "gm-m-sketch", viewBox: "0 0 200 160", "aria-hidden": "true" },
        h("path", { d: "M20 40 Q100 4 180 40 L186 120 Q100 156 14 120 Z", pathLength: 1, className: "gm-m-line" }),
        h("path", { d: "M22 82 Q100 66 184 82", pathLength: 1, className: "gm-m-line gm-m-line2" }),
      ),
      h("div", { className: "gm-half gm-top" }),
      h("div", { className: "gm-half gm-bot" }),
      h("svg", { className: "gm-m-pencil", viewBox: "0 0 40 120", "aria-hidden": "true" },
        h("rect", { x: 12, y: 0, width: 16, height: 80, fill: "#ffcf5a" }),
        h("rect", { x: 12, y: 0, width: 16, height: 12, fill: "#ff7a59" }),
        h("polygon", { points: "12,80 28,80 20,110", fill: "#f2c6a0" }),
        h("polygon", { points: "17,100 23,100 20,110", fill: "#2f3d78" }),
      ),
    );
  if (k === "necro")
    return h(
      "div",
      { className: "gm-pack gm-p-necro" },
      h("div", { className: "gm-half gm-top" }, h("i", { className: "gm-n-eye" }), h("i", { className: "gm-n-eye" })),
      h("div", { className: "gm-half gm-bot" }),
    );
  if (k === "layla")
    return h(
      "div",
      { className: "gm-pack gm-p-layla" },
      h("div", { className: "gm-y-pearl" }),
      h("div", { className: "gm-half gm-top" }),
      h("div", { className: "gm-half gm-bot" }),
    );
  return h(
    "div",
    { className: "gm-pack gm-p-nova" },
    h("div", { className: "gm-v-ring" }),
    h("div", { className: "gm-v-ring gm-v-ring2" }),
    h("div", { className: "gm-half gm-top" }),
    h("div", { className: "gm-half gm-bot" }),
    h("div", { className: "gm-v-band" }),
  );
}

function Reveal({ k, worldName, onAgain, onClose, onCollection, canAgain }) {
  const { React } = ctx;
  const Card = ctx.Card;
  const th = WIN[k];
  const [step, setStep] = React.useState("pack"); // pack → burst → show
  const canvas = React.useRef(null);
  const fx = React.useRef(null);
  const quick = reduced();

  React.useEffect(() => {
    const t = [];
    SFX[k].pack();
    fx.current = canvas.current ? startParticles(canvas.current, th.particles, th.pal.concat(["#ffffff"])) : null;
    const packMs = quick ? 700 : 2600;
    const burstMs = quick ? 250 : 800;
    t.push(
      setTimeout(() => {
        setStep("burst");
        SFX[k].burst();
        if (!quick) fx.current?.burst(110);
      }, packMs),
    );
    t.push(
      setTimeout(() => {
        setStep("show");
        SFX[k].show();
        if (!quick) fx.current?.burst(60);
      }, packMs + burstMs),
    );
    return () => {
      t.forEach(clearTimeout);
      fx.current?.stop();
    };
  }, [k]);

  const skip = () => {
    if (step !== "show") setStep("show");
  };

  return h(
    "div",
    { className: `gm-rv gm-rv-${k} gm-s-${step}`, onClick: skip, role: "dialog", "aria-label": `${displayName(k)} gewonnen` },
    h("div", { className: "gm-rv-bg" }),
    h("div", { className: "gm-rv-fx1" }),
    h("div", { className: "gm-rv-fx2" }),
    h("canvas", { ref: canvas, className: "gm-rv-canvas", "aria-hidden": "true" }),
    step !== "show" && h("div", { className: "gm-rv-stage" }, h(Pack, { k })),
    step === "burst" && h("div", { className: "gm-flash" }),
    k === "lewis" && step !== "pack" && h("div", { className: "gm-l-wipe", "aria-hidden": "true" }, [...Array(48)].map((_, i) => h("i", { key: i, style: { "--d": `${((i % 8) + Math.floor(i / 8)) * 55}ms` } }))),
    k === "necro" && h("div", { className: "gm-n-dark", "aria-hidden": "true" }),
    k === "necro" && step !== "pack" && h("div", { className: "gm-n-beam", "aria-hidden": "true" }),
    k === "nova" && step !== "pack" && h("div", { className: "gm-v-burst", "aria-hidden": "true" }),
    k === "nova" && step === "pack" && h("div", { className: "gm-v-ship", "aria-hidden": "true" }),
    k === "missha" && step !== "pack" && h("div", { className: "gm-m-splats", "aria-hidden": "true" }, [0, 1, 2, 3, 4].map((i) => h("i", { key: i, style: { "--i": i } }))),
    k === "layla" && step !== "pack" && h("div", { className: "gm-y-rings", "aria-hidden": "true" }, h("i", null), h("i", null), h("i", null)),
    step === "show" &&
      h(
        "div",
        { className: "gm-show", onClick: (e) => e.stopPropagation() },
        h("span", { className: "gm-show-tag" }, th.tag),
        h("div", { className: `gm-hero gm-hero-${k}` }, h(CharArt, { k, className: "gm-hero-art" })),
        h("h2", { className: "gm-show-name" }, displayName(k)),
        h("p", { className: "gm-show-line" }, `NIEUW LIMITED CHARACTER · ${th.line}`),
        h("div", { className: "gm-show-card" }, h(Card, { k, got: true, best: 0, big: true, onClick: () => {} })),
        h(
          "div",
          { className: "gm-show-actions" },
          h("button", { type: "button", className: "gm-btn gm-btn-main", onClick: onCollection }, "Bekijk in Collection"),
          canAgain && h("button", { type: "button", className: "gm-btn", onClick: onAgain }, "Nog een keer"),
          h("button", { type: "button", className: "gm-btn gm-btn-quiet", onClick: onClose }, "Sluiten"),
        ),
      ),
    step !== "show" && h("button", { type: "button", className: "gm-skip", onClick: skip }, "Overslaan ▸"),
  );
}

/* ------------------------------------------------------------------ de machine zelf */

export function GrabbelMachine({ world, onClose }) {
  const { React } = ctx;
  useCollection();
  const [phase, setPhase] = React.useState("idle"); // idle → run → drop → reveal
  const [prize, setPrize] = React.useState(null);
  const [snd, setSnd] = React.useState(soundOn());
  const timers = React.useRef([]);
  const svg = React.useMemo(machineSvg, []);
  const left = remainingPrizes();
  // tijdens het grabbelen mag de strip de winnaar nog niet verklappen
  const hide = (key) => key === prize && (phase === "run" || phase === "drop");
  const shownOwned = (key) => owned(key) && !hide(key);
  const shownCount = ownedList().filter((key) => !hide(key)).length;

  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const grab = () => {
    if (phase !== "idle") return;
    const pool = remainingPrizes();
    if (!pool.length) return;
    // eerlijke loting uit de nog niet gewonnen characters
    const buf = new Uint32Array(1);
    (window.crypto || { getRandomValues: (b) => ((b[0] = Math.random() * 4294967295), b) }).getRandomValues(buf);
    const pick = pool[buf[0] % pool.length];
    setPrize(pick);
    addOwned(pick); // meteen geregistreerd: nooit kwijt, ook niet bij sluiten tijdens de animatie
    setPhase("run");
    SFX.rumble();
    const q = reduced();
    later(() => {
      setPhase("drop");
      SFX.clunk();
    }, q ? 300 : 2300);
    later(() => setPhase("reveal"), q ? 700 : 3700);
  };

  const again = () => {
    setPrize(null);
    setPhase("idle");
  };

  React.useEffect(() => {
    const onKey = (e) => {
      e.stopPropagation(); // het spel eronder krijgt geen toetsen
      if (e.key === "Escape" && (phase === "idle" || phase === "reveal")) onClose();
      else if ((e.key === " " || e.key === "Enter") && phase === "idle") {
        e.preventDefault();
        grab();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [phase]);

  const toCollection = () => {
    onClose();
    setTimeout(() => document.getElementById("collection")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  };

  return h(
    "div",
    { className: `gm-overlay gm-ph-${phase}`, role: "dialog", "aria-modal": "true", "aria-label": "Grabbel Machine" },
    h("div", { className: "gm-bg" }),
    h("div", { className: "gm-rays", "aria-hidden": "true" }),
    h(
      "header",
      { className: "gm-top-bar" },
      h("button", { type: "button", className: "gm-back", onClick: onClose, disabled: phase === "run" || phase === "drop", "aria-label": "Terug" }, h("span", null, "◀")),
      h("div", { className: "gm-title" }, h("small", null, world?.world || "Closed Map"), h("strong", null, "GRABBEL MACHINE")),
      h(
        "button",
        {
          type: "button",
          className: "gm-snd",
          "aria-label": snd ? "Geluid uit" : "Geluid aan",
          onClick: () => {
            const next = !snd;
            try {
              localStorage.setItem("cw-gm-sound", next ? "on" : "off");
            } catch {}
            setSnd(next);
          },
        },
        snd ? "♪" : "×",
      ),
    ),
    h(
      "div",
      { className: `gm-machine-wrap${phase === "run" ? " gm-run" : ""}${phase === "drop" ? " gm-dropping" : ""}`, dangerouslySetInnerHTML: { __html: svg } },
    ),
    h(
      "div",
      { className: "gm-prizes", "aria-label": "Prijzen in de machine" },
      h("small", null, `IN DE MACHINE · ${shownCount}/${LIMITED_KEYS.length} GEWONNEN`),
      h(
        "div",
        null,
        LIMITED_KEYS.map((key) =>
          h(
            "span",
            { key, className: `gm-prize${shownOwned(key) ? " gm-prize-got" : ""}`, title: shownOwned(key) ? displayName(key) : "Nog niet gewonnen" },
            h(CharArt, { k: key }),
            shownOwned(key) && h("i", null, "✓"),
          ),
        ),
      ),
    ),
    h(
      "button",
      { type: "button", className: "gm-grab", onClick: grab, disabled: phase !== "idle" || !left.length },
      !left.length ? "ALLES VERZAMELD ★" : phase === "idle" ? "GRABBEL!" : "…",
    ),
    !left.length && phase === "idle" && h("p", { className: "gm-note" }, "Je hebt alle zes Limited Characters gewonnen."),
    phase === "reveal" &&
      prize &&
      h(Reveal, { key: prize, k: prize, worldName: world?.world, onAgain: again, onClose: () => { again(); }, onCollection: toCollection, canAgain: remainingPrizes().length > 0 }),
  );
}
