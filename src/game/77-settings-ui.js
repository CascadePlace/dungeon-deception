/* ---------- settings UI (satchel tab + title screen), applying settings live, accessibility wiring ---------- */
// The store and its pure helpers live in 03-settings.js. This fragment builds the panel, applies each setting to
// the renderer, audio, CSS and text, and adds the screen-reader basics (dialog roles, focus, live regions).
MODALS.push('sett');

/* ---- applying settings ---- */
function applyAudioSettings() {
  if (!AC || !MG) return;
  MG.gain.value = 0.55 * SETTINGS.volMaster;
  if (SB) SB.gain.value = SETTINGS.volSfx;
  if (MUSB) MUSB.gain.value = SETTINGS.volMusic;
}
function applyFov() {
  camera.fov = SETTINGS.fov;
  camera.updateProjectionMatrix();
}
// quality drives the pixel-ratio cap and the adaptive-resolution maximum (perfStep in 35-player.js)
function applyQuality() {
  const cap = qualityCap(SETTINGS.quality, window.devicePixelRatio || 1);
  PERF.max = cap;
  PERF.ratio = cap;
  PERF.cool = 3;
  PERF.n = PERF.t = 0;
  renderer.setPixelRatio(cap);
}
function applyBodyFlags() {
  const b = document.body.classList;
  b.toggle('rm', motionReduced());
  b.toggle('hc', !!SETTINGS.highContrast);
  b.toggle('tsz', SETTINGS.textScale !== 1);
  document.documentElement.style.setProperty('--ts', String(SETTINGS.textScale));
}
// plain speech on fixed page text (controls table, lock hint, menu footer): text nodes only, originals kept
const plainOrig = new Map();
const PLAIN_ROOTS = ['#title .keys', '#lockhint', '#menu .card > p.sub', '#pzx', '#ltx'];
function applyPlainStatic() {
  for (const sel of PLAIN_ROOTS)
    for (const root of document.querySelectorAll(sel)) {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!plainOrig.has(n)) plainOrig.set(n, n.nodeValue);
        const o = plainOrig.get(n);
        n.nodeValue = SETTINGS.plainSpeech ? (plainLookup(o) !== o ? plainLookup(o) : plainify(o)) : o;
      }
    }
}
// HTML built by the menus: plain speech on the text between tags only (attributes are left alone)
function plainHtml(h) {
  if (!SETTINGS.plainSpeech) return h;
  return String(h).replace(/(^|>)([^<]+)/g, (m, a, t) => a + plainify(t));
}
const diffLabel = () => DIFF[runDiff()].n + ' difficulty';
function applyDiffChip() {
  let c = $('diffchip');
  const w = document.querySelector('#stats .who');
  if (!c && w && w.firstElementChild) {
    c = document.createElement('span');
    c.id = 'diffchip';
    c.className = 'diffchip';
    w.firstElementChild.after(c);
  }
  if (!c) return;
  const d = runDiff();
  c.hidden = d === 'normal';
  c.textContent = DIFF[d].n;
  c.className = 'diffchip ' + d;
  c.title = diffLabel();
}
// called by applySave: the settings menu then shows the loaded run's difficulty (not recorded as a change)
function diffAdopt() {
  if (!P) return;
  if (!DIFF[P.diff]) P.diff = SETTINGS.difficulty;
  if (!Array.isArray(P.diffLog)) P.diffLog = [];
  if (SETTINGS.difficulty !== P.diff) {
    SETTINGS.difficulty = P.diff;
    saveSettings();
  }
  applyDiffChip();
}
// changing difficulty mid-run is allowed, but recorded in the run (and its save)
function diffChanged(v) {
  if (P && P.diff !== v) {
    const e = { li, from: DIFF[P.diff] ? P.diff : 'normal', to: v };
    for (const p of levelStartP && levelStartP !== P ? [P, levelStartP] : [P]) {
      p.diffLog = (Array.isArray(p.diffLog) ? p.diffLog : []).concat([e]).slice(-20);
      p.diff = v;
    }
    if (levelStartP && (running || titleSave)) save(); // never create a save from the title screen
    if (running) toast(`Difficulty is now ${DIFF[v].n}. The change is noted in this run's record.`);
  }
  const ms = $('mstats');
  if (ms && modal === 'menu') ms.textContent = ms.textContent.replace(/ · \w+ difficulty$/, ' · ' + diffLabel());
  applyDiffChip();
}
onSetting('volMaster', applyAudioSettings);
onSetting('volMusic', applyAudioSettings);
onSetting('volSfx', applyAudioSettings);
onSetting('fov', applyFov);
onSetting('quality', applyQuality);
onSetting('reduceMotion', applyBodyFlags);
onSetting('highContrast', applyBodyFlags);
onSetting('textScale', applyBodyFlags);
onSetting('plainSpeech', () => {
  applyPlainStatic();
  if (modal === 'menu' && mtab !== 'settings') renderMenu();
});
onSetting('cbMinimap', () => {
  if (map && running) drawMini();
});
onSetting('difficulty', diffChanged);
onSetting('keys', () => {
  for (const k in keys) keys[k] = false;
  try {
    if (P && typeof rebuildBar === 'function') rebuildBar();
  } catch (e) {}
});
try {
  const mq = matchMedia('(prefers-reduced-motion: reduce)'),
    f = () => applyBodyFlags();
  if (mq.addEventListener) mq.addEventListener('change', f);
  else if (mq.addListener) mq.addListener(f);
} catch (e) {}
// initAudio creates the buses with the stored volumes; this keeps them in step if it ran before settings loaded
addEventListener('pointerdown', applyAudioSettings, { capture: true, passive: true });

