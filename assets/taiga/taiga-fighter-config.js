// Taiga · THE LAST NIGHT — configuration (every value you may want to tune lives here).
// World coordinates == pixels of the 480×270 logical canvas (y down). Units: px and seconds.
// The renderer draws that logical canvas at SS× resolution so Hisoka's detailed anime art stays sharp.
export const W = 480, H = 270;
export const SS = 3;                               // internal render scale (auto-lowered on slow devices)
export const STEP = 1 / 60;                       // fixed physics step (framerate independent)

export const PHYS = {
  gravity: 980, fallMax: 430, fastFall: 560,
  runSpeed: 118, walkSpeed: 62, accelGround: 1500, accelAir: 640, frictionGround: 1700, airDrag: 0.35,
  jumpV: 330, doubleJumpV: 300, maxJumps: 2, coyote: 0.08, jumpBuffer: 0.1,
  dropThrough: 0.22, landLag: 0.1,
  w: 14, h: 34,
};

export const COMBAT = {
  maxHP: 100, stocks: 2,
  // Damage is tracked as a percentage: 0% .. 200% (200% = KO). 1 point of move damage = 1%.
  maxDamage: 200,
  // knockback = (move.kb + damage * kbPerDamage) * mult(damage% BEFORE the hit)  (+ vertical component from move.ang)
  kbPerDamage: 7,
  strongAt: 160,                                  // from 160% damage onwards hits launch the victim far
  weakMult: [0.38, 0.62],                         // below 160%: small knockback, rising gently from 0% to 159%
  strongMult: [1.9, 2.8],                         // from 160% to 200%: strong knockback, rising to the max
  hitstunBase: 0.1, hitstunPerKb: 1 / 1500, hitstunMax: 0.55,
  comboDecay: 0.18, comboMinStun: 0.35, comboWindow: 1.6,   // hitstun gets shorter on consecutive hits -> never locked forever
  hitInvuln: 0.12,                                // short invulnerability after a hit (never 2x in the same frame)
  hitstopMs: 55,
  finisherThreshold: 0.25,                        // finisher only at <= 25% of the bar left (= 150% damage or more)
  finisherRange: 320,
  respawnTime: 1.4, respawnInvuln: 2.0,
  blast: { l: -70, r: 550, t: -120, b: 340 },
  koDamage: 200,                                  // 200% damage = KO
};

export const DIFFICULTY = [                       // per fight in the singleplayer ladder
  { react: 0.26, aggro: 0.55, speed: 0.95, dmg: 1.0 },
  { react: 0.2, aggro: 0.75, speed: 1.0, dmg: 1.0 },
  { react: 0.15, aggro: 0.9, speed: 1.05, dmg: 1.08 },
  { react: 0.11, aggro: 1.0, speed: 1.1, dmg: 1.15 },
];

export const ARENA = {
  name: 'THE LAST NIGHT',
  spawns: [{ x: 170, y: 150 }, { x: 310, y: 150 }],
  respawnPoint: { x: 240, y: 40 },
  // one-way platforms (walkable from above, jump-through from below); solid = cannot drop through with ↓
  platforms: [
    { id: 'main', x1: 92, x2: 388, y: 206, solid: true },
    { id: 'tl', x1: 22, x2: 118, y: 160 },
    { id: 'tr', x1: 362, x2: 458, y: 160 },
    { id: 'c', x1: 190, x2: 290, y: 138 },
    { id: 'tl2', x1: 54, x2: 116, y: 108 },
    { id: 'tr2', x1: 364, x2: 426, y: 108 },
  ],
};

// ---- Maps: ARENA wordt in-place aangepast (andere modules houden verwijzingen vast) ----
const NIGHT = { name: ARENA.name, spawns: ARENA.spawns, respawnPoint: ARENA.respawnPoint, platforms: ARENA.platforms.map((p) => ({ ...p })) };
export const MAPS = {
  night: NIGHT,
  keyboard: { name: 'CLACK CITY', depth: true, spawns: [{ x: 170, y: 130 }, { x: 310, y: 130 }], respawnPoint: { x: 240, y: 40 },
    platforms: [{ id: 'main', x1: 58, x2: 428, y: 167, solid: true }] },
};
export function applyMap(id) {
  const m = MAPS[id] || NIGHT, [main, ...rest] = m.platforms;
  ARENA.platforms.splice(1, ARENA.platforms.length, ...rest.map((p) => ({ ...p })));
  delete ARENA.platforms[0].solid; Object.assign(ARENA.platforms[0], main);
  Object.assign(ARENA, { id: MAPS[id] ? id : 'night', name: m.name, depth: !!m.depth, spawns: m.spawns, respawnPoint: m.respawnPoint });
}

