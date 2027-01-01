// Taiga · kerstshop — catalogus, munten en opslag. Geen DOM, dus in Node te testen.
// Alles is cosmetisch of muntgerelateerd: behalve wapens (kind 'weapon'): die vervangen J.
export const SHOP_KEY = 'cw-taiga-shop-v1';
export const START_COINS = 1000;
export const RARITY = {
  common: { label: 'COMMON', color: '#e8e8f0' }, rare: { label: 'RARE', color: '#6dff7a' },
  epic: { label: 'EPIC', color: '#d69bff' }, legendary: { label: 'LEGENDARY', color: '#ffd24a' },
};
const PRICE = { common: 300, rare: 500, epic: 900, legendary: 1500 };
export const TINTS = {
  frost: ['rgba(120,220,255,.55)', 'rgba(40,90,255,.45)'], gold: ['rgba(255,226,90,.66)', 'rgba(214,130,0,.55)'],
  candy: ['rgba(255,60,90,.58)', 'rgba(255,255,255,.45)'], holly: ['rgba(40,210,100,.55)', 'rgba(150,0,30,.45)'],
  midnight: ['rgba(40,10,90,.68)', 'rgba(0,0,20,.6)'], aurora: ['rgba(60,255,190,.55)', 'rgba(190,80,255,.55)'],
};
const skin = (fighter, tint, name, rarity, desc) => ({ id: `skin-${fighter}-${tint}`, cat: 'skins', kind: 'skin', fighter, tint, name, rarity, price: PRICE[rarity], desc });
const cos = (kind, key, name, rarity, desc) => ({ id: `${kind}-${key}`, cat: 'cosmetics', kind, key, name, rarity, price: PRICE[rarity], desc });
const vfx = (kind, key, name, price, desc) => ({ id: `${kind}-${key}`, cat: 'cosmetics', kind, key, name, rarity: price >= 400 ? 'epic' : 'rare', price, desc, noDeal: true, noGift: true });
const up = (key, name, rarity, price, desc, needs) => ({ id: `up-${key}`, cat: 'upgrades', kind: 'upgrade', key, name, rarity, price, desc, needs });
const gift = (key, name, rarity, price, desc) => ({ id: `gift-${key}`, cat: 'gifts', kind: 'gift', key, name, rarity, price, desc });

