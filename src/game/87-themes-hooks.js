const THEME_BUILD = [
  decorMossy,
  decorMolten,
  decorKeep,
  decorOrc,
  decorDepths,
  decorCatacomb,
  decorShadow,
  decorThrone,
];

function decorParticles(cfgs) {
  const S = decorS,
    sx = map.start.x,
    sz = map.start.z,
    B = 11,
    rnd = Math.random;
  for (const c of cfgs) {
    const n = c.n,
      pos = new Float32Array(n * 3),
      vel = new Float32Array(n * 3),
      ph = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = sx + (rnd() * 2 - 1) * B;
      pos[i * 3 + 1] = c.y[0] + rnd() * (c.y[1] - c.y[0]);
      pos[i * 3 + 2] = sz + (rnd() * 2 - 1) * B;
      const a = rnd() * PI * 2,
        h = c.h * (0.3 + rnd() * 0.7);
      vel[i * 3] = Math.cos(a) * h;
      vel[i * 3 + 1] = c.vy[0] + rnd() * (c.vy[1] - c.vy[0]);
      vel[i * 3 + 2] = Math.sin(a) * h;
      ph[i] = rnd() * 20;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = themeMat(
      'pt' + c.c + '|' + c.s + '|' + c.o + '|' + (c.tex || '') + (c.norm || ''),
      () =>
        new THREE.PointsMaterial({
          color: c.c,
          size: c.s,
          map: c.tex === 'smoke' ? THEME_TX.smoke : THEME_TX.dot,
          transparent: true,
          opacity: c.o,
          depthWrite: false,
          blending: c.norm ? THREE.NormalBlending : THREE.AdditiveBlending,
          sizeAttenuation: true,
        }),
    );
    const p = new THREE.Points(g, mat);
    p.frustumCulled = false;
    p.userData.noLift = true;
    world.add(p);
    S.parts.push({ p, pos, vel, ph, c, n, B });
  }
}

/* ----- core hooks ----- */
function buildDecor() {
  themeGeos();
  themeTex();
  themeInitLights().forEach((l) => {
    l.intensity = 0;
    l.userData.src = l.userData.want = null;
    l.userData.k = 0;
  });
  const th = themeOf(li);
  decorS = {
    world,
    b: {},
    halo: {},
    tri: {},
    parts: [],
    flames: [],
    glows: [],
    pulse: [],
    lt: 0,
    th,
    shimmer: false,
    far: 0,
    hi: 0,
  };
  const D = (decorD = decorScan(mulberry(((runSeed >>> 0) * 13 + li * 7717 + 101) >>> 0)));
  THEME_BUILD[th.a](D, 1);
  if (th.b >= 0) THEME_BUILD[th.b](D, 0.4);
  decorParticles(THEME_P[th.a]);
  decorFlush();
  decorD = null;
}

function applyTheme() {
  const th = themeOf(li),
    A = THEME_T[th.a],
    B = th.b >= 0 ? THEME_T[th.b] : null,
    c = new THREE.Color(),
    c2 = new THREE.Color();
  const mix = (key) => (B ? c.setHex(A[key]).lerp(c2.setHex(B[key]), 0.3).getHex() : A[key]),
    dark = !!def.dark;
  let near = A.near,
    far = A.far,
    hi = A.hi;
  if (dark) {
    far = Math.min(far, 20);
    hi = Math.min(hi, 0.06);
  } else {
    far = Math.max(far, 26);
    hi = Math.max(hi, 0.3);
  }
  scene.fog.color.setHex(mix('fog'));
  scene.background.setHex(mix('bg'));
  scene.fog.near = near;
  scene.fog.far = far;
  hemi.color.setHex(mix('sky'));
  hemi.groundColor.setHex(mix('gnd'));
  hemi.intensity = hi * LIGHT_K;
  const sc = mix('sc');
  pool.forEach((l) => l.color.setHex(sc));
  if (wallMat) {
    wallMat.color.setHex(mix('wall'));
    for (const s of map.secrets)
      if (s.mesh && s.mesh.material && s.mesh.material !== wallMat) {
        s.mesh.material.color.setHex(mix('wall')).multiply(c2.setRGB(0.93, 0.9, 0.88));
      }
  }
  if (decorS && decorS.world === world) {
    decorS.far = far;
    decorS.hi = hi;
  }
}

