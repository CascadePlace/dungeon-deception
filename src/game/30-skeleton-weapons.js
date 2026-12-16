/* ---------- skelweap: realistic skeleton corpses + player weapons (three r128, no addons) ----------
   Drop-in replacement for the game's makeWeapon(id) / makeSkeleton(). Relies only on THREE, PI and WEAP.
   All geometry/textures/materials are built once and cached; cached geometries carry userData.keep=1
   so clearWorld() never disposes them. */
const SKW_TX = {},
  SKW_W = {};
let SKW_SK = null,
  SKW_ENV = null,
  SKW_N = 0;
function skw_h(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function skw_n3(x, y, z) {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z),
    fx = x - X,
    fy = y - Y,
    fz = z - Z,
    u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy),
    w = fz * fz * (3 - 2 * fz),
    h = skw_h,
    L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(h(X, Y, Z), h(X + 1, Y, Z), u), L(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v),
    L(L(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), L(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v),
    w,
  );
}
const skw_ss = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const skw_lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();
const skw_V = (x, y, z) => new THREE.Vector3(x, y, z);
function skw_interp(tab) {
  return (v) => {
    if (v <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++)
      if (v <= tab[i][0]) {
        const a = tab[i - 1],
          b = tab[i],
          t = (v - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * t;
      }
    return tab[tab.length - 1][1];
  };
}

/* ---- procedural textures (cached, <=128/256 px) ---- */
function skw_tex(key, w, h, draw, srgb) {
  if (SKW_TX[key]) return SKW_TX[key];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return (SKW_TX[key] = t);
}
function skw_pix(ctx, w, h, f) {
  const im = ctx.createImageData(w, h),
    d = im.data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = f(x, y),
        i = (y * w + x) * 4;
      d[i] = v[0];
      d[i + 1] = v[1];
      d[i + 2] = v[2];
      d[i + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
}
const skw_cl = (v) => Math.max(0, Math.min(255, v * 255));
function skw_woodT() {
  return skw_tex(
    'wood',
    64,
    256,
    (c, w, h) => {
      const col = [];
      for (let x = 0; x < w; x++) col.push(skw_h(x, 1.3, 2.1));
      skw_pix(c, w, h, (x, y) => {
        const a = (x / w) * PI * 2,
          b = (y / h) * PI * 2;
        let v =
          0.86 +
          0.06 * Math.sin(a * 5 + 1.6 * Math.sin(b * 2 + Math.cos(a * 2))) +
          0.05 * Math.sin(a * 13 + 0.9 * Math.sin(b * 3 + a)) +
          0.12 * (col[x] - 0.5) +
          0.04 * (skw_h(x, y, 3) - 0.5);
        if (skw_h(x, Math.floor(y / 7), 7) > 0.95) v -= 0.16;
        return [skw_cl(v), skw_cl(v * 0.95), skw_cl(v * 0.88)];
      });
    },
    true,
  );
}
function skw_leatherT() {
  return skw_tex('leather', 64, 64, (c, w, h) =>
    skw_pix(c, w, h, (x, y) => {
      const t = ((x + y) % 32) / 32,
        e = Math.min(t, 1 - t) * 2,
        v = (0.28 + 0.72 * Math.pow(e, 0.35)) * (0.86 + 0.14 * skw_h(x, y, 5));
      return [skw_cl(v), skw_cl(v), skw_cl(v)];
    }),
  );
}
function skw_wearT() {
  return skw_tex('wear', 128, 128, (c, w, h) => {
    skw_pix(c, w, h, (x, y) => {
      const n = skw_n3(x * 0.08, y * 0.08, 1) * 0.6 + skw_n3(x * 0.3, y * 0.3, 2) * 0.4,
        v = 0.8 + 0.2 * n;
      return [skw_cl(v), skw_cl(v), skw_cl(v)];
    });
    for (let i = 0; i < 160; i++) {
      const x = skw_h(i, 1, 1) * w,
        y = skw_h(i, 2, 1) * h,
        l = 4 + skw_h(i, 3, 1) * 24,
        a = (skw_h(i, 4, 1) - 0.5) * 0.5 + PI / 2;
      c.strokeStyle = skw_h(i, 5, 1) > 0.4 ? 'rgba(255,255,255,.35)' : 'rgba(40,40,40,.28)';
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    }
  });
}
function skw_rustT() {
  return skw_tex(
    'rust',
    128,
    128,
    (c, w, h) =>
      skw_pix(c, w, h, (x, y) => {
        const n = skw_n3(x * 0.06, y * 0.06, 5) * 0.55 + skw_n3(x * 0.22, y * 0.22, 6) * 0.3 + skw_h(x, y, 7) * 0.15,
          r = skw_ss(0.5, 0.68, n);
        return [skw_cl(1 - 0.2 * r), skw_cl(1 - 0.5 * r), skw_cl(1 - 0.78 * r)];
      }),
    true,
  );
}
function skw_grimeT() {
  return skw_tex('grime', 128, 128, (c, w, h) =>
    skw_pix(c, w, h, (x, y) => {
      const n = skw_n3(x * 0.1, y * 0.1, 3) * 0.6 + skw_n3(x * 0.4, y * 0.4, 4) * 0.4,
        v = 0.76 + 0.3 * n;
      return [skw_cl(v), skw_cl(v * 0.96), skw_cl(v * 0.9)];
    }),
  );
}
function skw_runeT() {
  return skw_tex('rune', 32, 256, (c, w, h) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#fff';
    c.lineWidth = 1.5;
    c.lineCap = 'round';
    c.shadowColor = '#fff';
    c.shadowBlur = 3;
    for (let k = 0; k < 9; k++) {
      const y0 = 60 + k * 20,
        s = (i) => skw_h(k, i, 11);
      c.beginPath();
      c.moveTo(16, y0);
      c.lineTo(16, y0 + 14);
      const m = 1 + Math.floor(s(0) * 3);
      for (let i = 0; i < m; i++) {
        const yy = y0 + 2 + s(i + 1) * 10,
          d = s(i + 5) > 0.5 ? 1 : -1;
        c.moveTo(16, yy);
        c.lineTo(16 + d * 5, yy + (s(i + 9) > 0.5 ? 4 : -4));
      }
      if (s(20) > 0.6) {
        c.moveTo(12, y0 + 7);
        c.lineTo(20, y0 + 7);
      }
      c.stroke();
    }
  });
}
function skw_env() {
  if (SKW_ENV) return SKW_ENV;
  const F = [];
  for (let f = 0; f < 6; f++) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    if (f === 2) {
      x.fillStyle = '#120d09';
      x.fillRect(0, 0, 64, 64);
    } else if (f === 3) {
      x.fillStyle = '#30251b';
      x.fillRect(0, 0, 64, 64);
    } else {
      const g = x.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, '#100b08');
      g.addColorStop(0.42, '#3a281a');
      g.addColorStop(0.52, '#6e4c30');
      g.addColorStop(0.6, '#3a2a20');
      g.addColorStop(1, '#241b14');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      const sx = [18, 44, 30, 52][f > 3 ? f - 2 : f],
        r = x.createRadialGradient(sx, 27, 0, sx, 27, 13);
      r.addColorStop(0, 'rgba(255,214,160,.95)');
      r.addColorStop(1, 'rgba(255,150,70,0)');
      x.fillStyle = r;
      x.fillRect(0, 0, 64, 64);
    }
    F.push(c);
  }
  const t = new THREE.CubeTexture(F);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return (SKW_ENV = t);
}