// ---- Character catalogue (extendable: add an entry + a draw function in taiga-fighter-render.js) ----
export const CHARACTERS = {
  taiga: {
    id: 'taiga', name: 'TAIGA', title: 'The Night Walker', npc: false, order: 0,
    moves: ['ATTACK (J) — tap: 2 jabs, uppercut, low sweep, 2 punches, 2 kicks', 'TAIGA FILES (K) — write in the notebook and summon a car'],
    maxHP: 100, runMul: 1.0, jumpMul: 1.0, color: '#c4101e',
    kit: { atk: 'taigaPhysical', s1: 'deathNote', s2: 'apple', fin: 'deathNoteExecution' },
  },
  akuma: {
    id: 'akuma', name: 'AKUMA', title: 'Demonic Samurai', npc: true, order: 1,
    moves: [
      'SHADOW SLASH (Attack) — quick sword slash, 12% damage',
      'DEMON RUSH (Skill 1) — armored dash across the stage, 16% damage',
      "DEMON'S WRATH (Finisher) — when the enemy is at 150%+ damage",
    ],
    maxHP: 100, runMul: 1.04, jumpMul: 1.0, color: '#d3162b',
    kit: { atk: 'shadowSlash', s1: 'demonRush', s2: null, fin: 'demonsWrath' },
  },
  kage: {
    id: 'kage', name: 'KAGE', title: 'Mysterious Ninja', npc: true, order: 2,
    moves: [
      'SHADOW THROW (Attack) — throws a knife, 9% damage',
      'TELEPORT STRIKE (Skill 1) — a blue silhouette marks his landing spot; he strikes there after a short delay, 14% damage',
      'VOID EXECUTION (Finisher) — when the enemy is at 150%+ damage',
    ],
    maxHP: 100, runMul: 1.14, jumpMul: 1.06, color: '#3d8bff',
    kit: { atk: 'shadowThrow', s1: 'teleportStrike', s2: null, fin: 'voidExecution' },
  },
  hisoka: {
    id: 'hisoka', name: 'HISOKA', title: 'The Magician', npc: false, order: 3,
    moves: [
      'CARD FLICK (Attack) — throws a razor card; up close he slices with it instead',
      'BUNGEE GUM (Skill 1) — elastic gum yanks the enemy to you; off the stage it pulls you back to safety',
      'TEXTURE SURPRISE (Skill 2) — hides a sticky trap on the floor; whoever steps on it is stuck for 1.1 s',
      'ROYAL STRAIGHT FLUSH (Finisher) — when the enemy is at 150%+ damage',
    ],
    maxHP: 100, runMul: 1.02, jumpMul: 1.02, color: '#e0399c', w: 14, h: 40,
    kit: { atk: 'cardFlick', s1: 'bungeeGum', s2: 'textureSurprise', fin: 'royalFlush' },
  },
  kael: {
    id: 'kael', name: 'KAEL VIREST', title: 'The Crimson Hound', npc: false, order: 4,
    moves: [
      'ATTACK (J) — 4-hit combo, tap 4×: left, right, heavy punch, then sword slashes or three pistol shots',
      'GRAB & AERIAL SLAM (K) — spin up, flip and slam: 18% damage + 2.5 s stun (12 s cooldown)',
      'THE CRIMSON HOUND (O) — only when the enemy is at 150%+ damage, once per fight; takes one stock',
    ],
    maxHP: 100, runMul: 1.06, jumpMul: 1.02, color: '#3fbf72', w: 14, h: 40,
    kit: { atk: 'kael1', s1: 'kaelGrab', s2: null, fin: 'crimsonHound' },
  },
  ase: {
    id: 'ase', name: 'ASE', title: 'The Hoodie Hooper', npc: false, order: 5,
    moves: [
      'BASKETBALL (J) — ball out + a hoop appears. K dribble · jump = hold · W (in the air) shoot/dunk · ball can be stolen/blocked',
      'TACKLE (U) — shoulder charge, 2.8 s stun. U again: grab by the feet, swing (A/D aims), U to throw',
      'SPECIAL BALL (I) — random hoop, exactly 40% to score (miss = you take 20%). A score unlocks the finisher',
      'FATALITY (O) — only after a special-ball score; once per fight; ends the match',
    ],
    maxHP: 100, runMul: 1.04, jumpMul: 1.04, color: '#5aa9e6', w: 14, h: 40,
    kit: { atk: null, s1: null, s2: null, fin: 'fatality' },
  },
  lia: {
    id: 'lia', name: 'LIA', title: 'The Star Witch', npc: false, order: 6,
    moves: [
      'ATTACK (J) — tap 5×: punch, cross, hook, uppercut, then Star Elbow: a leaping elbow drop',
      'STARFALL ELBOW (O) — finisher, only when the enemy is at 150%+ damage',
    ],
    maxHP: 100, runMul: 1.05, jumpMul: 1.03, color: '#c4485a', w: 14, h: 42,
    kit: { atk: 'lia1', s1: null, s2: null, fin: 'liaElbow' },
  },
  chloe: {
    id: 'chloe', name: 'CHLOE', title: 'The Dark Queen', npc: false, order: 7,
    moves: ['ATTACK (J) — 3-hit combo, the 3rd is an uppercut', 'SKY SPEAR (K) — neck grab, fly up, spear throw (8 s cooldown)', 'ROCKFALL FATALITY (O) — enemy at 150%+ damage', 'BEACH — J: 7-hit water combo · U: tidal wave (10 s) · I: aqua prison (12 s) · O: ocean tsunami'],
    maxHP: 100, runMul: 1.05, jumpMul: 1.03, color: '#a45cff', w: 14, h: 42,
    kit: { atk: 'chl1', s1: null, s2: null, fin: 'chloeStones' },
  },
  bram: {
    id: 'bram', name: 'BRAM', title: 'The Lifeguard', npc: false, order: 7.5,
    moves: ['ATTACK (J) — 8-hit combo: jab, cross, elbow, knee, spin, sweep, axe kick, rocket uppercut', 'SURF RUSH (K) — surfboard charge that launches (4 s)', 'RESCUE RING (U) — throws a ring buoy and drags the enemy to you (8 s)', 'RIPTIDE SLAM (I) — dash, grab, waterspout leap and slam (8 s)', 'FINAL WHISTLE (O) — finisher with a surf wave, enemy at 150%+ damage'],
    beachMoves: ['ATTACK (J) — 6-hit beach combo: punch, rising uppercut, ring thrust, ring swing, low sweep, water slam', 'SURF TSUNAMI (K) — surfs a growing wave into the enemy (6 s)', 'SHARK FATALITY (O) — diving board and sharks, enemy at 150%+ damage'],
    maxHP: 100, runMul: 1.05, jumpMul: 1.03, color: '#1caab2', w: 14, h: 43,
    kit: { atk: 'br1', s1: null, s2: null, fin: 'bramWhistle' },
  },
  eggi: {
    id: 'eggi', name: 'EGGI', title: 'The Little Seraph', npc: false, order: 7.7,
    moves: ['ATTACK (J) — 7-hit combo: sleeve slap, double palm, hair whip, rising knee, wing bash, skirt spin kick, somersault heel', 'FEATHER DASH (K) — wing-powered charge that launches (4 s)', 'RIBBON BIND (U) — throws her bow and ties the enemy up (7 s)', 'WING SPIRAL (I) — rising anti-air (6 s)', 'SERAPH LULLABY (O) — giant finisher, enemy at 150%+ damage'],
    maxHP: 100, runMul: 1.03, jumpMul: 1.08, color: '#f0b6c8', w: 14, h: 43,
    kit: { atk: 'eg1', s1: null, s2: null, fin: 'eggiLullaby' },
  },
  venom: {
    id: 'venom', name: 'VENOM', title: 'The Dunk Queen', npc: false, order: 8,
    moves: [
      'THE DUNK COMBO (J) — 3 punches, an uppercut, then she dunks you through a hoop (unblockable)',
      'SHADOW SWEEP (K) — low spinning sweep kick: knocks the enemy onto the ground',
      'GROUND DUNK (H) — only right after a Shadow Sweep. Press H while the enemy is down. Too late = blockable (hold down)',
      'VENOM SKY DUNK (U) — grab, spin into the air and dive through a hoop. Short stun afterwards',
      'ULTIMATE DUNK (O) — when the enemy is at 150%+ damage. Giant cinematic finisher',
    ],
    maxHP: 100, runMul: 1.05, jumpMul: 1.03, color: '#e0263c', w: 14, h: 36,
    kit: { atk: null, s1: null, s2: null, fin: 'ultimateDunk' },
  },
  liya: {
    id: 'liya', name: 'LIYA', title: 'The Wall Climber', npc: false, order: 9,
    moves: [
      'PUNCH (J) — 4-punch combo, then a toy car comes out of her pocket. Y throws it (max 2 throws); pick it up again with Y',
      'FOLLOW-UP — after the 2nd car: uppercut. Hit in the window = SPECIAL COMBO (harpoon juggle). Miss = SWORD COMBO (3 slashes)',
      'HARPOON (H) — only when falling off the stage: hooks the nearest platform and pulls Liya back up',
      'TITAN (K) — 4-stage transformation (uninterruptible). J = 2 hits + 2-hand slam (stun). U = grab, lift and bite: +speed, +damage stack. K again = back',
      'FINISHER (O) — opponent at 150%+: a giant Titan rises, Liya harpoons it and cuts its neck. Ends the match',
    ],
    maxHP: 100, runMul: 1.05, jumpMul: 1.03, color: '#b34bff', w: 13, h: 38,
    kit: { atk: null, s1: null, s2: null, fin: 'titanExecution' },
  },
  sally: {
    id: 'sally', name: 'SALLY', title: 'The Night Driver', npc: false, order: 10,
    moves: ['ATTACK (J) — 8-hit combo: jab, cross, hook, uppercut, elbow, knee, front kick, spinning backfist', 'CAR SUMMON (K) — a car appears, she gets in: drive with A / D and run the enemy over (8 s)', 'GARGANTA (U) — grabs the enemy by the collar and throws them into a rift; they fall out somewhere else (10 s)', 'ALIEN ABDUCTION (O) — finisher, enemy at 150%+ damage'],
    maxHP: 100, runMul: 1.05, jumpMul: 1.04, color: '#1d8892', w: 14, h: 43,
    kit: { atk: 'sa1', s1: null, s2: null, fin: 'sallyAbduct' },
  },
  mischa: {
    id: 'mischa', name: 'MISCHA', title: 'The Hollow Dancer', npc: false, order: 16,
    moves: ['ATTACK (J) — combo, tap 7×: sword uppercut, jab, karate kick, cross, collar grab + 3 punches, sword uppercut, launching thrust', 'COLLAR GRAB (U, 8 s) · SNOW STEP dash (I, 6 s)', 'ICHI (K or click) — at 100%+ damage Ichi says "Click me": HOLLOW for 20 s, once per match', 'HOLLOW — J: 6 sword attacks · U: reaping grab · I: crescent wave (costs Hollow time)'],
    maxHP: 100, runMul: 1.06, jumpMul: 1.05, color: '#8fc8ff', w: 14, h: 44,
    kit: { atk: 'mj1', s1: null, s2: null, fin: null },
  },
  abi: {
    id: 'abi', name: 'ABI', title: 'The Street Striker', npc: false, order: 11, shopOnly: 'char-abi',
    moves: ['ATTACK (J) — 6-hit combo, tap 6×: jab, spinning elbow, rising knee, low sweep, roundhouse, axe kick', 'SHOP — unlock Abi under Skins for 1000 coins'],
    maxHP: 100, runMul: 1.06, jumpMul: 1.04, color: '#f8cc40', w: 14, h: 43,
    kit: { atk: 'ab1', s1: null, s2: null, fin: null },
  },
  vaa: {
    id: 'vaa', name: 'VAA', title: 'The Snow Phantom', npc: false, order: 14,
    moves: ['J ×5 — Frost Jab, Ribbon Chop, Sleigh Knee, North Star Upper, Comet Axe', 'RUN + J — Snowstep Palm · S + J — Tinsel Sweep · J (enemy far) — Frostpoint Lance', 'AIR: J, J — Snowflake Cross, Star Spin · AIR S + J — Comet Stomp'],
    maxHP: 100, runMul: 1.08, jumpMul: 1.05, color: '#5fe0b8', w: 14, h: 44,
    kit: { atk: 'v_jab', s1: null, s2: null, fin: null },
  },
  aya: {
    id: 'aya', name: 'AYA', title: 'The Moonlit Guardian', npc: false, order: 12, shopOnly: 'char-aya',
    moves: ['ATTACK (J) — 8-hit combo, tap 8×: palm jab, overhand strike, uppercut, low sweep (knockdown), head kick, face jab, side kick, axe kick', 'FATALITY (O) — finisher, enemy at 150%+ damage', 'SHOP — unlock under Skins for 1000 coins'],
    maxHP: 100, runMul: 1.05, jumpMul: 1.04, color: '#f0e2d4', w: 14, h: 43,
    kit: { atk: 'ay1', s1: null, s2: null, fin: 'ayaFatality' },
  },
  paula: {
    id: 'paula', name: 'PAULA', title: 'The Voice', npc: false, order: 13, shopOnly: 'char-paula',
    moves: ['ATTACK (J) — microphone swing with a green music wave', 'SHOP — unlock Paula under Skins for 1000 coins'],
    maxHP: 100, runMul: 1.02, jumpMul: 1.02, color: '#6dff3a', w: 14, h: 47,
    kit: { atk: 'pa1', s1: null, s2: null, fin: null },
  },
  emco: {
    id: 'emco', name: 'EMCO', title: 'The Quiet Cat', npc: false, order: 14, shopOnly: 'char-emco',
    moves: ['ATTACK (J) — 7-hit combo, tap 7 times', 'SHOP — unlock Emco under Skins for 1000 coins'],
    maxHP: 100, runMul: 1.02, jumpMul: 1.02, color: '#c9906f', w: 14, h: 46,
    kit: { atk: 'em1', s1: null, s2: null, fin: null },
  },
  lala: {
    id: 'lala', name: 'LALA', title: 'Winter Belle', npc: false, order: 15, shopOnly: 'char-lala',
    moves: ['ATTACK (J) — 10-hit combo, tap 10 times', 'SHOP — unlock Lala under Skins for 1000 coins'],
    maxHP: 100, runMul: 1.02, jumpMul: 1.02, color: '#ff4d6d', w: 14, h: 46,
    kit: { atk: 'la1', s1: null, s2: null, fin: null },
  },
};
export const ROSTER = Object.values(CHARACTERS).sort((a, b) => a.order - b.order).map((c) => c.id);
export const LADDER_DEFAULT = ['akuma', 'kage'];   // singleplayer: Akuma first, then Kage (other fighters follow)

