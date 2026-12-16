/* ===== themes module ===== */
/* ---------- level themes: atmosphere, decor props, ambient particles ---------- */
// One entry per hand-made level (li 0..7). Fog and background are screen colours (fog is mixed in after the output colour conversion, and
// ColorManagement is off: see 10-three-setup.js).
const THEME_T = [
  {
    n: 'mossy',
    fog: 0x2a3620,
    near: 3.5,
    far: 30,
    bg: 0x121a0e,
    sky: 0xd6c49c,
    gnd: 0x2c2212,
    hi: 0.38,
    sc: 0xffa452,
    wall: 0xf4ead8,
  },
  {
    n: 'molten',
    fog: 0x3a1006,
    near: 3,
    far: 28,
    bg: 0x1a0603,
    sky: 0xb07a64,
    gnd: 0x6a1806,
    hi: 0.5,
    sc: 0xff6a22,
    wall: 0xccc8d0,
  },
  {
    n: 'keep',
    fog: 0x04070f,
    near: 1.5,
    far: 19,
    bg: 0x01030a,
    sky: 0x5a7ad0,
    gnd: 0x06070c,
    hi: 0.06,
    sc: 0xffa458,
    wall: 0xf0e6dc,
  },
  {
    n: 'orc',
    fog: 0x3e2d1d,
    near: 2.5,
    far: 27,
    bg: 0x1e150b,
    sky: 0xdcaa72,
    gnd: 0x2e1d0d,
    hi: 0.4,
    sc: 0xff8836,
    wall: 0xf8e8d4,
  },
  {
    n: 'depths',
    fog: 0x020510,
    near: 1.2,
    far: 17,
    bg: 0x00020a,
    sky: 0x4a5cd8,
    gnd: 0x080414,
    hi: 0.05,
    sc: 0x8cb4ff,
    wall: 0xc4cee6,
  },
  {
    n: 'catacomb',
    fog: 0x1b2129,
    near: 3.5,
    far: 28,
    bg: 0x0a0d12,
    sky: 0x9aa8bc,
    gnd: 0x16181c,
    hi: 0.32,
    sc: 0xffb068,
    wall: 0xf2ece0,
  },
  {
    n: 'shadow',
    fog: 0x0a0517,
    near: 1.2,
    far: 18,
    bg: 0x030108,
    sky: 0x6c54c8,
    gnd: 0x07000f,
    hi: 0.055,
    sc: 0xc49cff,
    wall: 0xffffff,
  },
  {
    n: 'throne',
    fog: 0x120405,
    near: 1.5,
    far: 20,
    bg: 0x070102,
    sky: 0xd09050,
    gnd: 0x1a0505,
    hi: 0.06,
    sc: 0xffae50,
    wall: 0xfff0e6,
  },
];
// ambient particle sets per theme: n count, c colour, s size (m), o opacity, vy vertical speed range, h drift speed, w wobble, y height band
const THEME_P = [
  [
    { n: 120, c: 0xd6f0a0, s: 0.045, o: 0.6, vy: [-0.03, 0.05], h: 0.1, w: 0.28, y: [0.2, 3.6] },
    { n: 40, c: 0xffd890, s: 0.03, o: 0.5, vy: [-0.02, 0.03], h: 0.06, w: 0.2, y: [0.3, 3.2] },
    { n: 28, c: 0x51703a, s: 3, o: 0.08, tex: 'smoke', norm: 1, vy: [-0.02, 0.02], h: 0.12, w: 0.12, y: [0.15, 1.2] },
  ],
  [
    { n: 200, c: 0xff6a1c, s: 0.06, o: 0.95, vy: [0.4, 1.2], h: 0.3, w: 0.7, y: [0, 3.9], rise: 1 },
    { n: 60, c: 0xffc864, s: 0.032, o: 1, vy: [0.9, 1.7], h: 0.2, w: 0.9, y: [0, 3.9], rise: 1 },
    { n: 30, c: 0xff3a0a, s: 2.8, o: 0.08, tex: 'smoke', vy: [0.05, 0.25], h: 0.1, w: 0.3, y: [0.1, 1.8], rise: 1 },
    { n: 20, c: 0x140806, s: 3.4, o: 0.28, tex: 'smoke', norm: 1, vy: [-0.02, 0.03], h: 0.15, w: 0.15, y: [2.9, 3.9] },
  ],
  [
    { n: 150, c: 0x8e8e96, s: 0.03, o: 0.45, vy: [-0.14, -0.04], h: 0.1, w: 0.25, y: [0.1, 3.9] },
    { n: 24, c: 0xff7a2a, s: 0.04, o: 0.9, vy: [0.12, 0.35], h: 0.12, w: 0.4, y: [0, 3.8], rise: 1 },
    { n: 60, c: 0x8aa4e8, s: 0.03, o: 0.35, vy: [-0.02, 0.02], h: 0.06, w: 0.2, y: [0.3, 3.8] },
  ],
  [
    { n: 260, c: 0xe6c08a, s: 0.045, o: 0.5, vy: [-0.05, 0.04], h: 0.25, w: 0.25, y: [0.1, 3.8] },
    { n: 36, c: 0x6e5236, s: 3.4, o: 0.1, tex: 'smoke', norm: 1, vy: [-0.02, 0.03], h: 0.15, w: 0.12, y: [0.6, 3.4] },
    { n: 40, c: 0xff9a40, s: 0.035, o: 0.9, vy: [0.2, 0.6], h: 0.12, w: 0.35, y: [0, 3.8], rise: 1 },
  ],
  [
    { n: 140, c: 0x6ef0ff, s: 0.055, o: 0.85, vy: [-0.05, 0.07], h: 0.08, w: 0.35, y: [0.2, 3.7] },
    { n: 70, c: 0xb47cff, s: 0.065, o: 0.8, vy: [-0.04, 0.06], h: 0.08, w: 0.3, y: [0.2, 3.7] },
    { n: 24, c: 0x2a4a9a, s: 2.6, o: 0.07, tex: 'smoke', vy: [-0.02, 0.02], h: 0.1, w: 0.15, y: [0.05, 0.7] },
    { n: 40, c: 0x9ad8ff, s: 0.025, o: 0.7, vy: [-1.6, -0.9], h: 0, w: 0.02, y: [0.1, 3.9] },
  ],
  [
    { n: 220, c: 0xc8ccd4, s: 0.03, o: 0.5, vy: [-0.035, 0.015], h: 0.05, w: 0.12, y: [0.1, 3.8] },
    { n: 28, c: 0x5a6474, s: 3.2, o: 0.09, tex: 'smoke', norm: 1, vy: [-0.01, 0.01], h: 0.07, w: 0.06, y: [0.3, 2.4] },
  ],
  [
    { n: 40, c: 0x7a50d8, s: 1.8, o: 0.13, tex: 'smoke', vy: [-0.06, 0.06], h: 0.4, w: 0.6, y: [0.4, 2.8] },
    { n: 36, c: 0x1c0e34, s: 3.6, o: 0.24, tex: 'smoke', norm: 1, vy: [-0.02, 0.02], h: 0.18, w: 0.2, y: [0.1, 0.55] },
    { n: 110, c: 0xd0b4ff, s: 0.035, o: 0.75, vy: [-0.03, 0.05], h: 0.06, w: 0.25, y: [0.2, 3.8] },
  ],
  [
    { n: 110, c: 0xffd890, s: 0.03, o: 0.75, vy: [-0.025, 0.03], h: 0.06, w: 0.14, y: [0.3, 3.6] },
    { n: 26, c: 0xff9a40, s: 0.05, o: 0.85, vy: [0.15, 0.45], h: 0.08, w: 0.3, y: [0.6, 3.6], rise: 1 },
    { n: 22, c: 0x2a0608, s: 3.2, o: 0.2, tex: 'smoke', norm: 1, vy: [-0.02, 0.02], h: 0.12, w: 0.1, y: [2.6, 3.9] },
  ],
];
const THEME_DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const THEME_M = {},
  THEME_GEO = {},
  THEME_TX = {};
