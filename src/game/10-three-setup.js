/* ---------- three setup ---------- */
const renderer = (() => {
  try {
    return new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    console.error(e);
    return null;
  }
})();
if (!renderer) {
  showFatal(
    'WebGL is not available',
    'Your browser could not start 3D graphics (WebGL). Turn on hardware acceleration in your browser settings, update your graphics drivers, or try another browser, then reload the page.',
  );
  return;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.domElement.id = 'gl';
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050302);
scene.fog = new THREE.Fog(0x050302, 4, 40);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 140);
const hemi = new THREE.HemisphereLight(0x9a8468, 0x1a120c, 0.3);
scene.add(hemi);
const pool = [];
for (let i = 0; i < 8; i++) {
  const l = new THREE.PointLight(0xff8a3a, 0, 16, 1.6);
  scene.add(l);
  pool.push(l);
}
const ptl = new THREE.PointLight(0xffa050, 0, 20, 1.4);
scene.add(ptl);
const portalL = new THREE.PointLight(0x7ac8ff, 0, 18, 1.5);
scene.add(portalL);
const fillL = new THREE.PointLight(0xffd9b0, 0, 6, 2);
scene.add(fillL);
const tmpV = new THREE.Vector3();
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});
