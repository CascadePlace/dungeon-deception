/* ---------- flame torch: wielding a torch, setting goblins ablaze ---------- */
const wieldsTorch = () => P.equip.weapon === 'flame_torch',
  torchInLeft = () => pl.torchLit && !wieldsTorch();
function bestWeapon() {
  return P.weapons
    .filter((k) => k !== 'flame_torch')
    .reduce((a, k) => (weaponScore(k, getAff(k)) > weaponScore(a, getAff(a)) ? k : a), 'wood_spear');
}
function equipWeapon(id) {
  if (id === 'flame_torch') {
    if (wieldsTorch()) return;
    if (!pl.torchLit) {
      if (pl.fuel <= 0) {
        if (P.torches <= 0) {
          toast('Thou hast no torch to wield. Take one from a wall sconce, or plunder one from the dead.');
          return;
        }
        P.torches--;
        pl.fuel = TORCH_FUEL;
      }
      pl.torchLit = true;
      SFX.crackle(1);
    }
    P.prevWeapon = P.equip.weapon;
    toast('Thou wieldest a blazing brand. Smite goblins and orcs to set them aflame.', 'gold');
  } else if (wieldsTorch() && !def.dark) pl.torchLit = false;
  P.equip.weapon = id;
  applyLook();
}
function unwieldTorch() {
  let id = P.prevWeapon;
  if (!id || id === 'flame_torch' || !P.weapons.includes(id)) id = bestWeapon();
  P.equip.weapon = id;
  applyLook();
  toast('Thy torch is spent. Thou drawest thy ' + WEAP[id].n + '.');
}
function ignite(m) {
  const fresh = !(m.burnT > 0);
  m.burnT = m.boss ? 2.5 : 4;
  m.burnTick = fresh ? 0.35 : m.burnTick;
  m.burnDps = (m.boss ? 3 : 4) + li * 1.4;
  if (!m.fireG) {
    const g = new THREE.Group();
    [
      [0, 0.35, 0, 1.1, 0, 0.17],
      [0, 0.75, 0, 1.3, 0, 0.2],
      [0, 1.05, 0, 1.2, 0, 0.16],
      [0, 1.35, 0, 1.05, 10, 0.1],
    ].forEach((p, i) => {
      const f = makeFlame(p[3] * (m.boss ? 1.3 : 1), {
        n: 34,
        smoke: p[4],
        spread: p[5] * (m.boss ? 1.4 : 1),
        hot: 1.9,
      });
      if (i !== 1) f.userData.glow.visible = false;
      f.position.set(p[0], p[1], p[2]);
      f.userData.base = p;
      f.userData.ph = i * 1.7;
      g.add(f);
    });
    world.add(g);
    m.fireG = g;
  }
  if (fresh) {
    SFX.whoosh();
    SFX.growl(m.kind === 'orc');
    popup('Aflame!', m.x, 1.5 * m.sc + 0.6, m.z, 'burn');
    spawnSparks(m.x, floorAt(m.x, m.z) + 0.9 * m.sc, m.z, 14, 0xff8a2a, 3);
    m.windT = 0;
    m.charging = 0;
    m.fleeA = null;
    m.panicT = 0;
    if (HEX.c && HEX.c.m === m) hexEnd('free');
  }
}
function douse(m, dead) {
  if (m.fireG) {
    world.remove(m.fireG);
    m.fireG = null;
  }
  m.burnT = 0;
  if (!dead) {
    m.model.skin.emissive.setHex(0);
    SFX.sizzle();
  }
}
function burnTick(m, dt) {
  m.burnT -= dt;
  const fy = floorAt(m.x, m.z),
    now = performance.now() / 1000;
  if (m.fireG) {
    m.fireG.position.set(m.x, fy, m.z);
    m.fireG.scale.setScalar(m.sc * (m.burnT < 0.6 ? Math.max(0.05, m.burnT / 0.6) : 1));
    m.fireG.rotation.y = m.yaw;
  }
  if (m.flashT <= 0) m.model.skin.emissive.setRGB(0.13 + 0.07 * Math.sin(now * 19), 0.035, 0);
  if (Math.random() < dt * 9)
    spawnSparks(
      m.x + (Math.random() - 0.5) * 0.4,
      fy + (0.6 + Math.random() * 0.7) * m.sc,
      m.z + (Math.random() - 0.5) * 0.4,
      1,
      0xffa040,
      1.2,
    );
  m.burnTick -= dt;
  if (m.burnTick <= 0) {
    m.burnTick = 0.5;
    const d = m.burnDps * 0.5;
    m.hp -= d;
    m.hurtT = 3;
    popup(Math.round(d), m.x, 1.5 * m.sc + 0.2, m.z, 'burn');
    if (m.hp <= 0) {
      killMonster(m);
      return;
    }
  }
  if (m.burnT <= 0) douse(m);
}
function burnFlee(m, dx, dz, d, dt) {
  m.windT = 0;
  m.charging = 0;
  m.lungeT = 0;
  m.hexRush = 0;
  const now = performance.now() / 1000;
  m.panicT = (m.panicT || 0) + dt;
  /* first bolt away from the flame, then run about wildly, veering, doubling back and bouncing off walls */
  if (m.fleeA == null) m.fleeA = Math.atan2(-dx, -dz);
  else if (m.panicT > 0.7 && Math.random() < dt * 2.6)
    m.fleeA += (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * 1.8);
  const a = m.fleeA + Math.sin(now * 6 + m.x * 3) * 0.6 + Math.sin(now * 13.7) * 0.25,
    sp = m.spd * (m.boss ? 1.25 : 1.6),
    ox = m.x,
    oz = m.z;
  moveEnt(m, Math.sin(a) * sp * dt, Math.cos(a) * sp * dt);
  if (Math.hypot(m.x - ox, m.z - oz) < sp * dt * 0.35) m.fleeA += PI * 0.6 + Math.random() * 1.4;
  m.yaw = turnTo(m.yaw, a, dt * 12);
  if (m.panicT > 0.6 && Math.random() < dt * 0.9)
    popup(pick(['Aaargh!', 'Mercy! Mercy!', 'It burneth!', 'Woe is me!']), m.x, 1.5 * m.sc + 0.7, m.z, 'burn');
  if (m.state !== 'fight' && m.state !== 'chase') m.state = 'fight';
  return sp;
}
function hexClamp() {
  const c = HEX.c;
  if (!c || c.state !== 'trap') return;
  const dx = pl.pos.x - c.x,
    dz = pl.pos.z - c.z,
    d = Math.hypot(dx, dz),
    lim = c.R - 0.4;
  if (d > lim) {
    pl.pos.x = c.x + (dx / d) * lim;
    pl.pos.z = c.z + (dz / d) * lim;
  }
}
