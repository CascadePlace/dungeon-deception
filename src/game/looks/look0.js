/*@@LOOK0*/
/* ===== look 0 — The Mossy Cellars: a hand-dug earth cave of layered loam and ochre sandstone, roots, moss and timber shoring ===== */
const L0_REF = [118, 92, 64],
  L0_SB = [0.14, 0.32, 0.4, 0.62, 0.78]; // reference palette; strata boundaries (fraction of wall height from the floor)
function l0Lat(r, n) {
  const a = new Float32Array(n * n);
  for (let i = 0; i < a.length; i++) a[i] = r();
  return a;
}
function l0Oct(r, spec) {
  return spec.map(([n, a]) => [l0Lat(r, n), n, a]);
}
// periodic fractal value noise; u,v >= 0, period 1 in both
function l0Fbm(O, u, v) {
  let s = 0;
  for (let k = 0; k < O.length; k++) {
    const o = O[k],
      L = o[0],
      n = o[1],
      X = u * n,
      Y = v * n,
      xi = Math.floor(X),
      yi = Math.floor(Y),
      fx = X - xi,
      fy = Y - yi,
      x0 = xi % n,
      y0 = yi % n,
      x1 = x0 + 1 === n ? 0 : x0 + 1,
      y1 = y0 + 1 === n ? 0 : y0 + 1,
      sx = fx * fx * (3 - 2 * fx),
      sy = fy * fy * (3 - 2 * fy),
      a = L[y0 * n + x0],
      b = L[y0 * n + x1],
      c = L[y1 * n + x0],
      d = L[y1 * n + x1];
    s += (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * o[2];
  }
  return s;
}
// wavy strata boundary i at horizontal position u (integer harmonics, so it wraps seamlessly)
function l0Sw(i, u) {
  const p = i * 1.7,
    T = 6.2832;
  return (
    L0_SB[i] +
    0.011 * Math.sin(T * 2 * u + p) +
    0.006 * Math.sin(T * 5 * u + p * 2.3) +
    0.0035 * Math.sin(T * 11 * u + p * 0.7) +
    0.002 * Math.sin(T * 23 * u + p * 3.1) +
    0.0012 * Math.sin(T * 41 * u + p * 1.3)
  );
}
// a canvas with per-pixel colour from f(u,v)->[r,g,b]
function l0Px(B, f) {
  const c = document.createElement('canvas');
  c.width = c.height = B;
  const g = c.getContext('2d'),
    id = g.createImageData(B, B),
    A = id.data,
    o = [0, 0, 0];
  for (let py = 0; py < B; py++)
    for (let px = 0; px < B; px++) {
      f((px + 0.5) / B, (py + 0.5) / B, o, px, py);
      const j = (py * B + px) * 4;
      A[j] = o[0];
      A[j + 1] = o[1];
      A[j + 2] = o[2];
      A[j + 3] = 255;
    }
  g.putImageData(id, 0, 0);
  return c;
}
// draw fn() at the wrapped copies a shape of radius m at (cx,cy) needs; both=true also wraps vertically
function l0Wr(x, w, h, cx, cy, m, both, fn) {
  for (let ox = -1; ox <= 1; ox++) {
    const X = cx + ox * w;
    if (X + m < 0 || X - m > w) continue;
    for (let oy = both ? -1 : 0; oy <= (both ? 1 : 0); oy++) {
      const Y = cy + oy * h;
      if (Y + m < 0 || Y - m > h) continue;
      if (!ox && !oy) {
        fn();
        continue;
      }
      x.save();
      x.translate(ox * w, oy * h);
      fn();
      x.restore();
    }
  }
}
function l0Pebble(x, cx, cy, rad, asp, rot, c, v, hl) {
  hl = hl || 0.3;
  x.fillStyle = 'rgba(12,8,4,.55)';
  x.beginPath();
  x.ellipse(cx + 1.2, cy + rad * 0.3 + 1.4, rad * 1.06, rad * asp * 1.06, rot, 0, 6.2832);
  x.fill();
  x.fillStyle = `rgb(${(c[0] * v) | 0},${(c[1] * v) | 0},${(c[2] * v) | 0})`;
  x.beginPath();
  x.ellipse(cx, cy, rad, rad * asp, rot, 0, 6.2832);
  x.fill();
  const g = x.createRadialGradient(
    cx - rad * 0.3,
    cy - rad * 0.35 * asp,
    0,
    cx - rad * 0.3,
    cy - rad * 0.35 * asp,
    rad * 1.15,
  );
  g.addColorStop(0, `rgba(255,240,214,${hl})`);
  g.addColorStop(0.45, `rgba(255,236,206,${hl * 0.2})`);
  g.addColorStop(1, 'rgba(0,0,0,.32)');
  x.fillStyle = g;
  x.fill();
}
function l0Grain(x, w, h, amt, r) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d'),
    id = g.createImageData(256, 256),
    a = id.data;
  for (let i = 0; i < a.length; i += 4) {
    const n = r() - 0.5;
    a[i] = a[i + 1] = a[i + 2] = n > 0 ? 255 : 0;
    a[i + 3] = Math.abs(n) * amt * 1.6;
  }
  g.putImageData(id, 0, 0);
  x.fillStyle = x.createPattern(c, 'repeat');
  x.fillRect(0, 0, w, h);
}
function l0Clump(x, w, h, r, cx, cy, rx, ry, n, dk, both) {
  const MG = [
    [30, 46, 14],
    [46, 70, 22],
    [66, 96, 30],
    [94, 124, 40],
    [128, 148, 58],
  ];
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
  g.addColorStop(0, `rgba(26,40,12,${0.6 * dk})`);
  g.addColorStop(0.7, `rgba(26,40,12,${0.3 * dk})`);
  g.addColorStop(1, 'rgba(26,40,12,0)');
  l0Wr(x, w, h, cx, cy, Math.max(rx, ry), both, () => {
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(cx, cy, rx, ry, 0, 0, 6.2832);
    x.fill();
  });
  for (let j = 0; j < n; j++) {
    let px = cx + (r() + r() + r() - 1.5) * rx * 0.8,
      py = cy + (r() + r() + r() - 1.5) * ry * 0.8;
    px = ((px % w) + w) % w;
    if (both) py = ((py % h) + h) % h;
    const c = MG[Math.min(4, (Math.pow(r(), 1.5) * 5) | 0)],
      rad = 0.8 + r() * 2.6;
    x.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.55 + r() * 0.4})`;
    l0Wr(x, w, h, px, py, rad, both, () => {
      x.beginPath();
      x.arc(px, py, rad, 0, 6.2832);
      x.fill();
    });
    if (r() < 0.18) {
      x.fillStyle = 'rgba(170,196,90,.55)';
      x.fillRect(px - rad * 0.4, py - rad * 0.5, 1.3, 1.3);
    }
  }
}

function l0Wall(pal, moss, seed) {
  return canvasTex(1024, 1024, (x, w, h) => {
    const r = mulberry(seed),
      T = 6.2832,
      m = Math.max(0, Math.min(1.3, moss || 0)),
      pk = [0, 1, 2].map((i) => Math.pow(Math.max(20, pal[i]) / L0_REF[i], 0.45)),
      Y = (hg) => (1 - hg) * h,
      W3 = (fn) => {
        for (const o of [-w, 0, w]) {
          x.save();
          x.translate(o, 0);
          fn();
          x.restore();
        }
      },
      WR = (cx, mm, fn) => l0Wr(x, w, h, cx, 0, mm, false, fn);
    // 1) strata base, per pixel at 512 then upscaled: footing loam, ochre sandstone, red clay, packed earth, pale sandstone, dark topsoil
    const B = 512,
      N1 = l0Oct(r, [
        [4, 0.44],
        [8, 0.28],
        [16, 0.17],
        [32, 0.11],
      ]),
      N2 = l0Oct(r, [
        [3, 0.6],
        [7, 0.4],
      ]),
      BC = [
        [58, 44, 32],
        [150, 114, 72],
        [118, 80, 54],
        [110, 84, 58],
        [154, 126, 90],
        [64, 48, 34],
      ],
      BC2 = [
        [46, 50, 30],
        [124, 98, 70],
        [98, 70, 52],
        [90, 70, 50],
        [138, 118, 90],
        [84, 62, 40],
      ],
      LAM = [0.015, 0.05, 0.03, 0.02, 0.055, 0.015],
      bnd = L0_SB.map((_, i) => {
        const a = new Float32Array(B);
        for (let px = 0; px < B; px++) a[px] = l0Sw(i, (px + 0.5) / B);
        return a;
      });
    const base = l0Px(B, (u, vv, o, px) => {
      const hg = 1 - vv,
        n1 = l0Fbm(N1, u, hg),
        n2 = l0Fbm(N2, u, hg * 1.6);
      let k = 0;
      while (k < 5 && hg > bnd[k][px]) k++;
      const lo = k ? hg - bnd[k - 1][px] : 1,
        up = k < 5 ? bnd[k][px] - hg : 1,
        dd = Math.min(lo, up),
        hj = hg + (n2 - 0.5) * 0.02,
        t = Math.min(1, Math.max(0, (n2 - 0.36) * 2.6)),
        lm = LAM[k] * Math.min(1, Math.max(0, (n1 - 0.38) * 4)),
        lam = 1 + lm * Math.sin(hj * 300 + n1 * 34) + lm * 0.6 * Math.sin(hj * 780 + n2 * 40),
        sh =
          (1 - 0.32 * Math.exp(-dd / 0.005) - 0.14 * Math.exp(-dd / 0.03)) *
          (0.6 + 0.62 * n1) *
          lam *
          (0.6 + 0.4 * Math.min(1, hg / 0.22)) *
          (0.74 + 0.26 * Math.min(1, (1 - hg) / 0.1)),
        c0 = BC[k],
        c1 = BC2[k];
      for (let c = 0; c < 3; c++) o[c] = (c0[c] + (c1[c] - c0[c]) * t) * sh * pk[c];
    });
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(base, 0, 0, w, h);
    // 2) strata seams: dark gaps, shadow under overhanging layers, lit lips on ledges
    x.lineJoin = x.lineCap = 'round';
    const sPath = (i, dy) => {
      x.beginPath();
      for (let s = 0; s <= 160; s++) {
        const u = s / 160,
          yy = Y(l0Sw(i, u)) + dy;
        s ? x.lineTo(u * w, yy) : x.moveTo(u * w, yy);
      }
    };
    for (let i = 0; i < 5; i++) {
      if (i === 2 || i === 3)
        for (let d = 3; d < 30; d += 3) {
          sPath(i, d);
          x.strokeStyle = `rgba(14,9,4,${0.09 * (1 - d / 30)})`;
          x.lineWidth = 4;
          x.stroke();
        }
      for (let s = 0; s < 160;) {
        const n = 4 + ((r() * 14) | 0),
          al = 0.25 + r() * 0.45,
          lw = 1.2 + r() * 2.6;
        x.beginPath();
        for (let q = s; q <= Math.min(160, s + n); q++) {
          const u = q / 160,
            yy = Y(l0Sw(i, u)) + (r() - 0.5) * 1.2;
          q > s ? x.lineTo(u * w, yy) : x.moveTo(u * w, yy);
        }
        x.strokeStyle = `rgba(16,10,5,${al})`;
        x.lineWidth = lw;
        x.stroke();
        s += n;
      }
      if (i === 1 || i === 4) {
        sPath(i, 4);
        x.strokeStyle = 'rgba(255,226,176,.2)';
        x.lineWidth = 2;
        x.stroke();
      }
    }
    // 3) seep stains running down from the seams
    for (let i = 0; i < 28; i++) {
      const u = r(),
        bi = (r() * 5) | 0,
        cx = u * w,
        y0 = Y(l0Sw(bi, u)) + 2,
        len = 30 + r() * 180,
        sw = 3 + r() * 12,
        bend = (r() - 0.5) * 8;
      WR(cx, sw + 8, () => {
        const g = x.createLinearGradient(0, y0, 0, y0 + len);
        g.addColorStop(0, 'rgba(14,10,6,.36)');
        g.addColorStop(1, 'rgba(14,10,6,0)');
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(cx - sw / 2, y0);
        x.quadraticCurveTo(cx - sw * 0.3 + bend, y0 + len * 0.6, cx + bend, y0 + len);
        x.quadraticCurveTo(cx + sw * 0.3 + bend, y0 + len * 0.6, cx + sw / 2, y0);
        x.fill();
      });
    }
    // 4) pick and spade scrapes left by the diggers, soft erosion pockets in the sandstone
    for (let i = 0; i < 34; i++) {
      const k = [0, 3, 3, 3, 5, 5, 2][(r() * 7) | 0],
        lo = k ? L0_SB[k - 1] : 0,
        hi = k < 5 ? L0_SB[k] : 1,
        cx = r() * w,
        cy = Y(lo + (0.2 + 0.6 * r()) * (hi - lo)),
        a = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.6),
        n = 2 + ((r() * 2) | 0),
        len = 34 + r() * 50,
        gap = 6 + r() * 6,
        cv = (r() - 0.5) * 14,
        al = 0.1 + r() * 0.14;
      WR(cx, 90, () => {
        x.save();
        x.translate(cx, cy);
        x.rotate(a);
        for (let j = 0; j < n; j++) {
          const ox = (j - n / 2) * gap;
          x.beginPath();
          x.moveTo(ox, -len / 2);
          x.quadraticCurveTo(ox + cv, 0, ox, len / 2);
          x.strokeStyle = `rgba(18,11,5,${al})`;
          x.lineWidth = 2.4;
          x.stroke();
          x.beginPath();
          x.moveTo(ox + 2, -len / 2);
          x.quadraticCurveTo(ox + 2 + cv, 0, ox + 2, len / 2);
          x.strokeStyle = `rgba(236,196,146,${al * 0.5})`;
          x.lineWidth = 1.3;
          x.stroke();
        }
        x.restore();
      });
    }
    for (let i = 0; i < 46; i++) {
      const k = r() < 0.5 ? 1 : 4,
        cx = r() * w,
        cy = Y(L0_SB[k - 1] + (0.2 + 0.6 * r()) * (L0_SB[k] - L0_SB[k - 1])),
        rx = 6 + r() * 24,
        ry = rx * (0.4 + r() * 0.3);
      WR(cx, rx + 3, () => {
        const g = x.createRadialGradient(cx, cy - ry * 0.2, 0, cx, cy, rx);
        g.addColorStop(0, 'rgba(26,16,8,.42)');
        g.addColorStop(1, 'rgba(26,16,8,0)');
        x.fillStyle = g;
        x.beginPath();
        x.ellipse(cx, cy, rx, ry, 0, 0, T);
        x.fill();
        x.strokeStyle = 'rgba(250,220,170,.14)';
        x.lineWidth = 1.5;
        x.beginPath();
        x.ellipse(cx, cy, rx * 0.8, ry * 0.8, 0, 0.3, PI - 0.3);
        x.stroke();
      });
    }
    // 5) embedded pebbles, mostly in the earth layers
    const PB = [0.16, 0.1, 0.03, 0.44, 0.05, 0.22],
      PC = [
        [92, 86, 76],
        [110, 102, 90],
        [128, 120, 104],
        [66, 58, 50],
        [110, 80, 56],
        [80, 74, 66],
      ];
    for (let i = 0; i < 400; i++) {
      let q = r(),
        k = 0;
      while (k < 5 && q > PB[k]) {
        q -= PB[k];
        k++;
      }
      const lo = k ? L0_SB[k - 1] : 0,
        hi = k < 5 ? L0_SB[k] : 1,
        cx = r() * w,
        cy = Y(lo + (0.14 + 0.72 * r()) * (hi - lo)),
        rad = 1.6 + Math.pow(r(), 2.6) * (k === 3 || k === 0 ? 15 : 9),
        asp = 0.55 + r() * 0.4,
        rot = r() * PI,
        c = PC[(r() * 6) | 0],
        v = 0.75 + r() * 0.4;
      WR(cx, rad + 4, () => l0Pebble(x, cx, cy, rad, asp, rot, c, v, 0.18));
    }
    // 6) cracks through the sandstone
    for (let i = 0; i < 34; i++) {
      const k = [1, 4, 4, 1, 3][(r() * 5) | 0],
        lo = L0_SB[k - 1],
        hi = k < 5 ? L0_SB[k] : 1,
        pts = [];
      let cx = r() * w,
        cy = Y(hi) + 4;
      pts.push([cx, cy]);
      const n = 3 + ((r() * 5) | 0),
        len = (Y(lo) - Y(hi)) * (0.4 + r() * 0.6);
      for (let j = 0; j < n; j++) {
        cx += (r() - 0.5) * 26;
        cy += (len / n) * (0.6 + r() * 0.5);
        pts.push([cx, cy]);
      }
      const lw = 0.8 + r() * 1.6;
      W3(() => {
        x.beginPath();
        pts.forEach((p, j) => (j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
        x.strokeStyle = 'rgba(16,10,5,.75)';
        x.lineWidth = lw;
        x.stroke();
        x.save();
        x.translate(1.2, 1);
        x.strokeStyle = 'rgba(255,230,190,.14)';
        x.lineWidth = lw * 0.7;
        x.stroke();
        x.restore();
      });
    }
    // 7) root tendrils dangling from the topsoil, plus hair roots
    const roots = [],
      grow = (cx, cy, ang, len, wd, dep) => {
        const P = [[cx, cy, wd]],
          n = Math.max(3, (len / 14) | 0);
        for (let j = 0; j < n; j++) {
          ang += (r() - 0.5) * 0.55;
          ang += (PI / 2 - ang) * 0.14;
          cx += Math.cos(ang) * 14;
          cy += Math.sin(ang) * 14;
          const ww = wd * (1 - ((j + 1) / n) * 0.85);
          P.push([cx, cy, ww]);
          if (dep < 2 && r() < 0.13)
            grow(cx, cy, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * (0.25 + r() * 0.3), ww * 0.75, dep + 1);
        }
        roots.push(P);
      };
    for (let i = 0; i < 15; i++)
      grow(r() * w, -4, PI / 2 + (r() - 0.5) * 0.6, 60 + Math.pow(r(), 1.5) * 520, 3 + r() * 5, 0);
    const hair = [];
    for (let i = 0; i < 120; i++) {
      const cy = Y(0.78 + r() * 0.22),
        cx = r() * w,
        a = PI / 2 + (r() - 0.5) * 2.4,
        l = 8 + r() * 30;
      hair.push([
        cx,
        cy,
        cx + Math.cos(a) * l,
        cy + Math.sin(a) * l,
        cx + Math.cos(a) * l * 0.5 + (r() - 0.5) * 10,
        cy + Math.sin(a) * l * 0.5 + (r() - 0.5) * 10,
        r() < 0.4,
      ]);
    }
    W3(() => {
      x.lineWidth = 1;
      for (const q of hair) {
        x.strokeStyle = q[6] ? 'rgba(178,140,96,.5)' : 'rgba(30,20,12,.7)';
        x.beginPath();
        x.moveTo(q[0], q[1]);
        x.quadraticCurveTo(q[4], q[5], q[2], q[3]);
        x.stroke();
      }
      for (const P of roots)
        for (let j = 1; j < P.length; j++) {
          const a = P[j - 1],
            b = P[j];
          x.strokeStyle = 'rgba(10,6,3,.42)';
          x.lineWidth = a[2] + 2.5;
          x.beginPath();
          x.moveTo(a[0] + 1.5, a[1] + 2);
          x.lineTo(b[0] + 1.5, b[1] + 2);
          x.stroke();
        }
      for (const P of roots)
        for (let j = 1; j < P.length; j++) {
          const a = P[j - 1],
            b = P[j];
          x.strokeStyle = 'rgb(58,40,24)';
          x.lineWidth = a[2];
          x.beginPath();
          x.moveTo(a[0], a[1]);
          x.lineTo(b[0], b[1]);
          x.stroke();
          x.strokeStyle = 'rgba(170,128,84,.45)';
          x.lineWidth = Math.max(0.6, a[2] * 0.35);
          x.beginPath();
          x.moveTo(a[0] - a[2] * 0.25, a[1]);
          x.lineTo(b[0] - b[2] * 0.25, b[1]);
          x.stroke();
        }
    });
    // 8) lichen speckles on the sandstone, then moss: thick at the damp foot, along the ledges, in stray patches
    for (let i = 0; i < 160; i++) {
      const k = r() < 0.5 ? 1 : 4,
        cx = r() * w,
        cy = Y(L0_SB[k - 1] + r() * (L0_SB[k] - L0_SB[k - 1])),
        rad = 1 + r() * 2.4;
      x.fillStyle = `rgba(${(170 + r() * 30) | 0},${(176 + r() * 30) | 0},${(130 + r() * 20) | 0},${0.2 + r() * 0.25})`;
      WR(cx, rad, () => {
        x.beginPath();
        x.arc(cx, cy, rad, 0, T);
        x.fill();
      });
    }
    if (m > 0) {
      for (let i = 0; i < 70 * m; i++) {
        const rx = 14 + r() * 40;
        l0Clump(x, w, h, r, r() * w, Y(Math.pow(r(), 1.4) * 0.13), rx, 8 + r() * 18, (rx * 1.7) | 0, 1, false);
      }
      for (let i = 0; i < 46 * m; i++) {
        const bi = r() < 0.5 ? 1 : 4,
          u = r(),
          cx = u * w,
          cy = Y(l0Sw(bi, u)) + 5 + r() * 9,
          rx = 16 + r() * 44;
        l0Clump(x, w, h, r, cx, cy, rx, 5 + r() * 9, (rx * 1.4) | 0, 0.9, false);
        if (r() < 0.4) {
          const n = (10 + r() * 26) | 0;
          for (let j = 0; j < n; j++) {
            const px = (((cx + (r() - 0.5) * 5) % w) + w) % w,
              py = cy + j * 2.4,
              rad = Math.max(0.6, 2.4 - j * 0.07);
            x.fillStyle = `rgba(${(50 + r() * 40) | 0},${(76 + r() * 44) | 0},${(24 + r() * 14) | 0},.8)`;
            WR(px, rad, () => {
              x.beginPath();
              x.arc(px, py, rad, 0, T);
              x.fill();
            });
          }
        }
      }
      for (let i = 0; i < 20 * m; i++) {
        const rx = 10 + r() * 28;
        l0Clump(x, w, h, r, r() * w, Y(0.12 + r() * 0.76), rx, rx * (0.5 + r() * 0.4), (rx * 1.3) | 0, 0.8, false);
      }
    }
    // 9) shadow under the ceiling, damp darkening at the foot
    let g = x.createLinearGradient(0, 0, 0, h * 0.14);
    g.addColorStop(0, 'rgba(8,5,2,.55)');
    g.addColorStop(1, 'rgba(8,5,2,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h * 0.14);
    g = x.createLinearGradient(0, h * 0.84, 0, h);
    g.addColorStop(0, 'rgba(6,8,3,0)');
    g.addColorStop(1, 'rgba(6,8,3,.4)');
    x.fillStyle = g;
    x.fillRect(0, h * 0.84, w, h * 0.16);
    l0Grain(x, w, h, 22, r);
  });
}

function l0Floor(pal, seed) {
  const r = mulberry(seed),
    T = 6.2832,
    pk = [0, 1, 2].map((i) => Math.pow(Math.max(20, pal[i]) / L0_REF[i], 0.35));
  const mud = [];
  for (let i = 0; i < 8; i++) {
    const b = [];
    for (let j = 0; j < 5; j++) b.push([(r() - 0.5) * 0.6, (r() - 0.5) * 0.6, 0.5 + r() * 0.5]);
    mud.push({ u: r(), v: r(), s: 0.03 + r() * 0.055, a: 0.5 + r() * 0.45, o: r() * PI, b });
  }
  const big = [];
  for (let i = 0; i < 28; i++)
    big.push({ u: r(), v: r(), s: 0.008 + r() * 0.014, a: 0.55 + r() * 0.35, o: r() * PI, c: 0.7 + r() * 0.45 });
  const map = canvasTex(1024, 1024, (x, w, h) => {
    const WR = (cx, cy, mm, fn) => l0Wr(x, w, h, cx, cy, mm, true, fn);
    // loamy base: dark wet loam, drier crumbly patches, greenish mossy dirt
    const N1 = l0Oct(r, [
        [4, 0.42],
        [8, 0.26],
        [16, 0.16],
        [32, 0.1],
        [64, 0.06],
      ]),
      N2 = l0Oct(r, [
        [5, 0.6],
        [10, 0.4],
      ]),
      N3 = l0Oct(r, [
        [6, 0.55],
        [12, 0.45],
      ]);
    const base = l0Px(256, (u, v, o) => {
      const n1 = l0Fbm(N1, u, v),
        dry = Math.min(1, Math.max(0, (l0Fbm(N2, u, v) - 0.5) * 3.2)),
        gr = Math.min(1, Math.max(0, (l0Fbm(N3, u, v) - 0.58) * 4)),
        s = 0.62 + 0.72 * n1;
      const c0 = [50, 37, 26],
        c1 = [96, 72, 46],
        c2 = [44, 52, 26];
      for (let c = 0; c < 3; c++)
        o[c] = (c0[c] + (c1[c] - c0[c]) * dry * 0.85 + (c2[c] - c0[c]) * gr * 0.75) * s * pk[c];
    });
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(base, 0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,.32)';
    for (let i = 0; i < 4200; i++) x.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6);
    x.fillStyle = 'rgba(196,164,120,.18)';
    for (let i = 0; i < 3200; i++) x.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6);
    // mud patches: dark, wet, a dull sheen
    for (const M of mud) {
      const cx = M.u * w,
        cy = M.v * h,
        rx = M.s * w,
        ry = rx * M.a;
      WR(cx, cy, rx * 1.4, () => {
        x.save();
        x.translate(cx, cy);
        x.rotate(M.o);
        for (const [ox, oy, s] of M.b) {
          const g = x.createRadialGradient(ox * rx, oy * ry, 0, ox * rx, oy * ry, rx * s);
          g.addColorStop(0, 'rgba(30,22,14,.62)');
          g.addColorStop(0.7, 'rgba(34,25,16,.4)');
          g.addColorStop(1, 'rgba(34,25,16,0)');
          x.fillStyle = g;
          x.beginPath();
          x.ellipse(ox * rx, oy * ry, rx * s, ry * s, 0, 0, T);
          x.fill();
        }
        x.fillStyle = 'rgba(110,116,118,.1)';
        x.beginPath();
        x.ellipse(-rx * 0.15, -ry * 0.2, rx * 0.45, ry * 0.28, 0, 0, T);
        x.fill();
        x.restore();
      });
    }
    // half-buried flat stones
    for (const S of big) {
      const cx = S.u * w,
        cy = S.v * h,
        rad = S.s * w,
        c = [100, 94, 84];
      WR(cx, cy, rad + 5, () => {
        l0Pebble(x, cx, cy, rad, S.a, S.o, c, S.c * 0.85, 0.2);
        x.strokeStyle = 'rgba(40,30,20,.55)';
        x.lineWidth = 2.5;
        x.beginPath();
        x.ellipse(cx, cy, rad, rad * S.a, S.o, 0, T);
        x.stroke();
      });
    }
    // twigs
    for (let i = 0; i < 55; i++) {
      let cx = r() * w,
        cy = r() * h,
        a = r() * T;
      const P = [[cx, cy]],
        n = 2 + ((r() * 3) | 0),
        lw = 0.8 + r() * 1.8;
      for (let j = 0; j < n; j++) {
        a += (r() - 0.5) * 0.8;
        cx += Math.cos(a) * (8 + r() * 12);
        cy += Math.sin(a) * (8 + r() * 12);
        P.push([cx, cy]);
      }
      const bj = 1 + ((r() * (n - 1)) | 0),
        ba = a + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.5),
        bl = 5 + r() * 9;
      WR(P[0][0], P[0][1], 60, () => {
        x.lineCap = 'round';
        x.strokeStyle = 'rgba(8,5,2,.45)';
        x.lineWidth = lw + 1.2;
        x.beginPath();
        P.forEach((p, j) => (j ? x.lineTo(p[0] + 1, p[1] + 1.5) : x.moveTo(p[0] + 1, p[1] + 1.5)));
        x.stroke();
        x.strokeStyle = 'rgb(92,66,40)';
        x.lineWidth = lw;
        x.beginPath();
        P.forEach((p, j) => (j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
        x.moveTo(P[bj][0], P[bj][1]);
        x.lineTo(P[bj][0] + Math.cos(ba) * bl, P[bj][1] + Math.sin(ba) * bl);
        x.stroke();
      });
    }
    // small stones and grit
    const SC = [
      [96, 88, 78],
      [112, 102, 88],
      [76, 70, 62],
      [124, 112, 96],
      [100, 80, 60],
    ];
    for (let i = 0; i < 260; i++) {
      const cx = r() * w,
        cy = r() * h,
        rad = 2 + Math.pow(r(), 2.6) * 8,
        asp = 0.5 + r() * 0.4,
        rot = r() * PI,
        c = SC[(r() * 5) | 0],
        v = 0.7 + r() * 0.4;
      WR(cx, cy, rad + 4, () => l0Pebble(x, cx, cy, rad, asp, rot, c, v, 0.22));
    }
    // mossy dirt patches
    for (let i = 0; i < 16; i++) {
      const rx = 12 + r() * 30;
      l0Clump(x, w, h, r, r() * w, r() * h, rx, rx * (0.6 + r() * 0.4), (rx * 1.2) | 0, 0.7, true);
    }
    // fallen leaves, drifted into piles
    const LC = [
        [170, 118, 46],
        [146, 66, 30],
        [104, 70, 38],
        [186, 152, 74],
        [96, 104, 42],
        [124, 90, 40],
        [80, 56, 32],
      ],
      drift = [];
    for (let i = 0; i < 12; i++) drift.push([r() * w, r() * h]);
    for (let i = 0; i < 520; i++) {
      let cx, cy;
      if (r() < 0.6) {
        const d = drift[(r() * 12) | 0];
        cx = d[0] + (r() + r() + r() - 1.5) * 70;
        cy = d[1] + (r() + r() + r() - 1.5) * 70;
      } else {
        cx = r() * w;
        cy = r() * h;
      }
      cx = ((cx % w) + w) % w;
      cy = ((cy % h) + h) % h;
      const L = 10 + r() * 11,
        a = r() * T,
        c = LC[(r() * 7) | 0],
        v = 0.7 + r() * 0.45,
        wd = 0.28 + r() * 0.16,
        col = `rgba(${(c[0] * v) | 0},${(c[1] * v) | 0},${(c[2] * v) | 0},.92)`;
      WR(cx, cy, L, () => {
        x.save();
        x.translate(cx, cy);
        x.rotate(a);
        x.fillStyle = 'rgba(10,6,3,.4)';
        x.beginPath();
        x.moveTo(-L / 2 + 1.4, 1.8);
        x.quadraticCurveTo(1.4, -L * wd + 1.8, L / 2 + 1.4, 1.8);
        x.quadraticCurveTo(1.4, L * wd + 1.8, -L / 2 + 1.4, 1.8);
        x.fill();
        x.fillStyle = col;
        x.beginPath();
        x.moveTo(-L / 2, 0);
        x.quadraticCurveTo(0, -L * wd, L / 2, 0);
        x.quadraticCurveTo(0, L * wd, -L / 2, 0);
        x.fill();
        x.strokeStyle = 'rgba(40,24,10,.5)';
        x.lineWidth = 0.8;
        x.beginPath();
        x.moveTo(-L / 2 - 2.5, 0);
        x.lineTo(L / 2, 0);
        x.stroke();
        x.restore();
      });
    }
    // grass tufts seen from above
    for (let i = 0; i < 85; i++) {
      const cx = r() * w,
        cy = r() * h,
        n = 7 + ((r() * 10) | 0),
        bl = [];
      for (let j = 0; j < n; j++) {
        const a = r() * T,
          l = 7 + r() * 13,
          c = [60 + r() * 70, 88 + r() * 60, 26 + r() * 26];
        bl.push([a, l, (r() - 0.5) * 0.6, `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`, 1.2 + r() * 1.2]);
      }
      WR(cx, cy, 22, () => {
        x.fillStyle = 'rgba(22,32,12,.6)';
        x.beginPath();
        x.arc(cx, cy, 5, 0, T);
        x.fill();
        x.lineCap = 'round';
        for (const [a, l, cv, c, lw] of bl) {
          const ex = cx + Math.cos(a) * l,
            ey = cy + Math.sin(a) * l,
            mx = cx + Math.cos(a + cv) * l * 0.5,
            my = cy + Math.sin(a + cv) * l * 0.5;
          x.strokeStyle = 'rgba(8,10,4,.5)';
          x.lineWidth = lw + 1;
          x.beginPath();
          x.moveTo(cx + 1, cy + 1.5);
          x.quadraticCurveTo(mx + 1, my + 1.5, ex + 1, ey + 1.5);
          x.stroke();
          x.strokeStyle = c;
          x.lineWidth = lw;
          x.beginPath();
          x.moveTo(cx, cy);
          x.quadraticCurveTo(mx, my, ex, ey);
          x.stroke();
        }
      });
    }
    l0Grain(x, w, h, 18, r);
  });
  const rough = canvasTex(
    512,
    512,
    (x, w, h) => {
      const WR = (cx, cy, mm, fn) => l0Wr(x, w, h, cx, cy, mm, true, fn);
      x.fillStyle = 'rgb(232,232,232)';
      x.fillRect(0, 0, w, h);
      for (const M of mud) {
        const cx = M.u * w,
          cy = M.v * h,
          rx = M.s * w,
          ry = rx * M.a;
        WR(cx, cy, rx * 1.4, () => {
          x.save();
          x.translate(cx, cy);
          x.rotate(M.o);
          for (const [ox, oy, s] of M.b) {
            const g = x.createRadialGradient(ox * rx, oy * ry, 0, ox * rx, oy * ry, rx * s);
            g.addColorStop(0, 'rgba(60,60,60,.95)');
            g.addColorStop(0.7, 'rgba(80,80,80,.7)');
            g.addColorStop(1, 'rgba(80,80,80,0)');
            x.fillStyle = g;
            x.beginPath();
            x.ellipse(ox * rx, oy * ry, rx * s, ry * s, 0, 0, T);
            x.fill();
          }
          x.restore();
        });
      }
      for (const S of big) {
        const cx = S.u * w,
          cy = S.v * h,
          rad = S.s * w;
        x.fillStyle = 'rgb(178,178,178)';
        WR(cx, cy, rad, () => {
          x.beginPath();
          x.ellipse(cx, cy, rad, rad * S.a, S.o, 0, T);
          x.fill();
        });
      }
    },
    false,
  );
  map.repeat.set(2, 2);
  rough.repeat.set(2, 2);
  return { map, rough };
}

function l0Ceil(pal, seed) {
  return canvasTex(512, 512, (x, w, h) => {
    const r = mulberry(seed),
      T = 6.2832,
      pk = [0, 1, 2].map((i) => Math.pow(Math.max(20, pal[i]) / L0_REF[i], 0.35)),
      WR = (cx, cy, mm, fn) => l0Wr(x, w, h, cx, cy, mm, true, fn);
    const N1 = l0Oct(r, [
        [4, 0.45],
        [8, 0.27],
        [16, 0.16],
        [32, 0.12],
      ]),
      N2 = l0Oct(r, [
        [5, 0.6],
        [10, 0.4],
      ]);
    const base = l0Px(128, (u, v, o) => {
      const n1 = l0Fbm(N1, u, v),
        oc = Math.min(1, Math.max(0, (l0Fbm(N2, u, v) - 0.56) * 3.5)),
        s = 0.6 + 0.75 * n1,
        c0 = [52, 38, 26],
        c1 = [118, 88, 54];
      for (let c = 0; c < 3; c++) o[c] = (c0[c] + (c1[c] - c0[c]) * oc * 0.7) * s * pk[c];
    });
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(base, 0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const cx = r() * w,
        cy = r() * h,
        rad = 1.5 + Math.pow(r(), 2) * 6,
        asp = 0.6 + r() * 0.35,
        rot = r() * PI,
        v = 0.7 + r() * 0.4;
      WR(cx, cy, rad + 3, () => l0Pebble(x, cx, cy, rad, asp, rot, [110, 100, 88], v));
    }
    // a tangle of roots threading the earth overhead
    const roots = [],
      grow = (cx, cy, ang, len, wd, dep) => {
        const P = [[cx, cy, wd]],
          n = Math.max(3, (len / 10) | 0);
        for (let j = 0; j < n; j++) {
          ang += (r() - 0.5) * 0.7;
          cx += Math.cos(ang) * 10;
          cy += Math.sin(ang) * 10;
          const ww = wd * (1 - ((j + 1) / n) * 0.8);
          P.push([cx, cy, ww]);
          if (dep < 2 && r() < 0.12)
            grow(cx, cy, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7), len * (0.3 + r() * 0.3), ww * 0.75, dep + 1);
        }
        roots.push(P);
      };
    for (let i = 0; i < 20; i++) grow(r() * w, r() * h, r() * T, 90 + r() * 260, 2.5 + r() * 6, 0);
    const hair = [];
    for (let i = 0; i < 220; i++) {
      const cx = r() * w,
        cy = r() * h,
        a = r() * T,
        l = 5 + r() * 18;
      hair.push([
        cx,
        cy,
        cx + Math.cos(a) * l,
        cy + Math.sin(a) * l,
        cx + Math.cos(a) * l * 0.5 + (r() - 0.5) * 7,
        cy + Math.sin(a) * l * 0.5 + (r() - 0.5) * 7,
        r() < 0.35,
      ]);
    }
    for (const o of [
      [-w, -h],
      [0, -h],
      [w, -h],
      [-w, 0],
      [0, 0],
      [w, 0],
      [-w, h],
      [0, h],
      [w, h],
    ]) {
      x.save();
      x.translate(o[0], o[1]);
      x.lineCap = x.lineJoin = 'round';
      x.lineWidth = 0.9;
      for (const q of hair) {
        x.strokeStyle = q[6] ? 'rgba(170,132,90,.45)' : 'rgba(24,16,9,.65)';
        x.beginPath();
        x.moveTo(q[0], q[1]);
        x.quadraticCurveTo(q[4], q[5], q[2], q[3]);
        x.stroke();
      }
      for (const P of roots)
        for (let j = 1; j < P.length; j++) {
          const a = P[j - 1],
            b = P[j];
          x.strokeStyle = 'rgba(8,5,2,.45)';
          x.lineWidth = a[2] + 2.2;
          x.beginPath();
          x.moveTo(a[0] + 1, a[1] + 1.5);
          x.lineTo(b[0] + 1, b[1] + 1.5);
          x.stroke();
        }
      for (const P of roots)
        for (let j = 1; j < P.length; j++) {
          const a = P[j - 1],
            b = P[j];
          x.strokeStyle = 'rgb(62,43,26)';
          x.lineWidth = a[2];
          x.beginPath();
          x.moveTo(a[0], a[1]);
          x.lineTo(b[0], b[1]);
          x.stroke();
          x.strokeStyle = 'rgba(176,134,88,.4)';
          x.lineWidth = Math.max(0.6, a[2] * 0.32);
          x.beginPath();
          x.moveTo(a[0] - a[2] * 0.22, a[1] - a[2] * 0.22);
          x.lineTo(b[0] - b[2] * 0.22, b[1] - b[2] * 0.22);
          x.stroke();
        }
      x.restore();
    }
    for (let i = 0; i < 14; i++) {
      const rx = 8 + r() * 20;
      l0Clump(x, w, h, r, r() * w, r() * h, rx, rx * (0.6 + r() * 0.4), rx | 0, 0.6, true);
    }
    l0Grain(x, w, h, 22, r);
  });
}

// irregular hand-dug wall block: strata ledges and lumps on each side face, edges left on the tile boundary so neighbours meet seamlessly
function l0WallGeo() {
  const HT = TILE / 2,
    HW = WH / 2,
    NU = 8,
    VS = [0, 0.06, 0.14, 0.23, 0.32, 0.36, 0.4, 0.51, 0.62, 0.7, 0.78, 0.89, 1],
    DV = [0, 0.04, -0.06, -0.02, -0.06, -0.17, -0.13, -0.1, -0.05, -0.01, -0.05, -0.15, 0],
    O = [[l0Lat(mulberry(4242), 16), 16, 1]],
    pos = [],
    uv = [],
    idx = [],
    ss = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)),
    NV = VS.length;
  [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ].forEach(([nx, nz], f) => {
    const rx = nz,
      rz = -nx,
      b = pos.length / 3;
    for (let j = 0; j < NV; j++) {
      const v = VS[j],
        wv = ss(v / 0.05) * ss((1 - v) / 0.08);
      for (let i = 0; i <= NU; i++) {
        const u = i / NU,
          wu = ss(u / 0.22) * ss((1 - u) / 0.22),
          lump = l0Fbm(O, u * 0.25 + f * 0.25, v * 0.5 + 0.25);
        const d = Math.max(-0.24, Math.min(0.06, (DV[j] + (lump - 0.5) * 0.24 * wv) * wu)),
          s = (u - 0.5) * TILE;
        pos.push(nx * (HT + d) + rx * s, v * WH - HW, nz * (HT + d) + rz * s);
        uv.push(u, v);
      }
    }
    for (let j = 0; j < NV - 1; j++)
      for (let i = 0; i < NU; i++) {
        const a = b + j * (NU + 1) + i;
        idx.push(a, a + 1, a + NU + 2, a, a + NU + 2, a + NU + 1);
      }
  });
  for (const [yy, up] of [
    [HW, 1],
    [-HW, 0],
  ]) {
    const b = pos.length / 3;
    pos.push(-HT, yy, -HT, -HT, yy, HT, HT, yy, HT, HT, yy, -HT);
    uv.push(0, 0, 0, 1, 1, 1, 1, 0);
    if (up) idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    else idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // edge columns get the flat face normal so neighbouring tiles shade identically across the seam
  const N = g.attributes.normal;
  [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ].forEach(([nx, nz], f) => {
    for (let j = 0; j < NV; j++) for (const i of [0, NU]) N.setXYZ(f * NV * (NU + 1) + j * (NU + 1) + i, nx, 0, nz);
  });
  return g;
}

// shared decor assets for the cellars (kept across levels, like the other THEME_TX/THEME_GEO entries)
function l0Assets() {
  const T = THEME_TX,
    G = THEME_GEO;
  if (!T.l0wood) {
    T.l0wood = canvasTex(128, 512, (x, w, h) => {
      const r = mulberry(31);
      x.fillStyle = '#6a4a2c';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const cx = r() * w,
          a = 0.08 + r() * 0.22;
        x.strokeStyle = r() < 0.6 ? `rgba(30,18,8,${a})` : `rgba(200,160,110,${a * 0.6})`;
        x.lineWidth = 1 + r() * 4;
        x.beginPath();
        x.moveTo(cx, 0);
        for (let y = 32; y <= h; y += 32) x.lineTo(cx + Math.sin(y * 0.02 + i) * 3 + (r() - 0.5) * 2, y);
        x.stroke();
      }
      for (let i = 0; i < 4; i++) {
        const cx = 14 + r() * (w - 28),
          cy = r() * h,
          ax = 3 + r() * 4,
          ay = 7 + r() * 8;
        x.fillStyle = 'rgba(36,20,10,.7)';
        x.beginPath();
        x.ellipse(cx, cy, ax, ay, 0, 0, 6.3);
        x.fill();
        x.strokeStyle = 'rgba(40,24,10,.35)';
        x.lineWidth = 1.5;
        for (let k = 1; k < 4; k++) {
          x.beginPath();
          x.ellipse(cx, cy, ax + k * 4, ay + k * 7, 0, 0, 6.3);
          x.stroke();
        }
      }
      for (let y = 0; y < h; y += 18 + r() * 30) {
        const g = x.createLinearGradient(0, y, 0, y + 24);
        g.addColorStop(0, 'rgba(255,220,170,.08)');
        g.addColorStop(1, 'rgba(0,0,0,.13)');
        x.fillStyle = g;
        x.fillRect(0, y, w, 24);
      }
      const g = x.createLinearGradient(0, h * 0.72, 0, h);
      g.addColorStop(0, 'rgba(12,10,4,0)');
      g.addColorStop(1, 'rgba(12,14,4,.55)');
      x.fillStyle = g;
      x.fillRect(0, h * 0.72, w, h * 0.28);
      l0Grain(x, w, h, 24, r);
    });
    T.l0fern = canvasTex(64, 256, (x) => {
      const r = mulberry(57);
      x.lineCap = 'round';
      for (let i = 0; i < 17; i++) {
        const t = i / 17,
          y = 246 - t * 232,
          L = (4 + 25 * Math.sin(PI * Math.min(1, t * 0.9 + 0.12))) * (1 - t * 0.3);
        for (const sd of [-1, 1]) {
          x.save();
          x.translate(32, y + sd * 2.5);
          x.rotate(sd * (1.2 - t * 0.35));
          x.fillStyle = `rgb(${(40 + r() * 30) | 0},${(78 + r() * 40) | 0},${(20 + r() * 16) | 0})`;
          x.beginPath();
          x.ellipse(0, -L / 2, 1 + L * 0.09, L / 2, 0, 0, 6.3);
          x.fill();
          x.strokeStyle = 'rgba(20,40,10,.6)';
          x.lineWidth = 0.7;
          x.beginPath();
          x.moveTo(0, 0);
          x.lineTo(0, -L);
          x.stroke();
          x.restore();
        }
      }
      x.strokeStyle = '#3a5a1c';
      x.lineWidth = 2.2;
      x.beginPath();
      x.moveTo(32, 256);
      x.quadraticCurveTo(33, 128, 32, 6);
      x.stroke();
    });
    T.l0grass = canvasTex(128, 128, (x) => {
      const r = mulberry(77);
      x.lineCap = 'round';
      for (let i = 0; i < 42; i++) {
        const bx = 18 + r() * 92,
          top = 8 + r() * 72,
          lean = (r() - 0.5) * 50,
          dry = r() < 0.2;
        x.strokeStyle = dry
          ? `rgb(${(150 + r() * 40) | 0},${(130 + r() * 30) | 0},${(70 + r() * 20) | 0})`
          : `rgb(${(56 + r() * 60) | 0},${(88 + r() * 62) | 0},${(22 + r() * 24) | 0})`;
        x.lineWidth = 1.5 + r() * 2;
        x.beginPath();
        x.moveTo(bx, 128);
        x.quadraticCurveTo(bx + lean * 0.2, (128 + top) / 2, bx + lean, top);
        x.stroke();
      }
    });
    const fr = new THREE.PlaneGeometry(1, 1, 1, 4).translate(0, 0.5, 0),
      p = fr.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setZ(i, 0.42 * y * y);
    }
    fr.computeVertexNormals();
    fr.userData.keep = 1;
    G.l0frond = fr;
    G.l0up = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    G.l0up.userData.keep = 1;
  }
  return {
    wood: T.l0wood,
    frond: G.l0frond,
    up: G.l0up,
    fernM: themeMat(
      'l0fernM',
      () => new THREE.MeshStandardMaterial({ map: T.l0fern, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }),
    ),
    grassM: themeMat(
      'l0grassM',
      () => new THREE.MeshStandardMaterial({ map: T.l0grass, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }),
    ),
  };
}

LOOK[0] = {
  wall: l0Wall,
  floor: l0Floor,
  ceil: l0Ceil,
  wallGeo: l0WallGeo,
  tint: false,
  wallMat: () => ({ roughness: 0.97, bumpScale: 0.075, metalness: 0 }),
  floorMat: () => ({ bumpScale: 0.05, metalness: 0 }),
  ceilMat: (t) => ({ bumpMap: t, bumpScale: 0.06, roughness: 1 }),
};
