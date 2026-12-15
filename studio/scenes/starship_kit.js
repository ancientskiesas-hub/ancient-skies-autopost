// Starship Flight 16 kit: Starbase (tower, chopsticks, launch mount, tank farm), Starship stack, coastal ground,
// Gulf ocean, dusk/dawn skies with a matching PMREM environment, Raptor plumes, smoke and splash.
import * as E from '../engine.js';
const { THREE, clamp, lerp, smooth } = E;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const GLSL_NOISE = `
  float sk_h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float sk_h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float sk_n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(sk_h3(i),sk_h3(i+vec3(1,0,0)),f.x), mix(sk_h3(i+vec3(0,1,0)),sk_h3(i+vec3(1,1,0)),f.x), f.y),
               mix(mix(sk_h3(i+vec3(0,0,1)),sk_h3(i+vec3(1,0,1)),f.x), mix(sk_h3(i+vec3(0,1,1)),sk_h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
  float sk_n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(sk_h2(i),sk_h2(i+vec2(1,0)),f.x), mix(sk_h2(i+vec2(0,1)),sk_h2(i+vec2(1,1)),f.x), f.y); }
  float sk_fbm(vec3 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*sk_n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
`;

// ---------- sky ----------
// Physically-flavoured dusk/dawn/day sky: zenith-horizon gradient, warm side toward the sun, Mie glow, thin clouds.
const SKY_FN = `
  uniform vec3 sunDir, zen, hor, away, cloudCol; uniform float glow, clouds, sunK;
  vec3 skyCol(vec3 d){
    float alt = max(d.y, 0.0);
    vec3 s = normalize(sunDir); vec2 dh = normalize(d.xz + 1e-5), sh = normalize(s.xz + 1e-5);
    float toward = max(dot(dh, sh), 0.0);
    vec3 h = mix(away, hor, pow(toward, 2.0));
    vec3 col = mix(h, zen, 1.0 - exp(-alt * 5.0));
    col = mix(col, h * 1.12, exp(-alt * 30.0) * 0.55);
    float ca = max(dot(d, s), 0.0);
    col += vec3(1.0, 0.55, 0.25) * pow(ca, 10.0) * 0.28 * glow + vec3(1.0, 0.72, 0.45) * pow(ca, 120.0) * 0.6 * glow + vec3(1.0, 0.92, 0.75) * pow(ca, 1200.0) * 1.8 * glow;
    col += vec3(1.0, 0.97, 0.9) * smoothstep(0.99985, 0.99992, ca) * 18.0 * sunK;
    if (clouds > 0.0 && d.y > 0.004) {
      vec2 uv = d.xz / (d.y + 0.08);
      float n = sk_fbm(vec3(uv.x * 0.45, uv.y * 1.3, 1.7)) * 0.75 + sk_fbm(vec3(uv * 2.4, 4.0)) * 0.25;
      float c = smoothstep(0.5, 0.74, n) * smoothstep(0.004, 0.05, d.y) * (1.0 - smoothstep(0.25, 0.6, d.y));
      vec3 cc = mix(away * 0.8, cloudCol * 1.3, pow(toward, 2.5)) + vec3(1.0, 0.68, 0.4) * pow(ca, 8.0) * 0.9 * glow;
      col = mix(col, cc, c * clouds * 0.85);
    }
    return col;
  }`;