function updateDecor(dt, t) {
  const S = decorS;
  if (!S || !world || S.world !== world) return;
  const px = pl.pos.x,
    pz = pl.pos.z;
  const lo = typeof lowFx === 'function' && lowFx(); // quality Low: hide ambient decor particles
  for (const P of S.parts) {
    P.p.visible = !lo;
    if (lo) continue;
    const pos = P.pos,
      vel = P.vel,
      ph = P.ph,
      c = P.c,
      w = c.w,
      y0 = c.y[0],
      y1 = c.y[1],
      B = P.B,
      B2 = B * 2;
    for (let i = 0; i < P.n; i++) {
      const j = i * 3,
        p = ph[i];
      let x = pos[j] + (vel[j] + Math.sin(t * 0.6 + p) * w) * dt,
        y = pos[j + 1] + (vel[j + 1] + Math.sin(t * 1.1 + p * 1.7) * w * 0.25) * dt,
        z = pos[j + 2] + (vel[j + 2] + Math.cos(t * 0.5 + p * 0.8) * w) * dt;
      const dx = x - px;
      if (dx > B || dx < -B) x -= B2 * Math.round(dx / B2);
      const dz = z - pz;
      if (dz > B || dz < -B) z -= B2 * Math.round(dz / B2);
      if (y > y1) {
        y = y0;
        if (c.rise) {
          x = px + (Math.random() * 2 - 1) * B;
          z = pz + (Math.random() * 2 - 1) * B;
        }
      } else if (y < y0) y = y1;
      pos[j] = x;
      pos[j + 1] = y;
      pos[j + 2] = z;
    }
    P.p.geometry.attributes.position.needsUpdate = true;
  }
  for (const f of S.flames) {
    const dx = f.x - px,
      dz = f.z - pz,
      d2 = dx * dx + dz * dz;
    f.g.visible = d2 < 1300;
    if (d2 < 700) flick(f.g, t, f.ph);
  }
  for (const p of S.pulse) p.m.opacity = p.b * (1 + p.a * Math.sin(t * p.s + p.p));
  if (S.shimmer && S.far) {
    scene.fog.far = S.far * (1 + 0.05 * Math.sin(t * 1.7) * Math.sin(t * 0.63));
    hemi.intensity = LIGHT_K * S.hi * (1 + 0.1 * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1));
  }
  // two pooled theme lights follow the nearest glowing decor (crystals, braziers, lava seams...)
  const L = themeLights;
  if (!L) return;
  S.lt -= dt;
  if (S.lt <= 0) {
    S.lt = 0.3;
    const near = [];
    for (const g of S.glows) {
      const d = (g.x - px) * (g.x - px) + (g.z - pz) * (g.z - pz);
      if (d < 400) near.push([d, g]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const want = near.slice(0, 2).map((e) => e[1]),
      free = want.filter((g) => !L.some((l) => l.userData.src === g));
    for (const l of L) {
      const u = l.userData;
      u.want = u.src && want.includes(u.src) ? u.src : free.shift() || null;
    }
  }
  for (const l of L) {
    const u = l.userData;
    if (u.want !== u.src) {
      u.k -= dt * 5;
      if (u.k <= 0) {
        u.k = 0;
        u.src = u.want;
        if (u.src) {
          l.position.set(u.src.x, u.src.y, u.src.z);
          l.color.setHex(u.src.c);
          l.distance = u.src.d;
        }
      }
    } else if (u.src) u.k = Math.min(1, u.k + dt * 2.5);
    const s = u.src;
    l.intensity = s
      ? s.i *
        u.k *
        (s.fl ? 0.85 + 0.15 * Math.sin(t * 11 + s.x) * Math.sin(t * 4.3 + s.z) : 0.9 + 0.1 * Math.sin(t * 1.5 + s.x))
      : 0;
  }
}
/* ===== end themes ===== */
const modHook = {
    traps: typeof updateTraps === 'function' ? updateTraps : null,
    decor: typeof updateDecor === 'function' ? updateDecor : null,
  },
  modErr = {};
function runHook(k, dt, t) {
  try {
    modHook[k](dt, t);
  } catch (e) {
    // log the first error; after 5 errors switch the hook off instead of failing every frame
    modErr[k] = (modErr[k] || 0) + 1;
    if (modErr[k] === 1) console.error(e);
    if (modErr[k] >= 5) {
      modHook[k] = null;
      console.warn(`Hook "${k}" disabled after ${modErr[k]} errors.`);
    }
  }
}
