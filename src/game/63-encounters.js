/* ---------- guide memory + encounter flow ---------- */
// One localStorage record for everything the onboarding layer remembers across runs:
//   foes:  enemy types / elites / bosses already met (for the 'smart' encounter setting)
//   tips:  tutorial tips the player has completed (id -> 1)
//   cards: skills and spells whose one-time card has been shown (id -> 1)
//   log:   ids of every tip and card shown, in order, for the Tips tab of the satchel
const GUIDE_KEY = 'dungeon-deception-guide';
function guideFresh() {
  return { v: 1, foes: {}, tips: {}, cards: {}, log: [] };
}
// pure: repairs whatever was stored (tests use this)
function guideClean(g) {
  const d = guideFresh();
  if (!g || typeof g !== 'object' || Array.isArray(g)) return d;
  const map = (o) => {
    const r = {};
    if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o)) if (o[k]) r[k] = 1;
    return r;
  };
  d.foes = map(g.foes);
  d.tips = map(g.tips);
  d.cards = map(g.cards);
  d.log = Array.isArray(g.log) ? [...new Set(g.log.filter((x) => typeof x === 'string'))].slice(-200) : [];
  return d;
}
let guideMeta = guideFresh();
try {
  guideMeta = guideClean(JSON.parse(localStorage.getItem(GUIDE_KEY) || 'null'));
} catch (e) {}
function guideSave() {
  try {
    localStorage.setItem(GUIDE_KEY, JSON.stringify(guideMeta));
  } catch (e) {}
}

/* ---- key names (reads the remap from the settings fragment when there is one) ---- */
function keyCode(action, def) {
  let k = null;
  try {
    k = typeof getSetting === 'function' ? getSetting('keys') : null;
  } catch (e) {}
  const v = k && typeof k === 'object' ? k[action] : null;
  if (typeof v === 'string' && v) return v;
  if (Array.isArray(v) && typeof v[0] === 'string') return v[0];
  return def;
}
function keyName(code) {
  if (!code) return '';
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return 'Num ' + code.slice(6);
  const N = {
    ShiftLeft: 'Shift',
    ShiftRight: 'Shift',
    ControlLeft: 'Ctrl',
    ControlRight: 'Ctrl',
    AltLeft: 'Alt',
    AltRight: 'Alt',
    Enter: 'Enter',
    NumpadEnter: 'Enter',
    Escape: 'Esc',
    Space: 'Space',
    Tab: 'Tab',
    ArrowUp: 'Up arrow',
    ArrowDown: 'Down arrow',
    ArrowLeft: 'Left arrow',
    ArrowRight: 'Right arrow',
    Backquote: '`',
    Slash: '/',
  };
  return N[code] || code;
}
const keyOf = (action, def) => keyName(keyCode(action, def));
const isTouch = () => document.body.classList.contains('touch');
// true when a keydown matches an action (default code, or the remapped one)
const keyIs = (e, action, def) => e.code === keyCode(action, def);

