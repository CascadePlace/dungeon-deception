/* ---------- level modules ---------- */
/* ===== traps module ===== */
/* ---------- booby traps (module) ----------
   One trap per corridor connector tile. Each trap is built in a local frame:
   local z runs along the corridor, local x across it (side walls at x=±2), y=0 is the local floor.
   Types: spikes, lava (sliding floor over a lava pit), darts, blade (pendulum), crumble (floor over a chasm),
   crusher (ceiling block), flame (wall jets). Every trap is telegraphed and can be beaten by timing, jumping or stepping around. */
var TRAP, trapList;
function trapTypesFor(l) {
  const A = [
    ['spikes'],
    ['lava'],
    ['darts'],
    ['blade'],
    ['crumble'],
    ['crusher'],
    ['flame'],
    shuffle(['lava', 'blade', 'flame', 'spikes']),
  ];
  if (l < A.length) return A[l].slice();
  return shuffle(['spikes', 'lava', 'darts', 'blade', 'crumble', 'crusher', 'flame']).slice(0, ri(2, 3));
}
function trapSidesOk(M, c) {
  const px = c.ay ? 1 : 0,
    pz = c.ax ? 1 : 0,
    g = (x, y) => (x < 0 || y < 0 || x >= M.GW || y >= M.GH ? 9 : M.g[y * M.GW + x]);
  return g(c.tx + px, c.ty + pz) === 1 && g(c.tx - px, c.ty - pz) === 1;
}
function genTraps(M) {
  if (!M.holes) M.holes = new Map();
  const types = trapTypesFor(li),
    n = Math.min(12, 4 + li) * (typeof curseK === 'function' ? curseK('traps') : 1),
    out = [],
    used = new Set(),
    taken = new Set();
  const cand = shuffle(
    (M.conns || []).filter(
      (c) =>
        !c.ramp &&
        c.a &&
        c.b &&
        c.a.d >= 4 &&
        c.b.d >= 4 &&
        c.tx < M.gateX &&
        !(M.ramps && M.ramps.has(c.i)) &&
        !M.holes.has(c.i) &&
        trapSidesOk(M, c),
    ),
  );
  for (let pass = 0; pass < 2 && out.length < n; pass++)
    for (const c of cand) {
      if (out.length >= n) break;
      if (taken.has(c.i)) continue;
      if (pass === 0 && (used.has(c.a) || used.has(c.b))) continue;
      const type = types[out.length % types.length];
      const t = {
        type,
        tx: c.tx,
        ty: c.ty,
        i: c.i,
        x: c.tx * TILE + 2,
        z: c.ty * TILE + 2,
        rot: c.ax !== 0,
        ph: R(),
        side: R() < 0.5 ? -1 : 1,
      };
      if (type === 'lava' || type === 'crumble') {
        if (type === 'lava') {
          const k = out.filter((o) => o.type === 'lava').length;
          t.mode = k % 2 ? 'step' : 'timer';
          t.L = t.mode === 'step' ? 1.6 + R() * 0.2 : 1.8 + R() * 0.4;
        } else t.L = 1.8 + R() * 0.4;
        const h = t.L / 2,
          X0 = c.tx * TILE,
          Z0 = c.ty * TILE,
          kind = type === 'lava' ? 'lava' : 'chasm';
        t.hole = t.rot
          ? { x0: t.x - h, x1: t.x + h, z0: Z0, z1: Z0 + TILE, open: false, kind }
          : { x0: X0, x1: X0 + TILE, z0: t.z - h, z1: t.z + h, open: false, kind };
        M.holes.set(c.i, [t.hole]);
      } else if (type === 'blade') t.per = 2.3 + R() * 0.6;
      else if (type === 'crusher') t.wait = 1.3 + R() * 1.0;
      else if (type === 'flame') t.rest = 2.0 + R() * 1.0;
      out.push(t);
      taken.add(c.i);
      used.add(c.a);
      used.add(c.b);
    }
  return out;
}

