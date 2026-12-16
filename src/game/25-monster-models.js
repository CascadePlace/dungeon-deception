/* ---------- monsters: goblins & orcs (procedural sculpted models, geometry cached per kind) ---------- */
const MON_C = {};
const MON_q = (v) => v * v;
function mon_ss(a, b, v) {
  let t = (v - a) / (b - a);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return t * t * (3 - 2 * t);
}
const mon_v = (x, y, z) => new THREE.Vector3(x, y, z);
const mon_T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const mon_Rx = (a) => new THREE.Matrix4().makeRotationX(a),
  mon_Ry = (a) => new THREE.Matrix4().makeRotationY(a),
  mon_Rz = (a) => new THREE.Matrix4().makeRotationZ(a);
const mon_S = (x, y, z) => new THREE.Matrix4().makeScale(x, y == null ? x : y, z == null ? x : z);
function mon_mul() {
  const m = new THREE.Matrix4();
  for (let i = 0; i < arguments.length; i++) m.multiply(arguments[i]);
  return m;
}
/* +Y of a part along direction d, base at p (off = distance from base to the part's origin) */
function mon_dir(p, d, off, s) {
  const n = d.clone().normalize();
  return new THREE.Matrix4().compose(
    p.clone().addScaledVector(n, off || 0),
    new THREE.Quaternion().setFromUnitVectors(mon_v(0, 1, 0), n),
    mon_v(s || 1, s || 1, s || 1),
  );
}

/* procedural textures (once, neutral so the material colour reads) */
const MON_TEX = (() => {
  const mk = (n, fn) => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d');
    fn(x, n);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const R = Math.random,
    wrap = (n, f) => {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) f(i * n, j * n);
    };
  const blot = (x, n, cnt, r0, r1, cols) => {
    for (let k = 0; k < cnt; k++) {
      const px = R() * n,
        py = R() * n,
        r = r0 + R() * (r1 - r0),
        c = cols[(R() * cols.length) | 0];
      wrap(n, (ox, oy) => {
        const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r);
        g.addColorStop(0, c);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2);
      });
    }
  };
  const lines = (x, n, cnt, len, col, w) => {
    x.strokeStyle = col;
    x.lineWidth = w;
    for (let k = 0; k < cnt; k++) {
      let px = R() * n,
        py = R() * n,
        a = R() * 6.28;
      wrap(n, (ox, oy) => {
        x.beginPath();
        x.moveTo(px + ox, py + oy);
        let qx = px,
          qy = py,
          b = a;
        for (let s = 0; s < 4; s++) {
          b += (R() - 0.5) * 0.9;
          qx += (Math.cos(b) * len) / 4;
          qy += (Math.sin(b) * len) / 4;
          x.lineTo(qx + ox, qy + oy);
        }
        x.stroke();
      });
    }
  };
  return {
    skin: mk(128, (x, n) => {
      x.fillStyle = '#ece8e0';
      x.fillRect(0, 0, n, n);
      blot(x, n, 60, 10, 28, ['rgba(110,100,80,.13)', 'rgba(150,100,90,.1)', 'rgba(255,250,235,.12)']);
      blot(x, n, 90, 2, 5, ['rgba(90,75,55,.1)', 'rgba(255,245,230,.08)']);
    }),
    grime: mk(128, (x, n) => {
      x.fillStyle = '#d8d4cc';
      x.fillRect(0, 0, n, n);
      for (let k = 0; k < 1400; k++) {
        const v = (R() * 60) | 0;
        x.fillStyle = `rgba(${v},${v},${v},${0.06 + R() * 0.1})`;
        x.fillRect(R() * n, R() * n, 1 + R() * 2, 1 + R() * 2);
      }
      blot(x, n, 40, 6, 22, ['rgba(40,30,20,.25)', 'rgba(255,250,240,.12)']);
      lines(x, n, 40, 20, 'rgba(30,25,20,.3)', 1);
    }),
    rust: mk(128, (x, n) => {
      x.fillStyle = '#d0d0cc';
      x.fillRect(0, 0, n, n);
      blot(x, n, 50, 3, 14, ['rgba(140,70,30,.35)', 'rgba(110,55,25,.3)', 'rgba(60,40,30,.3)']);
      for (let k = 0; k < 900; k++) {
        x.fillStyle = `rgba(${(R() * 90) | 0},${(R() * 50) | 0},20,${0.1 + R() * 0.2})`;
        x.fillRect(R() * n, R() * n, 1, 1);
      }
      lines(x, n, 50, 24, 'rgba(255,255,255,.25)', 1);
    }),
  };
})();
const MON_MAT = {
  gear: new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: MON_TEX.grime,
    roughness: 0.88,
    side: THREE.DoubleSide,
  }),
  metal: new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: MON_TEX.rust,
    metalness: 0.6,
    roughness: 0.48,
    side: THREE.DoubleSide,
  }),
  gold: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }),
  cape: new THREE.MeshStandardMaterial({
    color: 0x7a1612,
    map: MON_TEX.grime,
    roughness: 0.92,
    side: THREE.DoubleSide,
  }),
  eye: {},
};
function mon_eyeMat(c) {
  return MON_MAT.eye[c] || (MON_MAT.eye[c] = new THREE.MeshBasicMaterial({ color: c }));
}