/* ---- geometry helpers ---- */
function skw_merge(list) {
  let nv = 0,
    ni = 0;
  const col = list.some((g) => g.attributes.color);
  for (const g of list) {
    nv += g.attributes.position.count;
    ni += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(nv * 3),
    nor = new Float32Array(nv * 3),
    uv = new Float32Array(nv * 2),
    cl = col ? new Float32Array(nv * 3) : null,
    idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  let vo = 0,
    io = 0;
  for (const g of list) {
    const n = g.attributes.position.count,
      A = g.attributes;
    pos.set(A.position.array, vo * 3);
    if (A.normal) nor.set(A.normal.array, vo * 3);
    if (A.uv) uv.set(A.uv.array, vo * 2);
    if (cl) {
      if (A.color) cl.set(A.color.array, vo * 3);
      else cl.fill(1, vo * 3, (vo + n) * 3);
    }
    if (g.index) {
      const a = g.index.array;
      for (let i = 0; i < a.length; i++) idx[io++] = a[i] + vo;
    } else for (let i = 0; i < n; i++) idx[io++] = i + vo;
    vo += n;
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  r.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  r.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (cl) r.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  r.setIndex(new THREE.BufferAttribute(idx, 1));
  r.computeBoundingSphere();
  r.computeBoundingBox();
  r.userData.keep = 1;
  return r;
}
/* smooth normals across shared positions when faces differ by < deg (keeps hard edges) */
function skw_smooth(g, deg) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position.array,
    n = p.length / 3,
    fn = new Float32Array(n * 3),
    un = new Float32Array(n * 3),
    cs = Math.cos((deg * PI) / 180),
    map = new Map();
  for (let f = 0; f < n; f += 3) {
    const i = f * 3,
      ax = p[i],
      ay = p[i + 1],
      az = p[i + 2],
      bx = p[i + 3] - ax,
      by = p[i + 4] - ay,
      bz = p[i + 5] - az,
      cx = p[i + 6] - ax,
      cy = p[i + 7] - ay,
      cz = p[i + 8] - az,
      nx = by * cz - bz * cy,
      ny = bz * cx - bx * cz,
      nz = bx * cy - by * cx,
      l = Math.hypot(nx, ny, nz) || 1e30;
    for (let k = 0; k < 3; k++) {
      const j = (f + k) * 3;
      fn[j] = nx;
      fn[j + 1] = ny;
      fn[j + 2] = nz;
      un[j] = nx / l;
      un[j + 1] = ny / l;
      un[j + 2] = nz / l;
    }
  }
  for (let v = 0; v < n; v++) {
    const k = Math.round(p[v * 3] * 2e4) + ',' + Math.round(p[v * 3 + 1] * 2e4) + ',' + Math.round(p[v * 3 + 2] * 2e4);
    let a = map.get(k);
    if (!a) map.set(k, (a = []));
    a.push(v);
  }
  const out = new Float32Array(n * 3);
  for (const a of map.values())
    for (const v of a) {
      let x = 0,
        y = 0,
        z = 0;
      for (const u of a)
        if (un[v * 3] * un[u * 3] + un[v * 3 + 1] * un[u * 3 + 1] + un[v * 3 + 2] * un[u * 3 + 2] >= cs) {
          x += fn[u * 3];
          y += fn[u * 3 + 1];
          z += fn[u * 3 + 2];
        }
      const l = Math.hypot(x, y, z);
      if (l > 0) {
        out[v * 3] = x / l;
        out[v * 3 + 1] = y / l;
        out[v * 3 + 2] = z / l;
      } else out[v * 3 + 1] = 1;
    }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}
/* sweep an (elliptical) cross-section along a polyline; rad[i] = r or [rAlongUp,rOther] */
function skw_sweep(pts, rad, seg, o) {
  o = o || {};
  if (o.closed) {
    pts = pts.concat([pts[0]]);
    rad = rad.concat([rad[0]]);
  }
  const n = pts.length,
    R = seg + 1,
    P = [],
    UV = [],
    I = [],
    C = o.col ? [] : null,
    T = [];
  for (let i = 0; i < n; i++) {
    let a, b;
    if (o.closed) {
      a = pts[i === 0 ? n - 2 : i - 1];
      b = pts[i === n - 1 ? 1 : i + 1];
    } else {
      a = pts[Math.max(0, i - 1)];
      b = pts[Math.min(n - 1, i + 1)];
    }
    T.push(b.clone().sub(a).normalize());
  }
  const N = (o.up || skw_V(0, 1, 0)).clone(),
    B = new THREE.Vector3();
  let len = 0;
  for (let i = 0; i < n; i++) {
    const t = T[i];
    N.addScaledVector(t, -N.dot(t));
    if (N.lengthSq() < 1e-10) {
      N.set(t.y, -t.x, 0);
      if (N.lengthSq() < 1e-10) N.set(0, t.z, -t.y);
    }
    N.normalize();
    B.crossVectors(t, N);
    if (i) len += pts[i].distanceTo(pts[i - 1]);
    const r = rad[i],
      rx = r.length ? r[0] : r,
      ry = r.length ? r[1] : r,
      tt = i / (n - 1),
      k = C ? o.col(tt) : null;
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * PI * 2,
        c = Math.cos(a) * rx,
        s = Math.sin(a) * ry;
      P.push(pts[i].x + N.x * c + B.x * s, pts[i].y + N.y * c + B.y * s, pts[i].z + N.z * c + B.z * s);
      UV.push(j / seg, len * (o.v || 6));
      if (C) C.push(k.r, k.g, k.b);
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * R + j,
        b = a + R,
        c = b + 1,
        d = a + 1;
      I.push(a, d, b, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  if (C) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const nm = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const a = i * R,
      b = a + seg,
      x = nm.getX(a) + nm.getX(b),
      y = nm.getY(a) + nm.getY(b),
      z = nm.getZ(a) + nm.getZ(b),
      l = Math.hypot(x, y, z) || 1;
    nm.setXYZ(a, x / l, y / l, z / l);
    nm.setXYZ(b, x / l, y / l, z / l);
  }
  if (o.closed) {
    for (let j = 0; j <= seg; j++) {
      const a = j,
        b = (n - 1) * R + j,
        x = nm.getX(a) + nm.getX(b),
        y = nm.getY(a) + nm.getY(b),
        z = nm.getZ(a) + nm.getZ(b),
        l = Math.hypot(x, y, z) || 1;
      nm.setXYZ(a, x / l, y / l, z / l);
      nm.setXYZ(b, x / l, y / l, z / l);
    }
  }
  return g;
}
function skw_lathe(prof, seg, vs) {
  const g = new THREE.LatheGeometry(
      prof.map((p) => new THREE.Vector2(p[0], p[1])),
      seg,
    ),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) * (vs || 1));
  return g;
}
function skw_xf(g, x, y, z, rx, ry, rz, sx, sy, sz) {
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      skw_V(x || 0, y || 0, z || 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
      skw_V(sx || 1, sy || sx || 1, sz || sx || 1),
    ),
  );
  return g;
}
/* extruded 2D shape -> remapped by fn(x,y,z)->Vector3 ; flip reverses winding (mirrored mappings) */
function skw_shape(out, holes, depth, bv) {
  const sh = new THREE.Shape(out.map((p) => new THREE.Vector2(p[0], p[1])));
  (holes || []).forEach((h) => sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1])))));
  return new THREE.ExtrudeGeometry(sh, {
    depth,
    bevelEnabled: bv > 0,
    bevelThickness: bv,
    bevelSize: bv,
    bevelOffset: -bv,
    bevelSegments: 1,
    curveSegments: 2,
    steps: 1,
  });
}
function skw_map(g, fn, flip, deg) {
  const p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const q = fn(p.getX(i), p.getY(i), p.getZ(i));
    if (q.uv) uv.setXY(i, q.uv[0], q.uv[1]);
    p.setXYZ(i, q.x, q.y, q.z);
  }
  if (flip) {
    const A = [p.array, uv.array],
      S = [3, 2];
    for (let t = 0; t < p.count; t += 3)
      for (let k = 0; k < 2; k++) {
        const a = A[k],
          s = S[k];
        for (let c = 0; c < s; c++) {
          const i1 = (t + 1) * s + c,
            i2 = (t + 2) * s + c,
            tmp = a[i1];
          a[i1] = a[i2];
          a[i2] = tmp;
        }
      }
  }
  return skw_smooth(g, deg || 40);
}
/* blade from cross-section rows [y,[[x,z],...]] (strips: smooth along length, crisp across) */
function skw_blade(rows, wmax, y0, y1, o) {
  o = o || {};
  const P = [],
    UV = [],
    I = [],
    n = rows.length,
    m = rows[0][1].length,
    cz = o.cz || (() => 0),
    uvf = o.fit ? (x, y) => [0.5 + x / (2 * wmax), (y - y0) / (y1 - y0)] : (x, y) => [x * 4, y * 4];
  for (let k = 0; k < m; k++) {
    const k2 = (k + 1) % m,
      base = P.length / 3;
    for (let i = 0; i < n; i++) {
      const y = rows[i][0],
        s = rows[i][1];
      for (const q of [s[k], s[k2]]) {
        P.push(q[0], y, q[1] + cz(y));
        UV.push(...uvf(q[0], y));
      }
    }
    for (let i = 0; i < n - 1; i++) {
      const A = base + i * 2,
        B = A + 1,
        C = A + 2,
        D = A + 3;
      I.push(A, C, B, B, C, D);
    }
  }
  const s0 = rows[0][1],
    y = rows[0][0],
    c0 = P.length / 3;
  P.push(0, y, cz(y));
  UV.push(...uvf(0, y));
  for (const q of s0) {
    P.push(q[0], y, q[1] + cz(y));
    UV.push(...uvf(q[0], y));
  }
  for (let k = 0; k < m; k++) I.push(c0, c0 + 1 + k, c0 + 1 + ((k + 1) % m));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
function skw_secSword(w, t, b, fw, fd) {
  const ib = Math.max(0, w - b),
    f = Math.min(fw, ib * 0.9);
  return [
    [w, 0],
    [ib, t],
    [f, t],
    [f * 0.4, t - fd],
    [-f * 0.4, t - fd],
    [-f, t],
    [-ib, t],
    [-w, 0],
    [-ib, -t],
    [-f, -t],
    [-f * 0.4, -t + fd],
    [f * 0.4, -t + fd],
    [f, -t],
    [ib, -t],
  ];
}
function skw_secSpear(w, t) {
  return [
    [w, 0],
    [w * 0.55, t * 0.32],
    [w * 0.2, t * 0.6],
    [w * 0.07, t],
    [-w * 0.07, t],
    [-w * 0.2, t * 0.6],
    [-w * 0.55, t * 0.32],
    [-w, 0],
    [-w * 0.55, -t * 0.32],
    [-w * 0.2, -t * 0.6],
    [-w * 0.07, -t],
    [w * 0.07, -t],
    [w * 0.2, -t * 0.6],
    [w * 0.55, -t * 0.32],
  ];
}
/* flat blade plate in the Y/Z plane (edge toward +Z), thickness along X tapered by taper(u,v) */
function skw_plate(out, holes, D, taper, bv) {
  const g = skw_shape(out, holes, D, bv || 0.003);
  return skw_map(
    g,
    (u, v, w) => {
      const q = skw_V(-(w - D / 2) * taper(u, v), v, u);
      q.uv = [u * 3, v * 3];
      return q;
    },
    false,
    36,
  );
}

/* =================== SKELETON =================== */
function skw_skel() {
  if (SKW_SK) return SKW_SK;
  const V = skw_V,
    X = V(1, 0, 0),
    body = [],
    skull = [],
    jaw = [];
  let rs = 11;
  const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const IV = skw_lin(0xe4d8b8),
    AG = skw_lin(0xbfa77e),
    BR = skw_lin(0x8a6c4a),
    CART = skw_lin(0x5e4530),
    TOOTH = skw_lin(0xd6c48a),
    DK = skw_lin(0x160e08);
  const tone = () => {
    const a = rnd();
    return a < 0.55 ? IV.clone().lerp(AG, a / 0.55) : AG.clone().lerp(BR, ((a - 0.55) / 0.45) * 0.75);
  };
  const endc = (c, ed) => (t) => {
    const e = 1 - Math.min(1, Math.min(t, 1 - t) / 0.18);
    return c.clone().multiplyScalar(1 - (ed == null ? 0.3 : ed) * e * e);
  };
  const paint = (g, c) => {
    const n = g.attributes.position.count,
      a = new Float32Array(n * 3),
      p = g.attributes.position;
    for (let i = 0; i < n; i++) {
      const k = typeof c === 'function' ? c(p.getX(i), p.getY(i), p.getZ(i)) : c;
      a[i * 3] = k.r;
      a[i * 3 + 1] = k.g;
      a[i * 3 + 2] = k.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  };
  const sweep = (pts, rad, seg, o) => {
    o = o || {};
    const c = o.c || tone();
    return skw_sweep(pts, rad, seg, { up: o.up, closed: o.closed, col: o.col || endc(c, o.ed) });
  };
  const bone = (A, B, prof, s, seg, o) => {
    const pts = [],
      rad = [];
    for (const r of prof) {
      pts.push(A.clone().lerp(B, r[0]));
      rad.push(r.length > 2 ? [r[1] * s, r[2] * s] : r[1] * s);
    }
    return sweep(pts, rad, seg, o);
  };
  const qDir = (d) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
  const prim = (g, p, q, s, c, list) => {
    g.applyMatrix4(new THREE.Matrix4().compose(p, q || new THREE.Quaternion(), s || V(1, 1, 1)));
    paint(g, c);
    (list || body).push(g);
    return g;
  };
  const LONG = [
      [0, 0.3],
      [0.04, 0.95],
      [0.17, 0.55],
      [0.5, 0.45],
      [0.83, 0.55],
      [0.96, 0.95],
      [1, 0.3],
    ],
    THIN = [
      [0, 0.3],
      [0.07, 1],
      [0.5, 0.55],
      [0.93, 1],
      [1, 0.3],
    ],
    FEM = [
      [0, 0.35, 0.35],
      [0.05, 0.9, 0.8],
      [0.17, 0.55, 0.55],
      [0.5, 0.46, 0.46],
      [0.82, 0.55, 0.55],
      [0.94, 1.2, 0.95],
      [1, 0.35, 0.3],
    ],
    TIB = [
      [0, 0.35, 0.3],
      [0.04, 1, 0.8],
      [0.25, 0.5, 0.5],
      [0.7, 0.42, 0.42],
      [0.95, 0.58, 0.5],
      [1, 0.3, 0.3],
    ];

  /* --- spine (sacrum -> atlas), leaning back against the wall --- */
  const spine = new THREE.CatmullRomCurve3([
    V(0, 0.15, -0.18),
    V(0, 0.22, -0.225),
    V(0, 0.3, -0.27),
    V(0, 0.38, -0.3),
    V(0, 0.46, -0.325),
    V(0, 0.53, -0.335),
    V(0, 0.585, -0.33),
    V(0.005, 0.63, -0.315),
    V(0.012, 0.67, -0.29),
    V(0.02, 0.7, -0.26),
  ]);
  const SL = spine.getLength(),
    at = (s) => spine.getPointAt(Math.min(1, s / SL)),
    tg = (s) => spine.getTangentAt(Math.min(1, s / SL)),
    fw = (T) => new THREE.Vector3().crossVectors(X, T).normalize();
  const vert = (s, r, h, proc) => {
    const P = at(s),
      T = tg(s),
      q = qDir(T),
      c = tone(),
      F = fw(T),
      back = F.clone().negate().addScaledVector(T, -0.5).normalize();
    prim(new THREE.CylinderGeometry(r, r * 1.06, h, 5, 1), P, q, null, c);
    prim(
      new THREE.ConeGeometry(r * 0.4, proc, 3),
      P.clone().addScaledVector(back, r * 0.75 + proc / 2),
      qDir(back),
      V(1, 1, 0.6),
      c.clone().multiplyScalar(0.93),
    );
  };
  [0.02, 0.058, 0.096, 0.134, 0.172].forEach((s) => vert(s, 0.019, 0.022, 0.03));
  [0.25, 0.34, 0.43].forEach((s) => vert(s, 0.0145, 0.018, 0.032));
  [0.535, 0.562, 0.59].forEach((s) => vert(s, 0.011, 0.014, 0.017));

  /* --- ribcage (curved flat ribs, cartilage to the sternum) --- */
  const DD = [0.1, 0.12, 0.135, 0.145, 0.15, 0.152],
    WW = [0.066, 0.088, 0.103, 0.112, 0.116, 0.115],
    ends = [],
    RS = 0.036,
    U0 = tg(0.494),
    F0 = fw(U0),
    ST0 = at(0.494).addScaledVector(F0, 0.1).addScaledVector(U0, -0.045);
  const stern = (k) =>
    ST0.clone()
      .addScaledVector(U0, -0.135 * Math.min(1, k))
      .addScaledVector(F0, 0.035 * Math.min(1, k));
  for (let i = 0; i < 6; i++) {
    const s = 0.494 - RS * i,
      Vp = at(s),
      U = tg(s),
      F = fw(U),
      d = DD[i],
      w = WW[i],
      E = stern(i / 4.2),
      dl = -0.05 - 0.012 * i;
    ends.push(E);
    const fr = (l, f, u) => Vp.clone().addScaledVector(X, l).addScaledVector(F, f).addScaledVector(U, u);
    for (const sd of [1, -1]) {
      const c = tone();
      body.push(
        skw_sweep(
          [
            fr(sd * 0.012, -0.01, 0),
            fr(sd * w * 0.7, -0.036, -0.012),
            fr(sd * w, d * 0.2, -0.03 + dl * 0.3),
            fr(sd * w * 0.92, d * 0.6, dl * 0.8),
            fr(sd * w * 0.6, d * 0.9, dl),
            E.clone().addScaledVector(X, sd * 0.014),
          ],
          [
            [0.005, 0.005],
            [0.0075, 0.0035],
            [0.0085, 0.0035],
            [0.008, 0.0035],
            [0.0065, 0.004],
            [0.006, 0.004],
          ],
          4,
          {
            up: U,
            col: (t) =>
              c
                .clone()
                .lerp(CART, skw_ss(0.7, 0.86, t))
                .multiplyScalar(t < 0.1 ? 0.8 : 1),
          },
        ),
      );
    }
  }
  body.push(
    sweep(
      [stern(-0.2), stern(0), stern(0.5), stern(1), stern(1.25)],
      [
        [0.02, 0.006],
        [0.018, 0.006],
        [0.015, 0.005],
        [0.012, 0.005],
        [0.004, 0.003],
      ],
      4,
      { up: X, ed: 0.1 },
    ),
  );
  /* --- shoulders: clavicles --- */
  const T1 = at(0.5),
    U1 = tg(0.5),
    F1 = fw(U1),
    SH = (sd) =>
      T1.clone()
        .addScaledVector(X, sd * 0.17)
        .addScaledVector(U1, -0.03)
        .addScaledVector(F1, 0.02),
    M0 = stern(-0.17);
  for (const sd of [1, -1]) {
    const S = SH(sd);
    body.push(
      sweep(
        [
          M0.clone().addScaledVector(X, sd * 0.014),
          M0.clone()
            .addScaledVector(X, sd * 0.06)
            .addScaledVector(F1, 0.008)
            .addScaledVector(U1, 0.008),
          M0.clone()
            .addScaledVector(X, sd * 0.12)
            .addScaledVector(F1, -0.03)
            .addScaledVector(U1, 0.012),
          S.clone().addScaledVector(U1, 0.022).addScaledVector(F1, -0.02),
        ],
        [0.0055, 0.0062, 0.0058, 0.007],
        4,
        { ed: 0.15 },
      ),
    );
  }
  /* --- arms + hands --- */
  const arm = (sd, E, W) => {
    const S = SH(sd);
    body.push(bone(S, E, LONG, 0.021, 4, { up: X }));
    const off = X.clone().multiplyScalar(0.009),
      ew = E.clone().sub(W).normalize();
    body.push(bone(E.clone().add(off), W.clone().addScaledVector(off, 1.3), THIN, 0.011, 3));
    body.push(bone(E.clone().sub(off).addScaledVector(ew, 0.014), W.clone().sub(off), THIN, 0.011, 3));
  };
  const hand = (Wp, fwd, sgn, nrm, curl, spread) => {
    fwd = fwd.clone().normalize();
    nrm = nrm.clone().addScaledVector(fwd, -nrm.dot(fwd)).normalize();
    const sx = new THREE.Vector3().crossVectors(nrm, fwd),
      sd = sx.clone().multiplyScalar(sgn),
      c = tone();
    prim(
      new THREE.SphereGeometry(1, 5, 3),
      Wp.clone().addScaledVector(fwd, 0.018),
      new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(sx, nrm, fwd)),
      V(0.021, 0.009, 0.018),
      c,
    );
    for (let k = 0; k < 4; k++) {
      let d = fwd
          .clone()
          .addScaledVector(sd, (0.2 - k * 0.13) * spread)
          .normalize(),
        p = Wp.clone()
          .addScaledVector(fwd, 0.03)
          .addScaledVector(sd, 0.0135 - k * 0.009);
      const pts = [p.clone()],
        ax = new THREE.Vector3().crossVectors(d, nrm).normalize(),
        sc = k === 3 ? 0.82 : k === 0 ? 0.95 : 1;
      [0.05, 0.034, 0.026].forEach((l, j) => {
        if (j) d.applyAxisAngle(ax, -curl[j - 1]);
        p = p.clone().addScaledVector(d, l * sc);
        pts.push(p);
      });
      body.push(sweep(pts, [0.0035, 0.0048, 0.0036, 0.0018], 3, { c, ed: 0.15 }));
    }
    let d = fwd.clone().addScaledVector(sd, 0.9).addScaledVector(nrm, -0.35).normalize(),
      p = Wp.clone().addScaledVector(fwd, 0.012).addScaledVector(sd, 0.018);
    const pts = [p.clone()],
      ax = new THREE.Vector3().crossVectors(d, nrm).normalize();
    [0.04, 0.028, 0.022].forEach((l, j) => {
      if (j) d.applyAxisAngle(ax, -curl[0] * 0.7);
      p = p.clone().addScaledVector(d, l);
      pts.push(p);
    });
    body.push(sweep(pts, [0.0042, 0.0048, 0.0038, 0.002], 3, { c, ed: 0.15 }));
  };
  const E_R = V(0.215, 0.27, -0.24),
    W_R = V(0.245, 0.04, -0.12),
    E_L = V(-0.205, 0.27, -0.22),
    W_L = V(-0.14, 0.185, 0.03);
  arm(1, E_R, W_R);
  arm(-1, E_L, W_L);
  hand(W_R, V(0.12, -0.15, 1), -1, V(0, 1, 0), [0.12, 0.2], 1);
  hand(W_L, V(0.08, 0.25, 1), 1, V(-0.25, 1, -0.2), [0.5, 0.6], 0.8);
  /* --- pelvis: iliac wings, ischio-pubic rings, sacrum --- */
  for (const sd of [1, -1]) {
    const C = V(sd * 0.1, 0.165, -0.16),
      A = V(sd * 0.75, 0, 0.66).normalize(),
      Bv = V(0, 0.88, -0.47).normalize(),
      N = new THREE.Vector3().crossVectors(A, Bv),
      Nin = N.clone().multiplyScalar(sd);
    const il = skw_shape(
      [
        [-0.035, -0.06],
        [0.025, -0.065],
        [0.05, -0.035],
        [0.065, 0.005],
        [0.06, 0.04],
        [0.03, 0.065],
        [-0.01, 0.07],
        [-0.045, 0.055],
        [-0.065, 0.02],
        [-0.06, -0.025],
      ],
      null,
      0.008,
      0,
    );
    body.push(
      paint(
        skw_map(
          il,
          (a, b, w) =>
            C.clone()
              .addScaledVector(A, a)
              .addScaledVector(Bv, b)
              .addScaledVector(N, w - 0.004)
              .addScaledVector(Nin, 11 * a * a - 3 * b * b),
          false,
          50,
        ),
        (() => {
          const c0 = tone().multiplyScalar(0.9),
            cd = c0.clone().lerp(BR, 0.7);
          return (x, y, z) => c0.clone().lerp(cd, 1 - skw_ss(0.035, 0.065, Math.hypot(x - C.x, y - C.y, z - C.z)));
        })(),
      ),
    );
    const H = V(sd * 0.085, 0.1, -0.11);
    body.push(
      sweep(
        [
          H.clone().add(V(0, -0.004, -0.012)),
          V(sd * 0.08, 0.03, -0.14),
          V(sd * 0.06, 0.022, -0.1),
          V(sd * 0.018, 0.05, -0.055),
          V(sd * 0.05, 0.085, -0.07),
        ],
        [0.012, 0.012, 0.01, 0.011, 0.01],
        4,
        { closed: true, ed: 0 },
      ),
    );
  }
  {
    const P0 = V(0, 0.155, -0.183),
      Bs = V(0, 0.105, 0.055).normalize(),
      Ns = new THREE.Vector3().crossVectors(X, Bs);
    const sa = skw_shape(
      [
        [-0.05, 0],
        [0.05, 0],
        [0.038, -0.05],
        [0.018, -0.095],
        [0, -0.11],
        [-0.018, -0.095],
        [-0.038, -0.05],
      ],
      null,
      0.014,
      0,
    );
    body.push(
      paint(
        skw_map(
          sa,
          (a, b, w) =>
            P0.clone()
              .addScaledVector(X, a)
              .addScaledVector(Bs, b)
              .addScaledVector(Ns, w - 0.007 + 4 * (b + 0.055) * (b + 0.055) + 3 * a * a),
          false,
          50,
        ),
        tone(),
      ),
    );
  }
  /* --- legs + feet (right leg straight, left knee drawn up) --- */
  const leg = (sd, H, K, A) => {
    const TR = H.clone().add(V(sd * 0.04, 0, 0.012)),
      dn = H.clone().sub(TR).normalize(),
      c = tone();
    body.push(bone(TR, K, FEM, 0.025, 5, { up: X, c }));
    body.push(
      sweep(
        [
          TR.clone().addScaledVector(dn, 0.005),
          TR.clone().lerp(H, 0.55),
          H.clone().addScaledVector(dn, -0.004),
          H.clone().addScaledVector(dn, 0.02),
        ],
        [0.013, 0.0105, 0.021, 0.006],
        5,
        { c, ed: 0.1 },
      ),
    );
    const td = A.clone().sub(K).normalize(),
      tb = K.clone().addScaledVector(td, 0.024),
      lat = X.clone().multiplyScalar(sd);
    body.push(bone(tb, A, TIB, 0.027, 5, { up: X }));
    body.push(
      bone(
        tb.clone().addScaledVector(lat, 0.022).addScaledVector(td, 0.02),
        A.clone().addScaledVector(lat, 0.02),
        THIN,
        0.009,
        3,
      ),
    );
  };
  const foot = (heel, tal, fwd, sgnMed) => {
    fwd = fwd.clone().normalize();
    const up = V(0, 1, 0),
      med = new THREE.Vector3().crossVectors(up, fwd).normalize().multiplyScalar(sgnMed),
      c = tone();
    body.push(
      sweep(
        [
          heel.clone().addScaledVector(fwd, -0.014),
          heel,
          tal,
          tal.clone().addScaledVector(fwd, 0.05).addScaledVector(up, -0.01),
        ],
        [
          [0.008, 0.009],
          [0.018, 0.016],
          [0.02, 0.018],
          [0.017, 0.01],
        ],
        4,
        { c, ed: 0.2, up: med },
      ),
    );
    for (let k = 0; k < 5; k++) {
      const base = tal
          .clone()
          .addScaledVector(fwd, 0.05)
          .addScaledVector(med, 0.018 - k * 0.009)
          .addScaledVector(up, -0.012),
        b = k === 0 ? 1.45 : 1,
        d = fwd
          .clone()
          .addScaledVector(med, 0.06 - k * 0.05)
          .addScaledVector(up, -0.3)
          .normalize();
      const p1 = base.clone().addScaledVector(d, 0.055 - k * 0.005),
        p2 = p1.clone().addScaledVector(d.clone().addScaledVector(up, 0.25).normalize(), k === 0 ? 0.03 : 0.02);
      body.push(sweep([base, p1, p2], [0.0042 * b, 0.0052 * b, 0.0022 * b], 3, { c, ed: 0.15 }));
    }
  };
  const K_R = V(0.122, 0.04, 0.3),
    A_R = V(0.14, 0.035, 0.665),
    K_L = V(-0.13, 0.25, 0.25),
    A_L = V(-0.15, 0.05, 0.555);
  leg(1, V(0.085, 0.1, -0.11), K_R, A_R);
  leg(-1, V(-0.085, 0.1, -0.11), K_L, A_L);
  prim(new THREE.SphereGeometry(1, 5, 3), K_R.clone().add(V(0.004, 0.03, 0.006)), null, V(0.02, 0.011, 0.022), tone());
  prim(
    new THREE.SphereGeometry(1, 5, 3),
    K_L.clone().add(V(0, 0.018, 0.026)),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9, 0, 0)),
    V(0.02, 0.011, 0.022),
    tone(),
  );
  foot(V(0.14, 0.018, 0.64), V(0.145, 0.045, 0.68), V(0.55, 0, 1), -1);
  foot(V(-0.15, 0.018, 0.528), V(-0.15, 0.046, 0.565), V(-0.12, 0, 1), 1);

  /* --- skull (skull space; foramen magnum near (0,-.03,-.045)) --- */
  const skC = tone().lerp(IV, 0.4);
  {
    const cr = new THREE.SphereGeometry(1, 12, 8),
      p = cr.attributes.position,
      nm = cr.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        zf = Math.max(0, z),
        sx = 0.069 * (1 - 0.1 * Math.max(0, -y)),
        sy = 0.072,
        sz = 0.092 * (z < 0 ? 1 + 0.05 * Math.max(0, y + 0.3) : 1),
        fl = -0.6 - 0.4 * zf;
      let yy = y;
      if (yy < fl) yy = fl + (yy - fl) * 0.35;
      const Y = yy * sy * (y < 0 ? 1 + 0.45 * zf : 1) + 0.02;
      let Z = z * sz;
      if (Z > 0) Z *= 1 - 0.62 * skw_ss(0.016, -0.014, Y) * (1 - 0.5 * skw_ss(-0.06, -0.085, Y));
      p.setXYZ(i, x * sx, Y, Z - 0.025);
      const nx = x / sx,
        ny = y / sy,
        nz = z / sz,
        l = Math.hypot(nx, ny, nz);
      nm.setXYZ(i, nx / l, ny / l, nz / l);
    }
    skull.push(
      paint(cr, (x, y, z) =>
        skC
          .clone()
          .lerp(
            DK,
            0.92 * skw_ss(-0.015, 0.015, z) * skw_ss(0.014, -0.01, y) * (1 - skw_ss(0.046, 0.062, Math.abs(x))),
          ),
      ),
    );
  }
  /* face: height-field grid conformed to the face outline, with orbit + nasal holes snapped to smooth rims */
  {
    const NC = 16,
      NR = 12,
      P = [],
      UV = [],
      C = [],
      I = [],
      ins = [],
      T = 0.03,
      Bt = -0.098,
      G = (x, y, s, a, b) => Math.exp(-(((x - a) / s) ** 2 + ((y - b) / s) ** 2));
    const hw = (y) =>
      y > -0.03
        ? 0.068
        : y > -0.055
          ? 0.068 - (0.018 * (-0.03 - y)) / 0.025
          : y > -0.08
            ? 0.05 - (0.014 * (-0.055 - y)) / 0.025
            : 0.036 - 0.006 * Math.min(1, (-0.08 - y) / 0.018);
    const H = [
      [0.031, -0.012, 0.0175, 0.016, 0],
      [-0.031, -0.012, 0.0175, 0.016, 0],
      [0, -0.044, 0.0118, 0.0175, 1],
    ];
    for (let r = 0; r <= NR; r++) {
      const y0 = T + ((Bt - T) * r) / NR;
      for (let c = 0; c <= NC; c++) {
        const u = -1 + (2 * c) / NC;
        let x = u * hw(y0),
          y = y0,
          inside = false,
          rm = 9;
        for (const h of H) {
          const dy = (y - h[1]) / h[3],
            rx =
              h[2] *
              (h[4] ? Math.min(1.1, Math.max(0.35, 0.75 - 0.3 * dy)) : 1) *
              (h[4] ? 1 : 1 + 0.08 * Math.sign(x - h[0]) * Math.sign(h[0])),
            dx = (x - h[0]) / rx;
          let rho = Math.hypot(dx, dy);
          if (rho < 1) {
            inside = true;
            const k = 1 / Math.max(rho, 1e-3);
            x = h[0] + dx * k * rx;
            y = h[1] + dy * k * h[3] - (h[4] ? 0 : 0.0025 * dx * k * Math.sign(h[0]));
            rho = 1;
          }
          rm = Math.min(rm, rho);
        }
        const ax = Math.abs(x);
        let z =
          0.077 -
          11 * x * x -
          0.022 * Math.pow(Math.abs(u), 4) -
          0.85 * Math.max(0, y - 0.008) -
          15 * x * x * skw_ss(-0.05, -0.095, y) +
          0.005 * skw_ss(-0.06, -0.09, y) +
          0.004 * Math.exp(-(((y - 0.008) / 0.008) ** 2)) * (1 - skw_ss(0.05, 0.066, ax)) +
          0.007 * Math.exp(-((x / 0.01) ** 2)) * skw_ss(-0.042, -0.026, y) * skw_ss(0.012, 0, y) +
          0.004 * G(ax, y, 0.012, 0.055, -0.035) -
          0.004 * G(ax, y, 0.01, 0.024, -0.062);
        if (inside) z -= 0.006;
        else if (rm < 1.35) z -= (0.0025 * (1.35 - rm)) / 0.35;
        P.push(x, y, z);
        UV.push(c / NC, r / NR);
        ins.push(inside);
        const k = skC.clone().lerp(DK, inside ? 0.55 : rm < 1.4 ? (0.3 * (1.4 - rm)) / 0.4 : 0);
        C.push(k.r, k.g, k.b);
      }
    }
    for (let r = 0; r < NR; r++)
      for (let c = 0; c < NC; c++) {
        const a = r * (NC + 1) + c,
          b = a + 1,
          cc = a + NC + 1,
          d = cc + 1;
        if (!(ins[a] && ins[cc] && ins[b])) I.push(a, cc, b);
        if (!(ins[b] && ins[cc] && ins[d])) I.push(b, cc, d);
      }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    fg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    fg.setIndex(I);
    fg.computeVertexNormals();
    skull.push(fg);
  }
  {
    const bw = new THREE.BoxGeometry(0.104, 0.08, 0.004);
    bw.translate(0, -0.032, 0.022);
    skull.push(paint(bw, DK));
  }
  for (const sd of [1, -1])
    skull.push(
      sweep(
        [V(sd * 0.058, -0.033, 0.032), V(sd * 0.066, -0.035, 0.004), V(sd * 0.061, -0.035, -0.026)],
        [
          [0.006, 0.004],
          [0.0045, 0.003],
          [0.005, 0.004],
        ],
        4,
        { c: skC, ed: 0 },
      ),
    );
  const tooth = (x, yt, z0, w, h, d, list, c) => {
    const z = z0 - 26 * x * x - 0.02 * Math.pow(Math.abs(x) / 0.031, 4),
      g = new THREE.BoxGeometry(w, h, d),
      ix = g.index.array;
    g.setIndex(Array.from(ix.slice(0, 12)).concat(Array.from(ix.slice(18, 30))));
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        V(x, yt - h / 2, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan(64 * x), 0)),
        V(1, 1, 1),
      ),
    );
    list.push(paint(g, c));
  };
  {
    const xs = [0.004, 0.0115, 0.018, 0.0235, 0.028, 0.032],
      tw = [0.0075, 0.0068, 0.0068, 0.007, 0.009, 0.009],
      th = [0.012, 0.011, 0.013, 0.009, 0.008, 0.008],
      td = [0.005, 0.005, 0.006, 0.008, 0.009, 0.009];
    for (const sd of [1, -1])
      for (let i = 0; i < 6; i++) {
        if ((sd > 0 && i === 5) || (sd < 0 && i === 1)) continue;
        tooth(sd * xs[i], -0.093, 0.077, tw[i], th[i], td[i], skull, TOOTH.clone().lerp(BR, rnd() * 0.45));
      }
    const lx = [0.0035, 0.0105, 0.017, 0.0225, 0.027, 0.031];
    for (const sd of [1, -1])
      for (let i = 0; i < 6; i++) {
        if ((sd < 0 && i === 4) || (sd > 0 && i === 5)) continue;
        tooth(sd * lx[i], -0.099, 0.071, tw[i] * 0.9, 0.013, td[i], jaw, TOOTH.clone().lerp(BR, rnd() * 0.45));
      }
  }
  {
    const half = [
        [0.054, -0.038, -0.036],
        [0.052, -0.08, -0.028],
        [0.05, -0.112, -0.012],
        [0.036, -0.118, 0.03],
        [0.017, -0.122, 0.062],
      ],
      rh = [
        [0.007, 0.008],
        [0.017, 0.0045],
        [0.013, 0.005],
        [0.0105, 0.005],
        [0.011, 0.005],
      ];
    const pts = half
        .map((p) => V(-p[0], p[1], p[2]))
        .concat(
          [V(0, -0.124, 0.074)],
          half
            .slice()
            .reverse()
            .map((p) => V(p[0], p[1], p[2])),
        ),
      rad = rh.concat([[0.012, 0.006]], rh.slice().reverse());
    jaw.push(sweep(pts, rad, 4, { up: V(0, 0, 1), c: skC, ed: 0.1 }));
  }
  /* --- ageing pass: blotchy stains + floor grime --- */
  const age = (list, dirt) => {
    const g = skw_merge(list),
      p = g.attributes.position,
      c = g.attributes.color,
      st = skw_lin(0x6a4a2a);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        n = skw_n3(x * 28 + 3, y * 28, z * 28),
        n2 = skw_n3(x * 90, y * 90 + 7, z * 90);
      let k = 0.86 + 0.24 * n - 0.1 * n2;
      if (dirt) k *= 0.55 + 0.45 * skw_ss(0, 0.06, y);
      const r = c.getX(i),
        gg = c.getY(i),
        b = c.getZ(i),
        s = skw_ss(0.55, 0.8, n) * 0.5;
      c.setXYZ(i, (r + (st.r - r) * s) * k, (gg + (st.g - gg) * s) * k, (b + (st.b - b) * s) * k);
    }
    return g;
  };
  const bodyG = age(body, true),
    skullG = age(skull, false);
  const jp = V(0, -0.038, -0.038);
  jaw.forEach((g) => g.translate(-jp.x, -jp.y, -jp.z));
  const jawG = age(jaw, false);
  skullG.translate(0, 0.03, 0.045);
  /* --- dented helmet lying on its side --- */
  let helmG;
  {
    const hg = new THREE.SphereGeometry(0.13, 10, 5, 0, PI * 2, 0, PI / 2),
      hp = hg.attributes.position,
      dents = [
        [V(0.6, 0.5, 0.62).normalize(), 0.024],
        [V(-0.5, 0.75, -0.4).normalize(), 0.016],
        [V(-0.2, 0.3, 0.95).normalize(), 0.012],
      ];
    for (let i = 0; i < hp.count; i++) {
      const q = V(hp.getX(i), hp.getY(i), hp.getZ(i)),
        n = q.clone().normalize();
      let k = 1;
      for (const [d, a] of dents) {
        const t = Math.max(0, n.dot(d) - 0.8) / 0.2;
        k -= (a / 0.13) * t * t;
      }
      q.multiplyScalar(k);
      q.y *= 1.1;
      hp.setXYZ(i, q.x, q.y, q.z);
    }
    const rim = skw_lathe(
        [
          [0.126, -0.005],
          [0.139, 0.0],
          [0.131, 0.012],
        ],
        10,
        8,
      ),
      nas = new THREE.BoxGeometry(0.022, 0.075, 0.007);
    skw_xf(nas, 0, -0.028, 0.134, -0.1);
    const parts = [skw_smooth(hg.toNonIndexed(), 60), rim, nas];
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-1.85, 0.5, 0.35));
    parts.forEach((g) => g.applyMatrix4(m));
    helmG = skw_merge(parts);
    const bb = helmG.boundingBox,
      cx = (bb.min.x + bb.max.x) / 2,
      cz = (bb.min.z + bb.max.z) / 2;
    helmG.translate(-cx, -bb.min.y, -cz);
    helmG.computeBoundingBox();
  }
  const grime = skw_grimeT();
  const mats = [0xffffff, 0xeadccb, 0xf4efe6].map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        vertexColors: true,
        roughness: 0.9,
        metalness: 0,
        map: grime,
        bumpMap: grime,
        bumpScale: 0.005,
      }),
  );
  const helmM = new THREE.MeshStandardMaterial({
    color: 0x7d6c58,
    metalness: 0.6,
    roughness: 0.62,
    map: skw_rustT(),
    envMap: skw_env(),
    envMapIntensity: 0.7,
    side: THREE.DoubleSide,
  });
  return (SKW_SK = { bodyG, skullG, jawG, helmG, mats, helmM, atlas: spine.getPointAt(1), jp });
}