/* ---- geometry helpers ---- */
function trapMx(x, y, z, rx, ry, rz) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
    new THREE.Vector3(1, 1, 1),
  );
}
function trapMerge(parts) {
  let n = 0;
  const gs = parts.map((p) => {
    const g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
    if (p.m) g.applyMatrix4(p.m);
    n += g.attributes.position.count;
    return g;
  });
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    U = new Float32Array(n * 2);
  let o = 0;
  for (const g of gs) {
    const a = g.attributes,
      c = a.position.count;
    P.set(a.position.array, o * 3);
    if (a.normal) N.set(a.normal.array, o * 3);
    if (a.uv) U.set(a.uv.array, o * 2);
    o += c;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  out.computeBoundingSphere();
  return out;
}
function trapChainGeo(len, up) {
  const tg = new THREE.TorusGeometry(0.055, 0.015, 4, 8),
    p = [];
  for (let y = 0, k = 0; y < len; y += 0.095, k++)
    p.push({ g: tg, m: trapMx(0, up ? y : -y, 0, 0, k % 2 ? PI / 2 : 0, 0) });
  return trapMerge(p);
}

/* ---- shared resources (created once, kept across levels) ---- */
function trapInit() {
  if (TRAP) return TRAP;
  const T = {},
    keep = (g) => {
      g.userData.keep = 1;
      return g;
    },
    AB = THREE.AdditiveBlending;
  const stoneBase = (x, w, h, r) => {
    x.fillStyle = '#8a8a8a';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const v = (110 + r() * 70) | 0;
      x.fillStyle = `rgba(${v},${v},${v},.3)`;
      x.fillRect(r() * w, r() * h, 2 + r() * 7, 2 + r() * 7);
    }
  };
  const bevel = (x, w, h, i) => {
    x.strokeStyle = 'rgba(0,0,0,.6)';
    x.lineWidth = 3;
    x.strokeRect(i, i, w - 2 * i, h - 2 * i);
    x.strokeStyle = 'rgba(255,255,255,.14)';
    x.lineWidth = 2;
    x.strokeRect(i + 3, i + 3, w - 2 * i - 6, h - 2 * i - 6);
  };
  T.stoneTex = canvasTex(128, 128, (x, w, h) => {
    const r = mulberry(911);
    stoneBase(x, w, h, r);
    bevel(x, w, h, 2);
    grain(x, w, h, 22, r);
  });
  T.crackTex = canvasTex(128, 128, (x, w, h) => {
    const r = mulberry(313);
    stoneBase(x, w, h, r);
    x.strokeStyle = 'rgba(8,6,4,.9)';
    x.lineCap = 'round';
    for (let k = 0; k < 8; k++) {
      x.lineWidth = 1.2 + r() * 2.4;
      x.beginPath();
      let px = w * (0.25 + r() * 0.5),
        py = h * (0.25 + r() * 0.5);
      x.moveTo(px, py);
      const a0 = r() * 7;
      for (let s = 0; s < 6; s++) {
        const a = a0 + (r() - 0.5) * 1.4;
        px += Math.cos(a) * 15;
        py += Math.sin(a) * 15;
        x.lineTo(px, py);
      }
      x.stroke();
    }
    bevel(x, w, h, 1);
    grain(x, w, h, 26, r);
  });
  T.plateTex = canvasTex(128, 128, (x, w, h) => {
    const r = mulberry(57);
    stoneBase(x, w, h, r);
    bevel(x, w, h, 3);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        const cx = (i * 0.2 + 0.1) * w,
          cy = (j * 0.25 + 0.125) * h;
        x.fillStyle = 'rgba(0,0,0,.85)';
        x.beginPath();
        x.arc(cx, cy, 4.5, 0, 7);
        x.fill();
        x.strokeStyle = 'rgba(255,255,255,.16)';
        x.lineWidth = 1;
        x.beginPath();
        x.arc(cx, cy + 1, 5.5, 0, PI);
        x.stroke();
      }
    grain(x, w, h, 18, r);
  });
  T.pressTex = canvasTex(128, 128, (x, w, h) => {
    const r = mulberry(77);
    stoneBase(x, w, h, r);
    bevel(x, w, h, 3);
    bevel(x, w, h, 18);
    x.strokeStyle = 'rgba(20,14,10,.75)';
    x.lineWidth = 4;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(64, 38);
    x.lineTo(64, 90);
    x.moveTo(46, 56);
    x.lineTo(64, 38);
    x.lineTo(82, 56);
    x.moveTo(46, 88);
    x.lineTo(82, 88);
    x.stroke();
    grain(x, w, h, 18, r);
  });
  T.lavaTex = canvasTex(128, 128, (x, w, h) => {
    const r = mulberry(1234);
    x.fillStyle = '#6a1204';
    x.fillRect(0, 0, w, h);
    const blob = (cx, cy, rad, c0, c1) => {
      for (const ox of [-w, 0, w])
        for (const oy of [-h, 0, h]) {
          const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, rad);
          g.addColorStop(0, c0);
          g.addColorStop(1, c1);
          x.fillStyle = g;
          x.fillRect(cx + ox - rad, cy + oy - rad, rad * 2, rad * 2);
        }
    };
    for (let i = 0; i < 26; i++) blob(r() * w, r() * h, 10 + r() * 22, 'rgba(255,140,24,.9)', 'rgba(255,70,0,0)');
    for (let i = 0; i < 14; i++) blob(r() * w, r() * h, 4 + r() * 8, 'rgba(255,238,150,1)', 'rgba(255,190,60,0)');
    for (let i = 0; i < 10; i++) blob(r() * w, r() * h, 6 + r() * 12, 'rgba(40,8,2,.85)', 'rgba(40,8,2,0)');
  });
  T.gradLava = canvasTex(8, 128, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#000');
    g.addColorStop(0.4, '#1a0600');
    g.addColorStop(0.85, '#c84a10');
    g.addColorStop(1, '#ffa040');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });
  T.gradDark = canvasTex(64, 128, (x, w, h) => {
    const r = mulberry(99);
    x.fillStyle = '#7a7a7a';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      const v = (90 + r() * 80) | 0;
      x.fillStyle = `rgba(${v},${v},${v},.35)`;
      x.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 5);
    }
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,.2)');
    g.addColorStop(0.35, 'rgba(0,0,0,.75)');
    g.addColorStop(0.7, '#000');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });
  // geometries (kept: clearWorld skips userData.keep)
  const cg = new THREE.ConeGeometry(0.075, 0.8, 5),
    sp = [];
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) sp.push({ g: cg, m: trapMx(-1.04 + i * 0.52, 0.4, -0.75 + j * 0.5) });
  T.spikeGeo = keep(trapMerge(sp));
  T.plateGeo = keep(new THREE.BoxGeometry(2.6, 0.03, 2.0));
  T.pressGeo = keep(new THREE.BoxGeometry(3.9, 0.03, 1.6));
  T.dartGeo = keep(
    trapMerge([
      { g: new THREE.CylinderGeometry(0.012, 0.012, 0.34, 5), m: trapMx(0, 0, 0, 0, 0, -PI / 2) },
      { g: new THREE.ConeGeometry(0.026, 0.08, 5), m: trapMx(0.21, 0, 0, 0, 0, -PI / 2) },
      { g: new THREE.BoxGeometry(0.07, 0.004, 0.06), m: trapMx(-0.15, 0, 0) },
      { g: new THREE.BoxGeometry(0.07, 0.06, 0.004), m: trapMx(-0.15, 0, 0) },
    ]),
  );
  const sl = new THREE.BoxGeometry(0.05, 0.06, 0.18);
  T.slitGeo = keep(trapMerge([-1.0, -0.34, 0.34, 1.0].map((z) => ({ g: sl, m: trapMx(0.02, 0, z) }))));
  T.slitPlateGeo = keep(new THREE.BoxGeometry(0.07, 0.32, 2.9));
  const cr = new THREE.Shape();
  cr.absarc(0, 0.3, 0.9, PI * 1.15, PI * 1.85, false);
  cr.absarc(0, 0.6315, 1.0915, PI * 1.7628, PI * 1.2372, true);
  const ex = new THREE.ExtrudeGeometry(cr, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
    curveSegments: 18,
  });
  ex.translate(0, 0, -0.025);
  T.bladeGeo = keep(
    trapMerge([
      { g: ex },
      { g: new THREE.BoxGeometry(0.14, 0.8, 0.09), m: trapMx(0, -0.1, 0) },
      { g: new THREE.CylinderGeometry(0.09, 0.09, 0.12, 10), m: trapMx(0, -0.42, 0, PI / 2, 0, 0) },
    ]),
  );
  T.chainGeo = keep(trapChainGeo(2.72, false));
  T.chainUpGeo = keep(trapChainGeo(4.4, true));
  T.bracketGeo = keep(
    trapMerge([
      { g: new THREE.BoxGeometry(0.6, 0.14, 0.32) },
      { g: new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), m: trapMx(0, -0.08, 0, PI / 2, 0, 0) },
    ]),
  );
  const tooth = new THREE.ConeGeometry(0.09, 0.18, 4),
    cp = [
      { g: new THREE.BoxGeometry(3.86, 1.2, 1.8), m: trapMx(0, 0.78, 0) },
      { g: new THREE.BoxGeometry(3.92, 0.1, 1.86), m: trapMx(0, 0.45, 0) },
      { g: new THREE.BoxGeometry(3.92, 0.1, 1.86), m: trapMx(0, 1.15, 0) },
    ];
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 3; j++) cp.push({ g: tooth, m: trapMx(-1.6 + i * 0.4, 0.09, -0.6 + j * 0.6, PI, 0, 0) });
  T.crushGeo = keep(trapMerge(cp));
  T.nozzleGeo = keep(
    trapMerge([
      { g: new THREE.CylinderGeometry(0.17, 0.17, 0.06, 10), m: trapMx(0.03, 0, 0, 0, 0, -PI / 2) },
      { g: new THREE.CylinderGeometry(0.075, 0.095, 0.28, 8), m: trapMx(0.17, 0, 0, 0, 0, -PI / 2) },
      { g: new THREE.TorusGeometry(0.08, 0.02, 4, 10), m: trapMx(0.31, 0, 0, 0, PI / 2, 0) },
    ]),
  );
  T.shadowGeo = keep(new THREE.PlaneGeometry(4.1, 2.5));
  T.shadowGeo.rotateX(-PI / 2);
  // shared materials
  T.iron = mc(0x2c2c30, { metalness: 0.7, roughness: 0.45 });
  T.steel = mc(0xc8ccd4, { metalness: 0.9, roughness: 0.25 });
  T.spikeM = mc(0x9a9ea6, { metalness: 0.8, roughness: 0.35 });
  T.black = mc(0x050403, { roughness: 1 });
  T.bronze = mc(0x7a5a30, { metalness: 0.75, roughness: 0.4 });
  T.dartM = mc(0x5a4a3a, { metalness: 0.4, roughness: 0.5 });
  T.lavaMat = new THREE.MeshBasicMaterial({ map: T.lavaTex });
  T.voidMat = new THREE.MeshBasicMaterial({ color: 0 });
  const spr = (c, o, add) =>
    new THREE.SpriteMaterial({
      map: glowTex,
      color: c,
      transparent: true,
      opacity: o,
      depthWrite: false,
      fog: false,
      blending: add ? AB : THREE.NormalBlending,
    });
  T.emberMat = spr(0xff8a30, 1, 1);
  T.lavaGlow = spr(0xff5a10, 0.9, 1);
  T.fireMat = spr(0xff7a28, 0.95, 1);
  T.pilotMat = spr(0x6ab0ff, 0.8, 1);
  T.dustMat = spr(0x5a5048, 0.45, 0);
  T.dustMat.fog = true;
  T.sootMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  T.light = vLight(0xff6a1a, 0, 11, 1.6, 4); // virtual light from the fixed pool (10-three-setup.js)
  T.lvMats = [];
  T.time = 0;
  T.told = {};
  TRAP = T;
  return T;
}

