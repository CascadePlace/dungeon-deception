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
// Colour: the game's colours (hex values, vertex colours, fog, background) were all tuned on three r128, which used them
// as given. Turning ColorManagement off keeps that: no sRGB-to-linear conversion of THREE.Color values, so fog and the
// background stay screen colours (fog is still mixed in after the output conversion). Canvas textures are tagged
// SRGBColorSpace and are decoded to linear when sampled, as r128's sRGBEncoding did.
THREE.ColorManagement.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.domElement.id = 'gl';
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050302);
scene.fog = new THREE.Fog(0x050302, 4, 40);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 140);
/* Lights: three r165 removed the legacy light mode the game was lit with. Two things changed and both are undone here,
   so every intensity, distance and decay in the game keeps its r128 meaning:
   - legacy mode scaled punctual and hemisphere light by PI; the physical mode does not. Real lights get the game's
     intensity times LIGHT_K (= PI) where they are set: lightsFlush() for the point-light pool, and every
     hemi.intensity assignment.
   - the physical falloff 1/d^decay (with a smooth window at `distance`) replaces the legacy curve
     (1 - d/distance)^decay. The legacy curve is put back in the shared lighting chunk; the game's lights were all
     placed and tuned with it (the physical curve blows out walls next to a torch and darkens the corridor beyond). */
