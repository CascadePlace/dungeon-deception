/* ---------- player data ---------- */
let wallLod = null;
const WALL_LOD_R = 16;
// near walls use the detailed per-level wall geometry, far ones a plain box (same material): keeps small far-off triangles from costing fill-rate
function wallLodTick(dt) {
  const L = wallLod;
  if (!L || !world) return;
  L.t -= dt;
  if (L.t > 0) return;
  L.t = 0.2;
  const px = pl.pos.x,
    pz = pl.pos.z,
    r2 = WALL_LOD_R * WALL_LOD_R,
    N = L.near,
    F = L.far,
    nc = N.instanceColor.array,
    fc = F.instanceColor.array;
  let a = 0,
    b = 0;
  for (let i = 0; i < L.pos.length; i++) {
    const [x, z] = L.pos[i],
      dx = x - px,
      dz = z - pz;
    _lodM.makeTranslation(x, WH / 2, z);
    if (dx * dx + dz * dz < r2) {
      N.setMatrixAt(a, _lodM);
      nc[a * 3] = L.cols[i * 3];
      nc[a * 3 + 1] = L.cols[i * 3 + 1];
      nc[a * 3 + 2] = L.cols[i * 3 + 2];
      a++;
    } else {
      F.setMatrixAt(b, _lodM);
      fc[b * 3] = L.cols[i * 3];
      fc[b * 3 + 1] = L.cols[i * 3 + 1];
      fc[b * 3 + 2] = L.cols[i * 3 + 2];
      b++;
    }
  }
  N.count = a;
  F.count = b;
  N.instanceMatrix.needsUpdate = F.instanceMatrix.needsUpdate = true;
  N.instanceColor.needsUpdate = F.instanceColor.needsUpdate = true;
}
const _lodM = new THREE.Matrix4();
// adaptive resolution: on slow GPUs render fewer pixels (down to 65%) to hold ~50+ fps, and climb back when there is headroom
// PERF starts from the ratio the renderer was created with; steps are fractions of that maximum
const PERF = { n: 0, t: 0, ratio: renderer.getPixelRatio(), max: renderer.getPixelRatio(), cool: 3 };
// one step of the controller. dt is the RAW frame time (not the 0.05-capped simulation dt), so it still acts below
// 20fps; a single frame over 250ms (tab switch, GC, level build) is skipped. Returns the new pixel ratio or 0.
function perfStep(P_, dt, live) {
  if (!live || !(dt > 0)) {
    P_.n = 0;
    P_.t = 0;
    return 0;
  }
  if (dt > 0.25) return 0;
  P_.n++;
  P_.t += dt;
  if (P_.cool > 0) {
    P_.cool -= dt;
    if (P_.cool > 0) {
      P_.n = 0;
      P_.t = 0;
    }
    return 0;
  }
  if (P_.t < 1.5) return 0;
  const fps = P_.n / P_.t,
    M = P_.max,
    lo = 0.65 * M,
    eps = 1e-6;
  P_.n = 0;
  P_.t = 0;
  let r = P_.ratio;
  if (fps < 47 && r > lo + eps) r = Math.max(lo, r - (fps < 35 ? 0.15 : 0.08) * M);
  else if (fps > 57 && r < M - eps) r = Math.min(M, r + 0.05 * M);
  if (r === P_.ratio) return 0;
  P_.ratio = r;
  P_.cool = 1;
  return r;
}
function perfTick(dt, live) {
  const r = perfStep(PERF, dt, live);
  if (r) renderer.setPixelRatio(r);
}
let P = null,
  levelStartP = null,
  runSeed = 1,
  li = 0,
  def = LV[0],
  map = null,
  world = null,
  curTex = [],
  curGeo = [],
  wallMat = null;
