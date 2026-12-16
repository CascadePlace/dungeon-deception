/* ---------- level flow ---------- */
let previewOf = null; // { li, seed } of the level built behind the title screen, reused by New Game / Continue
function startLevel(i, preview) {
  const reuse = !preview && map && world && previewOf && previewOf.li === i && previewOf.seed === runSeed;
  previewOf = preview ? { li: i, seed: runSeed } : null;
  li = i;
  def = levelDef(i);
  if (!reuse) {
    clearWorld();
    map = buildMap(def, (runSeed * 31 + i * 7919) >>> 0);
    buildWorld();
  }
  if (typeof seedLevel === 'function') seedLevel(); // seeded runtime streams, item roll seeds (78-meta.js)
  pl.pos.set(map.start.x, 0, map.start.z);
  pl.safe = null;
  pl.lastHole = null;
  pl.yaw = map.start.yaw;
  pl.vy = 0;
  pl.onGround = true;
  pl.animT = 0;
  pl.hitQ = [];
  pl.cd = {};
  pl.tcd = {};
  pl.dashT = pl.kbT = pl.boostT = pl.parryT = pl.ironT = pl.mendT = 0;
  pl.invT = 1;
  if (!def.dark && pl.torchLit && !wieldsTorch()) pl.torchLit = false;
  if (def.dark && pl.fuel > 0) pl.torchLit = true;
  camInit = false;
  focus = null;
  spellsLevelStart();
  P.hp = maxHp();
  levelStartP = JSON.parse(JSON.stringify(P));
  cpCur = null; // a new level (or a retry) drops the mid-level checkpoint
  stats = { kills: 0, secrets: 0, coins0: P.coins, t0: performance.now() };
  if (typeof objLevelStart === 'function') objLevelStart();
  hemi.intensity = (def.dark ? 0.05 : 0.34) * LIGHT_K;
  scene.fog.color.setHex(def.dark ? 0x000000 : 0x080605);
  scene.background.setHex(def.dark ? 0x000000 : 0x050302);
  scene.fog.near = def.dark ? 1.5 : 5;
  scene.fog.far = def.dark ? 21 : 44;
  hemi.color.setHex(0x9a8468);
  hemi.groundColor.setHex(0x1a120c);
  pool.forEach((l) => l.color.setHex(0xff8a3a));
  if (typeof applyTheme === 'function') {
    try {
      applyTheme();
    } catch (e) {
      console.error(e);
    }
  }
  applyLook();
  rebuildBar();
  if (preview) return;
  running = true;
  if (typeof cpNext !== 'undefined') cpNext = null;
  save();
  $('hud').hidden = false;
  const b = $('banner');
  b.hidden = true;
  $('bn1').textContent = ((o) => (o ? 'The ' + o + ' Labyrinth' : 'Labyrinth ' + (i + 1)))(
    ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth'][i],
  );
  $('bn2').textContent = def.n;
  $('bn3').textContent = def.dark
    ? 'A lightless labyrinth. Kindle a torch with T, and take burning torches from the walls with Enter.'
    : i === 0
      ? 'Solve the puzzles to kindle the seals upon the iron gate, find the hidden chambers, then vanquish the warden beyond.'
      : `${map.puzzles.length} seals to kindle, secret chambers to find, and ${def.boss.n} awaiting thee at the end.`;
  const th = typeof trapHint === 'function' ? trapHint() : '';
  if (th) $('bn3').textContent += ' ' + th;
  if (typeof keyText === 'function') $('bn3').textContent = keyText($('bn3').textContent);
  void b.offsetWidth;
  b.hidden = false;
  clearTimeout(startLevel.bt);
  startLevel.bt = setTimeout(() => (b.hidden = true), 5600);
}
function saveData() {
  if (typeof cpNext !== 'undefined' && cpNext)
    return { v: SAVE_V, li: cpNext.li, P: cpNext.P, seed: runSeed, cp: null, shop: 1 };
  return levelStartP ? { v: SAVE_V, li, P: levelStartP, seed: runSeed, cp: cpCur } : null;
}
function save() {
  try {
    localStorage.setItem(typeof saveSlotKey === 'function' ? saveSlotKey() : SAVE_KEY, JSON.stringify(saveData()));
  } catch (e) {}
}
try {
  window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => saveData());
} catch (e) {}
