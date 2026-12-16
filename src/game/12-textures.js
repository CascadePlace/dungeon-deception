/* ---------- textures ---------- */
function rr(x, a, b, w, h, r) {
  x.beginPath();
  x.moveTo(a + r, b);
  x.arcTo(a + w, b, a + w, b + h, r);
  x.arcTo(a + w, b + h, a, b + h, r);
  x.arcTo(a, b + h, a, b, r);
  x.arcTo(a, b, a + w, b, r);
  x.closePath();
}
function canvasTex(w, h, draw, srgb) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  return t;
}
function grain(x, w, h, amt, r) {
  const d = x.getImageData(0, 0, w, h),
    a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    const n = (r() - 0.5) * amt;
    a[i] += n;
    a[i + 1] += n;
    a[i + 2] += n;
  }
  x.putImageData(d, 0, 0);
}
const rgb = (p, v) =>
  `rgb(${Math.min(255, p[0] * v) | 0},${Math.min(255, p[1] * v) | 0},${Math.min(255, p[2] * v) | 0})`;
const hexOf = (p, v) =>
  (Math.min(255, (p[0] * v) | 0) << 16) | (Math.min(255, (p[1] * v) | 0) << 8) | Math.min(255, (p[2] * v) | 0);
/* per-level looks: theme index -> {wall(pal,moss,seed)->tex, floor(pal,seed)->{map,rough}, ceil(pal,seed)->tex, wallMat(tex)->opts, floorMat(fl)->opts, ceilMat(tex)->opts, wallGeo()->geometry (TILE x WH x TILE, centred), tint:false} */
const LOOK = {};
function lookOf() {
  const th = typeof themeOf === 'function' ? themeOf(li) : { a: li };
  return LOOK[th.a] || {};
}
function brickTex(pal, moss, seed) {
  return canvasTex(512, 512, (x, w, h) => {
    const r = mulberry(seed);
    x.fillStyle = rgb(pal, 0.3);
    x.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) {
      const off = row % 2 ? 64 : 0,
        cols = [0, 1, 2, 3].map(() => 0.68 + r() * 0.45);
      for (let i = -1; i < 4; i++) {
        const bx = i * 128 + off,
          by = row * 64,
          v = cols[(i + 4) % 4];
        x.fillStyle = rgb(pal, v);
        rr(x, bx + 3, by + 3, 122, 58, 7);
        x.fill();
        const g = x.createLinearGradient(0, by, 0, by + 64);
        g.addColorStop(0, 'rgba(255,235,200,.15)');
        g.addColorStop(0.35, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,.4)');
        x.fillStyle = g;
        rr(x, bx + 3, by + 3, 122, 58, 7);
        x.fill();
        if (r() < 0.28) {
          x.strokeStyle = 'rgba(0,0,0,.5)';
          x.lineWidth = 1.5;
          x.beginPath();
          let cx = bx + 20 + r() * 80,
            cy = by + 6;
          x.moveTo(cx, cy);
          for (let k = 0; k < 4; k++) {
            cx += (r() - 0.5) * 26;
            cy += 10 + r() * 6;
            x.lineTo(cx, cy);
          }
          x.stroke();
        }
      }
    }
    for (let i = 0; i < 16; i++) {
      const sx = r() * w,
        sw = 3 + r() * 14,
        g = x.createLinearGradient(0, 0, 0, h * (0.35 + r() * 0.65));
      g.addColorStop(0, 'rgba(0,0,0,.38)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(sx, 0, sw, h);
    }
    if (moss > 0)
      for (let i = 0; i < 1100 * moss; i++) {
        const mx = r() * w,
          my = h - Math.pow(r(), 2.2) * h * 0.6;
        x.fillStyle = `rgba(${(55 + r() * 30) | 0},${(85 + r() * 55) | 0},${(28 + r() * 20) | 0},${0.25 + r() * 0.45})`;
        x.beginPath();
        x.arc(mx, my, 1 + r() * 4, 0, 7);
        x.fill();
      }
    grain(x, w, h, 26, r);
  });
}
function floorTexs(pal, seed) {
  const r = mulberry(seed),
    pud = [];
  for (let i = 0; i < 7; i++) pud.push([0.1 + r() * 0.8, 0.1 + r() * 0.8, 0.035 + r() * 0.06]);
  const map = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#0c0907';
    x.fillRect(0, 0, w, h);
    const S = 64;
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const v = 0.42 + r() * 0.24;
        x.fillStyle = rgb(pal, v);
        rr(x, i * S + 2, j * S + 2, S - 4, S - 4, 5);
        x.fill();
        const g = x.createLinearGradient(i * S, j * S, i * S + S, j * S + S);
        g.addColorStop(0, 'rgba(255,240,220,.08)');
        g.addColorStop(1, 'rgba(0,0,0,.28)');
        x.fillStyle = g;
        rr(x, i * S + 2, j * S + 2, S - 4, S - 4, 5);
        x.fill();
        if (r() < 0.22) {
          x.strokeStyle = 'rgba(0,0,0,.55)';
          x.lineWidth = 1.2;
          x.beginPath();
          let cx = i * S + 6 + r() * 50,
            cy = j * S + 4;
          x.moveTo(cx, cy);
          for (let k = 0; k < 4; k++) {
            cx += (r() - 0.5) * 18;
            cy += 12 + r() * 4;
            x.lineTo(cx, cy);
          }
          x.stroke();
        }
      }
    pud.forEach(([u, v, s]) => {
      const g = x.createRadialGradient(u * w, v * h, 0, u * w, v * h, s * w);
      g.addColorStop(0, 'rgba(6,9,14,.6)');
      g.addColorStop(1, 'rgba(6,9,14,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
    grain(x, w, h, 22, r);
  });
  const rough = canvasTex(
    256,
    256,
    (x, w, h) => {
      x.fillStyle = 'rgb(225,225,225)';
      x.fillRect(0, 0, w, h);
      pud.forEach(([u, v, s]) => {
        const g = x.createRadialGradient(u * w, v * h, 0, u * w, v * h, s * w);
        g.addColorStop(0, 'rgb(18,18,18)');
        g.addColorStop(0.7, 'rgba(18,18,18,.85)');
        g.addColorStop(1, 'rgba(18,18,18,0)');
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
      });
    },
    false,
  );
  return { map, rough };
}
function ceilTex(pal, seed) {
  return canvasTex(256, 256, (x, w, h) => {
    const r = mulberry(seed);
    x.fillStyle = rgb(pal, 0.22);
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      x.fillStyle = rgb(pal, 0.14 + r() * 0.16);
      x.fillRect(r() * w, r() * h, 8 + r() * 40, 8 + r() * 30);
    }
    grain(x, w, h, 30, r);
  });
}
const flameTex = canvasTex(64, 128, (x) => {
  const g = x.createRadialGradient(32, 88, 2, 32, 76, 44);
  g.addColorStop(0, 'rgba(255,252,225,1)');
  g.addColorStop(0.25, 'rgba(255,196,96,.95)');
  g.addColorStop(0.6, 'rgba(255,92,22,.5)');
  g.addColorStop(1, 'rgba(120,20,0,0)');
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(32, 4);
  x.quadraticCurveTo(64, 70, 54, 100);
  x.quadraticCurveTo(32, 130, 10, 100);
  x.quadraticCurveTo(0, 70, 32, 4);
  x.fill();
});
const glowTex = canvasTex(64, 64, (x) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,210,150,.9)');
  g.addColorStop(0.4, 'rgba(255,140,60,.25)');
  g.addColorStop(1, 'rgba(255,100,30,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
});
const swirlTex = canvasTex(256, 256, (x) => {
  x.translate(128, 128);
  for (let i = 0; i < 7; i++) {
    x.rotate((PI * 2) / 7);
    x.strokeStyle = `rgba(${140 + i * 12},${210 + i * 5},255,.7)`;
    x.lineWidth = 7 - i * 0.5;
    x.beginPath();
    for (let a = 0; a < 5; a += 0.05) {
      const rr2 = 8 + a * 24;
      x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
    }
    x.stroke();
  }
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 128);
  g.addColorStop(0, 'rgba(230,250,255,.95)');
  g.addColorStop(0.5, 'rgba(90,170,255,.35)');
  g.addColorStop(1, 'rgba(20,40,120,0)');
  x.fillStyle = g;
  x.fillRect(-128, -128, 256, 256);
});
function runeTex(c) {
  return canvasTex(128, 128, (x) => {
    x.shadowColor = c;
    x.shadowBlur = 18;
    x.strokeStyle = '#fff';
    x.lineWidth = 7;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.beginPath();
    x.moveTo(64, 14);
    x.lineTo(64, 114);
    x.moveTo(64, 40);
    x.lineTo(96, 18);
    x.moveTo(64, 40);
    x.lineTo(32, 18);
    x.moveTo(64, 74);
    x.lineTo(96, 96);
    x.moveTo(64, 74);
    x.lineTo(32, 96);
    x.stroke();
    x.stroke();
  });
}
const alertTex = canvasTex(64, 64, (x) => {
  x.font = '900 54px Georgia';
  x.textAlign = 'center';
  x.fillStyle = '#ff3a1a';
  x.strokeStyle = '#000';
  x.lineWidth = 6;
  x.strokeText('!', 32, 52);
  x.fillText('!', 32, 52);
});
const flameMat = new THREE.SpriteMaterial({
  map: flameTex,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  transparent: true,
  fog: false,
});
const glowMat = new THREE.SpriteMaterial({
  map: glowTex,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  transparent: true,
  opacity: 0.55,
  fog: false,
});
const itemGlowMat = new THREE.SpriteMaterial({
  map: glowTex,
  color: 0xffe6a8,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  transparent: true,
  opacity: 0.7,
  fog: false,
});
const alertMat = new THREE.SpriteMaterial({ map: alertTex, depthTest: false, transparent: true, fog: false });
const runeTexP = runeTex('#c080ff'),
  runeTexC = runeTex('#60e0ff');
