/* ---------- photo mode: F9 or ` (backquote), or the satchel's Photo button. Pauses the game, hides the HUD, gives
   a free orbit camera (drag to turn, wheel or pinch to zoom) and saves a PNG of the renderer canvas. Esc exits. ---------- */
MODALS.push('photo');
const PHOTO = { yaw: 0, pitch: 0.35, dist: 5, from: null, ptr: new Map(), pinch: 0 };
(() => {
  const d = document.createElement('div');
  d.id = 'photo';
  d.className = 'photo';
  d.hidden = true;
  d.innerHTML =
    '<div class="photobar plate"><span>Photo mode: drag to orbit, wheel or pinch to zoom.</span><button type="button" class="btn sm ember" id="phsave">Save picture (PNG)</button><button type="button" class="btn sm" id="phx">Exit (Esc)</button></div>';
  document.body.appendChild(d);
  const hd = document.querySelector('#menu .mhead');
  if (hd) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn sm';
    b.id = 'mphoto';
    b.textContent = 'Photo mode';
    hd.insertBefore(b, hd.lastElementChild);
    b.onclick = () => photoEnter();
  }
})();
function photoEnter() {
  if (!running || !map || !P || P.hp <= 0 || (modal && modal !== 'menu')) return false;
  PHOTO.from = modal;
  const tx = pl.pos.x,
    ty = pl.pos.y + 1.2,
    tz = pl.pos.z,
    dx = camera.position.x - tx,
    dy = camera.position.y - ty,
    dz = camera.position.z - tz;
  PHOTO.dist = clamp(Math.hypot(dx, dy, dz), 1.5, 14);
  PHOTO.yaw = Math.atan2(dx, dz);
  PHOTO.pitch = clamp(Math.asin(clamp(dy / PHOTO.dist, -1, 1)), -0.3, 1.35);
  openModal('photo');
  document.body.classList.add('photomode');
  $('hud').hidden = true;
  return true;
}
function photoExit() {
  if (modal !== 'photo') return;
  document.body.classList.remove('photomode');
  $('hud').hidden = !running;
  if (PHOTO.from === 'menu') {
    openModal('menu');
    renderMenu();
  } else closeModal();
}
// called from frame() in place of updateCamera while photo mode is open
function photoCam() {
  if (modal !== 'photo') return false;
  const tx = pl.pos.x,
    ty = pl.pos.y + 1.2,
    tz = pl.pos.z,
    c = Math.cos(PHOTO.pitch);
  camera.position.set(
    tx + Math.sin(PHOTO.yaw) * c * PHOTO.dist,
    Math.min(WH * 3, ty + Math.sin(PHOTO.pitch) * PHOTO.dist),
    tz + Math.cos(PHOTO.yaw) * c * PHOTO.dist,
  );
  camera.lookAt(tx, ty, tz);
  return true;
}
function photoSave() {
  try {
    photoCam();
    renderer.render(scene, camera); // render now so the drawing buffer holds this frame for toDataURL
    const url = renderer.domElement.toDataURL('image/png'),
      a = document.createElement('a');
    a.href = url;
    a.download = 'dungeon-deception-' + dayKey() + '-' + Date.now().toString(36) + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (typeof emitGame === 'function') emitGame('photo');
    return url;
  } catch (e) {
    console.error(e);
    return null;
  }
}
$('phsave').onclick = photoSave;
$('phx').onclick = photoExit;
const ph = $('photo');
ph.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  PHOTO.ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try {
    ph.setPointerCapture(e.pointerId);
  } catch (er) {}
});
ph.addEventListener('pointermove', (e) => {
  const p = PHOTO.ptr.get(e.pointerId);
  if (!p) return;
  if (PHOTO.ptr.size >= 2) {
    const [a, b] = [...PHOTO.ptr.values()],
      d0 = Math.hypot(a.x - b.x, a.y - b.y);
    p.x = e.clientX;
    p.y = e.clientY;
    const d1 = Math.hypot(a.x - b.x, a.y - b.y);
    if (d0 > 0) PHOTO.dist = clamp(PHOTO.dist * (d0 / Math.max(1, d1)), 1.5, 14);
    return;
  }
  PHOTO.yaw -= (e.clientX - p.x) * 0.008;
  PHOTO.pitch = clamp(PHOTO.pitch + (e.clientY - p.y) * 0.006, -0.3, 1.35);
  p.x = e.clientX;
  p.y = e.clientY;
});
const phUp = (e) => PHOTO.ptr.delete(e.pointerId);
ph.addEventListener('pointerup', phUp);
ph.addEventListener('pointercancel', phUp);
ph.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    PHOTO.dist = clamp(PHOTO.dist * Math.exp(e.deltaY * 0.0012), 1.5, 14);
  },
  { passive: false },
);
document.addEventListener(
  'keydown',
  (e) => {
    const k = e.code;
    if (modal === 'photo') {
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (k === 'Escape' || k === 'F9' || k === 'Backquote') photoExit();
      else if (k === 'Enter' || k === 'KeyP') photoSave();
      return;
    }
    if ((k === 'F9' || k === 'Backquote') && !e.repeat && (!modal || modal === 'menu')) {
      if (photoEnter()) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }
  },
  true,
);
