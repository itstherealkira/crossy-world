// Taiga · THE LAST NIGHT — DOM screens (loading, menu, selection, HUD, pause, end screens). Own design, separate from the MAGGS selection.
import { CHARACTERS, ROSTER, TIPS, MOVES, COMBAT } from './taiga-fighter-config.js';
import { drawFighter, drawPortrait, drawKaelRef, HISOKA_PAL } from './taiga-fighter-render.js';

export const TEMPLATE = `
<div class="tf-screen tf-loading" data-s="loading">
  <canvas class="tf-load-cv" width="480" height="270"></canvas>
  <div class="tf-load-ui"><div class="tf-kicker">TAIGA</div><h1 class="tf-title">THE LAST NIGHT</h1>
    <div class="tf-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="tf-load-txt">Loading…</div><div class="tf-tip"></div></div>
</div>
<div class="tf-screen tf-menu" data-s="menu"><div class="xm-back"></div><div class="xm-stage">
  <button type="button" class="xm-btn" data-a="single" aria-label="Singleplayer: defeat every rival, one by one" style="left:488px;top:378px;width:606px;height:122px;--bx:-488px;--by:-378px"></button>
  <button type="button" class="xm-btn" data-a="multi" aria-label="Multiplayer: online, invite a friend with a link" style="left:490px;top:512px;width:598px;height:120px;--bx:-490px;--by:-512px"></button>
  <label class="xm-vol"><input type="range" min="0" max="1" step="0.05" aria-label="Volume"></label>
  <button type="button" class="xm-btn" data-a="shop" aria-label="Shop" style="left:540px;top:695px;width:502px;height:98px;--bx:-540px;--by:-695px"></button>
  <button type="button" class="xm-btn" data-a="exit" aria-label="Back to Maggs" style="left:540px;top:808px;width:502px;height:92px;--bx:-540px;--by:-808px"></button>
  </div><canvas class="xm-snow"></canvas></div>
<div class="tf-screen tf-fightload-screen" data-s="fightload" role="status" aria-label="Loading the fight"><canvas class="tf-fightload" style="position:fixed;inset:0;width:100vw;height:100dvh;object-fit:fill;z-index:100"></canvas></div>
  <div class="tf-screen tf-shop" data-s="shop"></div>
<div class="tf-screen tf-select" data-s="select"><canvas class="tf-bg-cv" width="480" height="270"></canvas>
  <div class="tf-sel-head"><div class="tf-sel-who"></div><div class="tf-sel-hint"></div></div>
  <div class="tf-cards"></div>
  <div class="tf-sel-info"><h2 class="tf-sel-name"></h2><div class="tf-sel-title"></div><div class="tf-variants" hidden><h3>CHOOSE COLOR VARIANT</h3><div class="tf-vrow"><button class="tf-var" data-a="var0" data-i="0"><i style="--c1:#8a583d;--c2:#8a583d"></i><span>KLEURVARIANT 1</span></button><button class="tf-var" data-a="var1" data-i="1"><i style="--c1:#27408f;--c2:#27408f"></i><span>KLEURVARIANT 2</span></button></div></div><ul class="tf-sel-moves"></ul><div class="tf-looks" hidden role="group" aria-label="Skin from the shop"></div><button class="tf-btn ghost tf-skinbtn" data-a="skin" hidden>CHOOSE SKIN</button><button class="tf-btn ghost tf-costume" data-a="costume" hidden>COSTUME: HUNTER EXAM  (C)</button><button class="tf-btn ghost tf-costume tf-weapon" data-a="weapon" hidden>4TH HIT: SWORD  (C)</button><div class="tf-vskin" hidden role="group" aria-label="Venom clothing variant"><span class="tf-vlab">CLOTHING (C)</span><button class="tf-vbtn red" data-a="vskin0" aria-pressed="true">RED HAIR</button><button class="tf-vbtn green" data-a="vskin1" aria-pressed="false">GREEN &amp; BLACK</button></div></div>
  <div class="tf-sel-actions"><button class="tf-btn ghost" data-a="back">◂ BACK</button><button class="tf-btn go" data-a="confirm">CONFIRM ▸</button></div>
<div class="tf-skinpanel" hidden role="dialog" aria-label="Choose skin"><div class="tf-skinbox"><h2>CHOOSE SKIN</h2><div class="tf-skins">
    <button class="tf-skin" data-a="skin0" data-i="0"><canvas width="240" height="380"></canvas><span>SKIN 1 · BLUE</span></button>
    <button class="tf-skin" data-a="skin1" data-i="1"><canvas width="240" height="380"></canvas><span>SKIN 2 · RED</span></button></div>
    <div class="tf-skinact"><button class="tf-btn ghost" data-a="skinclose">CANCEL</button><button class="tf-btn go" data-a="skinconfirm">CONFIRM SKIN</button></div></div></div>
</div>
<div class="tf-screen tf-game" data-s="game">
  <div class="tf-stage"><canvas class="tf-cv" width="480" height="270"></canvas><div class="tf-hud"></div><button class="tf-pausebtn" aria-label="Pause">❚❚</button><button class="tf-skip" data-a="skip" hidden>SKIP ▸▸ <small>Esc · Enter</small></button><div class="tf-notice" role="status" hidden></div><div class="tf-hudtouch"></div></div>
  <div class="tf-rotate">Rotate your phone to landscape for the best experience ↻</div>
</div>
<div class="tf-screen tf-pause" data-s="pause"><div class="tf-menu-box"><h2 class="tf-title sm">PAUSED</h2>
  <button class="tf-btn" data-a="resume">RESUME</button><button class="tf-btn" data-a="restart">RESTART</button><button class="tf-btn" data-a="tomenu">MAIN MENU</button>
  <label class="tf-vol">VOLUME <input type="range" min="0" max="1" step="0.05" aria-label="Volume"></label>
  <p class="tf-note controls"></p></div></div>
<div class="tf-screen tf-result" data-s="result"><div class="tf-result-box"><h1 class="tf-res-title"></h1><div class="tf-res-sub"></div>
  <div class="tf-res-actions"></div></div></div>
`;

