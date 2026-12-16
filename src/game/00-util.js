const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
if (!THREE) {
  $('ldmsg').textContent =
    'Alas, the enchantment that conjureth this realm could not be summoned. Look to thy connection and reload the page.';
  return;
}

/* ---------- constants & data ---------- */
const TILE = 4,
  WH = 4,
  PI = Math.PI,
  TORCH_FUEL = 170,
  SAVE_KEY = 'dungeon-deception-v1';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t;
function mulberry(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = Math.random;
const ri = (a, b) => a + Math.floor(R() * (b - a + 1)),
  pick = (a) => a[Math.floor(R() * a.length)];
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
};
const angDiff = (a, b) => {
  let d = a - b;
  while (d > PI) d -= 2 * PI;
  while (d < -PI) d += 2 * PI;
  return d;
};
const turnTo = (a, b, k) => a + clamp(angDiff(b, a), -k, k);
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const ROM = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
  'XVI',
  'XVII',
  'XVIII',
  'XIX',
  'XX',
];
// Roman numerals with no upper limit (endless level names)
function toRoman(n) {
  n = Math.max(1, Math.floor(n));
  const V = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1],
    S = ['M', 'CM', 'D', 'CD', 'C', 'XC', 'L', 'XL', 'X', 'IX', 'V', 'IV', 'I'];
  let s = '';
  for (let i = 0; i < V.length; i++) while (n >= V[i]) ((s += S[i]), (n -= V[i]));
  return s;
}
const fmtT = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
