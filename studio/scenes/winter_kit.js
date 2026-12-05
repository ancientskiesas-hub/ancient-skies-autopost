import * as E from '../engine.js';
import { Sky } from 'three/addons/objects/Sky.js';
const { THREE, clamp, lerp } = E;
// Winter kit (Shortest Day + Christmas Supermoon): loads Blender GLBs, turns linked duplicates into InstancedMeshes,
// gives snow a sparkly PBR look, settles snow on the upward faces of wood/branches/needles, sunset sky, ground probe.

const NOISE = `
  float wk_h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float wk_n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(wk_h3(i),wk_h3(i+vec3(1,0,0)),f.x), mix(wk_h3(i+vec3(0,1,0)),wk_h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(wk_h3(i+vec3(0,0,1)),wk_h3(i+vec3(1,0,1)),f.x), mix(wk_h3(i+vec3(0,1,1)),wk_h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
`;

// world position varying, works for instanced meshes too
function addWorldPos(sh) {
  sh.vertexShader = 'varying vec3 wkP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
    { vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      wkP = (modelMatrix * wp).xyz; }`);
  sh.fragmentShader = 'varying vec3 wkP;\n' + NOISE + sh.fragmentShader;
}

export const snowU = { sheen: { value: 0.0 }, sparkle: { value: 1.0 }, sunV: { value: new THREE.Vector3(0, 1, 0) }, glint: { value: new THREE.Color(1, 0.9, 0.75) } };

// Snow surface: soft grain bump + wind ripples + view-dependent glitter
export function snowify(m, { bump = 1.0, sparkle = 1.0, tint = 0xf4f7ff, rough = 0.62 } = {}) {
  m.color = new THREE.Color(tint); m.roughness = rough; m.metalness = 0; m.map = null; m.vertexColors = false;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, snowU); addWorldPos(sh);
    sh.fragmentShader = 'uniform float sparkle, sheen; uniform vec3 sunV; uniform vec3 glint;\n' + sh.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 q = wkP; float hh = wk_n3(q*2.2)*0.5 + wk_n3(q*6.1)*0.3 + wk_n3(q*17.0)*0.2 + wk_n3(vec3(q.x*0.9, q.y*0.9, q.z*3.4))*0.6;
        vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh);
        vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2);
        normal = normalize(abs(det) * normal - grad * ${(0.018 * bump).toFixed(4)}); }`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      { float d = length(vViewPosition); vec3 c = floor(wkP * 26.0); float h = wk_h3(c);
        vec3 V = normalize(cameraPosition - wkP); float flick = wk_h3(c + floor(dot(V, vec3(37.0, 51.0, 23.0))));
        float s = step(0.9965, h) * step(0.55, flick) * smoothstep(60.0, 4.0, d);
        vec3 fp = fract(wkP * 26.0) - 0.5; s *= smoothstep(0.32, 0.0, length(fp));
        gl_FragColor.rgb += glint * s * sparkle * ${sparkle.toFixed(2)} * 2.2;
        vec3 wN = inverseTransformDirection(normal, viewMatrix); vec3 Ls = normalize(sunV);
        float fwd = pow(max(dot(reflect(-Ls, wN), V), 0.0), 10.0) * (0.35 + 0.65 * wk_n3(wkP * 0.7));
        float lit = smoothstep(-0.05, 0.12, dot(wN, Ls) + 0.08);
        gl_FragColor.rgb += glint * fwd * sheen * lit; }`);
  };
  m.customProgramCacheKey = () => 'snow' + bump + sparkle;
  m.needsUpdate = true;
  return m;
}

// Snow resting on the upward faces of an object (logs, rails, branches, needles, roofs)
export function snowCap(m, { amt = 1.0, thr = 0.45, bark = false } = {}) {
  m.vertexColors = false;
  m.onBeforeCompile = (sh) => {
    addWorldPos(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 wN = inverseTransformDirection(normal, viewMatrix);
        float g = wk_n3(wkP*${bark ? '9.0' : '3.0'})*0.6 + wk_n3(wkP*23.0)*0.4;
        ${bark ? 'diffuseColor.rgb *= 0.7 + 0.6*wk_n3(vec3(wkP.x*30.0, wkP.y*4.0, wkP.z*30.0));' : 'diffuseColor.rgb *= 0.82 + 0.36*g;'}
        float k = smoothstep(${thr.toFixed(2)}, ${(thr + 0.25).toFixed(2)}, wN.y + (g - 0.5) * 0.35) * ${amt.toFixed(2)};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.93, 1.0), k);
        roughnessFactor = mix(roughnessFactor, 0.6, k); metalnessFactor = mix(metalnessFactor, 0.0, k); }`);
  };
  m.customProgramCacheKey = () => 'cap' + amt + thr + bark;
  m.needsUpdate = true;
  return m;
}