/* ---- encounters: 'always' (card for every foe), 'smart' (bosses and first meetings), 'off' (never) ---- */
function encounterMode() {
  let v = 'smart';
  try {
    if (typeof getSetting === 'function') v = getSetting('encounters');
  } catch (e) {}
  return v === 'always' || v === 'off' ? v : 'smart';
}
// the keys a monster counts as for "first meeting": its type (or kind), its elite modifier, the boss itself
function foeKeys(m) {
  if (m.boss) return ['boss:' + ((m.kit && m.kit.id) || (m.bd && m.bd.n) || m.name)];
  const k = ['type:' + (m.type || m.kind)];
  if (m.elite) k.push('elite:' + m.elite);
  return k;
}
// pure decision: should this meeting show the Battle/Flee card?
function encounterWantsCard(mode, isBoss, keys, seen) {
  if (mode === 'always') return true;
  if (mode === 'off') return false;
  return isBoss || keys.some((k) => !seen[k]);
}
function foeLabel(m) {
  const T = m.type && typeof ETYPE !== 'undefined' && ETYPE[m.type];
  const base = T && T.label ? T.label : m.name;
  const el = m.elite && typeof ELITE !== 'undefined' && ELITE[m.elite] ? ELITE[m.elite].n + ' ' : '';
  return m.boss ? m.name : el + (el ? base.charAt(0).toLowerCase() + base.slice(1) : base);
}
const ENC = { m: null, t: 0, fleeCd: 0 };
// called at the top of openEncounter: returns true when the meeting is handled without the card
function encounterGate(m) {
  const keys = foeKeys(m),
    card = encounterWantsCard(encounterMode(), !!m.boss, keys, guideMeta.foes);
  let ch = false;
  for (const k of keys)
    if (!guideMeta.foes[k]) {
      guideMeta.foes[k] = 1;
      ch = true;
    }
  if (ch) guideSave();
  if (card) return false;
  encEngage(m);
  return true;
}
// the monster joins battle at once; a non-modal alert names it and offers flight
function encEngage(m) {
  if (!m || m.dead) return;
  m.state = 'fight';
  m.cdT = Math.max(m.cdT || 0, 0.9); // a moment to react before the first blow
  m.windT = 0;
  if (m.boss) $('bossbar').hidden = false;
  SFX.growl(m.kind === 'orc' || m.boss);
  encAlert(m);
}
function encAlert(m) {
  ENC.m = m;
  ENC.t = 5;
  const el = $('encalert');
  if (!el) return;
  el.innerHTML = `<b>${esc(foeLabel(m))}</b> spotted <span class="sep">·</span> ${
    isTouch() ? 'tap <kbd>Flee</kbd> to run' : `<kbd>${esc(keyOf('flee', 'KeyF'))}</kbd>to flee`
  } <small>${Math.round(fleeChance(m) * 100)}%</small>`;
  el.hidden = false;
  const fb = document.querySelector('#touch [data-t="flee"]');
  if (fb) fb.hidden = false;
}
function encAlertHide() {
  ENC.m = null;
  ENC.t = 0;
  const el = $('encalert');
  if (el) el.hidden = true;
  const fb = document.querySelector('#touch [data-t="flee"]');
  if (fb) fb.hidden = true;
}
function encTick(dt) {
  ENC.fleeCd = Math.max(0, ENC.fleeCd - dt);
  if (!ENC.m) return;
  ENC.t -= dt;
  const m = ENC.m;
  if (ENC.t <= 0 || m.dead || m.state !== 'fight' || Math.hypot(m.x - pl.pos.x, m.z - pl.pos.z) > 14) encAlertHide();
}
// the foe a real-time flee runs from: the alerted one, else the nearest fighting foe close by
function fleeTarget() {
  if (ENC.m && !ENC.m.dead && ENC.m.state === 'fight') return ENC.m;
  let best = null,
    bd = 9;
  for (const m of monsters) {
    if (m.dead || m.state !== 'fight' || m.summon) continue;
    const d = Math.hypot(m.x - pl.pos.x, m.z - pl.pos.z);
    if (d < bd) {
      bd = d;
      best = m;
    }
  }
  return best;
}
function fleeNow() {
  if (!running || modal || !P || P.hp <= 0) return false;
  const m = fleeTarget();
  if (!m) {
    toast('There is nothing close by to flee from.');
    return false;
  }
  if (ENC.fleeCd > 0) {
    toast(`Catch your breath: you can try to flee again in ${Math.ceil(ENC.fleeCd)}s.`);
    return false;
  }
  ENC.fleeCd = 4;
  encAlertHide();
  fleeResolve(m);
  return true;
}
addEventListener('keydown', (e) => {
  if (e.repeat || modal || !running) return;
  if (keyIs(e, 'flee', 'KeyF')) fleeNow();
});