/* ---- particles (small fixed sprite pools per trap) ---- */
function trapParts(g, mat, n) {
  const a = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(mat);
    s.visible = false;
    g.add(s);
    a.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, sz: 0.3, gr: 0 });
  }
  return a;
}
function trapEmit(a, x, y, z, vx, vy, vz, life, sz, gr) {
  let p = null;
  for (const q of a)
    if (q.life <= 0) {
      p = q;
      break;
    }
  if (!p) p = a[Math.floor(Math.random() * a.length)];
  p.s.position.set(x, y, z);
  p.vx = vx;
  p.vy = vy;
  p.vz = vz;
  p.life = p.max = life;
  p.sz = sz;
  p.gr = gr || 0;
  p.s.visible = true;
  p.s.scale.set(sz, sz, 1);
}
function trapTickParts(a, dt) {
  for (const p of a) {
    if (p.life <= 0) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.s.visible = false;
      continue;
    }
    p.vy += p.gr * dt;
    p.s.position.x += p.vx * dt;
    p.s.position.y += p.vy * dt;
    p.s.position.z += p.vz * dt;
    const k = p.sz * (0.35 + (0.65 * p.life) / p.max);
    p.s.scale.set(k, k, 1);
  }
}

/* ---- audio ---- */
function trapSfx(k, v) {
  if (!(v > 0)) return;
  switch (k) {
    case 'click':
      tone(1500, 0.04, 'square', 0.08 * v);
      tone(640, 0.06, 'square', 0.07 * v, 0, 0.05);
      break;
    case 'stab':
      noise(0.14, 0.4 * v, 3200, 1, 'highpass');
      tone(420, 0.12, 'sawtooth', 0.07 * v, 160);
      break;
    case 'rumble':
      noise(0.9, 0.3 * v, 180, 0.7, 'lowpass', 60);
      tone(46, 0.9, 'sawtooth', 0.07 * v, 34);
      break;
    case 'slide':
      noise(0.45, 0.22 * v, 520, 1, 'lowpass', 140);
      break;
    case 'thud':
      noise(0.2, 0.3 * v, 260, 1, 'lowpass', 70);
      tone(70, 0.2, 'sine', 0.15 * v, 40);
      break;
    case 'bubble':
      tone(110 + Math.random() * 90, 0.14, 'sine', 0.14 * v, 300 + Math.random() * 200);
      break;
    case 'hiss':
      noise(0.5, 0.06 * v, 5200, 1, 'highpass');
      break;
    case 'crack':
      noise(0.06, 0.28 * v, 2200, 1, 'highpass');
      tone(180 + Math.random() * 80, 0.05, 'square', 0.04 * v, 90);
      break;
    case 'collapse':
      noise(1.1, 0.4 * v, 380, 1, 'lowpass', 50);
      tone(60, 0.8, 'sine', 0.2 * v, 30);
      break;
    case 'grind':
      noise(0.9, 0.2 * v, 240, 0.7, 'lowpass', 90);
      break;
    case 'dart':
      noise(0.16, 0.25 * v, 2600, 2, 'bandpass', 900);
      break;
    case 'thunk':
      tone(190, 0.07, 'square', 0.06 * v, 90);
      noise(0.05, 0.15 * v, 900);
      break;
    case 'whoosh':
      noise(0.38, 0.3 * v, 500, 1.4, 'bandpass', 2200);
      break;
    case 'creak':
      tone(170 + Math.random() * 60, 0.35, 'sawtooth', 0.025 * v, 130);
      break;
    case 'rattle':
      for (let i = 0; i < 3; i++) noise(0.05, 0.16 * v, 1300, 2, 'bandpass', 0, i * 0.07);
      break;
    case 'slam':
      noise(0.7, 0.6 * v, 320, 1, 'lowpass', 50);
      tone(55, 0.6, 'sine', 0.4 * v, 28);
      break;
    case 'sputter':
      noise(0.3, 0.12 * v, 1800, 1, 'bandpass', 600);
      break;
    case 'pop':
      noise(0.05, 0.15 * v, 1400, 1.5, 'bandpass');
      break;
    case 'roar':
      noise(1.25, 0.38 * v, 900, 0.8, 'lowpass', 350);
      noise(1.2, 0.1 * v, 3000, 1, 'highpass');
      break;
  }
}