// ---- Moves. hit = hitbox relative to the attacker's feet, in facing direction (x forward, y up is negative) ----
// ang = launch angle in degrees (0 = straight forward, 90 = straight up). dmg in % damage.
// fxp = impact "power" (0-3) used for extra hit sparks / shake on the moves that have it.
export const MOVES = {
  // Taiga – physical (Skill 3)
  punchLight: { anim: 'punch', t: [0.07, 0.09, 0.13], hit: { x: 6, y: -29, w: 20, h: 12 }, dmg: 8, kb: 110, ang: 22, sfx: 'punch', lunge: 46, slide: true, chainWindow: 0.45, fxp: 1 },
  punchHeavy: { anim: 'punch2', t: [0.13, 0.1, 0.2], hit: { x: 4, y: -30, w: 24, h: 14 }, dmg: 12, kb: 170, ang: 28, sfx: 'punchHeavy', lunge: 62, slide: true, chainWindow: 0.5, fxp: 2 },
  kick: { anim: 'kick', t: [0.1, 0.1, 0.17], hit: { x: 4, y: -20, w: 26, h: 14 }, dmg: 10, kb: 150, ang: 38, sfx: 'kick', lunge: 36, slide: true, fxp: 2 },
  comboFinish: { anim: 'kick2', t: [0.14, 0.12, 0.26], hit: { x: 2, y: -28, w: 30, h: 22 }, dmg: 20, kb: 260, ang: 42, sfx: 'kickHeavy', lunge: 78, slide: true, fxp: 3 },   // combo finisher: max 20%
  // Skills
  deathNote: { cd: 12, cast: 1.25, range: 240, dmg: 6, stun: 1.8, stunImmune: 2.6 },
  apple: { cd: 16, cast: 1.1, heal: 28 },
  // Akuma
  shadowSlash: { anim: 'slash', t: [0.08, 0.1, 0.16], hit: { x: 2, y: -34, w: 38, h: 30 }, dmg: 12, kb: 200, ang: 30, sfx: 'sword', lunge: 40, cd: 0.55 },
  demonRush: { anim: 'rush', t: [0.34, 0.26, 0.3], hit: { x: 0, y: -30, w: 30, h: 26 }, dmg: 16, kb: 290, ang: 24, sfx: 'rush', dash: 330, cd: 4.5 },
  // Kage
  shadowThrow: { anim: 'throw', t: [0.1, 0.02, 0.2], dmg: 9, kb: 170, ang: 20, sfx: 'throw', cd: 1.1, proj: { speed: 300, life: 1.1, w: 10, h: 6 } },
  // Teleport Strike: t[0] is the TELEGRAPH. The destination is locked at cast time and shown to everyone as a glowing
  // silhouette; Kage only appears there when the telegraph ends (0.8 s = plenty of time to dodge, or to hit Kage and cancel it).
  teleportStrike: { anim: 'tpstrike', t: [0.8, 0.12, 0.3], hit: { x: 0, y: -32, w: 30, h: 28 }, dmg: 14, kb: 280, ang: 26, sfx: 'teleport', cd: 6, range: 300, telegraph: true },
  // Hisoka
  cardFlick: { anim: 'flick', t: [0.09, 0.02, 0.2], dmg: 6, kb: 105, ang: 18, sfx: 'card', cd: 0.4, proj: { speed: 380, life: 0.9, w: 12, h: 7, kind: 'card' } },
  cardSlash: { anim: 'cardslash', t: [0.08, 0.1, 0.17], hit: { x: 2, y: -36, w: 42, h: 30 }, dmg: 9, kb: 150, ang: 32, sfx: 'slice', lunge: 48, slide: true, cd: 0.5, fxp: 1, closeRange: 40 },
  bungeeGum: { anim: 'gum', t: [0.2, 0.12, 0.3], cd: 7, range: 280, dmg: 5, speed: 640, pullSpeed: 520, recoverCd: 4 },
  textureSurprise: { cd: 11, cast: 0.55, life: 14, dmg: 5, stun: 1.1, stunImmune: 2.2, arm: 0.7 },
  // Kael — t = [startup, active, recovery]. `strikes` are separate hit windows inside one move (each hits once).
  kael1: { anim: 'k1', t: [0.07, 0.08, 0.14], sfx: 'punch', lunge: 40, slide: true, chainWindow: 0.45, next: 'kael2',
    strikes: [{ at: 0.07, dur: 0.07, hit: { x: 4, y: -31, w: 22, h: 14 }, dmg: 5, kb: 30, ang: 12, lift: 0, fxp: 1 }] },
  kael2: { anim: 'k2', t: [0.06, 0.08, 0.14], sfx: 'punch', lunge: 46, slide: true, chainWindow: 0.45, next: 'kael3',
    strikes: [{ at: 0.06, dur: 0.07, hit: { x: 4, y: -31, w: 24, h: 14 }, dmg: 5, kb: 34, ang: 14, lift: 0, fxp: 1 }] },
  kael3: { anim: 'k3', t: [0.14, 0.1, 0.2], sfx: 'punchHeavy', lunge: 66, slide: true, chainWindow: 0.55, next: 'kaelFinal',
    strikes: [{ at: 0.14, dur: 0.09, hit: { x: 4, y: -33, w: 28, h: 18 }, dmg: 9, kb: 170, ang: 24, fxp: 2, hitstop: 0.11 }] },
  kaelSword: { anim: 'kSword', t: [0.12, 0.36, 0.26], sfx: 'sword', lunge: 80, slide: true,
    strikes: [
      { at: 0.13, dur: 0.08, hit: { x: 0, y: -44, w: 48, h: 44 }, dmg: 7, kb: 40, ang: 20, lift: 0, fxp: 2, slash: 1 },
      { at: 0.33, dur: 0.09, hit: { x: 0, y: -46, w: 52, h: 46 }, dmg: 10, kb: 250, ang: 40, fxp: 3, slash: 2 },
    ] },
  kaelPistol: { anim: 'kPistol', t: [0.2, 0.46, 0.3], sfx: 'kReload', shots: [0.22, 0.38, 0.54],
    bullet: { speed: 620, life: 0.55, w: 8, h: 5, dmg: 5, kb: [30, 30, 210], ang: [6, 6, 24] } },
  // Grab & Aerial Slam. range/height = how close the enemy must be; the rest are the durations of the phases.
  kaelGrab: { cd: 12, reach: 0.14, window: 0.1, whiff: 0.34, rise: 0.8, flip: 0.18, dive: 0.34, recover: 0.42, range: 30, vrange: 16, height: 86, dmg: 18, stun: 2.5, stunImmune: 2.0 },
};
export const KAEL_WEAPONS = ['sword', 'pistol'];   // 4th combo hit, chosen on the selection screen (never both)
export const KAEL_DEFAULT_WEAPON = 'sword';

