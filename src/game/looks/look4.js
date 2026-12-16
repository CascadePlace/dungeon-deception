/*@@LOOK4*/
/* ===== look 4: The Lightless Depths - wet, faceted blue-black slate cavern shot through with glowing crystal veins ===== */
const LK4 = {
  VC: [
    [70, 226, 255],
    [176, 108, 255],
    [214, 232, 255],
  ], // crystal hues: cyan, violet, pale white
  tri(x, a, b, c) {
    x.beginPath();
    x.moveTo(a[0], a[1]);
    x.lineTo(b[0], b[1]);
    x.lineTo(c[0], c[1]);
    x.closePath();
  },
  wrap(x, w, h, fn) {
    for (const oy of [-h, 0, h])
      for (const ox of [-w, 0, w]) {
        x.save();
        x.translate(ox, oy);
        fn();
        x.restore();
      }
  },
  // tileable low-poly facets: periodic jittered N x N grid, every triangle flat-shaded from a random height field (light from upper left)
  facets(x, w, h, N, r, lo, hi, amp, jit, edge) {
    const P = [],
      C = [],
      cw = w / N,
      ch = h / N;
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        P.push([(i + (r() - 0.5) * jit) * cw, (j + (r() - 0.5) * jit) * ch, r() * amp * cw]);
        C.push([r() < 0.5, r(), r()]);
      }
    const md = (i) => ((i % N) + N) % N,
      pt = (i, j) => {
        const I = md(i),
          J = md(j),
          p = P[J * N + I];
        return [p[0] + (i - I) * cw, p[1] + (j - J) * ch, p[2]];
      };
    const sh = (a, b, c) => {
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        uz = b[2] - a[2],
        vx = c[0] - a[0],
        vy = c[1] - a[1],
        vz = c[2] - a[2];
      let nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      if (nz < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      return Math.max(0, (-0.42 * nx - 0.58 * ny + 0.7 * nz) / (Math.hypot(nx, ny, nz) || 1));
    };
    x.lineJoin = 'round';
    for (let j = -1; j <= N; j++)
      for (let i = -1; i <= N; i++) {
        const c0 = C[md(j) * N + md(i)],
          a = pt(i, j),
          b = pt(i + 1, j),
          c = pt(i + 1, j + 1),
          d = pt(i, j + 1);
        for (const T of c0[0]
          ? [
              [a, b, c],
              [a, c, d],
            ]
          : [
              [a, b, d],
              [b, c, d],
            ]) {
          const s = Math.min(1, sh(T[0], T[1], T[2]) * (0.8 + c0[1] * 0.4));
          x.fillStyle =
            x.strokeStyle = `rgb(${(lo[0] + (hi[0] - lo[0]) * s) | 0},${(lo[1] + (hi[1] - lo[1]) * s) | 0},${(lo[2] + (hi[2] - lo[2]) * s) | 0})`;
          x.lineWidth = 1;
          LK4.tri(x, T[0], T[1], T[2]);
          x.fill();
          x.stroke();
        }
        if (c0[2] < edge) {
          const e = c0[0] ? c : d,
            s0 = c0[0] ? a : b;
          x.strokeStyle = `rgba(175,205,255,${0.04 + c0[1] * 0.1})`;
          x.lineWidth = 1.3;
          x.beginPath();
          x.moveTo(s0[0], s0[1]);
          x.lineTo(e[0], e[1]);
          x.stroke();
        } else if (c0[2] > 1 - edge * 0.7) {
          x.strokeStyle = 'rgba(0,0,0,.4)';
          x.lineWidth = 1.5;
          x.beginPath();
          x.moveTo(b[0], b[1]);
          x.lineTo(c[0], c[1]);
          x.stroke();
        }
      }
  },
  // angular branching crystal veins + crystal nodes, in unit coordinates (drawn wrapped, so tileable)
  veins(r, n) {
    const V = [],
      X = [];
    const walk = (px, py, a, len, wd, hu, main) => {
      const pts = [[px, py]];
      for (let s = 0; s < len;) {
        const st = 0.022 + r() * 0.045;
        a += (r() - 0.5) * 1.25;
        px += Math.cos(a) * st;
        py += Math.sin(a) * st;
        s += st;
        pts.push([px, py]);
        if (main && r() < 0.12)
          X.push({ x: px, y: py, s: 0.02 + r() * 0.025, hu, rot: a + (r() - 0.5) * 0.6, k: 2 + ((r() * 3) | 0) });
      }
      V.push({ pts, wd, hu });
      return pts;
    };
    for (let i = 0; i < n; i++) {
      const hu = r() < 0.62 ? 0 : 1,
        wd = 0.0018 + r() * 0.003,
        pts = walk(r(), r(), r() * PI * 2, 0.35 + r() * 0.5, wd, hu, true),
        nb = (r() * 3) | 0;
      for (let b = 0; b < nb; b++) {
        const p = pts[1 + ((r() * (pts.length - 2)) | 0)];
        walk(p[0], p[1], r() * PI * 2, 0.06 + r() * 0.2, wd * 0.5, hu, false);
      }
    }
    for (let i = 0; i < 2; i++)
      X.push({
        x: r(),
        y: r(),
        s: 0.03 + r() * 0.03,
        hu: r() < 0.5 ? 0 : r() < 0.7 ? 1 : 2,
        rot: -PI / 2 + (r() - 0.5) * 1.2,
        k: 3 + ((r() * 3) | 0),
      });
    return { V, X };
  },
  drawVeins(x, w, h, vz, em) {
    const VC = LK4.VC;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    LK4.wrap(x, w, h, () => {
      for (const v of vz.V) {
        const c = VC[v.hu],
          W = v.wd * w;
        x.beginPath();
        v.pts.forEach((p, i) => (i ? x.lineTo(p[0] * w, p[1] * h) : x.moveTo(p[0] * w, p[1] * h)));
        const ps = em
          ? [
              [W * 5, `rgba(${c},.05)`],
              [W * 2.4, `rgba(${c},.18)`],
              [W, `rgba(${c},.85)`],
              [W * 0.35, 'rgb(220,245,255)'],
            ]
          : [
              [W * 2.8, 'rgba(0,0,0,.6)'],
              [W * 1.7, `rgb(${(c[0] * 0.3) | 0},${(c[1] * 0.35) | 0},${(c[2] * 0.5) | 0})`],
              [W, `rgb(${c})`],
              [W * 0.32, 'rgba(240,252,255,.9)'],
            ];
        for (const q of ps) {
          x.lineWidth = Math.max(0.6, q[0]);
          x.strokeStyle = q[1];
          x.stroke();
        }
      }
      for (const n of vz.X) {
        const c = VC[n.hu],
          cx = n.x * w,
          cy = n.y * h,
          S = n.s * w;
        if (em) {
          const g = x.createRadialGradient(cx, cy, 0, cx, cy, S * 1.6);
          g.addColorStop(0, `rgba(${c},.55)`);
          g.addColorStop(1, `rgba(${c},0)`);
          x.fillStyle = g;
          x.fillRect(cx - S * 1.6, cy - S * 1.6, S * 3.2, S * 3.2);
        } else {
          x.fillStyle = 'rgba(0,0,0,.55)';
          x.beginPath();
          x.arc(cx, cy, S * 0.45, 0, 7);
          x.fill();
        }
        for (let q = 0; q < n.k; q++) {
          const a = n.rot + (q - (n.k - 1) / 2) * 0.2,
            L = S * (0.5 + (0.5 * ((q * 7 + 3) % 5)) / 4),
            Wd = L * 0.17,
            ca = Math.cos(a),
            sa = Math.sin(a),
            tx = cx + ca * L,
            ty = cy + sa * L,
            mx = cx + ca * L * 0.66,
            my = cy + sa * L * 0.66,
            px = -sa * Wd,
            py = ca * Wd;
          x.beginPath();
          x.moveTo(cx, cy);
          x.lineTo(mx + px, my + py);
          x.lineTo(tx, ty);
          x.closePath();
          x.fillStyle = em ? `rgb(${c})` : `rgb(${Math.min(255, c[0] + 70)},${Math.min(255, c[1] + 40)},255)`;
          x.fill();
          x.beginPath();
          x.moveTo(cx, cy);
          x.lineTo(mx - px, my - py);
          x.lineTo(tx, ty);
          x.closePath();
          x.fillStyle = em ? `rgba(${c},.7)` : `rgb(${(c[0] * 0.4) | 0},${(c[1] * 0.42) | 0},${(c[2] * 0.62) | 0})`;
          x.fill();
        }
      }
    });
  },
  crack(x, w, h, r) {
    let px = r() * w,
      py = r() * h,
      a = r() * PI * 2;
    const pts = [[px, py]],
      n = 6 + ((r() * 8) | 0);
    for (let s = 0; s < n; s++) {
      a += (r() - 0.5) * 1.4;
      const st = 10 + r() * 22;
      px += Math.cos(a) * st;
      py += Math.sin(a) * st;
      pts.push([px, py]);
    }
    LK4.wrap(x, w, h, () => {
      x.beginPath();
      pts.forEach((p, k) => (k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
      x.strokeStyle = 'rgba(0,0,0,.7)';
      x.lineWidth = 1.6;
      x.stroke();
      x.beginPath();
      pts.forEach((p, k) => (k ? x.lineTo(p[0] + 1, p[1] + 1.5) : x.moveTo(p[0] + 1, p[1] + 1.5)));
      x.strokeStyle = 'rgba(160,190,240,.12)';
      x.lineWidth = 1;
      x.stroke();
    });
  },
  wall(moss, seed) {
    const r = mulberry(seed),
      vz = LK4.veins(r, 5),
      lic = [],
      gl = [];
    for (let i = 0, n = 18 + 40 * (moss || 0); i < n; i++) {
      const cx = r(),
        cy = 1 - Math.pow(r(), 1.6) * 0.42,
        m = 5 + ((r() * 10) | 0);
      for (let j = 0; j < m; j++) lic.push([cx + (r() - 0.5) * 0.05, cy + (r() - 0.5) * 0.035, 0.6 + r() * 1.6]);
    }
    for (let i = 0; i < 240; i++) gl.push([r(), r(), 0.5 + r() * 1.3, 0.25 + r() * 0.5]);
    const tex = canvasTex(1024, 1024, (x, w, h) => {
      x.fillStyle = '#0a0d15';
      x.fillRect(0, 0, w, h);
      LK4.facets(x, w, h, 8, r, [6, 8, 15], [44, 54, 80], 0.9, 0.8, 0.4);
      x.globalAlpha = 0.26;
      LK4.facets(x, w, h, 22, r, [5, 7, 12], [56, 66, 92], 0.7, 0.85, 0);
      x.globalAlpha = 1;
      // slate cleavage: wavy bedding lines (period divides the width, so they tile)
      for (let i = 0; i < 26; i++) {
        const y0 = 24 + r() * (h - 48),
          A = 4 + r() * 14,
          m = 1 + ((r() * 2) | 0),
          ph = r() * 7,
          lw = 0.8 + r() * 2,
          al = 0.18 + r() * 0.25;
        const line = (o) => {
          x.beginPath();
          for (let s = 0; s <= 64; s++) {
            const px = (s / 64) * w,
              py = y0 + o + Math.sin((px / w) * PI * 2 * m + ph) * A;
            s ? x.lineTo(px, py) : x.moveTo(px, py);
          }
        };
        line(0);
        x.strokeStyle = `rgba(0,0,0,${al})`;
        x.lineWidth = lw;
        x.stroke();
        line(lw + 0.8);
        x.strokeStyle = 'rgba(150,178,225,.07)';
        x.lineWidth = 1;
        x.stroke();
      }
      // seep streaks and wet sheen running down from the ceiling
      for (let i = 0; i < 34; i++) {
        const sx = r() * w,
          sw = 4 + r() * 26,
          L = h * (0.25 + r() * 0.75),
          dark = r() < 0.4,
          g = x.createLinearGradient(0, 0, 0, L);
        g.addColorStop(0, dark ? 'rgba(0,0,0,.3)' : 'rgba(120,160,220,.12)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(sx, 0, sw, L);
        if (sx + sw > w) x.fillRect(sx - w, 0, sw, L);
      }
      x.lineCap = 'round';
      for (let i = 0; i < 16; i++) LK4.crack(x, w, h, r);
      // pale mineral bloom along the foot of the wall
      for (let i = 0; i < 900; i++) {
        const px = r() * w,
          py = h - Math.pow(r(), 2.2) * h * 0.22;
        x.fillStyle = `rgba(${(150 + r() * 40) | 0},${(170 + r() * 40) | 0},${(195 + r() * 40) | 0},${0.05 + r() * 0.16})`;
        x.fillRect(px, py, 1 + r() * 3, 1 + r() * 2);
      }
      for (const l of lic) {
        x.fillStyle = 'rgba(60,170,150,.55)';
        x.beginPath();
        x.arc(l[0] * w, l[1] * h, l[2], 0, 7);
        x.fill();
      }
      LK4.drawVeins(x, w, h, vz, false);
      for (const g of gl) {
        x.fillStyle = `rgba(210,232,255,${g[3]})`;
        x.fillRect(g[0] * w, g[1] * h, g[2], g[2]);
      }
      grain(x, w, h, 12, r);
    });
    tex._em = canvasTex(512, 512, (x, w, h) => {
      x.fillStyle = '#000';
      x.fillRect(0, 0, w, h);
      LK4.drawVeins(x, w, h, vz, true);
      x.fillStyle = 'rgba(70,255,200,.85)';
      for (const l of lic) {
        x.beginPath();
        x.arc(l[0] * w, l[1] * h, Math.max(0.7, l[2] * 0.6), 0, 7);
        x.fill();
      }
    });
    tex._rough = canvasTex(
      512,
      512,
      (x, w, h) => {
        const q = mulberry(seed + 7);
        x.fillStyle = 'rgb(108,108,108)';
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 22; i++) {
          const sx = q() * w,
            sw = 3 + q() * 16,
            L = h * (0.3 + q() * 0.7),
            g = x.createLinearGradient(0, 0, 0, L);
          g.addColorStop(0, 'rgba(30,30,30,.8)');
          g.addColorStop(1, 'rgba(30,30,30,0)');
          x.fillStyle = g;
          x.fillRect(sx, 0, sw, L);
          if (sx + sw > w) x.fillRect(sx - w, 0, sw, L);
        }
        for (let i = 0; i < 14; i++) {
          const cx = q() * w,
            cy = q() * h * 0.6,
            R = 20 + q() * 50,
            g = x.createRadialGradient(cx, cy, 0, cx, cy, R);
          g.addColorStop(0, 'rgba(175,175,175,.55)');
          g.addColorStop(1, 'rgba(175,175,175,0)');
          x.fillStyle = g;
          x.fillRect(cx - R, cy - R, R * 2, R * 2);
        }
        x.fillStyle = 'rgba(200,200,200,.5)';
        x.fillRect(0, h * 0.9, w, h * 0.1);
        x.lineCap = 'round';
        LK4.wrap(x, w, h, () => {
          x.strokeStyle = x.fillStyle = 'rgb(16,16,16)';
          for (const v of vz.V) {
            x.beginPath();
            v.pts.forEach((p, i) => (i ? x.lineTo(p[0] * w, p[1] * h) : x.moveTo(p[0] * w, p[1] * h)));
            x.lineWidth = Math.max(1, v.wd * w * 1.8);
            x.stroke();
          }
          for (const n of vz.X) {
            x.beginPath();
            x.arc(n.x * w, n.y * h, n.s * w * 0.8, 0, 7);
            x.fill();
          }
        });
      },
      false,
    );
    return tex;
  },
  // smooth closed blob for pools (unit coords, x stretched a little)
  blobPath(x, P, sc, w, h) {
    const n = P.rs.length,
      pt = (k) => {
        const a = (k / n) * PI * 2,
          R = P.rs[k % n] * sc;
        return [(P.cx + Math.cos(a) * R * 1.3) * w, (P.cy + Math.sin(a) * R) * h];
      };
    const p0 = pt(0),
      p1 = pt(1);
    x.beginPath();
    x.moveTo((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
    for (let k = 1; k <= n; k++) {
      const a = pt(k),
        b = pt(k + 1);
      x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    x.closePath();
  },
  floor(seed) {
    const r = mulberry(seed),
      pools = [],
      crust = [],
      lic = [],
      grit = [];
    for (let i = 0; i < 6; i++) {
      const R = 0.018 + r() * 0.03,
        rs = [];
      for (let k = 0; k < 11; k++) rs.push(R * (0.72 + r() * 0.5));
      pools.push({ cx: r(), cy: r(), rs });
    }
    for (let i = 0; i < 10; i++) {
      const cx = r(),
        cy = r(),
        R = 0.02 + r() * 0.05;
      for (let j = 0; j < 40; j++) {
        const a = r() * PI * 2,
          d = Math.sqrt(r()) * R;
        crust.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.6 + r() * 2.2, r()]);
      }
    }
    for (let i = 0; i < 22; i++) {
      const cx = r(),
        cy = r(),
        n = 6 + ((r() * 10) | 0);
      for (let j = 0; j < n; j++) lic.push([cx + (r() - 0.5) * 0.03, cy + (r() - 0.5) * 0.03, 0.6 + r() * 1.5]);
    }
    for (let i = 0; i < 260; i++) grit.push([r(), r(), r() < 0.5 ? 0 : r() < 0.6 ? 1 : 2]);
    const map = canvasTex(1024, 1024, (x, w, h) => {
      x.fillStyle = '#090b11';
      x.fillRect(0, 0, w, h);
      LK4.facets(x, w, h, 7, r, [9, 11, 17], [44, 52, 70], 0.45, 0.85, 0.4);
      x.globalAlpha = 0.32;
      LK4.facets(x, w, h, 20, r, [7, 9, 14], [52, 60, 80], 0.5, 0.85, 0);
      x.globalAlpha = 1;
      for (let i = 0; i < 16; i++) {
        const cx = r() * w,
          cy = r() * h,
          R = 40 + r() * 120;
        LK4.wrap(x, w, h, () => {
          const g = x.createRadialGradient(cx, cy, 0, cx, cy, R);
          g.addColorStop(0, 'rgba(70,100,150,.08)');
          g.addColorStop(1, 'rgba(70,100,150,0)');
          x.fillStyle = g;
          x.fillRect(cx - R, cy - R, R * 2, R * 2);
        });
      }
      x.lineCap = 'round';
      for (let i = 0; i < 14; i++) LK4.crack(x, w, h, r);
      for (const c of crust) {
        x.fillStyle = `rgba(${(150 + c[3] * 50) | 0},${(168 + c[3] * 50) | 0},${(190 + c[3] * 45) | 0},${0.12 + c[3] * 0.25})`;
        x.beginPath();
        x.arc(c[0] * w, c[1] * h, c[2], 0, 7);
        x.fill();
      }
      // rimstone pools: pale terrace rims around still black water
      LK4.wrap(x, w, h, () => {
        for (const P of pools) {
          const R0 = P.rs[0];
          for (const [sc, al] of [
            [1.9, 0.035],
            [1.55, 0.06],
            [1.25, 0.09],
          ]) {
            LK4.blobPath(x, P, sc, w, h);
            x.strokeStyle = `rgba(160,182,205,${al})`;
            x.lineWidth = 1.5;
            x.stroke();
          }
          LK4.blobPath(x, P, 1.08, w, h);
          x.fillStyle = 'rgba(140,160,182,.16)';
          x.fill();
          LK4.blobPath(x, P, 1, w, h);
          const g = x.createRadialGradient(P.cx * w, P.cy * h, 0, P.cx * w, P.cy * h, R0 * w * 1.4);
          g.addColorStop(0, 'rgb(10,16,27)');
          g.addColorStop(0.75, 'rgb(14,22,35)');
          g.addColorStop(1, 'rgb(24,38,56)');
          x.fillStyle = g;
          x.fill();
          x.beginPath();
          x.ellipse(P.cx * w - R0 * w * 0.3, P.cy * h - R0 * h * 0.25, R0 * w * 0.55, R0 * h * 0.12, -0.3, 0, PI * 2);
          x.fillStyle = 'rgba(130,170,230,.1)';
          x.fill();
        }
      });
      x.fillStyle = 'rgba(50,150,130,.6)';
      for (const l of lic) {
        x.beginPath();
        x.arc(l[0] * w, l[1] * h, l[2], 0, 7);
        x.fill();
      }
      for (const g of grit) {
        x.fillStyle = `rgba(${LK4.VC[g[2]]},.7)`;
        x.fillRect(g[0] * w, g[1] * h, 1.5, 1.5);
      }
      grain(x, w, h, 14, r);
    });
    const em = canvasTex(512, 512, (x, w, h) => {
      x.fillStyle = '#000';
      x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(60,255,190,.8)';
      for (const l of lic) {
        x.beginPath();
        x.arc(l[0] * w, l[1] * h, Math.max(0.7, l[2] * 0.6), 0, 7);
        x.fill();
      }
      for (const g of grit)
        if (g[2] !== 2) {
          x.fillStyle = `rgba(${LK4.VC[g[2]]},.5)`;
          x.fillRect(g[0] * w, g[1] * h, 1, 1);
        }
    });
    const rough = canvasTex(
      512,
      512,
      (x, w, h) => {
        x.fillStyle = 'rgb(84,84,84)';
        x.fillRect(0, 0, w, h);
        x.fillStyle = 'rgba(205,205,205,.5)';
        for (const c of crust) {
          x.beginPath();
          x.arc(c[0] * w, c[1] * h, c[2] * 0.7 + 1, 0, 7);
          x.fill();
        }
        x.fillStyle = 'rgb(210,210,210)';
        for (const l of lic) {
          x.beginPath();
          x.arc(l[0] * w, l[1] * h, l[2] * 0.5 + 0.5, 0, 7);
          x.fill();
        }
        LK4.wrap(x, w, h, () => {
          for (const P of pools) {
            LK4.blobPath(x, P, 1.25, w, h);
            x.fillStyle = 'rgba(150,150,150,.6)';
            x.fill();
            LK4.blobPath(x, P, 1.04, w, h);
            x.fillStyle = 'rgb(6,6,6)';
            x.fill();
          }
        });
      },
      false,
    );
    for (const t of [map, rough, em]) t.repeat.set(2, 2); // one repeat per 8 m
    return { map, rough, em };
  },
  star(x, w, h, g, em) {
    const c = LK4.VC[g[3]],
      cx = g[0] * w,
      cy = g[1] * h,
      s = g[2];
    if (em) {
      const R = s * 5,
        gr = x.createRadialGradient(cx, cy, 0, cx, cy, R);
      gr.addColorStop(0, `rgba(${c},.6)`);
      gr.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = gr;
      x.fillRect(cx - R, cy - R, R * 2, R * 2);
    }
    x.strokeStyle = `rgba(${c},${em ? 0.9 : 0.6})`;
    x.lineWidth = 0.8;
    x.beginPath();
    x.moveTo(cx - s * 3, cy);
    x.lineTo(cx + s * 3, cy);
    x.moveTo(cx, cy - s * 3);
    x.lineTo(cx, cy + s * 3);
    x.stroke();
    x.fillStyle = em ? '#fff' : `rgb(${c})`;
    x.beginPath();
    x.arc(cx, cy, s * 0.6, 0, 7);
    x.fill();
  },
  ceil(seed) {
    const r = mulberry(seed),
      gl = [];
    for (let i = 0; i < 80; i++) gl.push([r(), r(), 0.5 + r() * 1.4, r() < 0.5 ? 0 : r() < 0.7 ? 1 : 2]);
    const tex = canvasTex(512, 512, (x, w, h) => {
      x.fillStyle = '#05070c';
      x.fillRect(0, 0, w, h);
      LK4.facets(x, w, h, 6, r, [5, 6, 10], [34, 38, 54], 0.9, 0.8, 0.3);
      x.globalAlpha = 0.35;
      LK4.facets(x, w, h, 16, r, [4, 5, 9], [40, 44, 62], 0.7, 0.85, 0);
      x.globalAlpha = 1;
      for (let i = 0; i < 12; i++) {
        const cx = r() * w,
          cy = r() * h,
          R = 10 + r() * 40,
          g = x.createRadialGradient(cx, cy, 0, cx, cy, R);
        g.addColorStop(0, 'rgba(0,0,0,.45)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g;
        x.fillRect(cx - R, cy - R, R * 2, R * 2);
      }
      for (let i = 0; i < 500; i++) {
        x.fillStyle = `rgba(${(120 + r() * 60) | 0},${(140 + r() * 60) | 0},${(170 + r() * 60) | 0},${0.06 + r() * 0.18})`;
        x.fillRect(r() * w, r() * h, 1, 1);
      }
      for (const g of gl) LK4.star(x, w, h, g, false);
      grain(x, w, h, 10, r);
    });
    tex._em = canvasTex(512, 512, (x, w, h) => {
      x.fillStyle = '#000';
      x.fillRect(0, 0, w, h);
      for (const g of gl) LK4.star(x, w, h, g, true);
    });
    return tex;
  },
  // faceted wall block: 6x6 jittered grid per side face, interior vertices recessed 0..0.24 m along plate-like planes;
  // the edge rows/columns stay exactly on the box outline so neighbouring tiles meet without gaps. 290 triangles.
  geo() {
    const r = mulberry(90417),
      N = 6,
      T = TILE / 2,
      Hh = WH / 2,
      MX = 0.24,
      pos = [],
      uv = [];
    for (const R of [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, -1],
      [0, 0, 1],
    ]) {
      const Nx = -R[2],
        Nz = R[0],
        pl = [0, 1, 2].map(() => [(r() - 0.5) * 2.8, (r() - 0.5) * 2.8, r() * 0.7 - 0.35]),
        V = [];
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          let u = i / N,
            v = j / N,
            d = 0;
          const eu = i === 0 || i === N,
            ev = j === 0 || j === N;
          if (!eu) u += ((r() - 0.5) * 0.5) / N;
          if (!eu && !ev) {
            v += ((r() - 0.5) * 0.5) / N;
            let p = 0;
            for (const q of pl) p = Math.max(p, q[0] * (u - 0.5) + q[1] * (v - 0.5) + q[2]);
            d =
              MX *
              Math.min(1, Math.max(0.1, 0.3 + 0.6 * Math.min(1, p) + (r() - 0.5) * 0.4)) *
              (i === 1 || i === N - 1 || j === 1 || j === N - 1 ? 0.7 : 1);
          }
          const s = (u - 0.5) * TILE,
            e = T - d;
          V.push([Nx * e + R[0] * s, (v - 0.5) * WH, Nz * e + R[2] * s, u, v]);
        }
      const at = (i, j) => V[j * (N + 1) + i],
        put = (p) => {
          pos.push(p[0], p[1], p[2]);
          uv.push(p[3], p[4]);
        };
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const a = at(i, j),
            b = at(i + 1, j),
            c = at(i + 1, j + 1),
            e = at(i, j + 1);
          if (r() < 0.5) {
            put(a);
            put(b);
            put(c);
            put(a);
            put(c);
            put(e);
          } else {
            put(a);
            put(b);
            put(e);
            put(b);
            put(c);
            put(e);
          }
        }
    }
    for (const p of [
      [-T, T],
      [T, T],
      [T, -T],
      [-T, T],
      [T, -T],
      [-T, -T],
    ]) {
      pos.push(p[0], Hh, p[1]);
      uv.push((p[0] + T) / TILE, (p[1] + T) / TILE);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  },
};
LOOK[4] = {
  tint: false,
  wall: (pal, moss, seed) => LK4.wall(moss, seed),
  wallMat: (t) => ({
    emissive: 0xffffff,
    emissiveMap: t._em,
    emissiveIntensity: 0.7,
    roughness: 1,
    roughnessMap: t._rough,
    metalness: 0.14,
    bumpScale: 0.06,
    flatShading: true,
  }),
  floor: (pal, seed) => LK4.floor(seed),
  floorMat: (fl) => ({
    emissive: 0xffffff,
    emissiveMap: fl.em,
    emissiveIntensity: 0.8,
    roughness: 1,
    metalness: 0.16,
    bumpScale: 0.035,
  }),
  ceil: (pal, seed) => LK4.ceil(seed),
  ceilMat: (t) => ({
    emissive: 0xffffff,
    emissiveMap: t._em,
    emissiveIntensity: 1,
    roughness: 0.6,
    metalness: 0.1,
    bumpMap: t,
    bumpScale: 0.04,
  }),
  wallGeo: () => LK4.geo(),
};