/* ---- colour-blind-safe minimap overlay (Okabe-Ito colours plus distinct shapes); called by drawMini ---- */
const CB_PAL = { lava: '#D55E00', puzzle: '#56B4E9', relic: '#F0E442', secret: '#CC79A7' };
function miniCB(ox, oy, s) {
  if (!SETTINGS.cbMinimap || !map) return;
  const GW = map.GW,
    GH = map.GH,
    c = mctx;
  c.save();
  // lava: vermillion tiles with a dark diagonal hatch
  c.lineWidth = Math.max(1, s * 0.18);
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const i = y * GW + x;
      if (!seen[i] || map.g[i] !== 3) continue;
      const X = ox + x * s,
        Y = oy + y * s,
        S = Math.ceil(s);
      c.fillStyle = CB_PAL.lava;
      c.fillRect(X, Y, S, S);
      c.strokeStyle = '#2a0c00';
      c.beginPath();
      c.moveTo(X, Y + S);
      c.lineTo(X + S, Y);
      c.stroke();
    }
  c.lineWidth = Math.max(1, s * 0.15);
  c.strokeStyle = '#000';
  // puzzles: sky-blue diamonds
  for (const pz of map.puzzles) {
    const i = pz.cell.ty * GW + pz.cell.tx;
    if (pz.solved || !seen[i]) continue;
    const X = ox + (pz.cell.tx + 0.5) * s,
      Y = oy + (pz.cell.ty + 0.5) * s,
      r = Math.max(3.5, s * 0.9);
    c.fillStyle = CB_PAL.puzzle;
    c.beginPath();
    c.moveTo(X, Y - r);
    c.lineTo(X + r, Y);
    c.lineTo(X, Y + r);
    c.lineTo(X - r, Y);
    c.closePath();
    c.fill();
    c.stroke();
  }
  // relics: yellow squares
  for (const o of items3)
    if (o.it.k === 'relic') {
      const X = ox + (o.g.position.x / TILE) * s,
        Y = oy + (o.g.position.z / TILE) * s,
        r = Math.max(3, s * 0.6);
      c.fillStyle = CB_PAL.relic;
      c.fillRect(X - r, Y - r, r * 2, r * 2);
      c.strokeRect(X - r, Y - r, r * 2, r * 2);
    }
  // opened secret doors: reddish-purple rings
  c.strokeStyle = CB_PAL.secret;
  c.lineWidth = Math.max(1.5, s * 0.25);
  for (const sc of map.secrets || [])
    if (sc.open && sc.door) {
      c.beginPath();
      c.arc(ox + (sc.door[0] + 0.5) * s, oy + (sc.door[1] + 0.5) * s, Math.max(3, s * 0.6), 0, 7);
      c.stroke();
    }
  c.restore();
}

