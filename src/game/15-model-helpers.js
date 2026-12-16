/* ---------- model helpers ---------- */
function M(c, o) {
  return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, flatShading: true }, o || {}));
}
const MC = {};
function mc(c, o) {
  const k = c + '|' + (o ? JSON.stringify(o) : '');
  return MC[k] || (MC[k] = M(c, o));
}
const bx = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (a, b, h, m, s) => new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, s || 8), m);
const sph = (r, m, w, h) => new THREE.Mesh(new THREE.SphereGeometry(r, w || 10, h || 8), m);
const cone = (r, h, m, s) => new THREE.Mesh(new THREE.ConeGeometry(r, h, s || 6), m);
function put(o, x, y, z, rx, ry, rz) {
  o.position.set(x, y, z);
  if (rx) o.rotation.x = rx;
  if (ry) o.rotation.y = ry;
  if (rz) o.rotation.z = rz;
  return o;
}
const boxGeo = new THREE.BoxGeometry(TILE, WH, TILE);
boxGeo.userData.keep = 1;
const ringGeo = new THREE.RingGeometry(0.86, 1, 48);
ringGeo.userData.keep = 1;
const ripGeo = new THREE.RingGeometry(0.8, 1, 24);
ripGeo.userData.keep = 1;
const dropGeo = new THREE.SphereGeometry(0.028, 6, 4);
dropGeo.userData.keep = 1;
const dropMat = new THREE.MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.85 });

/* particle fire: each flame is a cloud of rising, cooling, flickering embers (one draw call), plus optional smoke */
const FIRECFG = { sz: 0.15, sv: 0.07, a: 0.7, glow: 1.1 },
  FIREU = { uScale: { value: 500 } },
  FIRE_VS =
    'attribute float aSize;attribute vec4 aCol;varying vec4 vC;uniform float uScale;void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(aSize*uScale/max(.05,-mv.z),1.,256.);gl_Position=projectionMatrix*mv;}';
const fireMatP = new THREE.ShaderMaterial({
  uniforms: FIREU,
  vertexShader: FIRE_VS,
  fragmentShader:
    'varying vec4 vC;void main(){vec2 p=gl_PointCoord-.5;p.y*=.8;float d=length(p)*2.;float a=1.-smoothstep(0.,1.,d);a*=a*vC.a;gl_FragColor=vec4(vC.rgb*a,a*.55);}',
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  transparent: true,
  depthWrite: false,
});
const smokeMatP = new THREE.ShaderMaterial({
  uniforms: FIREU,
  vertexShader: FIRE_VS,
  fragmentShader:
    'varying vec4 vC;void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;float a=1.-smoothstep(.15,1.,d);gl_FragColor=vec4(vC.rgb,a*vC.a);}',
  transparent: true,
  depthWrite: false,
});
const fireTmpQ = new THREE.Quaternion(),
  fireTmpV = new THREE.Vector3(),
  fireTmpS = new THREE.Vector3(),
  fireUp = new THREE.Vector3(),
  fireLag = new THREE.Vector3();