function newPlayer() {
  return {
    lvl: 1,
    xp: 0,
    hp: 100,
    coins: 0,
    potions: { minor: 2, greater: 0 },
    torches: 1,
    weapons: ['wood_spear', 'flame_torch'],
    gear: [],
    equip: { weapon: 'wood_spear', head: null, body: null, feet: null },
    learned: ['thrust'],
    techs: [],
    stances: ['balanced', 'guarded'],
    attack: 'thrust',
    stance: 'balanced',
    kills: 0,
    spells: [],
    sharp: {}, // weapon id -> times sharpened at the pedlar (max 3)
    talx: 0, // extra talent points from bonus objectives
    reforgeTok: 0, // free reforges at the pedlar from bonus objectives
    diff: typeof getSetting === 'function' ? getSetting('difficulty') : 'normal', // per-run difficulty (settings)
    diffLog: [], // mid-run difficulty changes: { li, from, to }
    run: typeof newRun === 'function' ? newRun() : null, // run mode, Ironman, curses, perks (04-seeds.js)
  };
}
const SLOTS = ['head', 'body', 'feet'];
const armor = () => SLOTS.reduce((s, k) => s + (P.equip[k] ? GEAR[P.equip[k]].ar : 0), 0) + affixArmor();
const gearSpd = () => 1 + SLOTS.reduce((s, k) => s + ((P.equip[k] && GEAR[P.equip[k]].spd) || 0), 0);
const maxHp = () =>
  100 +
  (P.lvl - 1) * 15 +
  talent('hardy') * 10 +
  SLOTS.reduce((s, k) => s + ((P.equip[k] && GEAR[P.equip[k]].hp) || 0), 0);
const xpNeed = (l) => Math.floor(70 * Math.pow(l, 1.45));
const potName = (id) => (id === 'greater' ? 'Greater Health Potion' : 'Minor Health Potion');
const pl = {
  pos: new THREE.Vector3(),
  yaw: 0,
  vy: 0,
  onGround: true,
  jumpQ: false,
  anim: '',
  animT: 0,
  animDur: 1,
  hitQ: [],
  cd: {},
  tcd: {},
  dashT: 0,
  kbT: 0,
  kb: [0, 0],
  boostT: 0,
  parryT: 0,
  ironT: 0,
  mendT: 0,
  invT: 0,
  torchLit: false,
  fuel: 0,
  walkPh: 0,
  walkAmp: 0,
  stepT: 0,
  moving: 0,
};
const elf = makeElf();
scene.add(elf.g);
const elfPot = (() => {
  const g = new THREE.Group(),
    glass = new THREE.MeshStandardMaterial({
      color: 0xd0201a,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    });
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 10), glass);
  bl.scale.set(1, 1.08, 1);
  const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.075, 10), glass);
  nk.position.y = 0.075;
  const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.019, 0.03, 8), mc(0x8a6a3a));
  ck.position.y = 0.125;
  g.add(bl, nk, ck);
  g.userData.glass = glass;
  g.visible = false;
  (elf.elbowL || elf.armL).add(g);
  g.position.set(0, -0.3, 0.05);
  return g;
})();
const DRINK = { ax: -1.35, az: -1.15, el: -1.75, et: -0.25, hx: -0.45, px: 0.4, pt: 0.4, pz: 1.4 };
try {
  mon_geo('goblin');
  mon_geo('orc');
} catch (e) {
  console.error(e);
}
function applyLook() {
  const b = P.equip.body,
    f = P.equip.feet,
    h = P.equip.head;
  elf.tunic.color.setHex(b ? GEAR[b].c : 0x1c1b1f);
  elf.boot.color.setHex(f ? GEAR[f].c : 0x3a2616);
  elf.hood.visible = h === 'elven_hood';
  elf.helm.visible = h === 'iron_helm' || h === 'warden_helm';
  elf.cap.visible = h === 'leather_cap';
  while (elf.wpn.children.length) elf.wpn.remove(elf.wpn.children[0]);
  {
    const wg = makeWeapon(P.equip.weapon);
    elf.wpn.add(wg);
    elf.wpnFlame = wg.userData.flame || null;
  }
}