const LIGHT_K = Math.PI;
// r128 shading kept where later three changed it (both chunks are shared by every lit material, so this runs before
// anything compiles): a missing pattern only warns, and the look then drifts to the newer behaviour.
function chunkPatch(name, re, to) {
  const src = THREE.ShaderChunk[name];
  if (src && re.test(src)) THREE.ShaderChunk[name] = src.replace(re, to);
  else console.warn('three: shader chunk ' + name + ' changed; r128 look not restored');
}
chunkPatch(
  'lights_pars_begin',
  /float getDistanceAttenuation\([^)]*\) \{[\s\S]*?\n\}\n/,
  `float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	if ( cutoffDistance > 0.0 && decayExponent > 0.0 ) return pow( saturate( - lightDistance / cutoffDistance + 1.0 ), decayExponent );
	return 1.0;
}
`,
);
// Bump maps, two changes:
// - newer three normalises the screen-space position derivatives, which makes bumps the same strength at every
//   distance. Every bumpScale in the game was tuned on r128, where the relief is strong close up and fades with
//   distance, so the unnormalised derivatives come back.
// - most walls and floors use their colour texture as the bump map too. r128 decoded sRGB only in colour slots, so
//   bump heights were the raw (sRGB-encoded) texel values. Now an SRGBColorSpace texture is decoded by the GPU in
//   every slot, so materials whose bump map is sRGB re-encode the sampled height (BUMP_SRGB, one program variant).
chunkPatch(
  'bumpmap_pars_fragment',
  /vec3 vSigmaX = normalize\( dFdx\( surf_pos\.xyz \) \);\s*vec3 vSigmaY = normalize\( dFdy\( surf_pos\.xyz \) \);/,
  'vec3 vSigmaX = dFdx( surf_pos.xyz ); vec3 vSigmaY = dFdy( surf_pos.xyz );',
);
chunkPatch(
  'bumpmap_pars_fragment',
  /(vec2 dHdxy_fwd\(\) \{[\s\S]*?)texture2D\( bumpMap, (\w+) \)\.x([\s\S]*?)texture2D\( bumpMap, ([\w +]+?) \)\.x([\s\S]*?)texture2D\( bumpMap, ([\w +]+?) \)\.x/,
  `float bumpTexel( const in vec2 uv ) {
		vec4 t = texture2D( bumpMap, uv );
		#ifdef BUMP_SRGB
			t = sRGBTransferOETF( t );
		#endif
		return t.x;
	}
	$1bumpTexel( $2 )$3bumpTexel( $4 )$5bumpTexel( $6 )`,
);
// Energy conservation added to MeshStandardMaterial after r128 (diffuse light minus what the specular lobe reflects,
// and a multi-scatter boost of the specular lobe) darkens every wall and floor, most at grazing angles. The game's
// lights and materials were tuned without it, so it is taken back out.
chunkPatch(
  'lights_physical_pars_fragment',
  /(reflectedLight\.directDiffuse \+= irradiance \* diffuseBRDF) \* \( 1\.0 - F \);/,
  '$1;',
);
chunkPatch(
  'lights_physical_pars_fragment',
  /(vec3 diffuse = irradiance \* BRDF_Lambert\( material\.diffuseContribution \)) \* \( 1\.0 - singleScattering - multiScattering \);/,
  '$1;',
);
chunkPatch(
  'lights_fragment_begin',
  /material\.multiScatteringCompensation = [^;]*;/,
  'material.multiScatteringCompensation = vec3( 1.0 );',
);
{
  const SP = THREE.MeshStandardMaterial.prototype,
    srgbBump = (m) => !!(m.bumpMap && m.bumpMap.colorSpace === THREE.SRGBColorSpace);
  SP.customProgramCacheKey = function () {
    return srgbBump(this) ? 'bumpSRGB' : '';
  };
  SP.onBeforeCompile = function (sh) {
    if (srgbBump(this)) sh.fragmentShader = '#define BUMP_SRGB\n' + sh.fragmentShader;
  };
}
// Newer three draws a transparent double-sided material in two passes (back faces, then front faces), which doubles
// the draw calls of every glow, flame card and fading part. r128 drew them in one pass and the game was tuned on that.
Object.defineProperty(THREE.Material.prototype, 'forceSinglePass', {
  get: () => true,
  set() {},
  configurable: true,
});
const hemi = new THREE.HemisphereLight(0x9a8468, 0x1a120c, 0.3 * LIGHT_K);
scene.add(hemi);
/* ---- fixed light pool ----
   The shader of every lit material is compiled for a fixed number of point lights, so adding or removing a light
   forces every material to recompile (a hitch). LIGHT_N real PointLights are created here once and never change.
   Every feature that wants light (sconces, the torch, the portal, hex circles, traps, theme glows, spells, enemy
   effects) owns a *virtual* light made by vLight(): an object with the PointLight fields it used before
   (position, color, intensity, distance, decay, visible, userData) and a priority. lightsFlush() runs once a
   frame: it ranks the lit virtual lights by priority and distance to the player and copies the best LIGHT_N
   onto the real lights. Real lights with nothing assigned stay in the scene at intensity 0. Short-lived lights
   can be asked for per frame with lightReq(). */
const LIGHT_N = 8;
const LPOOL = [];
for (let i = 0; i < LIGHT_N; i++) {
  const l = new THREE.PointLight(0xffffff, 0, 10, 2);
  scene.add(l);
  LPOOL.push({ l, v: null, k: 0 });
}
const VLIGHTS = [];
// prio: 1 sconces .. 10 spell flashes; a light owned by a priority-p feature outranks any light of priority p-1
// that is less than 20 world units nearer
function vLight(color, intensity, distance, decay, prio) {
  const v = {
    isVLight: true,
    position: new THREE.Vector3(),
    color: new THREE.Color(color),
    intensity: intensity || 0,
    distance: distance || 0,
    decay: decay == null ? 1 : decay,
    prio: prio || 1,
    visible: true,
    userData: {},
    sc: 0,
  };
  VLIGHTS.push(v);
  return v;
}
// per-frame light requests for short-lived effects (a few reusable virtual lights, reset every flush)
const LREQ = { a: [], n: 0 };
function lightReq(prio, x, y, z, color, intensity, distance, decay) {
  let v = LREQ.a[LREQ.n];
  if (!v) v = LREQ.a[LREQ.n] = vLight(0xffffff, 0, 8, 2, 1);
  LREQ.n++;
  v.prio = prio;
  v.position.set(x, y, z);
  v.color.setHex(color);
  v.intensity = intensity;
  v.distance = distance || 8;
  v.decay = decay == null ? 2 : decay;
  return v;
}
const _lpWant = [];
function lightsFlush(dt, px, pz, far) {
  _lpWant.length = 0;
  for (const v of VLIGHTS) {
    if (!(v.intensity > 0.001) || v.visible === false) continue;
    const dx = v.position.x - px,
      dz = v.position.z - pz,
      gap = Math.max(0, Math.sqrt(dx * dx + dz * dz) - (v.distance || 40));
    if (gap > far + 6) continue; // all it could light is past the fog (6: the camera sits behind the player)
    v.sc = v.prio * 20 - gap;
    _lpWant.push(v);
  }
  _lpWant.sort((a, b) => b.sc - a.sc);
  if (_lpWant.length > LIGHT_N) _lpWant.length = LIGHT_N;
  // slots keep their light while it stays wanted; a light that drops out fades over ~0.1s unless a newcomer needs the slot
  for (const s of LPOOL) if (s.v) s.k = _lpWant.includes(s.v) ? Math.min(1, s.k + dt * 10) : Math.max(0, s.k - dt * 10);
  for (const v of _lpWant) {
    let best = null,
      has = false;
    for (const s of LPOOL) if (s.v === v) has = true;
    if (has) continue;
    for (const s of LPOOL) {
      if (!s.v) {
        best = s;
        break;
      }
      if (!_lpWant.includes(s.v) && (!best || s.k < best.k)) best = s;
    }
    if (!best) break;
    best.v = v;
    best.k = 1;
  }
  for (const s of LPOOL) {
    const v = s.v,
      l = s.l;
    if (!v || (s.k <= 0 && !_lpWant.includes(v))) {
      s.v = null;
      l.intensity = 0;
      continue;
    }
    l.position.copy(v.position);
    l.color.copy(v.color);
    l.distance = v.distance;
    l.decay = v.decay;
    l.intensity = v.intensity * s.k * LIGHT_K; // legacy units to physical (see LIGHT_K)
  }
  for (let i = 0; i < LREQ.n; i++) LREQ.a[i].intensity = 0;
  LREQ.n = 0;
}
// the 8 sconce lights (assigned to the nearest lit sconces in updateLights), the held torch, portal and fill light
const pool = [];
for (let i = 0; i < 8; i++) pool.push(vLight(0xff8a3a, 0, 16, 1.6, 2));
const ptl = vLight(0xffa050, 0, 20, 1.4, 9);
const portalL = vLight(0x7ac8ff, 0, 18, 1.5, 5);
const fillL = vLight(0xffd9b0, 0, 6, 2, 8);
const tmpV = new THREE.Vector3();
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});