export function randomTip() { return TIPS[Math.floor(Math.random() * TIPS.length)]; }

/* ---------------- HUD ---------------- */
export class Hud {
  constructor(host) {
    this.host = host; this.panels = []; this.cache = [];
    host.innerHTML = '';
  }
  setup(fighters) {
    this.host.innerHTML = ''; this.panels = []; this.cache = [];
    fighters.forEach((f, i) => {
      const p = document.createElement('div'); p.className = 'tf-p tf-p' + i;
      p.innerHTML = '<canvas width="' + (f.id === 'hisoka' ? 128 : 64) + '" height="' + (f.id === 'hisoka' ? 128 : 64) + '" class="tf-por"></canvas><div class="tf-pi"><div class="tf-pn"><span class="tf-pname"></span><span class="tf-ptag">' + (f.human ? 'P' + (i + 1) : 'CPU') + '</span></div>' +
        '<div class="tf-pct">0%</div><div class="tf-hp"><i></i><b class="tf-mark" title="160%: from here hits launch you far"></b></div><div class="tf-stocks"></div><div class="tf-cds"></div></div>';
      p.querySelector('.tf-pname').textContent = f.name;
      drawPortrait(p.querySelector('.tf-por'), f.id, i === 0 ? 1 : -1, f.costume, f.shop && f.shop.skin);
      const cds = p.querySelector('.tf-cds'), kit = f.def.kit, chips = {};
      if (f.id === 'kael') {
        const ab = (cls, key, label) => { const c = document.createElement('span'); c.className = 'tf-ab ' + cls; c.innerHTML = '<b>' + key + '</b><small>' + label + '</small><em></em>'; cds.appendChild(c); chips[cls] = c; };
        ab('grab', i === 0 ? 'K' : ',', 'SLAM'); ab('hound', i === 0 ? 'O' : '/', 'HOUND');
        this.host.appendChild(p); this.panels.push({ el: p, pct: p.querySelector('.tf-pct'), bar: p.querySelector('.tf-hp i'), stocks: p.querySelector('.tf-stocks'), chips });
        this.cache.push({}); return;
      }
      if (f.id === 'ase') {
        const ab = (cls, key, label) => { const c = document.createElement('span'); c.className = 'tf-ab ' + cls; c.innerHTML = '<b>' + key + '</b><small>' + label + '</small><em></em>'; cds.appendChild(c); chips[cls] = c; };
        const K = i === 0 ? ['J', 'U', 'I', 'O'] : ['.', ';', "'", '/'];
        ab('ball', K[0], 'BALL'); ab('tackle', K[1], 'TACKLE'); ab('spec', K[2], 'SPECIAL'); ab('fat', K[3], 'FATAL');
        this.host.appendChild(p); this.panels.push({ el: p, pct: p.querySelector('.tf-pct'), bar: p.querySelector('.tf-hp i'), stocks: p.querySelector('.tf-stocks'), chips });
        this.cache.push({}); return;
      }
      if (f.id === 'liya') {
        const ab = (cls, key, label) => { const c = document.createElement('span'); c.className = 'tf-ab ' + cls; c.innerHTML = '<b>' + key + '</b><small>' + label + '</small><em></em>'; cds.appendChild(c); chips[cls] = c; };
        const K = i === 0 ? ['J', 'H', 'K', 'O'] : ['.', '[', ',', '/'];
        ab('combo', K[0], 'COMBO'); ab('harp', K[1], 'HARPOON'); ab('titan', K[2], 'TITAN'); ab('fin', K[3], 'FINISH');
        this.host.appendChild(p); this.panels.push({ el: p, pct: p.querySelector('.tf-pct'), bar: p.querySelector('.tf-hp i'), stocks: p.querySelector('.tf-stocks'), chips });
        this.cache.push({}); return;
      }
      if (f.id === 'venom') {
        const ab = (cls, key, label) => { const c = document.createElement('span'); c.className = 'tf-ab ' + cls; c.innerHTML = '<b>' + key + '</b><small>' + label + '</small><em></em>'; cds.appendChild(c); chips[cls] = c; };
        const K = i === 0 ? ['J', 'K', 'H', 'U', 'O'] : ['.', ',', "'", ';', '/'];
        ab('j', K[0], 'COMBO'); ab('k', K[1], 'SWEEP'); ab('h', K[2], 'GROUND'); ab('u', K[3], 'SKY'); ab('o', K[4], 'ULT');
        this.host.appendChild(p); this.panels.push({ el: p, pct: p.querySelector('.tf-pct'), bar: p.querySelector('.tf-hp i'), stocks: p.querySelector('.tf-stocks'), chips });
        this.cache.push({}); return;
      }
      const add = (k, label) => { const c = document.createElement('span'); c.className = 'tf-cd'; c.innerHTML = '<b>' + label + '</b><i></i>'; cds.appendChild(c); chips[k] = c; };
      if (f.id === 'abi' || f.id === 'vaa' || f.id === 'aya' || f.id === 'paula' || f.id === 'emco' || f.id === 'lala') { } else if (f.id === 'mischa') { add('miK', 'K ICHI'); add('miU', 'U GRAB'); add('miI', 'I DASH'); } else if (f.id === 'sally') { add('slK', 'K CAR'); add('slU', 'U RIFT'); } else if (f.id === 'eggi') { add('egK', 'K DASH'); add('egU', 'U RIBBON'); add('egI', 'I WINGS'); } else if (f.id === 'bram' && f.costume) { add('bbK', 'K TSUNAMI'); } else if (f.id === 'bram') { add('brK', 'K SURF'); add('brU', 'U RING'); add('brI', 'I SLAM'); } else if (f.id === 'chloe') { add('sk1', 'K SPEAR'); if (f.costume) { add('wave', 'U WAVE'); add('prison', 'I PRISON'); } } else if (f.id === 'taiga') { add('sk1', 'NOTE'); add('sk2', 'APPLE'); } else if (f.id === 'hisoka') { add('sk1', 'GUM'); add('sk2', 'TRAP'); } else { add('sk1', f.id === 'akuma' ? 'RUSH' : 'TP'); }
      if (f.id !== 'mischa' && f.id !== 'abi' && f.id !== 'vaa' && f.id !== 'paula' && f.id !== 'emco' && f.id !== 'lala') add('fin', 'FINISH');
      this.host.appendChild(p); this.panels.push({ el: p, pct: p.querySelector('.tf-pct'), bar: p.querySelector('.tf-hp i'), stocks: p.querySelector('.tf-stocks'), chips });
      this.cache.push({});
    });
  }
  update(game) {
    game.fighters.forEach((f, i) => {
      const P = this.panels[i], c = this.cache[i]; if (!P) return;
      const pct = f.pct; if (c.pct !== pct) { c.pct = pct; P.pct.textContent = pct + '%'; P.pct.dataset.lv = pct >= 160 ? 'hi' : pct >= 80 ? 'mid' : 'lo'; P.el.classList.toggle('danger', pct >= 160); P.pct.classList.remove('bump'); void P.pct.offsetWidth; P.pct.classList.add('bump'); }
      const hp = Math.round(f.hpFrac * 100); if (c.hp !== hp) { c.hp = hp; P.bar.style.width = hp + '%'; P.bar.dataset.low = hp <= 25 ? '1' : '0'; P.bar.dataset.danger = hp <= 20 ? '1' : '0'; }
      if (c.st !== f.stocks) { c.st = f.stocks; P.stocks.innerHTML = '<span class="s on"></span>'.repeat(Math.max(0, f.stocks)) + '<span class="s"></span>'.repeat(Math.max(0, 2 - f.stocks)); }
      const set = (k, frac, ready) => { const ch = P.chips[k]; if (!ch) return; const v = Math.round(frac * 100) + (ready ? 'r' : ''); if (c['c' + k] !== v) { c['c' + k] = v; ch.querySelector('i').style.width = (frac * 100) + '%'; ch.classList.toggle('ready', ready); } };
      const m = (k, cd) => set(k, 1 - Math.min(1, f.cd[k] / cd), f.cd[k] <= 0);
      if (f.id === 'kael') { this.updateKael(game, f, P, c); return; }
      if (f.id === 'ase') { this.updateAse(game, f, P, c); return; }
      if (f.id === 'liya') { this.updateLiya(game, f, P, c); return; }
      if (f.id === 'venom') { this.updateVenom(game, f, P, c); return; }
      if (f.id === 'mischa') { const h = f.mi && f.mi.hollow > 0; set('miK', h ? f.mi.hollow / 20 : f.miUsed ? 0 : Math.min(1, f.damage / 100), !h && !f.miUsed && f.damage >= 100); set('miU', 1 - (f.cd.miU || 0) / (h ? 6 : 8), !(f.cd.miU > 0)); set('miI', 1 - (f.cd.miI || 0) / (h ? 4 : 6), !(f.cd.miI > 0)); } else if (f.id === 'sally') { for (const [k, c] of [['slK', 8], ['slU', 10]]) set(k, 1 - (f.cd[k] || 0) / c, !(f.cd[k] > 0)); } else if (f.id === 'eggi') { for (const [k, c] of [['egK', 4], ['egU', 7], ['egI', 6]]) set(k, 1 - (f.cd[k] || 0) / c, !(f.cd[k] > 0)); } else if (f.id === 'bram' && f.costume) { set('bbK', 1 - (f.cd.bbK || 0) / 6, !(f.cd.bbK > 0)); } else if (f.id === 'bram') { for (const [k, c] of [['brK', 4], ['brU', 8], ['brI', 8]]) set(k, 1 - (f.cd[k] || 0) / c, !(f.cd[k] > 0)); } else if (f.id === 'chloe') { m('sk1', 8); if (f.costume) set('wave', 1 - (f.cd.wave || 0) / 10, !(f.cd.wave > 0)); if (f.costume) set('prison', 1 - (f.cd.prison || 0) / 12, !(f.cd.prison > 0)); } else if (f.id === 'taiga') { m('sk1', 12); m('sk2', 16); } else if (f.id === 'hisoka') { m('sk1', 7); m('sk2', 11); } else m('sk1', f.id === 'akuma' ? 4.5 : 6);
      const fr = f.finisherUsed ? 0 : (f.hpFrac <= 0.25 ? 1 : 0); if (f.id !== 'abi' && f.id !== 'vaa' && f.id !== 'paula' && f.id !== 'emco' && f.id !== 'lala') set('fin', fr, !!game.finisherTarget(f));
    });
    const notice = this.host.parentNode && this.host.parentNode.querySelector('.tf-notice');
    if (notice) {
      const who = game.state === 'fight' && !game.cine ? game.fighters.find((f) => f.id === 'kael' && f.human && game.finisherTarget(f)) : null;
      const ase = game.state === 'fight' && !game.cine ? game.fighters.find((f) => f.id === 'ase' && f.human && f.alive) : null;
      const ven = game.state === 'fight' && !game.cine ? game.fighters.find((f) => f.id === 'venom' && f.human && f.alive) : null;
      let text = who ? 'THE CRIMSON HOUND IS READY — PRESS ' + (who.slot === 0 ? 'O' : '/') : '';
      if (!text && ven) { const k = ven.slot === 0 ? ['O', 'H'] : ['/', "'"]; if (game.finisherTarget(ven)) text = 'ULTIMATE DUNK READY — PRESS ' + k[0]; else if (ven.venom.follow) text = 'FOLLOW UP — PRESS ' + k[1] + ' NOW'; }
      if (!text && ase && ase.ase.finisherReady && !ase.finisherUsed) text = 'FATALITY UNLOCKED — PRESS ' + (ase.slot === 0 ? 'O' : '/');
      else if (!text && ase && ase.ase.mode === 'hold' && ase.slot === 0) text = 'W = SHOOT  ·  NEAR THE HOOP = DUNK';
      if (notice.textContent !== text) { notice.textContent = text; notice.hidden = !text; }
    }
  }
  /** Venom's ability icons: J/K/U cooldowns, H follow-up window, O = enemy damage vs the 150% requirement. */
  updateVenom(game, f, P, c) {
    const V = f.venom, chip = (key, text, ready, title) => { const k = text + ready; if (c[key] === k) return; c[key] = k; const el = P.chips[key]; el.querySelector('em').textContent = text; el.classList.toggle('ready', ready); el.classList.toggle('cooling', !ready); if (title) el.title = title; };
    const cd = (x) => (x > 0 ? String(Math.ceil(x)) : '');
    chip('j', cd(V.cd.j), V.cd.j <= 0, 'J: punch ×3 → uppercut → dunk (unblockable)');
    chip('k', cd(V.cd.k), V.cd.k <= 0, 'K: Shadow Sweep');
    const win = !!V.follow;
    chip('h', win ? 'NOW' : '—', !!win, 'H: Ground Dunk — only right after a successful sweep');
    chip('u', cd(V.cd.u), V.cd.u <= 0, 'U: Venom Sky Dunk');
    const enemy = game.fighters.find((o) => o !== f), ready = !!game.finisherTarget(f), need = 150;
    const info = f.finisherUsed ? 'USED' : enemy ? Math.min(enemy.pct, 999) + '/' + need + '%' : need + '%';
    chip('o', ready ? 'READY' : info, ready, 'Enemy needs ' + need + '% damage');
  }
  /** Ase's ability icons: ball state, tackle + special cooldowns, finisher unlock. */
  updateAse(game, f, P, c) {
    const A = f.ase, chip = (key, text, ready, title) => { const k = key + '|' + text + ready; if (c[key] === k) return; c[key] = k; const el = P.chips[key]; el.querySelector('em').textContent = text; el.classList.toggle('ready', ready); el.classList.toggle('cooling', !ready); if (title) el.title = title; };
    const ballTxt = { none: f.cd.atk > 0 ? String(Math.ceil(f.cd.atk)) : '', pull: '…', ready: 'HELD', dribble: 'DRIB', hold: 'HOLD', shoot: '●', dunk: '●', retrieve: '…', special: '—' }[A.mode] || '';
    chip('ball', ballTxt, A.mode === 'none' ? f.cd.atk <= 0 : A.mode !== 'special', 'Basketball: J ball · K dribble · jump to hold · W shoot/dunk');
    chip('tackle', f.cd.sk1 > 0 ? String(Math.ceil(f.cd.sk1)) : '', f.cd.sk1 <= 0, 'U tackle · U again after a tackle = grab and throw');
    chip('spec', f.cd.sk2 > 0 ? String(Math.ceil(f.cd.sk2)) : (A.finisherReady ? '✓' : ''), f.cd.sk2 <= 0 && !A.finisherReady, 'I special ball: 40% to score, a miss costs you 20%');
    chip('fat', f.finisherUsed ? 'USED' : A.finisherReady ? 'READY' : '🔒', A.finisherReady && !f.finisherUsed, 'Score the special ball to unlock FATALITY');
  }
  /** Liya's icons: combo / car state, harpoon cooldown, Titan form + bites, finisher gate (opponent at 150%+). */
  updateLiya(game, f, P, c) {
    const L = f.liya, chip = (key, text, ready, title) => { const k = key + '|' + text + ready; if (c[key] === k) return; c[key] = k; const el = P.chips[key]; el.querySelector('em').textContent = text; el.classList.toggle('ready', ready); el.classList.toggle('cooling', !ready); if (title) el.title = title; };
    const T = L.form === 'titan';
    chip('combo', L.follow > 0 ? 'GO!' : L.carReady > 0 ? 'CAR' : T ? 'HIT' : L.jN ? String(L.jN) : '', !L.xf, 'J: 4 punches, then car (Y), uppercut, follow-up');
    chip('harp', T ? '—' : L.harpCd > 0 ? String(Math.ceil(L.harpCd)) : '', !T && L.harpCd <= 0, 'H: only when falling off the stage');
    chip('titan', L.xf ? '…' : T ? 'x' + L.bites : 'K', !L.xf, 'K: Titan transformation (K again = back). Titan: J smash, U bite');
    const enemy = game.fighters.find((o) => o !== f), ready = !!game.finisherTarget(f), need = Math.round(COMBAT.maxDamage * (1 - COMBAT.finisherThreshold));
    const info = f.finisherUsed ? 'USED' : enemy ? Math.min(enemy.pct, 999) + '%' : need + '%';
    chip('fin', ready ? 'OK' : info, ready, 'Opponent needs ' + need + '% damage');
  }
  /** Kael's ability icons: K cooldown countdown, and the finisher with the enemy's damage against the 150% requirement. */
  updateKael(game, f, P, c) {
    const left = f.cd.grab, secs = left > 0 ? String(Math.ceil(left)) : '';
    if (c.grab !== secs) { c.grab = secs; const el = P.chips.grab; el.querySelector('em').textContent = secs; el.classList.toggle('ready', !secs); el.classList.toggle('cooling', !!secs); }
    const need = Math.round(COMBAT.maxDamage * (1 - COMBAT.finisherThreshold));
    const enemy = game.fighters.find((o) => o !== f), ready = !!game.finisherTarget(f);
    const info = f.finisherUsed ? 'USED' : enemy ? Math.min(enemy.pct, 999) + '/' + need + '%' : need + '%';
    const key = info + ready;
    if (c.hound !== key) { c.hound = key; const el = P.chips.hound; el.querySelector('em').textContent = ready ? 'READY' : info; el.classList.toggle('ready', ready); el.classList.toggle('cooling', !ready); el.title = 'Enemy needs ' + need + '% damage'; }
  }
}

