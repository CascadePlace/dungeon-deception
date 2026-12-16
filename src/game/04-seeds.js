/* ---------- seeds, daily seeds, run data and ascension curses (pure: no DOM, no THREE) ----------
   Determinism: every reproducible roll in a run comes from mulberry streams derived from runSeed + level index
   (+ a tag, + a key such as an item or puzzle index). Cosmetic effects and moment-to-moment combat stay on
   Math.random. See README "Deterministic runs". */

// 32-bit string hash (cyrb53 folded to 32 bits): stable across browsers and Node
function hashStr(s) {
  s = String(s);
  let h1 = 0xdeadbeef,
    h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 ^ h2) >>> 0;
}
// the seed of one stream: run seed, level index, a tag ('loot', 'riddle', ...) and an optional key
function streamSeed(runSeed, lvl, tag, key) {
  return hashStr((runSeed >>> 0) + '|' + (lvl | 0) + '|' + tag + '|' + (key == null ? '' : key));
}
const seedStream = (runSeed, lvl, tag, key) => mulberry(streamSeed(runSeed, lvl, tag, key));

/* ---- dates (local time) ---- */
const pad2 = (n) => String(n).padStart(2, '0');
function dayKey(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
const isDayKey = (k) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
function dayShift(k, n) {
  const [y, m, d] = k.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}
// the Daily Descent seed for a local date key: the same for everyone on that date
const dailySeed = (k) => hashStr(k);
// consecutive days with a Daily result, counting back from today (or from yesterday if today is not played yet)
function dailyStreak(days, today) {
  if (!days || !isDayKey(today)) return 0;
  let k = days[today] ? today : dayShift(today, -1),
    n = 0;
  while (days[k]) {
    n++;
    k = dayShift(k, -1);
  }
  return n;
}

/* ---- shareable seeds: a number, or any text (hashed). `#seed=` or `?seed=` ---- */
function seedFromText(t) {
  t = String(t == null ? '' : t).trim();
  if (!t) return null;
  if (/^\d{1,10}$/.test(t) && +t <= 4294967295) return +t >>> 0;
  return hashStr(t.slice(0, 64));
}
function seedParam(search, hash) {
  const get = (s) => {
    const m = /(?:^|[?#&])seed=([^&#]*)/.exec(s || '');
    if (!m) return null;
    try {
      return decodeURIComponent(m[1].replace(/\+/g, ' '));
    } catch (e) {
      return null;
    }
  };
  const v = get(hash) != null ? get(hash) : get(search);
  return v == null || !String(v).trim() ? null : String(v).trim().slice(0, 64);
}
function seedLink(base, text) {
  return String(base).replace(/[?#].*$/, '') + '#seed=' + encodeURIComponent(text);
}

/* ---- ascension curses: chosen on entering the Endless Depths (or from the title once the game is won) ---- */
const CURSES = {
  torch: { n: 'Lying torches', d: 'Torches burn out 60% faster.', m: 0.25 },
  bite: { n: 'Every chest may bite', d: 'Twice as many mimics (and some from the first labyrinth on).', m: 0.3 },
  hud: { n: 'The HUD lies', d: 'The minimap flickers and shows false walls.', m: 0.2 },
  nosec: { n: 'No secret counter', d: 'The HUD no longer counts the secrets you have found.', m: 0.1 },
  nopot: {
    n: 'No potions from loot',
    d: 'Potions found in the dungeon crumble to dust. The pedlar still sells them.',
    m: 0.4,
  },
  traps: { n: 'Double traps', d: 'Twice as many traps in each labyrinth.', m: 0.3 },
};
const CURSE_IDS = Object.keys(CURSES);
const cleanCurses = (v) => (Array.isArray(v) ? CURSE_IDS.filter((k) => v.includes(k)) : []);
// New Game+: monsters get +20% health and damage per cycle (capped at +100%), more mimics, and one curse is forced
const NGP_STEP = 0.2,
  NGP_CAP = 5,
  NGP_CURSES = ['torch', 'bite', 'hud', 'traps'];
const ngpScale = (n) => 1 + NGP_STEP * Math.min(NGP_CAP, Math.max(0, n | 0));
const ngpMimicK = (n) => ((n | 0) > 0 ? 1.5 : 1);
const ngpCurse = (n, seed) => ((n | 0) > 0 ? NGP_CURSES[(seed >>> 0) % NGP_CURSES.length] : null);
const curseMult = (list) => +(1 + cleanCurses(list).reduce((s, k) => s + CURSES[k].m, 0)).toFixed(2);

/* ---- run data (P.run): mode, daily date, Ironman, curses, perks, New Game+ count, run totals ---- */
function newRun() {
  return {
    mode: 'normal', // 'normal' | 'daily' | 'seed'
    day: null, // Daily: the local date key
    seedText: '', // what the player typed or followed (shown on the badge and in links)
    iron: false, // Ironman: death wipes the run
    curses: [],
    asked: false, // the ascension picker has been shown for this run
    perks: [], // legacy perks active for this run (fixed at its start)
    ngp: 0, // New Game+ count
    t: 0, // seconds played in completed levels
    secrets: 0, // secrets opened in completed levels
  };
}
function validateRun(raw) {
  const d = newRun();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return d;
  const num = (v) => typeof v === 'number' && isFinite(v) && v >= 0;
  return {
    mode: ['normal', 'daily', 'seed'].includes(raw.mode) ? raw.mode : d.mode,
    day: isDayKey(raw.day) ? raw.day : null,
    seedText: typeof raw.seedText === 'string' ? raw.seedText.slice(0, 64) : '',
    iron: raw.iron === true,
    curses: cleanCurses(raw.curses),
    asked: raw.asked === true,
    perks: Array.isArray(raw.perks) ? [...new Set(raw.perks.filter((x) => typeof x === 'string'))].slice(0, 12) : [],
    ngp: Number.isInteger(raw.ngp) && raw.ngp >= 0 ? Math.min(raw.ngp, 99) : 0,
    t: num(raw.t) ? raw.t : 0,
    secrets: Number.isInteger(raw.secrets) && raw.secrets >= 0 ? raw.secrets : 0,
  };
}
// the score of a run (or a Daily): depth first, then secrets and kills, times the curse multiplier
function runScore(r) {
  const base = (r.depth | 0) * 1000 + (r.secrets | 0) * 150 + (r.kills | 0) * 10;
  return Math.round(base * curseMult(r.curses));
}
// keep the better of two daily results: higher score, then deeper, then faster
function betterDaily(a, b) {
  if (!a) return b;
  if (!b) return a;
  if (b.score !== a.score) return b.score > a.score ? b : a;
  if (b.depth !== a.depth) return b.depth > a.depth ? b : a;
  return b.t < a.t ? b : a;
}
