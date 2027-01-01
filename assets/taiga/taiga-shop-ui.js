// Taiga · kerstshop — scherm, kaarten, veegbare rij, zoeken, aankoop-VFX en geluid.
import { ITEMS, byId, RARITY, ShopStore, dayKey, msToMidnight, TINTS } from './taiga-shop-data.js';
import { CHARACTERS } from './taiga-fighter-config.js';
import { drawFighter } from './taiga-fighter-render.js';
import { SHEETS } from './taiga-shop-vfx.js';
import { tintGradient } from './taiga-shop-fx.js';
import { PETS } from './taiga-pets.js';
import { LOAD_IMG } from './taiga-loadscreen.js';

const IMG = './assets/taiga/shop/';
/* Elk vak = uitsnede van shop.webp [x0,y0,x1,y1]; breed: op zijn eigen plek, staand (telefoon): opnieuw geplaatst. */
const RECT = {
  title: [72, 10, 612, 155], search: [620, 40, 1055, 142], coins: [1190, 50, 1436, 142], close: [1478, 38, 1582, 142],
  tab0: [125, 163, 334, 232], tab1: [357, 163, 601, 230], tab2: [623, 163, 819, 230], tab3: [841, 163, 1038, 230], tab4: [1060, 163, 1277, 230], tab5: [1297, 163, 1549, 230],
  deals: [104, 255, 932, 484], skins: [944, 262, 1568, 484], gifts: [104, 492, 612, 762], more: [620, 492, 1568, 762], info: [112, 783, 1162, 898], action: [1205, 785, 1566, 898],
};
const WIDE = { w: 1672, h: 941, view: [103, 244, 1466, 524] };
const TALL = {
  w: 880, h: 1870, view: [20, 540, 840, 1090],
  pos: {
    title: [20, 20, 1.15], close: [752, 40, 1.05], search: [20, 200, 1.22], coins: [570, 204, 1.18],
    tab0: [14, 345, 1.3], tab1: [300, 345, 1.14], tab2: [590, 345, 1.4], tab3: [14, 445, 1.39], tab4: [300, 445, 1.28], tab5: [590, 445, 1.1],
    deals: [20, 545, 1.015], skins: [20, 800, 1.346], gifts: [186, 1108, 1], more: [20, 1388, 0.886], info: [20, 1650, 0.8], action: [260, 1754, 1],
  },
};
const TABS = ['all', 'deals', 'skins', 'gifts', 'upgrades', 'cosmetics'];
const TAB_NAMES = ['All', 'Special deals', 'Skins', 'Gifts', 'Upgrades', 'Cosmetics'];
const VIEW_TITLE = { deals: 'DAILY DEALS', skins: 'SKINS', gifts: 'GIFTS', upgrades: 'UPGRADES', cosmetics: 'COSMETICS', more: 'MORE ITEMS', search: 'SEARCH RESULTS' };
const FEATURED_MORE = ['weapon-scythe', 'pet-pando', 'jfx-fire', 'kfx-gogo', 'aura-gogo', 'spark-snow', 'spark-candy', 'aura-snowfall', 'up-calendar', 'up-hunter', 'trail-snow', 'spark-star', 'aura-lights', 'up-magnet2', 'load-deathnote', 'jfx-menace', 'load-menace', 'load-blossom'];

