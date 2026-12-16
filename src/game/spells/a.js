/*@@SPELLS_A*/
/* ---------- spells A: Forcefield (Z) and Light Burst (X) ---------- */
const SPA = {
  ff: { st: 'off', mesh: null, mat: null, R: 1.25, t: 0, dur: 6, pool: 0, max: 0, f: 0 },
  lb: { st: 'off', t: 0, ring: null, dome: null, glare: null, ox: 0, oy: 0, oz: 0, tg: [] },
  FF_DUR: 6,
  FF_POOL: 40,
  FF_POOL_LV: 6,
  FF_R: 1.25,
  LB_R: 7,
  LB_DUR: 0.9,
  LB_KB: 34,
  LB_STUN: 1.1,
  LB_STUN_BOSS: 0.45,
};
/* one persistent light for the nova, added at load so no shader recompiles later */
const SPA_LT = new THREE.PointLight(0xffe2a8, 0, 16, 2);
scene.add(SPA_LT);
const SPA_SND = {
  wardUp: () => {
    tone(220, 0.9, 'sine', 0.12, 660);
    tone(330, 0.9, 'triangle', 0.06, 990, 0.05);
    noise(0.8, 0.1, 1200, 6, 'bandpass', 4200);
    tone(1320, 0.5, 'sine', 0.05, 1760, 0.2);
  },
  ward: () => {
    tone(1250, 0.22, 'sine', 0.1, 700);
    tone(1870, 0.18, 'triangle', 0.05, 1100);
    noise(0.12, 0.14, 3000, 3, 'bandpass');
  },
  bump: () => tone(520, 0.12, 'sine', 0.05, 380),
  deflect: () => {
    tone(2100, 0.25, 'square', 0.05, 1200);
    noise(0.1, 0.25, 4500, 2, 'highpass');
  },
  shatter: () => {
    noise(0.5, 0.4, 5000, 1, 'highpass', 1500);
    [2637, 2093, 1760, 1319, 1047].forEach((f, i) =>
      tone(f * (1 + Math.random() * 0.03), 0.35, 'triangle', 0.07, f * 0.7, i * 0.035),
    );
    tone(110, 0.4, 'sine', 0.15, 55);
  },
  fade: () => tone(660, 0.5, 'sine', 0.06, 330),
  burst: () => {
    noise(0.7, 0.38, 500, 0.8, 'lowpass', 6000);
    noise(0.9, 0.12, 6000, 1, 'highpass', 9000, 0.05);
    [1047, 1319, 1568, 2093, 2637].forEach((f, i) => {
      tone(f, 1.3, 'sine', 0.09, 0, i * 0.045);
      tone(f * 2.003, 0.9, 'triangle', 0.025, 0, i * 0.045 + 0.02);
    });
    tone(180, 0.5, 'sine', 0.12, 90);
  },
};
const SPA_FF_VS =
  'uniform float uT;varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vP=position;vec3 p=position*(1.+.012*sin(uT*7.+position.y*5.));vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(p,1.);vV=mv.xyz;gl_Position=projectionMatrix*mv;}';
const SPA_FF_FS =
  'uniform float uT;uniform float uA;uniform float uHitT;uniform float uFlash;uniform vec3 uCol;uniform vec3 uHit;varying vec3 vN;varying vec3 vV;varying vec3 vP;' +
  'float sq(float x){return x*x;}float hexD(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}' +
  'void main(){vec3 n=normalize(vN);vec3 v=normalize(-vV);float fr=pow(1.-abs(dot(n,v)),2.2);vec3 p=normalize(vP);' +
  'vec2 uv=vec2(atan(p.z,p.x)*3.1830989+10.,asin(clamp(p.y,-1.,1.))*3.1830989);uv.y+=uT*.35;' +
  'vec2 r=vec2(1.,1.7320508);vec2 h=r*.5;vec2 a=mod(uv,r)-h;vec2 b=mod(uv-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;' +
  'float e=smoothstep(.38,.49,hexD(g));float pulse=.7+.3*sin(uT*5.);' +
  'float band=exp(-sq((p.y-(fract(uT*.7)*2.4-1.2))*6.));' +
  'float rk=clamp(uHitT,0.,1.);float ang=acos(clamp(dot(p,uHit),-1.,1.));float rip=(1.-rk)*exp(-sq((ang-rk*3.)*5.));float spot=(1.-rk)*exp(-ang*ang*8.);' +
  'float al=(.05+fr*.9+e*(.18+fr*.7)*pulse+band*e*.6+rip*(.5+e*1.5)+spot*.6)*uA+uFlash*(.25+fr*.8);' +
  'vec3 c=mix(uCol,vec3(1.),clamp(rip+spot*.5+uFlash*.5,0.,1.)*.6);gl_FragColor=vec4(c*al,1.);}';