export const FINISHERS = {
  ayaFatality: { name: 'FATALITY', length: 15.0 },
  ultimateDunk: { name: "VENOM'S ULTIMATE DUNK", length: 20.0 },
  titanExecution: { name: 'TITAN EXECUTION', length: 11.2 },
  bramWhistle: { name: 'FINAL WHISTLE', length: 9.4 },
  eggiLullaby: { name: 'SERAPH LULLABY', length: 10.0 },
  sallyAbduct: { name: 'ALIEN ABDUCTION', length: 17.0 },
  bramSharks: { name: 'SHARK FATALITY', length: 16.6 },
  chloeOcean: { name: 'OCEAN FATALITY', length: 9.4 },
  chloeStones: { name: 'ROCKFALL FATALITY', length: 10.5 },
  sakura: { name: 'SAKURA FATALITY', length: 8 },
  liaElbow: { name: 'STARFALL FATALITY', length: 9 },
  deathNoteExecution: { name: 'DEATH NOTE EXECUTION', length: 10.6 },
  demonsWrath: { name: "DEMON'S WRATH", length: 4.6 },
  voidExecution: { name: 'VOID EXECUTION', length: 5.2 },
  royalFlush: { name: 'ROYAL STRAIGHT FLUSH', length: 9.2 },
  crimsonHound: { name: 'THE CRIMSON HOUND', length: 8.4 },
  fatality: { name: 'FATALITY', length: 13.6 },
  ultimateDunk: { name: "VENOM'S ULTIMATE DUNK", length: 20.0 },
};
// Kael's pre-fight fly-in (seconds).
export const ENTRANCE = { length: 6.4, arrive: 0.5, cross: 2.7, turn: 3.0, descend: 4.2, place: 4.7, release: 5.1, spread: 5.45, safeDist: 80, skipDelay: 0.35 };