function makeSkeleton() {
  const S = skw_skel(),
    g = new THREE.Group(),
    k = SKW_N++,
    r = (i) => skw_h(k, i, 9.1),
    m = S.mats[k % S.mats.length];
  g.add(new THREE.Mesh(S.bodyG, m));
  const head = new THREE.Group();
  head.position.copy(S.atlas);
  head.rotation.order = 'YXZ';
  head.rotation.set(0.12 + 0.14 * r(1), (r(2) - 0.5) * 0.6, (r(3) < 0.5 ? -1 : 1) * (0.12 + 0.14 * r(4)));
  g.add(head);
  head.add(new THREE.Mesh(S.skullG, m));
  const jaw = new THREE.Group();
  jaw.position.set(S.jp.x, S.jp.y + 0.03, S.jp.z + 0.045);
  jaw.rotation.x = 0.12 + 0.2 * r(5);
  head.add(jaw);
  jaw.add(new THREE.Mesh(S.jawG, m));
  const hm = new THREE.Mesh(S.helmG, S.helmM);
  hm.position.set(0.42, 0, 0.25);
  hm.rotation.y = r(6) * PI * 2;
  g.add(hm);
  return g;
}

/* =================== WEAPONS =================== */
function skw_buildWeapon(id) {
  const w = WEAP[id],
    P = {},
    V = skw_V,
    wear = skw_wearT(),
    env = skw_env();
  const metal = (c, o) =>
    new THREE.MeshStandardMaterial(
      Object.assign(
        { color: c, metalness: 0.8, roughness: 0.36, map: wear, roughnessMap: wear, envMap: env, envMapIntensity: 1 },
        o || {},
      ),
    );
  const M = {
    wood: new THREE.MeshStandardMaterial({
      color: w.c,
      map: skw_woodT(),
      bumpMap: skw_woodT(),
      bumpScale: 0.002,
      roughness: 0.72,
    }),
    leather: new THREE.MeshStandardMaterial({
      color: w.k === 'sword' ? w.c : 0x553722,
      map: skw_leatherT(),
      bumpMap: skw_leatherT(),
      bumpScale: 0.006,
      roughness: 0.8,
    }),
    metal: metal(w.t),
    iron: metal(0x4e4a45, { roughness: 0.5, metalness: 0.75 }),
    gold: metal(0xd9aa48, { roughness: 0.28, metalness: 0.9 }),
  };
  if (w.glow) M.metal = metal(w.t, { roughness: 0.22, emissive: w.glow, emissiveIntensity: 0.7, envMapIntensity: 1.3 });
  const add = (k, g) => {
      (P[k] || (P[k] = [])).push(g);
      return g;
    },
    L = (prof, seg, vs) => skw_lathe(prof, seg || 10, vs || 4);
  const ring = (y, r, h, k) =>
    add(
      k,
      L(
        [
          [r * 0.9, y - h / 2],
          [r, y - h * 0.3],
          [r, y + h * 0.3],
          [r * 0.9, y + h / 2],
        ],
        10,
      ),
    );
  if (w.k === 'spear') {
    const moon = id === 'moonsteel_spear',
      wd = id === 'wood_spear';
    if (moon)
      M.metal = metal(w.t, { roughness: 0.24, emissive: 0x2a3a5a, emissiveIntensity: 0.55, envMapIntensity: 1.3 });
    add(
      'wood',
      L(
        [
          [0, -0.565],
          [0.0272, -0.565],
          [0.0288, -0.3],
          [0.0285, 0.4],
          [0.0272, 1.1],
          [0.025, wd ? 1.4 : 1.42],
          [wd ? 0.021 : 0.024, wd ? 1.47 : 1.425],
          [0, wd ? 1.475 : 1.43],
        ],
        10,
        1.2,
      ),
    );
    add(
      moon ? 'metal' : 'iron',
      L(
        [
          [0, -0.625],
          [0.008, -0.622],
          [0.02, -0.605],
          [0.0285, -0.578],
          [0.0305, -0.548],
          [0.0325, -0.542],
          [0.0325, -0.53],
          [0.027, -0.52],
        ],
        10,
      ),
    );
    add(
      'leather',
      L(
        [
          [0.0283, -0.185],
          [0.0322, -0.18],
          [0.0322, -0.168],
          [0.0305, -0.163],
          [0.0305, 0.193],
          [0.0322, 0.198],
          [0.0322, 0.21],
          [0.0283, 0.215],
        ],
        10,
        40,
      ),
    );
    if (wd) {
      M.head = new THREE.MeshStandardMaterial({
        color: w.t,
        roughness: 0.5,
        metalness: 0.05,
        flatShading: true,
        map: skw_grimeT(),
      });
      M.cord = new THREE.MeshStandardMaterial({ color: 0x6b5536, roughness: 0.92, map: skw_leatherT() });
      const lp = [];
      for (let i = 0; i <= 14; i++) lp.push([0.0262 + (i % 2 ? 0.0032 : 0) - (i / 14) * 0.004, 1.355 + i * 0.01]);
      lp.unshift([0.024, 1.35]);
      lp.push([0.02, 1.505]);
      add('cord', L(lp, 8, 30));
      const ys = [1.44, 1.48, 1.53, 1.6, 1.67, 1.74, 1.8, 1.84, 1.862],
        ws = [0.016, 0.026, 0.034, 0.038, 0.034, 0.026, 0.017, 0.009, 0],
        ts = [0.012, 0.012, 0.0115, 0.011, 0.0095, 0.0075, 0.0055, 0.0035, 0];
      add(
        'head',
        skw_blade(
          ys.map((y, i) => [
            y,
            skw_secSpear(Math.max(0, ws[i] + (i && i < 8 ? (skw_h(i, 2, 3) - 0.5) * 0.005 : 0)), ts[i]),
          ]),
          0.04,
          1.44,
          1.862,
        ),
      );
    } else {
      add(
        'metal',
        L(
          [
            [0.026, 1.32],
            [0.031, 1.322],
            [0.0335, 1.33],
            [0.0335, 1.345],
            [0.0305, 1.352],
            [0.0285, 1.42],
            [0.0245, 1.48],
            [0.019, 1.525],
            [0.012, 1.555],
            [0, 1.56],
          ],
          10,
        ),
      );
      ring(1.29, 0.0295, 0.012, moon ? 'metal' : 'iron');
      [1, -1].forEach((s) =>
        add(moon ? 'metal' : 'iron', skw_xf(new THREE.SphereGeometry(0.0055, 6, 4), 0, 1.39, s * 0.0292)),
      );
      if (moon) {
        const ys = [1.525, 1.57, 1.62, 1.67, 1.71, 1.75, 1.8, 1.835, 1.862],
          ws = [0.012, 0.024, 0.036, 0.042, 0.044, 0.04, 0.03, 0.016, 0],
          ts = [0.0075, 0.0072, 0.007, 0.0066, 0.006, 0.0052, 0.004, 0.0025, 0];
        add(
          'metal',
          skw_blade(
            ys.map((y, i) => [y, skw_secSword(ws[i], ts[i], Math.min(ws[i], 0.012), y < 1.78 ? 0.0055 : 0, 0.0022)]),
            0.044,
            1.525,
            1.862,
          ),
        );
        [1, -1].forEach((s) =>
          add(
            'metal',
            skw_xf(new THREE.OctahedronGeometry(1), s * 0.042, 1.36, 0, 0, 0, s * 0.35, 0.026, 0.012, 0.006),
          ),
        );
        [0.35, 0.8, 1.2].forEach((y) => ring(y, 0.0305, 0.018, 'metal'));
      } else {
        const ys = [1.525, 1.56, 1.6, 1.65, 1.7, 1.75, 1.8, 1.835, 1.862],
          ws = [0.012, 0.031, 0.047, 0.053, 0.049, 0.039, 0.025, 0.012, 0],
          ts = [0.0095, 0.0095, 0.009, 0.0085, 0.0075, 0.006, 0.0042, 0.0025, 0];
        add(
          'metal',
          skw_blade(
            ys.map((y, i) => [y, skw_secSpear(ws[i], ts[i])]),
            0.055,
            1.525,
            1.862,
          ),
        );
      }
    }
  } else if (w.k === 'sword') {
    const rune = id === 'runeblade',
      rust = id === 'rusty_sword';
    M.blade = rune
      ? metal(w.t, { roughness: 0.26, emissive: 0x3ab4ff, emissiveMap: skw_runeT(), emissiveIntensity: 1.6 })
      : rust
        ? metal(new THREE.Color(w.t).lerp(new THREE.Color(0x8c8a86), 0.6), {
            map: skw_rustT(),
            roughnessMap: null,
            metalness: 0.6,
            roughness: 0.55,
            envMapIntensity: 0.6,
          })
        : M.metal;
    M.guard = rune
      ? metal(0x2c3240, { roughness: 0.32 })
      : rust
        ? metal(0x5a4a3e, { map: skw_rustT(), roughnessMap: null, metalness: 0.55, roughness: 0.62 })
        : M.iron;
    const ys = [0.13, 0.18, 0.4, 0.7, 0.95, 1.1, 1.2, 1.27, 1.31, 1.34],
      ws = [0.034, 0.036, 0.0345, 0.0315, 0.0285, 0.0255, 0.021, 0.015, 0.008, 0],
      ts = [0.0065, 0.0065, 0.006, 0.0055, 0.005, 0.0045, 0.004, 0.0032, 0.0022, 0];
    add(
      'blade',
      skw_blade(
        ys.map((y, i) => {
          let ww = ws[i];
          if (rust && i > 1 && i < 8) ww -= 0.004 * skw_h(i, 3, 1);
          const f = y < 0.9 ? 0.0075 : y < 1 ? 0.0075 * (1 - (y - 0.9) / 0.1) : 0;
          return [y, skw_secSword(ww, ts[i], Math.min(ww, 0.011), f, 0.0022)];
        }),
        0.036,
        0.13,
        1.34,
        { fit: rune },
      ),
    );
    const gx = [-0.172, -0.165, -0.14, -0.09, -0.04, 0, 0.04, 0.09, 0.14, 0.165, 0.172],
      gr = [
        [0.003, 0.003],
        [0.0095, 0.0095],
        [0.0075, 0.0085],
        [0.0085, 0.01],
        [0.011, 0.014],
        [0.012, 0.016],
      ];
    add(
      'guard',
      skw_sweep(
        gx.map((x) => V(x, 0.14 + (rune ? -0.012 : 0.024) * Math.pow(Math.abs(x) / 0.17, 2), 0)),
        gr.concat(gr.slice(0, 5).reverse()),
        6,
        { up: V(0, 1, 0) },
      ),
    );
    add('guard', skw_xf(new THREE.OctahedronGeometry(1), 0, 0.143, 0, 0, 0, 0, 0.02, 0.028, 0.019));
    add(
      'leather',
      L(
        [
          [0.0145, -0.122],
          [0.0172, -0.112],
          [0.0193, -0.06],
          [0.0198, 0.02],
          [0.0188, 0.08],
          [0.0168, 0.112],
          [0.0145, 0.12],
        ],
        10,
        45,
      ),
    );
    ring(0.119, 0.0178, 0.014, 'guard');
    ring(-0.121, 0.0168, 0.012, 'guard');
    add(
      'guard',
      skw_xf(
        L(
          [
            [0, -0.017],
            [0.012, -0.017],
            [0.015, -0.0135],
            [0.03, -0.012],
            [0.037, -0.007],
            [0.039, 0],
            [0.037, 0.007],
            [0.03, 0.012],
            [0.015, 0.0135],
            [0.012, 0.017],
            [0, 0.017],
          ],
          12,
        ),
        0,
        -0.158,
        0,
        PI / 2,
      ),
    );
    add('guard', skw_xf(new THREE.SphereGeometry(0.007, 6, 4), 0, -0.197, 0));
    if (rune) {
      M.glow = new THREE.MeshStandardMaterial({
        color: 0x9ae8ff,
        emissive: 0x40b8ff,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      });
      [1, -1].forEach((s) =>
        add('glow', skw_xf(new THREE.SphereGeometry(0.01, 8, 6), 0, -0.158, s * 0.0165, 0, 0, 0, 1, 1, 0.6)),
      );
    }
  } else if (w.k === 'axe') {
    const gob = id === 'goblin_cleaver';
    add(
      'wood',
      L(
        [
          [0, -0.338],
          [0.03, -0.338],
          [0.0375, -0.325],
          [0.039, -0.305],
          [0.0345, -0.28],
          [0.0305, -0.2],
          [0.031, 0.2],
          [0.0335, 0.6],
          [0.0355, 0.9],
          [0.0345, 0.955],
          [0.03, 0.965],
          [0, 0.966],
        ],
        10,
        1.2,
      ),
    );
    if (gob) M.leather.color.setHex(0x4a3a28);
    add(
      'leather',
      L(
        [
          [0.0303, -0.165],
          [0.0338, -0.16],
          [0.0338, 0.135],
          [0.0312, 0.14],
        ],
        10,
        40,
      ),
    );
    if (gob) {
      M.metal = metal(new THREE.Color(w.t).multiplyScalar(0.75), {
        roughness: 0.34,
        metalness: 0.8,
        map: skw_rustT(),
        envMapIntensity: 0.8,
      });
      const hole = [];
      for (let i = 0; i < 8; i++) {
        const t = (-i / 8) * PI * 2;
        hole.push([0.285 + 0.013 * Math.cos(t), 0.935 + 0.013 * Math.sin(t)]);
      }
      const eu = skw_interp([
        [0.63, 0.29],
        [0.645, 0.322],
        [0.69, 0.333],
        [0.75, 0.34],
        [0.8, 0.334],
        [0.86, 0.338],
        [0.9, 0.331],
        [0.93, 0.337],
        [0.972, 0.33],
        [0.985, 0.29],
      ]);
      add(
        'metal',
        skw_plate(
          [
            [-0.05, 0.955],
            [0.04, 0.962],
            [0.15, 0.972],
            [0.29, 0.985],
            [0.33, 0.972],
            [0.337, 0.93],
            [0.331, 0.9],
            [0.338, 0.86],
            [0.334, 0.8],
            [0.34, 0.75],
            [0.333, 0.69],
            [0.322, 0.645],
            [0.29, 0.63],
            [0.2, 0.64],
            [0.1, 0.66],
            [0.045, 0.69],
            [-0.05, 0.7],
          ],
          [hole],
          0.072,
          (u, v) =>
            Math.min(1 - 0.8 * skw_ss(0.04, 0.15, u), 0.06 + 0.2 * skw_ss(0, 0.035, eu(v) - u) + (u < 0.2 ? 1 : 0)),
          0.003,
        ),
      );
      [
        [0.9, 1],
        [0.9, -1],
        [0.76, 1],
        [0.76, -1],
      ].forEach((a) => add('iron', skw_xf(new THREE.SphereGeometry(0.008, 6, 4), a[1] * 0.0362, a[0], 0)));
    } else {
      M.metal = metal(w.t, { roughness: 0.3, envMapIntensity: 0.8 });
      const eu = skw_interp([
        [0.585, 0.255],
        [0.62, 0.28],
        [0.68, 0.312],
        [0.75, 0.333],
        [0.84, 0.34],
        [0.93, 0.332],
        [1, 0.31],
      ]);
      add(
        'metal',
        skw_plate(
          [
            [-0.045, 0.935],
            [0.02, 0.93],
            [0.08, 0.918],
            [0.15, 0.918],
            [0.22, 0.935],
            [0.275, 0.972],
            [0.31, 1.0],
            [0.332, 0.93],
            [0.34, 0.84],
            [0.333, 0.75],
            [0.312, 0.68],
            [0.28, 0.62],
            [0.255, 0.585],
            [0.22, 0.61],
            [0.165, 0.655],
            [0.11, 0.705],
            [0.065, 0.745],
            [0.045, 0.755],
            [0.045, 0.735],
            [-0.045, 0.735],
            [-0.06, 0.765],
            [-0.135, 0.82],
            [-0.06, 0.88],
          ],
          null,
          0.08,
          (u, v) => {
            let f = u > 0.04 ? 1 - 0.8 * skw_ss(0.04, 0.17, u) : u < -0.045 ? 1 - 0.6 * skw_ss(-0.045, -0.135, u) : 1;
            return Math.min(f, 0.05 + 0.2 * skw_ss(0, 0.04, eu(v) - u) + (u < 0.1 ? 1 : 0));
          },
          0.003,
        ),
      );
      ring(0.71, 0.037, 0.02, 'iron');
      ring(0.955, 0.036, 0.012, 'iron');
    }
  } else {
    const dr = id === 'dragonbone_halberd';
    if (dr) {
      M.wood = new THREE.MeshStandardMaterial({
        color: w.c,
        map: skw_grimeT(),
        bumpMap: skw_grimeT(),
        bumpScale: 0.015,
        roughness: 0.62,
      });
      M.metal = metal(w.t, { roughness: 0.3, metalness: 0.88 });
      const lp = [
        [0, -0.555],
        [0.029, -0.555],
      ];
      for (let k = 0; k < 7; k++) {
        const y = -0.4 + k * 0.27;
        lp.push([0.0292, y - 0.03], [0.036, y], [0.0292, y + 0.03]);
      }
      lp.push([0.0285, 1.5], [0, 1.505]);
      add('wood', L(lp, 8, 2));
    } else
      add(
        'wood',
        L(
          [
            [0, -0.555],
            [0.029, -0.555],
            [0.0305, -0.2],
            [0.0298, 0.6],
            [0.0285, 1.2],
            [0.0275, 1.5],
            [0, 1.505],
          ],
          10,
          1.2,
        ),
      );
    add(
      'metal',
      L(
        [
          [0, -0.62],
          [0.012, -0.615],
          [0.027, -0.595],
          [0.032, -0.565],
          [0.033, -0.548],
          [0.028, -0.54],
        ],
        10,
      ),
    );
    add(
      'leather',
      L(
        [
          [0.0297, -0.125],
          [0.0335, -0.12],
          [0.0335, 0.215],
          [0.0297, 0.22],
        ],
        10,
        40,
      ),
    );
    if (dr) {
      ring(-0.16, 0.034, 0.022, 'metal');
      ring(0.26, 0.0335, 0.022, 'metal');
    } else {
      ring(0.27, 0.032, 0.014, 'metal');
      ring(1.2, 0.031, 0.014, 'metal');
    }
    add(
      'metal',
      L(
        [
          [0.0272, 1.46],
          [0.032, 1.462],
          [0.035, 1.47],
          [0.035, 1.49],
          [0.031, 1.5],
          [0.0295, 1.57],
          [0.032, 1.585],
          [0.0345, 1.6],
          [0.0345, 1.615],
          [0.03, 1.63],
          [0.02, 1.64],
          [0, 1.645],
        ],
        10,
      ),
    );
    [1, -1].forEach((s) => add('metal', skw_xf(new THREE.BoxGeometry(0.005, 0.17, 0.013), s * 0.0295, 1.39, 0)));
    if (dr) {
      const eu = skw_interp([
        [1.57, 0.16],
        [1.59, 0.2],
        [1.68, 0.218],
        [1.78, 0.222],
        [1.88, 0.21],
        [1.95, 0.175],
      ]);
      add(
        'metal',
        skw_plate(
          [
            [-0.025, 1.62],
            [0.04, 1.63],
            [0.1, 1.6],
            [0.16, 1.57],
            [0.2, 1.59],
            [0.218, 1.68],
            [0.222, 1.78],
            [0.21, 1.88],
            [0.175, 1.95],
            [0.12, 1.915],
            [0.06, 1.9],
            [0.02, 1.94],
            [-0.025, 1.94],
            [-0.03, 1.84],
            [-0.06, 1.8],
            [-0.12, 1.76],
            [-0.175, 1.67],
            [-0.12, 1.715],
            [-0.06, 1.735],
            [-0.03, 1.72],
          ],
          [
            [
              [0.105, 1.735],
              [0.125, 1.755],
              [0.13, 1.78],
              [0.12, 1.805],
              [0.1, 1.81],
              [0.085, 1.79],
              [0.085, 1.76],
            ],
          ],
          0.026,
          (u, v) => {
            let f = 1 - 0.7 * skw_ss(0.03, 0.09, Math.abs(u));
            if (u > 0.05) f = Math.min(f, 0.1 + 0.2 * skw_ss(0, 0.035, eu(v) - u));
            if (u < -0.1) f *= 1 - 0.5 * skw_ss(-0.1, -0.17, u);
            return f;
          },
          0.003,
        ),
      );
      const ys = [1.9, 1.95, 2.02, 2.1, 2.17, 2.23, 2.27, 2.3],
        ws = [0.016, 0.022, 0.022, 0.019, 0.015, 0.01, 0.005, 0],
        ts = [0.01, 0.011, 0.01, 0.009, 0.007, 0.005, 0.003, 0];
      add(
        'metal',
        skw_blade(
          ys.map((y, i) => [y, skw_secSpear(ws[i], ts[i])]),
          0.025,
          1.9,
          2.3,
        ),
      );
    } else {
      const eu = skw_interp([
        [1.625, 0.028],
        [1.67, 0.05],
        [1.76, 0.072],
        [1.86, 0.084],
        [1.96, 0.083],
        [2.06, 0.072],
        [2.15, 0.052],
        [2.23, 0.027],
        [2.3, -0.004],
      ]);
      add(
        'metal',
        skw_plate(
          [
            [-0.024, 1.625],
            [0.028, 1.625],
            [0.05, 1.67],
            [0.072, 1.76],
            [0.084, 1.86],
            [0.083, 1.96],
            [0.072, 2.06],
            [0.052, 2.15],
            [0.027, 2.23],
            [-0.004, 2.3],
            [-0.012, 2.245],
            [-0.02, 2.13],
            [-0.026, 2.0],
            [-0.03, 1.88],
            [-0.034, 1.8],
            [-0.05, 1.79],
            [-0.088, 1.815],
            [-0.06, 1.77],
            [-0.036, 1.735],
            [-0.028, 1.68],
          ],
          null,
          0.018,
          (u, v) => {
            let f = 0.14 + 0.86 * skw_ss(0, 0.055, eu(v) - u);
            if (u < -0.035) f *= 1 - 0.5 * skw_ss(-0.035, -0.088, u);
            return f;
          },
          0.0025,
        ),
      );
    }
  }
  return Object.keys(P).map((k) => ({ g: skw_merge(P[k]), m: M[k] }));
}
function makeTorchWeapon() {
  const g = new THREE.Group(),
    wood = new THREE.MeshStandardMaterial({
      color: 0x5a3a1e,
      map: skw_woodT(),
      bumpMap: skw_woodT(),
      bumpScale: 0.002,
      roughness: 0.8,
    }),
    cloth = new THREE.MeshStandardMaterial({
      color: 0x080605,
      roughness: 1,
      emissive: 0xff4a10,
      emissiveIntensity: 0.04,
    }),
    iron = new THREE.MeshStandardMaterial({ color: 0x4e4a45, metalness: 0.75, roughness: 0.5 });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.024, 1.05, 9), wood);
  sh.position.y = 0.2;
  const wr = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.046, 0.2, 10), cloth);
  wr.position.y = 0.8;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.036, 0.05, 10), iron);
  cup.position.y = 0.69;
  const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 9), iron);
  bd.position.y = -0.12;
  g.add(sh, wr, cup, bd);
  const fl = makeFlame(0.8, { n: 32, smoke: 10 });
  fl.position.y = 0.9;
  g.add(fl);
  g.userData.flame = fl;
  return g;
}
function makeWeapon(id) {
  if (WEAP[id].k === 'torch') return makeTorchWeapon();
  const W = SKW_W[id] || (SKW_W[id] = skw_buildWeapon(id)),
    g = new THREE.Group();
  for (const p of W) g.add(new THREE.Mesh(p.g, p.m));
  return g;
}

