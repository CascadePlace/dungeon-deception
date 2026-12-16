/*@@LOOK2*/
/* ---- look 2, The Blackened Keep: the burnt interior of a half-timbered keep. Charred oak posts, beams and braces frame cracked,
   smoke-stained lime plaster (with daub fallen away to the wattle); carved linenfold oak wainscot below a moulded rail;
   wide worn oak floorboards scorched and drifted with ash; a joisted timber ceiling. All sizes in metres. ---- */
const KP2 = {
  pw: 0.16,
  c0: 1.12,
  c1: 1.32,
  g0: 2.5,
  g1: 2.68,
  tp: 3.78,
  st: 0.11,
  bw: 0.25,
  r0: 0.22,
  r1: 0.92,
  sw: 0.1,
  np: 4,
  bev: 0.07,
  bay: 0.975,
  dPl: 0.12,
  dGt: 0.012,
  dSt: 0.004,
  dBr: 0.02,
  dCt: 0.05,
  dFr: 0.025,
  dFd: 0.06,
  dRs: 0.035,
  dBot: 0.008,
};
// wainscot panel openings along the face (u from -2 to 2)
KP2.pan = (() => {
  const K = KP2,
    w = (2 * (2 - K.pw) - (K.np - 1) * K.sw) / K.np,
    o = [];
  let u = K.pw - 2;
  for (let i = 0; i < K.np; i++) {
    o.push([u, u + w]);
    u += w + K.sw;
  }
  return o;
})();
let kp2Bump = null;
function kp2CA(bump, r, g, b, a, h) {
  return bump ? `rgba(${h},${h},${h},${a})` : `rgba(${r},${g},${b},${a})`;
}
// a lower-bay brace as [u,h] corners: outer-bottom, inner-bottom, inner-top, outer-top
function kp2Brace(s) {
  const K = KP2,
    A = 2 - K.pw;
  return [
    [s * A, K.c1],
    [s * (A - K.bw), K.c1],
    [s * K.st, K.g0],
    [s * (K.st + K.bw), K.g0],
  ];
}
// fine noise, tiled from a 256 px pattern (much cheaper than grain() on a 1024 canvas)
function kp2Noise(x, w, h, amt, seed) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const n = c.getContext('2d'),
    d = n.createImageData(256, 256),
    a = d.data,
    r = mulberry(seed);
  for (let i = 0; i < a.length; i += 4) {
    const v = r() < 0.5 ? 0 : 255;
    a[i] = a[i + 1] = a[i + 2] = v;
    a[i + 3] = (r() * amt) | 0;
  }
  n.putImageData(d, 0, 0);
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = x.createPattern(c, 'repeat');
  x.fillRect(0, 0, w, h);
  x.restore();
}
// one oak member in a local frame [0,L]x[0,T] with the grain running along L; ch = how charred (0..1)
function kp2Wood(x, L, T, rr, ch, bump, tone, lo) {
  const b = tone || [58, 40, 26],
    C = (r, g, bb, a, h) => kp2CA(bump, r, g, bb, a, h),
    stp = lo ? 44 : 28;
  x.fillStyle = bump ? 'rgb(128,128,128)' : `rgb(${b[0]},${b[1]},${b[2]})`;
  x.fillRect(0, 0, L, T);
  for (let i = 0, n = ((lo ? 1 : 2) + T / 7) | 0; i < n; i++) {
    const y = rr() * T,
      w = 2 + rr() * 8;
    x.fillStyle =
      rr() < 0.5 ? C(18, 11, 7, 0.22, 104) : C((b[0] * 1.7) | 0, (b[1] * 1.7) | 0, (b[2] * 1.6) | 0, 0.16, 150);
    x.fillRect(0, y, L, w);
  }
  for (let i = 0, n = lo ? (3 + T / 6) | 0 : (4 + T / 3.2) | 0; i < n; i++) {
    const y = rr() * T,
      amp = 0.6 + rr() * 2.6,
      fq = 0.006 + rr() * 0.02,
      ph = rr() * 6.3,
      dk = rr() < 0.72;
    x.strokeStyle = dk
      ? C(14, 9, 6, 0.5, 62)
      : C(Math.min(255, b[0] * 2), Math.min(255, b[1] * 2), Math.min(255, b[2] * 2), 0.22, 172);
    x.lineWidth = 0.6 + rr() * 1.4;
    x.beginPath();
    x.moveTo(0, y + Math.sin(ph) * amp);
    for (let s = stp; s < L + stp + 2; s += stp) x.lineTo(s, y + Math.sin(s * fq + ph) * amp);
    x.stroke();
  }
  if (rr() < 0.55) {
    const kx = (0.15 + 0.7 * rr()) * L,
      ky = T * (0.25 + rr() * 0.5),
      kr = 1.5 + rr() * Math.min(8, T * 0.14);
    x.strokeStyle = C(12, 8, 5, 0.45, 58);
    x.lineWidth = 1;
    for (let j = 3; j > 0; j--) {
      x.beginPath();
      x.ellipse(kx, ky, kr * j * 1.7, kr * j * 0.6, 0, 0, 7);
      x.stroke();
    }
    x.fillStyle = C(10, 6, 4, 0.85, 40);
    x.beginPath();
    x.ellipse(kx, ky, kr, kr * 0.65, 0, 0, 7);
    x.fill();
  }
  for (let i = 0, n = (rr() * 3) | 0; i < n; i++) {
    const y = T * (0.15 + rr() * 0.7),
      x0 = rr() * L * 0.7,
      len = L * (0.1 + rr() * 0.3);
    x.strokeStyle = C(6, 4, 3, 0.8, 25);
    x.lineWidth = 1 + rr() * 1.4;
    x.beginPath();
    x.moveTo(x0, y);
    x.quadraticCurveTo(x0 + len / 2, y + (rr() - 0.5) * 4, x0 + len, y + (rr() - 0.5) * 3);
    x.stroke();
  }
  // charring: blackened zones cracked into alligator blocks
  for (let zi = 0, nz = Math.round((ch * L) / 120); zi < nz; zi++) {
    const zx = rr() * L,
      zl = 50 + rr() * Math.min(260, L * 0.6),
      g = x.createLinearGradient(zx - zl / 2, 0, zx + zl / 2, 0);
    g.addColorStop(0, C(9, 7, 6, 0, 128));
    g.addColorStop(0.25, C(11, 9, 8, 0.86, 96));
    g.addColorStop(0.75, C(11, 9, 8, 0.86, 96));
    g.addColorStop(1, C(9, 7, 6, 0, 128));
    x.fillStyle = g;
    x.fillRect(Math.max(0, zx - zl / 2), 0, Math.min(L, zx + zl / 2) - Math.max(0, zx - zl / 2), T);
    const c0 = Math.max(0, zx - zl * 0.3),
      c1 = Math.min(L - 6, zx + zl * 0.3);
    x.strokeStyle = C(0, 0, 0, 0.9, 18);
    x.lineWidth = 1.2;
    x.beginPath();
    for (let cx = c0; cx < c1; cx += 7 + rr() * 9) {
      let yy = 0,
        xx = cx;
      x.moveTo(xx, 0);
      while (yy < T) {
        yy += 4 + rr() * 6;
        xx += (rr() - 0.5) * 4;
        x.lineTo(xx, yy);
      }
    }
    x.stroke();
    x.beginPath();
    for (let yy = 3 + rr() * 5; yy < T; yy += 5 + rr() * 7) {
      let xx = c0 + rr() * 8;
      while (xx < c1) {
        const l = 6 + rr() * 14,
          j = (rr() - 0.5) * 2;
        x.moveTo(xx, yy + j);
        x.lineTo(xx + l, yy + j);
        xx += l + 3 + rr() * 8;
      }
    }
    x.stroke();
    if (!bump) {
      x.fillStyle = 'rgba(70,66,62,.16)';
      x.fillRect(c0, 0, c1 - c0, T * 0.3);
    }
  }
  if (!bump) {
    const g = x.createLinearGradient(0, 0, 0, T),
      e = Math.min(0.45, 6 / T);
    g.addColorStop(0, 'rgba(0,0,0,.55)');
    g.addColorStop(e, 'rgba(0,0,0,0)');
    g.addColorStop(1 - e, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.6)');
    x.fillStyle = g;
    x.fillRect(0, 0, L, T);
  }
}