export const TIPS = [
  'Death Note: 6% damage and a 1.8 s stun. The stun never stacks.',
  'An apple heals 28% damage, but you are vulnerable while eating.',
  'Damage goes up to 200%. Below 160% hits only push a little. From 160% every hit sends you flying: stay on the platform!',
  'Finisher: only when the enemy is at 150%+ damage, once per fight.',
  'Double jump often saves you from the edge. Press down to drop through a platform.',
  'Akuma charges, Kage keeps his distance. Read their patterns.',
  "Kage's Teleport Strike is telegraphed: watch for the blue silhouette and step away, or hit Kage to cancel it.",
  "Hisoka's Bungee Gum pulls you in; off the stage it pulls Hisoka back to safety. Cards on the floor are traps: jump over them.",
  'Hisoka throws cards from range, but slices instead when you stand close.',
];

// ---- Controls (keys via KeyboardEvent.code) ----
export const KEYMAPS = [
  { // player 1
    left: ['KeyA'], right: ['KeyD'], up: ['KeyW', 'Space'], down: ['KeyS'],
    atk: ['KeyJ'], kick: ['KeyK'], sk1: ['KeyU'], sk2: ['KeyI'], fin: ['KeyO'], h: ['KeyH'], harp: ['KeyH'], car: ['KeyY'],
  },
  { // player 2
    left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
    atk: ['Period'], kick: ['Comma'], sk1: ['Semicolon'], sk2: ['Quote'], fin: ['Slash'], h: ['Quote'], harp: ['BracketLeft'], car: ['BracketRight'],
  },
];
// In singleplayer, player 1 may use both sets (arrows + WASD).
export const KEYMAP_SOLO_EXTRA = { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
  atk: ['KeyZ', 'Period'], kick: ['KeyX', 'Comma'], sk1: ['KeyC', 'Semicolon'], sk2: ['KeyV', 'Quote'], fin: ['KeyF', 'Slash'], h: ['KeyH', 'Quote'], harp: ['KeyB', 'BracketLeft'], car: ['KeyN', 'BracketRight'] };

