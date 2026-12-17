import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as D from './dec9b_kit.js';
import * as G from './geminids_kit.js';
import { starBall } from './dec9_kit.js';
import { lensSky, glowSprite } from './space_kit.js';
import { fbm } from './titan_kit.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit } = K;
export const CAPS = 'algol';

// "The Demon Star that blinks" (Algol, beta Persei). Mag 2.1 -> 3.4 every 2 d 20 h 49 min (partial eclipse ~10 h, near minimum ~2 h),
// Arabic ra's al-ghul "head of the demon"; John Goodricke (deaf, aged 18) proposed an eclipse in 1783; eclipsing pair B8V (~2.7 Rsun) + K0IV (~3.5 Rsun, dimmer), 0.062 AU apart;
// Cairo Calendar (papyrus Cairo 86637, c. 1244-1163 BC): Jetsu et al. found a ~2.85-day rhythm (some researchers think it's Algol); third star (F1) orbits every ~680 days.
const deg = Math.PI / 180;
const PER = { Mirfak: [51.08, 49.86, 1.8, 0xfff2dc], Algol: [47.04, 40.96, 2.1, 0xdde8ff], zeta: [58.53, 31.88, 2.85], eps: [59.46, 40.01, 2.9, 0xdde8ff], gam: [46.20, 53.51, 2.9, 0xffe8c8], del: [55.73, 47.79, 3.0],
  rho: [46.29, 38.84, 3.4, 0xffb890], eta: [42.67, 55.90, 3.8, 0xffc890], nu: [56.30, 42.58, 3.8], kap: [47.37, 44.86, 3.8], omi: [56.08, 32.29, 3.8], xi: [59.74, 35.79, 4.0], psi: [54.12, 48.19, 4.2] };