/* ---- build ---- */
function buildTraps() {
  const T = trapInit();
  T.time = 0;
  T.told = {};
  T.light.intensity = 0;
  T.lvMats.forEach((m) => m.dispose());
  T.lvMats = [];
  trapList = (map && map.traps) || [];
  if (!trapList.length) return;
  const lm = (c, o) => {
    const m = M(c, o);
    T.lvMats.push(m);
    return m;
  };
  T.mStone = lm(hexOf(def.pal, 1.05), { map: T.stoneTex });
  T.mStepP = lm(hexOf(def.pal, 0.92), { map: T.pressTex });
  T.mCrack = lm(hexOf(def.pal, 1.2), { map: T.crackTex });
  T.mPlate = lm(hexOf(def.pal, 1.15), { map: T.plateTex, metalness: 0.15 });
  T.mPress = lm(hexOf(def.pal, 1.0), { map: T.pressTex });
  T.mPitLava = lm(0x1e1612, { map: T.stoneTex, emissive: 0xffffff, emissiveMap: T.gradLava, side: THREE.BackSide });
  T.mPitDark = lm(hexOf(def.pal, 1.1), { map: T.gradDark, side: THREE.BackSide });
  for (const t of trapList) {
    t.fy = floorAt(t.x, t.z);
    t.ceil = WH - t.fy;
    t.heat = 0;
    t.lx = t.lz = 99;
    t.d2 = 1e9;
    if (t.phase == null) t.phase = t.ph || 0;
    t.ph = 0;
    const g = new THREE.Group();
    g.position.set(t.x, 0, t.z);
    if (t.rot) g.rotation.y = PI / 2;
    world.add(g);
    t.g = g;
    switch (t.type) {
      case 'spikes':
        trapBuildSpikes(t, g, T);
        break;
      case 'lava':
        trapBuildLava(t, g, T);
        break;
      case 'crumble':
        trapBuildCrumble(t, g, T);
        break;
      case 'darts':
        trapBuildDarts(t, g, T);
        break;
      case 'blade':
        trapBuildBlade(t, g, T);
        break;
      case 'crusher':
        trapBuildCrusher(t, g, T);
        break;
      case 'flame':
        trapBuildFlame(t, g, T);
        break;
    }
  }
}
function trapBuildSpikes(t, g, T) {
  t.plate = new THREE.Mesh(T.plateGeo, T.mPlate);
  t.plate.position.y = 0.012;
  g.add(t.plate);
  t.sp = new THREE.Mesh(T.spikeGeo, T.spikeM);
  t.sp.position.y = -0.84;
  t.sp.visible = false;
  g.add(t.sp);
  t.st = 'idle';
  t.tm = 0;
  t.hit = false;
}
function trapBuildLava(t, g, T) {
  const L = t.L;
  t.pit = new THREE.Mesh(new THREE.BoxGeometry(4, 2.9, L), T.mPitLava);
  t.pit.position.y = -1.45;
  g.add(t.pit);
  t.lava = new THREE.Mesh(new THREE.PlaneGeometry(4, L), T.lavaMat);
  t.lava.rotation.x = -PI / 2;
  t.lava.position.y = -2.3;
  g.add(t.lava);
  const pg = new THREE.BoxGeometry(2, 0.16, L),
    pm = t.mode === 'step' ? T.mStepP : T.mStone;
  t.hA = new THREE.Mesh(pg, pm);
  t.hA.position.set(-1, -0.075, 0);
  t.hB = new THREE.Mesh(pg, pm);
  t.hB.position.set(1, -0.075, 0);
  g.add(t.hA, t.hB);
  t.seamM = new THREE.MeshBasicMaterial({
    color: 0xff5a14,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  T.lvMats.push(t.seamM);
  t.seam = new THREE.Mesh(
    trapMerge([
      { g: new THREE.PlaneGeometry(0.09, L), m: trapMx(0, 0.012, 0, -PI / 2) },
      { g: new THREE.PlaneGeometry(4, 0.07), m: trapMx(0, 0.012, L / 2 - 0.035, -PI / 2) },
      { g: new THREE.PlaneGeometry(4, 0.07), m: trapMx(0, 0.012, -L / 2 + 0.035, -PI / 2) },
    ]),
    t.seamM,
  );
  g.add(t.seam);
  t.glow = new THREE.Sprite(T.lavaGlow);
  t.glow.position.y = 0.1;
  t.glow.visible = false;
  g.add(t.glow);
  t.parts = trapParts(g, T.emberMat, 12);
  t.st = 'closed';
  t.o = 0;
  t.tm = t.mode === 'step' ? 0 : 0.5 + t.phase * 3;
  t.pit.visible = t.lava.visible = false;
}
function trapBuildCrumble(t, g, T) {
  const L = t.L;
  t.pit = new THREE.Mesh(new THREE.BoxGeometry(4, 6, L), T.mPitDark);
  t.pit.position.y = -3;
  g.add(t.pit);
  const bot = new THREE.Mesh(new THREE.PlaneGeometry(4, L), T.voidMat);
  bot.rotation.x = -PI / 2;
  bot.position.y = -2.9;
  t.pit.add(bot);
  const cg = new THREE.BoxGeometry(0.97, 0.3, L / 2 - 0.03);
  t.ch = [];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) {
      const m = new THREE.Mesh(cg, T.mCrack),
        bx2 = -1.5 + i,
        bz = ((j ? 1 : -1) * L) / 4;
      m.position.set(bx2, -0.145, bz);
      m.rotation.y = (i + j) % 2 ? PI : 0;
      g.add(m);
      t.ch.push({ m, bx: bx2, bz, vy: 0, dl: 0, sx: 0, sz: 0 });
    }
  t.parts = trapParts(g, T.dustMat, 10);
  t.st = 'solid';
  t.tm = 0;
  t.pit.visible = false;
}
function trapBuildDarts(t, g, T) {
  const s = t.side,
    ry = s > 0 ? PI : 0;
  t.plate = new THREE.Mesh(T.pressGeo, T.mPress);
  t.plate.position.y = 0.012;
  g.add(t.plate);
  g.add(put(new THREE.Mesh(T.slitPlateGeo, T.mStone), s * 2, 0.7, 0, 0, ry));
  g.add(put(new THREE.Mesh(T.slitGeo, T.black), s * 2, 0.7, 0, 0, ry));
  t.darts = [-1.0, -0.34, 0.34, 1.0].map((z) => {
    const m = new THREE.Mesh(T.dartGeo, T.dartM);
    m.rotation.y = ry;
    m.visible = false;
    g.add(m);
    return { m, z, x: s * 1.95, st: 'off', tm: 0 };
  });
  t.st = 'idle';
  t.tm = 0;
  t.volHit = false;
}
function trapBuildBlade(t, g, T) {
  g.add(put(new THREE.Mesh(T.bracketGeo, T.iron), 0, t.ceil - 0.07, 0));
  t.pivY = t.ceil - 0.12;
  t.Lc = 3.0;
  t.A = 0.34;
  t.cd = 0;
  t.sg = 0;
  t.piv = new THREE.Group();
  t.piv.position.y = t.pivY;
  g.add(t.piv);
  t.piv.add(new THREE.Mesh(T.chainGeo, T.iron));
  t.piv.add(put(new THREE.Mesh(T.bladeGeo, T.steel), 0, -t.Lc, 0));
}
function trapBuildCrusher(t, g, T) {
  t.blk = new THREE.Group();
  g.add(t.blk);
  t.blk.add(new THREE.Mesh(T.crushGeo, T.iron));
  [-1.3, 1.3].forEach((x) => t.blk.add(put(new THREE.Mesh(T.chainUpGeo, T.iron), x, 1.38, 0)));
  t.shM = new THREE.MeshBasicMaterial({ map: glowTex, color: 0, transparent: true, opacity: 0.2, depthWrite: false });
  T.lvMats.push(t.shM);
  const sh = new THREE.Mesh(T.shadowGeo, t.shM);
  sh.position.y = 0.016;
  g.add(sh);
  t.yUp = Math.max(2, t.ceil - 1.45);
  t.yb = t.yUp;
  t.blk.position.y = t.yb;
  t.vy = 0;
  t.parts = trapParts(g, T.dustMat, 12);
  t.st = 'up';
  t.tm = 0.5 + t.phase * 2.5;
  t.hitDone = false;
}
function trapBuildFlame(t, g, T) {
  const s = t.side,
    ry = s > 0 ? PI : 0;
  const so = new THREE.Mesh(T.shadowGeo, T.sootMat);
  so.position.y = 0.014;
  g.add(so);
  t.jets = [];
  t.pilots = [];
  for (const jz of [-0.6, 0.6]) {
    g.add(put(new THREE.Mesh(T.nozzleGeo, T.bronze), s * 2, 1.0, jz, 0, ry));
    const pi = new THREE.Sprite(T.pilotMat);
    pi.position.set(s * 1.62, 1.0, jz);
    pi.scale.set(0.2, 0.2, 1);
    g.add(pi);
    t.pilots.push(pi);
    for (let i = 0; i < 8; i++) {
      const f = i / 7,
        x = s * (1.72 - f * 3.6),
        a = new THREE.Sprite(T.fireMat),
        c = new THREE.Sprite(flameMat);
      a.position.set(x, 1.0, jz);
      c.position.set(x, 1.0, jz);
      a.visible = c.visible = false;
      g.add(a, c);
      t.jets.push({ s: a, c, f, base: 0.6 + f * 0.55 });
    }
  }
  t.st = 'rest';
  t.tm = 0.4 + t.phase * t.rest;
  t.cd = 0;
  t.bt = 0;
}

/* ---- runtime helpers ---- */
function trapLocal(t) {
  const dx = pl.pos.x - t.x,
    dz = pl.pos.z - t.z;
  if (t.rot) {
    t.lx = -dz;
    t.lz = dx;
  } else {
    t.lx = dx;
    t.lz = dz;
  }
  t.d2 = dx * dx + dz * dz;
  t.ph = pl.pos.y - t.fy;
}
function trapKick(t, lx, lz) {
  pl.kbT = 0.2;
  pl.kb = t.rot ? [lz, -lx] : [lx, lz];
}
function trapSetLocal(t, lx, lz) {
  pl.pos.x = t.x + (t.rot ? lz : lx);
  pl.pos.z = t.z + (t.rot ? -lx : lz);
}
function trapTip(k) {
  switch (k) {
    case 'spikes':
      return 'Spikes! A loose plate clicketh ere they stab. Keep moving, leap it, or step around it.';
    case 'darts':
      return 'Darts! The plate clicketh ere they fly. Leap (Shift), or keep running.';
    case 'blade':
      return 'The blade catcheth thee! Bide until it swingeth away, then dash past.';
    case 'crusher':
      return 'Crushed! Dust falleth just ere the block drops. Bide until it riseth.';
    case 'flame':
      return 'Burned! The nozzles sputter just ere they blast. Time thy dash well.';
    case 'fallLava':
      return 'Glowing cracks give warning ere a floor slideth open. Leap the gap with Shift.';
    case 'fallChasm':
      return 'Cracked floors crumble a moment after thou treadest upon them. Keep moving, or leap.';
  }
  return '';
}
function trapTell(k) {
  if (TRAP && !TRAP.told[k]) {
    TRAP.told[k] = 1;
    const m = trapTip(k);
    if (m) toast(m, 'bad');
  }
}
const TRAP_CAUSE = {
  spikes: 'A spike trap',
  darts: 'A dart trap',
  blade: 'A swinging blade',
  crusher: 'A crushing block',
  flame: 'A flame trap',
};
function trapHurt(k, mult) {
  const ok = hurtPlayer(
    (8 + li * 3) * mult * (typeof trapDmgMul === 'function' ? trapDmgMul() : 1),
    null,
    TRAP_CAUSE[k] || 'A trap',
  );
  if (ok) trapTell(k);
  if (ok) stats.trapHits = (stats.trapHits || 0) + 1;
  return ok;
}

/* ---- per-type updates (logic always runs; visuals only when near) ---- */
function trapUpdSpikes(t, dt, near, v) {
  const inP = Math.abs(t.lx) < 1.3 && Math.abs(t.lz) < 1.0,
    on = pl.onGround && Math.abs(t.ph) < 0.25;
  switch (t.st) {
    case 'idle':
      if (inP && on) {
        t.st = 'armed';
        t.tm = 0.45;
        t.plate.position.y = 0;
        t.sp.visible = true;
        t.sp.position.y = -0.84;
        trapSfx('click', v);
      }
      break;
    case 'armed':
      t.tm -= dt;
      t.sp.position.y = -0.84 + 0.22 * Math.min(1, (0.45 - t.tm) / 0.12);
      if (t.tm <= 0) {
        t.st = 'up';
        t.tm = 1.0;
        t.hit = false;
        trapSfx('stab', v);
      }
      break;
    case 'up':
      {
        t.tm -= dt;
        const k = Math.min(1, (1 - t.tm) / 0.07);
        t.sp.position.y = -0.62 + 0.62 * k;
        if (!t.hit && k > 0.5 && Math.abs(t.lx) < 1.45 && Math.abs(t.lz) < 1.15 && t.ph < 0.7 && t.ph > -0.3) {
          t.hit = true;
          trapHurt('spikes', 1);
        }
        if (t.tm <= 0) {
          t.st = 'down';
          t.tm = 0.3;
        }
      }
      break;
    case 'down':
      t.tm -= dt;
      t.sp.position.y = -0.84 * (1 - Math.max(0, t.tm) / 0.3);
      if (t.tm <= 0) {
        t.st = 'cool';
        t.tm = 0.6;
        t.sp.visible = false;
        t.plate.position.y = 0.012;
      }
      break;
    case 'cool':
      t.tm -= dt;
      if (t.tm <= 0) t.st = 'idle';
      break;
  }
}
function trapUpdLava(t, dt, near, v, T) {
  const step = t.mode === 'step',
    onP = Math.abs(t.lx) < 2 && Math.abs(t.lz) < t.L / 2 && pl.onGround && Math.abs(t.ph) < 0.25;
  let warn = 0;
  switch (t.st) {
    case 'closed':
      if (step) {
        if (onP) {
          t.st = 'click';
          t.tm = 0.35;
          trapSfx('click', v);
          trapSfx('rumble', v * 0.6);
        }
      } else {
        t.tm -= dt;
        if (t.tm <= 0) {
          t.st = 'warn';
          t.tm = 0.8;
          trapSfx('rumble', v);
        }
      }
      break;
    case 'click':
    case 'warn':
      t.tm -= dt;
      warn = 1;
      if (t.tm <= 0) {
        t.st = 'opening';
        trapSfx('slide', v);
        trapSfx('hiss', v);
      }
      break;
    case 'opening':
      t.o = Math.min(1, t.o + dt / 0.35);
      if (t.o >= 1) {
        t.st = 'open';
        t.tm = step ? 2.5 : 2;
      }
      break;
    case 'open':
      t.tm -= dt;
      if (t.tm <= 0) {
        t.st = 'closing';
        trapSfx('slide', v * 0.8);
      }
      break;
    case 'closing':
      t.o = Math.max(0, t.o - dt / 0.6);
      if (t.o <= 0) {
        t.st = step ? 'cool' : 'closed';
        t.tm = step ? 0.6 : 3;
        trapSfx('thud', v);
      }
      break;
    case 'cool':
      t.tm -= dt;
      if (t.tm <= 0) t.st = 'closed';
      break;
  }
  t.hole.open = t.o > 0.3;
  t.heat = t.o + (warn ? 0.3 : 0);
  if (!near) return;
  const jit = warn ? (Math.random() - 0.5) * 0.03 : 0,
    e = t.o * t.o * (3 - 2 * t.o);
  t.hA.position.x = -1 - 2.05 * e + jit;
  t.hB.position.x = 1 + 2.05 * e - jit;
  t.hA.visible = t.hB.visible = t.o < 0.999;
  t.pit.visible = t.lava.visible = t.o > 0.001 || warn > 0;
  t.seam.visible = t.o < 0.03;
  t.seamM.opacity = warn
    ? 0.5 + 0.45 * Math.abs(Math.sin(T.time * 16))
    : (step ? 0.1 : 0.16) + 0.06 * Math.sin(T.time * 2 + t.phase * 6);
  t.glow.visible = t.o > 0.02;
  if (t.glow.visible) {
    const s = 5 * t.o;
    t.glow.scale.set(s, s * 0.8, 1);
  }
  if (t.o > 0.05) {
    if (Math.random() < dt * 16 * t.o)
      trapEmit(
        t.parts,
        (Math.random() - 0.5) * 3.6,
        -2.2,
        (Math.random() - 0.5) * (t.L - 0.2),
        (Math.random() - 0.5) * 0.3,
        1.2 + Math.random() * 1.6,
        (Math.random() - 0.5) * 0.3,
        1.4 + Math.random() * 1.2,
        0.09 + Math.random() * 0.1,
        0,
      );
    if (Math.random() < dt * 2.5 * t.o) trapSfx('bubble', v);
    if (Math.random() < dt * 0.5 * t.o) trapSfx('hiss', v);
  }
}
function trapUpdCrumble(t, dt, near, v) {
  const onP = Math.abs(t.lx) < 2 && Math.abs(t.lz) < t.L / 2 && pl.onGround && Math.abs(t.ph) < 0.25;
  switch (t.st) {
    case 'solid':
      if (onP) {
        t.st = 'shake';
        t.tm = 0.6;
        trapSfx('crack', v);
      }
      break;
    case 'shake':
      t.tm -= dt;
      if (Math.random() < dt * 10) trapSfx('crack', v * 0.7);
      for (const c of t.ch) {
        c.m.position.x = c.bx + (Math.random() - 0.5) * 0.05;
        c.m.position.y = -0.145 + (Math.random() - 0.5) * 0.03;
        c.m.rotation.z = (Math.random() - 0.5) * 0.05;
      }
      if (near && Math.random() < dt * 18)
        trapEmit(t.parts, (Math.random() - 0.5) * 3.6, 0.05, (Math.random() - 0.5) * t.L, 0, 0.4, 0, 0.7, 0.35, 0);
      if (t.tm <= 0) {
        t.st = 'fall';
        t.tm = 6;
        t.hole.open = true;
        t.pit.visible = true;
        trapSfx('collapse', v);
        for (const c of t.ch) {
          c.vy = -Math.random() * 1.5;
          c.dl = Math.random() * 0.2;
          c.sx = (Math.random() - 0.5) * 3;
          c.sz = (Math.random() - 0.5) * 3;
        }
        if (near)
          for (let i = 0; i < 6; i++)
            trapEmit(
              t.parts,
              (Math.random() - 0.5) * 3.4,
              0.1,
              (Math.random() - 0.5) * t.L,
              (Math.random() - 0.5) * 0.6,
              0.6 + Math.random() * 0.6,
              (Math.random() - 0.5) * 0.6,
              1.1,
              0.8,
              0,
            );
      }
      break;
    case 'fall':
      t.tm -= dt;
      for (const c of t.ch) {
        if (c.dl > 0) {
          c.dl -= dt;
          continue;
        }
        if (!c.m.visible) continue;
        c.vy -= 19 * dt;
        c.m.position.y += c.vy * dt;
        c.m.rotation.x += c.sx * dt;
        c.m.rotation.z += c.sz * dt;
        if (c.m.position.y < -6) c.m.visible = false;
      }
      if (t.tm <= 0) {
        t.st = 'reform';
        t.tm = 0;
        trapSfx('grind', v);
        for (const c of t.ch) {
          c.m.visible = true;
          c.m.rotation.x = c.m.rotation.z = 0;
          c.m.position.set(c.bx, -4, c.bz);
        }
      }
      break;
    case 'reform':
      {
        t.tm += dt;
        const k = Math.min(1, t.tm / 0.9),
          e = k * k * (3 - 2 * k);
        for (const c of t.ch) c.m.position.y = -4 + (4 - 0.145) * e;
        if (k >= 1) {
          t.st = 'solid';
          t.hole.open = false;
          t.pit.visible = false;
        }
      }
      break;
  }
  t.heat = 0;
}
function trapUpdDarts(t, dt, near, v) {
  const s = t.side,
    onP = Math.abs(t.lx) < 1.95 && Math.abs(t.lz) < 0.7 && pl.onGround && Math.abs(t.ph) < 0.25;
  switch (t.st) {
    case 'idle':
      if (onP) {
        t.st = 'click';
        t.tm = 0.35;
        t.plate.position.y = 0;
        trapSfx('click', v);
      }
      break;
    case 'click':
      t.tm -= dt;
      if (t.tm <= 0) {
        t.st = 'cool';
        t.tm = 1.6;
        t.volHit = false;
        t.plate.position.y = 0.012;
        t.darts.forEach((d, i) => {
          d.st = 'wait';
          d.tm = (i % 2) * 0.04 + (i > 1 ? 0.02 : 0);
          d.x = s * 1.95;
          d.m.visible = false;
        });
      }
      break;
    case 'cool':
      t.tm -= dt;
      if (t.tm <= 0) t.st = 'idle';
      break;
  }
  for (const d of t.darts) {
    if (d.st === 'wait') {
      d.tm -= dt;
      if (d.tm <= 0) {
        d.st = 'fly';
        d.m.visible = true;
        trapSfx('dart', v);
      }
    } else if (d.st === 'fly') {
      const ox = d.x;
      d.x -= s * 18 * dt;
      const lo = Math.min(ox, d.x) - 0.34,
        hi = Math.max(ox, d.x) + 0.34;
      if (!t.volHit && t.lx > lo && t.lx < hi && Math.abs(t.lz - d.z) < 0.4 && t.ph < 0.55 && t.ph > -0.3) {
        t.volHit = true;
        d.st = 'off';
        d.m.visible = false;
        if (trapHurt('darts', 0.8)) trapKick(t, -s * 3, 0);
        continue;
      }
      if (d.x * s <= -1.93) {
        d.x = -s * 1.93;
        d.st = 'stuck';
        d.tm = 1.4;
        trapSfx('thunk', v);
      }
    } else if (d.st === 'stuck') {
      d.tm -= dt;
      if (d.tm <= 0) {
        d.st = 'off';
        d.m.visible = false;
      }
    }
    if (d.m.visible) d.m.position.set(d.x, 0.7, d.z);
  }
}
function trapUpdBlade(t, dt, near, v, T) {
  const a = (T.time * 2 * PI) / t.per + t.phase * 2 * PI,
    th = t.A * Math.sin(a),
    dth = Math.cos(a);
  t.piv.rotation.z = th;
  const xb = t.Lc * Math.sin(th),
    yc = t.pivY - t.Lc * Math.cos(th);
  t.cd -= dt;
  if (
    t.cd <= 0 &&
    Math.abs(t.lz) < 0.42 &&
    Math.abs(t.lx - xb) < 0.75 &&
    t.ph < yc + 0.3 &&
    t.ph > yc - 2.35 &&
    t.ph > -0.3
  ) {
    t.cd = 1;
    if (trapHurt('blade', 1.1)) {
      trapKick(t, (dth >= 0 ? 1 : -1) * 4, (t.lz >= 0 ? 1 : -1) * 6);
      shake = Math.max(shake, 0.3);
    }
  }
  const sg = th >= 0 ? 1 : -1;
  if (sg !== t.sg) {
    t.sg = sg;
    trapSfx('whoosh', v);
  }
  if (Math.random() < dt * 0.3) trapSfx('creak', v);
}
function trapUpdCrusher(t, dt, near, v, T) {
  const inF = Math.abs(t.lx) < 2.1 && Math.abs(t.lz) < 1.24 && t.ph > -0.3;
  let warn = 0;
  switch (t.st) {
    case 'up':
      t.tm -= dt;
      if (t.tm <= 0) {
        t.st = 'warn';
        t.tm = 0.9;
        trapSfx('rattle', v);
      }
      break;
    case 'warn':
      t.tm -= dt;
      warn = 1;
      if (Math.random() < dt * 7) trapSfx('rattle', v * 0.6);
      if (near && Math.random() < dt * 16)
        trapEmit(t.parts, (Math.random() - 0.5) * 3.6, t.yb, (Math.random() - 0.5) * 1.6, 0, -0.6, 0, 0.9, 0.22, -5);
      if (t.tm <= 0) {
        t.st = 'fall';
        t.vy = 0;
        t.hitDone = false;
      }
      break;
    case 'fall':
      t.vy += 55 * dt;
      t.yb -= t.vy * dt;
      if (!t.hitDone && t.yb < 1.95 && inF) {
        t.hitDone = true;
        const sz = t.lz >= 0 ? 1 : -1;
        if (trapHurt('crusher', 1.3)) trapKick(t, 0, sz * 7);
      }
      if (t.yb <= 0) {
        t.yb = 0;
        t.st = 'down';
        t.tm = 0.7;
        trapSfx('slam', v);
        if (t.d2 < 144) shake = Math.max(shake, 0.5 * (1 - Math.sqrt(t.d2) / 12) + 0.05);
        if (near)
          for (let i = 0; i < 8; i++) {
            const sz = i % 2 ? 1 : -1;
            trapEmit(
              t.parts,
              (Math.random() - 0.5) * 3.6,
              0.2,
              sz * 0.95,
              (Math.random() - 0.5) * 0.8,
              0.3 + Math.random() * 0.5,
              sz * (1 + Math.random() * 1.5),
              0.9,
              0.9,
              0,
            );
          }
      }
      break;
    case 'down':
      t.tm -= dt;
      if (t.tm <= 0) {
        t.st = 'rise';
        trapSfx('grind', v * 0.7);
      }
      break;
    case 'rise':
      t.yb += (dt * t.yUp) / 2.2;
      if (t.yb >= t.yUp) {
        t.yb = t.yUp;
        t.st = 'up';
        t.tm = t.wait;
      }
      break;
  }
  // nobody stands under a low block: push the player out along the corridor
  if (t.yb < 1.95 && inF) {
    const sz = t.lz >= 0 ? 1 : -1;
    trapSetLocal(t, t.lx, sz * 1.32);
  }
  if (!near) return;
  t.blk.position.set(warn ? (Math.random() - 0.5) * 0.04 : 0, t.yb, 0);
  t.shM.opacity = 0.15 + 0.55 * (1 - t.yb / t.yUp) + (warn ? 0.25 * Math.abs(Math.sin(T.time * 12)) : 0);
}
function trapUpdFlame(t, dt, near, v, T) {
  switch (t.st) {
    case 'rest':
      t.tm -= dt;
      if (t.tm <= 0) {
        t.st = 'sputter';
        t.tm = 0.8;
        trapSfx('sputter', v);
      }
      break;
    case 'sputter':
      t.tm -= dt;
      if (Math.random() < dt * 9) trapSfx('pop', v);
      if (t.tm <= 0) {
        t.st = 'blast';
        t.tm = 1.2;
        t.bt = 0;
        t.cd = 0;
        trapSfx('roar', v);
      }
      break;
    case 'blast':
      {
        t.tm -= dt;
        t.bt += dt;
        t.cd -= dt;
        const grow = Math.min(1, t.bt / 0.15),
          dn = 1.9 - t.side * t.lx;
        if (t.cd <= 0 && Math.abs(t.lz) < 1.05 && t.ph < 1.45 && t.ph > -0.3 && dn < grow * 3.9 + 0.3) {
          t.cd = 0.5;
          trapHurt('flame', 0.75);
        }
        if (t.tm <= 0) {
          t.st = 'rest';
          t.tm = t.rest;
        }
      }
      break;
  }
  t.heat = t.st === 'blast' ? 1 : t.st === 'sputter' ? 0.25 : 0;
  if (!near) return;
  const blast = t.st === 'blast',
    sput = t.st === 'sputter',
    grow = Math.min(1, t.bt / 0.15),
    fade = blast ? Math.min(1, t.tm / 0.2) : 0;
  for (const p of t.pilots) {
    const k = 0.16 + 0.05 * Math.sin(T.time * 9 + p.position.z * 5) + (sput ? 0.15 * Math.random() : 0);
    p.scale.set(k, k, 1);
    p.material = sput ? T.fireMat : T.pilotMat;
  }
  for (const j of t.jets) {
    let on = blast && j.f <= grow + 0.001;
    if (sput && j.f === 0 && Math.random() < 0.5) {
      j.s.visible = true;
      j.c.visible = false;
      const k = 0.3 + Math.random() * 0.25;
      j.s.scale.set(k, k, 1);
      continue;
    }
    j.s.visible = j.c.visible = on;
    if (on) {
      const k = j.base * (0.85 + 0.3 * Math.random()) * (0.45 + 0.55 * fade);
      j.s.scale.set(k * 1.9, k * 1.35, 1);
      j.c.scale.set(k * 0.75, k * 1.15, 1);
      j.c.position.y = 1.0 + (Math.random() - 0.5) * 0.08;
    }
  }
}

function updateTraps(dt) {
  if (!TRAP) return;
  const T = TRAP;
  if (!trapList || !trapList.length) {
    T.light.intensity = 0;
    return;
  }
  T.time += dt;
  T.lavaTex.offset.set((T.time * 0.025) % 1, Math.sin(T.time * 0.3) * 0.05);
  const pu = 0.85 + 0.15 * Math.sin(T.time * 2.1);
  T.lavaMat.color.setRGB(1, pu, pu * 0.9);
  let best = null,
    bw = 0,
    bh = 0;
  for (const t of trapList) {
    trapLocal(t);
    const near = t.d2 < 900,
      v = t.d2 < 196 ? 1 - Math.sqrt(t.d2) / 14 : 0;
    switch (t.type) {
      case 'spikes':
        trapUpdSpikes(t, dt, near, v, T);
        break;
      case 'lava':
        trapUpdLava(t, dt, near, v, T);
        break;
      case 'crumble':
        trapUpdCrumble(t, dt, near, v, T);
        break;
      case 'darts':
        trapUpdDarts(t, dt, near, v, T);
        break;
      case 'blade':
        trapUpdBlade(t, dt, near, v, T);
        break;
      case 'crusher':
        trapUpdCrusher(t, dt, near, v, T);
        break;
      case 'flame':
        trapUpdFlame(t, dt, near, v, T);
        break;
    }
    if (t.parts && near) trapTickParts(t.parts, dt);
    if (t.heat > 0 && t.d2 < 400) {
      const w = t.heat / (1 + t.d2 / 30);
      if (w > bw) {
        bw = w;
        best = t;
        bh = t.heat;
      }
    }
  }
  const L = T.light;
  if (best) {
    L.position.set(best.x, best.fy + (best.type === 'flame' ? 1.1 : 0.5), best.z);
    L.intensity = 2.6 * Math.min(1, bh) * (0.85 + 0.15 * Math.sin(T.time * 11) * Math.sin(T.time * 4.3));
  } else L.intensity = 0;
}

function trapHint() {
  if (!map || !map.traps || !map.traps.length) return '';
  const H = [
    'Beware: loose plates click a moment ere iron spikes stab upward.',
    'Beware: the floors hereabouts slide open over lava. Watch for glowing cracks and leap the gaps (Shift).',
    'Beware: pressure plates loose darts from the walls. Leap them, or keep moving.',
    'Beware: great blades swing across the passages. Time thy dash.',
    'Beware: cracked floors crumble into the chasm a moment after thou treadest upon them.',
    'Beware: iron crushers slam down from on high. Falling dust betrayeth them.',
    'Beware: wall nozzles sputter, then blast fire across the passage.',
    'Beware: the king guardeth his throne with every trap thou hast survived thus far.',
  ];
  if (li < H.length) return H[li];
  const N = {
    spikes: 'spike plates',
    lava: 'lava floors',
    darts: 'dart walls',
    blade: 'swinging blades',
    crumble: 'crumbling floors',
    crusher: 'ceiling crushers',
    flame: 'flame jets',
  };
  const ts = [...new Set(map.traps.map((t) => t.type))].map((k) => N[k]);
  return 'Beware: ' + (ts.length > 1 ? ts.slice(0, -1).join(', ') + ' and ' + ts[ts.length - 1] : ts[0]) + '.';
}

function trapsOnFall(h) {
  if (!TRAP) return;
  const t = trapList && trapList.find((q) => q.hole === h),
    lava = !h || h.kind !== 'chasm';
  if (lava) {
    noise(0.9, 0.35, 5200, 1, 'highpass', 1500);
    tone(95, 0.5, 'sine', 0.2, 40);
    if (t && t.parts)
      for (let i = 0; i < 10; i++)
        trapEmit(
          t.parts,
          (Math.random() - 0.5) * 2,
          -2.1,
          (Math.random() - 0.5) * t.L * 0.8,
          (Math.random() - 0.5) * 1.5,
          3 + Math.random() * 3,
          (Math.random() - 0.5) * 1.5,
          1 + Math.random(),
          0.2,
          -4,
        );
  } else noise(1.2, 0.3, 500, 1, 'lowpass', 60);
  const k = lava ? 'fallLava' : 'fallChasm';
  if (!TRAP.told[k]) {
    TRAP.told[k] = 1;
    return trapTip(k);
  }
  return '';
}
/* ===== end traps ===== */
