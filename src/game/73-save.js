/* ---------- save validation & migration (one load path for boot and Continue) ---------- */
// v1: { v:1, li, P, seed } with P as it was at the start of the level (flame_torch and spells may be missing)
// v2: same shape, but P is validated and merged onto newPlayer() defaults
// v3: adds cp, a mid-level checkpoint (or null): where the player stood and what they had done in the level when a
//     seal was lit or a secret opened. P stays the level-start snapshot, so death/retry still restarts the level.
const SAVE_V = 3;
function migrateSave(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  const v = s.v === undefined ? 1 : s.v;
  if (!Number.isInteger(v) || v < 1 || v > SAVE_V) return null;
  s = Object.assign({}, s);
  if (v < 2) {
    // v1 -> v2: older saves predate the flame torch and spells; validateSave fills those in
    s.v = 2;
  }
  if (s.v < 3) {
    // v2 -> v3: no checkpoint yet; Continue starts at the beginning of the level as before
    s.cp = null;
    s.v = 3;
  }
  return s;
}
const isInt0 = (v) => Number.isInteger(v) && v >= 0;
const isNum = (v) => typeof v === 'number' && isFinite(v);
function cleanList(v, ok) {
  return Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && ok(x)))] : null;
}
function validatePlayer(raw) {
  const d = newPlayer();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return d;
  const p = Object.assign({}, JSON.parse(JSON.stringify(raw)), d); // unknown extra keys survive; known ones are checked below
  p.lvl = Number.isInteger(raw.lvl) && raw.lvl >= 1 ? raw.lvl : d.lvl;
  p.xp = isNum(raw.xp) && raw.xp >= 0 ? raw.xp : d.xp;
  p.hp = isNum(raw.hp) && raw.hp > 0 ? raw.hp : d.hp;
  for (const k of ['coins', 'torches', 'kills']) p[k] = isInt0(raw[k]) ? raw[k] : d[k];
  const po = raw.potions && typeof raw.potions === 'object' ? raw.potions : {};
  p.potions = Object.assign({}, d.potions);
  for (const k of Object.keys(d.potions)) if (isInt0(po[k])) p.potions[k] = po[k];
  p.weapons = cleanList(raw.weapons, (x) => !!WEAP[x]) || d.weapons.slice();
  for (const w of d.weapons) if (!p.weapons.includes(w)) p.weapons.push(w);
  p.gear = cleanList(raw.gear, (x) => !!GEAR[x]) || [];
  const eq = raw.equip && typeof raw.equip === 'object' ? raw.equip : {};
  p.equip = { weapon: p.weapons.includes(eq.weapon) ? eq.weapon : d.equip.weapon };
  for (const s of ['head', 'body', 'feet'])
    p.equip[s] = typeof eq[s] === 'string' && p.gear.includes(eq[s]) && GEAR[eq[s]].s === s ? eq[s] : null;
  p.learned = cleanList(raw.learned, (x) => !!ATT[x]) || [];
  for (const a of d.learned) if (!p.learned.includes(a)) p.learned.unshift(a);
  p.techs = cleanList(raw.techs, (x) => !!TECH[x]) || [];
  p.stances = cleanList(raw.stances, (x) => !!STANCE[x]) || [];
  for (const s of d.stances) if (!p.stances.includes(s)) p.stances.push(s);
  p.attack = p.learned.includes(raw.attack) ? raw.attack : p.learned[0];
  p.stance = p.stances.includes(raw.stance) ? raw.stance : d.stance;
  p.spells = cleanList(raw.spells, () => true) || [];
  p.talx = isInt0(raw.talx) ? raw.talx : 0;
  p.reforgeTok = isInt0(raw.reforgeTok) ? raw.reforgeTok : 0;
  p.sharp = {};
  if (raw.sharp && typeof raw.sharp === 'object')
    for (const k of Object.keys(raw.sharp)) if (WEAP[k] && isInt0(raw.sharp[k])) p.sharp[k] = Math.min(3, raw.sharp[k]);
  if (raw.prevWeapon !== undefined && !p.weapons.includes(raw.prevWeapon)) delete p.prevWeapon;
  // difficulty of the run (saves from before settings have none: keep the current setting) and its change log
  p.diff = ['story', 'normal', 'hard'].includes(raw.diff) ? raw.diff : d.diff;
  p.run = typeof validateRun === 'function' ? validateRun(raw.run) : d.run; // 04-seeds.js
  p.diffLog = Array.isArray(raw.diffLog)
    ? raw.diffLog.filter((x) => x && typeof x === 'object' && isInt0(x.li) && typeof x.to === 'string').slice(-20)
    : [];
  return p;
}
// a checkpoint is only kept when it is well formed; anything odd drops it (Continue then starts the level afresh)
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const intList = (v) => (Array.isArray(v) ? [...new Set(v.filter(isInt0))] : []);
function validateCheckpoint(cp) {
  if (!isObj(cp) || !isObj(cp.P) || !isObj(cp.pos)) return null;
  const { x, y, z } = cp.pos;
  if (!isNum(x) || !isNum(z)) return null;
  const st = isObj(cp.stats) ? cp.stats : {};
  const out = {
    P: validatePlayer(cp.P),
    pos: { x, y: isNum(y) ? y : 0, z },
    yaw: isNum(cp.yaw) ? cp.yaw : 0,
    fuel: isNum(cp.fuel) && cp.fuel > 0 ? cp.fuel : 0,
    torchLit: cp.torchLit === true,
    items: intList(cp.items),
    kills: intList(cp.kills),
    secrets: intList(cp.secrets),
    sconces: intList(cp.sconces),
    puzzles: Array.isArray(cp.puzzles)
      ? cp.puzzles
          .filter((p) => isObj(p) && isInt0(p.i))
          .map((p) => ({
            i: p.i,
            solved: p.solved === true,
            held: Array.isArray(p.held) ? p.held.filter((h) => typeof h === 'string') : [],
            levers: Array.isArray(p.levers) ? p.levers.map((b) => b === true) : [],
          }))
      : [],
    drops: Array.isArray(cp.drops)
      ? cp.drops.filter((d) => isObj(d) && isObj(d.it) && typeof d.it.k === 'string' && isNum(d.x) && isNum(d.z))
      : [],
    loot: isObj(cp.loot)
      ? {
          sec: Array.isArray(cp.loot.sec) ? cp.loot.sec.map((l) => (Array.isArray(l) ? l.filter(isObj) : null)) : [],
          sk: Array.isArray(cp.loot.sk) ? cp.loot.sk.map((l) => (Array.isArray(l) ? l.filter(isObj) : null)) : [],
        }
      : { sec: [], sk: [] },
    stats: {
      kills: isInt0(st.kills) ? st.kills : 0,
      secrets: isInt0(st.secrets) ? st.secrets : 0,
      coins0: isInt0(st.coins0) ? st.coins0 : 0,
      el: isNum(st.el) && st.el >= 0 ? st.el : 0,
    },
    seen: typeof cp.seen === 'string' && /^[01]*$/.test(cp.seen) ? cp.seen : '',
  };
  if (isObj(cp.dd)) out.dd = validateCpExtra(cp.dd);
  return out;
}
// mimics, coffer lids, objective counters, trap tips (added after v3 shipped: optional, so older checkpoints still load)
function validateCpExtra(dd) {
  const st = {};
  if (isObj(dd.st))
    for (const k of ['playT', 'potions', 'trapHits', 'wardenParries', 'torchT'])
      if (isNum(dd.st[k]) && dd.st[k] >= 0) st[k] = dd.st[k];
  return {
    st,
    mim: Array.isArray(dd.mim)
      ? dd.mim
          .filter((r) => isObj(r) && (r.h === 'sec' || r.h === 'sk') && isInt0(r.i))
          .map((r) => ({
            h: r.h,
            i: r.i,
            sp: r.sp === true,
            rv: r.rv === true,
            pd: r.pd === true,
            hd: r.hd === true,
            x: isNum(r.x) ? r.x : null,
            z: isNum(r.z) ? r.z : null,
          }))
      : [],
    cof: intList(dd.cof),
    told: Array.isArray(dd.told) ? dd.told.filter((k) => typeof k === 'string' && /^\w{1,24}$/.test(k)) : [],
  };
}
// returns a clean { v, li, P, seed, cp } or null when the data is not a usable save
function validateSave(raw, rand) {
  const s = migrateSave(raw);
  if (!s || !s.P || typeof s.P !== 'object' || Array.isArray(s.P)) return null;
  const seed = isNum(s.seed) ? s.seed >>> 0 : ((rand || Math.random)() * 1e9) >>> 0;
  const out = { v: SAVE_V, li: isInt0(s.li) ? s.li : 0, P: validatePlayer(s.P), seed, cp: validateCheckpoint(s.cp) };
  if (s.shop === 1 || s.shop === true) {
    out.shop = 1; // saved at the end of the level before: Continue opens the pedlar, then this level
    out.cp = null;
  }
  return out;
}
function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? validateSave(JSON.parse(raw)) : null;
  } catch (e) {
    return null;
  }
}
function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {}
}
// puts a validated save into play (P and the run seed); the caller then starts the level
function applySave(s) {
  P = JSON.parse(JSON.stringify(s.P));
  runSeed = s.seed;
  if (typeof diffAdopt === 'function') diffAdopt(); // the settings menu shows this run's difficulty
}
