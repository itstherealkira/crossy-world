import { SS } from './taiga-fighter-config.js';
// Taiga · THE LAST NIGHT — controller: screens, input, game loop (requestAnimationFrame + fixed physics step),
// singleplayer ladder, local multiplayer, pause, cleanup. One instance at a time (window.TaigaFighter.current).
import { mischaPrompt } from './taiga-fighter-mischa.js';
import { STEP, W, H, CHARACTERS, ROSTER, DIFFICULTY, LADDER_DEFAULT, KEYMAPS, KEYMAP_SOLO_EXTRA, STORE_KEY, KAEL_DEFAULT_WEAPON, ARENA, applyMap } from './taiga-fighter-config.js';
import { MapPick, offY } from './taiga-fighter-keyboard.js';
import { connect, inviteId, Lockstep, withRandom, withRealRandom, seeded } from './taiga-fighter-net.js';
import { FightGame } from './taiga-fighter-core.js';
import { AI } from './taiga-fighter-ai.js';
import { Renderer, buildAssets, assetsReady, drawFighter, HISOKA_PAL } from './taiga-fighter-render.js';
import { FighterAudio } from './taiga-fighter-audio.js';
import { TouchControls } from './taiga-fighter-mobile.js';
import { TEMPLATE, Hud, randomTip, buildCards, drawPreview } from './taiga-fighter-ui.js';
import { TaigaShop } from './taiga-shop-ui.js';
import { ShopStore, cleanLoadout, ITEMS } from './taiga-shop-data.js';
import { stageLayers } from './taiga-fighter-render.js';
import { FightLoad, fightImages } from './taiga-shop-load.js';
import { LoadScreen } from './taiga-loadscreen.js';

const ACTIONS = ['up', 'atk', 'kick', 'sk1', 'sk2', 'fin', 'h', 'harp', 'car'];
const PRESS = { up: 'jump', atk: 'atk', kick: 'kick', sk1: 'sk1', sk2: 'sk2', fin: 'fin', h: 'h', harp: 'harp', car: 'car' };