// Wall tile: every side face carries a half-timbered frame in relief. Half-posts at both tile edges pair with the neighbour's into one
// heavy post; plaster infill sits 12 cm back; carved fielded wainscot below a moulded rail. Edges of each face are flush with the
// tile boundary, so neighbouring tiles close up. UVs project each face onto the 4x4 m texture (side faces sample into their own timber).
function kp2Geo() {
  const K = KP2,
    A = 2 - K.pw,
    P = [],
    UV = [],
    NS = [
      [0, 0, -1],
      [0, 0, 1],
      [1, 0, 0],
      [-1, 0, 0],
    ];
  for (let fi = 0; fi < 4; fi++) {
    const n = NS[fi],
      rt = [n[2], 0, -n[0]],
      m = fi < 2 ? 1 : -1; // m mirrors the art on the x faces for variety
    const pos = (u, h, d) => [n[0] * (2 - d) + rt[0] * u, h - 2, n[2] * (2 - d) + rt[2] * u];
    // c: four [u,h,depth] corners; su,sh: in-plane normal of a side face (uv slides into the member); d0: depth of the member front; wn: wanted normal [u,h,out]
    const q = (c, su, sh, d0, wn) => {
      const p = c.map((v) => pos(v[0], v[1], v[2])),
        t = c.map((v) => {
          const s = v[2] - d0;
          return [(m * (v[0] - su * s) + 2) / 4, (v[1] - sh * s) / 4];
        }),
        W = [n[0] * wn[2] + rt[0] * wn[0], wn[1], n[2] * wn[2] + rt[2] * wn[0]],
        a = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]],
        b = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]],
        cx = a[1] * b[2] - a[2] * b[1],
        cy = a[2] * b[0] - a[0] * b[2],
        cz = a[0] * b[1] - a[1] * b[0],
        o = cx * W[0] + cy * W[1] + cz * W[2] < 0 ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3];
      for (const i of o) {
        P.push(p[i][0], p[i][1], p[i][2]);
        UV.push(t[i][0], t[i][1]);
      }
    };
    const F = (u0, u1, h0, h1, d) =>
        q(
          [
            [u0, h0, d],
            [u1, h0, d],
            [u1, h1, d],
            [u0, h1, d],
          ],
          0,
          0,
          d,
          [0, 0, 1],
        ),
      H = (u0, u1, h, da, db, sh) =>
        q(
          [
            [u0, h, da],
            [u1, h, da],
            [u1, h, db],
            [u0, h, db],
          ],
          0,
          sh,
          da,
          [0, sh, 0],
        ),
      V = (u, h0, h1, da, db, su) =>
        q(
          [
            [u, h0, da],
            [u, h1, da],
            [u, h1, db],
            [u, h0, db],
          ],
          su,
          0,
          da,
          [su, 0, 0],
        ),
      E = (e0, e1, ci, da, db) => {
        let nu = e1[1] - e0[1],
          nh = -(e1[0] - e0[0]);
        const l = Math.hypot(nu, nh);
        nu /= l;
        nh /= l;
        if (nu * (ci[0] - e0[0]) + nh * (ci[1] - e0[1]) > 0) {
          nu = -nu;
          nh = -nh;
        }
        q(
          [
            [e0[0], e0[1], da],
            [e1[0], e1[1], da],
            [e1[0], e1[1], db],
            [e0[0], e0[1], db],
          ],
          nu,
          nh,
          da,
          [nu, nh, 0],
        );
      };
    // posts, plaster, top plate, girt, stud
    F(-2, -A, 0, 4, 0);
    F(A, 2, 0, 4, 0);
    V(-A, 0, 4, 0, K.dPl, 1);
    V(A, 0, 4, 0, K.dPl, -1);
    F(-A, A, K.c1, K.tp, K.dPl);
    F(-A, A, K.tp, 4, 0);
    H(-A, A, K.tp, 0, K.dPl, -1);
    F(-A, A, K.g0, K.g1, K.dGt);
    H(-A, A, K.g1, K.dGt, K.dPl, 1);
    H(-A, A, K.g0, K.dGt, K.dPl, -1);
    F(-K.st, K.st, K.c1, K.tp, K.dSt);
    V(-K.st, K.c1, K.tp, K.dSt, K.dPl, -1);
    V(K.st, K.c1, K.tp, K.dSt, K.dPl, 1);
    // braces rising from the posts to the head of the stud
    for (const s of [-1, 1]) {
      const b = kp2Brace(s),
        ci = [(b[0][0] + b[1][0] + b[2][0] + b[3][0]) / 4, (K.c1 + K.g0) / 2];
      q(
        b.map((v) => [v[0], v[1], K.dBr]),
        0,
        0,
        K.dBr,
        [0, 0, 1],
      );
      E(b[1], b[2], ci, K.dBr, K.dPl);
      E(b[3], b[0], ci, K.dBr, K.dPl);
    }
    // moulded cap rail: cove, front, bevel, top
    q(
      [
        [-A, K.c0, K.dFr],
        [A, K.c0, K.dFr],
        [A, K.c0 + 0.04, 0],
        [-A, K.c0 + 0.04, 0],
      ],
      0,
      0,
      0,
      [0, -1, 1],
    );
    F(-A, A, K.c0 + 0.04, K.c1 - 0.07, 0);
    q(
      [
        [-A, K.c1 - 0.07, 0],
        [A, K.c1 - 0.07, 0],
        [A, K.c1, K.dCt],
        [-A, K.c1, K.dCt],
      ],
      0,
      0,
      0,
      [0, 1, 1],
    );
    H(-A, A, K.c1, K.dCt, K.dPl, 1);
    // wainscot: skirting rail, top rail, stiles, fielded panels
    F(-A, A, 0, K.r0, K.dBot);
    H(-A, A, K.r0, K.dBot, K.dFd, 1);
    F(-A, A, K.r1, K.c0, K.dFr);
    H(-A, A, K.r1, K.dFr, K.dFd, -1);
    for (let i = 0; i < K.np - 1; i++) {
      const s0 = K.pan[i][1],
        s1 = K.pan[i + 1][0];
      F(s0, s1, K.r0, K.r1, K.dFr);
      V(s0, K.r0, K.r1, K.dFr, K.dFd, -1);
      V(s1, K.r0, K.r1, K.dFr, K.dFd, 1);
    }
    for (const [p0, p1] of K.pan) {
      const b = K.bev,
        h0 = K.r0,
        h1 = K.r1,
        d0 = K.dFd,
        d1 = K.dRs;
      F(p0 + b, p1 - b, h0 + b, h1 - b, d1);
      q(
        [
          [p0, h0, d0],
          [p1, h0, d0],
          [p1 - b, h0 + b, d1],
          [p0 + b, h0 + b, d1],
        ],
        0,
        0,
        0,
        [0, -1, 1],
      );
      q(
        [
          [p0, h1, d0],
          [p1, h1, d0],
          [p1 - b, h1 - b, d1],
          [p0 + b, h1 - b, d1],
        ],
        0,
        0,
        0,
        [0, 1, 1],
      );
      q(
        [
          [p0, h0, d0],
          [p0, h1, d0],
          [p0 + b, h1 - b, d1],
          [p0 + b, h0 + b, d1],
        ],
        0,
        0,
        0,
        [-1, 0, 1],
      );
      q(
        [
          [p1, h0, d0],
          [p1, h1, d0],
          [p1 - b, h1 - b, d1],
          [p1 - b, h0 + b, d1],
        ],
        0,
        0,
        0,
        [1, 0, 1],
      );
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// Wall art, laid out to match kp2Geo (u -> x, height -> y, 256 px per metre). bump=true paints a grey height map with the same randomness.
function kp2WallPaint(x, bump, seed) {
  const K = KP2,
    r = mulberry(seed),
    A = 2 - K.pw,
    P = 256,
    X = (u) => (u + 2) * P,
    Y = (h) => (4 - h) * P,
    C = (rr, g, b, a, h) => kp2CA(bump, rr, g, b, a, h),
    sd = () => (r() * 1e9) | 0;
  const blob = (cx, cy, rx, ry, c, a, h) => {
    x.save();
    x.translate(cx, cy);
    x.scale(1, ry / rx);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, C(c[0], c[1], c[2], a, h));
    g.addColorStop(1, C(c[0], c[1], c[2], 0, h));
    x.fillStyle = g;
    x.fillRect(-rx, -rx, 2 * rx, 2 * rx);
    x.restore();
  };
  const poly = (pts) => {
    x.beginPath();
    pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.closePath();
  };
  // lime plaster, mottled
  x.fillStyle = bump ? 'rgb(128,128,128)' : 'rgb(146,137,121)';
  x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 240; i++) {
    const cx = r() * 1024,
      cy = r() * 720,
      rd = 10 + r() * 60,
      ry = rd * (0.6 + r() * 0.8),
      dk = r() < 0.5,
      a = 0.05 + r() * 0.12;
    blob(cx, cy, rd, ry, dk ? [84, 76, 64] : [200, 192, 172], a, dk ? 100 : 156);
  }
  // daub fallen away, showing the woven wattle behind
  for (const s of [
    [-1, 3.23, 0.3],
    [1, 3.23, 0.3],
    [-1.3, 2.15, 0.17],
    [1.3, 2.15, 0.17],
    [-0.6, 1.62, 0.14],
    [0.6, 1.62, 0.14],
  ]) {
    if (r() > 0.36) continue;
    const cx = X(s[0] + (r() - 0.5) * 0.3),
      cy = Y(s[1] + (r() - 0.5) * 0.16),
      rad = s[2] * (0.65 + r() * 0.45) * P,
      pts = [];
    for (let k = 0; k < 15; k++) {
      const a = (k / 15) * 6.283,
        q = rad * (0.55 + r() * 0.5);
      pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.8]);
    }
    x.save();
    poly(pts);
    x.clip();
    x.fillStyle = bump ? 'rgb(46,46,46)' : 'rgb(30,21,14)';
    x.fillRect(cx - rad - 20, cy - rad - 20, rad * 2 + 40, rad * 2 + 40);
    const st = [];
    for (let sx = cx - rad - 24 + r() * 20; sx < cx + rad + 24; sx += 36 + r() * 10) st.push(sx);
    for (const sx of st) {
      x.fillStyle = C(66, 47, 30, 1, 112);
      x.fillRect(sx - 4, cy - rad - 10, 8, rad * 2 + 20);
    }
    for (let wy = cy - rad, j = 0; wy < cy + rad; wy += 13, j++) {
      const ph = j & 1 ? 0 : PI;
      let first = true;
      x.beginPath();
      for (let wx = cx - rad - 24; wx <= cx + rad + 30; wx += 10) {
        const yy = wy + Math.sin(((wx - st[0]) / 40) * PI + ph) * 2.6;
        if (first) {
          x.moveTo(wx, yy);
          first = false;
        } else x.lineTo(wx, yy);
      }
      x.strokeStyle = C(12, 8, 5, 0.9, 40);
      x.lineWidth = 11;
      x.stroke();
      x.strokeStyle = C(88, 64, 40, 1, 176);
      x.lineWidth = 8;
      x.stroke();
    }
    poly(pts);
    x.strokeStyle = C(0, 0, 0, 0.55, 60);
    x.lineWidth = 12;
    x.stroke();
    x.restore();
    poly(pts);
    x.strokeStyle = C(196, 188, 170, 0.9, 180);
    x.lineWidth = 2.5;
    x.stroke();
  }
  // cracks in the plaster
  x.lineCap = 'round';
  x.lineJoin = 'round';
  for (let i = 0; i < 40; i++) {
    let cx = X(-A + r() * 2 * A),
      cy = Y(K.c1 + 0.05 + r() * (K.tp - K.c1 - 0.1)),
      a = r() * 6.283;
    const n = (4 + r() * 8) | 0,
      pts = [[cx, cy]];
    for (let k = 0; k < n; k++) {
      a += (r() - 0.5) * 1.3;
      const l = 8 + r() * 22;
      cx += Math.cos(a) * l;
      cy += Math.sin(a) * l;
      pts.push([cx, cy]);
    }
    const line = (dx, dy) => {
      x.beginPath();
      pts.forEach((p, k) => (k ? x.lineTo(p[0] + dx, p[1] + dy) : x.moveTo(p[0] + dx, p[1] + dy)));
      x.stroke();
    };
    x.strokeStyle = C(214, 204, 184, 0.32, 170);
    x.lineWidth = 1.3;
    line(0.9, 1.3);
    x.strokeStyle = C(24, 18, 13, 0.85, 28);
    x.lineWidth = 0.9 + r() * 1.3;
    line(0, 0);
  }
  // soot shadow gathered around every timber
  const tim = new Path2D(),
    rect = (u0, u1, h0, h1) => tim.rect(X(u0), Y(h1), X(u1) - X(u0), Y(h0) - Y(h1));
  rect(-2 - K.pw, -A, 0, 4);
  rect(A, 2 + K.pw, 0, 4);
  rect(-A, A, K.tp, 4);
  rect(-A, A, K.g0, K.g1);
  rect(-K.st, K.st, K.c1, K.tp);
  rect(-A, A, K.c0, K.c1);
  for (const s of [-1, 1]) {
    kp2Brace(s).forEach((v, i) => (i ? tim.lineTo(X(v[0]), Y(v[1])) : tim.moveTo(X(v[0]), Y(v[1]))));
    tim.closePath();
  }
  if (!bump) {
    x.save();
    x.translate(0, 4);
    x.strokeStyle = 'rgba(6,4,2,.16)';
    for (const w of [52, 38, 26, 16, 8]) {
      x.lineWidth = w;
      x.stroke(tim);
    }
    x.restore();
  }
  // the scorched oak frame
  const vert = (u0, u1, h0, h1, s, ch, tone) => {
      const x0 = X(u0),
        w = X(u1) - x0,
        y0 = Y(h1),
        hh = Y(h0) - y0;
      x.save();
      x.beginPath();
      x.rect(x0, y0, w, hh);
      x.clip();
      x.translate(x0 + w, y0);
      x.rotate(PI / 2);
      kp2Wood(x, hh, w, mulberry(s), ch, bump, tone);
      x.restore();
    },
    horz = (u0, u1, h0, h1, s, ch, tone) => {
      const x0 = X(u0),
        w = X(u1) - x0,
        y0 = Y(h1),
        hh = Y(h0) - y0;
      x.save();
      x.beginPath();
      x.rect(x0, y0, w, hh);
      x.clip();
      x.translate(x0, y0);
      kp2Wood(x, w, hh, mulberry(s), ch, bump, tone);
      x.restore();
    };
  const oak = [54, 37, 24],
    ps = sd();
  vert(-2 - K.pw, -2 + K.pw, 0, 4, ps, 0.55, oak);
  vert(2 - K.pw, 2 + K.pw, 0, 4, ps, 0.55, oak); // the same post at both edges, so neighbours join seamlessly
  horz(-A, A, K.tp, 4, sd(), 0.95, oak);
  horz(-A, A, K.g0, K.g1, sd(), 0.8, oak);
  vert(-K.st, K.st, K.c1, K.tp, sd(), 0.7, oak);
  for (const s of [-1, 1]) {
    const p = kp2Brace(s).map((v) => [X(v[0]), Y(v[1])]),
      bs = sd(),
      bx = (p[0][0] + p[1][0]) / 2,
      by = p[0][1],
      tx = (p[2][0] + p[3][0]) / 2,
      ty = p[2][1];
    x.save();
    poly(p);
    x.clip();
    x.translate(bx, by);
    x.rotate(Math.atan2(ty - by, tx - bx));
    x.translate(-40, -40);
    kp2Wood(x, Math.hypot(tx - bx, ty - by) + 80, 80, mulberry(bs), 0.75, bump, oak);
    x.restore();
    if (!bump) {
      x.save();
      poly(p);
      x.clip();
      x.strokeStyle = 'rgba(0,0,0,.6)';
      x.lineWidth = 9;
      x.stroke();
      x.restore();
    }
  }
  // moulded cap rail
  horz(-A, A, K.c0, K.c1, sd(), 0.12, [62, 41, 25]);
  x.fillStyle = C(150, 108, 66, 0.35, 190);
  x.fillRect(X(-A), Y(K.c1 - 0.07), X(A) - X(-A), 2.5);
  x.fillStyle = C(0, 0, 0, 0.6, 45);
  x.fillRect(X(-A), Y(K.c0 + 0.04) - 1, X(A) - X(-A), 3);
  // carved oak wainscot: rails, stiles and linenfold panels
  const wt = [68, 45, 27];
  horz(-A, A, 0, K.r0, sd(), 0.2, [58, 39, 24]);
  horz(-A, A, K.r1, K.c0, sd(), 0.08, wt);
  x.fillStyle = C(150, 108, 66, 0.3, 185);
  x.fillRect(X(-A), Y(K.r0), X(A) - X(-A), 2);
  for (let i = 0; i < K.np - 1; i++) vert(K.pan[i][1], K.pan[i + 1][0], K.r0, K.r1, sd(), 0.05, wt);
  const stops = [
    [0, 28, 18, 10, 60],
    [0.16, 88, 61, 36, 172],
    [0.34, 110, 77, 46, 214],
    [0.5, 62, 41, 23, 122],
    [0.6, 36, 23, 13, 72],
    [0.78, 100, 69, 40, 196],
    [1, 28, 18, 10, 60],
  ];
  for (const [p0, p1] of K.pan) {
    vert(p0, p1, K.r0, K.r1, sd(), 0, [62, 41, 24]);
    const x0 = X(p0),
      x1 = X(p1),
      y0 = Y(K.r1),
      y1 = Y(K.r0),
      b = K.bev * P,
      fx0 = x0 + b,
      fx1 = x1 - b,
      fy0 = y0 + b,
      fy1 = y1 - b;
    if (!bump) {
      x.fillStyle = 'rgba(255,226,180,.07)';
      poly([
        [x0, y0],
        [x1, y0],
        [fx1, fy0],
        [fx0, fy0],
      ]);
      x.fill();
      x.fillStyle = 'rgba(0,0,0,.32)';
      poly([
        [x0, y1],
        [x1, y1],
        [fx1, fy1],
        [fx0, fy1],
      ]);
      x.fill();
      x.fillStyle = 'rgba(0,0,0,.14)';
      poly([
        [x0, y0],
        [fx0, fy0],
        [fx0, fy1],
        [x0, y1],
      ]);
      x.fill();
      poly([
        [x1, y0],
        [fx1, fy0],
        [fx1, fy1],
        [x1, y1],
      ]);
      x.fill();
    }
    const nf = 5,
      fw = (fx1 - fx0) / nf,
      cp = Math.min(16, (fy1 - fy0) * 0.13);
    for (let f = 0; f < nf; f++) {
      const a = fx0 + f * fw,
        g = x.createLinearGradient(a, 0, a + fw, 0);
      stops.forEach((q) => g.addColorStop(q[0], C(q[1], q[2], q[3], 1, q[4])));
      x.fillStyle = g;
      x.fillRect(a, fy0 + cp, fw, fy1 - fy0 - 2 * cp);
      for (const [yy, dr] of [
        [fy0 + cp, -1],
        [fy1 - cp, 1],
      ]) {
        const eg = x.createLinearGradient(0, yy, 0, yy + dr * cp);
        eg.addColorStop(0, C(104, 73, 44, 1, 204));
        eg.addColorStop(1, C(36, 23, 13, 1, 70));
        x.fillStyle = eg;
        x.beginPath();
        x.moveTo(a, yy);
        x.quadraticCurveTo(a + fw / 2, yy + dr * cp * 1.9, a + fw, yy);
        x.closePath();
        x.fill();
        x.strokeStyle = C(14, 9, 5, 0.8, 40);
        x.lineWidth = 1.3;
        x.beginPath();
        x.moveTo(a + 1, yy);
        x.quadraticCurveTo(a + fw / 2, yy + dr * cp * 1.9, a + fw - 1, yy);
        x.stroke();
      }
    }
    x.strokeStyle = C(150, 110, 70, 0.28, 170);
    x.lineWidth = 1.2;
    x.strokeRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
    x.strokeStyle = C(8, 5, 3, 0.75, 45);
    x.lineWidth = 2.5;
    x.strokeRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
  }
  if (!bump) {
    // smoke blackening that rose to the ceiling, flame licks up from the rail, soot runs below the beams, ash on every ledge
    let g = x.createLinearGradient(0, 0, 0, Y(K.c1));
    g.addColorStop(0, 'rgba(6,4,3,.6)');
    g.addColorStop(0.55, 'rgba(6,4,3,.2)');
    g.addColorStop(1, 'rgba(6,4,3,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 1024, Y(K.c1));
    for (let i = 0; i < 4; i++) {
      const cx = X(-1.7 + r() * 3.4),
        base = Y(K.c1),
        hg = 240 + r() * 300,
        w = 60 + r() * 90;
      blob(cx, base - hg * 0.5, w, hg * 0.55, [8, 5, 3], 0.5, 0);
      blob(cx + (r() - 0.5) * 30, base - hg * 0.22, w * 0.5, hg * 0.28, [4, 3, 2], 0.4, 0);
    }
    for (let i = 0; i < 24; i++) {
      const sx = r() * 1024,
        sy = [Y(K.g0), Y(K.tp), Y(K.c0)][i % 3],
        len = 30 + r() * 150,
        sw = 2 + r() * 6;
      g = x.createLinearGradient(0, sy, 0, sy + len);
      g.addColorStop(0, 'rgba(10,7,5,.42)');
      g.addColorStop(1, 'rgba(10,7,5,0)');
      x.fillStyle = g;
      x.fillRect(sx, sy, sw, len);
    }
    for (let i = 0; i < 5; i++)
      blob(X(-1.8 + r() * 3.6), Y(K.c0) + 20 + r() * 60, 50 + r() * 70, 30 + r() * 40, [5, 3, 2], 0.45, 0);
    const AC = ['rgba(112,110,104,.5)', 'rgba(150,147,140,.6)', 'rgba(186,182,174,.55)', 'rgba(90,88,84,.7)'],
      ledge = (y0, y1) => {
        for (let i = 0; i < 240; i++) {
          if (i % 30 === 0) x.fillStyle = AC[(i / 30) & 3];
          const px = X(-A) + r() * (X(A) - X(-A)),
            py = y0 + Math.pow(r(), 2) * (y1 - y0),
            s = 0.8 + r() * 1.8;
          x.fillRect(px, py, s, s);
        }
      };
    ledge(Y(K.c1), Y(K.c1 - 0.07));
    ledge(Y(K.g1), Y(K.g1 - 0.035));
    ledge(Y(K.r0), Y(K.r0 - 0.025));
    kp2Noise(x, 1024, 1024, 34, seed + 1);
  } else kp2Noise(x, 512, 512, 40, seed + 2);
}