// Linked duplicates from Blender share geometry: draw them as InstancedMeshes
export function instancify(root) {
  root.updateMatrixWorld(true);
  const groups = new Map(); const remove = [];
  root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { const k = o.geometry.uuid + '|' + o.material.uuid; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); } });
  for (const list of groups.values()) {
    if (list.length < 3) continue;
    const im = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length);
    im.name = list[0].name; im.castShadow = list[0].castShadow; im.receiveShadow = list[0].receiveShadow;
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    list.forEach((o, i) => { im.setMatrixAt(i, inv.clone().multiply(o.matrixWorld)); remove.push(o); });
    im.computeBoundingSphere(); im.frustumCulled = false;
    root.add(im);
  }
  for (const o of remove) o.parent.remove(o);
  return root;
}

// Load a land GLB, apply materials by name; returns {root, ground, heightAt}
export async function loadLand(path, { shadows = true, snowAmt = 1.0, sparkle = 1.0, matHook = null } = {}) {
  const root = await E.gltf(path);
  let ground = null; const mats = {};
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material; mats[m.name] = m;
    if (o.name.startsWith('snow_ground') || o.name.startsWith('sand_ground')) ground = o;
    o.castShadow = shadows; o.receiveShadow = true;
  });
  for (const [n, m] of Object.entries(mats)) {
    if (matHook && matHook(n, m)) continue;
    if (/^snow/.test(n)) snowify(m, { sparkle, bump: n === 'snow_ground' ? 1.0 : 0.6 });
    else if (/bark|pine_trunk/.test(n)) snowCap(m, { amt: 0.55 * snowAmt, thr: 0.55, bark: true });
    else if (/needles/.test(n)) snowCap(m, { amt: 0.85 * snowAmt, thr: 0.25 });
    else if (/wood|rail|post|plank|stone|roof|hedge|bush/.test(n)) snowCap(m, { amt: snowAmt, thr: 0.62 });
    if (/glow|xmas|bulb|lamp_light|window/.test(n)) { m.emissiveIntensity = m.emissiveIntensity ?? 1; m.toneMapped = true; }
    if (n === 'ice') { m.transparent = true; m.opacity = 0.75; m.roughness = 0.05; }
  }
  if (ground) ground.castShadow = false;
  instancify(root);
  root.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const heightAt = (x, z) => { if (!ground) return 0; ray.set(new THREE.Vector3(x, 500, z), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObject(ground, false)[0]; return h ? h.point.y : 0; };
  return { root, ground, heightAt, mats };
}

// Physical (Preetham) sky for a low sun; returns {sky, setSun(elevDeg, azDeg)}
export function sunsetSky({ turbidity = 6, rayleigh = 2.4, mie = 0.006, mieG = 0.86 } = {}) {
  const sky = new Sky(); sky.scale.setScalar(4500); sky.material.fog = false;
  const u = sky.material.uniforms; u.turbidity.value = turbidity; u.rayleigh.value = rayleigh; u.mieCoefficient.value = mie; u.mieDirectionalG.value = mieG;
  const dir = new THREE.Vector3();
  const setSun = (elev, az) => { const ph = THREE.MathUtils.degToRad(90 - elev), th = THREE.MathUtils.degToRad(az); dir.setFromSphericalCoords(1, ph, th); u.sunPosition.value.copy(dir); return dir; };
  return { sky, setSun, dir, u };
}

export function softTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

