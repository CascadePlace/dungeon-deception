/*@@BOSSORCS*/
/* ---------- the warden’s orc guard: orcs that keep the boss chamber and wake when battle is joined ---------- */
const GUARD = {
  growlT: 0,
  hpK: 1.1,
  hpL: 0.03,
  dmgL: 0.02,
  wakeR: 3.4,
  slots: [
    [0, -5],
    [0, 5],
    [-4.2, -2.6],
    [-4.2, 2.6],
  ],
}; // offsets from the boss home (the boss faceth -x, toward the gate)
function guardCount() {
  return li === 0 ? 1 : Math.min(4, 2 + Math.floor(li / 3));
}
function guardSpot(x, z) {
  return !solidAt(x, z) && tl(x) > map.gateX + 1 && !collides(x, z, 0.65) && !holeAt(x, z);
}
function spawnGuards() {
  if (!boss || !map) return;
  const n = guardCount(),
    bx = boss.home.x,
    bz = boss.home.z,
    taken = [];
  const free = (x, z) =>
    guardSpot(x, z) && Math.hypot(x - bx, z - bz) > 2.6 && taken.every((t) => Math.hypot(x - t[0], z - t[1]) > 1.8);
  for (let i = 0; i < n; i++) {
    const s = GUARD.slots[i % GUARD.slots.length];
    let x = bx + s[0],
      z = bz + s[1];
    if (!free(x, z)) {
      let ok = false;
      for (let k = 0; k < 40 && !ok; k++) {
        const a = Math.random() * PI * 2,
          r = 3 + Math.random() * 4;
        x = bx + Math.cos(a) * r;
        z = bz + Math.sin(a) * r;
        ok = free(x, z);
      }
      if (!ok) continue;
    }
    taken.push([x, z]);
    const m = spawnMonster('orc', x, z, {});
    m.guard = true;
    m.state = 'dormant';
    m.yaw = -PI / 2;
    m.model.g.rotation.y = m.yaw;
    m.ignoreT = 0.5;
    m.hp = m.maxHp = Math.round(m.hp * (GUARD.hpK + li * GUARD.hpL));
    m.dmg *= 1 + li * GUARD.dmgL;
    m.hexCd = 2 + Math.random() * 2.5;
  }
}
function wakeGuards() {
  let n = 0;
  for (const o of monsters) {
    if (!o.guard || o.dead || o.fallT != null || o.state !== 'dormant') continue;
    o.state = 'fight';
    o.windT = 0;
    o.move = '';
    o.next = null;
    o.cdT = 0.5 + Math.random() * 0.9;
    o.alertT = 1.2;
    n++;
  }
  const now = performance.now() / 1000;
  if (n && now - GUARD.growlT > 2) {
    GUARD.growlT = now;
    SFX.growl(true);
    toast(
      n > 1 ? 'The warden’s orc guard taketh up arms against thee!' : 'An orc of the warden’s guard taketh up arms!',
      'bad',
    );
  }
}
// runneth each frame for every living guard, just ere the monster state machine (hook in updateMonsters)
function guardTick(m, d) {
  if (m.dead || m.fallT != null) return;
  const inR = inBossRoom();
  if (m.state === 'wander' || m.state === 'chase') {
    m.state = inR ? 'fight' : 'dormant';
    m.wt = null;
    m.next = null;
    m.windT = 0;
    m.move = '';
  }
  if (m.state === 'dormant') {
    m.ignoreT = Math.max(m.ignoreT, 0.25); // a guard ne’er openeth the encounter window; only the warden doth
    if (inR && !modal && (!boss || boss.dead || boss.state === 'fight' || d < GUARD.wakeR)) wakeGuards();
  } else if (m.state === 'fight') {
    if (!inR) {
      m.state = 'dormant';
      m.windT = 0;
      m.charging = 0;
      m.move = '';
      m.next = null;
    } // thou hast left: back home, dormant
    else if (!modal) wakeGuards();
  }
} // one guard fighteth (e.g. struck): its fellows join
// called when the warden is slain: its guard falleth with it
function guardsFall() {
  let n = 0;
  for (const o of monsters) {
    if (!o.guard || o.dead || o.fallT != null) continue;
    popup('Its lord is slain!', o.x, floorAt(o.x, o.z) + 1.5 * o.sc + 0.3, o.z, 'good');
    killMonster(o);
    n++;
  }
  if (n)
    toast(
      n > 1
        ? 'The warden’s orc guard falleth dead beside its master!'
        : 'The last of the warden’s guard falleth beside its master!',
      'gold',
    );
}
function guardNote() {
  const n = monsters.filter((o) => o.guard && !o.dead).length;
  return n ? ', with ' + ['', 'an orc', 'two orcs', 'three orcs', 'four orcs'][Math.min(n, 4)] + ' at its side' : '';
}