// wide worn oak boards (one repeat = 8 m), scorched black in places and drifted with ash
function kp2Floor(pal, seed) {
  const r = mulberry(seed),
    N = 24,
    BH = 1024 / N,
    sc = [],
    ash = [];
  for (let i = 0; i < 9; i++) sc.push([r() * 1024, r() * 1024, 60 + r() * 120]);
  for (let i = 0; i < 11; i++) ash.push([r() * 1024, r() * 1024, 40 + r() * 100]);
  const wrap = (W, cx, cy, rad, fn) => {
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++) {
        const px = cx + ox * W,
          py = cy + oy * W;
        if (px + rad < 0 || px - rad > W || py + rad < 0 || py - rad > W) continue;
        fn(px, py);
      }
  };
  const map = canvasTex(1024, 1024, (x) => {
    x.fillStyle = '#0a0705';
    x.fillRect(0, 0, 1024, 1024);
    for (let j = 0; j < N; j++) {
      const y0 = j * BH,
        bd = [];
      let xs = r() * 1024;
      const end = xs + 1024;
      while (end - xs > 1) {
        let L = 180 + r() * 340;
        if (end - xs - L < 140) L = end - xs;
        const s = (r() * 1e9) | 0,
          v = 0.62 + r() * 0.42,
          tone = [(86 * v) | 0, (67 * v) | 0, (50 * v) | 0],
          ch = r() < 0.16 ? 0.45 + r() * 0.6 : 0;
        bd.push([xs, L, s, tone, ch]);
        if (xs + L > 1024) bd.push([xs - 1024, L, s, tone, ch]);
        xs += L;
      }
      bd.sort((a, b) => a[0] - b[0]);
      x.save();
      x.beginPath();
      x.rect(0, y0 + 1.2, 1024, BH - 2.4);
      x.clip();
      for (const [bx, L, s, tone, ch] of bd) {
        x.save();
        x.translate(bx, y0 + 1.2);
        kp2Wood(x, L, BH - 2.4, mulberry(s), ch, false, tone, true);
        x.fillStyle = 'rgba(255,236,205,.05)';
        x.fillRect(0, BH * 0.3, L, BH * 0.35);
        x.restore();
      }
      x.fillStyle = 'rgba(8,6,5,.95)';
      for (const [bx] of bd) x.fillRect(bx - 1, y0, 2, BH);
      x.fillStyle = 'rgba(6,5,4,.9)';
      x.beginPath();
      for (const [bx, L] of bd)
        for (const nx of [bx + 10, bx + L - 10])
          for (const ny of [y0 + BH * 0.29, y0 + BH * 0.68]) {
            x.moveTo(nx + 2.5, ny);
            x.arc(nx, ny, 2.5, 0, 7);
          }
      x.fill();
      x.restore();
    }
    x.fillStyle = 'rgba(44,42,40,.2)';
    x.fillRect(0, 0, 1024, 1024); // a film of smoke and ash greys the oak
    sc.forEach(([cx, cy, rad], i) =>
      wrap(1024, cx, cy, rad * 1.4, (px, py) => {
        const rs = mulberry(seed + i * 77 + 5);
        for (let k = 0; k < 7; k++) {
          const ox = (rs() - 0.5) * rad * 1.3,
            oy = (rs() - 0.5) * rad * 0.5,
            rr = rad * (0.25 + rs() * 0.45),
            qx = px + ox,
            qy = py + oy,
            g = x.createRadialGradient(0, 0, 0, 0, 0, rr);
          g.addColorStop(0, 'rgba(5,4,3,.8)');
          g.addColorStop(0.5, 'rgba(8,6,4,.45)');
          g.addColorStop(1, 'rgba(8,6,4,0)');
          x.save();
          x.translate(qx, qy);
          x.scale(1.7, 0.8);
          x.fillStyle = g;
          x.fillRect(-rr, -rr, rr * 2, rr * 2);
          x.restore();
        }
        x.strokeStyle = 'rgba(0,0,0,.85)';
        x.lineWidth = 1.3;
        const core = rad * 0.42;
        x.beginPath();
        for (let k = 0, n = ((core * core) / 40) | 0; k < n; k++) {
          const a = rs() * 6.283,
            d = Math.sqrt(rs()) * core,
            qx = px + Math.cos(a) * d,
            qy = py + Math.sin(a) * d;
          x.moveTo(qx, qy - 4 - rs() * 5);
          x.lineTo(qx + (rs() - 0.5) * 3, qy + 4 + rs() * 5);
        }
        x.stroke();
      }),
    );
    ash.forEach(([cx, cy, rad], i) =>
      wrap(1024, cx, cy, rad, (px, py) => {
        const rs = mulberry(seed + i * 131 + 9),
          g = x.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, 'rgba(128,124,118,.55)');
        g.addColorStop(0.6, 'rgba(110,106,100,.25)');
        g.addColorStop(1, 'rgba(110,106,100,0)');
        x.fillStyle = g;
        x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
        const AC = ['rgba(12,10,8,.8)', 'rgba(100,97,90,.6)', 'rgba(150,146,138,.6)', 'rgba(196,192,184,.55)'];
        for (let k = 0, n = (rad * 1.4) | 0; k < n; k++) {
          if (k % 25 === 0) x.fillStyle = AC[(k / 25) & 3];
          const a = rs() * 6.283,
            d = rs() * rad,
            s = 0.8 + rs() * 2.2;
          x.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.8, s, s);
        }
      }),
    );
    kp2Noise(x, 1024, 1024, 30, seed + 3);
  });
  const rough = canvasTex(
    256,
    256,
    (x) => {
      x.fillStyle = 'rgb(198,198,198)';
      x.fillRect(0, 0, 256, 256);
      x.fillStyle = 'rgb(238,238,238)';
      for (let j = 0; j <= N; j++) x.fillRect(0, (j * 256) / N - 0.7, 256, 1.4);
      const spot = (c, list, k) =>
        list.forEach(([cx, cy, rad]) =>
          wrap(256, cx / 4, cy / 4, (rad * k) / 4, (px, py) => {
            const q = (rad * k) / 4,
              g = x.createRadialGradient(px, py, 0, px, py, q);
            g.addColorStop(0, `rgba(${c},${c},${c},.9)`);
            g.addColorStop(1, `rgba(${c},${c},${c},0)`);
            x.fillStyle = g;
            x.fillRect(px - q, py - q, q * 2, q * 2);
          }),
        );
      spot(236, sc, 1);
      spot(255, ash, 1);
    },
    false,
  );
  map.repeat.set(2, 2);
  rough.repeat.set(2, 2);
  return { map, rough };
}

