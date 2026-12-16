/* ---------- monsters ---------- */
function spawnMonster(kind, x, z, o) {
  const isBoss = !!o.boss,
    bd = o.boss,
    base = kind === 'orc' ? 1.3 : 0.9;
  const sc = isBoss ? Math.min(2.35, base * bd.sc) : base * (o.summon ? 0.9 : 1) * (1 + (R() - 0.5) * 0.12);
  const md = makeMonster(kind, isBoss || !!o.bossLook);
  md.g.scale.setScalar(sc);
  const names =
    kind === 'orc'
      ? ['Orc Grunt', 'Orc Ravager', 'Orc Brute', 'Orc Skullsplitter']
      : ['Goblin Sneak', 'Goblin Cutthroat', 'Goblin Scout', 'Goblin Shiv'];
  const hp = Math.round(
    (isBoss ? bd.hp : kind === 'orc' ? 55 + li * 17 : 22 + li * 9) *
      (typeof diffMonHp === 'function' ? diffMonHp() : 1) *
      (typeof ngpK === 'function' ? ngpK() : 1), // New Game+ (78-meta.js)
  );
  const m = {
    kind,
    boss: isBoss,
    bd,
    name: isBoss ? bd.n : pick(names),
    hp,
    maxHp: hp,
    dmg: (isBoss ? bd.dmg : kind === 'orc' ? 8 + li * 2.4 : 4 + li * 1.6) * (typeof ngpK === 'function' ? ngpK() : 1),
    spd: isBoss ? 3.2 : kind === 'orc' ? 2.9 : 3.6,
    r: 0.3 * sc,
    range: 0.8 + 0.5 * sc,
    sc,
    x,
    z,
    yaw: R() * PI * 2,
    state: isBoss ? 'dormant' : o.summon ? 'fight' : 'wander',
    model: md,
    home: { x, z },
    wt: null,
    prevT: null,
    idleT: 0,
    next: null,
    pathT: 0,
    windT: 0,
    windMax: 1,
    move: '',
    cdT: 0.8,
    stunT: 0,
    ignoreT: 0,
    confT: 0,
    flashT: 0,
    specT: 4,
    atkN: 0,
    charging: 0,
    chDir: [0, 0],
    chHit: false,
    summoned: 0,
    dead: false,
    deadT: 0,
    walkPh: R() * 6,
    summon: !!o.summon,
    alertT: 0,
    swingT: 0,
    hurtT: 0,
  };
  md.g.position.set(x, 0, z);
  world.add(md.g);
  const H = HBAR.g ? HBAR : hbarInit(),
    hb = new THREE.Group(),
    bg = new THREE.Mesh(H.g, H.m);
  const fgm = new THREE.Mesh(H.fg, H.fm);
  fgm.position.set(-0.5, 0, 0.002);
  hb.add(bg, fgm);
  hb.visible = false;
  world.add(hb);
  m.hb = hb;
  m.hbFg = fgm;
  const al = new THREE.Sprite(alertMat);
  al.scale.set(0.6, 0.6, 1);
  al.visible = false;
  world.add(al);
  m.alert = al;
  monsters.push(m);
  if (typeof enemySpawned === 'function') enemySpawned(m, o);
  return m;
}
// health bars: one geometry and material pair shared by every monster
const HBAR = { g: null, m: null, fg: null, fm: null };
function hbarInit() {
  HBAR.g = new THREE.PlaneGeometry(1.04, 0.13);
  HBAR.fg = new THREE.PlaneGeometry(1, 0.08).translate(0.5, 0, 0);
  HBAR.g.userData.keep = HBAR.fg.userData.keep = 1;
  HBAR.m = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.7, depthWrite: false });
  HBAR.fm = new THREE.MeshBasicMaterial({ color: 0xd83a2a, depthWrite: false });
  return HBAR;
}
function detectR(m) {
  let r = m.kind === 'orc' ? 8.5 : 9.5;
  if (def.dark) r *= pl.torchLit ? 1.15 : 0.55;
  if (m.xt && typeof enemyDetectR === 'function') r = enemyDetectR(m, r);
  return r;
}
function allowed(m, x, y) {
  if (solid(x, y)) return false;
  return m.boss || m.summon ? x > map.gateX : x < map.gateX;
}
function moveEnt(m, vx, vz) {
  m.x += vx;
  if (collides(m.x, m.z, m.r)) m.x -= vx;
  m.z += vz;
  if (collides(m.x, m.z, m.r)) m.z -= vz;
}
function seek(m, tx, tz, dt, spd) {
  let gx = tx,
    gz = tz;
  if (!los(m.x, m.z, tx, tz, m.r + 0.05)) {
    m.pathT -= dt;
    if (m.pathT <= 0 || !m.next) {
      m.pathT = 0.35;
      m.next = nextStep(tl(m.x), tl(m.z), tl(tx), tl(tz));
    }
    if (m.next) {
      gx = m.next[0] * TILE + 2;
      gz = m.next[1] * TILE + 2;
      if (Math.hypot(gx - m.x, gz - m.z) < 0.5) m.pathT = 0;
    }
  } else m.next = null;
  const dx = gx - m.x,
    dz = gz - m.z,
    d = Math.hypot(dx, dz);
  if (d < 0.05) return 0;
  moveEnt(m, (dx / d) * spd * dt, (dz / d) * spd * dt);
  m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), dt * 8);
  return spd;
}
function wander(m, dt) {
  if (m.idleT > 0) {
    m.idleT -= dt;
    return 0;
  }
  const cx = tl(m.x),
    cy = tl(m.z);
  if (!m.wt || Math.hypot(m.wt[0] * TILE + 2 - m.x, m.wt[1] * TILE + 2 - m.z) < 0.4) {
    let opts = DIRS.map(([a, b]) => [cx + a, cy + b]).filter(([x, y]) => allowed(m, x, y));
    if (opts.length > 1 && m.prevT) opts = opts.filter(([x, y]) => !(x === m.prevT[0] && y === m.prevT[1]));
    m.prevT = [cx, cy];
    m.wt = opts.length ? opts[Math.floor(Math.random() * opts.length)] : null;
    if (Math.random() < 0.12) m.idleT = 0.8 + Math.random() * 1.6;
    if (!m.wt) return 0;
  }
  const tx = m.wt[0] * TILE + 2,
    tz = m.wt[1] * TILE + 2,
    dx = tx - m.x,
    dz = tz - m.z,
    d = Math.hypot(dx, dz),
    s = m.spd * 0.45;
  moveEnt(m, (dx / d) * s * dt, (dz / d) * s * dt);
  m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), dt * 5);
  return s;
}
function startWind(m) {
  m.atkN++;
  if (m.xt && typeof enemyWind === 'function' && enemyWind(m)) return;
  if (m.hexBonus) {
    m.move = 'swing';
    m.windT = m.windMax = 0.55;
    return;
  }
  if (m.boss && m.specT <= 0) {
    m.specT = 7 + Math.random() * 3;
    if (m.bd.summon && m.hp < m.maxHp * 0.75 && m.summoned < 6) {
      m.move = 'summon';
      m.windT = m.windMax = 1.0;
      return;
    }
    if (m.bd.charge && Math.random() < 0.6) {
      m.move = 'charge';
      m.windT = m.windMax = 0.7;
      return;
    }
    m.move = 'slam';
    m.windT = m.windMax = 1.0;
    return;
  }
  if ((m.kind === 'orc' || m.boss) && m.atkN % 3 === 0) {
    m.move = 'slam';
    m.windT = m.windMax = m.boss ? 0.95 : 1.05;
    return;
  }
  m.move = 'swing';
  m.windT = m.windMax = m.boss ? 0.7 : m.kind === 'orc' ? 0.75 : 0.5;
}
function strike(m, d) {
  if (m.xt && typeof enemyStrike === 'function' && enemyStrike(m, d)) {
    m.move = '';
    return;
  }
  if (m.move === 'swing') {
    m.swingT = 0.25;
    m.lungeT = 0.16;
    SFX.swing();
    const bonus = m.hexBonus ? 1.3 : 1;
    m.hexBonus = false;
    if (d <= m.range + 0.65) {
      const a = Math.abs(angDiff(Math.atan2(pl.pos.x - m.x, pl.pos.z - m.z), m.yaw));
      if (a < 1.3 && hurtPlayer(m.dmg * bonus, m) && m.vamp) enemyVamp(m, m.dmg * bonus);
    }
    m.cdT = (m.boss ? 1.0 : m.kind === 'orc' ? 1.5 : 1.15) + Math.random() * 0.5;
  } else if (m.move === 'hex') {
    m.cdT = 0.5;
  } else if (m.move === 'throw') {
    m.swingT = 0.25;
    throwKnives(m);
    m.cdT = Math.max(m.cdT, 0.6);
  } else if (m.move === 'slam') {
    m.swingT = 0.2;
    SFX.slam();
    shake = Math.max(shake, 0.45);
    spawnWave(m.x, m.z, m.boss ? 9 : 5.5, m.dmg * 1.1, 0xff7a2a);
    m.cdT = 1.5;
  } else if (m.move === 'charge') {
    m.charging = 0.75;
    const dx = pl.pos.x - m.x,
      dz = pl.pos.z - m.z,
      d2 = Math.hypot(dx, dz) || 1;
    m.chDir = [dx / d2, dz / d2];
    m.chHit = false;
    SFX.growl(true);
    m.cdT = 1.3;
  } else if (m.move === 'summon') {
    SFX.growl(false);
    toast(m.name + ' crieth out for aid!', 'bad');
    for (let i = 0; i < 2; i++) {
      let sx = m.x,
        sz = m.z;
      for (let k = 0; k < 10; k++) {
        const a = Math.random() * PI * 2,
          r = 2 + Math.random() * 2,
          x = m.x + Math.cos(a) * r,
          z = m.z + Math.sin(a) * r;
        if (!collides(x, z, 0.4) && tl(x) > map.gateX) {
          sx = x;
          sz = z;
          break;
        }
      }
      const s = spawnMonster('goblin', sx, sz, {
        summon: true,
        type: typeof summonTypeFor === 'function' ? summonTypeFor(li, Math.random) : undefined,
      });
      s.hb.visible = true;
      m.summoned++;
    }
    m.cdT = 1.2;
  }
  m.move = '';
}
function updateMonsters(dt) {
  const px = pl.pos.x,
    pz = pl.pos.z;
  if (typeof enemyFrame === 'function') enemyFrame(dt);
  for (const m of monsters) {
    if (m.swT != null) continue;
    if (m.fallT != null && !m.dead) {
      m.fallT += dt;
      m.fallV += 19 * dt;
      m.fallY -= m.fallV * dt;
      const g = m.model.g;
      g.position.y = floorAt(m.x, m.z) + m.fallY;
      g.rotation.x = -Math.min(1, m.fallT * 2.2) * 0.9;
      g.rotation.z = Math.sin(m.fallT * 9) * 0.25;
      if (m.fallT > 1.1) {
        killMonster(m, true);
        m.gone = true;
        world.remove(g);
      }
      continue;
    }
    if (!m.dead && !m.boss) {
      const h = holeAt(m.x, m.z);
      if (h && h.open) {
        m.fallT = 0;
        m.fallV = 0;
        m.fallY = 0;
        m.windT = 0;
        m.charging = 0;
        m.hb.visible = false;
        m.alert.visible = false;
        if (encM === m && modal === 'enc') closeModal();
        const ds = Math.hypot(pl.pos.x - m.x, pl.pos.z - m.z);
        if (ds < 16) {
          SFX.growl(m.kind === 'orc');
          popup(
            h.kind === 'lava' ? 'Into the molten deep!' : 'Into the abyss!',
            m.x,
            floorAt(m.x, m.z) + 1.6,
            m.z,
            'good',
          );
          toast(`${m.name} ${h.kind === 'lava' ? 'plungeth into the lava' : 'tumbleth into the chasm'}!`, 'gold');
        }
        continue;
      }
    }
    if (m.dead) {
      m.deadT += dt;
      const k = Math.min(1, m.deadT / 0.5);
      m.model.g.rotation.x = ((-k * PI) / 2) * 0.92;
      m.model.g.position.y = floorAt(m.x, m.z) + (m.deadT > 2.5 ? -(m.deadT - 2.5) * 0.5 : 0);
      if (m.deadT > 4.8 && !m.gone) {
        m.gone = true;
        world.remove(m.model.g);
      }
      continue;
    }
    m.stunT = Math.max(0, m.stunT - dt);
    m.cdT -= dt;
    m.ignoreT -= dt;
    m.swingT = Math.max(0, m.swingT - dt);
    m.hurtT -= dt;
    m.specT -= dt;
    if (m.hexCd != null) m.hexCd -= dt;
    if (m.kind === 'goblin') m.throwCd = m.throwCd == null ? 1 + Math.random() * 1.5 : m.throwCd - dt;
    m.hexRush = Math.max(0, (m.hexRush || 0) - dt);
    m.flinchT = Math.max(0, (m.flinchT || 0) - dt);
    if (m.burnT > 0) {
      burnTick(m, dt);
      if (m.dead) continue;
    }
    if (m.bleedT > 0 && typeof bleedTick === 'function') {
      bleedTick(m, dt);
      if (m.dead) continue;
    }
    if (m.kbx || m.kbz) {
      moveEnt(m, m.kbx * dt, m.kbz * dt);
      const dk = Math.exp(-dt * 9);
      m.kbx *= dk;
      m.kbz *= dk;
      if (Math.abs(m.kbx) + Math.abs(m.kbz) < 0.05) m.kbx = m.kbz = 0;
    }
    if (m.flashT > 0) {
      m.flashT -= dt;
      if (m.flashT <= 0) m.model.skin.emissive.setHex(0);
    }
    const dx = px - m.x,
      dz = pz - m.z,
      d = Math.hypot(dx, dz);
    let moving = 0,
      xr = -1;
    if (m.guard) guardTick(m, d);
    if (m.burnT > 0) moving = burnFlee(m, dx, dz, d, dt);
    else if (m.wormT > 0 || m.bwT > 0 || m.foe) moving = spellBAI(m, dt);
    else if (m.xt && (xr = enemyAI(m, dt, dx, dz, d)) >= 0) moving = xr;
    else if (m.state === 'wander' || m.state === 'confused') {
      moving = wander(m, dt);
      if (m.state === 'confused') {
        m.confT -= dt;
        if (m.confT <= 0) m.state = 'wander';
      } else if (m.ignoreT <= 0 && d < detectR(m) && los(m.x, m.z, px, pz)) {
        m.state = 'chase';
        m.alertT = 1.2;
        SFX.growl(m.kind === 'orc');
      }
    } else if (m.state === 'chase') {
      if (m.windT > 0 && m.move === 'throw') {
        m.windT -= dt;
        m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), dt * 8);
        if (m.windT <= 0) strike(m, d);
      } else if (d > 22) {
        m.state = 'wander';
        m.next = null;
      } else if (d < 4.8) {
        m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), dt * 6);
        if (!modal) openEncounter(m);
      } else if (canThrow(m, d)) startThrow(m);
      else moving = seek(m, px, pz, dt, m.spd);
    } else if (m.state === 'dormant') {
      m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), dt * 2);
      if (Math.hypot(m.home.x - m.x, m.home.z - m.z) > 0.6) moving = seek(m, m.home.x, m.home.z, dt, m.spd * 0.6);
      if (inBossRoom() && m.ignoreT <= 0 && !modal) openEncounter(m);
    } else if (m.state === 'fight') {
      if (m.boss && !inBossRoom()) {
        m.windT = 0;
        m.charging = 0;
        moving = seek(m, m.home.x, m.home.z, dt, m.spd);
        if (Math.hypot(m.home.x - m.x, m.home.z - m.z) < 1) {
          m.state = 'dormant';
          m.ignoreT = 1.5;
        }
      } else if (!m.boss && !m.summon && !m.guard && d > 26) {
        m.state = 'chase';
        m.windT = 0;
      } else if (m.stunT > 0) {
      } else if (m.charging > 0) {
        m.charging -= dt;
        const sp = 13;
        const ox = m.x,
          oz = m.z;
        moveEnt(m, m.chDir[0] * sp * dt, m.chDir[1] * sp * dt);
        if (Math.hypot(m.x - ox, m.z - oz) < 0.01) m.charging = 0;
        moving = sp * 0.4;
        if (!m.chHit && Math.hypot(px - m.x, pz - m.z) < m.r + 0.75) {
          m.chHit = true;
          if (hurtPlayer(m.dmg * 1.3, m)) {
            pl.kbT = 0.25;
            pl.kb = [m.chDir[0] * 9, m.chDir[1] * 9];
          }
        }
      } else {
        m.yaw = turnTo(m.yaw, Math.atan2(dx, dz), dt * 7);
        if (m.kind === 'orc' && m.hexCd == null) m.hexCd = 1.6 + Math.random() * 1.6;
        if (m.lungeT > 0) {
          m.lungeT -= dt;
          if (d > m.r + 0.6) moveEnt(m, (dx / d) * 5.5 * dt, (dz / d) * 5.5 * dt);
        }
        if (m.windT > 0) {
          m.windT -= dt;
          if (m.windT <= 0) strike(m, d);
        } else if (
          m.kind === 'orc' &&
          !HEX.c &&
          m.hexCd <= 0 &&
          !m.hexRush &&
          d > 1.6 &&
          d < 11 &&
          los(m.x, m.z, px, pz)
        )
          startHex(m);
        else if (canThrow(m, d)) startThrow(m);
        else if (d > m.range && !(m.boss && m.specT <= 0 && d < 12)) {
          moving = seek(m, px, pz, dt, m.spd * (m.hexRush > 0 ? 1.7 : 1.1));
        } else if (m.cdT <= 0 || m.hexBonus) startWind(m);
      }
    }
    for (const o of monsters) {
      if (o === m || o.dead) continue;
      const ex = m.x - o.x,
        ez = m.z - o.z,
        e = Math.hypot(ex, ez),
        mn = m.r + o.r;
      if (e < mn && e > 0.001) {
        const p = (mn - e) * 0.5;
        moveEnt(m, (ex / e) * p, (ez / e) * p);
      }
    }
    animMonster(m, dt, moving);
  }
}
function animMonster(m, dt, moving) {
  const md = m.model,
    now = performance.now() / 1000,
    fy = floorAt(m.x, m.z);
  md.g.position.set(m.x, fy, m.z);
  md.g.rotation.y = m.yaw;
  if (moving) m.walkPh += (dt * moving * 3.2) / m.sc;
  const sw = moving ? Math.sin(m.walkPh) : 0;
  md.legL.rotation.x = sw * 0.7;
  md.legR.rotation.x = -sw * 0.7;
  md.armL.rotation.x = -sw * 0.5;
  let ar = sw * 0.5,
    twist = 0;
  const casting = m.windT > 0 && m.move === 'hex';
  if (casting) {
    const pu = Math.sin(now * 14) * 0.12;
    ar = -1.9 - pu;
    md.armL.rotation.x = -1.9 + pu;
  } else if (m.windT > 0) {
    const p = sm01(1 - m.windT / m.windMax);
    ar = -2.6 * p;
    if (m.move === 'slam' || m.move === 'summon') md.armL.rotation.x = -2.8 * p;
    if (m.move === 'charge') ar = -1.2;
    else twist = 0.4 * p;
  } else if (m.swingT > 0) {
    const q = 1 - m.swingT / 0.25;
    ar = lerp(-2.6, 0.7, sm01(q * 1.4));
    twist = lerp(0.4, -0.35, sm01(q * 1.6));
  }
  md.armR.rotation.x = ar;
  md.b.rotation.y = twist;
  if (m.burnT > 0) {
    const fp = now * 14 + m.walkPh;
    md.armL.rotation.x = -2.3 + Math.sin(fp) * 0.95;
    md.armR.rotation.x = -2.3 + Math.sin(fp + 2.2) * 0.95;
    md.b.rotation.y = Math.sin(now * 9 + m.x) * 0.3;
  }
  if (md.kneeL) {
    const c = Math.cos(m.walkPh);
    md.kneeL.rotation.x = moving ? 0.15 + 0.8 * Math.max(0, -c) : 0;
    md.kneeR.rotation.x = moving ? 0.15 + 0.8 * Math.max(0, c) : 0;
    let el = -0.15 - 0.25 * Math.max(0, -sw),
      er = -0.15 - 0.25 * Math.max(0, sw);
    if (casting) {
      el = er = -0.75;
    } else if (m.windT > 0) {
      const p = 1 - m.windT / m.windMax;
      er = -0.9 * p;
      if (m.move === 'slam' || m.move === 'summon') el = -0.9 * p;
    } else if (m.swingT > 0) er = -0.1;
    if (m.burnT > 0) {
      el = -0.5 + 0.45 * Math.sin(now * 17);
      er = -0.5 + 0.45 * Math.sin(now * 17 + 1.7);
    }
    md.elbowL.rotation.x = el;
    md.elbowR.rotation.x = er;
  }
  md.b.position.y = moving ? Math.abs(Math.sin(m.walkPh)) * 0.04 : Math.sin(now * 2.5 + m.walkPh) * 0.015;
  md.b.rotation.z = m.stunT > 0 ? Math.sin(now * 22) * 0.1 : 0;
  md.b.rotation.x =
    (m.charging > 0 ? 0.35 : 0) -
    0.45 * ((m.flinchT || 0) / 0.25) +
    (m.swingT > 0 ? 0.14 * (m.swingT / 0.25) : 0) -
    (casting ? 0.12 : 0);
  const show = (m.state === 'fight' || m.hurtT > 0) && !m.boss;
  m.hb.visible = show;
  if (show) {
    m.hb.position.set(m.x, fy + 1.5 * m.sc + 0.35, m.z);
    m.hb.quaternion.copy(camera.quaternion);
    m.hbFg.scale.x = Math.max(0.001, m.hp / m.maxHp);
  }
  if (m.alertT > 0) {
    m.alertT -= dt;
    m.alert.visible = true;
    m.alert.position.set(m.x, fy + 1.5 * m.sc + 0.8, m.z);
  } else m.alert.visible = false;
  if (m.xt) enemyPostAnim(m, dt, moving);
}
function hurtMonster(m, dmg, crit, heavy) {
  if (m.xt && typeof enemyHurt === 'function') {
    dmg = enemyHurt(m, dmg, crit, heavy);
    if (dmg == null) return;
  }
  m.hp -= dmg;
  m.flashT = 0.13;
  m.hurtT = 3;
  m.model.skin.emissive.setHex(0x7a1a10);
  SFX.hit();
  popup(Math.round(dmg) + (crit ? '!' : ''), m.x, 1.5 * m.sc + 0.2, m.z, crit ? 'crit' : '');
  const dx = m.x - pl.pos.x,
    dz = m.z - pl.pos.z,
    d = Math.hypot(dx, dz) || 1,
    kb = (heavy ? 7.5 : crit ? 5 : 3.4) * (m.boss ? 0.25 : m.kind === 'orc' ? 0.6 : 1);
  m.kbx = (dx / d) * kb;
  m.kbz = (dz / d) * kb;
  m.flinchT = 0.25;
  impactFx(m, heavy, crit);
  if (heavy && !m.boss) {
    m.stunT = 0.6;
    m.windT = 0;
  }
  if (m.state !== 'fight') {
    m.state = 'fight';
    m.windT = 0;
    m.cdT = 0.5;
  }
  if (m.hp <= 0) killMonster(m);
}
function killMonster(m, fell) {
  if (m.xt && typeof enemyCheatDeath === 'function' && enemyCheatDeath(m, fell)) return;
  if (m.fireG) douse(m, true);
  m.dead = true;
  m.state = 'dead';
  m.hp = 0;
  m.hb.visible = false;
  m.alert.visible = false;
  m.model.skin.emissive.setHex(0);
  stats.kills++;
  P.kills++;
  if (typeof emitGame === 'function') emitGame('kill', m);
  const xp = m.boss ? 150 + li * 40 : m.kind === 'orc' ? 40 + li * 6 : 18 + li * 3;
  if (m.boss) {
    toast(m.name + ' is slain! The portal doth awaken.', 'gold');
    map.portalActive = true;
    SFX.portal();
    addGroundItem({ k: 'coins', a: Math.round((60 + Math.random() * 40) * (1 + li * 0.4)) }, m.x - 1, m.z);
    addGroundItem(
      Math.random() < 0.5
        ? { k: 'weapon', id: rollWeapon(li * 0.9 + 1.6) }
        : { k: 'gear', id: rollGear(li * 0.9 + 1.4) },
      m.x + 1,
      m.z,
    );
    addGroundItem({ k: 'potion', id: 'greater', a: 1 }, m.x, m.z + 1.2);
    monsters.forEach((o) => {
      if (o.summon && !o.dead) killMonster(o);
    });
    guardsFall();
  } else if (m.summon && !fell && !m.noDrops) {
    if (Math.random() < 0.5)
      addGroundItem({ k: 'coins', a: Math.round((1 + Math.random() * 3) * (1 + li * 0.2)) }, m.x, m.z);
  } else if (!m.summon && !fell && !m.noDrops) {
    if (Math.random() < 0.6)
      addGroundItem({ k: 'coins', a: Math.round((3 + Math.random() * 9) * (1 + li * 0.3)) }, m.x, m.z);
    else if (Math.random() < 0.25) addGroundItem({ k: 'potion', id: 'minor', a: 1 }, m.x, m.z);
  }
  if (m.xt && typeof enemyKilled === 'function') enemyKilled(m, fell);
  gainXp(Math.round((m.summon ? 6 : xp) * (m.xpMul == null ? 1 : m.xpMul)));
}
function spawnWave(x, z, maxR, dmg, color) {
  const mesh = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  mesh.rotation.x = -PI / 2;
  mesh.position.set(x, floorAt(x, z) + 0.07, z);
  world.add(mesh);
  waves.push({ x, z, r: 0.4, maxR, dmg, hit: dmg <= 0, mesh, spd: 8.5 });
}
function updateWaves(dt) {
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i];
    w.r += w.spd * dt;
    w.mesh.scale.set(w.r, w.r, 1);
    w.mesh.material.opacity = 0.9 * (1 - w.r / w.maxR);
    const d = Math.hypot(pl.pos.x - w.x, pl.pos.z - w.z);
    if (!w.hit && Math.abs(d - w.r) < 0.55 && pl.pos.y - floorAt(pl.pos.x, pl.pos.z) < 0.45) {
      w.hit = true;
      if (hurtPlayer(w.dmg, null, 'A shockwave')) {
        const k = d || 1;
        pl.kbT = 0.2;
        pl.kb = [((pl.pos.x - w.x) / k) * 7, ((pl.pos.z - w.z) / k) * 7];
      }
    }
    if (w.r >= w.maxR) {
      world.remove(w.mesh);
      w.mesh.material.dispose();
      waves.splice(i, 1);
    }
  }
}