function fireEmitter(n, s, smoke) {
  const geo = new THREE.BufferGeometry(),
    pos = new Float32Array(n * 3),
    sz = new Float32Array(n),
    col = new Float32Array(n * 4);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  const pts = new THREE.Points(geo, smoke ? smokeMatP : fireMatP);
  pts.frustumCulled = false;
  pts.renderOrder = smoke ? 2 : 3;
  const E = {
    pts,
    geo,
    pos,
    sz,
    col,
    n,
    s,
    smoke,
    life: new Float32Array(n),
    L: new Float32Array(n),
    v: new Float32Array(n),
    seed: new Float32Array(n),
  };
  for (let i = 0; i < n; i++) {
    fireSpawn(E, i);
    E.life[i] = Math.random();
  }
  return E;
}
function fireSpawn(E, i) {
  const a = Math.random() * PI * 2,
    s = E.s,
    j = i * 3;
  E.seed[i] = Math.random() * 100;
  E.life[i] = 0;
  if (E.smoke) {
    const r = Math.random() * 0.03 * s;
    E.pos[j] = Math.cos(a) * r;
    E.pos[j + 1] = 0.3 * s + Math.random() * 0.08 * s;
    E.pos[j + 2] = Math.sin(a) * r;
    E.L[i] = 1.1 + Math.random() * 0.9;
    E.v[i] = 0.3 + Math.random() * 0.25;
  } else {
    const r = E.spread ? (0.75 + 0.35 * Math.random()) * E.spread : Math.sqrt(Math.random()) * 0.06 * s;
    E.pos[j] = Math.cos(a) * r;
    E.pos[j + 1] = Math.random() * 0.03 * s;
    E.pos[j + 2] = Math.sin(a) * r;
    E.L[i] = 0.26 + Math.random() * 0.34;
    E.v[i] = 0.7 + Math.random() * 0.7;
  }
}
function fireStep(E, dt, t, up, lag, ws) {
  const s = E.s,
    P = E.pos;
  for (let i = 0; i < E.n; i++) {
    const j = i * 3;
    E.life[i] += dt / E.L[i];
    if (E.life[i] >= 1) fireSpawn(E, i);
    const l = E.life[i],
      sd = E.seed[i];
    const sp = E.v[i] * s * (E.smoke ? 1 : 1 + 0.8 * l) * dt,
      tw = (Math.sin(t * 9 + sd) * 0.6 + Math.sin(t * 23 + sd * 1.3) * 0.3) * s * dt * (E.smoke ? 0.5 : 0.35),
      tz = (Math.cos(t * 8 + sd * 1.7) * 0.6 + Math.sin(t * 19 + sd) * 0.3) * s * dt * (E.smoke ? 0.5 : 0.35);
    let x = P[j] + up.x * sp + tw - lag.x,
      y = P[j + 1] + up.y * sp - lag.y,
      z = P[j + 2] + up.z * sp + tz - lag.z;
    if (!E.smoke) {
      const d = x * up.x + y * up.y + z * up.z,
        k = Math.exp(-dt * (2.2 + 2.5 * l) * (E.spread ? 0.3 : 1));
      x = up.x * d + (x - up.x * d) * k;
      y = up.y * d + (y - up.y * d) * k;
      z = up.z * d + (z - up.z * d) * k;
    }
    P[j] = x;
    P[j + 1] = y;
    P[j + 2] = z;
    const c = i * 4;
    if (E.smoke) {
      E.sz[i] = s * (0.1 + 0.42 * l) * ws;
      E.col[c] = 0.12;
      E.col[c + 1] = 0.11;
      E.col[c + 2] = 0.1;
      E.col[c + 3] = Math.sin(PI * l) * 0.2;
    } else {
      let r, g, b, k;
      if (l < 0.18) {
        k = l / 0.18;
        r = 1;
        g = 0.9 - 0.15 * k;
        b = 0.6 - 0.35 * k;
      } else if (l < 0.55) {
        k = (l - 0.18) / 0.37;
        r = 1;
        g = 0.75 - 0.37 * k;
        b = 0.25 - 0.17 * k;
      } else {
        k = (l - 0.55) / 0.45;
        r = 1 - 0.5 * k;
        g = 0.38 - 0.31 * k;
        b = 0.08 - 0.06 * k;
      }
      const fl = 0.8 + 0.2 * Math.sin(t * 31 + sd);
      E.sz[i] = s * (FIRECFG.sz + FIRECFG.sv * ((sd * 7.3) % 1)) * (1 - 0.5 * l) * (l < 0.1 ? 0.55 + 4.5 * l : 1) * ws;
      E.col[c] = r * fl;
      E.col[c + 1] = g * fl;
      E.col[c + 2] = b * fl;
      E.col[c + 3] = (l < 0.07 ? l / 0.07 : 1) * Math.min(1, Math.pow(1 - l, 1.15) * FIRECFG.a * (E.hot || 1));
    }
  }
  E.geo.attributes.position.needsUpdate = E.geo.attributes.aSize.needsUpdate = E.geo.attributes.aCol.needsUpdate = true;
}
function makeFlame(s, o) {
  s = s || 1;
  o = o || {};
  const g = new THREE.Group(),
    h = new THREE.Sprite(glowMat);
  h.scale.set(1.5 * s, 1.5 * s, 1);
  h.position.y = 0.22 * s;
  g.add(h);
  const fire = fireEmitter(o.n || 20, s, false);
  fire.spread = o.spread || 0;
  fire.hot = o.hot || 1;
  g.add(fire.pts);
  let smoke = null;
  if (o.smoke) {
    smoke = fireEmitter(o.smoke, s, true);
    g.add(smoke.pts);
  }
  g.userData.s = s;
  g.userData.glow = h;
  g.userData.fire = fire;
  g.userData.smoke = smoke;
  g.userData.lp = new THREE.Vector3();
  g.userData.lt = null;
  return g;
}
function flick(g, t, ph) {
  const u = g.userData,
    s = u.s,
    k = 0.86 + 0.16 * Math.sin(t * 17 + ph) * Math.sin(t * 5.3 + ph * 1.7);
  u.glow.scale.set(FIRECFG.glow * s * k, FIRECFG.glow * s * k, 1);
  const dt = u.lt == null ? 0.016 : Math.min(0.05, Math.max(0, t - u.lt));
  u.lt = t;
  if (dt <= 0) return;
  FIREU.uScale.value = renderer.domElement.height / (2 * Math.tan((camera.fov * PI) / 360));
  g.updateWorldMatrix(true, false);
  g.matrixWorld.decompose(fireTmpV, fireTmpQ, fireTmpS);
  const ws = fireTmpS.y || 1;
  fireLag.copy(fireTmpV).sub(u.lp);
  u.lp.copy(fireTmpV);
  if (fireLag.lengthSq() > 1) fireLag.set(0, 0, 0);
  fireTmpQ.invert();
  fireLag.applyQuaternion(fireTmpQ).divideScalar(ws);
  fireUp.set(0, 1, 0).applyQuaternion(fireTmpQ);
  fireStep(u.fire, dt, t + ph, fireUp, fireLag, ws);
  if (u.smoke) {
    u.smoke.pts.visible = !(typeof lowFx === 'function' && lowFx()); // quality Low: no torch smoke
    if (u.smoke.pts.visible) fireStep(u.smoke, dt, t + ph, fireUp, fireLag, ws);
  }
}