// ceiling boards (along world z) on charred joists every half metre (along world x); one repeat = 8 m
function kp2Ceil(pal, seed) {
  return canvasTex(512, 512, (x) => {
    const r = mulberry(seed);
    x.fillStyle = '#0b0806';
    x.fillRect(0, 0, 512, 512);
    for (let i = 31; i >= 0; i--) {
      const v = 0.7 + r() * 0.5,
        s = (r() * 1e9) | 0;
      x.save();
      x.translate(i * 16 + 16, 0);
      x.rotate(PI / 2);
      kp2Wood(x, 512, 16, mulberry(s), 0.35, false, [(52 * v) | 0, (38 * v) | 0, (26 * v) | 0], true);
      x.restore();
    }
    x.fillStyle = 'rgba(0,0,0,.8)';
    for (let i = 0; i < 32; i++) x.fillRect(i * 16 - 0.8, 0, 1.6, 512);
    for (let j = 0; j < 16; j++) {
      const s = (r() * 1e9) | 0;
      for (const yy of j ? [j * 32] : [0, 512]) {
        const g = x.createLinearGradient(0, yy - 13, 0, yy + 13);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.5, 'rgba(0,0,0,.75)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(0, yy - 13, 512, 26);
        x.save();
        x.translate(0, yy - 4.5);
        kp2Wood(x, 512, 9, mulberry(s), 0.6, false, [66, 46, 30], true);
        x.restore();
      }
    }
    for (let i = 0; i < 30; i++) {
      const cx = r() * 512,
        cy = r() * 512,
        rd = 20 + r() * 70,
        g = x.createRadialGradient(cx, cy, 0, cx, cy, rd);
      g.addColorStop(0, 'rgba(0,0,0,.4)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(cx - rd, cy - rd, rd * 2, rd * 2);
    }
    kp2Noise(x, 512, 512, 30, seed + 4);
  });
}

// decor textures (cached in THEME_TX for the session)
function kp2OakTex() {
  return canvasTex(256, 64, (x) => kp2Wood(x, 256, 64, mulberry(4242), 0.6, false, [56, 38, 24]));
}
function kp2ShieldTex() {
  return canvasTex(256, 256, (x) => {
    const r = mulberry(919),
      F = ['rgb(38,56,112)', 'rgb(128,26,24)', 'rgb(196,156,62)', 'rgb(36,74,44)'],
      O = ['rgb(196,156,62)', 'rgb(190,186,174)', 'rgb(26,24,22)', 'rgb(196,156,62)'];
    const path = () => {
      x.beginPath();
      x.moveTo(12, 12);
      x.quadraticCurveTo(64, 4, 116, 12);
      x.lineTo(116, 56);
      x.quadraticCurveTo(114, 100, 64, 122);
      x.quadraticCurveTo(14, 100, 12, 56);
      x.closePath();
    };
    for (let i = 0; i < 4; i++) {
      x.save();
      x.translate((i & 1) * 128, (i >> 1) * 128);
      path();
      x.save();
      x.clip();
      x.fillStyle = F[i];
      x.fillRect(0, 0, 128, 128);
      x.fillStyle = O[i];
      if (i === 0) {
        x.beginPath();
        x.moveTo(6, 98);
        x.lineTo(64, 42);
        x.lineTo(122, 98);
        x.lineTo(122, 122);
        x.lineTo(64, 66);
        x.lineTo(6, 122);
        x.closePath();
        x.fill(); // a chevron between three roundels
        x.fillStyle = 'rgb(190,186,174)';
        for (const [a, b] of [
          [38, 34],
          [90, 34],
          [64, 104],
        ]) {
          x.beginPath();
          x.arc(a, b, 9, 0, 7);
          x.fill();
        }
      } else if (i === 1) {
        x.fillRect(54, 0, 20, 128);
        x.fillRect(0, 44, 128, 20);
      } // a cross
      else if (i === 2) {
        x.fillRect(64, 0, 64, 56);
        x.fillRect(0, 56, 64, 72);
      } // quarterly
      else {
        x.save();
        x.translate(64, 64);
        x.rotate(0.79);
        x.fillRect(-100, -13, 200, 26);
        x.restore();
      } // a bend
      const g = x.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, 'rgba(12,9,7,.12)');
      g.addColorStop(1, 'rgba(12,9,7,.6)');
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      for (let k = 0; k < 5; k++) {
        const a = r() * 128,
          b = 50 + r() * 78,
          rd = 8 + r() * 18,
          gg = x.createRadialGradient(a, b, 0, a, b, rd);
        gg.addColorStop(0, 'rgba(0,0,0,.55)');
        gg.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = gg;
        x.fillRect(a - rd, b - rd, rd * 2, rd * 2);
      }
      for (let k = 0; k < 16; k++) {
        x.strokeStyle =
          r() < 0.5
            ? `rgba(225,215,195,${(0.12 + r() * 0.25).toFixed(2)})`
            : `rgba(8,6,4,${(0.2 + r() * 0.3).toFixed(2)})`;
        x.lineWidth = 0.6 + r();
        const a = r() * 128,
          b = r() * 128;
        x.beginPath();
        x.moveTo(a, b);
        x.lineTo(a + (r() - 0.5) * 40, b + (r() - 0.5) * 30);
        x.stroke();
      }
      x.restore();
      path();
      x.strokeStyle = 'rgb(62,58,54)';
      x.lineWidth = 6;
      x.stroke();
      x.strokeStyle = 'rgba(205,195,175,.35)';
      x.lineWidth = 1.2;
      x.stroke();
      x.restore();
    }
    grain(x, 256, 256, 18, r);
  });
}

LOOK[2] = {
  wall(pal, moss, seed) {
    kp2Bump = canvasTex(
      512,
      512,
      (x) => {
        x.scale(0.5, 0.5);
        kp2WallPaint(x, true, seed);
      },
      false,
    );
    return canvasTex(1024, 1024, (x) => kp2WallPaint(x, false, seed));
  },
  wallMat() {
    return { bumpMap: kp2Bump, bumpScale: 0.05, roughness: 0.9 };
  },
  wallGeo: kp2Geo,
  floor: kp2Floor,
  floorMat() {
    return { bumpScale: 0.035, metalness: 0 };
  },
  ceil: kp2Ceil,
  ceilMat(t) {
    return { bumpMap: t, bumpScale: 0.03, roughness: 1 };
  },
};