function makeChest() {
  const g = new THREE.Group(),
    wood = mc(0x6a4022),
    iron = mc(0x3a3a3e, { metalness: 0.6, roughness: 0.5 }),
    gold = mc(0xd8a840, { metalness: 0.8, roughness: 0.3 });
  g.add(put(bx(0.9, 0.5, 0.6, wood), 0, 0.25, 0));
  const lid = new THREE.Group();
  lid.position.set(0, 0.5, -0.3);
  g.add(lid);
  const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10, 1, false, 0, PI), wood);
  lm.rotation.z = PI / 2;
  lm.position.z = 0.3;
  lid.add(lm);
  [-0.3, 0.3].forEach((x) => {
    g.add(put(bx(0.06, 0.52, 0.62, iron), x, 0.25, 0));
    const bnd = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 10, 1, false, 0, PI), iron);
    bnd.rotation.z = PI / 2;
    bnd.position.set(x, 0, 0.3);
    lid.add(bnd);
  });
  g.add(put(bx(0.14, 0.16, 0.05, gold), 0, 0.44, 0.31));
  const gl = new THREE.Sprite(itemGlowMat);
  gl.scale.set(1.6, 1.6, 1);
  gl.position.y = 0.6;
  g.add(gl);
  mergeStatic(g, [lid]);
  return { g, lid, gl };
}
// shape: 'triangle' | 'circle' | 'diamond' so the gem levers never rely on colour alone
function makeLever(gemC, shape) {
  const g = new THREE.Group();
  g.add(put(bx(0.36, 0.5, 0.08, mc(0x5a554e)), 0, 0, 0.04));
  const piv = new THREE.Group();
  piv.position.z = 0.1;
  g.add(piv);
  piv.add(put(cyl(0.025, 0.03, 0.5, mc(0x2e2e32, { metalness: 0.6, roughness: 0.5 })), 0, 0.25, 0));
  const gem = new THREE.Mesh(
    shape === 'triangle'
      ? new THREE.ConeGeometry(0.085, 0.15, 3)
      : shape === 'diamond'
        ? new THREE.OctahedronGeometry(0.085)
        : new THREE.SphereGeometry(0.065, 10, 8),
    new THREE.MeshStandardMaterial({ color: gemC, emissive: gemC, emissiveIntensity: 0.7, roughness: 0.3 }),
  );
  gem.position.y = 0.52;
  piv.add(gem);
  piv.rotation.x = 0.55;
  mergeStatic(g, [piv]);
  return { g, piv };
}
function makeAltar(tex) {
  const g = new THREE.Group(),
    st = mc(0x6e675c);
  g.add(put(cyl(0.32, 0.42, 0.95, st, 8), 0, 0.475, 0));
  g.add(put(bx(0.8, 0.12, 0.8, st), 0, 1.0, 0));
  g.add(put(bx(0.92, 0.1, 0.92, st), 0, 0.05, 0));
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
  );
  sp.scale.set(0.75, 0.75, 1);
  sp.position.y = 1.6;
  g.add(sp);
  g.userData.sp = sp;
  mergeStatic(g);
  return g;
}
function makeRelic(id) {
  const c = RELICS[id].c,
    m = new THREE.MeshStandardMaterial({
      color: c,
      emissive: c,
      emissiveIntensity: 0.6,
      roughness: 0.35,
      metalness: 0.3,
    });
  const geo =
    id === 'sun'
      ? new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16)
      : id === 'moon'
        ? new THREE.TorusGeometry(0.12, 0.04, 8, 16, PI * 1.3)
        : id === 'star'
          ? new THREE.OctahedronGeometry(0.15)
          : new THREE.IcosahedronGeometry(0.13, 0);
  const o = new THREE.Mesh(geo, m);
  if (id === 'sun') o.rotation.x = PI / 2;
  const g = new THREE.Group();
  g.add(o);
  return g;
}
function makeShrine(n) {
  const g = new THREE.Group(),
    st = mc(0x6e675c),
    dk = mc(0x4a443c);
  g.add(put(bx(2.0, 0.85, 0.7, st), 0, 0.425, 0.4));
  g.add(put(bx(2.2, 0.1, 0.85, dk), 0, 0.9, 0.42));
  const sockets = [];
  for (let j = 0; j < n; j++) {
    const x = (j - (n - 1) / 2) * 0.5;
    g.add(put(cyl(0.15, 0.17, 0.06, mc(0x2a2622), 12), x, 0.98, 0.42));
    sockets.push(x);
  }
  const tab = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 1.0, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x9a9080, roughness: 0.8, emissive: 0x1a4a60, emissiveMap: runeTexC }),
  );
  tab.position.set(0, 1.75, 0.06);
  g.add(tab);
  g.userData.sockets = sockets;
  mergeStatic(g);
  return g;
}
function makeGear3D(r, col) {
  const g = new THREE.Group(),
    m = mc(col || 0xb08a3a, { metalness: 0.7, roughness: 0.4 });
  g.add(put(cyl(r * 0.84, r * 0.84, 0.06, m, 20), 0, 0, 0, PI / 2));
  const n = Math.max(8, Math.round(r * 36));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * PI * 2,
      t = bx(r * 0.22, r * 0.2, 0.06, m);
    t.position.set(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, 0);
    t.rotation.z = a;
    g.add(t);
  }
  g.add(put(cyl(r * 0.22, r * 0.22, 0.09, mc(0x3a2a1a), 10), 0, 0, 0, PI / 2));
  mergeStatic(g); // the teeth and the disc: one draw call
  return g;
}
const mosaicURL = (pic) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" width="300" height="200">' +
      MOSAICS[pic].s +
      '</svg>',
  );
