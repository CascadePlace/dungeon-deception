/* ---------- title screen (New Game / Continue), overwrite confirmation, pause ---------- */
MODALS.push('confirm');
let titleSave = null;
// called by boot: when a save exists, Continue comes first, takes the primary style and the keyboard focus
function setTitleSave(s) {
  titleSave = s || null;
  const c = $('bcont'),
    n = $('bnew');
  if (!n.dataset.label) n.dataset.label = n.textContent;
  c.hidden = !titleSave;
  if (titleSave) c.textContent = 'Continue: ' + levelDef(titleSave.li).n + (titleSave.cp ? ' (checkpoint)' : '');
  n.textContent = titleSave ? 'New game' : n.dataset.label;
  c.classList.toggle('ember', !!titleSave);
  n.classList.toggle('ember', !titleSave);
}
const modalButtons = (id) => [...$(id).querySelectorAll('button')].filter((b) => !b.hidden && !b.disabled);
function focusTitle() {
  const b = modal === 'confirm' ? $('cfn') : titleSave ? $('bcont') : $('bnew');
  try {
    b.focus({ preventScroll: true });
  } catch (e) {}
}
// keyboard on the title and confirm cards: Enter activates the focused button, arrows move between buttons
function titleKey(c) {
  const bs = modalButtons(modal),
    i = bs.indexOf(document.activeElement);
  if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') {
    if (i >= 0) bs[i].click();
    else {
      focusTitle();
      document.activeElement && document.activeElement.click();
    }
  } else if (c === 'Escape' && modal === 'confirm') cancelNewGame();
  else if (/^Arrow/.test(c) && bs.length) {
    const d = c === 'ArrowLeft' || c === 'ArrowUp' ? -1 : 1;
    bs[(i < 0 ? 0 : i + d + bs.length) % bs.length].focus({ preventScroll: true });
  }
}
function askNewGame() {
  if (!readSave()) return newGame();
  $('cfq').textContent =
    `This will overwrite your saved game (${levelDef(titleSave ? titleSave.li : 0).n}). This cannot be undone.`;
  openModal('confirm');
  focusTitle();
}
function cancelNewGame() {
  openModal('title');
  focusTitle();
}
function newGame() {
  initAudio();
  // without a save, the level behind the title is already a fresh run: keep its seed so it is reused
  if (titleSave || readSave()) runSeed = (Math.random() * 1e9) >>> 0;
  titleSave = null;
  P = newPlayer();
  if (typeof runStartHook === 'function') runStartHook(P, 'normal'); // Ironman, legacy perks, curses (78-meta.js)
  pl.fuel = 0;
  pl.torchLit = false;
  closeModal();
  startLevel(0);
}
function continueGame() {
  initAudio();
  const s = readSave(); // same validated path as boot
  closeModal();
  if (!s) return newGame();
  applySave(s);
  startLevel(s.li);
  if (s.cp && typeof cpRestore === 'function') cpRestore(s.cp); // resume mid-level
}
$('bnew').onclick = askNewGame;
$('bcont').onclick = continueGame;
$('cfy').onclick = newGame;
$('cfn').onclick = cancelNewGame;

// pause: open the satchel menu (the game holds still while a modal is open)
let pausedAt = -1e9;
function pauseGame() {
  if (!running || modal || !P || P.hp <= 0) return false;
  mtab = 'combat';
  openModal('menu');
  renderMenu();
  pausedAt = performance.now();
  return true;
}
// the same Esc that released the pointer lock can also arrive as a keydown in some browsers: do not close at once
const justPaused = () => performance.now() - pausedAt < 300;
let hadLock = false;
document.addEventListener('pointerlockchange', () => {
  const now = document.pointerLockElement === cv;
  if (hadLock && !now) pauseGame(); // Esc in Chrome releases the lock without a keydown
  hadLock = now;
});
addEventListener('blur', () => pauseGame());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseGame();
});
cv.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  pauseGame();
  showFatal(
    'The graphics were interrupted',
    'Your browser lost the 3D graphics context. Waiting for it to come back… If nothing happens, reload the page; your progress from the start of this level is saved.',
  );
});
cv.addEventListener('webglcontextrestored', () => {
  fatalShown = false;
  $('loading').hidden = true;
});
