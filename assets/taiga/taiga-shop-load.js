// Gekochte loading screens (shop → More items). Alleen beeld: het gevecht wordt pas gemaakt als de balk vol is.
const ART = './assets/taiga/shop/';
export const LOAD_SCREENS = {
  menace: { src: ART + 'load-menace.png', fill: ['#7d2ae8', '#c465ff'], stripe: 'rgba(255,190,255,.35)' },
  blossom: { src: ART + 'load-blossom.png', fill: ['#d65fc0', '#ffc2ee'], stripe: 'rgba(120,30,140,.45)' },
};
const BAR = [130, 292, 510, 310];                         // binnenkant van de balk in het beeld van 640x360
export const MIN_TIME = 2.4;                              // zo lang is het scherm minstens te zien
const HOLD = 0.35;                                        // volle balk blijft even staan

/** Wat dit gevecht echt nodig heeft aan beeld. */
export function fightImages(chars, looks) {
  const out = ['./assets/taiga/snow-burst.png'];
  if (chars.includes('vaa')) for (const n of ['vaa-frames', 'vaafx-swing', 'vaafx-hit', 'vaafx-lance', 'vaafx-wave']) out.push(`./assets/taiga/${n}.png`);
  if (chars.includes('abi')) out.push('./assets/taiga/abi-frames.png');
  for (const l of looks) if (l) {
    const v = (n) => out.push(`./assets/taiga/shopvfx/${n}.png`);
    if (l.jfx === 'menace') ['menace-swing', 'menace-text', 'menace-hit'].forEach(v); else if (l.jfx) ['j-swing', 'j-hit'].forEach(v);
    if (l.kfx) ['k-swing', 'k-text', 'k-hit', 'k-hit-text'].forEach(v);
    if (l.aura === 'gogo') v('aura');
  }
  return [...new Set(out)];
}
const image = (src) => new Promise((res) => {
  const i = new Image();
  i.onload = () => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}).then(() => res(i));
  i.onerror = () => res(null); i.src = src;
});

export class FightLoad {
  constructor(canvas, key, files) {
    this.cv = canvas; this.s = LOAD_SCREENS[key]; this.t = 0; this.p = 0; this.full = 0; this.art = null;
    this.total = files.length + 1; this.done = 0;
    image(this.s.src).then((i) => { this.art = i; this.done++; });
    for (const f of files) image(f).then(() => this.done++);
    canvas.width = 640; canvas.height = 360; this.draw();
  }
  /** @returns {boolean} true zodra de balk vol is (en even heeft gestaan) */
  step(dt) {
    // de tijd telt pas als het plaatje er is, zodat de speler het ook echt ziet
    if (this.art || this.done >= this.total) this.t += dt;
    const goal = Math.min(this.done / this.total, this.t / MIN_TIME);
    this.p = Math.min(goal, this.p + dt * 0.9);
    if (this.p >= 0.999) { this.p = 1; this.full += dt; }
    this.draw(); return this.full >= HOLD;
  }
  draw() {
    const g = this.cv.getContext('2d'), [x0, y0, x1, y1] = BAR, w = Math.floor((x1 - x0 + 1) * this.p / 2) * 2, h = y1 - y0 + 1;
    g.imageSmoothingEnabled = false; g.fillStyle = '#14061f'; g.fillRect(0, 0, 640, 360);
    if (this.art) g.drawImage(this.art, 0, 0);
    if (w > 0) {
      g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
      g.fillStyle = this.s.fill[0]; g.fillRect(x0, y0, w, h); g.fillStyle = this.s.fill[1]; g.fillRect(x0, y0 + 3, w, h - 9);
      g.fillStyle = this.s.stripe;
      for (let x = x0 - 20 + ((this.t * 24) % 14); x < x0 + w + 20; x += 14) { g.beginPath(); g.moveTo(x, y1 + 1); g.lineTo(x + 6, y1 + 1); g.lineTo(x + 18, y0); g.lineTo(x + 12, y0); g.fill(); }
      g.fillStyle = '#ffffff'; g.fillRect(x0 + w - 3, y0, 3, h); g.restore();
    }
    g.font = '700 13px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; const pct = Math.round(this.p * 100) + '%';
    g.fillStyle = '#10031a'; g.fillText(pct, 321, (y0 + y1) / 2 + 2); g.fillStyle = '#fff'; g.fillText(pct, 320, (y0 + y1) / 2 + 1);
  }
}
