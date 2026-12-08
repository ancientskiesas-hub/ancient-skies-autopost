// Star of Bethlehem long-form, PART B: Kepler -> triple conjunction -> Babylonian almanac -> Han "broom star" -> Humphreys ->
// "stood over" -> Origen -> Giotto & Halley 1301 -> Scrovegni -> ESA Giotto -> comet problems.
import * as E from '../engine16.js';
import { at } from './common.js';
import * as G from './geminids_kit.js';
import { lensSky } from './space_kit.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText } = E;
export const ENGINE = './engine16.js';
export const CAPS = 'star_of_bethlehem';
const W = E.W, H = E.H;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const deg = Math.PI / 180;
const YEL = '#FFD84D';
const SR = 780; // sky sprite radius (inside the night-sky dome)

// ======================================================================= generic helpers
function cam(fov = 40, near = 0.05, far = 4000) { return new THREE.PerspectiveCamera(fov, W / H, near, far); }
const win = (t, a, b, d = 0.35) => ramp(t, a, a + d) * (1 - ramp(t, b - d, b));
const fadeIn = (t, a, d = 0.35) => ramp(t, a, a + d);
const popIn = (t, a) => 0.85 + 0.15 * easeOut((t - a) / 0.25);
function tag(ctx, text, x, y, a, opt = {}) { label(ctx, text, x, y, { size: 38, alpha: a, pop: opt.popAt !== undefined ? popIn(opt.t, opt.popAt) : 1, ...opt }); }
function txt(ctx, s, x, y, { size = 34, color = '#fff', a = 1, align = 'center', weight = 800, font = 'Inter' } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = size * 0.16; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore();
}
function illus(ctx, a, text = 'ILLUSTRATION') { label(ctx, text, 40, 1030, { size: 22, align: 'left', alpha: a * 0.9, bg: 'rgba(0,0,0,0.55)', border: 'rgba(255,255,255,0.35)', pad: 12, weight: 700 }); }

const gl = {};
async function glb(path) { if (!gl[path]) gl[path] = await E.gltf(path); return gl[path].clone(true); }

let ROOM = null;
function roomEnv() { if (!ROOM) { const pm = new THREE.PMREMGenerator(E.renderer); ROOM = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); } return ROOM; }
function spaceEnv(sunDir = V(-1, -0.5, 0.6)) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x040508);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(6, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 27, 22) }));
  sun.position.copy(sunDir.clone().normalize().multiplyScalar(80)); s.add(sun);
  const card = (pos, w, h, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.copy(pos); m.lookAt(0, 0, 0); s.add(m); };
  card(V(60, 40, 40), 40, 25, new THREE.Color(0.9, 0.95, 1.1)); card(V(-50, 30, -60), 50, 18, new THREE.Color(0.35, 0.4, 0.55)); card(V(0, -70, 30), 70, 30, new THREE.Color(0.25, 0.2, 0.16));
  const pm = new THREE.PMREMGenerator(E.renderer); const env = pm.fromScene(s, 0.02).texture; pm.dispose(); return env;
}