/* ---------------- preview-tekenaar voor de selectiekaarten ---------------- */
export function drawPreview(cv, id, t, scale = 4, anim = 'idle', costume = 0, skin = null) {
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const k = cv.width / 120, sc = id === 'hisoka' ? 3.25 : scale;                       // canvases are 3× (360×570); Hisoka is taller
  if (id === 'kael') { g.imageSmoothingEnabled = true; drawKaelRef(g, cv.width, cv.height - 8 * k, false); return; }
  if (id === 'ase' && cv.dataset.skin !== undefined) costume = +cv.dataset.skin;
  if (id === 'liya' && cv.dataset.variant !== undefined) costume = +cv.dataset.variant;
  g.save(); g.translate(cv.width / 2, cv.height - 14 * k); g.scale(sc * k, sc * k); drawFighter(g, id, anim, t, 0, 0, 1, { costume, skin }); g.restore();
}

export function buildCards(host, onPick) {
  host.innerHTML = '';
  ROSTER.forEach((id, i) => {
    const c = CHARACTERS[id], b = document.createElement('button'); b.className = 'tf-card'; b.dataset.id = id; b.style.setProperty('--c', c.color);
    b.innerHTML = '<canvas width="360" height="570"></canvas><span class="tf-card-name">' + c.name + '</span><span class="tf-card-tag"></span>';
    b.addEventListener('click', () => onPick(i)); host.appendChild(b);
  });
}
