/* ---------- input ---------- */
const BLOCK = [
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'Enter',
  'NumpadEnter',
  'ShiftLeft',
  'ShiftRight',
];
addEventListener('keydown', (e) => {
  const c = e.code;
  // in the satchel and settings, Enter/Space/arrows keep their native meaning on focused controls
  if (BLOCK.includes(c) && !(typeof uiKeyTarget === 'function' && uiKeyTarget())) e.preventDefault();
  keys[kcode(e)] = true;
  if (modal === 'sett') {
    if (c === 'Escape' && !e.repeat) closeSettings();
    return;
  }
  if (modal === 'title' || modal === 'confirm') {
    if (!e.repeat) titleKey(c);
    return;
  }
  if (modal === 'enc') {
    if (e.repeat) return;
    if ((c === 'Enter' || c === 'NumpadEnter' || c === 'Space') && modalKeyNav('enc', c)) return;
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'KeyB') chooseBattle();
    else if (c === 'KeyF') chooseFlee();
    return;
  }
  if (modal === 'loot') {
    if (e.repeat) return;
    if (modalKeyNav('loot', c)) return;
    if (c === 'Enter' || c === 'NumpadEnter') takeAll();
    else if (c === 'Escape') leaveLoot();
    return;
  }
  if (modal === 'puz') {
    if (puzCtx && puzCtx.key && !e.repeat && puzCtx.key(c)) return;
    if (/^Digit[1-9]$/.test(c) && puzCtx && puzCtx.pick) puzCtx.pick(+c.slice(5) - 1);
    else if (c === 'Escape') closeModal();
    else if (!e.repeat) modalKeyNav('puz', c);
    return;
  }
  if (modal === 'menu') {
    if (c === 'Escape' && !justPaused()) closeModal();
    return;
  }
  if (modal === 'shop') {
    if (!e.repeat && !modalKeyNav('shop', c) && typeof shopKey === 'function') shopKey(c);
    return;
  }
  if (modal === 'endc') {
    if (e.repeat || modalKeyNav('endc', c)) return;
    if (c === 'Enter' || c === 'NumpadEnter') $('endbtn').click();
    return;
  }
  if (!running || e.repeat) return;
  const g = kcode(e); // remapped keys arrive as their default code (03-settings.js)
  if (g === 'ShiftLeft' || g === 'ShiftRight') pl.jumpQ = true;
  else if ((g === 'Enter' || g === 'NumpadEnter') && focus) {
    initAudio();
    focus.act();
  } else if (/^Digit[1-6]$/.test(c)) {
    const id = ATT_ORDER[+c.slice(5) - 1];
    if (P.learned.includes(id)) {
      P.attack = id;
      rebuildBar();
      toast(ATT[id].n + ' ready.');
    } else toast(`${ATT[id].n} is not yet learnt (level ${ATT[id].lv}).`);
  } else if (g === 'KeyQ') P.techs.includes('parry') ? useTech('parry') : toast('Parry is learnt at level 2.');
  else if (g === 'KeyE') P.techs.includes('mend') ? useTech('mend') : toast('Elven Mend is learnt at level 4.');
  else if (g === 'KeyR') P.techs.includes('iron') ? useTech('iron') : toast('Iron Skin is learnt at level 6.');
  else if (spellByKey(g)) {
    initAudio();
    castSpell(spellByKey(g));
  } else if (g === 'KeyT') toggleTorch();
  else if (g === 'KeyP') drink();
  else if (c === 'Escape') {
    mtab = 'combat';
    openModal('menu');
    renderMenu();
  }
});
addEventListener('keyup', (e) => {
  keys[kcode(e)] = false;
  if (e.key === 'Shift') {
    keys.ShiftLeft = keys.ShiftRight = false;
  }
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  mouseHeld = false;
  joyEnd();
});
// mobile joystick: drag the knob; distance from the centre sets speed, direction sets heading/strafe
const joy = { x: 0, y: 0, id: null, cx: 0, cy: 0 },
  JOY_R = 48;
function joySet(px, py) {
  let dx = px - joy.cx,
    dy = py - joy.cy;
  const d = Math.hypot(dx, dy);
  if (d > JOY_R) {
    dx *= JOY_R / d;
    dy *= JOY_R / d;
  }
  $('joyk').style.transform = `translate(${dx}px,${dy}px)`;
  const m = Math.min(1, d / JOY_R);
  if (m < 0.18 || !d) {
    joy.x = joy.y = 0;
  } else {
    const s = (m - 0.18) / 0.82;
    joy.x = (dx / d) * s;
    joy.y = (-dy / d) * s;
  }
}
function joyEnd() {
  joy.id = null;
  joy.x = joy.y = 0;
  const k = $('joyk');
  if (k) k.style.transform = '';
  const j = $('joy');
  if (j) j.classList.remove('on');
}
$('joy').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  initAudio();
  const r = $('joy').getBoundingClientRect();
  joy.cx = r.left + r.width / 2;
  joy.cy = r.top + r.height / 2;
  joy.id = e.pointerId;
  try {
    $('joy').setPointerCapture(e.pointerId);
  } catch (_) {}
  $('joy').classList.add('on');
  joySet(e.clientX, e.clientY);
});
$('joy').addEventListener('pointermove', (e) => {
  if (e.pointerId === joy.id) {
    e.preventDefault();
    joySet(e.clientX, e.clientY);
  }
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) =>
  $('joy').addEventListener(ev, (e) => {
    if (e.pointerId === joy.id) joyEnd();
  }),
);
const cv = renderer.domElement,
  SENS = 0.0024;