/* ---- the settings panel: one HTML builder for the satchel tab ('m') and the title screen ('t') ---- */
const pctS = (v) => Math.round(v * 100) + '%';
const SET_UI = [
  [
    'Audio',
    [
      ['volMaster', 'Master volume', 'range', 0, 1, 0.05, pctS],
      ['volMusic', 'Music volume', 'range', 0, 1, 0.05, pctS],
      ['volSfx', 'Sound effects volume', 'range', 0, 1, 0.05, pctS],
    ],
  ],
  [
    'Controls',
    [
      ['sens', 'Look sensitivity', 'range', 0.5, 2, 0.05, (v) => v.toFixed(2) + '×'],
      ['invertY', 'Invert vertical look', 'check'],
      [
        'holdAttack',
        'Attack button',
        'select',
        [
          [true, 'Hold to keep attacking'],
          [false, 'Click to start or stop'],
        ],
      ],
      ['keys'],
    ],
  ],
  [
    'Video',
    [
      [
        'quality',
        'Graphics quality',
        'select',
        [
          ['auto', 'Auto'],
          ['low', 'Low (fewer particles)'],
          ['medium', 'Medium'],
          ['high', 'High'],
        ],
      ],
      ['fov', 'Field of view', 'range', 60, 90, 1, (v) => v + '°'],
      ['shake', 'Screen shake', 'check'],
    ],
  ],
  [
    'Accessibility',
    [
      [
        'reduceMotion',
        'Reduce motion',
        'select',
        [
          ['auto', 'Follow system setting'],
          ['on', 'On'],
          ['off', 'Off'],
        ],
        'Removes screen shake, hit-pause, camera sway, spinning and sliding effects.',
      ],
      ['flash', 'Damage flash strength', 'range', 0, 1, 0.05, pctS],
      [
        'textScale',
        'Text size',
        'select',
        [
          [1, '100%'],
          [1.25, '125%'],
          [1.5, '150%'],
        ],
      ],
      ['highContrast', 'High-contrast HUD', 'check'],
      [
        'cbMinimap',
        'Colour-blind-safe map',
        'check',
        null,
        'Lava, puzzles, relics and secrets get distinct colours and shapes.',
      ],
      [
        'plainSpeech',
        'Plain speech',
        'check',
        null,
        'Controls, prompts and warnings in plain modern English. Story text keeps its old voice.',
      ],
      ['puzzleAssist', 'Puzzle assist', 'check', null, 'Extra hints and help with puzzles.'],
    ],
  ],
  [
    'Gameplay',
    [
      [
        'difficulty',
        'Difficulty',
        'select',
        [
          ['story', 'Story'],
          ['normal', 'Normal'],
          ['hard', 'Hard'],
        ],
        () =>
          'Story: you take 40% less damage. Hard: you take 30% more damage and new monsters have 15% more health. Saved with your run; changes during a run are recorded.',
      ],
      [
        'encounters',
        'Encounter cards',
        'select',
        [
          ['smart', 'Bosses and new enemy types'],
          ['always', 'Every encounter'],
          ['off', 'Off'],
        ],
      ],
    ],
  ],
];
const REB = { action: null, pfx: '' };
let setStatus = '';
function keyRowsHtml(pfx) {
  const m = SETTINGS.keys || defaultKeys();
  const rows = Object.keys(KEY_ACTIONS).map((id) => {
    const wait = REB.action === id && REB.pfx === pfx;
    return `<div class="kb"><span id="${pfx}-kl-${id}">${esc(KEY_ACTIONS[id][0])}</span><button type="button" class="btn sm${wait ? ' wait' : ''}" data-bind="${id}" aria-labelledby="${pfx}-kl-${id} ${pfx}-kb-${id}" id="${pfx}-kb-${id}">${wait ? 'Press a key… (Esc cancels)' : esc(keyName(m[id]))}</button></div>`;
  });
  const cf = keyConflicts(m);
  return (
    `<div class="srow full"><span class="lbl">Key bindings</span><span class="note">Arrow keys also move. Esc and 1–7 cannot be rebound. Choosing a key that is in use swaps the two.</span></div>` +
    `<div class="keyb">${rows.join('')}</div>` +
    (cf.length
      ? `<p class="sstat bad">Conflicts: ${cf.map((c) => esc(keyName(c.code)) + ' (' + c.actions.map((a) => KEY_ACTIONS[a][0]).join(', ') + ')').join('; ')}</p>`
      : '') +
    `<div class="btns"><button type="button" class="btn sm" data-sreset="keys">Reset keys to defaults</button></div>`
  );
}
function settingsHtml(pfx) {
  pfx = pfx || 'm';
  let h = `<div class="setp" id="${pfx}-setp">`;
  for (const [grp, rows] of SET_UI) {
    h += `<fieldset><legend>${grp}</legend>`;
    for (const r of rows) {
      if (typeof r === 'function') {
        h += r(pfx); // a custom row (the Voice section's voice picker and Test button)
        continue;
      }
      const [k, label, type, a, b, step, fmt] = r;
      if (k === 'keys') {
        h += keyRowsHtml(pfx);
        continue;
      }
      const id = `${pfx}-s-${k}`,
        v = SETTINGS[k];
      let note = type === 'range' ? '' : b;
      if (typeof note === 'function') note = note();
      const nid = note ? ` aria-describedby="${id}-n"` : '';
      if (type === 'range')
        h += `<div class="srow"><label for="${id}">${label}</label><input type="range" id="${id}" data-set="${k}" min="${a}" max="${b}" step="${step}" value="${v}" aria-valuetext="${esc(fmt(v))}"><output for="${id}" id="${id}-o">${esc(fmt(v))}</output></div>`;
      else if (type === 'check')
        h += `<div class="srow"><label for="${id}">${label}</label><input type="checkbox" id="${id}" data-set="${k}"${v ? ' checked' : ''}${nid}><span></span></div>`;
      else
        h += `<div class="srow"><label for="${id}">${label}</label><select id="${id}" data-set="${k}"${nid}>${a.map(([ov, ol]) => `<option value="${ov}"${String(ov) === String(v) ? ' selected' : ''}>${ol}</option>`).join('')}</select><span></span></div>`;
      if (note) h += `<p class="note" id="${id}-n">${esc(note)}</p>`;
    }
    h += '</fieldset>';
  }
  h += `<p class="sstat" id="${pfx}-sstat" role="status" aria-live="polite">${esc(setStatus)}</p>`;
  h += `<div class="btns"><button type="button" class="btn sm" data-sreset="all">Reset all settings</button></div></div>`;
  return h;
}
// re-render the visible panel, keeping keyboard focus on the same control
function refreshSettings() {
  const a = document.activeElement,
    sel =
      a && a.dataset
        ? a.dataset.set
          ? `[data-set="${a.dataset.set}"]`
          : a.dataset.bind
            ? `[data-bind="${a.dataset.bind}"]`
            : a.dataset.sreset
              ? `[data-sreset="${a.dataset.sreset}"]`
              : ''
        : '';
  let box = null;
  if (modal === 'sett') box = $('settb');
  else if (modal === 'menu' && mtab === 'settings') box = $('mbody');
  if (!box) return;
  box.innerHTML = settingsHtml(box.id === 'settb' ? 't' : 'm');
  if (sel) {
    const f = box.querySelector(sel);
    if (f) f.focus({ preventScroll: true });
  }
}
function settingValue(el) {
  const k = el.dataset.set;
  if (el.type === 'checkbox') return el.checked;
  if (el.type === 'range') return Number(el.value);
  if (k === 'holdAttack') return el.value === 'true';
  if (k === 'textScale') return Number(el.value);
  return el.value;
}
function onSettingInput(e) {
  const el = e.target;
  if (!el || !el.dataset || !el.dataset.set) return;
  const k = el.dataset.set;
  if (!setSetting(k, settingValue(el))) return;
  if (el.type === 'range') {
    const row = SET_UI.flatMap((g) => g[1]).find((r) => r[0] === k),
      t = row[6](SETTINGS[k]),
      o = $(el.id + '-o');
    if (o) o.textContent = t;
    el.setAttribute('aria-valuetext', t);
  }
}
document.addEventListener('input', onSettingInput);
document.addEventListener('change', onSettingInput);
function announce(msg) {
  setStatus = msg;
  for (const id of ['m-sstat', 't-sstat']) if ($(id)) $(id).textContent = msg;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-bind],[data-sreset]');
  if (!b || !b.closest('.setp')) return;
  if (b.dataset.bind) {
    REB.action = REB.action === b.dataset.bind ? null : b.dataset.bind;
    REB.pfx = b.closest('.setp').id.slice(0, 1);
    announce(REB.action ? `Press a key for ${KEY_ACTIONS[REB.action][0]}, or Esc to cancel.` : 'Cancelled.');
  } else if (b.dataset.sreset === 'keys') {
    REB.action = null;
    setSetting('keys', defaultKeys());
    announce('Keys reset to defaults.');
  } else if (b.dataset.sreset === 'all') {
    REB.action = null;
    const d = SETTINGS.difficulty;
    resetSettings(Object.keys(SETTING_DEFS).filter((k) => k !== 'difficulty')); // difficulty belongs to the run
    if (d !== SETTINGS.difficulty) setSetting('difficulty', d);
    announce('All settings reset to defaults (difficulty kept).');
  }
  refreshSettings();
});
// while waiting for a key, swallow it before any game handler sees it
addEventListener(
  'keydown',
  (e) => {
    if (!REB.action) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    const id = REB.action;
    if (e.code === 'Escape') {
      REB.action = null;
      announce('Cancelled.');
    } else if (!keyCodeOk(e.code)) announce(`${keyName(e.code)} cannot be bound. Press another key, or Esc to cancel.`);
    else {
      REB.action = null;
      const other = bindKey(id, e.code);
      announce(
        other
          ? `${KEY_ACTIONS[id][0]}: ${keyName(e.code)}. ${KEY_ACTIONS[other][0]} was using it and now uses ${keyName(SETTINGS.keys[other])}.`
          : `${KEY_ACTIONS[id][0]}: ${keyName(e.code)}.`,
      );
    }
    refreshSettings();
  },
  { capture: true },
);