const SPA_RING_VS =
  'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SPA_RING_FS =
  'uniform float uR;uniform float uA;uniform float uT;varying vec2 vU;float sq(float x){return x*x;}void main(){float d=length(vU);if(d>1.)discard;float ang=atan(vU.y,vU.x);' +
  'float band=exp(-sq((d-uR)*18.));float trail=d<uR?pow(d/max(uR,.001),3.)*.55:0.;float rays=.6+.4*sin(ang*14.+uT*3.)*sin(ang*9.-uT*2.);' +
  'vec3 col=mix(vec3(1.,.78,.35),vec3(1.,.97,.85),clamp(band,0.,1.));float a=(band*1.6+trail*rays)*uA*(1.-smoothstep(.9,1.,d));gl_FragColor=vec4(col*a,1.);}';
const SPA_DOME_VS =
  'varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=mv.xyz;gl_Position=projectionMatrix*mv;}';
const SPA_DOME_FS =
  'uniform float uA;uniform float uT;varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vec3 n=normalize(vN);vec3 v=normalize(-vV);float fr=pow(1.-abs(dot(n,v)),1.8);' +
  'float rays=.7+.3*sin(atan(vP.z,vP.x)*10.+uT*4.);float a=(.08+fr*1.1)*(1.-clamp(vP.y,0.,1.)*.6)*rays*uA;' +
  'vec3 col=mix(vec3(1.,.82,.45),vec3(1.,.98,.9),fr);gl_FragColor=vec4(col*a,1.);}';
const spaAdd = (u, vs, fs, side) =>
  new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: vs,
    fragmentShader: fs,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: side || THREE.DoubleSide,
  });
