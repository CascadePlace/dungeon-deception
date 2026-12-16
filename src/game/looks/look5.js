/*@@LOOK5*/
/* ===== LOOK 5: The Iron Catacombs - an ossuary. Bays of stacked skulls and packed long-bone ends, bound by riveted iron
   straps, recessed between dressed stone pilasters; engraved tomb-slab floor with brass inlay; low rib-vaulted rubble ceiling ===== */
const LK5 = {
  PX: 1.7,
  PY0: 0.38,
  PY1: 3.62,
  DF: 0.085,
  DS: 0.02,
  FB: 0.52,
  hm: null,
  BONE: [
    [214, 199, 166],
    [200, 182, 146],
    [182, 160, 124],
    [226, 214, 188],
    [160, 138, 104],
    [196, 186, 160],
  ],
  EP: [
    'HERE LYETH',
    'YE BODY OF',
    'SIR WALTER',
    'DAME AGNES',
    'PRAY FOR YE SOULE',
    'AS I AM NOW',
    'SO SHALT THOU BE',
    'WHO DYED',
    'ANNO DNI',
    'MCCCXLII',
    'MCCCLXI',
    'GOD HAVE MERCY',
    'REMEMBER THY END',
    'JOHAN ATTE WODE',
    'ROBERT LE FEVRE',
    'MEMENTO MORI',
  ],
};
// film of grain laid over a whole map: one 256 px tile of random grey, overlay-blended as a pattern (much cheaper than a per-pixel pass at 1024)
LK5.noise = (x, w, h, amt, seed) => {
  const r = mulberry(seed),
    c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d'),
    d = g.createImageData(256, 256),
    a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    const v = 128 + (r() - 0.5) * amt * 2;
    a[i] = a[i + 1] = a[i + 2] = v;
    a[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'overlay';
  x.fillStyle = x.createPattern(c, 'repeat');
  x.fillRect(0, 0, w, h);
  x.restore();
};
// bone panel, bottom to top: femur band, skull row, femur, skull, femur, skull, femur (metres, on a 4 m face)
LK5.bands = (() => {
  const b = [],
    SB = (LK5.PY1 - LK5.PY0 - 4 * LK5.FB) / 3;
  let y = LK5.PY0;
  for (let i = 0; i < 7; i++) {
    const s = i % 2 === 1,
      h = s ? SB : LK5.FB;
    b.push({ s, y0: y, y1: i === 6 ? LK5.PY1 : y + h });
    y += h;
  }
  return b;
})();
// inset of the bone panel behind the wall plane at height y: skull rows bulge forward, femur bands sit back
LK5.depth = (y) => {
  for (const b of LK5.bands)
    if (y >= b.y0 - 1e-6 && y <= b.y1 + 1e-6) {
      if (!b.s) return LK5.DF;
      const t = Math.min(1, Math.max(0, (y - b.y0) / (b.y1 - b.y0)));
      return LK5.DF - (LK5.DF - LK5.DS) * Math.sqrt(Math.abs(Math.sin(t * PI)));
    }
  return LK5.DF;
};
// wall tile: four faces, each a stone frame (plinth, cornice, pilaster halves flush with the tile edge) around a recessed bone panel
LK5.geo = () => {
  const P = [],
    U = [],
    I = [],
    sx = TILE / 4,
    sy = WH / 4,
    { PX, PY0, PY1 } = LK5,
    dep = LK5.depth;
  const ys = [];
  for (const b of LK5.bands) {
    const n = b.s ? 4 : 1;
    for (let i = 0; i < n; i++) ys.push(b.y0 + ((b.y1 - b.y0) * i) / n);
  }
  ys.push(PY1);
  let c = 1,
    s = 0;
  const W = (x, y, d) => {
    const z = 2 - d;
    return [(x * c + z * s) * sx, y * sy - WH / 2, (-x * s + z * c) * sx];
  };
  const grid = (A, B, f, n) => {
    const base = P.length / 3,
      pts = [];
    for (let j = 0; j < B.length; j++)
      for (let i = 0; i < A.length; i++) {
        const q = f(A[i], B[j]);
        pts.push(q);
        P.push(...W(q[0], q[1], q[2]));
        U.push(q[3], q[4]);
      }
    const L = (q) => [q[0], q[1], 2 - q[2]],
      p0 = L(pts[0]),
      p1 = L(pts[1]),
      p2 = L(pts[A.length + 1]),
      e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]],
      e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]],
      flip =
        (e1[1] * e2[2] - e1[2] * e2[1]) * n[0] +
          (e1[2] * e2[0] - e1[0] * e2[2]) * n[1] +
          (e1[0] * e2[1] - e1[1] * e2[0]) * n[2] <
        0;
    for (let j = 0; j < B.length - 1; j++)
      for (let i = 0; i < A.length - 1; i++) {
        const a = base + j * A.length + i,
          b = a + 1,
          cc = a + A.length + 1,
          d = a + A.length;
        if (flip) I.push(a, cc, b, a, d, cc);
        else I.push(a, b, cc, a, cc, d);
      }
  };
  const X = (x) => (x + 2) / 4,
    V = (y) => y / 4,
    xs = [-2, -PX, PX, 2],
    fl = (x, y) => [x, y, 0, X(x), V(y)];
  for (const a of [0, PI / 2, PI, -PI / 2]) {
    c = Math.cos(a);
    s = Math.sin(a);
    grid(xs, [0, PY0], fl, [0, 0, 1]);
    grid(xs, [PY1, 4], fl, [0, 0, 1]); // plinth, cornice
    grid([-2, -PX], ys, fl, [0, 0, 1]);
    grid([PX, 2], ys, fl, [0, 0, 1]); // pilaster halves
    grid([-PX, PX], ys, (x, y) => [x, y, dep(y), X(x), V(y)], [0, 0, 1]); // bone panel
    grid(
      [0, 1],
      ys,
      (t, y) => {
        const d = t * dep(y);
        return [-PX, y, d, X(-PX - d), V(y)];
      },
      [1, 0, 0],
    ); // recess returns
    grid(
      [0, 1],
      ys,
      (t, y) => {
        const d = t * dep(y);
        return [PX, y, d, X(PX + d), V(y)];
      },
      [-1, 0, 0],
    );
    grid(
      [-PX, PX],
      [0, 1],
      (x, t) => {
        const d = t * dep(PY0);
        return [x, PY0, d, X(x), V(PY0 - d)];
      },
      [0, 1, 0],
    ); // sill
    grid(
      [-PX, PX],
      [0, 1],
      (x, t) => {
        const d = t * dep(PY1);
        return [x, PY1, d, X(x), V(PY1 + d)];
      },
      [0, -1, 0],
    );
  } // soffit
  c = 1;
  s = 0;
  grid([-2, 2], [-2, 2], (x, z) => [x, 4, 2 - z, X(x), V(z + 2)], [0, 1, 0]); // top cap
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
};
// one painter for both the colour map (H=false, 1024) and the height map (H=true, drawn scaled into 512); random draws are identical in both
LK5.paintWall = (x, H, seed) => {
  const r = mulberry(seed),
    { PX, PY0, PY1, BONE } = LK5,
    X = (m) => (m + 2) * 256,
    Y = (m) => (4 - m) * 256,
    XL = X(-PX),
    XR = X(PX),
    PW = XR - XL;
  const cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v | 0),
    C = (R, G, B, a, h, ha) => {
      const q = H ? [h, h, h, ha] : [R, G, B, a];
      return q[3] == null
        ? `rgb(${cl(q[0])},${cl(q[1])},${cl(q[2])})`
        : `rgba(${cl(q[0])},${cl(q[1])},${cl(q[2])},${q[3]})`;
    };
  const wrap = (f) => {
    f(0);
    f(-1024);
  };
  const stone = (x0, y0, w, h, t) => {
    x.fillStyle = C(108 * t, 108 * t, 113 * t, null, 170);
    x.fillRect(x0, y0, w, h);
    const pl = new Path2D(),
      pd = new Path2D(),
      ch = new Path2D();
    for (let i = 0, n = (w * h) / 240; i < n; i++) {
      const pp = r() < 0.5 ? pl : pd,
        ex = x0 + r() * w,
        ey = y0 + r() * h,
        ra = 2 + r() * 9,
        rb = 1.5 + r() * 6,
        ro = r() * 3;
      pp.moveTo(ex + ra * Math.cos(ro), ey + ra * Math.sin(ro));
      pp.ellipse(ex, ey, ra, rb, ro, 0, PI * 2);
    }
    x.fillStyle = C(160, 160, 166, 0.12, 225, 0.16);
    x.fill(pl);
    x.fillStyle = C(36, 36, 42, 0.16, 105, 0.18);
    x.fill(pd);
    for (let i = 0, n = (w * h) / 420; i < n; i++) {
      const px = x0 + r() * w,
        py = y0 + r() * h;
      ch.moveTo(px, py);
      ch.lineTo(px + 3 + r() * 5, py + 4 + r() * 4);
    }
    x.strokeStyle = C(58, 58, 64, 0.3, 115, 0.3);
    x.lineWidth = 1;
    x.stroke(ch);
    x.fillStyle = C(178, 178, 184, 0.32, 235, 0.45);
    x.fillRect(x0, y0, w, 2.5);
    x.fillRect(x0, y0, 2.5, h);
    x.fillStyle = C(14, 14, 18, 0.55, 55, 0.6);
    x.fillRect(x0, y0 + h - 3, w, 3);
    x.fillRect(x0 + w - 3, y0, 3, h);
  };
  const rivet = (cx, cy, rd) => {
    x.fillStyle = C(0, 0, 0, 0.55, 0, 0.5);
    x.beginPath();
    x.arc(cx + 1, cy + 1.4, rd, 0, 7);
    x.fill();
    x.fillStyle = C(66, 63, 62, null, 255);
    x.beginPath();
    x.arc(cx, cy, rd, 0, 7);
    x.fill();
    x.fillStyle = C(170, 164, 156, 0.75, 255, 0.2);
    x.beginPath();
    x.arc(cx - rd * 0.35, cy - rd * 0.38, rd * 0.42, 0, 7);
    x.fill();
  };
  const iron = (x0, y0, w, h, vert) => {
    x.fillStyle = C(8, 7, 7, 0.7, 0, 0.6);
    x.fillRect(x0 + 1.5, y0 + 2, w, h);
    x.fillStyle = C(50, 48, 50, null, 222);
    x.fillRect(x0, y0, w, h);
    const ps = [new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0, n = (w * h) / 80; i < n; i++) {
      const q = r();
      ps[q < 0.35 ? 0 : q < 0.7 ? 1 : 2].rect(
        x0 + r() * w,
        y0 + r() * h,
        1 + r() * (vert ? 2 : 6),
        1 + r() * (vert ? 6 : 2),
      );
    }
    x.fillStyle = C(118, 60, 30, 0.3, 205, 0.12);
    x.fill(ps[0]);
    x.fillStyle = C(18, 18, 20, 0.32, 190, 0.18);
    x.fill(ps[1]);
    x.fillStyle = C(96, 94, 94, 0.22, 235, 0.15);
    x.fill(ps[2]);
    x.fillStyle = C(128, 124, 118, 0.55, 250, 0.5);
    if (vert) x.fillRect(x0, y0, 2, h);
    else x.fillRect(x0, y0, w, 2);
    x.fillStyle = C(10, 10, 10, 0.6, 160, 0.5);
    if (vert) x.fillRect(x0 + w - 2, y0, 2, h);
    else x.fillRect(x0, y0 + h - 2, w, 2);
  };
  // the end of a long bone seen head-on: round femur head, paired condyles, or a snapped shaft showing its marrow hole
  // (drawn once per kind/colour/tone into a small sprite, then stamped: thousands of these fill the bands)
  const knobOn = (c, cx, cy, rad, kind, bi, vi) => {
    const b = BONE[bi],
      v = 0.74 + ((vi + 0.5) / 3) * 0.32,
      R = b[0] * v,
      G = b[1] * v,
      B = b[2] * v,
      hv = 150 + v * 60;
    c.fillStyle = C(6, 4, 3, 0.8, 0, 0.75);
    c.beginPath();
    c.ellipse(cx + 1.4, cy + 2.2, rad * 1.08, rad * 0.95, 0, 0, 7);
    c.fill();
    if (kind === 1) {
      for (const sd of [-1, 1]) {
        c.fillStyle = C(R * 0.62, G * 0.6, B * 0.58, null, hv * 0.6);
        c.beginPath();
        c.ellipse(cx + sd * rad * 0.46, cy, rad * 0.62, rad * 0.8, 0, 0, 7);
        c.fill();
        c.fillStyle = C(R, G, B, null, hv);
        c.beginPath();
        c.ellipse(cx + sd * rad * 0.46 - rad * 0.1, cy - rad * 0.15, rad * 0.45, rad * 0.58, 0, 0, 7);
        c.fill();
      }
      c.strokeStyle = C(30, 22, 16, 0.8, 20, 0.8);
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(cx, cy - rad * 0.5);
      c.lineTo(cx, cy + rad * 0.6);
      c.stroke();
    } else {
      c.fillStyle = C(R * 0.6, G * 0.58, B * 0.55, null, hv * 0.6);
      c.beginPath();
      c.ellipse(cx, cy, rad, rad * 0.9, 0, 0, 7);
      c.fill();
      c.fillStyle = C(R, G, B, null, hv);
      c.beginPath();
      c.ellipse(cx - rad * 0.16, cy - rad * 0.18, rad * 0.74, rad * 0.64, 0, 0, 7);
      c.fill();
      if (kind === 2) {
        c.fillStyle = C(40, 28, 18, null, 30);
        c.beginPath();
        c.ellipse(cx - rad * 0.1, cy - rad * 0.05, rad * 0.36, rad * 0.3, 0, 0, 7);
        c.fill();
      }
    }
    c.fillStyle = C(250, 242, 220, 0.5, 255, 0.55);
    c.beginPath();
    c.ellipse(cx - rad * 0.38, cy - rad * 0.42, rad * 0.28, rad * 0.18, -0.6, 0, 7);
    c.fill();
  };
  const SPR = {},
    sprite = (kind, bi, vi) => {
      const k = kind * 100 + bi * 10 + vi;
      if (SPR[k]) return SPR[k];
      const cv = document.createElement('canvas');
      cv.width = cv.height = 32;
      knobOn(cv.getContext('2d'), 15, 15, 9, kind, bi, vi);
      return (SPR[k] = cv);
    };
  const knob = (cx, cy, rad, kind, tq) => {
    const s = rad / 9;
    x.drawImage(
      sprite(kind, (tq * BONE.length) | 0, (((tq * 7.31) % 1) * 3) | 0),
      cx - 15 * s,
      cy - 15 * s,
      32 * s,
      32 * s,
    );
  };
  const shaft = (cx, cy, len, tq) => {
    const b = BONE[(tq * BONE.length) | 0];
    x.fillStyle = C(6, 4, 3, 0.75, 0, 0.7);
    rr(x, cx + 1.5, cy - 2.5, len, 9, 4);
    x.fill();
    x.fillStyle = C(b[0] * 0.8, b[1] * 0.78, b[2] * 0.74, null, 180);
    rr(x, cx, cy - 4, len, 8, 4);
    x.fill();
    x.fillStyle = C(250, 240, 215, 0.4, 250, 0.5);
    x.fillRect(cx + 4, cy - 3, len - 8, 1.6);
    knob(cx, cy, 5.4, 1, tq);
    knob(cx + len, cy, 5.4, 0, tq);
  };
  const femurBand = (y0, y1) => {
    x.save();
    x.beginPath();
    x.rect(XL, y0, PW, y1 - y0);
    x.clip();
    let row = 0;
    for (let cy = y0 + 5; cy < y1 + 6; cy += 12.2 * (0.92 + r() * 0.16), row++) {
      const off = (row % 2) * 7.8 + r() * 4;
      for (let cx = XL - 8 + off; cx < XR + 10; cx += 15.5 * (0.9 + r() * 0.2)) {
        const q = r(),
          jx = (r() - 0.5) * 2.5,
          jy = (r() - 0.5) * 2.5,
          rd = 5.6 + r() * 2.4,
          tq = r();
        if (q < 0.04) continue;
        if (q < 0.065 && cx < XR - 50) {
          shaft(cx + jx, cy + jy, 30 + tq * 16, tq);
          cx += 28;
          continue;
        }
        knob(cx + jx, cy + jy, rd, q < 0.3 ? 1 : q < 0.42 ? 2 : 0, tq);
      }
    }
    let g = x.createLinearGradient(0, y0, 0, y0 + 20);
    g.addColorStop(0, C(0, 0, 0, 0.72, 0, 0.55));
    g.addColorStop(1, C(0, 0, 0, 0, 0, 0));
    x.fillStyle = g;
    x.fillRect(XL, y0, PW, 20);
    g = x.createLinearGradient(0, y1, 0, y1 - 12);
    g.addColorStop(0, C(0, 0, 0, 0.5, 0, 0.4));
    g.addColorStop(1, C(0, 0, 0, 0, 0, 0));
    x.fillStyle = g;
    x.fillRect(XL, y1 - 12, PW, 12);
    x.restore();
  };
  const skullPath = () => {
    x.beginPath();
    x.moveTo(0, -0.62);
    x.bezierCurveTo(0.3, -0.62, 0.5, -0.42, 0.5, -0.14);
    x.bezierCurveTo(0.5, 0.04, 0.47, 0.14, 0.45, 0.22);
    x.bezierCurveTo(0.43, 0.34, 0.33, 0.4, 0.25, 0.44);
    x.bezierCurveTo(0.22, 0.52, 0.21, 0.58, 0.17, 0.62);
    x.lineTo(-0.17, 0.62);
    x.bezierCurveTo(-0.21, 0.58, -0.22, 0.52, -0.25, 0.44);
    x.bezierCurveTo(-0.33, 0.4, -0.43, 0.34, -0.45, 0.22);
    x.bezierCurveTo(-0.47, 0.14, -0.5, 0.04, -0.5, -0.14);
    x.bezierCurveTo(-0.5, -0.42, -0.3, -0.62, 0, -0.62);
    x.closePath();
  };
  // a cranium seen face-on (no jaw, as in an ossuary): dome, temples, brow, sockets, nasal aperture, upper teeth
  const skull = (cx, cy, w, rot, turn, tone, kind, q) => {
    x.save();
    x.translate(cx, cy);
    x.rotate(rot);
    x.scale(w, w);
    if (kind === 0) {
      x.fillStyle = C(3, 2, 2, 0.85, 0, 0.9);
      x.beginPath();
      x.ellipse(0, 0, 0.42, 0.5, 0, 0, 7);
      x.fill();
      x.restore();
      return;
    }
    x.save();
    x.translate(0.07, 0.09);
    skullPath();
    x.fillStyle = C(0, 0, 0, 0.75, 0, 0.8);
    x.fill();
    x.restore();
    const b = BONE[(q * BONE.length) | 0],
      v = tone,
      gr = x.createRadialGradient(-0.16, -0.3, 0.04, -0.05, -0.05, 0.95);
    gr.addColorStop(0, C(b[0] * 1.14 * v, b[1] * 1.14 * v, b[2] * 1.12 * v, null, 255));
    gr.addColorStop(0.42, C(b[0] * 0.95 * v, b[1] * 0.93 * v, b[2] * 0.9 * v, null, 215));
    gr.addColorStop(0.78, C(b[0] * 0.66 * v, b[1] * 0.6 * v, b[2] * 0.55 * v, null, 150));
    gr.addColorStop(1, C(b[0] * 0.36, b[1] * 0.3, b[2] * 0.26, null, 90));
    skullPath();
    x.fillStyle = gr;
    x.fill();
    x.save();
    x.clip();
    const lg = x.createLinearGradient(0, 0.1, 0, 0.65);
    lg.addColorStop(0, C(60, 44, 30, 0, 0, 0));
    lg.addColorStop(1, C(60, 44, 30, 0.45, 40, 0.35));
    x.fillStyle = lg;
    x.fillRect(-0.6, -0.7, 1.2, 1.4);
    x.fillStyle = C(70, 52, 36, 0.32, 60, 0.3);
    for (const sd of [-1, 1]) {
      x.beginPath();
      x.ellipse(sd * 0.44, 0.02, 0.1, 0.17, 0, 0, 7);
      x.fill();
    }
    x.strokeStyle = C(70, 52, 34, 0.55, 90, 0.5);
    x.lineWidth = 0.014;
    x.beginPath();
    x.moveTo(-0.42, -0.36);
    for (let i = 1; i <= 12; i++)
      x.lineTo(-0.42 + i * 0.07, -0.36 - Math.sin((i / 12) * PI) * 0.14 + (i % 2 ? 0.02 : -0.02));
    x.stroke();
    if (kind === 2) {
      const hx = (q - 0.5) * 0.4,
        hy = -0.36;
      x.fillStyle = C(16, 10, 6, null, 10);
      x.beginPath();
      x.moveTo(hx - 0.12, hy);
      x.lineTo(hx - 0.03, hy - 0.1);
      x.lineTo(hx + 0.1, hy - 0.06);
      x.lineTo(hx + 0.13, hy + 0.07);
      x.lineTo(hx, hy + 0.12);
      x.lineTo(hx - 0.1, hy + 0.06);
      x.closePath();
      x.fill();
      x.strokeStyle = C(40, 28, 18, 0.8, 30, 0.8);
      x.lineWidth = 0.012;
      x.beginPath();
      x.moveTo(hx + 0.13, hy + 0.07);
      x.lineTo(hx + 0.25, hy + 0.2);
      x.lineTo(hx + 0.22, hy + 0.3);
      x.stroke();
    }
    x.fillStyle = C(205, 204, 198, 0.35, 235, 0.15);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + q * 9,
        d = 0.08 + ((i * 0.37 + q) % 1) * 0.3;
      x.beginPath();
      x.arc(Math.cos(a) * d, -0.5 + Math.abs(Math.sin(a)) * d * 0.5, 0.012 + ((i * 0.61 + q) % 1) * 0.014, 0, 7);
      x.fill();
    }
    x.restore();
    const ex = turn * 0.09;
    x.fillStyle = C(255, 246, 222, 0.3, 255, 0.35);
    for (const sd of [-1, 1]) {
      x.beginPath();
      x.ellipse(ex + sd * 0.2, -0.1, 0.16, 0.06, sd * 0.15, 0, 7);
      x.fill();
    }
    for (const sd of [-1, 1]) {
      const ox = ex + sd * 0.19 * (1 + sd * turn * 0.25),
        sw = 0.145 * (1 + sd * turn * 0.3);
      x.fillStyle = C(52, 38, 26, null, 60);
      x.beginPath();
      x.ellipse(ox, 0.05, sw * 1.08, 0.135, sd * 0.18, 0, 7);
      x.fill();
      x.fillStyle = C(10, 7, 5, null, 0);
      x.beginPath();
      x.ellipse(ox + sd * 0.01, 0.06, sw * 0.92, 0.115, sd * 0.18, 0, 7);
      x.fill();
      x.strokeStyle = C(235, 222, 190, 0.35, 230, 0.4);
      x.lineWidth = 0.02;
      x.beginPath();
      x.ellipse(ox, 0.06, sw * 1.02, 0.13, sd * 0.18, 0.3, 2.8);
      x.stroke();
    }
    x.fillStyle = C(12, 8, 5, null, 0);
    x.beginPath();
    x.moveTo(ex, 0.17);
    x.bezierCurveTo(ex + 0.06, 0.22, ex + 0.09, 0.34, ex + 0.045, 0.39);
    x.lineTo(ex - 0.045, 0.39);
    x.bezierCurveTo(ex - 0.09, 0.34, ex - 0.06, 0.22, ex, 0.17);
    x.fill();
    x.strokeStyle = C(200, 186, 150, 0.5, 170, 0.5);
    x.lineWidth = 0.016;
    x.beginPath();
    x.moveTo(ex, 0.3);
    x.lineTo(ex, 0.39);
    x.stroke();
    x.fillStyle = C(255, 240, 210, 0.18, 255, 0.2);
    for (const sd of [-1, 1]) {
      x.beginPath();
      x.ellipse(ex + sd * 0.3, 0.27, 0.1, 0.05, -sd * 0.4, 0, 7);
      x.fill();
    }
    x.fillStyle = C(30, 22, 16, null, 20);
    rr(x, ex - 0.19, 0.47, 0.38, 0.15, 0.04);
    x.fill();
    for (let i = 0; i < 8; i++) {
      if ((q * 97 + i * 13.7) % 1 < 0.18) continue;
      x.fillStyle = C(226 * tone, 212 * tone, 176 * tone, null, 200);
      rr(x, ex - 0.17 + i * 0.043, 0.49, 0.035, i === 0 || i === 7 ? 0.075 : 0.1, 0.012);
      x.fill();
    }
    x.restore();
  };
  const skullRow = (y0, y1) => {
    x.save();
    x.beginPath();
    x.rect(XL, y0, PW, y1 - y0);
    x.clip();
    const bp = BONE.map(() => new Path2D());
    for (let cy = y0 + 6; cy < y1; cy += 11)
      for (let cx = XL + r() * 8; cx < XR; cx += 14) {
        const q = r(),
          pp = bp[(q * BONE.length) | 0];
        pp.moveTo(cx + 5.4, cy);
        pp.ellipse(cx, cy, 5.4, 4.8, 0, 0, 7);
      }
    bp.forEach((pp, i) => {
      const bb = BONE[i];
      x.fillStyle = C(bb[0] * 0.7, bb[1] * 0.68, bb[2] * 0.64, null, 150);
      x.fill(pp);
    });
    x.fillStyle = C(10, 8, 6, 0.62, 0, 0.6);
    x.fillRect(XL, y0, PW, y1 - y0);
    const n = 15,
      pitch = PW / n,
      cyc = (y0 + y1) / 2 + 1;
    for (let i = 0; i < n; i++) {
      const cx = XL + pitch * (i + 0.5) + (r() - 0.5) * 5,
        w = pitch * (0.84 + r() * 0.1),
        cy = cyc + (r() - 0.5) * 5,
        q = r(),
        rot = (r() - 0.5) * 0.14,
        turn = (r() - 0.5) * 0.5,
        tone = 0.82 + r() * 0.26,
        qq = r();
      skull(cx, cy, w, rot, turn, tone, q < 0.06 ? 0 : q < 0.16 ? 2 : 1, qq);
    }
    x.restore();
  };
  // ---- stone frame: background, plinth, cornice, pilaster blocks straddling the tile seam
  x.fillStyle = C(26, 25, 26, null, 40);
  x.fillRect(0, 0, 1024, 1024);
  stone(1, Y(PY0), 510, 1024 - Y(PY0), 0.92);
  stone(513, Y(PY0), 510, 1024 - Y(PY0), 0.86);
  stone(1, 0, 510, Y(PY1), 0.88);
  stone(513, 0, 510, Y(PY1), 0.94);
  const course = [PY0, 1.22, 2.05, 2.86, PY1];
  for (let i = 0; i < 4; i++) {
    const yt = Y(course[i + 1]) + 1.5,
      yb = Y(course[i]) - 1.5,
      jx = 1024 + (i % 2 ? 34 : -34) + (r() - 0.5) * 10,
      t1 = 0.84 + r() * 0.16,
      t2 = 0.84 + r() * 0.16;
    wrap((o) => {
      stone(946 + o, yt, jx - 1.5 - 946, yb - yt, t1);
      stone(jx + 1.5 + o, yt, 1104 - jx - 1.5, yb - yt, t2);
    });
  }
  // plinth moulding and grime under the lintel
  x.fillStyle = C(190, 190, 196, 0.3, 240, 0.4);
  x.fillRect(0, Y(PY0) + 30, 1024, 3);
  x.fillStyle = C(10, 10, 12, 0.5, 60, 0.5);
  x.fillRect(0, Y(PY0) + 33, 1024, 3);
  x.fillStyle = C(10, 10, 12, 0.35, 70, 0.4);
  x.fillRect(0, Y(PY0) + 62, 1024, 2);
  let g = x.createLinearGradient(0, 0, 0, 34);
  g.addColorStop(0, C(8, 8, 10, 0.55, 0, 0.3));
  g.addColorStop(1, C(8, 8, 10, 0, 0, 0));
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 34);
  // ---- bone panel
  x.fillStyle = C(18, 14, 11, null, 10);
  x.fillRect(XL, Y(PY1), PW, Y(PY0) - Y(PY1));
  for (const b of LK5.bands) {
    if (b.s) skullRow(Y(b.y1), Y(b.y0));
    else femurBand(Y(b.y1), Y(b.y0));
  }
  // ---- wrought iron: seam strap on the pilaster, angle irons on the bay edges, a riveted band under every skull row, capping strips
  wrap((o) => {
    iron(1012 + o, Y(PY1), 24, Y(PY0) - Y(PY1), 1);
    for (let py = Y(PY1) + 30; py < Y(PY0) - 10; py += 64) rivet(1024 + o, py, 4.2);
  });
  iron(XL - 15, Y(PY1), 16, Y(PY0) - Y(PY1), 1);
  iron(XR - 1, Y(PY1), 16, Y(PY0) - Y(PY1), 1);
  for (let py = Y(PY1) + 40; py < Y(PY0) - 20; py += 70) {
    rivet(XL - 7, py, 3.4);
    rivet(XR + 7, py, 3.4);
  }
  const pitch = PW / 15,
    rivs = [XL - 40, XR + 40];
  for (let i = 0; i <= 15; i++) rivs.push(XL + i * pitch);
  for (const b of LK5.bands)
    if (b.s) {
      const py = Y(b.y0) - 8;
      iron(0, py, 1024, 12, 0);
      for (const px of rivs) rivet(px, py + 6, 3.6);
    }
  iron(0, Y(PY0), 1024, 20, 0);
  for (let px = 32; px < 1024; px += 64) rivet(px, Y(PY0) + 10, 4);
  iron(0, Y(PY1) - 20, 1024, 20, 0);
  for (let px = 32; px < 1024; px += 64) rivet(px, Y(PY1) - 10, 4);
  if (!H) {
    const r2 = mulberry(seed ^ 0x2f6a1);
    for (const b of LK5.bands)
      if (b.s) {
        const py = Y(b.y0) + 4;
        for (let i = 0; i < 14; i++) {
          const px = r2() * 1024,
            len = 8 + r2() * 46,
            gg = x.createLinearGradient(0, py, 0, py + len);
          gg.addColorStop(0, 'rgba(118,58,26,.42)');
          gg.addColorStop(1, 'rgba(118,58,26,0)');
          x.fillStyle = gg;
          x.fillRect(px, py, 1.5 + r2() * 3, len);
        }
      }
    for (let i = 0; i < 10; i++) {
      const px = XL + r2() * PW,
        wd = 30 + r2() * 120,
        gg = x.createLinearGradient(0, Y(PY1), 0, Y(PY1) + 120 + r2() * 260);
      gg.addColorStop(0, 'rgba(12,10,10,.32)');
      gg.addColorStop(1, 'rgba(12,10,10,0)');
      x.fillStyle = gg;
      x.fillRect(px - wd / 2, Y(PY1), wd, 400);
    }
    g = x.createLinearGradient(0, 880, 0, 1024);
    g.addColorStop(0, 'rgba(20,22,26,0)');
    g.addColorStop(1, 'rgba(20,22,26,.4)');
    x.fillStyle = g;
    x.fillRect(0, 880, 1024, 144);
    for (const a of [0.12, 0.2, 0.3])
      for (const cc of ['192,190,184', '214,210,202']) {
        x.fillStyle = `rgba(${cc},${a})`;
        for (let i = 0; i < 380; i++) x.fillRect(r2() * 1024, r2() * 1024, 1 + r2() * 1.5, 1);
      }
    x.strokeStyle = 'rgba(225,225,232,.2)';
    x.lineWidth = 0.8;
    for (const sd of [-1, 1]) {
      const cx = sd < 0 ? XL : XR,
        cy = Y(PY1);
      for (let i = 0; i < 7; i++) {
        x.beginPath();
        x.moveTo(cx, cy + 6 + i * 9);
        x.quadraticCurveTo(cx - sd * (10 + i * 4), cy + i * 5, cx - sd * (16 + i * 9), cy);
        x.stroke();
      }
    }
    LK5.noise(x, 1024, 1024, 20, seed + 3);
  }
};
LK5.wall = (pal, moss, seed) => {
  LK5.hm = canvasTex(
    512,
    512,
    (x) => {
      x.scale(0.5, 0.5);
      LK5.paintWall(x, true, seed);
    },
    false,
  );
  return canvasTex(1024, 1024, (x) => LK5.paintWall(x, false, seed));
};
// floor: 8 m repeat of grey tomb slabs (2x1 m ledgers, 2x2 m slabs, 1 m pavers) with worn epitaphs, carved emblems and brass inlay
LK5.floor = (pal, seed) => {
  const r = mulberry(seed),
    ri = (a, b) => a + Math.floor(r() * (b - a + 1)),
    slabs = [],
    brass = [],
    EP = LK5.EP;
  for (let cj = 0; cj < 4; cj++)
    for (let ci = 0; ci < 4; ci++) {
      const ox = ci * 256,
        oy = cj * 256,
        q = r();
      if (q < 0.32) slabs.push({ x: ox, y: oy, w: 256, h: 128 }, { x: ox, y: oy + 128, w: 256, h: 128 });
      else if (q < 0.64) slabs.push({ x: ox, y: oy, w: 128, h: 256 }, { x: ox + 128, y: oy, w: 128, h: 256 });
      else if (q < 0.82) slabs.push({ x: ox, y: oy, w: 256, h: 256, big: 1 });
      else
        for (let i = 0; i < 4; i++)
          slabs.push({ x: ox + (i % 2) * 128, y: oy + (i >> 1) * 128, w: 128, h: 128, plain: 1 });
    }
  for (const s of slabs) {
    s.v = 0.82 + r() * 0.28;
    s.wm = (r() - 0.5) * 10;
    s.sd = (r() * 1e9) | 0;
    s.vert = s.h > s.w;
    s.L = Math.max(s.w, s.h) - 6;
    s.Wd = Math.min(s.w, s.h) - 6;
    s.cx = s.x + s.w / 2;
    s.cy = s.y + s.h / 2;
    if (!s.big && !s.plain) {
      s.tomb = 1;
      s.emb = ri(0, 2);
      s.lines = [];
      const n = ri(2, 4);
      let at = ri(0, EP.length - 1);
      for (let i = 0; i < n; i++) {
        s.lines.push(EP[at % EP.length]);
        at += ri(1, 3);
      }
      if (r() < 0.35) brass.push({ s, k: 'border' });
      if (s.emb === 0 && r() < 0.55) brass.push({ s, k: 'cross' });
    } else if (s.big && r() < 0.55) brass.push({ s, k: 'rose' });
  }
  // slab frame: long axis along local x; mirrored in y because the floor's v runs against world z, so carved letters read true
  const frame = (x, s) => {
    x.translate(s.cx, s.cy);
    if (s.vert) x.rotate(PI / 2);
    x.scale(1, -1);
  };
  const bpath = (x, b) => {
    const s = b.s;
    frame(x, s);
    x.beginPath();
    if (b.k === 'border') x.rect(-s.L / 2 + 9, -s.Wd / 2 + 9, s.L - 18, s.Wd - 18);
    else if (b.k === 'cross') {
      const hx = -s.L / 2 + 40;
      x.moveTo(hx - 26, 0);
      x.lineTo(hx + 30, 0);
      x.moveTo(hx - 8, -19);
      x.lineTo(hx - 8, 19);
    } else {
      x.arc(0, 0, 84, 0, PI * 2);
      x.moveTo(62, 0);
      x.arc(0, 0, 62, 0, PI * 2);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2,
          rd = i % 2 ? 30 : 58;
        if (i) x.lineTo(Math.cos(a) * rd, Math.sin(a) * rd);
        else x.moveTo(rd, 0);
      }
      x.closePath();
    }
  };
  const bstroke = (x, b, st, lw) => {
    x.save();
    bpath(x, b);
    x.lineJoin = 'round';
    x.strokeStyle = st;
    x.lineWidth = lw;
    x.stroke();
    x.restore();
  };
  const paint = (x) => {
    const r2 = mulberry(seed ^ 0x51ab);
    x.fillStyle = '#18181a';
    x.fillRect(0, 0, 1024, 1024);
    for (const s of slabs) {
      const q = mulberry(s.sd),
        x0 = s.x + 3,
        y0 = s.y + 3,
        w = s.w - 6,
        h = s.h - 6,
        v = s.v,
        base = `${((112 + s.wm) * v) | 0},${(110 * v) | 0},${((112 - s.wm) * v) | 0}`;
      x.fillStyle = `rgb(${base})`;
      rr(x, x0, y0, w, h, 5);
      x.fill();
      x.save();
      rr(x, x0, y0, w, h, 5);
      x.clip();
      const pl = new Path2D(),
        pd = new Path2D();
      for (let i = 0, n = (w * h) / 300; i < n; i++) {
        const pp = q() < 0.5 ? pl : pd,
          ex = x0 + q() * w,
          ey = y0 + q() * h,
          ra = 3 + q() * 16,
          rb = 2 + q() * 9,
          ro = q() * 3;
        pp.moveTo(ex + ra * Math.cos(ro), ey + ra * Math.sin(ro));
        pp.ellipse(ex, ey, ra, rb, ro, 0, PI * 2);
      }
      x.fillStyle = 'rgba(172,170,166,.09)';
      x.fill(pl);
      x.fillStyle = 'rgba(34,34,40,.12)';
      x.fill(pd);
      const gr = x.createRadialGradient(s.cx, s.cy, 0, s.cx, s.cy, Math.max(w, h) * 0.62);
      gr.addColorStop(0, 'rgba(196,194,188,.13)');
      gr.addColorStop(1, 'rgba(14,14,18,.3)');
      x.fillStyle = gr;
      x.fillRect(x0, y0, w, h);
      x.save();
      frame(x, s);
      const groove = (fn, lw) => {
        x.strokeStyle = 'rgba(20,20,24,.72)';
        x.lineWidth = lw;
        x.beginPath();
        fn();
        x.stroke();
        x.save();
        x.translate(1.2, -1.2);
        x.strokeStyle = 'rgba(205,200,190,.22)';
        x.lineWidth = lw * 0.5;
        x.beginPath();
        fn();
        x.stroke();
        x.restore();
      };
      if (s.tomb) {
        const L = s.L,
          Wd = s.Wd,
          hx = -L / 2 + 40,
          n = s.lines.length;
        groove(() => x.rect(-L / 2 + 16, -Wd / 2 + 16, L - 32, Wd - 32), 2.2);
        if (s.emb === 0)
          groove(() => {
            x.moveTo(hx - 26, 0);
            x.lineTo(hx + 30, 0);
            x.moveTo(hx - 8, -19);
            x.lineTo(hx - 8, 19);
          }, 3);
        else if (s.emb === 1) {
          groove(() => {
            x.moveTo(hx + 12, 0);
            x.arc(hx, 0, 12, 0, PI * 2);
            x.moveTo(hx - 22, -18);
            x.lineTo(hx + 22, 18);
            x.moveTo(hx - 22, 18);
            x.lineTo(hx + 22, -18);
          }, 2.4);
          x.fillStyle = 'rgba(20,20,24,.7)';
          for (const sd of [-1, 1]) {
            x.beginPath();
            x.arc(hx - 4, sd * 4.5, 2.6, 0, 7);
            x.fill();
          }
        } else
          groove(() => {
            x.moveTo(hx - 18, -16);
            x.lineTo(hx + 8, -16);
            x.quadraticCurveTo(hx + 28, 0, hx + 8, 16);
            x.lineTo(hx - 18, 16);
            x.closePath();
            x.moveTo(hx - 18, 0);
            x.lineTo(hx + 18, 0);
          }, 2.4);
        x.font = 'bold 13px Georgia,serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        s.lines.forEach((t, i) => {
          const ty = (i - (n - 1) / 2) * 17;
          x.fillStyle = 'rgba(205,200,190,.2)';
          x.fillText(t, 31, ty + 1.2, 140);
          x.fillStyle = 'rgba(22,22,26,.66)';
          x.fillText(t, 30, ty, 140);
        });
      } else if (s.big) {
        groove(() => x.rect(-s.L / 2 + 14, -s.Wd / 2 + 14, s.L - 28, s.Wd - 28), 2.4);
        groove(() => x.arc(0, 0, 92, 0, PI * 2), 2);
      }
      x.restore();
      if (q() < 0.35) {
        x.strokeStyle = 'rgba(12,12,14,.7)';
        x.lineWidth = 1.3;
        x.beginPath();
        let px = x0 + q() * w,
          py = y0;
        x.moveTo(px, py);
        for (let i = 0; i < 7; i++) {
          px += (q() - 0.5) * 28;
          py += h / 7;
          x.lineTo(px, py);
        }
        x.stroke();
      }
      for (let i = 0; i < 7; i++) {
        x.fillStyle = `rgba(${base},${(0.22 + q() * 0.35).toFixed(2)})`;
        x.beginPath();
        x.ellipse(x0 + q() * w, y0 + q() * h, 8 + q() * 26, 5 + q() * 16, q() * 3, 0, 7);
        x.fill();
      }
      x.restore();
      x.strokeStyle = 'rgba(200,198,192,.18)';
      x.lineWidth = 1.5;
      x.beginPath();
      x.moveTo(x0 + 2, y0 + h - 2);
      x.lineTo(x0 + 2, y0 + 2);
      x.lineTo(x0 + w - 2, y0 + 2);
      x.stroke();
      x.strokeStyle = 'rgba(0,0,0,.35)';
      x.beginPath();
      x.moveTo(x0 + w - 1, y0 + 2);
      x.lineTo(x0 + w - 1, y0 + h - 1);
      x.lineTo(x0 + 2, y0 + h - 1);
      x.stroke();
    }
    for (const b of brass) {
      const lw = b.k === 'rose' ? 3.5 : 4.5;
      bstroke(x, b, 'rgba(10,10,10,.6)', lw + 2.5);
      bstroke(x, b, 'rgb(170,132,58)', lw);
      x.save();
      x.translate(-0.8, -0.8);
      bstroke(x, b, 'rgba(240,212,140,.55)', 1.3);
      x.restore();
      x.setLineDash([2, 15]);
      bstroke(x, b, 'rgba(84,140,116,.6)', 3);
      x.setLineDash([]);
    }
    for (let i = 0; i < 170; i++) {
      const px = r2() * 1024,
        py = r2() * 1024,
        len = 4 + r2() * 16,
        th = 2 + r2() * 3,
        a = r2() * PI,
        v = 0.7 + r2() * 0.35;
      x.save();
      x.translate(px, py);
      x.rotate(a);
      x.fillStyle = 'rgba(0,0,0,.38)';
      rr(x, -len / 2 + 1, -th / 2 + 1.5, len, th, th / 2);
      x.fill();
      x.fillStyle = `rgb(${(206 * v) | 0},${(192 * v) | 0},${(160 * v) | 0})`;
      rr(x, -len / 2, -th / 2, len, th, th / 2);
      x.fill();
      if (len > 11) {
        for (const e of [-1, 1]) {
          x.beginPath();
          x.arc((e * len) / 2, 0, th * 0.75, 0, 7);
          x.fill();
        }
      }
      x.restore();
    }
    for (let i = 0; i < 46; i++) {
      const px = r2() * 1024,
        py = r2() * 1024,
        rd = 20 + r2() * 90;
      for (const ox of [-1024, 0, 1024])
        for (const oy of [-1024, 0, 1024]) {
          const cx = px + ox,
            cy = py + oy;
          if (cx + rd < 0 || cx - rd > 1024 || cy + rd < 0 || cy - rd > 1024) continue;
          const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rd);
          gr.addColorStop(0, 'rgba(158,154,146,.16)');
          gr.addColorStop(1, 'rgba(158,154,146,0)');
          x.fillStyle = gr;
          x.fillRect(cx - rd, cy - rd, rd * 2, rd * 2);
        }
    }
    for (const a of [0.1, 0.17, 0.26])
      for (const cc of ['168,165,158', '190,186,178']) {
        x.fillStyle = `rgba(${cc},${a})`;
        for (let i = 0; i < 420; i++) x.fillRect(r2() * 1024, r2() * 1024, 1 + r2() * 1.5, 1 + r2());
      }
    LK5.noise(x, 1024, 1024, 18, seed + 5);
  };
  // roughness in G (brass smoother, worn centres smoother), metalness in B (brass only)
  const data = (x) => {
    x.scale(0.5, 0.5);
    x.fillStyle = 'rgb(0,250,0)';
    x.fillRect(0, 0, 1024, 1024);
    for (const s of slabs) {
      rr(x, s.x + 3, s.y + 3, s.w - 6, s.h - 6, 5);
      x.fillStyle = 'rgb(0,224,0)';
      x.fill();
      const gr = x.createRadialGradient(s.cx, s.cy, 0, s.cx, s.cy, Math.max(s.w, s.h) * 0.5);
      gr.addColorStop(0, 'rgba(0,175,0,.6)');
      gr.addColorStop(1, 'rgba(0,175,0,0)');
      x.fillStyle = gr;
      x.fillRect(s.x, s.y, s.w, s.h);
    }
    for (const b of brass) bstroke(x, b, 'rgb(0,72,150)', b.k === 'rose' ? 3.5 : 4.5);
  };
  const map = canvasTex(1024, 1024, paint),
    rough = canvasTex(512, 512, data, false);
  map.repeat.set(2, 2);
  rough.repeat.set(2, 2);
  return { map, rough };
};
// ceiling: 8 m repeat aligned to the tile grid; rubble groin vault per tile, dressed transverse ribs on every tile edge, a boss at each crossing
LK5.ceil = (pal, seed) =>
  canvasTex(512, 512, (x, w, h) => {
    const r = mulberry(seed);
    x.fillStyle = '#2a2a2e';
    x.fillRect(0, 0, w, h);
    for (let tj = 0; tj < 2; tj++)
      for (let ti = 0; ti < 2; ti++) {
        const ox = ti * 256,
          oy = tj * 256,
          cx = ox + 128,
          cy = oy + 128;
        for (let i = 0; i < 190; i++) {
          const px = ox + r() * 256,
            py = oy + r() * 256,
            sz = 7 + r() * 12,
            v = 0.62 + r() * 0.5;
          x.fillStyle = `rgb(${(74 * v) | 0},${(74 * v) | 0},${(80 * v) | 0})`;
          x.beginPath();
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * PI * 2 + r() * 0.6,
              rd = sz * (0.55 + r() * 0.6);
            x.lineTo(px + Math.cos(a) * rd * 1.3, py + Math.sin(a) * rd);
          }
          x.closePath();
          x.fill();
          x.fillStyle = 'rgba(200,200,206,.08)';
          x.fillRect(px - sz * 0.6, py - sz * 0.6, sz * 0.8, 2);
        }
        for (let q = 0; q < 4; q++) {
          const a = (q * PI) / 2,
            ex = cx + Math.cos(a) * 128,
            ey = cy + Math.sin(a) * 128,
            g = x.createLinearGradient(ex, ey, cx, cy);
          g.addColorStop(0, 'rgba(0,0,0,.55)');
          g.addColorStop(0.6, 'rgba(0,0,0,.12)');
          g.addColorStop(1, 'rgba(255,255,255,.05)');
          x.fillStyle = g;
          x.beginPath();
          x.moveTo(cx, cy);
          x.lineTo(cx + Math.cos(a - PI / 4) * 182, cy + Math.sin(a - PI / 4) * 182);
          x.lineTo(cx + Math.cos(a + PI / 4) * 182, cy + Math.sin(a + PI / 4) * 182);
          x.closePath();
          x.fill();
        }
        for (const [dx, dy] of [
          [1, 1],
          [1, -1],
        ]) {
          x.strokeStyle = 'rgba(205,205,212,.16)';
          x.lineWidth = 3;
          x.beginPath();
          x.moveTo(cx - dx * 128, cy - dy * 128);
          x.lineTo(cx + dx * 128, cy + dy * 128);
          x.stroke();
          x.strokeStyle = 'rgba(0,0,0,.3)';
          x.lineWidth = 1.5;
          x.beginPath();
          x.moveTo(cx - dx * 128 + 2.5, cy - dy * 128);
          x.lineTo(cx + dx * 128 + 2.5, cy + dy * 128);
          x.stroke();
        }
        x.fillStyle = '#4a4a50';
        x.beginPath();
        x.arc(cx, cy, 9, 0, 7);
        x.fill();
        x.strokeStyle = 'rgba(0,0,0,.5)';
        x.lineWidth = 2;
        x.stroke();
      }
    for (const hz of [1, 0])
      for (const p of [0, 256, 512]) {
        const band = (a0, a1, b0, b1, f) => (hz ? f(a0, b0, a1 - a0, b1 - b0) : f(b0, a0, b1 - b0, a1 - a0));
        band(-20, 532, p - 17, p + 17, (a, b, c, d) => {
          x.fillStyle = 'rgba(0,0,0,.45)';
          x.fillRect(a, b, c, d);
        });
        band(-20, 532, p - 12, p + 12, (a, b, c, d) => {
          x.fillStyle = '#77767c';
          x.fillRect(a, b, c, d);
        });
        band(-20, 532, p - 12, p - 9, (a, b, c, d) => {
          x.fillStyle = 'rgba(220,220,226,.25)';
          x.fillRect(a, b, c, d);
        });
        for (let s = -10; s < 522; s += 22 + r() * 12) {
          const v = 0.8 + r() * 0.35;
          band(s + 2, s + 20, p - 11, p + 11, (a, b, c, d) => {
            x.fillStyle = `rgba(${(120 * v) | 0},${(118 * v) | 0},${(124 * v) | 0},.55)`;
            x.fillRect(a, b, c, d);
          });
          band(s, s + 2, p - 12, p + 12, (a, b, c, d) => {
            x.fillStyle = 'rgba(10,10,12,.7)';
            x.fillRect(a, b, c, d);
          });
        }
      }
    for (const bx of [0, 256, 512])
      for (const by of [0, 256, 512]) {
        x.fillStyle = '#6a6a70';
        x.beginPath();
        x.arc(bx, by, 17, 0, 7);
        x.fill();
        x.strokeStyle = '#26262a';
        x.lineWidth = 3;
        x.beginPath();
        x.arc(bx, by, 13, 0, 7);
        x.stroke();
        x.fillStyle = 'rgba(220,220,226,.25)';
        x.beginPath();
        x.arc(bx - 4, by - 4, 6, 0, 7);
        x.fill();
      }
    LK5.noise(x, w, h, 12, seed + 1);
  });
LOOK[5] = {
  wall: LK5.wall,
  floor: LK5.floor,
  ceil: LK5.ceil,
  wallGeo: LK5.geo,
  wallMat: () => ({ bumpMap: LK5.hm, bumpScale: 0.06, roughness: 0.84, metalness: 0 }),
  floorMat: (fl) => ({ metalnessMap: fl.rough, metalness: 1, bumpScale: 0.035 }),
  ceilMat: (t) => ({ bumpMap: t, bumpScale: 0.05, roughness: 1 }),
};