/* ---------------- itemtekeningen (eigen pixel-art) ---------------- */
const artCache = new Map();
const load = (src) => { const i = new Image(); i.src = src; return i; };
const SKIN_ART = { 'xmas-sally': load(IMG + 'xmas-sally.png'), 'xmas-lia': load(IMG + 'xmas-lia.png'), 'xmas-mischa': load(IMG + 'xmas-mischa.png') };
const ABI_SHEET = load('./assets/taiga/abi-frames.png');
const FIGHTER_ART = { emco: [load('./assets/taiga/el-emco_full.png'), 58, 150], lala: [load('./assets/taiga/el-lala_full.png'), 68, 150], abi: [ABI_SHEET, 210, 180], paula: [load('./assets/taiga/paula-frames.png'), 112, 156], aya: [load('./assets/taiga/aya-frames.png'), 300, 240], eidaya: [load('./assets/taiga/eidaya-frames.png'), 300, 240] };
const GIFT_KEYS = ['small', 'mystery', 'sack'];
const GIFT_SHEETS = Object.fromEntries(GIFT_KEYS.map((k) => [k, load(IMG + `gift-open-${k}.png`)]));
const GIFT_ART = Object.fromEntries(GIFT_KEYS.map((k) => [k, load(IMG + `gift-${k}.png`)]));
const LOAD_ART = { menace: load(IMG + 'load-menace.png'), blossom: load(IMG + 'load-blossom.png') };
const SNOW_SHEET = load('./assets/taiga/snow-burst.png');
const ready = (i) => i.complete && i.naturalWidth > 0;
const pending = () => { const c = document.createElement('canvas'); c.width = c.height = 1; c.dataset.pending = '1'; return c; };
/* Kleur van het cadeau per soort: klein = rood (zoals getekend), mystery = paars, sack = goud. */
const GIFT_HUE = { small: 'none', mystery: 'hue-rotate(-80deg)', sack: 'hue-rotate(38deg) saturate(1.25) brightness(1.08)' };
const RAY = { common: '#ffffff', rare: '#6dff7a', epic: '#d69bff', legendary: '#ffd24a' };
function trim(cv) {
  const g = cv.getContext('2d'), { width: w, height: h } = cv, d = g.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 30) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;                                  // sprite nog niet geladen
  const out = document.createElement('canvas'); out.width = x1 - x0 + 5; out.height = y1 - y0 + 5; out.getContext('2d').drawImage(cv, x0 - 2, y0 - 2, out.width, out.height, 0, 0, out.width, out.height); return out;
}
function icon(g, it) {
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const star = (x, y, s, c) => { R(x - s, y, s * 2 + 1, 1, c); R(x, y - s, 1, s * 2 + 1, c); R(x - 1, y - 1, 3, 3, c); };
  const flake = (x, y, c) => { R(x - 3, y, 7, 1, c); R(x, y - 3, 1, 7, c); for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) R(x + a, y + b, 1, 1, c); };
  const candy = (x, y) => { R(x, y, 4, 2, '#ff3b4e'); R(x + 4, y, 3, 2, '#fff'); R(x + 1, y - 1, 2, 1, '#ff8a97'); };
  if (it.kind === 'upgrade') {
    if (it.key.startsWith('magnet')) { const c = it.key === 'magnet2' ? '#9b5cff' : '#e23b4a'; R(7, 8, 6, 14, c); R(19, 8, 6, 14, c); R(9, 20, 14, 6, c); R(11, 24, 10, 3, c); R(7, 5, 6, 4, '#dfe6f5'); R(19, 5, 6, 4, '#dfe6f5'); R(15, 7, 3, 3, '#ffd24a'); R(14, 13, 4, 4, '#ffd24a'); if (it.key === 'magnet2') star(27, 26, 3, '#ffe27a'); }
    else if (it.key === 'calendar') { R(5, 7, 22, 21, '#f6f2ea'); R(5, 7, 22, 6, '#c4101e'); R(9, 4, 3, 6, '#9aa0b8'); R(20, 4, 3, 6, '#9aa0b8'); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) R(7 + j * 5, 15 + i * 4, 3, 2, (i + j) % 3 ? '#1f8a5b' : '#c4101e'); }
    else { R(8, 6, 16, 6, '#e23b4a'); R(6, 9, 20, 16, '#e23b4a'); R(10, 24, 12, 4, '#e23b4a'); R(14, 8, 4, 3, '#2a0a10'); for (let i = 0; i < 9; i++) R(20 - i, 14 + i, 2, 2, '#fff'); R(11, 14, 3, 3, '#fff'); R(19, 20, 3, 3, '#fff'); }
  } else if (it.kind === 'trail') {
    const pts = [[25, 9], [19, 15], [13, 19], [8, 24], [4, 27]];
    pts.forEach(([x, y], i) => { if (it.key === 'snow') { i < 3 ? flake(x, y, i ? '#cfe8ff' : '#fff') : R(x, y, 2, 2, '#9ecbff'); } else if (it.key === 'star') { star(x, y, Math.max(1, 4 - i), i % 2 ? '#fff6c2' : '#ffd24a'); } else candy(x - 3, y); });
  } else if (it.kind === 'spark') {
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = it.key === 'snow' ? '#cfe8ff' : it.key === 'star' ? '#ffd24a' : i % 2 ? '#fff' : '#ff3b4e'; for (let d = 6; d < (i % 2 ? 11 : 14); d += 2) R(Math.round(16 + Math.cos(a) * d), Math.round(16 + Math.sin(a) * d), 2, 2, c); }
    star(16, 16, 4, it.key === 'star' ? '#fff6c2' : '#ff8a97');
  } else if (it.kind === 'aura') {
    if (it.key === 'snowfall') { R(8, 6, 16, 6, '#e8f0ff'); R(5, 9, 22, 5, '#e8f0ff'); R(11, 4, 8, 3, '#fff'); R(5, 13, 22, 2, '#a9bde8'); flake(9, 21, '#fff'); flake(20, 25, '#cfe8ff'); R(16, 18, 2, 2, '#fff'); R(25, 19, 2, 2, '#fff'); }
    else { const cols = ['#ff3b4e', '#3fe58a', '#ffd24a', '#56b8ff']; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = Math.round(15 + Math.cos(a) * 12), y = Math.round(15 + Math.sin(a) * 9); R(x, y, 3, 3, cols[i % 4]); R(x + 1, y - 1, 1, 1, '#fff'); } star(16, 16, 4, '#fff6c2'); }
  }
}
const VFX_ART = { 'jfx-fire': ['j-hit', 2, 7], 'kfx-gogo': ['k-swing', 4, 8], 'aura-gogo': ['aura', 0, 8] };
const SCY_ICON = load('./assets/taiga/shopvfx/scy-weapon.png');
export function itemArt(it) {
  if (it.kind === 'weapon') {
    if (!ready(SCY_ICON)) return pending();
    if (!artCache.has(it.id)) { const c = document.createElement('canvas'); c.width = SCY_ICON.naturalWidth; c.height = SCY_ICON.naturalHeight; c.getContext('2d').drawImage(SCY_ICON, 0, 0); artCache.set(it.id, trim(c) || c); }
    const a = artCache.get(it.id), o = document.createElement('canvas'); o.width = a.width; o.height = a.height; o.getContext('2d').drawImage(a, 0, 0); return o;
  }
  // cadeaus en loading screens: eigen plaatjes, niet bijsnijden (de cadeaus verschillen bewust in grootte)
  if (it.kind === 'gift' || it.kind === 'load' || it.id === 'jfx-menace') {
    const srcs = it.kind === 'gift' ? [GIFT_ART[it.key]] : it.kind === 'load' ? [LOAD_ART[it.key]] : [SHEETS['menace-swing'].img, SHEETS['menace-text'].img];
    if (!srcs.every((i) => i && ready(i))) return pending();
    const c = document.createElement('canvas');
    if (it.id === 'jfx-menace') { const w = srcs[0].naturalWidth / 8; c.width = w; c.height = srcs[0].naturalHeight; for (const i of srcs) c.getContext('2d').drawImage(i, 3 * w, 0, w, c.height, 0, 0, w, c.height); return trim(c) || c; }
    c.width = srcs[0].naturalWidth; c.height = srcs[0].naturalHeight; c.getContext('2d').drawImage(srcs[0], 0, 0); return c;
  }
  const v = VFX_ART[it.id];
  if (v && !artCache.has(it.id)) {
    const src = SHEETS[v[0]].img, none = document.createElement('canvas'); none.width = none.height = 1; none.dataset.pending = '1';
    if (!src || !src.complete || !src.naturalWidth) return none;
    const cv = document.createElement('canvas'), fw = src.naturalWidth / v[2]; cv.width = fw; cv.height = src.naturalHeight;
    cv.getContext('2d').drawImage(src, v[1] * fw, 0, fw, cv.height, 0, 0, fw, cv.height); artCache.set(it.id, trim(cv) || cv);
  }
  let art = artCache.get(it.id);
  if (!art && (it.kind === 'fighter' || it.art === 'eid-aya')) {
    const [sheet, fw, fh] = FIGHTER_ART[it.art === 'eid-aya' ? 'eidaya' : it.fighter];
    if (!ready(sheet)) return pending();
    const c = document.createElement('canvas'); c.width = fw; c.height = fh; c.getContext('2d').drawImage(sheet, 0, 0, fw, fh, 0, 0, fw, fh); art = trim(c); artCache.set(it.id, art);
  }
  if (!art && it.kind === 'pet') {
    const p = PETS[it.key]; if (!ready(p.img)) return pending();
    const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d').drawImage(p.img, 0, 0, p.w, p.h, 0, 0, p.w, p.h); art = trim(c); artCache.set(it.id, art);
  }
  if (!art && it.kind === 'loadscreen') {
    if (!ready(LOAD_IMG)) return pending();
    art = document.createElement('canvas'); art.width = 480; art.height = 270; art.getContext('2d').drawImage(LOAD_IMG, 0, 0, 480, 270); artCache.set(it.id, art);
  }
  if (!art && (it.art || (it.kind === 'spark' && it.key === 'snow'))) {
    const src = it.art ? SKIN_ART[it.art] : SNOW_SHEET;
    if (!ready(src)) return pending();
    art = document.createElement('canvas');
    if (it.art) { art.width = src.width; art.height = src.height; art.getContext('2d').drawImage(src, 0, 0); }
    else { art.width = art.height = 400; art.getContext('2d').drawImage(src, 0, 0, 400, 400, 0, 0, 400, 400); art = trim(art); }
    artCache.set(it.id, art);
  }
  if (!art) {
    const cv = document.createElement('canvas');
    if (it.kind === 'skin') {
      cv.width = cv.height = 900; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
      g.save(); g.translate(450, 780); g.scale(6, 6); drawFighter(g, it.fighter, 'idle', 0.3, 0, 0, 1, { costume: 0 }); g.restore();
      // uitsnijden vóór het kleuren, zodat hoge en lage figuren dezelfde verdeling krijgen
      const cut = trim(cv); if (!cut) { const none = document.createElement('canvas'); none.width = none.height = 1; none.dataset.pending = '1'; return none; }
      const c = cut.getContext('2d'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = tintGradient(c, TINTS[it.tint], 0, cut.height); c.fillRect(0, 0, cut.width, cut.height);
      art = cut;
    } else {
      cv.width = cv.height = 256; const g = cv.getContext('2d'); g.scale(8, 8); icon(g, it);
    }
    if (it.kind !== 'skin') art = trim(cv);
    artCache.set(it.id, art);
  }
  const copy = document.createElement('canvas'); copy.width = art.width; copy.height = art.height; copy.getContext('2d').drawImage(art, 0, 0); return copy;
}

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const btn = (cls, label, onClick, text) => { const b = el('button', cls, text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', onClick); return b; };
const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'); };

export class TaigaShop {
  constructor(host, audio, { onClose }) {
    this.host = host; this.audio = audio; this.onClose = onClose; this.store = new ShopStore(window.localStorage);
    this.tab = 'all'; this.view = null; this.index = 0; this.selected = null; this.confirm = null; this.parts = []; this.coinsShown = this.store.coins; this.query = '';
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; this.abort = new AbortController();
    this.build();
  }
  get motion() { return this.store.data.fx && !this.reduced; }
  on(t, ev, fn, capture) { t.addEventListener(ev, fn, { signal: this.abort.signal, capture }); }

  /* ---------------- opbouw ---------------- */
  build() {
    const root = this.root = el('div', 'xs'); this.stage = el('div', 'xs-stage'); this.regions = {};
    const region = (name) => { const [x0, y0, x1, y1] = RECT[name], r = el('div', 'xs-r xs-r-' + name); r.style.cssText = `width:${x1 - x0}px;height:${y1 - y0}px;--bgx:${-x0}px;--bgy:${-y0}px`; this.regions[name] = r; this.stage.appendChild(r); return r; };
    region('title');
    const sr = region('search'); const inp = this.input = el('input', 'xs-search'); inp.type = 'search'; inp.placeholder = 'Search...'; inp.setAttribute('aria-label', 'Search the shop'); inp.autocomplete = 'off'; inp.maxLength = 30; sr.appendChild(inp);
    this.on(inp, 'input', () => this.search(inp.value));
    const cr = region('coins'); this.coinEl = el('span', 'xs-coins'); this.giftDot = el('span', 'xs-dot', '!'); const wb = btn('xs-hit', 'Coins and daily gift', () => this.openWallet()); cr.append(this.coinEl, this.giftDot, wb);
    region('close').appendChild(btn('xs-hit', 'Close shop', () => this.close()));
    this.tabBtns = TABS.map((t, i) => { const r = region('tab' + i), b = btn('xs-tab', TAB_NAMES[i], () => this.setTab(t)); b.dataset.tab = t; r.appendChild(b); return b; });
    const dl = region('deals'); this.dealTimer = el('span', 'xs-timer'); this.dealBox = el('div', 'xs-dealbox'); this.dealBurst = el('span', 'xs-burst');
    dl.append(this.dealTimer, this.dealBox, this.dealBurst, btn('xs-hit', 'Open the daily deals', () => this.setTab('deals')));
    const sk = region('skins'); this.skinBox = el('div', 'xs-thumbs xs-skinbox'); sk.append(this.skinBox, btn('xs-hit', 'Open skins', () => this.setTab('skins')));
    const gf = region('gifts'); this.giftBox = el('div', 'xs-thumbs xs-giftbox'); gf.append(this.giftBox, btn('xs-hit', 'Open gifts', () => this.setTab('gifts')));
    const mo = region('more'); mo.appendChild(btn('xs-morehead', 'Show all extra items', () => this.openView('more')));
    this.slots = FEATURED_MORE.map((id, i) => { const b = btn('xs-slot', byId(id).name, () => this.select(id)); b.dataset.id = id; b.style.cssText = `left:${[662, 808, 956, 1105, 1253, 1400][i % 6] - 620}px;top:${i < 6 ? 570 - 492 : 662 - 492}px`; b.appendChild(itemArt(byId(id))); mo.appendChild(b); return b; });
    const info = region('info'); this.infoName = el('b'); this.infoText = el('span'); const it = el('div', 'xs-info'); it.setAttribute('role', 'status'); it.append(this.infoName, this.infoText); info.appendChild(it);
    this.actionBtn = btn('xs-action', null, () => this.action()); region('action').appendChild(this.actionBtn);

    /* veegbare rij */
    const v = this.viewEl = el('div', 'xs-view'); v.hidden = true;
    this.viewTitle = el('h2'); const head = el('div', 'xs-vhead'); head.append(btn('xs-back', 'Back to all items', () => this.setTab('all'), '◂ BACK'), this.viewTitle, el('span', 'xs-count'));
    this.countEl = head.lastChild; this.track = el('div', 'xs-track'); this.dots = el('div', 'xs-dots'); this.empty = el('div', 'xs-empty', 'No items found. Try another word.');
    this.prevBtn = btn('xs-arrow xs-prev', 'Previous item', () => this.step(-1), '‹'); this.nextBtn = btn('xs-arrow xs-next', 'Next item', () => this.step(1), '›');
    v.append(head, this.track, this.empty, this.prevBtn, this.nextBtn, this.dots); this.stage.appendChild(v);
    let sx = null, moved = 0, wheelAt = 0;
    this.on(this.track, 'pointerdown', (e) => { sx = e.clientX; moved = 0; this.swiped = 0; });
    this.on(this.track, 'dragstart', (e) => e.preventDefault());
    this.on(window, 'pointermove', (e) => { if (sx === null) return; moved = e.clientX - sx; this.drag = moved / this.scale; this.track.classList.add('dragging'); this.placeCards(); });
    const end = () => { if (sx === null) return; sx = null; this.drag = 0; this.track.classList.remove('dragging'); if (Math.abs(moved) > 45) { this.swiped = performance.now(); this.step(moved < 0 ? 1 : -1); } else this.placeCards(); };
    this.on(window, 'pointerup', end); this.on(window, 'pointercancel', end);
    this.on(this.track, 'click', (e) => { if (this.swiped && performance.now() - this.swiped < 250) { e.stopPropagation(); e.preventDefault(); } }, true);   // vóór de kaart: vegen is geen tik
    this.on(v, 'wheel', (e) => { e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) > 8 && performance.now() - wheelAt > 260) { wheelAt = performance.now(); this.step(d > 0 ? 1 : -1); } });

    this.overlay = el('div', 'xs-overlay'); this.overlay.hidden = true;
    this.fxCv = el('canvas', 'xs-fx');
    root.append(this.stage, this.overlay, this.fxCv); this.host.appendChild(root);
    this.on(window, 'resize', () => this.layout());
    this.timer = setInterval(() => this.tick(), 500);
    this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.frame(t));
    this.layout(); this.refresh();
  }
  layout() {
    const vw = this.root.clientWidth || innerWidth, vh = this.root.clientHeight || innerHeight, tall = vw / vh < 0.95, L = tall ? TALL : WIDE;
    this.tall = tall; this.root.classList.toggle('tall', tall);
    this.scale = Math.min(vw / L.w, vh / L.h);
    this.stage.style.cssText = `width:${L.w}px;height:${L.h}px;left:${(vw - L.w * this.scale) / 2}px;top:${(vh - L.h * this.scale) / 2}px;transform:scale(${this.scale})`;
    for (const [name, r] of Object.entries(this.regions)) { const [x, y, s] = tall ? TALL.pos[name] : [RECT[name][0], RECT[name][1], 1]; r.style.left = x + 'px'; r.style.top = y + 'px'; r.style.setProperty('--s', s); }
    const [x, y, w, h] = L.view; Object.assign(this.viewEl.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    this.fxCv.width = vw; this.fxCv.height = vh; this.placeCards();
  }

  /* ---------------- gegevens -> scherm ---------------- */
  refresh() {
    const s = this.store, deals = s.deals(), best = deals[0]; this.day = dayKey();
    this.coinEl.textContent = Math.round(this.coinsShown);
    this.giftDot.hidden = !s.dailyReady();
    this.tabBtns.forEach((b, i) => { const on = TABS[i] === this.tab; b.style.backgroundImage = `url(${IMG}tab${i}-${on ? 'on' : 'off'}.webp)`; b.setAttribute('aria-pressed', on); });
    this.dealBox.replaceChildren(); const art = el('div', 'xs-dart'); art.appendChild(itemArt(best.item)); const txt = el('div', 'xs-dtxt');
    txt.append(el('small', '', 'BEST DEAL TODAY'), el('b', '', best.item.name)); const pr = el('span', 'xs-price'); pr.append(el('s', '', String(best.item.price)), el('em', '', s.owns(best.item.id) ? 'OWNED' : String(best.price))); txt.appendChild(pr); this.dealBox.append(art, txt);
    this.dealBurst.textContent = '-' + best.off + '%';
    const thumbs = (box, list) => { box.replaceChildren(...list.map((it) => { const d = el('div', 'xs-thumb'); d.appendChild(itemArt(it)); if (s.owns(it.id)) d.classList.add('owned'); return d; })); };
    const skins = ITEMS.filter((i) => i.cat === 'skins'), fresh = skins.filter((i) => !s.owns(i.id)); thumbs(this.skinBox, (fresh.length >= 3 ? fresh : skins).slice(0, 3));
    thumbs(this.giftBox, ITEMS.filter((i) => i.cat === 'gifts'));
    this.slots.forEach((b) => { b.classList.toggle('owned', s.owns(b.dataset.id)); b.classList.toggle('sel', b.dataset.id === this.selected); });
    this.tick(); this.refreshBar();
    clearTimeout(this.retryT);
    if (this.stage.querySelector('[data-pending]') && (this.retries = (this.retries || 0) + 1) < 20) this.retryT = setTimeout(() => this.after(), 500);
  }
  tick() {
    const left = clock(msToMidnight()); this.dealTimer.textContent = left;
    this.viewEl.querySelectorAll('.sc-time b').forEach((b) => (b.textContent = left));
    if (this.day && this.day !== dayKey()) { this.refresh(); if (this.view) this.renderCards(); }
  }
  /** Wat de koopknop nu doet. */
  state(it) {
    const s = this.store;
    if (it.kind !== 'gift' && s.owns(it.id)) { if (!s.canEquip(it)) return { label: 'OWNED ✓', off: true }; return { label: s.isEquipped(it) ? 'UNEQUIP' : 'EQUIP' }; }
    if (it.needs && !s.owns(it.needs)) return { label: 'LOCKED', why: 'Buy ' + byId(it.needs).name + ' first.' };
    if (this.confirm === it.id) return { label: 'CONFIRM?', buy: true };
    return { label: 'BUY', buy: true };
  }
  refreshBar() {
    const it = this.selected && byId(this.selected);
    if (!it) { this.infoName.textContent = 'Welcome to the Christmas shop!'; this.infoText.textContent = 'Pick an item. Coins come from fights and the daily gift.'; this.actionBtn.textContent = 'SELECT AN ITEM'; return; }
    const st = this.state(it);
    this.infoName.textContent = it.name + (it.kind === 'fighter' ? ' · new fighter' : it.fighter ? ' · skin for ' + CHARACTERS[it.fighter].name : ''); this.infoText.textContent = this.message || it.desc;
    this.actionBtn.textContent = st.buy && this.confirm !== it.id ? 'BUY · ' + this.store.priceOf(it) : st.label;
  }
  select(id) { this.selected = id; this.message = ''; if (this.confirm !== id) this.confirm = null; this.sfx('tick'); this.slots.forEach((b) => b.classList.toggle('sel', b.dataset.id === id)); this.viewEl.querySelectorAll('.sc').forEach((c) => c.classList.toggle('sel', c.dataset.id === id)); this.refreshBar(); }
  action(from) {
    const it = this.selected && byId(this.selected); const at = from || this.actionBtn;
    if (!it) { this.sfx('deny'); this.shake(this.actionBtn); this.infoName.textContent = 'Nothing selected yet'; this.infoText.textContent = 'Tap an item first.'; return; }
    const s = this.store;
    if (it.kind !== 'gift' && s.owns(it.id)) {
      if (s.toggleEquip(it.id)) { const on = s.isEquipped(it); this.message = on ? (it.kind === 'load' ? 'Equipped! It shows before your next fight.' : 'Equipped! You will see it in your next fight.') : 'Unequipped.'; this.sfx('equip'); this.burst(at, 'star', 18); this.after(); }
      return;
    }
    const st = this.state(it);
    if (!st.buy) { this.message = st.why || ''; this.sfx('deny'); this.shake(at); this.refreshBar(); return; }
    const price = s.priceOf(it);
    if (s.coins < price) { this.message = `Not enough coins: you need ${price - s.coins} more.`; this.confirm = null; this.sfx('deny'); this.shake(at); this.after(); return; }
    if (this.confirm !== it.id) { this.confirm = it.id; this.message = `Tap again to pay ${price} coins.`; this.sfx('tick'); this.after(); clearTimeout(this.confirmT); this.confirmT = setTimeout(() => { if (this.confirm === it.id) { this.confirm = null; this.message = ''; this.after(); } }, 3500); return; }
    this.confirm = null; clearTimeout(this.confirmT);
    const res = s.buy(it.id); if (!res.ok) return;
    this.sfx('buy'); this.coinsFly(this.coinEl, at, Math.min(14, 4 + Math.floor(price / 120)));
    if (it.kind === 'gift') { this.message = ''; this.after(); this.openReveal(it, res.reward); return; }
    this.message = s.canEquip(it) ? 'Bought and equipped!' : 'Bought! This upgrade is now active.';
    this.after(); this.celebrate(it.id);
  }
  celebrate(id) {
    const card = this.viewEl.querySelector('.sc[data-id="' + id + '"]');
    const target = card || this.actionBtn;
    if (card && this.motion) { card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); }
    this.burst(target, 'confetti', 46); this.burst(target, 'star', 22);
  }
  after() { this.refresh(); if (this.view) this.renderCards(); }

  /* ---------------- weergaven ---------------- */
  setTab(t) {
    this.query = ''; this.input.value = ''; this.tab = t; this.sfx('tab');
    this.burst(this.tabBtns[TABS.indexOf(t)], 'star', 8);
    if (t === 'all') this.closeView(); else this.openView(t, true);
    this.refresh();
  }
  listFor(view) {
    if (view === 'deals') return this.store.deals().map((d) => d.item);
    if (view === 'more') return ITEMS.filter((i) => i.cat === 'upgrades' || i.cat === 'cosmetics');
    if (view === 'search') { const q = this.query.toLowerCase(); return ITEMS.filter((i) => [i.name, i.desc, i.cat, i.rarity, i.kind, i.fighter ? CHARACTERS[i.fighter].name : ''].join(' ').toLowerCase().includes(q)); }
    return ITEMS.filter((i) => i.cat === view);
  }
  openView(view) {
    this.view = view; this.index = view === 'deals' || view === 'search' ? 0 : 1; this.viewEl.hidden = false; this.viewEl.dataset.view = view; this.root.classList.add('viewing');
    this.viewTitle.textContent = VIEW_TITLE[view]; this.renderCards(true);
    const c = this.cards[this.index]; if (c) this.select(c.dataset.id);
  }
  closeView() { this.view = null; this.viewEl.hidden = true; this.root.classList.remove('viewing'); this.track.replaceChildren(); this.cards = []; }
  search(q) {
    this.query = q.trim();
    if (!this.query) { this.tab = 'all'; this.closeView(); this.refresh(); return; }
    this.tab = null; this.view = null; this.openView('search'); this.refresh();
  }
  renderCards(fresh) {
    const list = this.listFor(this.view); this.index = Math.max(0, Math.min(this.index, list.length - 1));
    this.cards = list.map((it, i) => this.card(it, i));
    this.track.replaceChildren(...this.cards); this.empty.hidden = list.length > 0;
    this.dots.replaceChildren(...list.map((it, i) => btn('xs-dotbtn', 'Show ' + it.name, () => this.go(i))));
    if (fresh) this.track.classList.add('dragging');                // eerste plaatsing zonder animatie
    this.placeCards(); this.cards.forEach((c) => this.fitText(c));
    if (fresh) { void this.track.offsetWidth; this.track.classList.remove('dragging'); }
  }
  card(it, i) {
    const s = this.store, deal = s.deals().find((d) => d.item.id === it.id), st = this.state(it), r = RARITY[it.rarity];
    const c = el('div', 'sc ' + (deal ? 'sc-deal' : 'sc-std')); c.dataset.id = it.id; if (it.id === this.selected) c.classList.add('sel');
    c.tabIndex = 0; c.setAttribute('role', 'group'); c.setAttribute('aria-label', it.name);
    const bg = el('img', 'sc-bg'); bg.src = IMG + (deal ? 'deal.webp' : 'card.webp'); bg.alt = ''; bg.draggable = false;
    const art = el('div', 'sc-art'); art.appendChild(itemArt(it));
    const name = el('div', 'sc-name'); name.appendChild(el('span', '', it.name));
    const desc = el('div', 'sc-desc'); desc.appendChild(el('span', '', (it.kind === 'skin' ? 'Skin for ' + CHARACTERS[it.fighter].name + '. ' : '') + it.desc));
    const label = st.buy && this.confirm !== it.id ? (deal ? 'BUY · ' + deal.price : 'BUY') : st.label;
    const buy = btn('sc-buy', label + ' ' + it.name, (e) => { e.stopPropagation(); this.index = i; this.placeCards(); if (this.selected !== it.id) { this.selected = it.id; this.confirm = null; } this.message = ''; this.action(buy); }, label);
    c.append(bg, art, name, desc, buy);
    if (deal) {
      c.appendChild(el('div', 'sc-tag', '-' + deal.off + '%'));
      const t = el('div', 'sc-time'); t.append(el('b', '', clock(msToMidnight())), el('small', '', ' left!')); c.appendChild(t);
      const meta = el('div', 'sc-meta'); meta.style.color = r.color; meta.append(el('span', '', r.label), el('s', '', String(it.price))); c.appendChild(meta);
    } else {
      const rar = el('div', 'sc-rar'); rar.append(el('i', '', '★'), el('span', '', r.label)); rar.style.color = r.color; c.appendChild(rar);
      c.appendChild(el('div', 'sc-price', String(it.price)));
    }
    if (it.kind !== 'gift' && s.owns(it.id)) c.appendChild(el('div', 'sc-stamp', s.isEquipped(it) ? 'EQUIPPED' : 'OWNED'));
    c.addEventListener('click', () => { if (this.index !== i) this.go(i); else this.select(it.id); });
    return c;
  }
  fitText(c) {
    for (const box of c.querySelectorAll('.sc-name, .sc-desc, .sc-buy, .sc-rar')) {
      const t = box.firstElementChild || box; let k = 1; box.style.setProperty('--k', k);
      while (k > 0.55 && (box.scrollHeight > box.clientHeight + 1 || t.scrollWidth > box.clientWidth + 1 || box.scrollWidth > box.clientWidth + 1)) { k -= 0.06; box.style.setProperty('--k', k); }
    }
  }
  placeCards() {
    if (!this.view || !this.cards) return;
    const [, , W, H] = (this.tall ? TALL : WIDE).view, n = this.cards.length, one = this.view === 'deals' || this.tall || n === 1;
    // kaartbeeld = 3:2
    const cw = one ? Math.min(W * (this.tall ? 0.98 : 0.56), (H - 120) * 1.5) : 470, gap = one ? cw * (this.tall ? 0.9 : 0.86) : 478;
    this.cards.forEach((c, i) => {
      let d = i - this.index; if (n > 3) { if (d > n / 2) d -= n; if (d < -n / 2) d += n; }
      const x = d * gap + (this.drag || 0), a = Math.abs(d), vis = one ? a <= 1 : a <= 1;
      const k = a === 0 ? (one ? 1 : 1.04) : one ? (this.tall ? 0.6 : 0.62) : 0.93;
      c.style.width = cw + 'px'; c.style.transform = `translate(-50%,-50%) translateX(${x}px) scale(${k})`;
      c.style.opacity = vis ? (a === 0 || !one ? 1 : 0.45) : 0; c.style.pointerEvents = vis ? 'auto' : 'none'; c.style.zIndex = 10 - a; c.style.visibility = a <= 2 ? 'visible' : 'hidden';
      c.querySelector('.sc-buy').tabIndex = vis ? 0 : -1; c.tabIndex = vis ? 0 : -1;
      c.classList.toggle('center', a === 0);
    });
    [...this.dots.children].forEach((b, i) => b.classList.toggle('on', i === this.index));
    this.countEl.textContent = n ? (this.index + 1) + ' / ' + n : '0';
    this.prevBtn.hidden = this.nextBtn.hidden = n < 2;
  }
  go(i) {
    const n = this.cards.length; if (!n) return;
    this.index = ((i % n) + n) % n; this.confirm = null; this.sfx('swipe'); this.placeCards(); this.select(this.cards[this.index].dataset.id);
  }
  step(d) { this.go(this.index + d); }

  /* ---------------- portemonnee en cadeau ---------------- */
  dialog(cls, build) {
    const box = el('div', 'xs-box ' + cls); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); build(box);
    this.overlay.replaceChildren(box); this.overlay.hidden = false; this.stage.inert = true;
    const b = box.querySelector('button'); if (b) b.focus({ preventScroll: true });
  }
  closeDialog() { this.overlay.hidden = true; this.overlay.replaceChildren(); this.stage.inert = false; clearTimeout(this.revealT); }
  openWallet() {
    this.sfx('tick');
    this.dialog('xs-wallet', (box) => {
      const s = this.store, ready = s.dailyReady();
      box.append(el('h2', '', 'YOUR COINS'), el('p', 'xs-big', String(s.coins)), el('p', '', 'Win a fight: 150 coins. Lose: 40 coins. Coins are free and cannot be bought.'));
      const claim = btn('xs-b go', null, () => {
        const n = s.claimDaily(); if (!n) return; this.sfx('buy'); this.coinsFly(claim, this.coinEl, 16); this.burst(claim, 'star', 24);
        claim.disabled = true; claim.textContent = `+${n} CLAIMED ✓`; box.querySelector('.xs-big').textContent = s.coins; this.after();
      }, ready ? 'CLAIM DAILY GIFT' : 'COME BACK TOMORROW'); claim.disabled = !ready;
      const fx = btn('xs-b', null, () => { s.data.fx = !s.data.fx; s.save(); fx.textContent = 'EFFECTS: ' + (s.data.fx ? 'ON' : 'OFF'); this.sfx('tick'); }, 'EFFECTS: ' + (s.data.fx ? 'ON' : 'OFF'));
      box.append(claim, fx, btn('xs-b', null, () => this.closeDialog(), 'CLOSE'));
    });
  }
  openReveal(gift, reward) {
    this.dialog('xs-reveal', (box) => {
      const cv = el('canvas', 'xs-giftcv'); cv.width = 620; cv.height = 460;
      const title = el('h2', '', 'OPENING…'), text = el('p', '', gift.name), ok = btn('xs-b go', null, () => {}, 'SKIP');
      box.append(title, cv, text, ok);
      const g = cv.getContext('2d'), rarity = reward.item ? reward.item.rarity : reward.coins >= 800 ? 'legendary' : reward.coins >= 300 ? 'epic' : 'common', ray = RAY[rarity];
      const prize = reward.item ? itemArt(reward.item) : null, bits = [];
      let t = this.motion ? 0 : 5, last = performance.now(), burst = false, told = false, shown = false, ticks = 0;
      const show = () => {
        if (shown) return; shown = true; ok.textContent = 'OK';
        if (reward.item) { title.textContent = 'NEW ITEM!'; text.textContent = `${reward.item.name} · ${RARITY[reward.item.rarity].label}`; this.selected = reward.item.id; this.message = 'New from your present. Tap to equip.'; }
        else { title.textContent = '+' + reward.coins + ' COINS'; text.textContent = 'Added to your wallet.'; this.coinsFly(cv, this.coinEl, 14); }
        this.after();
      };
      ok.onclick = () => { if (shown) this.closeDialog(); else { t = 5; burst = true; show(); } };
      const out = (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
      const back = (u) => { u = Math.min(1, Math.max(0, u)) - 1; return 1 + u * u * (2.7 * u + 1.7); };
      const draw = (now) => {
        if (!cv.isConnected) return;                                  // venster dicht: animatie stopt
        const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
        g.clearRect(0, 0, 620, 460); g.save(); g.imageSmoothingEnabled = false;
        const open = t - 1.6;                                        // moment van de klap
        if (open > -0.05 && !burst) {
          burst = true; this.sfx('reveal');
          const cols = [ray, '#ffd24a', '#ff3b4e', '#3fe58a', '#fff'];
          if (this.motion) for (let i = 0; i < 90; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, v = 180 + Math.random() * 420; bits.push({ x: 310, y: 290, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: cols[i % 5], s: 4 + Math.random() * 6, r: Math.random() * 6 }); }
        }
        if (t < 1.6 && t > 0.3 && Math.floor((t - 0.3) * (4 + t * 5)) > ticks) { ticks = Math.floor((t - 0.3) * (4 + t * 5)); this.audio.tone(300 + ticks * 45, 0.05, { type: 'square', vol: 0.05 }); }
        if (open > 0 && this.motion && open < 0.45) { const k = (1 - open / 0.45) * 12; g.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k); }
        if (open > 0) {                                              // draaiende lichtstralen in de kleur van de zeldzaamheid
          g.save(); g.translate(310, 250); g.rotate(this.motion ? now / 2600 : 0); g.globalAlpha = 0.28 * out(open / 0.4); g.fillStyle = ray;
          for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(330, -34); g.lineTo(330, 34); g.fill(); }
          g.restore();
        }
        const frame = t < 1.1 ? 0 : t < 1.35 ? 1 : t < 1.6 ? 2 : t < 1.95 ? 3 : t < 2.35 ? 4 : 5;
        const sheet = GIFT_SHEETS[gift.key];
        if (ready(sheet)) {
          const drop = t < 0.3 ? -180 * (1 - out(t / 0.3)) : 0, k = t > 0.3 && t < 1.1 ? (t - 0.3) / 0.8 : 0;
          const sq = k ? Math.sin(t * (16 + k * 22)) * 0.07 * k : t >= 0.3 && t < 0.42 ? 0.14 * (1 - (t - 0.3) / 0.12) : 0;
          g.save(); g.translate(310, 420 + drop); g.rotate(k ? Math.sin(t * 34) * 0.09 * k : 0); g.scale(1 + sq, 1 - sq);
          g.drawImage(sheet, frame * 620, 0, 620, 420, -310, -390, 620, 420); g.restore();
        }
        if (open > 0 && open < 0.5) { g.globalAlpha = 1 - open / 0.5; g.strokeStyle = ray; g.lineWidth = 14 * (1 - open / 0.5) + 2; g.beginPath(); g.ellipse(310, 300, 40 + open * 520, 24 + open * 300, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
        for (const b of bits) { b.vy += 620 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 9; g.fillStyle = b.c; g.fillRect(b.x, b.y, b.s, b.s * Math.max(0.2, Math.abs(Math.sin(b.r)))); }
        if (open > 0.15) {                                           // prijs stijgt uit de doos
          const u = (open - 0.15) / 0.55, s = back(u), y = 330 - 180 * out(u) + (this.motion && u > 1 ? Math.sin(now / 300) * 6 : 0);
          const halo = g.createRadialGradient(310, y, 10, 310, y, 150); halo.addColorStop(0, ray); halo.addColorStop(1, 'rgba(0,0,0,0)');
          g.globalAlpha = 0.55; g.fillStyle = halo; g.fillRect(160, y - 150, 300, 300); g.globalAlpha = 1;
          if (prize) { const f = 190 / Math.max(prize.width, prize.height) * s; g.drawImage(prize, 310 - prize.width * f / 2, y - prize.height * f / 2, prize.width * f, prize.height * f); }
          else {
            const w = 70 * s * Math.max(0.2, this.motion && u < 1.6 ? Math.abs(Math.cos(now / 90)) : 1);
            g.fillStyle = '#8a5200'; g.beginPath(); g.ellipse(310, y, w + 6, 70 * s + 6, 0, 0, 7); g.fill(); g.fillStyle = '#ffc52e'; g.beginPath(); g.ellipse(310, y, w, 70 * s, 0, 0, 7); g.fill();
            g.font = 'bold 46px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5a3400'; g.fillText('+' + Math.round(reward.coins * out(u / 1.2)), 310, y);
          }
        }
        g.restore();
        if (open > 0 && open < 0.18 && this.motion) { g.globalAlpha = 0.85 * (1 - open / 0.18); g.fillStyle = '#fff'; g.fillRect(0, 0, 620, 460); g.globalAlpha = 1; }
        if (open > 0.7 && !told) { told = true; this.burst(cv, 'star', 30); show(); }
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    });
  }

  /* ---------------- VFX en geluid ---------------- */
  pos(e) { const r = e.getBoundingClientRect(), o = this.fxCv.getBoundingClientRect(); return { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top, w: r.width, h: r.height }; }
  burst(at, kind, n) {
    if (!this.motion || !at) return; const p = this.pos(at), k = Math.max(0.5, this.scale);
    const cols = kind === 'confetti' ? ['#ff3b4e', '#3fe58a', '#ffd24a', '#56b8ff', '#fff'] : ['#ffe27a', '#fff6c2', '#fff'];
    for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = (80 + Math.random() * 300) * k; this.parts.push({ kind, x: p.x + (Math.random() - 0.5) * p.w * 0.5, y: p.y + (Math.random() - 0.5) * p.h * 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90 * k, g: 420 * k, t: 0, life: 0.55 + Math.random() * 0.4, s: (3 + Math.random() * 5) * k, c: cols[i % cols.length] }); }
  }
  coinsFly(from, to, n) {
    if (!this.motion) { this.coinsShown = this.store.coins; this.coinEl.textContent = this.coinsShown; return; }
    const a = this.pos(from), b = this.pos(to), k = Math.max(0.5, this.scale);
    for (let i = 0; i < n; i++) this.parts.push({ kind: 'coin', ax: a.x, ay: a.y, bx: b.x, by: b.y, mx: (a.x + b.x) / 2 + (Math.random() - 0.5) * 220 * k, my: Math.min(a.y, b.y) - (40 + Math.random() * 130) * k, t: -i * 0.04, life: 0.6, s: 11 * k, x: a.x, y: a.y });
  }
  shake(e) { if (!this.motion || !e) return; e.classList.remove('xs-shake'); void e.offsetWidth; e.classList.add('xs-shake'); }
  sfx(name) {
    const A = this.audio; A.unlock(); if (!A.ctx) return;
    const t = (f, d, o) => A.tone(f, d, o);
    if (name === 'tick') t(660, 0.05, { vol: 0.07 });
    else if (name === 'swipe') A.noise(0.1, { f: 900, to: 2600, q: 2, vol: 0.08 });
    else if (name === 'tab') { t(520, 0.06, { vol: 0.08 }); t(780, 0.08, { vol: 0.07, at: 0.05 }); }
    else if (name === 'buy') [988, 1319, 1568, 2093].forEach((f, i) => t(f, 0.14, { type: 'triangle', vol: 0.14, at: i * 0.07 }));
    else if (name === 'equip') { t(440, 0.08, { type: 'triangle', vol: 0.14 }); t(880, 0.16, { type: 'triangle', vol: 0.14, at: 0.07 }); }
    else if (name === 'deny') { t(150, 0.14, { vol: 0.1 }); t(110, 0.18, { vol: 0.1, at: 0.1 }); }
    else if (name === 'reveal') [523, 659, 784, 1047, 1319].forEach((f, i) => t(f, 0.3, { type: 'triangle', vol: 0.12, at: i * 0.08 }));
  }
  frame(now) {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    const g = this.fxCv.getContext('2d'), W = this.fxCv.width, H = this.fxCv.height; g.clearRect(0, 0, W, H);
    if (this.motion) {                                                // zachte sneeuw
      const t = now / 1000; g.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 46; i++) { const s = 2 + (i % 3); g.fillRect(((i * 197.3 + Math.sin(t * 0.6 + i) * 18 + t * 6) % W), ((i * 89.7 + t * (16 + (i % 5) * 7)) % H), s, s); }
    }
    let arrived = false;
    for (const p of this.parts) {
      p.t += dt; if (p.t < 0) continue;
      if (p.kind === 'coin') {
        const u = Math.min(1, p.t / p.life), e = u * u * (3 - 2 * u), m = 1 - e;
        p.x = m * m * p.ax + 2 * m * e * p.mx + e * e * p.bx; p.y = m * m * p.ay + 2 * m * e * p.my + e * e * p.by;
        const w = p.s * Math.max(0.25, Math.abs(Math.cos(p.t * 14)));
        g.fillStyle = '#8a5200'; g.beginPath(); g.ellipse(p.x, p.y, w + 2, p.s + 2, 0, 0, 7); g.fill(); g.fillStyle = '#ffc52e'; g.beginPath(); g.ellipse(p.x, p.y, w, p.s, 0, 0, 7); g.fill(); g.fillStyle = '#fff1a8'; g.fillRect(p.x - w * 0.3, p.y - p.s * 0.5, w * 0.35, p.s);
        if (u >= 1) arrived = true;
      } else {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; g.globalAlpha = Math.max(0, 1 - p.t / p.life); g.fillStyle = p.c;
        if (p.kind === 'star') { g.fillRect(p.x - p.s, p.y - p.s / 6, p.s * 2, p.s / 3); g.fillRect(p.x - p.s / 6, p.y - p.s, p.s / 3, p.s * 2); } else g.fillRect(p.x, p.y, p.s, p.s * (0.4 + Math.abs(Math.sin(p.t * 12))));
        g.globalAlpha = 1;
      }
    }
    this.parts = this.parts.filter((p) => p.t < p.life);
    // teller loopt mee
    const target = this.store.coins, flying = this.parts.some((p) => p.kind === 'coin');
    if (this.coinsShown !== target) {
      this.coinsShown = this.motion ? this.coinsShown + (target - this.coinsShown) * Math.min(1, dt * (flying ? 5 : 12)) : target;
      if (Math.abs(target - this.coinsShown) < 1) this.coinsShown = target;
      this.coinEl.textContent = Math.round(this.coinsShown);
    }
    if (arrived && now - (this.clink || 0) > 60) { this.clink = now; this.audio.tone(1760, 0.05, { type: 'square', vol: 0.04 }); this.coinEl.classList.remove('bump'); void this.coinEl.offsetWidth; this.coinEl.classList.add('bump'); }
  }

  /* ---------------- toetsen en sluiten ---------------- */
  key(e) {
    const code = e.code, typing = document.activeElement === this.input;
    if (code === 'Escape') { e.preventDefault(); if (!this.overlay.hidden) this.closeDialog(); else if (this.view) { this.setTab('all'); this.input.blur(); } else this.close(); return; }
    if (typing || !this.overlay.hidden) return;
    if (this.view && (code === 'ArrowLeft' || code === 'ArrowRight')) { e.preventDefault(); this.step(code === 'ArrowLeft' ? -1 : 1); }
    else if (code === 'Enter' && document.activeElement && document.activeElement.classList.contains('sc')) { e.preventDefault(); this.action(document.activeElement.querySelector('.sc-buy')); }
  }
  close() { this.sfx('tick'); this.destroy(); this.onClose(); }
  destroy() { if (this.dead) return; this.dead = true; this.abort.abort(); clearInterval(this.timer); clearTimeout(this.confirmT); clearTimeout(this.revealT); clearTimeout(this.retryT); cancelAnimationFrame(this.raf); this.root.remove(); }
}
