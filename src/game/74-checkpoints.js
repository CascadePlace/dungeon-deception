/* ---------- mid-level checkpoints (save v3 `cp`) ---------- */
// A checkpoint is written when a seal is lit (solvePuzzle) and when a secret is opened. It records the player as they
// are now plus what they changed in the level, so Continue rebuilds the same seeded level and replays those changes.
// The save's P stays the level-start snapshot, so death/retry still restarts the level as before.
let cpCur = null;
const CPW = { world: null, nMon: 0, marks: -1, pend: -1 };
// called every frame: remembers which monsters belong to the level as built, and spots new seals/secrets
function cpTick(dt) {
  if (!map || !world) return;
  if (CPW.world !== world) {
    CPW.world = world;
    monsters.forEach((m, i) => (m.cpI = i));
    CPW.nMon = monsters.length;
    CPW.marks = cpMarks();
    CPW.pend = -1;
    return;
  }
  if (!running) return;
  const k = cpMarks();
  if (k > CPW.marks) {
    CPW.marks = k;
    CPW.pend = 0.6; // let the seal/secret settle (and any loot window close) first
  }
  if (CPW.pend >= 0 && !modal) {
    CPW.pend -= dt;
    if (CPW.pend < 0) cpSave();
  }
}
const cpMarks = () => map.puzzles.filter((p) => p.solved).length + map.secrets.filter((s) => s.open).length;
// the boss fight and what follows it are not checkpointed: Continue would put you back in a half-finished fight
const cpAllowed = () => running && P && P.hp > 0 && !(boss && (boss.dead || boss.state === 'fight'));
function cpCapture() {
  const mItems = map.items.map((o) => o.it),
    have = new Set(items3.map((o) => o.it));
  const lootOf = (s) => (Array.isArray(s.loot) ? JSON.parse(JSON.stringify(s.loot)) : null);
  let seenS = '';
  if (seen) for (let i = 0; i < seen.length; i++) seenS += seen[i] ? '1' : '0';
  return {
    P: JSON.parse(JSON.stringify(P)),
    pos: { x: pl.pos.x, y: pl.pos.y, z: pl.pos.z },
    yaw: pl.yaw,
    fuel: pl.fuel,
    torchLit: !!pl.torchLit,
    items: mItems.map((it, i) => (have.has(it) ? -1 : i)).filter((i) => i >= 0),
    drops: items3
      .filter((o) => !mItems.includes(o.it))
      .map((o) => ({ it: JSON.parse(JSON.stringify(o.it)), x: o.g.position.x, z: o.g.position.z })),
    kills: monsters.filter((m) => m.dead && m.cpI != null && !m.boss).map((m) => m.cpI),
    secrets: map.secrets.map((s, i) => (s.open ? i : -1)).filter((i) => i >= 0),
    sconces: sconcesW.map((o, i) => (map.sconces[i] && map.sconces[i].lit && !o.lit ? i : -1)).filter((i) => i >= 0),
    puzzles: map.puzzles.map((pz, i) => ({
      i,
      solved: !!pz.solved,
      held: pz.held ? Object.keys(pz.held) : [],
      levers: pz.levers ? pz.levers.map((L) => !!L.down) : [],
    })),
    loot: { sec: map.secrets.map(lootOf), sk: map.skeletons.map(lootOf) },
    stats: {
      kills: stats.kills,
      secrets: stats.secrets,
      coins0: stats.coins0,
      el: (performance.now() - stats.t0) / 1000,
    },
    seen: seenS,
    dd: cpCaptureExtra(),
  };
}
// mimics, coffer lids, the level's objective counters and trap tips already shown
function cpCaptureExtra() {
  const st = {};
  for (const k of ['playT', 'potions', 'trapHits', 'wardenParries', 'torchT']) if (isFinite(stats[k])) st[k] = stats[k];
  const mim = [];
  if (typeof DD !== 'undefined' && DD.mimics)
    for (const m of DD.mimics) {
      const h = map.secrets.includes(m.s) ? 'sec' : 'sk',
        i = (h === 'sec' ? map.secrets : map.skeletons).indexOf(m.s);
      if (i < 0 || !(m.sprung || m.revealed)) continue;
      mim.push({ h, i, sp: !!m.sprung, rv: !!m.revealed, pd: !!m.paid, hd: !!m.hd, x: m.hx, z: m.hz });
    }
  return {
    st,
    mim,
    cof: map.secrets.map((s, i) => (s.opened ? i : -1)).filter((i) => i >= 0),
    told: typeof TRAP !== 'undefined' && TRAP && TRAP.told ? Object.keys(TRAP.told) : [],
  };
}
function cpApplyExtra(dd) {
  if (!dd) return;
  Object.assign(stats, dd.st);
  for (const i of dd.cof) {
    const s = map.secrets[i];
    if (!s || !s.chest || s.mimic) continue;
    s.opened = true;
    s.chest.lid.rotation.x = -1.2;
    if (s.chest.gl) s.chest.gl.visible = false;
  }
  if (typeof TRAP !== 'undefined' && TRAP && TRAP.told) for (const k of dd.told) TRAP.told[k] = 1;
  if (typeof DD === 'undefined' || !DD.mimics) return;
  for (const r of dd.mim) {
    const host = (r.h === 'sec' ? map.secrets : map.skeletons)[r.i],
      m = host && DD.mimics.find((q) => q.s === host);
    if (!m) continue;
    m.revealed = r.rv;
    if (!r.sp) continue;
    if (!r.pd) {
      mimicSpring(m.s, m.it); // it was still fighting: it springs again
      continue;
    }
    // slain: the coffer or bones are gone; the hoard waits where it fell unless it was searched
    m.sprung = m.paid = true;
    m.it.off = true;
    m.g.visible = false;
    const gx = m.g.position.x,
      gz = m.g.position.z;
    if (m.kind === 'coffer') {
      const pi = props.findIndex((p) => Math.abs(p.x - gx) < 0.01 && Math.abs(p.z - gz) < 0.01);
      if (pi >= 0) props.splice(pi, 1);
    }
    if (r.hd) m.hd = true;
    else mimicHoard(m, isNum(r.x) ? r.x : gx, isNum(r.z) ? r.z : gz);
  }
}
function cpSave(quiet) {
  if (!cpAllowed()) return false;
  try {
    cpCur = cpCapture();
  } catch (e) {
    console.error(e);
    return false;
  }
  save();
  if (!quiet) toast('Progress saved', 'saved');
  return true;
}
// the interactable at (x, z): found by position, as the world builder makes them in closures
const cpInteractAt = (x, z) => interacts.filter((it) => Math.abs(it.x - x) < 0.01 && Math.abs(it.z - z) < 0.01);
function cpLightSeal(n) {
  const s = gateObj && gateObj.seals[n - 1];
  if (!s) return;
  s.material.color.setHex(0x9fefff);
  s.material.emissive.setHex(0x40d0ff);
  s.material.emissiveIntensity = 2;
}
// replays a checkpoint onto the freshly built level (called by Continue right after startLevel)
function cpRestore(cp) {
  try {
    cpApply(cp);
  } catch (e) {
    console.error(e); // a checkpoint that cannot be replayed leaves you at the level start, which is always safe
    return false;
  }
  cpCur = cp;
  CPW.world = world;
  CPW.marks = cpMarks();
  CPW.pend = -1;
  save();
  toast('Resumed from your checkpoint.', 'saved');
  return true;
}
function cpApply(cp) {
  P = JSON.parse(JSON.stringify(cp.P));
  if (P.hp > maxHp()) P.hp = maxHp();
  monsters.forEach((m, i) => (m.cpI = i));
  // ground items taken, and items dropped since the level began
  for (const i of cp.items) {
    const it = map.items[i] && map.items[i].it;
    const o = it && items3.find((q) => q.it === it);
    if (!o) continue;
    world.remove(o.g);
    items3.splice(items3.indexOf(o), 1);
    cpInteractAt(map.items[i].x, map.items[i].z).forEach((q) => (q.off = true));
  }
  for (const d of cp.drops) addGroundItem(d.it, d.x, d.z);
  // foes slain
  for (const i of cp.kills) {
    const m = monsters[i];
    if (!m || m.dead || m.boss) continue;
    m.dead = true;
    m.gone = true;
    m.state = 'dead';
    m.hp = 0;
    m.deadT = 99;
    m.hb.visible = false;
    m.alert.visible = false;
    world.remove(m.model.g);
  }
  // loot left in coffers and on the dead
  cp.loot.sec.forEach((l, i) => {
    if (l && map.secrets[i]) map.secrets[i].loot = l;
  });
  cp.loot.sk.forEach((l, i) => {
    if (l && map.skeletons[i]) map.skeletons[i].loot = l;
  });
  // secrets opened
  for (const i of cp.secrets) {
    const s = map.secrets[i];
    if (!s || s.open) continue;
    s.open = true;
    if (s.type === 'illusion') {
      const rec = typeof DD !== 'undefined' && DD.ills ? DD.ills.find((r) => r.s === s) : null;
      if (rec) rec.found = true;
      continue;
    }
    map.g[s.door[1] * map.GW + s.door[0]] = 0;
    if (s.mesh) s.mesh.visible = false;
    const nx = -s.dir[0],
      nz = -s.dir[1];
    cpInteractAt(s.door[0] * TILE + 2 + nx * 2.05, s.door[1] * TILE + 2 + nz * 2.05).forEach((q) => (q.off = true));
    if (s.lever) cpInteractAt(s.lever.x, s.lever.z).forEach((q) => (q.off = true));
  }
  // wall torches taken
  for (const i of cp.sconces) {
    const o = sconcesW[i];
    if (!o || !o.lit) continue;
    o.lit = false;
    o.flame.visible = false;
    o.stick.visible = false;
    if (o.it) o.it.off = true;
  }
  litList = sconcesW.filter((s) => s.lit);
  // puzzles: seals lit, levers where they were left, relics already found
  let n = 0;
  for (const st of cp.puzzles) {
    const pz = map.puzzles[st.i];
    if (!pz) continue;
    if (pz.levers)
      pz.levers.forEach((L, j) => {
        if (st.levers[j] === undefined) return;
        L.down = st.levers[j];
        if (L.obj) L.obj.piv.rotation.x = L.down ? PI - 0.55 : 0.55;
      });
    if (pz.held) for (const h of st.held) pz.held[h] = true;
    if (!st.solved || pz.solved) continue;
    pz.solved = true;
    cpLightSeal(++n);
    if (pz.alt) pz.alt.userData.sp.material.opacity = 0.15;
    if (pz.it) pz.it.off = true;
    try {
      if (pz.type === 'relics' && pz.order) placeRelics3D(pz);
      else if (pz.type === 'mosaic') finishMosaic(pz);
      else if (pz.type === 'gears') gears3D(pz);
    } catch (e) {}
  }
  if (map.puzzles.length && map.puzzles.every((p) => p.solved)) {
    map.g[map.gate[1] * map.GW + map.gate[0]] = 0;
    gateObj.g.position.y = 3.6;
  }
  // the player
  pl.pos.set(cp.pos.x, cp.pos.y, cp.pos.z);
  pl.yaw = cp.yaw;
  pl.safe = null;
  pl.fuel = cp.fuel;
  pl.torchLit = cp.torchLit && pl.fuel > 0;
  camInit = false;
  stats.kills = cp.stats.kills;
  stats.secrets = cp.stats.secrets;
  stats.coins0 = cp.stats.coins0;
  stats.t0 = performance.now() - cp.stats.el * 1000;
  if (seen && cp.seen.length === seen.length)
    for (let i = 0; i < seen.length; i++) seen[i] = cp.seen[i] === '1' ? 1 : 0;
  cpApplyExtra(cp.dd);
  if (typeof learnSpells === 'function') learnSpells(true);
  applyLook();
  rebuildBar();
}

/* ---- the end of a level: save at once, so reloading at the pedlar does not replay the level just won ---- */
let cpNext = null; // { li, P } while the level-complete card or the pedlar is open
function cpLevelDone() {
  if (!P || P.hp <= 0) return;
  cpCur = null;
  cpNext = { li: li + 1, P: JSON.parse(JSON.stringify(P)) };
  save();
}
// one path for Continue (normal and Daily): the pedlar first when the save was made at a level's end
function resumeSave(s) {
  applySave(s);
  if (s.shop && typeof openMerchant === 'function') {
    if (!(map && world && previewOf && previewOf.li === s.li && previewOf.seed === runSeed)) startLevel(s.li, true);
    P = JSON.parse(JSON.stringify(s.P));
    cpNext = { li: s.li, P: JSON.parse(JSON.stringify(s.P)) };
    openMerchant(s.li);
    return;
  }
  startLevel(s.li);
  if (s.cp && typeof cpRestore === 'function') cpRestore(s.cp); // resume mid-level
}
