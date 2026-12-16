/* ---------- player update ---------- */
const keys = {};
let locked = false,
  lockFailed = false,
  lockProbe = false,
  edgeX = 0,
  camPitch = 0.1;
function updatePlayer(dt) {
  const k = keys,
    st = STANCE[P.stance];
  if (edgeX && !locked) pl.yaw -= edgeX * 2.2 * dt;
  const fin = (k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0) + joy.y,
    str = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0) + joy.x;
  let spd = 6.5 * gearSpd() * stanceVal('spd') * (pl.boostT > 0 ? 1.5 : 1);
  if (fin < 0) spd *= 0.6;
  if (pl.animT > 0 && pl.anim !== 'parry') spd *= 0.45;
  let mf = fin,
    ms = str * 0.85;
  const mag = Math.hypot(mf, ms);
  if (mag > 1) {
    mf /= mag;
    ms /= mag;
  }
  const fx = Math.sin(pl.yaw),
    fz = Math.cos(pl.yaw);
  let vx = (fx * mf - fz * ms) * spd,
    vz = (fz * mf + fx * ms) * spd;
  if (pl.dashT > 0) {
    pl.dashT -= dt;
    vx += fx * 14;
    vz += fz * 14;
  }
  if (pl.kbT > 0) {
    pl.kbT -= dt;
    vx += pl.kb[0];
    vz += pl.kb[1];
  }
  if (pl.animT > 0 && (pl.anim === 'thrust' || pl.anim === 'twin' || pl.anim === 'sweep')) {
    const p = 1 - pl.animT / pl.animDur;
    if (p > 0.18 && p < 0.42) {
      vx += fx * 2.6;
      vz += fz * 2.6;
    }
  }
  const ox = pl.pos.x,
    oz = pl.pos.z;
  moveCircle(pl.pos, vx * dt, vz * dt, 0.34);
  pl.moving = fin || str ? spd * Math.hypot(mf, ms) : 0;
  for (const m of monsters) {
    if (m.dead) continue;
    const dx = pl.pos.x - m.x,
      dz = pl.pos.z - m.z,
      d = Math.hypot(dx, dz),
      mn = 0.34 + m.r;
    if (d < mn && d > 0.001) moveCircle(pl.pos, (dx / d) * (mn - d), (dz / d) * (mn - d), 0.34);
  }
  hexClamp();
  pl.flinchT = Math.max(0, (pl.flinchT || 0) - dt);
  if (groundAt(pl.pos.x, pl.pos.z) > pl.pos.y + 0.6) {
    pl.pos.x = ox;
    pl.pos.z = oz;
  }
  if (pl.jumpQ) {
    pl.jumpQ = false;
    if (pl.onGround) {
      pl.vy = 6.6;
      pl.onGround = false;
      SFX.jump();
    }
  }
  const gy = groundAt(pl.pos.x, pl.pos.z);
  if (pl.onGround && pl.vy <= 0 && pl.pos.y - gy < 0.4 && pl.pos.y - gy > -0.6) {
    pl.pos.y = gy;
  } else {
    const was = pl.onGround;
    pl.onGround = false;
    pl.vy -= 19 * dt;
    pl.pos.y += pl.vy * dt;
    if (pl.pos.y <= gy) {
      if (!was) SFX.step();
      pl.pos.y = gy;
      pl.vy = 0;
      pl.onGround = true;
    }
  }
  const hh = holeAt(pl.pos.x, pl.pos.z);
  if (hh) pl.lastHole = hh;
  if (pl.onGround && !hh && !map.holes.has(tl(pl.pos.z) * map.GW + tl(pl.pos.x)))
    pl.safe = { x: pl.pos.x, z: pl.pos.z };
  if (pl.pos.y < floorAt(pl.pos.x, pl.pos.z) - 1.4) {
    pitFall(pl.lastHole);
    return;
  }
  if (pl.animT > 0) pl.animT -= dt;
  if (pl.anim === 'drink' && !pl.drinkDone && (pl.animT <= 0 || 1 - pl.animT / pl.animDur >= 0.55)) {
    pl.drinkDone = true;
    heal((pl.drinkKind === 'greater' ? 80 : 35) * (1 + 0.15 * talent('herbalist')));
    SFX.gulp();
  }
  for (let i = pl.hitQ.length - 1; i >= 0; i--) {
    const h = pl.hitQ[i];
    h.t -= dt;
    if (h.t <= 0) {
      pl.hitQ.splice(i, 1);
      resolveHit(h.a);
    }
  }
  if (mouseHeld) tryAttack(P.attack, true);
  if (pl.moving && pl.onGround) {
    pl.stepT -= dt;
    if (pl.stepT <= 0) {
      pl.stepT = 0.36;
      SFX.step();
    }
  }
  if (pl.torchLit) {
    pl.fuel -= (dt / (1 + affixSum('fuel'))) * (typeof fuelMul === 'function' ? fuelMul() : 1);
    if (pl.fuel <= 0) {
      if (P.torches > 0) {
        P.torches--;
        pl.fuel = TORCH_FUEL;
        toast('Thy torch burneth out. Thou kindlest a fresh one.');
      } else {
        pl.torchLit = false;
        pl.fuel = 0;
        toast('Thy torch guttereth and dieth. Darkness closeth in.', 'bad');
      }
    }
    if (Math.random() < dt * 3) SFX.crackle(0.6);
  }
  for (const id in pl.cd) pl.cd[id] = Math.max(0, pl.cd[id] - dt);
  for (const id in pl.tcd) pl.tcd[id] = Math.max(0, pl.tcd[id] - dt);
  pl.parryT = Math.max(0, pl.parryT - dt);
  combatTick(dt);
  pl.ironT = Math.max(0, pl.ironT - dt);
  pl.boostT = Math.max(0, pl.boostT - dt);
  pl.invT = Math.max(0, pl.invT - dt);
  if (pl.mendT > 0) {
    pl.mendT -= dt;
    heal(8 * dt, true);
  }
  if (map.portalActive && Math.hypot(pl.pos.x - map.portal.x, pl.pos.z - map.portal.z) < 1.9) completeLevel();
}
function updateFocus() {
  let best = null,
    bs = 1e9;
  const fx = Math.sin(pl.yaw),
    fz = Math.cos(pl.yaw);
  for (const it of interacts) {
    if (it.off) continue;
    const dx = it.x - pl.pos.x,
      dz = it.z - pl.pos.z,
      d = Math.hypot(dx, dz);
    if (d > (it.r || 2.2)) continue;
    const dot = (dx * fx + dz * fz) / (d || 1);
    if (d > 1.1 && dot < 0.3) continue;
    const s = d - dot * 1.3;
    if (s < bs) {
      bs = s;
      best = it;
    }
  }
  focus = best;
}
function animElf(dt) {
  const e = elf;
  if (pl.moving) pl.walkPh += dt * pl.moving * 1.6;
  pl.walkAmp = lerp(pl.walkAmp, pl.moving ? Math.min(1, pl.moving / 4) : 0, Math.min(1, dt * 10));
  const s = Math.sin(pl.walkPh) * pl.walkAmp;
  e.legL.rotation.x = pl.onGround ? s * 0.75 : -0.6;
  e.legR.rotation.x = pl.onGround ? -s * 0.75 : 0.35;
  e.armL.rotation.x = torchInLeft() ? -1.1 : -s * 0.5;
  if (e.kneeL) {
    const ph = pl.walkPh,
      A = pl.walkAmp;
    if (pl.onGround) {
      e.kneeL.rotation.x = (0.1 + 0.9 * Math.max(0, -Math.cos(ph))) * A;
      e.kneeR.rotation.x = (0.1 + 0.9 * Math.max(0, Math.cos(ph))) * A;
    } else {
      e.kneeL.rotation.x = 0.9;
      e.kneeR.rotation.x = 0.4;
    }
    e.elbowL.rotation.x = torchInLeft() ? 0 : -0.15 - 0.35 * Math.max(0, -s);
    e.elbowR.rotation.x = pl.animT > 0 ? -0.25 : 0;
  }
  e.b.position.y = Math.abs(Math.sin(pl.walkPh)) * 0.05 * pl.walkAmp;
  e.b.rotation.y = 0;
  let wrx = 0.12,
    wx = -0.32,
    wy = 0.95,
    wz = 0.14,
    arx = -0.35 + s * 0.2,
    lean = 0,
    dip = 0,
    stance = 0,
    elR = 0;
  if (pl.animT > 0) {
    const p = 1 - pl.animT / pl.animDur;
    switch (pl.anim) {
      case 'thrust': {
        const w = sm01(p / 0.2),
          k = sm01((p - 0.2) / 0.16),
          r = sm01((p - 0.52) / 0.48),
          ext = -0.2 * w * (1 - k) + 0.95 * k * (1 - r);
        wrx = PI / 2;
        wy = 1.22 + 0.04 * k * (1 - r);
        wz = 0.1 + ext;
        arx = -1.4 + 0.15 * w * (1 - k);
        e.b.rotation.y = 0.4 * w * (1 - k) - 0.28 * k * (1 - r);
        lean = 0.16 * k * (1 - r) - 0.05 * w * (1 - k);
        dip = 0.07 * k * (1 - r);
        stance = Math.max(w, k) * (1 - r);
        elR = -0.7 * w * (1 - k);
        break;
      }
      case 'twin': {
        const j = Math.abs(Math.sin(p * 2 * PI)),
          r = sm01((p - 0.8) / 0.2);
        wrx = PI / 2;
        wy = 1.24;
        wz = 0.05 + Math.pow(j, 0.7) * 0.85 * (1 - r);
        arx = -1.4;
        e.b.rotation.y = 0.22 * Math.sin(p * 4 * PI + PI / 2) * (1 - r);
        lean = 0.12 * j * (1 - r);
        dip = 0.05 * j;
        stance = 1 - r;
        elR = -0.5 * (1 - j);
        break;
      }
      case 'sweep': {
        const w = sm01(p / 0.25),
          k = sm01((p - 0.25) / 0.35),
          r = sm01((p - 0.62) / 0.38);
        wrx = PI / 2;
        wy = 1.18;
        wz = 0.45;
        arx = -1.4;
        e.b.rotation.y = (1.4 * w * (1 - k) - 1.45 * k) * (1 - r);
        lean = 0.1 * k * (1 - r);
        dip = 0.1 * k * (1 - r);
        stance = w * (1 - r);
        break;
      }
      case 'spin': {
        const w = sm01(p / 0.12),
          k = sm01((p - 0.12) / 0.78);
        wrx = PI / 2;
        wy = 1.15;
        wz = 0.45;
        arx = -1.4;
        e.b.rotation.y = 0.5 * w * (1 - k) - k * PI * 4;
        dip = 0.12 * Math.sin(Math.min(1, p * 1.1) * PI);
        stance = 1 - sm01((p - 0.9) / 0.1);
        break;
      }
      case 'sky':
        wrx = p < 0.6 ? -0.4 : PI / 2 + 0.5;
        wy = p < 0.6 ? 1.6 : 1.0;
        wz = 0.3;
        arx = p < 0.6 ? -2.8 : -1.2;
        dip =
          (p < 0.14 ? 0.18 * sm01(p / 0.14) : 0) +
          (p > 0.62 && p < 0.85 ? 0.2 * Math.sin(((p - 0.62) / 0.23) * PI) : 0);
        lean = p > 0.6 ? 0.25 * (1 - sm01((p - 0.75) / 0.25)) : -0.08;
        break;
      case 'cast': {
        const u = sm01(p / 0.22) * (1 - sm01((p - 0.72) / 0.28)),
          k = Math.sin(clamp((p - 0.18) / 0.3, 0, 1) * PI);
        arx = lerp(-0.35, -1.85, u) - 0.3 * k;
        e.armL.rotation.x = lerp(e.armL.rotation.x, -1.85 - 0.3 * k, u);
        if (e.elbowL) e.elbowL.rotation.x = lerp(e.elbowL.rotation.x, -0.1, u);
        elR = -0.1 * u;
        wrx = 0.12 + 0.35 * u;
        wy = 0.95 + 0.3 * u;
        wz = 0.14 + 0.25 * u;
        lean = 0.1 * u + 0.06 * k;
        dip = 0.04 * k;
        stance = u;
        break;
      }
      case 'parry':
        wrx = 0.1;
        wy = 1.25;
        wz = 0.45;
        arx = -1.2;
        e.b.rotation.y = 0.5;
        stance = 0.6;
        break;
    }
  }
  if (pl.flinchT > 0) {
    const f = pl.flinchT / 0.22;
    lean -= 0.28 * f;
    dip += 0.04 * f;
  }
  e.b.rotation.x = lean;
  e.b.position.y -= dip;
  if (stance > 0 && pl.onGround && pl.walkAmp < 0.4) {
    const st = stance * (1 - pl.walkAmp / 0.4);
    e.legL.rotation.x = lerp(e.legL.rotation.x, -0.42, st);
    e.legR.rotation.x = lerp(e.legR.rotation.x, 0.32, st);
    if (e.kneeL) {
      e.kneeL.rotation.x = lerp(e.kneeL.rotation.x, 0.38, st);
      e.kneeR.rotation.x = lerp(e.kneeR.rotation.x, 0.3, st);
    }
  }
  if (e.elbowR && pl.animT > 0) e.elbowR.rotation.x = elR;
  if (pl.anim === 'drink' && pl.animT > 0) {
    const p = 1 - pl.animT / pl.animDur,
      u = sm01(p / 0.28) * (1 - sm01((p - 0.8) / 0.2)),
      tip = sm01((p - 0.3) / 0.15) * (1 - sm01((p - 0.72) / 0.12));
    e.armL.rotation.x = lerp(e.armL.rotation.x, DRINK.ax, u);
    e.armL.rotation.z = DRINK.az * u;
    if (e.elbowL) e.elbowL.rotation.x = DRINK.el * u + DRINK.et * tip;
    e.head.rotation.x = DRINK.hx * tip;
    elfPot.rotation.set(DRINK.px + DRINK.pt * tip, 0, DRINK.pz);
    elfPot.visible = u > 0.04;
  } else {
    e.armL.rotation.z = 0;
    e.head.rotation.x = 0;
    elfPot.visible = false;
  }
  // at rest the spear leans out over the shoulder instead of standing upright in the middle of the view
  const rest = pl.animT > 0 || wieldsTorch() ? 0 : 1;
  pl.wRest = lerp(pl.wRest == null ? 1 : pl.wRest, rest, Math.min(1, dt * (rest ? 5 : 16)));
  e.wpn.rotation.x = wrx;
  e.wpn.rotation.z = 0.45 * pl.wRest; // tip leans out over the right shoulder
  e.wpn.position.set(wx, wy, wz);
  e.armR.rotation.x = arx;
  e.g.position.copy(pl.pos);
  e.g.rotation.y = pl.yaw;
}