let decorS = null,
  decorD = null,
  themeLights = null;
const _dm = new THREE.Matrix4(),
  _dp = new THREE.Matrix4(),
  _dq = new THREE.Quaternion(),
  _de = new THREE.Euler(),
  _dv = new THREE.Vector3(),
  _ds = new THREE.Vector3();

// Which theme a level uses. li 0..7 map 1:1; endless levels pick a base theme of matching darkness plus a lighter "mix" theme.
function themeOf(i) {
  if (i < THEME_T.length) return { a: i, b: -1 };
  const d = i - THEME_T.length + 1,
    L = d % 2 ? [2, 4, 6, 7] : [0, 1, 3, 5],
    ia = (d * 3 + (d >> 2)) % 4,
    ib = (ia + 1 + (d % 3)) % 4;
  return { a: L[ia], b: L[ib] };
}
function themeMat(k, f) {
  return THEME_M[k] || (THEME_M[k] = f());
}
function themeStd(hex, o, tag) {
  return themeMat(
    's' + (tag || '') + hex + '|' + (o ? JSON.stringify(o) : ''),
    () => new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: 0.85, flatShading: true }, o || {})),
  );
}
const decorFl = (x, z) => (typeof floorAt === 'function' ? floorAt(x, z) || 0 : 0);