function muralTex(pz, solved) {
  const cv = document.createElement('canvas');
  cv.width = 300;
  cv.height = 200;
  const x = cv.getContext('2d');
  x.fillStyle = '#2a241e';
  x.fillRect(0, 0, 300, 200);
  const tex = new THREE.CanvasTexture(cv);
  curTex.push(tex);
  const img = new Image();
  img.onload = () => {
    x.globalAlpha = solved ? 1 : 0.38;
    x.drawImage(img, 0, 0, 300, 200);
    x.globalAlpha = 1;
    const cw = 300 / pz.cols,
      ch = 200 / pz.rows;
    if (!solved) {
      x.fillStyle = 'rgba(20,16,12,.82)';
      for (let r = 0; r < pz.rows; r++)
        for (let c = 0; c < pz.cols; c++) if ((r + c) % 2 === 0) x.fillRect(c * cw + 3, r * ch + 3, cw - 6, ch - 6);
    }
    x.strokeStyle = solved ? 'rgba(30,22,14,.55)' : 'rgba(10,8,6,.9)';
    x.lineWidth = solved ? 2 : 5;
    for (let c = 1; c < pz.cols; c++) {
      x.beginPath();
      x.moveTo(c * cw, 0);
      x.lineTo(c * cw, 200);
      x.stroke();
    }
    for (let r = 1; r < pz.rows; r++) {
      x.beginPath();
      x.moveTo(0, r * ch);
      x.lineTo(300, r * ch);
      x.stroke();
    }
    tex.needsUpdate = true;
  };
  img.src = mosaicURL(pz.pic);
  return tex;
}
const RELIC_SVG = {
  sun: '<circle cx="20" cy="20" r="8" fill="#ffc23a"/><g stroke="#ffc23a" stroke-width="3" stroke-linecap="round"><path d="M20 3v5M20 32v5M3 20h5M32 20h5M8 8l3.5 3.5M28.5 28.5L32 32M8 32l3.5-3.5M28.5 11.5L32 8"/></g>',
  moon: '<path d="M26 5a15 15 0 1 0 9 22a12 12 0 1 1-9-22z" fill="#cfe0ff"/>',
  star: '<path d="M20 3l4.5 11.5L36 16l-9 7.5L30 36l-10-6.5L10 36l3-12.5L4 16l11.5-1.5z" fill="#8af0ff"/>',
  ember:
    '<path d="M20 36c-8 0-12-6-11-12c1-5 5-7 5-12c4 2 6 6 6 9c1-3 3-5 3-9c5 4 8 9 8 14c0 6-4 10-11 10z" fill="#ff5a24"/><path d="M20 34c-3 0-5-2-4.5-5c.5-2 2.5-3 3-5c2 2 5 4 5 6.5c0 2-1.5 3.5-3.5 3.5z" fill="#ffd25a"/>',
};
const relicIcon = (id) => `<svg viewBox="0 0 40 40" aria-hidden="true">${RELIC_SVG[id]}</svg>`;
function gearPath(r) {
  const n = Math.max(8, Math.round(r / 2.4)),
    s = (PI * 2) / n,
    ri0 = r * 0.8;
  let d = '';
  for (let k = 0; k < n; k++) {
    const a = k * s;
    [
      [a, ri0],
      [a + s * 0.18, r],
      [a + s * 0.45, r],
      [a + s * 0.63, ri0],
    ].forEach(([b, q], j) => {
      d += (k || j ? 'L' : 'M') + (Math.cos(b) * q).toFixed(1) + ' ' + (Math.sin(b) * q).toFixed(1);
    });
  }
  return d + 'Z';
}
const gearSVG = (r, fill) =>
  `<circle r="${r + 1}" fill="transparent"/><path d="${gearPath(r)}" fill="${fill || '#c09a48'}" stroke="#5a4020" stroke-width="1.2"/><circle r="${(r * 0.26).toFixed(1)}" fill="#3a2a1a"/><circle r="${(r * 0.5).toFixed(1)}" fill="none" stroke="#7a5a28" stroke-width="1.2"/>`;
