/* ---------- combat feel: hit-stop, impact sparks, weapon trail; orc binding circles ---------- */
let hitStop = 0;
const sm01 = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
function addHitStop(s) {
  if (typeof motionReduced === 'function' && motionReduced()) return;
  hitStop = Math.max(hitStop, s);
}
const FX = { sparks: [], mats: {}, trail: null, tex: null };
const hexL = vLight(0x6aff3c, 0, 8, 2, 6); // virtual light from the fixed pool (10-three-setup.js)
function fxTex() {
  if (FX.tex) return FX.tex;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d'),
    g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  FX.tex = new THREE.CanvasTexture(c);
  return FX.tex;
}
// Sparks and blood drops: two pooled THREE.Points (additive sparks, normally blended blood), one draw call each,
// drawn like the old one-sprite-per-particle version (same texture, colour, world size, tone mapping, no fog).
const SPARK_N = 384;
function sparkPool(blood) {
  const g = new THREE.BufferGeometry(),
    pos = new Float32Array(SPARK_N * 3),
    col = new Float32Array(SPARK_N * 3),
    sz = new Float32Array(SPARK_N);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1).setUsage(THREE.DynamicDrawUsage));
  g.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: fxTex() }, uScale: FIREU.uScale, uOp: { value: blood ? 0.9 : 1 } },
    vertexShader:
      'attribute float aSize;attribute vec3 color;varying vec3 vC;uniform float uScale;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*uScale/max(.05,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader:
      'uniform sampler2D map;uniform float uOp;varying vec3 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC*t.rgb,t.a*uOp);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    blending: blood ? THREE.NormalBlending : THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const p = new THREE.Points(g, mat);
  p.frustumCulled = false;
  scene.add(p);
  return { p, pos, col, sz, a: [] };
}
const SPK = [null, null]; // [sparks, blood], made on first use
const _spC = new THREE.Color();
function spawnSparks(x, y, z, n, col, spd, blood, dir) {
  const S = SPK[blood ? 1 : 0] || (SPK[blood ? 1 : 0] = sparkPool(blood));
  _spC.set(col);
  for (let i = 0; i < n; i++) {
    const sz = blood ? 0.06 + Math.random() * 0.06 : 0.04 + Math.random() * 0.06;
    const a = Math.random() * PI * 2,
      u = Math.random() * 2 - 1,
      r = Math.sqrt(1 - u * u),
      v = spd * (0.4 + Math.random() * 0.8);
    let vx = Math.cos(a) * r * v,
      vz = Math.sin(a) * r * v;
    if (dir) {
      vx += dir[0] * spd * 0.7;
      vz += dir[1] * spd * 0.7;
    }
    const life = (blood ? 0.45 : 0.25) + Math.random() * 0.3;
    if (S.a.length >= SPARK_N) S.a.shift(); // full: the oldest goes
    S.a.push({
      x,
      y,
      z,
      sz,
      vx,
      vy: Math.abs(u) * v * 0.8 + (blood ? 0.8 : 1.4),
      vz,
      t: 0,
      life,
      r: _spC.r,
      g: _spC.g,
      b: _spC.b,
    });
  }
}
function updateSparks(dt) {
  FIREU.uScale.value = renderer.domElement.height / (2 * Math.tan((camera.fov * PI) / 360));
  for (let b = 0; b < 2; b++) {
    const S = SPK[b];
    if (!S) continue;
    const A = S.a,
      grav = b ? 11 : 7;
    let n = 0;
    for (let i = 0; i < A.length; i++) {
      const p = A[i];
      p.t += dt;
      p.vy -= grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const k = 1 - p.t / p.life;
      if (k <= 0 || p.y < floorAt(p.x, p.z)) continue;
      A[n] = p;
      S.pos[n * 3] = p.x;
      S.pos[n * 3 + 1] = p.y;
      S.pos[n * 3 + 2] = p.z;
      S.col[n * 3] = p.r;
      S.col[n * 3 + 1] = p.g;
      S.col[n * 3 + 2] = p.b;
      S.sz[n] = p.sz * (0.35 + 0.65 * k);
      n++;
    }
    A.length = n;
    const g = S.p.geometry;
    g.setDrawRange(0, n);
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.aSize.needsUpdate = true;
  }
}
const TRAIL_N = 12,
  TIP_Y = { spear: 1.86, sword: 1.34, axe: 1.0, glaive: 2.3, torch: 0.95 },
  trailA = new THREE.Vector3(),
  trailB = new THREE.Vector3();