/* ----- Forcefield ----- */
function spaFfInit() {
  const F = SPA.ff;
  if (F.mesh) return;
  F.mat = spaAdd(
    {
      uT: { value: 0 },
      uA: { value: 0 },
      uHitT: { value: 9 },
      uFlash: { value: 0 },
      uCol: { value: new THREE.Color(0x6fc8ff) },
      uHit: { value: new THREE.Vector3(0, 0, 1) },
    },
    SPA_FF_VS,
    SPA_FF_FS,
  );
  F.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), F.mat);
  F.mesh.renderOrder = 6;
  F.mesh.visible = false;
  scene.add(F.mesh);
}
function spaFfRipple(x, y, z) {
  const F = SPA.ff,
    d = Math.hypot(x, y, z) || 1;
  F.mat.uniforms.uHit.value.set(x / d, y / d, z / d);
  F.mat.uniforms.uHitT.value = 0;
}
function spaFfEnd(kind) {
  const F = SPA.ff;
  if (F.st !== 'up') return;
  if (kind === 'break') {
    F.st = 'break';
    F.f = 0.3;
    F.mat.uniforms.uFlash.value = 1.2;
    SPA_SND.shatter();
    shake = Math.max(shake, 0.2);
    addHitStop(0.06);
    const cx = pl.pos.x,
      cy = pl.pos.y + 0.95,
      cz = pl.pos.z;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2,
        u = i % 2 ? 0.45 : -0.2;
      spawnSparks(
        cx + Math.cos(a) * F.R,
        cy + u * F.R,
        cz + Math.sin(a) * F.R,
        5,
        i % 3 ? 0x9fe0ff : 0xffffff,
        3.2,
        false,
        [Math.cos(a), Math.sin(a)],
      );
    }
    popup('Thy ward shattereth!', cx, pl.pos.y + 2.5, cz, 'bad');
  } else {
    F.st = 'fade';
    F.f = 0.4;
    SPA_SND.fade();
  }
}
function spaFfCast() {
  const F = SPA.ff;
  if (F.st === 'up') {
    toast('Thy ward yet standeth.');
    return false;
  }
  spaFfInit();
  F.R = SPA.FF_R;
  F.dur = SPA.FF_DUR;
  F.max = F.pool = SPA.FF_POOL + SPA.FF_POOL_LV * P.lvl;
  F.t = 0;
  F.st = 'up';
  F.mesh.visible = true;
  const u = F.mat.uniforms;
  u.uT.value = 0;
  u.uHitT.value = 9;
  u.uFlash.value = 1;
  u.uA.value = 0;
  F.mesh.scale.setScalar(0.01);
  F.mesh.position.set(pl.pos.x, pl.pos.y + 0.95, pl.pos.z);
  SPA_SND.wardUp();
  spawnSparks(pl.pos.x, pl.pos.y + 1, pl.pos.z, 16, 0x9fe0ff, 3);
  popup('Warded!', pl.pos.x, pl.pos.y + 2.3, pl.pos.z, 'good');
  return true;
}
function spaFfUpdate(dt) {
  const F = SPA.ff;
  if (F.st === 'off' || !F.mesh) return;
  const u = F.mat.uniforms;
  u.uT.value += dt;
  u.uHitT.value += dt * 1.6;
  u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3);
  const cx = pl.pos.x,
    cy = pl.pos.y + 0.95,
    cz = pl.pos.z;
  F.mesh.position.set(cx, cy, cz);
  if (F.st === 'up') {
    F.t += dt;
    if (P.hp <= 0 || F.t >= F.dur) {
      spaFfEnd('fade');
      return;
    }
    const k = Math.min(1, F.t / 0.28),
      k1 = k - 1,
      s = F.R * (1 + 2.70158 * k1 * k1 * k1 + 1.70158 * k1 * k1),
      left = F.dur - F.t;
    F.mesh.scale.set(s, s * 1.08, s);
    let A = 0.75 + 0.25 * (F.pool / F.max);
    if (left < 1.2) A *= 0.55 + 0.45 * Math.abs(Math.sin(F.t * 18));
    u.uA.value = A * Math.min(1, k * 1.5);
    /* turn aside goblin daggers that enter the sphere (as parry does: they drop away) */
    for (const q of KN.list) {
      if (q.st !== 'fly') continue;
      const o = q.o.position,
        dx = o.x - cx,
        dy = o.y - cy,
        dz = o.z - cz;
      if (Math.hypot(dx, dy * 0.93, dz) > F.R * 1.05) continue;
      const hd = Math.hypot(dx, dz) || 1,
        nx = dx / hd,
        nz = dz / hd,
        vn = q.vx * nx + q.vz * nz;
      q.vx = (q.vx - 2 * vn * nx) * 0.35;
      q.vz = (q.vz - 2 * vn * nz) * 0.35;
      q.vy = 3;
      q.st = 'drop';
      spaFfRipple(dx, dy, dz);
      u.uFlash.value = Math.max(u.uFlash.value, 0.4);
      spawnSparks(o.x, o.y, o.z, 10, 0xbfeaff, 4);
      SPA_SND.deflect();
      addHitStop(0.04);
      popup('Turned aside', cx, pl.pos.y + 2.2, cz, 'good');
    }
    /* gentle shove for monsters pressing against the sphere */
    for (const m of monsters) {
      if (m.spaFfT > 0) m.spaFfT -= dt;
      if (m.dead || m.fallT != null || m.state === 'dormant') continue;
      const dx = m.x - cx,
        dz = m.z - cz,
        d = Math.hypot(dx, dz) || 0.001,
        lim = F.R + m.r * 0.6;
      if (d >= lim) continue;
      const ov = lim - d,
        kb = (2.4 + ov * 6) * (m.boss ? 0.3 : m.kind === 'orc' ? 0.65 : 1),
        ux = dx / d,
        uz = dz / d,
        cur = (m.kbx || 0) * ux + (m.kbz || 0) * uz;
      if (cur < kb) {
        m.kbx = (m.kbx || 0) + ux * (kb - cur);
        m.kbz = (m.kbz || 0) + uz * (kb - cur);
      }
      if (!(m.spaFfT > 0)) {
        m.spaFfT = 0.45;
        spaFfRipple(ux, 0.15, uz);
        spawnSparks(cx + ux * F.R, cy, cz + uz * F.R, 3, 0x9fe0ff, 1.6);
        SPA_SND.bump();
      }
    }
  } else {
    F.f -= dt;
    if (F.st === 'break') {
      const k = Math.max(0, F.f / 0.3),
        s = F.R * (1 + 0.5 * (1 - k));
      F.mesh.scale.set(s, s * 1.08, s);
      u.uA.value = k;
      u.uFlash.value = k * 1.2;
    } else {
      const k = Math.max(0, F.f / 0.4),
        s = F.R * (1 + 0.15 * (1 - k));
      F.mesh.scale.set(s, s * 1.08, s);
      u.uA.value = k * 0.8;
    }
    if (F.f <= 0) {
      F.st = 'off';
      F.mesh.visible = false;
    }
  }
}
function spaFfFilter(dmg, src) {
  const F = SPA.ff;
  if (F.st !== 'up' || !(dmg > 0)) return dmg;
  if (P.hp <= 0 || pl.invT > 0 || pl.parryT > 0 || modal === 'endc')
    return dmg; /* let the core ignore or parry it as usual */
  const a = Math.min(F.pool, dmg);
  F.pool -= a;
  const cy = pl.pos.y + 0.95;
  let hx, hy, hz;
  if (src) {
    hx = src.x - pl.pos.x;
    hy = 0.15;
    hz = src.z - pl.pos.z;
  } else {
    hx = camera.position.x - pl.pos.x;
    hy = camera.position.y - cy;
    hz = camera.position.z - pl.pos.z;
  }
  spaFfRipple(hx, hy, hz);
  F.mat.uniforms.uFlash.value = 0.6;
  const hd = Math.hypot(hx, hy, hz) || 1;
  spawnSparks(pl.pos.x + (hx / hd) * F.R, cy + (hy / hd) * F.R, pl.pos.z + (hz / hd) * F.R, 8, 0xbfeaff, 3);
  SPA_SND.ward();
  addHitStop(0.04);
  popup('Warded!', pl.pos.x, pl.pos.y + 2.2, pl.pos.z, 'good');
  if (F.pool <= 0) spaFfEnd('break');
  return dmg - a;
}
function spaFfClear() {
  const F = SPA.ff;
  F.st = 'off';
  F.pool = 0;
  if (F.mesh) F.mesh.visible = false;
}
/* ----- Light Burst ----- */
function spaLbInit() {
  const L = SPA.lb;
  if (L.ring) return;
  L.ring = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    spaAdd({ uR: { value: 0 }, uA: { value: 0 }, uT: { value: 0 } }, SPA_RING_VS, SPA_RING_FS),
  );
  L.ring.rotation.x = -PI / 2;
  L.ring.renderOrder = 6;
  L.dome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 12, 0, PI * 2, 0, PI / 2),
    spaAdd({ uA: { value: 0 }, uT: { value: 0 } }, SPA_DOME_VS, SPA_DOME_FS),
  );
  L.dome.renderOrder = 6;
  L.glare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: fxTex(),
      color: 0xfff2cc,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  L.glare.renderOrder = 7;
  [L.ring, L.dome, L.glare].forEach((o) => {
    o.visible = false;
    o.frustumCulled = false;
    scene.add(o);
  });
}
function spaBlind(m, ox, oz) {
  if (m.dead || m.fallT != null) return;
  hurtMonster(m, (5 + P.lvl * 1.5) * (0.9 + Math.random() * 0.2), false, true);
  if (m.dead) return;
  const dx = m.x - ox,
    dz = m.z - oz,
    dd = Math.hypot(dx, dz) || 1,
    kb = SPA.LB_KB * (1 - 0.45 * Math.min(1, dd / SPA.LB_R)) * (m.boss ? 0.28 : m.kind === 'orc' ? 0.6 : 1);
  m.kbx = (dx / dd) * kb;
  m.kbz = (dz / dd) * kb;
  m.stunT = Math.max(m.stunT, m.boss ? SPA.LB_STUN_BOSS : SPA.LB_STUN);
  m.windT = 0;
  m.charging = 0;
  m.lungeT = 0;
  m.hexRush = 0;
  m.flinchT = 0.3;
  const fy = floorAt(m.x, m.z);
  popup('Blinded!', m.x, fy + 1.5 * m.sc + 0.75, m.z, 'good');
  spawnSparks(m.x, fy + 1.1 * m.sc, m.z, 6, 0xfff0b0, 2.5);
}
function spaLbCast() {
  spaLbInit();
  const L = SPA.lb,
    ox = pl.pos.x,
    oz = pl.pos.z,
    oy = pl.pos.y;
  L.ox = ox;
  L.oy = oy;
  L.oz = oz;
  L.t = 0;
  L.st = 'on';
  L.ring.position.set(ox, floorAt(ox, oz) + 0.08, oz);
  L.ring.scale.setScalar(SPA.LB_R);
  L.dome.position.set(ox, oy, oz);
  L.glare.position.set(ox, oy + 1.1, oz);
  [L.ring, L.dome, L.glare].forEach((o) => (o.visible = true));
  SPA_LT.position.set(ox, oy + 1.4, oz);
  SPA_LT.intensity = 7;
  L.tg = [];
  for (const m of monsters) {
    if (m.dead || m.fallT != null || (m.boss && m.state === 'dormant')) continue;
    const d = Math.hypot(m.x - ox, m.z - oz);
    if (d <= SPA.LB_R + m.r && los(ox, oz, m.x, m.z)) L.tg.push({ m, d: Math.max(0, d - m.r) });
  }
  if (HEX.c && HEX.c.state !== 'fade') hexEnd(HEX.c.state === 'trap' ? 'free' : 'fizzle');
  SPA_SND.burst();
  if (typeof ddLightBurst === 'function') ddLightBurst(ox, oz, SPA.LB_R);
  shake = Math.max(shake, 0.25);
  spawnSparks(ox, oy + 1, oz, 30, 0xfff0b0, 7);
  spawnSparks(ox, oy + 1, oz, 14, 0xffffff, 4.5);
  return true;
}
function spaLbUpdate(dt) {
  const L = SPA.lb;
  if (L.st === 'off') return;
  L.t += dt;
  const t = L.t;
  const k = Math.min(1, t / 0.45),
    r = SPA.LB_R * (1 - Math.pow(1 - k, 3)),
    ru = L.ring.material.uniforms,
    du = L.dome.material.uniforms;
  ru.uR.value = r / SPA.LB_R;
  ru.uT.value = t;
  ru.uA.value = t < 0.45 ? 1 - k * 0.3 : Math.max(0, 0.7 * (1 - (t - 0.45) / 0.4));
  const kd = Math.min(1, t / 0.5),
    ds = 0.6 + 3.4 * (1 - Math.pow(1 - kd, 3));
  L.dome.scale.set(ds, ds * 0.8, ds);
  du.uT.value = t;
  du.uA.value = Math.pow(Math.max(0, 1 - t / 0.7), 1.5);
  const kg = Math.min(1, t / 0.12),
    gs = 0.5 + 5 * (1 - Math.pow(1 - kg, 2));
  L.glare.scale.set(gs, gs, 1);
  L.glare.material.opacity = Math.max(0, 1 - t / 0.35);
  SPA_LT.intensity = 7 * Math.exp(-t * 6);
  for (let i = L.tg.length - 1; i >= 0; i--) {
    const q = L.tg[i];
    if (q.d <= r) {
      L.tg.splice(i, 1);
      spaBlind(q.m, L.ox, L.oz);
    }
  }
  if (t >= SPA.LB_DUR) {
    spaLbClear();
  }
}
function spaLbClear() {
  const L = SPA.lb;
  L.st = 'off';
  L.tg = [];
  SPA_LT.intensity = 0;
  if (L.ring) [L.ring, L.dome, L.glare].forEach((o) => (o.visible = false));
}
if (typeof defSpell === 'function') {
  defSpell('forcefield', {
    n: 'Forcefield',
    lv: 2,
    key: 'KeyZ',
    keyLabel: 'Z',
    mana: 30,
    cd: 14,
    color: 0x6fc8ff,
    desc: 'Raise a sphere of shimmering force that turneth aside blows and daggers alike.',
    learnMsg: 'Thou hast learned Forcefield! Press Z to raise a ward of shimmering force about thee.',
    cast: () => spaFfCast(),
    update: spaFfUpdate,
    clear: spaFfClear,
    active: () => SPA.ff.st === 'up',
    hurtFilter: spaFfFilter,
  });
  defSpell('light', {
    n: 'Light Burst',
    lv: 3,
    key: 'KeyX',
    keyLabel: 'X',
    mana: 25,
    cd: 9,
    color: 0xffe08a,
    desc: 'Loose a blinding nova of holy light that dazzleth all foes nigh and hurleth them back.',
    learnMsg: 'Thou hast learned Light Burst! Press X to loose a blinding nova that casteth back thy foes.',
    cast: () => spaLbCast(),
    update: spaLbUpdate,
    clear: spaLbClear,
  });
} else console.error('SPELLS_A: defSpell is missing; Forcefield and Light Burst not registered');
