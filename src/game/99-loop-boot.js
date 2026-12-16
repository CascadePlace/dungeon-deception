/* ---------- loop & boot ---------- */
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (typeof bgThrottle === 'function' && bgThrottle(now)) return; // the title backdrop renders slowly
  const raw = last ? (now - last) / 1000 : 0.016,
    dt = Math.min(0.05, raw);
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
      if (typeof objTick === 'function') objTick(dt);
      if (typeof metaTick === 'function') metaTick(dt);
      updateFocus();
    }
    if (typeof guideTick === 'function') guideTick(dt, t, live);
    if (modHook.decor) runHook('decor', dt, t);
    animElf(live ? sdt : 0);
    wallLodTick(dt);
    perfTick(raw, live);
    if (live) updateFx(sdt);
    updateAmbient(dt, t);
    updateLights(t);
    if (!(typeof photoCam === 'function' && photoCam())) updateCamera(dt, t);
    lightsFlush(dt, pl.pos.x, pl.pos.z, scene.fog ? scene.fog.far : 60);
    cullTick();
    if (running) {
      updateHUD();
      if (++miniN % 3 === 0) drawMini();
    }
  }
  renderer.render(scene, camera);
}
function boot(data, fresh) {
  const saved = fresh ? null : data && data.P ? validateSave(data) : readSave();
  if (saved) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
    } catch (e) {}
    applySave(saved);
  } else {
    P = newPlayer();
    runSeed = (Math.random() * 1e9) >>> 0;
  }
  startLevel(saved ? saved.li : 0, true);
  setTitleSave(saved);
  openModal('title');
  focusTitle();
  $('loading').hidden = true;
  if (!boot.raf) boot.raf = requestAnimationFrame(frame);
}
// a broken save must never hang the game: drop it and start fresh; if even that fails, say so
function safeBoot(data) {
  try {
    boot(data);
  } catch (e) {
    console.error(e);
    clearSave();
    try {
      boot(null, true);
    } catch (e2) {
      console.error(e2);
      showFatal(
        'The dungeon could not be loaded',
        'Something went wrong while starting the game (' + errText(e2) + '). Reload the page to try again.',
      );
    }
  }
}
/* test-only hook for the smoke tests: exposed only when the page URL carries ?test */
if (/(?:^|[?&])test(?:[=&]|$)/.test(location.search))
  window.__DD_TEST__ = {
    startLevel,
    renderer,
    cam: camera,
    setSeed: (s) => {
      runSeed = s >>> 0;
    },
    hurtPlayer,
    pauseGame,
    openLoot,
    openEncounter: (m) => openEncounter(m, true),
    perf: PERF,
    getWorld: () => world,
    getMap: () => map,
    getMonsters: () => monsters,
    getState: () => ({
      li,
      running,
      modal,
      name: def && def.n,
      monsters: monsters.length,
      puzzles: map ? map.puzzles.length : 0,
      secrets: map ? map.secrets.length : 0,
      hp: P && P.hp,
      lockFailed,
      locked,
    }),
    dd: typeof ddTestApi === 'function' ? ddTestApi() : null,
    combat: typeof combatTestApi === 'function' ? combatTestApi() : null,
    econ: typeof econTestApi === 'function' ? econTestApi() : null,
    guide: typeof guideTestApi === 'function' ? guideTestApi() : null,
    meta: typeof metaTestApi === 'function' ? metaTestApi() : null,
    perfApi: typeof perfTestApi === 'function' ? perfTestApi() : null,
  };
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready((d) => safeBoot(d || hot.data || {}));
else safeBoot((hot && hot.data) || {});