/* smooth normals across duplicated seam/pole vertices */
function mon_norm(g) {
  g.computeVertexNormals();
  const p = g.attributes.position,
    n = g.attributes.normal,
    map = {};
  for (let i = 0; i < p.count; i++) {
    const k = Math.round(p.getX(i) * 2e4) + '_' + Math.round(p.getY(i) * 2e4) + '_' + Math.round(p.getZ(i) * 2e4);
    (map[k] || (map[k] = [])).push(i);
  }
  for (const k in map) {
    const a = map[k];
    if (a.length < 2) continue;
    let x = 0,
      y = 0,
      z = 0;
    for (const i of a) {
      x += n.getX(i);
      y += n.getY(i);
      z += n.getZ(i);
    }
    const l = Math.hypot(x, y, z) || 1;
    for (const i of a) n.setXYZ(i, x / l, y / l, z / l);
  }
  return g;
}
/* catmull-rom interpolation of key rows [t, ...values] */
function mon_cr(a, b, c, d, u) {
  const u2 = u * u,
    u3 = u2 * u;
  return 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
}
function mon_keys(K, t) {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const k0 = K[Math.max(0, i - 1)],
    k1 = K[i],
    k2 = K[i + 1],
    k3 = K[Math.min(K.length - 1, i + 2)],
    u = Math.min(1, Math.max(0, (t - k1[0]) / (k2[0] - k1[0] || 1))),
    o = [];
  for (let j = 1; j < 7; j++) o.push(mon_cr(k0[j] || 0, k1[j] || 0, k2[j] || 0, k3[j] || 0, u));
  return o;
}
/* sculpted blob: sphere re-mapped along Y by key rows [t, y, rx, rFront(+z), rBack(-z), zOff, xOff] (t: 0 bottom pole .. 1 top pole) */
const MON_P = new THREE.Vector3();
function mon_blob(K, ws, hs, hook) {
  const g = new THREE.SphereGeometry(1, ws, hs),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      t = 1 - Math.acos(Math.max(-1, Math.min(1, y))) / PI,
      s = Math.hypot(x, z),
      dx = s > 1e-6 ? x / s : 0,
      dz = s > 1e-6 ? z / s : 0,
      k = mon_keys(K, t);
    const rx = Math.max(0, k[1]),
      rz = Math.max(0, dz > 0 ? k[2] : k[3]);
    MON_P.set(k[5] + dx * rx, k[0], k[4] + dz * rz);
    if (hook) hook(MON_P, t, dx, dz, k);
    p.setXYZ(i, MON_P.x, MON_P.y, MON_P.z);
  }
  if (K[0][1] > K[K.length - 1][1]) {
    const a = g.index.array;
    for (let i = 0; i < a.length; i += 3) {
      const t = a[i + 1];
      a[i + 1] = a[i + 2];
      a[i + 2] = t;
    }
  }
  return mon_norm(g);
}
function mon_ring(y0, y1, rx, rf, rb, z, hook, ws, hs) {
  return mon_blob(
    [
      [0, y0, rx * 0.7, rf * 0.7, rb * 0.7, z],
      [0.12, y0, rx, rf, rb, z],
      [0.88, y1, rx, rf, rb, z],
      [1, y1, rx * 0.7, rf * 0.7, rb * 0.7, z],
    ],
    ws || 10,
    hs || 5,
    hook,
  );
}
function mon_ell(sx, sy, sz, w, h) {
  const g = new THREE.SphereGeometry(1, w || 8, h || 6);
  g.scale(sx, sy, sz);
  return g;
}
/* merge parts [{g, m:Matrix4, c:hex, uv}] into one indexed geometry with vertex colours */
function mon_merge(parts) {
  let n = 0;
  for (const q of parts) n += q.g.attributes.position.count;
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    U = new Float32Array(n * 2),
    C = new Float32Array(n * 3),
    I = [],
    v = new THREE.Vector3(),
    nm = new THREE.Matrix3(),
    col = new THREE.Color();
  let o = 0;
  for (const q of parts) {
    const g = q.g,
      p = g.attributes.position,
      nn = g.attributes.normal,
      uu = g.attributes.uv,
      cc = g.attributes.color,
      m = q.m || new THREE.Matrix4(),
      us = q.uv || 1;
    nm.getNormalMatrix(m);
    col.set(q.c == null ? 0xffffff : q.c);
    for (let i = 0; i < p.count; i++) {
      const j = o + i;
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      P[j * 3] = v.x;
      P[j * 3 + 1] = v.y;
      P[j * 3 + 2] = v.z;
      v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize();
      N[j * 3] = v.x;
      N[j * 3 + 1] = v.y;
      N[j * 3 + 2] = v.z;
      if (uu) {
        U[j * 2] = uu.getX(i) * us;
        U[j * 2 + 1] = uu.getY(i) * us;
      }
      if (cc && q.c == null) {
        C[j * 3] = cc.getX(i);
        C[j * 3 + 1] = cc.getY(i);
        C[j * 3 + 2] = cc.getZ(i);
      } else {
        C[j * 3] = col.r;
        C[j * 3 + 1] = col.g;
        C[j * 3 + 2] = col.b;
      }
    }
    const s = I.length;
    if (g.index) {
      const a = g.index.array;
      for (let i = 0; i < a.length; i++) I.push(a[i] + o);
    } else for (let i = 0; i < p.count; i++) I.push(o + i);
    if (m.determinant() < 0)
      for (let i = s; i < I.length; i += 3) {
        const t = I[i + 1];
        I[i + 1] = I[i + 2];
        I[i + 2] = t;
      }
    o += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  out.setIndex(I);
  out.computeBoundingSphere();
  out.userData.keep = 1;
  return out;
}
/* per-vertex colour (baked occlusion / tint) */
function mon_vcol(g, fn) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const r = fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), i);
    c[i * 3] = r[0];
    c[i * 3 + 1] = r[1];
    c[i * 3 + 2] = r[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
let MON_R = 1;
const mon_up = (k) => (x, y, z, nx, ny) => {
  const f = 1 - k + k * (ny * 0.5 + 0.5);
  return [f, f, f];
};
const mon_mirror = (g) => mon_merge([{ g, m: mon_S(-1, 1, 1) }]);
function mon_clampY(g, y) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < y) p.setY(i, y);
  g.computeVertexNormals();
  return g;
}
/* raycast helper against a geometry (rays from inside, first hit) */
function mon_hitter(geo) {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
    rc = new THREE.Raycaster();
  m.updateMatrixWorld();
  return (o, d) => {
    rc.set(o, d.clone().normalize());
    const h = rc.intersectObject(m);
    return h.length ? h[0] : null;
  };
}
/* points on a surface around the vertical axis (x=0,z=cz): y = yf(angle) */
function mon_loop(hit, cz, yf, a0, a1, steps, closed) {
  const pts = [];
  for (let i = 0; i < (closed ? steps : steps + 1); i++) {
    const a = a0 + ((a1 - a0) * i) / steps,
      y = yf(a),
      d = mon_v(Math.sin(a), 0, Math.cos(a)),
      h = hit(mon_v(0, y, cz), d);
    if (h) pts.push({ p: h.point.clone(), n: d.clone().lerp(h.face.normal, 0.5).normalize() });
  }
  return pts;
}
/* box-section strap following surface points */
function mon_ribbon(pts, w, th, closed, off) {
  const N = pts.length,
    L = closed ? N : N - 1,
    P = [],
    I = [],
    cs = [];
  for (let i = 0; i < N; i++) {
    const a = pts[closed ? (i - 1 + N) % N : Math.max(0, i - 1)].p,
      c = pts[closed ? (i + 1) % N : Math.min(N - 1, i + 1)].p,
      tg = c.clone().sub(a).normalize(),
      n = pts[i].n.clone();
    n.addScaledVector(tg, -n.dot(tg)).normalize();
    const bn = new THREE.Vector3().crossVectors(tg, n).normalize(),
      p0 = pts[i].p.clone().addScaledVector(n, off == null ? 0.003 : off);
    cs.push([
      p0.clone().addScaledVector(bn, -w / 2),
      p0.clone().addScaledVector(bn, w / 2),
      p0
        .clone()
        .addScaledVector(bn, w / 2)
        .addScaledVector(n, th),
      p0
        .clone()
        .addScaledVector(bn, -w / 2)
        .addScaledVector(n, th),
    ]);
  }
  for (let f = 1; f < 4; f++) {
    const b0 = P.length / 3;
    for (let i = 0; i < N; i++) {
      const A = cs[i][f],
        B = cs[i][(f + 1) % 4];
      P.push(A.x, A.y, A.z, B.x, B.y, B.z);
    }
    for (let i = 0; i < L; i++) {
      const j = (i + 1) % N,
        a = b0 + i * 2,
        b = a + 1,
        c = b0 + j * 2,
        d = c + 1;
      I.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
/* hanging cloth / leather flap: top edge at y=0, hangs to -h, faces +z */
function mon_flap(w, h, curve, rag, ws, hs) {
  const g = new THREE.PlaneGeometry(w, h, ws || 4, hs || 4),
    p = g.attributes.position;
  g.translate(0, -h / 2, 0);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i);
    const v = -y / h;
    if (v > 0.99 && rag) y -= Math.random() * h * rag;
    p.setXYZ(i, x * (1 + v * 0.12), y, -curve * x * x + 0.012 * Math.sin(x * 45 + v * 4) * v + 0.01 * v);
  }
  g.computeVertexNormals();
  return g;
}
/* sheet conforming to a surface: grid over angle a0..a1 and height y0..y1, pushed out by off(u,v,a) */
function mon_sheet(hit, cz, y0, y1, a0, a1, ws, hs, off, yf) {
  const g = new THREE.PlaneGeometry(1, 1, ws, hs),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5,
      v = 0.5 - p.getY(i),
      a = a0 + (a1 - a0) * u,
      y = yf ? yf(u, v) : y1 + (y0 - y1) * v,
      d = mon_v(Math.sin(a), 0, Math.cos(a)),
      h = hit(mon_v(0, y, cz), d);
    const P = h ? h.point.clone() : mon_v(d.x * 0.05, y, cz + d.z * 0.05),
      n = h ? d.clone().lerp(h.face.normal, 0.5).normalize() : d;
    P.addScaledVector(n, off(u, v, a));
    p.setXYZ(i, P.x, P.y, P.z);
  }
  g.computeVertexNormals();
  return g;
}
/* spiky fur hook (radial jitter) */
const mon_fur = (amp, f) => (v, t, dx, dz) => {
  const a = Math.atan2(dx, dz),
    n = Math.sin(a * f + t * 9) * Math.sin(a * f * 0.63 - t * 17 + 1.3) + 0.5 * Math.sin(a * f * 2.3 + t * 31);
  const r = amp * n;
  v.x += dx * r;
  v.z += dz * r;
  v.y += amp * 0.6 * Math.sin(a * f * 1.7 + t * 5);
};

/* ---- head sculpt ---- */
function mon_headPos(orc, d, out) {
  const x = d.x,
    y = d.y,
    z = d.z,
    fr = Math.max(0, z),
    E = Math.exp,
    q = MON_q;
  let R = 1;
  R +=
    (orc ? 0.2 : 0.16) *
    E(-q((y - (orc ? 0.24 : 0.19) - 0.2 * Math.abs(x)) / (orc ? 0.11 : 0.085))) *
    mon_ss(0.3, 0.75, z) *
    (1 - 0.35 * x * x);
  for (const s of [-1, 1]) {
    R -= (orc ? 0.1 : 0.14) * E(-(q(x - s * 0.35) / 0.018 + q(y - 0.1) / 0.011)) * fr;
    R += (orc ? 0.08 : 0.085) * E(-(q(x - s * 0.56) / 0.02 + q(y + 0.1) / 0.014)) * fr;
    if (!orc) {
      R -= 0.07 * E(-(q(x - s * 0.55) / 0.025 + q(y + 0.4) / 0.02)) * fr;
      R += 0.03 * E(-(q(x - s * 0.42) / 0.01 + q(y + 0.36) / 0.004)) * fr;
    }
    R -= 0.035 * E(-(q(x - s * 0.82) / 0.03 + q(y - 0.35) / 0.03));
  }
  R -= 0.05 * E(-q((y + 0.45) / 0.05)) * mon_ss(0.5, 0.85, z) * E((-x * x) / 0.3);
  R += 0.04 * E(-q((y + 0.38) / 0.06)) * mon_ss(0.6, 0.9, z) * E((-x * x) / 0.08);
  if (orc) R += 0.1 * E(-q((y + 0.72) / 0.16)) * mon_ss(0, 0.6, z);
  else {
    R += 0.13 * E(-((x * x) / 0.02 + q(y + 0.78) / 0.03)) * fr;
    R += 0.012 * Math.sin(y * 55) * mon_ss(0.38, 0.5, y) * (1 - mon_ss(0.64, 0.78, y)) * fr;
  }
  const sx = orc ? 0.13 : 0.116,
    sy = orc ? 0.13 : 0.134,
    sz = orc ? 0.135 : 0.132;
  let X = x * R * sx,
    Y = y * R * sy,
    Z = z * R * sz;
  if (orc && y > 0) Y *= 1 - 0.22 * y;
  if (orc) Z += 0.018 * fr * mon_ss(0.4, -0.2, y);
  if (z < 0) {
    Z *= orc ? 1.05 : 1.24;
    if (!orc) Y += 0.025 * -z * mon_ss(-0.4, 0.4, y);
  }
  if (orc && y < -0.15) {
    const k = mon_ss(-0.15, -0.75, y);
    X *= 1 + 0.3 * k;
    Z += 0.03 * k * fr;
  }
  if (!orc && y < -0.2) X *= 1 - 0.28 * mon_ss(-0.2, -0.9, y);
  MON_R = R;
  return out.set(X, Y, Z + 0.03);
}
function mon_surf(orc, dx, dy) {
  const d = mon_v(dx, dy, Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy)));
  return mon_headPos(orc, d, new THREE.Vector3());
}