function trailInit() {
  const g = new THREE.BufferGeometry(),
    idx = [];
  for (let i = 0; i < TRAIL_N - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  g.setIndex(idx);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 6), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 6), 3));
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  m.frustumCulled = false;
  m.visible = false;
  scene.add(m);
  FX.trail = { m, pts: [] };
}
function updateTrail() {
  if (!FX.trail) trailInit();
  const T = FX.trail,
    on = pl.animT > 0 && pl.anim && pl.anim !== 'parry' && pl.anim !== 'drink' && elf.g.visible;
  if (on) {
    const ty = TIP_Y[WEAP[P.equip.weapon].k] || 1.5;
    elf.wpn.updateMatrixWorld(true);
    trailA.set(0, ty, 0).applyMatrix4(elf.wpn.matrixWorld);
    trailB.set(0, ty * 0.5, 0).applyMatrix4(elf.wpn.matrixWorld);
    T.pts.unshift([trailA.x, trailA.y, trailA.z, trailB.x, trailB.y, trailB.z]);
    if (T.pts.length > TRAIL_N) T.pts.length = TRAIL_N;
  } else if (T.pts.length) T.pts.pop();
  if (T.pts.length < 2) {
    T.m.visible = false;
    return;
  }
  T.m.visible = true;
  const P_ = T.m.geometry.attributes.position.array,
    C = T.m.geometry.attributes.color.array,
    n = T.pts.length;
  for (let i = 0; i < TRAIL_N; i++) {
    const q = T.pts[Math.min(i, n - 1)],
      k = i < n ? Math.pow(1 - i / (TRAIL_N - 1), 1.6) : 0;
    P_.set(q, i * 6);
    C[i * 6] = 0.95 * k * 0.5;
    C[i * 6 + 1] = 0.88 * k * 0.5;
    C[i * 6 + 2] = 0.7 * k * 0.5;
    C[i * 6 + 3] = C[i * 6 + 4] = C[i * 6 + 5] = 0;
  }
  T.m.geometry.attributes.position.needsUpdate = true;
  T.m.geometry.attributes.color.needsUpdate = true;
}
function updateFx(dt) {
  spellsUpdate(dt);
  updateSparks(dt);
  updateTrail();
  updateHex(dt);
  updateKnives(dt);
}
function impactFx(m, heavy, crit) {
  const dx = m.x - pl.pos.x,
    dz = m.z - pl.pos.z,
    d = Math.hypot(dx, dz) || 1,
    ux = dx / d,
    uz = dz / d,
    hx = m.x - ux * m.r * 0.8,
    hz = m.z - uz * m.r * 0.8,
    hy = floorAt(m.x, m.z) + 0.95 * m.sc;
  spawnSparks(hx, hy, hz, heavy || crit ? 12 : 7, 0xffd9a0, 3.5, false, [-ux, -uz]);
  spawnSparks(hx, hy, hz, heavy ? 9 : 5, m.kind === 'orc' ? 0x3a0806 : 0x4a0a06, 2.4, true, [ux, uz]);
  addHitStop(heavy ? 0.12 : crit ? 0.09 : 0.055);
  shake = Math.max(shake, heavy ? 0.22 : crit ? 0.16 : 0.09);
}

/* orc binding circle: telegraphed under the player; if it closes on them they are held inside while the caster rushes in */
const HEX = { c: null, tex: null, wtex: null },
  HEX_COL = 0x6aff3c;