/* ---- the title screen's settings dialog ---- */
(() => {
  const d = document.createElement('div');
  d.id = 'sett';
  d.className = 'modal';
  d.hidden = true;
  d.innerHTML =
    '<div class="card wide"><div class="mhead"><h2 id="sett-h">Settings</h2><button type="button" class="btn sm" id="settx">Back</button></div><div id="settb"></div><p class="sub">Esc to go back. Settings are saved on this device and apply at once.</p></div>';
  document.body.appendChild(d);
  const btns = document.querySelector('#title .btns');
  if (btns) {
    const b = document.createElement('button');
    b.id = 'bset';
    b.type = 'button';
    b.className = 'btn';
    b.textContent = 'Settings';
    btns.appendChild(b);
    b.onclick = openSettings;
  }
  $('settx').onclick = closeSettings;
  const tabs = $('mtabs');
  if (tabs) {
    const t = document.createElement('button');
    t.dataset.a = 'tab:settings';
    t.textContent = 'Settings';
    tabs.appendChild(t);
  }
})();
let settFrom = 'title';
function openSettings() {
  settFrom = modal || 'title';
  REB.action = null;
  setStatus = '';
  $('settb').innerHTML = settingsHtml('t');
  openModal('sett');
  const f = $('settb').querySelector('input,select,button');
  if (f) f.focus({ preventScroll: true });
}
function closeSettings() {
  REB.action = null;
  openModal(settFrom === 'sett' ? 'title' : settFrom);
  const b = $('bset');
  if (b && modal === 'title') b.focus({ preventScroll: true });
}
// keydown in 75-input.js: should Enter/Space/arrows go to the focused control instead of the game?
function uiKeyTarget() {
  if (modal !== 'menu' && modal !== 'sett') return false;
  const a = document.activeElement;
  return !!(a && a.closest && a.closest('#menu,#sett') && a.matches('button,input,select,a[href]'));
}