function themeGeos() {
  const G = THEME_GEO;
  if (G.box) return G;
  const k = (g) => {
    g.userData.keep = 1;
    return g;
  };
  G.box = k(new THREE.BoxGeometry(1, 1, 1));
  G.cyl = k(new THREE.CylinderGeometry(1, 1, 1, 7).translate(0, 0.5, 0)); // base at origin
  G.cylC = k(new THREE.CylinderGeometry(1, 1, 1, 6)); // centred
  G.cone = k(new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0)); // base at origin, tip at y=1
  G.shard = k(
    new THREE.LatheGeometry(
      [new THREE.Vector2(0, 0), new THREE.Vector2(0.8, 0), new THREE.Vector2(1, 0.62), new THREE.Vector2(0, 1)],
      6,
    ),
  );
  G.sph = k(new THREE.SphereGeometry(1, 8, 6));
  G.ico = k(new THREE.IcosahedronGeometry(1, 0));
  G.cap = k(new THREE.SphereGeometry(1, 9, 4, 0, PI * 2, 0, PI / 2)); // dome, base at origin
  G.bowl = k(new THREE.SphereGeometry(1, 10, 4, 0, PI * 2, PI / 2, PI / 2)); // lower half, rim at origin
  G.link = k(new THREE.TorusGeometry(1, 0.26, 4, 8));
  G.ringT = k(new THREE.TorusGeometry(1, 0.1, 4, 18).rotateX(PI / 2)); // horizontal ring
  G.plane = k(new THREE.PlaneGeometry(1, 1));
  G.planeTop = k(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0)); // hangs down from origin
  G.flat = k(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2));
  G.disc = k(new THREE.CircleGeometry(1, 14).rotateX(-PI / 2));
  G.ring = k(new THREE.RingGeometry(0.9, 1, 40).rotateX(-PI / 2));
  return G;
}

function themeBannerTex(base, trim, kind) {
  return canvasTex(128, 256, (x) => {
    const r = mulberry(kind.length * 131 + 7);
    x.fillStyle = base;
    x.beginPath();
    x.moveTo(6, 0);
    x.lineTo(122, 0);
    x.lineTo(122, 214);
    x.lineTo(64, 250);
    x.lineTo(6, 214);
    x.closePath();
    x.fill();
    x.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 5; i++) {
      const g = x.createLinearGradient(i * 26, 0, i * 26 + 26, 0);
      g.addColorStop(0, 'rgba(0,0,0,.28)');
      g.addColorStop(0.5, 'rgba(255,255,255,.07)');
      g.addColorStop(1, 'rgba(0,0,0,.28)');
      x.fillStyle = g;
      x.fillRect(i * 26, 0, 26, 256);
    }
    x.strokeStyle = trim;
    x.fillStyle = trim;
    x.lineWidth = 5;
    if (kind !== 'orc') {
      x.beginPath();
      x.moveTo(15, 0);
      x.lineTo(15, 208);
      x.lineTo(64, 239);
      x.lineTo(113, 208);
      x.lineTo(113, 0);
      x.stroke();
    }
    if (kind === 'keep') {
      x.fillRect(60, 48, 8, 120);
      x.fillRect(40, 84, 48, 8);
      x.beginPath();
      x.arc(64, 44, 7, 0, 7);
      x.fill();
      x.lineWidth = 4;
      x.beginPath();
      x.arc(64, 108, 36, 0, 7);
      x.stroke();
    } else if (kind === 'throne') {
      x.beginPath();
      x.moveTo(34, 112);
      x.lineTo(34, 72);
      x.lineTo(49, 94);
      x.lineTo(64, 62);
      x.lineTo(79, 94);
      x.lineTo(94, 72);
      x.lineTo(94, 112);
      x.closePath();
      x.fill();
      x.lineWidth = 4;
      x.beginPath();
      x.ellipse(64, 156, 27, 13, 0, 0, 7);
      x.stroke();
      x.beginPath();
      x.arc(64, 156, 7, 0, 7);
      x.fill();
    } else {
      x.strokeStyle = '#8a1a10';
      x.lineWidth = 11;
      x.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        x.beginPath();
        x.moveTo(36 + i * 22, 60);
        x.lineTo(28 + i * 24, 170);
        x.stroke();
      }
      x.lineWidth = 6;
      x.beginPath();
      x.arc(64, 200, 14, 0, 7);
      x.stroke();
    }
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = '#000';
    for (let i = 0; i < 16; i++) {
      x.beginPath();
      x.arc(8 + r() * 112, 120 + r() * 130, 2 + r() * 6, 0, 7);
      x.fill();
    }
    for (let i = 0; i < 9; i++) {
      const bx0 = r() * 128,
        by0 = 200 + r() * 50;
      x.beginPath();
      x.moveTo(bx0 - 6, 256);
      x.lineTo(bx0, by0);
      x.lineTo(bx0 + 7, 256);
      x.fill();
    }
    x.globalCompositeOperation = 'source-over';
  });
}

