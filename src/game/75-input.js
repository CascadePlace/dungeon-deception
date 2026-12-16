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
  if (BLOCK.includes(c)) e.preventDefault();
  keys[c] = true;
  if (modal === 'title') {
    if (c === 'Enter' && !e.repeat) $('bnew').click();
    return;
  }
  if (modal === 'enc') {
    if (e.repeat) return;
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'KeyB') chooseBattle();
    else if (c === 'KeyF' || c === 'Escape') chooseFlee();
    return;
  }
  if (modal === 'loot') {
    if (e.repeat) return;
    if (c === 'Enter' || c === 'NumpadEnter') takeAll();
    else if (c === 'Escape') {
      lootCtx = null;
      closeModal();
    }
    return;
  }
  if (modal === 'puz') {
    if (/^Digit[1-7]$/.test(c) && puzCtx && puzCtx.pick) puzCtx.pick(+c.slice(5) - 1);
    else if (c === 'Escape') closeModal();
    return;
  }
  if (modal === 'menu') {
    if (c === 'Escape') closeModal();
    return;
  }
  if (modal === 'endc') {
    if ((c === 'Enter' || c === 'NumpadEnter') && !e.repeat) $('endbtn').click();
    return;
  }
  if (!running || e.repeat) return;
  if (c === 'ShiftLeft' || c === 'ShiftRight') pl.jumpQ = true;
  else if ((c === 'Enter' || c === 'NumpadEnter') && focus) {
    initAudio();
    focus.act();
  } else if (/^Digit[1-6]$/.test(c)) {
    const id = ATT_ORDER[+c.slice(5) - 1];
    if (P.learned.includes(id)) {
      P.attack = id;
      rebuildBar();
      toast(ATT[id].n + ' ready.');
    } else toast(`${ATT[id].n} is not yet learnt (level ${ATT[id].lv}).`);
  } else if (c === 'KeyQ') P.techs.includes('parry') ? useTech('parry') : toast('Parry is learnt at level 2.');
  else if (c === 'KeyE') P.techs.includes('mend') ? useTech('mend') : toast('Elven Mend is learnt at level 4.');
  else if (c === 'KeyR') P.techs.includes('iron') ? useTech('iron') : toast('Iron Skin is learnt at level 6.');
  else if (spellByKey(c)) {
    initAudio();
    castSpell(spellByKey(c));
  } else if (c === 'KeyT') toggleTorch();
  else if (c === 'KeyP') drink();
  else if (c === 'Escape') {
    mtab = 'combat';
    openModal('menu');
    renderMenu();
  }
});
addEventListener('keyup', (e) => {
  keys[e.code] = false;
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
function reqLock(probe) {
  if (locked || lockFailed || document.body.classList.contains('touch') || !cv.requestPointerLock) return;
  lockProbe = !!probe;
  try {
    const r = cv.requestPointerLock();
    if (r && r.catch)
      r.catch(() => {
        if (probe) failLock();
      });
  } catch (e) {
    if (probe) failLock();
  }
  if (probe)
    setTimeout(() => {
      if (lockProbe && !locked) failLock();
    }, 700);
}
function failLock() {
  if (lockFailed) return;
  lockFailed = true;
  lockProbe = false;
  toast('Mouse look is upon thee: move the mouse to turn, and push the cursor to the screen’s edge to keep turning.');
}
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === cv;
  if (locked) lockProbe = false;
});
document.addEventListener('pointerlockerror', () => {
  if (lockProbe) failLock();
});
addEventListener('mousemove', (e) => {
  if (!running || modal) {
    edgeX = 0;
    return;
  }
  if (locked || lockFailed) {
    pl.yaw -= (e.movementX || 0) * SENS;
    camPitch = clamp(camPitch + (e.movementY || 0) * SENS * 0.8, -0.45, 0.6);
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
    mouseHeld = true;
    tryAttack(P.attack, false);
  }
});
let tdrag = null;
cv.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') tdrag = [e.pointerId, e.clientX, e.clientY];
});
addEventListener('pointermove', (e) => {
  if (!tdrag || e.pointerId !== tdrag[0]) return;
  if (running && !modal) {
    pl.yaw -= (e.clientX - tdrag[1]) * 0.006;
    camPitch = clamp(camPitch + (e.clientY - tdrag[2]) * 0.004, -0.45, 0.6);
  }
  tdrag[1] = e.clientX;
  tdrag[2] = e.clientY;
});
addEventListener('pointerup', (e) => {
  if (tdrag && e.pointerId === tdrag[0]) tdrag = null;
});
addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseHeld = false;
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
$('bnew').onclick = () => {
  initAudio();
  P = newPlayer();
  runSeed = (Math.random() * 1e9) >>> 0;
  pl.fuel = 0;
  pl.torchLit = false;
  closeModal();
  startLevel(0);
};
$('bcont').onclick = () => {
  initAudio();
  const s = loadSave();
  closeModal();
  if (s) {
    P = s.P;
    runSeed = s.seed;
    startLevel(s.li);
  } else startLevel(0);
};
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
    mouseHeld = true;
    tryAttack(P.attack, false);
    const up = () => {
      mouseHeld = false;
      b.removeEventListener('pointerup', up);
    };
    b.addEventListener('pointerup', up);
  } else if (t === 'spell') castSpell(spellSel);
  else if (t === 'jump') pl.jumpQ = true;
  else if (t === 'use' && focus) focus.act();
});