// look sensitivity (0.5..2) and invert-Y from settings
const lookSens = () => (typeof getSetting === 'function' ? getSetting('sens') : 1),
  lookInv = () => (typeof getSetting === 'function' && getSetting('invertY') ? -1 : 1),
  holdAtk = () => (typeof getSetting === 'function' ? getSetting('holdAttack') !== false : true);
function reqLock(probe) {
  if (locked || lockFailed || document.body.classList.contains('touch') || !cv.requestPointerLock) return;
  lockProbe = !!probe;
  try {
    const r = cv.requestPointerLock();
    if (r && r.catch)
      r.catch(() => {
        if (probe) lockRefused();
      });
  } catch (e) {
    if (probe) lockRefused();
  }
  if (probe)
    setTimeout(() => {
      if (lockProbe && !locked) lockRefused();
    }, 700);
}
// a refusal is permanent only if the lock has never worked (e.g. an iframe without allow-pointer-lock);
// otherwise (Chrome refuses for about 1s after Esc) the next click simply tries again
let lockEver = false;
function lockRefused() {
  lockProbe = false;
  if (!lockEver) failLock();
}
function failLock() {
  if (lockFailed) return;
  lockFailed = true;
  lockProbe = false;
  toast('Mouse look is upon thee: move the mouse to turn, and push the cursor to the screen’s edge to keep turning.');
}
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === cv;
  if (locked) {
    lockProbe = false;
    lockEver = true;
    lockFailed = false; // edge-turning is only for when the lock does not work
    edgeX = 0;
  }
});
document.addEventListener('pointerlockerror', () => {
  if (lockProbe) lockRefused();
});
addEventListener('mousemove', (e) => {
  if (!running || modal) {
    edgeX = 0;
    return;
  }
  if (locked || lockFailed) {
    pl.yaw -= (e.movementX || 0) * SENS * lookSens();
    camPitch = clamp(camPitch + (e.movementY || 0) * SENS * 0.8 * lookSens() * lookInv(), -0.45, 0.6);
  }
  if (lockFailed && !locked) {
    const w = innerWidth;
    edgeX = e.clientX < w * 0.05 ? -1 : e.clientX > w * 0.95 ? 1 : 0;
  }
});
document.addEventListener('mouseleave', () => {
  edgeX = 0;
});
cv.addEventListener('mousedown', (e) => {
  if (e.button === 0 && running && !modal) {
    initAudio();
    if (!locked && !lockFailed && !document.body.classList.contains('touch')) {
      reqLock(true);
      return;
    }
    mouseHeld = holdAtk() ? true : !mouseHeld; // toggle mode: a click starts or stops attacking
    if (mouseHeld) tryAttack(P.attack, false);
  }
});
let tdrag = null;
cv.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') tdrag = [e.pointerId, e.clientX, e.clientY];
});
addEventListener('pointermove', (e) => {
  if (!tdrag || e.pointerId !== tdrag[0]) return;
  if (running && !modal) {
    pl.yaw -= (e.clientX - tdrag[1]) * 0.006 * lookSens();
    camPitch = clamp(camPitch + (e.clientY - tdrag[2]) * 0.004 * lookSens() * lookInv(), -0.45, 0.6);
  }
  tdrag[1] = e.clientX;
  tdrag[2] = e.clientY;
});
addEventListener('pointerup', (e) => {
  if (tdrag && e.pointerId === tdrag[0]) tdrag = null;
});
addEventListener('mouseup', (e) => {
  if (e.button === 0 && holdAtk()) mouseHeld = false;
});
addEventListener('mousedown', (e) => {
  if (e.button !== 2 || !running) return;
  if (modal === 'menu') closeModal();
  else if (!modal) {
    openModal('menu');
    renderMenu();
  }
});
addEventListener('contextmenu', (e) => e.preventDefault());
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) {
  document.body.classList.add('touch');
  $('touch').hidden = false;
}
$('touch').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  e.preventDefault();
  initAudio();
  if (b.dataset.k) {
    keys[b.dataset.k] = true;
    const up = () => {
      keys[b.dataset.k] = false;
      b.removeEventListener('pointerup', up);
      b.removeEventListener('pointercancel', up);
      b.removeEventListener('pointerleave', up);
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('pointerleave', up);
    return;
  }
  const t = b.dataset.t;
  if (modal === 'enc' && t === 'use') {
    chooseBattle();
    return;
  }
  if (modal === 'loot' && t === 'use') {
    takeAll();
    return;
  }
  if (t === 'menu') {
    if (modal === 'menu') closeModal();
    else if (!modal && running) {
      openModal('menu');
      renderMenu();
    }
    return;
  }
  if (modal || !running) return;
  if (t === 'atk') {
    const hold = holdAtk();
    mouseHeld = hold ? true : !mouseHeld;
    if (mouseHeld) tryAttack(P.attack, false);
    if (!hold) return;
    const up = () => {
      mouseHeld = false;
      b.removeEventListener('pointerup', up);
      b.removeEventListener('pointercancel', up);
      b.removeEventListener('pointerleave', up);
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('pointerleave', up);
  } else if (t === 'spell') castSpell(spellSel);
  else if (t === 'jump') pl.jumpQ = true;
  else if (t === 'use' && focus) focus.act();
});
