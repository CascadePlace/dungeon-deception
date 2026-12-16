/* ---------- loop & boot ---------- */
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
  last = now;
  const t = now / 1000;
  if (map && world) {
    const live = running && !modal;
    let sdt = dt;
    if (hitStop > 0) {
      hitStop -= dt;
      sdt = dt * 0.07;
    }
    if (live) {
      updatePlayer(sdt);
      updateMonsters(sdt);
      updateWaves(sdt);
      if (modHook.traps) runHook('traps', sdt, t);
      if (typeof ddUpdate === 'function') ddUpdate(sdt, t);
      updateFocus();
    }
    if (modHook.decor) runHook('decor', dt, t);
    animElf(live ? sdt : 0);
    wallLodTick(dt);
    perfTick(dt, live);
    if (live) updateFx(sdt);
    updateAmbient(dt, t);
    updateLights(t);
    updateCamera(dt, t);
    if (running) {
      updateHUD();
      if (++miniN % 3 === 0) drawMini();
    }
  }
  renderer.render(scene, camera);
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && s.P && s.P.equip) return s;
  } catch (e) {}
  return null;
}
function boot(data) {
  let saved = data && data.P && data.P.equip ? data : loadSave();
  if (saved) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
    } catch (e) {}
    P = JSON.parse(JSON.stringify(saved.P));
    if (!P.weapons.includes('flame_torch')) P.weapons.push('flame_torch');
    if (!Array.isArray(P.spells)) P.spells = [];
    runSeed = saved.seed;
  } else {
    P = newPlayer();
    runSeed = (Math.random() * 1e9) >>> 0;
  }
  startLevel(saved ? saved.li : 0, true);
  if (saved) {
    $('bcont').hidden = false;
    $('bcont').textContent = 'Continue: ' + levelDef(saved.li).n;
  }
  openModal('title');
  $('loading').hidden = true;
  requestAnimationFrame(frame);
}
/* test-only hook for the smoke tests: exposed only when the page URL carries ?test */
if (/(?:^|[?&])test(?:[=&]|$)/.test(location.search))
  window.__DD_TEST__ = {
    startLevel,
    renderer,
    setSeed: (s) => {
      runSeed = s >>> 0;
    },
    getState: () => ({
      li,
      running,
      modal,
      name: def && def.n,
      monsters: monsters.length,
      puzzles: map ? map.puzzles.length : 0,
      secrets: map ? map.secrets.length : 0,
    }),
    dd: typeof ddTestApi === 'function' ? ddTestApi() : null,
  };
const hot = window.claude && window.claude.hot;
try {
  if (hot && hot.ready) hot.ready((d) => boot(d || hot.data || {}));
  else boot((hot && hot.data) || {});
} catch (e) {
  boot({});
}