/* ---- screen-reader basics: dialog roles, focus in and back out, live regions, tabs ---- */
let a11yPrev = null;
function a11yInit() {
  for (const id of MODALS) {
    const m = $(id);
    if (!m) continue;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    const h = m.querySelector('h1,h2');
    if (h) {
      if (!h.id) h.id = id + '-h';
      m.setAttribute('aria-labelledby', h.id);
    }
  }
  for (const id of ['toasts', 'hint', 'lore']) if ($(id)) $(id).setAttribute('aria-live', 'polite');
  const tabs = $('mtabs');
  if (tabs) {
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Satchel sections');
    for (const b of tabs.children) {
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', 'mbody');
      b.setAttribute('aria-selected', 'false');
    }
  }
  if ($('mbody')) $('mbody').setAttribute('role', 'tabpanel');
}
// called at the end of openModal(id) and closeModal() (id null)
function a11yModal(id) {
  if (id) {
    const a = document.activeElement;
    if (!a11yPrev && a && !(a.closest && a.closest('.modal'))) a11yPrev = a;
    setTimeout(() => {
      const box = $(id);
      if (modal !== id || !box || box.contains(document.activeElement)) return;
      const vis = (el) => !el.disabled && !el.hidden && el.offsetParent !== null;
      const f =
        [...box.querySelectorAll('[aria-selected="true"],.btn.ember')].find(vis) ||
        [...box.querySelectorAll('button,input,select,[tabindex]:not([tabindex="-1"])')].find(vis);
      if (f) f.focus({ preventScroll: true });
    }, 0);
  } else {
    const p = a11yPrev;
    a11yPrev = null;
    if (p && p.isConnected && p !== document.body && typeof p.focus === 'function') p.focus({ preventScroll: true });
    else if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur)
      document.activeElement.blur();
  }
}

a11yInit();
applyBodyFlags();
applyFov();
applyQuality();
applyPlainStatic();
applyDiffChip();
