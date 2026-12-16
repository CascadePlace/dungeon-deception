import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { loadFragments } from '../helpers/sandbox.js';

// the fixed light pool (10-three-setup.js) and the static merge / rigid skinning helpers (36-perf.js)
class FakeRenderer {
  constructor() {
    this.domElement = { id: '' };
    this.capabilities = { getMaxAnisotropy: () => 1 };
  }
  setPixelRatio() {}
  setSize() {}
  getPixelRatio() {
    return 1;
  }
}
const T3 = { ...THREE, WebGLRenderer: FakeRenderer };
const G = loadFragments(['10-three-setup.js', '36-perf.js'], {
  prelude: 'const showFatal = () => {}, innerWidth = 800, innerHeight = 600, addEventListener = () => {};',
  globals: {
    THREE: T3,
    document: { body: { prepend() {} }, getElementById: () => ({}) },
    window: {},
    PI: Math.PI,
  },
  expose: ['scene', 'LIGHT_N', 'LPOOL', 'vLight', 'lightReq', 'lightsFlush', 'pool', 'ptl', 'mergeStatic', 'rigidSkin'],
});

const pointLights = () => G.scene.children.filter((o) => o.isPointLight);

describe('light pool', () => {
  it('keeps a fixed set of real point lights in the scene', () => {
    expect(pointLights().length).toBe(G.LIGHT_N);
    const v = G.vLight(0xffffff, 1, 8, 2, 3); // virtual lights never add real ones
    expect(pointLights().length).toBe(G.LIGHT_N);
    v.intensity = 0;
  });
  it('gives the real lights to the highest priority, then the nearest, and zeroes the rest', () => {
    G.pool.forEach((l, i) => {
      l.intensity = 2;
      l.position.set(i * 3, 2, 0);
    });
    G.ptl.intensity = 2.7;
    G.ptl.position.set(50, 1, 0); // the held torch: high priority even when (here) far away
    const fx = G.lightReq(10, 0, 1, 0, 0xffeeaa, 7, 16);
    G.lightsFlush(0.016, 0, 0, 40);
    const lit = G.LPOOL.filter((s) => s.l.intensity > 0).map((s) => s.v);
    expect(lit.length).toBe(G.LIGHT_N);
    expect(lit).toContain(fx);
    expect(lit).toContain(G.ptl);
    const sconces = lit.filter((v) => G.pool.includes(v));
    // the sconce lights that got a slot are the nearest ones
    const far = Math.max(...sconces.map((v) => v.position.x));
    for (const v of G.pool) if (!sconces.includes(v)) expect(v.position.x).toBeGreaterThan(far);
    expect(pointLights().length).toBe(G.LIGHT_N);
    // a request lasts one frame: the next flush drops it
    G.lightsFlush(0.016, 0, 0, 40);
    G.lightsFlush(0.5, 0, 0, 40);
    expect(G.LPOOL.some((s) => s.v === fx && s.l.intensity > 0)).toBe(false);
  });
  it('skips lights whose reach ends beyond the fog', () => {
    G.pool.forEach((l) => (l.intensity = 0));
    G.ptl.intensity = 0;
    const v = G.vLight(0xffffff, 3, 5, 2, 9);
    v.position.set(100, 1, 0);
    G.lightsFlush(1, 0, 0, 20);
    expect(G.LPOOL.every((s) => s.l.intensity === 0)).toBe(true);
    v.intensity = 0;
  });
});

describe('mergeStatic and rigidSkin', () => {
  const box = (m, x) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m);
    o.position.x = x;
    return o;
  };
  it('merges leaf meshes per material and keeps their placement', () => {
    const a = new THREE.MeshStandardMaterial(),
      b = new THREE.MeshStandardMaterial(),
      g = new THREE.Group(),
      sub = new THREE.Group(),
      keep = box(a, 9);
    sub.position.y = 2;
    g.add(box(a, 0), box(a, 3), box(b, 5), sub, keep);
    sub.add(box(a, 0));
    const before = new THREE.Box3().setFromObject(g);
    expect(G.mergeStatic(g, [keep])).toBe(2);
    const meshes = [];
    g.traverse((o) => o.isMesh && meshes.push(o));
    expect(meshes.length).toBe(3); // a (merged), b, and the kept one
    expect(new THREE.Box3().setFromObject(g).equals(before)).toBe(true);
    expect(meshes.filter((o) => o.material === a && o !== keep)[0].geometry.attributes.position.count).toBe(72);
  });
  it('skins posable parts to their groups so they still follow them', () => {
    const m = new THREE.MeshStandardMaterial(),
      g = new THREE.Group(),
      arm = new THREE.Group();
    arm.position.set(1, 0, 0);
    g.add(box(m, 0), arm);
    arm.add(box(m, 0));
    expect(G.rigidSkin(g)).toBe(1);
    const sk = g.children.find((o) => o.isSkinnedMesh);
    expect(sk).toBeTruthy();
    expect(sk.skeleton.bones).toEqual([g, arm]);
    // a SkinnedMesh is frustum-culled by its own bounding sphere: it must cover the swinging limbs
    expect(sk.boundingSphere.radius).toBeGreaterThan(sk.geometry.boundingSphere.radius * 0.99);
    const si = sk.geometry.attributes.skinIndex.array;
    expect(si[0]).toBe(0);
    expect(si[24 * 4]).toBe(1); // the second box's vertices follow the arm
  });
});