export function skyDome(o = {}) {
  const uni = {
    sunDir: { value: (o.sunDir || V(0.3, 0.12, -1)).clone().normalize() },
    zen: { value: V(...(o.zen || [0.1, 0.2, 0.42])) }, hor: { value: V(...(o.hor || [1.0, 0.62, 0.34])) },
    away: { value: V(...(o.away || [0.5, 0.56, 0.7])) }, cloudCol: { value: V(...(o.cloudCol || [1.0, 0.6, 0.35])) },
    glow: { value: o.glow ?? 1.0 }, clouds: { value: o.clouds ?? 0.7 }, sunK: { value: o.sunK ?? 1.0 },
  };
  const m = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `${GLSL_NOISE} ${SKY_FN} varying vec3 vW; void main(){ vec3 d = normalize(vW - cameraPosition); gl_FragColor = vec4(skyCol(d), 1.0); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(9000, 64, 32), m); mesh.frustumCulled = false; mesh.renderOrder = -20; mesh.userData.uni = uni;
  return mesh;
}
// PMREM environment rendered from the same sky (plus the ground bounce), so steel reflects the real sky colours.
export function skyEnv(o = {}) {
  const s = new THREE.Scene();
  const sky = skyDome({ ...o, sunK: 0.25 }); sky.geometry = new THREE.SphereGeometry(50, 64, 32); s.add(sky);
  const g = new THREE.Mesh(new THREE.CircleGeometry(48, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(...(o.groundCol || [0.26, 0.21, 0.16])) }));
  g.rotation.x = -Math.PI / 2; g.position.y = -2; s.add(g);
  const pm = new THREE.PMREMGenerator(E.renderer); const env = pm.fromScene(s, 0.015, 0.1, 200).texture; pm.dispose();
  return env;
}

// ---------- ocean ----------
export function ocean(skyO, { size = 30000, col = [0.02, 0.07, 0.1], y = -0.6, chop = 1.0 } = {}) {
  const sky = skyDome(skyO); const su = sky.material.uniforms;
  const uni = { ...su, time: { value: 0 }, waterCol: { value: V(...col) }, chop: { value: chop }, fogC: { value: V(...(skyO.hor || [1.0, 0.62, 0.34])) } };
  const m = new THREE.ShaderMaterial({ uniforms: uni,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${GLSL_NOISE} ${SKY_FN} uniform float time, chop; uniform vec3 waterCol, fogC; varying vec3 vW;
      float hgt(vec2 p){
        float h = 0.0;
        h += sin(dot(p, vec2(0.021, 0.013)) + time*0.9)*0.55;
        h += sin(dot(p, vec2(-0.017, 0.031)) + time*1.1)*0.4;
        h += sin(dot(p, vec2(0.05, -0.037)) + time*1.6)*0.18;
        h += (sk_n2(p*0.08 + time*0.05) - 0.5)*0.6 + (sk_n2(p*0.31 - time*0.12) - 0.5)*0.22 + (sk_n2(p*1.1 + time*0.3) - 0.5)*0.07;
        return h*chop;
      }
      void main(){
        vec2 p = vW.xz; float dist = length(cameraPosition - vW);
        float e = 0.25 + dist*0.004;
        float k = exp(-dist/2500.0);
        float hx = (hgt(p+vec2(e,0.0)) - hgt(p-vec2(e,0.0)))/(2.0*e), hz = (hgt(p+vec2(0.0,e)) - hgt(p-vec2(0.0,e)))/(2.0*e);
        vec3 N = normalize(vec3(-hx*k*1.4, 1.0, -hz*k*1.4));
        vec3 Vd = normalize(cameraPosition - vW);
        vec3 R = reflect(-Vd, N); R.y = abs(R.y);
        float F = 0.02 + 0.98*pow(1.0 - max(dot(N, Vd), 0.0), 5.0);
        vec3 s = normalize(sunDir);
        vec3 body = waterCol * (0.35 + 0.65*max(s.y,0.0)) + vec3(0.02,0.06,0.07)*max(dot(N,s),0.0);
        vec3 c = mix(body, skyCol(R), F);
        c += vec3(1.0,0.82,0.6) * pow(max(dot(R, s), 0.0), 900.0) * 6.0 * sunK;
        c += vec3(1.0,0.7,0.45) * pow(max(dot(R, s), 0.0), 60.0) * 0.25 * glow;
        float fogk = 1.0 - exp(-dist/9000.0);
        c = mix(c, fogC*0.95, fogk*0.75);
        gl_FragColor = vec4(c, 1.0);
      }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1), m); mesh.rotation.x = -Math.PI / 2; mesh.position.y = y;
  mesh.userData.uni = uni;
  return mesh;
}

// ---------- canvas textures ----------
function valueNoise(seed) {
  const r = E.rng(seed); const P = Array.from({ length: 4096 }, () => r());
  const h = (x, y) => P[((x * 73856093) ^ (y * 19349663)) & 4095];
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); };
}
function canvasTex(n, draw, { srgb = true, repeat = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); draw(x, n);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
  return t;
}
function noiseImage(x, n, seed, fn) {
  const nz = valueNoise(seed); const im = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let s = 0, a = 0.5, f = 4 / n * 8; for (let o = 0; o < 5; o++) { s += a * nz(i * f, j * f); a *= 0.5; f *= 2.05; }
    const [r, g, b] = fn(s, i, j); const k = (j * n + i) * 4; im.data[k] = r; im.data[k + 1] = g; im.data[k + 2] = b; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
}
export function sandTex() {
  return canvasTex(1024, (x, n) => noiseImage(x, n, 7, (s, i, j) => { const k = 0.82 + s * 0.4; const scrub = s > 0.58 ? (s - 0.58) * 2.2 : 0;
    return [lerp(186, 108, scrub) * k, lerp(160, 104, scrub) * k, lerp(122, 70, scrub) * k]; }), { repeat: 24 });
}
export function concreteTex() {
  return canvasTex(1024, (x, n) => {
    noiseImage(x, n, 11, (s) => { const k = 0.86 + s * 0.22; return [158 * k, 156 * k, 150 * k]; });
    x.strokeStyle = 'rgba(60,58,55,0.55)'; x.lineWidth = 2; const step = n / 8;
    for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * step, 0); x.lineTo(i * step, n); x.stroke(); x.beginPath(); x.moveTo(0, i * step); x.lineTo(n, i * step); x.stroke(); }
    const r = E.rng(4); for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(r() * n, r() * n, 0, r() * n, r() * n, 30 + r() * 90); g.addColorStop(0, 'rgba(40,36,32,0.25)'); g.addColorStop(1, 'rgba(40,36,32,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); }
  }, { repeat: 6 });
}
export function scorchTex() {
  return canvasTex(512, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(20,18,16,0.85)'); g.addColorStop(0.45, 'rgba(35,30,26,0.55)'); g.addColorStop(1, 'rgba(40,35,30,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
}

// ---------- materials for the Blender props ----------
// Stainless steel: brushed vertical grain, per-ring panel tint, faint weld heat-tint; tiles: hex pattern with grout + per-tile tone.
export function dressStarship(root, { radius = 4.5 } = {}) {
  root.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
    const m = o.material; const n = m.name || '';
    if (/ss_steel|ss_seam/.test(n)) {
      m.envMapIntensity = 1.0; m.roughness = /seam/.test(n) ? 0.34 : 0.16; m.metalness = 1.0; m.color.setRGB(/seam/.test(n) ? 0.42 : 0.56, /seam/.test(n) ? 0.42 : 0.56, /seam/.test(n) ? 0.43 : 0.58);
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOP;\n${GLSL_NOISE}`)
          .replace('#include <color_fragment>', `#include <color_fragment>
            float ang = atan(vOP.z, vOP.x); float ring = floor(vOP.y/1.83);
            float grain = sk_n2(vec2(ang*${(radius * 90).toFixed(1)}, vOP.y*0.6)) ;
            float panel = sk_h2(vec2(ring, 3.7));
            float tint = 0.9 + 0.12*panel + 0.1*(grain-0.5) + 0.14*(sk_fbm(vec3(vOP*0.25))-0.5);
            diffuseColor.rgb *= tint;
            float seam = smoothstep(0.06, 0.0, abs(fract(vOP.y/1.83)-0.5)-0.44);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.02,0.9,0.78), seam*0.5);`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
            roughnessFactor = clamp(roughnessFactor + 0.1*(grain-0.5) + 0.16*(panel-0.5), 0.06, 0.9);`);
      };
      m.customProgramCacheKey = () => 'ss_steel_' + n;
    } else if (/ss_tiles/.test(n)) {
      m.roughness = 0.72; m.envMapIntensity = 0.55;
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOP;\n${GLSL_NOISE}
          vec4 hexC(vec2 p){ vec2 r = vec2(1.0, 1.732); vec2 h = r*0.5; vec2 a = mod(p, r)-h; vec2 b = mod(p-h, r)-h; vec2 g = dot(a,a)<dot(b,b) ? a : b; return vec4(g, p-g); }`)
          .replace('#include <color_fragment>', `#include <color_fragment>
            float ang = atan(vOP.z, vOP.x);
            vec2 q = vec2(ang*${radius.toFixed(2)}, vOP.y) / 0.36;
            vec4 hc = hexC(q); vec2 g = abs(hc.xy); float edge = max(dot(g, vec2(0.5, 0.866)), g.x);
            float grout = smoothstep(0.43, 0.5, edge);
            float tone = sk_h2(floor(hc.zw*7.0)+0.5);
            diffuseColor.rgb = vec3(0.03,0.03,0.034) * (0.85 + 0.35*tone) * (0.85+0.3*sk_fbm(vec3(vOP*0.4)));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16,0.155,0.15), grout*0.85);
            float tileWhite = step(0.985, sk_h2(floor(hc.zw*7.0)+3.1));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32,0.31,0.3), tileWhite*0.6);`)
          .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
            roughnessFactor = mix(0.55 + 0.2*tone, 0.9, grout);`);
      };
      m.customProgramCacheKey = () => 'ss_tiles';
    } else if (/ss_bell_inner/.test(n)) { m.envMapIntensity = 0.6; }
    else if (/ss_bell|ss_engine|ss_gridfin/.test(n)) { m.envMapIntensity = 1.1; }
    else if (/tw_beam|tw_brace/.test(n)) { m.envMapIntensity = 0.55; m.roughness = 0.66; m.color.setRGB(0.2, 0.2, 0.21); }
    else if (/tw_pipe/.test(n)) { m.envMapIntensity = 1.0; }
    else if (/tw_concrete/.test(n)) { m.color.setRGB(0.36, 0.35, 0.33); m.roughness = 0.92; }
  });
  return root;
}
const glbCache = {};
export async function glb(name) { if (!glbCache[name]) glbCache[name] = await E.gltf(`assets/starship_${name}.glb`); return glbCache[name].clone(true); }

// ---------- Starbase layout ----------
// Tower at the origin; its front (arm side) faces -Z. The launch mount / vehicle axis is at (0, *, PAD_Z).
export const PAD_Z = -24, MOUNT_TOP = 19.3, BOOSTER_H = 72.8, SHIP_H = 52.1;
const A = 7.6, HZ = -(A + 0.6);  // arm hinge x = ±A, z = HZ
export function armAngles(closed) { // closed 0..1 -> yaw for left/right arm (radians)
  const open = 0.62, shut = -Math.atan2(1.7, Math.abs(PAD_Z - HZ));
  const th = lerp(open, shut, closed);
  return [Math.PI / 2 + th, Math.PI / 2 - th];
}
export async function starbase(scene, { site = true } = {}) {
  const tower = dressStarship(await glb('tower')); scene.add(tower);
  const car = new THREE.Group(); car.add(dressStarship(await glb('carriage'))); scene.add(car);
  const armL = new THREE.Group(), armR = new THREE.Group();
  armL.add(dressStarship(await glb('arm'))); armR.add(dressStarship(await glb('arm')));
  armL.position.set(-A, 0, HZ); armR.position.set(A, 0, HZ); car.add(armL, armR);
  const mount = dressStarship(await glb('mount')); mount.position.set(0, 0, PAD_Z); scene.add(mount);
  if (site) { const s = dressStarship(await glb('site')); s.position.set(-240, 0, 60); scene.add(s); }
  const setArms = (y, closed) => { car.position.y = y; const [l, r] = armAngles(closed); armL.rotation.y = l; armR.rotation.y = r; };
  setArms(110, 0);
  return { tower, car, armL, armR, mount, setArms };
}
export async function vehicle(which) { // 'booster' | 'ship' ; rotated so the catch pins face ±X (the arms)
  const g = new THREE.Group(); const m = dressStarship(await glb(which)); m.rotation.y = which === 'ship' ? -Math.PI / 2 : Math.PI / 2; g.add(m); return g; // ship: heat-shield tiles face -Z (away from the tower)
}
export async function stack() {
  const g = new THREE.Group(); const b = await vehicle('booster'); const s = await vehicle('ship'); s.position.y = BOOSTER_H; g.add(b, s); g.userData = { b, s }; return g;
}

// ground: sand plain with scrub tone, concrete pad apron, scorch under the mount; ocean beyond x > SHORE
export const SHORE = 200;
export function ground(scene) {
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ map: sandTex(), roughness: 0.96, metalness: 0 }));
  sand.rotation.x = -Math.PI / 2; sand.position.set(0, -0.05, SHORE - 3000); sand.receiveShadow = true; scene.add(sand);
  // wet beach strip
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(6000, 40), new THREE.MeshStandardMaterial({ color: 0x6d6150, roughness: 0.35, metalness: 0.0 }));
  beach.rotation.x = -Math.PI / 2; beach.position.set(0, -0.3, SHORE + 10); scene.add(beach);
  const conc = new THREE.Mesh(new THREE.PlaneGeometry(150, 140), new THREE.MeshStandardMaterial({ map: concreteTex(), roughness: 0.88 }));
  conc.rotation.x = -Math.PI / 2; conc.position.set(0, 0.01, PAD_Z + 10); conc.receiveShadow = true; scene.add(conc);
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ map: scorchTex(), transparent: true, depthWrite: false }));
  sc.rotation.x = -Math.PI / 2; sc.position.set(0, 0.7, PAD_Z); scene.add(sc);
  // road
  return sand;
}

export function sunLight(scene, dir, { k = 3.2, color = 0xffd2a0, span = 120, center = V(0, 60, PAD_Z) } = {}) {
  const l = new THREE.DirectionalLight(color, k); l.position.copy(center).addScaledVector(dir.clone().normalize(), 400); l.target.position.copy(center);
  scene.add(l, l.target); l.castShadow = true; l.shadow.mapSize.set(4096, 4096);
  const c = l.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 10; c.far = 1200; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.6;
  return l;
}

// ---------- fx ----------
export function softTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', mid = null) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); if (mid) g.addColorStop(0.35, mid); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
function puffTex(seed = 3) {
  const n = 256; const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); const r = E.rng(seed);
  for (let i = 0; i < 60; i++) { const px = n / 2 + (r() - 0.5) * n * 0.5, py = n / 2 + (r() - 0.5) * n * 0.5, rr = n * (0.08 + r() * 0.18);
    const g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); }
  const t = new THREE.CanvasTexture(c); return t;
}
// Raptor plume: additive cone with a bright core, shock-diamond banding and flicker. Points down local -Y from the origin.
export function plume({ r0 = 0.55, r1 = 1.6, len = 14, core = [1.0, 0.85, 0.55], edge = [1.0, 0.45, 0.12], k = 1.0 } = {}) {
  const geo = new THREE.CylinderGeometry(r0, r1, len, 24, 24, true); geo.translate(0, -len / 2, 0);
  const uni = { t: { value: 0 }, k: { value: k }, core: { value: V(...core) }, edge: { value: V(...edge) }, len: { value: len } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vy; void main(){ vy = -position.y; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `${GLSL_NOISE} uniform float t, k, len; uniform vec3 core, edge; varying vec3 vN; varying vec3 vV; varying float vy;
      void main(){ float u = clamp(vy/len, 0.0, 1.0); float f = abs(dot(normalize(vN), normalize(vV)));
        float body = pow(f, 1.6); float fade = (1.0-u)*(1.0-u);
        float diamonds = 0.75 + 0.25*sin(u*38.0 - t*30.0)*(1.0-u);
        float fl = 0.85 + 0.3*sk_n2(vec2(u*6.0 - t*14.0, t*3.0));
        vec3 c = mix(edge, core, pow(f, 3.0)*(1.0-u*0.7)) * body * fade * diamonds * fl * k * 1.6;
        gl_FragColor = vec4(c, 1.0); }` });
  const mesh = new THREE.Mesh(geo, m); mesh.userData.uni = uni; mesh.renderOrder = 5; return mesh;
}
export function glowSprite(size, inner = 'rgba(255,240,210,1)', mid = 'rgba(255,170,80,0.45)') {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(inner, 'rgba(255,120,40,0)', mid), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1); return s;
}
// billowing smoke/steam cloud: sprites that expand outward from a centre over a ring, lit warm from the plume side
export function smokeCloud({ n = 160, center = V(0, 0, 0), R = 30, rise = 25, size = 28, seed = 5, color = 0xe8e2da, warm = 0xffa060, op = 0.6 } = {}) {
  const g = new THREE.Group(); const t = puffTex(seed); const r = E.rng(seed); const ps = [];
  for (let i = 0; i < n; i++) {
    const mat = new THREE.SpriteMaterial({ map: t, color: new THREE.Color(color).lerp(new THREE.Color(warm), r() * 0.35), transparent: true, depthWrite: false, opacity: 0 });
    const s = new THREE.Sprite(mat); const a = r() * Math.PI * 2; s.userData = { a, d: 0.35 + r() * 0.65, h: r(), d0: r() * 0.25, rot: r() * 6, sz: 0.6 + r() * 0.8 };
    mat.rotation = s.userData.rot; g.add(s); ps.push(s);
  }
  g.userData.update = (k) => { // k: 0..1 growth
    for (const s of ps) { const u = s.userData; const kk = clamp((k - u.d0) / (1 - u.d0));
      const rad = R * u.d * Math.pow(kk, 0.6); const y = rise * u.h * Math.pow(kk, 0.8) + 3;
      s.position.set(center.x + Math.cos(u.a) * rad, center.y + y, center.z + Math.sin(u.a) * rad);
      const sz = size * u.sz * (0.3 + kk * 1.2); s.scale.set(sz, sz, 1); s.material.opacity = op * Math.min(1, kk * 4) * (1 - 0.3 * kk); }
  };
  g.userData.update(0); return g;
}
// water spray burst + foam ring for the splash
export function splash({ center = V(0, 0, 0), n = 7000, seed = 9 } = {}) {
  const g = new THREE.Group(); const r = E.rng(seed);
  const pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, s = 6 + r() * 26, up = 18 + r() * 55; vel.push([Math.cos(a) * s, up * (0.5 + r()), Math.sin(a) * s]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pm = new THREE.PointsMaterial({ map: softTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), size: 2.4, color: 0xe6eaf0, transparent: true, depthWrite: false, opacity: 0.3, sizeAttenuation: true });
  const pts = new THREE.Points(geo, pm); g.add(pts);
  const mist = smokeCloud({ n: 140, center, R: 46, rise: 70, size: 52, seed: seed + 1, color: 0xb8bfca, warm: 0xd8b8a8, op: 0.32 }); g.add(mist);
  const ringT = canvasTex(256, (x, nn) => { const gg = x.createRadialGradient(nn / 2, nn / 2, nn * 0.3, nn / 2, nn / 2, nn / 2); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.75, 'rgba(255,255,255,0.8)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.fillRect(0, 0, nn, nn); });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, depthWrite: false, opacity: 0.8 }));
  ring.rotation.x = -Math.PI / 2; ring.position.copy(center).add(V(0, 0.2, 0)); g.add(ring);
  g.userData.update = (lt) => {
    const on = lt > 0; g.visible = on; if (!on) return;
    for (let i = 0; i < n; i++) { const v = vel[i]; pos[i * 3] = center.x + v[0] * lt; pos[i * 3 + 1] = Math.max(center.y, center.y + v[1] * lt - 16 * lt * lt); pos[i * 3 + 2] = center.z + v[2] * lt; }
    geo.attributes.position.needsUpdate = true; pm.opacity = 0.3 * clamp(1.6 - lt * 0.45);
    mist.userData.update(clamp(lt / 3.5)); const rs = 20 + lt * 45; ring.scale.set(rs, rs, 1); ring.material.opacity = 0.8 * clamp(1.4 - lt * 0.3);
  };
  return g;
}