function themeTex() {
  const T = THEME_TX;
  if (T.dot) return T;
  T.dot = canvasTex(32, 32, (x) => {
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
  });
  T.smoke = canvasTex(64, 64, (x) => {
    const r = mulberry(77);
    for (let i = 0; i < 9; i++) {
      const cx = 24 + r() * 16,
        cy = 24 + r() * 16,
        rad = 8 + r() * 14,
        g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, 'rgba(255,255,255,.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    }
  });
  T.web = canvasTex(128, 128, (x) => {
    const r = mulberry(5),
      hx = 64,
      hy = 80;
    const an = [
      [0, 128],
      [128, 128],
      [64, 0],
      [32, 64],
      [96, 64],
      [64, 128],
      [16, 100],
      [112, 100],
      [46, 30],
      [82, 30],
    ].sort((a, b) => Math.atan2(a[1] - hy, a[0] - hx) - Math.atan2(b[1] - hy, b[0] - hx));
    x.strokeStyle = 'rgba(235,235,240,.8)';
    x.lineWidth = 1.4;
    an.forEach((p) => {
      x.beginPath();
      x.moveTo(hx, hy);
      x.lineTo(p[0], p[1]);
      x.stroke();
    });
    x.lineWidth = 0.9;
    for (let s = 1; s <= 7; s++) {
      const f = s / 7.4;
      x.beginPath();
      an.forEach((p, i) => {
        const k = f * (0.9 + r() * 0.14),
          px = hx + (p[0] - hx) * k,
          py = hy + (p[1] - hy) * k;
        i ? x.lineTo(px, py) : x.moveTo(px, py);
      });
      x.closePath();
      x.stroke();
    }
  });
  T.banB = themeBannerTex('#1c2a5e', '#c8ccd8', 'keep');
  T.banR = themeBannerTex('#7a1014', '#e0b048', 'throne');
  T.banO = themeBannerTex('#6a5034', '#8a1a10', 'orc');
  T.runes = canvasTex(384, 256, (x) => {
    x.strokeStyle = '#fff';
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.shadowColor = '#fff';
    RUNES.forEach((d, i) => {
      x.save();
      x.translate((i % 3) * 128, ((i / 3) | 0) * 128);
      x.scale(3.2, 3.2);
      x.lineWidth = 2.4;
      x.shadowBlur = 10;
      const p = new Path2D(d);
      x.stroke(p);
      x.stroke(p);
      x.restore();
    });
  });
  T.carpet = canvasTex(64, 256, (x) => {
    x.fillStyle = '#6a0c12';
    x.fillRect(0, 0, 64, 256);
    x.fillStyle = 'rgba(0,0,0,.28)';
    for (let y = 0; y < 256; y += 32) {
      x.beginPath();
      x.moveTo(32, y);
      x.lineTo(46, y + 16);
      x.lineTo(32, y + 32);
      x.lineTo(18, y + 16);
      x.closePath();
      x.fill();
    }
    x.fillStyle = '#c89a34';
    x.fillRect(3, 0, 5, 256);
    x.fillRect(56, 0, 5, 256);
    x.fillStyle = 'rgba(200,154,52,.55)';
    x.fillRect(11, 0, 2, 256);
    x.fillRect(51, 0, 2, 256);
    grain(x, 64, 256, 18, mulberry(9));
  });
  T.beam = canvasTex(32, 128, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 128);
    const h = x.createLinearGradient(0, 0, 32, 0);
    h.addColorStop(0, 'rgba(0,0,0,1)');
    h.addColorStop(0.3, 'rgba(0,0,0,0)');
    h.addColorStop(0.7, 'rgba(0,0,0,0)');
    h.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = h;
    x.fillRect(0, 0, 32, 128);
  });
  return T;
}

