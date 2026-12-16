/* ---------- camera, lights, ambience ---------- */
const camPos = new THREE.Vector3(),
  camLook = new THREE.Vector3();
let camInit = false;
// over-the-shoulder framing: the camera sits off the elf's left shoulder so the elf and the spear (right hand) stand to
// the right of the screen centre. Tall portrait screens pull back and up, widen the view and look further ahead, so
// the elf takes about a fifth of the screen height with the corridor ahead in view. The FOV setting is the base.
const CAMV = { fov: 62, fade: 1, mats: new Map(), faded: false, best: 1 };
function camFrame() {
  const a = camera.aspect,
    port = clamp((1 - a) / 0.55, 0, 1); // 0 on landscape, 1 on a phone held upright
  return {
    side: lerp(-0.95, -0.3, port),
    dist: lerp(4.4, 6.6, port),
    up: lerp(1.15, 2.2, port), // (the ceiling caps the camera at WH - 0.25 anyway)
    fov: (typeof getSetting === 'function' ? getSetting('fov') : 62) + lerp(0, 10, port),
    drop: lerp(0, 0.8, port),
    ahead: lerp(3, 4.6, port),
    rise: lerp(0.9, 1.5, port), // how much higher the camera goes when walls pull it in (looks down over the elf)
  };
}
// how far (0..1) the camera can go from the head (hx,hz) toward (dx,dz) before a wall gets within 0.22 of it
function camFree(hx, hz, dx, dz) {
  for (let s = 0.025; s <= 1.0001; s += 0.025) {
    const x = hx + (dx - hx) * s,
      z = hz + (dz - hz) * s;
    if (
      solidAt(x + 0.22, z + 0.22) ||
      solidAt(x - 0.22, z - 0.22) ||
      solidAt(x + 0.22, z - 0.22) ||
      solidAt(x - 0.22, z + 0.22)
    )
      return Math.max(0.1, s - 0.04);
  }
  return 1;
}
function updateCamera(dt, t) {
  const CF0 = camFrame();
  if (Math.abs(camera.fov - CF0.fov) > 0.05) {
    camera.fov = CF0.fov;
    camera.updateProjectionMatrix();
  }
  const still = typeof motionReduced === 'function' && motionReduced(),
    yaw = pl.yaw + (running || still ? 0 : Math.sin(t * 0.25) * 0.6),
    fx = Math.sin(yaw),
    fz = Math.cos(yaw);
  const rx = -fz,
    rz = fx,
    hx = pl.pos.x,
    hy = pl.pos.y + 1.55,
    hz = pl.pos.z,
    dist = CF0.dist;
  // collision: if the shoulder offset is what hits the wall, slide toward the centre line before pulling in
  let side = CF0.side,
    dx = hx - fx * dist + rx * side,
    dz = hz - fz * dist + rz * side,
    want = camFree(hx, hz, dx, dz);
  for (const k of [0.5, 0]) {
    if (want >= 0.999) break;
    const sx = hx - fx * dist + rx * side * k,
      sz = hz - fz * dist + rz * side * k,
      b = camFree(hx, hz, sx, sz);
    if (b > want + 0.05) {
      want = b;
      side = CF0.side * k;
      dx = sx;
      dz = sz;
    }
  }
  // pull in at once when a wall comes between (the position smoothing below softens it), ease back out slowly so
  // passing pillars and doorways does not pump the camera in and out
  if (!camInit || want < CAMV.best) CAMV.best = want;
  else CAMV.best += (want - CAMV.best) * (1 - Math.exp(-dt * 2.5));
  const best = CAMV.best,
    dy = hy + CF0.up + camPitch * 1.4;
  const tx = hx + (dx - hx) * best,
    tz = hz + (dz - hz) * best,
    ty = Math.min(WH - 0.25, hy + (dy - hy) * best + (1 - best) * CF0.rise);
  const lx = hx + fx * CF0.ahead + rx * side * 0.6,
    ly = hy - 0.35 - CF0.drop - (1 - best) * 0.4 - camPitch * 3,
    lz = hz + fz * CF0.ahead + rz * side * 0.6;
  if (!camInit) {
    camPos.set(tx, ty, tz);
    camLook.set(lx, ly, lz);
    camInit = true;
  }
  const k = 1 - Math.exp(-dt * 11);
  camPos.x += (tx - camPos.x) * k;
  camPos.y += (ty - camPos.y) * (still ? 1 - Math.exp(-dt * 4) : k); // reduced motion: damp vertical bob
  camPos.z += (tz - camPos.z) * k;
  if (solidAt(camPos.x, camPos.z)) camPos.set(tx, ty, tz);
  camLook.x += (lx - camLook.x) * k;
  camLook.y += (ly - camLook.y) * k;
  camLook.z += (lz - camLook.z) * k;
  camera.position.copy(camPos);
  if (shake > 0 && typeof shakeAllowed === 'function' && !shakeAllowed()) shake = 0; // settings: shake off / reduced motion
  if (shake > 0) {
    shake = Math.max(0, shake - dt);
    const a = shake * 0.18;
    camera.position.x += (Math.random() - 0.5) * a;
    camera.position.y += (Math.random() - 0.5) * a;
    camera.position.z += (Math.random() - 0.5) * a;
  }
  camera.lookAt(camLook);
  const near = (best * dist) / 4.4; // how far out the camera is, in landscape terms (portrait sits further back)
  elf.g.visible = near > 0.25;
  elfFade(dt, near);
  fillL.position.set(lerp(camPos.x, hx, 0.45), hy + 0.3, lerp(camPos.z, hz, 0.45));
  fillL.intensity = def.dark ? (pl.torchLit ? 0.9 : 0.12) : 0.6;
}
// fade the elf when it stands over the middle of the view (walls push the camera in close behind it)
function elfFade(dt, best) {
  let want = 1;
  if (elf.g.visible && running) {
    tmpV.set(pl.pos.x, pl.pos.y + 1.2, pl.pos.z).project(camera);
    const centre = Math.abs(tmpV.x) < 0.22 && tmpV.y > -0.6 && tmpV.y < 0.5;
    if (centre && best < 0.55) want = 0.35;
  }
  CAMV.fade += (want - CAMV.fade) * Math.min(1, dt * 8);
  if (CAMV.fade > 0.985) {
    if (CAMV.faded) {
      CAMV.faded = false;
      elf.g.traverse((o) => {
        if (o.isMesh && o.userData.fadeOrig && o.material === o.userData.fadeMat) o.material = o.userData.fadeOrig;
      });
    }
    return;
  }
  CAMV.faded = true;
  elf.g.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    if (o.material !== o.userData.fadeMat) {
      // shared materials (mc cache) are cloned once per original so nothing else fades with the elf
      let c = CAMV.mats.get(o.material);
      if (!c) {
        c = o.material.clone();
        c.transparent = true;
        c.userData.baseOp = o.material.opacity;
        CAMV.mats.set(o.material, c);
      }
      o.userData.fadeOrig = o.material;
      o.userData.fadeMat = c;
      o.material = c;
    }
    o.material.opacity = o.material.userData.baseOp * CAMV.fade;
  });
}
function updateLights(t) {
  const px = pl.pos.x,
    pz = pl.pos.z;
  for (const s of litList) s.d2 = (s.lx - px) * (s.lx - px) + (s.lz - pz) * (s.lz - pz);
  litList.sort((a, b) => a.d2 - b.d2);
  for (let i = 0; i < pool.length; i++) {
    const l = pool[i],
      s = litList[i];
    if (s && s.d2 < 1100) {
      l.position.set(s.lx, s.ly || 2.45, s.lz);
      l.intensity = (def.dark ? 2.0 : 2.4) * (0.82 + 0.18 * Math.sin(t * 13 + s.ph) * Math.sin(t * 4.7 + s.ph * 2));
    } else l.intensity = 0;
  }
  for (const s of litList) if (s.d2 < 1600) flick(s.flame, t, s.ph);
  if (pl.torchLit) {
    const fl = wieldsTorch() && elf.wpnFlame ? elf.wpnFlame : elf.flame;
    fl.getWorldPosition(tmpV);
    ptl.position.copy(tmpV);
    ptl.position.y += 0.35;
    ptl.intensity = 2.7 * (0.86 + 0.14 * Math.sin(t * 15) * Math.sin(t * 6.1));
    flick(fl, t, 1);
  } else ptl.intensity = 0;
  for (const m of monsters) if (m.fireG) for (const c of m.fireG.children) flick(c, t, c.userData.ph);
  elf.torchG.visible = torchInLeft() && !(pl.anim === 'drink' && pl.animT > 0);
  if (elf.wpnFlame) elf.wpnFlame.visible = pl.torchLit;
  if (wieldsTorch() && !pl.torchLit && running) unwieldTorch();
  if (map.portalActive) {
    portalL.intensity = 2.6 + Math.sin(t * 3) * 0.6;
    portalObj.disc.material.opacity = Math.min(1, portalObj.disc.material.opacity + 0.02);
    portalObj.disc.rotation.z = -t * 1.4;
  }
  if (litList.length && litList[0].d2 < 20 && Math.random() < 0.04) SFX.crackle(1 - litList[0].d2 / 20);
}
const ripMatBase = new THREE.MeshBasicMaterial({ color: 0x9ab8c8, transparent: true, opacity: 0.5, depthWrite: false });
function updateAmbient(dt, t) {
  for (const d of dripPts) {
    d.t -= dt;
    if (d.t <= 0) {
      d.t = 1.5 + Math.random() * 5;
      const m = dropPool.pop() || new THREE.Mesh(dropGeo, dropMat);
      m.scale.set(1, 2.6, 1);
      m.position.set(d.x, WH - 0.36, d.z);
      world.add(m);
      drops.push({ m, vy: 0, d });
    }
  }
  for (let i = drops.length - 1; i >= 0; i--) {
    const o = drops[i];
    o.vy -= 16 * dt;
    o.m.position.y += o.vy * dt;
    if (o.m.position.y <= (o.d.fy || 0) + 0.03) {
      world.remove(o.m);
      dropPool.push(o.m);
      drops.splice(i, 1);
      const r = new THREE.Mesh(ripGeo, ripMatBase.clone());
      r.rotation.x = -PI / 2;
      r.position.set(o.d.x, (o.d.fy || 0) + 0.02, o.d.z);
      r.scale.setScalar(0.05);
      world.add(r);
      ripples.push({ r, t: 0 });
      const ds = Math.hypot(o.d.x - pl.pos.x, o.d.z - pl.pos.z);
      if (ds < 14 && running) SFX.drip(1 - ds / 14);
    }
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const o = ripples[i];
    o.t += dt;
    const k = o.t / 0.8;
    o.r.scale.setScalar(0.05 + k * 0.5);
    o.r.material.opacity = 0.55 * (1 - k);
    if (k >= 1) {
      world.remove(o.r);
      o.r.material.dispose();
      ripples.splice(i, 1);
    }
  }
  for (const o of items3) {
    o.g.position.y = (o.by || 0) + 0.04 + Math.sin(t * 2 + o.ph) * 0.04;
    o.g.rotation.y = t * 0.6 + o.ph;
  }
  for (const pz of map.puzzles) {
    if (pz.alt) pz.alt.userData.sp.position.y = 1.6 + Math.sin(t * 1.8) * 0.08;
    if (pz.spin) for (const s of pz.spin) s.o.rotation[s.ax] += s.v * dt;
  }
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i];
    w.t += dt;
    const k = Math.min(1, w.t / w.dur),
      e = k * k * (3 - 2 * k);
    w.obj[w.key] = lerp(w.from, w.to, e);
    if (k >= 1) {
      tweens.splice(i, 1);
      if (w.done) w.done();
    }
  }
}
