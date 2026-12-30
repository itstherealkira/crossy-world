/* Abby's world: a spooky abandoned toy factory (Poppy Playtime themed). Extends the Crossy Worlds engine.
 * Skills (they level up: Lv 2 after 3 missions, Lv 3 after 7 missions):
 *          Q = Grijphand   (a stretchy grab-hand yanks Abby 4/5/6 rows forward, aims around crates by itself,
 *                           untouchable while flying, grabs any mission item on the way)
 *          E = Piepspeeltje (throws a squeaky toy: the chaser is distracted and backs off, toy carts can't hurt
 *                           Abby for a moment; at Lv 3 it also blasts the nearest carts off the belt)
 *          T = Flitslamp    (blinds the chaser, pushes it back and adds 5 s to the current mission)
 * From 50 m: Huggy Wuggy chases Abby and Mommy Long Legs hands out missions and arcade minigames
 *            (music-box memory, claw machine, fuse-box timing, whack-a-plush).
 * From 200 m: Abby enters a new part of the factory, the Speelstation (arcade halls + toy train depot).
 *            A wind-up robot, Rollo, takes over the chase and there is a brand-new set of missions.
 *            Finishing pushes the chaser back; failing costs one of 3 hearts, at 0 hearts Mommy grabs Abby.
 * From 300 m: the Speelopvang (Poppy Playtime chapter 3 style playcare with red sleeping gas). Mommy Long Legs,
 *            Huggy Wuggy and Rollo are gone. The intercom hands out missions; locked gates block the way and
 *            only open after enough missions. Every mission in this part is a bit harder than the previous one.
 * From 400 m: CatNap chases Abby (new attacks: red sleeping smoke, tail whip and a shadow jump) and Mommy
 *            Long Legs returns with harder missions that come with more time.
 *
 * Mode menu: every run in Abby's world starts with a menu (← → / klik) to pick the NORMALE MAP (everything
 * above) or STORY MODE · Hoofdstuk 1 (see the "Story mode" section near the end of installAbby). */
export const abbyArt = `<ellipse cx="76" cy="128" rx="38" ry="7" fill="#1b1526" opacity=".2"/><path d="M40 78q-14 8-18 26" fill="none" stroke="#3f6fd8" stroke-width="7" stroke-linecap="round"/><circle cx="21" cy="108" r="8" fill="#3f6fd8"/><path d="M112 78q14 8 18 26" fill="none" stroke="#e2406b" stroke-width="7" stroke-linecap="round"/><circle cx="131" cy="108" r="8" fill="#e2406b"/><rect x="44" y="70" width="64" height="20" rx="8" fill="#5b5f72"/><path d="M50 80h52v38H50z" fill="#7a4bc2"/><path d="M56 118h16v8H56zm24 0h16v8H80z" fill="#2c2338"/><path d="M62 80l14 12 14-12" fill="none" stroke="#f6e6ff" stroke-width="4"/><path d="M48 60q-4-38 28-38t28 38q2 22-6 30H56q-10-8-8-30z" fill="#4a2c22"/><circle cx="76" cy="54" r="24" fill="#f0c6a4"/><path d="M52 52q2-26 24-26t24 26q-10-14-24-12-14-2-24 12z" fill="#4a2c22"/><path d="M98 34q22 6 16 40-6-20-16-24z" fill="#4a2c22"/><circle cx="105" cy="34" r="4" fill="#e2406b"/><circle cx="67" cy="56" r="2.6" fill="#1b1526"/><circle cx="85" cy="56" r="2.6" fill="#1b1526"/><path d="M69 67q7 5 14 0" fill="none" stroke="#a05a48" stroke-width="2"/>`;

const hash = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };
const mod = (a, b) => ((a % b) + b) % b;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const TAU = Math.PI * 2;

const DEATH = {
  huggy: 'Huggy Wuggy heeft Abby te pakken! Let op het rode kruis: stap opzij als hij springt, en gooi een piepspeeltje (E) als hij te dichtbij komt.',
  mommy: 'Mommy Long Legs heeft geen geduld meer: drie opdrachten mislukt! Ze trok Abby met haar lange armen weg…',
  cart: 'Bonk! Abby werd geraakt door een speelgoedkar op de lopende band.',
  rollo: 'Rollo de opwindrobot heeft Abby te pakken! Ontwijk zijn rode kruis en gebruik je flitslamp (R) als hij te dichtbij komt.',
  gas: 'De rode slaaprook vulde de Speelopvang… drie opdrachten mislukt en Abby viel in een diepe slaap.',
  catnap: 'CatNap heeft Abby te pakken! Let op zijn rode slaaprook, zijn staartzwiep en zijn schaduwsprong — en gebruik je flitslamp (T)!',
  idle: 'Abby stond te lang stil in de donkere fabriek… iets sleepte haar de schaduw in!',
  claw: 'The claw machine shocked Abby one time too many… everything went dark. Try again from your checkpoint!',
  dark: 'De lichten gingen uit… drie puzzels mislukt en iets sleepte Abby de schaduw in. Probeer het opnieuw vanaf je checkpoint!',
  storyHuggy: 'Huggy Wuggy heeft Abby te pakken, vlak voor de uitgang! Stap opzij voor het rode kruis en zwiep weg met je Grijphand (Q). Je checkpoint is bewaard.',
};

/* Missions from Mommy Long Legs.
 *  collect – pick up `count` glowing items
 *  order   – press numbered buttons in the right order
 *  color   – pick the red blocks only, blue ones are forbidden
 *  deliver – pick something up and bring it to a machine
 *  run     – reach the pink finish line in time
 *  freeze  – "red light, green light": stand completely still when Mommy says BEVRIES
 *  belt    – catch a gift that rides along a conveyor belt
 *  squeak / grab – use one of Abby's skills
 * `tier` = how many missions Abby must have finished before this one can show up. */
const MISSIONS = [
  { id: 'block', type: 'collect', item: 'block', count: 1, tier: 0, text: 'Pak het blauwe speelgoedblok voor me, schatje!' },
  { id: 'battery', type: 'collect', item: 'battery', count: 3, tier: 0, text: 'Verzamel 3 batterijen voor de machine.' },
  { id: 'lever', type: 'collect', item: 'lever', count: 2, tier: 0, text: 'Zet de 2 gele hendels om.' },
  { id: 'toy', type: 'collect', item: 'toy', count: 2, tier: 0, text: 'Zoek mijn 2 verloren knuffeltjes!' },
  { id: 'gear', type: 'collect', item: 'gear', count: 3, tier: 1, text: 'Raap 3 tandwielen op voor de lopende band.' },
  { id: 'order', type: 'order', item: 'button', count: 3, tier: 1, text: 'Druk de knoppen in de goede volgorde: 1, 2, 3!' },
  { id: 'color', type: 'color', item: 'red', count: 2, decoys: 3, tier: 1, text: 'Pak alleen de RODE blokken. Blauw is verboden!' },
  { id: 'power', type: 'deliver', item: 'battery', target: 'socket', tier: 2, text: 'Breng de batterij naar de stroomkast.' },
  { id: 'chest', type: 'deliver', item: 'toy', target: 'chest', tier: 2, text: 'Stop het knuffeltje terug in de speelgoedkist.' },
  { id: 'belt', type: 'belt', item: 'gift', count: 1, tier: 2, text: 'Vang het cadeautje dat over de lopende band rijdt!' },
  { id: 'run', type: 'run', rows: 12, tier: 3, text: 'Ren 12 rijen vooruit! Laat zien hoe snel je bent.' },
  { id: 'freeze', type: 'freeze', tier: 3, text: 'Rood licht, groen licht… als ik BEVRIES zeg, sta je stokstijf stil!' },
  { id: 'squeak', type: 'squeak', tier: 1, text: 'Gooi een piepspeeltje (E) naar Huggy Wuggy!', needs: (g) => g.shieldCooldown <= 0 && !!g.abbyHug },
  { id: 'grab', type: 'grab', tier: 1, text: 'Zwiep vooruit met je Grijphand (Q)!', needs: (g) => g.flightCooldown <= 0 },
  // Arcade minigames (an overlay on the screen: the chaser waits while Abby plays, but the clock keeps ticking)
  { id: 'meter', type: 'meter', hits: 3, tier: 0, text: 'Repareer de stroomkast: druk ↑ als de naald in het groen staat!' },
  { id: 'claw', type: 'claw', grabs: 1, tier: 1, text: 'Grijpmachine! Pak de ROZE knuffel met ↑.' },
  { id: 'simon', type: 'simon', len: 3, tier: 1, text: 'Speel mijn muziekdoos-melodie na met de pijltjes!' },
  { id: 'whack', type: 'whack', hits: 6, tier: 2, text: 'Mep-de-knuffel! Mep 6 knuffels met ← ↑ →.' },
];

// New missions in the Speelstation (from 200 m). `tier` counts missions finished inside this area.
const MISSIONS2 = [
  { id: 'coins', type: 'collect', item: 'coin', count: 4, tier: 0, text: 'Verzamel 4 speelhal-munten voor de automaten.' },
  { id: 'switch', type: 'order', item: 'switch', count: 4, tier: 0, text: 'Zet de 4 wissels om in de goede volgorde: 1 t/m 4!' },
  { id: 'code', type: 'code', digits: 3, tier: 0, text: 'Onthoud de kluiscode en voer hem in met ↑ ↓ →.' },
  { id: 'fuse', type: 'deliver', item: 'fuse', target: 'train', tier: 1, text: 'Breng de zekering naar de speelgoedtrein.' },
  { id: 'key', type: 'belt', item: 'key', count: 1, tier: 1, text: 'Pak de sleutel van de rijdende treinwagon!' },
  { id: 'simonxl', type: 'simon', len: 5, tier: 1, text: 'Muziekgeheugen XL: speel 5 tonen na met de pijltjes!' },
  { id: 'statues', type: 'freeze', rounds: 2, tier: 2, text: 'Standbeeldenspel: bevries TWEE keer als het licht rood wordt!' },
  { id: 'whackxl', type: 'whack', hits: 8, decoys: true, tier: 2, text: 'Mep 8 knuffels — maar NIET Rollo de robot!' },
  { id: 'train', type: 'run', rows: 15, tier: 2, text: 'De trein vertrekt! Ren 15 rijen naar het perron.' },
  { id: 'clawxl', type: 'claw', grabs: 2, tier: 3, text: 'Dubbele grijpmachine: pak 2 roze knuffels!' },
  { id: 'flash', type: 'flash', tier: 1, text: 'Verblind Rollo met je Flitslamp (T)!', needs: (g) => g.abbyFlashCooldown <= 0 && !!g.abbyHug },
];
// Missions in the Speelopvang (300–400 m), handed out by the intercom. No running missions: the gates block the way.
const MISSIONS3 = [
  { id: 'crayons', type: 'collect', item: 'crayon', count: 4, tier: 0, text: 'Verzamel 4 krijtjes voor de tekenles.' },
  { id: 'bells', type: 'order', item: 'button', count: 4, tier: 0, text: 'Druk de 4 deurbellen in de goede volgorde!' },
  { id: 'pump', type: 'meter', hits: 4, tier: 0, text: 'Repareer de luchtpomp: druk ↑ als de naald in het groen staat!' },
  { id: 'balls', type: 'color', item: 'red', count: 3, decoys: 4, tier: 1, text: 'Pak alleen de RODE ballen uit de ballenbak. Blauw is verboden!' },
  { id: 'filter', type: 'deliver', item: 'filter', target: 'vent', tier: 1, text: 'Breng het gasfilter naar het rode-rookventiel.' },
  { id: 'lullaby', type: 'simon', len: 4, tier: 1, text: 'Speel het slaapliedje na met de pijltjes!' },
  { id: 'door', type: 'code', digits: 4, tier: 1, text: 'Onthoud de code van de slaapzaaldeur en voer hem in.' },
  { id: 'hide', type: 'freeze', rounds: 2, tier: 2, text: 'Verstoppertje: bevries TWEE keer als de rook voorbijkomt!' },
  { id: 'ballpit', type: 'collect', item: 'ball', count: 5, tier: 2, text: 'Raap 5 ballen op voor de ballenbak.' },
  { id: 'bus', type: 'belt', item: 'toy', count: 1, tier: 2, text: 'Pak de knuffel van de rijdende speelgoedbus!' },
  { id: 'whack3', type: 'whack', hits: 10, tier: 2, text: 'Mep 10 knuffels terug de ballenbak in!' },
  { id: 'claw3', type: 'claw', grabs: 2, tier: 3, text: 'Grijpmachine van de Speelopvang: pak 2 roze knuffels!' },
  { id: 'lullabyxl', type: 'simon', len: 6, tier: 3, text: 'Het lange slaapliedje: 6 tonen naspelen!' },
  { id: 'doorxl', type: 'code', digits: 5, tier: 4, text: 'De kluis van de directeur: onthoud 5 cijfers!' },
];
// From 400 m Mommy Long Legs is back: harder missions, but with more time to finish them.
const MISSIONS4 = [
  { id: 'battery4', type: 'collect', item: 'battery', count: 6, tier: 0, text: 'Mama is terug! Verzamel 6 batterijen voor mij.' },
  { id: 'order4', type: 'order', item: 'button', count: 6, tier: 0, text: 'Druk de 6 knoppen in de goede volgorde: 1 t/m 6!' },
  { id: 'color4', type: 'color', item: 'red', count: 4, decoys: 7, tier: 0, text: 'Alleen de RODE ballen… en het zijn er veel blauwe!' },
  { id: 'filter4', type: 'deliver', item: 'filter', target: 'vent', tier: 0, text: 'Breng het gasfilter naar het ventiel voordat CatNap rook blaast!' },
  { id: 'meter4', type: 'meter', hits: 6, tier: 0, text: 'Stroomkast XL: 6 keer raak in het steeds kleinere groen!' },
  { id: 'simon4', type: 'simon', len: 7, tier: 1, text: 'Mama’s lange melodie: speel 7 tonen na!' },
  { id: 'code4', type: 'code', digits: 6, tier: 1, text: 'Onthoud mijn geheime code van 6 cijfers!' },
  { id: 'whack4', type: 'whack', hits: 14, decoys: true, tier: 1, text: 'Mep 14 knuffels — maar NIET CatNap!' },
  { id: 'claw4', type: 'claw', grabs: 3, tier: 1, text: 'Driedubbele grijpmachine: pak 3 roze knuffels!' },
  { id: 'crayon4', type: 'collect', item: 'crayon', count: 7, tier: 2, text: 'Verzamel 7 krijtjes, schatje… snel!' },
  { id: 'statues4', type: 'freeze', rounds: 3, tier: 2, text: 'Standbeeldenspel: bevries DRIE keer!' },
  { id: 'run4', type: 'run', rows: 25, tier: 2, text: 'Ren 25 rijen weg van CatNap!' },
  { id: 'flash4', type: 'flash', tier: 1, text: 'Verblind CatNap met je Flitslamp (T)!', needs: (g) => g.abbyFlashCooldown <= 0 && !!g.abbyHug },
  { id: 'squeak4', type: 'squeak', tier: 1, text: 'Gooi een piepspeeltje (E) naar CatNap!', needs: (g) => g.shieldCooldown <= 0 && !!g.abbyHug },
];
const OVERLAY = new Set(['meter', 'claw', 'simon', 'whack', 'code']);
const ZONE2 = 200;
const ZONE3 = 300;
const ZONE4 = 400;
// Locked gates in the Speelopvang: `need` missions open each gate (rows are always floor tiles, never a lane).
const GATES3 = [{ row: 312, need: 1 }, { row: 336, need: 2 }, { row: 361, need: 2 }, { row: 388, need: 3 }];
// Skill levels: Lv 2 after 3 missions, Lv 3 after 7 missions.
const SKILL = {
  grabRange: [0, 4, 5, 6], grabCool: [0, 12, 10, 8],
  toyStun: [0, 5, 6.5, 8], toyGuard: [0, 2.5, 3.5, 4.5], toyCool: [0, 16, 14, 12],
  flashCool: [0, 25, 22, 18],
};
// Shared with the background music: which part of the factory and how close the chaser is.
const MUSIC = { zone: 1, danger: 0, ctx: null, out: null };
const ACTIVE = { game: null };
const tone = (freq, dur = 0.35, vol = 0.18, type = 'triangle') => {
  const ctx = MUSIC.ctx, out = MUSIC.out;
  if (!ctx || !out) return;
  try {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
    o.onended = () => { o.disconnect(); g.disconnect(); };
  } catch {}
};
const PADS = [
  { key: 'left', dx: -1, dr: 0, color: '#3f6fd8', dark: '#1f3a7a', freq: 523.25, label: '←' },
  { key: 'up', dx: 0, dr: 1, color: '#e2406b', dark: '#7a1f3a', freq: 659.25, label: '↑' },
  { key: 'right', dx: 1, dr: 0, color: '#ffd23f', dark: '#7a641f', freq: 783.99, label: '→' },
  { key: 'down', dx: 0, dr: -1, color: '#5ac46b', dark: '#1f6a33', freq: 1046.5, label: '↓' },
];
const DONE_LINES = ['Goed zo, schatje!', 'Wat ben jij handig…', 'Prachtig! Spelen we nog een spelletje?', 'Hihi, braaf zo!', 'Mama is trots op je…', 'Zo snel! Je bent mijn favoriete speelkameraadje.'];
const INTERCOM_DONE = ['Goed gedaan. Blijf wakker…', 'Correct. De volgende deur wacht op je.', 'Uitstekend… voor nu.', 'Braaf kind. Maar het wordt moeilijker.'];
const INTERCOM_FAIL = ['Fout. De rode rook stijgt…', 'Stoute kinderen gaan vroeg naar bed…', 'Te laat. Het wordt al slaperig hier…'];
const FAIL_LINES = ['Te laat! Mama is BOOS…', 'Dat was niet wat ik vroeg!', 'Stoute meid! Huggy, pak haar!', 'Ik dacht dat we vriendjes waren…'];
const WRONG_LINES = { order: 'Verkeerde knop! Begin opnieuw bij 1.', color: 'Nee! Ik zei RODE blokken!', switch: 'Verkeerde wissel! Opnieuw vanaf 1.' };
const ITEM_NAME = { block: 'speelgoedblok', button: 'knop', battery: 'batterij', lever: 'hendel', toy: 'knuffel', gear: 'tandwiel', red: 'rood blok', gift: 'cadeautje',
  coin: 'munten', switch: 'wissel', fuse: 'zekering', key: 'sleutel', crayon: 'krijtjes', ball: 'ballen', filter: 'gasfilter', hand: 'glimmend ding' };
const GOAL_NAME = { socket: 'stroomkast', chest: 'speelgoedkist', train: 'speelgoedtrein', vent: 'rook-ventiel' };
const MAX_HEARTS = 3;

const panel = (ctx, x, y, w, h, fill) => {
  ctx.fillStyle = fill; ctx.beginPath();
  const r = Math.min(10, h / 2);
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.fill();
};
const heart = (ctx, x, y, s, fill) => {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y, x - s * 0.7, y - s, x, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 0.7, y - s, x + s * 1.4, y, x, y + s * 0.9); ctx.fill();
};

// Golden trophy for reaching 500 m in Abby's world, remembered across visits.
const TROPHY_ROW = 500;
const TROPHY_KEY = 'cw-abby-trophy';
export function abbyHasTrophy() { try { return !!localStorage.getItem(TROPHY_KEY); } catch { return false; } }
const saveTrophy = () => {
  try {
    const old = JSON.parse(localStorage.getItem(TROPHY_KEY) || 'null');
    localStorage.setItem(TROPHY_KEY, JSON.stringify({ first: old?.first || Date.now(), count: (old?.count || 0) + 1 }));
  } catch {}
};
// Procedural gold cup, centred on (x, y), roughly s pixels tall.
const trophy = (ctx, x, y, s, glow = 0) => {
  const u = s / 10;
  ctx.save(); ctx.translate(x, y);
  if (glow > 0) { ctx.shadowColor = `rgba(255,214,80,${glow})`; ctx.shadowBlur = s * 0.5; }
  const gold = ctx.createLinearGradient(-4 * u, 0, 4 * u, 0);
  gold.addColorStop(0, '#b8860b'); gold.addColorStop(0.45, '#ffe680'); gold.addColorStop(1, '#c9921a');
  ctx.lineWidth = u * 0.9; ctx.strokeStyle = '#d9a520';
  // handles
  ctx.beginPath(); ctx.arc(-3.6 * u, -2.6 * u, 1.5 * u, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(3.6 * u, -2.6 * u, 1.5 * u, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
  ctx.fillStyle = gold;
  // cup
  ctx.beginPath(); ctx.moveTo(-4 * u, -5 * u); ctx.lineTo(4 * u, -5 * u);
  ctx.quadraticCurveTo(4 * u, 1 * u, 0.8 * u, 1.6 * u); ctx.lineTo(-0.8 * u, 1.6 * u);
  ctx.quadraticCurveTo(-4 * u, 1 * u, -4 * u, -5 * u); ctx.fill();
  ctx.shadowBlur = 0;
  // stem and base
  ctx.fillRect(-0.8 * u, 1.5 * u, 1.6 * u, 1.6 * u);
  ctx.fillRect(-2.4 * u, 3 * u, 4.8 * u, 0.9 * u);
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(-3.2 * u, 3.9 * u, 6.4 * u, 1.3 * u);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-1.2 * u, 4.25 * u, 2.4 * u, 0.55 * u);
  // star and shine
  ctx.fillStyle = '#fff6c8'; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.55 : 1.3) * u; ctx.lineTo(Math.cos(a) * r, -2.4 * u + Math.sin(a) * r); }
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-3 * u, -4.6 * u, 0.7 * u, 2.6 * u);
  ctx.restore();
};

// ------------------------------------------------------------------ Story mode · Hoofdstuk 1 (data)
// An original story chapter in the abandoned toy factory. Every scene ends at a locked door (`gate`, always
// a floor row) that only opens once all its puzzles are solved. The puzzles get harder scene by scene:
// more items, longer sequences, faster minigames and a tighter clock (`time` multiplies the mission clock,
// `fast` speeds up the arcade minigames). Abby has ONE skill in this mode: the Grijphand (found in scene 1).
// After the red door, Huggy Wuggy breaks loose and chases Abby to the exit at STORY_EXIT.
const STORY_KEY = 'cw-abby-story1';
const STORY_EXIT = 157;
const STORY = [
  {
    title: 'THE FACTORY STORAGE ROOM', gate: 17, time: 1.6, fast: 0.8, color: '#9be3ff',
    cards: [
      { who: 'THE LETTER', text: 'Dear Abby, ten years ago everyone in the toy factory disappeared in a single night. I know what happened. Come to the factory and find the RED DOOR. — E.' },
      { who: 'ABBY', text: 'I am locked in the factory storage room. The door is locked… I need to find the key.' },
      { who: 'ABBY', text: 'Search the boxes, cabinet and workbench. Walk into an object or press E while standing beside it. You can also tap an object. The key is hidden somewhere different each time you start.' },
    ],
    missions: [
      { type: 'storage', text: 'Search the storage room. Find the key and open the door.' },
    ],
  },
  {
    title: 'THE FACTORY', gate: 37, time: 1.4, fast: 0.95, color: '#7dff8a',
    cards: [
      { who: 'ABBY', text: 'I am inside the factory. There is a videotape here with clues. I need to find it!' },
      { who: 'ABBY', text: 'Connect the three loose electrical cables and search the boxes for three batteries. Then I can power the door to scene 3. Walk into objects, press E or tap them while standing nearby.' },
    ],
    missions: [
      { type: 'factory', text: 'Find the videotape, connect 3 cables and find 3 batteries in boxes.' },
    ],
  },
  {
    title: 'THE ASSEMBLY WING', gate: 61, time: 1.2, fast: 1.05, color: '#dfbf64',
    cards: [
      { who: 'ABBY', text: 'Another wing: this is where the toy machines were assembled. Two cable panels are blocking power to the door.' },
      { who: 'INSTRUCTIONS', text: 'On each panel, connect five numbered cables to the matching numbers. The terminals are scrambled. Find two videotapes and play them on the TVs: together they reveal the block code.' },
    ],
    missions: [{ type: 'workshop', text: 'Repair both cable panels, play both tapes and enter the block code.' }],
  },
  {
    // Scene 4 is an exploration room like scenes 1–3 (see abbyCoreInit): Huggy Wuggy stands chained in the middle.
    title: 'THE FACTORY CORE', gate: 89, time: 1.05, fast: 1.2, color: '#ff8ac8',
    cards: [
      { who: 'ABBY', text: 'The glass case upstairs was EMPTY… and now I know why. He is here, in the very centre of the factory.' },
      { who: 'ABBY', text: 'Huggy Wuggy is chained to the main machine. He cannot move and he cannot reach me… but his eyes follow every step I take.' },
      { who: 'ABBY', text: 'Somewhere in this hall a videotape is hidden. I have to search the crates and play it on the old TV.' },
      { who: 'INSTRUCTIONS', text: 'Restore power to the claw machine at the generator, win the RIGHT plush from the claw machine and beat the memory lock at the door. Walk into objects, press E beside them or tap them.' },
    ],
    missions: [{ type: 'core', text: 'Find the tape, restore the power, win the right plush and beat the memory lock.' }],
  },
  {
    title: 'THE RED DOOR', gate: 109, time: 0.92, fast: 1.35, color: '#ff5a7a',
    cards: [
      { who: 'ABBY', text: 'There it is: the RED DOOR from the letter. It has five locks…' },
      { who: 'NOTE ON THE DOOR', text: 'If you are reading this: open the door and RUN. Do not look back. He always finds you. — E.' },
    ],
    missions: [
      { type: 'deliver', item: 'fuse', target: 'socket', text: 'Bring the fuse to the red door power box.' },
      { type: 'color', item: 'red', count: 4, decoys: 6, text: 'Only the RED blocks… and there are lots of blue ones!' },
      { type: 'claw', grabs: 2, text: 'The key is in the claw machine: grab 2 pink plush toys!' },
      { type: 'simon', len: 6, text: 'The lock plays a long melody: repeat 6 notes!' },
      { type: 'code', digits: 5, text: 'The final lock: remember 5 digits!' },
    ],
  },
];
// The finale, shown when the red door opens (or when continuing from the chase checkpoint).
const CHASE_CARDS = [
  { who: 'ABBY', text: 'The red door opens… and I hear glass breaking behind me.' },
  { who: '!!!', text: 'HUGGY WUGGY IS LOOSE! Run to the EXIT. Dodge the red cross and swing away with your Grab Hand (Q)!' },
];
// Hidden videotapes (optional): each one tells a bit more of the story and gives back a heart.
const TAPES = [
  { r: 11, text: 'Elise, engineer, day 1: “The new plush toys can walk on their own. Everyone calls it a miracle. I think it is frightening.”' },
  { r: 29, text: '“The giant blue plush toy follows me with its eyes. I locked its glass case. Twice.”' },
  { r: 52, text: '“I built a Grab Hand. It lets you grab things without getting too close. Use it wisely.”' },
  { r: 79, text: '“Everyone is gone. If anyone finds this: the exit is behind the red door. Be quick. Be very quick.”' },
];
const STORY_FAIL = ['Too late… the lights flicker.', 'Something creaks above your head…', 'You hear heavy footsteps getting closer…'];
const STORY_DONE = ['Success! On to the next lock.', 'Click! That worked.', 'Well done, Abby. Keep going.', 'Yes! Keep it up…'];
const MENU_LAST = { sel: 0 };
const storyLoad = () => { try { return JSON.parse(localStorage.getItem(STORY_KEY) || 'null') || {}; } catch { return {}; } };
const storySave = (patch) => { try { localStorage.setItem(STORY_KEY, JSON.stringify({ ...storyLoad(), ...patch })); } catch {} };
// Splits text into lines that fit `width` pixels in the current font.
const wrapText = (ctx, text, width) => {
  const lines = []; let line = '';
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > width && line) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
};
let storyClassOn = false;
const setStoryClass = (on) => {
  if (on === storyClassOn || typeof document === 'undefined') return;
  storyClassOn = on; document.documentElement.classList.toggle('abby-story', on);
};

export function installAbby(Engine) {
  const p = Engine.prototype;
  const original = {};
  for (const name of ['reset', 'activate', 'update', 'character', 'decoration', 'obstacle', 'drawOverlay', 'special', 'move', 'lose', 'kind', 'tree'])
    original[name] = p[name];

  const isAbby = (game) => game.world?.id === 'abby';
  const foe = (game) => {
    const k = game.abbyHug?.kind;
    if (k === 'rollo') return 'Rollo';
    if (k === 'catnap' || game.abbyZone === 4) return 'CatNap';
    if (game.abbyZone === 3) return 'de rode rook';
    return 'Huggy Wuggy';
  };

  // R = skin-skill, T = Flitslamp (keyboard). The skill button in the skill bar calls activate('flash') too.
  if (typeof window !== 'undefined' && !window.__abbyFlashKey) {
    window.__abbyFlashKey = true;
    window.addEventListener('keydown', (e) => {
      const g = ACTIVE.game;
      if (!g || !isAbby(g) || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !['r', 't'].includes(e.key.toLowerCase())) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (g.mode === 'playing') { e.preventDefault(); g.activate(e.key.toLowerCase() === 'r' ? 'skin' : 'flash'); }
    });
  }

  p.reset = function () {
    const result = original.reset.call(this);
    this.abbyHug = null;
    this.abbySkin = this.abbySkin || 'classic';
    this.abbySkinCooldown = 0;
    this.abbyDefeated = null;
    this.abbyMission = null;
    this.abbyMissionWait = 2.5;
    this.abbyMissionLast = [];
    this.abbyDone = 0;
    this.abbyStreak = 0;
    this.abbyHearts = MAX_HEARTS;
    this.abbyMoves = 0;
    this.abbyCatch = null;
    this.abbyGrab = null;
    this.abbyToy = null;
    this.abbyGuard = 0;
    this.abbyPop = null;
    this.abbyFx = [];
    this.abbySay = null;
    this.abbyFlash = null;
    this.abbyZone = 1;
    this.abbyZoneDone = 0;
    this.abbySkillLv = 1;
    this.abbyFlashCooldown = 0;
    this.abbyBlind = null;
    this.abbyGate = null;
    this.abbyRolloWait = 0;
    this.abbyCatWait = 0;
    this.abbyLock = null;
    this.abbyGateIdx = 0;
    this.abbyLockMsg = -9;
    this.abbySleepy = 0;
    this.abbyFog = null;
    this.abbyMiniLast = -1;
    this.abbyTrophyRun = false;
    this.abbyTrophyShow = null;
    this.abbyHasTrophy = abbyHasTrophy();
    // Mode menu (normale map / story mode) at the start of every run in Abby's own world.
    this.abbyMenu = isAbby(this) ? { sel: MENU_LAST.sel, restart: false, age: 0 } : null;
    this.abbyMenuClosed = 0;
    this.abbyStory = false;
    this.abbyStoryState = null;
    this.abbyStorage = null;
    this.abbyCards = null;
    this.abbyStoryEnd = null;
    this.abbyStoryChase = false;
    this.abbyStoryPeek = null;
    this.abbyStoryTapes = null; this.abbyWorkshopUI = null; this.abbyWorkshop = null;
    this.abbyStoryDark = false;
    this.abbyStoryHand = false;
    this.abbyStoryStatue = 'there';
    this.abbyStoryClock = 0;
    this.abbyUiT = 0;
    if (this.canvas && !this.canvas.__abbyMenu) {
      this.canvas.__abbyMenu = true;
      this.canvas.addEventListener('pointerdown', (e) => {
        if (!isAbby(this) || this.mode !== 'playing') return;
        const rect = this.canvas.getBoundingClientRect(), k = Math.max(rect.width / 1000, rect.height / 610);
        const x = (e.clientX - rect.left - (rect.width - 1000 * k) / 2) / k, y = (e.clientY - rect.top - (rect.height - 610 * k) / 2) / k;
        this.abbyUiClick(x, y);
      });
    }
    MUSIC.zone = 1; MUSIC.danger = 0;
    ACTIVE.game = this;
    if (this.events && !this.events.__abbyWrapped) {
      const end = this.events.end, game = this;
      this.events.end = (message) => {
        if (isAbby(game) && /eagle/i.test(message || '')) message = DEATH.idle;
        if (isAbby(game) && game.abbyStory) {
          const storyDeaths = {
            [DEATH.idle]: 'Abby stood still too long in the dark factory… something dragged her into the shadows!',
            [DEATH.dark]: 'The lights went out… three puzzles failed and something dragged Abby into the shadows. Try again from your checkpoint!',
            [DEATH.storyHuggy]: 'Huggy Wuggy caught Abby just before the exit! Dodge the red cross and swing away with your Grab Hand (Q). Your checkpoint is saved.',
            [DEATH.cart]: 'Bonk! A toy cart on the conveyor belt hit Abby.',
          };
          message = storyDeaths[message] || message;
        }
        return end(message);
      };
      this.events.__abbyWrapped = true;
    }
    return result;
  };

  p.special = function (row) { return isAbby(this) ? false : original.special.call(this, row); };

  // The storage room and factory have safe floors without arcade traffic or random crates.
  p.kind = function (row) {
    return isAbby(this) && this.abbyStory && row >= 0 && row < STORY[3].gate ? 'grass' : original.kind.call(this, row);
  };
  p.tree = function (row, x) {
    return isAbby(this) && this.abbyStory && row >= 0 && row < STORY[3].gate ? false : original.tree.call(this, row, x);
  };
  p.move = function (dx, dr) {
    if (isAbby(this) && this.mode === 'playing' && this.abbyUiInput(dx, dr)) return false;
    if (isAbby(this) && this.abbyStory && this.abbyStoryState?.scene <= 3) {
      const nx = Math.round(this.x) + dx, nr = this.row + dr;
      const interact = o => this.abbyRoomInteract(o);
      const room = this.abbyRoom();
      const object = room?.objects.find(o => o.x === nx && o.r === nr);
      if (object) { interact(object); return false; }
      if (nr >= STORY[this.abbyStoryState.scene].gate && this.abbyLock) { interact({ kind: 'door' }); return false; }
      if (nr < (this.abbyStoryState.scene > 0 ? STORY[this.abbyStoryState.scene - 1].gate : 0)) return false;
      // Searching a room allows returning to every previously visited row.
      const best = this.bestRow;
      this.bestRow = Math.min(best, 6);
      const moved = original.move.call(this, dx, dr);
      this.bestRow = Math.max(best, this.bestRow);
      this.idle = 0;
      return moved;
    }
    if (isAbby(this) && (this.abbyGrab || this.abbyCatch)) return false;
    // During an arcade minigame the arrow keys / swipes play the minigame instead of moving Abby.
    if (isAbby(this) && this.abbyMission?.overlay) {
      if (this.mode === 'playing' && !this.death && this.time - (this.abbyMiniLast || -1) > 0.1) {
        this.abbyMiniLast = this.time;
        this.abbyMiniInput(this.abbyMission, dx, dr);
      }
      return false;
    }
    if (isAbby(this) && this.abbySleepy > 0) return false;
    // Speelopvang: a locked gate blocks the way until enough missions are done.
    const lock = isAbby(this) && (this.abbyZone === 3 || this.abbyStory) ? this.abbyLock : null;
    if (lock && dr > 0 && this.row + dr >= lock.row) {
      if (this.time - this.abbyLockMsg > 1.4) {
        this.abbyLockMsg = this.time;
        const left = lock.need - lock.done;
        this.abbyPop = this.abbyStory
          ? { text: 'DOOR LOCKED', sub: `Solve ${left} more ${left === 1 ? 'puzzle' : 'puzzles'} to open the door`, color: '#ff6a5a', age: 0 }
          : { text: 'DE POORT IS DICHT', sub: `Nog ${left} ${left === 1 ? 'opdracht' : 'opdrachten'} nodig om verder te kunnen`, color: '#ff6a5a', age: 0 };
        this.sfx('pulse');
      }
      return false;
    }
    const moved = original.move.call(this, dx, dr);
    if (moved && isAbby(this)) { this.abbyMoves++; this.abbyCollect(); }
    return moved;
  };

  p.abbySafe = function () { return !!this.abbyGrab || !!this.abbyCatch || this.abbyGuard > 0; };

  p.lose = function (message, eagle = false) {
    if (!isAbby(this)) return original.lose.call(this, message, eagle);
    const forced = [DEATH.huggy, DEATH.mommy, DEATH.rollo, DEATH.gas, DEATH.catnap, DEATH.dark, DEATH.storyHuggy, DEATH.claw].includes(message);
    if (!eagle && !forced && this.abbySafe()) return;
    if (!eagle && /^Oops!/.test(message || '')) message = DEATH.cart;
    if (!eagle && this.mode === 'playing' && !this.death) this.abbyBurst(this.x, this.row, 20, ['#3f6fd8', '#e2406b', '#f6e6ff', '#ffd23f'], 16);
    if (!eagle) this.shake = Math.max(this.shake, 0.4);
    return original.lose.call(this, message, eagle);
  };

  p.activate = function (slot) {
    if (!isAbby(this)) return original.activate.call(this, slot);
    if (this.mode !== 'playing' || this.death || this.abbyCatch) return false;
    if (this.abbyMenu || this.abbyCards || this.abbyStoryEnd || this.abbyWorkshopUI) return false;
    if (this.abbyMission?.overlay) return false;
    // Story mode: Abby only has the Grijphand, and only after she found it in the first scene.
    if (this.abbyStory && slot !== 'flight') {
      if (this.time - this.abbyLockMsg > 1.4) { this.abbyLockMsg = this.time; this.abbyPop = { text: 'GRAB HAND ONLY', sub: 'In story mode Abby has one skill: the Grab Hand (Q)', color: '#9be3ff', age: 0 }; }
      return false;
    }
    if (this.abbyStory && !this.abbyStoryHand) {
      if (this.time - this.abbyLockMsg > 1.4) { this.abbyLockMsg = this.time; this.abbyPop = { text: 'NO GRAB HAND YET', sub: 'Find the storage key, then collect the Grab Hand beside the door', color: '#9be3ff', age: 0 }; }
      return false;
    }
    if (this.abbyStory && this.abbyStoryState?.scene === 3) {
      if (this.time - this.abbyLockMsg > 1.4) { this.abbyLockMsg = this.time; this.abbyPop = { text: 'NO ROOM TO SWING', sub: 'Chains and machines everywhere · explore the factory core on foot', color: '#9be3ff', age: 0 }; }
      return false;
    }
    const lv = this.abbySkillLv || 1;
    if (slot === 'skin') {
      if (this.abbySkin === 'classic' || this.abbySkinCooldown > 0) return false;
      const ice = this.abbySkin === 'ice', hug = this.abbyHug;
      this.abbySkinCooldown = ice ? 22 : 18;
      this.abbyGuard = Math.max(this.abbyGuard, ice ? 2 : 3);
      if (hug) {
        hug.stun = Math.max(hug.stun, ice ? 6 : 2.5);
        hug.lunge = null; hug.attack = null; hug.z = 0;
        hug.row -= ice ? 1 : 4;
      }
      this.abbyBurst(this.x, this.row, 30, ice ? ['#bcefff','#74c9df','#ffffff'] : ['#ffc85a','#f1e3b1','#e89c39'], 36, 1.8);
      this.abbyPop = { text: ice ? 'IJSNOVA!' : 'STORMSCHILD!', sub: ice ? 'Achtervolger 6 s bevroren · 2 s bescherming' : 'Schokgolf duwt je achtervolger terug · 3 s bescherming', color: ice ? '#bcefff' : '#ffc85a', age: 0 };
      this.sfx('pulse');
      return true;
    }
    if (slot === 'flash') {
      // Flitslamp: blinds the chaser, pushes it back and buys extra mission time.
      const hug = this.abbyHug;
      if (this.abbyFlashCooldown > 0 || !hug || hug.intro > 0) return false;
      hug.stun = Math.max(hug.stun, 3); hug.lunge = null; hug.attack = null; hug.z = 0; hug.rage = 0; hug.rageWarn = 0;
      hug.row = Math.max(this.row - 8, hug.row - 2);
      this.abbyBlind = { age: 0, dur: 0.6 };
      this.abbyFlashCooldown = SKILL.flashCool[lv];
      const m = this.abbyMission;
      if (m && m.type !== 'freeze') m.age = Math.max(0, m.age - 5);
      this.sfx('pulse');
      this.abbyPop = { text: 'FLITS!', sub: `${foe(this)} is verblind${m ? ' · +5 s opdrachttijd' : ''}`, color: '#fff5b8', age: 0 };
      if (m?.type === 'flash') this.abbyComplete();
      return true;
    }
    if (slot === 'flight') {
      // Grijphand: shoot the grab-hand forward. Range grows with the skill level and it aims
      // around crates by itself (straight ahead first, otherwise one column to the side).
      if (this.flightCooldown > 0 || this.abbyGrab) return false;
      const range = SKILL.grabRange[lv], cap = this.abbyCap();
      const reach = (x) => {
        if (x < 0 || x > 10) return this.row;
        let to = this.row;
        for (let k = 1; k <= range; k++) {
          if (this.row + k > cap) break;
          if (this.tree(this.row + k, x)) { if (lv >= 2) continue; break; }
          to = this.row + k;
        }
        return to;
      };
      const cx = Math.round(this.x);
      let x = cx, target = reach(cx);
      for (const side of [cx - 1, cx + 1]) { const t = reach(side); if (t > target + 1) { target = t; x = side; } }
      if (target === this.row) return false;
      this.abbyGrab = { from: this.row, to: target, x, fromX: this.x, age: 0, dur: 0.5 };
      this.abbyGuard = lv >= 3 ? 1.2 : 0.8;
      this.x = x;
      this.abbyMoves++;
      // Grab mission items along the path.
      for (let r = this.row + 1; r <= target; r++) this.abbyCollect(x, r);
      this.row = target;
      this.idle = 0;
      this.hop = 0;
      if (target > this.bestRow) { this.bestRow = target; this.events.score(target); }
      this.flightCooldown = SKILL.grabCool[lv];
      this.sfx('leap');
      this.abbyPop = { text: 'GRIJPHAND!', sub: `+${target - this.abbyGrab.from} rijen vooruit`, color: '#7fa8ff', age: 0 };
      if (this.abbyMission?.type === 'grab') this.abbyComplete();
    } else {
      // Piepspeeltje: distracts Huggy Wuggy and keeps Abby safe from toy carts for a moment.
      if (this.shieldCooldown > 0) return false;
      const stun = SKILL.toyStun[lv], guard = SKILL.toyGuard[lv];
      this.abbyToy = { x: Math.max(0, Math.min(10, Math.round(this.x) + (Math.random() < 0.5 ? -2 : 2))), row: this.row - 2, age: 0, dur: stun };
      this.abbyGuard = Math.max(this.abbyGuard, guard);
      const hug = this.abbyHug;
      if (hug) { hug.stun = stun; hug.lunge = null; hug.attack = null; hug.rage = 0; hug.rageWarn = 0; hug.z = 0; }
      this.shieldCooldown = SKILL.toyCool[lv];
      // Lv 3: the squeak blast knocks the nearest carts off the belt.
      let blasted = 0;
      if (lv >= 3) for (let r = this.row - 1; r <= this.row + 2; r++) {
        if (this.kind(r) !== 'road') continue;
        for (const h of this.hazards(r)) if (Math.abs(h.x - this.x) < 4) { this.cleared.add(`${r}:${h.index}`); this.abbyBurst(h.x, r, 20, ['#ffd23f', '#ffffff', '#3f6fd8'], 12, 1.2); blasted++; }
      }
      this.sfx('gift');
      const g = String(guard).replace('.', ',');
      this.abbyPop = { text: 'PIEP PIEP!', sub: (hug ? `${foe(this)} rent achter het speeltje aan` : `${g} s veilig voor karren`) + (blasted ? ` · ${blasted} karren weggeblazen` : ''), color: '#ffd23f', age: 0 };
      this.abbyBurst(this.x, this.row, 30, ['#ffd23f', '#ffffff', '#e2406b'], 24, 1.6);
      if (this.abbyMission?.type === 'squeak' && hug) this.abbyComplete();
    }
    this.events.skills?.(Math.ceil(this.flightCooldown), Math.ceil(this.shieldCooldown));
    return true;
  };

  p.abbyEarnTrophy = function () {
    const first = !this.abbyHasTrophy;
    this.abbyTrophyRun = true; this.abbyHasTrophy = true;
    saveTrophy();
    this.abbyTrophyShow = { age: 0, first };
    this.abbyPop = null;
    this.sfx('gift'); this.sfx('event');
    this.abbyBurst(this.x, this.row, 30, ['#ffd23f', '#ffe680', '#fff6c8', '#ff9ad5', '#7dff8a'], 90, 1.6);
  };

    p.abbyBurst = function (x, row, z, colors, count, speed = 1) {
    if (!this.abbyFx) this.abbyFx = [];
    const n = this.reducedMotion ? Math.ceil(count / 4) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = (0.6 + Math.random() * 2.6) * speed;
      this.abbyFx.push({ x, r: row, z, vx: Math.cos(a) * v, vr: Math.sin(a) * v * 0.6, vz: 60 + Math.random() * 140,
        g: 260, age: 0, life: 0.5 + Math.random() * 0.6, color: colors[i % colors.length], size: 3 + Math.random() * 4 });
    }
    if (this.abbyFx.length > 450) this.abbyFx.splice(0, this.abbyFx.length - 450);
  };

  // ------------------------------------------------------------ missions

  // Highest row Abby can reach right now (a locked gate in the Speelopvang stops her).
  p.abbyCap = function () { if (this.abbyStory && this.abbyStoryState?.scene === 2) return STORY[2].gate - 1; return (this.abbyZone === 3 || this.abbyStory) && this.abbyLock ? this.abbyLock.row - 1 : Infinity; };

  p.abbyFreeTile = function (minAhead, maxAhead, opts = {}) {
    const m = this.abbyMission, cap = this.abbyCap();
    for (let tries = 0; tries < 80; tries++) {
      const r = Math.min(cap, this.row + minAhead + Math.floor(Math.random() * (maxAhead - minAhead + 1)));
      if (r < this.bestRow - 4) continue;
      const x = Math.floor(Math.random() * 11);
      if (this.tree(r, x)) continue;
      if (opts.kind && this.kind(r) !== opts.kind) continue;
      if (x === Math.round(this.x) && r === this.row) continue;
      if (m && m.items.some((it) => !it.got && Math.round(it.x) === x && it.r === r)) continue;
      return { x, r };
    }
    return opts.kind ? null : { x: Math.round(this.x), r: Math.min(cap, this.row + minAhead) };
  };

  p.abbyAddItem = function (minAhead, maxAhead, extra = {}) {
    const t = this.abbyFreeTile(minAhead, maxAhead);
    const it = { ...t, got: false, seed: Math.random() * 10, ...extra };
    this.abbyMission.items.push(it);
    return it;
  };

  // `forced`: a fixed mission (story mode) with its own `fast` (minigame speed) and `timeMul` (clock).
  p.abbyStartMission = function (forced) {
    const last = this.abbyMissionLast || [];
    const zone = this.abbyZone;
    let def = forced;
    if (!def) {
      const LIST = [MISSIONS, MISSIONS, MISSIONS2, MISSIONS3, MISSIONS4][zone] || MISSIONS, done = zone === 1 ? this.abbyDone : this.abbyZoneDone;
      let pool = LIST.filter((m) => m.tier <= done && !last.includes(m.id) && (!m.needs || m.needs(this)));
      // Skill missions are a bonus, so they show up less often.
      if (pool.some((m) => !m.needs) && Math.random() < 0.7) pool = pool.filter((m) => !m.needs);
      // Freshly unlocked missions get introduced first.
      const fresh = pool.filter((m) => m.tier === done && m.tier > 0);
      def = fresh.length && Math.random() < 0.75 ? pick(fresh) : pick(pool.length ? pool : LIST.filter((m) => m.type === 'collect'));
      this.abbyMissionLast = [def.id, ...last].slice(0, 3);
    }
    const hurry = forced ? 0 : Math.min(4, this.abbyDone * 0.35);
    // From 300 m every mission gets a bit harder: more items, longer sequences, faster minigames.
    const extra = forced ? 0 : zone === 3 ? Math.floor(this.abbyZoneDone / 2) : zone === 4 ? 1 + Math.floor(this.abbyZoneDone / 3) : 0;
    const m = { ...def, items: [], age: 0, got: 0, count: (def.count || 1) + (['collect', 'order', 'color'].includes(def.type) ? extra : 0), wrong: 0, overlay: OVERLAY.has(def.type) };
    this.abbyMission = m;
    const fast = forced ? forced.fast || 1 : zone === 2 ? 1.25 : zone === 3 ? 1.15 + Math.min(0.4, this.abbyZoneDone * 0.05) : zone === 4 ? 1.4 : 1; // minigames get quicker deeper in the factory
    if (def.type === 'collect') {
      for (let i = 0; i < m.count; i++) this.abbyAddItem(2, 7);
      m.time = 9 + m.count * 3.5 - hurry;
    } else if (def.type === 'order') {
      for (let i = 0; i < m.count; i++) this.abbyAddItem(1, 6, { num: i + 1 });
      m.time = 13 + m.count * 2.2 - hurry;
    } else if (def.type === 'color') {
      for (let i = 0; i < m.count; i++) this.abbyAddItem(2, 7);
      for (let i = 0; i < def.decoys + extra; i++) this.abbyAddItem(1, 7, { decoy: true });
      m.time = 10 + m.count * 2.5 - hurry;
    } else if (def.type === 'deliver') {
      m.count = 2;
      this.abbyAddItem(1, 4);
      m.time = 20 - hurry;
    } else if (def.type === 'belt') {
      const t = this.abbyFreeTile(2, 6, { kind: 'road' });
      if (t) {
        const dir = mod(t.r, 2) === 0 ? 1 : -1;
        m.items.push({ x: dir > 0 ? 0 : 10, r: t.r, got: false, seed: Math.random() * 10, belt: dir * (1.1 + Math.random() * 0.5) });
      } else { m.type = 'collect'; m.item = 'gift'; this.abbyAddItem(2, 6); }
      m.time = 14 - hurry;
    } else if (def.type === 'run') {
      m.targetRow = this.row + def.rows; m.count = def.rows; m.startRow = this.row;
      m.time = def.rows * 1.05 + 5 - hurry * 0.6;
    } else if (def.type === 'freeze') {
      m.rounds = (def.rounds || 1) + (zone >= 3 ? Math.floor(extra / 2) : 0); m.round = 1;
      m.phase = 'green'; m.phaseAge = 0; m.greenTime = 1.6 + Math.random() * 1.6; m.redTime = m.rounds > 1 ? 2.4 : 3;
      m.time = m.rounds * (3.2 + m.redTime) + 0.4;
    } else if (def.type === 'meter') {
      m.count = def.hits + extra; m.needle = 0; m.speed = 1.6 * fast; m.zone = 0.26; m.zoneAt = 0.3 + Math.random() * 0.4;
      m.time = 15 - hurry * 0.5;
    } else if (def.type === 'claw') {
      m.count = def.grabs + (extra >= 2 ? 1 : 0); m.clawX = 0; m.clawDir = 1; m.clawSpeed = 1.6 * fast; m.drop = null; this.abbyClawShuffle(m);
      m.time = 12 + m.count * 5 - hurry * 0.5;
    } else if (def.type === 'simon') {
      const len = forced ? def.len : Math.min(10, def.len + Math.min(2, Math.floor(this.abbyDone / 5)) + extra);
      m.seq = Array.from({ length: len }, () => Math.floor(Math.random() * 4)); m.count = len;
      m.phase = 'show'; m.phaseAge = -0.6; m.lit = -1; m.litAge = 0;
      m.time = 6 + len * 2.6 - hurry * 0.4;
    } else if (def.type === 'whack') {
      m.count = def.hits + extra * 2; m.mole = null; m.moleWait = 0.6; m.hitFx = null;
      m.moleSpeed = def.moleSpeed ? def.moleSpeed / fast : zone === 4 ? 0.65 : zone === 3 ? Math.max(0.6, 0.75 - this.abbyZoneDone * 0.02) : zone === 2 ? 0.75 : 0.95;
      m.time = 7 + m.count * 1.6 - hurry * 0.4;
    } else if (def.type === 'code') {
      const digits = Math.min(6, def.digits + (zone === 3 ? Math.floor(extra / 2) : 0));
      m.code = Array.from({ length: digits }, () => 1 + Math.floor(Math.random() * 9)); m.count = digits;
      m.entry = Array(digits).fill(0); m.cursor = 0; m.phase = 'show'; m.phaseAge = 0; m.showTime = 3.2;
      m.time = 14 + digits * 2 - hurry * 0.5;
    } else {
      m.time = 8;
    }
    m.time = Math.max(6, m.time);
    // Speelopvang: the clock gets a little tighter with every mission. Mommy's return: harder, but more time.
    if (!forced && zone === 3) m.time = Math.max(8, m.time * Math.max(0.7, 1 - this.abbyZoneDone * 0.04));
    if (!forced && zone === 4) m.time *= 1.6;
    if (forced?.timeMul) m.time = Math.max(7, m.time * forced.timeMul);
    if (m.overlay && this.abbyHug && !this.abbyHug.intro) { const h = this.abbyHug; h.lunge = null; h.z = 0; h.row = Math.min(h.row, this.row - 3); }
    this.abbySay = { text: (this.abbyDone === 0 && !forced ? 'Hallo schatje… laten we een spelletje doen! ' : '') + def.text, age: 0, dur: 3.8 };
    if (extra > 0 && zone === 3) this.abbySay.text += `  (niveau ${extra + 1})`;
    this.sfx('powerup');
  };

  // Progress text shown in the mission panel.
  p.abbyProgress = function (m) {
    if (m.type === 'run') return `${Math.max(0, Math.min(m.count, this.bestRow - m.startRow))}/${m.count} rijen`;
    if (m.type === 'freeze') return (m.rounds > 1 ? `ronde ${m.round}/${m.rounds} · ` : '') + (m.phase === 'red' ? 'NIET BEWEGEN!' : 'loop maar…');
    if (m.type === 'deliver') return m.got ? `breng hem naar de ${GOAL_NAME[m.target]}` : `pak de ${ITEM_NAME[m.item]}`;
    if (m.type === 'squeak' || m.type === 'grab' || m.type === 'flash') return m.type === 'squeak' ? 'druk op E' : m.type === 'grab' ? 'druk op Q' : 'druk op R';
    if (m.type === 'meter') return `${m.got}/${m.count} gerepareerd`;
    if (m.type === 'claw') return `${m.got}/${m.count} gegrepen`;
    if (m.type === 'simon') return m.phase === 'show' ? 'luister goed…' : `${m.got}/${m.count} tonen`;
    if (m.type === 'whack') return `${m.got}/${m.count} gemept`;
    if (m.type === 'code') return m.phase === 'show' ? 'onthoud de code!' : `cijfer ${m.cursor + 1}/${m.count}`;
    if (m.type === 'order' && m.item === 'switch') return `volgende: wissel ${m.got + 1}`;
    if (m.type === 'order') return `volgende: knop ${m.got + 1}`;
    return `${m.got}/${m.count} ${ITEM_NAME[m.item]}`;
  };

  p.abbyMistake = function (text) {
    const m = this.abbyMission;
    if (!m) return;
    m.age = Math.min(m.time - 0.5, m.age + 3);
    m.wrong++;
    this.abbyStreak = 0;
    this.sfx('pulse');
    this.shake = Math.max(this.shake, 0.25);
    this.abbyFlash = { color: '255,40,90', age: 0, dur: 0.5 };
    this.abbySay = { text, age: 0, dur: 2.2 };
    this.abbyPop = { text: 'FOUT!', sub: this.abbyStory ? '−3 seconds · something creaks in the dark…' : this.abbyZone === 3 ? '−3 seconden · de rode rook stijgt' : `−3 seconden · ${foe(this)} komt dichterbij`, color: '#ff5a7a', age: 0 };
    if (this.abbyHug && !this.abbyHug.intro && !m.overlay) this.abbyHug.row = Math.max(this.abbyHug.row, Math.min(this.row - 1, this.abbyHug.row + 1));
  };

  p.abbyCollect = function (x = Math.round(this.x), r = this.row) {
    if (this.abbyStory && this.abbyStoryTapes && this.mode === 'playing' && !this.death)
      for (const tp of this.abbyStoryTapes) if (!tp.workshop && !tp.got && tp.r === r && tp.x === x) this.abbyStoryTape(tp);
    const m = this.abbyMission;
    if (!m || this.mode !== 'playing' || this.death || this.abbyCatch) return;
    for (const it of m.items) {
      if (it.got || it.r !== r || (it.belt ? Math.abs(it.x - x) > 0.55 : it.x !== x)) continue;
      if (it.decoy) {
        it.got = true;
        this.abbyBurst(it.x, it.r, 12, ['#3f6fd8', '#1b1526'], 10, 0.8);
        this.abbyMistake(WRONG_LINES.color);
        continue;
      }
      if (m.type === 'order' && it.num !== m.got + 1) {
        for (const other of m.items) other.got = false;
        m.got = 0;
        this.abbyMistake(m.item === 'switch' ? WRONG_LINES.switch : WRONG_LINES.order);
        return;
      }
      it.got = true; m.got++;
      this.abbyBurst(it.x, it.r, 12, ['#ffd23f', '#ffffff', '#7fa8ff'], 14, 0.9);
      if (m.type === 'deliver' && m.got === 1) {
        // Picked up the item: now the machine appears further ahead.
        this.abbyAddItem(3, 7, { goal: m.target });
        this.sfx('land');
        this.abbySay = { text: m.target === 'socket' ? 'Nu naar de stroomkast ermee!' : m.target === 'vent' ? 'Snel, naar het rook-ventiel!' : m.target === 'train' ? 'Snel, naar de speelgoedtrein!' : 'Nu in de speelgoedkist, schatje!', age: 0, dur: 2 };
      } else this.sfx(m.got >= m.count ? 'gift' : 'land');
    }
    if (m.got >= m.count && m.type !== 'run' && m.type !== 'freeze' && !m.overlay) this.abbyComplete();
  };

  p.abbyComplete = function () {
    if (this.abbyStory) return this.abbyStoryComplete();
    const m = this.abbyMission;
    if (!m) return;
    this.abbyMission = null;
    this.abbyDone++;
    this.abbyZoneDone++;
    this.abbyStreak++;
    const lvBefore = this.abbySkillLv;
    this.abbySkillLv = this.abbyDone >= 7 ? 3 : this.abbyDone >= 3 ? 2 : 1;
    this.abbyMissionWait = 2.5 + Math.random() * 2.5;
    const push = 3 + Math.min(3, this.abbyStreak - 1) + (m.wrong ? 0 : 1);
    let bonus = '';
    // Every 4 missions Mommy forgives one mistake.
    if (this.abbyDone % 4 === 0 && this.abbyHearts < MAX_HEARTS) { this.abbyHearts++; bonus = ' · +1 hartje'; }
    this.flightCooldown = Math.max(0, this.flightCooldown - 3);
    this.shieldCooldown = Math.max(0, this.shieldCooldown - 3);
    const hug = this.abbyHug;
    if (hug && !hug.intro) {
      hug.row -= push; hug.lunge = null; hug.attack = null; hug.z = 0; hug.rage = 0; hug.rageWarn = 0;
      hug.stun = Math.max(hug.stun, 1.2);
    }
    const streak = this.abbyStreak > 1 ? `  ×${this.abbyStreak} REEKS` : '';
    this.abbyFlashCooldown = Math.max(0, this.abbyFlashCooldown - 3);
    // Speelopvang: count towards the next locked gate.
    const lock = this.abbyZone === 3 ? this.abbyLock : null;
    if (lock) {
      lock.done++;
      if (lock.done >= lock.need) {
        this.abbyGateIdx++;
        const nextGate = GATES3[this.abbyGateIdx];
        this.abbyLock = nextGate ? { ...nextGate, done: 0 } : null;
        this.abbyPop = { text: 'DE POORT GAAT OPEN!', sub: nextGate ? `Ga verder · de volgende poort heeft ${nextGate.need} ${nextGate.need === 1 ? 'opdracht' : 'opdrachten'} nodig` : `Laatste poort open · CatNap's slaapzaal bij ${ZONE4} m`, color: '#7dff8a', age: 0 };
        this.abbySay = { text: nextGate ? 'De poort gaat open… maar de volgende is strenger.' : 'Alle poorten zijn open. Ga maar… naar de slaapzaal.', age: 0, dur: 2.8 };
        this.abbyFlash = { color: '125,255,138', age: 0, dur: 0.6 };
        this.abbyBurst(this.x, this.row, 40, ['#7dff8a', '#ffd23f', '#ffffff'], 26, 1.4);
        this.sfx('event');
        return;
      }
    }
    this.abbyPop = this.abbySkillLv > lvBefore
      ? { text: `SKILLS LEVEL ${this.abbySkillLv}!`, sub: this.abbySkillLv === 2 ? 'Grijphand 5 rijen + over kratten · piepspeeltje langer · sneller herladen' : 'Grijphand 6 rijen · piep-explosie blaast karren weg · flitslamp sneller', color: '#9be3ff', age: 0 }
      : { text: 'OPDRACHT GELUKT!' + streak, sub: (hug ? `${foe(this)} ${push} rijen teruggeduwd · skills −3 s` : lock ? `Poort: ${lock.done}/${lock.need} opdrachten` : 'Mommy Long Legs is tevreden') + bonus, color: '#ff7bc0', age: 0 };
    this.abbySay = { text: pick(this.abbyZone === 3 ? INTERCOM_DONE : DONE_LINES), age: 0, dur: 2.4 };
    this.abbyFlash = { color: '255,123,192', age: 0, dur: 0.6 };
    this.abbyBurst(this.x, this.row, 40, ['#ff7bc0', '#ffd23f', '#ffffff'], 26, 1.4);
    this.sfx('gift');
  };

  p.abbyFail = function (reason) {
    if (this.abbyStory) return this.abbyStoryFail(reason);
    this.abbyMission = null;
    this.abbyStreak = 0;
    this.abbyHearts--;
    this.shake = Math.max(this.shake, 0.45);
    this.abbyFlash = { color: '200,0,60', age: 0, dur: 0.8 };
    if (this.abbyHearts <= 0) {
      const gas = this.abbyZone === 3;
      this.abbyCatch = { by: gas ? 'gas' : 'mommy', age: 0, dur: gas ? 1.8 : 1.3 };
      this.abbySay = { text: gas ? 'Slaap lekker, kindje…' : 'Genoeg gespeeld. Nu ben je VAN MIJ!', age: 0, dur: 2 };
      this.sfx('roar');
      return;
    }
    this.abbyMissionWait = 3.5;
    const hl = `${this.abbyHearts} ${this.abbyHearts === 1 ? 'hartje' : 'hartjes'} over`;
    this.abbySay = { text: reason || pick(this.abbyZone === 3 ? INTERCOM_FAIL : FAIL_LINES), age: 0, dur: 2.6 };
    this.abbyPop = { text: 'OPDRACHT MISLUKT!', sub: this.abbyZone === 3 ? `De rode rook stijgt (${hl}) · nieuwe opdracht komt eraan` : `Mommy verliest haar geduld (${hl}) · ${foe(this)} wordt woedend`, color: '#ff5a7a', age: 0 };
    this.sfx('boom');
    const hug = this.abbyHug;
    if (hug && !hug.intro) { hug.rageWarn = 0; hug.rage = 4.5; hug.row = Math.max(hug.row, Math.min(this.row - 1.2, hug.row + 1.5)); hug.stun = 0; }
  };

  // ------------------------------------------------------------ arcade minigames

  p.abbyClawShuffle = function (m) {
    const others = ['#3f6fd8', '#ffd23f', '#5ac46b', '#a66bff'];
    m.prizes = Array.from({ length: 5 }, () => pick(others));
    m.prizes[Math.floor(Math.random() * 5)] = 'pink';
    if (m.count - m.got > 1 && Math.random() < 0.5) m.prizes[Math.floor(Math.random() * 5)] = 'pink';
  };

  p.abbyMiniWin = function (m) {
    tone(784, 0.15, 0.16); setTimeout(() => tone(988, 0.15, 0.16), 120); setTimeout(() => tone(1319, 0.3, 0.16), 240);
    this.abbyComplete();
  };

  p.abbyMiniInput = function (m, dx, dr) {
    if (m.type === 'meter') {
      if (dr !== 1) return;
      if (m.needle >= m.zoneAt && m.needle <= m.zoneAt + m.zone) {
        m.got++; m.hitFx = 0.4; tone(660 + m.got * 160, 0.25);
        this.sfx('land');
        if (m.got >= m.count) return this.abbyMiniWin(m);
        m.zone *= 0.78; m.speed *= 1.18; m.zoneAt = 0.1 + Math.random() * (0.8 - m.zone);
      } else { tone(140, 0.3, 0.2, 'sawtooth'); this.abbyMistake('Mis! Wacht tot de naald in het groen staat.'); }
    } else if (m.type === 'claw') {
      if (m.drop || (dr !== 1 && dr !== -1)) return;
      m.drop = { age: 0, slot: Math.max(0, Math.min(4, Math.round(m.clawX))) };
      tone(330, 0.5, 0.12, 'square');
    } else if (m.type === 'simon') {
      if (m.phase !== 'input') return;
      const idx = PADS.findIndex((pd) => pd.dx === dx && pd.dr === dr);
      if (idx < 0) return;
      m.lit = idx; m.litAge = 0; tone(PADS[idx].freq, 0.35);
      if (idx === m.seq[m.got]) {
        m.got++;
        if (m.got >= m.count) return this.abbyMiniWin(m);
      } else {
        tone(130, 0.4, 0.2, 'sawtooth');
        this.abbyMistake('Vals! Luister nog een keer naar mijn melodie…');
        m.got = 0; m.phase = 'show'; m.phaseAge = -0.8;
      }
    } else if (m.type === 'whack') {
      const hole = dx === -1 ? 0 : dx === 1 ? 2 : dr === 1 ? 1 : -1;
      if (hole < 0) return;
      m.swing = { hole, age: 0 };
      const mole = m.mole;
      if (mole && mole.hole === hole && !mole.hit) {
        mole.hit = true; mole.age = Math.max(mole.age, mole.life - 0.18);
        if (mole.bad) { tone(150, 0.4, 0.2, 'sawtooth'); this.abbyMistake(this.abbyZone >= 4 ? 'Au! Niet CatNap meppen!' : 'Au! Niet Rollo meppen!'); return; }
        m.got++; tone(500 + m.got * 70, 0.12, 0.2, 'square'); this.sfx('land');
        if (m.got >= m.count) return this.abbyMiniWin(m);
      } else { m.age = Math.min(m.time - 0.5, m.age + 0.8); tone(200, 0.12, 0.1, 'square'); }
    } else if (m.type === 'code') {
      if (m.phase !== 'input') return;
      const c = m.cursor;
      if (dr === 1) { m.entry[c] = (m.entry[c] % 9) + 1; tone(440 + m.entry[c] * 40, 0.08, 0.1); }
      else if (dr === -1) { m.entry[c] = m.entry[c] <= 1 ? 9 : m.entry[c] - 1; tone(440 + m.entry[c] * 40, 0.08, 0.1); }
      else if (dx === 1) {
        if (m.entry[c] === m.code[c]) {
          m.cursor++; m.got++; tone(880, 0.2); this.sfx('land');
          if (m.got >= m.count) return this.abbyMiniWin(m);
        } else {
          m.entry[c] = 0; m.misses = (m.misses || 0) + 1;
          tone(130, 0.4, 0.2, 'sawtooth');
          this.abbyMistake('Verkeerd cijfer! Kijk nog eens goed…');
          if (m.misses % 2 === 0) { m.phase = 'show'; m.phaseAge = 0; m.showTime = 1.6; }
        }
      } else if (dx === -1 && c > 0) { m.cursor--; m.got--; }
    }
  };

  p.abbyMiniUpdate = function (dt, m) {
    m.hitFx = Math.max(0, (m.hitFx || 0) - dt);
    if (m.swing) { m.swing.age += dt; if (m.swing.age > 0.2) m.swing = null; }
    if (m.type === 'meter') {
      m.phase = (m.phase || 0) + dt * m.speed * Math.PI;
      m.needle = (Math.sin(m.phase - Math.PI / 2) + 1) / 2;
    } else if (m.type === 'claw') {
      if (m.drop) {
        m.drop.age += dt;
        if (m.drop.age >= 0.9) {
          const ok = m.prizes[m.drop.slot] === 'pink';
          m.drop = null;
          if (ok) {
            m.got++; tone(988, 0.25); this.sfx('gift');
            if (m.got >= m.count) return this.abbyMiniWin(m);
            m.clawSpeed *= 1.15;
          } else { tone(130, 0.4, 0.2, 'sawtooth'); this.abbyMistake('Dat is niet de roze knuffel!'); }
          this.abbyClawShuffle(m);
        }
      } else {
        m.clawX += m.clawDir * m.clawSpeed * dt;
        if (m.clawX > 4) { m.clawX = 4; m.clawDir = -1; } else if (m.clawX < 0) { m.clawX = 0; m.clawDir = 1; }
      }
    } else if (m.type === 'simon') {
      m.litAge += dt;
      if (m.phase === 'show') {
        m.phaseAge += dt;
        const step = 0.62, i = Math.floor(m.phaseAge / step);
        if (m.phaseAge >= 0 && i < m.seq.length && i !== m.showIdx) { m.showIdx = i; m.lit = m.seq[i]; m.litAge = 0; tone(PADS[m.seq[i]].freq, 0.4); }
        if (m.phaseAge >= m.seq.length * step + 0.2) { m.phase = 'input'; m.showIdx = -1; m.lit = -1; m.got = 0; }
      }
      if (m.litAge > 0.4 && m.phase === 'input') m.lit = -1;
    } else if (m.type === 'whack') {
      if (m.mole) {
        m.mole.age += dt;
        if (m.mole.age >= m.mole.life) { m.mole = null; m.moleWait = 0.2 + Math.random() * 0.35; }
      } else {
        m.moleWait -= dt;
        if (m.moleWait <= 0) {
          m.mole = { hole: Math.floor(Math.random() * 3), age: 0, life: m.moleSpeed, bad: !!m.decoys && Math.random() < 0.28, hit: false };
          m.moleSpeed = Math.max(0.5, m.moleSpeed * 0.97);
        }
      }
    } else if (m.type === 'code') {
      if (m.phase === 'show') { m.phaseAge += dt; if (m.phaseAge >= m.showTime) { m.phase = 'input'; m.entry = m.entry.map((d, i) => (i < m.cursor ? d : 1)); } }
    }
  };

  // ------------------------------------------------------------ the Speelstation (from 200 m)

  p.abbyEnterZone2 = function () {
    this.abbyZone = 2; this.abbyZoneDone = 0; MUSIC.zone = 2;
    this.abbyMission = null; this.abbyMissionWait = 5.5; this.abbyMissionLast = [];
    this.abbyHearts = MAX_HEARTS;
    const hug = this.abbyHug;
    if (hug) this.abbyDefeated = { ...hug, age: 0 };
    if (hug) this.abbyBurst(hug.x, hug.row, 10, ['#3b72e0', '#2f62c9', '#ffd23f'], 30, 1.4);
    this.abbyHug = null; this.abbyToy = null;
    this.abbyRolloWait = 4;
    this.abbyGate = { age: 0 };
    this.abbyGuard = Math.max(this.abbyGuard, 2);
    this.abbyPop = { text: 'DEEL 2: HET SPEELSTATION', sub: 'Huggy Wuggy is verslagen in de liftschacht · Rollo neemt de jacht over', color: '#5ff2ff', age: 0 };
    this.abbySay = { text: 'Welkom in mijn Speelstation, schatje… tijd voor NIEUWE spelletjes!', age: 0, dur: 4 };
    this.abbyFlash = { color: '95,242,255', age: 0, dur: 0.9 };
    this.shake = Math.max(this.shake, 0.6);
    this.sfx('event');
  };

  p.abbySpawnRollo = function () {
    this.abbyHug = { kind: 'rollo', row: this.row - 6, x: Math.max(1, Math.min(9, Math.round(this.x))), stun: 0, age: 0, intro: 2.4,
      rage: 0, rageWarn: 0, nextRage: 20 + Math.random() * 10, lunge: null, lungeCool: 3, tired: 0, z: 0, dust: 0, wind: 10 + Math.random() * 3 };
    this.abbyPop = { text: 'ROLLO DE OPWINDROBOT!', sub: 'Hij klimt uit een speelautomaat… zijn sleutel draait!', color: '#ff9a3c', age: 0 };
    this.abbyMissionWait = Math.max(this.abbyMissionWait, 3);
    this.sfx('roar');
    this.shake = Math.max(this.shake, 0.6);
  };

  // ------------------------------------------------------------ the Speelopvang (from 300 m)

  p.abbyEnterZone3 = function () {
    this.abbyZone = 3; this.abbyZoneDone = 0; MUSIC.zone = 3;
    this.abbyMission = null; this.abbyMissionWait = 4.5; this.abbyMissionLast = [];
    this.abbyHearts = MAX_HEARTS; this.abbyRolloWait = 0;
    const hug = this.abbyHug;
    if (hug) {
      this.abbyDefeated = { ...hug, age: 0, label: 'MOMMY LONG LEGS, HUGGY WUGGY EN ROLLO ZIJN VERDWENEN…' };
      this.abbyBurst(hug.x, hug.row, 10, ['#d9772b', '#8b93a6', '#ff4a5a'], 30, 1.4);
    }
    this.abbyHug = null; this.abbyToy = null;
    this.abbyGateIdx = 0; this.abbyLock = { ...GATES3[0], done: 0 };
    this.abbyGate = { age: 0 };
    this.abbyGuard = Math.max(this.abbyGuard, 2);
    this.abbyPop = { text: 'DEEL 3: DE SPEELOPVANG', sub: 'Mommy Long Legs en Huggy Wuggy zijn verdwenen · doe opdrachten om de poorten te openen', color: '#ff6a5a', age: 0 };
    this.abbySay = { text: 'Welkom in de Speelopvang. Alleen brave kinderen mogen verder…', age: 0, dur: 4 };
    this.abbyFlash = { color: '200,40,60', age: 0, dur: 1 };
    this.shake = Math.max(this.shake, 0.6);
    this.sfx('event');
  };

  // ------------------------------------------------------------ CatNap's slaapzaal (from 400 m)

  p.abbyEnterZone4 = function () {
    this.abbyZone = 4; this.abbyZoneDone = 0; MUSIC.zone = 4;
    this.abbyMission = null; this.abbyMissionWait = 7; this.abbyMissionLast = [];
    this.abbyHearts = MAX_HEARTS; this.abbyLock = null;
    this.abbyCatWait = 3.5;
    this.abbyGate = { age: 0 };
    this.abbyGuard = Math.max(this.abbyGuard, 2);
    this.abbyPop = { text: 'DEEL 4: CATNAP WORDT WAKKER', sub: 'Mommy Long Legs is terug · moeilijkere opdrachten, maar meer tijd', color: '#b88aff', age: 0 };
    this.abbySay = { text: 'Verrast, schatje? Mama is TERUG… en mijn spelletjes zijn nu veel moeilijker!', age: 0, dur: 4.5 };
    this.abbyFlash = { color: '140,90,220', age: 0, dur: 1 };
    this.shake = Math.max(this.shake, 0.6);
    this.sfx('event');
  };

  p.abbySpawnCatnap = function () {
    this.abbyHug = { kind: 'catnap', row: this.row - 6, x: Math.max(1, Math.min(9, Math.round(this.x))), stun: 0, age: 0, intro: 2.4,
      rage: 0, rageWarn: 0, nextRage: 22 + Math.random() * 10, lunge: null, lungeCool: 3.5, tired: 0, z: 0, dust: 0, attackCool: 5, atkIdx: -1 };
    this.abbyPop = { text: 'CATNAP!', sub: 'Hij glijdt uit de schaduw van een stapelbed… pas op voor zijn rode rook!', color: '#b88aff', age: 0 };
    this.abbyMissionWait = Math.max(this.abbyMissionWait, 3.5);
    this.sfx('roar');
    this.shake = Math.max(this.shake, 0.6);
  };

  // CatNap's own attacks. Returns true when Abby is caught.
  //  smoke  – breathes red sleeping smoke on a 3×3 area: inside it Abby falls asleep and can't move for a moment
  //  tail   – a long tail whip down Abby's column (4 rows): step sideways
  //  ambush – vanishes into the shadows and reappears on Abby's tile: move away from the purple cross
  p.abbyCatnapResolve = function (hug, a) {
    const dur = a.type === 'smoke' ? 1.4 : a.type === 'tail' ? 1.1 : 1.2;
    if (a.age < dur) return false;
    hug.attack = null; hug.attackCool = 5.5 + Math.random() * 2.5;
    const ax = Math.round(this.x);
    if (a.type === 'smoke') {
      this.abbyFog = { x: a.x, row: a.row, age: 0, dur: 2.4 };
      this.abbyBurst(a.x, a.row, 10, ['#c23a5a', '#7a2a6a', '#ff8aa0'], 26, 1.2);
      if (!this.abbySafe() && Math.abs(ax - a.x) <= 1 && Math.abs(this.row - a.row) <= 1) {
        this.abbySleepy = 1.6;
        this.abbyPop = { text: 'SLAAPROOK!', sub: 'Abby wordt slaperig en kan even niet lopen · gebruik je skills!', color: '#ff7aa8', age: 0 };
        this.sfx('pulse');
      }
      hug.tired = 0.5;
      return false;
    }
    if (a.type === 'tail') {
      for (let r = a.row - 1; r <= a.row + 2; r++) this.abbyBurst(a.x, r, 8, ['#8a64c4', '#ff4a6a'], 6, 0.8);
      this.shake = Math.max(this.shake, 0.3);
      hug.tired = 0.9;
      if (!this.abbySafe() && ax === a.x && this.row >= a.row - 1 && this.row <= a.row + 2) return true;
      if (!this.abbyPop) this.abbyPop = { text: 'ONTWEKEN!', sub: 'De staartzwiep miste', color: '#9be3ff', age: 0 };
      return false;
    }
    // ambush: reappear out of the shadows
    const hit = !this.abbySafe() && ax === a.x && this.row === a.row;
    hug.x = a.x; hug.row = Math.min(a.row, this.row) - (hit ? 0 : 0.6); hug.z = 0;
    this.abbyBurst(a.x, a.row, 20, ['#2a1840', '#8a64c4', '#ff4a6a'], 22, 1.3);
    this.shake = Math.max(this.shake, 0.35);
    this.sfx('roar');
    if (hit) return true;
    hug.tired = 1.3;
    if (!this.abbyPop) this.abbyPop = { text: 'ONTWEKEN!', sub: 'CatNap sprong uit de schaduw… en miste', color: '#9be3ff', age: 0 };
    return false;
  };

  // ------------------------------------------------------------ Huggy Wuggy

  p.abbySpawnHuggy = function () {
    this.abbyHug = { row: this.row - 6, x: Math.max(1, Math.min(9, Math.round(this.x))), stun: 0, age: 0, intro: 2.4,
      rage: 0, rageWarn: 0, nextRage: 24 + Math.random() * 10, lunge: null, lungeCool: 3.5, tired: 0, z: 0, dust: 0 };
    this.abbyPop = { text: 'HUGGY WUGGY!', sub: 'Hij kruipt uit de ventilatieschacht… RENNEN!', color: '#5aa2ff', age: 0 };
    this.abbyMissionWait = Math.max(this.abbyMissionWait, 3.2);
    this.sfx('roar');
    this.shake = Math.max(this.shake, 0.6);
  };

  p.abbyUpdateHuggy = function (dt) {
    const hug = this.abbyHug, m = this.abbyMission;
    hug.age += dt;
    if (hug.intro > 0) {
      hug.intro = Math.max(0, hug.intro - dt);
      if (!this.reducedMotion && Math.random() < dt * 8) this.abbyBurst(hug.x, hug.row, 4, ['#8b93a6', '#5a6072'], 2, 0.6);
      return false;
    }
    const frozen = (m?.type === 'freeze' && m.phase === 'red') || !!m?.overlay;
    const gap = this.row - hug.row;
    hug.lungeCool = Math.max(0, hug.lungeCool - dt);

    // Two extra Huggy attacks lock their target before the warning expires.
    if (frozen || hug.stun > 0 || this.abbyGuard > 0) hug.attack = null;
    if (hug.attack) {
      const a = hug.attack; a.age += dt;
      if (hug.kind === 'catnap') return this.abbyCatnapResolve(hug, a);
      if (a.age >= 1.25) {
        hug.attack = null; hug.tired = 1; hug.attackCool = 7;
        this.abbyBurst(a.x, a.row, 8, ['#e2406b','#ffd23f'], 16);
        if (!this.abbySafe() && (a.type === 'sweep' ? this.row === a.row : Math.round(this.x) === a.x && Math.abs(this.row - a.row) <= 1)) return true;
      }
      return false;
    }
    hug.attackCool = Math.max(0, (hug.attackCool ?? 6) - dt);
    if (hug.kind === 'catnap' && !frozen && hug.stun <= 0 && hug.tired <= 0 && !hug.lunge && !this.abbySafe() && gap < 6.5 && hug.attackCool <= 0) {
      const order = ['smoke', 'tail', 'ambush'];
      hug.atkIdx = (hug.atkIdx + 1) % order.length;
      const type = order[hug.atkIdx];
      hug.attack = { type, age: 0, x: Math.round(this.x), row: this.row };
      this.abbyPop = type === 'smoke' ? { text: 'CATNAP BLAAST RODE ROOK!', sub: 'Loop uit de rode wolk, anders val je in slaap!', color: '#ff6a8a', age: 0 }
        : type === 'tail' ? { text: 'STAARTZWIEP!', sub: 'Stap opzij uit de rode kolom!', color: '#ff7587', age: 0 }
        : { text: 'SCHADUWSPRONG!', sub: 'CatNap verdwijnt… stap weg van het paarse kruis!', color: '#b88aff', age: 0 };
      this.sfx(type === 'smoke' ? 'pulse' : 'roar');
      return false;
    }
    if (!hug.kind && !frozen && hug.stun <= 0 && hug.tired <= 0 && !hug.lunge && !this.abbySafe() && gap < 5 && hug.attackCool <= 0) {
      const type = hug.lastAttack === 'sweep' ? 'grab' : 'sweep'; hug.lastAttack = type;
      hug.attack = { type, age: 0, x: Math.round(this.x), row: this.row };
      this.abbyPop = { text: type === 'sweep' ? 'HUGGY ZWAAIT ZIJN ARMEN!' : 'HUGGY GRIJPT!', sub: type === 'sweep' ? 'Verlaat de rode rij! Ga vooruit of achteruit.' : 'Stap opzij uit de rode grijparm!', color: '#ff7587', age: 0 };
      return false;
    }

    // Rage: every now and then Huggy Wuggy goes berserk for a few seconds (with a warning first).
    if (hug.rageWarn > 0) {
      hug.rageWarn -= dt;
      if (hug.rageWarn <= 0) { hug.rage = 4; this.sfx('roar'); this.shake = Math.max(this.shake, 0.35); }
    } else if (hug.rage > 0) hug.rage = Math.max(0, hug.rage - dt);
    else if (hug.stun <= 0 && !frozen) {
      hug.nextRage -= dt;
      if (hug.nextRage <= 0) {
        hug.nextRage = 22 + Math.random() * 12;
        hug.rageWarn = 1.4;
        this.abbyPop = { text: hug.kind === 'rollo' ? 'ROLLO DRAAIT OP VOLLE TOEREN!' : hug.kind === 'catnap' ? 'CATNAP WORDT WILD!' : 'HUGGY WORDT WOEDEND!', sub: 'Hij gaat sneller rennen… pas op!', color: '#ff4a5a', age: 0 };
        this.sfx('event');
      }
    }

    // Lunge attack: crouch (telegraphed with a red cross on Abby's tile), then leap onto that tile.
    const L = hug.lunge;
    if (L) {
      L.t += dt;
      if (L.phase === 'wind') {
        if (frozen) { hug.lunge = null; return false; }
        if (L.t >= L.wind) { L.phase = 'jump'; L.t = 0; this.sfx('dash'); }
        return false;
      }
      const e = Math.min(1, L.t / L.dur);
      hug.x = L.fx + (L.tx - L.fx) * e;
      hug.row = L.fr + (L.tr - L.fr) * e;
      hug.z = Math.sin(Math.PI * e) * 70;
      if (e < 1) return false;
      hug.lunge = null; hug.attack = null; hug.z = 0;
      this.shake = Math.max(this.shake, 0.3);
      this.abbyBurst(hug.x, hug.row, 4, ['#8b93a6', '#5a6072', '#3b72e0'], 14, 1.1);
      if (Math.round(this.x) === L.tx && this.row === L.tr && !this.abbySafe()) return true;
      hug.tired = 1.1;
      hug.lungeCool = 3.2 + Math.random() * 2.6 - (hug.rage > 0 ? 1.5 : 0);
      if (!this.abbyPop) this.abbyPop = { text: 'ONTWEKEN!', sub: `${foe(this)} ${hug.kind === 'rollo' ? 'rolde' : 'sprong'} mis`, color: '#9be3ff', age: 0 };
      return false;
    }

    // Rollo runs on a wind-up key: every ~10 s he has to stop and wind himself up again.
    if (hug.kind === 'rollo' && hug.tired <= 0 && !frozen && hug.stun <= 0) {
      hug.wind -= dt;
      if (hug.wind <= 0) {
        hug.wind = 9 + Math.random() * 4; hug.tired = 1.8; hug.winding = 1.8;
        if (!this.abbyPop) this.abbyPop = { text: 'RATEL RATEL…', sub: 'Rollo moet zichzelf opwinden · ren nu!', color: '#ff9a3c', age: 0 };
      }
    }
    if (hug.tired > 0) { hug.tired = Math.max(0, hug.tired - dt); hug.winding = Math.max(0, (hug.winding || 0) - dt); return false; }
    if (frozen) return false;

    let speed = hug.kind === 'catnap' ? 1.6 + Math.min(0.6, (this.bestRow - ZONE4) / 250)
      : hug.kind === 'rollo' ? 1.5 + Math.min(0.6, (this.bestRow - ZONE2) / 250)
      : hug.story ? 1.45 + Math.min(0.55, (this.bestRow - STORY[STORY.length - 1].gate) / 80) : 0.9 + Math.min(1, (this.bestRow - 50) / 150);
    if (gap > 5) speed *= 2; else if (gap < 1.6) speed *= 0.7; // he catches up fast, but gives a fair chance when close
    if (hug.rage > 0) speed *= 1.6;
    if (hug.rageWarn > 0) speed *= 0.3;
    if (hug.stun > 0) {
      hug.stun = Math.max(0, hug.stun - dt);
      hug.row -= dt * 0.7;
      if (this.abbyToy) hug.x += Math.sign(this.abbyToy.x - hug.x) * Math.min(Math.abs(this.abbyToy.x - hug.x), dt * 3);
    } else {
      hug.row += speed * dt;
      hug.x += Math.sign(this.x - hug.x) * Math.min(Math.abs(this.x - hug.x), dt * (1.8 + speed));
      // Footstep dust
      hug.dust -= dt;
      if (hug.dust <= 0 && !this.reducedMotion) { hug.dust = 0.28; this.abbyBurst(hug.x, hug.row - 0.2, 2, hug.kind === 'catnap' ? ['#b8325a', '#5a2a6a'] : ['#5a6072', '#8b93a6'], 3, 0.4); }
      // Start a lunge when he is 1.3–3.2 rows behind
      if (!this.abbyGrab && hug.lungeCool <= 0 && gap > 1.3 && gap < 3.2 && hug.rageWarn <= 0) {
        hug.lunge = { phase: 'wind', t: 0, wind: hug.rage > 0 ? 0.55 : 0.75, dur: 0.32, tx: Math.round(this.x), tr: this.row, fx: hug.x, fr: hug.row };
        this.sfx('roar');
      }
    }
    hug.row = Math.min(this.row, Math.max(hug.row, this.row - 8));
    return hug.stun <= 0 && this.row - hug.row < 0.6 && Math.abs(hug.x - this.x) < 0.8 && !this.abbySafe();
  };

  // ------------------------------------------------------------ update

  p.update = function (dt) {
    if (!isAbby(this)) return original.update.call(this, dt);
    // Mode menu, story cards and the chapter-complete screen pause the factory (no carts, no clock, no eagle).
    if (this.mode === 'playing' && !this.death && (this.abbyMenu || this.abbyCards || this.abbyStoryEnd)) {
      this.abbyUiT += dt; this.idle = 0;
      if (this.abbyMenu) this.abbyMenu.age += dt;
      if (this.abbyCards) this.abbyCards.age += dt;
      if (this.abbyStoryEnd) this.abbyStoryEnd.age += dt;
      if (this.abbyPop) { this.abbyPop.age += dt; if (this.abbyPop.age > 1.6) this.abbyPop = null; }
      if (this.abbyDefeated) { this.abbyDefeated.age += dt; if (this.abbyDefeated.age > 3) this.abbyDefeated = null; }
      for (const f of this.abbyFx || []) { f.age += dt; f.x += f.vx * dt; f.r += f.vr * dt; f.z += f.vz * dt; f.vz -= f.g * dt; if (f.z < 0) { f.z = 0; f.vz *= -0.35; } }
      if (this.abbyFx) this.abbyFx = this.abbyFx.filter((f) => f.age < f.life);
      MUSIC.danger = 0;
      return;
    }
    if (this.abbyWorkshopUI) {
      this.abbyUiT += dt; this.idle = 0;
      const ui = this.abbyWorkshopUI;
      if (ui.core) { this.abbyCoreTick(ui, dt); return; }
      if (ui.kind === 'video' && ui.playing) {
        ui.elapsed = Math.min(12, ui.elapsed + dt);
        if (ui.elapsed >= 12) { ui.playing = false; this.abbyWorkshop.watched[ui.tape] = true; }
      }
      return;
    }
    const storageCamera = this.camera;
    original.update.call(this, dt);
    if (this.abbyStory && this.abbyStoryState?.scene <= 3) {
      this.camera = storageCamera + (Math.max(0, this.row - 2) - storageCamera) * Math.min(1, dt * 7);
      this.idle = 0;
    }

    // Effects keep animating even after a game over.
    if (this.abbyPop) { this.abbyPop.age += dt; if (this.abbyPop.age > 1.6) this.abbyPop = null; }
    if (this.abbyTrophyShow) { this.abbyTrophyShow.age += dt; if (this.abbyTrophyShow.age > 4) this.abbyTrophyShow = null; }
    if (this.abbySay) { this.abbySay.age += dt; if (this.abbySay.age > this.abbySay.dur) this.abbySay = null; }
    if (this.abbyFlash) { this.abbyFlash.age += dt; if (this.abbyFlash.age > this.abbyFlash.dur) this.abbyFlash = null; }
    for (const f of this.abbyFx || []) { f.age += dt; f.x += f.vx * dt; f.r += f.vr * dt; f.z += f.vz * dt; f.vz -= f.g * dt; if (f.z < 0) { f.z = 0; f.vz *= -0.35; } }
    if (this.abbyFx) {
      let live = 0;
      for (const f of this.abbyFx) if (f.age < f.life) this.abbyFx[live++] = f;
      this.abbyFx.length = live;
    }
    if (this.abbyToy) { this.abbyToy.age += dt; if (this.abbyToy.age > this.abbyToy.dur) this.abbyToy = null; }
    if (this.abbyGrab) {
      this.abbyGrab.age += dt;
      if (this.abbyGrab.age >= this.abbyGrab.dur) {
        this.abbyGrab = null;
        this.abbyBurst(this.x, this.row, 4, ['#7fa8ff', '#e2406b', '#ffffff'], 12, 0.8);
        this.shake = Math.max(this.shake, 0.12);
      }
    }
    if (this.abbyBlind) { this.abbyBlind.age += dt; if (this.abbyBlind.age > this.abbyBlind.dur) this.abbyBlind = null; }
    if (this.abbyGate) { this.abbyGate.age += dt; if (this.abbyGate.age > 4) this.abbyGate = null; }
    if (this.abbyFog) { this.abbyFog.age += dt; if (this.abbyFog.age > this.abbyFog.dur) this.abbyFog = null; }
    if (this.mode !== 'playing' || this.death) { MUSIC.danger = 0; return; }
    this.abbySkinCooldown = Math.max(0, (this.abbySkinCooldown || 0) - dt);
    if (this.abbyDefeated) { this.abbyDefeated.age += dt; if (this.abbyDefeated.age > 3) this.abbyDefeated = null; }
    this.abbyGuard = Math.max(0, this.abbyGuard - dt);
    if (this.abbySleepy > 0) { this.abbySleepy = Math.max(0, this.abbySleepy - dt); this.idle = 0; }
    this.abbyFlashCooldown = Math.max(0, this.abbyFlashCooldown - dt);
    const hg = this.abbyHug;
    MUSIC.danger = hg && !hg.intro ? Math.max(0, Math.min(1, 1 - (this.row - hg.row) / 6)) : 0;

    // ---- Caught: short grab animation, then game over ----
    if (this.abbyCatch) {
      const k = this.abbyCatch, hug = this.abbyHug;
      k.age += dt; this.idle = 0;
      if (k.by === 'huggy' && hug) { hug.x += (this.x - hug.x) * Math.min(1, dt * 10); hug.row += (this.row - 0.15 - hug.row) * Math.min(1, dt * 10); hug.z = 0; }
      if (k.age >= k.dur) this.lose(k.by === 'huggy' ? (hug?.story ? DEATH.storyHuggy : hug?.kind === 'rollo' ? DEATH.rollo : hug?.kind === 'catnap' ? DEATH.catnap : DEATH.huggy) : k.by === 'claw' ? DEATH.claw : k.by === 'dark' ? DEATH.dark : k.by === 'gas' ? DEATH.gas : DEATH.mommy);
      return;
    }
    // Story mode runs its own scenes, doors and finale; the shared mission code below still ticks the puzzles.
    if (this.abbyStory) { if (this.abbyStoryUpdate(dt)) return; }
    else {
    if (this.bestRow < 50) return;

    // ---- New part of the factory at 200 m ----
    if (this.bestRow >= ZONE2 && this.abbyZone === 1) this.abbyEnterZone2();
    // ---- Speelopvang at 300 m, CatNap's slaapzaal at 400 m ----
    else if (this.bestRow >= ZONE3 && this.abbyZone === 2) this.abbyEnterZone3();
    else if (this.bestRow >= ZONE4 && this.abbyZone === 3) this.abbyEnterZone4();
    // ---- Golden trophy at 500 m (once per run, saved for good) ----
    if (this.bestRow >= TROPHY_ROW && !this.abbyTrophyRun) this.abbyEarnTrophy();
    // Waiting in front of a locked gate is part of the game, so the idle timer does not run there.
    if (this.abbyZone === 3 && this.abbyLock && this.row >= this.abbyLock.row - 3) this.idle = 0;

    // ---- Chase: Huggy Wuggy (from 50 m), Rollo (Speelstation), nobody (Speelopvang), CatNap (from 400 m) ----
    if (this.abbyZone === 3) { /* no chaser in the Speelopvang: only the intercom and the gates */ }
    else if (this.abbyRolloWait > 0) { this.abbyRolloWait -= dt; if (this.abbyRolloWait <= 0) this.abbySpawnRollo(); }
    else if (this.abbyCatWait > 0) { this.abbyCatWait -= dt; if (this.abbyCatWait <= 0) this.abbySpawnCatnap(); }
    else if (!this.abbyHug) { if (this.abbyZone === 4) this.abbySpawnCatnap(); else if (this.abbyZone === 2) this.abbySpawnRollo(); else this.abbySpawnHuggy(); }
    if (this.abbyHug && this.abbyUpdateHuggy(dt)) {
      this.abbyCatch = { by: 'huggy', age: 0, dur: 0.9 };
      this.abbyMission = null;
      this.sfx('roar');
      this.shake = Math.max(this.shake, 0.7);
      return;
    }
    }

    // ---- Mommy Long Legs missions ----
    if (!this.abbyMission) {
      if (this.abbyStory) return; // story puzzles are started by abbyStoryUpdate
      this.abbyMissionWait -= dt;
      if (this.abbyMissionWait <= 0) this.abbyStartMission();
      return;
    }
    const m = this.abbyMission;
    m.age += dt;
    if (m.overlay) {
      // Arcade minigame on screen: Abby is safe from carts and the eagle timer, but the clock keeps ticking.
      this.idle = 0;
      this.abbyGuard = Math.max(this.abbyGuard, 0.25);
      this.abbyMiniUpdate(dt, m);
      if (this.abbyMission !== m) return;
    }
    // Items that fell too far behind (unreachable) are moved ahead again.
    for (const it of m.items) if (!it.got && !it.belt && it.r < this.bestRow - 5) Object.assign(it, this.abbyFreeTile(2, 6));
    if (m.type === 'belt') {
      for (const it of m.items) {
        if (it.got) continue;
        it.x += it.belt * dt;
        if (it.x > 10.6) it.x = -0.4; else if (it.x < -0.6) it.x = 10.4;
        if (it.r < this.bestRow - 5) { const t = this.abbyFreeTile(2, 6, { kind: 'road' }); if (t) it.r = t.r; }
      }
      this.abbyCollect();
      if (!this.abbyMission) return;
    }
    if (m.type === 'run' && this.bestRow >= m.targetRow) { this.abbyComplete(); return; }
    if (m.type === 'freeze') {
      m.phaseAge += dt;
      if (m.phase === 'green' && m.phaseAge >= m.greenTime) {
        m.phase = 'red'; m.phaseAge = 0; m.moves = this.abbyMoves;
        this.abbySay = { text: 'BEVRIES!', age: 0, dur: m.redTime };
        this.sfx('bell');
      } else if (m.phase === 'red') {
        this.idle = 0;
        this.abbyGuard = Math.max(this.abbyGuard, 0.2); // carts politely wait during the game
        if (this.abbyMoves !== m.moves) { this.abbyFail('Ik zag je bewegen! Stoute meid!'); return; }
        if (m.phaseAge >= m.redTime) {
          if (m.round < m.rounds) {
            m.round++; m.phase = 'green'; m.phaseAge = 0; m.greenTime = 1.2 + Math.random() * 1.6;
            this.abbySay = { text: 'Groen licht… loop maar. Nog één keer!', age: 0, dur: 1.8 };
            this.sfx('land');
          } else { this.abbyComplete(); return; }
        }
      }
    }
    if (m.type !== 'freeze' && m.age >= m.time) this.abbyFail(m.overlay ? 'Te laat! Game over voor dit spelletje…' : undefined);
  };

  // ------------------------------------------------------------------ drawing

  p.character = function (x, row, z = 0, scale = 1) {
    if (!isAbby(this)) return original.character.call(this, x, row, z, scale);
    const c = this.ctx, g = this.abbyGrab;
    let drawRow = row, lift = 0, lean = 0;
    if (g) {
      const e = Math.min(1, g.age / g.dur), ease = 1 - (1 - e) * (1 - e);
      drawRow = g.from + (g.to - g.from) * ease;
      if (g.fromX !== undefined) x = g.fromX + (g.x - g.fromX) * ease;
      lift = Math.sin(Math.PI * e) * 22;
      lean = -0.18;
    }
    if (g) {
      // The stretchy grab-hand cable to the target row.
      const from = this.project(x, drawRow, z + lift + 30), to = this.project(g.x, g.to, 30);
      c.save(); c.strokeStyle = '#3f6fd8'; c.lineWidth = 4; c.setLineDash([6, 4]);
      c.beginPath(); c.moveTo(from.x, from.y); c.lineTo(to.x, to.y); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#3f6fd8'; c.beginPath(); c.arc(to.x, to.y, 8, 0, TAU); c.fill();
      c.fillRect(to.x - 9, to.y - 14, 4, 8); c.fillRect(to.x - 3, to.y - 16, 4, 9); c.fillRect(to.x + 3, to.y - 14, 4, 8);
      c.restore();
    }
    const at = this.project(x, drawRow, z + lift);
    const shadow = this.project(x, drawRow, 0);
    c.save(); c.fillStyle = '#00000038'; c.beginPath(); c.ellipse(shadow.x, shadow.y + 3, 17, 7, 0, 0, TAU); c.fill(); c.restore();
    c.save(); c.translate(at.x, at.y); c.scale(scale, scale); c.rotate(lean);
    const step = this.hop > 0 && !this.reducedMotion ? Math.sin((this.hop / 0.18) * Math.PI) * 3 : 0;
    // Legs and shoes
    c.fillStyle = '#2c2338'; c.fillRect(-11, -10 - step, 8, 12); c.fillRect(4, -10 + step, 8, 12);
    // Backpack with two grab-hands (blue + red)
    c.fillStyle = '#5b5f72'; c.fillRect(-20, -34, 40, 10);
    c.strokeStyle = '#3f6fd8'; c.lineWidth = 4; c.beginPath(); c.moveTo(-19, -30); c.quadraticCurveTo(-30, -26, -28, -12); c.stroke();
    c.fillStyle = '#3f6fd8'; c.beginPath(); c.arc(-28, -10, 5, 0, TAU); c.fill();
    c.strokeStyle = '#e2406b'; c.beginPath(); c.moveTo(19, -30); c.quadraticCurveTo(30, -26, 28, -12); c.stroke();
    c.fillStyle = '#e2406b'; c.beginPath(); c.arc(28, -10, 5, 0, TAU); c.fill();
    // Purple hoodie
    c.fillStyle = this.abbySkin === 'ice' ? '#74c9df' : this.abbySkin === 'storm' ? '#e89c39' : '#7a4bc2'; c.fillRect(-14, -34, 28, 26);
    c.fillStyle = '#f6e6ff'; c.fillRect(-8, -33, 16, 3);
    if (this.abbySkin === 'ice') {
      c.fillStyle = '#d9f8ff'; c.beginPath(); c.moveTo(-17,-60); c.lineTo(-14,-74); c.lineTo(-6,-64); c.lineTo(0,-78); c.lineTo(7,-64); c.lineTo(14,-74); c.lineTo(18,-60); c.fill();
    } else if (this.abbySkin === 'storm') {
      c.fillStyle = '#f4d878'; c.beginPath(); c.moveTo(2,-31); c.lineTo(-7,-19); c.lineTo(0,-19); c.lineTo(-3,-9); c.lineTo(9,-23); c.lineTo(2,-23); c.fill();
      c.fillStyle = '#45576a'; c.fillRect(-23,-35,10,8); c.fillRect(13,-35,10,8);
    }
    // Head, long brown hair + ponytail with a pink bow
    c.fillStyle = '#4a2c22'; c.fillRect(-15, -60, 30, 30);
    c.fillStyle = '#f0c6a4'; c.fillRect(-12, -55, 24, 22);
    c.fillStyle = '#4a2c22'; c.fillRect(-14, -61, 28, 9);
    const sway = this.reducedMotion ? 0 : Math.sin(this.time * 6) * 2;
    c.fillRect(13, -58, 7, 22 + sway);
    c.fillStyle = '#e2406b'; c.fillRect(12, -61, 9, 5);
    c.fillStyle = '#1b1526';
    const blink = !this.reducedMotion && mod(this.time, 3.1) < 0.12;
    if (blink) { c.fillRect(-6, -45, 3, 1); c.fillRect(5, -45, 3, 1); } else { c.fillRect(-6, -46, 3, 3); c.fillRect(5, -46, 3, 3); }
    const scared = this.abbyHug && this.row - this.abbyHug.row < 3;
    c.fillStyle = '#a05a48'; scared ? c.fillRect(-2, -39, 5, 4) : c.fillRect(-3, -38, 7, 2);
    c.restore();
    if (this.abbySleepy > 0) {
      // Red sleeping smoke: drowsy "Zzz" above Abby
      const top = this.project(x, drawRow, z + 70);
      c.save(); c.fillStyle = '#ff9ab8'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center';
      for (let i = 0; i < 3; i++) { const k = mod(this.time * 0.9 + i / 3, 1); c.globalAlpha = 1 - k; c.fillText('Z', top.x + 8 + k * 16, top.y - k * 26); }
      c.restore();
    }
    if (this.abbyGuard > 0 && !g) {
      const top = this.project(x, drawRow, z + 36);
      c.save(); c.globalAlpha = 0.25 + Math.sin(this.time * 8) * 0.08; c.strokeStyle = '#ffd23f'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(top.x, top.y, 30, 40, 0, 0, TAU); c.stroke(); c.restore();
    }
  };

  // Thin floor details only need their top face. Avoid four polygons and
  // temporary vertex arrays per tile; keep the same projected top and height.
  p.abbyFloor = function (x, row, width, depth, height, color, z = 0) {
    const c = this.ctx, at = this.project(x, row, z + height);
    const wx = width * 21.5, wy = width * 9, d = depth * 14;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(at.x - wx - d, at.y - wy + d);
    c.lineTo(at.x + wx - d, at.y + wy + d);
    c.lineTo(at.x + wx + d, at.y + wy - d);
    c.lineTo(at.x - wx + d, at.y - wy - d);
    c.closePath(); c.fill();
  };

  // Factory floor, conveyor belts and walls — drawn between each floor strip and its obstacles.
  p.drawFactoryRow = function (row, kind) {
    if (row >= ZONE3) return this.drawPlaycareRow(row, kind);
    if (row >= ZONE2) return this.drawStationRow(row, kind);
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    for (let x = -5; x < 17; x++) {
      let tile;
      if (x < -1.5) tile = mod(x + row, 2) ? '#3a3448' : '#413a50';
      else if (x > 11.5) tile = mod(x + row, 2) ? '#2b2f3c' : '#323646';
      else tile = kind === 'road' ? (x % 2 ? '#26262e' : '#2c2c35') : (mod(x + row, 2) ? '#596173' : '#646c80');
      this.abbyFloor(x, row, 0.98, 0.98, 0.5, tile, 10);
    }
    if (kind === 'road') {
      // Conveyor belt: moving ridges + yellow/black safety edges
      const dir = row % 2 === 0 ? 1 : -1, off = mod(t * 1.6 * dir, 1);
      for (let x = -1; x <= 11; x++) this.abbyFloor(x + off - 0.5, row, 0.07, 0.86, 0.3, '#3b3b46', 11);
      for (let x = -1; x <= 11; x++) {
        const col = mod(x, 2) ? '#ffd23f' : '#1d1d22';
        this.abbyFloor(x, row - 0.47, 0.98, 0.06, 1.5, col, 10.5);
        this.abbyFloor(x, row + 0.47, 0.98, 0.06, 1.5, col, 10.5);
      }
    } else if (mod(row * 5 + 1, 7) === 0) {
      // Rivets on metal floor plates
      for (let x = 0; x <= 10; x += 2) { const at = this.project(x + 0.3, row - 0.3, 11); c.fillStyle = '#8b93a6'; c.fillRect(at.x - 1.5, at.y - 1.5, 3, 3); }
    }
    // Flickering ceiling lamp pools of light
    if (mod(row, 5) === 2) {
      const flick = this.reducedMotion ? 1 : (hash(Math.floor(t * 6) + row) > 0.08 ? 1 : 0.2);
      c.save(); c.globalAlpha = 0.13 * flick;
      for (const x of [2.5, 7.5]) this.abbyFloor(x, row, 2.2, 1.2, 0.2, '#fff2c4', 11);
      c.restore();
    }

    // ---- Left wall: colourful factory panels, posters and toy-shaped doors ----
    const L = -1.5;
    this.cube(L - 0.12, row, 0.2, 1, 100, '#4b3f68', '#2e2645', '#3c3257', 10);
    this.cube(L + 0.05, row, 0.1, 1, 10, '#ffd23f', '#b8941d', '#d8ae2b', 10);
    const slot = mod(row, 7);
    if (slot === 0) {
      // Big toy-shaped door with a smiley
      this.cube(L + 0.12, row, 0.12, 0.86, 72, '#e2406b', '#9a2246', '#bf3058', 10);
      const at = this.project(L + 0.2, row, 58);
      c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(at.x, at.y, 9, 0, TAU); c.fill();
      c.fillStyle = '#1b1526'; c.fillRect(at.x - 4, at.y - 3, 2, 2); c.fillRect(at.x + 2, at.y - 3, 2, 2);
      c.strokeStyle = '#1b1526'; c.lineWidth = 1.5; c.beginPath(); c.arc(at.x, at.y + 1, 4, 0.2, Math.PI - 0.2); c.stroke();
    } else if (slot === 3) {
      // Faded welcome poster
      this.cube(L + 0.1, row, 0.05, 0.8, 34, '#f6e6ff', '#b8a8c8', '#d8c8e8', 44);
      const at = this.project(L + 0.16, row, 64);
      c.fillStyle = '#3f6fd8'; c.fillRect(at.x - 9, at.y - 10, 18, 7);
      c.fillStyle = '#e2406b'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.fillText('SPEEL', at.x, at.y + 3);
      c.fillText('MET ONS!', at.x, at.y + 11);
    } else if (slot === 5) {
      // Wall pipes
      for (const z of [26, 46]) this.cube(L + 0.2, row, 0.16, 1, 6, '#8b93a6', '#5a6072', '#717889', z);
    }

    // ---- Right side: dark toy shelves ----
    if (mod(row, 3) === 0) {
      this.cube(12.6, row, 0.9, 0.9, 52, '#3a2e24', '#22190f', '#2d2219', 10);
      const colors = ['#3f6fd8', '#e2406b', '#ffd23f', '#5ac46b'];
      for (let i = 0; i < 3; i++) this.cube(12.5 + (i - 1) * 0.26, row, 0.2, 0.3, 10, colors[mod(row + i, 4)], '#22190f', '#2d2219', 62);
    }
    if (this.abbyStory) this.drawStoryRow(row);
  };

  // Speelstation (from 200 m): neon arcade floor, toy-train tracks, arcade cabinets and neon signs.
  p.drawStationRow = function (row, kind) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    for (let x = -5; x < 17; x++) {
      let tile;
      if (x < -1.5) tile = mod(x + row, 2) ? '#2a1d44' : '#31224f';
      else if (x > 11.5) tile = mod(x + row, 2) ? '#1d1a33' : '#231f3d';
      else tile = kind === 'road' ? (x % 2 ? '#2b2124' : '#33272a') : (mod(x + row, 2) ? '#3d2f6b' : '#1f6f78');
      this.abbyFloor(x, row, 0.98, 0.98, 0.5, tile, 10);
    }
    if (kind === 'road') {
      // Toy train track: wooden sleepers + two shiny rails
      for (let x = -1; x <= 11; x++) for (const dx of [-0.25, 0.25]) this.abbyFloor(x + dx, row, 0.14, 0.86, 1.5, '#7a4e2c', 10.5);
      for (const dr of [-0.22, 0.22]) for (let x = -1; x <= 11; x++) this.abbyFloor(x, row + dr, 1, 0.06, 2.5, '#d8dde8', 12);
    } else if (mod(row, 4) === 1) {
      // Glowing arcade floor stripes
      const glow = this.reducedMotion ? 0.35 : 0.25 + Math.sin(t * 3 + row) * 0.12;
      c.save(); c.globalAlpha = glow;
      for (let x = 0; x <= 10; x += 5) this.abbyFloor(x, row, 0.9, 0.12, 0.2, '#ff5ad1', 11);
      c.restore();
    }
    // Neon ceiling glow
    if (mod(row, 4) === 3) {
      c.save(); c.globalAlpha = 0.1;
      for (const x of [2.5, 7.5]) this.cube(x, row, 2.4, 1.2, 0.2, mod(row, 8) === 3 ? '#5ff2ff' : '#ff5ad1', '#5ff2ff', '#5ff2ff', 11);
      c.restore();
    }
    // Distinct districts, readable platforms and directional floor markings.
    const district = Math.floor((row - ZONE2) / 30) % 3;
    if (kind !== 'road' && mod(row, 5) === 0) {
      const at = this.project(5, row, 12);
      c.save(); c.fillStyle = '#f4d878'; c.font = 'bold 19px sans-serif'; c.textAlign = 'center'; c.fillText('↑  ↑  ↑', at.x, at.y); c.restore();
    }
    if (mod(row - ZONE2, 30) === 8) {
      const at = this.project(-1.2, row, 85);
      c.save(); c.fillStyle = '#f4d878'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center';
      c.fillText(['01 · SPEELHAL','02 · TREINDEPOT','03 · KLOKKENWERK'][district], at.x, at.y); c.restore();
    }
    if (district === 2 && mod(row, 4) === 0) {
      const at = this.project(12.5, row, 85);
      c.save(); c.translate(at.x, at.y); c.rotate(t * .5); c.strokeStyle = '#cba76c'; c.lineWidth = 5;
      c.beginPath(); c.arc(0,0,19,0,TAU); c.stroke();
      for (let k=0;k<8;k++) { c.rotate(TAU/8); c.fillStyle='#cba76c'; c.fillRect(-3,17,6,9); } c.restore();
    }
    // Big entrance gate at exactly 200 m
    if (row === ZONE2) {
      for (const x of [-0.7, 10.7]) this.cube(x, row, 0.5, 0.5, 120, '#ff5ad1', '#a82a83', '#d23fa8', 10);
      this.cube(5, row, 11.8, 0.4, 22, '#2a1d44', '#1a1230', '#22183a', 130);
      const at = this.project(5, row, 141);
      c.save(); c.textAlign = 'center'; c.font = 'bold 22px sans-serif'; c.lineWidth = 5; c.strokeStyle = '#1b1526';
      const on = this.reducedMotion || mod(t * 2, 3) > 0.2;
      c.strokeText('★ HET SPEELSTATION ★', at.x, at.y + 8); c.fillStyle = on ? '#5ff2ff' : '#2a7a85'; c.fillText('★ HET SPEELSTATION ★', at.x, at.y + 8);
      c.restore();
    }
    // ---- Left wall: dark purple panels with neon signs and ticket windows ----
    const L = -1.5;
    this.cube(L - 0.12, row, 0.2, 1, 100, '#33215a', '#1d1236', '#281a48', 10);
    this.cube(L + 0.05, row, 0.1, 1, 6, '#5ff2ff', '#2a7a85', '#3fa9b4', 10);
    const slot = mod(row, 6);
    if (slot === 0 || slot === 3) {
      const at = this.project(L + 0.2, row, 66);
      const text = slot === 0 ? ['SPEEL', 'HAL'] : ['TREIN', '→ →'];
      const on = this.reducedMotion || hash(Math.floor(t * 5) + row) > 0.1;
      c.save(); c.textAlign = 'center'; c.font = 'bold 9px sans-serif';
      c.shadowColor = slot === 0 ? '#ff5ad1' : '#ffd23f'; c.shadowBlur = on ? 10 : 0;
      c.fillStyle = on ? (slot === 0 ? '#ff8ae0' : '#ffe27a') : '#55406a';
      c.fillText(text[0], at.x, at.y); c.fillText(text[1], at.x, at.y + 11); c.restore();
    } else if (slot === 4) {
      // Ticket window
      this.cube(L + 0.12, row, 0.1, 0.8, 30, '#ffd23f', '#b8941d', '#d8ae2b', 24);
      const at = this.project(L + 0.2, row, 40); c.fillStyle = '#1b1526'; c.fillRect(at.x - 6, at.y - 7, 12, 10);
    }
    // ---- Right side: arcade cabinets with flickering screens ----
    if (mod(row, 2) === 0) {
      this.cube(12.6, row, 0.8, 0.8, 60, '#2a1d44', '#140d24', '#1e1533', 10);
      const at = this.project(12.25, row, 55), hue = ['#5ff2ff', '#ff5ad1', '#ffd23f', '#7dff8a'][mod(row / 2, 4)];
      c.fillStyle = this.reducedMotion || mod(t * 3 + row, 2) > 0.1 ? hue : '#222';
      c.fillRect(at.x - 9, at.y - 8, 16, 12);
    }
  };

  // Speelopvang (from 300 m, Poppy Playtime chapter 3 style): faded playcare foam mats, painted walls with
  // sun and cloud murals, red sleeping-gas vents, toy-car lanes and locked gates. From 400 m it turns into
  // CatNap's slaapzaal: darker purple floors with bunk beds and moon murals.
  p.drawPlaycareRow = function (row, kind) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time, dorm = row >= ZONE4;
    const mats = dorm ? ['#3a2c4a', '#2e2440', '#3f2a52'] : ['#3e6b66', '#7d6e38', '#7a4a55'];
    for (let x = -5; x < 17; x++) {
      let tile;
      if (x < -1.5) tile = mod(x + row, 2) ? (dorm ? '#221a30' : '#2c3a3a') : (dorm ? '#281f38' : '#334343');
      else if (x > 11.5) tile = mod(x + row, 2) ? (dorm ? '#1d1729' : '#283232') : (dorm ? '#231c31' : '#2e3939');
      else tile = kind === 'road' ? (x % 2 ? '#24222a' : '#2a2830') : mats[mod(Math.floor(x / 2) + row, 3)];
      this.abbyFloor(x, row, 0.98, 0.98, 0.5, tile, 10);
    }
    if (kind === 'road') {
      // Toy-car lane: dashed centre line with red/white kerbs
      const off = this.reducedMotion ? 0 : mod(t * 0.8, 2);
      for (let x = -1; x <= 11; x += 2) this.abbyFloor(x + off - 1, row, 0.5, 0.08, 0.3, '#e8e2d0', 11);
      for (let x = -1; x <= 11; x++) {
        const col = mod(x, 2) ? '#c8323c' : '#e8e2d0';
        this.abbyFloor(x, row - 0.47, 0.98, 0.06, 1.5, col, 10.5);
        this.abbyFloor(x, row + 0.47, 0.98, 0.06, 1.5, col, 10.5);
      }
    } else if (mod(row, 6) === 2) {
      // Hopscotch squares painted on the mats
      for (const x of [3, 4, 5]) this.abbyFloor(x, row, 0.7, 0.7, 0.2, '#e8e2d044', 11);
    }
    // Drifting red sleeping gas close to the floor
    if (mod(row, 5) === 1) {
      const drift = this.reducedMotion ? 0 : Math.sin(t * 0.4 + row) * 3;
      c.save(); c.globalAlpha = dorm ? 0.16 : 0.12;
      this.abbyFloor(5 + drift, row, 3.2, 1.4, 0.2, '#d0304a', 12);
      c.restore();
    }
    // Entrance arches at 300 m and 400 m
    if (row === ZONE3 || row === ZONE4) {
      const col = row === ZONE3 ? ['#3e8f84', '#245a53', '#2f7468'] : ['#6d4aa8', '#3e2670', '#55388a'];
      for (const x of [-0.7, 10.7]) this.cube(x, row, 0.5, 0.5, 120, ...col, 10);
      this.cube(5, row, 11.8, 0.4, 22, '#2a2030', '#1a1220', '#221828', 130);
      const at = this.project(5, row, 141);
      const label = row === ZONE3 ? '★ DE SPEELOPVANG ★' : '☾ CATNAP’S SLAAPZAAL ☾';
      c.save(); c.textAlign = 'center'; c.font = 'bold 22px sans-serif'; c.lineWidth = 5; c.strokeStyle = '#1b1526';
      const on = this.reducedMotion || mod(t * 2, 3) > 0.2;
      c.strokeText(label, at.x, at.y + 8); c.fillStyle = on ? (row === ZONE3 ? '#ffd86a' : '#c9a6ff') : '#6a5a4a'; c.fillText(label, at.x, at.y + 8);
      c.restore();
    }
    // Locked gates: bars across the whole room, they slide up once enough missions are done
    const gi = GATES3.findIndex((gt) => gt.row === row);
    if (gi >= 0) this.drawPlaycareGate(row, gi);

    // ---- Left wall: painted playcare wall with murals and red-gas pipes ----
    const L = -1.5;
    this.cube(L - 0.12, row, 0.2, 1, 100, dorm ? '#3a2c52' : '#4f8a80', dorm ? '#221838' : '#2e544e', dorm ? '#2e2246' : '#3f7068', 10);
    this.cube(L + 0.05, row, 0.1, 1, 14, dorm ? '#6d4aa8' : '#d8b64a', dorm ? '#3e2670' : '#8a7228', dorm ? '#55388a' : '#b0922f', 10);
    const slot = mod(row, 8);
    if (slot === 0) {
      // Smiling sun mural (a crescent moon in the dorm)
      const at = this.project(L + 0.2, row, 66);
      c.save();
      if (dorm) { c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(at.x, at.y, 12, 0, TAU); c.fill(); c.fillStyle = '#3a2c52'; c.beginPath(); c.arc(at.x + 5, at.y - 3, 10, 0, TAU); c.fill(); }
      else {
        c.fillStyle = '#ffc93a'; c.beginPath(); c.arc(at.x, at.y, 11, 0, TAU); c.fill();
        c.strokeStyle = '#ffc93a'; c.lineWidth = 2;
        for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; c.beginPath(); c.moveTo(at.x + Math.cos(a) * 14, at.y + Math.sin(a) * 14); c.lineTo(at.x + Math.cos(a) * 19, at.y + Math.sin(a) * 19); c.stroke(); }
        c.fillStyle = '#1b1526'; c.fillRect(at.x - 5, at.y - 3, 2, 2); c.fillRect(at.x + 3, at.y - 3, 2, 2);
        c.strokeStyle = '#1b1526'; c.lineWidth = 1.5; c.beginPath(); c.arc(at.x, at.y + 1, 5, 0.2, Math.PI - 0.2); c.stroke();
      }
      c.restore();
    } else if (slot === 3) {
      // Cloud mural / crayon drawing
      const at = this.project(L + 0.2, row, 60);
      c.fillStyle = dorm ? '#8a78a8' : '#f0ece0';
      c.beginPath(); c.arc(at.x - 7, at.y, 7, 0, TAU); c.arc(at.x + 2, at.y - 4, 9, 0, TAU); c.arc(at.x + 10, at.y + 1, 6, 0, TAU); c.fill();
    } else if (slot === 5) {
      // Red-gas pipe with a valve that leaks a little smoke
      for (const z of [30]) this.cube(L + 0.2, row, 0.18, 1, 8, '#a83a3a', '#6a2020', '#882c2c', z);
      const at = this.project(L + 0.3, row, 46);
      c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(at.x, at.y, 4, 0, TAU); c.fill();
      if (!this.reducedMotion) { const k = mod(t * 0.8 + row, 1); c.save(); c.globalAlpha = 0.35 * (1 - k); c.fillStyle = '#e0405a'; c.beginPath(); c.arc(at.x + k * 10, at.y - k * 30, 5 + k * 8, 0, TAU); c.fill(); c.restore(); }
    } else if (slot === 6) {
      const at = this.project(L + 0.2, row, 70);
      c.save(); c.textAlign = 'center'; c.font = 'bold 8px sans-serif'; c.fillStyle = dorm ? '#c9a6ff' : '#ffd86a';
      c.fillText(dorm ? 'BEDTIJD' : 'SPEELTIJD', at.x, at.y); c.fillText(dorm ? 'STIL ZIJN' : 'IS LEUK!', at.x, at.y + 10); c.restore();
    }
    // ---- Right side: cubby lockers in the playcare, bunk beds in the dorm ----
    if (mod(row, 3) === 0) {
      if (dorm) {
        this.cube(12.6, row, 0.9, 0.9, 14, '#5a3a2a', '#3a2418', '#4a2e20', 10);
        this.cube(12.6, row, 0.9, 0.9, 6, '#c9a6ff', '#7a5aa8', '#9a7ad0', 24);
        this.cube(12.6, row, 0.9, 0.9, 14, '#5a3a2a', '#3a2418', '#4a2e20', 56);
        this.cube(12.6, row, 0.9, 0.9, 6, '#8ab0e8', '#5a7ab0', '#6a90c8', 70);
      } else {
        this.cube(12.6, row, 0.9, 0.9, 56, '#d8b64a', '#8a7228', '#b0922f', 10);
        const colors = ['#c8323c', '#3e8f84', '#3f6fd8'];
        for (let i = 0; i < 3; i++) { const at = this.project(12.25, row + (i - 1) * 0.28, 50); c.fillStyle = colors[i]; c.fillRect(at.x - 5, at.y - 6, 10, 10); }
      }
    }
  };

  p.drawPlaycareGate = function (row, gi) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    const locked = this.abbyZone <= 3 && gi >= this.abbyGateIdx;
    const lock = locked && gi === this.abbyGateIdx ? this.abbyLock : null;
    const lift = locked ? 0 : 90;
    for (const x of [-0.7, 10.7]) this.cube(x, row, 0.4, 0.4, 110, '#5a5f6a', '#33363e', '#454a54', 10);
    for (let x = 0; x <= 10; x++) this.cube(x, row, 0.12, 0.12, locked ? 80 : 14, locked ? '#c8323c' : '#7dff8a', locked ? '#7a1a22' : '#3a8a44', locked ? '#a02830' : '#5ac46b', 10 + lift);
    this.cube(5, row, 11.4, 0.2, 8, '#5a5f6a', '#33363e', '#454a54', 90 + (locked ? 0 : 10));
    const at = this.project(5, row, 70);
    c.save(); c.textAlign = 'center';
    if (locked) {
      // Padlock with the mission counter
      c.fillStyle = '#ffd23f'; c.fillRect(at.x - 16, at.y - 6, 32, 24);
      c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.beginPath(); c.arc(at.x, at.y - 6, 10, Math.PI, TAU); c.stroke();
      c.fillStyle = '#1b1526'; c.font = 'bold 12px sans-serif';
      c.fillText(lock ? `${lock.done}/${lock.need}` : `0/${GATES3[gi].need}`, at.x, at.y + 11);
      c.font = 'bold 13px sans-serif'; c.lineWidth = 4; c.strokeStyle = '#1b1526';
      const txt = `POORT · ${GATES3[gi].need} ${GATES3[gi].need === 1 ? 'OPDRACHT' : 'OPDRACHTEN'}`;
      c.strokeText(txt, at.x, at.y - 24); c.fillStyle = mod(t * 2, 2) > 0.3 || this.reducedMotion ? '#ff8a7a' : '#ffd23f'; c.fillText(txt, at.x, at.y - 24);
    } else {
      c.font = 'bold 13px sans-serif'; c.lineWidth = 4; c.strokeStyle = '#1b1526'; c.strokeText('OPEN', at.x, at.y - 24); c.fillStyle = '#7dff8a'; c.fillText('OPEN', at.x, at.y - 24);
    }
    c.restore();
  };

  p.playcareDecoration = function (x, row, v) {
    const c = this.ctx, dorm = row >= ZONE4;
    if (v === 0) {
      // Little slide: ladder tower + sloping chute
      this.cube(x - 0.2, row, 0.35, 0.5, 50, '#3f6fd8', '#25469a', '#3259b8', 10);
      const top = this.project(x - 0.05, row, 58), bottom = this.project(x + 0.4, row, 14);
      c.fillStyle = '#ffc93a'; c.beginPath(); c.moveTo(top.x - 4, top.y - 6); c.lineTo(top.x + 8, top.y); c.lineTo(bottom.x + 10, bottom.y); c.lineTo(bottom.x - 4, bottom.y - 8); c.closePath(); c.fill();
      return;
    }
    if (v === 1) {
      // Ball pit
      this.cube(x, row, 0.84, 0.74, 18, dorm ? '#4a3a6a' : '#3e8f84', dorm ? '#2a1e42' : '#245a53', dorm ? '#3a2c56' : '#2f7468', 10);
      const at = this.project(x, row, 30), cols = ['#c8323c', '#3f6fd8', '#ffc93a', '#5ac46b'];
      for (let i = 0; i < 7; i++) { c.fillStyle = cols[(i + row) % 4]; c.beginPath(); c.arc(at.x - 14 + (i % 4) * 9, at.y - 2 + Math.floor(i / 4) * 5 - (i % 2) * 2, 4.5, 0, TAU); c.fill(); }
      return;
    }
    if (v === 2) {
      // Kids' bed (dorm) or a little table with crayons (playcare)
      if (dorm) {
        this.cube(x, row, 0.8, 0.7, 16, '#5a3a2a', '#3a2418', '#4a2e20', 10);
        this.cube(x, row, 0.76, 0.66, 6, '#8ab0e8', '#5a7ab0', '#6a90c8', 26);
        this.cube(x - 0.25, row, 0.24, 0.5, 6, '#f0ece0', '#b8b4a8', '#d8d4c8', 32);
      } else {
        this.cube(x, row, 0.8, 0.6, 26, '#d8b64a', '#8a7228', '#b0922f', 10);
        const at = this.project(x, row, 38);
        for (let i = 0; i < 3; i++) { c.fillStyle = ['#c8323c', '#3f6fd8', '#5ac46b'][i]; c.fillRect(at.x - 10 + i * 8, at.y - 2, 3, 10); }
      }
      return;
    }
    // Toy house with a pointed roof
    this.cube(x, row, 0.74, 0.66, 36, dorm ? '#6d4aa8' : '#e8a8b8', dorm ? '#3e2670' : '#a86878', dorm ? '#55388a' : '#c88898', 10);
    const roof = this.project(x, row, 46), peak = this.project(x, row, 70);
    c.fillStyle = dorm ? '#2a1840' : '#c8323c'; c.beginPath(); c.moveTo(roof.x - 22, roof.y); c.lineTo(peak.x, peak.y); c.lineTo(roof.x + 22, roof.y); c.closePath(); c.fill();
    const door = this.project(x, row + 0.34, 22); c.fillStyle = '#1b1526'; c.fillRect(door.x - 4, door.y - 8, 8, 12);
  };

  p.decoration = function (x, row) {
    if (!isAbby(this)) return original.decoration.call(this, x, row);
    if (x < -1 || x > 11) return;
    const c = this.ctx, v = Math.floor(hash(row * 9.1 + x * 4.7) * 4);
    if (row >= ZONE3) return this.playcareDecoration(x, row, v);
    if (row >= ZONE2) return this.stationDecoration(x, row, v);
    if (v === 0) {
      // Stack of giant alphabet blocks
      const cols = [['#e2406b', '#9a2246', '#bf3058'], ['#3f6fd8', '#25469a', '#3259b8'], ['#ffd23f', '#b8941d', '#d8ae2b']];
      for (let i = 0; i < 2; i++) {
        const [a, b, d] = cols[mod(row + x + i, 3)];
        this.cube(x + (i ? 0.06 : 0), row, 0.62, 0.62, 26, a, b, d, 10 + i * 26);
      }
      const at = this.project(x, row, 50);
      c.fillStyle = '#ffffffcc'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center';
      c.fillText('ABC'[mod(row + x, 3)], at.x - 6, at.y + 6);
      return;
    }
    if (v === 1) {
      // Old toy vending machine with a glowing window
      this.cube(x, row, 0.7, 0.6, 64, '#e2406b', '#8c1f3f', '#b02c52', 10);
      const at = this.project(x - 0.35, row, 52);
      c.fillStyle = this.reducedMotion || mod(this.time * 2 + x, 3) > 0.15 ? '#9be3ff' : '#3a5f7a'; c.fillRect(at.x - 9, at.y - 9, 14, 16);
      c.fillStyle = '#ffd23f'; c.fillRect(at.x - 6, at.y - 2, 4, 4); c.fillStyle = '#5ac46b'; c.fillRect(at.x, at.y + 2, 4, 4);
      return;
    }
    if (v === 2) {
      // Pile of abandoned plush toys
      this.cube(x, row, 0.8, 0.7, 10, '#4b3f68', '#2e2645', '#3c3257', 10);
      const at = this.project(x, row, 30);
      const plush = ['#3f6fd8', '#e2406b', '#5ac46b'];
      for (let i = 0; i < 3; i++) {
        c.fillStyle = plush[i]; c.beginPath(); c.arc(at.x - 10 + i * 10, at.y - (i === 1 ? 8 : 0), 8, 0, TAU); c.fill();
        c.fillStyle = '#1b1526'; c.fillRect(at.x - 13 + i * 10, at.y - 2 - (i === 1 ? 8 : 0), 2, 2); c.fillRect(at.x - 8 + i * 10, at.y - 2 - (i === 1 ? 8 : 0), 2, 2);
      }
      return;
    }
    // Wooden toy crate (default)
    this.cube(x, row, 0.78, 0.72, 46, '#b07a45', '#6e4a28', '#8d6136', 10);
    this.cube(x, row, 0.82, 0.76, 3, '#c48c52', '#7c5430', '#9a6a3c', 56);
    const at = this.project(x, row, 34);
    c.save(); c.fillStyle = '#3b2615'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center';
    c.fillText('SPEELGOED', at.x - 2, at.y + 2); c.fillText('BREEKBAAR', at.x - 2, at.y + 11); c.restore();
  };

  p.stationDecoration = function (x, row, v) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    if (v === 0) {
      // Arcade cabinet
      this.cube(x, row, 0.62, 0.6, 62, '#3f2a7a', '#22164a', '#2f205e', 10);
      const at = this.project(x - 0.3, row, 54), hue = ['#5ff2ff', '#ff5ad1', '#7dff8a'][mod(row + x, 3)];
      c.fillStyle = this.reducedMotion || mod(t * 2 + x, 2.4) > 0.15 ? hue : '#1b1526'; c.fillRect(at.x - 9, at.y - 9, 15, 12);
      c.fillStyle = '#ff3a5a'; c.beginPath(); c.arc(at.x - 2, at.y + 10, 2.5, 0, TAU); c.fill();
      return;
    }
    if (v === 1) {
      // Claw machine
      this.cube(x, row, 0.7, 0.65, 24, '#e2406b', '#8c1f3f', '#b02c52', 10);
      this.cube(x, row, 0.66, 0.6, 34, '#9be3ff55', '#9be3ff33', '#9be3ff44', 34);
      const at = this.project(x, row, 50);
      c.strokeStyle = '#d8dde8'; c.lineWidth = 2; c.beginPath(); c.moveTo(at.x, at.y - 14); c.lineTo(at.x, at.y); c.stroke();
      c.fillStyle = '#ff7bc0'; c.beginPath(); c.arc(at.x - 6, at.y + 12, 5, 0, TAU); c.fill(); c.fillStyle = '#3f6fd8'; c.beginPath(); c.arc(at.x + 5, at.y + 13, 5, 0, TAU); c.fill();
      return;
    }
    if (v === 2) {
      // Stack of prize tickets and a broken toy train wagon
      this.cube(x, row, 0.8, 0.6, 22, '#2f9e8f', '#1b5e55', '#247a6f', 10);
      for (const dx of [-0.25, 0.25]) { const w = this.project(x + dx, row + 0.32, 12); c.fillStyle = '#1b1526'; c.beginPath(); c.arc(w.x, w.y, 5, 0, TAU); c.fill(); }
      const at = this.project(x, row, 40); c.fillStyle = '#ffd23f'; c.fillRect(at.x - 10, at.y - 3, 20, 5); c.fillRect(at.x - 7, at.y - 9, 14, 5);
      return;
    }
    // Prize booth with a striped awning
    this.cube(x, row, 0.78, 0.7, 40, '#5a3a8a', '#2e1d4a', '#432c6a', 10);
    for (let i = 0; i < 4; i++) this.cube(x - 0.3 + i * 0.2, row, 0.2, 0.74, 6, i % 2 ? '#ffffff' : '#ff5ad1', '#bbb', '#ddd', 50);
    const at = this.project(x, row, 30);
    c.save(); c.fillStyle = '#ffe27a'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.fillText('PRIJZEN', at.x - 2, at.y + 2); c.restore();
  };

  p.obstacle = function (x, row, len, water, index) {
    if (!isAbby(this)) return original.obstacle.call(this, x, row, len, water, index);
    const kind = mod(row * 7 + index, 3), c = this.ctx;
    if (row >= ZONE3) {
      // Speelopvang lanes: toy school bus, giant rolling ball, bumper car
      const dir = row % 2 === 0 ? 1 : -1, wheel = (wx) => { for (const dx of [-len * 0.3, len * 0.3]) { const w = this.project(wx + dx, row + 0.36, 9); c.fillStyle = '#1b1526'; c.beginPath(); c.arc(w.x, w.y, 5, 0, TAU); c.fill(); } };
      if (kind === 0) {
        this.cube(x, row, len, 0.7, 34, '#ffc93a', '#a8821a', '#d8a82a', 12);
        for (let i = 0; i < 3; i++) { const at = this.project(x - len * 0.3 + i * len * 0.3, row + 0.36, 34); c.fillStyle = '#9be3ffcc'; c.fillRect(at.x - 6, at.y - 8, 11, 8); }
        const lamp = this.project(x + dir * len * 0.52, row, 20); c.fillStyle = '#fff2a0'; c.beginPath(); c.arc(lamp.x, lamp.y, 4, 0, TAU); c.fill();
        wheel(x);
      } else if (kind === 1) {
        const roll = this.reducedMotion ? 0 : this.time * 4 * dir, at = this.project(x, row, 30);
        c.save(); c.translate(at.x, at.y); c.rotate(roll);
        c.fillStyle = '#c8323c'; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill();
        c.fillStyle = '#f0ece0'; c.fillRect(-22, -5, 44, 10); c.fillStyle = '#3f6fd8'; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill();
        c.restore();
      } else {
        this.cube(x, row, len * 0.8, 0.72, 16, '#3e8f84', '#245a53', '#2f7468', 12);
        this.cube(x, row, len * 0.85, 0.78, 6, '#1b1526', '#111', '#222', 10);
        const at = this.project(x, row, 40); c.strokeStyle = '#d8dde8'; c.lineWidth = 2; c.beginPath(); c.moveTo(at.x, at.y); c.lineTo(at.x, at.y - 18); c.stroke();
        c.fillStyle = '#ff4a5a'; c.beginPath(); c.arc(at.x, at.y - 18, 3, 0, TAU); c.fill();
      }
      return;
    }
    if (row >= ZONE2) {
      // Toy train on the tracks: a locomotive leads, the rest are coloured wagons.
      const dir = row % 2 === 0 ? 1 : -1, wheels = (wx) => { for (const dx of [-len * 0.3, len * 0.3]) { const w = this.project(wx + dx, row + 0.36, 9); c.fillStyle = '#1b1526'; c.beginPath(); c.arc(w.x, w.y, 5, 0, TAU); c.fill(); c.fillStyle = '#d8dde8'; c.beginPath(); c.arc(w.x, w.y, 1.8, 0, TAU); c.fill(); } };
      if (index === 0) {
        this.cube(x, row, len, 0.7, 26, '#e2406b', '#9a2246', '#bf3058', 12);
        this.cube(x - dir * len * 0.25, row, len * 0.4, 0.62, 22, '#3f6fd8', '#25469a', '#3259b8', 38);
        this.cube(x + dir * len * 0.25, row, 0.24, 0.24, 18, '#1b1526', '#111', '#222', 38);
        const lamp = this.project(x + dir * len * 0.52, row, 24);
        c.fillStyle = '#fff2a0'; c.beginPath(); c.arc(lamp.x, lamp.y, 4, 0, TAU); c.fill();
        if (!this.reducedMotion) { const sm = this.project(x + dir * len * 0.25, row, 70 + mod(this.time * 30, 20)); c.fillStyle = '#e8e2f466'; c.beginPath(); c.arc(sm.x, sm.y, 6, 0, TAU); c.fill(); }
      } else {
        const col = [['#ffd23f', '#b8941d', '#d8ae2b'], ['#5ac46b', '#2f7a3d', '#46a056'], ['#a66bff', '#5e35a8', '#8250d6']][kind];
        this.cube(x, row, len * 0.9, 0.66, 22, col[0], col[1], col[2], 12);
        const at = this.project(x, row, 40); c.fillStyle = '#ff7bc0'; c.beginPath(); c.arc(at.x - 6, at.y, 6, 0, TAU); c.fill(); c.fillStyle = '#3f6fd8'; c.beginPath(); c.arc(at.x + 7, at.y + 1, 6, 0, TAU); c.fill();
      }
      wheels(x);
      return;
    }
    if (kind === 1) {
      // Giant gift box riding the belt
      this.cube(x, row, len * 0.8, 0.72, 34, '#3f6fd8', '#25469a', '#3259b8', 10);
      this.cube(x, row, 0.14, 0.74, 35, '#ffd23f', '#b8941d', '#d8ae2b', 10);
      this.cube(x, row, len * 0.82, 0.12, 35, '#ffd23f', '#b8941d', '#d8ae2b', 10);
      const at = this.project(x, row, 50);
      c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(at.x - 7, at.y, 7, 4, -0.5, 0, TAU); c.ellipse(at.x + 7, at.y, 7, 4, 0.5, 0, TAU); c.fill();
    } else if (kind === 2) {
      // Toy train carriage
      this.cube(x, row, len, 0.7, 18, '#e2406b', '#9a2246', '#bf3058', 12);
      this.cube(x - len * 0.2, row, len * 0.45, 0.6, 18, '#ffd23f', '#b8941d', '#d8ae2b', 30);
      for (const dx of [-len * 0.32, len * 0.32]) { const w = this.project(x + dx, row + 0.36, 10); c.fillStyle = '#1b1526'; c.beginPath(); c.arc(w.x, w.y, 5, 0, TAU); c.fill(); }
    } else {
      // Toy-part cart full of plush arms and eyes
      this.cube(x, row, len, 0.72, 16, '#8b93a6', '#5a6072', '#717889', 12);
      const at = this.project(x, row, 34);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = i % 2 ? '#3f6fd8' : '#e2406b'; c.beginPath(); c.arc(at.x - 15 + i * 10, at.y + (i % 2) * 3, 6, 0, TAU); c.fill();
        c.fillStyle = '#ffffff'; c.fillRect(at.x - 16 + i * 10, at.y - 2 + (i % 2) * 3, 3, 3);
      }
    }
  };

  p.drawMissionItem = function (it, m) {
    const c = this.ctx, bob = this.reducedMotion ? 0 : Math.sin(this.time * 4 + it.seed) * 4;
    const ground = this.project(it.x, it.r, 10), at = this.project(it.x, it.r, 26 + bob);
    c.save();
    // Glowing ring so the target stands out (decoys get a dim blue ring, the next button a brighter one)
    const next = m.type === 'order' && it.num === m.got + 1;
    c.globalAlpha = it.decoy ? 0.3 : 0.55 + Math.sin(this.time * 5 + it.seed) * 0.2;
    c.strokeStyle = it.decoy ? '#3f6fd8' : it.goal ? '#5ac46b' : '#ff7bc0'; c.lineWidth = next || it.goal ? 4 : 3;
    c.beginPath(); c.ellipse(ground.x, ground.y, next || it.goal ? 26 : 22, next || it.goal ? 12 : 10, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
    const type = it.goal || (it.decoy ? 'blue' : m.item);
    c.textAlign = 'center';
    if ((type === 'blue' || type === 'red') && this.abbyZone >= 3) {
      // Ball-pit balls
      c.fillStyle = type === 'red' ? '#e0303c' : '#3f6fd8'; c.beginPath(); c.arc(at.x, at.y, 10, 0, TAU); c.fill();
      c.fillStyle = '#ffffff88'; c.beginPath(); c.arc(at.x - 3, at.y - 4, 3, 0, TAU); c.fill();
      if (type === 'blue') { c.strokeStyle = '#1b1526'; c.lineWidth = 2; c.beginPath(); c.moveTo(at.x - 6, at.y - 6); c.lineTo(at.x + 6, at.y + 6); c.moveTo(at.x + 6, at.y - 6); c.lineTo(at.x - 6, at.y + 6); c.stroke(); }
    } else if (type === 'crayon') {
      const col = ['#e0303c', '#3f6fd8', '#5ac46b', '#ffc93a'][Math.floor(it.seed) % 4];
      c.save(); c.translate(at.x, at.y); c.rotate(-0.5);
      c.fillStyle = col; c.fillRect(-4, -10, 8, 18); c.beginPath(); c.moveTo(-4, -10); c.lineTo(0, -17); c.lineTo(4, -10); c.fill();
      c.fillStyle = '#f0ece0'; c.fillRect(-4, -4, 8, 6); c.restore();
    } else if (type === 'ball') {
      c.fillStyle = ['#e0303c', '#3f6fd8', '#ffc93a', '#5ac46b'][Math.floor(it.seed) % 4]; c.beginPath(); c.arc(at.x, at.y, 10, 0, TAU); c.fill();
      c.fillStyle = '#ffffff88'; c.beginPath(); c.arc(at.x - 3, at.y - 4, 3, 0, TAU); c.fill();
    } else if (type === 'filter') {
      // Round gas-mask filter
      c.fillStyle = '#5a6072'; c.beginPath(); c.arc(at.x, at.y, 11, 0, TAU); c.fill();
      c.fillStyle = '#9aa1b0'; c.beginPath(); c.arc(at.x, at.y, 7, 0, TAU); c.fill();
      c.fillStyle = '#5ac46b'; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; c.fillRect(at.x + Math.cos(a) * 4 - 1, at.y + Math.sin(a) * 4 - 1, 2, 2); }
    } else if (type === 'vent') {
      // Floor vent leaking red smoke: drop the filter in here
      const g = this.project(it.x, it.r, 10);
      c.fillStyle = '#3d4456'; c.fillRect(g.x - 18, g.y - 14, 36, 14);
      c.fillStyle = '#1b1526'; for (let k = -12; k <= 12; k += 6) c.fillRect(g.x + k - 2, g.y - 12, 3, 10);
      if (!this.reducedMotion) { const k = mod(this.time, 1); c.globalAlpha = 0.5 * (1 - k); c.fillStyle = '#e0405a'; c.beginPath(); c.arc(g.x, g.y - 20 - k * 30, 10 + k * 10, 0, TAU); c.fill(); c.globalAlpha = 1; }
    } else if (type === 'block' || type === 'blue' || type === 'red') {
      c.fillStyle = type === 'red' ? '#e2406b' : '#3f6fd8'; c.fillRect(at.x - 10, at.y - 10, 20, 20);
      c.fillStyle = '#ffffff'; c.font = 'bold 13px sans-serif'; c.fillText(type === 'red' ? 'B' : 'A', at.x, at.y + 5);
      if (type === 'blue' && m.type === 'color') { c.strokeStyle = '#1b1526'; c.lineWidth = 2; c.beginPath(); c.moveTo(at.x - 7, at.y - 7); c.lineTo(at.x + 7, at.y + 7); c.moveTo(at.x + 7, at.y - 7); c.lineTo(at.x - 7, at.y + 7); c.stroke(); }
    } else if (type === 'coin') {
      c.fillStyle = '#b8941d'; c.beginPath(); c.ellipse(at.x, at.y, 10, 10, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(at.x, at.y, 8, 8, 0, 0, TAU); c.fill();
      c.fillStyle = '#8a6a10'; c.font = 'bold 10px sans-serif'; c.fillText('★', at.x, at.y + 4);
    } else if (type === 'switch') {
      c.fillStyle = '#5a6072'; c.fillRect(at.x - 12, at.y + 4, 24, 7);
      c.strokeStyle = next ? '#5ff2ff' : '#9aa1b0'; c.lineWidth = 4; c.beginPath(); c.moveTo(at.x, at.y + 5); c.lineTo(at.x - 7, at.y - 12); c.stroke();
      c.fillStyle = next ? '#5ff2ff' : '#d8dde8'; c.beginPath(); c.arc(at.x - 7, at.y - 13, 4, 0, TAU); c.fill();
      if (it.num) { c.font = 'bold 15px sans-serif'; c.lineWidth = 4; c.strokeStyle = '#1b1526'; c.strokeText(String(it.num), at.x + 8, at.y - 12); c.fillStyle = next ? '#ffd23f' : '#ffffff'; c.fillText(String(it.num), at.x + 8, at.y - 12); }
    } else if (type === 'fuse') {
      c.fillStyle = '#d8dde8'; c.fillRect(at.x - 4, at.y - 14, 8, 4); c.fillRect(at.x - 4, at.y + 8, 8, 4);
      c.fillStyle = '#9be3ffcc'; c.fillRect(at.x - 6, at.y - 10, 12, 18);
      c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.beginPath(); c.moveTo(at.x, at.y - 9); c.lineTo(at.x - 3, at.y - 2); c.lineTo(at.x + 3, at.y + 2); c.lineTo(at.x, at.y + 7); c.stroke();
    } else if (type === 'key') {
      c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.beginPath(); c.arc(at.x - 6, at.y, 6, 0, TAU); c.stroke();
      c.fillStyle = '#ffd23f'; c.fillRect(at.x, at.y - 2, 14, 4); c.fillRect(at.x + 8, at.y + 2, 3, 5); c.fillRect(at.x + 12, at.y + 2, 3, 4);
    } else if (type === 'train') {
      // Little toy locomotive waiting for its fuse
      const g = this.project(it.x, it.r, 10);
      c.fillStyle = '#e2406b'; c.fillRect(g.x - 18, g.y - 22, 36, 18); c.fillStyle = '#3f6fd8'; c.fillRect(g.x - 16, g.y - 38, 16, 16);
      c.fillStyle = '#1b1526'; c.fillRect(g.x + 6, g.y - 34, 7, 12);
      c.beginPath(); c.arc(g.x - 10, g.y - 3, 5, 0, TAU); c.arc(g.x + 10, g.y - 3, 5, 0, TAU); c.fill();
      c.fillStyle = '#ffd23f'; c.fillRect(g.x - 4, g.y - 18, 8, 8);
    } else if (type === 'button') {
      c.fillStyle = '#5a6072'; c.fillRect(at.x - 13, at.y + 2, 26, 8); c.fillStyle = next ? '#ff3a5a' : '#a8324c'; c.beginPath(); c.ellipse(at.x, at.y + 2, 11, 7, 0, Math.PI, TAU); c.fill();
      if (it.num) {
        c.font = 'bold 15px sans-serif'; c.lineWidth = 4; c.strokeStyle = '#1b1526'; c.strokeText(String(it.num), at.x, at.y - 10);
        c.fillStyle = next ? '#ffd23f' : '#ffffff'; c.fillText(String(it.num), at.x, at.y - 10);
      }
    } else if (type === 'battery') {
      c.fillStyle = '#5ac46b'; c.fillRect(at.x - 7, at.y - 12, 14, 22); c.fillStyle = '#d8dde8'; c.fillRect(at.x - 3, at.y - 15, 6, 3);
      c.fillStyle = '#ffffff'; c.fillRect(at.x - 1, at.y - 7, 2, 10); c.fillRect(at.x - 5, at.y - 3, 10, 2);
    } else if (type === 'lever') {
      c.fillStyle = '#5a6072'; c.fillRect(at.x - 10, at.y + 4, 20, 7); c.strokeStyle = '#ffd23f'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(at.x, at.y + 5); c.lineTo(at.x + 7, at.y - 12); c.stroke(); c.fillStyle = '#e2406b'; c.beginPath(); c.arc(at.x + 7, at.y - 13, 4, 0, TAU); c.fill();
    } else if (type === 'toy') {
      c.fillStyle = '#ff7bc0'; c.beginPath(); c.arc(at.x, at.y, 9, 0, TAU); c.fill(); c.beginPath(); c.arc(at.x - 7, at.y - 8, 4, 0, TAU); c.arc(at.x + 7, at.y - 8, 4, 0, TAU); c.fill();
      c.fillStyle = '#1b1526'; c.fillRect(at.x - 4, at.y - 2, 2, 2); c.fillRect(at.x + 2, at.y - 2, 2, 2);
    } else if (type === 'gift') {
      c.fillStyle = '#e2406b'; c.fillRect(at.x - 11, at.y - 9, 22, 18); c.fillStyle = '#ffd23f'; c.fillRect(at.x - 2, at.y - 9, 4, 18); c.fillRect(at.x - 11, at.y - 2, 22, 4);
      c.beginPath(); c.ellipse(at.x - 5, at.y - 12, 5, 3, -0.5, 0, TAU); c.ellipse(at.x + 5, at.y - 12, 5, 3, 0.5, 0, TAU); c.fill();
    } else if (type === 'socket') {
      // Power box on the floor: drop the battery in here
      const g = this.project(it.x, it.r, 10);
      c.fillStyle = '#3d4456'; c.fillRect(g.x - 14, g.y - 40, 28, 40); c.fillStyle = '#5ac46b'; c.fillRect(g.x - 10, g.y - 36, 20, 6);
      c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(g.x + 2, g.y - 27); c.lineTo(g.x - 5, g.y - 15); c.lineTo(g.x, g.y - 15); c.lineTo(g.x - 3, g.y - 5); c.lineTo(g.x + 6, g.y - 19); c.lineTo(g.x + 1, g.y - 19); c.closePath(); c.fill();
    } else if (type === 'hand') {
      // The Grijphand lying on the floor: a blue glove on a coiled cable
      c.strokeStyle = '#9aa1b0'; c.lineWidth = 3; c.beginPath(); c.arc(at.x + 8, at.y + 6, 6, 0, TAU * 0.8); c.stroke();
      c.fillStyle = '#3f6fd8'; c.beginPath(); c.ellipse(at.x - 2, at.y, 10, 8, 0, 0, TAU); c.fill();
      for (let k = 0; k < 4; k++) c.fillRect(at.x - 11 + k * 5, at.y - 16, 4, 10);
      c.fillStyle = '#9be3ff'; c.beginPath(); c.arc(at.x - 2, at.y + 1, 3, 0, TAU); c.fill();
    } else if (type === 'chest') {
      const g = this.project(it.x, it.r, 10);
      c.fillStyle = '#b07a45'; c.fillRect(g.x - 16, g.y - 22, 32, 22); c.fillStyle = '#8d6136'; c.fillRect(g.x - 17, g.y - 28, 34, 8);
      c.fillStyle = '#ffd23f'; c.fillRect(g.x - 3, g.y - 24, 6, 7);
    } else {
      c.fillStyle = '#c0c6d4'; c.beginPath();
      for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, r = k % 2 ? 7 : 11; c.lineTo(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r); }
      c.closePath(); c.fill(); c.fillStyle = '#5a6072'; c.beginPath(); c.arc(at.x, at.y, 3.5, 0, TAU); c.fill();
    }
    c.restore();
  };

  // Where should the guide arrow point? The next useful target of the current mission.
  p.abbyTarget = function (m) {
    if (m.type === 'run') return { x: this.x, r: m.targetRow };
    let best = null, bestD = Infinity;
    for (const it of m.items) {
      if (it.got || it.decoy || (m.type === 'order' && it.num !== m.got + 1)) continue;
      const d = Math.abs(it.x - this.x) + Math.abs(it.r - this.row);
      if (d < bestD) { bestD = d; best = it; }
    }
    return best;
  };

  p.drawMissionGuide = function (m) {
    const c = this.ctx, target = this.abbyTarget(m);
    if (!target || this.abbyGrab) return;
    const from = this.project(this.x, this.row, 30), to = this.project(target.x, target.r, 26);
    const dx = to.x - from.x, dy = to.y - from.y, dist = Math.hypot(dx, dy);
    if (dist < 50) return;
    const a = Math.atan2(dy, dx), r = 46 + (this.reducedMotion ? 0 : Math.sin(this.time * 6) * 4);
    c.save(); c.translate(from.x + Math.cos(a) * r, from.y + Math.sin(a) * r); c.rotate(a);
    c.globalAlpha = 0.85; c.fillStyle = '#ff7bc0'; c.strokeStyle = '#1b1526'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(12, 0); c.lineTo(-6, -9); c.lineTo(-2, 0); c.lineTo(-6, 9); c.closePath(); c.fill(); c.stroke();
    c.restore();
  };

  // Pink finish line for the running mission.
  p.drawFinishLine = function (m) {
    const c = this.ctx;
    for (let x = 0; x <= 10; x++) {
      const col = mod(x + Math.floor(this.time * 4), 2) ? '#ff7bc0' : '#ffffff';
      this.cube(x, m.targetRow - 0.45, 0.98, 0.1, 3, col, col, col, 11);
    }
    const at = this.project(10.6, m.targetRow, 40);
    c.save(); c.fillStyle = '#ff7bc0'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText('FINISH', at.x, at.y); c.restore();
  };

  // Huggy Wuggy: a tall blue furry toy monster with long arms and a wide toothy grin.
  p.drawHuggy = function (hug) {
    if (hug.kind === 'rollo') return this.drawRollo(hug);
    if (hug.kind === 'catnap') return this.drawCatnap(hug);
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    const L = hug.lunge, crouch = L && L.phase === 'wind' ? Math.min(1, L.t / L.wind) : 0;
    const caught = this.abbyCatch?.by === 'huggy';
    const at = this.project(hug.x, hug.row, hug.z || 0), ground = this.project(hug.x, hug.row, 0);
    const close = !hug.chained && (caught || L || (this.row - hug.row < 2.4 && hug.stun <= 0));
    const angry = hug.rage > 0 || hug.rageWarn > 0;
    const walk = hug.chained || hug.tired > 0 || L || hug.intro > 0 ? 0 : Math.sin(t * (angry ? 11 : 7)) * 4;
    c.save();
    c.fillStyle = '#00000045'; c.beginPath(); c.ellipse(ground.x, ground.y + 4, 24 - (hug.z || 0) * 0.1, 9, 0, 0, TAU); c.fill();
    c.translate(at.x, at.y);
    if (hug.intro > 0) {
      // Climbing out of a floor vent: draw the vent and clip Huggy at floor level.
      const rise = 1 - hug.intro / 2.4, ease = 1 - (1 - rise) ** 3;
      c.fillStyle = '#111219'; c.beginPath(); c.ellipse(0, 2, 34, 13, 0, 0, TAU); c.fill();
      c.strokeStyle = '#5a6072'; c.lineWidth = 3; c.stroke();
      c.beginPath(); c.rect(-120, -260, 240, 262); c.clip();
      c.translate(Math.sin(t * 30) * (1 - ease) * 3, (1 - ease) * 170);
    }
    if (angry && !this.reducedMotion) c.translate(Math.sin(t * 50) * 1.5, 0);
    c.scale(1 + crouch * 0.08, 1 - crouch * 0.18);
    // Legs
    c.fillStyle = '#2f62c9'; c.fillRect(-14, -46 + walk, 10, 46 - walk); c.fillRect(4, -46 - walk, 10, 46 + walk);
    c.fillStyle = '#ffd23f'; c.fillRect(-16, -4, 13, 6); c.fillRect(3, -4, 13, 6);
    // Body
    c.fillStyle = '#3b72e0'; c.fillRect(-18, -96, 36, 54);
    // Long arms: reaching when close, wide open during a lunge, wrapped around Abby when caught
    c.strokeStyle = '#3b72e0'; c.lineWidth = 9; c.lineCap = 'round';
    let hx, hy;
    if (caught) { hx = 14; hy = -60; }
    else if (L) { hx = 46 + crouch * 10; hy = -110 - crouch * 10; }
    else { const reach = close ? 26 + Math.sin(t * 10) * 6 : 0; hx = 30 + reach * 0.6; hy = -20 - reach * 1.4; }
    c.beginPath(); c.moveTo(-16, -88); c.quadraticCurveTo(-46, -70, -hx, hy); c.stroke();
    c.beginPath(); c.moveTo(16, -88); c.quadraticCurveTo(46, -70, hx, hy); c.stroke();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(-hx, hy, 6, 0, TAU); c.arc(hx, hy, 6, 0, TAU); c.fill();
    // Fur texture
    c.fillStyle = '#2f62c9';
    for (let i = 0; i < 8; i++) c.fillRect(-15 + (i * 7) % 30, -92 + Math.floor(i / 4) * 22 + (i % 2) * 6, 3, 6);
    // Head
    c.fillStyle = '#3b72e0'; c.beginPath(); c.ellipse(0, -118, 24, 26, 0, 0, TAU); c.fill();
    // Eyes (glowing red when he is furious)
    c.fillStyle = angry ? '#ffd0d0' : '#ffffff'; c.beginPath(); c.arc(-9, -128, 6, 0, TAU); c.arc(9, -128, 6, 0, TAU); c.fill();
    c.fillStyle = angry ? '#e0001e' : '#111';
    const look = Math.max(-3, Math.min(3, (this.x - hug.x) * 0.8));
    c.beginPath(); c.arc(-9 + look, -128, 2.5, 0, TAU); c.arc(9 + look, -128, 2.5, 0, TAU); c.fill();
    if (angry) { c.strokeStyle = '#1b2a66'; c.lineWidth = 3; c.beginPath(); c.moveTo(-16, -138); c.lineTo(-4, -133); c.moveTo(16, -138); c.lineTo(4, -133); c.stroke(); }
    // Mouth: wide red lips, opens with teeth when he is close
    const open = caught ? 14 : close ? 9 + Math.sin(t * 12) * 3 : 3;
    c.fillStyle = '#e0233c'; c.beginPath(); c.ellipse(0, -108, 18, open + 4, 0, 0, TAU); c.fill();
    c.fillStyle = '#3a0a12'; c.beginPath(); c.ellipse(0, -108, 14, open, 0, 0, TAU); c.fill();
    if (close) {
      c.fillStyle = '#ffffff';
      for (let k = -4; k <= 4; k++) {
        c.beginPath(); c.moveTo(k * 3 - 1.5, -108 - open); c.lineTo(k * 3 + 1.5, -108 - open); c.lineTo(k * 3, -108 - open + 4); c.fill();
        c.beginPath(); c.moveTo(k * 3 - 1.5, -108 + open); c.lineTo(k * 3 + 1.5, -108 + open); c.lineTo(k * 3, -108 + open - 4); c.fill();
      }
    }
    c.textAlign = 'center';
    if (hug.stun > 0) { c.fillStyle = '#ffd23f'; c.font = 'bold 18px sans-serif'; c.fillText('?!', 0, -152); }
    else if (hug.tired > 0) {
      c.fillStyle = '#ffd23f';
      for (let i = 0; i < 3; i++) { const a = t * 5 + (i * TAU) / 3; c.beginPath(); c.arc(Math.cos(a) * 22, -150 + Math.sin(a) * 6, 3.5, 0, TAU); c.fill(); }
    } else if (crouch > 0 || hug.rageWarn > 0) {
      c.font = 'bold 30px sans-serif'; c.lineWidth = 5; c.strokeStyle = '#1b1526'; c.strokeText('!', 0, -152); c.fillStyle = '#ff3a4a'; c.fillText('!', 0, -152);
    }
    if (hug.rage > 0 && !this.reducedMotion) {
      c.globalAlpha = 0.5; c.fillStyle = '#e8e2f4';
      for (let i = 0; i < 2; i++) { const s = mod(t * 1.5 + i * 0.5, 1); c.beginPath(); c.arc((i ? 20 : -20) + s * (i ? 8 : -8), -150 - s * 24, 4 + s * 5, 0, TAU); c.fill(); }
    }
    c.restore();
  };

  // Rollo: an original tin wind-up robot with a big turning key on his back and grabby claw hands.
  p.drawRollo = function (hug) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    const L = hug.lunge, crouch = L && L.phase === 'wind' ? Math.min(1, L.t / L.wind) : 0;
    const caught = this.abbyCatch?.by === 'huggy';
    const at = this.project(hug.x, hug.row, hug.z || 0), ground = this.project(hug.x, hug.row, 0);
    const close = caught || L || (this.row - hug.row < 2.4 && hug.stun <= 0);
    const angry = hug.rage > 0 || hug.rageWarn > 0;
    const bob = hug.tired > 0 || hug.intro > 0 ? 0 : Math.abs(Math.sin(t * (angry ? 14 : 9))) * 3;
    c.save();
    c.fillStyle = '#00000045'; c.beginPath(); c.ellipse(ground.x, ground.y + 4, 26 - (hug.z || 0) * 0.1, 9, 0, 0, TAU); c.fill();
    c.translate(at.x, at.y);
    if (hug.intro > 0) {
      const rise = 1 - hug.intro / 2.4, ease = 1 - (1 - rise) ** 3;
      c.fillStyle = '#3f2a7a'; c.fillRect(-30, -10, 60, 14); c.fillStyle = '#5ff2ff'; c.fillRect(-24, -7, 48, 6);
      c.beginPath(); c.rect(-120, -260, 240, 252); c.clip();
      c.translate(Math.sin(t * 30) * (1 - ease) * 3, (1 - ease) * 160);
    }
    if (angry && !this.reducedMotion) c.translate(Math.sin(t * 50) * 1.5, 0);
    c.scale(1 + crouch * 0.08, 1 - crouch * 0.15);
    c.translate(0, -bob);
    // Wheels / feet
    c.fillStyle = '#2a2a33'; c.beginPath(); c.arc(-12, -6, 8, 0, TAU); c.arc(12, -6, 8, 0, TAU); c.fill();
    c.fillStyle = '#8b93a6'; c.beginPath(); c.arc(-12, -6, 3, 0, TAU); c.arc(12, -6, 3, 0, TAU); c.fill();
    // Body: dented orange tin with rivets and a dial
    c.fillStyle = '#d9772b'; c.fillRect(-22, -70, 44, 58);
    c.fillStyle = '#b35a18'; c.fillRect(-22, -20, 44, 8);
    c.fillStyle = '#f0c27a'; for (const [rx, ry] of [[-18, -66], [18, -66], [-18, -26], [18, -26]]) { c.beginPath(); c.arc(rx, ry, 2, 0, TAU); c.fill(); }
    c.fillStyle = '#1b1526'; c.beginPath(); c.arc(0, -45, 10, 0, TAU); c.fill();
    c.strokeStyle = angry ? '#ff3a4a' : '#5ff2ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -45); c.lineTo(Math.cos(t * 4) * 8, -45 + Math.sin(t * 4) * 8); c.stroke();
    // Wind-up key on his back (spins, stops while he is winding down)
    const spin = hug.winding > 0 ? t * 14 : hug.tired > 0 ? 0 : t * 5;
    c.save(); c.translate(0, -58); c.scale(Math.cos(spin), 1);
    c.fillStyle = '#ffd23f'; c.fillRect(-3, -4, 6, 8);
    c.beginPath(); c.ellipse(-12, 0, 9, 6, 0, 0, TAU); c.ellipse(12, 0, 9, 6, 0, 0, TAU); c.fill();
    c.restore();
    // Arms with claws
    c.strokeStyle = '#8b93a6'; c.lineWidth = 7; c.lineCap = 'round';
    let hx, hy;
    if (caught) { hx = 14; hy = -50; }
    else if (L) { hx = 44 + crouch * 10; hy = -90 - crouch * 10; }
    else { const reach = close ? 22 + Math.sin(t * 10) * 6 : 0; hx = 32 + reach * 0.5; hy = -28 - reach * 1.2; }
    c.beginPath(); c.moveTo(-20, -60); c.lineTo(-hx, hy); c.stroke(); c.beginPath(); c.moveTo(20, -60); c.lineTo(hx, hy); c.stroke();
    c.strokeStyle = '#d8dde8'; c.lineWidth = 3;
    for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * hx - 5, hy - 6); c.lineTo(sx * hx, hy); c.lineTo(sx * hx + 5, hy - 6); c.stroke(); }
    // Head: tin dome with antenna and two big round eyes
    c.fillStyle = '#c0c6d4'; c.fillRect(-18, -100, 36, 28);
    c.fillStyle = '#9aa1b0'; c.fillRect(-18, -76, 36, 4);
    c.strokeStyle = '#9aa1b0'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -100); c.lineTo(0, -114); c.stroke();
    c.fillStyle = angry || (!this.reducedMotion && mod(t, 1) < 0.5) ? '#ff3a4a' : '#ffd23f'; c.beginPath(); c.arc(0, -116, 4, 0, TAU); c.fill();
    const eye = hug.stun > 0 ? '#ffffff' : angry ? '#ff2a3a' : '#5ff2ff';
    c.fillStyle = '#1b1526'; c.beginPath(); c.arc(-8, -88, 7, 0, TAU); c.arc(8, -88, 7, 0, TAU); c.fill();
    c.fillStyle = eye; c.beginPath(); c.arc(-8, -88, 4, 0, TAU); c.arc(8, -88, 4, 0, TAU); c.fill();
    // Grille mouth that chatters when close
    const open = caught ? 6 : close ? 3 + Math.abs(Math.sin(t * 14)) * 3 : 1;
    c.fillStyle = '#1b1526'; c.fillRect(-10, -79 - open / 2, 20, 2 + open);
    c.fillStyle = '#d8dde8'; for (let k = -8; k <= 8; k += 4) c.fillRect(k - 1, -79 - open / 2, 2, 2 + open);
    c.textAlign = 'center';
    if (hug.stun > 0) { c.fillStyle = '#ffd23f'; c.font = 'bold 18px sans-serif'; c.fillText('?!', 0, -126); }
    else if (hug.winding > 0) { c.fillStyle = '#ffd23f'; c.font = 'bold 13px sans-serif'; c.fillText('ratel ratel…', 0, -126); }
    else if (hug.tired > 0) {
      c.fillStyle = '#ffd23f';
      for (let i = 0; i < 3; i++) { const a = t * 5 + (i * TAU) / 3; c.beginPath(); c.arc(Math.cos(a) * 22, -126 + Math.sin(a) * 6, 3.5, 0, TAU); c.fill(); }
    } else if (crouch > 0 || hug.rageWarn > 0) {
      c.font = 'bold 30px sans-serif'; c.lineWidth = 5; c.strokeStyle = '#1b1526'; c.strokeText('!', 0, -126); c.fillStyle = '#ff3a4a'; c.fillText('!', 0, -126);
    }
    c.restore();
  };

  // CatNap: a tall, thin purple cat creature with a crescent moon on his chest, glowing red eyes and a long tail.
  p.drawCatnap = function (hug) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time, a = hug.attack;
    if (a?.type === 'ambush' && a.age > 0.35) {
      // Vanished into the shadows: only a wisp of red smoke is left where he stood
      const at = this.project(hug.x, hug.row, 20);
      c.save(); c.globalAlpha = Math.max(0, 0.6 - (a.age - 0.35)); c.fillStyle = '#b8325a';
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(at.x + Math.sin(t * 3 + i) * 14, at.y - i * 14, 13 - i * 2, 0, TAU); c.fill(); }
      c.restore();
      return;
    }
    const L = hug.lunge, crouch = L && L.phase === 'wind' ? Math.min(1, L.t / L.wind) : 0;
    const caught = this.abbyCatch?.by === 'huggy';
    const at = this.project(hug.x, hug.row, hug.z || 0), ground = this.project(hug.x, hug.row, 0);
    const close = caught || L || (this.row - hug.row < 2.4 && hug.stun <= 0);
    const angry = hug.rage > 0 || hug.rageWarn > 0 || !!a;
    const walk = hug.tired > 0 || L || hug.intro > 0 ? 0 : Math.sin(t * (angry ? 12 : 8)) * 5;
    c.save();
    c.fillStyle = '#00000045'; c.beginPath(); c.ellipse(ground.x, ground.y + 4, 24 - (hug.z || 0) * 0.1, 9, 0, 0, TAU); c.fill();
    c.translate(at.x, at.y);
    if (hug.intro > 0) {
      // Rising out of a pool of red smoke
      const rise = 1 - hug.intro / 2.4, ease = 1 - (1 - rise) ** 3;
      c.fillStyle = '#3a0e1a'; c.beginPath(); c.ellipse(0, 2, 38, 14, 0, 0, TAU); c.fill();
      c.fillStyle = '#c23a5a66'; c.beginPath(); c.ellipse(0, -4, 44, 18, 0, 0, TAU); c.fill();
      c.beginPath(); c.rect(-120, -260, 240, 262); c.clip();
      c.translate(Math.sin(t * 30) * (1 - ease) * 3, (1 - ease) * 180);
    }
    if (angry && !this.reducedMotion) c.translate(Math.sin(t * 45) * 1.2, 0);
    c.scale(1 + crouch * 0.1, 1 - crouch * 0.2);
    // Long tail (whips hard during the tail attack)
    const sw = a?.type === 'tail' ? Math.sin(a.age * 16) * 34 : Math.sin(t * 2) * 10;
    c.strokeStyle = '#6d4aa8'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(8, -46); c.bezierCurveTo(42, -36, 54 + sw, -96, 26 + sw, -128); c.stroke();
    // Long thin legs
    c.strokeStyle = '#7d58b8'; c.lineWidth = 8;
    c.beginPath(); c.moveTo(-7, -52); c.lineTo(-12 + walk, 0); c.moveTo(7, -52); c.lineTo(12 - walk, 0); c.stroke();
    c.fillStyle = '#5a3a8a'; c.beginPath(); c.ellipse(-13 + walk, 0, 7, 3, 0, 0, TAU); c.ellipse(13 - walk, 0, 7, 3, 0, 0, TAU); c.fill();
    // Slim body with a crescent-moon emblem
    c.fillStyle = '#8a64c4'; c.beginPath(); c.ellipse(0, -82, 15, 34, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(-1, -86, 7, 0, TAU); c.fill();
    c.fillStyle = '#8a64c4'; c.beginPath(); c.arc(3, -89, 6, 0, TAU); c.fill();
    // Long arms with claws
    c.strokeStyle = '#8a64c4'; c.lineWidth = 7;
    let hx, hy;
    if (caught) { hx = 14; hy = -62; }
    else if (L) { hx = 46 + crouch * 10; hy = -112 - crouch * 10; }
    else if (a?.type === 'smoke') { hx = 26; hy = -118; }
    else { const reach = close ? 26 + Math.sin(t * 10) * 6 : 0; hx = 28 + reach * 0.6; hy = -30 - reach * 1.3; }
    c.beginPath(); c.moveTo(-12, -104); c.quadraticCurveTo(-42, -86, -hx, hy); c.stroke();
    c.beginPath(); c.moveTo(12, -104); c.quadraticCurveTo(42, -86, hx, hy); c.stroke();
    c.strokeStyle = '#f0ece0'; c.lineWidth = 2;
    for (const sx of [-1, 1]) for (const d of [-5, 0, 5]) { c.beginPath(); c.moveTo(sx * hx, hy); c.lineTo(sx * hx + d, hy - 8); c.stroke(); }
    // Head with pointy ears
    c.fillStyle = '#8a64c4'; c.beginPath(); c.ellipse(0, -132, 21, 18, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-19, -138); c.lineTo(-16, -162); c.lineTo(-4, -148); c.closePath(); c.moveTo(19, -138); c.lineTo(16, -162); c.lineTo(4, -148); c.closePath(); c.fill();
    c.fillStyle = '#c79be8'; c.beginPath(); c.moveTo(-15, -142); c.lineTo(-14, -155); c.lineTo(-8, -148); c.closePath(); c.moveTo(15, -142); c.lineTo(14, -155); c.lineTo(8, -148); c.closePath(); c.fill();
    // Glowing eyes
    c.save(); c.shadowColor = '#ff2a3a'; c.shadowBlur = this.reducedMotion ? 0 : 8;
    c.fillStyle = hug.stun > 0 ? '#ffffff' : '#ff3a4a'; c.beginPath(); c.ellipse(-8, -136, 5, 4, 0.2, 0, TAU); c.ellipse(8, -136, 5, 4, -0.2, 0, TAU); c.fill();
    c.restore();
    c.fillStyle = '#1b1526'; c.fillRect(-9, -139, 2, 6); c.fillRect(7, -139, 2, 6);
    // Wide grin with teeth
    const open = caught ? 9 : close ? 5 + Math.sin(t * 10) * 2 : 1.5;
    c.fillStyle = '#2a0a14'; c.beginPath(); c.ellipse(0, -122, 13, open + 1, 0, 0, TAU); c.fill();
    c.fillStyle = '#f0ece0';
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * 3.5 - 1.5, -122 - open); c.lineTo(k * 3.5 + 1.5, -122 - open); c.lineTo(k * 3.5, -122 - open + 3); c.fill(); }
    // Red smoke breath during the smoke attack
    if (a?.type === 'smoke' && !this.reducedMotion) {
      c.fillStyle = '#e0405a88';
      for (let i = 0; i < 3; i++) { const k = mod(t * 2 + i / 3, 1); c.beginPath(); c.arc(k * 20 - 4, -120 - k * 18, 4 + k * 10, 0, TAU); c.fill(); }
    }
    c.textAlign = 'center';
    if (hug.stun > 0) { c.fillStyle = '#ffd23f'; c.font = 'bold 18px sans-serif'; c.fillText('?!', 0, -170); }
    else if (hug.tired > 0) {
      c.fillStyle = '#ffd23f';
      for (let i = 0; i < 3; i++) { const an = t * 5 + (i * TAU) / 3; c.beginPath(); c.arc(Math.cos(an) * 22, -170 + Math.sin(an) * 6, 3.5, 0, TAU); c.fill(); }
    } else if (crouch > 0 || hug.rageWarn > 0 || a) {
      c.font = 'bold 30px sans-serif'; c.lineWidth = 5; c.strokeStyle = '#1b1526'; c.strokeText('!', 0, -170); c.fillStyle = '#ff3a4a'; c.fillText('!', 0, -170);
    }
    c.restore();
  };

  // Telegraphed attack areas: rows, columns, tiles or a 3×3 smoke cloud.
  p.drawAttackWarn = function (a) {
    const c = this.ctx;
    if (a.type === 'sweep') { for (let x = 0; x <= 10; x++) this.drawLungeTarget({ tx: x, tr: a.row, t: a.age, wind: 1.25, phase: 'wind' }); return; }
    if (a.type === 'tail') { for (let r = a.row - 1; r <= a.row + 2; r++) this.drawLungeTarget({ tx: a.x, tr: r, t: a.age, wind: 1.1, phase: 'wind' }); return; }
    if (a.type === 'smoke') {
      const k = Math.min(1, a.age / 1.4);
      c.save();
      for (let dx = -1; dx <= 1; dx++) for (let dr = -1; dr <= 1; dr++) {
        const g = this.project(a.x + dx, a.row + dr, 10);
        c.fillStyle = `rgba(210,40,80,${0.12 + k * 0.28})`; c.beginPath(); c.ellipse(g.x, g.y, 14 + k * 16, 7 + k * 7, 0, 0, TAU); c.fill();
      }
      const g = this.project(a.x, a.row, 10);
      c.strokeStyle = '#ff4a6a'; c.lineWidth = 3; c.globalAlpha = 0.5 + k * 0.4; c.beginPath(); c.ellipse(g.x, g.y, 80, 36, 0, 0, TAU); c.stroke();
      c.restore();
      return;
    }
    if (a.type === 'ambush') {
      const g = this.project(a.x, a.row, 10), k = Math.min(1, a.age / 1.2);
      c.save(); c.globalAlpha = 0.45 + k * 0.45; c.strokeStyle = '#b88aff'; c.lineWidth = 4;
      c.beginPath(); c.ellipse(g.x, g.y, 28 - k * 6, 13 - k * 3, 0, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(g.x - 12, g.y - 6); c.lineTo(g.x + 12, g.y + 6); c.moveTo(g.x + 12, g.y - 6); c.lineTo(g.x - 12, g.y + 6); c.stroke();
      c.restore();
      return;
    }
    this.drawLungeTarget({ tx: a.x, tr: a.row, t: a.age, wind: 1.25, phase: 'wind' });
  };

  // The old intercom speaker that hands out missions in the Speelopvang (top-right corner).
  p.drawIntercom = function () {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time, talking = !!this.abbySay;
    c.save(); c.translate(905, 120);
    c.fillStyle = '#5a5f6a'; c.fillRect(-3, -120, 6, 90);
    c.fillStyle = '#3d4456'; c.beginPath(); c.moveTo(-26, -30); c.lineTo(26, -30); c.lineTo(20, 30); c.lineTo(-20, 30); c.closePath(); c.fill();
    c.fillStyle = '#1b1526'; for (let y = -20; y <= 20; y += 8) c.fillRect(-16, y, 32, 3);
    const on = talking && (this.reducedMotion || mod(t * 4, 1) < 0.6);
    c.fillStyle = on ? '#ff3a4a' : '#5a1a22'; c.beginPath(); c.arc(0, 40, 5, 0, TAU); c.fill();
    if (talking && !this.reducedMotion) {
      c.strokeStyle = '#ff8a7a88'; c.lineWidth = 2;
      for (let i = 1; i <= 3; i++) { const k = mod(t * 1.5 + i / 3, 1); c.beginPath(); c.arc(-30, 0, 8 + k * 20, Math.PI * 0.7, Math.PI * 1.3); c.stroke(); }
    }
    c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd86a'; c.fillText('OMROEP', 0, 62);
    c.restore();
  };

  // Arcade minigame screen in the middle of the canvas.
  p.drawMinigame = function (m) {
    const ctx = this.ctx, t = this.reducedMotion ? 0 : this.time, X = 500, Y = 335;
    ctx.save(); ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,4,18,0.55)'; ctx.fillRect(-200, -200, 1400, 1010);
    panel(ctx, X - 270, Y - 145, 540, 300, '#1b1230');
    ctx.strokeStyle = this.abbyZone === 4 ? '#b88aff' : this.abbyZone === 3 ? '#ff6a5a' : this.abbyZone === 2 ? '#5ff2ff' : '#ff7bc0'; ctx.lineWidth = 3;
    ctx.strokeRect(X - 262, Y - 137, 524, 284);
    const title = { meter: 'STROOMKAST REPAREREN', claw: 'GRIJPMACHINE', simon: 'MUZIEKDOOS-GEHEUGEN', whack: 'MEP-DE-KNUFFEL', code: 'KLUISCODE' }[m.type];
    ctx.font = 'bold 20px sans-serif'; ctx.fillStyle = '#ffd6ec'; ctx.fillText(title, X, Y - 108);
    ctx.font = 'bold 12px sans-serif'; ctx.fillStyle = '#c4b9dc';
    const help = { meter: '↑ / tik als de naald in het groen staat', claw: '↑ of ↓ om de grijper te laten zakken', simon: m.phase === 'show' ? 'kijk en luister…' : 'herhaal met ← ↑ → ↓ (swipe op mobiel)', whack: m.decoys ? `mep met ← ↑ →  ·  niet op ${this.abbyZone >= 4 ? 'CatNap' : 'Rollo'}!` : 'mep met ← ↑ →', code: m.phase === 'show' ? 'onthoud deze code!' : '↑ ↓ cijfer kiezen  ·  → bevestigen  ·  ← terug' }[m.type];
    ctx.fillText(help, X, Y + 140);

    if (m.type === 'meter') {
      const w = 420, x0 = X - w / 2, y0 = Y - 20;
      ctx.fillStyle = '#2c2c35'; ctx.fillRect(x0, y0, w, 34);
      ctx.fillStyle = m.hitFx > 0 ? '#c6ffd0' : '#5ac46b'; ctx.fillRect(x0 + m.zoneAt * w, y0, m.zone * w, 34);
      const nx = x0 + m.needle * w;
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(nx, y0 - 6); ctx.lineTo(nx - 8, y0 - 20); ctx.lineTo(nx + 8, y0 - 20); ctx.closePath(); ctx.fill();
      ctx.fillRect(nx - 2, y0 - 6, 4, 46);
      for (let i = 0; i < m.count; i++) { ctx.fillStyle = i < m.got ? '#5ac46b' : '#4a3a5a'; ctx.beginPath(); ctx.arc(X - (m.count - 1) * 18 + i * 36, Y + 60, 11, 0, TAU); ctx.fill(); }
      ctx.font = 'bold 14px sans-serif'; ctx.fillStyle = '#ffd23f'; ctx.fillText('⚡', X - (m.count - 1) * 18 + (Math.min(m.got, m.count - 1)) * 36, Y + 65);
    } else if (m.type === 'claw') {
      const slotW = 80, x0 = X - 2 * slotW;
      ctx.fillStyle = '#9be3ff22'; ctx.fillRect(X - 210, Y - 85, 420, 200);
      for (let i = 0; i < 5; i++) {
        const px = x0 + i * slotW, py = Y + 80, col = m.prizes[i] === 'pink' ? '#ff7bc0' : m.prizes[i];
        if (m.drop && m.drop.slot === i && m.drop.age > 0.45) continue;
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 20, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(px - 14, py - 16, 7, 0, TAU); ctx.arc(px + 14, py - 16, 7, 0, TAU); ctx.fill();
        ctx.fillStyle = '#1b1526'; ctx.fillRect(px - 7, py - 4, 3, 3); ctx.fillRect(px + 4, py - 4, 3, 3);
      }
      const cx = m.drop ? x0 + m.drop.slot * slotW : x0 + m.clawX * slotW;
      const d = m.drop ? (m.drop.age < 0.45 ? m.drop.age / 0.45 : 1 - (m.drop.age - 0.45) / 0.45) : 0;
      const cy = Y - 70 + d * 130;
      ctx.strokeStyle = '#d8dde8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, Y - 90); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.fillStyle = '#8b93a6'; ctx.fillRect(cx - 12, cy, 24, 10);
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 10, cy + 10); ctx.lineTo(cx - 18, cy + 26); ctx.moveTo(cx + 10, cy + 10); ctx.lineTo(cx + 18, cy + 26); ctx.stroke();
      if (m.drop && m.drop.age > 0.45) {
        const col = m.prizes[m.drop.slot] === 'pink' ? '#ff7bc0' : m.prizes[m.drop.slot];
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy + 34, 18, 0, TAU); ctx.fill();
      }
      ctx.font = 'bold 13px sans-serif'; ctx.fillStyle = '#ff7bc0'; ctx.fillText(`${m.got}/${m.count} roze knuffels`, X + 190, Y - 108);
    } else if (m.type === 'simon') {
      const pos = [[-110, 0], [0, -55], [110, 0], [0, 55]];
      PADS.forEach((pd, i) => {
        const [dx, dy] = pos[i], lit = m.lit === i && m.litAge < 0.4;
        ctx.fillStyle = lit ? pd.color : pd.dark; ctx.beginPath(); ctx.arc(X + dx, Y + dy, 38, 0, TAU); ctx.fill();
        if (lit) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke(); }
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px sans-serif'; ctx.fillText(pd.label, X + dx, Y + dy + 9);
      });
      for (let i = 0; i < m.count; i++) { ctx.fillStyle = m.phase === 'input' && i < m.got ? '#ffd23f' : '#4a3a5a'; ctx.beginPath(); ctx.arc(X - (m.count - 1) * 12 + i * 24, Y + 112, 7, 0, TAU); ctx.fill(); }
    } else if (m.type === 'whack') {
      for (let i = 0; i < 3; i++) {
        const hx = X + (i - 1) * 150, hy = Y + 40;
        ctx.fillStyle = '#0d0818'; ctx.beginPath(); ctx.ellipse(hx, hy, 52, 18, 0, 0, TAU); ctx.fill();
        const mole = m.mole;
        if (mole && mole.hole === i) {
          const k = mole.age / mole.life, up = Math.min(1, k * 5, (1 - k) * 5) * 60;
          ctx.save(); ctx.beginPath(); ctx.rect(hx - 60, hy - 110, 120, 110); ctx.clip();
          if (mole.bad && this.abbyZone >= 4) {
            ctx.fillStyle = '#8a64c4'; ctx.beginPath(); ctx.arc(hx, hy - up + 24, 26, 0, TAU); ctx.fill();
            ctx.beginPath(); ctx.moveTo(hx - 24, hy - up + 14); ctx.lineTo(hx - 18, hy - up - 12); ctx.lineTo(hx - 6, hy - up + 2); ctx.moveTo(hx + 24, hy - up + 14); ctx.lineTo(hx + 18, hy - up - 12); ctx.lineTo(hx + 6, hy - up + 2); ctx.fill();
            ctx.fillStyle = '#ff2a3a'; ctx.beginPath(); ctx.ellipse(hx - 10, hy - up + 18, 5, 4, 0, 0, TAU); ctx.ellipse(hx + 10, hy - up + 18, 5, 4, 0, 0, TAU); ctx.fill();
          } else if (mole.bad) {
            ctx.fillStyle = '#d9772b'; ctx.fillRect(hx - 24, hy - up, 48, 60);
            ctx.fillStyle = '#1b1526'; ctx.beginPath(); ctx.arc(hx - 10, hy - up + 16, 7, 0, TAU); ctx.arc(hx + 10, hy - up + 16, 7, 0, TAU); ctx.fill();
            ctx.fillStyle = '#ff2a3a'; ctx.beginPath(); ctx.arc(hx - 10, hy - up + 16, 4, 0, TAU); ctx.arc(hx + 10, hy - up + 16, 4, 0, TAU); ctx.fill();
          } else {
            ctx.fillStyle = mole.hit ? '#ffd23f' : ['#ff7bc0', '#3f6fd8', '#5ac46b'][i]; ctx.beginPath(); ctx.arc(hx, hy - up + 24, 28, 0, TAU); ctx.fill();
            ctx.beginPath(); ctx.arc(hx - 20, hy - up + 2, 9, 0, TAU); ctx.arc(hx + 20, hy - up + 2, 9, 0, TAU); ctx.fill();
            ctx.fillStyle = '#1b1526'; ctx.fillRect(hx - 10, hy - up + 18, 4, mole.hit ? 1 : 4); ctx.fillRect(hx + 6, hy - up + 18, 4, mole.hit ? 1 : 4);
          }
          ctx.restore();
        }
        ctx.fillStyle = '#2c2338'; ctx.beginPath(); ctx.ellipse(hx, hy + 8, 56, 12, 0, 0, Math.PI); ctx.fill();
        ctx.fillStyle = '#c4b9dc'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(['←', '↑', '→'][i], hx, hy + 48);
        if (m.swing && m.swing.hole === i) {
          ctx.save(); ctx.translate(hx + 40, hy - 70); ctx.rotate(-0.8 + (m.swing.age / 0.2) * 1.2);
          ctx.fillStyle = '#b07a45'; ctx.fillRect(-4, 0, 8, 50); ctx.fillStyle = '#e2406b'; ctx.fillRect(-18, -12, 36, 22); ctx.restore();
        }
      }
      ctx.font = 'bold 13px sans-serif'; ctx.fillStyle = '#ff7bc0'; ctx.fillText(`${m.got}/${m.count}`, X + 220, Y - 108);
    } else if (m.type === 'code') {
      for (let i = 0; i < m.count; i++) {
        const bx = X + (i - (m.count - 1) / 2) * 90, by = Y + 10, active = m.phase === 'input' && i === m.cursor;
        panel(ctx, bx - 34, by - 46, 68, 86, active ? '#3d2f6b' : '#2b2452');
        if (active) { ctx.strokeStyle = '#5ff2ff'; ctx.lineWidth = 3; ctx.strokeRect(bx - 34, by - 46, 68, 86); }
        ctx.font = 'bold 44px monospace';
        const val = m.phase === 'show' ? String(m.code[i]) : i < m.cursor ? String(m.entry[i]) : active ? String(m.entry[i] || 1) : '?';
        ctx.fillStyle = m.phase === 'show' ? '#ffd23f' : i < m.cursor ? '#5ac46b' : '#ffffff'; ctx.fillText(val, bx, by + 14);
        if (active && (this.reducedMotion || mod(t, 0.8) < 0.5)) { ctx.font = 'bold 14px sans-serif'; ctx.fillStyle = '#5ff2ff'; ctx.fillText('▲', bx, by - 52); ctx.fillText('▼', bx, by + 58); }
      }
      if (m.phase === 'show') { ctx.fillStyle = '#ffd23f'; ctx.fillRect(X - 150, Y + 90, 300 * (1 - m.phaseAge / m.showTime), 6); }
    }
    ctx.restore();
  };

  // Skill levels + Flitslamp cooldown in the bottom-left corner.
  p.drawSkillHud = function () {
    if (this.abbyStory) {
      // Story mode: one skill only, the Grijphand.
      const ctx = this.ctx, lv = this.abbySkillLv || 1, cd = Math.ceil(this.flightCooldown || 0);
      ctx.save(); ctx.textAlign = 'left';
      panel(ctx, 14, 540, 250, 46, '#241a36cc');
      ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = '#9be3ff';
      ctx.fillText(`STORY SKILL · GRAB HAND LV ${lv} · ${SKILL.grabRange[lv]} rows`, 26, 558);
      ctx.fillStyle = !this.abbyStoryHand ? '#8a7fa6' : cd > 0 ? '#8a7fa6' : '#9be3ff'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText(!this.abbyStoryHand ? 'Q · not found yet…' : cd > 0 ? `Q · Grab Hand ${cd}s` : 'Q · GRAB HAND ready!', 26, 577);
      ctx.restore();
      return;
    }
    const ctx = this.ctx, lv = this.abbySkillLv || 1, cd = Math.ceil(this.abbyFlashCooldown || 0);
    ctx.save(); ctx.textAlign = 'left';
    panel(ctx, 14, 540, 250, 46, '#241a36cc');
    ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = '#9be3ff';
    ctx.fillText(`SKILLS LV ${lv}${lv < 3 ? ` · volgende bij ${lv === 1 ? 3 : 7} opdrachten` : ' · MAX'}`, 26, 558);
    const ready = cd <= 0 && this.abbyHug && !this.abbyHug.intro;
    ctx.fillStyle = ready ? '#fff5b8' : '#8a7fa6'; ctx.font = 'bold 13px sans-serif';
    ctx.fillText(ready ? 'T · FLITSLAMP klaar!' : cd > 0 ? `T · Flitslamp ${cd}s` : this.abbyZone === 3 ? 'T · Flitslamp (geen achtervolger hier)' : 'T · Flitslamp (vanaf 50 m)', 26, 577);
    ctx.restore();
  };

  // Red cross on the tile where Huggy Wuggy is about to land.
  p.drawLungeTarget = function (L) {
    const c = this.ctx, g = this.project(L.tx, L.tr, 10), k = L.phase === 'wind' ? Math.min(1, L.t / L.wind) : 1;
    c.save(); c.globalAlpha = 0.45 + k * 0.45; c.strokeStyle = '#ff2a4a'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(g.x, g.y, 28 - k * 6, 13 - k * 3, 0, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(g.x - 12, g.y - 6); c.lineTo(g.x + 12, g.y + 6); c.moveTo(g.x + 12, g.y - 6); c.lineTo(g.x - 12, g.y + 6); c.stroke();
    c.restore();
  };

  // Squeaky toy decoy
  p.drawToy = function (toy) {
    const c = this.ctx, bounce = this.reducedMotion ? 0 : Math.abs(Math.sin(toy.age * 6)) * 12;
    const at = this.project(toy.x, toy.row, 14 + bounce);
    c.save(); c.globalAlpha = Math.min(1, (toy.dur - toy.age) * 2);
    c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(at.x, at.y, 11, 9, 0, 0, TAU); c.fill();
    c.beginPath(); c.arc(at.x + 9, at.y - 9, 6, 0, TAU); c.fill(); c.fillStyle = '#f08a24'; c.fillRect(at.x + 14, at.y - 10, 6, 3);
    c.fillStyle = '#1b1526'; c.fillRect(at.x + 9, at.y - 11, 2, 2);
    c.fillStyle = '#ffffff'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center';
    if (mod(toy.age, 0.6) < 0.3) c.fillText('PIEP!', at.x, at.y - 22);
    c.restore();
  };

  // Mommy Long Legs: a pink spidery toy lady leaning in from the top-right corner.
  p.drawMommy = function (m) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    const left = m ? m.time - m.age : 99;
    const grab = this.abbyCatch?.by === 'mommy' ? this.abbyCatch : null;
    const angry = left < 4 || !!grab || (this.abbyFlash && this.abbyFlash.color === '200,0,60');
    const sway = Math.sin(t * 1.6) * 6;
    const ox = 905 + sway, oy = 150;
    if (grab) {
      // One very long arm stretches all the way to Abby.
      const abby = this.project(this.x, this.row, 30), e = Math.min(1, grab.age / (grab.dur * 0.6));
      const hx = ox - 14 + (abby.x - ox + 14) * e, hy = oy + 30 + (abby.y - oy - 30) * e;
      c.save(); c.strokeStyle = '#e8559a'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ox - 14, oy + 30); c.quadraticCurveTo((ox + hx) / 2, Math.min(oy, hy) - 80, hx, hy); c.stroke();
      c.fillStyle = '#e8559a'; c.beginPath(); c.arc(hx, hy, 11, 0, TAU); c.fill(); c.restore();
    }
    c.save(); c.translate(ox, oy);
    // Long thin arms hanging down into the screen
    c.strokeStyle = '#e8559a'; c.lineWidth = 6; c.lineCap = 'round';
    const reach = angry ? 40 + Math.sin(t * 9) * 10 : 0;
    if (!grab) { c.beginPath(); c.moveTo(-14, 30); c.quadraticCurveTo(-90, 80, -120 - reach, 210 + reach); c.stroke(); }
    c.beginPath(); c.moveTo(14, 30); c.quadraticCurveTo(40, 120, 10 - reach * 0.4, 260 + reach * 0.5); c.stroke();
    c.beginPath(); c.moveTo(-10, 54); c.lineTo(-60, 200); c.moveTo(10, 54); c.lineTo(60, 220); c.stroke();
    c.fillStyle = '#e8559a';
    c.beginPath(); if (!grab) c.arc(-120 - reach, 210 + reach, 7, 0, TAU); c.arc(10 - reach * 0.4, 260 + reach * 0.5, 7, 0, TAU); c.fill();
    // Body
    c.fillStyle = '#e8559a'; c.beginPath(); c.ellipse(0, 40, 16, 30, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.fillRect(-12, 56, 24, 5);
    // Head
    c.fillStyle = '#f07fb4'; c.beginPath(); c.ellipse(0, -8, 22, 22, 0, 0, TAU); c.fill();
    c.fillStyle = '#c43a7b'; c.beginPath(); c.ellipse(0, -26, 24, 10, 0, Math.PI, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-8, -10, 6, 0, TAU); c.arc(8, -10, 6, 0, TAU); c.fill();
    c.fillStyle = angry ? '#c4002a' : '#1b1526'; c.beginPath(); c.arc(-8, -10, 2.5, 0, TAU); c.arc(8, -10, 2.5, 0, TAU); c.fill();
    if (angry) { c.strokeStyle = '#1b1526'; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, -20); c.lineTo(-3, -16); c.moveTo(14, -20); c.lineTo(3, -16); c.stroke(); }
    c.fillStyle = '#7a1040'; c.beginPath(); c.ellipse(0, 4, angry ? 9 : 7, angry ? 6 : 3, 0, 0, TAU); c.fill();
    c.restore();
  };

  // Vertical danger meter on the left: how close is Huggy Wuggy?
  p.drawDangerMeter = function (hug) {
    const c = this.ctx, gap = Math.max(0, Math.min(8, this.row - hug.row)), x = 34, top = 170, h = 260;
    c.save();
    panel(c, x - 16, top - 30, 32, h + 60, '#241a36cc');
    const grad = c.createLinearGradient(0, top, 0, top + h);
    grad.addColorStop(0, '#ff2a4a'); grad.addColorStop(0.4, '#ffd23f'); grad.addColorStop(1, '#5ac46b');
    c.fillStyle = grad; c.fillRect(x - 5, top, 10, h);
    // Abby at the top, Huggy lower the further away he is
    c.fillStyle = '#7a4bc2'; c.beginPath(); c.arc(x, top - 12, 9, 0, TAU); c.fill(); c.fillStyle = '#f0c6a4'; c.beginPath(); c.arc(x, top - 13, 5, 0, TAU); c.fill();
    const hy = top + (gap / 8) * h;
    const pulse = gap < 2.5 && !this.reducedMotion ? 1 + Math.sin(this.time * 14) * 0.15 : 1;
    c.translate(x, hy); c.scale(pulse, pulse);
    const ro = hug.kind === 'rollo', cn = hug.kind === 'catnap';
    c.fillStyle = cn ? '#8a64c4' : ro ? '#d9772b' : '#3b72e0'; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
    c.fillStyle = ro || cn ? '#1b1526' : '#e0233c'; c.beginPath(); c.ellipse(0, 4, 7, 3, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-4, -3, 2.5, 0, TAU); c.arc(4, -3, 2.5, 0, TAU); c.fill();
    c.restore();
    c.save(); c.fillStyle = '#ffd6ec'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center';
    c.fillText(`${gap.toFixed(1)}`, x, top + h + 22); c.restore();
  };

  // Arrow at the bottom of the screen when Huggy Wuggy is still out of view.
  p.drawHuggyOffscreen = function (hug) {
    const c = this.ctx, at = this.project(hug.x, hug.row, 60);
    if (at.y < 600) return;
    const x = Math.max(80, Math.min(920, at.x)), bob = this.reducedMotion ? 0 : Math.sin(this.time * 6) * 3;
    c.save(); c.translate(x, 575 + bob);
    c.fillStyle = hug.kind === 'catnap' ? '#8a64c4' : hug.kind === 'rollo' ? '#d9772b' : '#3b72e0'; c.strokeStyle = '#1b1526'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 18); c.lineTo(-14, 2); c.lineTo(14, 2); c.closePath(); c.fill(); c.stroke();
    c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#9be3ff'; c.fillText(hug.kind === 'catnap' ? 'CATNAP KOMT ERAAN' : hug.kind === 'rollo' ? 'ROLLO KOMT ERAAN' : 'HUGGY KOMT ERAAN', 0, -6);
    c.restore();
  };

  p.drawOverlay = function () {
    original.drawOverlay.call(this);
    if (!isAbby(this)) { setStoryClass(false); return; }
    setStoryClass(!!this.abbyStory && !this.abbyMenu);
    const ctx = this.ctx, m = this.abbyMission, hug = this.abbyHug, playing = this.mode === 'playing' && !this.death;
    ctx.save(); ctx.textAlign = 'center';

    if (hug?.attack) this.drawAttackWarn(hug.attack);
    if (this.abbyFog) {
      // Lingering red sleeping smoke after CatNap's smoke attack
      const f = this.abbyFog, k = 1 - f.age / f.dur;
      ctx.save();
      for (let dx = -1; dx <= 1; dx++) for (let dr = -1; dr <= 1; dr++) {
        const g = this.project(f.x + dx, f.row + dr, 20 + f.age * 12);
        ctx.fillStyle = `rgba(200,40,80,${0.32 * k})`; ctx.beginPath(); ctx.arc(g.x, g.y, 26 + f.age * 6, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    if (this.abbyDefeated) {
      const d = this.abbyDefeated, at = this.project(d.x, d.row, 0);
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - d.age / 3);
      ctx.fillStyle = '#151221'; ctx.beginPath(); ctx.ellipse(at.x, at.y, 46, 22, 0, 0, TAU); ctx.fill();
      ctx.translate(at.x, at.y + d.age * 20); ctx.scale(Math.max(.1, 1-d.age/3),Math.max(.1, 1-d.age/3));
      ctx.fillStyle = d.kind === 'rollo' ? '#d9772b' : '#3b72e0'; ctx.fillRect(-18,-42,36,44); ctx.fillStyle = d.kind === 'rollo' ? '#8b93a6' : '#ffd23f'; ctx.fillRect(-27,-20,12,14); ctx.fillRect(15,-20,12,14); ctx.restore();
      ctx.fillStyle = '#e7dcf2'; ctx.font = 'bold 18px sans-serif'; ctx.fillText(d.label || 'HUGGY IS VERSLAGEN — ROLLO ONTWAAKT',500,150);
    }

    // Dark factory vignette that turns red and "beats" faster when Huggy is close
    const gap = hug && !hug.intro ? Math.max(0, this.row - hug.row) : 99;
    const near = hug && playing ? Math.max(0, 1 - gap / 4.5) : 0;
    const beat = near > 0 && !this.reducedMotion ? Math.max(0, Math.sin(this.time * (5 + near * 9))) ** 6 * 0.18 : 0;
    const grad = ctx.createRadialGradient(500, 330, 180 - near * 40, 500, 330, 620);
    grad.addColorStop(0, '#00000000');
    grad.addColorStop(1, near > 0 ? `rgba(120,0,20,${0.3 + near * 0.35 + beat})` : this.bestRow >= ZONE4 ? 'rgba(30,8,40,0.5)' : this.bestRow >= ZONE3 ? 'rgba(60,6,14,0.45)' : this.bestRow >= ZONE2 ? 'rgba(20,6,40,0.4)' : 'rgba(10,6,20,0.45)');
    ctx.fillStyle = grad; ctx.fillRect(-200, -200, 1400, 1010);
    if (this.abbyStory) this.drawStoryWorld();
    if (this.bestRow >= ZONE3) {
      // Red sleeping gas hanging low over the playcare
      const t = this.reducedMotion ? 0 : this.time;
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const x = mod(i * 260 + t * (12 + i * 4), 1400) - 200, y = 560 + Math.sin(t * 0.5 + i) * 20;
        const g2 = ctx.createRadialGradient(x, y, 10, x, y, 220);
        g2.addColorStop(0, `rgba(200,30,60,${this.abbyZone >= 4 ? 0.2 : 0.16})`); g2.addColorStop(1, 'rgba(200,30,60,0)');
        ctx.fillStyle = g2; ctx.fillRect(x - 220, y - 220, 440, 440);
      }
      ctx.restore();
    }
    if (this.abbyCatch?.by === 'gas') {
      ctx.fillStyle = `rgba(150,10,40,${Math.min(0.85, this.abbyCatch.age / this.abbyCatch.dur)})`; ctx.fillRect(-200, -200, 1400, 1010);
    }
    if (this.abbyFlash) {
      const f = this.abbyFlash; ctx.fillStyle = `rgba(${f.color},${0.35 * (1 - f.age / f.dur)})`; ctx.fillRect(-200, -200, 1400, 1010);
    }

    if (m?.type === 'run') this.drawFinishLine(m);
    if (m) for (const it of m.items) if (!it.got) this.drawMissionItem(it, m);
    if (m && playing) this.drawMissionGuide(m);
    if (this.abbyToy) this.drawToy(this.abbyToy);
    if (hug?.lunge) this.drawLungeTarget(hug.lunge);
    if (hug) this.drawHuggy(hug);
    if (this.abbyStory) { /* no Mommy Long Legs in the story: Abby is on her own */ }
    else if (this.abbyZone === 3) { if (m || this.abbySay) this.drawIntercom(); }
    else if (this.bestRow >= 50 && (m || this.abbySay || this.abbyCatch?.by === 'mommy')) this.drawMommy(m);

    // Particles
    for (const f of this.abbyFx || []) {
      const at = this.project(f.x, f.r, f.z);
      ctx.globalAlpha = Math.max(0, 1 - f.age / f.life); ctx.fillStyle = f.color; ctx.fillRect(at.x - f.size / 2, at.y - f.size / 2, f.size, f.size);
    }
    ctx.globalAlpha = 1;
    if (hug && playing && !hug.intro) { this.drawDangerMeter(hug); this.drawHuggyOffscreen(hug); }
    if (this.abbyStoryPeek) this.drawStoryPeek(this.abbyStoryPeek);
    if (this.abbyBlind) { ctx.fillStyle = `rgba(255,250,220,${0.8 * (1 - this.abbyBlind.age / this.abbyBlind.dur)})`; ctx.fillRect(-200, -200, 1400, 1010); }
    if (m?.overlay && playing) this.drawMinigame(m);
    if (playing) this.drawSkillHud();

    // Header banner
    ctx.font = 'bold 16px sans-serif';
    panel(ctx, 250, 12, 500, 36, hug && (hug.rage > 0 || hug.rageWarn > 0) ? '#5a1426' : '#241a36'); ctx.fillStyle = '#ffd6ec';
    const ro = hug?.kind === 'rollo', cn = hug?.kind === 'catnap', name = cn ? 'CATNAP' : ro ? 'ROLLO' : 'HUGGY WUGGY';
    const nm = cn ? 'CatNap' : ro ? 'Rollo' : 'Huggy Wuggy', lock = this.abbyZone === 3 ? this.abbyLock : null;
    ctx.fillText(this.abbyStory ? this.abbyStoryHeader(gap) : this.abbyCatch ? (this.abbyCatch.by === 'huggy' ? `${name} HEEFT JE!` : this.abbyCatch.by === 'gas' ? 'DE RODE ROOK… ABBY VALT IN SLAAP' : 'MOMMY LONG LEGS GRIJPT JE!')
      : this.abbyGrab ? 'GRIJPHAND · Abby zwiept vooruit!'
      : this.bestRow < 50 ? `SPEELGOEDFABRIEK · Huggy Wuggy en opdrachten vanaf 50 m (nog ${50 - this.bestRow} m)`
      : this.abbyZone === 3 ? (lock ? `DE SPEELOPVANG · poort bij ${lock.row} m: ${lock.done}/${lock.need} opdrachten` : `DE SPEELOPVANG · CatNap's slaapzaal over ${Math.max(0, ZONE4 - this.bestRow)} m`)
      : this.abbySleepy > 0 ? 'SLAAPROOK! Abby is slaperig… gebruik je skills!'
      : m?.overlay ? `MINIGAME · ${hug ? nm : 'Je achtervolger'} wacht… maar de tijd tikt!`
      : this.abbyZone === 4 && !hug ? 'CATNAP’S SLAAPZAAL · er beweegt iets tussen de stapelbedden…'
      : this.abbyZone === 2 && !hug ? 'HET SPEELSTATION · er rammelt iets in de speelautomaten…'
      : !hug || hug.intro > 0 ? (cn ? 'Er stijgt iets op uit de rode rook…' : ro ? 'Er klimt iets uit een speelautomaat…' : 'Er kruipt iets uit de ventilatieschacht…')
      : hug.attack && cn ? (hug.attack.type === 'smoke' ? 'CATNAP BLAAST RODE ROOK · loop uit de wolk!' : hug.attack.type === 'tail' ? 'STAARTZWIEP · stap opzij!' : 'SCHADUWSPRONG · weg van het paarse kruis!')
      : hug.lunge ? `${cn ? 'CATNAP SPRINGT' : ro ? 'ROLLO STORMT' : 'HUGGY SPRINGT'}! Stap weg van het rode kruis!`
      : hug.stun > 0 ? `${nm} is afgeleid of verblind…`
      : hug.winding > 0 ? 'Rollo windt zichzelf op · ren nu!'
      : hug.tired > 0 ? `${nm} is duizelig · ren nu!`
      : hug.rage > 0 ? `${cn ? 'CATNAP IS WILD' : ro ? 'ROLLO DRAAIT DOOR' : 'HUGGY IS WOEDEND'} · nog ${gap.toFixed(1)} rijen`
      : this.bestRow < ZONE2 && this.bestRow >= ZONE2 - 30 ? `${name} ACHTER JE · ${gap.toFixed(1)} rijen · Speelstation over ${ZONE2 - this.bestRow} m`
      : this.abbyZone === 2 && this.bestRow >= ZONE3 - 30 ? `${name} ACHTER JE · ${gap.toFixed(1)} rijen · Speelopvang over ${ZONE3 - this.bestRow} m`
      : `${name} ZIT ACHTER JE · nog ${gap.toFixed(1)} rijen`, 500, 36);

    // Mission panel from Mommy Long Legs, with patience hearts, a timer bar and a streak counter
    if (m) {
      const left = Math.max(0, m.time - m.age), urgent = left < 4;
      const s = urgent && !this.reducedMotion ? 1 + Math.sin(m.age * 12) * 0.03 : 1;
      ctx.save(); ctx.translate(480, 92); ctx.scale(s, s);
      panel(ctx, -310, -28, 620, 58, urgent ? '#8f1f4a' : this.abbyZone === 3 ? '#4a2a2a' : this.abbyZone === 4 ? '#3a2457' : '#4a2457');
      ctx.fillStyle = '#ffd6ec'; ctx.font = 'bold 11px sans-serif';
      const who = this.abbyZone === 3 ? `OMROEP VAN DE SPEELOPVANG · NIVEAU ${1 + Math.floor(this.abbyZoneDone / 2)}${this.abbyLock ? ` · POORT ${this.abbyLock.done}/${this.abbyLock.need}` : ''}`
        : this.abbyZone === 4 ? 'MOMMY LONG LEGS · MOEILIJK, MAAR MEER TIJD' : 'MOMMY LONG LEGS';
      const st = this.abbyStoryState, sc = st && STORY[st.scene];
      ctx.fillText(sc ? `PUZZLE ${st.idx + 1}/${sc.missions.length} · SCENE ${st.scene + 1}: ${sc.title} · DIFFICULTY ${'★'.repeat(st.scene + 1)}${'☆'.repeat(STORY.length - 1 - st.scene)}`
        : `OPDRACHT ${this.abbyDone + 1} · ${who}${this.abbyStreak > 1 ? `  ·  REEKS ×${this.abbyStreak}` : ''}`, 0, -12);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`${m.text}  ·  ${this.abbyProgress(m)}`, 0, 8);
      const frac = m.time ? left / m.time : 0;
      ctx.fillStyle = '#00000055'; ctx.fillRect(-290, 17, 580, 6);
      ctx.fillStyle = frac < 0.3 ? '#ff3a5a' : frac < 0.6 ? '#ffd23f' : '#ff7bc0'; ctx.fillRect(-290, 17, 580 * frac, 6);
      ctx.restore();
    }
    if ((this.abbyStory && !this.abbyMenu) || (!this.abbyStory && this.bestRow >= 50 && (hug || this.abbyZone === 3))) {
      for (let i = 0; i < MAX_HEARTS; i++) heart(ctx, 812 + i * 22, 30, 8, i < this.abbyHearts ? '#ff7bc0' : '#4a3a5a');
    }
    if (m?.type === 'freeze') {
      ctx.save();
      const red = m.phase === 'red';
      ctx.font = 'bold 56px sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#1b1526';
      const label = red ? `BEVRIES! ${Math.max(0, m.redTime - m.phaseAge).toFixed(1)}` : 'GROEN LICHT…';
      ctx.strokeText(label, 500, 330); ctx.fillStyle = red ? '#ff3a5a' : '#5ac46b'; ctx.fillText(label, 500, 330);
      ctx.beginPath(); ctx.arc(500, 370, 14, 0, TAU); ctx.fill();
      ctx.restore();
    }
    if (this.abbySay) {
      const sy = this.abbySay, y = m?.overlay ? 500 : m ? 140 : 72;
      ctx.save(); ctx.globalAlpha = Math.min(1, sy.age * 4, (sy.dur - sy.age) * 3);
      ctx.font = 'italic bold 14px sans-serif';
      const w = ctx.measureText(sy.text).width + 36;
      panel(ctx, 480 - w / 2, y, w, 30, this.abbyZone === 3 ? '#8a2a2a' : '#c43a7b');
      ctx.fillStyle = '#fff4fa'; ctx.fillText(sy.text, 480, y + 20); ctx.restore();
    }

    // Trophy badge (earned at 500 m) next to the header banner
    if (this.abbyHasTrophy && !this.abbyStory) {
      panel(ctx, 758, 12, 40, 36, '#3a2a10');
      trophy(ctx, 778, 30, 28, 0.6);
    }
    // Big trophy celebration at 500 m
    if (this.abbyTrophyShow) {
      const ts = this.abbyTrophyShow, t = ts.age;
      const pop = this.reducedMotion ? 1 : t < 0.35 ? t / 0.35 * 1.15 : 1.15 - Math.min(0.15, (t - 0.35) * 0.5);
      const fade = Math.max(0, Math.min(1, (4 - t) / 0.6));
      ctx.save(); ctx.globalAlpha = fade;
      ctx.fillStyle = 'rgba(20,12,4,0.45)'; ctx.fillRect(-200, -200, 1400, 1010);
      ctx.translate(500, 230);
      if (!this.reducedMotion) {
        ctx.save(); ctx.rotate(t * 0.6);
        ctx.fillStyle = 'rgba(255,214,80,0.18)';
        for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, -260); ctx.lineTo(30, -260); ctx.fill(); }
        ctx.restore();
      }
      ctx.save(); ctx.scale(pop, pop); trophy(ctx, 0, -20, 150, 0.9); ctx.restore();
      ctx.textAlign = 'center';
      ctx.font = 'bold 44px sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#1b1526';
      ctx.strokeText('TROFEE GEHAALD!', 0, 110); ctx.fillStyle = '#ffd23f'; ctx.fillText('TROFEE GEHAALD!', 0, 110);
      const sub = ts.first ? `Je hebt ${TROPHY_ROW} m gehaald in Abby's wereld!` : `Weer ${TROPHY_ROW} m gehaald · je trofee glanst nog meer!`;
      ctx.font = 'bold 18px sans-serif'; ctx.lineWidth = 5; ctx.strokeText(sub, 0, 142); ctx.fillStyle = '#fff8e4'; ctx.fillText(sub, 0, 142);
      ctx.restore();
    }

    // Pop-up text
    if (this.abbyPop) {
      const pp = this.abbyPop, k = pp.age / 1.6;
      const s = this.reducedMotion ? 1 : k < 0.12 ? 0.6 + k / 0.12 * 0.6 : 1.2 - Math.min(0.2, (k - 0.12));
      ctx.save(); ctx.translate(500, 250); ctx.scale(s, s); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.6) / 0.4);
      ctx.font = 'bold 46px sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#1b1526'; ctx.strokeText(pp.text, 0, 0);
      ctx.fillStyle = pp.color; ctx.fillText(pp.text, 0, 0);
      ctx.font = 'bold 18px sans-serif'; ctx.lineWidth = 5; ctx.strokeText(pp.sub, 0, 30); ctx.fillStyle = '#fff8e4'; ctx.fillText(pp.sub, 0, 30);
      ctx.restore();
    }
    // Full-screen story layers on top of everything: the dialogue cards, the chapter-complete screen and the menu.
    if (this.abbyWorkshopUI) this.drawWorkshopUI();
    if (this.abbyCards) this.drawStoryCards();
    if (this.abbyStoryEnd) this.drawStoryEnd();
    if (this.abbyMenu) this.drawModeMenu();
    ctx.restore();
  };

  // ================================================================== Story mode · Hoofdstuk 1
  // (scene data is at the top of the file: STORY, CHASE_CARDS, TAPES)
  // Enter = verder / kiezen, 1 = normale map, 2 = story mode (arrow keys, swipes and clicks work too).
  if (typeof window !== 'undefined' && !window.__abbyStoryKey) {
    window.__abbyStoryKey = true;
    window.addEventListener('keydown', (e) => {
      const g = ACTIVE.game;
      if (!g || !isAbby(g) || g.mode !== 'playing' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'e' && g.abbyWorkshopUI) { e.preventDefault(); g.abbyWorkshopSelect(); return; }
      if (e.key.toLowerCase() === 'e' && !g.abbyMenu && !g.abbyCards && g.abbyStory && g.abbyStoryState?.scene <= 3) { e.preventDefault(); g.abbyRoomInteract(); return; }
      if (g.abbyWorkshopUI) {
        if (e.key === 'Escape') { g.abbyWorkshopUI = null; g.abbyMenuClosed = performance.now(); }
        else if (e.key === 'Enter' || e.key.toLowerCase() === 'e') g.abbyWorkshopSelect();
        return;
      }
      if (g.abbyMenu?.chapters && e.key === 'Escape') { g.abbyMenu = { sel: 1, age: 0 }; return; }
      if (g.abbyMenu && !g.abbyMenu.chapters && (e.key === '1' || e.key === '2')) { e.preventDefault(); if (g.abbyMenu.age > 0.25) g.abbyChooseMode(e.key === '1' ? 0 : 1); }
      else if (e.key === 'Enter' && (g.abbyMenu || g.abbyCards || g.abbyStoryEnd)) { e.preventDefault(); g.abbyUiInput(0, 1); }
    });
  }

  // Arrow keys / swipes / the touch D-pad while a menu or story card is on screen. Returns true when used.
  p.abbyUiInput = function (dx, dr) {
    if (this.abbyWorkshopUI) {
      if (performance.now() - (this.abbyWorkshopTap || -1000) < 200) return true;
      const ui = this.abbyWorkshopUI;
      if (ui.core) { this.abbyCoreInput(dx, dr); return true; }
      if (dx) ui.sel = (ui.sel + Math.sign(dx) + 10) % 10;
      else if (dr < 0) ui.sel = (ui.sel + 1) % 10;
      else if (dr > 0) this.abbyWorkshopSelect();
      return true;
    }
    const mn = this.abbyMenu;
    if (mn) {
      if (mn.age < 0.25) return true;
      if (mn.chapters) {
        if (dx) mn.sel = Math.max(0, Math.min(STORY.length, mn.sel + Math.sign(dx)));
        else if (dr < 0) mn.sel = (mn.sel + 1) % (STORY.length + 1);
        else if (dr > 0) this.abbyChapterChoose(mn.sel);
        return true;
      }
      const save = (mn.save ||= storyLoad());
      if (dx) { const sel = dx > 0 ? 1 : 0; if (sel !== mn.sel) { mn.sel = sel; mn.restart = false; tone(sel ? 659 : 523, 0.12, 0.12); } }
      else if (dr < 0 && mn.sel === 1 && save.cp) { mn.restart = !mn.restart; tone(440, 0.12, 0.12); }
      else if (dr > 0) this.abbyChooseMode(mn.sel);
      return true;
    }
    if (this.abbyCards) { if (dr > 0 && this.abbyCards.age > 0.35) this.abbyNextCard(); return true; }
    if (this.abbyStoryEnd) { if (dr > 0 && this.abbyStoryEnd.age > 1.5) this.reset(); return true; }
    // A tap that picked a menu card also arrives as a hop a moment later: swallow it.
    return typeof performance !== 'undefined' && performance.now() - (this.abbyMenuClosed || 0) < 350;
  };

  // Mouse clicks / taps on the canvas, in canvas coordinates (1000 × 610).
  p.abbyUiClick = function (x, y) {
    this.abbyWorkshopTap = performance.now();
    if (this.abbyWorkshopUI) {
      const ui = this.abbyWorkshopUI;
      if (y > 510 && y < 565) { this.abbyWorkshopUI = null; this.abbyMenuClosed = performance.now(); return; }
      if (ui.core) { this.abbyCoreClick(x, y); return; }
      if (ui.kind === 'circuit' && y >= 170 && y < 470) {
        ui.sel = Math.floor((y - 170) / 60) + (x >= 500 ? 5 : 0); this.abbyWorkshopSelect();
      } else if (ui.kind === 'code' && y > 280 && y < 365 && x > 240 && x < 760) {
        ui.sel = Math.min(3, Math.floor((x - 240) / 130)); this.abbyWorkshopSelect();
      } else if (ui.kind === 'video' && y > 440 && y < 500) this.abbyWorkshopSelect();
      else if (ui.kind === 'finish' && y > 440 && y < 500) this.abbyWorkshopSelect();
      return;
    }
    const mn = this.abbyMenu;
    if (mn) {
      if (mn.age < 0.25) return;
      if (mn.chapters) {
        if (x > 190 && x < 810 && y >= 158 && y < 458) this.abbyChapterChoose(Math.floor((y - 158) / 50));
        else if (y > 480 && y < 530) this.abbyMenu = { sel: 1, age: 0 };
        return;
      }
      const hit = y > 140 && y < 480 ? (x > 190 && x < 490 ? 0 : x > 510 && x < 810 ? 1 : -1) : -1;
      if (hit === 1 && (mn.save ||= storyLoad()).cp && y > 410 && y < 446) { mn.sel = 1; mn.restart = !mn.restart; tone(440, 0.12, 0.12); return; }
      if (hit >= 0) { mn.sel = hit; this.abbyChooseMode(hit); }
      return;
    }
    if (this.abbyCards) { if (this.abbyCards.age > 0.35) this.abbyNextCard(); return; }
    if (this.abbyStoryEnd && this.abbyStoryEnd.age > 1.5) { this.reset(); return; }
    if (this.abbyStory && this.abbyStoryState?.scene <= 3) {
      const obj = this.abbyRoom()?.objects.find(o => { const at = this.project(o.x, o.r, 30); return Math.hypot(at.x - x, at.y - y) < 35; });
      this.abbyRoomInteract(obj);
    }
  };

  // The exploration room of the current scene (scenes 1–4) and its interaction handler.
  p.abbyRoom = function () {
    const sc = this.abbyStoryState?.scene;
    return sc === 3 ? this.abbyCore : sc === 2 ? this.abbyWorkshop : sc === 1 ? this.abbyFactory : this.abbyStorage;
  };
  p.abbyRoomInteract = function (o) {
    const sc = this.abbyStoryState?.scene;
    if (sc === 3) this.abbyCoreInteract(o); else if (sc === 2) this.abbyWorkshopInteract(o); else if (sc === 1) this.abbyFactoryInteract(o); else this.abbyStorageInteract(o);
  };

  p.abbyNextCard = function () {
    const cd = this.abbyCards;
    cd.i++; cd.age = 0;
    tone(587, 0.08, 0.08);
    if (cd.i >= cd.list.length) { this.abbyCards = null; this.abbyMenuClosed = performance.now(); }
  };

  p.abbyChooseMode = function (sel) {
    const restart = !!this.abbyMenu?.restart;
    MENU_LAST.sel = sel;
    this.abbyMenu = null;
    this.abbyMenuClosed = performance.now();
    tone(659, 0.15, 0.14); setTimeout(() => tone(988, 0.25, 0.14), 110);
    if (sel === 0) {
      this.abbyStory = false;
      this.abbyPop = { text: 'NORMALE MAP', sub: 'Huggy Wuggy en Mommy Long Legs wachten vanaf 50 m…', color: '#ff7bc0', age: 0 };
      return;
    }
    const cp = restart ? 0 : Math.max(0, Math.min(STORY.length, storyLoad().cp || 0));
    this.abbyMenu = { chapters: true, sel: cp, age: 0 };
  };

  // Start the chapter at scene `sc` (0 = from the beginning, STORY.length = the finale checkpoint).
  p.abbyStoryStart = function (sc) {
    sc = Math.max(0, Math.min(STORY.length, sc));
    this.abbyWorkshopUI = null; this.abbyWorkshop = null; this.abbyCore = null;
    this.abbyStory = true;
    this.abbyStorage = null; this.abbyFactory = null;
    this.abbyStoryState = { scene: -1, idx: 0, wait: 0, peek: 8 };
    this.abbyStoryHand = sc > 0;
    this.abbySkillLv = sc >= 3 ? 2 : 1;
    this.abbyStoryDark = sc <= 1;
    this.abbyStoryStatue = sc >= 3 ? 'gone' : 'there';
    this.abbyStoryClock = 0; this.abbyStoryChase = false; this.abbyStoryEnd = null; this.abbyStoryPeek = null;
    this.abbyHearts = MAX_HEARTS; this.abbyDone = 0; this.abbyStreak = 0; this.abbyMission = null; this.abbyHug = null;
    this.flightCooldown = 0;
    const start = sc > 0 ? STORY[sc - 1].gate : 0;
    const cols = [2, 8, 3, 7, 1, 9, 4, 6];
    this.abbyStoryTapes = TAPES.map((t, i) => {
      let x = 5;
      for (let k = 0; k < cols.length; k++) { const c = cols[(k + i * 3) % cols.length]; if (!this.tree(t.r, c)) { x = c; break; } }
      return { ...t, x, i, got: t.r <= start, skip: t.r <= start };
    });
    if (start > 0) {
      // Continue from a checkpoint: put Abby in the open doorway of the previous scene (column 5 is always free).
      this.row = start; this.bestRow = start; this.x = 5; this.camera = Math.max(0, start - 2); this.idle = 0;
      this.events.score?.(start);
      this.abbyPop = { text: 'CHECKPOINT', sub: sc >= STORY.length ? 'Continue at the finale' : `Continue at scene ${sc + 1}: ${STORY[sc].title}`, color: '#9be3ff', age: 0 };
    }
    if (sc === 0) { this.x = 5; this.row = 0; this.bestRow = 0; this.camera = 0; }
    this.abbyStoryScene(sc);
  };

  p.abbyStoryScene = function (i) {
    const st = this.abbyStoryState;
    st.scene = i; st.idx = 0; st.wait = 1.4;
    if (i > 0) storySave({ cp: i });
    if (i >= STORY.length) {
      // Finale: no more doors, Huggy Wuggy spawns as soon as the cards are read.
      this.abbyLock = null; this.abbyStoryChase = false;
      this.abbyStoryDark = false; this.abbyStoryStatue = 'gone'; this.abbySkillLv = Math.max(2, this.abbySkillLv);
      this.abbyHearts = MAX_HEARTS;
      this.abbyCards = { list: CHASE_CARDS, i: 0, age: 0, color: '#ff5a7a', title: 'FINALE · THE CHASE' };
      return;
    }
    const sc = STORY[i];
    if (i === 0) this.abbyStorageInit();
    if (i === 1) this.abbyFactoryInit();
    if (i === 2) this.abbyWorkshopInit();
    if (i === 3) this.abbyCoreInit();
    this.abbyLock = { row: sc.gate, need: sc.missions.length, done: 0 };
    if (i > 0) this.abbyHearts = Math.min(MAX_HEARTS, this.abbyHearts + 1);
    if (i === 3) this.abbySkillLv = 2;
    this.abbyCards = { list: sc.cards, i: 0, age: 0, color: sc.color, title: `SCENE ${i + 1}/${STORY.length} · ${sc.title}` };
  };

  p.abbyStoryDef = function (i, idx) {
    const sc = STORY[i];
    return { ...sc.missions[idx], id: `story${i}-${idx}`, tier: 0, fast: sc.fast, timeMul: sc.time };
  };

  // Runs every frame in story mode. Returns true when the shared mission code should not run this frame.
  p.abbyStoryUpdate = function (dt) {
    const st = this.abbyStoryState;
    if (!st) return true;
    this.abbyStoryClock += dt;
    if (this.abbyStoryPeek) { this.abbyStoryPeek.age += dt; if (this.abbyStoryPeek.age > 1.8) this.abbyStoryPeek = null; }
    if (this.abbyLock && this.row >= this.abbyLock.row - 3) this.idle = 0; // waiting at a door never calls the eagle

    // ---- Finale: Huggy Wuggy chases Abby to the exit ----
    if (st.scene >= STORY.length) {
      if (!this.abbyHug) {
        this.abbySpawnHuggy();
        const h = this.abbyHug;
        h.story = true; h.row = this.row - 7; h.intro = 1.8; h.nextRage = 12 + Math.random() * 6;
        this.abbyStoryChase = true;
        this.abbyPop = { text: 'HUGGY WUGGY!', sub: 'He breaks out of his case… RUN TO THE EXIT!', color: '#5aa2ff', age: 0 };
      }
      if (this.bestRow >= STORY_EXIT) { this.abbyStoryWin(); return true; }
      if (this.abbyUpdateHuggy(dt)) {
        this.abbyCatch = { by: 'huggy', age: 0, dur: 0.9 };
        this.abbyMission = null;
        this.sfx('roar');
        this.shake = Math.max(this.shake, 0.7);
      }
      return true;
    }

    const sc = STORY[st.scene];
    if (st.scene <= 3) this.idle = 0;
    if (st.scene === 3) this.abbyCoreWatch();
    // The door is open: walking through it starts the next scene.
    if (!this.abbyLock) {
      if (this.bestRow >= sc.gate) this.abbyStoryScene(st.scene + 1);
      return true;
    }
    if (st.scene <= 3) return true; // Object exploration has no timer or arcade mission.
    // Once the giant plush has left his glass case, he sometimes peeks at Abby from the dark.
    if (this.abbyStoryStatue === 'gone' && !this.abbyMission?.overlay) {
      st.peek -= dt;
      if (st.peek <= 0) {
        st.peek = 9 + Math.random() * 7;
        this.abbyStoryPeek = { age: 0, side: Math.random() < 0.5 ? -1 : 1, y: 190 + Math.random() * 170 };
        tone(98, 0.9, 0.12, 'sawtooth');
      }
    }
    if (!this.abbyMission) {
      st.wait -= dt;
      if (st.wait <= 0 && st.idx < sc.missions.length) this.abbyStartMission(this.abbyStoryDef(st.scene, st.idx));
      return true;
    }
    return false;
  };

  p.abbyStoryComplete = function () {
    const m = this.abbyMission, st = this.abbyStoryState;
    if (!m || !st || st.scene >= STORY.length) return;
    const sc = STORY[st.scene], lock = this.abbyLock;
    this.abbyMission = null;
    this.abbyDone++; this.abbyStreak++;
    st.idx++; st.wait = 1.8 + Math.random();
    if (lock) lock.done++;
    this.flightCooldown = Math.max(0, this.flightCooldown - 3);
    this.abbyFlash = { color: '255,123,192', age: 0, dur: 0.6 };
    this.abbyBurst(this.x, this.row, 40, ['#ff7bc0', '#ffd23f', '#ffffff'], 26, 1.4);
    this.sfx('gift');
    this.abbySay = { text: pick(STORY_DONE), age: 0, dur: 2.2 };
    this.abbyPop = { text: 'PUZZLE SOLVED!', sub: lock ? `Door: ${lock.done}/${lock.need} locks open` : 'Well done!', color: '#ff7bc0', age: 0 };
    if (m.reward === 'hand') {
      this.abbyStoryHand = true; this.flightCooldown = 0;
      this.abbyPop = { text: 'GRAB HAND FOUND!', sub: 'Your only skill in this chapter · press Q (or the skill button) to swing forward', color: '#7fa8ff', age: 0 };
      this.abbySay = { text: 'A blue grab hand on a long cable… Who built this?', age: 0, dur: 3 };
    } else if (m.reward === 'power') {
      this.abbyStoryDark = false;
      this.abbyPop = { text: 'POWER RESTORED!', sub: 'The factory lights switch back on', color: '#7dff8a', age: 0 };
      this.abbyFlash = { color: '255,250,220', age: 0, dur: 1 };
      this.sfx('event');
    } else if (m.reward === 'statue') {
      this.abbyStoryStatue = 'gone'; st.peek = 6;
      this.abbyPop = { text: 'THE CASE IS EMPTY…', sub: 'Where did the giant plush toy go?!', color: '#5aa2ff', age: 0 };
      this.abbySay = { text: 'Wait… where did that giant blue plush toy go?', age: 0, dur: 3 };
      this.abbyFlash = { color: '10,5,30', age: 0, dur: 1.2 };
      this.shake = Math.max(this.shake, 0.5);
      this.sfx('roar');
    }
    if (st.idx >= sc.missions.length) {
      // Every lock is open: the door slides up.
      const last = st.scene === STORY.length - 1;
      this.abbyLock = null;
      if (!m.reward) this.abbyPop = { text: last ? 'THE RED DOOR OPENS…' : 'THE DOOR OPENS!', sub: last ? 'Walk through… if you dare' : `Continue to scene ${st.scene + 2}: ${STORY[st.scene + 1].title}`, color: '#7dff8a', age: 0 };
      this.abbyGate = { age: 0 };
      this.sfx('event');
    }
  };

  p.abbyStoryFail = function (reason) {
    this.abbyMission = null; this.abbyStreak = 0; this.abbyHearts--;
    this.shake = Math.max(this.shake, 0.45);
    this.abbyFlash = { color: '200,0,60', age: 0, dur: 0.8 };
    if (this.abbyHearts <= 0) {
      this.abbyCatch = { by: 'dark', age: 0, dur: 1.6 };
      this.abbySay = { text: 'The lights go out… something is behind you.', age: 0, dur: 2 };
      this.sfx('roar');
      return;
    }
    if (this.abbyStoryState) this.abbyStoryState.wait = 2.6;
    const hl = `${this.abbyHearts} ${this.abbyHearts === 1 ? 'heart' : 'hearts'} left`;
    this.abbySay = { text: /bewegen/.test(reason || '') ? 'You moved! Something in the dark saw you…' : pick(STORY_FAIL), age: 0, dur: 2.6 };
    this.abbyPop = { text: 'PUZZLE FAILED!', sub: `${hl} · the same puzzle restarts shortly`, color: '#ff5a7a', age: 0 };
    this.sfx('boom');
  };

  p.abbyStoryTape = function (tp) {
    tp.got = true;
    if (tp.i === 1 && this.abbyStoryState?.scene === 1 && this.abbyFactory) this.abbyFactory.tape = true;
    const bonus = this.abbyHearts < MAX_HEARTS;
    if (bonus) this.abbyHearts++;
    this.abbyBurst(tp.x, tp.r, 20, ['#ffd23f', '#ffffff', '#e2406b'], 20, 1);
    this.sfx('gift');
    this.abbyCards = { list: [{ who: `VIDEOTAPE ${tp.i + 1}/${TAPES.length}`, text: tp.text + (bonus ? '  (+1 heart)' : '') }], i: 0, age: 0, color: '#ffd23f', title: 'VIDEOTAPE FOUND!' };
  };

  p.abbyStoryWin = function () {
    const hug = this.abbyHug;
    if (hug) {
      this.abbyDefeated = { ...hug, age: 0, label: 'HUGGY WUGGY FALLS INTO THE ABYSS…' };
      this.abbyBurst(hug.x, hug.row, 10, ['#3b72e0', '#2f62c9', '#ffd23f'], 40, 1.5);
    }
    this.abbyHug = null; this.abbyMission = null; this.abbyStoryChase = false; this.abbyStoryPeek = null;
    const tapes = (this.abbyStoryTapes || []).filter((t) => t.got && !t.skip).length;
    const save = storyLoad(), wins = (save.wins || 0) + 1;
    storySave({ cp: 0, wins, bestTapes: Math.max(save.bestTapes || 0, tapes) });
    this.abbyStoryEnd = { age: 0, tapes, time: this.abbyStoryClock, hearts: this.abbyHearts, wins };
    this.abbyBurst(this.x, this.row, 30, ['#ffd23f', '#ff7bc0', '#7dff8a', '#9be3ff'], 90, 1.6);
    this.sfx('gift'); this.sfx('event');
    MUSIC.danger = 0;
  };

  p.abbyStoryHeader = function (gap) {
    const k = this.abbyCatch, st = this.abbyStoryState, hug = this.abbyHug;
    if (!st) return 'STORY MODE';
    if (k) return k.by === 'huggy' ? 'HUGGY WUGGY CAUGHT YOU!' : 'THE LIGHTS GO OUT…';
    if (this.abbyStoryEnd) return 'CHAPTER 1 COMPLETE!';
    if (this.abbyGrab) return 'GRAB HAND · Abby swings forward!';
    if (st.scene >= STORY.length) {
      if (!hug || hug.intro > 0) return 'Glass breaks behind you…';
      if (hug.lunge) return 'HUGGY LEAPS! Dodge the red cross!';
      if (hug.attack) return hug.attack.type === 'sweep' ? 'HUGGY SWINGS · leave the red row!' : 'HUGGY GRABS · step aside!';
      return `FINALE · Huggy ${gap.toFixed(1)} rows behind you · exit in ${Math.max(0, STORY_EXIT - this.bestRow)} m`;
    }
    const sc = STORY[st.scene], lock = this.abbyLock;
    if (st.scene === 0) return this.abbyStorage?.key ? 'KEY FOUND · walk to the door and press E' : 'STORAGE ROOM · search boxes and objects · E / tap';
    if (st.scene === 1) {
      const f = this.abbyFactory;
      return !lock ? 'DOOR OPEN · continue to scene 3' : `FACTORY · tape ${f?.tape ? '✓' : 'search'} · cables ${f?.cables || 0}/3 · batteries ${f?.batteries || 0}/3 · E / tap`;
    }
    if (st.scene === 2) {
      const w = this.abbyWorkshop;
      if (!lock) return 'DOOR OPEN · walk through to scene 4: THE FACTORY CORE';
      return `ASSEMBLY WING · cables ${w.panels[0].length}/5 + ${w.panels[1].length}/5 · tapes ${w.found.filter(Boolean).length}/2 · watched ${w.watched.filter(Boolean).length}/2 · E`;
    }
    if (st.scene === 3) {
      const k = this.abbyCore;
      if (!lock) return 'MEMORY LOCK OPEN · walk through the door to scene 5';
      return `FACTORY CORE · tape ${k?.tape ? (k.watched ? '✓' : 'watch it') : 'search'} · power ${k?.power ? '✓' : 'off'} · plush ${k?.plush ? '✓' : '—'} · memory lock · E / tap`;
    }
    if (this.abbyMission?.overlay) return `${sc.title} · solve the puzzle before time runs out!`;
    return lock ? `SCENE ${st.scene + 1}: ${sc.title} · door at ${lock.row} m: ${lock.done}/${lock.need}`
      : `DOOR OPEN · continue to ${st.scene + 1 < STORY.length ? STORY[st.scene + 1].title : 'the finale'}`;
  };

  // ---- story drawing: doors, the glass display case and the exit (inside the row pass) ----
  p.drawStoryRow = function (row) {
    const st = this.abbyStoryState;
    if (!st) return;
    if (st.scene <= 3) this.drawStorageRow(row);
    const gi = STORY.findIndex((sc) => sc.gate === row);
    if (gi >= 0) this.drawStoryDoor(row, gi, gi > st.scene || (gi === st.scene && !!this.abbyLock));
    if (row === 44 && st.scene !== 2) this.drawStoryCase(row);
    if (row === STORY_EXIT) this.drawStoryExit(row);
  };

  p.drawStoryDoor = function (row, gi, locked) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time, red = gi === STORY.length - 1;
    const st = this.abbyStoryState, lock = gi === st.scene ? this.abbyLock : null, need = STORY[gi].missions.length;
    const lift = locked ? 0 : 92;
    for (const x of [-0.7, 10.7]) this.cube(x, row, 0.4, 0.4, 112, '#5a5f6a', '#33363e', '#454a54', 10);
    // Roller shutter made of slats (red for the final door), rolled up when open
    for (let x = 0; x <= 10; x++) {
      const top = locked ? (red ? '#d0283c' : mod(x, 2) ? '#7a8294' : '#8b93a6') : '#5ac46b';
      this.cube(x, row, 0.98, 0.14, locked ? 84 : 8, top, locked ? (red ? '#7a1020' : '#4a4f5c') : '#2f6a38', locked ? (red ? '#a01a2c' : '#666d7c') : '#3f8a4a', 10 + lift);
    }
    this.cube(5, row, 11.4, 0.22, 8, '#5a5f6a', '#33363e', '#454a54', 98);
    const at = this.project(5, row, 70);
    c.save(); c.textAlign = 'center';
    if (locked) {
      c.fillStyle = '#ffd23f'; c.fillRect(at.x - 16, at.y - 6, 32, 24);
      c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.beginPath(); c.arc(at.x, at.y - 6, 10, Math.PI, TAU); c.stroke();
      c.fillStyle = '#1b1526'; c.font = 'bold 12px sans-serif';
      c.fillText(lock ? `${lock.done}/${lock.need}` : `0/${need}`, at.x, at.y + 11);
      const txt = gi === 0 ? 'STORAGE DOOR · KEY REQUIRED' : gi === 3 ? 'DOOR 4 · MEMORY LOCK' : red ? 'THE RED DOOR' : `DOOR ${gi + 1} · ${need} PUZZLES`;
      c.font = 'bold 13px sans-serif'; c.lineWidth = 4; c.strokeStyle = '#1b1526'; c.strokeText(txt, at.x, at.y - 24);
      c.fillStyle = red ? '#ff8a9a' : mod(t * 2, 2) > 0.3 || this.reducedMotion ? '#ffd6ec' : '#ffd23f'; c.fillText(txt, at.x, at.y - 24);
    } else {
      c.font = 'bold 13px sans-serif'; c.lineWidth = 4; c.strokeStyle = '#1b1526'; c.strokeText('OPEN', at.x, at.y - 24); c.fillStyle = '#7dff8a'; c.fillText('OPEN', at.x, at.y - 24);
    }
    c.restore();
  };

  // The giant blue plush in a glass display case at the side of the big hall (empty after scene 3).
  p.drawStoryCase = function (row) {
    const c = this.ctx, x = 11.3, gone = this.abbyStoryStatue === 'gone';
    this.cube(x, row, 1.1, 1, 14, '#3a2e24', '#22190f', '#2d2219', 10);
    if (!gone) this.drawHuggy({ x, row, z: 24, stun: 0, tired: 0, rage: 0, rageWarn: 0, lunge: null, intro: 0, attack: null });
    c.save(); c.globalAlpha = gone ? 0.16 : 0.22;
    this.cube(x, row, 1.05, 0.95, 160, '#bfefff', '#8fc8e0', '#a8dcef', 24);
    c.restore();
    const at = this.project(x, row, 120), sign = this.project(x, row, 18);
    if (gone) {
      // Cracked glass and an open hatch: he got out
      c.save(); c.strokeStyle = '#e8f6ff'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(at.x, at.y); c.lineTo(at.x - 14, at.y + 22); c.moveTo(at.x, at.y); c.lineTo(at.x + 16, at.y + 14); c.moveTo(at.x, at.y); c.lineTo(at.x + 4, at.y - 24); c.moveTo(at.x, at.y); c.lineTo(at.x - 18, at.y - 10); c.stroke();
      c.restore();
    }
    c.save(); c.fillStyle = '#ffd23f'; c.fillRect(sign.x - 26, sign.y - 8, 52, 12);
    c.fillStyle = '#1b1526'; c.font = 'bold 7px sans-serif'; c.textAlign = 'center'; c.fillText(gone ? 'EMPTY?!' : 'DO NOT TOUCH', sign.x, sign.y + 1); c.restore();
  };

  p.drawStoryExit = function (row) {
    const c = this.ctx, t = this.reducedMotion ? 0 : this.time;
    for (const x of [-0.7, 10.7]) this.cube(x, row, 0.5, 0.5, 120, '#3a8a44', '#1f5a28', '#2c7036', 10);
    this.cube(5, row, 11.6, 0.3, 14, '#3a8a44', '#1f5a28', '#2c7036', 120);
    const at = this.project(5, row, 150);
    c.save(); c.textAlign = 'center';
    c.fillStyle = mod(t * 2, 1) > 0.2 || this.reducedMotion ? '#7dff8a' : '#3a8a44'; c.fillRect(at.x - 60, at.y - 16, 120, 28);
    c.fillStyle = '#0d2a12'; c.font = 'bold 18px sans-serif'; c.fillText('EXIT', at.x, at.y + 5);
    c.restore();
  };

  // ---- story drawing on top of the board (power cut, videotapes, exit line, dark fade) ----
  p.drawStoryWorld = function () {
    const ctx = this.ctx, st = this.abbyStoryState;
    if (!st) return;
    if (this.abbyStoryDark) {
      // Power cut: only a small circle of light around Abby
      const a = this.project(this.x, this.row, 30);
      const flick = this.reducedMotion ? 1 : hash(Math.floor(this.time * 9)) > 0.06 ? 1 : 0.85;
      const g = ctx.createRadialGradient(a.x, a.y, 50 * flick, a.x, a.y, 280 * flick);
      g.addColorStop(0, 'rgba(4,2,10,0)'); g.addColorStop(0.5, 'rgba(4,2,10,0.5)'); g.addColorStop(1, 'rgba(4,2,10,0.92)');
      ctx.fillStyle = g; ctx.fillRect(-200, -200, 1400, 1010);
    }
    for (const tp of this.abbyStoryTapes || []) {
      if (tp.workshop || tp.got || Math.abs(tp.r - this.row) > 14) continue;
      const bob = this.reducedMotion ? 0 : Math.sin(this.time * 4 + tp.i) * 4;
      const g0 = this.project(tp.x, tp.r, 10), at = this.project(tp.x, tp.r, 24 + bob);
      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(this.time * 5 + tp.i) * 0.2; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(g0.x, g0.y, 22, 10, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#1b1526'; ctx.fillRect(at.x - 15, at.y - 10, 30, 20);
      ctx.fillStyle = '#f6e6ff'; ctx.fillRect(at.x - 12, at.y - 8, 24, 7);
      ctx.fillStyle = '#e2406b'; ctx.fillRect(at.x - 12, at.y - 8, 24, 2);
      ctx.fillStyle = '#8b93a6'; ctx.beginPath(); ctx.arc(at.x - 6, at.y + 4, 3.5, 0, TAU); ctx.arc(at.x + 6, at.y + 4, 3.5, 0, TAU); ctx.fill();
      ctx.restore();
    }
    if (st.scene >= STORY.length && !this.abbyStoryEnd) {
      for (let x = 0; x <= 10; x++) {
        const col = mod(x + Math.floor(this.time * 4), 2) ? '#7dff8a' : '#ffffff';
        this.cube(x, STORY_EXIT - 0.45, 0.98, 0.1, 3, col, col, col, 11);
      }
    }
    if (this.abbyCatch?.by === 'dark' || this.abbyCatch?.by === 'claw') {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.92, this.abbyCatch.age / this.abbyCatch.dur)})`; ctx.fillRect(-200, -200, 1400, 1010);
    }
  };

  // A big blue face peeking in from the edge of the screen for a moment.
  p.drawStoryPeek = function (pk) {
    const ctx = this.ctx, k = pk.age / 1.8, out = Math.max(0, Math.min(1, k * 4, (1 - k) * 4));
    if (out <= 0) return;
    const x = pk.side < 0 ? -50 + out * 80 : 1050 - out * 80;
    ctx.save(); ctx.translate(x, pk.y); ctx.rotate(pk.side < 0 ? 0.35 : -0.35); ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#3b72e0'; ctx.beginPath(); ctx.ellipse(0, 0, 46, 50, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-16, -14, 10, 0, TAU); ctx.arc(16, -14, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-16 - pk.side * 3, -14, 4, 0, TAU); ctx.arc(16 - pk.side * 3, -14, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e0233c'; ctx.beginPath(); ctx.ellipse(0, 20, 30, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a0a12'; ctx.beginPath(); ctx.ellipse(0, 20, 24, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(i * 4 - 2, 12); ctx.lineTo(i * 4 + 2, 12); ctx.lineTo(i * 4, 17); ctx.fill(); }
    ctx.restore();
  };

  // Story dialogue card (also used for the videotapes). Paper style for letters.
  p.drawStoryCards = function () {
    const ctx = this.ctx, cd = this.abbyCards, card = cd.list[cd.i];
    if (!card) return;
    const paper = /LETTER|NOTE/.test(card.who);
    ctx.save();
    ctx.fillStyle = 'rgba(6,3,14,0.6)'; ctx.fillRect(-200, -200, 1400, 1010);
    ctx.globalAlpha = Math.min(1, cd.age * 5);
    ctx.textAlign = 'center';
    ctx.font = 'bold 32px sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#1b1526';
    ctx.strokeText(cd.title, 500, 250); ctx.fillStyle = cd.color; ctx.fillText(cd.title, 500, 250);
    panel(ctx, 146, 316, 708, 188, cd.color);
    panel(ctx, 150, 320, 700, 180, paper ? '#f3e6c8' : '#1b1230');
    ctx.textAlign = 'left'; ctx.font = 'bold 13px sans-serif';
    const tagW = ctx.measureText(card.who).width + 28;
    panel(ctx, 170, 304, tagW, 28, cd.color);
    ctx.fillStyle = '#1b1526'; ctx.fillText(card.who, 184, 323);
    ctx.font = paper ? 'italic bold 19px Georgia, serif' : 'bold 19px sans-serif';
    ctx.fillStyle = paper ? '#3a2a1a' : '#fff4fa';
    wrapText(ctx, card.text, 650).slice(0, 5).forEach((line, i) => ctx.fillText(line, 176, 370 + i * 27));
    ctx.textAlign = 'right'; ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = paper ? '#7a5a3a' : '#ffd6ec';
    if (cd.age > 0.35) ctx.fillText(`${cd.i + 1}/${cd.list.length}  ·  ↑ / Enter / tap to continue`, 836, 490);
    ctx.restore();
  };

  p.drawStoryEnd = function () {
    const ctx = this.ctx, e = this.abbyStoryEnd, t = e.age;
    const pop = this.reducedMotion ? 1 : t < 0.35 ? t / 0.35 * 1.12 : 1.12 - Math.min(0.12, (t - 0.35) * 0.4);
    ctx.save(); ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(8,4,18,${Math.min(0.86, t * 1.4)})`; ctx.fillRect(-200, -200, 1400, 1010);
    if (!this.reducedMotion) {
      ctx.save(); ctx.translate(500, 110); ctx.rotate(t * 0.5); ctx.fillStyle = 'rgba(255,214,80,0.14)';
      for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, -240); ctx.lineTo(26, -240); ctx.fill(); }
      ctx.restore();
    }
    ctx.save(); ctx.translate(500, 110); ctx.scale(pop, pop); trophy(ctx, 0, 0, 90, 0.9); ctx.restore();
    ctx.font = 'bold 48px sans-serif'; ctx.lineWidth = 9; ctx.strokeStyle = '#1b1526';
    ctx.strokeText('CHAPTER 1 COMPLETE!', 500, 215); ctx.fillStyle = '#ffd23f'; ctx.fillText('CHAPTER 1 COMPLETE!', 500, 215);
    ctx.font = 'bold 18px sans-serif'; ctx.fillStyle = '#fff4fa';
    ctx.fillText('Abby escaped the toy factory… and Huggy Wuggy fell into the abyss.', 500, 250);
    panel(ctx, 300, 275, 400, 128, '#241a36');
    const min = Math.floor(e.time / 60), sec = String(Math.floor(e.time % 60)).padStart(2, '0');
    ctx.font = 'bold 17px sans-serif'; ctx.fillStyle = '#9be3ff';
    ctx.fillText(`Time: ${min}:${sec}`, 500, 305);
    ctx.fillText(`Videotapes found: ${e.tapes}/${TAPES.length}`, 500, 332);
    ctx.fillText(`Hearts left: ${e.hearts}/${MAX_HEARTS}`, 500, 359);
    ctx.fillStyle = '#ffd6ec'; ctx.fillText(e.wins > 1 ? `Chapter 1 completed ${e.wins} times!` : 'First completion!', 500, 386);
    ctx.font = 'italic bold 16px sans-serif'; ctx.fillStyle = '#b88aff';
    ctx.fillText('But deep in the factory, a music box plays a new tune… To be continued!', 500, 440);
    if (t > 1.5 && (this.reducedMotion || mod(this.abbyUiT, 1.2) < 0.9)) {
      ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = '#ffffff';
      ctx.fillText('↑ / Enter / tap: return to the menu', 500, 490);
    }
    ctx.restore();
  };

  p.abbyChapterChoose = function (scene) {
    this.abbyMenu = null;
    this.abbyMenuClosed = performance.now();
    this.abbyStoryStart(scene);
  };

  p.drawChapterMenu = function () {
    const c = this.ctx, mn = this.abbyMenu;
    c.save(); c.fillStyle = 'rgba(10,6,22,0.96)'; c.fillRect(-200, -200, 1400, 1010);
    c.textAlign = 'center'; c.fillStyle = '#ff7bc0'; c.font = 'bold 34px sans-serif';
    c.fillText('CHOOSE YOUR CHAPTER', 500, 76);
    c.fillStyle = '#ffd6ec'; c.font = 'bold 18px sans-serif';
    c.fillText('Chapter 1 · A Strange Letter', 500, 113);
    c.font = '14px sans-serif'; c.fillText('Choose a scene to start or replay', 500, 139);
    [...STORY.map((sc, i) => `${i + 1}. ${sc.title}`), '6. FINALE · THE CHASE'].forEach((title, i) => {
      const y = 158 + i * 50, selected = mn.sel === i;
      panel(c, 190, y + 2, 620, 44, selected ? '#704146' : '#241a36');
      c.fillStyle = selected ? '#ffd23f' : '#eee2f5'; c.font = 'bold 17px sans-serif';
      c.fillText(title, 500, y + 30);
    });
    c.fillStyle = '#d9cdee'; c.font = '14px sans-serif';
    c.fillText('Back to game modes (tap here or Escape)', 500, 508);
    c.fillText('← → / ↓ choose · ↑ / Enter start · or tap a scene', 500, 553);
    c.restore();
  };

  // Scene 2 exploration is session-only, just like the opening storage room.
  p.abbyFactoryInit = function () {
    const objects = [
      { x: 2, r: 20 }, { x: 8, r: 22 }, { x: 3, r: 25 },
      { x: 7, r: 28 }, { x: 2, r: 31 }, { x: 8, r: 34 },
    ].map((o, i) => ({ ...o, kind: 'box', name: `BOX ${String.fromCharCode(65 + i)}` }));
    const hiding = [...objects];
    for (let i = 0; i < 3; i++) hiding.splice(Math.floor(Math.random() * hiding.length), 1)[0].battery = true;
    objects.push(
      { x: 7, r: 21, kind: 'cable', name: 'RED CABLE', color: '#e46d78' },
      { x: 2, r: 27, kind: 'cable', name: 'BLUE CABLE', color: '#7ca9df' },
      { x: 7, r: 33, kind: 'cable', name: 'YELLOW CABLE', color: '#dfbf64' },
    );
    const tape = this.abbyStoryTapes?.find(t => t.i === 1);
    if (tape) { tape.x = 4; tape.r = 29; }
    this.abbyFactory = { objects, tape: !!tape?.got, cables: 0, batteries: 0, unlocked: false };
    this.abbyMission = null;
  };

  p.abbyFactoryInteract = function (object) {
    const room = this.abbyFactory;
    if (!room || this.abbyStoryState?.scene !== 1 || this.abbyCards || this.abbyMenu || this.death || this.mode !== 'playing') return;
    const near = o => Math.abs(o.x - Math.round(this.x)) + Math.abs(o.r - this.row) <= 1;
    const atDoor = this.row >= STORY[1].gate - 1;
    const say = (text, sub, color = '#ffd23f') => { this.abbyPop = { text, sub, color, age: 0 }; this.sfx('pulse'); };
    if (object?.kind === 'door' || (!object && atDoor)) {
      if (!atDoor || room.unlocked) return;
      if (!room.tape || room.cables < 3 || room.batteries < 3) {
        say('FACTORY DOOR LOCKED', `Videotape: ${room.tape ? 'found' : 'search'} · cables ${room.cables}/3 · batteries ${room.batteries}/3`); return;
      }
      room.unlocked = true; this.abbyLock = null; this.abbyStoryDark = false;
      this.abbyStoryState.idx = 1; this.abbyGate = { age: 0 };
      say('THE DOOR TO SCENE 3 IS OPEN!', 'You insert the batteries. Power is restored! Continue to the assembly wing.', '#7dff8a');
      this.sfx('event'); return;
    }
    object ||= room.objects.find(near);
    if (!object) { say('SEARCH THE FACTORY', 'Find the videotape, connect cables and search boxes. Walk over the tape to view it.'); return; }
    if (!near(object)) { say('COME CLOSER', 'Stand beside the box or cable.'); return; }
    if (object.open) { say(object.name, object.kind === 'cable' ? 'This cable is already connected.' : 'This box has already been searched.'); return; }
    object.open = true;
    if (object.kind === 'cable') {
      room.cables++; say('CABLE CONNECTED!', `${room.cables}/3 cables connected to the power grid.`, '#7dff8a');
    } else if (object.battery) {
      room.batteries++; say('BATTERY FOUND!', `${room.batteries}/3 batteries for the door to scene 3.`, '#7dff8a'); this.sfx('gift');
    } else say('EMPTY BOX', 'Just old toy parts. Keep searching the other boxes.');
  };

  p.abbyWorkshopInit = function () {
    this.abbyWorkshop = {
      objects: [
        { x: 2, r: 41, kind: 'panel', board: 0, name: 'CABLE PANEL A' },
        { x: 8, r: 53, kind: 'panel', board: 1, name: 'CABLE PANEL B' },
        { x: 8, r: 44, kind: 'tape', tape: 0, name: 'VIDEOTAPE A' },
        { x: 1, r: 55, kind: 'tape', tape: 1, name: 'VIDEOTAPE B' },
        { x: 5, r: 48, kind: 'tv', name: 'TV · TAPE A' },
        { x: 7, r: 48, kind: 'tv', tape: 1, name: 'TV · TAPE B' },
        { x: 5, r: 58, kind: 'code', name: 'BLOCK LOCK' },
      ],
      panels: [[], []], targets: [[3, 1, 5, 2, 4], [4, 2, 5, 1, 3]],
      found: [false, false], watched: [false, false], code: [], solved: false,
    };
    for (const t of this.abbyStoryTapes || []) if (t.i >= 2) t.workshop = true;
    this.abbyMission = null;
  };

  p.abbyWorkshopInteract = function (object) {
    const w = this.abbyWorkshop;
    if (!w || this.abbyCards || this.abbyMenu || this.abbyWorkshopUI || this.death || this.mode !== 'playing') return;
    const say = (text, sub) => { this.abbyPop = {text, sub, color: '#dfbf64', age: 0}; };
    const near = o => Math.abs(o.x - Math.round(this.x)) + Math.abs(o.r - this.row) <= 1;
    if (object?.kind === 'door' || (!object && this.row >= 60)) {
      if (this.row < 60) return;
      if (!w.solved) { say('DOOR LOCKED', 'Connect both panels, play both tapes and enter the block code.'); return; }
      say('THE DOOR IS OPEN', 'Walk through it to scene 4: THE FACTORY CORE.'); return;
    }
    object ||= w.objects.find(near);
    if (!object || !near(object)) { say('EXPLORE THE ASSEMBLY WING', 'Stand beside a cable panel, videotape, TV or block lock and press E.'); return; }
    if (object.kind === 'tape') {
      w.found[object.tape] = true; object.open = true;
      const t = this.abbyStoryTapes?.find(t => t.i === object.tape + 2);
      if (t) { t.got = true; t.skip = false; }
      say('VIDEOTAPE FOUND', 'Take it to the matching TV. You can replay it there.');
    } else if (object.kind === 'panel') {
      this.abbyWorkshopUI = {kind: 'circuit', board: object.board, sel: 0, source: null, message: 'Choose a cable on the left and the matching number on the right.'};
    } else if (object.kind === 'tv') {
      const tape = object.tape || 0;
      if (!w.found[tape]) { say('NO VIDEOTAPE', `First find videotape ${tape ? 'B' : 'A'}.`); return; }
      this.abbyWorkshopUI = {kind: 'video', tape, elapsed: 0, playing: false, sel: 0};
    } else {
      this.abbyWorkshopUI = {kind: 'code', sel: 0, message: 'The two tapes reveal four colored blocks together.'};
    }
  };

  p.abbyWorkshopSelect = function () {
    const ui = this.abbyWorkshopUI, w = this.abbyWorkshop;
    if (ui?.core) return this.abbyCoreSelect();
    if (!ui || !w) return;
    if (ui.kind === 'finish') {
      this.abbyWorkshopUI = null; this.abbyMenu = {chapters: true, sel: 2, age: 0}; return;
    }
    if (ui.kind === 'video') {
      if (ui.elapsed >= 12) ui.elapsed = 0;
      ui.playing = !ui.playing; return;
    }
    if (ui.kind === 'circuit') {
      const done = w.panels[ui.board];
      if (ui.sel < 5) {
        ui.source = ui.sel + 1;
        ui.message = done.includes(ui.source) ? 'This cable is already connected.' : `Cable ${ui.source} selected. Find the matching number on the right.`;
      } else {
        const target = w.targets[ui.board][ui.sel - 5];
        if (ui.source === null) { ui.message = 'Choose a cable on the left first.'; return; }
        if (done.includes(ui.source)) { ui.message = 'This connection is already complete.'; return; }
        if (ui.source !== target) { ui.message = 'Wrong terminal. Select the cable again.'; ui.source = null; return; }
        done.push(ui.source); ui.source = null;
        ui.message = done.length === 5 ? 'Panel repaired! All five cables are connected.' : `${done.length}/5 connected. Choose the next cable.`;
        w.objects.find(o => o.kind === 'panel' && o.board === ui.board).open = done.length === 5;
        this.sfx('pulse');
      }
      return;
    }
    const names = ['RED', 'BLUE', 'YELLOW', 'GREEN'];
    if (w.solved) { ui.message = 'The door is open. Walk through it to scene 4.'; return; }
    if (w.panels.some(a => a.length < 5) || w.watched.some(v => !v)) {
      ui.message = 'Repair both panels and watch both tapes to the end first.'; return;
    }
    w.code.push(ui.sel % 4);
    if (w.code.length === 4) {
      if (w.code.join() === '0,2,1,3') {
        w.solved = true; this.abbyLock = null; this.abbyGate = {age: 0};
        w.objects.find(o => o.kind === 'code').open = true;
        ui.message = 'Correct code! The door is open. Walk through it to scene 4.';
        this.sfx('event');
      } else { w.code = []; ui.message = 'Incorrect block code. Watch the tapes again and try once more.'; }
    } else ui.message = `Entered: ${w.code.map(i => names[i]).join(' · ')}`;
  };

  p.drawWorkshopUI = function () {
    if (this.abbyWorkshopUI.core) return this.drawCoreUI();
    const c = this.ctx, ui = this.abbyWorkshopUI, w = this.abbyWorkshop;
    c.save(); c.fillStyle = 'rgba(12,19,23,0.98)'; c.fillRect(-200, -200, 1400, 1010);
    c.textAlign = 'center'; c.fillStyle = '#dfbf64'; c.font = 'bold 29px sans-serif';
    c.fillText(ui.kind === 'circuit' ? `CABLE PANEL ${ui.board ? 'B' : 'A'} · ${w.panels[ui.board].length}/5` : ui.kind === 'video' ? `FACTORY ARCHIVE · TAPE ${ui.tape ? 'B' : 'A'}` : ui.kind === 'code' ? 'THE BLOCK LOCK' : 'SCENE 3 COMPLETE', 500, 90);
    c.font = '16px sans-serif'; c.fillStyle = '#eee3cf';
    if (ui.kind === 'circuit') {
      for (let i = 0; i < 5; i++) {
        const right = w.targets[ui.board][i];
        for (let side = 0; side < 2; side++) {
          const n = side ? right : i + 1, x = side ? 650 : 350, y = 170 + i * 60;
          panel(c, x - 85, y, 170, 44, ui.sel === i + side * 5 ? '#78613a' : '#263c42');
          c.fillStyle = w.panels[ui.board].includes(n) ? '#91c8a3' : '#eee3cf';
          c.fillText(`${side ? 'CONTACT' : 'CABLE'} ${n}`, x, y + 28);
        }
      }
      for (const n of w.panels[ui.board]) {
        c.strokeStyle = '#91c8a3'; c.lineWidth = 3; c.beginPath();
        c.moveTo(435, 192 + (n - 1) * 60); c.lineTo(565, 192 + w.targets[ui.board].indexOf(n) * 60); c.stroke();
      }
      c.fillStyle = '#eee3cf'; c.fillText(ui.message, 500, 135);
    } else if (ui.kind === 'video') {
      panel(c, 240, 140, 520, 235, '#263c42');
      const phase = Math.min(2, Math.floor(ui.elapsed / 4));
      const captions = ui.tape ? ['ARCHIVE B · The second circuit is damaged.', 'Block three of the door lock is BLUE.', 'Block four of the door lock is GREEN.'] : ['ARCHIVE A · Repair both panels: five cables per panel.', 'Block one of the door lock is RED.', 'Block two of the door lock is YELLOW.'];
      // Animated archive recording, with captions and a visible playback position.
      c.fillStyle = '#8ba39e';
      for (let i = 0; i < 7; i++) c.fillRect(275 + i * 65, 185, 32, 125);
      c.fillStyle = '#dfbf64'; c.fillRect(280 + (ui.elapsed * 31 % 390), 265, 42, 30);
      c.fillStyle = '#eee3cf'; c.fillText(ui.elapsed > 0 ? captions[phase] : 'Press play to watch the recording.', 500, 410);
      c.fillStyle = '#dfbf64'; c.fillRect(240, 365, 520 * ui.elapsed / 12, 6);
      c.fillText(`${Math.floor(ui.elapsed)} / 12 s${w.watched[ui.tape] ? ' · WATCHED' : ''}`, 500, 435);
      panel(c, 300, 450, 400, 44, '#405653'); c.fillStyle = '#eee3cf';
      c.fillText(ui.elapsed >= 12 ? 'REPLAY' : ui.playing ? 'PAUSE' : 'PLAY', 500, 479);
    } else if (ui.kind === 'code') {
      const colors = ['#c87076', '#7299c4', '#dfbf64', '#83ae92'], names = ['RED', 'BLUE', 'YELLOW', 'GREEN'];
      c.fillText(ui.message, 500, 185);
      for (let i = 0; i < 4; i++) {
        panel(c, 246 + i * 130, 290, 118, 70, ui.sel % 4 === i ? '#78613a' : '#263c42');
        c.fillStyle = colors[i]; c.fillRect(270 + i * 130, 300, 70, 28);
        c.fillStyle = '#eee3cf'; c.fillText(names[i], 305 + i * 130, 350);
      }
      c.fillText(w.code.map(i => names[i]).join(' · ') || 'No blocks entered yet', 500, 420);
    } else {
      c.fillText('The cables work and the block code is correct. The door is open!', 500, 240);
      c.fillText('Walk through the door to continue to scene 4.', 500, 290);
      panel(c, 300, 450, 400, 44, '#405653'); c.fillStyle = '#eee3cf'; c.fillText('BACK TO SCENE SELECTION', 500, 479);
    }
    c.fillStyle = '#eee3cf'; c.font = '14px sans-serif';
    c.fillText('Close / return to the factory · Escape or tap here', 500, 545);
    c.fillText('← → / ↓ choose · ↑ / Enter confirm · or tap a terminal or button', 500, 584);
    c.restore();
  };

  // ---------------------------------------------------------------- Scene 4 · THE FACTORY CORE
  // Huggy Wuggy stands chained in the middle of the hall: he blocks the way but cannot move or attack.
  // Progress: find the hidden videotape (random crate) → watch it on the TV → restore power at the
  // generator (hard timing minigame) → take the right plush from the claw machine (a wrong plush costs a heart,
  // the needed colour is never named) → beat the memory lock at the door → walk through to scene 5.
  const CORE_PLUSH = [
    { c: '#ff8ac8', d: '#c4569a', right: true },
    { c: '#5a8ff0', d: '#2f5cb8' }, { c: '#f2cf4a', d: '#b8962a' }, { c: '#6cc470', d: '#3e8a44' }, { c: '#f08a3a', d: '#b85a1a' },
  ];
  const CORE_ZONES = [0.17, 0.14, 0.115, 0.095, 0.075], CORE_SPEED = [0.75, 0.95, 1.15, 1.4, 1.65];
  const CORE_MEMO = 8; // pairs
  const shuffle = (list) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };

  p.abbyCoreInit = function () {
    const crates = [
      { x: 1, r: 63 }, { x: 8, r: 65 }, { x: 2, r: 68 }, { x: 9, r: 69 },
      { x: 1, r: 77 }, { x: 9, r: 79 }, { x: 2, r: 84 }, { x: 8, r: 86 },
    ].map((o, i) => ({ ...o, kind: 'box', name: `CRATE ${String.fromCharCode(65 + i)}` }));
    crates[Math.floor(Math.random() * crates.length)].tape = true;
    const objects = [
      ...crates,
      { x: 3, r: 64, kind: 'tv', name: 'OLD TV' },
      { x: 7, r: 70, kind: 'generator', name: 'GENERATOR' },
      { x: 5, r: 81, kind: 'claw', name: 'CLAW MACHINE' },
      { x: 3, r: 74, kind: 'post', name: 'CHAIN POST' },
      { x: 7, r: 74, kind: 'post', name: 'CHAIN POST' },
      { x: 4, r: 74, kind: 'huggy', name: 'HUGGY WUGGY' },
      { x: 5, r: 74, kind: 'huggy', main: true, name: 'HUGGY WUGGY · CHAINED' },
      { x: 6, r: 74, kind: 'huggy', name: 'HUGGY WUGGY' },
    ];
    for (const t of this.abbyStoryTapes || []) if (t.i >= 2) t.workshop = true;
    this.abbyCore = { objects, tape: false, watched: false, power: false, plush: false, solved: false, seen: false,
      plushes: shuffle(CORE_PLUSH.map(pl => ({ ...pl, gone: false }))), memory: null };
    this.abbyStoryStatue = 'gone'; this.abbyStoryDark = false;
    this.abbyMission = null;
  };

  // The first time Abby sees him up close.
  p.abbyCoreWatch = function () {
    const k = this.abbyCore;
    if (!k || k.seen || this.abbyCards || this.row < 69) return;
    k.seen = true;
    this.abbySay = { text: 'He is not moving… only his eyes. Stay calm, Abby.', age: 0, dur: 3.2 };
    tone(98, 0.9, 0.12, 'sawtooth');
  };

  p.abbyCoreInteract = function (object) {
    const k = this.abbyCore;
    if (!k || this.abbyStoryState?.scene !== 3 || this.abbyCards || this.abbyMenu || this.abbyWorkshopUI || this.death || this.mode !== 'playing') return;
    const near = o => Math.abs(o.x - Math.round(this.x)) + Math.abs(o.r - this.row) <= 1;
    const atDoor = this.row >= STORY[3].gate - 1;
    const say = (text, sub, color = '#ff8ac8') => { this.abbyPop = { text, sub, color, age: 0 }; this.sfx('pulse'); };
    if (object?.kind === 'door' || (!object && atDoor)) {
      if (!atDoor) return;
      if (k.solved) { say('THE DOOR IS OPEN', 'Walk through it to scene 5: THE RED DOOR.', '#7dff8a'); return; }
      if (!k.plush) { say('MEMORY LOCK', 'The lock has an empty plush slot. Bring the right plush from the claw machine.'); return; }
      if (!k.memory) {
        const cards = shuffle([...Array(CORE_MEMO * 2)].map((_, i) => ({ s: i % CORE_MEMO, up: false, done: false })));
        k.memory = { cards, first: -1, hide: 0, pair: null, preview: 3.5, moves: 0 };
        this.abbyBurst(5, STORY[3].gate, 14, CORE_PLUSH.map(pl => pl.c), 18, 1);
      }
      this.abbyWorkshopUI = { core: true, kind: 'memory', sel: 0, message: 'You place the plush in the slot. Remember the cards, then find all 8 pairs!' };
      return;
    }
    object ||= k.objects.find(near);
    if (!object) { say('EXPLORE THE FACTORY CORE', 'Stand beside a crate, the TV, the generator or the claw machine and press E.'); return; }
    if (!near(object)) { say('COME CLOSER', 'Stand beside the object to use it.'); return; }
    if (object.kind === 'huggy' || object.kind === 'post') {
      this.abbyPop = { text: 'HUGGY WUGGY', sub: 'Chained to the main machine. He cannot move or attack… but he is watching you.', color: '#5aa2ff', age: 0 };
      tone(87, 1.1, 0.14, 'sawtooth'); this.shake = Math.max(this.shake, 0.15);
      return;
    }
    if (object.kind === 'box') {
      if (object.open) { say(object.name, 'Already searched. Nothing left inside.'); return; }
      object.open = true;
      if (!object.tape) { say(object.name, pick(['Only stuffing and loose plush eyes.', 'Rusty springs and a broken music box.', 'Empty… apart from a lot of dust.', 'Old instruction manuals. No tape here.'])); return; }
      k.tape = true;
      const t = this.abbyStoryTapes?.find(t => t.i === 3);
      if (t) { t.got = true; t.skip = false; }
      const bonus = this.abbyHearts < MAX_HEARTS;
      if (bonus) this.abbyHearts++;
      this.abbyBurst(object.x, object.r, 24, ['#ffd23f', '#ffffff', '#e2406b'], 20, 1);
      say('VIDEOTAPE FOUND!', `Play it on the old TV near the entrance.${bonus ? ' (+1 heart)' : ''}`, '#7dff8a'); this.sfx('gift');
      return;
    }
    if (object.kind === 'tv') {
      if (!k.tape) { say('OLD TV', 'There is no tape in it. The videotape is hidden somewhere in this hall.'); return; }
      this.abbyWorkshopUI = { core: true, kind: 'corevideo', elapsed: 0, playing: false, sel: 0 };
      return;
    }
    if (object.kind === 'generator') {
      if (k.power) { say('GENERATOR', 'It hums steadily. The claw machine has power.', '#7dff8a'); return; }
      if (!k.watched) { say('GENERATOR', k.tape ? 'Watch the videotape to the end first: it explains the breaker.' : 'The breaker is broken. Maybe the hidden videotape explains how it works.'); return; }
      this.abbyWorkshopUI = { core: true, kind: 'power', pos: 0, dir: 1, hits: 0, zone: 0.5, cool: 0, sel: 0, message: 'Lock the needle inside the green zone 5 times in a row!' };
      return;
    }
    if (object.kind === 'claw') {
      if (!k.power) { say('CLAW MACHINE', 'The screen is dark. It needs power from the generator.'); return; }
      if (k.plush) { say('CLAW MACHINE', 'You already have the plush. Take it to the memory lock at the door.'); return; }
      const sel = k.plushes.findIndex(pl => !pl.gone);
      this.abbyWorkshopUI = { core: true, kind: 'claw', sel: Math.max(0, sel), drop: 0, message: 'Only ONE plush is the right one. Choose carefully… the machine bites.' };
    }
  };

  // Per-frame animation of the scene 4 screens (the game itself is paused while they are open).
  p.abbyCoreTick = function (ui, dt) {
    const k = this.abbyCore;
    if (!k) return;
    if (ui.kind === 'corevideo' && ui.playing) {
      ui.elapsed = Math.min(12, ui.elapsed + dt);
      if (ui.elapsed >= 12) { ui.playing = false; k.watched = true; }
    } else if (ui.kind === 'power' && !k.power) {
      if (ui.cool > 0) { ui.cool -= dt; return; }
      ui.pos += ui.dir * CORE_SPEED[Math.min(4, ui.hits)] * dt;
      if (ui.pos > 1) { ui.pos = 2 - ui.pos; ui.dir = -1; }
      if (ui.pos < 0) { ui.pos = -ui.pos; ui.dir = 1; }
    } else if (ui.kind === 'claw' && ui.drop > 0) {
      ui.drop -= dt;
      if (ui.drop <= 0) this.abbyCoreClawResult(ui);
    } else if (ui.kind === 'memory' && k.memory) {
      const m = k.memory;
      if (m.preview > 0) { m.preview -= dt; if (m.preview <= 0) ui.message = 'Find all 8 pairs. Flip two cards at a time.'; }
      if (m.hide > 0) { m.hide -= dt; if (m.hide <= 0 && m.pair) { for (const i of m.pair) m.cards[i].up = false; m.pair = null; } }
    }
  };

  p.abbyCoreInput = function (dx, dr) {
    const ui = this.abbyWorkshopUI, k = this.abbyCore;
    if (!ui || !k) return;
    if (ui.kind === 'claw') {
      if (ui.drop > 0 || k.plush) { if (dr > 0) this.abbyCoreSelect(); return; }
      if (dx || dr < 0) {
        const step = dx ? Math.sign(dx) : 1;
        for (let n = 1; n <= 5; n++) { const i = (ui.sel + step * n + 50) % 5; if (!k.plushes[i].gone) { ui.sel = i; break; } }
        tone(440, 0.06, 0.06);
      } else if (dr > 0) this.abbyCoreSelect();
    } else if (ui.kind === 'memory') {
      const n = CORE_MEMO * 2;
      if (dx) ui.sel = (ui.sel + Math.sign(dx) + n) % n;
      else if (dr < 0) ui.sel = (ui.sel + 4) % n;
      else if (dr > 0) this.abbyCoreSelect();
    } else if (dr > 0) this.abbyCoreSelect();
  };

  p.abbyCoreClick = function (x, y) {
    const ui = this.abbyWorkshopUI, k = this.abbyCore;
    if (!ui || !k) return;
    if (ui.kind === 'corevideo') { if (y > 440 && y < 500) this.abbyCoreSelect(); return; }
    if (ui.kind === 'power') { if (y > 140 && y < 500) this.abbyCoreSelect(); return; }
    if (ui.kind === 'claw') {
      if (k.plush) { if (y > 440 && y < 500) this.abbyCoreSelect(); return; }
      if (y > 150 && y < 470 && x > 200 && x < 800) {
        const i = Math.floor((x - 200) / 120);
        if (!k.plushes[i]?.gone && ui.drop <= 0) { ui.sel = i; this.abbyCoreSelect(); }
      }
      return;
    }
    if (ui.kind === 'memory') {
      if (k.solved) { this.abbyCoreSelect(); return; }
      const col = Math.floor((x - 280) / 112), row = Math.floor((y - 130) / 92);
      if (col >= 0 && col < 4 && row >= 0 && row < 4 && x < 728) { ui.sel = row * 4 + col; this.abbyCoreSelect(); }
    }
  };

  p.abbyCoreSelect = function () {
    const ui = this.abbyWorkshopUI, k = this.abbyCore;
    if (!ui || !k) return;
    const close = () => { this.abbyWorkshopUI = null; this.abbyMenuClosed = performance.now(); };
    if (ui.kind === 'corevideo') {
      if (ui.elapsed >= 12) ui.elapsed = 0;
      ui.playing = !ui.playing; return;
    }
    if (ui.kind === 'power') {
      if (k.power) { close(); return; }
      if (ui.cool > 0) return;
      const w = CORE_ZONES[Math.min(4, ui.hits)];
      if (Math.abs(ui.pos - ui.zone) <= w / 2) {
        ui.hits++;
        tone(523 + ui.hits * 110, 0.12, 0.12);
        if (ui.hits >= 5) {
          k.power = true;
          const gen = k.objects.find(o => o.kind === 'generator'); if (gen) gen.open = true;
          ui.message = 'POWER RESTORED! The claw machine hums to life. Press E to close.';
          this.abbyFlash = { color: '255,250,220', age: 0, dur: 0.8 };
          this.sfx('event');
          return;
        }
        // Next round: a smaller zone somewhere else, faster needle, and it may change direction.
        let z = ui.zone;
        while (Math.abs(z - ui.zone) < 0.25) z = 0.1 + Math.random() * 0.8;
        ui.zone = z;
        if (Math.random() < 0.5) ui.dir = -ui.dir;
        ui.message = `${ui.hits}/5 locked · the needle gets faster!`;
      } else {
        ui.hits = 0; ui.cool = 1.1; ui.zone = 0.15 + Math.random() * 0.7;
        ui.message = 'OVERLOAD! The breaker trips. Start again from 0/5.';
        this.shake = Math.max(this.shake, 0.3);
        this.sfx('boom');
      }
      return;
    }
    if (ui.kind === 'claw') {
      if (k.plush) { close(); return; }
      if (ui.drop > 0 || k.plushes[ui.sel]?.gone) return;
      ui.drop = 1.1; ui.target = ui.sel;
      ui.message = 'The claw goes down…';
      tone(330, 0.5, 0.1, 'square');
      return;
    }
    if (ui.kind === 'memory') {
      const m = k.memory;
      if (k.solved) { close(); this.abbyPop = { text: 'THE DOOR IS OPEN!', sub: 'Walk through it to scene 5: THE RED DOOR', color: '#7dff8a', age: 0 }; return; }
      if (!m || m.preview > 0 || m.hide > 0) return;
      const card = m.cards[ui.sel];
      if (!card || card.up || card.done) return;
      card.up = true; tone(587, 0.06, 0.07);
      if (m.first < 0) { m.first = ui.sel; return; }
      const other = m.cards[m.first];
      m.moves++;
      if (other.s === card.s) {
        other.done = card.done = true;
        tone(880, 0.15, 0.1);
        const pairs = m.cards.filter(c => c.done).length / 2;
        ui.message = `Pair found! ${pairs}/${CORE_MEMO}`;
        if (pairs >= CORE_MEMO) {
          k.solved = true; this.abbyLock = null; this.abbyGate = { age: 0 };
          this.abbyStoryState.idx = 1;
          ui.message = `MEMORY LOCK OPEN in ${m.moves} moves! Press E to close and walk to scene 5.`;
          this.sfx('event');
        }
      } else {
        m.pair = [m.first, ui.sel]; m.hide = 0.85;
        ui.message = 'No match… remember where they are.';
      }
      m.first = -1;
    }
  };

  p.abbyCoreClawResult = function (ui) {
    const k = this.abbyCore, pl = k.plushes[ui.target];
    if (!pl) return;
    pl.gone = true;
    if (pl.right) {
      k.plush = true;
      const claw = k.objects.find(o => o.kind === 'claw'); if (claw) claw.open = true;
      ui.message = 'Got it! The machine lets the plush go. Take it to the memory lock at the door.';
      this.abbyFlash = { color: '255,214,236', age: 0, dur: 0.6 };
      this.sfx('gift');
      return;
    }
    this.abbyHearts--;
    this.shake = Math.max(this.shake, 0.45);
    this.abbyFlash = { color: '200,0,60', age: 0, dur: 0.8 };
    this.sfx('boom');
    if (this.abbyHearts <= 0) {
      this.abbyWorkshopUI = null;
      this.abbyCatch = { by: 'claw', age: 0, dur: 1.6 };
      this.abbySay = { text: 'ZAP! Wrong plush again… the lights go out.', age: 0, dur: 2 };
      return;
    }
    ui.message = `WRONG PLUSH! The machine shocks you · −1 heart (${this.abbyHearts} left). It drops into the chute.`;
    const next = k.plushes.findIndex(p2 => !p2.gone);
    if (next >= 0) ui.sel = next;
  };

  // A small plush bear, centred on (x, y).
  const plushBear = (c, x, y, s, pl) => {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = pl.d; c.beginPath(); c.arc(-14, -30, 8, 0, TAU); c.arc(14, -30, 8, 0, TAU); c.fill();
    c.fillStyle = pl.c; c.beginPath(); c.ellipse(0, 6, 20, 22, 0, 0, TAU); c.fill();
    c.beginPath(); c.arc(0, -20, 17, 0, TAU); c.fill();
    c.fillStyle = '#1b1526'; c.beginPath(); c.arc(-6, -22, 2.6, 0, TAU); c.arc(6, -22, 2.6, 0, TAU); c.fill();
    c.fillStyle = pl.d; c.beginPath(); c.ellipse(0, -13, 6, 4, 0, 0, TAU); c.fill();
    c.restore();
  };
  // Symbols for the memory cards.
  const memoSymbol = (c, s, x, y) => {
    const col = ['#ffd23f', '#ff5a7a', '#5ac46b', '#5a8ff0', '#b88aff', '#f08a3a', '#9be3ff', '#ffffff'][s];
    c.save(); c.translate(x, y); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 5; c.beginPath();
    if (s === 0) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 22; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); }
    else if (s === 1) { c.restore(); heart(c, x, y - 4, 16, col); return; }
    else if (s === 2) { c.arc(0, 0, 18, 0, TAU); c.fill(); }
    else if (s === 3) { c.fillRect(-16, -16, 32, 32); }
    else if (s === 4) { c.arc(0, 0, 18, 0, TAU); c.fill(); c.fillStyle = '#2a1f44'; c.beginPath(); c.arc(9, -6, 15, 0, TAU); c.fill(); }
    else if (s === 5) { c.moveTo(0, -20); c.lineTo(19, 16); c.lineTo(-19, 16); c.closePath(); c.fill(); }
    else if (s === 6) { c.moveTo(0, -22); c.lineTo(16, 0); c.lineTo(0, 22); c.lineTo(-16, 0); c.closePath(); c.fill(); }
    else { c.moveTo(-16, -16); c.lineTo(16, 16); c.moveTo(16, -16); c.lineTo(-16, 16); c.stroke(); }
    c.restore();
  };

  p.drawCoreObject = function (o, row) {
    const c = this.ctx, k = this.abbyCore, t = this.reducedMotion ? 0 : this.time;
    let h = 30;
    if (o.kind === 'huggy') {
      if (!o.main) return;
      this.cube(5, row, 3.2, 1, 6, '#3a3346', '#221c2c', '#2c2538', 10);
      this.drawHuggy({ x: 5, row, z: 16, stun: 0, tired: 0, rage: 0, rageWarn: 0, lunge: null, intro: 0, attack: null, chained: true });
      // Heavy chains from both posts to his arms and body
      c.save(); c.strokeStyle = '#a8adb8'; c.lineWidth = 4; c.setLineDash([7, 4]);
      for (const side of [-1, 1]) {
        const post = this.project(5 + side * 2, row, 66), body = this.project(5, row, 80), hand = this.project(5 + side * 0.7, row, 40);
        c.beginPath(); c.moveTo(post.x, post.y); c.lineTo(body.x + side * 14, body.y); c.stroke();
        c.beginPath(); c.moveTo(post.x, post.y + 12); c.lineTo(hand.x, hand.y); c.stroke();
      }
      c.restore();
      h = 175;
    } else if (o.kind === 'post') {
      this.cube(o.x, row, 0.35, 0.35, 70, '#7a8294', '#4a4f5c', '#5c6270', 10); return;
    } else if (o.kind === 'tv') {
      h = 44;
      this.cube(o.x, row, 0.8, 0.6, 14, '#4a3a2a', '#2a2018', '#3a2c20', 10);
      this.cube(o.x, row, 0.75, 0.5, 30, '#2a2a32', '#18181e', '#22222a', 24);
      const face = this.project(o.x, row, 40);
      c.save(); c.fillStyle = k?.tape ? (mod(t * 3, 1) > 0.15 ? '#9be3ff' : '#6aa0c0') : '#1b2830';
      c.fillRect(face.x - 17, face.y - 9, 34, 18); c.restore();
    } else if (o.kind === 'generator') {
      h = 58;
      this.cube(o.x, row, 0.85, 0.8, 48, '#4a5a4a', '#283228', '#364236', 10);
      const lamp = this.project(o.x, row, 64), on = k?.power;
      c.save(); c.fillStyle = on ? '#7dff8a' : mod(t * 2, 1) > 0.5 || this.reducedMotion ? '#ff3a5a' : '#5a1020';
      c.beginPath(); c.arc(lamp.x, lamp.y, 6, 0, TAU); c.fill(); c.restore();
      if (on) o.open = true;
    } else if (o.kind === 'claw') {
      h = 104;
      this.cube(o.x, row, 0.9, 0.8, 40, '#5a3a8a', '#32204e', '#45306a', 10);
      c.save(); c.globalAlpha = 0.35; this.cube(o.x, row, 0.85, 0.75, 44, '#cfefff', '#8fc8e0', '#a8dcef', 50); c.restore();
      this.cube(o.x, row, 0.9, 0.8, 8, '#5a3a8a', '#32204e', '#45306a', 94);
      const sign = this.project(o.x, row, 102);
      c.save(); c.fillStyle = k?.power ? (mod(t * 2, 1) > 0.3 || this.reducedMotion ? '#ffd23f' : '#ff7bc0') : '#3a3040';
      c.fillRect(sign.x - 22, sign.y - 5, 44, 9); c.restore();
    }
    const at = this.project(o.x, row, h + 14);
    c.save(); c.textAlign = 'center'; c.font = 'bold 10px sans-serif'; c.lineWidth = 4; c.strokeStyle = '#1b1526';
    const text = `${o.open ? '✓ ' : ''}${o.name}`;
    c.strokeText(text, at.x, at.y); c.fillStyle = o.kind === 'huggy' ? '#9bc4ff' : o.open ? '#b4c3b8' : '#ffe2a3'; c.fillText(text, at.x, at.y); c.restore();
  };

  p.drawCoreUI = function () {
    const c = this.ctx, ui = this.abbyWorkshopUI, k = this.abbyCore, t = this.reducedMotion ? 0 : this.abbyUiT;
    if (!k) return;
    c.save(); c.fillStyle = 'rgba(16,10,24,0.98)'; c.fillRect(-200, -200, 1400, 1010);
    c.textAlign = 'center'; c.fillStyle = '#ff8ac8'; c.font = 'bold 29px sans-serif';
    const titles = { corevideo: 'CORE ARCHIVE · VIDEOTAPE', power: `GENERATOR BREAKER · ${k.power ? 5 : ui.hits}/5`, claw: 'THE CLAW MACHINE', memory: 'THE MEMORY LOCK' };
    c.fillText(titles[ui.kind], 500, 90);
    c.font = '16px sans-serif'; c.fillStyle = '#f3e6f2';
    if (ui.kind === 'corevideo') {
      panel(c, 240, 140, 520, 235, '#2a2238');
      const phase = Math.min(2, Math.floor(ui.elapsed / 4));
      const captions = [
        'CORE LOG · E.: I chained the big one to the main machine. It holds… for now.',
        'The generator breaker is unstable: lock the needle in the zone five times in a row.',
        'Only ONE plush opens the memory lock. A wrong one and the machine bites.',
      ];
      if (ui.elapsed > 0) {
        if (phase === 0) {
          // A tall blue shape behind chains
          c.fillStyle = '#2f4a8a'; c.fillRect(470, 190, 60, 120); c.beginPath(); c.ellipse(500, 180, 30, 30, 0, 0, TAU); c.fill();
          c.strokeStyle = '#a8adb8'; c.lineWidth = 4; c.setLineDash([7, 4]);
          c.beginPath(); c.moveTo(300, 200); c.lineTo(480, 240); c.moveTo(700, 200); c.lineTo(520, 240); c.stroke(); c.setLineDash([]);
        } else if (phase === 1) {
          c.fillStyle = '#16121f'; c.fillRect(300, 240, 400, 30);
          c.fillStyle = '#5ac46b'; c.fillRect(540, 240, 50, 30);
          c.fillStyle = '#ffffff'; c.fillRect(300 + mod(ui.elapsed * 160, 400), 232, 5, 46);
        } else {
          // The engineer holds up one plush in front of the claw machine.
          c.fillStyle = '#4a3070'; c.fillRect(390, 170, 220, 180);
          c.fillStyle = '#cfefff33'; c.fillRect(402, 182, 196, 120);
          for (let i = 1; i < 5; i++) plushBear(c, 400 + i * 40, 290, 0.7, CORE_PLUSH[i]);
          const lift = Math.min(1, (ui.elapsed - 8) / 2);
          c.strokeStyle = '#c8ccd6'; c.lineWidth = 3; c.beginPath(); c.moveTo(500, 182); c.lineTo(500, 262 - lift * 50); c.stroke();
          plushBear(c, 500, 290 - lift * 50, 0.8, CORE_PLUSH[0]);
        }
      }
      if (!this.reducedMotion && ui.playing) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(240, 140 + mod(ui.elapsed * 90, 235), 520, 6); }
      c.fillStyle = '#f3e6f2';
      c.fillText(ui.elapsed > 0 ? captions[phase] : 'Press play to watch the recording.', 500, 410);
      c.fillStyle = '#ff8ac8'; c.fillRect(240, 365, 520 * ui.elapsed / 12, 6);
      c.fillText(`${Math.floor(ui.elapsed)} / 12 s${k.watched ? ' · WATCHED' : ''}`, 500, 435);
      panel(c, 300, 450, 400, 44, '#4a3a58'); c.fillStyle = '#f3e6f2';
      c.fillText(ui.elapsed >= 12 ? 'REPLAY' : ui.playing ? 'PAUSE' : 'PLAY', 500, 479);
    } else if (ui.kind === 'power') {
      c.fillText(ui.message, 500, 140);
      const x0 = 180, w = 640, y = 250, zw = CORE_ZONES[Math.min(4, ui.hits)];
      panel(c, x0 - 10, y - 20, w + 20, 100, '#2a2238');
      c.fillStyle = '#16121f'; c.fillRect(x0, y, w, 60);
      if (!k.power) { c.fillStyle = ui.cool > 0 ? '#8f1f4a' : '#5ac46b'; c.fillRect(x0 + (ui.zone - zw / 2) * w, y, zw * w, 60); }
      else { c.fillStyle = '#5ac46b'; c.fillRect(x0, y, w, 60); }
      const nx = x0 + (k.power ? 0.5 : ui.pos) * w;
      c.fillStyle = ui.cool > 0 ? '#ff3a5a' : '#ffffff'; c.fillRect(nx - 3, y - 12, 6, 84);
      for (let i = 0; i < 5; i++) {
        c.fillStyle = i < (k.power ? 5 : ui.hits) ? '#7dff8a' : '#3a3046';
        c.beginPath(); c.arc(420 + i * 40, 380, 13, 0, TAU); c.fill();
      }
      c.fillStyle = '#f3e6f2';
      c.fillText(k.power ? 'Press E / tap to close' : 'E / Enter / ↑ / tap to lock the needle · a miss resets the breaker', 500, 440);
    } else if (ui.kind === 'claw') {
      c.fillText(ui.message, 500, 132);
      panel(c, 190, 150, 620, 330, '#4a3070');
      c.fillStyle = '#cfefff22'; c.fillRect(205, 165, 590, 250);
      c.fillStyle = '#2a1f44'; c.fillRect(205, 415, 590, 50);
      k.plushes.forEach((pl, i) => {
        const x = 260 + i * 120;
        if (!pl.gone && !(ui.drop > 0 && ui.target === i)) plushBear(c, x, 380, 1, pl);
        c.fillStyle = pl.gone ? '#6a5a80' : '#f3e6f2'; c.font = 'bold 14px sans-serif'; c.fillText(`${i + 1}`, x, 450);
      });
      // The claw: moves over the selected plush, goes down and lifts it
      const cx = 260 + (ui.drop > 0 ? ui.target : ui.sel) * 120;
      const k2 = ui.drop > 0 ? 1 - ui.drop / 1.1 : 0, down = k2 < 0.5 ? k2 * 2 : 2 - k2 * 2, cy = 190 + down * 150;
      c.strokeStyle = '#c8ccd6'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, 165); c.lineTo(cx, cy); c.stroke();
      if (ui.drop > 0 && k2 >= 0.5) plushBear(c, cx, cy + 40, 1, k.plushes[ui.target]);
      c.lineWidth = 5; c.beginPath(); c.moveTo(cx - 18, cy + 22); c.lineTo(cx - 8, cy); c.lineTo(cx + 8, cy); c.lineTo(cx + 18, cy + 22); c.stroke();
      if (!k.plush && ui.drop <= 0 && !this.reducedMotion) { c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(cx - 8, 155 + Math.sin(t * 6) * 3); c.lineTo(cx + 8, 155 + Math.sin(t * 6) * 3); c.lineTo(cx, 165 + Math.sin(t * 6) * 3); c.fill(); }
      c.fillStyle = '#f3e6f2'; c.font = '16px sans-serif';
      if (k.plush) { panel(c, 300, 450, 400, 44, '#4a3a58'); c.fillStyle = '#f3e6f2'; c.fillText('TAKE THE PLUSH AND CLOSE', 500, 479); }
      else c.fillText('← → move the claw · ↑ / Enter / E grab · or tap a plush', 500, 500);
      for (let i = 0; i < MAX_HEARTS; i++) heart(c, 870 + i * 26, 92, 9, i < this.abbyHearts ? '#ff7bc0' : '#4a3a5a');
    } else if (ui.kind === 'memory') {
      const m = k.memory;
      c.fillText(m.preview > 0 ? `Remember the cards! ${Math.ceil(m.preview)}…` : ui.message, 500, 122);
      m.cards.forEach((card, i) => {
        const x = 280 + (i % 4) * 112, y = 130 + Math.floor(i / 4) * 92, sel = ui.sel === i;
        const face = m.preview > 0 || card.up || card.done;
        if (sel) panel(c, x - 4, y - 4, 108, 86, '#ffd23f');
        panel(c, x, y, 100, 78, card.done ? '#2f4a3a' : face ? '#2a1f44' : '#6a3a7a');
        if (face) memoSymbol(c, card.s, x + 50, y + 39);
        else { c.fillStyle = '#ff8ac8'; c.font = 'bold 26px sans-serif'; c.fillText('?', x + 50, y + 49); }
      });
      c.font = '15px sans-serif'; c.fillStyle = '#f3e6f2';
      c.fillText(k.solved ? 'Press E / tap to close' : `Moves: ${m.moves}`, 500, 500);
    }
    c.fillStyle = '#f3e6f2'; c.font = '14px sans-serif';
    c.fillText('Close / return to the factory core · Escape or tap here', 500, 545);
    c.fillText(ui.kind === 'memory' ? '← → / ↓ choose a card · ↑ / Enter / E flip · or tap a card' : '↑ / Enter / E confirm · or tap', 500, 584);
    c.restore();
  };

  p.abbyStorageInit = function () {
    const objects = [
      { x: 2, r: 2, kind: 'box', name: 'BOX A' },
      { x: 8, r: 3, kind: 'box', name: 'BOX B' },
      { x: 3, r: 6, kind: 'box', name: 'BOX C' },
      { x: 7, r: 8, kind: 'box', name: 'BOX D' },
      { x: 2, r: 11, kind: 'box', name: 'BOX E' },
      { x: 8, r: 13, kind: 'box', name: 'BOX F' },
      { x: 1, r: 8, kind: 'cabinet', name: 'TOOL CABINET' },
      { x: 9, r: 6, kind: 'bench', name: 'WORKBENCH' },
      { x: 4, r: 13, kind: 'note', name: 'NOTE' },
    ];
    const hiding = objects.filter(o => o.kind !== 'note');
    hiding[Math.floor(Math.random() * hiding.length)].key = true;
    this.abbyStorage = { objects, key: false, unlocked: false };
  };

  p.abbyStorageInteract = function (object) {
    const room = this.abbyStorage;
    if (!room || this.abbyCards || this.abbyMenu || this.death || this.mode !== 'playing') return;
    const near = o => Math.abs(o.x - Math.round(this.x)) + Math.abs(o.r - this.row) <= 1;
    const atDoor = this.row >= STORY[0].gate - 1;
    const say = (text, sub, color = '#ffd23f') => { this.abbyPop = { text, sub, color, age: 0 }; this.sfx('pulse'); };
    if (object?.kind === 'door' || (!object && atDoor)) {
      if (!atDoor) return;
      if (!room.key) { say('DOOR LOCKED', 'Look for the key in the boxes, cabinet or workbench.'); return; }
      if (room.unlocked) return;
      room.unlocked = true;
      this.abbyLock = null; this.abbyStoryHand = true; this.flightCooldown = 0;
      this.abbyStoryState.idx = 1;
      say('STORAGE DOOR OPEN!', 'A Grab Hand hangs beside the door. You take it with you! Continue into the factory.', '#7dff8a');
      this.abbyGate = { age: 0 }; this.sfx('event');
      return;
    }
    object ||= room.objects.find(near);
    if (!object) { say('SEARCH THE STORAGE ROOM', 'Stand beside a box, the cabinet or workbench and press E.'); return; }
    if (!near(object)) { say('COME CLOSER', 'Stand beside the object to examine it.'); return; }
    if (object.open) { say(object.name, object.kind === 'note' ? 'The spare key is among the stored items.' : 'Already searched. There is nothing left here.'); return; }
    object.open = true;
    if (object.key) {
      room.key = true;
      say('KEY FOUND!', 'The storage door key! Walk to the door and press E.', '#7dff8a');
      this.sfx('gift');
    } else {
      const descriptions = { box: 'You open the box: old toy parts, but no key.', cabinet: 'The cabinet creaks open. Just rusty tools.', bench: 'You search the drawers. Screws and an old blueprint.', note: '“Lost the spare key? Check the boxes, cabinet and workbench.”' };
      say(object.name, descriptions[object.kind]);
    }
  };

  p.drawStorageRow = function (row) {
    const factory = this.abbyStoryState?.scene === 1;
    const scene = this.abbyStoryState.scene;
    const start = scene > 0 ? STORY[scene - 1].gate : 0, end = STORY[scene].gate;
    if (row < start || row >= end) return;
    const room = this.abbyRoom();
    const c = this.ctx;
    if (scene === 2 && row % 4 === 0) {
      for (const x of [-0.35, 10.35]) {
        this.cube(x, row, 0.45, 0.7, 52, '#617d7b', '#2c4145', '#40585b', 10);
        const a = this.project(x, row, 67); c.save(); c.fillStyle = '#dfbf64'; c.fillRect(a.x - 9, a.y - 3, 18, 5); c.restore();
      }
    }
    // Enclose the opening room; all interactive props have a clear label and open state.
    if (scene === 3 && row % 3 === 0) {
      // Factory core: pipes along the walls with blinking warning lights
      for (const x of [-0.35, 10.35]) {
        this.cube(x, row, 0.4, 0.9, 64, '#5a4a6a', '#2a2234', '#3c3148', 10);
        const a = this.project(x, row, 78), on = this.reducedMotion || mod(this.time * 1.5 + row * 0.3, 2) > 0.6;
        c.save(); c.fillStyle = on ? '#ff4a6a' : '#5a2030'; c.beginPath(); c.arc(a.x, a.y, 4, 0, TAU); c.fill(); c.restore();
      }
    }
    for (const x of [-0.8, 10.8]) this.cube(x, row, 0.16, 1, scene >= 2 ? 78 : 58, scene === 3 ? '#5c5068' : scene === 2 ? '#8b7959' : '#62616b', '#33333e', '#464550', 10);
    if (scene === 0 && row === 0) for (let x = 0; x <= 10; x++) this.cube(x, -0.7, 1, 0.16, 32, '#62616b', '#33333e', '#464550', 10);
    for (const o of room?.objects || []) {
      if (o.r !== row) continue;
      if (scene === 3 && o.kind !== 'box') { this.drawCoreObject(o, row); continue; }
      if (o.kind === 'cable') {
        const at = this.project(o.x, row, 32), left = this.project(o.x - 0.45, row, 16), right = this.project(o.x + 0.45, row, 16);
        c.save(); c.strokeStyle = o.color; c.lineWidth = 5; c.lineCap = 'round';
        c.beginPath(); c.moveTo(left.x, left.y); c.lineTo(at.x - (o.open ? 0 : 7), at.y); c.stroke();
        c.beginPath(); c.moveTo(at.x + (o.open ? 0 : 7), at.y); c.lineTo(right.x, right.y); c.stroke();
        c.textAlign = 'center'; c.font = 'bold 10px sans-serif'; c.fillStyle = o.open ? '#b4c3b8' : '#ffe2a3';
        c.fillText(`${o.open ? '✓ ' : ''}${o.name}`, at.x, at.y - 12); c.restore(); continue;
      }
      const box = o.kind === 'box', h = box ? 30 : o.kind === 'cabinet' ? 65 : 25;
      this.cube(o.x, row, 0.75, 0.7, h, o.open ? '#40342e' : box ? '#b58a56' : '#717a7b', '#554032', '#826344', 10);
      if (box) {
        this.cube(o.x + (o.open ? -0.48 : 0), row, o.open ? 0.3 : 0.12, 0.72, 3, '#e0b87b', '#9c713f', '#c9995c', h + 10);
        if (o.open) this.cube(o.x + 0.48, row, 0.3, 0.72, 3, '#b58a56', '#9c713f', '#c9995c', h + 10);
      }
      if (scene === 2) {
        const face = this.project(o.x, row, h + 14);
        c.save(); c.fillStyle = o.kind === 'tv' ? '#91b6aa' : '#1b2830';
        c.fillRect(face.x - 16, face.y - 7, 32, 15);
        if (o.kind === 'tape') { c.fillStyle = '#eee3cf'; c.fillRect(face.x - 12, face.y - 5, 24, 4); }
        c.restore();
      }
      const at = this.project(o.x, row, h + 25);
      c.save(); c.textAlign = 'center'; c.font = 'bold 10px sans-serif'; c.lineWidth = 4; c.strokeStyle = '#1b1526';
      const text = `${o.open ? '✓ ' : ''}${o.name}`;
      c.strokeText(text, at.x, at.y); c.fillStyle = o.open ? '#b4c3b8' : '#ffe2a3'; c.fillText(text, at.x, at.y); c.restore();
    }
  };

  // The mode menu: NORMALE MAP or STORY MODE.
  p.drawModeMenu = function () {
    if (this.abbyMenu.chapters) return this.drawChapterMenu();
    const ctx = this.ctx, mn = this.abbyMenu, t = this.reducedMotion ? 0 : this.abbyUiT, save = (mn.save ||= storyLoad());
    ctx.save(); ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,6,22,0.9)'; ctx.fillRect(-200, -200, 1400, 1010);
    // drifting toy blocks in the background
    for (let i = 0; i < 9; i++) {
      const x = mod(i * 137 + t * (8 + i * 2), 1100) - 50, y = 40 + mod(i * 211, 540);
      ctx.fillStyle = ['#3f6fd822', '#e2406b22', '#ffd23f22'][i % 3]; ctx.fillRect(x, y, 26, 26);
    }
    ctx.font = 'bold 38px sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#1b1526';
    ctx.strokeText('ABBY’S TOY FACTORY', 500, 78); ctx.fillStyle = '#ff7bc0'; ctx.fillText('ABBY’S TOY FACTORY', 500, 78);
    ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = '#d9cdee'; ctx.fillText('Choose how to play', 500, 110);
    const cards = [
      { title: 'NORMALE MAP', sub: 'ABBY’S ECHTE MAP · EINDELOOS', tint: '#9be3ff', edge: '#ff7bc0', bg: '#241a36',
        lines: ['• Ren zo ver als je kunt', '• Huggy Wuggy, Rollo, CatNap', '   en Mommy Long Legs', '• 3 skills: Grijphand, Piepspeeltje', '   en Flitslamp'],
        status: this.abbyHasTrophy ? 'Gouden trofee behaald!' : 'Haal 500 m voor de gouden trofee' },
      { title: 'STORY MODE', sub: 'CHOOSE A CHAPTER AND SCENE', tint: '#ff9ab0', edge: '#ff5a7a', bg: '#2a1424',
        lines: ['• Play all 5 scenes + the finale', '• Puzzles get harder as you go', '• 1 skill: the Grab Hand', '• Videotapes and cable puzzles', '• NEW: scene 4, the factory core'],
        status: save.wins ? `Chapter 1 complete (${save.wins}×)` : 'Not completed yet' },
    ];
    cards.forEach((cd, i) => {
      const x = i ? 510 : 190, w = 300, h = 340, sel = mn.sel === i, y = 140 + (sel ? Math.sin(t * 4) * 3 : 0);
      if (sel) panel(ctx, x - 5, y - 5, w + 10, h + 10, cd.edge);
      panel(ctx, x, y, w, h, sel ? cd.bg : '#1a1428');
      ctx.globalAlpha = sel ? 1 : 0.6;
      const cx = x + w / 2;
      if (i === 0) trophy(ctx, cx, y + 56, 64, sel ? 0.6 : 0);
      else {
        // envelope with a red wax seal
        ctx.fillStyle = '#f3e6c8'; ctx.fillRect(cx - 36, y + 30, 72, 48);
        ctx.strokeStyle = '#b8a07a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 36, y + 30); ctx.lineTo(cx, y + 58); ctx.lineTo(cx + 36, y + 30); ctx.stroke();
        ctx.fillStyle = '#c4243c'; ctx.beginPath(); ctx.arc(cx, y + 58, 8, 0, TAU); ctx.fill();
      }
      ctx.font = 'bold 25px sans-serif'; ctx.fillStyle = '#ffffff'; ctx.fillText(cd.title, cx, y + 118);
      ctx.font = 'bold 12px sans-serif'; ctx.fillStyle = cd.tint; ctx.fillText(cd.sub, cx, y + 140);
      ctx.textAlign = 'left'; ctx.font = 'bold 14px sans-serif'; ctx.fillStyle = '#eee3f6';
      cd.lines.forEach((line, k) => ctx.fillText(line, x + 22, y + 175 + k * 22));
      ctx.textAlign = 'center';
      if (i === 1 && save.cp) {
        const name = save.cp >= STORY.length ? 'the finale' : `scene ${save.cp + 1}`;
        panel(ctx, x + 18, y + 272, w - 36, 32, mn.restart ? '#4a2a3a' : '#2f4a3a');
        ctx.font = 'bold 13px sans-serif'; ctx.fillStyle = mn.restart ? '#ffd6ec' : '#7dff8a';
        ctx.fillText(mn.restart ? '↻ Restart at scene 1  (↓ toggle)' : `▶ Continue at ${name}  (↓ toggle)`, cx, y + 293);
      }
      ctx.font = 'bold 13px sans-serif'; ctx.fillStyle = sel ? '#ffd23f' : '#a898c0'; ctx.fillText(cd.status, cx, y + h - 16);
      ctx.globalAlpha = 1;
    });
    ctx.font = 'bold 14px sans-serif'; ctx.fillStyle = '#ffd6ec';
    ctx.fillText('← → choose  ·  ↑ / Enter / click to start  ·  1 = normal map, 2 = story mode', 500, 520);
    ctx.restore();
  };
}

// Original background score for Abby's factory (Web Audio, nothing to download).
//  · Speelgoedfabriek (0–200 m): an eerie, slightly detuned music box in A minor over a dark synth pad,
//    with a heartbeat that fades in and speeds up when the chaser gets close.
//  · Speelstation (from 200 m): a creepy carnival waltz in D minor (calliope melody, oom-pah-pah bass,
//    train-wheel clicks), with a trembling string layer when Rollo is near.
//  · Speelopvang (from 300 m): a slow, wobbly lullaby in E minor with hissing gas; from 400 m it speeds up a
//    little and gets a ticking bedtime clock, plus the heartbeat when CatNap is close.
export function startFactoryMusic(context) {
  const master = context.createGain();
  master.gain.value = 0.0001;
  master.gain.setTargetAtTime(0.075, context.currentTime, 0.6);
  const tone = context.createBiquadFilter();
  tone.type = 'lowpass'; tone.frequency.value = 5200;
  master.connect(tone); tone.connect(context.destination);
  MUSIC.ctx = context; MUSIC.out = master;
  const voices = new Set();
  const noise = context.createBuffer(1, context.sampleRate * 0.5, context.sampleRate);
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const hz = (pitch) => 440 * 2 ** ((pitch - 69) / 12);
  const track = (node) => { voices.add(node); node.onended = () => { voices.delete(node); node.disconnect(); }; };
  const note = (pitch, when, duration, volume, type, opts = {}) => {
    const o = context.createOscillator(), g = context.createGain();
    o.type = type; o.frequency.value = hz(pitch); if (opts.detune) o.detune.value = opts.detune;
    let out = g;
    if (opts.cutoff) { const f = context.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.cutoff; g.connect(f); out = f; }
    if (opts.vibrato) {
      const lfo = context.createOscillator(), lg = context.createGain();
      lfo.frequency.value = opts.vibrato; lg.gain.value = 6; lfo.connect(lg); lg.connect(o.detune);
      lfo.start(when); lfo.stop(when + duration + 0.05); track(lfo);
    }
    const attack = opts.attack || 0.006;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(volume, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    o.connect(g); out.connect(master); track(o);
    o.start(when); o.stop(when + duration + 0.05);
  };
  const hit = (when, duration, volume, freq, type = 'bandpass') => {
    const src = context.createBufferSource(), f = context.createBiquadFilter(), g = context.createGain();
    src.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = 2;
    g.gain.setValueAtTime(volume, when); g.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    src.connect(f); f.connect(g); g.connect(master); track(src);
    src.start(when); src.stop(when + duration + 0.02);
  };
  const kick = (when, volume) => {
    const o = context.createOscillator(), g = context.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(110, when); o.frequency.exponentialRampToValueAtTime(42, when + 0.16);
    g.gain.setValueAtTime(volume, when); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    o.connect(g); g.connect(master); track(o); o.start(when); o.stop(when + 0.25);
  };

  // --- Speelgoedfabriek
  const box = [81, 84, 88, 86, 84, 81, 83, 79, 81, 77, 76, null, 81, 84, 88, 89, 88, 84, 83, 86, 84, 80, 81, null];
  const chords1 = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]]; // Am F G E
  // --- Speelstation waltz (3 steps per bar)
  const waltz = [74, 77, 81, 80, 77, 74, 73, 76, 79, 77, 73, 69, 74, 77, 81, 82, 81, 77, 76, 73, 76, 74, null, null,
    81, 79, 77, 76, 77, 79, 77, 76, 74, 73, 74, 76, 77, 74, 70, 69, 73, 76, 74, null, 74, 62, null, null];
  const bass2 = [50, 50, 46, 46, 45, 45, 50, 45]; // Dm Dm Bb Bb A A Dm A
  const chord2 = { 50: [62, 65, 69], 46: [58, 62, 65], 45: [57, 61, 64] };
  // --- Speelopvang lullaby
  const lull = [76, 79, 83, 81, 79, 76, 78, 74, 76, null, 71, null, 76, 79, 83, 84, 83, 79, 78, 81, 79, 75, 76, null];
  const chords3 = [[52, 55, 59], [48, 52, 55], [45, 48, 52], [47, 51, 54]]; // Em C Am B

  let step = 0, next = context.currentTime + 0.05, zone = MUSIC.zone, beatAt = 0;
  const schedule = () => {
    if (MUSIC.zone !== zone) { zone = MUSIC.zone; step = 0; hit(next, 1.2, 0.5, 900, 'lowpass'); next += 0.4; }
    const danger = MUSIC.danger || 0;
    while (next < context.currentTime + 0.25) {
      if (zone === 1) {
        const len = 0.38, pitch = box[step % box.length];
        if (pitch !== null) {
          note(pitch + (Math.random() - 0.5) * 0.15, next, 1.0, 0.32, 'sine');
          note(pitch + 12, next, 0.4, 0.05, 'triangle');
        }
        if (step % 6 === 0) {
          const ch = chords1[Math.floor(step / 6) % 4];
          note(ch[0] - 12, next, 2.6, 0.42, 'sine');
          for (const n of ch) { note(n, next, 2.4, 0.05, 'sawtooth', { cutoff: 700, attack: 0.6, detune: -7 }); note(n, next, 2.4, 0.05, 'sawtooth', { cutoff: 700, attack: 0.6, detune: 7 }); }
        }
        if (step % 24 === 17 && Math.random() < 0.7) hit(next, 0.35, 0.18, 2400 + Math.random() * 1500); // distant metal clank
        if (danger > 0.12) {
          // Heartbeat: lub-dub, faster and louder the closer the chaser is
          const every = danger > 0.6 ? 2 : danger > 0.35 ? 3 : 4;
          if (step % every === 0) { kick(next, 0.35 + danger * 0.55); kick(next + 0.13, 0.22 + danger * 0.35); }
          if (danger > 0.5 && step % 2 === 1) note(45 + (step % 4 === 1 ? 0 : 1), next, 0.35, 0.12 * danger, 'sawtooth', { cutoff: 500 });
        }
        step++; next += len;
      } else if (zone >= 3) {
        const len = zone === 4 ? 0.36 : 0.44, pitch = lull[step % lull.length];
        if (pitch !== null) { note(pitch + (Math.random() - 0.5) * 0.25, next, 1.3, 0.24, 'sine', { vibrato: 3 }); note(pitch - 12, next, 0.6, 0.05, 'triangle'); }
        if (step % 6 === 0) {
          const ch = chords3[Math.floor(step / 6) % 4];
          note(ch[0] - 12, next, 2.8, 0.38, 'sine');
          for (const n of ch) { note(n, next, 2.6, 0.045, 'sawtooth', { cutoff: 600, attack: 0.8, detune: -9 }); note(n, next, 2.6, 0.045, 'sawtooth', { cutoff: 600, attack: 0.8, detune: 9 }); }
        }
        if (zone === 4) hit(next, 0.04, step % 2 ? 0.04 : 0.07, 3200, 'highpass'); // bedtime clock ticking
        if (step % 24 === 11 && Math.random() < 0.7) hit(next, 1.4, 0.12, 320, 'lowpass'); // hissing red gas
        if (danger > 0.12) {
          const every = danger > 0.6 ? 2 : danger > 0.35 ? 3 : 4;
          if (step % every === 0) { kick(next, 0.35 + danger * 0.55); kick(next + 0.13, 0.22 + danger * 0.35); }
        }
        step++; next += len;
      } else {
        const len = 0.27, beat = step % 3, bar = Math.floor(step / 3);
        const root = bass2[bar % bass2.length];
        if (beat === 0) note(root - 12, next, 0.5, 0.45, 'triangle');
        else for (const n of chord2[root]) note(n, next, 0.22, 0.06, 'square', { cutoff: 1800 });
        const pitch = waltz[step % waltz.length];
        if (pitch !== null) { note(pitch, next, 0.5, 0.13, 'square', { cutoff: 2600, vibrato: 6 }); note(pitch + 12, next, 0.3, 0.04, 'sine'); }
        hit(next, 0.05, beat === 0 ? 0.08 : 0.05, 6000, 'highpass'); // train-wheel clicks
        if (step % 48 === 30) { note(84, next, 1.2, 0.05, 'sine', { vibrato: 4 }); note(83, next + 0.3, 1.2, 0.05, 'sine', { vibrato: 4 }); } // whistle
        if (danger > 0.15) {
          if (beat === 0) kick(next, 0.3 + danger * 0.5);
          if (step % 2 === 0) note(86 + (step % 4 === 0 ? 0 : 1), next, 0.26, 0.05 * danger, 'sawtooth', { cutoff: 3000 });
        }
        step++; next += len;
      }
    }
    beatAt = next;
  };
  schedule();
  const timer = window.setInterval(schedule, 90);
  return () => {
    window.clearInterval(timer);
    if (MUSIC.ctx === context) { MUSIC.ctx = null; MUSIC.out = null; }
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(0, context.currentTime, 0.012);
    for (const voice of voices) { try { voice.stop(context.currentTime + 0.05); } catch {} }
    window.setTimeout(() => { master.disconnect(); tone.disconnect(); }, 80);
  };
}