export const ITEMS = [
  { id: 'char-abi', cat: 'skins', kind: 'fighter', fighter: 'abi', name: 'Abi', rarity: 'epic', price: 1000, desc: 'New fighter with a 6-hit J combo. Only in the shop.', noDeal: true, noGift: true },
  { id: 'char-aya', cat: 'skins', kind: 'fighter', fighter: 'aya', name: 'Aya', rarity: 'epic', price: 1000, desc: 'New fighter: 6-hit J combo and Fatality finisher. Only in the shop.', noDeal: true, noGift: true },
  { id: 'skin-aya-eid', cat: 'skins', kind: 'skin', fighter: 'aya', tint: 'eid', art: 'eid-aya', name: 'Eid Aya', rarity: 'rare', price: 400, needs: 'char-aya', desc: 'Eid dress skin for Aya (needs Aya).', noDeal: true, noGift: true },
  { id: 'char-emco', cat: 'skins', kind: 'fighter', fighter: 'emco', name: 'Emco', rarity: 'epic', price: 1000, desc: 'New fighter with a 7-hit J combo. Only in the shop.', noDeal: true, noGift: true },
  { id: 'char-lala', cat: 'skins', kind: 'fighter', fighter: 'lala', name: 'Lala', rarity: 'epic', price: 1000, desc: 'New fighter with a 10-hit J combo. Only in the shop.', noDeal: true, noGift: true },
  { id: 'pet-pando', cat: 'cosmetics', kind: 'pet', key: 'pando', name: 'Pando', rarity: 'epic', price: 1000, desc: 'Pet that stays on your left and follows you in fights.', noDeal: true, noGift: true },
  { id: 'char-paula', cat: 'skins', kind: 'fighter', fighter: 'paula', name: 'Paula', rarity: 'epic', price: 1000, desc: 'New fighter: microphone attack on J and a music aura. Only in the shop.', noDeal: true, noGift: true },
  { id: 'pet-ichi', cat: 'skins', kind: 'pet', key: 'ichi', name: 'Ichi', rarity: 'rare', price: 500, desc: 'Pet that follows you in fights.', noDeal: true, noGift: true },
  { id: 'pet-kony', cat: 'skins', kind: 'pet', key: 'kony', name: 'Kony', rarity: 'rare', price: 500, desc: 'Pet that follows you in fights.', noDeal: true, noGift: true },
  skin('akuma', 'gold', 'Golden Akuma', 'legendary', 'A samurai wrapped in festive gold.'),
  skin('kage', 'aurora', 'Aurora Kage', 'epic', 'Northern lights on a silent ninja.'),
  skin('hisoka', 'candy', 'Candy Hisoka', 'epic', 'Candy cane magic.'),
  skin('kael', 'midnight', 'Midnight Kael', 'rare', 'Darker than the longest night.'),
  skin('ase', 'holly', 'Holly Ase', 'common', 'Holiday colours for the court.'),
  skin('lia', 'frost', 'Snow Witch Lia', 'epic', 'Star magic, frozen.'),
  skin('chloe', 'gold', 'Golden Chloe', 'legendary', 'Royal gold for the queen.'),
  skin('bram', 'holly', 'Holly Bram', 'common', 'A lifeguard in winter colours.'),
  skin('eggi', 'candy', 'Candy Eggi', 'rare', 'A sweet little seraph.'),
  skin('venom', 'aurora', 'Aurora Venom', 'rare', 'Dunk under the northern lights.'),
  skin('liya', 'gold', 'Golden Liya', 'epic', 'Climb in style.'),
  { ...skin('mischa', 'xmas', 'Christmas Mischa', 'epic', 'Santa hat, red winter dress and jingle boots.'), price: 1200, art: 'xmas-mischa', noDeal: true },
  { ...skin('sally', 'xmas', 'Christmas Sally', 'epic', 'Santa hat, snowflake sweater and jingle bell.'), price: 1200, art: 'xmas-sally', noDeal: true },
  { ...skin('lia', 'xmas', 'Lia Green', 'epic', 'The Christmas witch, with Lia Green moves.'), price: 1000, art: 'xmas-lia', noDeal: true },
  gift('small', 'Small Present', 'common', 250, 'Coins inside: 100 (30%), 200 (40%), 300 (20%), 600 (10%).'),
  gift('mystery', 'Mystery Box', 'rare', 600, '70% a new common or rare item, 30% 300 coins. Nothing new left: 500 coins.'),
  gift('sack', 'Golden Sack', 'legendary', 1400, '70% a new epic or legendary item, 30% 800 coins. Nothing new left: 1200 coins.'),
  { id: 'weapon-scythe', cat: 'cosmetics', kind: 'weapon', key: 'scythe', name: "Taiga's scythe", rarity: 'epic', price: 300, desc: 'Weapon for every fighter: replaces J with 5 scythe attacks.', noDeal: true, noGift: true },
  vfx('jfx', 'fire', 'Fire Jab VFX', 200, 'Replaces your J effect. Blast only on a hit.'),
  vfx('kfx', 'gogo', 'Gold Strike VFX', 300, 'Replaces your K effect. Impact only on a hit.'),
  vfx('jfx', 'menace', 'Menace Rush VFX', 200, 'Purple rush with rumbling letters on J. The burst only shows when you really hit.'),
  vfx('load', 'menace', 'Midnight Menace', 500, 'Loading screen: purple night and golden moon. Shown before every fight.'),
  vfx('load', 'blossom', 'Blossom Moon', 500, 'Loading screen: moonlit snow castle and blossom. Shown before every fight.'),
  vfx('aura', 'gogo', 'Menacing Aura', 400, 'Animated aura while you stand still.'),
  { id: 'load-deathnote', cat: 'cosmetics', kind: 'loadscreen', key: 'deathnote', name: 'Death Note Loading', rarity: 'epic', price: 700, desc: 'Loading screen before your match.', noDeal: true, noGift: true },
  up('magnet1', 'Coin Magnet', 'rare', 500, '+25% coins from every fight.'),
  up('magnet2', 'Super Magnet', 'epic', 900, '+50% coins from every fight (replaces +25%).', 'up-magnet1'),
  up('calendar', 'Advent Calendar', 'rare', 500, 'Daily gift gives +150 extra coins.'),
  up('hunter', 'Deal Hunter', 'epic', 900, 'One extra daily deal every day.'),
  cos('trail', 'snow', 'Snow Trail', 'common', 'Snowflakes follow your steps.'),
  cos('trail', 'star', 'Star Trail', 'rare', 'Leave a path of golden stars.'),
  cos('trail', 'candy', 'Candy Trail', 'rare', 'Red and white sweetness behind you.'),
  cos('spark', 'snow', 'Snow Burst', 'common', 'Your hits burst into snow.'),
  cos('spark', 'candy', 'Candy Sparks', 'rare', 'Your hits throw candy sparks.'),
  cos('spark', 'star', 'Star Impact', 'epic', 'Your hits explode into stars.'),
  cos('aura', 'snowfall', 'Snowfall Aura', 'rare', 'A personal snow cloud.'),
  cos('aura', 'lights', 'Fairy Lights', 'legendary', 'Christmas lights circle around you.'),
];
export const byId = (id) => ITEMS.find((i) => i.id === id) || null;
export const DAILY_GIFT = 200;
const GIFT_ODDS = { small: [[0.3, 100], [0.7, 200], [0.9, 300], [1, 600]] };

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const msToMidnight = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d;
function hashRng(str) {
  let a = 2166136261; for (const ch of str) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Zelfde datum = zelfde aanbiedingen. De hoogste korting staat eerst. */
export function dailyDeals(key, count = 4) {
  const rng = hashRng('deals:' + key), pool = ITEMS.filter((i) => i.kind !== 'gift' && !i.needs && !i.noDeal), out = [];
  const off = [50, 40, 30, 20, 15];
  while (out.length < Math.min(count, pool.length)) {
    const it = pool.splice(Math.floor(rng() * pool.length), 1)[0], d = off[out.length];
    out.push({ item: it, off: d, price: Math.round(it.price * (100 - d) / 100) });
  }
  return out;
}

export class ShopStore {
  constructor(storage, now = () => new Date(), rng = Math.random) {
    this.storage = storage; this.now = now; this.rng = rng; this.data = this.load();
  }
  load() {
    const base = { coins: START_COINS, owned: [], equip: {}, claimed: '', fx: true };
    try {
      const s = JSON.parse(this.storage.getItem(SHOP_KEY) || 'null'); if (!s) return base;
      if (Number.isFinite(s.coins) && s.coins >= 0) base.coins = Math.floor(s.coins);
      const moved = (id) => (id === 'skin-sally-midnight' ? 'skin-sally-xmas' : id === 'char-eidaya' ? 'skin-aya-eid' : id);   // oude skin wordt de kerstskin
      if (Array.isArray(s.owned)) base.owned = s.owned.map(moved).filter((id) => byId(id));
      if (s.equip && typeof s.equip === 'object') for (const [k, old] of Object.entries(s.equip)) for (const id of [moved(old)]) if (base.owned.includes(id)) base.equip[k] = id;
      if (typeof s.claimed === 'string') base.claimed = s.claimed;
      if (s.fx === false) base.fx = false;
    } catch (e) { }
    return base;
  }
  save() { try { this.storage.setItem(SHOP_KEY, JSON.stringify(this.data)); } catch (e) { } }
  owns(id) { return this.data.owned.includes(id); }
  get coins() { return this.data.coins; }
  deals() { return dailyDeals(dayKey(this.now()), this.owns('up-hunter') ? 5 : 4); }
  priceOf(item) { const d = this.deals().find((x) => x.item.id === item.id); return d ? d.price : item.price; }
  slot(item) { return item.kind === 'skin' ? 'skin:' + item.fighter : item.kind; }
  isEquipped(item) { return this.data.equip[this.slot(item)] === item.id; }
  canEquip(item) { return item.kind !== 'fighter' && item.kind !== 'gift' && item.kind !== 'upgrade'; }
  /** Kies welke skin een vechter draagt; null = standaard. */
  wear(fighter, id) {
    const it = id && byId(id);
    if (it && it.fighter === fighter && this.owns(id)) this.data.equip['skin:' + fighter] = id; else delete this.data.equip['skin:' + fighter];
    this.save();
  }
  toggleEquip(id) {
    const it = byId(id); if (!it || !this.owns(id) || !this.canEquip(it)) return false;
    if (this.isEquipped(it)) delete this.data.equip[this.slot(it)]; else this.data.equip[this.slot(it)] = id;
    this.save(); return true;
  }
  /** @returns {{ok:boolean, reason?:string, price?:number, reward?:object}} */
  buy(id) {
    const it = byId(id); if (!it) return { ok: false, reason: 'unknown' };
    if (it.kind !== 'gift' && this.owns(id)) return { ok: false, reason: 'owned' };
    if (it.needs && !this.owns(it.needs)) return { ok: false, reason: 'needs', needs: byId(it.needs).name };
    const price = this.priceOf(it);
    if (this.data.coins < price) return { ok: false, reason: 'poor', price };
    this.data.coins -= price;
    let reward = null;
    if (it.kind === 'gift') reward = this.open(it.key);
    else { this.data.owned.push(id); if (this.canEquip(it)) this.data.equip[this.slot(it)] = id; }
    this.save(); return { ok: true, price, reward };
  }
  open(key) {
    const roll = this.rng(), coins = (n) => { this.data.coins += n; return { coins: n }; };
    if (key === 'small') return coins(GIFT_ODDS.small.find(([p]) => roll < p)[1]);
    const tiers = key === 'sack' ? ['epic', 'legendary'] : ['common', 'rare'];
    const pool = ITEMS.filter((i) => i.kind !== 'gift' && !i.needs && !i.noGift && tiers.includes(i.rarity) && !this.owns(i.id));
    if (!pool.length) return coins(key === 'sack' ? 1200 : 500);
    if (roll >= 0.7) return coins(key === 'sack' ? 800 : 300);
    const it = pool[Math.floor(this.rng() * pool.length)]; this.data.owned.push(it.id); return { item: it };
  }
  dailyReady() { return this.data.claimed < dayKey(this.now()); }
  claimDaily() {
    if (!this.dailyReady()) return 0;
    const n = DAILY_GIFT + (this.owns('up-calendar') ? 150 : 0);
    this.data.claimed = dayKey(this.now()); this.data.coins += n; this.save(); return n;
  }
  /** Munten na een gevecht. */
  reward(won) {
    const mult = this.owns('up-magnet2') ? 1.5 : this.owns('up-magnet1') ? 1.25 : 1;
    const n = Math.round((won ? 150 : 40) * mult); this.data.coins += n; this.save(); return n;
  }
  /** Het gekozen loading screen (of null). Alleen van de eigen speler; gaat niet mee online. */
  loadScreen() { const it = this.data.equip.load && byId(this.data.equip.load); return it && it.kind === 'load' ? it.key : null; }
  /** Wat een vechter in het gevecht draagt. */
  loadout(fighter) {
    const e = this.data.equip, key = (k) => (e[k] ? byId(e[k]).key : null);
    return { skin: e['skin:' + fighter] ? byId(e['skin:' + fighter]).tint : null, trail: key('trail'), spark: key('spark'), aura: key('aura'), jfx: key('jfx'), kfx: key('kfx'), wpn: key('weapon'), pet: key('pet') };
  }
}
/** Gegevens van de tegenstander nooit blind vertrouwen. */
export function cleanLoadout(l) {
  const has = (kind, v) => (ITEMS.some((i) => i.kind === kind && i.key === v) ? v : null);
  return { skin: l && (l.skin === 'xmas' || l.skin === 'eid' || Object.prototype.hasOwnProperty.call(TINTS, l.skin)) ? l.skin : null, trail: has('trail', l?.trail), spark: has('spark', l?.spark), aura: has('aura', l?.aura), jfx: has('jfx', l?.jfx), kfx: has('kfx', l?.kfx), wpn: has('weapon', l?.wpn), pet: has('pet', l?.pet) };
}
