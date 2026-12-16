/*@@LOOK3*/
/* --- look 3, the Orcbone Warrens: a log palisade lashed with rope and daubed with mud, trampled mud underfoot, a roof of branches and thatch --- */
const ORC_N = 7,
  ORC_SH = [0, 3, 5, 2],
  ORC_R1 = 0.82,
  ORC_R2 = 2.72,
  ORC_P = [118, 92, 64];
let ORC_L = null;
// per-log shape shared by the wall texture and the wall geometry (fixed seed so both always agree)
function orcLogs() {
  if (ORC_L) return ORC_L;
  const r = mulberry(9137),
    L = [];
  for (let i = 0; i < ORC_N; i++) {
    const yb = 3.02 + r() * 0.4;
    L.push({
      yb,
      yt: Math.min(3.92, yb + 0.36 + r() * 0.28),
      b: 0.2 + r() * 0.05,
      ch: r() < 0.42,
      k: 0.82 + r() * 0.36,
    });
  }
  return (ORC_L = L);
}
function orcGrain(x, w, h, a) {
  const T = THEME_TX;
  if (!T.oNoise) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d'),
      d = g.createImageData(256, 256),
      r = mulberry(31337);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = (r() * 255) | 0;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    T.oNoise = c;
  }
  x.save();
  x.globalCompositeOperation = 'overlay';
  x.globalAlpha = a;
  x.fillStyle = x.createPattern(T.oNoise, 'repeat');
  x.fillRect(0, 0, w, h);
  x.restore();
}
function orcWrap(w, h, px, py, rad, fn) {
  const xs = [0],
    ys = [0];
  if (px - rad < 0) xs.push(w);
  if (px + rad > w) xs.push(-w);
  if (py - rad < 0) ys.push(h);
  if (py + rad > h) ys.push(-h);
  for (const ox of xs) for (const oy of ys) fn(px + ox, py + oy);
}
// wall texture: u runs along one 4 m face (7 logs, the half-logs at u=0/1 wrap), v=.22*height for the logs, v .88..1 is the wattle backing behind the points
function orcWallTex(pal, moss, seed) {
  const L = orcLogs(),
    N = ORC_N,
    P = [0, 1, 2].map((j) => ORC_P[j] * 0.8 + pal[j] * 0.2);
  return canvasTex(1024, 1024, (x, w, h) => {
    const r = mulberry(seed),
      rf = (a, b) => a + r() * (b - a),
      LW = w / N,
      T0 = h * 0.12,
      Y = (m) => h - m * h * 0.22,
      C = (v, a) =>
        `rgba(${Math.min(255, P[0] * v) | 0},${Math.min(255, P[1] * v) | 0},${Math.min(255, P[2] * v) | 0},${a == null ? 1 : a})`,
      WX = (cx, half, fn) => {
        fn(cx);
        if (cx - half < 0) fn(cx + w);
        if (cx + half > w) fn(cx - w);
      };
    x.fillStyle = '#22170e';
    x.fillRect(0, 0, w, h);
    // wattle backing, seen above and between the sharpened tips
    x.fillStyle = '#140d07';
    x.fillRect(0, 0, w, T0 + 6);
    for (let j = 0; j < 10; j++) {
      const yy = 5 + j * 12.5;
      x.strokeStyle = j % 2 ? 'rgba(96,70,44,.6)' : 'rgba(70,50,30,.6)';
      x.lineWidth = 7;
      x.beginPath();
      for (let xx = 0; xx <= w; xx += 16) {
        const yv = yy + Math.sin((xx / w) * PI * 32 + j * PI) * 2.5;
        xx ? x.lineTo(xx, yv) : x.moveTo(xx, yv);
      }
      x.stroke();
    }
    for (let xx = 0; xx < w; xx += 32) {
      x.fillStyle = 'rgba(20,13,7,.75)';
      x.fillRect(xx - 3, 0, 6, T0 + 6);
    }
    let g = x.createLinearGradient(0, 0, 0, T0 + 6);
    g.addColorStop(0, 'rgba(8,5,2,.75)');
    g.addColorStop(1, 'rgba(8,5,2,.25)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, T0 + 6);
    // the logs; each is drawn from its own seed so the wrapped copy at u=0/1 is identical
    L.forEach((l, i) =>
      WX(i * LW, LW / 2 + 2, (cx) => {
        const q = mulberry(((seed ^ 0x9e37) >>> 0) + i * 7919),
          qf = (a, b) => a + q() * (b - a),
          x0 = cx - LW / 2,
          yB = Y(l.yb),
          yT = Y(l.yt),
          kk = l.k,
          bh = h - yB;
        x.save();
        x.beginPath();
        x.rect(x0, yB - 1, LW, bh + 1);
        x.clip();
        const lg = x.createLinearGradient(x0, 0, x0 + LW, 0);
        lg.addColorStop(0, C(0.2 * kk));
        lg.addColorStop(0.2, C(0.42 * kk));
        lg.addColorStop(0.5, C(0.58 * kk));
        lg.addColorStop(0.8, C(0.4 * kk));
        lg.addColorStop(1, C(0.2 * kk));
        x.fillStyle = lg;
        x.fillRect(x0, yB - 1, LW, bh + 1);
        // bark: long raised ridges, deep fissures, cross-breaks between the plates
        for (let j = 0; j < 34; j++) {
          let fx = cx + (q() - 0.5) * LW * 0.9;
          const fy = yB + q() * bh,
            len = qf(60, 260);
          x.strokeStyle = C(qf(0.6, 0.95) * kk, qf(0.2, 0.4));
          x.lineWidth = qf(3, 7);
          x.beginPath();
          x.moveTo(fx, fy);
          for (let yy = fy; yy < fy + len;) {
            yy += qf(10, 22);
            fx += qf(-2.5, 2.5);
            x.lineTo(fx, yy);
          }
          x.stroke();
        }
        for (let j = 0; j < 60; j++) {
          let fx = cx + (q() - 0.5) * LW * 0.92;
          const fy = yB + q() * bh,
            len = qf(25, 170);
          x.strokeStyle = `rgba(12,7,3,${qf(0.45, 0.85)})`;
          x.lineWidth = qf(1, 3.2);
          x.beginPath();
          x.moveTo(fx, fy);
          for (let yy = fy; yy < fy + len;) {
            yy += qf(7, 16);
            fx += qf(-3, 3);
            x.lineTo(fx, yy);
          }
          x.stroke();
        }
        for (let j = 0; j < 26; j++) {
          x.fillStyle = `rgba(10,6,3,${qf(0.35, 0.7)})`;
          x.fillRect(cx + (q() - 0.5) * LW * 0.8, yB + q() * bh, qf(5, 16), qf(1.2, 2.6));
        }
        // knots with a sap stain running down
        for (let j = q() < 0.75 ? 1 + ((q() * 2) | 0) : 0; j > 0; j--) {
          const kx = cx + qf(-0.22, 0.22) * LW,
            ky = yB + qf(0.12, 0.85) * bh,
            rx = qf(6, 12),
            ry = rx * qf(1.2, 1.6);
          x.fillStyle = C(0.32 * kk);
          x.beginPath();
          x.ellipse(kx, ky, rx + 5, ry + 7, 0, 0, 7);
          x.fill();
          x.strokeStyle = 'rgba(14,8,4,.85)';
          x.lineWidth = 3;
          x.beginPath();
          x.ellipse(kx, ky, rx, ry, 0, 0, 7);
          x.stroke();
          x.fillStyle = C(0.95 * kk);
          x.beginPath();
          x.ellipse(kx, ky, rx * 0.6, ry * 0.6, 0, 0, 7);
          x.fill();
          x.fillStyle = 'rgba(20,12,6,.9)';
          x.beginPath();
          x.ellipse(kx, ky, rx * 0.25, ry * 0.3, 0, 0, 7);
          x.fill();
          const sg = x.createLinearGradient(0, ky, 0, ky + 110);
          sg.addColorStop(0, 'rgba(15,9,4,.5)');
          sg.addColorStop(1, 'rgba(15,9,4,0)');
          x.fillStyle = sg;
          x.fillRect(kx - 3, ky, 6, 110);
        }
        // a patch where the bark is torn away, showing pale wood
        if (q() < 0.38) {
          const py = yB + qf(0.15, 0.7) * bh,
            ph = qf(80, 220),
            pw = LW * qf(0.2, 0.36),
            pxc = cx + qf(-0.12, 0.12) * LW;
          x.beginPath();
          for (let j = 0; j < 12; j++) {
            const t = (j / 12) * PI * 2,
              px = pxc + ((Math.cos(t) * pw) / 2) * qf(0.8, 1.1),
              pyy = py + ph / 2 + ((Math.sin(t) * ph) / 2) * qf(0.85, 1.1);
            j ? x.lineTo(px, pyy) : x.moveTo(px, pyy);
          }
          x.closePath();
          x.fillStyle = `rgb(${(118 * kk) | 0},${(90 * kk) | 0},${(60 * kk) | 0})`;
          x.fill();
          x.strokeStyle = 'rgba(14,8,4,.8)';
          x.lineWidth = 2.5;
          x.stroke();
          x.save();
          x.clip();
          for (let j = 0; j < 14; j++) {
            x.strokeStyle = `rgba(90,62,36,${qf(0.3, 0.6)})`;
            x.lineWidth = qf(0.8, 1.8);
            const gx = pxc + qf(-0.5, 0.5) * pw;
            x.beginPath();
            x.moveTo(gx, py);
            x.bezierCurveTo(gx + qf(-4, 4), py + ph * 0.3, gx + qf(-4, 4), py + ph * 0.7, gx + qf(-3, 3), py + ph);
            x.stroke();
          }
          x.restore();
        }
        if (moss > 0)
          for (let j = 0; j < 220 * moss; j++) {
            const my = h - Math.pow(q(), 1.6) * bh * 0.5;
            x.fillStyle = `rgba(${(88 + q() * 30) | 0},${(100 + q() * 30) | 0},${(60 + q() * 20) | 0},${qf(0.25, 0.6)})`;
            x.beginPath();
            x.arc(cx + (q() - 0.5) * LW * 0.8, my, qf(1, 3.5), 0, 7);
            x.fill();
          }
        // cookfire soot blackening the tops, then the axed shoulder below the point
        const sg = x.createLinearGradient(0, yB, 0, yB + 190);
        sg.addColorStop(0, 'rgba(8,5,2,.6)');
        sg.addColorStop(1, 'rgba(8,5,2,0)');
        x.fillStyle = sg;
        x.fillRect(x0, yB, LW, 190);
        x.fillStyle = l.ch ? 'rgba(30,18,10,.95)' : `rgb(${(150 * kk) | 0},${(114 * kk) | 0},${(74 * kk) | 0})`;
        x.beginPath();
        x.moveTo(x0, yB - 1);
        for (let j = 0; j <= 8; j++) x.lineTo(x0 + (LW * j) / 8, yB + qf(5, 18));
        x.lineTo(x0 + LW, yB - 1);
        x.closePath();
        x.fill();
        x.restore();
        // the sharpened point (mapped onto the cone facets): pale hewn wood or fire-hardened char
        x.beginPath();
        x.moveTo(x0 - 2, yB + 1);
        x.lineTo(cx, yT - 2);
        x.lineTo(x0 + LW + 2, yB + 1);
        x.closePath();
        const tg = x.createLinearGradient(0, yB, 0, yT);
        if (l.ch) {
          tg.addColorStop(0, '#3a2516');
          tg.addColorStop(0.5, '#1c120a');
          tg.addColorStop(1, '#080504');
        } else {
          tg.addColorStop(0, `rgb(${(150 * kk) | 0},${(112 * kk) | 0},${(72 * kk) | 0})`);
          tg.addColorStop(1, `rgb(${(184 * kk) | 0},${(148 * kk) | 0},${(102 * kk) | 0})`);
        }
        x.fillStyle = tg;
        x.fill();
        x.save();
        x.clip();
        x.strokeStyle = 'rgba(10,6,3,.35)';
        x.lineWidth = 2;
        for (const fx of [0.25, 0.5, 0.75]) {
          x.beginPath();
          x.moveTo(cx, yT);
          x.lineTo(x0 + LW * fx, yB);
          x.stroke();
        }
        for (let j = 0; j < 16; j++) {
          const ax = cx + qf(-0.4, 0.4) * LW,
            ay = yB - q() * (yB - yT) * 0.8;
          x.strokeStyle = l.ch ? `rgba(120,80,50,${qf(0.2, 0.4)})` : `rgba(60,38,20,${qf(0.25, 0.5)})`;
          x.lineWidth = qf(1, 2.2);
          x.beginPath();
          x.moveTo(ax, ay);
          x.lineTo(ax + qf(-9, 9), ay + qf(3, 9));
          x.stroke();
        }
        x.restore();
      }),
    );
    // clay daub packed into the grooves between the logs
    for (let i = 0; i < N; i++) {
      const gx = (i + 0.5) * LW,
        top = Y(Math.min(L[i].yb, L[(i + 1) % N].yb)) + 6;
      x.fillStyle = 'rgba(18,11,6,.9)';
      x.fillRect(gx - 4, top, 8, h - top);
      for (let yy = top; yy < h; yy += rf(4, 8)) {
        const v = rf(0.55, 0.9);
        x.fillStyle = `rgba(${(110 * v) | 0},${(94 * v) | 0},${(72 * v) | 0},${rf(0.75, 0.95)})`;
        x.beginPath();
        x.ellipse(gx + rf(-4, 4), yy, rf(5, 11), rf(4, 9), 0, 0, 7);
        x.fill();
      }
      for (let j = 0; j < 10; j++) {
        const cy = rf(top, h);
        x.strokeStyle = 'rgba(20,12,6,.7)';
        x.lineWidth = 1.2;
        x.beginPath();
        x.moveTo(gx + rf(-8, 8), cy);
        x.lineTo(gx + rf(-8, 8), cy + rf(6, 18));
        x.stroke();
      }
      x.fillStyle = 'rgba(10,6,3,.85)';
      x.fillRect(gx - 1.2, top, 2.4, h - top);
    }
    // two rope lashings binding the palisade, crossed over every groove
    for (const H of [ORC_R1, ORC_R2]) {
      const yc = Y(H);
      const sg = x.createLinearGradient(0, yc + 8, 0, yc + 26);
      sg.addColorStop(0, 'rgba(6,4,2,.6)');
      sg.addColorStop(1, 'rgba(6,4,2,0)');
      x.fillStyle = sg;
      x.fillRect(0, yc + 8, w, 18);
      x.fillStyle = '#7c6440';
      x.fillRect(0, yc - 10, w, 20);
      for (let xx = -8; xx < w + 8; xx += 8) {
        x.strokeStyle = 'rgba(38,26,12,.75)';
        x.lineWidth = 2.2;
        x.beginPath();
        x.moveTo(xx, yc + 10);
        x.lineTo(xx + 9, yc - 10);
        x.stroke();
        x.strokeStyle = 'rgba(214,184,128,.4)';
        x.lineWidth = 1.6;
        x.beginPath();
        x.moveTo(xx + 3, yc + 9);
        x.lineTo(xx + 11, yc - 8);
        x.stroke();
      }
      x.fillStyle = 'rgba(230,200,140,.18)';
      x.fillRect(0, yc - 9, w, 3);
      x.fillStyle = 'rgba(10,6,3,.45)';
      x.fillRect(0, yc + 7, w, 3);
      for (let i = 0; i < N; i++) {
        const gx = (i + 0.5) * LW,
          dg = x.createLinearGradient(gx - 20, 0, gx + 20, 0);
        dg.addColorStop(0, 'rgba(0,0,0,0)');
        dg.addColorStop(0.5, 'rgba(0,0,0,.55)');
        dg.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = dg;
        x.fillRect(gx - 20, yc - 11, 40, 22);
        for (const sn of [-1, 1]) {
          x.beginPath();
          x.moveTo(gx - 15, yc - 18 * sn);
          x.lineTo(gx + 15, yc + 18 * sn);
          x.strokeStyle = 'rgba(20,12,6,.8)';
          x.lineWidth = 7;
          x.stroke();
          x.strokeStyle = '#8a7048';
          x.lineWidth = 4.5;
          x.stroke();
        }
      }
    }
    // mud splashed up the foot of the wall
    g = x.createLinearGradient(0, Y(0.8), 0, h);
    g.addColorStop(0, 'rgba(36,25,14,0)');
    g.addColorStop(0.7, 'rgba(36,25,14,.55)');
    g.addColorStop(1, 'rgba(30,20,11,.72)');
    x.fillStyle = g;
    x.fillRect(0, Y(0.8), w, h - Y(0.8));
    for (let i = 0; i < 520; i++) {
      const px = r() * w,
        py = h - Math.pow(r(), 2.2) * (h - Y(1.15)),
        rad = rf(0.8, 3.6),
        c = `rgba(${rf(34, 70) | 0},${rf(24, 50) | 0},${rf(12, 28) | 0},${rf(0.5, 0.95)})`;
      WX(px, rad, (X) => {
        x.fillStyle = c;
        x.beginPath();
        x.arc(X, py, rad, 0, 7);
        x.fill();
      });
    }
    for (let i = 0; i < 46; i++) {
      const px = r() * w,
        py = Y(rf(0.3, 1)),
        len = rf(15, 70),
        c = `rgba(30,20,10,${rf(0.35, 0.7)})`,
        lw = rf(1.5, 3.5);
      WX(px, 4, (X) => {
        x.strokeStyle = c;
        x.lineWidth = lw;
        x.beginPath();
        x.moveTo(X, py);
        x.lineTo(X + 0.5, py + len);
        x.stroke();
      });
    }
    // old blood and claw rakes
    for (let i = 0; i < 2; i++) {
      const px = rf(60, w - 60),
        py = Y(rf(1.1, 2.2)),
        rad = rf(20, 40),
        bg = x.createRadialGradient(px, py, 0, px, py, rad);
      bg.addColorStop(0, 'rgba(70,10,5,.45)');
      bg.addColorStop(1, 'rgba(70,10,5,0)');
      x.fillStyle = bg;
      x.fillRect(px - 45, py - 45, 90, 90);
      for (let j = 0; j < 6; j++) {
        x.strokeStyle = 'rgba(60,8,4,.4)';
        x.lineWidth = rf(1.5, 3);
        const dx = px + rf(-18, 18);
        x.beginPath();
        x.moveTo(dx, py);
        x.lineTo(dx + rf(-2, 2), py + rf(20, 80));
        x.stroke();
      }
    }
    for (let i = 0; i < 3; i++) {
      const px = rf(40, w - 80),
        py = Y(rf(0.9, 2.4)),
        a = rf(-0.5, 0.5);
      for (let j = 0; j < 3; j++) {
        const ox = j * 9;
        x.strokeStyle = 'rgba(10,6,3,.6)';
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(px + ox, py);
        x.lineTo(px + ox + Math.sin(a) * 60, py + Math.cos(a) * 60);
        x.stroke();
        x.strokeStyle = 'rgba(196,156,104,.45)';
        x.lineWidth = 1.6;
        x.beginPath();
        x.moveTo(px + ox + 1.5, py);
        x.lineTo(px + ox + 1.5 + Math.sin(a) * 58, py + Math.cos(a) * 58);
        x.stroke();
      }
    }
    orcGrain(x, w, h, 0.22);
  });
}
// wall geometry: every face is a row of 7 half-round logs (half-logs at the tile edges so neighbours join into whole logs),
// each with an axe-hewn faceted point; a recessed backing plane fills the gaps between the points up to the ceiling. 570 triangles.
function orcWallGeo() {
  const L = orcLogs(),
    N = ORC_N,
    lw = TILE / N,
    a = lw / 2,
    hw = TILE / 2,
    d0 = hw - 0.25,
    y0 = -WH / 2,
    SB = 8,
    P = [],
    NM = [],
    UV = [];
  const yb0 = Math.min(...L.map((l) => l.yb)) - 0.08;
  for (let f = 0; f < 4; f++) {
    const c = Math.cos((f * PI) / 2),
      sn = Math.sin((f * PI) / 2),
      sh = ORC_SH[f],
      U = (s) => (s + hw) / TILE + sh / N;
    // local (s along the face, y, n outward) -> rotated about y by f*90deg
    const V = (s, y, n, nx, ny, nz, u, v) => {
      P.push(s * c + n * sn, y, -s * sn + n * c);
      NM.push(nx * c + nz * sn, ny, -nx * sn + nz * c);
      UV.push(u, v);
    };
    for (let k = 0; k <= N; k++) {
      const cx = -hw + k * lw,
        l = L[(k + sh) % N],
        b = l.b,
        ta = k === 0 ? PI / 2 : PI,
        tb = k === N ? PI / 2 : 0,
        segs = k === 0 || k === N ? SB / 2 : SB,
        yT = y0 + l.yb,
        vt = 0.22 * l.yb,
        pt = (t) => [cx + a * Math.cos(t), d0 + b * Math.sin(t)],
        nr = (t) => {
          const nx = Math.cos(t) / a,
            nz = Math.sin(t) / b,
            m = Math.hypot(nx, nz);
          return [nx / m, nz / m];
        };
      for (let j = 0; j < segs; j++) {
        const t0 = ta + ((tb - ta) * j) / segs,
          t1 = ta + ((tb - ta) * (j + 1)) / segs,
          [s0, n0] = pt(t0),
          [s1, n1] = pt(t1),
          [ax, az] = nr(t0),
          [bx, bz] = nr(t1),
          u0 = U(s0),
          u1 = U(s1);
        V(s0, y0, n0, ax, 0, az, u0, 0);
        V(s1, y0, n1, bx, 0, bz, u1, 0);
        V(s1, yT, n1, bx, 0, bz, u1, vt);
        V(s0, y0, n0, ax, 0, az, u0, 0);
        V(s1, yT, n1, bx, 0, bz, u1, vt);
        V(s0, yT, n0, ax, 0, az, u0, vt);
      }
      const fs = segs / 2,
        apn = d0 + b * 0.3,
        apy = y0 + l.yt,
        ua = U(cx),
        va = 0.22 * l.yt;
      for (let j = 0; j < fs; j++) {
        const t0 = ta + ((tb - ta) * j) / fs,
          t1 = ta + ((tb - ta) * (j + 1)) / fs,
          [s0, n0] = pt(t0),
          [s1, n1] = pt(t1),
          e1 = [s1 - s0, 0, n1 - n0],
          e2 = [cx - s0, apy - yT, apn - n0],
          cn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]],
          m = Math.hypot(cn[0], cn[1], cn[2]) || 1,
          nx = cn[0] / m,
          ny = cn[1] / m,
          nz = cn[2] / m;
        V(s0, yT, n0, nx, ny, nz, U(s0), vt);
        V(s1, yT, n1, nx, ny, nz, U(s1), vt);
        V(cx, apy, apn, nx, ny, nz, ua, va);
      }
    }
    const bs = d0 - 0.012,
      yb = y0 + yb0,
      yt = y0 + WH;
    V(-hw, yb, bs, 0, 0, 1, U(-hw), 0.88);
    V(hw, yb, bs, 0, 0, 1, U(hw), 0.88);
    V(hw, yt, bs, 0, 0, 1, U(hw), 0.995);
    V(-hw, yb, bs, 0, 0, 1, U(-hw), 0.88);
    V(hw, yt, bs, 0, 0, 1, U(hw), 0.995);
    V(-hw, yt, bs, 0, 0, 1, U(-hw), 0.995);
  }
  // lid, only ever seen on a sinking secret door
  const yc = WH / 2 - 0.02;
  [
    [-hw, hw],
    [hw, hw],
    [hw, -hw],
    [-hw, hw],
    [hw, -hw],
    [-hw, -hw],
  ].forEach(([px, pz]) => {
    P.push(px, yc, pz);
    NM.push(0, 1, 0);
    UV.push((px + hw) / TILE, 0.97);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(NM, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  geo.computeBoundingSphere();
  return geo;
}
// floor: trampled mud with straw, puddles, boot and claw prints and bone scraps (one repeat = 8 m)
function orcFloorTex(pal, seed) {
  const r = mulberry(seed),
    rf = (a, b) => a + r() * (b - a),
    P = [0, 1, 2].map((j) => ORC_P[j] * 0.75 + pal[j] * 0.25),
    pud = [];
  for (let i = 0; i < 5; i++) {
    const sub = [];
    for (let j = 0; j < 5; j++) sub.push([rf(-0.6, 0.6), rf(-0.6, 0.6), rf(0.45, 0.8)]);
    pud.push({ u: r(), v: r(), R: rf(0.022, 0.045), asp: rf(0.6, 1.5), ang: r() * PI, sub });
  }
  const pudPath = (x, p, S, X, Yy, grow) => {
    x.save();
    x.translate(X, Yy);
    x.rotate(p.ang);
    x.scale(p.asp, 1);
    x.beginPath();
    for (const [ox, oy, rr2] of p.sub) {
      const R = p.R * S;
      x.moveTo(ox * R + rr2 * R + grow, oy * R);
      x.arc(ox * R, oy * R, rr2 * R + grow, 0, PI * 2);
    }
    x.restore();
  };
  const map = canvasTex(1024, 1024, (x, w, h) => {
    x.fillStyle = rgb(P, 0.44);
    x.fillRect(0, 0, w, h);
    // wet and dusty patches
    for (let i = 0; i < 170; i++) {
      const px = r() * w,
        py = r() * h,
        rad = rf(25, 150),
        wet = r() < 0.5,
        a = rf(0.15, 0.35),
        c = wet ? '26,19,12' : '130,106,74';
      orcWrap(w, h, px, py, rad, (X, Yy) => {
        const gg = x.createRadialGradient(X, Yy, 0, X, Yy, rad);
        gg.addColorStop(0, `rgba(${c},${a})`);
        gg.addColorStop(1, `rgba(${c},0)`);
        x.fillStyle = gg;
        x.fillRect(X - rad, Yy - rad, rad * 2, rad * 2);
      });
    }
    // trampled ruts
    for (let i = 0; i < 60; i++) {
      const px = r() * w,
        py = r() * h,
        rad = rf(30, 90),
        ang = r() * PI,
        a = rf(0.15, 0.3);
      orcWrap(w, h, px, py, rad, (X, Yy) => {
        x.save();
        x.translate(X, Yy);
        x.rotate(ang);
        x.scale(1, 0.22);
        const gg = x.createRadialGradient(0, 0, 0, 0, 0, rad);
        gg.addColorStop(0, `rgba(18,12,7,${a})`);
        gg.addColorStop(1, 'rgba(18,12,7,0)');
        x.fillStyle = gg;
        x.fillRect(-rad, -rad, rad * 2, rad * 2);
        x.restore();
      });
    }
    // clods and pebbles
    for (let i = 0; i < 700; i++) {
      const px = r() * w,
        py = r() * h,
        rad = rf(1.5, 5),
        st = r() < 0.3,
        v = rf(0.6, 1.2);
      orcWrap(w, h, px, py, rad + 2, (X, Yy) => {
        x.fillStyle = 'rgba(10,7,4,.55)';
        x.beginPath();
        x.ellipse(X + 1.4, Yy + 1.4, rad, rad * 0.8, 0, 0, 7);
        x.fill();
        x.fillStyle = st ? `rgb(${(92 * v) | 0},${(86 * v) | 0},${(78 * v) | 0})` : rgb(P, 0.6 * v);
        x.beginPath();
        x.ellipse(X, Yy, rad, rad * 0.8, 0, 0, 7);
        x.fill();
      });
    }
    // puddles with a muddy rim and a dull sheen
    for (const p of pud) {
      const X0 = p.u * w,
        Y0 = p.v * h,
        ext = p.R * w * 2.2;
      orcWrap(w, h, X0, Y0, ext, (X, Yy) => {
        pudPath(x, p, w, X, Yy, 5);
        x.fillStyle = 'rgba(28,20,12,.7)';
        x.fill();
        pudPath(x, p, w, X, Yy, 0);
        x.fillStyle = 'rgba(14,12,10,.95)';
        x.fill();
        const gg = x.createRadialGradient(X - p.R * w * 0.3, Yy - p.R * w * 0.3, 0, X, Yy, p.R * w * 1.4);
        gg.addColorStop(0, 'rgba(120,104,84,.28)');
        gg.addColorStop(1, 'rgba(120,104,84,0)');
        x.fillStyle = gg;
        x.fill();
      });
    }
    // boot prints in walking trails
    const boot = (X, Yy, a) => {
      x.save();
      x.translate(X, Yy);
      x.rotate(a + PI / 2);
      x.fillStyle = 'rgba(150,120,86,.3)';
      x.beginPath();
      x.ellipse(-1.5, -9.5, 9, 17, 0, 0, 7);
      x.ellipse(-1.5, 14.5, 8, 8, 0, 0, 7);
      x.fill();
      x.fillStyle = 'rgba(20,13,7,.6)';
      x.beginPath();
      x.ellipse(0, -8, 9, 17, 0, 0, 7);
      x.ellipse(0, 16, 8, 8, 0, 0, 7);
      x.fill();
      x.strokeStyle = 'rgba(8,5,2,.45)';
      x.lineWidth = 1.5;
      for (let j = 0; j < 4; j++) {
        x.beginPath();
        x.moveTo(-6, -18 + j * 6);
        x.lineTo(6, -18 + j * 6);
        x.stroke();
      }
      x.restore();
    };
    const claw = (X, Yy, a) => {
      x.save();
      x.translate(X, Yy);
      x.rotate(a + PI / 2);
      x.fillStyle = 'rgba(20,13,7,.6)';
      x.beginPath();
      x.ellipse(0, 5, 8, 7, 0, 0, 7);
      x.fill();
      for (const t of [-0.45, 0, 0.45]) {
        x.save();
        x.rotate(t);
        x.beginPath();
        x.ellipse(0, -12, 3.4, 7, 0, 0, 7);
        x.fill();
        x.strokeStyle = 'rgba(8,5,2,.7)';
        x.lineWidth = 1.6;
        x.beginPath();
        x.moveTo(0, -19);
        x.lineTo(0, -27);
        x.stroke();
        x.restore();
      }
      x.restore();
    };
    for (let t = 0; t < 22; t++) {
      const isClaw = t >= 14;
      let px = r() * w,
        py = r() * h,
        a = r() * PI * 2;
      const n = isClaw ? 3 + ((r() * 4) | 0) : 4 + ((r() * 5) | 0),
        step = isClaw ? 60 : 70;
      for (let j = 0; j < n; j++) {
        a += rf(-0.25, 0.25);
        const side = (j % 2 ? 1 : -1) * (isClaw ? 13 : 11),
          X = px + Math.cos(a + PI / 2) * side,
          Yy = py + Math.sin(a + PI / 2) * side,
          aa = a;
        orcWrap(w, h, X, Yy, 34, (XX, YY) => (isClaw ? claw(XX, YY, aa) : boot(XX, YY, aa)));
        px += Math.cos(a) * step;
        py += Math.sin(a) * step;
        px = (px + w) % w;
        py = (py + h) % h;
      }
    }
    // straw, scattered and in trodden clumps
    const straw = (X, Yy, ang, len, lw, v) => {
      const dx = (Math.cos(ang) * len) / 2,
        dy = (Math.sin(ang) * len) / 2;
      x.lineWidth = lw;
      x.strokeStyle = 'rgba(12,8,4,.4)';
      x.beginPath();
      x.moveTo(X - dx + 1.5, Yy - dy + 1.5);
      x.lineTo(X + dx + 1.5, Yy + dy + 1.5);
      x.stroke();
      x.strokeStyle = `rgba(${(190 * v) | 0},${(156 * v) | 0},${(90 * v) | 0},.8)`;
      x.beginPath();
      x.moveTo(X - dx, Yy - dy);
      x.lineTo(X + dx, Yy + dy);
      x.stroke();
    };
    for (let c = 0; c < 30; c++) {
      const cx = r() * w,
        cy = r() * h,
        dom = r() * PI,
        n = 25 + ((r() * 30) | 0);
      for (let j = 0; j < n; j++) {
        const rad = Math.sqrt(r()) * 60,
          ta = r() * PI * 2,
          X = cx + Math.cos(ta) * rad,
          Yy = cy + Math.sin(ta) * rad,
          ang = dom + rf(-0.6, 0.6),
          len = rf(8, 30),
          lw = rf(1, 2.2),
          v = rf(0.45, 0.88);
        orcWrap(w, h, X, Yy, len / 2 + 2, (XX, YY) => straw(XX, YY, ang, len, lw, v));
      }
    }
    for (let j = 0; j < 200; j++) {
      const X = r() * w,
        Yy = r() * h,
        ang = r() * PI,
        len = rf(6, 22),
        lw = rf(0.8, 1.8),
        v = rf(0.4, 0.8);
      orcWrap(w, h, X, Yy, len / 2 + 2, (XX, YY) => straw(XX, YY, ang, len, lw, v));
    }
    // gnawed bone scraps
    for (let i = 0; i < 30; i++) {
      const X = r() * w,
        Yy = r() * h,
        ang = r() * PI,
        len = rf(8, 22),
        bw = rf(3, 6);
      orcWrap(w, h, X, Yy, len + bw, (XX, YY) => {
        x.save();
        x.translate(XX, YY);
        x.rotate(ang);
        x.fillStyle = 'rgba(10,7,4,.5)';
        x.fillRect(-len / 2 + 1.5, -bw / 2 + 1.5, len, bw);
        x.fillStyle = '#cfc2a4';
        x.fillRect(-len / 2, -bw / 2, len, bw);
        x.beginPath();
        x.arc(-len / 2, 0, bw * 0.75, 0, 7);
        x.arc(len / 2, 0, bw * 0.75, 0, 7);
        x.fill();
        x.fillStyle = 'rgba(90,70,48,.5)';
        x.fillRect(-len / 4, -bw / 2, len / 2, 1.5);
        x.restore();
      });
    }
    orcGrain(x, w, h, 0.18);
  });
  const rough = canvasTex(
    512,
    512,
    (x, w, h) => {
      const q = mulberry(seed ^ 0x5bd1);
      x.fillStyle = 'rgb(222,222,222)';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 50; i++) {
        const px = q() * w,
          py = q() * h,
          rad = 20 + q() * 70;
        orcWrap(w, h, px, py, rad, (X, Yy) => {
          const gg = x.createRadialGradient(X, Yy, 0, X, Yy, rad);
          gg.addColorStop(0, 'rgba(150,150,150,.5)');
          gg.addColorStop(1, 'rgba(150,150,150,0)');
          x.fillStyle = gg;
          x.fillRect(X - rad, Yy - rad, rad * 2, rad * 2);
        });
      }
      for (const p of pud)
        orcWrap(w, h, p.u * w, p.v * h, p.R * w * 2.2, (X, Yy) => {
          pudPath(x, p, w, X, Yy, 3);
          x.fillStyle = 'rgb(120,120,120)';
          x.fill();
          pudPath(x, p, w, X, Yy, 0);
          x.fillStyle = 'rgb(22,22,22)';
          x.fill();
        });
    },
    false,
  );
  map.repeat.set(2, 2);
  rough.repeat.set(2, 2);
  return { map, rough };
}
// ceiling: a lattice of lashed branches over smoke-stained thatch
function orcCeilTex(pal, seed) {
  return canvasTex(512, 512, (x, w, h) => {
    const r = mulberry(seed),
      rf = (a, b) => a + r() * (b - a);
    x.fillStyle = '#1e150c';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const px = r() * w,
        py = r() * h,
        len = rf(18, 60),
        a = PI / 2 + rf(-0.22, 0.22),
        v = rf(0.45, 0.95),
        lw = rf(1, 2.4),
        dx = (Math.cos(a) * len) / 2,
        dy = (Math.sin(a) * len) / 2,
        c = `rgba(${(150 * v) | 0},${(118 * v) | 0},${(66 * v) | 0},.75)`;
      orcWrap(w, h, px, py, len / 2 + 2, (X, Yy) => {
        x.strokeStyle = c;
        x.lineWidth = lw;
        x.beginPath();
        x.moveTo(X - dx, Yy - dy);
        x.lineTo(X + dx, Yy + dy);
        x.stroke();
      });
    }
    for (let j = 0; j < 8; j++) {
      const gg = x.createLinearGradient(0, j * 64 + 36, 0, j * 64 + 64);
      gg.addColorStop(0, 'rgba(6,4,2,0)');
      gg.addColorStop(1, 'rgba(6,4,2,.5)');
      x.fillStyle = gg;
      x.fillRect(0, j * 64 + 36, w, 28);
    }
    for (let i = 0; i < 30; i++) {
      const px = r() * w,
        py = r() * h,
        rad = rf(30, 90);
      orcWrap(w, h, px, py, rad, (X, Yy) => {
        const gg = x.createRadialGradient(X, Yy, 0, X, Yy, rad);
        gg.addColorStop(0, 'rgba(6,4,2,.35)');
        gg.addColorStop(1, 'rgba(6,4,2,0)');
        x.fillStyle = gg;
        x.fillRect(X - rad, Yy - rad, rad * 2, rad * 2);
      });
    }
    // branches: wobble is periodic so the lattice tiles seamlessly
    const branch = (horiz, c0, wd, ph) => {
      const pts = [];
      for (let t = -24; t <= w + 24; t += 12) {
        const o = c0 + Math.sin((t / w) * PI * 4 + ph) * 4 + Math.sin((t / w) * PI * 10 + ph * 2) * 2;
        pts.push(horiz ? [t, o] : [o, t]);
      }
      for (const off of [0, horiz ? -h : -w, horiz ? h : w]) {
        if (off && Math.abs(c0 + off - (horiz ? h : w) / 2) > (horiz ? h : w) / 2 + wd + 6) continue;
        const P2 = pts.map(([px, py]) => (horiz ? [px, py + off] : [px + off, py])),
          line = (dx, dy) => {
            x.beginPath();
            P2.forEach(([px, py], i) => (i ? x.lineTo(px + dx, py + dy) : x.moveTo(px + dx, py + dy)));
          };
        x.lineCap = 'round';
        line(3, 4);
        x.strokeStyle = 'rgba(0,0,0,.55)';
        x.lineWidth = wd + 5;
        x.stroke();
        line(0, 0);
        x.strokeStyle = '#3c2a18';
        x.lineWidth = wd;
        x.stroke();
        line(horiz ? 0 : -wd * 0.2, horiz ? -wd * 0.2 : 0);
        x.strokeStyle = 'rgba(130,98,62,.55)';
        x.lineWidth = wd * 0.32;
        x.stroke();
      }
    };
    const rows = [0, 256],
      cols = [0, 128, 256, 384];
    cols.forEach((c0, i) => branch(false, c0, 10, i * 1.7));
    rows.forEach((c0, i) => branch(true, c0, 18, i * 2.3 + 0.5));
    for (const ry of rows)
      for (const cx of cols)
        orcWrap(w, h, cx, ry, 20, (X, Yy) => {
          x.lineCap = 'round';
          for (const s of [-1, 1]) {
            x.beginPath();
            x.moveTo(X - 11, Yy - 11 * s);
            x.lineTo(X + 11, Yy + 11 * s);
            x.strokeStyle = 'rgba(10,6,3,.7)';
            x.lineWidth = 5.5;
            x.stroke();
            x.strokeStyle = '#8a7048';
            x.lineWidth = 3.2;
            x.stroke();
          }
        });
    for (let i = 0; i < 60; i++) {
      const px = r() * w,
        py = r() * h,
        a = r() * PI,
        len = rf(40, 100),
        lw = rf(2, 4),
        dx = (Math.cos(a) * len) / 2,
        dy = (Math.sin(a) * len) / 2;
      orcWrap(w, h, px, py, len / 2 + 4, (X, Yy) => {
        x.strokeStyle = 'rgba(8,5,2,.5)';
        x.lineWidth = lw + 2;
        x.beginPath();
        x.moveTo(X - dx + 2, Yy - dy + 2);
        x.lineTo(X + dx + 2, Yy + dy + 2);
        x.stroke();
        x.strokeStyle = '#4a3420';
        x.lineWidth = lw;
        x.beginPath();
        x.moveTo(X - dx, Yy - dy);
        x.lineTo(X + dx, Yy + dy);
        x.stroke();
      });
    }
    orcGrain(x, w, h, 0.2);
  });
}
// stretched hides: left half one pelt with lacing and a blood-painted orc sigil, right half a stitched patchwork sheet for lean-tos
function orcHideTex() {
  return (
    THEME_TX.oHide ||
    (THEME_TX.oHide = canvasTex(512, 256, (x, w, h) => {
      const r = mulberry(4711),
        rf = (a, b) => a + r() * (b - a);
      const pts = [];
      for (let i = 0; i < 40; i++) {
        const t = (i / 40) * PI * 2,
          rad = (82 + 34 * Math.pow(Math.abs(Math.sin(2 * t)), 6)) * rf(0.95, 1.05);
        pts.push([128 + Math.cos(t) * rad * 0.92, 128 + Math.sin(t) * rad]);
      }
      const path = () => {
        x.beginPath();
        pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
        x.closePath();
      };
      x.lineCap = 'round';
      x.strokeStyle = '#8a6c44';
      x.lineWidth = 2.6;
      pts.forEach((p, i) => {
        if (i % 3) return;
        const dx = p[0] - 128,
          dy = p[1] - 128;
        x.beginPath();
        x.moveTo(p[0], p[1]);
        if (Math.abs(dx) * 1.1 > Math.abs(dy)) x.lineTo(dx > 0 ? 254 : 2, p[1]);
        else x.lineTo(p[0], dy > 0 ? 254 : 2);
        x.stroke();
      });
      path();
      const g = x.createRadialGradient(128, 120, 10, 128, 128, 125);
      g.addColorStop(0, '#c49a68');
      g.addColorStop(0.6, '#a47a4c');
      g.addColorStop(1, '#5e4028');
      x.fillStyle = g;
      x.fill();
      x.save();
      path();
      x.clip();
      for (let i = 0; i < 26; i++) {
        x.fillStyle = `rgba(${(60 + r() * 30) | 0},${(38 + r() * 20) | 0},${(20 + r() * 12) | 0},${rf(0.15, 0.35)})`;
        x.beginPath();
        x.ellipse(rf(30, 226), rf(30, 226), rf(6, 22), rf(4, 16), r() * PI, 0, 7);
        x.fill();
      }
      for (let i = 0; i < 40; i++) {
        x.strokeStyle = `rgba(70,46,26,${rf(0.15, 0.35)})`;
        x.lineWidth = rf(0.8, 2);
        x.beginPath();
        let px = rf(30, 226),
          py = rf(30, 226);
        x.moveTo(px, py);
        for (let j = 0; j < 4; j++) {
          px += rf(-14, 14);
          py += rf(-14, 14);
          x.lineTo(px, py);
        }
        x.stroke();
      }
      // blood-painted sigil: a tusked skull over three claw slashes
      x.strokeStyle = x.fillStyle = 'rgba(118,20,12,.88)';
      x.lineWidth = 7;
      x.beginPath();
      x.arc(128, 104, 30, PI * 0.82, PI * 2.18);
      x.stroke();
      x.beginPath();
      x.arc(116, 106, 7, 0, 7);
      x.arc(140, 106, 7, 0, 7);
      x.fill();
      x.beginPath();
      x.moveTo(106, 128);
      x.lineTo(150, 128);
      x.stroke();
      x.lineWidth = 5;
      for (const tx of [116, 128, 140]) {
        x.beginPath();
        x.moveTo(tx, 124);
        x.lineTo(tx, 136);
        x.stroke();
      }
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(104, 132);
      x.quadraticCurveTo(94, 122, 98, 108);
      x.moveTo(152, 132);
      x.quadraticCurveTo(162, 122, 158, 108);
      x.stroke();
      x.lineWidth = 8;
      for (let i = 0; i < 3; i++) {
        x.beginPath();
        x.moveTo(104 + i * 24, 156);
        x.lineTo(96 + i * 26, 206);
        x.stroke();
      }
      x.restore();
      x.lineWidth = 3;
      x.strokeStyle = 'rgba(40,26,14,.85)';
      path();
      x.stroke();
      pts.forEach((p, i) => {
        if (i % 3) return;
        const dx = p[0] - 128,
          dy = p[1] - 128,
          m = Math.hypot(dx, dy);
        x.fillStyle = '#1a0f08';
        x.beginPath();
        x.arc(128 + dx * (1 - 9 / m), 128 + dy * (1 - 9 / m), 2.6, 0, 7);
        x.fill();
      });
      // right half: patchwork of stitched hides with a ragged lower edge
      x.save();
      x.translate(256, 0);
      x.fillStyle = '#7a5a38';
      x.fillRect(0, 0, 256, 256);
      const gx = [0, rf(70, 100), rf(160, 190), 256],
        gy = [0, rf(100, 150), 256],
        cols = ['#8c6a44', '#6e5034', '#9a7850', '#7a5a38', '#a08058', '#665040'];
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 3; i++) {
          x.fillStyle = cols[(i + j * 3) % 6];
          x.fillRect(gx[i], gy[j], gx[i + 1] - gx[i], gy[j + 1] - gy[j]);
          for (let s = 0; s < 6; s++) {
            x.fillStyle = `rgba(40,26,14,${rf(0.1, 0.28)})`;
            x.beginPath();
            x.ellipse(rf(gx[i], gx[i + 1]), rf(gy[j], gy[j + 1]), rf(5, 18), rf(4, 12), r() * PI, 0, 7);
            x.fill();
          }
        }
      const gl = x.createLinearGradient(0, 0, 0, 256);
      gl.addColorStop(0, 'rgba(10,6,3,.45)');
      gl.addColorStop(0.3, 'rgba(10,6,3,0)');
      x.fillStyle = gl;
      x.fillRect(0, 0, 256, 256);
      x.setLineDash([6, 5]);
      x.strokeStyle = 'rgba(30,18,8,.9)';
      x.lineWidth = 2.4;
      for (let i = 1; i < 3; i++) {
        x.beginPath();
        x.moveTo(gx[i], 0);
        x.lineTo(gx[i], 256);
        x.stroke();
      }
      x.beginPath();
      x.moveTo(0, gy[1]);
      x.lineTo(256, gy[1]);
      x.stroke();
      x.setLineDash([]);
      x.globalCompositeOperation = 'destination-out';
      x.fillStyle = '#000';
      for (let i = 0; i < 16; i++) {
        const bx = i * 16 + rf(-4, 4);
        x.beginPath();
        x.moveTo(bx - 9, 257);
        x.lineTo(bx, 256 - rf(8, 30));
        x.lineTo(bx + 9, 257);
        x.fill();
      }
      for (let i = 0; i < 4; i++) {
        x.beginPath();
        x.arc(rf(20, 236), rf(40, 200), rf(2, 5), 0, 7);
        x.fill();
      }
      x.globalCompositeOperation = 'source-over';
      x.restore();
    }))
  );
}
LOOK[3] = {
  wall: orcWallTex,
  floor: orcFloorTex,
  ceil: orcCeilTex,
  wallGeo: orcWallGeo,
  tint: false,
  wallMat: () => ({ bumpScale: 0.07, roughness: 0.9, metalness: 0 }),
  floorMat: () => ({ bumpScale: 0.055, roughness: 1, metalness: 0 }),
  ceilMat: (t) => ({ bumpMap: t, bumpScale: 0.06, roughness: 1 }),
};