export const STORE_KEY = 'cw-taiga-fighter-v1';

// Ase: basketball / tackle / special / finisher tuning (seconds, px, damage %).
export const ASE = {
  pull: 0.55, pullCd: 2.5, abilityLife: 26, retrieve: 0.7, dribbleSpeed: 0.82,
  shotLong: 150, longBonus: 30, shotDmg: 8, dunkDmg: 14, dunkRange: 52, dunkTime: 0.34, blockSelf: 20, blockPad: 5,
  pMax: 0.9, pMin: 0.12, pFar: 280,
  stealRange: 26,
  tackleRange: 150, tackleSpeed: 330, tackleDmg: 8, tackleStun: 2.8, tackleCd: 1.2, tackleWhiff: 0.5, followWindow: 2.4,
  swingMax: 1.7, swingMin: 0.55, throwSpeed: 430, throwDmg: 10,
  specialChance: 0.4, specialMiss: 20, specialWind: 0.95, specialCd: 6,
  rimUp: 74, hoopW: 12,
};

// Venom: all tuning (seconds, px, damage %). Every duration that matters for gameplay is configurable here.
export const VENOM = {
  finisherDamage: 150,                       // O needs at least this much damage on the enemy (150 = unlocked at exactly 150%)
  // J: Dunk Combo (stage = [startup, active, recovery], dmg in %)
  jStages: [
    { t: [0.07, 0.07, 0.1], dmg: 4, hit: { x: 4, y: -29, w: 22, h: 12 }, reach: 22, anim: 'vJ1' },
    { t: [0.07, 0.07, 0.1], dmg: 4, hit: { x: 4, y: -28, w: 24, h: 12 }, reach: 24, anim: 'vJ2' },
    { t: [0.1, 0.08, 0.12], dmg: 5, hit: { x: 4, y: -27, w: 26, h: 14 }, reach: 28, anim: 'vJ3' },
    { t: [0.12, 0.1, 0.06], dmg: 6, hit: { x: 2, y: -34, w: 24, h: 30 }, reach: 28, anim: 'vUpper' },
  ],
  jDunkDmg: 14, jCd: 1.2, jMiss: 0.28, jRise: 0.42, jPull: 0.34, jSlam: 0.26, jAfter: 0.95, jLift: 70,
  // K: Shadow Sweep
  sweep: { t: [0.1, 0.16, 0.22], dmg: 8, hit: { x: 0, y: -13, w: 38, h: 13 }, cd: 1.1, travel: 44 },
  knockdown: 1.7,                            // how long the enemy stays on the ground after a Sweep (the follow-up window lives inside this)
  gdWindow: 1.35,                            // H can be used for this long after the sweep hit; later = expired
  gdLate: 0.95,                              // from this moment on the enemy is waking up: Ground Dunk can be BLOCKED (hold down)
  // H: Ground Dunk
  gd: { dmg: 20, blockedDmg: 3, ball: 0.3, jump: 0.34, slam: 0.28, after: 0.55, stun: 0.8, rim: 50, cd: 0.5 },
  // U: Sky Dunk
  sky: { cd: 10, reach: 0.12, window: 0.1, whiff: 0.34, range: 34, vrange: 18, grab: 0.3, rise: 0.95, rimGap: 0.28, dive: 0.42, dmg: 22, stun: 1.1, hoopLife: 3.2, riseH: 105, whiffCd: 2.5 },
  // balls
  ballLife: 1.4,
};
// Hoop spots on the map for the Sky Dunk (pole base on a platform; rim = 22 px beside the pole, 74 above the platform).
export const VENOM_HOOPS = [
  { plat: 'tl', x: 46, side: 1 }, { plat: 'tr', x: 434, side: -1 }, { plat: 'main', x: 112, side: 1 }, { plat: 'main', x: 368, side: -1 },
  { plat: 'c', x: 200, side: 1 }, { plat: 'c', x: 280, side: -1 },
];
// O finisher layout (giant scene)
export const ULT = { scale: 3, floorY: 206, venomX: 235, oppX: 140, hoopBoard: 452, rimX: 404, rimY: 84, hoopScale: 3 };

