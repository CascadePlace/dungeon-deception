/* ---------- settings store (separate from the save): defaults, validation, migration, listeners ---------- */
// Other fragments read settings with `typeof getSetting === 'function' ? getSetting('key') : fallback`.
// This fragment is pure apart from localStorage / matchMedia (both guarded), so unit tests can load it alone.
const SETTINGS_KEY = 'dungeon-deception-settings',
  SETTINGS_V = 1;
// remappable actions: id -> [label, default KeyboardEvent.code]. The default code is also the "canonical" code the
// input handlers test for, so a remapped key is translated back to it (see kcode).
const KEY_ACTIONS = {
  fwd: ['Move forward', 'KeyW'],
  back: ['Move back', 'KeyS'],
  left: ['Step left', 'KeyA'],
  right: ['Step right', 'KeyD'],
  jump: ['Jump', 'ShiftLeft'],
  use: ['Use / interact', 'Enter'],
  torch: ['Light or put out torch', 'KeyT'],
  potion: ['Drink health potion', 'KeyP'],
  parry: ['Parry', 'KeyQ'],
  mend: ['Elven Mend', 'KeyE'],
  iron: ['Iron Skin', 'KeyR'],
  spell1: ['Spell: Forcefield', 'KeyZ'],
  spell2: ['Spell: Light Burst', 'KeyX'],
  spell3: ['Spell: Wormhole', 'KeyC'],
  spell4: ['Spell: Mirror Curse', 'KeyV'],
  stance: ['Next stance', 'Tab'],
  music: ['Music on or off', 'KeyM'],
  voiceRepeat: ['Spoken text: repeat last line', 'KeyL'],
  voiceStop: ['Spoken text: stop speaking', 'KeyK'],
  voiceToggle: ['Spoken text on or off', 'KeyN'],
};
// keys that cannot be bound: Esc pauses, digits choose attacks and answer puzzles
const KEY_RESERVED = [
  'Escape',
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Digit5',
  'Digit6',
  'Digit7',
  'MetaLeft',
  'MetaRight',
];
const keyCodeOk = (c) => typeof c === 'string' && /^[A-Za-z][A-Za-z0-9]{1,24}$/.test(c) && !KEY_RESERVED.includes(c);
function defaultKeys() {
  const o = {};
  for (const id in KEY_ACTIONS) o[id] = KEY_ACTIONS[id][1];
  return o;
}
// each setting: default + validator that returns a clean value or undefined (invalid)
const oneOf = (list) => (v) => (list.includes(v) ? v : undefined);
const num = (lo, hi) => (v) => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && isFinite(n) ? Math.min(hi, Math.max(lo, n)) : undefined;
};
const bool = (v) =>
  v === true || v === 'true' || v === 1 ? true : v === false || v === 'false' || v === 0 ? false : undefined;