function mon_geo(kind) {
  if (MON_C[kind]) return MON_C[kind];
  const orc = kind === 'orc',
    W = orc ? 1.35 : 1,
    G = {};
  MON_C[kind] = G;
  const Lt = (G.Lt = orc ? 0.25 : 0.24),
    Ls = orc ? 0.205 : 0.215,
    a = (G.a = orc ? 0.12 : 0.3),
    drop = 0.5 - (Lt + Ls) * Math.cos(a);
  const Lu = (G.Lu = 0.24),
    Lf = 0.2,
    FB = (G.fb = orc ? -0.22 : -0.3),
    HC = (G.hc = -0.26),
    SP = (G.splay = orc ? 0.1 : 0.06);
  G.az = orc ? 0.02 : 0.03;
  const C = {
    leather: 0x4e3624,
    leatherD: 0x2e2018,
    cloth: orc ? 0x3c3026 : 0x5c4a30,
    rag: 0x7a6848,
    bone: 0xd8cba8,
    claw: 0x2a2018,
    tooth: 0xd6c890,
    mouth: 0x080303,
    pupil: 0x050101,
    wood: 0x4a3020,
    fur: orc ? 0x3a2c20 : 0x463626,
    hair: 0x141010,
    iron: 0x55575c,
    steel: 0x96948c,
    gold: 0xd8a840,
    gem: 0xc01010,
  };
  const sk = [],
    gr = [],
    mt = [];
  /* ---- torso ---- */
  const TK = orc
    ? [
        [0, 0.4, 0, 0, 0, 0],
        [0.08, 0.42, 0.13, 0.1, 0.1, 0],
        [0.2, 0.48, 0.19, 0.135, 0.12, 0.01],
        [0.38, 0.62, 0.19, 0.155, 0.12, 0.03],
        [0.55, 0.76, 0.22, 0.15, 0.13, 0.045],
        [0.72, 0.9, 0.27, 0.155, 0.16, 0.06],
        [0.85, 0.99, 0.31, 0.135, 0.19, 0.06],
        [0.93, 1.06, 0.2, 0.11, 0.16, 0.08],
        [0.98, 1.12, 0.13, 0.09, 0.1, 0.1],
        [1, 1.15, 0, 0, 0, 0.11],
      ]
    : [
        [0, 0.4, 0, 0, 0, 0],
        [0.08, 0.42, 0.1, 0.07, 0.08, 0],
        [0.2, 0.47, 0.145, 0.1, 0.1, 0],
        [0.38, 0.6, 0.125, 0.11, 0.08, 0.012],
        [0.55, 0.74, 0.15, 0.1, 0.1, 0.03],
        [0.72, 0.87, 0.18, 0.095, 0.15, 0.055],
        [0.85, 0.96, 0.225, 0.085, 0.15, 0.065],
        [0.93, 1.03, 0.13, 0.075, 0.11, 0.08],
        [0.98, 1.09, 0.065, 0.055, 0.06, 0.1],
        [1, 1.12, 0, 0, 0, 0.11],
      ];
  const E = Math.exp,
    q = MON_q;
  const torso = mon_blob(TK, orc ? 18 : 16, 16, (v, t, dx, dz) => {
    const fr = Math.max(0, dz),
      bk = Math.max(0, -dz),
      ax = Math.abs(dx);
    let r = 0;
    if (orc) {
      r += 0.04 * E(-q((t - 0.72) / 0.08)) * E(-q((ax - 0.42) / 0.3)) * fr;
      r -= 0.014 * E((-dx * dx) / 0.01) * mon_ss(0.55, 0.65, t) * (1 - mon_ss(0.8, 0.88, t)) * fr;
      r +=
        0.009 *
        Math.abs(Math.sin(t * 42)) *
        E((-dx * dx) / 0.1) *
        mon_ss(0.33, 0.4, t) *
        (1 - mon_ss(0.58, 0.64, t)) *
        fr;
      r += 0.03 * E(-q((t - 0.62) / 0.1)) * mon_ss(0.6, 0.85, ax);
      r += 0.02 * E(-q((t - 0.75) / 0.08)) * E(-q((ax - 0.5) / 0.25)) * bk;
      r += 0.03 * E(-q((t - 0.84) / 0.06)) * mon_ss(0.75, 0.98, ax);
      r -= 0.012 * E((-dx * dx) / 0.006) * mon_ss(0.3, 0.9, t) * bk;
    } else {
      r +=
        0.006 *
        Math.sin(t * 78) *
        mon_ss(0.48, 0.55, t) *
        (1 - mon_ss(0.72, 0.8, t)) *
        mon_ss(0.2, 0.7, ax) *
        (dz > -0.4 ? 1 : 0);
      r +=
        0.007 *
        Math.max(0, Math.sin(t * 95)) *
        mon_ss(0.3, 0.4, t) *
        (1 - mon_ss(0.86, 0.92, t)) *
        mon_ss(-0.88, -1, dz);
      r += 0.025 * E(-q((t - 0.38) / 0.09)) * fr * E((-dx * dx) / 0.4);
      r += 0.008 * E(-q((t - 0.86) / 0.025)) * fr * mon_ss(0.1, 0.4, ax);
      r += 0.016 * E(-q((t - 0.76) / 0.07)) * E(-q((ax - 0.55) / 0.22)) * bk;
      r += 0.025 * E(-q((t - 0.84) / 0.06)) * mon_ss(0.75, 0.98, ax);
    }
    v.x += dx * r;
    v.z += dz * r;
  });
  mon_vcol(torso, (x, y, z, nx, ny, nz) => {
    const f =
      (0.74 + 0.26 * mon_ss(0.41, 0.58, y)) *
      (0.84 + 0.16 * (ny * 0.5 + 0.5)) *
      (1 - 0.18 * mon_ss(0.6, 0.95, Math.abs(nx)) * mon_ss(0.78, 0.86, y) * (1 - mon_ss(0.93, 1, y)));
    return [f, f * 0.98, f * 0.96];
  });
  sk.push({ g: torso, uv: 2 });
  const hitT = mon_hitter(torso),
    cz = 0.03;
  /* belt + flaps */
  const beltY = orc ? 0.52 : 0.5,
    bw = orc ? 0.065 : 0.035;
  gr.push({
    g: mon_ribbon(
      mon_loop(hitT, cz, () => beltY, 0, PI * 2, 20, true),
      bw,
      orc ? 0.014 : 0.008,
      true,
    ),
    c: C.leatherD,
  });
  const fz = hitT(mon_v(0, beltY - bw / 2, cz), mon_v(0, 0, 1)).point.z,
    bz = hitT(mon_v(0, beltY - bw / 2, cz), mon_v(0, 0, -1)).point.z;
  gr.push({
    g: mon_flap(orc ? 0.17 : 0.14, orc ? 0.2 : 0.17, orc ? 1.6 : 2.4, 0.25),
    m: mon_mul(mon_T(0, beltY - bw * 0.3, fz + 0.008), mon_Rx(-0.05)),
    c: C.cloth,
  });
  gr.push({
    g: mon_flap(orc ? 0.24 : 0.18, orc ? 0.24 : 0.21, orc ? 1.2 : 2, 0.3),
    m: mon_mul(mon_T(0, beltY - bw * 0.3, bz - 0.008), mon_Ry(PI), mon_Rx(-0.08)),
    c: C.cloth,
  });
  if (orc) {
    /* leather tassets with iron studs, chest cross straps, buckle */
    for (const s of [-1, 1]) {
      const an = s * 1.05,
        h = hitT(mon_v(0, beltY, cz), mon_v(Math.sin(an), 0, Math.cos(an))).point,
        m = mon_mul(mon_T(h.x, beltY - bw * 0.2, h.z), mon_Ry(an), mon_T(0, 0, 0.012), mon_Rx(-0.22));
      gr.push({ g: mon_flap(0.16, 0.17, 1.4, 0.05, 3, 3), m, c: C.leather });
      for (const [sx, sy] of [
        [-0.045, -0.05],
        [0.045, -0.05],
        [0, -0.12],
      ])
        mt.push({ g: mon_ell(0.011, 0.011, 0.008, 4, 3), m: mon_mul(m, mon_T(sx, sy, 0.006 + 0.0)), c: C.iron });
    }
    for (const s of [-1, 1])
      gr.push({
        g: mon_ribbon(
          mon_loop(hitT, cz, (an) => 0.79 + s * 0.17 * Math.sin(an), 0, PI * 2, 20, true),
          0.04,
          0.01,
          true,
        ),
        c: C.leather,
      });
    mt.push({
      g: new THREE.TorusGeometry(0.03, 0.009, 4, 10),
      m: mon_T(0, 0.79, hitT(mon_v(0, 0.79, cz), mon_v(0, 0, 1)).point.z + 0.018),
      c: C.iron,
    });
    mt.push({ g: new THREE.BoxGeometry(0.085, 0.075, 0.018, 2, 2, 1), m: mon_T(0, beltY, fz + 0.016), c: C.iron });
    mt.push({ g: new THREE.TorusGeometry(0.022, 0.006, 4, 8), m: mon_T(0, beltY, fz + 0.026), c: 0x3a3a3e });
  } else {
    /* bandolier, pouch, buckle */
    gr.push({
      g: mon_ribbon(
        mon_loop(hitT, cz, (an) => 0.76 + 0.15 * Math.sin(an), 0, PI * 2, 26, true),
        0.022,
        0.006,
        true,
      ),
      c: C.leather,
    });
    const ph = hitT(mon_v(0, beltY, cz), mon_v(Math.sin(-1.15), 0, Math.cos(-1.15))).point;
    gr.push({
      g: mon_blob(
        [
          [0, -0.035, 0, 0, 0],
          [0.15, -0.03, 0.03, 0.02, 0.012],
          [0.8, 0.02, 0.034, 0.022, 0.012],
          [1, 0.03, 0, 0, 0],
        ],
        10,
        6,
      ),
      m: mon_mul(mon_T(ph.x * 1.08, beltY - 0.045, ph.z * 1.08), mon_Ry(-1.15)),
      c: C.leather,
    });
    gr.push({
      g: mon_ell(0.032, 0.012, 0.02, 8, 4),
      m: mon_mul(mon_T(ph.x * 1.1, beltY - 0.012, ph.z * 1.1), mon_Ry(-1.15)),
      c: C.leatherD,
    });
    mt.push({ g: new THREE.BoxGeometry(0.04, 0.04, 0.01), m: mon_T(0, beltY, fz + 0.012), c: 0x6a6050 });
  }
  G.torsoSkin = mon_merge(sk);
  G.torsoGear = mon_merge(gr);
  G.torsoMetal = mon_merge(mt);
  /* goblin bone necklace (optional per instance) */
  if (!orc) {
    const pts = mon_loop(
        hitT,
        0.05,
        (an) => 1.0 + 0.06 * (1 - Math.cos(an)) * 0.5 + 0.035 * (1 - Math.cos(an)),
        0,
        PI * 2,
        20,
        true,
      ),
      np = [{ g: mon_ribbon(pts, 0.006, 0.005, true, 0.002), c: 0x2a1e14 }];
    for (let i = -2; i <= 2; i++) {
      const an = i * 0.32,
        h = hitT(mon_v(0, 1.0, 0.05), mon_v(Math.sin(an), 0, Math.cos(an)));
      if (!h) continue;
      const p = h.point;
      np.push({
        g: new THREE.ConeGeometry(0.007, 0.032, 5),
        m: mon_dir(mon_v(p.x, p.y - 0.004, p.z + 0.01), mon_v(0, -1, 0.25), 0.016),
        c: C.bone,
      });
    }
    G.neck = mon_merge(np);
  }
  /* fur mantle (orc random / bosses) */
  G.fur = mon_merge([
    {
      g: mon_sheet(
        hitT,
        cz,
        orc ? 0.84 : 0.86,
        1.1,
        PI * 0.28,
        PI * 1.72,
        orc ? 18 : 16,
        4,
        (u, v, a) => {
          const k = Math.sin(PI * Math.min(1, v * 1.15)) * mon_ss(0, 0.12, Math.min(u, 1 - u));
          return (
            (orc ? 0.02 : 0.016) +
            (orc ? 0.03 : 0.022) * k * (0.75 + 0.25 * Math.cos(a)) +
            (orc ? 0.012 : 0.009) * Math.sin(a * 23 + v * 9) * Math.sin(a * 11 - v * 5) * (0.4 + v)
          );
        },
        (u, v) => {
          const y = 1.1 - (1.1 - (orc ? 0.84 : 0.85)) * v;
          return v > 0.99 ? y - 0.05 * Math.abs(Math.sin(u * PI * 14) * Math.sin(u * PI * 6 + 1)) : y;
        },
      ),
      c: C.fur,
    },
  ]);
  /* cape (bosses) */
  {
    const top = orc ? 1.0 : 0.97,
      H = orc ? 0.85 : 0.75,
      hw = orc ? 0.24 : 0.18,
      g = new THREE.PlaneGeometry(1, 1, 8, 10),
      p = g.attributes.position;
    const bk0 = hitT(mon_v(0, top - 0.1, cz), mon_v(0, 0, -1)).point.z;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2,
        v = 0.5 - p.getY(i),
        y0 = top - v * H * (1 + (v > 0.99 ? Math.random() * 0.08 : 0)),
        an = u * 1.25,
        d = mon_v(Math.sin(an), 0, -Math.cos(an));
      const h = y0 > 0.42 ? hitT(mon_v(0, y0, cz), d) : null;
      let P;
      const free = mon_v(u * hw * (1 + 0.7 * v), y0, bk0 - 0.03 - 0.16 * v * v + 0.35 * u * u * hw * (1 - v));
      if (h) {
        const s = h.point.clone().addScaledVector(d, 0.018);
        P = s.lerp(free, mon_ss(0, 0.5, v));
        const r = Math.hypot(P.x, P.z - cz),
          rh = Math.hypot(h.point.x, h.point.z - cz) + 0.015;
        if (r < rh) {
          P.x *= rh / r;
          P.z = cz + ((P.z - cz) * rh) / r;
        }
      } else P = free;
      P.z += 0.014 * Math.sin(u * 7.5 + 1) * v;
      p.setXYZ(i, P.x, P.y, P.z);
    }
    g.computeVertexNormals();
    g.userData.keep = 1;
    G.cape = g;
  }
  /* ---- legs ---- */
  const thK = orc
    ? [
        [0, -Lt - 0.03, 0, 0, 0],
        [0.1, -Lt - 0.01, 0.06, 0.065, 0.058],
        [0.35, -Lt * 0.7, 0.072, 0.08, 0.068],
        [0.65, -Lt * 0.35, 0.088, 0.095, 0.084],
        [0.88, -0.01, 0.095, 0.09, 0.09, 0, -0.006],
        [1, 0.06, 0, 0, 0],
      ]
    : [
        [0, -Lt - 0.03, 0, 0, 0],
        [0.1, -Lt - 0.01, 0.034, 0.038, 0.034],
        [0.35, -Lt * 0.7, 0.038, 0.044, 0.04],
        [0.65, -Lt * 0.35, 0.046, 0.05, 0.046],
        [0.88, -0.01, 0.054, 0.05, 0.05, 0, -0.004],
        [1, 0.05, 0, 0, 0],
      ];
  const thigh = mon_blob(thK, 9, 8, (v, t, dx, dz) => {
    v.z += (orc ? 0.016 : 0.01) * E(-q((t - 0.14) / 0.07)) * Math.max(0, dz);
  });
  G.thighL = mon_vcol(mon_merge([{ g: thigh }]), (x, y, z, nx, ny) => {
    const f = (0.86 + 0.14 * (ny * 0.5 + 0.5)) * (0.8 + 0.2 * mon_ss(-0.02, -0.08, y));
    return [f, f, f];
  });
  G.thighR = mon_mirror(G.thighL);
  const shK = orc
    ? [
        [0, -Ls - 0.015, 0, 0, 0],
        [0.12, -Ls, 0.045, 0.05, 0.05],
        [0.4, -Ls * 0.62, 0.05, 0.054, 0.066],
        [0.72, -Ls * 0.28, 0.06, 0.062, 0.08],
        [0.9, -0.005, 0.064, 0.07, 0.064],
        [1, 0.035, 0, 0, 0],
      ]
    : [
        [0, -Ls - 0.015, 0, 0, 0],
        [0.12, -Ls, 0.023, 0.025, 0.025],
        [0.4, -Ls * 0.62, 0.026, 0.027, 0.034],
        [0.72, -Ls * 0.28, 0.033, 0.033, 0.044],
        [0.9, -0.005, 0.036, 0.042, 0.036],
        [1, 0.03, 0, 0, 0],
      ];
  const MF = mon_mul(mon_T(0, -Ls, 0), mon_Rx(-a)),
    lsk = [
      {
        g: mon_blob(shK, 9, 8, (v, t, dx, dz) => {
          v.z += 0.006 * E(-q((t - 0.5) / 0.2)) * Math.max(0, dz);
        }),
      },
    ],
    lgr = [];
  if (orc) {
    /* leather boot with fur trim */
    const boot = mon_clampY(
      mon_merge([
        {
          g: mon_blob(
            [
              [0, -0.08, 0, 0, 0],
              [0.1, -0.07, 0.05, 0.034, 0.05],
              [0.4, 0, 0.058, 0.04, 0.068],
              [0.75, 0.09, 0.064, 0.036, 0.04],
              [0.92, 0.15, 0.055, 0.03, 0.028],
              [1, 0.165, 0, 0, 0],
            ],
            10,
            7,
          ),
          m: mon_mul(mon_T(0, -drop + 0.036, 0.0), mon_Rx(PI / 2)),
        },
      ]),
      -drop,
    );
    lgr.push({ g: boot, m: MF, c: C.leather });
    lgr.push({
      g: mon_ring(
        -Ls - 0.03,
        -Ls * 0.5,
        0.066,
        0.07,
        0.08,
        0,
        (v, t) => {
          const r = 0.004 * Math.sin(t * 30);
          v.x *= 1 + r * 8;
          v.z *= 1 + r * 8;
        },
        8,
        5,
      ),
      c: C.leather,
    });
    lgr.push({ g: mon_ring(-Ls * 0.56, -Ls * 0.4, 0.082, 0.088, 0.095, 0, mon_fur(0.012, 9), 8, 3), c: C.fur });
  } else {
    /* bare clawed foot with rag wrap */
    const foot = mon_clampY(
      mon_merge([
        {
          g: mon_blob(
            [
              [0, -0.055, 0, 0, 0],
              [0.12, -0.045, 0.025, 0.02, 0.03],
              [0.4, 0, 0.03, 0.024, 0.038],
              [0.7, 0.055, 0.034, 0.02, 0.024],
              [0.9, 0.09, 0.032, 0.016, 0.016],
              [1, 0.1, 0, 0, 0],
            ],
            10,
            8,
          ),
          m: mon_mul(mon_T(0, -drop + 0.02, 0), mon_Rx(PI / 2)),
        },
      ]),
      -drop,
    );
    lsk.push({ g: foot, m: MF });
    const toeK = [
        [0, -0.004, 0, 0, 0],
        [0.15, 0, 0.011, 0.01, 0.01],
        [0.55, 0.028, 0.0105, 0.009, 0.009],
        [0.8, 0.045, 0.008, 0.007, 0.007],
        [1, 0.056, 0, 0, 0],
      ],
      toe = mon_blob(toeK, 5, 4);
    for (const tx of [-0.022, 0, 0.021]) {
      const p = mon_v(tx, -drop + 0.011, 0.075),
        d = mon_v(tx * 2.2, -0.12, 1),
        mm = mon_dir(p, d, 0);
      lsk.push({ g: toe, m: mon_mul(MF, mm) });
      const tip = p.clone().addScaledVector(d.clone().normalize(), 0.054);
      lgr.push({
        g: new THREE.ConeGeometry(0.0055, 0.024, 4),
        m: mon_mul(MF, mon_dir(tip, mon_v(tx, -0.6, 1), 0.01)),
        c: C.claw,
      });
    }
    lgr.push({
      g: mon_ring(-Ls - 0.012, -Ls + 0.06, 0.031, 0.033, 0.034, 0, (v, t, dx, dz) => {
        const r = 0.0035 * Math.sin(t * 26 + Math.atan2(dx, dz) * 1.2);
        v.x += dx * r;
        v.z += dz * r;
      }),
      c: C.rag,
    });
  }
  G.lowL = mon_vcol(mon_merge(lsk), mon_up(0.2));
  G.lowR = mon_mirror(G.lowL);
  G.lowGL = mon_merge(lgr);
  G.lowGR = mon_mirror(G.lowGL);
  /* ---- arms ---- */
  const uK = orc
    ? [
        [0, -Lu - 0.03, 0, 0, 0],
        [0.1, -Lu - 0.01, 0.05, 0.055, 0.055],
        [0.3, -Lu * 0.75, 0.056, 0.072, 0.06],
        [0.55, -Lu * 0.45, 0.06, 0.078, 0.064],
        [0.78, -Lu * 0.12, 0.08, 0.08, 0.084, 0, -0.02],
        [0.9, 0.03, 0.09, 0.078, 0.086, 0, -0.045],
        [1, 0.08, 0, 0, 0, 0, -0.05],
      ]
    : [
        [0, -Lu - 0.03, 0, 0, 0],
        [0.1, -Lu - 0.01, 0.027, 0.029, 0.031],
        [0.3, -Lu * 0.75, 0.029, 0.035, 0.032],
        [0.55, -Lu * 0.45, 0.031, 0.035, 0.033],
        [0.78, -Lu * 0.12, 0.042, 0.041, 0.043, 0, -0.016],
        [0.9, 0.02, 0.047, 0.041, 0.046, 0, -0.032],
        [1, 0.055, 0, 0, 0, 0, -0.036],
      ];
  const upper = mon_blob(uK, 9, 9, (v, t, dx, dz) => {
    if (orc) {
      v.z += 0.014 * E(-q((t - 0.42) / 0.12)) * Math.max(0, dz);
      v.x += 0.008 * E(-q((t - 0.6) / 0.15)) * dx;
    }
  });
  G.upL = mon_vcol(mon_merge([{ g: upper }]), (x, y, z, nx, ny) => {
    const f = (0.84 + 0.16 * (ny * 0.5 + 0.5)) * (1 - 0.15 * mon_ss(-0.05, -0.25, nx) * mon_ss(-0.15, 0.0, y));
    return [f, f, f];
  });
  G.upR = mon_mirror(G.upL);
  const fK = orc
    ? [
        [0, -Lf - 0.035, 0, 0, 0],
        [0.1, -Lf - 0.012, 0.04, 0.034, 0.036],
        [0.35, -Lf * 0.65, 0.05, 0.045, 0.048],
        [0.68, -Lf * 0.3, 0.064, 0.058, 0.06],
        [0.88, -0.01, 0.062, 0.055, 0.06],
        [1, 0.04, 0, 0, 0],
      ]
    : [
        [0, -Lf - 0.04, 0, 0, 0],
        [0.1, -Lf - 0.018, 0.019, 0.016, 0.018],
        [0.35, -Lf * 0.65, 0.024, 0.022, 0.024],
        [0.68, -Lf * 0.3, 0.031, 0.028, 0.03],
        [0.88, -0.01, 0.03, 0.026, 0.03],
        [1, 0.03, 0, 0, 0],
      ];
  const fore = mon_blob(fK, 8, 7, (v, t, dx, dz) => {
    v.z -= (orc ? 0.012 : 0.008) * E(-q((t - 0.9) / 0.06)) * Math.max(0, -dz);
  });
  const ft = orc ? 0.0135 : 0.009,
    hr = (G.hr = orc ? 0.021 : 0.012),
    sp = orc ? 0.028 : 0.018;
  /* right: fist around the weapon handle (built in wpn frame, handle along +Z, back of hand outward = -x) */
  const MW = mon_mul(mon_T(0, HC, 0), mon_Rx(-FB)),
    fsk = [{ g: fore }],
    fgr = [],
    R0 = hr + ft * 0.55;
  fsk.push({
    g: mon_ell(ft * 1.15, ft * 2.9, sp * 2.05, 7, 5),
    m: mon_mul(MW, mon_T(-hr - ft * 0.1, hr * 0.7 + ft * 1.7, 0), mon_Rz(-0.4)),
  });
  const fing = new THREE.TorusGeometry(R0, ft * 0.62, 4, 7, 4.1);
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * sp,
      sc = i === 0 ? 0.88 : 1;
    fsk.push({ g: fing, m: mon_mul(MW, mon_T(0, 0, z), mon_Rz(2.85), mon_S(sc, sc, 1)) });
    const ka = 3.5;
    fsk.push({
      g: mon_ell(ft * 0.7, ft * 0.7, ft * 0.72, 4, 3),
      m: mon_mul(MW, mon_T(Math.cos(ka) * (R0 + ft * 0.35), Math.sin(ka) * (R0 + ft * 0.35), z)),
    });
    const ea = 2.85 + 4.1,
      tp = mon_v(Math.cos(ea) * R0, Math.sin(ea) * R0, z);
    fgr.push({
      g: new THREE.ConeGeometry(ft * 0.42, ft * 1.6, 4),
      m: mon_mul(MW, mon_dir(tp, mon_v(-Math.sin(ea), Math.cos(ea), 0), ft * 0.5)),
      c: C.claw,
    });
  }
  fsk.push({
    g: new THREE.TorusGeometry(R0, ft * 0.7, 4, 5, 2.2),
    m: mon_mul(MW, mon_T(0, 0, 2 * sp + ft * 0.3), mon_Rz(-0.3)),
  });
  fsk.push({
    g: mon_ell(ft * 0.9, ft * 1.4, ft * 1.6, 5, 4),
    m: mon_mul(MW, mon_T(hr * 0.6, hr + ft * 0.9, 1.7 * sp)),
  });
  /* left: open clawed hand, palm toward the body (-x) */
  const lsk2 = [{ g: fore }],
    lgr2 = [],
    FL = orc ? 0.085 : 0.1,
    fr = ft * 1.05;
  lsk2.push({ g: mon_ell(ft * 1.6, ft * 3.8, sp * 2.2, 7, 5), m: mon_T(0, -Lf - ft * 2.6, 0) });
  const fgK = (c) => [
    [0, -FL - 0.004, 0, 0, 0, 0, -c],
    [0.12, -FL, fr * 0.75, fr * 0.75, fr * 0.75, 0, -c * 0.95],
    [0.4, -FL * 0.6, fr * 0.92, fr * 0.92, fr * 0.92, 0, -c * 0.5],
    [0.62, -FL * 0.38, fr * 1.12, fr * 1.1, fr * 1.1, 0, -c * 0.22],
    [0.85, -FL * 0.1, fr, fr, fr, 0, -0.002],
    [1, 0.006, 0, 0, 0],
  ];
  const fgr0 = mon_blob(fgK(FL * 0.5), 5, 6),
    thb = mon_blob(fgK(FL * 0.3), 5, 5);
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * sp * 1.1,
      rx = (i - 1.5) * 0.1,
      m = mon_mul(mon_T(ft * 0.2, -Lf - ft * 5.2, z), mon_Rx(rx), mon_S(1, i === 0 ? 0.82 : i === 3 ? 0.95 : 1, 1));
    lsk2.push({ g: fgr0, m });
    lgr2.push({
      g: new THREE.ConeGeometry(fr * 0.62, fr * 2.6, 4),
      m: mon_mul(m, mon_dir(mon_v(-FL * 0.5, -FL - 0.002, 0), mon_v(-0.9, -1, 0), fr * 1.1)),
      c: C.claw,
    });
  }
  {
    const m = mon_mul(mon_T(-ft * 0.5, -Lf - ft * 3.4, 2.0 * sp), mon_Rx(-0.6), mon_Rz(0.25), mon_S(1, 0.7, 1));
    lsk2.push({ g: thb, m });
    lgr2.push({
      g: new THREE.ConeGeometry(fr * 0.62, fr * 2.4, 4),
      m: mon_mul(m, mon_dir(mon_v(-FL * 0.3, -FL, 0), mon_v(-0.6, -1, 0), fr)),
      c: C.claw,
    });
  }
  /* wrist wraps / bracers */
  const wrap = orc
    ? mon_ring(-Lf * 0.92, -Lf * 0.38, 0.056, 0.05, 0.054, 0, (v, t) => {
        const r = 1 + 0.05 * Math.sin(t * 28);
        v.x *= r;
        v.z *= r;
      })
    : mon_ring(-Lf * 0.95, -Lf * 0.68, 0.027, 0.023, 0.025, 0, (v, t, dx, dz) => {
        const r = 0.003 * Math.sin(t * 22 + Math.atan2(dx, dz));
        v.x += dx * r;
        v.z += dz * r;
      });
  fgr.push({ g: wrap, c: orc ? C.leather : C.rag });
  lgr2.push({ g: wrap, c: orc ? C.leather : C.rag });
  G.foreR = mon_vcol(mon_merge(fsk), mon_up(0.22));
  G.foreGR = mon_merge(fgr);
  G.foreL = mon_vcol(mon_merge(lsk2), mon_up(0.22));
  G.foreGL = mon_merge(lgr2);
  if (orc) {
    const bm = [];
    for (const yy of [-Lf * 0.62])
      bm.push({ g: mon_ring(yy - 0.008, yy + 0.008, 0.061, 0.056, 0.059, 0, null, 10, 3), c: C.iron });
    G.foreM = mon_merge(bm);
  }
  /* pauldron (orc: left always; boss: both, spiked) */
  const paul = (spikes) => {
    const P = [],
      shell = (sx, sy, sz) => {
        const g = new THREE.SphereGeometry(1, 10, 4, 0, PI * 2, 0, PI * 0.48);
        g.scale(sx, sy, sz);
        return mon_norm(g);
      };
    P.push({ g: shell(0.108, 0.075, 0.112), m: mon_mul(mon_T(-0.012, 0.04, 0), mon_Rz(-0.25)), c: C.iron });
    P.push({ g: shell(0.1, 0.06, 0.106), m: mon_mul(mon_T(0.006, -0.01, 0), mon_Rz(-0.5)), c: 0x4a4c50 });
    P.push({ g: shell(0.094, 0.05, 0.1), m: mon_mul(mon_T(0.02, -0.05, 0), mon_Rz(-0.7)), c: C.iron });
    for (let i = 0; i < 5; i++) {
      const an = (i / 5) * PI * 2 + 0.3;
      P.push({
        g: mon_ell(0.008, 0.008, 0.008, 4, 3),
        m: mon_mul(mon_T(-0.012, 0.04, 0), mon_Rz(-0.25), mon_T(Math.cos(an) * 0.094, 0.022, Math.sin(an) * 0.094)),
        c: 0x2e2e30,
      });
    }
    if (spikes)
      for (const [px, pz] of [
        [0.02, -0.05],
        [0.05, 0.0],
        [0.02, 0.05],
      ]) {
        const base = mon_v(px, 0.1, pz);
        P.push({
          g: new THREE.ConeGeometry(0.016, 0.09, 6),
          m: mon_dir(base, mon_v(px * 3, 1, pz * 2), 0.04),
          c: 0x3a3a3e,
        });
      }
    return mon_merge(P);
  };
  if (orc) {
    G.paulL = paul(false);
    G.paulLS = paul(true);
    G.paulRS = mon_mirror(G.paulLS);
  }
  /* ---- head ---- */
  const hd = new THREE.SphereGeometry(1, 18, 13),
    hp = hd.attributes.position,
    dv = new THREE.Vector3();
  const hao = [];
  for (let i = 0; i < hp.count; i++) {
    dv.set(hp.getX(i), hp.getY(i), hp.getZ(i)).normalize();
    mon_headPos(orc, dv, MON_P);
    hp.setXYZ(i, MON_P.x, MON_P.y, MON_P.z);
    const ao =
      Math.min(1.1, Math.max(0.5, 1 + (MON_R - 1) * 3.2)) * (dv.y < -0.6 ? 0.85 + 0.15 * mon_ss(-1, -0.6, dv.y) : 1);
    hao.push(ao);
  }
  mon_norm(hd);
  mon_vcol(hd, (x, y, z, nx, ny, nz, i) => [hao[i], hao[i] * 0.97, hao[i] * 0.95]);
  const hs = [{ g: hd }],
    hg = [],
    eyeR = orc ? 0.014 : 0.018;
  G.eyes = [];
  for (const s of [-1, 1]) {
    const d = mon_v(s * 0.35, orc ? 0.12 : 0.1, 0);
    d.z = Math.sqrt(1 - d.x * d.x - d.y * d.y);
    const p = mon_headPos(orc, d, new THREE.Vector3()),
      c = p.clone().addScaledVector(d, eyeR * 0.15);
    G.eyes.push(c);
    hs.push({
      g: (() => {
        const g = new THREE.SphereGeometry(eyeR * 1.25, 8, 3, 0, PI * 2, 0, PI * 0.5);
        return g;
      })(),
      m: mon_mul(mon_T(c.x, c.y + eyeR * 0.3, c.z - eyeR * 0.15), mon_Rx(0.15), mon_Rz(s * 0.6)),
    });
    hs.push({
      g: (() => {
        const g = new THREE.SphereGeometry(eyeR * 1.15, 8, 2, 0, PI * 2, PI * 0.7, PI * 0.3);
        return g;
      })(),
      m: mon_mul(mon_T(c.x, c.y, c.z), mon_Rx(0.25)),
    });
    hg.push({
      g: mon_ell(eyeR * 0.16, eyeR * 0.62, eyeR * 0.3, 5, 4),
      m: mon_T(c.x + s * 0.001, c.y, c.z + eyeR * 0.86),
      c: C.pupil,
    });
  }
  const nf = mon_surf(orc, 0, 0).z;
  if (orc) {
    hs.push({
      g: mon_blob(
        [
          [0, 0.03, 0, 0, 0, nf - 0.025],
          [0.15, 0.022, 0.015, 0.012, 0.012, nf - 0.006],
          [0.5, 0.0, 0.021, 0.018, 0.016, nf + 0.014],
          [0.8, -0.02, 0.029, 0.02, 0.018, nf + 0.02],
          [1, -0.03, 0, 0, 0, nf + 0.01],
        ],
        8,
        7,
        (v, t, dx, dz) => {
          v.x += 0.006 * dx * E(-q((t - 0.78) / 0.1));
        },
      ),
    });
    for (const s of [-1, 1])
      hg.push({ g: mon_ell(0.007, 0.005, 0.006, 5, 3), m: mon_T(s * 0.012, -0.024, nf + 0.022), c: C.mouth });
  } else {
    hs.push({
      g: mon_blob(
        [
          [0, 0.03, 0, 0, 0, nf - 0.028],
          [0.1, 0.024, 0.012, 0.01, 0.01, nf - 0.012],
          [0.4, 0.0, 0.0135, 0.014, 0.012, nf + 0.02],
          [0.7, -0.022, 0.016, 0.018, 0.014, nf + 0.052],
          [0.88, -0.036, 0.016, 0.014, 0.014, nf + 0.066],
          [1, -0.047, 0, 0, 0, nf + 0.058],
        ],
        8,
        9,
        (v, t, dx, dz) => {
          v.x += 0.006 * dx * E(-q((t - 0.84) / 0.08));
        },
      ),
    });
    for (const s of [-1, 1])
      hg.push({ g: mon_ell(0.005, 0.004, 0.006, 5, 3), m: mon_T(s * 0.009, -0.04, nf + 0.05), c: C.mouth });
  }
  /* mouth slit, teeth / tusks */
  const mc0 = mon_surf(orc, 0, -0.45);
  hg.push({
    g: mon_ell(orc ? 0.06 : 0.055, orc ? 0.011 : 0.01, 0.02, 8, 4),
    m: mon_T(0, mc0.y, mc0.z - 0.012),
    c: C.mouth,
  });
  if (orc) {
    for (let i = 0; i < 5; i++) {
      const dx = -0.24 + i * 0.12,
        p = mon_surf(orc, dx, -0.5);
      hg.push({
        g: new THREE.ConeGeometry(0.006, 0.014, 4),
        m: mon_dir(mon_v(p.x, p.y - 0.004, p.z - 0.002), mon_v(0, 1, 0.15), 0.007),
        c: C.tooth,
      });
    }
    const tk = mon_blob(
      [
        [0, -0.012, 0, 0, 0],
        [0.15, 0, 0.0135, 0.015, 0.0135],
        [0.5, 0.035, 0.011, 0.012, 0.011, 0.004, 0.004],
        [0.85, 0.062, 0.006, 0.006, 0.006, 0.002, 0.012],
        [1, 0.072, 0, 0, 0, 0, 0.016],
      ],
      6,
      6,
    );
    for (const s of [-1, 1]) {
      const p = mon_surf(orc, s * 0.34, -0.52);
      hg.push({
        g: tk,
        m: mon_mul(mon_T(p.x, p.y - 0.006, p.z - 0.006), mon_Rx(0.2), mon_Rz(-s * 0.15), mon_S(s, 1, 1)),
        c: C.tooth,
      });
    }
  } else {
    for (let i = 0; i < 7; i++) {
      const dx = -0.36 + i * 0.12,
        p = mon_surf(orc, dx, -0.41),
        L = i === 1 || i === 5 ? 0.024 : 0.013 + Math.random() * 0.005;
      hg.push({
        g: new THREE.ConeGeometry(0.0055, L, 4),
        m: mon_dir(mon_v(p.x, p.y, p.z - 0.003), mon_v(dx * 0.2, -1, 0.25), L / 2),
        c: C.tooth,
      });
    }
    for (let i = 0; i < 6; i++) {
      const dx = -0.3 + i * 0.12,
        p = mon_surf(orc, dx, -0.5),
        L = 0.011 + Math.random() * 0.006;
      hg.push({
        g: new THREE.ConeGeometry(0.005, L, 4),
        m: mon_dir(mon_v(p.x, p.y, p.z - 0.004), mon_v(0, 1, 0.3), L / 2),
        c: C.tooth,
      });
    }
  }
  G.head = mon_merge(hs);
  G.headGear = mon_merge(hg);
  G.eyeGeo = new THREE.SphereGeometry(eyeR, 7, 5);
  G.eyeGeo.userData.keep = 1;
  /* ears: two variants (clean / torn) */
  const L = orc ? 0.15 : 0.23,
    ew = orc ? 0.03 : 0.052;
  const earK = [
    [0, -0.01, 0, 0, 0],
    [0.08, 0, ew * 0.6, 0.012, 0.012],
    [0.3, L * 0.27, ew, 0.012, 0.012, 0.006, -0.006],
    [0.55, L * 0.54, ew * 0.88, 0.01, 0.01, 0.01, 0],
    [0.8, L * 0.8, ew * 0.48, 0.008, 0.008, 0.008, 0.008],
    [1, L, 0, 0, 0, 0, 0.014],
  ];
  const ear = (torn) =>
    mon_vcol(
      mon_merge([
        {
          g: mon_blob(earK, orc ? 7 : 8, orc ? 7 : 9, (v, t, dx, dz) => {
            if (dz > 0) v.z -= 0.017 * Math.max(0, 1 - dx * dx * 1.3) * Math.sin(PI * mon_ss(0.06, 0.85, t));
            if (torn) {
              const n = E(-q((t - 0.5) / 0.05)) * mon_ss(0.2, 0.9, dx);
              v.x -= ew * 0.55 * n;
              const n2 = E(-q((t - 0.72) / 0.035)) * mon_ss(0.2, 0.9, -dx);
              v.x += ew * 0.3 * n2;
            }
          }),
        },
      ]),
      (x, y, z, nx, ny, nz) => {
        const k =
          Math.max(0, nz) * (1 - Math.min(1, Math.abs(x) / ew)) * mon_ss(0.01, 0.05, y) * (1 - mon_ss(L * 0.7, L, y));
        return [1 - 0.12 * k, 1 - 0.38 * k, 1 - 0.36 * k];
      },
    );
  G.ears = [ear(false), ear(true)];
  G.earsR = G.ears.map(mon_mirror);
  G.hoopX = ew + 0.012;
  G.hoopY = L * 0.3;
  G.earPos = mon_surf(orc, 0.96, 0.1);
  G.earPos.z -= 0.02;
  G.earPos.x *= 0.9;
  if (orc)
    G.hair = mon_merge([
      {
        g: mon_blob(
          [
            [0, -0.03, 0, 0, 0],
            [0.2, 0, 0.03, 0.03, 0.035],
            [0.6, 0.05, 0.022, 0.022, 0.026, -0.01],
            [1, 0.09, 0, 0, 0, -0.04],
          ],
          6,
          5,
          mon_fur(0.004, 7),
        ),
        m: mon_mul(mon_T(0, 0.12, -0.07), mon_Rx(-0.6)),
        c: C.hair,
      },
      {
        g: mon_ring(-0.012, 0.012, 0.026, 0.026, 0.03, 0),
        m: mon_mul(mon_T(0, 0.14, -0.07), mon_Rx(-0.6)),
        c: C.leather,
      },
    ]);
  /* ---- boss head gear ---- */
  if (orc) {
    /* horned helm conforming to the skull */
    const hm = new THREE.SphereGeometry(1, 20, 9, 0, PI * 2, 0, PI * 0.53),
      p = hm.attributes.position,
      rot = mon_Rx(-0.34);
    for (let i = 0; i < p.count; i++) {
      dv.set(p.getX(i), p.getY(i), p.getZ(i)).normalize().applyMatrix4(rot);
      mon_headPos(orc, dv, MON_P);
      MON_P.z -= 0.03;
      MON_P.multiplyScalar(1.12);
      MON_P.z += 0.03;
      p.setXYZ(i, MON_P.x, MON_P.y, MON_P.z);
    }
    mon_norm(hm);
    const P = [{ g: hm, c: 0x4a4c52 }];
    const nz = mon_surf(orc, 0, 0.2);
    P.push({
      g: new THREE.BoxGeometry(0.02, 0.09, 0.012),
      m: mon_mul(mon_T(0, nz.y - 0.02, nz.z + 0.018), mon_Rx(-0.12)),
      c: 0x3a3c40,
    });
    for (let i = 0; i < 9; i++) {
      const an = -1.3 + i * 0.325,
        d = mon_v(Math.sin(an), 0.42, Math.cos(an)).normalize().applyMatrix4(mon_Rx(-0.0)),
        pp = mon_headPos(orc, d, new THREE.Vector3());
      pp.z -= 0.03;
      pp.multiplyScalar(1.14);
      pp.z += 0.03;
      P.push({ g: mon_ell(0.008, 0.008, 0.008, 5, 4), m: mon_T(pp.x, pp.y, pp.z), c: 0x2a2a2c });
    }
    G.helm = mon_merge(P);
    const horn = mon_blob(
        [
          [0, -0.02, 0, 0, 0],
          [0.1, 0, 0.032, 0.032, 0.032],
          [0.4, 0.1, 0.025, 0.025, 0.025, 0.0, 0.035],
          [0.7, 0.16, 0.017, 0.017, 0.017, 0.02, 0.1],
          [0.9, 0.18, 0.009, 0.009, 0.009, 0.04, 0.16],
          [1, 0.18, 0, 0, 0, 0.05, 0.19],
        ],
        8,
        13,
        (v, t, dx, dz) => {
          const r = 0.0025 * Math.sin(t * 55);
          v.x += dx * r;
          v.z += dz * r;
        },
      ),
      hl = [];
    for (const s of [-1, 1]) {
      const pp = mon_surf(orc, s * 0.72, 0.55);
      pp.multiplyScalar(1.05);
      hl.push({ g: horn, m: mon_mul(mon_T(pp.x, pp.y, pp.z), mon_Rz(-s * 0.65), mon_S(s, 1, 1)), c: 0xd2c4a2 });
    }
    G.horns = mon_merge(hl);
  } else {
    /* gold crown */
    const cg = new THREE.CylinderGeometry(1, 1, 1, 22, 1, true),
      p = cg.attributes.position,
      P = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i) + 0.5,
        z = p.getZ(i),
        an = Math.atan2(x, z),
        d = mon_v(Math.sin(an) * 0.82, 0.57, Math.cos(an) * 0.82).normalize(),
        pp = mon_headPos(orc, d, new THREE.Vector3());
      pp.z -= 0.03;
      pp.x *= 1.04 + y * 0.12;
      pp.z *= 1.04 + y * 0.12;
      pp.z += 0.03;
      pp.y += y * 0.04;
      p.setXYZ(i, pp.x, pp.y, pp.z);
    }
    mon_norm(cg);
    P.push({ g: cg, c: C.gold });
    for (let i = 0; i < 8; i++) {
      const an = (i / 8) * PI * 2,
        d = mon_v(Math.sin(an) * 0.82, 0.57, Math.cos(an) * 0.82).normalize(),
        pp = mon_headPos(orc, d, new THREE.Vector3());
      pp.z -= 0.03;
      pp.x *= 1.16;
      pp.z *= 1.16;
      pp.z += 0.03;
      pp.y += 0.04;
      P.push({
        g: new THREE.ConeGeometry(0.013, i % 2 ? 0.04 : 0.065, 4),
        m: mon_dir(pp, mon_v(pp.x * 1.5, 1, (pp.z - 0.03) * 1.5), i % 2 ? 0.02 : 0.032),
        c: C.gold,
      });
    }
    G.crown = mon_merge(P);
    const f = mon_headPos(orc, mon_v(0, 0.57, 0.82).normalize(), new THREE.Vector3());
    G.gems = mon_merge([
      { g: mon_ell(0.014, 0.016, 0.008, 8, 6), m: mon_T(0, f.y + 0.02, (f.z - 0.03) * 1.15 + 0.035), c: C.gem },
    ]);
    G.hoop = new THREE.TorusGeometry(0.018, 0.0035, 5, 14);
    G.hoop.userData.keep = 1;
  }
  /* boss chest pieces */
  if (orc) {
    const pl = new THREE.SphereGeometry(1, 14, 7, PI * 0.08, PI * 0.84, PI * 0.22, PI * 0.42),
      p = pl.attributes.position;
    for (let i = 0; i < p.count; i++) {
      dv.set(p.getX(i), p.getY(i), p.getZ(i));
      const y = 0.62 + (dv.y + 1) * 0.25,
        h = hitT(mon_v(0, y, cz), mon_v(dv.x, 0, dv.z));
      if (h) {
        const n = mon_v(dv.x, 0, dv.z).normalize();
        p.setXYZ(i, h.point.x + n.x * 0.022, y, h.point.z + n.z * 0.022);
      }
    }
    pl.computeVertexNormals();
    G.plate = mon_merge([
      { g: pl, c: 0x4e5056 },
      {
        g: mon_ell(0.03, 0.03, 0.012, 10, 6),
        m: mon_T(0, 0.86, hitT(mon_v(0, 0.86, cz), mon_v(0, 0, 1)).point.z + 0.03),
        c: C.bone,
      },
    ]);
    G.skull = mon_merge([
      {
        g: mon_blob(
          [
            [0, -0.03, 0, 0, 0],
            [0.2, -0.025, 0.022, 0.024, 0.02],
            [0.6, 0.01, 0.03, 0.03, 0.03],
            [1, 0.035, 0, 0, 0],
          ],
          10,
          8,
        ),
        m: mon_T(0, beltY - 0.005, fz + 0.045),
        c: C.bone,
      },
      { g: mon_ell(0.008, 0.008, 0.004, 6, 4), m: mon_T(-0.011, beltY + 0.004, fz + 0.07), c: C.pupil },
      { g: mon_ell(0.008, 0.008, 0.004, 6, 4), m: mon_T(0.011, beltY + 0.004, fz + 0.07), c: C.pupil },
    ]);
  } else {
    const pts = mon_loop(hitT, 0.05, (an) => 0.99 + 0.08 * (1 - Math.cos(an)) * 0.5, 0, PI * 2, 30, true);
    const P = [{ g: mon_ribbon(pts, 0.008, 0.006, true, 0.002), c: C.gold }];
    const h = hitT(mon_v(0, 0.92, 0.05), mon_v(0, 0, 1)).point;
    P.push({
      g: new THREE.CylinderGeometry(0.026, 0.026, 0.008, 14),
      m: mon_mul(mon_T(0, 0.9, h.z + 0.01), mon_Rx(PI / 2 - 0.25)),
      c: C.gold,
    });
    G.chain = mon_merge(P);
    G.amulet = mon_merge([{ g: mon_ell(0.015, 0.015, 0.007, 8, 6), m: mon_T(0, 0.9, h.z + 0.018), c: C.gem }]);
  }
  /* ---- weapons (wpn frame: fist centre, handle along +Z, edge toward -Y) ---- */
  const wm = [],
    wg = [],
    RX = mon_Rx(PI / 2);
  if (orc) {
    wg.push({
      g: mon_blob(
        [
          [0, -0.17, 0, 0, 0],
          [0.04, -0.165, hr, hr, hr],
          [0.5, 0.15, hr * 0.95, hr * 0.95, hr * 0.95],
          [0.96, 0.44, hr * 0.9, hr * 0.9, hr * 0.9],
          [1, 0.45, 0, 0, 0],
        ],
        7,
        6,
      ),
      m: RX,
      c: C.wood,
    });
    wg.push({
      g: mon_ring(
        -0.06,
        0.06,
        hr * 1.15,
        hr * 1.15,
        hr * 1.15,
        0,
        (v, t, dx, dz) => {
          const r = 1 + 0.12 * Math.abs(Math.sin(t * 20));
          v.x *= r;
          v.z *= r;
        },
        7,
        5,
      ),
      m: RX,
      c: C.leatherD,
    });
    wm.push({ g: new THREE.TorusGeometry(hr * 1.4, hr * 0.45, 4, 8), m: mon_T(0, 0, -0.165), c: C.iron });
    const bl = new THREE.BoxGeometry(1, 1, 1, 1, 3, 6),
      p = bl.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        yy = p.getY(i) + 0.5,
        u = p.getZ(i) + 0.5;
      let Y = -0.2 + yy * 0.25 + 0.035 * q(2 * u - 1) * (1 - yy);
      if (u > 0.8 && yy > 0.5) Y -= ((u - 0.8) / 0.2) * 0.07 * (yy - 0.5) * 2;
      if (yy < 0.01) Y += 0.006 * Math.sin(u * 37) + (Math.random() - 0.5) * 0.006;
      p.setXYZ(i, x * (0.005 + 0.02 * Math.pow(yy, 0.7)), Y, 0.24 + u * 0.36);
    }
    bl.computeVertexNormals();
    wm.push({ g: bl, c: 0x7a7a76 });
    for (const zz of [0.29, 0.37])
      for (const s of [-1, 1])
        wm.push({ g: mon_ell(0.006, 0.009, 0.009, 4, 3), m: mon_T(s * 0.0125, 0.01, zz), c: 0x3a3a3c });
    G.wpnM = mon_merge(wm);
    G.wpnG = mon_merge(wg);
    const sp2 = [];
    for (const zz of [0.32, 0.42, 0.52])
      sp2.push({
        g: new THREE.ConeGeometry(0.012, 0.07, 5),
        m: mon_dir(mon_v(0, 0.045, zz), mon_v(0, 1, 0.4), 0.03),
        c: 0x3a3a3e,
      });
    G.wpnSpikes = mon_merge(sp2);
  } else {
    wg.push({
      g: mon_blob(
        [
          [0, -0.065, 0, 0, 0],
          [0.06, -0.06, hr, hr, hr],
          [0.94, 0.06, hr * 1.05, hr * 1.05, hr * 1.05],
          [1, 0.065, 0, 0, 0],
        ],
        6,
        8,
        (v, t, dx, dz) => {
          const r = 1 + 0.12 * Math.abs(Math.sin(t * 26));
          v.x *= r;
          v.z *= r;
        },
      ),
      m: RX,
      c: C.leatherD,
    });
    wm.push({ g: mon_ell(0.015, 0.015, 0.015, 8, 6), m: mon_T(0, 0, -0.07), c: 0x5a5048 });
    wm.push({ g: new THREE.BoxGeometry(0.012, 0.06, 0.012), m: mon_T(0, -0.006, 0.068), c: 0x5a5048 });
    const blade = (s) =>
      mon_blob(
        [
          [0, 0.062, 0, 0, 0],
          [0.06, 0.068, 0.005, 0.013 * s, 0.008, 0],
          [0.4, 0.16 * s, 0.0055, 0.021 * s, 0.009, 0],
          [0.75, 0.24 * s, 0.0042, 0.018 * s, 0.008, -0.008 * s],
          [0.92, 0.28 * s, 0.0028, 0.01, 0.006, -0.016 * s],
          [1, 0.3 * s, 0, 0, 0, -0.024 * s],
        ],
        6,
        12,
        (v, t, dx, dz) => {
          if (dz > 0) {
            v.x *= 1 - 0.78 * dz;
            v.z += 0.003 * Math.sin(t * 61) * dz;
          }
        },
      );
    wm.push({ g: blade(1), m: RX, c: C.steel });
    G.wpnM = mon_merge(wm);
    G.wpnG = mon_merge(wg);
    const bb = [{ g: blade(1.45), m: RX, c: 0x8a8680 }];
    for (let i = 0; i < 6; i++) {
      const zz = 0.11 + i * 0.045;
      bb.push({
        g: new THREE.ConeGeometry(0.006, 0.02, 4),
        m: mon_dir(mon_v(0, 0.006, zz), mon_v(0, 1, -0.5), 0.008),
        c: 0x8a8680,
      });
    }
    bb.push(
      { g: mon_ell(0.015, 0.015, 0.015, 8, 6), m: mon_T(0, 0, -0.07), c: C.gold },
      { g: new THREE.BoxGeometry(0.014, 0.08, 0.016), m: mon_T(0, -0.006, 0.068), c: C.gold },
    );
    G.wpnBoss = mon_merge(bb);
  }
  return G;
}