function themeInitLights() {
  if (themeLights) return themeLights;
  themeLights = [0, 1].map(() => {
    const l = vLight(0xff8040, 0, 8, 1.6, 3); // virtual light from the fixed pool (10-three-setup.js)
    l.userData = { src: null, want: null, k: 0 };
    return l;
  });
  return themeLights;
}

/* ----- instancing / geometry batching helpers ----- */
function decorB(key, geo, mat, tint) {
  const S = decorS;
  return S.b[key] || (S.b[key] = { geo, mat, m: [], c: tint ? [] : null });
}
// add one instance in frame F {x,z,yaw,y}: local x runs along the wall, local +z points away from the wall into the room
function decorAdd(b, F, lx, ly, lz, rx, ry, rz, sx, sy, sz, col) {
  _de.set(rx || 0, ry || 0, rz || 0);
  _dq.setFromEuler(_de);
  _dv.set(lx, ly, lz);
  _ds.set(sx, sy == null ? sx : sy, sz == null ? sx : sz);
  _dm.compose(_dv, _dq, _ds);
  _dp.makeRotationY(F.yaw || 0);
  _dp.elements[12] = F.x;
  _dp.elements[13] = F.y || 0;
  _dp.elements[14] = F.z;
  _dp.multiply(_dm);
  for (let i = 0; i < 16; i++) b.m.push(_dp.elements[i]);
  if (b.c) b.c.push(col == null ? 0xffffff : col);
}
function decorHalo(key, col, size, op, x, y, z) {
  const S = decorS,
    h =
      S.halo[key] ||
      (S.halo[key] = {
        p: [],
        mat: themeMat(
          'halo' + key + col + size + op,
          () =>
            new THREE.PointsMaterial({
              color: col,
              size,
              map: THEME_TX.dot,
              transparent: true,
              opacity: op,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              sizeAttenuation: true,
            }),
        ),
      });
  h.p.push(x, y, z);
  return h.mat;
}
function decorTri(key, mat) {
  const S = decorS;
  return S.tri[key] || (S.tri[key] = { p: [], uv: [], mat });
}
function decorW3(F, lx, ly, lz) {
  const c = Math.cos(F.yaw || 0),
    s = Math.sin(F.yaw || 0);
  return [F.x + lx * c + lz * s, (F.y || 0) + ly, F.z - lx * s + lz * c];
}
function decorQuad(q, F, v, uv) {
  const w = v.map((p) => decorW3(F, p[0], p[1], p[2]));
  [0, 1, 2, 0, 2, 3].forEach((i) => {
    q.p.push(...w[i]);
    q.uv.push(uv[i * 2], uv[i * 2 + 1]);
  });
}
function decorFlush() {
  const S = decorS,
    col = new THREE.Color();
  for (const k in S.b) {
    const b = S.b[k],
      n = b.m.length / 16;
    if (!n) continue;
    const im = new THREE.InstancedMesh(b.geo, b.mat, n);
    for (let i = 0; i < n; i++) {
      _dm.fromArray(b.m, i * 16);
      im.setMatrixAt(i, _dm);
      if (b.c) im.setColorAt(i, col.setHex(b.c[i]));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    im.userData.noLift = true;
    world.add(im);
  }
  for (const k in S.halo) {
    const h = S.halo[k];
    if (!h.p.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(h.p, 3));
    const p = new THREE.Points(g, h.mat);
    p.frustumCulled = false;
    p.userData.noLift = true;
    world.add(p);
  }
  for (const k in S.tri) {
    const q = S.tri[k];
    if (!q.p.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, q.mat);
    m.userData.noLift = true;
    world.add(m);
  }
}

/* ----- level scan: wall faces, corners, dead ends, keep-out zones ----- */
function decorScan(r) {
  const GW = map.GW,
    GH = map.GH,
    g = map.g,
    at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? 9 : g[y * GW + x]),
    wall = (v) => v === 1 || v === 9,
    key = (x, y) => x + ',' + y;
  const cellK = new Set(map.cells.map((c) => key(c.tx, c.ty))),
    bad = new Set(),
    secT = new Set(),
    holes = map.holes || new Map(),
    ramps = map.ramps || new Map();
  bad.add(key(map.gate[0], map.gate[1]));
  bad.add(key(map.gate[0] + 1, map.gate[1]));
  for (const s of map.secrets) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) secT.add(key(s.center[0] + dx, s.center[1] + dy));
  }
  const D = {
    r,
    rf: (a, b) => a + r() * (b - a),
    rI: (a, b) => a + Math.floor(r() * (b - a + 1)),
    tiles: [],
    faces: [],
    corners: [],
    tileAt: {},
    av: [],
    at,
    deadEnds: [],
  };
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      const k = key(x, y),
        i = y * GW + x;
      if (at(x, y) !== 0 || bad.has(k) || ramps.has(i)) continue;
      const cx = x * TILE + 2,
        cz = y * TILE + 2,
        t = {
          tx: x,
          ty: y,
          x: cx,
          z: cz,
          y: decorFl(cx, cz),
          kind: x > map.gateX ? 'boss' : secT.has(k) ? 'secret' : cellK.has(k) ? 'cell' : 'corr',
          walls: [],
          open: [],
          hole: holes.has(i),
        };
      for (const [dx, dy] of THEME_DIRS) {
        const v = at(x + dx, y + dy);
        if (wall(v))
          t.walls.push({ t, dx, dy, x: cx + dx * 1.98, z: cz + dy * 1.98, yaw: Math.atan2(-dx, -dy), y: t.y });
        else if (
          (v === 0 || v === 3) &&
          !ramps.has((y + dy) * GW + x + dx) &&
          !(t.kind !== 'secret' && secT.has(key(x + dx, y + dy)))
        )
          t.open.push([dx, dy]);
      }
      D.faces.push(...t.walls);
      D.tiles.push(t);
      D.tileAt[k] = t;
      for (const dx of [-1, 1])
        for (const dy of [-1, 1])
          if (wall(at(x + dx, y)) && wall(at(x, y + dy)))
            D.corners.push({ t, dx, dy, x: cx + dx * 1.98, z: cz + dy * 1.98, yaw: Math.atan2(-dx, -dy), y: t.y });
    }
  for (let i = D.faces.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [D.faces[i], D.faces[j]] = [D.faces[j], D.faces[i]];
  }
  // keep-out zones: interactables, collision props, wall fixtures, spawns, portal, gate, traps
  const av = (x, z, rad) => {
    if (isFinite(x) && isFinite(z)) D.av.push(x, z, rad);
  };
  for (const f of map.sconces) av(f.x, f.z, 1.0);
  for (const pz of map.puzzles) {
    if (pz.f) av(pz.f.x, pz.f.z, 1.7);
    if (pz.levers) pz.levers.forEach((L) => av(L.f.x, L.f.z, 1.0));
  }
  for (const s of map.secrets) {
    if (s.lever) av(s.lever.x, s.lever.z, 1.0);
    av(s.door[0] * TILE + 2, s.door[1] * TILE + 2, 2.6);
  }
  for (const it of interacts) av(it.x, it.z, 1.0);
  for (const p of props) av(p.x, p.z, p.r + 0.5);
  for (const m of map.mons) av(m.x, m.z, 1.1);
  for (const s of map.skeletons) av(s.x, s.z, 1.1);
  av(map.start.x, map.start.z, 1.4);
  av(map.portal.x, map.portal.z, 2.4);
  av(map.gate[0] * TILE + 2, map.gate[1] * TILE + 2, 3.2);
  for (const tr of map.traps || []) {
    if (!tr) continue;
    if (tr.x != null && tr.z != null) av(tr.x, tr.z, 1.4);
    if (tr.tx != null && tr.ty != null) av(tr.tx * TILE + 2, tr.ty * TILE + 2, 2.2);
    if (tr.f && tr.f.x != null) av(tr.f.x, tr.f.z, 1.2);
  }
  const hAt = typeof holeAt === 'function' ? holeAt : () => null;
  D.ok = (x, z, rad) => {
    const a = D.av;
    for (let i = 0; i < a.length; i += 3) {
      const dx = x - a[i],
        dz = z - a[i + 1],
        rr = rad + a[i + 2];
      if (dx * dx + dz * dz < rr * rr) return false;
    }
    const m = rad + 0.35;
    return !(hAt(x, z) || hAt(x + m, z) || hAt(x - m, z) || hAt(x, z + m) || hAt(x, z - m));
  };
  D.mark = (x, z, rad) => D.av.push(x, z, rad);
  D.wp = (F, lx, lz) => {
    const c = Math.cos(F.yaw),
      s = Math.sin(F.yaw);
    return [F.x + lx * c + lz * s, F.z - lx * s + lz * c];
  };
  D.C = (F) => ({ x: F.x, z: F.z, yaw: F.yaw, y: 0 });
  for (const c of map.cells) {
    if (c.open.length !== 1 || c.used) continue;
    const t = D.tileAt[key(c.tx, c.ty)];
    if (!t || t.hole) continue;
    const f = t.walls.find((w) => w.dx === -c.open[0][0] && w.dy === -c.open[0][1]);
    if (f) D.deadEnds.push({ t, f });
  }
  return D;
}