export class TaigaFighterGame {
  constructor(opts = {}) {
    this.opts = opts; this.cbs = []; this.timers = []; this.destroyed = false; this.screen = 'loading'; this.resolve = null;
    this.audio = new FighterAudio(); this.held = new Set(); this.mode = 'single'; this.picks = [0, 1]; this.pickingP = 0; this.ladderIdx = 0; this.game = null; this.paused = false; this.costume = 0; this.costumes = [0, 0]; this.skin = this.loadSkin(); this.skinPick = this.skin; this.vskin = this.loadVSkin(); this.variant = this.loadVariant(); this.skinOpen = false; this.weapon = KAEL_DEFAULT_WEAPON; this.weapons = [KAEL_DEFAULT_WEAPON, KAEL_DEFAULT_WEAPON]; this.slowFrames = 0;
    this.touchMode = matchMedia('(pointer: coarse)').matches || /[?&]touch=1/.test(location.search);
    this.previewT = 0;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; this.shop = null; this.looks = [null, null];
  }
  loadVariant() { try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); return [0, 1].includes(s.liyaVariant) ? s.liyaVariant : 0; } catch (e) { return 0; } }
  saveVariant() { try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); s.liyaVariant = this.variant; localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { } }
  setVariant(i) { if (ROSTER[this.cursor] === 'bram') this.bvar = i; else if (ROSTER[this.cursor] === 'chloe') this.cvar = i; else { this.variant = i; this.saveVariant(); } this.audio.sfx('tick'); this.refreshSelect(); }
  loadSkin() { try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); return s.aseSkin === 1 ? 1 : 0; } catch (e) { return 0; } }
  saveSkin() { try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); s.aseSkin = this.skin; localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { } }
  loadVSkin() { try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); return s.venomSkin === 1 ? 1 : 0; } catch (e) { return 0; } }
  saveVSkin() { try { const s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}'); s.venomSkin = this.vskin; localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { } }
  setVSkin(i) { this.vskin = i ? 1 : 0; this.saveVSkin(); this.audio.sfx('tick'); this.refreshSelect(); }
  openSkin() { this.skinPick = this.skin; this.skinOpen = true; this.refreshSkin(); }
  closeSkin() { this.skinOpen = false; this.refreshSkin(); }
  refreshSkin() {
    const p = this.q('.tf-skinpanel'); p.hidden = !this.skinOpen; if (!this.skinOpen) return;
    this.qa('.tf-skin').forEach((b, i) => { b.classList.toggle('sel', i === this.skinPick); b.setAttribute('aria-pressed', i === this.skinPick ? 'true' : 'false'); });
    this.focusFirst('.tf-skinact .go');
  }
  /** start; returns a Promise that resolves when the player leaves the game mode. */
  start() {
    return new Promise((res) => {
      this.resolve = res;
      const o = this.el = document.createElement('div'); o.id = 'taiga-fighter'; o.className = 'tg-overlay tf-overlay'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Taiga: The Last Night');
      o.innerHTML = TEMPLATE; document.body.appendChild(o); document.body.classList.add('tf-open');
      this.root = document.getElementById('root'); if (this.root) { this.root.inert = true; this.root.setAttribute('aria-hidden', 'true'); }
      this.q = (s) => o.querySelector(s); this.qa = (s) => o.querySelectorAll(s);
      this.cv = this.q('.tf-cv'); this.renderer = new Renderer(this.cv); if (this.touchMode && this.renderer.ss > 2) this.renderer.setScale(2); this.hud = new Hud(this.q('.tf-hud'));
      this.on(window, 'keydown', (e) => this.onKey(e, true), true); this.on(window, 'keyup', (e) => this.onKey(e, false), true);
      this.on(window, 'blur', () => { this.held.clear(); if (this.screen === 'game') this.pause(true); });
      this.on(document, 'visibilitychange', () => { if (document.hidden && this.screen === 'game') this.pause(true); });
      this.on(o, 'gesturestart', (e) => e.preventDefault()); this.on(o, 'contextmenu', (e) => e.preventDefault()); this.on(o, 'dblclick', (e) => e.preventDefault());
      this.on(o, 'click', (e) => { const b = e.target.closest('[data-a]'); if (b) { this.audio.unlock(); this.act(b.dataset.a); } });
      this.on(o, 'pointerdown', () => this.audio.unlock());
      this.on(this.cv, 'pointerdown', (e) => this.clickIchi(e));
      this.on(this.q('.tf-pausebtn'), 'click', () => this.pause(true));
      this.on(window, 'resize', () => this.layout());
      const vols = this.qa('.tf-vol input, .xm-vol input'), sync = (v) => vols.forEach((j) => { j.value = v; j.style.setProperty('--v', (v * 100) + '%'); });
      sync(this.audio.vol); vols.forEach((i) => this.on(i, 'input', () => { this.audio.unlock(); this.audio.setVolume(+i.value); sync(+i.value); }));
      this.q('.tf-note.controls').innerHTML = 'P1: WASD move/jump · J attack · K kick (Taiga) / grab & slam (Kael) / dribble (Ase: J ball, W shoots in the air) · U skill 1 · I skill 2 · O finisher<br>P2: arrow keys · . attack · , kick · ; skill 1 · \' skill 2 · / finisher<br>Solo: arrows + Z X C V F also work<br>Taiga: U Death Note, I Apple · Akuma: U Demon Rush · Kage: U Teleport Strike · Hisoka: U Bungee Gum, I Texture Surprise · Kael: J combo, K Aerial Slam, O Crimson Hound · Venom: J Dunk Combo, K Shadow Sweep, H Ground Dunk (after a sweep), U Sky Dunk, O Ultimate Dunk · Liya: J punch, Y toy car, H harpoon, K Titan, U bite (Titan), O finisher (P2: [ harpoon, ] car)';
      this.show('loading'); this.runLoading();
      this.raf = requestAnimationFrame((t) => this.frame(t));
    });
  }
  on(t, ev, fn, o) { t.addEventListener(ev, fn, o); this.cbs.push([t, ev, fn, o]); }
  later(fn, ms) { const id = setTimeout(() => { this.timers = this.timers.filter((x) => x !== id); if (!this.destroyed) fn(); }, ms); this.timers.push(id); return id; }

  /* ---------------- schermen ---------------- */
  show(name) {
    this.screen = name; this.el.dataset.screen = name;
    this.qa('.tf-screen').forEach((s) => s.classList.toggle('on', s.dataset.s === name || (name === 'pause' && s.dataset.s === 'game') || (name === 'result' && s.dataset.s === 'game')));
    if (name === 'pause' || name === 'result') this.q('.tf-screen[data-s="' + name + '"]').classList.add('on');
    if (name === 'menu') { this.audio.music('menu'); if (document.activeElement && this.el.contains(document.activeElement)) document.activeElement.blur(); }
    if (name === 'select') this.focusFirst('.tf-select .tf-card.sel, .tf-select .tf-card');
    this.layout();
  }
  focusFirst(sel) { this.later(() => { const b = this.q(sel + ' .tf-btn, ' + sel); if (b && b.focus) try { b.focus({ preventScroll: true }); } catch (e) { } }, 30); }
  layout() { if (this.screen === 'menu') this.fitMenu(); }
  /** Menutekening (1586x992) vult het scherm, maar de knoppenkolom blijft altijd helemaal in beeld. */
  fitMenu() {
    const st = this.q('.xm-stage'), vw = this.el.clientWidth, vh = this.el.clientHeight; if (!vw || !vh) return;
    const k = Math.min(Math.max(vw / 1586, vh / 992), vw / 720, vh / 900);
    const place = (size, view, centre) => (size >= view ? Math.min(0, Math.max(view - size, view / 2 - centre * k)) : (view - size) / 2);
    st.classList.toggle('soft', 992 * k < vh - 2);
    st.style.transform = `translate(${place(1586 * k, vw, 791)}px, ${place(992 * k, vh, 496)}px) scale(${k})`;
  }
  drawSnow(t) {
    const cv = this.q('.xm-snow'), W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H); if (this.reduced || !W) return; g.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 70; i++) { const s = 2 + (i % 3); g.fillRect((i * 197.3 + Math.sin(t * 0.7 + i) * 20 + t * 8) % W, (i * 89.7 + t * (20 + (i % 5) * 9)) % H, s, s); }
  }
  openShop() {
    if (this.shop) return; this.show('shop');
    this.shop = new TaigaShop(this.q('.tf-shop'), this.audio, { onClose: () => { this.shop = null; this.show('menu'); } });
  }

  async runLoading() {
    const bar = this.q('.tf-bar i'), txt = this.q('.tf-load-txt'), t0 = performance.now(); this.q('.tf-tip').textContent = 'TIP · ' + randomTip();
    this.loadAnim = true; let prog = 0;
    this.tipTimer = setInterval(() => { this.q('.tf-tip').textContent = 'TIP · ' + randomTip(); }, 2600);
    try {
      if (!assetsReady()) await buildAssets((p, label) => { prog = p; bar.style.width = (p * 100) + '%'; txt.textContent = label + '…'; this.q('.tf-bar').setAttribute('aria-valuenow', Math.round(p * 100)); });
      bar.style.width = '100%';
      const wait = Math.max(0, 1500 - (performance.now() - t0)); await new Promise((r) => this.later(r, wait));
      txt.textContent = 'Ready'; await new Promise((r) => this.later(r, 250));
    } catch (e) { console.warn('[Taiga] loading failed', e); txt.textContent = 'Loading failed — close and try again'; this.later(() => this.exit(), 1800); return; }
    clearInterval(this.tipTimer); this.loadAnim = false; if (this.destroyed) return;
    this.joinId = inviteId();
    if (this.joinId) { this.mode = 'online'; this.pickingP = 0; this.openSelect(); } else this.show('menu');
  }

  act(a) {
    if (this.destroyed) return;
    this.audio.sfx('select');
    if (a.startsWith('look:')) { new ShopStore(localStorage).wear(ROSTER[this.cursor], a.slice(5) || null); this.audio.sfx('tick'); this.refreshSelect(); return; }
    switch (a) {
      case 'single': this.mode = 'single'; this.pickingP = 0; this.openSelect(); break;
      case 'multi': this.mode = 'online'; this.joinId = null; this.pickingP = 0; this.openSelect(); break;
      case 'exit': this.exit(); break;
      case 'shop': this.openShop(); break;
      case 'back': if (this.mode === 'multi' && this.pickingP === 1) { this.pickingP = 0; this.refreshSelect(); } else { this.leaveOnline(); this.show('menu'); } break;
      case 'confirm': this.confirmPick(); break;
      case 'costume': this.toggleCostume(); break;
      case 'weapon': this.toggleWeapon(); break;
      case 'var0': case 'var1': case 'var2': this.setVariant(+a.slice(3)); break;
      case 'skin': this.openSkin(); break;
      case 'skin0': case 'skin1': this.skinPick = +a.slice(4); this.refreshSkin(); break;
      case 'skinconfirm': this.skin = this.skinPick; this.saveSkin(); this.skinOpen = false; this.refreshSkin(); this.refreshSelect(); break;
      case 'skinclose': this.closeSkin(); break;
      case 'vskin0': this.setVSkin(0); break; case 'vskin1': this.setVSkin(1); break;
      case 'skip': if (this.lock) this.lock.skip = true; else if (this.game) this.game.skipEntrance(); break;
      case 'resume': this.pause(false); break;
      case 'restart': this.pause(false); this.startFight(true); break;
      case 'tomenu': this.leaveOnline(); this.endGame(); this.show('menu'); break;
      case 'retry': this.startFight(true); break;
      case 'next': this.ladderIdx++; this.startFight(true); break;
      case 'again': this.ladderIdx = 0; this.loops = (this.loops || 0) + 1; this.startFight(true); break;
      case 'rematch': if (this.mode !== 'online') this.startFight(true); else if (this.net) { if (this.me === 0) this.hostStart(); else this.net.send({ t: 'again' }); } break;
      case 'copy': navigator.clipboard?.writeText(this.q('.tf-link').value); this.q('.tf-link').select(); break;
      case 'leave': this.leaveOnline(); this.show('menu'); break;
    }
  }

  /* ---------------- character selection ---------------- */
  openSelect() {
    this.cursor = this.mode === 'multi' && this.pickingP === 1 ? (this.picks[0] === 0 ? 1 : 0) : 0;
    if (!this.cardsBuilt) { buildCards(this.q('.tf-cards'), (i) => { this.cursor = i; this.audio.sfx('tick'); this.refreshSelect(); }); this.cardsBuilt = true; }
    this.show('select'); this.refreshSelect();
  }
  taken(i) { return this.mode === 'multi' && this.pickingP === 1 && this.picks[0] === i; }
  refreshSelect() {
    const id = ROSTER[this.cursor], c = CHARACTERS[id];
    this.q('.tf-sel-who').textContent = this.mode === 'multi' ? 'PLAYER ' + (this.pickingP + 1) + ' CHOOSES' : 'CHOOSE YOUR FIGHTER';
    this.q('.tf-sel-hint').textContent = this.mode === 'multi' ? (this.pickingP === 0 ? 'A/D + J · or tap a card' : 'Arrow keys + . · or tap a card') : '← → / A D · Enter = confirm · or tap a card';
    this.qa('.tf-card').forEach((b, i) => { b.classList.toggle('sel', i === this.cursor); b.classList.toggle('taken', this.taken(i)); b.disabled = false; b.querySelector('.tf-card-tag').textContent = this.mode === 'multi' && this.picks[0] === i && this.pickingP === 1 ? 'P1' : (c && i === this.cursor ? '▲' : ''); });
    this.q('.tf-sel-name').textContent = c.name; this.q('.tf-sel-title').textContent = c.title;
    this.q('.tf-sel-moves').innerHTML = (id === 'bram' && this.bvar ? c.beachMoves : c.moves).map((m) => '<li>' + m + '</li>').join('');
    // gekochte skins staan als variant bij hun vechter
    const wallet = new ShopStore(localStorage), mine = ITEMS.filter((i) => i.kind === 'skin' && i.fighter === id && wallet.owns(i.id)), lk = this.q('.tf-looks');
    lk.hidden = !mine.length;
    if (mine.length) {
      const lab = document.createElement('span'); lab.textContent = 'SKIN';
      lk.replaceChildren(lab, ...[null, ...mine].map((it) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tf-btn ghost'; b.dataset.a = 'look:' + (it ? it.id : ''); b.textContent = it ? it.name : 'DEFAULT'; const on = (wallet.data.equip['skin:' + id] || '') === (it ? it.id : ''); b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); return b; }));
    }
    const cb = this.q('.tf-costume'); cb.hidden = (id !== 'hisoka' && id !== 'lia') || (id === 'lia' && wallet.data.equip['skin:lia'] === 'skin-lia-xmas'); cb.textContent = id === 'lia' ? 'COLOR: ' + (this.liaColor ? 'GREEN' : 'RED') + '  (C)' : 'COSTUME: ' + HISOKA_PAL[this.costume].name + '  (C)';
    this.el.style.setProperty('--accent', c.color);
    const lv = this.q('.tf-variants'); lv.hidden = id !== 'liya' && id !== 'chloe' && id !== 'bram'; const cur = id === 'bram' ? this.bvar || 0 : id === 'chloe' ? this.cvar || 0 : this.variant; this.qa('.tf-var').forEach((b, i) => { b.classList.toggle('sel', i === cur); b.setAttribute('aria-pressed', i === cur ? 'true' : 'false'); b.querySelector('span').textContent = id === 'bram' ? ['BASE', 'BEACH'][i] : id === 'chloe' ? ['RED', 'BEACH'][i] : 'KLEURVARIANT ' + (i + 1); b.querySelector('i').style.cssText = `--c1:${(id === 'bram' ? ['#1f213a', '#e8a474'] : id === 'chloe' ? ['#b01024', '#1caab2'] : ['#8a583d', '#27408f'])[i]};--c2:${(id === 'bram' ? ['#7d9ad8', '#1b7fe0'] : id === 'chloe' ? ['#f6f2ea', '#e9c46a'] : ['#8a583d', '#27408f'])[i]}`; });
    const sb = this.q('.tf-skinbtn'); sb.hidden = id !== 'ase'; sb.textContent = 'CHOOSE SKIN: ' + (this.skin ? 'RED' : 'BLUE') + '  (C)';
    const vb = this.q('.tf-vskin'); vb.hidden = id !== 'venom'; vb.querySelectorAll('.tf-vbtn').forEach((b, i) => { b.classList.toggle('sel', i === this.vskin); b.setAttribute('aria-pressed', i === this.vskin ? 'true' : 'false'); });
    const wb = this.q('.tf-weapon'); wb.hidden = id !== 'kael'; wb.textContent = '4TH HIT: ' + this.weapon.toUpperCase() + '  (C)';
    const ok = !this.taken(this.cursor); this.q('[data-a="confirm"]').disabled = !ok; this.q('[data-a="confirm"]').textContent = (this.mode === 'multi' && this.pickingP === 0) ? 'NEXT PLAYER ▸' : this.mode === 'online' ? (this.joinId ? 'JOIN ▸' : 'MAKE INVITE LINK ▸') : 'FIGHT ▸';
  }
  toggleCostume() { if (ROSTER[this.cursor] === 'lia') this.liaColor = this.liaColor ? 0 : 1; else this.costume = this.costume ? 0 : 1; this.audio.sfx('tick'); this.refreshSelect(); }
  toggleWeapon() { this.weapon = this.weapon === 'sword' ? 'pistol' : 'sword'; this.audio.sfx('tick'); this.refreshSelect(); }
  confirmPick() {
    if (this.taken(this.cursor)) return;
    if (this.locked(ROSTER[this.cursor])) { this.audio.sfx('tick'); this.lockHint(); return; }
    this.costumes[this.mode === 'multi' ? this.pickingP : 0] = ROSTER[this.cursor] === 'ase' ? this.skin : ROSTER[this.cursor] === 'liya' ? this.variant : ROSTER[this.cursor] === 'bram' ? this.bvar || 0 : ROSTER[this.cursor] === 'chloe' ? this.cvar || 0 : ROSTER[this.cursor] === 'venom' ? this.vskin : ROSTER[this.cursor] === 'lia' ? (this.liaColor || 0) : this.costume;
    this.weapons[this.mode === 'multi' ? this.pickingP : 0] = this.weapon;
    const slot = this.mode === 'multi' ? this.pickingP : 0, look = new ShopStore(localStorage).loadout(ROSTER[this.cursor]);
    this.looks[slot] = look;
    this.loadPending = true;                                   // alleen direct na het kiezen van een character
    if (ROSTER[this.cursor] === 'lia' && look.skin === 'xmas') this.costumes[slot] = 1;   // Lia Green speelt met de moves van Green
    if (this.mode === 'multi') {
      this.picks[this.pickingP] = this.cursor;
      if (this.pickingP === 0) { this.pickingP = 1; this.cursor = this.cursor === 0 ? 1 : 0; this.refreshSelect(); return; }
      this.startFight(false);
    } else if (this.mode === 'online') { this.picks[0] = this.cursor; this.goOnline(); }
    else { this.picks[0] = this.cursor; this.ladderIdx = 0; this.loops = 0; this.startFight(false); }
  }
  ladder() { const mine = ROSTER[this.picks[0]]; const l = LADDER_DEFAULT.filter((x) => x !== mine); for (const r of ROSTER) if (r !== mine && !l.includes(r)) l.push(r); return l; }

  /* ---------------- online (alleen via uitnodigingslink) ---------------- */
  /** shopOnly-vechters zijn pas speelbaar na aankoop (alleen de eigen keuze; CPU en vriend mogen wel) */
  locked(id) { const need = CHARACTERS[id].shopOnly; return !!need && !new ShopStore(localStorage).owns(need); }
  lockHint() { const b = this.qa('.tf-card')[this.cursor]; if (!b) return; b.dataset.hint = '1'; b.animate?.([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 220 }); }
  myPick() { return { char: ROSTER[this.picks[0]], human: true, costume: this.costumes[0], weapon: this.weapons[0], shop: this.looks[0] || new ShopStore(localStorage).loadout(ROSTER[this.picks[0]]) }; }
  panel(text, link) {
    let p = this.q('.tf-lobby');
    if (!p) { p = document.createElement('div'); p.className = 'tf-lobby'; this.el.appendChild(p); }
    p.innerHTML = '<div class="tf-menu-box"><h2 class="tf-title sm">ONLINE</h2><p class="tf-note"></p>' + (link ? '<input class="tf-link" readonly><button class="tf-btn go" data-a="copy">COPY LINK</button>' : '') + '<button class="tf-btn ghost" data-a="leave">CANCEL</button></div>';
    p.querySelector('.tf-note').textContent = text; if (link) p.querySelector('input').value = link;
    this.screen = 'lobby';
  }
  closePanel() { this.q('.tf-lobby')?.remove(); }
  async goOnline() {
    if (this.net || this.connecting) return;
    this.connecting = true; this.me = this.joinId ? 1 : 0; this.round = 0;
    this.panel(this.joinId ? 'Verbinden…' : 'Link maken…');
    const token = this.token = {};
    const live = () => this.token === token && !this.destroyed;
    try {
      const net = await connect(this.joinId, {
        onLink: (l) => live() && this.panel('Stuur deze link naar je tegenstander en houd dit venster open.', l),
        onOpen: () => { if (live() && this.me === 1) this.net.send({ t: 'hello', pick: this.myPick() }); },
        onData: (m) => live() && this.onNet(m),
        onClose: (why) => { if (!live()) return; this.net = null; this.token = null; this.connecting = false; this.endGame(); this.panel(why); },
      });
      if (live()) this.net = net; else net.close();
    } catch (e) { if (live()) this.panel(e.message); }
    this.connecting = false;
  }
  onNet(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello' && this.me === 0 && !this.guest) { if (!CHARACTERS[m.pick?.char]) return; this.guest = m.pick; this.hostStart(); }
    else if (m.t === 'start' && this.me === 1) this.startOnline(m);
    else if (m.t === 'again' && this.me === 0 && this.result) this.hostStart();
    else if (m.t === 'full') this.panel('Deze kamer is al vol.');
    else if (this.lock) this.lock.receive(m);
  }
  hostStart() {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    const msg = { t: 'start', r: ++this.round, seed, map: crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? 'keyboard' : 'night', players: [this.myPick(), { ...this.guest, human: true }] };
    this.net.send(msg); this.startOnline(msg);
  }
  startOnline(msg) {
    this.closePanel(); this.endGame(true); this.round = msg.r;
    const map = msg.map === 'keyboard' ? 'keyboard' : 'night'; applyMap(map);
    this.lock = new Lockstep(this.me, msg.r, msg.seed, (m) => this.net && this.net.send(m));
    this.game = withRandom(seeded(msg.seed ^ 0x5f3759df), () => new FightGame(msg.players, (n, d) => withRealRandom(() => this.onEvent(n, d)), { entrance: true }));
    this.pickMap(map, () => { this.dress(msg.players.map((p) => cleanLoadout(p.shop))); this.beginGame(); this.q('.tf-pausebtn').hidden = true; });
  }
  leaveOnline() { this.token = null; this.connecting = false; this.guest = null; this.joinId = null; this.net?.close(); this.net = null; this.lock = null; this.closePanel(); if (inviteId()) history.replaceState(null, '', location.pathname); }

  /* ---------------- fight ---------------- */
  /** Eigen loading screen (gekocht en geselecteerd): eerst de balk vol, daarna pas de map. */
  withLoadScreen(chars, looks, go) {
    const key = new ShopStore(localStorage).loadScreen();
    if (!key) { go(); return; }
    this.fightLoad = new FightLoad(this.q('.tf-fightload'), key, fightImages(chars, looks)); this.afterLoad = go;
    this.held.clear(); this.audio.music('silent'); this.show('fightload');
  }
  /** Eerst beide mappen in beeld, dan de keuze; daarna pas het loading screen. */
  pickMap(map, go) {
    applyMap(map);
    this.fightLoad = new MapPick(this.q('.tf-fightload'), stageLayers(), map, () => this.audio.sfx('tick')); this.afterLoad = go;
    this.held.clear(); this.audio.music('silent'); this.show('fightload');
  }
  startFight() {
    this.endGame(true);
    const map = Math.random() < 0.5 ? 'night' : 'keyboard'; applyMap(map);
    let players;
    if (this.mode === 'multi') players = [{ char: ROSTER[this.picks[0]], human: true, costume: this.costumes[0], weapon: this.weapons[0] }, { char: ROSTER[this.picks[1]], human: true, costume: this.costumes[1], weapon: this.weapons[1] }];
    else { const lad = this.ladder(); const diff = DIFFICULTY[Math.min(DIFFICULTY.length - 1, this.ladderIdx + (this.loops || 0))]; const opp = lad[this.ladderIdx % lad.length]; players = [{ char: ROSTER[this.picks[0]], human: true, costume: this.costumes[0], weapon: this.weapons[0] }, { char: opp, human: false, diff, costume: ROSTER[this.picks[0]] === 'hisoka' ? 1 - this.costumes[0] : opp === 'liya' ? Math.floor(Math.random() * 2) : (Math.random() < 0.5 ? 1 : 0) }]; }
    this.game = new FightGame(players, (n, d) => this.onEvent(n, d), { entrance: true });
    this.game.fighters.forEach((f) => { if (!f.human) f.ai = new AI(f.id === 'akuma' ? 'aggressive' : f.id === 'hisoka' ? 'trickster' : f.id === 'kael' ? 'duelist' : f.id === 'ase' ? 'hooper' : f.id === 'venom' ? 'baller' : f.id === 'liya' ? 'climber' : f.id === 'sally' ? 'driver' : f.id === 'mischa' ? 'hollow' : f.id === 'bram' && f.costume ? 'surfer' : 'tactical'); });
    const wallet = new ShopStore(localStorage), looks = players.map((p, i) => (p.human ? this.looks[i] || wallet.loadout(p.char) : null));
    this.pickMap(map, () => this.withLoadScreen(players.map((p) => p.char), looks, () => this.launchFight(players, looks)));
  }
  launchFight(players, looks) {
    const wallet = new ShopStore(localStorage); this.dress(players.map((p, i) => (p.human ? this.looks[i] || wallet.loadout(p.char) : null)));
    this.beginGame();
  }
  /** Cosmetica uit de shop: alleen voor het tekenen, de simulatie kijkt er niet naar. */
  dress(list) {
    const off = !new ShopStore(localStorage).data.fx;
    // een gekochte hit-VFX vervangt de eigen VFX van de vechter; zonder (of met effecten uit) blijft de eigen VFX
    this.game.fighters.forEach((f, i) => { f.shop = list[i] ? { ...list[i], fxOff: off, replaceFx: !!list[i].spark && !off } : null; f.vfxOn = null; f.vfxKey = null; });
    this.renderer.cos.clear(); this.renderer.cos.off = off; this.renderer.vfx.clear(); this.renderer.vfx.off = off; this.renderer.scy.list = []; this.renderer.pets.clear();
  }
  beginGame() {
    this.hud.setup(this.game.fighters); this.result = null; this.resultT = 0; this.acc = 0; this.held.clear();
    this.setupTouch(); this.show('game'); this.audio.unlock(); this.audio.music('battle'); this.paused = false;
    this.q('.tf-pausebtn').hidden = false; this.syncEntranceUi();
    this.showLoadscreen();
  }
  /** Gekocht en geselecteerd loading screen: het gevecht wacht tot het klaar is. */
  showLoadscreen() {
    const pending = this.loadPending; this.loadPending = false;
    if (!pending || !new ShopStore(localStorage).data.equip.loadscreen) return;
    this.loadscreen?.destroy();
    this.loadscreen = new LoadScreen(this.el, () => { this.loadscreen = null; this.held.clear(); this.last = performance.now(); });
  }
  setupTouch() {
    if (this.touch) { this.touch.destroy(); this.touch = null; }
    if (this.touchMode) { this.touch = new TouchControls(this.q('.tf-stage'), () => this.localFighter(), () => this.game); this.el.classList.add('tf-touchmode'); } else this.el.classList.remove('tf-touchmode');
  }
  localFighter() {
    if (!this.game) return null;
    if (this.mode !== 'online') return this.game.fighters[0];
    const lock = this.lock; return Object.assign(Object.create(this.game.fighters[this.me]), { press: (k) => lock && lock.presses.push(k) });
  }
  endGame(keepScreen) {
    this.loadscreen?.destroy(); this.loadscreen = null;
    this.lock = null;
    const skip = this.q('.tf-skip'); if (skip) skip.hidden = true; this.el.classList.remove('tf-entrance');
    const notice = this.q('.tf-notice'); if (notice) { notice.hidden = true; notice.textContent = ''; }
    this.game = null; this.result = null; this.paused = false; this.audio.music('silent');
    if (this.touch) { this.touch.destroy(); this.touch = null; }
    this.el.classList.remove('tf-touchmode');
  }
  pause(on) {
    if (this.mode === 'online' || this.loadscreen) return;   // online en tijdens het loading screen niet pauzeren
    if (!this.game || this.game.state === 'over' || this.screen === 'result') return;
    if (on && this.paused) return; this.paused = on; if (on) { this.show('pause'); if (this.audio.ctx) this.audio.ctx.suspend(); } else { this.show('game'); if (this.audio.ctx) this.audio.ctx.resume(); this.last = performance.now(); }
  }

  onEvent(n, d) {
    const A = this.audio; if (this.destroyed) return;
    switch (n) {
      case 'kb': A.sfx(d); break; case 'go': A.sfx('go'); break; case 'jump': A.sfx('jump'); break; case 'land': break;
      case 'swing': { const mv = d.id; const m = { punchLight: 'punch', punchHeavy: 'punchHeavy', kick: 'kick', comboFinish: 'kickHeavy', kael1: 'punch', kael2: 'punch', kael3: 'punchHeavy', kaelSword: 'sword', kaelPistol: 'kReload', shadowSlash: 'sword', demonRush: 'rush', shadowThrow: 'throw', cardFlick: 'card', cardSlash: 'slice', bungeeGum: 'gum', lia1: 'punch', lia2: 'punch', lia3: 'punchHeavy', liaUp: 'punchHeavy', liaLeap: 'jump', sa1: 'slSwish', sa2: 'slSwish', sa3: 'slSwish', sa4: 'slSwish', sa5: 'slSwish', sa6: 'slSwish', sa7: 'slSwish', sa8: 'slSpin', mj1: 'slSwish', mj2: 'slSwish', mj3: 'slSwish', mj4: 'slSwish', mj7: 'slSwish', mj8: 'slSpin', mh1: 'slSwish', mh2: 'slSwish', mh3: 'slSwish', mh4: 'slSwish', mh5: 'slSpin', mh6: 'slSpin', miDash: 'slSpin', brb1: 'bbSwing', brb2: 'bbSwing', brb3: 'bbSwing', brb4: 'bbSwing', brb5: 'bbSwing', brb6: 'bbSwing' }[mv]; if (m) A.sfx(m); break; }
      case 'hit': this.renderer.cos.hit(d.att, d.v, d.move, d.tier); A.sfx(d.move.sfx && d.move.sfx !== 'knifeHit' ? 'hit' : 'knifeHit'); if (d.speed > 330 || d.tier === 'strong') A.sfx('knock'); break;
      case 'liyaSfx': A.sfx('liya_' + d.k); break;
      case 'noteOpen': A.sfx('noteOpen'); break; case 'scribble': A.sfx('scribble'); break; case 'noteHit': case 'stunned': A.sfx('stun'); break;
      case 'heal': A.sfx('heal'); break; case 'ko': case 'koBlast': A.sfx('ko'); break; case 'respawn': A.sfx('respawn'); break;
      case 'teleport': A.sfx('teleport'); break; case 'rush': break;
      case 'tpWarn': A.sfx('tpWarn'); break;
      case 'gumShot': case 'gumRecover': A.sfx('gum'); break; case 'gumHit': A.sfx('gumHit'); break; case 'gumSnap': A.sfx('gumSnap'); break;
      case 'trapSet': A.sfx('trapSet'); break; case 'trapTrigger': A.sfx('trapTrigger'); break;
      case 'rfStart': A.sfx('rfStart'); break; case 'rfCard': A.sfx('card'); break; case 'rfGum': A.sfx('gum'); break; case 'rfSnap': A.sfx('gumSnap'); break;
      case 'rfFlip': A.sfx('rfFlip'); break; case 'rfBanner': A.sfx('rfBanner'); break; case 'rfWind': A.sfx('wrath'); break; case 'rfSmash': A.sfx('rfSmash'); break; case 'rfBow': A.sfx('heal'); break;
      case 'sfx': A.sfx(d); break;
      case 'liaSmash': A.sfx('rfSmash'); break;
      case 'finisherStart': A.music('silent'); break;
      case 'heartbeat': A.sfx('heartbeat'); break; case 'koThud': A.sfx('thud'); break;
      case 'laugh': A.laugh(4.4); break; case 'victory': A.sfx('victory'); break;
      case 'wrathCharge': case 'wrathHit': A.sfx('wrath'); break; case 'sigil': A.sfx(d.cine ? 'sigil' : (this.game && this.game.cine && this.game.cine.kind === 'voidExecution' ? 'void' : 'sigil')); break;
      case 'voidStart': A.sfx('void'); break; case 'voidSlash': A.sfx('voidSlash'); break; case 'voidBlast': A.sfx('voidBlast'); break;
      case 'kReach': case 'kReload': case 'kSlash': case 'kShot': case 'kGrab': case 'kSpin': case 'kSlam': case 'kMoon': case 'kHowl': case 'kBurst': case 'kFlap': case 'kLand': A.sfx(n); break;
      case 'asePull': case 'aseBounce': case 'aseGrab': case 'aseShoot': case 'aseDunk': case 'aseScore': case 'aseRim': case 'aseBlock': case 'aseSteal': case 'aseTackle': case 'aseTackleHit': case 'aseSwing': case 'aseThrow': case 'aseSpecial': case 'aseSpecialHit': case 'aseSpecialMiss': case 'fatalityMoon': case 'fatalityChain': case 'fatalityBoom': case 'fatalityWord': A.sfx(n); break;
      case 'vSwing': A.sfx('vSwing'); break; case 'vUpper': A.sfx('vUpper'); break; case 'vHoop': A.sfx('vHoop'); break; case 'vBall': A.sfx('vBall'); break;
      case 'vDunk': A.sfx('vDunk'); break; case 'vBounce': A.sfx('vBounce'); break; case 'vSweep': A.sfx('vSweep'); break; case 'vSweepHit': A.sfx('vSweepHit'); break;
      case 'vBlocked': A.sfx('vBlocked'); break; case 'vReach': case 'vGrab': case 'vUltGrab': A.sfx('vGrab'); break; case 'vSpin': A.sfx('vSpin'); break; case 'vDive': A.sfx('vDive'); break;
      case 'vLights': A.sfx('vLights'); break; case 'vSpot': A.sfx('vSpot'); break; case 'vJumpIn': A.sfx('vJumpIn'); break; case 'vLand': A.sfx('vLand'); break; case 'vName': A.sfx('vName'); break;
      case 'vUltStart': A.music('silent'); A.sfx('vUltStart'); break; case 'vUltShake': A.sfx('vUltShake'); break; case 'vGrow': A.sfx('vGrow'); break; case 'vThrow': A.sfx('vThrow'); break;
      case 'vBoard': A.sfx('vBoard'); break; case 'vStep': A.sfx('vStep'); break; case 'vLeap': A.sfx('vLeap'); break; case 'vCatch': A.sfx('vCatch'); break;
      case 'vUltSlam': case 'vUltBlast': A.sfx('vUltSlam'); break; case 'vWord': A.sfx('vWord'); break; case 'vWins': A.sfx('vWins'); break;
      case 'fatalityStart': A.music('silent'); break;
      case 'over': this.onOver(d); break;
    }
  }

  onOver(res) {
    const me = this.game.fighters[this.mode === 'online' ? this.me : 0]; const bySingle = this.mode === 'single';
    this.resultT = 0; this.result = { res, win: res.winner === me, single: bySingle };
    // munten: één keer per gevecht (lokale multiplayer: meedoen telt als winst)
    this.result.coins = new ShopStore(localStorage).reward(this.mode === 'multi' || res.winner === me);
    this.audio.music('silent');
    const delay = res.how === 'finisher' ? (res.winner.id === 'taiga' ? 900 : 1500) : 900;
    this.later(() => this.showResult(), delay);
  }
  showResult() {
    if (!this.game || !this.result) return; const { res, win, single } = this.result, box = this.q('.tf-result-box');
    const title = this.q('.tf-res-title'), sub = this.q('.tf-res-sub'), act = this.q('.tf-res-actions');
    const lad = this.ladder(), more = this.ladderIdx + 1 < lad.length;
    let btns = '';
    if (single && !win) { title.textContent = 'GAME OVER'; sub.textContent = res.loser.name + ' was defeated by ' + res.winner.name; btns = '<button class="tf-btn" data-a="retry">TRY AGAIN</button><button class="tf-btn ghost" data-a="tomenu">MAIN MENU</button>'; box.dataset.kind = 'over'; this.audio.sfx('gameover'); }
    else if (single) { title.textContent = more ? 'VICTORY' : 'ALL FIGHTS WON'; sub.textContent = res.winner.name + ' defeats ' + res.loser.name + (more ? ' — next: ' + CHARACTERS[lad[this.ladderIdx + 1]].name : ''); btns = (more ? '<button class="tf-btn go" data-a="next">NEXT FIGHT ▸</button>' : '<button class="tf-btn go" data-a="again">PLAY AGAIN (HARDER) ▸</button>') + '<button class="tf-btn ghost" data-a="tomenu">MAIN MENU</button>'; box.dataset.kind = 'win'; if (res.how !== 'finisher') this.audio.sfx('victory'); }
    else { title.textContent = 'VICTORY'; sub.textContent = 'P' + (res.winner.slot + 1) + ' · ' + res.winner.name + ' wins!'; btns = '<button class="tf-btn go" data-a="rematch">REMATCH ▸</button><button class="tf-btn ghost" data-a="tomenu">MAIN MENU</button>'; box.dataset.kind = 'win'; if (res.how !== 'finisher') this.audio.sfx('victory'); }
    if (res.how === 'finisher' && res.winner.id === 'ase') title.textContent = 'ASE WINS!';
    if (res.how === 'finisher' && res.winner.id === 'venom') title.textContent = 'VENOM WINS!';
    if (res.how === 'finisher' && res.winner.id === 'liya') title.textContent = 'LIYA WINS!';
    if (res.how === 'finisher' && (res.winner.id === 'aya')) title.textContent = 'AYA WINS!';
    if (res.how === 'finisher' && res.winner.id === 'sally') title.textContent = 'SALLY WINS!';
    if (res.how === 'finisher' && res.winner.id === 'bram' && res.winner.costume) title.textContent = 'BRAM WINS!';
    act.innerHTML = btns; this.earned(this.result.coins); this.show('result'); this.focusFirst('.tf-result-box .tf-res-actions');
    this.later(() => { const b = act.querySelector('.tf-btn'); if (b) b.focus({ preventScroll: true }); }, 60);
  }

  /** Verdiende munten op het resultaatscherm, met muntjes die naar het bedrag vliegen. */
  earned(n) {
    let line = this.q('.tf-earn');
    if (!line) { line = document.createElement('div'); line.className = 'tf-earn'; this.q('.tf-res-sub').after(line); }
    line.innerHTML = '<i></i>+' + Number(n) + ' coins';
    if (this.reduced || !line.animate) return;
    for (let i = 0; i < 12; i++) this.later(() => {
      if (!line.isConnected || this.screen !== 'result') return;
      const r = line.getBoundingClientRect(), c = document.createElement('span'); c.className = 'tf-coinfly';
      c.style.left = (r.left + r.width / 2 - 9) + 'px'; c.style.top = (r.top + r.height / 2 - 9) + 'px'; this.el.appendChild(c);
      const dx = (Math.random() - 0.5) * 420, dy = 160 + Math.random() * 200;
      c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0,0) scale(.6)' }], { duration: 650, easing: 'cubic-bezier(.3,.1,.3,1)' }).onfinish = () => { c.remove(); if (i % 3 === 0) this.audio.tone(1760, 0.05, { vol: 0.05 }); };
    }, 120 + i * 45);
  }

  /* ---------------- input ---------------- */
  syncEntranceUi() {
    const on = !!(this.game && this.game.state === 'entrance');
    const b = this.q('.tf-skip'); if (b.hidden === on) b.hidden = !on;
    this.el.classList.toggle('tf-entrance', on);
  }
  onKey(e, down) {
    if (this.destroyed) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;                       // browsersneltoetsen blijven werken
    const code = e.code;
    if (this.loadscreen) { e.stopImmediatePropagation(); e.preventDefault(); if (!down) this.held.delete(code); else if (code === 'Escape') this.act('tomenu'); return; }
    if (this.screen === 'shop') { e.stopImmediatePropagation(); if (down) this.shop?.key(e); return; }   // typen, Tab en Enter blijven normaal werken
    e.stopImmediatePropagation(); if (e.cancelable && (code.startsWith('Arrow') || code === 'Space' || code === 'Tab' || code.startsWith('Key') || code === 'Enter' || code === 'Escape' || /Slash|Quote|Period|Comma|Semicolon/.test(code))) {
      if (!(code === 'Enter' && e.target && e.target.closest && e.target.closest('button') && this.screen !== 'select')) e.preventDefault();
    }
    if (!down) { this.held.delete(code); return; }
    if (e.repeat) return;
    this.held.add(code); this.audio.unlock();
    if (this.screen === 'lobby') { if (code === 'Escape') this.act('leave'); return; }
    if (this.mode === 'online' && this.screen === 'game') {
      if (this.game && this.game.state === 'entrance' && (code === 'Escape' || code === 'Enter' || code === 'Space')) { if (this.lock) this.lock.skip = true; }
      else if (code === 'Escape') this.act('tomenu');
      else this.gameKey(code);
      return;
    }
    if (this.screen === 'game' && this.game && this.game.state === 'entrance' && (code === 'Escape' || code === 'Enter' || code === 'Space')) { this.game.skipEntrance(); return; }
    if (code === 'Escape' || (code === 'KeyP' && this.screen === 'game')) {
      if (this.screen === 'game') this.pause(true); else if (this.screen === 'pause') this.pause(false); else if (this.screen === 'select') { if (this.skinOpen) this.closeSkin(); else this.act('back'); } else if (this.screen === 'menu') this.exit(); return;
    }
    if (this.screen === 'select') return this.selectKey(code);
    if (this.screen === 'menu' || this.screen === 'pause' || this.screen === 'result') return this.menuKey(code, e);
    if (this.screen === 'game' && this.game && !this.paused) this.gameKey(code);
  }
  menuKey(code, e) {
    const sc = this.q('.tf-screen.on[data-s="' + this.screen + '"]') || this.el; const btns = [...sc.querySelectorAll('.tf-btn:not([disabled]), .xm-btn')]; if (!btns.length) return;
    const i = btns.indexOf(document.activeElement);
    if (code === 'ArrowDown' || code === 'KeyS') { btns[(i + 1 + btns.length) % btns.length].focus(); this.audio.sfx('tick'); }
    else if (code === 'ArrowUp' || code === 'KeyW') { btns[(i - 1 + btns.length) % btns.length].focus(); this.audio.sfx('tick'); }
    else if (code === 'Enter' || code === 'Space' || code === 'KeyJ') { const b = i >= 0 ? btns[i] : btns[0]; b.click(); }
  }
  selectKey(code) {
    const n = ROSTER.length; const P2 = this.mode === 'multi' && this.pickingP === 1;
    const L = P2 ? ['ArrowLeft'] : ['ArrowLeft', 'KeyA'], Rr = P2 ? ['ArrowRight'] : ['ArrowRight', 'KeyD'];
    if (code === 'KeyC' && (ROSTER[this.cursor] === 'hisoka' || ROSTER[this.cursor] === 'lia')) return this.toggleCostume();
    if (this.skinOpen) {
      if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') { this.skinPick = this.skinPick ? 0 : 1; this.audio.sfx('tick'); this.refreshSkin(); }
      else if (code === 'Enter' || code === 'Space' || code === 'KeyJ') this.act('skinconfirm');
      return;
    }
    if (code === 'KeyC' && ROSTER[this.cursor] === 'venom') return this.setVSkin(this.vskin ? 0 : 1);
    if (code === 'KeyC' && ROSTER[this.cursor] === 'ase') return this.openSkin();
    if (code === 'KeyC' && ROSTER[this.cursor] === 'liya') return this.setVariant((this.variant + 1) % 2);
    if (code === 'KeyC' && ROSTER[this.cursor] === 'bram') return this.setVariant(this.bvar ? 0 : 1);
    if (code === 'KeyC' && ROSTER[this.cursor] === 'chloe') return this.setVariant(this.cvar ? 0 : 1);
    if (code === 'KeyC' && ROSTER[this.cursor] === 'kael') return this.toggleWeapon();
    if (L.includes(code)) { this.cursor = (this.cursor - 1 + n) % n; this.audio.sfx('tick'); this.refreshSelect(); }
    else if (Rr.includes(code)) { this.cursor = (this.cursor + 1) % n; this.audio.sfx('tick'); this.refreshSelect(); }
    else if (code === 'Enter' || code === 'Space' || (P2 ? code === 'Period' : code === 'KeyJ')) this.confirmPick();
  }
  keymapsFor(slot) { if (this.mode === 'online') return [KEYMAPS[0], KEYMAP_SOLO_EXTRA]; const maps = [KEYMAPS[slot]]; if (this.mode === 'single' && slot === 0) maps.push(KEYMAP_SOLO_EXTRA); return maps; }
  clickIchi(e) {
    const game = this.game; if (this.screen !== 'game' || !game) return;
    const r = this.cv.getBoundingClientRect(), cam = game.cam;
    const wx = ((e.clientX - r.left) / r.width * W - W / 2) / cam.zoom + cam.x, wy = ((e.clientY - r.top) / r.height * H - H / 2) / cam.zoom + cam.y;
    if (game.fighters.some((f) => f.human && mischaPrompt(f) && f.mi && Math.abs(wx - f.mi.x) < 24 && Math.abs(wy - (f.mi.y - 8 + (ARENA.depth ? offY(f.mi.x, f.z) : 0))) < 26)) this.gameKey(KEYMAPS[0].kick[0]);
  }
  gameKey(code) {
    if (this.mode === 'online') { if (ARENA.depth && (code === 'KeyW' || code === 'ArrowUp')) return; for (const m of this.keymapsFor(0)) for (const a of ACTIONS) if (m[a] && m[a].includes(code)) this.lock?.presses.push(PRESS[a]); return; }
    this.game.fighters.forEach((f, slot) => {
      if (!f.human) return;
      // op CLACK CITY zijn W / pijl-omhoog diepte; springen = Space (P2: rechter Shift of Numpad 0)
      if (ARENA.depth && this.mode === 'multi' && slot === 1 && (code === 'ShiftRight' || code === 'Numpad0')) f.press('jump');
      for (const m of this.keymapsFor(slot)) for (const a of ACTIONS) if (m[a] && m[a].includes(code) && !(ARENA.depth && (code === 'KeyW' || code === 'ArrowUp'))) f.press(PRESS[a]);
    });
  }
  depthInput(slot) {
    if (!ARENA.depth) return 0;
    let z = 0;
    for (const m of this.keymapsFor(slot)) { if (m.up.some((c) => c !== 'Space' && this.held.has(c))) z = -1; if (m.down.some((c) => this.held.has(c))) z = 1; }
    if (this.touch && slot === 0 && Math.abs(this.touch.y || 0) > 0.5) z = Math.sign(this.touch.y);
    return z;
  }
  localInput() {
    let x = 0, down = false;
    for (const m of this.keymapsFor(0)) { if (m.left.some((c) => this.held.has(c))) x -= 1; if (m.right.some((c) => this.held.has(c))) x += 1; if (m.down.some((c) => this.held.has(c))) down = true; }
    if (this.touch) { if (Math.abs(this.touch.x) > Math.abs(x)) x = this.touch.x; down = down || this.touch.down; }
    return { x: Math.max(-1, Math.min(1, x)), z: this.depthInput(0), down };
  }
  pollInput() {
    const g = this.game; if (!g) return;
    g.fighters.forEach((f, slot) => {
      if (!f.human) return; let x = 0, down = false;
      for (const m of this.keymapsFor(slot)) { if (m.left.some((c) => this.held.has(c))) x -= 1; if (m.right.some((c) => this.held.has(c))) x += 1; if (m.down.some((c) => this.held.has(c))) down = true; }
      if (slot === 0 && this.touch) { if (Math.abs(this.touch.x) > Math.abs(x)) x = this.touch.x; down = down || this.touch.down; }
      f.in.x = Math.max(-1, Math.min(1, x)); f.in.down = down; f.in.z = this.depthInput(slot);
    });
  }

  /* ---------------- loop ---------------- */
  frame(now) {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame((t) => this.frame(t));
    const last = this.last || now; let dt = Math.min(0.25, (now - last) / 1000); this.last = now;
    this.previewT += dt;
    if (this.screen === 'fightload') { if (this.fightLoad && this.fightLoad.step(Math.min(dt, 0.1))) { const go = this.afterLoad; this.fightLoad = null; this.afterLoad = null; go(); } }
    else if (this.screen === 'loading') this.drawLoading(this.previewT);
    else if (this.screen === 'menu') this.drawSnow(this.previewT);
    else if (this.screen === 'select') { this.drawBg(this.previewT); this.drawCards(this.previewT); }
    else if (this.loadscreen) this.loadscreen.draw(Math.min(0.05, dt));
    else if (this.game) {
      if (this.mode === 'online') {
        if (this.lock) {
          this.lock.advance(this.game, dt, this.localInput());
          if (this.lock.desync) { this.leaveOnline(); this.endGame(); this.panel('De twee spellen liepen niet meer gelijk. Maak een nieuwe link.'); return; }
          this.acc = this.lock.acc;
        }
      } else if (!this.paused) { this.acc = (this.acc || 0) + dt; this.pollInput(); let n = 0; while (this.acc >= STEP && n < 6) { this.game.step(STEP); this.acc -= STEP; n++; if (n === 1) this.clearEdges(); } if (n >= 6) this.acc = 0; }
      this.renderer.low = this.lowEnd;
      this.renderer.draw(this.game, this.paused ? 1 : Math.min(1, (this.acc || 0) / STEP), this.paused ? 0 : dt);
      this.hud.update(this.game); this.syncEntranceUi(); if (this.touch) this.touch.refresh(this.game.fighters[this.mode === 'online' ? this.me : 0], this.game);
      this.perf(dt);
    }
  }
  clearEdges() { /* buffers verlopen vanzelf (0,12 s); niets nodig */ }
  perf(dt) {
    this.fpsA = (this.fpsA || 0) * 0.95 + dt * 0.05; this.lowEnd = this.fpsA > 1 / 38;
    const r = this.renderer; if (!r) return;
    const top = this.touchMode ? 2 : SS, floor = Math.min(2, top);      // nooit onder 2x: op 1x wordt elk character blokkerig
    if (this.lowEnd && r.ss > floor) { if (++this.slowFrames > 240) { r.setScale(r.ss - 1); this.slowFrames = 0; this.goodFrames = 0; this.drops = (this.drops || 0) + 1; this.fpsA = 1 / 60; } } else this.slowFrames = 0;
    if (!this.lowEnd && r.ss < top && (this.drops || 0) < 3) { if ((this.goodFrames = (this.goodFrames || 0) + 1) > 360) { r.setScale(r.ss + 1); this.goodFrames = 0; this.fpsA = 1 / 60; } }   // herstellen zodra het weer soepel loopt
  }

  drawLoading(t) {
    const cv = this.q('.tf-load-cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#05030d'); gr.addColorStop(0.7, '#1d0c2a'); gr.addColorStop(1, '#55143c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.18; g.fillStyle = '#c4101e'; g.beginPath(); g.arc(340, 90, 78 + Math.sin(t * 2) * 3, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#e9dccb'; g.beginPath(); g.arc(340, 90, 52, 0, 7); g.fill();
    for (let i = 0; i < 40; i++) { const x = (i * 71 + t * 14) % 480, y = 270 - ((i * 37 + t * (14 + (i % 5) * 4)) % 290); g.fillStyle = i % 3 ? '#ff3a4a' : '#7a2a5a'; g.fillRect(x, y, 1 + (i % 3 === 0), 1 + (i % 3 === 0)); }
    g.fillStyle = '#0a070f'; g.fillRect(0, 232, 480, 40); g.fillStyle = '#c4101e'; g.fillRect(0, 232, 480, 1);
    g.save(); g.translate(150, 238); g.scale(5, 5); drawFighter(g, 'taiga', 'idle', t, 0, 0, 1); g.restore();
    g.save(); g.translate(300, 238); g.scale(2.6, 2.6); drawFighter(g, 'hisoka', 'idle', t + 2, 0, 0, -1, { costume: 0 }); g.restore();
    g.save(); g.globalAlpha = 0.85; g.translate(228, 238); g.scale(2.4, 2.4); drawFighter(g, 'akuma', 'idle', t + 1, 0, 0, -1); g.restore();
  }
  drawBg(t) {
    const cv = this.q('.tf-screen.on .tf-bg-cv'); if (!cv) return; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#05030d'); gr.addColorStop(1, '#3d1238'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e9dccb'; g.globalAlpha = 0.9; g.beginPath(); g.arc(240, 70, 40, 0, 7); g.fill(); g.globalAlpha = 1;
    for (let i = 0; i < 30; i++) { g.fillStyle = i % 3 ? '#ff3a4a' : '#7a2a5a'; g.fillRect((i * 83 + t * 9) % 480, 270 - ((i * 41 + t * (10 + i % 6 * 3)) % 290), 1, 1); }
  }
  drawCards(t) {
    this.qa('.tf-card canvas').forEach((cv, i) => { const id = ROSTER[i], sel = i === this.cursor; cv.parentElement.classList.toggle('tf-locked', this.locked(id)); const skin = new ShopStore(localStorage).loadout(id).skin; drawPreview(cv, id, t + i, 4, 'idle', id === 'lia' && skin === 'xmas' ? 1 : id === 'hisoka' ? this.costume : id === 'ase' ? this.skin : id === 'liya' ? this.variant : id === 'venom' ? this.vskin : id === 'lia' ? this.liaColor || 0 : id === 'bram' ? this.bvar || 0 : id === 'chloe' ? this.cvar || 0 : 0, skin); });
    if (this.skinOpen) this.qa('.tf-skin canvas').forEach((cv, i) => { cv.dataset.skin = i; drawPreview(cv, 'ase', t, 3.6, i === this.skinPick ? 'win' : 'idle', i); });
  }

  /* ---------------- exit (clean everything up) ---------------- */
  exit() { if (this.destroyed) return; this.destroy(); const r = this.resolve; this.resolve = null; r && r('exit'); }
  destroy() {
    if (this.destroyed) return; this.destroyed = true;
    this.shop?.destroy(); this.shop = null; cancelAnimationFrame(this.raf); clearInterval(this.tipTimer); this.timers.forEach(clearTimeout); this.timers = [];
    for (const [t, ev, fn, o] of this.cbs) t.removeEventListener(ev, fn, o); this.cbs = [];
    if (this.touch) { this.touch.destroy(); this.touch = null; }
    this.leaveOnline(); this.audio.destroy(); this.game = null; this.renderer = null;
    if (this.el) this.el.remove(); document.body.classList.remove('tf-open');
    if (this.root) { this.root.inert = false; this.root.removeAttribute('aria-hidden'); }
  }
}