function makeMonster(kind, boss) {
  const orc = kind === 'orc',
    W = orc ? 1.35 : 1,
    G = mon_geo(kind),
    R = Math.random;
  const col = new THREE.Color(boss ? (orc ? 0x7a6a4a : 0x3f6a2a) : orc ? 0x5e7046 : 0x7aa040),
    hsl = {};
  col.getHSL(hsl);
  col.setHSL(hsl.h + (R() - 0.5) * 0.025, Math.min(1, hsl.s * (0.88 + R() * 0.2)), hsl.l * (0.9 + R() * 0.18));
  const skin = new THREE.MeshStandardMaterial({ color: col, roughness: 0.74, vertexColors: true, map: MON_TEX.skin });
  const gear = MON_MAT.gear,
    metal = MON_MAT.metal,
    eyeM = mon_eyeMat(boss ? 0xff3020 : orc ? 0xff7a2a : 0xffd23a);
  const mk = (geo, mat, par, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      if (x != null) m.position.set(x, y, z);
      par.add(m);
      return m;
    },
    grp = (par, x, y, z) => {
      const o = new THREE.Group();
      o.position.set(x || 0, y || 0, z || 0);
      par.add(o);
      return o;
    };
  const g = new THREE.Group(),
    b = grp(g);
  const hip = grp(b, 0, 0.5, 0);
  const leg = (s) => {
    const p = grp(hip, 0.12 * W * s, 0, 0),
      tp = grp(p);
    tp.rotation.x = -G.a;
    mk(s > 0 ? G.thighL : G.thighR, skin, tp);
    const knee = grp(tp, 0, -G.Lt, 0),
      sp = grp(knee);
    sp.rotation.x = 2 * G.a;
    mk(s > 0 ? G.lowL : G.lowR, skin, sp);
    mk(s > 0 ? G.lowGL : G.lowGR, gear, sp);
    return [p, knee];
  };
  const [legL, kneeL] = leg(1),
    [legR, kneeR] = leg(-1);
  mk(G.torsoSkin, skin, b);
  mk(G.torsoGear, gear, b);
  mk(G.torsoMetal, metal, b);
  if (boss) {
    mk(G.cape, MON_MAT.cape, b);
    mk(G.fur, gear, b);
    if (orc) {
      mk(G.plate, metal, b);
      mk(G.skull, gear, b);
    } else {
      mk(G.chain, MON_MAT.gold, b);
      mk(G.amulet, MON_MAT.gold, b);
    }
  } else if (orc ? R() < 0.4 : false) mk(G.fur, gear, b);
  if (!orc && !boss && R() < 0.55) mk(G.neck, gear, b);
  const arm = (s) => {
    const p = grp(b, 0.28 * W * s, 1.02, 0),
      ap = grp(p, 0, 0, G.az);
    ap.rotation.z = s * G.splay;
    mk(s > 0 ? G.upL : G.upR, skin, ap);
    if (orc && (boss || s > 0)) mk(boss ? (s > 0 ? G.paulLS : G.paulRS) : G.paulL, metal, ap);
    const el = grp(ap, 0, -G.Lu, 0),
      fp = grp(el);
    fp.rotation.x = G.fb;
    mk(s > 0 ? G.foreL : G.foreR, skin, fp);
    mk(s > 0 ? G.foreGL : G.foreGR, gear, fp);
    if (orc) mk(G.foreM, metal, fp);
    return [p, el, fp];
  };
  const [armL, elbowL] = arm(1),
    [armR, elbowR, foreR] = arm(-1);
  const head = grp(b, 0, 1.2, 0.07);
  mk(G.head, skin, head);
  mk(G.headGear, gear, head);
  for (const e of G.eyes) mk(G.eyeGeo, eyeM, head, e.x, e.y, e.z);
  const ev = R() < 0.3 ? 1 : 0,
    droop = (R() - 0.5) * 0.35,
    es = 0.9 + R() * 0.2;
  [1, -1].forEach((s, i) => {
    const e = mk((s > 0 ? G.ears : G.earsR)[i === 0 ? ev : 0], skin, head, s * G.earPos.x, G.earPos.y, G.earPos.z);
    if (orc) e.rotation.set(-0.15, s * (1.05 + droop * 0.5), -s * (1.3 + droop * 0.4));
    else e.rotation.set(-0.05, s * (0.38 + droop * 0.4), -s * (1.22 + droop + (R() - 0.5) * 0.12));
    e.scale.setScalar(es);
    if (boss && !orc) {
      const h = mk(G.hoop, MON_MAT.gold, e, G.hoopX, G.hoopY, 0);
      h.rotation.x = PI / 2;
    }
  });
  if (boss) {
    if (orc) {
      mk(G.helm, metal, head);
      mk(G.horns, gear, head);
    } else {
      mk(G.crown, MON_MAT.gold, head);
      mk(G.gems, MON_MAT.gold, head);
    }
  } else if (orc && R() < 0.6) mk(G.hair, gear, head);
  const wpn = grp(foreR, 0, G.hc, 0);
  wpn.rotation.x = -G.fb;
  if (orc) {
    mk(G.wpnM, metal, wpn);
    mk(G.wpnG, gear, wpn);
    if (boss) {
      mk(G.wpnSpikes, metal, wpn);
    }
  } else {
    mk(boss ? G.wpnBoss : G.wpnM, boss ? metal : metal, wpn);
    mk(G.wpnG, gear, wpn);
  }
  rigidSkin(g); // one skinned draw call per material instead of one per part (36-perf.js)
  return { g, b, hip, legL, legR, armL, armR, head, wpn, skin, kneeL, kneeR, elbowL, elbowR };
}