const SETTING_DEFS = {
  encounters: ['smart', oneOf(['always', 'smart', 'off'])],
  difficulty: ['normal', oneOf(['story', 'normal', 'hard'])],
  plainSpeech: [false, bool],
  reduceMotion: ['auto', oneOf(['auto', 'on', 'off'])],
  flash: [1, num(0, 1)],
  textScale: [
    1,
    (v) => {
      const n = num(1, 1.5)(v);
      return n === undefined ? undefined : [1, 1.25, 1.5].reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
    },
  ],
  highContrast: [false, bool],
  cbMinimap: [false, bool],
  volMaster: [1, num(0, 1)],
  volMusic: [1, num(0, 1)],
  volSfx: [1, num(0, 1)],
  sens: [1, num(0.5, 2)],
  invertY: [false, bool],
  holdAttack: [true, bool],
  quality: ['auto', oneOf(['auto', 'low', 'medium', 'high'])],
  fov: [62, (v) => (num(60, 90)(v) === undefined ? undefined : Math.round(num(60, 90)(v)))],
  shake: [true, bool],
  puzzleAssist: [false, bool],
  keys: [null, (v) => validateKeys(v)],
  // spoken text (78-voice.js): Web Speech API narration of on-screen text
  voiceOn: [false, bool],
  voiceName: ['', (v) => (typeof v === 'string' ? v.trim().slice(0, 200) : undefined)],
  voiceRate: [1, num(0.6, 1.6)],
  voicePitch: [1, num(0.5, 1.5)],
  voiceVol: [1, num(0, 1)],
  voiceWhat: ['all', oneOf(['all', 'important', 'menus'])],
  voiceStyle: ['flavour', oneOf(['plain', 'flavour'])],
};
// a clean, conflict-free key map: unknown actions and bad codes dropped (default used); duplicates keep the first
// action in KEY_ACTIONS order and send the later ones back to their default if that is free, else leave them unbound ('')
function validateKeys(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out = {},
    used = new Set();
  for (const id in KEY_ACTIONS) {
    const c = v[id];
    if (c === '') out[id] = '';
    else if (keyCodeOk(c) && !used.has(c)) out[id] = c;
    else out[id] = null; // decide after every explicit choice is known
    if (out[id]) used.add(out[id]);
  }
  for (const id in out)
    if (out[id] === null) {
      const d = KEY_ACTIONS[id][1];
      out[id] = used.has(d) ? '' : d;
      if (out[id]) used.add(d);
    }
  return out;
}
// actions that share a code (validateKeys never produces any; this is for the UI and tests)
function keyConflicts(map) {
  const by = {},
    out = [];
  for (const id in map) if (map[id]) (by[map[id]] = by[map[id]] || []).push(id);
  for (const c in by) if (by[c].length > 1) out.push({ code: c, actions: by[c] });
  return out;
}
function settingsDefaults() {
  const o = {};
  for (const k in SETTING_DEFS) o[k] = k === 'keys' ? defaultKeys() : SETTING_DEFS[k][0];
  return o;
}
// older or hand-edited data -> current shape (pure)
function migrateSettings(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { v: SETTINGS_V };
  const s = Object.assign({}, raw),
    v = Number.isInteger(s.v) ? s.v : 0;
  if (v < 1) {
    // v0 (pre-release drafts): reduceMotion was a boolean, volumes were 0..100, sensitivity was "mouseSens",
    // and key maps used the name "bindings"
    if (typeof s.reduceMotion === 'boolean') s.reduceMotion = s.reduceMotion ? 'on' : 'off';
    for (const k of ['volMaster', 'volMusic', 'volSfx']) if (typeof s[k] === 'number' && s[k] > 1) s[k] = s[k] / 100;
    if (s.sens === undefined && s.mouseSens !== undefined) s.sens = s.mouseSens;
    if (s.keys === undefined && s.bindings) s.keys = s.bindings;
    delete s.mouseSens;
    delete s.bindings;
  }
  s.v = SETTINGS_V;
  return s;
}
function validateSettings(raw) {
  const s = migrateSettings(raw),
    d = settingsDefaults(),
    out = {};
  for (const k in SETTING_DEFS) {
    const c = s[k] === undefined ? undefined : SETTING_DEFS[k][1](s[k]);
    out[k] = c === undefined ? d[k] : c;
  }
  return out;
}
// difficulty: damage the player takes, and monster health
const DIFF = {
  story: { taken: 0.6, mhp: 1, n: 'Story' },
  normal: { taken: 1, mhp: 1, n: 'Normal' },
  hard: { taken: 1.3, mhp: 1.15, n: 'Hard' },
};
const diffMul = (d, kind) => (DIFF[d] || DIFF.normal)[kind] || 1;
// the run's difficulty (P.diff, saved with the run) wins over the setting once a run exists
const runDiff = () =>
  typeof P !== 'undefined' && P && DIFF[P.diff] ? P.diff : SETTINGS.difficulty in DIFF ? SETTINGS.difficulty : 'normal';