// --- procedural surface detail for Blender props (no UV seams): colour variation + bump from world-space noise
const NOISE = `float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
  float fb(vec3 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n3(p); p*=2.03; a*=.5; } return s; }
  float pat0(vec3 p){ return fb(p); }
  float pat1(vec3 p){ float g = n3(vec3(p.x*0.12, p.y*3.0, p.z*3.0)) + fb(p*0.7)*0.6; return 0.5 + 0.5*sin(g*18.0) * 0.6 + n3(p*vec3(0.3,9.,9.))*0.3; }
  float pat2(vec3 p){ return fb(p)*0.8 + step(0.93, h3(floor(p*6.0)))*0.25; }
`;
function detail(m, { kind = 0, freq = 1, amp = 0.3, bump = 0.4 } = {}) {
  const f = freq.toFixed(4), a = (amp * 0.6).toFixed(3), b = (bump * 0.08 / freq).toFixed(6);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = NOISE + 'varying vec3 vWP;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n { float hh = pat${kind}(vWP*${f}); diffuseColor.rgb *= 1.0 + ${a}*(hh-0.5)*2.0; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float h2 = pat${kind}(vWP*${f}*2.3); vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float hx = dFdx(h2), hy = dFdy(h2);
        vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1); vec3 grad = sign(det)*(hx*r1+hy*r2); normal = normalize(abs(det)*normal - grad*${b}); }`);
  };
  m.customProgramCacheKey = () => `det${kind}_${f}_${a}_${b}`;
}
// rules: [[regex, {kind,freq,amp,bump, rough, color, env}], ...]
function enhance(root, rules = [], { shadows = true, env = 1.0 } = {}) {
  const done = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = shadows; o.receiveShadow = shadows;
    const m = o.material; if (!m || done.has(m)) return; done.add(m);
    m.envMapIntensity = env;
    for (const [re, opt] of rules) if (re.test(m.name)) { if (opt.rough !== undefined) m.roughness = opt.rough; if (opt.metal !== undefined) m.metalness = opt.metal; if (opt.color) m.color.set(opt.color); if (opt.emissiveK !== undefined) m.emissiveIntensity = opt.emissiveK; if (opt.side) m.side = opt.side; if (opt.kind !== undefined) detail(m, opt); if (opt.fn) opt.fn(m, o); break; }
  });
  return root;
}
const R_STONE = (freq = 2, amp = 0.28, bump = 0.5) => ({ kind: 0, freq, amp, bump });
const R_WOOD = (freq = 6, amp = 0.35, bump = 0.12) => ({ kind: 1, freq, amp, bump });

function softTex(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.25)', k = 0.12) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(k, inner); g.addColorStop(0.3, mid); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let STAR_T = null;
function spr(size, color = 0xffffff, op = 1) {
  if (!STAR_T) STAR_T = softTex('rgba(255,255,255,1)', 'rgba(255,255,255,0.16)', 0.06);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: STAR_T, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: op }));
  s.scale.setScalar(size); return s;
}
function glow(size, color = 0xffd9a0, op = 1) { const s = E.sunSprite(size, color); s.material.fog = false; s.material.opacity = op; return s; }

// ======================================================================= sky geometry
function skyFrame(R, ra0, dec0, roll = 0) {
  R = R.clone().normalize(); const up = V(0, 1, 0);
  const e = up.clone().cross(R).normalize(); const n = R.clone().cross(e).normalize();
  const c = Math.cos(roll), s = Math.sin(roll); const e2 = e.clone().multiplyScalar(c).addScaledVector(n, s), n2 = n.clone().multiplyScalar(c).addScaledVector(e, -s);
  const dir = (ra, dec) => { const dra = ((ra - ra0 + 540) % 360) - 180; const x = -dra * Math.cos(dec * deg) * deg, y = (dec - dec0) * deg; const th = Math.hypot(x, y); if (th < 1e-7) return R.clone();
    const t = e2.clone().multiplyScalar(-x / th).addScaledVector(n2, y / th); return R.clone().multiplyScalar(Math.cos(th)).addScaledVector(t, Math.sin(th)).normalize(); };
  return { R, e: e2, n: n2, dir };
}
const altAz = (alt, az) => V(Math.sin(az * deg) * Math.cos(alt * deg), Math.sin(alt * deg), -Math.cos(az * deg) * Math.cos(alt * deg)); // az 0 = -z (ahead), +az to the right
function ecl2eq(lam, bet) {
  const l = lam * deg, b = bet * deg, e = 23.44 * deg;
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  return [((ra / deg) + 360) % 360, dec / deg];
}
// J2000 star positions [RA deg, Dec deg, mag]
const PSC = { gam: [349.29, 3.28, 3.7], kap: [351.73, 1.26, 4.9], lam: [355.51, 1.78, 4.5], iot: [354.99, 5.63, 4.1], the: [351.99, 6.38, 4.3], ome: [359.83, 6.86, 4.0],
  del: [12.17, 7.59, 4.4], eps: [15.74, 7.89, 4.3], zet: [17.86, 7.58, 5.2], mu: [22.55, 6.14, 4.8], nu: [25.36, 5.49, 4.4], alp: [30.51, 2.76, 3.8], omi: [26.35, 9.16, 4.3],
  eta: [22.87, 15.35, 3.6], phi: [18.44, 24.58, 4.7], ups: [19.87, 27.26, 4.8], tau: [17.92, 30.09, 4.5] };
const PSC_L = [['gam', 'kap'], ['kap', 'lam'], ['lam', 'iot'], ['iot', 'the'], ['the', 'gam'], ['iot', 'ome'], ['ome', 'del'], ['del', 'eps'], ['eps', 'zet'], ['zet', 'mu'], ['mu', 'nu'], ['nu', 'alp'], ['alp', 'omi'], ['omi', 'eta'], ['eta', 'phi'], ['phi', 'ups'], ['ups', 'tau']];
const CAP = { alp: [304.51, -12.54, 3.6], bet: [305.25, -14.78, 3.1], psi: [311.52, -25.27, 4.1], ome: [312.96, -26.92, 4.1], zet: [321.67, -22.41, 3.7], del: [326.76, -16.13, 2.9],
  gam: [325.02, -16.66, 3.7], iot: [320.56, -16.83, 4.3], the: [316.49, -17.23, 4.1] };
const CAP_L = [['alp', 'bet'], ['bet', 'psi'], ['psi', 'ome'], ['ome', 'zet'], ['zet', 'del'], ['del', 'gam'], ['gam', 'iot'], ['iot', 'the'], ['the', 'bet']];
function constellation(F, stars, group, { k = 1 } = {}) {
  const pos = {};
  for (const [n, [ra, dec, mag]] of Object.entries(stars)) {
    const d = F.dir(ra, dec); pos[n] = d; const b = Math.pow(2.512, (3.0 - mag) / 2.4);
    const s = spr(7.5 * b * k, n === 'del' ? 0xfff4e0 : 0xeef3ff, clamp(0.55 + 0.3 * b)); s.position.copy(d).multiplyScalar(SR); group.add(s);
  }
  return pos;
}
// planets: bright star-like points (Jupiter brightest of the three, Saturn dimmer, Mars reddish)
function planetSpr(kind, k = 1) {
  const P = { J: [26, 0xfff6e6, 1], S: [15, 0xffe7b8, 0.85], M: [15, 0xff8a5a, 0.95], V: [34, 0xffffff, 1], N: [20, 0xf4f8ff, 1] }[kind];
  const g = new THREE.Group(); const core = spr(P[0] * k, P[1], P[2]); g.add(core);
  const halo = spr(P[0] * 3.2 * k, P[1], 0.14); g.add(halo); g.userData = { core, halo, base: P[0] * k }; return g;
}
// 2D: project a sky direction (attached at the camera)
function pj(d, c) { return E.project(c.position.clone().addScaledVector(d, SR), c); }
function drawLines(ctx, pos, lines, c, { a = 1, color = 'rgba(170,200,255,0.55)', width = 2.2 } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  for (const [p, q] of lines) { const A = pj(pos[p], c), B = pj(pos[q], c); if (!A.vis || !B.vis) continue; const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy); const g = Math.min(10, L * 0.2);
    ctx.beginPath(); ctx.moveTo(A.x + dx / L * g, A.y + dy / L * g); ctx.lineTo(B.x - dx / L * g, B.y - dy / L * g); ctx.stroke(); }
  ctx.restore();
}
function ring2d(ctx, p, r, { a = 1, color = YEL, width = 3, dash = null } = {}) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }

// comet on the sky sphere: head direction + tail tangent; dust tail (curved, warm) + ion tail (straight, blue)
function cometMesh(head, tailT, { len = 14, width = 1.4, curve = 0.18, col = [1.0, 0.93, 0.8], alpha = 1, seed = 1, side = null } = {}) {
  const N = 64; const h = head.clone().normalize(); const t = tailT.clone().sub(h.clone().multiplyScalar(tailT.dot(h))).normalize(); const sd = side || h.clone().cross(t).normalize();
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const s = i / N; const th = s * len * deg; const off = curve * s * s * len * deg;
    const d = h.clone().multiplyScalar(Math.cos(th)).addScaledVector(t, Math.sin(th)).addScaledVector(sd, off).normalize();
    const w = width * deg * SR * (0.12 + 0.88 * Math.pow(s, 0.7)) * 0.5;
    const sv = sd.clone().sub(d.clone().multiplyScalar(sd.dot(d))).normalize();
    for (const k of [-1, 1]) { const p = d.clone().multiplyScalar(SR - 2).addScaledVector(sv, k * w); pos.push(p.x, p.y, p.z); uv.push(s, k); } }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const u = { col: { value: new THREE.Vector3(...col) }, A: { value: alpha }, seed: { value: seed } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 col; uniform float A, seed; varying vec2 vU;
      float h1(float x){ return fract(sin(x*91.7+seed)*43758.5); } float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
      void main(){ float s = vU.x, v = vU.y; float across = exp(-v*v*2.6);
        float streak = 0.65 + 0.35*n1(v*7.0 + s*2.0) + 0.2*n1(v*19.0 - s*3.0);
        float along = pow(1.0 - s, 1.5) * smoothstep(0.0, 0.03, s);
        float a = A * across * along * streak * 0.9;
        gl_FragColor = vec4(col * a, a); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.userData.u = u; return mesh;
}
function comet(head, tailT, { len = 16, width = 2.2, bright = 1, dustCol = [1.0, 0.9, 0.72], ionCol = [0.55, 0.75, 1.0], headK = 1 } = {}) {
  const g = new THREE.Group();
  const sd = head.clone().cross(tailT).normalize();
  const dust = cometMesh(head, tailT, { len, width, curve: 0.16, col: dustCol, alpha: 0.85 * bright, seed: 3, side: sd }); g.add(dust);
  const dust2 = cometMesh(head, tailT, { len: len * 0.7, width: width * 0.45, curve: 0.08, col: [1, 0.97, 0.9], alpha: 0.7 * bright, seed: 7, side: sd }); g.add(dust2);
  const ion = cometMesh(head, tailT, { len: len * 1.25, width: width * 0.32, curve: -0.02, col: ionCol, alpha: 0.55 * bright, seed: 11, side: sd }); g.add(ion);
  const coma = glow(SR * 0.05 * headK, 0xd8f0ff, 0.9 * bright); coma.position.copy(head).multiplyScalar(SR - 3); g.add(coma);
  const core = spr(SR * 0.018 * headK, 0xffffff, 1); core.position.copy(head).multiplyScalar(SR - 4); g.add(core);
  g.userData = { parts: [dust, dust2, ion], coma, core, bright };
  g.userData.setA = (a) => { for (const p of g.userData.parts) p.userData.u.A.value = a * (p === ion ? 0.55 : p === dust2 ? 0.7 : 0.85) * bright; coma.material.opacity = 0.9 * a * bright; core.material.opacity = a; };
  return g;
}

// ======================================================================= landscapes
function ridgeRing(scene, R = 640, base = 18, amp = 70, seed = 5, color = 0x07090e) {
  const N = 720, rp = [], ri = [];
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; const h = base + (G.hills(seed)(Math.cos(a) * 300, Math.sin(a) * 300) * 0.0 + (Math.sin(a * 7 + seed) * 0.5 + Math.sin(a * 17 + seed * 2) * 0.3 + Math.sin(a * 41) * 0.15)) * amp * 0.35; rp.push(Math.cos(a) * R, -10, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R); }
  for (let i = 0; i < N; i++) { const a = i * 2; ri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); g.setIndex(ri);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false })); scene.add(m); return m;
}
async function nightLand({ seed = 3, pines = false, sand = false, mw = 0.8, twilight = 0, twiDir = V(-1, 0, 0), glowDir = V(0.6, 0, -0.8), glowCol = [0.2, 0.12, 0.06], fog = 0.005, fogC = 0x0b0f18, stars = 1, moon = 0.35 } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.fog = new THREE.FogExp2(fogC, fog);
  const sky = G.nightSky({ mw, glow: 1, glowDir, glowCol, twilight, twiDir, stars }); scene.add(sky);
  const hf = G.hills(seed); const ground = await G.nightGround(scene, hf);
  if (sand) { ground.material.color.set(0x5a4834); ground.material.bumpScale = 0.35; }
  if (pines) await G.forest(scene, hf, { n: 150, seed, rMin: 26, rMax: 170, skip: (x, z) => Math.abs(x) < 25 && z < 10 });
  scene.add(new THREE.HemisphereLight(0x3a4a70, 0x0a0a0a, 0.35));
  const ml = new THREE.DirectionalLight(0x9fb4ff, moon); ml.position.set(-60, 50, 40); scene.add(ml);
  const skyG = new THREE.Group(); scene.add(skyG);
  return { scene, sky, skyG, hf, ground };
}
function follow(L, c) { L.sky.position.copy(c.position); L.skyG.position.copy(c.position); }

// ======================================================================= 7 BC planet model (circular orbits, fitted to the real conjunction dates)
const ORB = { E: { P: 1, a: 1, t: 0.68 }, J: { P: 11.86, a: 5.2, t: 0.48 }, S: { P: 29.46, a: 9.54, t: 0.22 } };
function helio(k, t) { const o = ORB[k]; const L = 2 * Math.PI * (t - o.t) / o.P; return [o.a * Math.cos(L), o.a * Math.sin(L)]; }
function geoLam(k, t) { const [ex, ey] = helio('E', t), [px, py] = helio(k, t); return Math.atan2(py - ey, px - ex) / deg; }
const LAM_OFF = 18 - geoLam('J', 0.745);
const BETA = { J: -1.0, S: -2.0 };
function geoDist(k, t) { const [ex, ey] = helio('E', t), [px, py] = helio(k, t); return Math.hypot(px - ex, py - ey); }
function planetRaDec(k, t) { return ecl2eq(geoLam(k, t) + LAM_OFF, BETA[k] * (ORB[k].a - 1) / geoDist(k, t)); }
const CONJ = (() => { const out = []; let prev = null; for (let i = 0; i <= 1200; i++) { const t = i / 1000; const d = geoLam('J', t) - geoLam('S', t); if (prev !== null && (d > 0) !== (prev > 0)) out.push(t); prev = d; } return out; })();
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ======================================================================= photo shot (real image, slow push-in, credit)
function photoShot(path, credit, { title = null, sub = null, tAt = 0.5, tEnd = 99, z0 = 1.0, z1 = 1.1, fx = 0.5, fy = 0.5, fit = 0.86, extra = null, crop = null } = {}) {
  return async () => {
    let im = await E.img(path);
    if (crop) { const cc = document.createElement('canvas'); cc.width = crop[2]; cc.height = crop[3]; cc.getContext('2d').drawImage(im, -crop[0], -crop[1]); im = cc; } const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = cam();
    const bg = document.createElement('canvas'); bg.width = W / 4; bg.height = H / 4; const bx = bg.getContext('2d');
    const cs = Math.max(bg.width / im.width, bg.height / im.height); bx.filter = 'blur(10px) brightness(0.4) saturate(1.2)'; bx.drawImage(im, (bg.width - im.width * cs) / 2, (bg.height - im.height * cs) / 2, im.width * cs, im.height * cs);
    return { scene, camera: c, overlay(ctx, lt, dur, t) {
      ctx.drawImage(bg, 0, 0, W, H);
      const k = lerp(z0, z1, ease(lt / dur)); const s0 = Math.min(W * 0.94 / im.width, H * fit / im.height); const s = s0 * k;
      const w = im.width * s, h = im.height * s; const cx = W / 2 - (fx - 0.5) * (w - im.width * s0), cy = H * 0.47 - (fy - 0.5) * (h - im.height * s0);
      ctx.save(); const bw = im.width * s0, bh = im.height * s0; E.roundRect(ctx, W / 2 - bw / 2, H * 0.47 - bh / 2, bw, bh, 18); ctx.clip();
      ctx.drawImage(im, cx - w / 2, cy - h / 2, w, h); ctx.restore();
      ctx.save(); E.roundRect(ctx, W / 2 - bw / 2, H * 0.47 - bh / 2, bw, bh, 18); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.stroke(); ctx.restore();
      label(ctx, credit, W / 2 + bw / 2 - 12, H * 0.47 + bh / 2 - 30, { size: 20, align: 'right', weight: 600, bg: 'rgba(0,0,0,0.6)', border: null, pad: 10 });
      if (title) tag(ctx, title, W / 2, 130, win(t, tAt, tEnd), { size: 40, sub, t, popAt: tAt });
      extra?.(ctx, lt, dur, t);
    } };
  };
}

// ======================================================================= the part
export async function partShots(caps) {
  const START = at(caps, 'what was in the sky') - 0.1, END = at(caps, 'not the only thing') - 0.1;
  const T = (p, af = START) => at(caps, p, af);
  const a = {
    kepler: T('the oldest scientific'), jk: T('johannes kepler'), ellipses: T('planets move in ellipses'), y1603: T('in 1603'), great: T("that's a great conjunction"), every20: T('every 20'),
    y1604: T('in 1604'), mars: T('with mars joining'), brand: T('a brand new star'), sn: T('that was a supernova'), exploding: T('an exploding star'), known: T("and it's still known"),
    curious: T('so kepler got curious'), ran: T('he ran the planets'), found7: T('and he found that in 7'), met3: T('they met 3 times'), pisces: T('pisces'), triple: T("that's called a triple"),
    modern: T('modern calculations'), may: T('in late may'), fall: T('early fall'), dec: T('and early december'), because: T('this happens because earth'), inside: T('on the faster inside'),
    over: T('overtakes both planets'), drift: T('so they seem to drift'), loop: T('catch them near each other'), three: T('and you get 3 meetups'), love: T("and here's the part that i"),
    babylon: T('the babylonians saw it'), almanac: T('an almanac for that'), cune: T('written in cuneiform'), sippar: T('found at sippar'), lists: T('lists predicted planet'), incl: T('including jupiter and saturn'),
    magi: T('if the magi were'), random: T("this wasn't some random"), calendar: T('it was on the calendar'), catchc: T('but there is a catch'), degree: T('the 2 planets were about'), moons: T("that's about 2 full moons"),
    nice: T("it's nice to look at"), dazzling: T('but it\'s not a single dazzling'), evenK: T('even kepler wondered'), stage: T('just set the stage'), newstar: T('maybe a new star'), sodo: T('so do we think there was'),
    chinese: T('chinese astronomers say yes'), court: T('chinese court astronomers'), keepers: T('record keepers'), official: T('in the official history'), han: T('han dynasty'), spring: T("there's an entry for the spring"),
    says: T('it says a sui'), broom: T('a broom star'), capr: T('includes capricornus'), d70: T('for more than 70 days'), march: T('it showed up sometime'), humph: T('cambridge scientist'), y1991: T('the case for this in 1991'),
    c7: T('the triple conjunction in 7'), c6: T('and mars gather in 6'), c5: T('and the comet in 5'), push: T('is then the final push'), detail: T("and here's a detail that surprised"), matthew: T('matthew says the star'),
    hp: T('humphreys pointed out'), comets: T('with comets'), josephus: T('josephus'), sword: T('describes a star resembling'), jer: T('that stood over jerusalem'), tail: T('a comet with its tail'),
    hang: T("it's hanging over one spot"), notnew: T("the comet idea isn't new"), origen: T('origen'), s200: T('200s'), thousand: T('and over a thousand years'), giotto: T('the painter giotto'),
    oct1301: T('in october of 1301'), historian: T('a historian of the time'), fumes: T('great rays of fumes'), manyh: T('many historians think'), few: T('a few years later'), scrov: T('while he was painting'),
    put: T('he put a comet'), adoration: T('in his adoration'), painting: T('that painting'), cards: T('a lot of christmas cards'), twist: T("and here's the fun twist"), named: T('they named it giotto'),
    mar14: T('on march 14'), within: T('flew within about'), km596: T('596'), painter: T('so a painter who may'), boldest: T('of the boldest'), nowc: T('the comet theory has problems'),
    omens: T('to ancient observers'), badomen: T('comets were usually bad'), king: T('not signs of a new king'), nova: T('and some researchers think'), flaring: T('a star suddenly flaring'), common: T('though a comet is more common'),
  };
  const shots = []; const add = (t0, build, extra = {}) => shots.push({ t0, build, ...extra });

  // ---------------- 1. Kepler's study (wide, candle + moonlit window)
  async function keplerRoom({ skyThings = null } = {}) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
    const L = { sky: G.nightSky({ mw: 0.9, glow: 0.6 }), skyG: new THREE.Group() }; scene.add(L.sky); scene.add(L.skyG);
    const room = await glb('assets/sob_b_kepler.glb');
    enhance(room, [[/wood|floor|frame|tube/, R_WOOD(7, 0.3, 0.12)], [/plaster/, R_STONE(5, 0.14, 0.25)], [/stone/, R_STONE(4, 0.22, 0.5)], [/parchment|pages/, R_STONE(30, 0.12, 0.03)], [/leather/, R_STONE(40, 0.25, 0.08)],
      [/brass|gold/, { metal: 1, rough: 0.28 }], [/flame/, { emissiveK: 1 }], [/glass/, { fn: (m) => { m.transparent = true; m.opacity = 0.18; m.depthWrite = false; } }]], { env: 0.35 });
    scene.add(room); scene.environment = roomEnv(); scene.environmentIntensity = 0.12;
    const flameP = V(0.35, 0.78 + 0.03 + 0.24, -0.55);
    const candle = new THREE.PointLight(0xffa04a, 2.6, 6, 1.6); candle.position.copy(flameP); candle.castShadow = true; candle.shadow.mapSize.set(1024, 1024); candle.shadow.bias = -0.002; scene.add(candle);
    const fl = glow(0.35, 0xffb060, 0.7); fl.position.copy(flameP).add(V(0, 0.015, 0)); scene.add(fl);
    const moon = new THREE.DirectionalLight(0x8aa6ff, 0.9); moon.position.set(-1.5, 3.5, -6); moon.target.position.set(0.2, 0.6, 0.5); scene.add(moon, moon.target); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 15 });
    scene.add(new THREE.HemisphereLight(0x4a5a80, 0x1a1008, 0.18));
    // dust motes in the moonbeam
    const r = E.rng(4); const dp = []; for (let i = 0; i < 260; i++) dp.push(lerp(-0.6, 0.8, r()), lerp(0.6, 2.4, r()), lerp(-1.6, 0.6, r()));
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
    const motes = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.012, color: 0xb8c8ff, transparent: true, opacity: 0.5, map: softTex(), depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(motes);
    return { scene, L, flameP, candle, fl, motes };
  }
  add(START, async () => {
    const R = await keplerRoom(); const c = cam(38, 0.02);
    return { scene: R.scene, camera: c, bloom: [0.7, 0.5, 0.75], exposure: 1.25,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-1.25, -0.55, k), lerp(1.55, 1.35, k), lerp(2.3, 1.75, k)); c.lookAt(lerp(-0.1, 0.05, k), lerp(1.15, 0.95, k), -0.4); follow(R.L, c);
        R.candle.intensity = 2.6 * (1 + 0.06 * Math.sin(t * 13) + 0.04 * Math.sin(t * 31)); R.motes.rotation.y = lt * 0.01; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Johannes Kepler', W / 2, 150, win(t, a.jk - 0.1, a.y1603), { sub: '1571 – 1630 · German astronomer', t, popAt: a.jk - 0.1 });
        tag(ctx, 'Planets move in ellipses', W / 2, 700, win(t, a.ellipses + 0.2, a.y1603), { size: 34, color: YEL, t, popAt: a.ellipses + 0.2 });
      } };
  });

  // ---------------- 2/3. 1603 great conjunction and the 1604 new star, over central-European hills
  async function prague({ twi = 0.6 } = {}) {
    const L = await nightLand({ seed: 7, pines: true, mw: 0.5, twilight: twi, twiDir: V(-0.2, 0, -1), glowDir: V(-0.2, 0, -1), glowCol: [0.28, 0.14, 0.06], moon: 0.2 });
    return L;
  }
  add(a.y1603 - 0.2, async () => {
    const L = await prague({ twi: 0.85 }); const c = cam(50);
    const pj_ = planetSpr('J', 1.3), ps = planetSpr('S', 1.3);
    const dJ = altAz(9.5, -6), dS = altAz(9.0, -5.2); pj_.position.copy(dJ).multiplyScalar(SR); ps.position.copy(dS).multiplyScalar(SR); L.skyG.add(pj_, ps);
    return { scene: L.scene, camera: c, bloom: [0.7, 0.5, 0.5], exposure: 1.15,
      update(lt, dur) { const y = L.hf(0, 0) + 1.7; c.position.set(0, y, 0); c.lookAt(Math.sin(-5 * deg) * 10, y + lerp(1.6, 1.45, ease(lt / dur)), -10); c.fov = lerp(50, 44, ease(lt / dur)); c.updateProjectionMatrix(); follow(L, c); },
      overlay(ctx, lt, dur, t) {
        const A = pj(dJ, c), B = pj(dS, c); const ap = fadeIn(t, a.y1603 + 0.8);
        txt(ctx, 'Jupiter', A.x - 90, A.y - 40, { size: 28, a: ap }); txt(ctx, 'Saturn', B.x + 90, B.y + 40, { size: 28, a: ap, color: '#ffe2a8' });
        tag(ctx, 'December 1603', W / 2, 150, win(t, a.y1603 + 0.3, a.y1604 + 1), { t, popAt: a.y1603 + 0.3 });
        tag(ctx, 'A "great conjunction"', W / 2, 260, fadeIn(t, a.great + 0.3), { size: 34, color: YEL, sub: 'about every 20 years', t, popAt: a.great + 0.3 });
      } };
  });
  add(a.y1604 - 0.2, async () => {
    const L = await prague({ twi: 0.35 }); const c = cam(46);
    const F = { J: altAz(16, -12), S: altAz(19, -19), M: altAz(15, -14.5), N: altAz(17.2, -10.4) };
    const P = { J: planetSpr('J', 1.2), S: planetSpr('S', 1.2), M: planetSpr('M', 1.1), N: planetSpr('N', 1.2) };
    for (const k in P) { P[k].position.copy(F[k]).multiplyScalar(SR); L.skyG.add(P[k]); }
    const nh = glow(SR * 0.05, 0xfff0d0, 0.0); nh.position.copy(F.N).multiplyScalar(SR - 2); L.skyG.add(nh);
    return { scene: L.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.1,
      update(lt, dur, t) { const y = L.hf(0, 0) + 1.7; c.position.set(0, y, 0); const k = ease(lt / dur); c.lookAt(Math.sin(-13 * deg) * 10, y + 2.6 + k * 0.15, -10); follow(L, c);
        const mk = ramp(t, a.mars - 0.2, a.mars + 0.8); P.M.position.copy(F.M.clone().lerp(altAz(15, -17.5), 1 - mk).normalize()).multiplyScalar(SR); P.M.visible = mk > 0.01; P.M.userData.core.material.opacity = mk;
        const nk = ramp(t, a.brand, a.brand + 1.2); const fl = nk * (1 + 0.6 * Math.exp(-Math.pow((t - a.brand - 1.0) / 0.5, 2)));
        P.N.scale.setScalar(Math.max(0.001, fl)); nh.material.opacity = 0.35 * fl; },
      overlay(ctx, lt, dur, t) {
        const lab = (k, s, dx, dy, a_, col = '#fff') => { const p = pj(F[k], c); txt(ctx, s, p.x + dx, p.y + dy, { size: 26, a: a_, color: col }); };
        lab('J', 'Jupiter', 0, 44, 1); lab('S', 'Saturn', 0, -38, 1, '#ffe2a8'); lab('M', 'Mars', -70, 30, ramp(t, a.mars + 0.4, a.mars + 0.8), '#ffab88');
        const pN = pj(F.N, c); ring2d(ctx, pN, 46, { a: win(t, a.brand + 0.8, a.known), color: YEL, width: 3 });
        tag(ctx, 'October 1604', W / 2, 150, win(t, a.y1604, a.known), { t, popAt: a.y1604 });
        tag(ctx, 'a brand-new star', pN.x + 10, pN.y - 110, win(t, a.brand + 0.6, a.sn), { size: 32, color: YEL });
        tag(ctx, 'Supernova', pN.x + 10, pN.y - 120, win(t, a.sn + 0.1, a.known), { size: 36, color: YEL, sub: 'an exploding star', t, popAt: a.sn + 0.1 });
      } };
  });
  // ---------------- 4. REAL photo: Kepler's supernova remnant
  add(a.known - 0.2, photoShot('tex/real/kepler_supernova_remnant.jpg', 'Image: NASA/ESA/JHU/R. Sankrit & W. Blair', { title: "Kepler's supernova", sub: 'what is left of it today (X-ray, visible & infrared)', tAt: a.known + 0.6, z0: 1.0, z1: 1.12 }));

  // ---------------- 5/6/8. Pisces sky chart: back to 7 BC, the triple conjunction loops
  async function piscesSky() {
    const L = await nightLand({ seed: 11, sand: true, mw: 0.7, glowCol: [0.12, 0.08, 0.05], moon: 0.25 });
    // roll the chart so the ecliptic (direction of planet motion) runs level across the screen
    let best = [1e9, 0]; for (let r = -1.6; r <= 1.6; r += 0.01) { const f = skyFrame(altAz(34, 8), 17, 6.5, r); const [a1, d1] = ecl2eq(14, -1), [a2, d2] = ecl2eq(22, -1); const dy = Math.abs(f.dir(a2, d2).y - f.dir(a1, d1).y); if (dy < best[0] && f.dir(a2, d2).x < f.dir(a1, d1).x) best = [dy, r]; }
    const F = skyFrame(altAz(34, 8), 17, 6.5, best[1]);
    const pos = constellation(F, PSC, L.skyG, { k: 1.25 });
    const PJ = planetSpr('J', 1.25), PS = planetSpr('S', 1.25); L.skyG.add(PJ, PS);
    const dirOf = (k, t) => { const [ra, dec] = planetRaDec(k, t); return F.dir(ra, dec); };
    const set = (t) => { PJ.position.copy(dirOf('J', t)).multiplyScalar(SR); PS.position.copy(dirOf('S', t)).multiplyScalar(SR); };
    return { L, F, pos, PJ, PS, dirOf, set };
  }
  function trail(ctx, P, k, t0, t1, c, { color = 'rgba(255,230,170,0.85)', width = 3, a = 1 } = {}) {
    if (a <= 0.01 || t1 <= t0) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash([2, 9]); ctx.lineCap = 'round'; ctx.beginPath();
    const n = Math.max(2, Math.round((t1 - t0) * 300)); for (let i = 0; i <= n; i++) { const q = pj(P.dirOf(k, lerp(t0, t1, i / n)), c); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); ctx.restore();
  }
  const chartCam = (P, c, lt, k0 = 0, z = [34, 30]) => { const y = P.L.hf(0, 0) + 1.7; c.position.set(0, y, 0); c.fov = lerp(z[0], z[1], ease(k0)); c.updateProjectionMatrix();
    const m = V(0, 0, 0); for (let i = 0; i <= 10; i++) m.add(P.dirOf('J', lerp(0.3, 0.99, i / 10))).add(P.dirOf('S', lerp(0.3, 0.99, i / 10))); m.normalize(); c.lookAt(m.multiplyScalar(10).add(c.position)); follow(P.L, c); };
  add(a.ran - 0.2, async () => {
    const P = await piscesSky(); const c = cam(34);
    return { scene: P.L.scene, camera: c, bloom: [0.7, 0.5, 0.5], exposure: 1.15,
      update(lt, dur, t) { chartCam(P, c, lt, lt / dur, [44, 34]); P.set(0.42); P.L.skyG.rotation.set(0, 0, 0); },
      overlay(ctx, lt, dur, t) {
        // year counter running backwards: 1604 AD -> 7 BC
        const k = ease(clamp((t - a.ran - 0.3) / (a.found7 + 1.3 - a.ran - 0.3))); const yr = Math.round(lerp(1604, -6, k)); const ytxt = yr > 0 ? `${yr} AD` : `${1 - yr} BC`;
        bigText(ctx, ytxt, W / 2, 200, { size: 96, color: k >= 1 ? YEL : '#ffffff', alpha: win(t, a.ran + 0.2, a.met3 + 0.2), glow: 'rgba(255,200,80,0.4)' });
        const pa = fadeIn(t, a.met3 - 0.6, 0.8); drawLines(ctx, P.pos, PSC_L, c, { a: pa * 0.85 });
        const pc = pj(P.F.dir(8, 12), c); txt(ctx, 'PISCES', pc.x - 300, pc.y - 170, { size: 34, a: fadeIn(t, a.pisces - 0.1), color: '#bcd0ff', font: 'Anton', weight: 400 });
        const A = pj(P.dirOf('J', 0.42), c), B = pj(P.dirOf('S', 0.42), c);
        txt(ctx, 'Jupiter', A.x + 80, A.y - 30, { size: 26, a: fadeIn(t, a.found7 + 1.0) }); txt(ctx, 'Saturn', B.x + 80, B.y + 30, { size: 26, a: fadeIn(t, a.found7 + 1.0), color: '#ffe2a8' });
        tag(ctx, 'They met 3 times in 7 BC', W / 2, 200, fadeIn(t, a.met3 + 0.3), { size: 40, color: YEL, t, popAt: a.met3 + 0.3 });
      } };
  });
  // time-mapping for the loop animation (shot time -> model year fraction)
  const loopT = (t) => { const K = [[a.triple, 0.30], [a.may, CONJ[0]], [a.fall, CONJ[1]], [a.dec, CONJ[2]], [a.because, 0.99]]; if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };
  const monthOf = (tm) => MONTHS[clamp(Math.floor(tm * 12), 0, 11)];
  add(a.triple - 0.2, async () => {
    const P = await piscesSky(); const c = cam(30);
    return { scene: P.L.scene, camera: c, bloom: [0.7, 0.5, 0.5], exposure: 1.15,
      update(lt, dur, t) { chartCam(P, c, lt, lt / dur, [30, 26]); P.set(loopT(t)); },
      overlay(ctx, lt, dur, t) {
        const tm = loopT(t); drawLines(ctx, P.pos, PSC_L, c, { a: 0.6 });
        trail(ctx, P, 'J', 0.30, tm, c, { color: 'rgba(255,246,220,0.9)' }); trail(ctx, P, 'S', 0.30, tm, c, { color: 'rgba(255,215,140,0.9)' });
        const A = pj(P.dirOf('J', tm), c), B = pj(P.dirOf('S', tm), c); txt(ctx, 'Jupiter', A.x, A.y - 40, { size: 24 }); txt(ctx, 'Saturn', B.x, B.y + 40, { size: 24, color: '#ffe2a8' });
        const names = ['late May', 'early fall', 'early December'], ts = [a.may, a.fall, a.dec];
        CONJ.forEach((tc, i) => { const q = pj(P.dirOf('J', tc).add(P.dirOf('S', tc)).normalize(), c); const k = ramp(t, ts[i], ts[i] + 0.3); if (k <= 0) return;
          ring2d(ctx, q, 52 + 30 * (1 - k), { a: k, width: 3.5 }); txt(ctx, names[i], q.x, q.y + (i === 1 ? -120 : 120), { size: 30, color: YEL, a: k }); });
        tag(ctx, 'Triple conjunction · 7 BC', W / 2, 150, 1, { size: 40 });
      } };
  });
  // ---------------- 7. why: Earth on the inside track overtakes both (orbit diagram)
  add(a.because - 0.2, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = cam(36, 0.1, 5000);
    const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = 0.55; scene.add(L.mesh);
    const sun = glow(3.2, 0xffe2a0, 1); scene.add(sun); const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 32), new THREE.MeshBasicMaterial({ color: 0xfff2c8 })); scene.add(sunCore);
    const pl = new THREE.PointLight(0xfff4e0, 3.0, 0, 0); scene.add(pl); scene.add(new THREE.AmbientLight(0x404860, 0.25));
    const earth = await E.earth({ radius: 0.32 }); const jup = await E.planet('tex/jupiter.jpg', { radius: 0.62 }); const sat = await E.planet('tex/saturn.jpg', { radius: 0.5 });
    const rt = await E.tex('tex/saturn_ring.png'); const rg = new THREE.RingGeometry(0.62, 1.12, 128, 1); { const p = rg.attributes.position, uv = rg.attributes.uv; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (r - 0.62) / 0.5, 0.5); } }
    const ring = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, roughness: 1, depthWrite: false })); ring.rotation.x = -Math.PI / 2 + 0.45; sat.add(ring);
    scene.add(earth, jup, sat);
    const orbit = (r, col, op = 0.5) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.025, r + 0.025, 256), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); };
    orbit(1.6, 0x6fb6ff, 0.7); orbit(5.2, 0xffd9a0, 0.5); orbit(9.0, 0xffe2a8, 0.45);
    const RB = 13.5; const back = new THREE.Mesh(new THREE.RingGeometry(RB - 0.05, RB + 0.05, 256), new THREE.MeshBasicMaterial({ color: 0x8a9cff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); back.rotation.x = -Math.PI / 2; scene.add(back);
    const r = E.rng(3); for (let i = 0; i < 420; i++) { const ang = r() * Math.PI * 2; const s = spr(0.08 + r() * 0.16, 0xdfe8ff, 0.9); s.position.set(Math.cos(ang) * (RB + 0.4 + r() * 0.8), (r() - 0.5) * 0.6, -Math.sin(ang) * (RB + 0.4 + r() * 0.8)); scene.add(s); }
    // scaled orbits: Earth 1.6, Jupiter 5.2, Saturn 9.0 (positions from the same 7 BC model, angles real)
    const posOf = (k, tm, rad) => { const [x, y] = helio(k, tm); const ang = Math.atan2(y, x) + 0.35; return V(Math.cos(ang) * rad, 0, -Math.sin(ang) * rad); };
    const tmOf = (t) => lerp(0.5, 0.92, clamp((t - a.because) / (a.loop - a.because + 0.2)));
    const appar = (tm) => { const e = posOf('E', tm, 1.6), j = posOf('J', tm, 5.2); const d = j.clone().sub(e).normalize(); // ray-circle intersection
      const b = e.dot(d), cc = e.lengthSq() - RB * RB; const s = -b + Math.sqrt(b * b - cc); return e.clone().addScaledVector(d, s); };
    return { scene, camera: c, bloom: [0.8, 0.5, 0.6], exposure: 1.1,
      update(lt, dur, t) { const tm = tmOf(t); earth.position.copy(posOf('E', tm, 1.6)); jup.position.copy(posOf('J', tm, 5.2)); sat.position.copy(posOf('S', tm, 9.0)); earth.rotation.y = lt; jup.rotation.y = lt * 0.4; sat.rotation.y = lt * 0.3;
        const k = ease(lt / dur); const ang = lerp(-0.35, -0.05, k) + 0.35; const R0 = lerp(25, 21, k); c.position.set(Math.cos(ang + 0.2) * R0 * 0.5 + 2, lerp(16, 13, k), Math.sin(ang + 0.6) * R0 * 0.3 + R0 * 0.75); c.lookAt(1.5, -1.0, -2.5); },
      overlay(ctx, lt, dur, t) {
        const tm = tmOf(t); const e = E.project(earth.position, c), j = E.project(jup.position, c), s = E.project(sat.position, c);
        const ap = appar(tm), A = E.project(ap, c);
        E.line(ctx, e, A, { color: 'rgba(255,240,200,0.75)', width: 3, dash: [10, 10], alpha: fadeIn(t, a.because + 0.6) });
        // apparent track on the backdrop
        ctx.save(); ctx.globalAlpha = fadeIn(t, a.because + 0.6); ctx.strokeStyle = YEL; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath();
        for (let i = 0; i <= 80; i++) { const q = E.project(appar(lerp(0.5, tm, i / 80)), c); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); ctx.restore();
        E.dot(ctx, A, { r: 10, alpha: fadeIn(t, a.because + 0.6) });
        txt(ctx, 'Earth', e.x, e.y + 48, { size: 26, color: '#9fd0ff' }); txt(ctx, 'Jupiter', j.x, j.y - 54, { size: 26 }); txt(ctx, 'Saturn', s.x, s.y - 50, { size: 26, color: '#ffe2a8' }); txt(ctx, 'Sun', W / 2 > 0 ? E.project(V(0, 0, 0), c).x : 0, E.project(V(0, 0, 0), c).y + 60, { size: 24, color: '#ffe8b0' });
        txt(ctx, 'where Jupiter appears among the stars', A.x - 60, A.y + 56, { size: 24, color: YEL, a: fadeIn(t, a.because + 1.0) });
        tag(ctx, 'Earth: faster, inside track', W / 2, 150, win(t, a.inside, a.drift), { size: 36, t, popAt: a.inside });
        tag(ctx, 'Overtaking → they seem to drift backwards', W / 2, 150, fadeIn(t, a.drift), { size: 36, color: YEL, sub: '"retrograde" motion', t, popAt: a.drift });
        illus(ctx, 1, 'ILLUSTRATION · NOT TO SCALE');
      } };
  });
  add(a.loop - 0.2, async () => {
    const P = await piscesSky(); const c = cam(26);
    return { scene: P.L.scene, camera: c, bloom: [0.7, 0.5, 0.5], exposure: 1.15,
      update(lt, dur, t) { chartCam(P, c, lt, lt / dur, [26, 23]); P.set(lerp(0.3, 0.99, clamp(lt / (dur * 0.7)))); },
      overlay(ctx, lt, dur, t) {
        const tm = lerp(0.3, 0.99, clamp(lt / (dur * 0.7))); drawLines(ctx, P.pos, PSC_L, c, { a: 0.5 });
        trail(ctx, P, 'J', 0.30, tm, c, { color: 'rgba(255,246,220,0.95)', width: 4 }); trail(ctx, P, 'S', 0.30, tm, c, { color: 'rgba(255,215,140,0.95)', width: 4 });
        CONJ.forEach((tc, i) => { if (tm < tc) return; const q = pj(P.dirOf('J', tc).add(P.dirOf('S', tc)).normalize(), c); const k = ramp(tm, tc, tc + 0.03);
          ring2d(ctx, q, 40, { a: k, width: 4 }); txt(ctx, String(i + 1), q.x + (i - 1) * 4, q.y - 74, { size: 44, color: YEL, a: k, font: 'Anton', weight: 400 }); });
        tag(ctx, '3 meetups instead of 1', W / 2, 150, fadeIn(t, a.three), { size: 40, color: YEL, t, popAt: a.three });
        tag(ctx, 'one long loop each', W / 2, 150, win(t, a.loop, a.three), { size: 36 });
      } };
  });

  // ---------------- 9/10. The Babylonian almanac from Sippar (clay tablet with cuneiform)
  async function tabletScene() {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030201); scene.fog = new THREE.Fog(0x050302, 0.8, 2.5);
    const m = await glb('assets/sob_b_tablet.glb');
    enhance(m, [[/clay/, { kind: 2, freq: 220, amp: 0.2, bump: 0.35, rough: 0.9 }], [/mudbrick|mortar/, R_STONE(30, 0.3, 0.3)], [/reed/, R_WOOD(60, 0.3, 0.01)], [/flame/, { emissiveK: 1 }], [/stylus/, R_WOOD(80, 0.3, 0.004)]], { env: 0.25 });
    scene.add(m); scene.environment = roomEnv(); scene.environmentIntensity = 0.08;
    const fp = V(0.1, 0.035, -0.161);
    const lamp = new THREE.PointLight(0xff9a40, 0.12, 1.2, 1.8); lamp.position.copy(fp).add(V(0, 0.02, 0)); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0004; lamp.shadow.camera.near = 0.005; scene.add(lamp);
    // low raking key light to read the wedges
    const key = new THREE.SpotLight(0xffc890, 1.3, 2.5, 0.45, 0.7, 1.5); key.position.set(-0.55, 0.06, -0.3); key.target.position.set(0, 0, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.camera.near = 0.05; scene.add(key, key.target);
    const rim = new THREE.DirectionalLight(0x6a80c0, 0.35); rim.position.set(0.5, 0.4, 0.6); scene.add(rim);
    scene.add(new THREE.HemisphereLight(0x302820, 0x080604, 0.25));
    const fg = glow(0.05, 0xffb060, 0.6); fg.position.copy(fp).add(V(0, 0.008, 0)); scene.add(fg);
    return { scene, lamp, key };
  }
  add(a.babylon - 0.2, async () => {
    const S = await tabletScene(); const c = cam(32, 0.005, 20);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 1.2,
      update(lt, dur, t) { const k = ease(lt / dur); const ang = lerp(-0.5, 0.05, k); const r = lerp(0.2, 0.15, k); c.position.set(Math.sin(ang) * r, lerp(0.11, 0.085, k), Math.cos(ang) * r); c.lookAt(0.005, -0.004, -0.005); S.lamp.intensity = 0.12 * (1 + 0.08 * Math.sin(t * 11) + 0.05 * Math.sin(t * 27)); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'The Babylonians saw it coming', W / 2, 150, win(t, a.babylon + 0.2, a.almanac), { size: 38, t, popAt: a.babylon + 0.2 });
        tag(ctx, 'An almanac for 7 BC', W / 2, 150, win(t, a.almanac + 0.1, a.lists + 1), { size: 38, sub: 'written in cuneiform on clay', t, popAt: a.almanac + 0.1 });
        tag(ctx, 'Found at Sippar · modern Iraq', W / 2, 290, fadeIn(t, a.sippar + 0.2), { size: 32, color: YEL, t, popAt: a.sippar + 0.2 });
        illus(ctx, 1, 'ILLUSTRATION · RECONSTRUCTION');
      } };
  });
  add(a.lists - 0.2, async () => {
    const S = await tabletScene(); const c = cam(26, 0.004, 20);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 1.25,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-0.03, 0.025, k), 0.07, lerp(0.065, 0.055, k)); c.lookAt(lerp(-0.018, 0.016, k), 0.0, -0.002); S.lamp.intensity = 0.12 * (1 + 0.08 * Math.sin(t * 11)); },
      overlay(ctx, lt, dur, t) {
        // highlight two rows: "predicted positions"
        const row = (y, a_) => { if (a_ <= 0.01) return; ctx.save(); ctx.globalAlpha = a_; ctx.strokeStyle = YEL; ctx.lineWidth = 4; ctx.shadowColor = 'rgba(255,200,80,0.8)'; ctx.shadowBlur = 16; E.roundRect(ctx, 330, y - 46, 1260, 92, 20); ctx.stroke(); ctx.restore(); };
        row(430, win(t, a.lists + 0.3, a.incl + 0.2)); row(560, fadeIn(t, a.incl + 0.2));
        tag(ctx, 'Predicted planet positions', W / 2, 150, win(t, a.lists + 0.3, a.incl + 0.2), { size: 36, t, popAt: a.lists + 0.3 });
        tag(ctx, 'Jupiter & Saturn in Pisces', W / 2, 150, fadeIn(t, a.incl + 0.2), { size: 40, color: YEL, t, popAt: a.incl + 0.2 });
        illus(ctx, 1, 'ILLUSTRATION · NOT THE ACTUAL TEXT');
      } };
  });

  // ---------------- 11. Magi as skywatchers: camel caravan on a desert ridge, the pair low in the sky
  async function caravan(L, { x0 = -12, z = -30, speed = 0.9 } = {}) {
    const g = await glb('assets/sob_b_camels.glb'); const grp = new THREE.Group(); grp.add(g); L.scene.add(grp);
    const legs = []; g.traverse((o) => { if (/leg\d/.test(o.name) && !o.isMesh) legs.push(o); if (/leg\d/.test(o.name) && o.isMesh && !o.parent.name.includes('leg')) legs.push(o); if (o.isMesh) { o.castShadow = true; } });
    const uniq = [...new Set(legs)];
    const bodies = {}; g.children.forEach((o) => { const m = /camel(\d)_body/.exec(o.name); if (m) (bodies[m[1]] ||= []).push(o); });
    return { grp, g, legs: uniq, bodies, update(lt) {
      for (const o of uniq) { const m = /camel(\d)_leg(\d)/.exec(o.name); if (!m) continue; const ci = +m[1], li = +m[2]; const ph = lt * speed * 2.2 + ci * 1.3 + (li === 0 || li === 3 ? 0 : Math.PI) + (li >= 2 ? 0.5 : 0); o.rotation.z = Math.sin(ph) * 0.32; }
      for (const ci in bodies) { const x = x0 + lt * speed; } // bodies move with grp
      const x = x0 + lt * speed; grp.position.set(x, L.hf(x + 7, z) + (L.camelLift || 0) - 0.05, z);
      for (const ci in bodies) for (const o of bodies[ci]) { o.position.y = Math.abs(Math.sin(lt * speed * 2.2 + +ci * 1.3)) * 0.06; }
    } };
  }
  add(a.magi - 0.2, async () => {
    const L = await nightLand({ seed: 23, sand: true, mw: 0.35, twilight: 1.0, twiDir: V(0.2, 0, -1), glowDir: V(0.2, 0, -1), glowCol: [0.3, 0.14, 0.06], moon: 0.15, fog: 0.004 });
    const c = cam(38); const zR = -46; const base = L.hf;
    const ridge = (x, z) => base(x, z) + 7.5 * Math.exp(-Math.pow((z - zR) / 10, 2)) * (1 + 0.08 * Math.sin(x * 0.11));
    L.hf = ridge; { const g = new THREE.PlaneGeometry(400, 80, 200, 60); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + zR; p.setZ(i, z); p.setY(i, ridge(x, z) + 0.02); } g.computeVertexNormals();
      const dm = new THREE.MeshStandardMaterial({ color: 0x3e3022, roughness: 1 }); detail(dm, R_STONE(0.5, 0.2, 0.5)); const dune = new THREE.Mesh(g, dm); dune.receiveShadow = true; L.scene.add(dune); }
    const C = await caravan(L, { x0: -26, z: zR, speed: 0.95 }); L.hf = base; L.camelLift = 0;
    const dJ = altAz(21, -8), dS = altAz(20.1, -7.6); const PJ = planetSpr('J', 1.4), PS = planetSpr('S', 1.4); PJ.position.copy(dJ).multiplyScalar(SR); PS.position.copy(dS).multiplyScalar(SR); L.skyG.add(PJ, PS);
    C.g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.25); o.material.roughness = 1; } });
    return { scene: L.scene, camera: c, bloom: [0.7, 0.5, 0.5], exposure: 1.2,
      update(lt, dur, t) { L.hf = ridge; C.update(lt); L.hf = base; const y = base(0, 0) + 1.0; c.position.set(lerp(-3, -1, lt / dur), y, 0); c.lookAt(c.position.x - 1, y + 2.4, -10); follow(L, c); },
      overlay(ctx, lt, dur, t) {
        const A = pj(dJ, c); txt(ctx, 'Jupiter & Saturn', A.x, A.y - 56, { size: 26, a: 0.9 });
        tag(ctx, 'If the Magi were skywatchers…', W / 2, 150, win(t, a.magi + 0.2, a.random), { size: 38, t, popAt: a.magi + 0.2 });
        tag(ctx, 'it was on the calendar', W / 2, 150, fadeIn(t, a.random), { size: 40, color: YEL, t, popAt: a.random });
        illus(ctx, 1);
      } };
  });

  // ---------------- 12. the catch: about 1 degree apart = two full Moons
  add(a.catchc - 0.2, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x01020a); const c = cam(4.2, 1, 3000);
    const sky = G.nightSky({ mw: 0.0, glow: 0, stars: 0 }); scene.add(sky);
    const tilt = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 25 * deg); const TQ = (v) => v.applyQuaternion(tilt);
    const r = E.rng(17); const sp = []; for (let i = 0; i < 1400; i++) { const d = TQ(V((r() - 0.5) * 0.12, (r() - 0.5) * 0.12, -1).normalize().multiplyScalar(SR + 10)); sp.push(d.x, d.y, d.z); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, color: 0xc8d4ff, transparent: true, opacity: 0.7, map: softTex(), depthWrite: false, blending: THREE.AdditiveBlending })));
    const dJ = TQ(V(Math.tan(0.5 * deg), 0.0, -1).normalize()), dS = TQ(V(-Math.tan(0.5 * deg), -Math.tan(0.12 * deg), -1).normalize());
    const PJ = planetSpr('J', 0.4), PS = planetSpr('S', 0.4); PJ.position.copy(dJ).multiplyScalar(SR); PS.position.copy(dS).multiplyScalar(SR); scene.add(PJ, PS);
    const mt = await E.tex('tex/moon.jpg'); const moons = [];
    // two full-Moon discs (0.52 deg each) side by side, for scale, below the pair
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(Math.tan(0.26 * deg) * SR, 64), new THREE.MeshBasicMaterial({ map: mt, transparent: true, opacity: 0, depthWrite: false })); m.position.copy(TQ(V(Math.tan((i ? 0.26 : -0.26) * deg) * SR, -Math.tan(0.8 * deg) * SR, -SR))); m.quaternion.copy(tilt); scene.add(m); moons.push(m); }
    return { scene, camera: c, bloom: [0.8, 0.5, 0.4], exposure: 1.1,
      update(lt, dur, t) { c.position.set(0, 0, 0); c.lookAt(TQ(V(0.0, -0.004 + lt * 0.00008, -1))); for (const m of moons) m.material.opacity = 0.85 * fadeIn(t, a.moons - 0.1, 0.6); },
      overlay(ctx, lt, dur, t) {
        const A = pj(dJ, c), B = pj(dS, c); txt(ctx, 'Jupiter', A.x + 110, A.y + 10, { size: 30 }); txt(ctx, 'Saturn', B.x - 110, B.y + 10, { size: 30, color: '#ffe2a8' });
        const ka = fadeIn(t, a.degree + 0.8); E.line(ctx, { x: B.x + 30, y: B.y - 4 }, { x: A.x - 30, y: A.y + 4 }, { color: YEL, width: 4, alpha: ka, dash: [12, 10] });
        tag(ctx, '≈ 1° apart', (A.x + B.x) / 2, (A.y + B.y) / 2 - 90, ka, { size: 36, color: YEL });
        const m0 = E.project(moons[0].position, c), m1 = E.project(moons[1].position, c);
        txt(ctx, '≈ 2 full Moons side by side', (m0.x + m1.x) / 2, m0.y + 170, { size: 30, a: fadeIn(t, a.moons + 0.2), color: '#dfe6ff' });
        tag(ctx, 'At their closest…', W / 2, 150, win(t, a.catchc + 0.3, a.nice), { size: 38, t, popAt: a.catchc + 0.3 });
        tag(ctx, 'pretty, but not one dazzling star', W / 2, 150, fadeIn(t, a.nice + 0.2), { size: 36, color: YEL, t, popAt: a.nice + 0.2 });
        illus(ctx, 1, 'ILLUSTRATION · BINOCULAR-STYLE VIEW');
      } };
  });

  // ---------------- 13. Kepler wonders: conjunction set the stage, a new star the real sign?
  add(a.evenK - 0.2, async () => {
    const R = await keplerRoom(); const c = cam(34, 0.02);
    const dJ = V(-0.37, 0.27, -1).normalize(), dS = V(-0.356, 0.262, -1).normalize(), dN = V(-0.17, 0.23, -1).normalize();
    const PJ = planetSpr('J', 0.9), PS = planetSpr('S', 0.9), PN = planetSpr('N', 1.1); PJ.position.copy(dJ).multiplyScalar(SR); PS.position.copy(dS).multiplyScalar(SR); PN.position.copy(dN).multiplyScalar(SR); R.L.skyG.add(PJ, PS, PN);
    return { scene: R.scene, camera: c, bloom: [0.75, 0.5, 0.6], exposure: 1.25,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(0.95, 0.7, k), lerp(1.25, 1.3, k), lerp(1.9, 1.5, k)); c.lookAt(-0.1, lerp(1.5, 1.6, k), -1.7); follow(R.L, c);
        R.candle.intensity = 2.6 * (1 + 0.06 * Math.sin(t * 13) + 0.04 * Math.sin(t * 31)); const nk = ramp(t, a.newstar, a.newstar + 1); PN.scale.setScalar(Math.max(0.001, nk * (1 + 0.5 * Math.exp(-Math.pow((t - a.newstar - 0.9) / 0.4, 2))))); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Kepler: did the conjunction just set the stage?', W / 2, 150, win(t, a.evenK + 0.4, a.newstar), { size: 34, t, popAt: a.evenK + 0.4 });
        tag(ctx, '…and a new star was the real sign?', W / 2, 150, fadeIn(t, a.newstar), { size: 36, color: YEL, t, popAt: a.newstar });
        const N = pj(dN, c); ring2d(ctx, N, 34, { a: fadeIn(t, a.newstar + 0.8), width: 3 });
      } };
  });

  // ---------------- 14. Han court astronomers: observatory platform with a bronze armillary sphere
  async function hanScene({ dawn = 0 } = {}) {
    const L = await nightLand({ seed: 31, sand: false, mw: 0.6 * (1 - dawn), twilight: dawn, twiDir: V(0.3, 0, -1), glowDir: V(0.3, 0, -1), glowCol: [0.25, 0.14, 0.08], moon: 0.45, fog: 0.004 });
    L.ground.material.color.set(0x3a3026);
    const m = await glb('assets/sob_b_han.glb');
    enhance(m, [[/earth/, R_STONE(1.5, 0.3, 0.6)], [/pave/, R_STONE(3, 0.25, 0.4)], [/bronze|gilt/, { metal: 0.95, rough: 0.33 }], [/patina/, { metal: 0.4, rough: 0.55 }], [/tile|ridge/, { rough: 0.38 }], [/red/, R_STONE(4, 0.12, 0.1)], [/flame/, { emissiveK: 1 }]], { env: 0.6 });
    m.position.y = L.hf(0, 0) - 0.05; L.scene.add(m); L.scene.environment = roomEnv(); L.scene.environmentIntensity = 0.1;
    const y0 = m.position.y;
    for (const sx of [-1, 1]) { const p = new THREE.PointLight(0xff9a48, 30, 22, 1.6); p.position.set(sx * 4.8, y0 + 5.4, 4.8); p.castShadow = sx < 0; if (sx < 0) p.shadow.mapSize.set(1024, 1024); L.scene.add(p); const gg = glow(1.6, 0xffb060, 0.7); gg.position.set(sx * 4.8, y0 + 5.15, 4.8); L.scene.add(gg); }
    const moonL = new THREE.DirectionalLight(0xa8bcff, 1.0); moonL.position.set(-30, 40, 20); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048); Object.assign(moonL.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 120 }); moonL.target.position.set(0, y0, 0); L.scene.add(moonL, moonL.target);
    return { L, y0 };
  }
  add(a.sodo - 0.2, async () => {
    const S = await hanScene(); const c = cam(40);
    return { scene: S.L.scene, camera: c, bloom: [0.65, 0.5, 0.6], exposure: 1.25,
      update(lt, dur, t) { const k = ease(lt / dur); const ang = lerp(-0.75, -0.45, k); const r = lerp(24, 19, k); c.position.set(Math.sin(ang) * r, S.y0 + lerp(3.0, 4.0, k), Math.cos(ang) * r); c.lookAt(0, S.y0 + 5.2, 0); follow(S.L, c); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Chinese astronomers say yes', W / 2, 150, win(t, a.chinese, a.court + 0.1), { size: 38, t, popAt: a.chinese });
        tag(ctx, 'Han-dynasty court astronomers', W / 2, 150, fadeIn(t, a.court + 0.1), { size: 38, sub: 'meticulous record keepers', t, popAt: a.court + 0.1 });
        illus(ctx, 1);
      } };
  });
  // ---------------- 15. the official history: bamboo slips by lamplight
  add(a.official - 0.2, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020101); scene.fog = new THREE.Fog(0x030201, 1.5, 4);
    const m = await glb('assets/sob_b_slips.glb');
    enhance(m, [[/bamboo/, R_WOOD(40, 0.35, 0.01)], [/table/, R_WOOD(8, 0.3, 0.02)], [/lacquer/, { rough: 0.3, color: 0x2a0503 }], [/mat\d/, R_WOOD(30, 0.25, 0.02)], [/inkstone/, R_STONE(50, 0.2, 0.01)], [/bronze/, { metal: 0.95, rough: 0.3 }], [/flame/, { emissiveK: 1 }]], { env: 0.4 });
    scene.add(m); scene.environment = roomEnv(); scene.environmentIntensity = 0.06;
    const fp = V(0.5, 0.346 + 0.27, -0.18); const lamp = new THREE.PointLight(0xff9a48, 1.4, 3, 1.6); lamp.position.copy(fp).add(V(0, 0.03, 0)); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0008; scene.add(lamp);
    const fg = glow(0.06, 0xffb060, 0.45); fg.position.copy(fp).add(V(0, 0.01, 0)); scene.add(fg);
    const rim = new THREE.DirectionalLight(0x6a80c0, 0.3); rim.position.set(-1, 1, -1); scene.add(rim); scene.add(new THREE.HemisphereLight(0x302820, 0x080604, 0.2));
    const c = cam(30, 0.01, 30);
    return { scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 1.25,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-0.42, -0.3, k), lerp(0.66, 0.6, k), lerp(0.36, 0.3, k)); c.lookAt(lerp(-0.2, -0.13, k), 0.35, -0.02); lamp.intensity = 1.4 * (1 + 0.07 * Math.sin(t * 12) + 0.04 * Math.sin(t * 29)); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'The Book of Han', W / 2, 150, fadeIn(t, a.official + 0.4), { size: 38, sub: 'official history of the Han dynasty', t, popAt: a.official + 0.4 });
        tag(ctx, 'Spring, 5 BC', W / 2, 300, fadeIn(t, a.spring + 0.6), { size: 40, color: YEL, t, popAt: a.spring + 0.6 });
        illus(ctx, 1);
      } };
  });
  // ---------------- 16. the "broom star" over Capricornus, before dawn, behind the observatory
  async function capriSky(S, { center = altAz(24, -6), roll = -0.35 } = {}) {
    const F = skyFrame(center, 316, -18, roll); const pos = constellation(F, CAP, S.L.skyG, { k: 1.2 });
    const head = F.dir(318, -15.5); const up = F.dir(318, -15.5 + 1).sub(head).normalize(); const tail = head.clone().multiplyScalar(0).add(V(0, 1, 0)).add(up.clone().multiplyScalar(0.4)).normalize();
    const cm = comet(head, tail, { len: 16, width: 2.6, bright: 1.1 }); S.L.skyG.add(cm);
    return { F, pos, head, cm };
  }
  add(a.says - 0.2, async () => {
    const S = await hanScene({ dawn: 0.45 }); const c = cam(46); const K = await capriSky(S);
    return { scene: S.L.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.2,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(15, 12, k), S.y0 + 1.4, lerp(26, 22, k)); const look = K.head.clone().multiplyScalar(30).add(c.position); look.y -= lerp(7, 5.5, k); c.lookAt(look); follow(S.L, c); },
      overlay(ctx, lt, dur, t) {
        const h = pj(K.head, c);
        tag(ctx, 'sui-xing = "broom star"', h.x, h.y + 120, win(t, a.broom, dur + lt), { size: 36, color: YEL, t, popAt: a.broom });
        drawLines(ctx, K.pos, CAP_L, c, { a: fadeIn(t, a.capr) * 0.9 });
        const cc = pj(K.F.dir(318, -21), c); txt(ctx, 'CAPRICORNUS', cc.x, cc.y + 140, { size: 32, a: fadeIn(t, a.capr + 0.2), color: '#bcd0ff', font: 'Anton', weight: 400 });
        tag(ctx, 'Seen for more than 70 days', W / 2, 150, win(t, a.d70 + 0.2, a.march), { size: 38, t, popAt: a.d70 + 0.2 });
        tag(ctx, 'between early March and early April, 5 BC', W / 2, 150, fadeIn(t, a.march + 0.2), { size: 34, t, popAt: a.march + 0.2 });
        illus(ctx, 1);
      } };
  });

  // ---------------- 17. Humphreys (1991): a three-step sequence
  add(a.humph - 0.2, async () => {
    const L = await nightLand({ seed: 41, sand: true, mw: 0.9, moon: 0.2, glowCol: [0.14, 0.08, 0.05] }); const c = cam(55);
    return { scene: L.scene, camera: c, bloom: [0.6, 0.5, 0.6], exposure: 1.1,
      update(lt, dur) { const y = L.hf(0, 0) + 1.6; c.position.set(0, y, 0); c.lookAt(Math.sin(lerp(-10, 10, lt / dur) * deg) * 10, y + 3.2, -10); follow(L, c); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Colin Humphreys · Cambridge · 1991', W / 2, 140, fadeIn(t, a.humph + 0.4), { size: 36, t, popAt: a.humph + 0.4 });
        const P = [[a.c7, '7 BC', 'triple conjunction', 'gets the Magi\'s attention'], [a.c6, '6 BC', 'Jupiter, Saturn & Mars', 'gather together'], [a.c5, '5 BC', 'the comet', 'the final push']];
        P.forEach(([ta, yr, l1, l2], i) => { const ap = fadeIn(t, ta - 0.1, 0.5); if (ap <= 0.01) return; const x = W / 2 + (i - 1) * 520, y = 470; const s = 0.9 + 0.1 * easeOut((t - ta) / 0.4);
          ctx.save(); ctx.globalAlpha = ap; ctx.translate(x, y); ctx.scale(s, s);
          E.roundRect(ctx, -230, -200, 460, 400, 26); ctx.fillStyle = 'rgba(6,10,28,0.82)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = i === 2 && t > a.push ? YEL : 'rgba(140,170,255,0.55)'; ctx.stroke();
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '60px Anton'; ctx.fillStyle = YEL; ctx.fillText(yr, 0, -140);
          // mini sky
          const dotp = (dx, dy, r, col) => { ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(dx, dy, r, 0, 7); ctx.fill(); ctx.restore(); };
          if (i === 0) { dotp(-14, -10, 9, '#fff6e6'); dotp(14, 12, 6.5, '#ffe2a8'); ctx.font = '800 30px Inter'; ctx.fillStyle = '#fff'; ctx.fillText('×3', 80, 0); }
          if (i === 1) { dotp(-40, 8, 9, '#fff6e6'); dotp(10, -18, 6.5, '#ffe2a8'); dotp(46, 18, 6.5, '#ff8a5a'); }
          if (i === 2) { const gr = ctx.createLinearGradient(0, 20, 0, -80); gr.addColorStop(0, 'rgba(255,240,210,0.95)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-8, 18); ctx.quadraticCurveTo(-30, -40, -46, -82); ctx.lineTo(30, -82); ctx.quadraticCurveTo(16, -30, 8, 18); ctx.fill(); dotp(0, 20, 9, '#ffffff'); }
          ctx.font = '800 32px Inter'; ctx.fillStyle = '#fff'; ctx.fillText(l1, 0, 100); ctx.font = '600 26px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.85)'; ctx.fillText(l2, 0, 145);
          ctx.restore();
          if (i > 0) { const ax = W / 2 + (i - 1.5) * 520; ctx.save(); ctx.globalAlpha = ap; ctx.fillStyle = YEL; ctx.beginPath(); ctx.moveTo(ax - 14, y - 18); ctx.lineTo(ax + 16, y); ctx.lineTo(ax - 14, y + 18); ctx.fill(); ctx.restore(); } });
        illus(ctx, 1);
      } };
  });

  // ---------------- 18-20, 28: ancient town / walled city with a comet that "stands over" one spot
  async function townScene({ walls = false, red = 0, seed = 51 } = {}) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.fog = new THREE.FogExp2(red ? 0x140a08 : 0x0a0d16, 0.0045);
    const sky = G.nightSky({ mw: 0.75 * (1 - red), glow: 1, glowDir: V(0, 0, -1), glowCol: red ? [0.35, 0.08, 0.04] : [0.16, 0.1, 0.06], stars: 1 }); scene.add(sky);
    const skyG = new THREE.Group(); scene.add(skyG);
    const L = { scene, sky, skyG };
    const base = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshStandardMaterial({ color: 0x1c1712, roughness: 1 })); base.rotation.x = -Math.PI / 2; base.position.y = -0.6; scene.add(base);
    ridgeRing(scene, 900, 10, 40, seed);
    const rules = [[/stone|band|roof|dome|ground/, R_STONE(1.4, 0.32, 1.1)], [/door|trunk|wood/, R_WOOD(3, 0.3, 0.1)], [/frond|leaf/, R_STONE(4, 0.3, 0.2)], [/lit|fire/, { emissiveK: 1 }]];
    const town = await glb('assets/sob_b_town.glb'); enhance(town, rules, { env: 0.3 });
    if (walls) { town.position.set(0, -1.5, -150); scene.add(town); const wl = await glb('assets/sob_b_walls.glb'); enhance(wl, rules, { env: 0.3 }); scene.add(wl); L.walls = wl;
      const sand = new THREE.Mesh(new THREE.PlaneGeometry(600, 300, 120, 60), new THREE.MeshStandardMaterial({ color: 0x4a3c2c, roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0, 100); { const p = sand.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (G.hills(seed)(p.getX(i), p.getY(i)) * 0.04)); sand.geometry.computeVertexNormals(); } detail(sand.material, R_STONE(0.8, 0.25, 0.6)); sand.receiveShadow = true; scene.add(sand); }
    else scene.add(town);
    L.town = town;
    scene.environment = roomEnv(); scene.environmentIntensity = 0.05;
    const moon = new THREE.DirectionalLight(red ? 0xffb0a0 : 0xa8bcff, red ? 0.6 : 0.9); moon.position.set(-80, 70, 60); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 1, far: 400 }); scene.add(moon);
    scene.add(new THREE.HemisphereLight(red ? 0x6a3a30 : 0x3a4a70, 0x0a0806, 0.5));
    // warm lamp pools near lit windows
    const lits = []; town.updateMatrixWorld(true); town.traverse((o) => { if (o.isMesh && /lit/.test(o.material.name)) lits.push(o); });
    const r = E.rng(seed); for (let i = 0; i < 10; i++) { const p = new THREE.PointLight(0xff9a48, 40, 18, 1.8); p.position.set((r() - 0.5) * 60, 6 + r() * 4, -10 + (r() - 0.5) * 30 + (walls ? -150 : 0)); scene.add(p); }
    if (walls) for (const sx of [-4.2, 4.2]) { const p = new THREE.PointLight(0xff8a3a, 80, 30, 1.6); p.position.set(sx, 5.6, 7.5); scene.add(p); const gg = glow(3, 0xff9a40, 0.8); gg.position.set(sx, 5.55, 6.4); scene.add(gg); }
    return L;
  }
  const _ray = new THREE.Raycaster();
  function groundAt(obj, x, z, fb = 0) { obj.updateMatrixWorld(true); _ray.set(V(x, 300, z), V(0, -1, 0)); const h = _ray.intersectObject(obj, true)[0]; return h ? h.point.y : fb; }
  add(a.detail - 0.2, async () => {
    const L = await townScene({ seed: 51 }); const c = cam(44);
    const head = altAz(11, 0).normalize(); const cm = comet(head, V(0, 1, 0), { len: 26, width: 3.0, bright: 1.15 }); L.skyG.add(cm);
    const gy = groundAt(L.town, 0, 40, 0);
    return { scene: L.scene, camera: c, bloom: [0.75, 0.5, 0.5], exposure: 1.3,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-6, -2, k), gy + lerp(9, 7.5, k), lerp(78, 66, k)); c.lookAt(0, gy + lerp(14, 16, k), 0); follow(L, c); },
      overlay(ctx, lt, dur, t) {
        const h = pj(head, c); const ap = fadeIn(t, a.matthew + 0.6);
        E.line(ctx, { x: h.x, y: h.y + 30 }, { x: h.x, y: h.y + 330 }, { color: YEL, width: 3, dash: [10, 12], alpha: ap * 0.9 });
        tag(ctx, '"stood over" (Matthew 2:9)', W / 2, 150, win(t, a.matthew + 0.6, a.hp), { size: 38, color: YEL, t, popAt: a.matthew + 0.6 });
        tag(ctx, 'In ancient writing: used almost only for comets', W / 2, 150, fadeIn(t, a.hp + 0.4), { size: 34, t, popAt: a.hp + 0.4 });
        illus(ctx, 1);
      } };
  });
  add(a.josephus - 0.2, async () => {
    const L = await townScene({ walls: true, seed: 61 }); const c = cam(42);
    const head = altAz(20, 0).normalize(); const cm = comet(head, V(0, 1, 0), { len: 24, width: 1.3, bright: 1.25, dustCol: [0.95, 0.95, 1.0] }); L.skyG.add(cm);
    return { scene: L.scene, camera: c, bloom: [0.75, 0.5, 0.5], exposure: 1.3,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(8, 3, k), lerp(2.2, 2.6, k), lerp(95, 82, k)); c.lookAt(0, lerp(26, 30, k), -40); follow(L, c); },
      overlay(ctx, lt, dur, t) {
        const h = pj(head, c);
        tag(ctx, 'Josephus, Jewish War', W / 2, 140, win(t, a.josephus + 0.2, a.tail), { size: 30, sub: '"a star resembling a sword, which stood over the city"', subColor: YEL, t, popAt: a.josephus + 0.2 });
        const ap = fadeIn(t, a.tail + 0.4); E.line(ctx, { x: h.x, y: h.y + 26 }, { x: h.x, y: 760 }, { color: YEL, width: 3, dash: [10, 12], alpha: ap });
        tag(ctx, 'Tail straight up → it seems to hang over one spot', W / 2, 150, fadeIn(t, a.tail + 0.4), { size: 32, t, popAt: a.tail + 0.4 });
        illus(ctx, 1);
      } };
  });
  add(a.notnew - 0.2, async () => {
    const L = await townScene({ seed: 71 }); const c = cam(40);
    const head = altAz(15, 32).normalize(); const cm = comet(head, V(0.25, 1, 0), { len: 22, width: 2.8, bright: 1.1 }); L.skyG.add(cm);
    const gy = groundAt(L.town, -6, 10, 6);
    return { scene: L.scene, camera: c, bloom: [0.75, 0.5, 0.5], exposure: 1.3,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-8, -4, k), gy + 8.5, lerp(16, 12, k)); c.lookAt(lerp(14, 18, k), gy + 12, -30); follow(L, c); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Origen · early Christian writer', W / 2, 150, fadeIn(t, a.origen), { size: 36, sub: 'c. 248 AD: the star may have been a comet', t, popAt: a.origen });
        illus(ctx, 1);
      } };
  });

  // ---------------- 21. Padua, October 1301: Halley's Comet over the city
  add(a.thousand - 0.2, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.fog = new THREE.FogExp2(0x0a0d16, 0.0022);
    const sky = G.nightSky({ mw: 0.6, glow: 1.2, glowDir: V(0, 0, -1), glowCol: [0.18, 0.11, 0.07] }); scene.add(sky); const skyG = new THREE.Group(); scene.add(skyG); const L = { scene, sky, skyG };
    const city = await glb('assets/sob_b_padua.glb'); enhance(city, [[/brick|plaster|ground/, R_STONE(0.8, 0.28, 0.4)], [/tile/, R_STONE(2, 0.2, 0.3)], [/lead|dome/, { metal: 0.6, rough: 0.45 }], [/lit/, { emissiveK: 1 }]], { env: 0.3 }); scene.add(city);
    ridgeRing(scene, 1400, 4, 20, 3, 0x080a10);
    scene.environment = roomEnv(); scene.environmentIntensity = 0.06;
    const moon = new THREE.DirectionalLight(0xa8bcff, 1.0); moon.position.set(-150, 120, 80); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 1, far: 800 }); scene.add(moon);
    scene.add(new THREE.HemisphereLight(0x3a4a70, 0x0a0806, 0.55));
    const r = E.rng(3); for (let i = 0; i < 12; i++) { const p = new THREE.PointLight(0xff9a48, 120, 40, 1.8); p.position.set((r() - 0.5) * 300, 10, -r() * 220 + 20); scene.add(p); }
    const head = altAz(12, -14).normalize(); const cm = comet(head, V(0.45, 1, 0.1), { len: 20, width: 3.2, bright: 1.2 }); skyG.add(cm);
    const c = cam(42);
    return { scene, camera: c, bloom: [0.75, 0.5, 0.5], exposure: 1.3,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(40, 20, k), lerp(32, 26, k), lerp(70, 55, k)); c.lookAt(lerp(-20, -10, k), lerp(28, 34, k), -120); follow(L, c); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'The painter Giotto', W / 2, 150, win(t, a.giotto, a.oct1301), { size: 38, sub: 'c. 1267 – 1337', t, popAt: a.giotto });
        tag(ctx, "October 1301 · Halley's Comet", W / 2, 150, fadeIn(t, a.oct1301 + 0.2), { size: 40, color: YEL, t, popAt: a.oct1301 + 0.2 });
        txt(ctx, 'Padua, Italy · around 1300', W / 2, 700, { size: 28, a: fadeIn(t, a.thousand + 0.6), color: '#dfe6ff' });
        illus(ctx, 1);
      } };
  });
  // ---------------- 22. REAL photo: Halley's Comet (1986 return)
  add(a.historian - 0.2, photoShot('tex/real/halley_1986.jpg', 'Image: NASA Ames', { title: '"great rays of fumes"', sub: "Halley's Comet on its 1986 return", tAt: a.fumes, z0: 1.0, z1: 1.1, fy: 0.45, crop: [192, 72, 1546, 1180] }));

  // ---------------- 23. Scrovegni Chapel (stylized interior; the fresco itself is NOT reproduced)
  add(a.few - 0.2, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x02030a);
    const m = await glb('assets/sob_b_chapel.glb');
    const heroC = document.createElement('canvas'); heroC.width = 1024; heroC.height = 890; { const x = heroC.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 890); g.addColorStop(0, '#0c1f63'); g.addColorStop(1, '#0a1640'); x.fillStyle = g; x.fillRect(0, 0, 1024, 890);
      x.strokeStyle = 'rgba(232,190,110,0.95)'; x.lineWidth = 7; x.lineCap = 'round';
      // a simple gold line sketch: comet with a long tail over a hut roof line (no figures)
      x.beginPath(); x.moveTo(300, 760); x.lineTo(512, 600); x.lineTo(724, 760); x.stroke(); x.beginPath(); x.moveTo(340, 760); x.lineTo(340, 860); x.moveTo(684, 760); x.lineTo(684, 860); x.stroke();
      x.fillStyle = 'rgba(255,214,140,1)'; x.beginPath(); x.arc(560, 330, 26, 0, 7); x.fill();
      for (let i = 0; i < 9; i++) { x.globalAlpha = 0.8 - i * 0.07; x.beginPath(); x.moveTo(560, 330); x.quadraticCurveTo(700 + i * 8, 250 - i * 10, 860 + i * 6, 130 + i * 18 - 40); x.stroke(); }
      x.globalAlpha = 1; x.strokeStyle = 'rgba(232,190,110,0.6)'; x.lineWidth = 3; x.strokeRect(24, 24, 976, 842);
      x.font = '600 34px Inter'; x.fillStyle = 'rgba(232,190,110,0.85)'; x.textAlign = 'center'; x.fillText('stylized sketch · not the fresco', 512, 90); }
    const heroT = new THREE.CanvasTexture(heroC); heroT.colorSpace = THREE.SRGBColorSpace; heroT.flipY = false; heroT.anisotropy = 8;
    enhance(m, [[/vault_blue|wall/, R_STONE(3, 0.18, 0.15)], [/marble/, R_STONE(2.5, 0.25, 0.05)], [/frame|star_gold|brass/, { metal: 1, rough: 0.3 }], [/ch_panel/, R_STONE(1.6, 0.5, 0.05)], [/window/, { emissiveK: 1 }], [/band/, R_STONE(5, 0.2, 0.1)]], { env: 0.5 });
    m.traverse((o) => { if (o.isMesh && /vault_blue/.test(o.material.name)) o.material.side = THREE.DoubleSide; if (o.isMesh && o.name.startsWith('hero_panel')) { o.material = new THREE.MeshStandardMaterial({ map: heroT, roughness: 0.85, emissive: 0xffffff, emissiveMap: heroT, emissiveIntensity: 0.25 }); } });
    scene.add(m); scene.environment = roomEnv(); scene.environmentIntensity = 0.25;
    for (const x of [-7, -2, 3, 8]) { const p = new THREE.PointLight(0xffc890, 9, 14, 1.6); p.position.set(x, 6.5, 0); scene.add(p); }
    const spot = new THREE.SpotLight(0xffe0b0, 40, 12, 0.35, 0.6, 1.5); spot.position.set(1.2, 6.5, -1.5); spot.target.position.set(1.2, 2.9, 4.1); spot.castShadow = true; scene.add(spot, spot.target);
    const win_ = new THREE.DirectionalLight(0x8aa6ff, 0.6); win_.position.set(0, 6, -10); scene.add(win_);
    scene.add(new THREE.HemisphereLight(0x5070c0, 0x302010, 0.35));
    const c = cam(52, 0.05, 200);
    return { scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 1.2,
      update(lt, dur, t) { const k1 = ease(clamp((t - a.few) / (a.put - a.few))); const k2 = ease(clamp((t - a.put + 0.3) / 3.2));
        const p1 = V(lerp(-9, -4.5, k1), 1.7, lerp(0.8, 0.2, k1)), l1 = V(lerp(6, 6, k1), lerp(7.5, 6.0, k1), lerp(0, 0.6, k1));
        const p2 = V(1.2, 2.5, 0.2), l2 = V(1.2, 2.9, 4.2);
        c.position.copy(p1.lerp(p2, k2)); c.lookAt(l1.lerp(l2, k2)); c.fov = lerp(52, 40, k2); c.updateProjectionMatrix(); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Scrovegni Chapel · Padua', W / 2, 150, win(t, a.scrov + 0.3, a.put), { size: 38, sub: 'Giotto painted it around 1305', t, popAt: a.scrov + 0.3 });
        tag(ctx, 'In his Adoration of the Magi:', W / 2, 140, fadeIn(t, a.put + 0.5), { size: 34, sub: 'the star is painted as a comet', subColor: YEL, t, popAt: a.put + 0.5 });
        illus(ctx, 1, 'STYLIZED RECONSTRUCTION · ARTWORK NOT SHOWN');
      } };
  });
  // ---------------- 24. Christmas cards: the tailed star
  add(a.painting - 0.2, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020101);
    const m = await glb('assets/sob_b_card.glb');
    const cv = document.createElement('canvas'); cv.width = 768; cv.height = 1075; { const x = cv.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 1075); g.addColorStop(0, '#06123a'); g.addColorStop(0.75, '#132a66'); g.addColorStop(1, '#1d1a30'); x.fillStyle = g; x.fillRect(0, 0, 768, 1075);
      const r = E.rng(5); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; x.beginPath(); x.arc(r() * 768, r() * 700, r() * 2.2 + 0.4, 0, 7); x.fill(); }
      // tailed star
      const hx = 470, hy = 330; for (let i = 0; i < 30; i++) { x.strokeStyle = `rgba(255,222,150,${0.05 + 0.02 * (30 - i) / 30})`; x.lineWidth = 34 - i; x.beginPath(); x.moveTo(hx, hy); x.quadraticCurveTo(300, 200, 90 - i * 2, 120 + i * 3); x.stroke(); }
      const sg = x.createRadialGradient(hx, hy, 0, hx, hy, 90); sg.addColorStop(0, 'rgba(255,255,240,1)'); sg.addColorStop(0.15, 'rgba(255,230,160,0.9)'); sg.addColorStop(1, 'rgba(255,200,100,0)'); x.fillStyle = sg; x.beginPath(); x.arc(hx, hy, 90, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,230,0.9)'; x.lineWidth = 3; for (const [dx, dy] of [[1, 0], [0, 1], [0.7, 0.7], [-0.7, 0.7]]) { x.beginPath(); x.moveTo(hx - dx * 60, hy - dy * 60); x.lineTo(hx + dx * 60, hy + dy * 60); x.stroke(); }
      // silhouette roofline (flat roofs + palm)
      x.fillStyle = '#05060c'; x.beginPath(); x.moveTo(0, 1075); x.lineTo(0, 860); x.lineTo(150, 860); x.lineTo(150, 800); x.lineTo(300, 800); x.lineTo(300, 880); x.lineTo(380, 880); x.lineTo(380, 760); x.lineTo(560, 760); x.lineTo(560, 840); x.lineTo(768, 840); x.lineTo(768, 1075); x.fill();
      x.strokeStyle = '#05060c'; x.lineWidth = 10; x.beginPath(); x.moveTo(660, 840); x.quadraticCurveTo(650, 760, 670, 680); x.stroke(); for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(670, 680); x.quadraticCurveTo(670 + Math.cos(i) * 50, 650 + Math.sin(i * 2) * 10, 670 + Math.cos(i * 0.9 + 0.3) * 90, 700 + Math.sin(i * 1.3) * 20); x.stroke(); }
      x.font = '64px Anton'; x.textAlign = 'center'; x.fillStyle = '#f2d48a'; x.fillText('Season\'s Greetings', 384, 990);
      x.strokeStyle = '#d9b25a'; x.lineWidth = 8; x.strokeRect(14, 14, 740, 1047); }
    const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8; ct.flipY = false;
    enhance(m, [[/wood/, R_WOOD(10, 0.35, 0.03)], [/ball|brass/, { metal: 1, rough: 0.15 }], [/flame/, { emissiveK: 1 }]], { env: 0.8 });
    m.traverse((o) => { if (o.isMesh && o.name.startsWith('card_front')) o.material = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.6 }); if (o.isMesh && o.name.startsWith('card_back')) o.material = new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.8 }); });
    scene.add(m); scene.environment = roomEnv(); scene.environmentIntensity = 0.15;
    const fp = V(0.22, 0.155, -0.12); const cl = new THREE.PointLight(0xffa050, 0.8, 2, 1.5); cl.position.copy(fp); cl.castShadow = true; cl.shadow.mapSize.set(2048, 2048); cl.shadow.bias = -0.0005; scene.add(cl);
    const fg = glow(0.08, 0xffb060, 0.6); fg.position.copy(fp); scene.add(fg);
    const key = new THREE.SpotLight(0xfff0dc, 1.6, 3, 0.5, 0.7, 1.5); key.position.set(-0.4, 0.6, 0.6); key.target.position.set(0, 0.1, 0); scene.add(key, key.target);
    // background bokeh lights
    const r = E.rng(8); for (let i = 0; i < 40; i++) { const b = glow(0.06 + r() * 0.08, [0xffc070, 0xff6050, 0x80ff90, 0x7aa0ff][i % 4], 0.5); b.position.set((r() - 0.5) * 2.4, 0.1 + r() * 0.6, -1.2 - r() * 0.6); scene.add(b); }
    const c = cam(30, 0.01, 30);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], exposure: 1.2,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-0.12, -0.02, k), lerp(0.13, 0.11, k), lerp(0.66, 0.55, k)); c.lookAt(0.02, 0.06, -0.03); cl.intensity = 0.8 * (1 + 0.07 * Math.sin(t * 12)); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Why so many Christmas stars have a tail', W / 2, 150, fadeIn(t, a.cards - 0.3), { size: 36, t, popAt: a.cards - 0.3 }); } };
  });

  // ---------------- 25/26. ESA's Giotto probe and the March 14, 1986 flyby
  async function giottoProbe() {
    const m = await glb('assets/sob_b_giotto.glb');
    enhance(m, [[/solar_cell/, { metal: 0.6, rough: 0.22 }], [/mli_gold/, { kind: 0, freq: 30, amp: 0.25, bump: 0.02, metal: 1, rough: 0.32 }], [/kevlar/, R_STONE(40, 0.2, 0.01)], [/alu/, { metal: 1, rough: 0.3 }], [/white/, { rough: 0.55, color: 0x9a9a98 }]], { env: 1.2 });
    const g = new THREE.Group(); m.rotation.x = Math.PI / 2; g.add(m); return g; // shield faces -Z
  }
  add(a.twist - 0.2, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = 0.7; scene.add(L.mesh);
    scene.environment = spaceEnv(V(1, 0.4, 0.6)); scene.environmentIntensity = 0.8;
    const P = await giottoProbe(); scene.add(P);
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.4); sun.position.set(6, 3, -2); scene.add(sun); scene.add(new THREE.AmbientLight(0x404860, 0.12));
    const rim = new THREE.DirectionalLight(0x9fc0ff, 0.8); rim.position.set(-4, 1, -6); scene.add(rim);
    // Halley ahead: coma glow far away along -Z
    const coma = spr(110, 0xa8c8ff, 0.55); coma.position.set(-30, 8, -260); scene.add(coma);
    const tailM = cometMesh(V(-30, 8, -260).normalize(), V(0.2, 0.3, -1).normalize(), { len: 18, width: 6, col: [0.85, 0.9, 1.0], alpha: 0.6 }); scene.add(tailM);
    const c = cam(36, 0.05, 5000);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.7], exposure: 1.1,
      update(lt, dur, t) { const k = ease(lt / dur); P.rotation.z = lt * 0.4; c.position.set(lerp(5.2, 4.4, k), lerp(1.9, 1.5, k), lerp(5.6, 4.6, k)); c.lookAt(-0.6, 0.1, -1.8); },
      overlay(ctx, lt, dur, t) { tag(ctx, "ESA's Giotto probe", W / 2, 150, fadeIn(t, a.named - 1.2), { size: 40, color: YEL, sub: "launched 1985 · bound for Halley's Comet", t, popAt: a.named - 1.2 }); illus(ctx, 1); } };
  });
  add(a.mar14 - 0.2, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = 0.5; scene.add(L.mesh);
    scene.environment = spaceEnv(V(1, 0.4, 0.2)); scene.environmentIntensity = 0.8;
    const P = await giottoProbe(); P.scale.setScalar(0.06); scene.add(P);
    const nuc = await glb('assets/comet_nucleus.glb'); const ng = new THREE.Group(); { const b = new THREE.Box3().setFromObject(nuc); const s = b.getSize(V(0, 0, 0)); const cc = b.getCenter(V(0, 0, 0)); nuc.position.sub(cc); ng.add(nuc); ng.scale.setScalar(15 / Math.max(s.x, s.y, s.z)); }
    nuc.traverse((o) => { if (o.isMesh) { o.material.vertexColors = true; o.material.color.setRGB(0.55, 0.53, 0.5); o.material.roughness = 0.97; o.castShadow = o.receiveShadow = true; detail(o.material, { kind: 0, freq: 1.2, amp: 0.3, bump: 0.6 }); } });
    ng.position.set(-6, -1, -60); scene.add(ng);
    const sun = new THREE.DirectionalLight(0xfff4e0, 3.4); sun.position.set(30, 10, -20); scene.add(sun); scene.add(new THREE.AmbientLight(0x404860, 0.08));
    const coma = glow(60, 0x9fc4ff, 0.22); coma.position.copy(ng.position); scene.add(coma);
    // jets from the sunlit side
    const jets = []; for (let i = 0; i < 5; i++) { const j = cometMesh(V(0, 0, -1), V(0.5 + i * 0.1, 0.2 * (i - 2), 0).normalize(), { len: 4, width: 2, col: [0.9, 0.95, 1], alpha: 0.35, seed: i }); jets.push(j); }
    // dust streaks flying past
    const N = 500, r = E.rng(9); const dp = new Float32Array(N * 3); const seeds = Array.from({ length: N }, () => [r() - 0.5, r() - 0.5, r()]);
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.06, color: 0xdfe8ff, transparent: true, opacity: 0.8, map: softTex(), depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(dust);
    const c = cam(40, 0.01, 5000);
    return { scene, camera: c, bloom: [0.8, 0.5, 0.55], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); P.position.set(0, 0, lerp(0, -22, k)); P.rotation.z = lt * 1.5; ng.rotation.y = lt * 0.05;
        c.position.copy(P.position).add(V(0.35, 0.12, 0.45)); c.lookAt(P.position.clone().add(V(-0.6, -0.05, -2.2)));
        for (let i = 0; i < N; i++) { const [x, y, z] = seeds[i]; const zz = ((z + lt * 0.8) % 1) * -14 + 2; dp[i * 3] = P.position.x + x * 6; dp[i * 3 + 1] = P.position.y + y * 4; dp[i * 3 + 2] = P.position.z + zz; } dg.attributes.position.needsUpdate = true; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'March 14, 1986', W / 2, 150, fadeIn(t, a.mar14 + 0.2), { size: 40, color: YEL, t, popAt: a.mar14 + 0.2 });
        tag(ctx, "≈ 596 km from Halley's nucleus", W / 2, 270, fadeIn(t, a.km596 - 0.2), { size: 36, t, popAt: a.km596 - 0.2 });
        illus(ctx, 1, 'ILLUSTRATION · NOT TO SCALE');
      } };
  });
  // ---------------- 27. REAL photo: Halley's nucleus by Giotto
  add(a.painter - 0.2, photoShot('tex/real/halley_nucleus_giotto.jpg', 'Image: ESA/Giotto Project', { title: "Halley's nucleus, seen by Giotto", sub: 'one of the boldest comet missions ever flown', tAt: a.painter + 0.3, z0: 1.0, z1: 1.12, fit: 0.7 }));

  // ---------------- 28. the problems: comets as bad omens
  add(a.nowc - 0.2, async () => {
    const L = await townScene({ walls: true, red: 1, seed: 81 }); const c = cam(46);
    const head = altAz(16, -14).normalize(); const cm = comet(head, V(-0.35, 1, 0), { len: 24, width: 3.0, bright: 1.1, dustCol: [1.0, 0.72, 0.5], ionCol: [0.9, 0.6, 0.6] }); L.skyG.add(cm);
    return { scene: L.scene, camera: c, bloom: [0.75, 0.5, 0.5], exposure: 1.2,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-40, -30, k), lerp(4, 6, k), lerp(70, 60, k)); c.lookAt(lerp(-10, -6, k), 22, -40); follow(L, c); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'The comet idea has problems too', W / 2, 150, win(t, a.nowc, a.omens + 0.2), { size: 38, t, popAt: a.nowc });
        tag(ctx, 'To ancient observers, comets were bad omens', W / 2, 150, fadeIn(t, a.omens + 0.2), { size: 34, color: '#ffb09a', sub: 'not signs of a new king', t, popAt: a.omens + 0.2 });
        illus(ctx, 1);
      } };
  });
  // ---------------- 29. or a nova?
  add(a.nova - 0.2, async () => {
    const L = await nightLand({ seed: 91, sand: true, mw: 0.5, twilight: 0.3, twiDir: V(0.3, 0, -1), glowDir: V(0.3, 0, -1), glowCol: [0.2, 0.12, 0.07], moon: 0.2 });
    const c = cam(40); const F = skyFrame(altAz(28, 0), 316, -18, -0.3); const pos = constellation(F, CAP, L.skyG, { k: 1.25 });
    const head = F.dir(318, -15.5); const cm = comet(head, V(0, 1, 0), { len: 14, width: 2.4, bright: 1.0 }); L.skyG.add(cm);
    const nv = planetSpr('N', 1.3); nv.position.copy(head).multiplyScalar(SR - 5); L.skyG.add(nv);
    return { scene: L.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur, t) { const y = L.hf(0, 0) + 1.6; c.position.set(0, y, 0); const look = F.R.clone().multiplyScalar(10).add(c.position); look.y -= 1.0; c.lookAt(look); follow(L, c);
        const nk = ramp(t, a.nova + 1.5, a.nova + 2.3) * (1 - ramp(t, a.common - 0.2, a.common + 0.4)); cm.userData.setA(1 - nk); nv.scale.setScalar(Math.max(0.001, nk * (1 + 0.4 * Math.sin(t * 6)))); },
      overlay(ctx, lt, dur, t) {
        drawLines(ctx, pos, CAP_L, c, { a: 0.7 }); const h = pj(head, c);
        tag(ctx, 'Or a nova?', W / 2, 150, win(t, a.nova + 1.2, a.common), { size: 40, color: YEL, sub: 'a star suddenly flaring up', t, popAt: a.nova + 1.2 });
        tag(ctx, 'A comet is still the more common reading', W / 2, 150, fadeIn(t, a.common + 0.2), { size: 36, t, popAt: a.common + 0.2 });
        txt(ctx, 'CAPRICORNUS', h.x, h.y + 260, { size: 30, color: '#bcd0ff', font: 'Anton', weight: 400, a: 0.9 });
        illus(ctx, 1);
      } };
  });

  for (let i = 1; i < shots.length; i++) if (!(shots[i].t0 > shots[i - 1].t0 + 1)) throw new Error('part B shot order broken at #' + i + ' t0=' + shots[i].t0);
  for (let i = 0; i < shots.length; i++) shots[i].t1 = i + 1 < shots.length ? shots[i + 1].t0 : END;
  shots[0].t0 = START;
  return shots;
}

export async function config(caps) {
  const START = at(caps, 'what was in the sky') - 0.1;
  const filler = { t0: 0, t1: START, build: async () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); return { scene, camera: cam() }; } };
  return { duration: caps[caps.length - 1].t1 + 1.0, shots: [filler, ...(await partShots(caps))], captions: caps, xfade: 0.4 };
}