// Liya: variants, combat tuning (seconds, px, damage %), Titan form and entrance.
export const LIYA_VARIANTS = [
  { id: 'v1', name: 'KLEURVARIANT 1', main: '#d9a27c', dark: '#7a4e37', black: '#14131a' },
  { id: 'v2', name: 'KLEURVARIANT 2', main: '#4f74e8', dark: '#1f2f7a', black: '#14131a' },
];
export const LIYA = {
  punch: [ { dmg: 4, kb: 55, ang: 20, t: [0.06, 0.06, 0.09], lunge: 40, reach: 22 }, { dmg: 4, kb: 60, ang: 22, t: [0.06, 0.06, 0.09], lunge: 44, reach: 23 },
           { dmg: 5, kb: 75, ang: 50, t: [0.07, 0.07, 0.11], lunge: 48, reach: 24 }, { dmg: 7, kb: 165, ang: 34, t: [0.1, 0.09, 0.18], lunge: 60, reach: 28 } ],
  comboReset: 0.9, pocketT: 0.5, carWindow: 5.0, carMax: 2,
  car: { dmg: 8, bonus: 0.10, speed: 210, grow: 0.5, scale: 5, hp: 3, w: 7, h: 4, life: 22, pickup: 30 },
  upper: { wind: 0.12, act: 0.08, rec: 0.3, dmg: 6, kb: 120, ang: 80, stun: 0.8, reach: 24 }, followWindow: 1.1,
  sword: { draw: 0.28, slash: [{ dmg: 6, kb: 90, ang: 20, reach: 30 }, { dmg: 6, kb: 100, ang: 28, reach: 30 }, { dmg: 9, kb: 190, ang: 38, reach: 34 }], slashT: [0.09, 0.07, 0.14], put: 0.26 },
  harp: { cd: 2.6, range: 270, shoot: 0.12, draw: 0.16, speed: 400, maxT: 1.8 },
  special: { p1: 3, p2: 3, up: 5, throw: 5, up2: 6, hook: 12, land: 8 },
  titan: { scale: 4, slow: 0.95, xf: [1.0, 1.0, 1.3, 1.1], rev: [0.9, 0.9, 0.9, 0.9], speedBonus: 1.05, dmgStep: 0.04, vulnStep: 0.20,
           jab: [{ dmg: 9, kb: 170, ang: 30, reach: 64 }, { dmg: 10, kb: 200, ang: 30, reach: 66 }], slam: { dmg: 14, reach: 70, stun: 2.6 }, bite: { dmg: 16, reach: 60, lift: 0.6, chew: 0.7 }, cd: 0.45 },
  entrance: { grow: 2.4, bloom: 3.4, rise: 3.0, sit: 4.2, petals: 5.3, vanish: 5.6, stand: 6.0, length: 6.6 },
};