/* ----- shared prop builders ----- */
function decorSkull(F, lx, ly, lz, ry, s) {
  const D = decorD,
    sk = decorB('skull', THEME_GEO.sph, themeStd(0xe2d6ba, { roughness: 0.7 })),
    jaw = decorB('jaw', THEME_GEO.box, themeStd(0xd4c8aa, { roughness: 0.7 })),
    eye = decorB('eye', THEME_GEO.sph, themeStd(0x080605));
  const [x, z] = D.wp(F, lx, lz),
    Fs = { x, z, y: (F.y || 0) + ly, yaw: F.yaw + ry };
  decorAdd(sk, Fs, 0, 0, 0, 0, 0, 0, 0.1 * s, 0.095 * s, 0.12 * s);
  decorAdd(jaw, Fs, 0, -0.075 * s, 0.035 * s, 0, 0, 0, 0.12 * s, 0.045 * s, 0.12 * s);
  decorAdd(eye, Fs, 0.038 * s, 0.005 * s, 0.095 * s, 0, 0, 0, 0.028 * s);
  decorAdd(eye, Fs, -0.038 * s, 0.005 * s, 0.095 * s, 0, 0, 0, 0.028 * s);
}
function decorBone(F, lx, ly, lz, heading, tilt, len) {
  decorAdd(
    decorB('bone', THEME_GEO.cylC, themeStd(0xd6caac, { roughness: 0.75 })),
    F,
    lx,
    ly,
    lz,
    tilt,
    heading,
    PI / 2,
    0.022,
    len,
    0.022,
  );
}
function decorBanner(f, lx, tex) {
  const D = decorD,
    top = Math.min(3.5, WH - 0.15 - f.y),
    h = Math.min(2, top - 0.5);
  if (h < 1.1) return false;
  const ban = decorB(
      'ban' + tex,
      THEME_GEO.planeTop,
      themeMat(
        'banM' + tex,
        () =>
          new THREE.MeshStandardMaterial({
            map: THEME_TX[tex],
            alphaTest: 0.45,
            side: THREE.DoubleSide,
            roughness: 0.95,
          }),
      ),
    ),
    rod = decorB('banRod', THEME_GEO.cylC, themeStd(0x26241f, { metalness: 0.6, roughness: 0.5 })),
    fin = decorB('banFin', THEME_GEO.sph, themeStd(0x8a7a4a, { metalness: 0.7, roughness: 0.4 }));
  decorAdd(ban, f, lx, top, 0.07, -0.04, 0, 0, 0.95, h, 1);
  decorAdd(rod, f, lx, top + 0.02, 0.08, 0, 0, PI / 2, 0.022, 1.15, 0.022);
  decorAdd(fin, f, lx - 0.58, top + 0.02, 0.08, 0, 0, 0, 0.045);
  decorAdd(fin, f, lx + 0.58, top + 0.02, 0.08, 0, 0, 0, 0.045);
  return true;
}
function decorWeb(c, L) {
  const t = c.t,
    dx = c.dx,
    dy = c.dy;
  L = Math.min(L, (WH - t.y - 1.9) / 0.9);
  if (L < 0.5) return;
  const q = decorTri(
      'web',
      themeMat(
        'webM',
        () =>
          new THREE.MeshStandardMaterial({
            map: THEME_TX.web,
            transparent: true,
            opacity: 0.75,
            side: THREE.DoubleSide,
            depthWrite: false,
            roughness: 1,
            color: 0xd8d8d8,
          }),
      ),
    ),
    Cx = t.x + dx * 1.97,
    Cz = t.z + dy * 1.97,
    top = WH - 0.02;
  q.p.push(Cx, top, Cz - dy * L, Cx - dx * L, top, Cz, Cx, top - L * 0.9, Cz);
  q.uv.push(0, 0, 1, 0, 0.5, 1);
}
function decorFlame(x, y, z, s) {
  const fl = makeFlame(s, { n: 22, smoke: 6 });
  fl.position.set(x, y, z);
  fl.userData.noLift = true;
  world.add(fl);
  decorS.flames.push({ g: fl, x, z, ph: Math.random() * 9 });
  return fl;
}
function decorBrazier(F, lx, lz, coll) {
  const D = decorD,
    G = THEME_GEO,
    [x, z] = D.wp(F, lx, lz),
    B = { x, z, yaw: F.yaw, y: F.y };
  if (!D.ok(x, z, 0.5)) return false;
  const iron = decorB('brI', G.cylC, themeStd(0x1c1a18, { metalness: 0.6, roughness: 0.45 })),
    bowl = decorB('brB', G.bowl, themeStd(0x2a2420, { metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide })),
    gold = decorB('gold', G.ringT, themeStd(0xd8a840, { metalness: 0.8, roughness: 0.35 })),
    coal = decorB(
      'coal',
      G.ico,
      themeMat(
        'coalM',
        () =>
          new THREE.MeshStandardMaterial({
            color: 0x2a0a00,
            emissive: 0xff4a10,
            emissiveIntensity: 1.2,
            flatShading: true,
          }),
      ),
    );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2 + 0.5,
      ca = Math.cos(a),
      sa = Math.sin(a);
    decorAdd(iron, B, ca * 0.2, 0.42, sa * 0.2, -0.3 * sa, 0, 0.3 * ca, 0.025, 0.86, 0.025);
  }
  decorAdd(iron, B, 0, 0.12, 0, 0, 0, 0, 0.2, 0.03, 0.2);
  decorAdd(bowl, B, 0, 0.86, 0, 0, 0, 0, 0.34, 0.2, 0.34);
  decorAdd(gold, B, 0, 0.86, 0, 0, 0, 0, 0.35);
  decorAdd(coal, B, 0, 0.84, 0, 0, 0, 0, 0.27, 0.07, 0.27);
  decorFlame(x, F.y + 0.9, z, 1.25);
  decorS.glows.push({ x, y: F.y + 1.4, z, c: 0xff8a3a, i: 1.4, d: 8, fl: 1 });
  if (coll) props.push({ x, z, r: 0.4 });
  D.mark(x, z, 0.9);
  return true;
}
function decorChandelier(t) {
  const G = THEME_GEO,
    ringY = Math.max(WH - 1.2, t.y + 2.4);
  if (ringY > WH - 0.35) return false;
  const F = { x: t.x, z: t.z, yaw: 0, y: 0 },
    im = themeStd(0x1e1c1a, { metalness: 0.6, roughness: 0.5 }),
    ring = decorB('chR', G.ringT, im),
    rod = decorB('chRod', G.cylC, im),
    wax = decorB('wax', G.cyl, themeStd(0xe8dcc0, { roughness: 0.7 }));
  decorAdd(ring, F, 0, ringY, 0, 0, 0, 0, 0.55);
  decorAdd(ring, F, 0, ringY + 0.08, 0, 0, 0, 0, 0.3);
  const len = WH - ringY;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2;
    decorAdd(rod, F, Math.cos(a) * 0.5, ringY + len / 2, Math.sin(a) * 0.5, 0, 0, 0, 0.012, len, 0.012);
  }
  decorAdd(rod, F, 0, ringY + 0.04, 0, 0, 0, 0, 0.035, 0.25, 0.035);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.3,
      x = Math.cos(a) * 0.55,
      z = Math.sin(a) * 0.55;
    decorAdd(wax, F, x, ringY + 0.02, z, 0, 0, 0, 0.032, 0.15, 0.032);
    decorHalo('candle', 0xffc070, 0.14, 0.95, t.x + x, ringY + 0.22, t.z + z);
    decorHalo('candleG', 0xff9a40, 0.7, 0.2, t.x + x, ringY + 0.24, t.z + z);
  }
  decorS.glows.push({ x: t.x, y: ringY, z: t.z, c: 0xffb060, i: 0.95, d: 7, fl: 1 });
  return true;
}