const diffTaken = () => diffMul(runDiff(), 'taken'),
  diffMonHp = () => diffMul(runDiff(), 'mhp');

let SETTINGS = settingsDefaults();
const SET_LISTENERS = {};
try {
  const raw = localStorage.getItem(SETTINGS_KEY);
  if (raw) SETTINGS = validateSettings(JSON.parse(raw));
} catch (e) {}
function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(Object.assign({ v: SETTINGS_V }, SETTINGS)));
  } catch (e) {}
}
function getSetting(key) {
  const v = SETTINGS[key];
  return v && typeof v === 'object' ? Object.assign({}, v) : v;
}
// returns true when the value was valid (and applied); listeners get (value, key)
function setSetting(key, value) {
  if (!(key in SETTING_DEFS)) return false;
  const c = SETTING_DEFS[key][1](value);
  if (c === undefined) return false;
  SETTINGS[key] = c;
  if (key === 'keys') rebuildKeyIndex();
  saveSettings();
  for (const fn of [...(SET_LISTENERS[key] || []), ...(SET_LISTENERS['*'] || [])])
    try {
      fn(getSetting(key), key);
    } catch (e) {
      console.error(e);
    }
  return true;
}
// listen for changes to one key ('*' for every key); returns a function that removes the listener
function onSetting(key, fn) {
  (SET_LISTENERS[key] = SET_LISTENERS[key] || []).push(fn);
  return () => {
    const a = SET_LISTENERS[key],
      i = a ? a.indexOf(fn) : -1;
    if (i >= 0) a.splice(i, 1);
  };
}
function resetSettings(group) {
  const d = settingsDefaults();
  for (const k of group || Object.keys(d)) setSetting(k, d[k]);
}

/* ---- key remapping: physical code -> canonical (default) code that the handlers test for ---- */
let KEY_BOUND = {}, // physical code -> canonical code
  KEY_FREED = {}; // default codes no longer bound to anything: they do nothing
function rebuildKeyIndex() {
  KEY_BOUND = {};
  KEY_FREED = {};
  const m = SETTINGS.keys || defaultKeys();
  for (const id in KEY_ACTIONS) if (m[id]) KEY_BOUND[m[id]] = KEY_ACTIONS[id][1];
  for (const id in KEY_ACTIONS) {
    const d = KEY_ACTIONS[id][1];
    if (!KEY_BOUND[d]) KEY_FREED[d] = 1;
  }
}
rebuildKeyIndex();
function kcodeOf(code) {
  if (KEY_BOUND[code]) return KEY_BOUND[code];
  if (KEY_FREED[code]) return 'Unbound:' + code;
  return code;
}
// use in keydown/keyup handlers instead of e.code
const kcode = (e) => kcodeOf(e.code);
function keyName(code) {
  if (!code) return 'Unbound';
  const t = {
    ShiftLeft: 'Left Shift',
    ShiftRight: 'Right Shift',
    ControlLeft: 'Left Ctrl',
    ControlRight: 'Right Ctrl',
    AltLeft: 'Left Alt',
    AltRight: 'Right Alt',
    Enter: 'Enter',
    NumpadEnter: 'Num Enter',
    Space: 'Space',
    Backquote: '`',
    Minus: '-',
    Equal: '=',
    BracketLeft: '[',
    BracketRight: ']',
    Backslash: '\\',
    Semicolon: ';',
    Quote: "'",
    Comma: ',',
    Period: '.',
    Slash: '/',
    ArrowUp: 'Up',
    ArrowDown: 'Down',
    ArrowLeft: 'Left',
    ArrowRight: 'Right',
  };
  return t[code] || code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
}
// label for the key that now triggers a canonical code (e.g. 'KeyZ' -> 'G' after remapping)
function boundKeyLabel(canon, fallback) {
  const m = SETTINGS.keys || {};
  for (const id in KEY_ACTIONS)
    if (KEY_ACTIONS[id][1] === canon) return m[id] === canon && fallback ? fallback : keyName(m[id]);
  return fallback || keyName(canon);
}
// bind action -> code. A code already used by another action is swapped onto it. Returns the other action's id, or ''.
function bindKey(action, code) {
  if (!(action in KEY_ACTIONS) || !keyCodeOk(code)) return null;
  const m = SETTINGS.keys || defaultKeys(),
    old = m[action];
  let other = '';
  for (const id in m) if (id !== action && m[id] === code) other = id;
  if (other) m[other] = old || '';
  m[action] = code;
  setSetting('keys', m);
  return other;
}