function makeSconce(lit) {
  const g = new THREE.Group(),
    iron = mc(0x23201e, { metalness: 0.6, roughness: 0.5 });
  g.add(put(bx(0.16, 0.34, 0.05, iron), 0, 0, 0.025));
  g.add(put(bx(0.05, 0.05, 0.3, iron), 0, -0.1, 0.17));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 4, 10), iron);
  ring.rotation.x = PI / 2;
  ring.position.set(0, -0.08, 0.3);
  g.add(ring);
  const stick = put(cyl(0.035, 0.028, 0.5, mc(0x4a2e18)), 0, 0.08, 0.32, 0.22);
  g.add(stick);
  const fl = makeFlame(1);
  fl.position.set(0, 0.36, 0.38);
  g.add(fl);
  mergeStatic(g, [stick]);
  fl.visible = lit;
  stick.visible = lit;
  return { g, flame: fl, stick };
}
function makeGate(K) {
  const g = new THREE.Group(),
    iron = mc(0x2a2a2e, { metalness: 0.7, roughness: 0.45 });
  for (let i = 0; i < 7; i++) {
    g.add(put(bx(0.1, WH, 0.1, iron), 0, WH / 2, -1.65 + i * 0.55));
    g.add(put(cone(0.07, 0.25, iron, 4), 0, -0.1, -1.65 + i * 0.55, PI));
  }
  for (let j = 0; j < 4; j++) g.add(put(bx(0.08, 0.08, TILE, iron), 0, 0.55 + j * 1.0, 0));
  g.add(put(bx(0.16, 0.34, TILE, mc(0x3a2e22)), -0.05, 3.55, 0));
  const seals = [];
  for (let i = 0; i < K; i++) {
    const m = new THREE.MeshStandardMaterial({ color: 0x3a1010, emissive: 0x220000, roughness: 0.3 });
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), m);
    s.position.set(-0.18, 3.55, (i - (K - 1) / 2) * 0.6);
    g.add(s);
    seals.push(s);
  }
  mergeStatic(g, seals);
  return { g, seals };
}
function makePortal() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.22, 8, 28), mc(0x4a453e));
  g.add(ring);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    g.add(put(bx(0.3, 0.3, 0.5, mc(0x5a554c)), Math.cos(a) * 1.55, Math.sin(a) * 1.55, 0, 0, 0, a));
  }
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.32, 40),
    new THREE.MeshBasicMaterial({
      map: swirlTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0,
      fog: false,
    }),
  );
  g.add(disc);
  mergeStatic(g, [disc]);
  return { g, disc };
}
function makeItemModel(it) {
  const g = new THREE.Group();
  if (it.k === 'weapon') {
    const w = makeWeapon(it.id);
    w.rotation.z = PI / 2;
    w.position.set(0.55, 0.05, 0);
    w.scale.setScalar(0.85);
    g.add(w);
  } else if (it.k === 'gear') {
    const G = GEAR[it.id];
    if (G.s === 'head')
      g.add(
        put(
          new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 10, 8, 0, PI * 2, 0, PI * 0.5),
            mc(it.id.indexOf('helm') >= 0 ? 0x9aa0a8 : it.id === 'elven_hood' ? 0x1d1c21 : 0x6a4428, {
              metalness: it.id.indexOf('helm') >= 0 ? 0.6 : 0,
            }),
          ),
          0,
          0.02,
          0,
        ),
      );
    else if (G.s === 'feet') {
      g.add(put(bx(0.16, 0.22, 0.3, mc(G.c || 0x3a2616)), -0.12, 0.11, 0));
      g.add(put(bx(0.16, 0.22, 0.3, mc(G.c || 0x3a2616)), 0.12, 0.11, 0.05, 0, 0.3));
    } else {
      g.add(put(bx(0.6, 0.12, 0.45, mc(G.c || 0x6a5a3a)), 0, 0.06, 0));
      g.add(put(bx(0.5, 0.1, 0.38, mc(G.c || 0x6a5a3a)), 0, 0.16, 0, 0, 0.3));
    }
  } else if (it.k === 'potion') {
    const m = mc(it.id === 'greater' ? 0x6a1aff : 0xd0201a, { roughness: 0.2, metalness: 0.1 });
    g.add(put(sph(0.14, m, 10, 8), 0, 0.15, 0));
    g.add(put(cyl(0.045, 0.05, 0.14, m), 0, 0.32, 0));
    g.add(put(cyl(0.05, 0.05, 0.05, mc(0x8a6a3a)), 0, 0.41, 0));
  } else if (it.k === 'torch') {
    g.add(put(cyl(0.035, 0.03, 0.6, mc(0x4a2e18)), 0, 0.05, 0, 0, 0, PI / 2));
    g.add(put(cyl(0.05, 0.045, 0.13, mc(0x2a1a0e)), -0.3, 0.05, 0, 0, 0, PI / 2));
  } else if (it.k === 'coins') {
    const gold = mc(0xe0b040, { metalness: 0.85, roughness: 0.3 });
    for (let i = 0; i < 6; i++)
      g.add(
        put(
          cyl(0.08, 0.08, 0.025, gold, 10),
          ((i % 3) - 1) * 0.13,
          0.015 + Math.floor(i / 3) * 0.03,
          i > 2 ? 0.08 : -0.04,
        ),
      );
  } else if (it.k === 'relic') {
    const o = makeRelic(it.id);
    o.position.y = 0.32;
    o.scale.setScalar(1.4);
    g.add(o);
  } else {
    g.add(put(cyl(0.06, 0.06, 0.4, mc(0xe8dcc0), 10), 0, 0.07, 0, 0, 0, PI / 2));
    g.add(put(bx(0.05, 0.08, 0.13, mc(0x8a2020)), 0, 0.07, 0));
  }
  const gl = new THREE.Sprite(itemGlowMat);
  gl.scale.set(1.1, 1.1, 1);
  gl.position.y = 0.25;
  g.add(gl);
  mergeStatic(g);
  return g;
}