// Chimney smoke: drifting soft sprites
export function smoke(pos, { n = 26, color = 0x8a8f99, wind = new THREE.Vector3(1.2, 0, 0.3), size = 1.4, op = 0.22 } = {}) {
  const g = new THREE.Group(); const t = softTex('rgba(255,255,255,0.9)'); const r = E.rng(5); const ps = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, depthWrite: false, opacity: 0 })); s.userData = { ph: i / n, j: r() }; g.add(s); ps.push(s); }
  g.userData.update = (t) => { for (const s of ps) { const life = (s.userData.ph + t * 0.06) % 1; s.position.copy(pos).addScaledVector(wind, life * 9).add(new THREE.Vector3(Math.sin(life * 6 + s.userData.j * 6) * 0.4, life * 7, 0)); const k = size * (0.4 + life * 2.6); s.scale.set(k, k, 1); s.material.opacity = op * Math.sin(Math.min(1, life * 1.3) * Math.PI) * (1 - life * 0.5); } };
  return g;
}

// Painterly-but-physical sunset/twilight dome: altitude gradient, warm horizon toward the sun, sun glow + halo, thin lit cloud streaks
export function duskSky({ sunDir = new THREE.Vector3(0, 0.03, -1), zen = [0.07, 0.13, 0.32], hor = [0.95, 0.52, 0.26], away = [0.42, 0.36, 0.52], glow = 1.0, clouds = 0.8, stars = 0.0, cloudCol = [1.0, 0.55, 0.32] } = {}) {
  const uni = { sunDir: { value: sunDir.clone().normalize() }, zen: { value: new THREE.Vector3(...zen) }, hor: { value: new THREE.Vector3(...hor) }, away: { value: new THREE.Vector3(...away) }, glow: { value: glow }, clouds: { value: clouds }, stars: { value: stars }, cloudCol: { value: new THREE.Vector3(...cloudCol) } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform vec3 sunDir, zen, hor, away, cloudCol; uniform float glow, clouds, stars; varying vec3 vW;
      ${NOISE}
      float fb(vec3 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*wk_n3(p); p*=2.03; a*=.5; } return s; }
      void main(){
        vec3 d = normalize(vW - cameraPosition); float alt = max(d.y, 0.0);
        vec3 s = normalize(sunDir); vec2 dh = normalize(d.xz + 1e-5), sh = normalize(s.xz + 1e-5);
        float toward = max(dot(dh, sh), 0.0);
        vec3 h = mix(away, hor, pow(toward, 2.2));
        vec3 col = mix(h, zen, 1.0 - exp(-alt * 6.5));
        col = mix(col, h * 1.15, exp(-alt * 28.0) * 0.6);
        float ca = max(dot(d, s), 0.0);
        col += vec3(1.0, 0.5, 0.2) * pow(ca, 16.0) * 0.3 * glow + vec3(1.0, 0.68, 0.4) * pow(ca, 300.0) * 0.8 * glow + vec3(1.0, 0.9, 0.7) * pow(ca, 1500.0) * 1.5 * glow + vec3(1.0, 0.95, 0.85) * smoothstep(0.99996, 0.99998, ca) * 12.0 * glow;
        // thin stratus streaks lit from below near the sun
        if (clouds > 0.0 && d.y > 0.005) {
          vec2 uv = d.xz / (d.y + 0.06);
          float n = fb(vec3(uv.x * 0.35, uv.y * 1.6, 1.7)) ; float c = smoothstep(0.52, 0.78, n) * smoothstep(0.0, 0.05, d.y) * (1.0 - smoothstep(0.18, 0.45, d.y));
          vec3 cc = mix(away * 0.75, cloudCol * 1.25, pow(toward, 3.0)) + vec3(1.0, 0.7, 0.4) * pow(ca, 12.0) * 0.9;
          col = mix(col, cc, c * clouds * 0.85);
        }
        if (stars > 0.0) { vec3 p = d * 300.0; vec3 cell = floor(p); float hh = wk_h3(cell); if (hh > 0.996) { float b = (hh - 0.996) / 0.004; vec3 sp = cell + vec3(wk_h3(cell+1.3), wk_h3(cell+2.7), wk_h3(cell+5.1)); float a = length(normalize(sp) * 300.0 - p); col += vec3(0.9, 0.95, 1.0) * exp(-a * a * 6.0) * b * stars * smoothstep(0.05, 0.4, alt); } }
        gl_FragColor = vec4(col, 1.0);
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(4000, 64, 32), m); mesh.frustumCulled = false; mesh.renderOrder = -20; mesh.userData.uni = uni;
  return mesh;
}