function hexTex() {
  if (HEX.tex) return HEX.tex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.translate(128, 128);
  x.strokeStyle = '#fff';
  x.fillStyle = '#fff';
  x.shadowColor = '#fff';
  x.shadowBlur = 6;
  x.lineWidth = 5;
  x.beginPath();
  x.arc(0, 0, 118, 0, PI * 2);
  x.stroke();
  x.lineWidth = 2;
  x.beginPath();
  x.arc(0, 0, 104, 0, PI * 2);
  x.stroke();
  x.beginPath();
  x.arc(0, 0, 58, 0, PI * 2);
  x.stroke();
  x.lineWidth = 2.5;
  x.beginPath();
  for (let i = 0; i <= 5; i++) {
    const a = -PI / 2 + (i * PI * 4) / 5;
    const px = Math.cos(a) * 102,
      py = Math.sin(a) * 102;
    i ? x.lineTo(px, py) : x.moveTo(px, py);
  }
  x.stroke();
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2;
    x.save();
    x.rotate(a);
    x.translate(0, -111);
    x.lineWidth = 2;
    x.beginPath();
    for (let k = 0; k < 3; k++) {
      x.moveTo((rnd() - 0.5) * 9, (rnd() - 0.5) * 7);
      x.lineTo((rnd() - 0.5) * 9, (rnd() - 0.5) * 7);
    }
    x.stroke();
    x.restore();
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    x.beginPath();
    x.arc(Math.cos(a) * 81, Math.sin(a) * 81, 4, 0, PI * 2);
    x.fill();
  }
  HEX.tex = new THREE.CanvasTexture(c);
  return HEX.tex;
}
function hexWallTex() {
  if (HEX.wtex) return HEX.wtex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const x = c.getContext('2d'),
    g = x.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0, 'rgba(255,255,255,.95)');
  g.addColorStop(0.35, 'rgba(255,255,255,.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 128);
  x.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 4; i++) x.fillRect(i * 16 + 6, 0, 3, 128);
  HEX.wtex = new THREE.CanvasTexture(c);
  HEX.wtex.wrapS = THREE.RepeatWrapping;
  HEX.wtex.repeat.x = 6;
  return HEX.wtex;
}
function startHex(m) {
  const px = pl.pos.x,
    pz = pl.pos.z,
    R = m.boss ? 2.05 : 1.7,
    form = m.boss ? 0.95 : 1.15;
  const disc = new THREE.Mesh(
    new THREE.PlaneGeometry(R * 2.15, R * 2.15),
    new THREE.MeshBasicMaterial({
      map: hexTex(),
      color: HEX_COL,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  disc.rotation.x = -PI / 2;
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, 2.2, 40, 1, true),
    new THREE.MeshBasicMaterial({
      map: hexWallTex(),
      color: HEX_COL,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  wall.position.y = 1.1;
  wall.scale.y = 0.01;
  const grp = new THREE.Group();
  grp.add(disc, wall);
  grp.position.set(px, floorAt(px, pz) + 0.05, pz);
  world.add(grp);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: fxTex(),
      color: HEX_COL,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  world.add(glow);
  HEX.c = { m, x: px, z: pz, R, grp, disc, wall, glow, t: 0, form, state: 'form', trapT: 0, f: 0 };
  m.move = 'hex';
  m.windT = m.windMax = form;
  m.hexCd = (m.boss ? 7 : 9) + Math.random() * 4;
  hexL.position.set(px, floorAt(px, pz) + 0.6, pz);
  SFX.hexCast();
  popup('A binding circle!', px, floorAt(px, pz) + 2, pz, 'bad');
}
function hexEnd(kind) {
  const c = HEX.c;
  if (!c || c.state === 'fade') return;
  if (c.m) c.m.hexRush = 0;
  c.state = 'fade';
  c.f = 0.45;
  c.glow.visible = false;
  if (kind === 'miss') popup('Thou hast escaped!', pl.pos.x, pl.pos.y + 2, pl.pos.z, 'good');
  else if (kind === 'free') {
    popup('Free at last!', pl.pos.x, pl.pos.y + 2, pl.pos.z, 'good');
    SFX.hexBreak();
  }
}
function hexKill() {
  const c = HEX.c;
  if (!c) return;
  if (world) {
    world.remove(c.grp);
    world.remove(c.glow);
  }
  [c.disc, c.wall].forEach((o) => {
    o.geometry.dispose();
    o.material.dispose();
  });
  c.glow.material.dispose();
  HEX.c = null;
  hexL.intensity = 0;
}
function hexHolds() {
  return !!(HEX.c && HEX.c.state === 'trap');
}
function updateHex(dt) {
  const c = HEX.c;
  if (!c) return;
  c.t += dt;
  const m = c.m,
    now = c.t;
  if (c.state === 'form') {
    const k = Math.min(1, c.t / c.form);
    c.disc.material.opacity = 0.15 + 0.75 * k;
    c.disc.rotation.z += dt * (0.8 + k * 3.5);
    c.disc.scale.setScalar(1.3 - 0.3 * sm01(k));
    hexL.intensity = 2.2 * k;
    const fy = floorAt(m.x, m.z),
      hx = m.x + Math.sin(m.yaw) * 0.45 * m.sc,
      hz = m.z + Math.cos(m.yaw) * 0.45 * m.sc;
    c.glow.position.set(hx, fy + 1.25 * m.sc, hz);
    const gs = (0.5 + 0.35 * Math.sin(now * 24)) * m.sc * 0.55;
    c.glow.scale.set(gs, gs, 1);
    if (m.dead || m.stunT > 0 || m.state !== 'fight' || m.fallT != null) {
      hexEnd('fizzle');
      return;
    }
    if (c.t >= c.form) {
      if (Math.hypot(pl.pos.x - c.x, pl.pos.z - c.z) < c.R - 0.12 && P.hp > 0) {
        c.state = 'trap';
        c.trapT = m.boss ? 4 : 3.4;
        c.glow.visible = false;
        m.hexRush = c.trapT;
        m.windT = 0;
        m.cdT = 0;
        m.hexBonus = true;
        SFX.hexTrap();
        shake = Math.max(shake, 0.3);
        addHitStop(0.08);
        toast(`Thou art bound within a spell circle! ${m.name} closeth in for the kill.`, 'bad');
      } else hexEnd('miss');
    }
  } else if (c.state === 'trap') {
    c.trapT -= dt;
    const w = Math.min(1, (c.t - c.form) / 0.18);
    c.wall.scale.y = w;
    c.wall.material.opacity = (0.55 + 0.2 * Math.sin(now * 11)) * w;
    c.disc.material.opacity = 0.95;
    c.disc.rotation.z += dt * 1.2;
    c.wall.material.map.offset.x += dt * 0.25;
    hexL.intensity = 2.6 + 0.6 * Math.sin(now * 9);
    if (c.trapT <= 0 || m.dead || m.fallT != null) hexEnd('free');
  } else {
    c.f -= dt;
    const k = Math.max(0, c.f / 0.45);
    c.disc.material.opacity *= k > 0 ? 0.9 : 0;
    c.wall.material.opacity *= k > 0 ? 0.85 : 0;
    c.wall.scale.y = Math.max(0.01, c.wall.scale.y * k);
    hexL.intensity *= 0.85;
    if (c.f <= 0) hexKill();
  }
}
/* goblin throwing daggers: a short overhand wind-up, then a spinning blade that sticks where it lands; Parry knocks it away */
const KN = { list: [], geo: null, told: false };
function knifeGeo() {
  if (KN.geo) return KN.geo;
  const blade = new THREE.ConeGeometry(0.04, 0.28, 4);
  blade.scale(1, 1, 0.35);
  blade.translate(0, 0.18, 0);
  const grip = new THREE.CylinderGeometry(0.018, 0.021, 0.12, 6);
  grip.translate(0, -0.02, 0);
  const guard = new THREE.BoxGeometry(0.1, 0.02, 0.03);
  guard.translate(0, 0.045, 0);
  [blade, grip, guard].forEach((g) => (g.userData.keep = 1));
  KN.geo = { blade, grip, guard };
  return KN.geo;
}
function makeKnife() {
  const G = knifeGeo(),
    g = new THREE.Group();
  g.add(
    new THREE.Mesh(G.blade, mc(0xc4c8d0, { metalness: 0.85, roughness: 0.28 })),
    new THREE.Mesh(G.grip, mc(0x3a2614)),
    new THREE.Mesh(G.guard, mc(0x6a6458, { metalness: 0.6, roughness: 0.4 })),
  );
  return g;
}
function canThrow(m, d) {
  return (
    m.kind === 'goblin' && m.throwCd != null && m.throwCd <= 0 && d > 3.6 && d < 13 && los(m.x, m.z, pl.pos.x, pl.pos.z)
  );
}
function startThrow(m) {
  m.move = 'throw';
  m.windT = m.windMax = m.boss ? 0.6 : 0.5;
  m.throwCd = (m.boss ? 4 : 3.5) + Math.random() * 2;
}
function throwKnives(m) {
  const fy = floorAt(m.x, m.z),
    sx = m.x + Math.sin(m.yaw) * 0.35 * m.sc,
    sz = m.z + Math.cos(m.yaw) * 0.35 * m.sc,
    sy = fy + 1.2 * m.sc,
    n = m.boss ? 3 : 1;
  SFX.throwK();
  for (let i = 0; i < n; i++) {
    const dx = pl.pos.x - sx,
      dz = pl.pos.z - sz,
      dh = Math.hypot(dx, dz) || 1,
      a = Math.atan2(dx, dz) + (i - (n - 1) / 2) * 0.2 + (Math.random() - 0.5) * 0.05,
      spd = 15,
      T = dh / spd;
    const o = new THREE.Group(),
      k = makeKnife();
    o.add(k);
    o.position.set(sx, sy, sz);
    o.rotation.y = a;
    world.add(o);
    KN.list.push({
      o,
      k,
      vx: Math.sin(a) * spd,
      vz: Math.cos(a) * spd,
      vy: (pl.pos.y + 1.05 - sy) / T + 3 * T,
      dmg: m.dmg * 0.75,
      st: 'fly',
      t: 0,
    });
  }
}
function updateKnives(dt) {
  for (let i = KN.list.length - 1; i >= 0; i--) {
    const q = KN.list[i],
      o = q.o;
    q.t += dt;
    if (q.st === 'fly') {
      q.vy -= 6 * dt;
      const nx = o.position.x + q.vx * dt,
        ny = o.position.y + q.vy * dt,
        nz = o.position.z + q.vz * dt,
        hy = ny - pl.pos.y;
      q.k.rotation.x += dt * 22;
      if (Math.hypot(pl.pos.x - nx, pl.pos.z - nz) < 0.42 && hy > 0.15 && hy < 1.85 && P.hp > 0) {
        if (pl.parryT > 0) {
          pl.parryT = 0;
          SFX.parry();
          popup('Turned aside', pl.pos.x, pl.pos.y + 2, pl.pos.z, 'good');
          spawnSparks(nx, ny, nz, 10, 0xfff0c0, 4);
          addHitStop(0.07);
          q.st = 'drop';
          q.vx *= -0.25;
          q.vz *= -0.25;
          q.vy = 2.5;
          continue;
        }
        hurtPlayer(q.dmg, null, 'A thrown dagger');
        spawnSparks(nx, ny, nz, 4, 0x5a0a06, 2, true);
        world.remove(o);
        KN.list.splice(i, 1);
        if (!KN.told) {
          KN.told = true;
          toast('Goblins hurl daggers from afar. Sidestep them, or Parry (Q) to strike them from the air.', 'bad');
        }
        continue;
      }
      if (solidAt(nx, nz)) {
        o.position.set(nx - q.vx * dt * 0.7, ny, nz - q.vz * dt * 0.7);
        q.st = 'stuck';
        q.t = 0;
        q.k.rotation.x = PI / 2;
        SFX.thunk();
        continue;
      }
      const fy = floorAt(nx, nz);
      if (ny <= fy + 0.05) {
        o.position.set(nx, fy + 0.07, nz);
        q.st = 'stuck';
        q.t = 0;
        q.k.rotation.x = PI * 0.72;
        continue;
      }
      if (q.t > 3) {
        world.remove(o);
        KN.list.splice(i, 1);
        continue;
      }
      o.position.set(nx, ny, nz);
    } else if (q.st === 'drop') {
      q.vy -= 14 * dt;
      o.position.x += q.vx * dt;
      o.position.y += q.vy * dt;
      o.position.z += q.vz * dt;
      q.k.rotation.x += dt * 14;
      const fy = floorAt(o.position.x, o.position.z);
      if (o.position.y <= fy + 0.07) {
        o.position.y = fy + 0.07;
        q.k.rotation.x = PI / 2;
        q.st = 'stuck';
        q.t = 0;
      }
    } else if (q.t > 2.5) {
      world.remove(o);
      KN.list.splice(i, 1);
    }
  }
}