const PER_L = [['eta', 'gam'], ['gam', 'Mirfak'], ['Mirfak', 'psi'], ['psi', 'del'], ['del', 'nu'], ['nu', 'eps'], ['eps', 'xi'], ['xi', 'zeta'], ['zeta', 'omi'], ['Mirfak', 'kap'], ['kap', 'Algol'], ['Algol', 'rho']];
const cam = (fov = 40, near = 0.05, far = 9000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
const illus = (ctx, a, y = 1000) => label(ctx, 'ILLUSTRATION', 60, y, { size: 24, align: 'left', alpha: a, bg: 'rgba(0,0,0,0.55)', border: 'rgba(255,255,255,0.4)', pad: 14 });
function txt(ctx, s, x, y, { size = 30, color = '#fff', a = 1, align = 'center', weight = 700, font = 'Inter' } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.font = font === 'Anton' ? `${size}px Anton` : `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore();
}
function panel(ctx, x, y, w, h, a, head = null, headCol = 'rgba(90,140,255,0.9)') {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, 26); ctx.fillStyle = 'rgba(6,8,24,0.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  if (head) { E.roundRect(ctx, x, y, w, 66, 26); ctx.fillStyle = headCol; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 32px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(head, x + w / 2, y + 35); }
  ctx.restore();
}

// ---------- room helpers (from the Star of Bethlehem long-form: Blender sob_b_kepler.glb study) ----------
const gl = {};
async function glb(path) { if (!gl[path]) gl[path] = await E.gltf(path); return gl[path].clone(true); }
let ROOM = null;
function roomEnv() { if (!ROOM) { const pm = new THREE.PMREMGenerator(E.renderer); ROOM = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); } return ROOM; }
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
function enhance(root, rules = [], { shadows = true, env = 1.0 } = {}) {
  const done = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = shadows; o.receiveShadow = shadows;
    const m = o.material; if (!m || done.has(m)) return; done.add(m); m.envMapIntensity = env;
    for (const [re, opt] of rules) if (re.test(m.name)) { if (opt.rough !== undefined) m.roughness = opt.rough; if (opt.metal !== undefined) m.metalness = opt.metal; if (opt.emissiveK !== undefined) m.emissiveIntensity = opt.emissiveK; if (opt.kind !== undefined) detail(m, opt); if (opt.fn) opt.fn(m, o); break; }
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
async function studyRoom() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const sky = G.nightSky({ mw: 0.9, glow: 0.6 }); scene.add(sky);
  const room = await glb('assets/sob_b_kepler.glb');
  enhance(room, [[/wood|floor|frame|tube/, R_WOOD(7, 0.3, 0.12)], [/plaster/, R_STONE(5, 0.14, 0.25)], [/stone/, R_STONE(4, 0.22, 0.5)], [/parchment|pages/, R_STONE(30, 0.12, 0.03)], [/leather/, R_STONE(40, 0.25, 0.08)],
    [/brass|gold/, { metal: 1, rough: 0.28 }], [/flame/, { emissiveK: 1 }], [/glass/, { fn: (m) => { m.transparent = true; m.opacity = 0.18; m.depthWrite = false; } }]], { env: 0.35 });
  scene.add(room); scene.environment = roomEnv(); scene.environmentIntensity = 0.12;
  const flameP = V(0.35, 0.78 + 0.03 + 0.24, -0.55);
  const candle = new THREE.PointLight(0xffa04a, 2.6, 6, 1.6); candle.position.copy(flameP); candle.castShadow = true; candle.shadow.mapSize.set(1024, 1024); candle.shadow.bias = -0.002; scene.add(candle);
  const fl = E.sunSprite(0.35, 0xffb060); fl.material.fog = false; fl.material.opacity = 0.7; fl.position.copy(flameP).add(V(0, 0.015, 0)); scene.add(fl);
  const moon = new THREE.DirectionalLight(0x8aa6ff, 0.9); moon.position.set(-1.5, 3.5, -6); moon.target.position.set(0.2, 0.6, 0.5); scene.add(moon, moon.target); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); Object.assign(moon.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 15 });
  scene.add(new THREE.HemisphereLight(0x4a5a80, 0x1a1008, 0.18));
  const r = E.rng(4); const dp = []; for (let i = 0; i < 260; i++) dp.push(lerp(-0.6, 0.8, r()), lerp(0.6, 2.4, r()), lerp(-1.6, 0.6, r()));
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  const motes = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.012, color: 0xb8c8ff, transparent: true, opacity: 0.5, map: softTex(), depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(motes);
  return { scene, sky, candle, motes };
}

// Algol's brightness (1 = normal, 0.3 = minimum: mag 2.1 -> 3.4 is a factor of ~3.3)
const dip = (t, c, w = 0.7) => 1 - 0.7 * Math.exp(-Math.pow((t - c) / w, 2));

// Perseus in a backyard sky; Algol's sprite tracks a brightness curve
async function perseusSky({ alt = 40, az = 0.3, roll = -0.2, ra0 = 50, dec0 = 44, mw = 0.7, seed = 3, desert = false, algolK = 1 } = {}) {
  let Y;
  if (desert) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.fog = new THREE.FogExp2(0x15110c, 0.0035);
    const dirW = V(Math.sin(az) * Math.cos(alt * deg), Math.sin(alt * deg), -Math.cos(az) * Math.cos(alt * deg));
    const C = K.celestialAt(ra0, dec0, dirW, roll);
    const sky = G.nightSky({ mw: 1.0, glowDir: V(0.2, 0, -1), glowCol: [0.14, 0.1, 0.05] }); scene.add(sky);
    const hf = (x, z) => { const d = Math.hypot(x, z); return (fbm(x * 0.01 + 3, z * 0.01, 4) - 0.5) * lerp(1.5, 18, clamp((d - 30) / 300)) + (fbm(x * 0.06, z * 0.06, 3) - 0.5) * 0.4; };
    const g = await G.nightGround(scene, hf); g.material.color.setRGB(1.25, 0.86, 0.5); g.material.bumpScale = 0.25; g.receiveShadow = true;
    scene.add(new THREE.HemisphereLight(0x6a7cae, 0x3a2c1c, 1.3));
    const star = new THREE.DirectionalLight(0xb8c6f0, 1.6); star.position.set(-60, 45, 40); star.castShadow = true; star.shadow.mapSize.set(2048, 2048); Object.assign(star.shadow.camera, { left: -300, right: 300, top: 300, bottom: -300, near: 1, far: 1500 }); star.target.position.set(0, 0, -250); scene.add(star, star.target);
    // the pyramids: four-sided limestone masses on the dunes, far away
    const stoneM = new THREE.MeshStandardMaterial({ color: 0xc4a77a, roughness: 0.95 }); detail(stoneM, { kind: 2, freq: 0.6, amp: 0.35, bump: 0.8 });
    for (const [x, z, s] of [[-60, -230, 1.0], [40, -330, 0.85], [130, -420, 0.55]]) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(70 * s, 92 * s, 4, 12), stoneM); p.rotation.y = Math.PI / 4 + 0.15; p.position.set(x, hf(x, z) + 46 * s - 3, z); p.castShadow = p.receiveShadow = true; scene.add(p);
    }
    const sky2 = new THREE.Group(); scene.add(sky2);
    Y = { scene, C, hf, sky, sky2, follow(c) { sky.position.copy(c.position); sky2.position.copy(c.position); } };
  } else Y = await K.backyard({ ra0, dec0, alt, az, roll, mw, seed, glowDir: V(0.5, 0, -0.85) });
  const S = K.namedStars(Y.C, PER, { size: 9 }); Y.sky2.add(S);
  const ple = K.fuzzSprite(Y.C, 56.75, 24.12, { size: 22, color: 'rgba(190,215,255,0.9)', mid: 'rgba(120,160,255,0.25)', op: 0.55 }); Y.sky2.add(ple);
  const algol = S.userData.spr.Algol; const base = algol.scale.x * algolK;
  return { ...Y, S, setB(b) { algol.scale.setScalar(base * (0.45 + 0.55 * b)); algol.material.opacity = 0.35 + 0.65 * b; } };
}
const lookSky = (c, Y, fov, target) => { const p = V(0, Y.hf(0, 0) + 1.6, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.clone().add(target)); Y.follow(c); };

// eclipsing pair geometry (scene units ~ solar radii / 2.7): A (bright, blue-white) + B (dimmer, bigger, orange)
const RA_ = 1.0, RB_ = 1.28, aA = 0.9, aB = 4.05;
function pairPos(ph, incl = 0.07) { const x = Math.cos(ph), z = Math.sin(ph); const rot = (v) => v.applyAxisAngle(V(1, 0, 0), incl);
  return { A: rot(V(-x * aA, 0, -z * aA)), B: rot(V(x * aB, 0, z * aB)) }; }
// fraction of A's disk hidden by B (B in front), seen from the camera
function hidden(A, B, c) {
  const toC = c.position.clone(); const dA = A.distanceTo(toC), dB = B.distanceTo(toC); if (dB > dA) return 0;
  const pa = project(A, c), pb = project(B, c); const k = H / (2 * Math.tan(c.fov * deg / 2));
  const ra = RA_ / dA * k, rb = RB_ / dB * k; const d = Math.hypot(pa.x - pb.x, pa.y - pb.y);
  if (d >= ra + rb) return 0; if (d <= rb - ra) return 1;
  const r = ra, R = rb; const a1 = r * r * Math.acos(clamp((d * d + r * r - R * R) / (2 * d * r), -1, 1)) + R * R * Math.acos(clamp((d * d + R * R - r * r) / (2 * d * R), -1, 1)) - 0.5 * Math.sqrt(Math.max(0, (-d + r + R) * (d + r - R) * (d - r + R) * (d + r + R)));
  return clamp(a1 / (Math.PI * r * r));
}

export async function config(caps) {
  const T = K.finder(caps);
  const tDims = T('dims'), tClock = T('like clockwork.'), tPeople = T('and people'), tDemon = T('the demon star.'), tCalled = T("it's called"), tPerseus = T('perseus.'), tName = T('the name comes'), tHead = T('head of the demon.'),
    tMost = T('most of the'), tEvery = T('but every 2'), t20 = T('20 hours'), t49 = T('and 49'), tFades = T('it fades.'), tLoses = T('it loses'), tHalf = T('half its'), tBack = T('comes right back.'), tWhat = T('so what in'),
    t1783 = T('in 1783'), tAge = T('18-year-old'), tJohn = T('john goodricke'), tDeaf = T('who was deaf'), tGuess = T('had a guess.'), tSomething = T('something was'), tRight = T('and he was right.'), tTwo = T('is actually two'),
    tDimmer = T('when the dimmer'), tEclipse = T('we get an'), tSide = T("we're just"), tWilder = T('and it gets a'), tSome = T('some researchers'), tEgypt = T('think ancient'), t3000 = T('more than 3,000'), tCal = T('on a calendar'), tLucky = T('of lucky'),
    tOh = T('oh'), tThird = T('third star'), tFind = T('find perseus'), tCheck = T('check on algol'), tWatch = T('and watch'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const BOXES = [0];
  const B = (x) => { BOXES.push(+x.toFixed(3)); return x; };
  const shots = [];

  // A + B. Hook: Perseus over a backyard; Algol visibly fades and returns; name, constellation, meaning
  const bAlgol = B(tCalled + 0.4), bPer = B(tPerseus - 0.05), bName = B(tName + 0.1);
  shots.push({ t0: 0, t1: tMost - 0.1, build: async () => {
    const Y = await perseusSky({}); const c = cam(50);
    const bri = (t) => dip(t, 2.6, 0.55);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); lookSky(c, Y, lerp(44, 36, k), Y.C.dir(lerp(48.5, 48, k), lerp(45.5, 46.5, k)).multiplyScalar(10)); Y.setB(bri(t)); },
      overlay(ctx, lt, dur, t) {
        const P = Y.S.userData.pos; const pa = K.projectSky(P.Algol, c);
        K.ring(ctx, pa, 46 + 5 * Math.sin(t * 4), ramp(t, 0.6, 1.0), GOLD, [10, 8]);
        bigText(ctx, 'THE DEMON STAR', W / 2, 1110, { size: 118, color: '#FF7A6A', alpha: ramp(t, tDemon - 0.05, tDemon + 0.15) * (1 - ramp(t, bAlgol - 0.3, bAlgol - 0.1)), pop: pop(t, tDemon - 0.05), glow: 'rgba(255,90,70,0.5)' });
        tag(ctx, 'Algol', pa.x + 150, pa.y, ramp(t, bAlgol, bAlgol + 0.3), { size: 40, pop: pop(t, bAlgol), sub: 'Beta Persei' });
        K.constLines(ctx, c, P, PER_L, ramp(t, bPer - 0.2, bPer + 0.4) * 0.8);
        const pm = K.projectSky(P.Mirfak, c); tag(ctx, 'Perseus', pm.x + 40, pm.y - 90, ramp(t, bPer, bPer + 0.3), { size: 34, pop: pop(t, bPer) });
        const aN = ramp(t, bName, bName + 0.3);
        panel(ctx, 140, 400, 800, 210, aN, 'FROM ARABIC', 'rgba(255,110,90,0.88)');
        txt(ctx, 'raʾs al-ghūl', W / 2, 510, { size: 50, a: aN, weight: 800 });
        txt(ctx, '“the head of the demon”', W / 2, 570, { size: 34, a: aN * ramp(t, tHead - 0.1, tHead + 0.2), color: GOLD });
        credit(ctx, 'Illustration · evening sky, December');
      } };
  } });

  // C. Like clockwork: Algol fades for a few hours every 2 d 20 h 49 min (telephoto + light curve)
  const bPeriod = B(tEvery - 0.05);
  shots.push({ t0: tMost - 0.1, t1: tWhat - 0.1, build: async () => {
    const Y = await perseusSky({ seed: 5, algolK: 1.8 }); const c = cam(16);
    const bri = (t) => t < tFades - 0.2 ? 1 : (t < tBack - 0.2 ? lerp(1, 0.3, ease((t - tFades + 0.2) / 1.6)) : lerp(0.3, 1, ease((t - tBack + 0.2) / 1.0)));
    return { scene: Y.scene, camera: c, bloom: [0.85, 0.55, 0.4], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); lookSky(c, Y, lerp(18, 12, k), Y.C.dir(47.6, 41.6).multiplyScalar(10)); Y.setB(bri(t)); },
      overlay(ctx, lt, dur, t) {
        const P = Y.S.userData.pos; const pa = K.projectSky(P.Algol, c);
        tag(ctx, 'Algol', pa.x, pa.y - 120, 1, { size: 34 });
        tag(ctx, 'Most of the time: a pretty bright star', W / 2, 470, ramp(t, tMost + 0.2, tMost + 0.5) * (1 - ramp(t, bPeriod - 0.3, bPeriod - 0.1)), { size: 34 });
        const aP = ramp(t, bPeriod, bPeriod + 0.3);
        panel(ctx, 120, 400, 840, 180, aP, null);
        txt(ctx, 'EVERY', W / 2, 445, { size: 30, a: aP, color: 'rgba(220,228,255,0.9)', weight: 800 });
        txt(ctx, `2 DAYS${t > t20 - 0.1 ? ' · 20 HRS' : ''}${t > t49 - 0.1 ? ' · 49 MIN' : ''}`, W / 2, 515, { size: 66, a: aP, font: 'Anton', color: GOLD });
        bigText(ctx, 'IT FADES', W / 2, 1160, { size: 120, color: '#9FB4FF', alpha: ramp(t, tFades - 0.05, tFades + 0.15) * (1 - ramp(t, tLoses - 0.25, tLoses - 0.05)), pop: pop(t, tFades - 0.05) });
        bigText(ctx, '>½ ITS LIGHT GONE', W / 2, 1160, { size: 96, color: GOLD, alpha: ramp(t, tHalf - 0.1, tHalf + 0.1) * (1 - ramp(t, tBack - 0.25, tBack - 0.05)), pop: pop(t, tHalf - 0.1), glow: GLOW });
        tag(ctx, 'magnitude 2.1 → 3.4 for a few hours', W / 2, 1255, ramp(t, tHalf + 0.5, tHalf + 0.8) * (1 - ramp(t, tBack - 0.25, tBack - 0.05)), { size: 32, bg: 'rgba(8,12,30,0.6)' });
        bigText(ctx, '…THEN BACK', W / 2, 1160, { size: 120, color: '#fff', alpha: ramp(t, tBack - 0.05, tBack + 0.15), pop: pop(t, tBack - 0.05) });
        // brightness curve, drawn as the night goes on
        const a = ramp(t, tFades - 0.6, tFades - 0.3);
        if (a > 0.01) { const x0 = 110, w0 = 860, y0 = 1490, h0 = 170; D.card(ctx, x0 - 30, y0 - 70, w0 + 60, h0 + 100, a * 0.95); D.text(ctx, "Algol's brightness", W / 2, y0 - 30, { size: 28, a, weight: 700, color: 'rgba(220,228,255,0.9)' });
          const p = clamp((t - tFades + 0.6) / (tBack + 1.2 - tFades + 0.6)); ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.shadowColor = GOLD; ctx.shadowBlur = 12; ctx.beginPath();
          for (let i = 0; i <= 200 * p; i++) { const u = i / 200; const tt = lerp(tFades - 0.6, tBack + 1.2, u); const yy = y0 + 20 + (1 - bri(tt)) / 0.7 * (h0 - 40); i ? ctx.lineTo(x0 + u * w0, yy) : ctx.moveTo(x0 + u * w0, yy); } ctx.stroke(); ctx.restore(); }
        credit(ctx, 'Illustration · real change shown sped up');
      } };
  } });

  // D. 1783: an 18-year-old deaf astronomer has a guess (candle-lit study by a window)
  const bJohn = B(tJohn - 0.05);
  shots.push({ t0: tWhat - 0.1, t1: tSomething - 0.1, build: async () => {
    const R = await studyRoom(); const c = cam(52, 0.02, 4000);
    return { scene: R.scene, camera: c, bloom: [0.7, 0.5, 0.75], exposure: 1.25,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-1.1, -0.5, k), lerp(1.5, 1.32, k), lerp(2.25, 1.7, k)); c.lookAt(lerp(-0.15, 0.05, k), lerp(1.15, 0.95, k), -0.4); R.sky.position.copy(c.position);
        R.candle.intensity = 2.6 * (1 + 0.06 * Math.sin(t * 13) + 0.04 * Math.sin(t * 31)); R.motes.rotation.y = lt * 0.01; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'SO WHAT’S GOING ON?', W / 2, 1060, { size: 104, color: '#fff', alpha: ramp(t, tWhat, tWhat + 0.2) * (1 - ramp(t, t1783 - 0.25, t1783 - 0.05)), pop: pop(t, tWhat) });
        bigText(ctx, '1783', W / 2, 980, { size: 150, color: GOLD, alpha: ramp(t, t1783 - 0.05, t1783 + 0.15), pop: pop(t, t1783 - 0.05), glow: GLOW });
        const aJ = ramp(t, bJohn, bJohn + 0.3);
        tag(ctx, 'John Goodricke', W / 2, 1120, aJ, { size: 46, pop: pop(t, bJohn), sub: t > tDeaf - 0.1 ? 'age 18 · deaf since childhood' : 'age 18' });
        tag(ctx, 'He had a guess…', W / 2, 640, ramp(t, tGuess, tGuess + 0.3), { size: 40 });
        illus(ctx, 1);
      } };
  } });

  // E. "Something was passing in front of it" -> he was right: two stars, the dimmer one eclipses the brighter one; we see it edge-on
  const bEdge = B(tSide - 0.05);
  shots.push({ t0: tSomething - 0.1, t1: tWilder - 0.1, build: async () => {
    const scene = new THREE.Scene(); const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = 0.5; scene.add(L.mesh);
    const A = starBall(RA_, { hot: [0.85, 0.92, 1.0], cool: [0.45, 0.6, 1.0], gain: 1.9, glow: [190, 215, 255], atm: 0x9fc4ff }); scene.add(A);
    const Bs = starBall(RB_, { hot: [1.0, 0.72, 0.42], cool: [0.75, 0.3, 0.08], gain: 0.75, cells: 3.4, glow: [255, 170, 100], atm: 0xff9a50 }); scene.add(Bs);
    Bs.userData.halo.material.opacity = 0.4;
    const c = cam(34, 0.05, 4000);
    // orbit phase: B passes in front of A at ph = -PI/2 (B toward +z camera side)... B at z>0 is in front
    const ph = (t) => { const tt = t - tSomething; if (t < tTwo) return Math.PI * 0.95; return Math.PI * 0.95 + (t - tTwo) * 0.75; };
    const curve = (t) => { const { A: pa, B: pb } = pairPos(ph(t)); return 1 - 0.7 * hidden(pa, pb, c); };
    return { scene, camera: c, bloom: [0.7, 0.55, 0.55], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(1.5, 0, k), lerp(0.9, 0.35, k), lerp(17, 15, k)); c.lookAt(0, 0, 0); L.mesh.position.copy(c.position);
        const { A: pa, B: pb } = pairPos(ph(t)); A.position.copy(pa); Bs.position.copy(pb); A.userData.uni.t.value = lt; Bs.userData.uni.t.value = lt; A.rotation.y = lt * 0.1; Bs.rotation.y = lt * 0.08;
        // hide B before "he was right" (only a mystery shadow shape at first)
        Bs.visible = t > tRight - 0.4; },
      overlay(ctx, lt, dur, t) {
        illus(ctx, 1);
        if (t < tRight - 0.2) { const pa = project(A.position, c); const a = ramp(t, tSomething + 0.3, tSomething + 0.6); const x = pa.x + lerp(260, -40, ease((t - tSomething) / 1.6));
          ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,0.92)'; ctx.beginPath(); ctx.arc(x, pa.y, 120, 0, 7); ctx.fill(); ctx.restore();
          bigText(ctx, '?', x, pa.y + 50, { size: 160, color: GOLD, alpha: a, glow: GLOW }); }
        bigText(ctx, 'HE WAS RIGHT', W / 2, 1060, { size: 120, color: '#7CFF8A', alpha: ramp(t, tRight - 0.05, tRight + 0.15) * (1 - ramp(t, tTwo - 0.25, tTwo - 0.05)), pop: pop(t, tRight - 0.05), glow: 'rgba(120,255,140,0.45)' });
        bigText(ctx, 'TWO STARS', W / 2, 1060, { size: 130, color: GOLD, alpha: ramp(t, tTwo - 0.05, tTwo + 0.15) * (1 - ramp(t, tDimmer - 0.25, tDimmer - 0.05)), pop: pop(t, tTwo - 0.05), glow: GLOW });
        const pA = project(A.position, c), pB = project(Bs.position, c); const aL = ramp(t, tDimmer, tDimmer + 0.3);
        if (Bs.position.z < 0 || hidden(A.position, Bs.position, c) < 0.05) { tag(ctx, 'brighter', pA.x, pA.y - 130, aL, { size: 30, bg: 'rgba(8,12,30,0.6)' }); }
        tag(ctx, 'dimmer', pB.x, pB.y + 150, aL * (Bs.position.z > 0 ? 0 : 1), { size: 30, bg: 'rgba(8,12,30,0.6)' });
        bigText(ctx, 'ECLIPSE!', W / 2, 1060, { size: 130, color: GOLD, alpha: ramp(t, tEclipse + 0.4, tEclipse + 0.6) * (1 - ramp(t, bEdge - 0.25, bEdge - 0.05)), pop: pop(t, tEclipse + 0.4), glow: GLOW });
        tag(ctx, 'We see the orbit edge-on', W / 2, 1060, ramp(t, bEdge, bEdge + 0.3), { size: 42, pop: pop(t, bEdge), sub: 'from Earth, side view' });
        // live light curve
        const a = ramp(t, tDimmer - 0.6, tDimmer - 0.3);
        if (a > 0.01) { const x0 = 110, w0 = 860, y0 = 470, h0 = 150, span = 6; D.card(ctx, x0 - 30, y0 - 70, w0 + 60, h0 + 100, a * 0.95); D.text(ctx, 'brightness we see', W / 2, y0 - 30, { size: 28, a, weight: 700, color: 'rgba(220,228,255,0.9)' });
          ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.shadowColor = GOLD; ctx.shadowBlur = 12; ctx.beginPath();
          for (let i = 0; i <= 160; i++) { const u = i / 160; const tt = t - span + u * span; if (tt < tDimmer - 0.6) continue; const yy = y0 + 20 + (1 - curve(tt)) / 0.7 * (h0 - 40); ctx.lineTo(x0 + u * w0, yy); } ctx.stroke(); ctx.restore(); }
      } };
  } });

  // F. Ancient Egypt: pyramids under Perseus + the Cairo Calendar of lucky and unlucky days
  const bCal = B(tCal - 0.05);
  shots.push({ t0: tWilder - 0.1, t1: tOh - 0.1, build: async () => {
    const Y = await perseusSky({ desert: true, alt: 34, az: 0.15, roll: -0.15, ra0: 49, dec0: 42 }); const c = cam(56);
    const bri = (t) => dip(t, tEgypt + 2.0, 0.8);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.5, 0.45], exposure: 1.2,
      update(lt, dur, t) { const k = ease(lt / dur); const p = V(lerp(-6, 4, k), Y.hf(0, 0) + 1.7, lerp(40, 20, k)); c.position.copy(p); c.fov = 56; c.updateProjectionMatrix(); c.lookAt(p.clone().add(Y.C.dir(49, 40).multiplyScalar(10)).add(V(0, -2.6, 0))); Y.follow(c); Y.setB(bri(t)); },
      overlay(ctx, lt, dur, t) {
        const pa = K.projectSky(Y.S.userData.pos.Algol, c); K.ring(ctx, pa, 40, ramp(t, tEgypt, tEgypt + 0.3), GOLD, [10, 8]); tag(ctx, 'Algol', pa.x, pa.y - 80, ramp(t, tEgypt, tEgypt + 0.3), { size: 30, bg: 'rgba(8,12,30,0.6)' });
        tag(ctx, 'Some researchers think…', W / 2, 1100, ramp(t, tSome, tSome + 0.3) * (1 - ramp(t, t3000 - 0.25, t3000 - 0.05)), { size: 38 });
        bigText(ctx, '3,000+ YEARS AGO', W / 2, 1080, { size: 104, color: GOLD, alpha: ramp(t, t3000 - 0.05, t3000 + 0.15) * (1 - ramp(t, bCal - 0.25, bCal - 0.05)), pop: pop(t, t3000 - 0.05), glow: GLOW });
        const aC = ramp(t, bCal, bCal + 0.3);
        panel(ctx, 110, 860, 860, 330, aC, 'CAIRO CALENDAR · c. 1244–1163 BC', 'rgba(205,150,60,0.92)');
        for (let i = 0; i < 12; i++) { const x = 175 + i * 66, y = 985; const good = [1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0][i]; const a = aC * ramp(t, bCal + 0.2 + i * 0.07, bCal + 0.4 + i * 0.07);
          ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = good ? 'rgba(124,255,138,0.2)' : 'rgba(255,90,90,0.22)'; ctx.strokeStyle = good ? '#7CFF8A' : '#FF6A6A'; ctx.lineWidth = 3; E.roundRect(ctx, x - 26, y - 30, 52, 60, 10); ctx.fill(); ctx.stroke();
          ctx.font = '800 32px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = good ? '#7CFF8A' : '#FF6A6A'; ctx.fillText(good ? '✓' : '✗', x, y + 2); ctx.restore(); }
        txt(ctx, 'a list of lucky ✓ and unlucky ✗ days', W / 2, 1065, { size: 30, a: aC * ramp(t, tLucky, tLucky + 0.3), color: 'rgba(220,228,255,0.92)' });
        txt(ctx, 'Study found a ~2.85-day rhythm in it · Algol: 2.87', W / 2, 1125, { size: 26, a: aC * ramp(t, tLucky + 1.0, tLucky + 1.3), color: GOLD, weight: 800 });
        credit(ctx, 'Illustration · calendar pattern not real data');
      } };
  } });

  // G. A third star: the close pair is circled by a third star every ~680 days
  const bThird = B(tThird - 0.05);
  shots.push({ t0: tOh - 0.1, t1: tFind - 0.1, build: async () => {
    const scene = new THREE.Scene(); const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = 0.5; scene.add(L.mesh);
    const A = starBall(RA_, { hot: [0.85, 0.92, 1.0], cool: [0.45, 0.6, 1.0], gain: 1.9, glow: [190, 215, 255], atm: 0x9fc4ff }); scene.add(A);
    const Bs = starBall(RB_, { hot: [1.0, 0.72, 0.42], cool: [0.75, 0.3, 0.08], gain: 0.75, cells: 3.4, glow: [255, 170, 100], atm: 0xff9a50 }); scene.add(Bs); Bs.userData.halo.material.opacity = 0.4;
    const Cs = starBall(1.1, { hot: [1.0, 0.97, 0.85], cool: [0.95, 0.75, 0.35], gain: 1.5, glow: [255, 240, 200], atm: 0xffe6a0 }); scene.add(Cs);
    const RC = 38; const ringM = new THREE.Mesh(new THREE.RingGeometry(RC - 0.1, RC + 0.1, 256), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); ringM.rotation.x = -Math.PI / 2 + 0.25; scene.add(ringM);
    const c = cam(40, 0.05, 4000);
    return { scene, camera: c, bloom: [0.7, 0.55, 0.55], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); const r = lerp(22, 100, ease(clamp((t - tOh) / 1.8))); c.position.set(0, r * 0.35, r); c.lookAt(lerp(0, 14, ease(clamp((t - tOh) / 1.8))), 0, lerp(0, -8, ease(clamp((t - tOh) / 1.8)))); L.mesh.position.copy(c.position);
        const { A: pa, B: pb } = pairPos(0.2 + lt * 0.5, 0.0); A.position.copy(pa); Bs.position.copy(pb); const a = 0.35 + lt * 0.05; Cs.position.set(Math.cos(a) * RC, 0, -Math.sin(a) * RC).applyAxisAngle(V(1, 0, 0), 0.25);
        for (const s of [A, Bs, Cs]) s.userData.uni.t.value = lt; },
      overlay(ctx, lt, dur, t) {
        illus(ctx, 1);
        const pc = project(Cs.position, c); const aT = ramp(t, bThird, bThird + 0.3);
        tag(ctx, 'A third star', pc.x, pc.y - 110, aT, { size: 40, pop: pop(t, bThird), sub: 'circles the pair every ~680 days' });
        const pp = project(V(0, 0, 0), c); tag(ctx, 'the eclipsing pair', pp.x, pp.y + 110, aT, { size: 28, bg: 'rgba(8,12,30,0.6)' });
      } };
  } });

  // H. Ending: find Perseus, check Algol a few nights in a row, watch it blink
  const bLook = B(tFind - 0.05);
  shots.push({ t0: tFind - 0.1, t1: tEnd, build: async () => {
    const Y = await perseusSky({ seed: 7, alt: 44 }); const c = cam(54);
    const bri = (t) => dip(t, tWatch + 1.0, 0.45);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); lookSky(c, Y, lerp(54, 40, k), Y.C.dir(lerp(52, 48, k), lerp(46, 42, k)).multiplyScalar(10).add(V(0, lerp(-3.0, -1.6, k), 0))); Y.setB(bri(t)); },
      overlay(ctx, lt, dur, t) {
        const P = Y.S.userData.pos; K.constLines(ctx, c, P, PER_L, 0.8); const pa = K.projectSky(P.Algol, c); K.ring(ctx, pa, 44 + 5 * Math.sin(t * 4), ramp(t, tCheck - 0.2, tCheck + 0.1), GOLD, [10, 8]);
        const pm = K.projectSky(P.Mirfak, c); tag(ctx, 'Perseus', pm.x + 40, pm.y - 80, 1, { size: 32 });
        const a = ramp(t, bLook, bLook + 0.3);
        panel(ctx, 150, 930, 780, 170, a, null);
        txt(ctx, 'FIND PERSEUS', W / 2, 990, { size: 60, a, font: 'Anton', color: GOLD });
        txt(ctx, 'high in the sky after dark · check a few nights', W / 2, 1058, { size: 28, a, color: 'rgba(220,228,255,0.9)' });
        credit(ctx, 'Illustration · evening sky, December');
      } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'This star *blinks*\nevery few days', xfade: 0.3 };
}