/* ---- reduced motion, shake, flash, quality: small helpers other fragments call ---- */
function motionReduced() {
  const v = SETTINGS.reduceMotion;
  if (v === 'on') return true;
  if (v === 'off') return false;
  try {
    return !!(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {
    return false;
  }
}
const shakeAllowed = () => SETTINGS.shake && !motionReduced(),
  lowFx = () => SETTINGS.quality === 'low';
// pixel-ratio cap for a quality level and devicePixelRatio
function qualityCap(q, dpr) {
  dpr = dpr || 1;
  return q === 'low'
    ? Math.min(dpr, 1) * 0.75
    : q === 'medium'
      ? Math.min(dpr, 1.25)
      : q === 'high'
        ? Math.min(dpr, 2)
        : Math.min(dpr, 1.6);
}

/* ---- plain speech: archaic -> plain for FUNCTIONAL text (controls, prompts, failures, labels) ---- */
// exact strings first, then patterns; lore, banners and flavour lines keep their voice
const PLAIN_TABLE = [
  ['Thou hast no health potions.', 'You have no health potions.'],
  ['Thou art already hale and whole.', 'Your health is already full.'],
  ['Thou snuffest out thy torch.', 'You put out your torch.'],
  [
    'Thou hast no torches. Take one from a wall sconce, or plunder one from the dead.',
    'You have no torches. Take one from a wall sconce, or loot one from a body.',
  ],
  [
    'Thou hast no torch to wield. Take one from a wall sconce, or plunder one from the dead.',
    'You have no torch to hold. Take one from a wall sconce, or loot one from a body.',
  ],
  ['Thy torch burneth out. Thou kindlest a fresh one.', 'Your torch burnt out. You light a new one.'],
  ['Thy torch guttereth and dieth. Darkness closeth in.', 'Your torch has gone out.'],
  ['Thou takest the torch from the wall and holdest it high.', 'You take the torch from the wall.'],
  [
    'Thou wieldest a blazing brand. Smite goblins and orcs to set them aflame.',
    'You are holding a burning torch. Hit goblins and orcs to set them on fire.',
  ],
  ['Thou slippest away into the shadows.', 'You escaped.'],
  [
    'Mouse look is upon thee: move the mouse to turn, and push the cursor to the screen’s edge to keep turning.',
    'Mouse look is on: move the mouse to turn, and push the cursor to the edge of the screen to keep turning.',
  ],
  ['Thou art mistaken! Darts hiss forth from the walls.', 'Wrong answer! Darts shoot from the walls.'],
  ['Thy ward yet standeth.', 'Your forcefield is still up.'],
  [
    'Thou knowest no spells as yet. They shall come to thee as thou growest in might.',
    'You do not know any spells yet. You learn them as you level up.',
  ],
  ['Thou canst not weave a spell whilst quaffing a potion.', 'You cannot cast a spell while drinking a potion.'],
  ['A rift already yawneth before thee.', 'A wormhole is already open.'],
  [
    'There is no room here for a rift to open. Turn thee from the wall.',
    'There is no room for a wormhole here. Turn away from the wall.',
  ],
  ['No foe standeth before thee to bewitch.', 'There is no enemy in front of you to curse.'],
  ['Press upon the loose brick', 'Press the loose brick'],
  ['Pull yon old lever', 'Pull the lever'],
  ['Search the mimic’s hoard', 'Search the mimic’s loot'],
  ['Mend the shattered mosaic', 'Repair the mosaic'],
  ['Mend the geared contraption', 'Repair the gear machine'],
  ['Take up the burning torch', 'Take the burning torch'],
  [/^Thou hast reached level (\d+)! Thy vigour is restored and groweth\.$/, 'Level $1! Health restored and increased.'],
  [/^Thou hast learnt a new defence: (.+)\.$/, 'New defence learnt: $1.'],
  [/^Thou hast learnt a new stance: (.+)\.$/, 'New stance learnt: $1.'],
  [
    /^Thou knowest not the spell of (.+)\. ’Tis learnt at level (\d+)\.$/,
    'You have not learnt $1 yet. It is learnt at level $2.',
  ],
  [/^(.+) gathereth its power anew\. Wait (\d+)s more\.$/, '$1 is recharging. Wait $2s.'],
  [
    /^Thou lackest the mana for (.+): it costeth (\d+), and thou hast but (\d+)\.$/,
    'Not enough mana for $1: it costs $2, you have $3.',
  ],
  [
    /^Thou art bound within a spell circle! (.+) closeth in for the kill\.$/,
    'You are trapped in a spell circle! $1 is closing in.',
  ],
  [/^(.+) cutteth off thine escape!$/, '$1 blocks your escape!'],
  [/^Pull the (.+) lever \(it lieth (down|up)\)$/, 'Pull the $1 lever (it is $2)'],
  [/^Approach the shrine of relics \((.+)\)$/, 'Use the relic shrine ($1)'],
  [/^Take up: (.+)$/, 'Take: $1'],
];
// word-level fallback for UI chrome (menus, the controls table, hints). Verbs: thou + -est form, and -eth form
const PLAIN_THOU = {
  art: 'are',
  hast: 'have',
  canst: 'can',
  dost: 'do',
  wilt: 'will',
  shalt: 'shall',
  wouldst: 'would',
  couldst: 'could',
  mayest: 'may',
  hadst: 'had',
  knowest: 'know',
  carriest: 'carry',
  growest: 'grow',
  foundest: 'found',
  takest: 'take',
  holdest: 'hold',
  kindlest: 'light',
  lackest: 'lack',
  leavest: 'leave',
  movest: 'move',
  seest: 'see',
  usest: 'use',
  wieldest: 'hold',
  strikest: 'strike',
  steppest: 'step',
  slippest: 'slip',
  snuffest: 'put out',
  castest: 'cast',
  buyest: 'buy',
  camest: 'came',
  darest: 'dare',
  drawest: 'draw',
  plungest: 'fall',
  treadest: 'step',
  tumblest: 'fall',
  scramblest: 'climb',
  clawest: 'claw',
};
const PLAIN_ETH = {
  falleth: 'falls',
  turneth: 'turns',
  runneth: 'runs',
  lieth: 'lies',
  taketh: 'takes',
  standeth: 'stands',
  openeth: 'opens',
  burneth: 'burns',
  moveth: 'moves',
  maketh: 'makes',
  groweth: 'grows',
  casteth: 'casts',
  belongeth: 'belongs',
  weareth: 'wears',
  unmasketh: 'unmasks',
  readeth: 'reads',
  hurleth: 'throws',
  holdeth: 'holds',
  groaneth: 'groans',
  goeth: 'goes',
  fitteth: 'fits',
  cometh: 'comes',
  closeth: 'closes',
  clicketh: 'clicks',
  breaketh: 'breaks',
  useth: 'uses',
  unleasheth: 'uses',
  striketh: 'strikes',
  smiteth: 'hits',
  showeth: 'shows',
  sendeth: 'sends',
  seeth: 'sees',
  riseth: 'rises',
  returneth: 'returns',
  remaineth: 'remains',
  raiseth: 'raises',
  needeth: 'needs',
  guardeth: 'guards',
  gathereth: 'gathers',
  fadeth: 'fades',
  faceth: 'faces',
  draweth: 'draws',
  dieth: 'dies',
  demandeth: 'demands',
  dazzleth: 'dazzles',
  cutteth: 'cuts',
  costeth: 'costs',
  claimeth: 'claims',
  catcheth: 'catches',
  buyeth: 'buys',
  awaiteth: 'waits',
  asketh: 'asks',
  restoreth: 'restores',
  fetcheth: 'fetches',
  springeth: 'jumps',
  spinneth: 'spins',
  swingeth: 'swings',
  slideth: 'slides',
  flieth: 'flies',
  fighteth: 'fights',
  barreth: 'blocks',
  budgeth: 'moves',
  betrayeth: 'gives away',
  plungeth: 'falls',
  tumbleth: 'falls',
  weigheth: 'weighs',
  hath: 'has',
  doth: 'does',
};
const PLAIN_WORDS = {
  thee: 'you',
  thou: 'you',
  thy: 'your',
  thine: 'your',
  ye: 'you',
  whilst: 'while',
  naught: 'nothing',
  yon: 'that',
  'o’er': 'over',
  ere: 'before',
  foe: 'enemy',
  foes: 'enemies',
  smite: 'hit',
  smiting: 'hitting',
  quaff: 'drink',
  plunder: 'loot',
  kindle: 'light',
  anew: 'again',
  learnt: 'learnt',
};
const capLike = (src, w) =>
  src[0] === src[0].toUpperCase() && src[0] !== src[0].toLowerCase() ? w[0].toUpperCase() + w.slice(1) : w;
function plainify(s) {
  return String(s)
    .replace(/\bnigh on\b/gi, (m) => capLike(m, 'about'))
    .replace(/’Tis\b/g, 'It is')
    .replace(/’tis\b/g, 'it is')
    .replace(/\b(thou)\s+([a-z]+)\b/gi, (m, t, v) => capLike(t, 'you') + ' ' + (PLAIN_THOU[v.toLowerCase()] || v))
    .replace(/[A-Za-z’]+/g, (w) => {
      const l = w.toLowerCase(),
        r = PLAIN_ETH[l] || PLAIN_WORDS[l];
      return r ? capLike(w, r) : w;
    });
}
// table lookup only (exact or pattern); returns the input unchanged when nothing matches
function plainLookup(s) {
  if (typeof s !== 'string') return s;
  for (const [a, p] of PLAIN_TABLE) {
    if (typeof a === 'string') {
      if (a === s) return p;
    } else if (a.test(s)) return s.replace(a, p);
  }
  return s;
}
// functional text through the plain-speech setting: table first, then (for chrome) the word-level fallback
function plainText(s, chrome) {
  if (typeof s !== 'string') return s;
  if (!SETTINGS.plainSpeech) return keyText(s);
  const t = plainLookup(s);
  return keyText(t !== s || !chrome ? t : plainify(s));
}
// key names written into text ("Press T", "with Shift", "(Enter)", "(Q)") follow the player's key map
function keyText(s) {
  if (typeof s !== 'string' || !SETTINGS.keys) return s;
  const lbl = (k) => {
    const canon = k === 'Shift' ? 'ShiftLeft' : k.length === 1 ? 'Key' + k : k;
    for (const id in KEY_ACTIONS) if (KEY_ACTIONS[id][1] === canon) return boundKeyLabel(canon, k);
    return null;
  };
  return s
    .replace(/\b([Pp]ress|with) (Shift|Enter|Tab|[A-Z])\b(?!['’\w])/g, (m, p, k) => {
      const l = lbl(k);
      return l ? p + ' ' + l : m;
    })
    .replace(/\((Shift|Enter|Tab|[A-Z])\)/g, (m, k) => {
      const l = lbl(k);
      return l ? '(' + l + ')' : m;
    });
}
// for new call sites: say('Thou hast no arrows.', 'You have no arrows.')
const say = (archaic, plain) => (SETTINGS.plainSpeech ? plain : archaic);
