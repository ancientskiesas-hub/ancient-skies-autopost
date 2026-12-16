import * as E from '../engine.js';
import { lensSky } from './space_kit.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
import { dotTex } from './dec9b_kit.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'planet_x2';

// "There might be a second Earth hiding past Neptune" — Planet X2 (Lykawka & Horner, MNRAS, Dec 2026).
// All planet views are illustrations (nobody has seen it); the Rubin set is a Blender model, labelled.
const W = E.W, H = E.H, GOLD = '#FFD84D', ICE = '#9fd8ff';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tag = (ctx, s, x, y, a, opt = {}) => label(ctx, s, x, y, { size: 42, alpha: a, ...opt });
const pop = (t, t0, d = 0.3) => 0.86 + 0.14 * easeOut((t - t0) / d);
const cam = (fov = 38, near = 0.05, far = 60000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
const fadeIn = (t, t0, d = 0.3) => ramp(t, t0, t0 + d);
const win = (t, a, b, d = 0.3) => ramp(t, a, a + d) * (1 - ramp(t, b - d, b));
function note(ctx, s, a = 1) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.8; ctx.font = '600 24px Inter'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, 40, H - 44); ctx.restore(); }
async function sky(scene, gain = 0.85) { const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = gain; scene.add(L.mesh); return L; }

// ---------- procedural frozen world (equirect canvas: ice plains, tholin patches, ridges, craters) ----------
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return lerp(lerp(a, b, fx), lerp(c, d, fx), fy); }
function fbm3(x, y, z, oct = 6) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * (vnoise(x * f + z * 1.7, y * f - z * 0.9) * 0.5 + vnoise(y * f + 3.1, z * f + x * 0.3) * 0.5); f *= 2.02; a *= 0.5; } return s; }
let ICE_TEX = null;
function iceTextures() {
  if (ICE_TEX) return ICE_TEX;
  const w = 1536, h = 768; const cc = document.createElement('canvas'); cc.width = w; cc.height = h; const bc = document.createElement('canvas'); bc.width = w; bc.height = h;
  const ci = cc.getContext('2d').createImageData(w, h), bi = bc.getContext('2d').createImageData(w, h);
  const r = E.rng(17); const craters = Array.from({ length: 140 }, () => ({ lon: r() * 6.283, lat: Math.asin(r() * 2 - 1), rad: 0.015 + Math.pow(r(), 3) * 0.12 }));
  for (let j = 0; j < h; j++) { const lat = (0.5 - j / h) * Math.PI; for (let i = 0; i < w; i++) { const lon = i / w * Math.PI * 2;
    const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
    const n1 = fbm3(x * 2.2 + 5, y * 2.2, z * 2.2, 5), n2 = fbm3(x * 9 + 1, y * 9, z * 9, 4), n3 = fbm3(x * 26 + 4, y * 26, z * 26, 3), rid = 1 - Math.abs(fbm3(x * 4 + 9, y * 4, z * 4, 4) * 2 - 1);
    let hgt = n1 * 0.5 + n2 * 0.28 + n3 * 0.12 + Math.pow(rid, 5) * 0.3; let crat = 0;
    for (const c of craters) { const d = Math.acos(clamp(Math.sin(lat) * Math.sin(c.lat) + Math.cos(lat) * Math.cos(c.lat) * Math.cos(lon - c.lon), -1, 1)) / c.rad; if (d < 1.5) { const v = d < 1 ? -0.3 * (1 - d * d) : 0.14 * Math.max(0, 1 - (d - 1) / 0.5); hgt += v; crat += v; } }
    const tn = fbm3(x * 2.6 + 2, y * 2.6 + 7, z * 2.6, 5) + (n2 - 0.5) * 0.35;
    const thol = smooth((tn - 0.52) / 0.2) * 0.8, polar = smooth((Math.abs(y) - 0.6) / 0.3);
    const mott = 0.8 + 0.22 * n2 + 0.12 * n3;
    let R = lerp(0.8, 0.52, thol) * mott, G = lerp(0.83, 0.43, thol) * mott, B = lerp(0.88, 0.36, thol) * mott;
    const blue = smooth((fbm3(x * 5 + 3, y * 5, z * 5 + 2, 3) - 0.55) / 0.15) * (1 - thol) * 0.5; R = lerp(R, 0.66, blue); G = lerp(G, 0.78, blue); B = lerp(B, 0.92, blue);
    R = lerp(R, 0.94, polar); G = lerp(G, 0.96, polar); B = lerp(B, 0.99, polar);
    const crack = Math.pow(rid, 22) * 0.07; R *= 1 - crack; G *= 1 - crack; B *= 1 - crack * 0.7;
    R *= 1 + crat * 0.6; G *= 1 + crat * 0.6; B *= 1 + crat * 0.55;
    const k = (j * w + i) * 4; ci.data[k] = 255 * clamp(R); ci.data[k + 1] = 255 * clamp(G); ci.data[k + 2] = 255 * clamp(B); ci.data[k + 3] = 255;
    const hv = 255 * clamp(hgt); bi.data[k] = bi.data[k + 1] = bi.data[k + 2] = hv; bi.data[k + 3] = 255; } }
  cc.getContext('2d').putImageData(ci, 0, 0); bc.getContext('2d').putImageData(bi, 0, 0);
  const map = new THREE.CanvasTexture(cc); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(bc); bump.anisotropy = 8;
  ICE_TEX = { map, bump }; return ICE_TEX;
}
function icePlanet(radius = 1) {
  const { map, bump } = iceTextures();
  const m = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: 0.62, metalness: 0.0 });
  const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.SphereGeometry(radius, 160, 96), m); g.add(s);
  const atm = E.atmosphere(radius * 1.015, 0x9fc8ff, 4.0, 0.35, true); g.add(atm);
  g.userData.mesh = s; return g;
}
function farSun(size, pos) { const g = new THREE.Group(); g.add(glowSprite(size, 'rgba(255,255,250,1)', 'rgba(255,225,170,0.5)')); g.add(glowSprite(size * 5, 'rgba(255,240,210,0.25)', 'rgba(255,200,140,0.05)')); g.position.copy(pos); return g; }
function sunLight(scene, dir, k = 3.0) { const L = new THREE.DirectionalLight(0xfff1de, k); L.position.copy(dir).multiplyScalar(60); scene.add(L); return L; }

// ---------- orbit drawing helpers (2D, projected) ----------
function ellipsePts(a, e, { rotY = 0, tilt = 0, n = 256, cx = 0 } = {}) {
  const b = a * Math.sqrt(1 - e * e), c = a * e; const M = new THREE.Matrix4().makeRotationY(rotY).multiply(new THREE.Matrix4().makeRotationX(tilt)); const pts = [];
  for (let i = 0; i <= n; i++) { const th = i / n * Math.PI * 2; pts.push(V(Math.cos(th) * a - c + cx, 0, Math.sin(th) * b).applyMatrix4(M)); }
  return pts;
}
function strokePts(ctx, pts, c, { color = 'rgba(160,190,255,0.8)', width = 3, alpha = 1, prog = 1, glow = null, dash = null } = {}) {
  if (alpha <= 0.01) return; const n = Math.max(2, Math.floor(pts.length * clamp(prog)));
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = ctx.lineCap = 'round'; if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 16; } if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); let started = false;
  for (let i = 0; i < n; i++) { const p = pts[i].clone().project(c); if (p.z > 1) { started = false; continue; } const x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * H; if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y); }
  ctx.stroke(); ctx.restore();
}
const P2 = (v, c) => project(v, c);
function planetDot(ctx, p, r, color, a = 1) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); ctx.restore(); }
function counter(ctx, s, x, y, a, size = 96, color = GOLD) { bigText(ctx, s, x, y, { size, color, alpha: a, glow: 'rgba(255,200,80,0.45)' }); }

export async function config(caps) {
  const A = (() => { const ws = []; for (const c of caps) for (const w of c.words) ws.push({ w: w.w.toLowerCase().replace(/[’]/g, "'").replace(/[.,?!]/g, ''), t: w.t });
    return (p, after = -1) => { const q = p.toLowerCase().replace(/[.,?!]/g, '').split(/\s+/); for (let i = 0; i < ws.length; i++) { if (ws[i].t < after) continue; let ok = true; for (let j = 0; j < q.length; j++) if (!ws[i + j] || ws[i + j].w !== q[j]) { ok = false; break; } if (ok) return ws[i].t; } throw new Error('phrase not found: ' + p); }; })();
  const tKnow = A('and i know'), tStudy = A('a study just'), tWorld = A('a world'), tMass = A('to 2 times'), tCirc = A('could be circling'), tNep = A('out past neptune'),
    tWhy = A("so why haven't"), tFar = A('be ridiculously'), t350 = A('something like 350'), t500 = A('to 500'), tTimes = A('times further'),
    tOut = A('and out there'), tDark = A("it'd be dark"), tFroz = A('frozen'), tFaint = A('faint'),
    tThing = A("and here's the thing"), tNobody = A('nobody', 34), tTele = A('with a telescope'), tHow = A('however'), tSim = A('have simulated'), t45 = A('45'), tHist = A('solar system history'),
    tWeird = A('and the weird'), tIcy = A('of icy objects'), tMore = A('made a lot more'), tOne = A('sense with one'),
    tNot = A('but this is'), tNine = A('not planet nine'), tHeavy = A('for a much heavier'), tSmall = A('this one is smaller'), tCall = A("and they're calling"), tX2 = A('x2'),
    tSoon = A('and we might'), tGiant = A('a giant new'), tChile = A('in chile'), tVera = A('the vera'), tScan = A('is built to scan'), tWhole = A('the whole sky'),
    tProve = A('and it could'), tReal = A('thing is real'), tIsnt = A("or that it isn't"), tFollow = A('follow along');
  const tEnd = caps[caps.length - 1].t1 + 0.45;
  const shots = []; const sfx = []; const box = (t) => sfx.push(+t.toFixed(2));

  // ---------- A. Hook: a frozen world lit by a Sun that's just a bright star ----------
  shots.push({ t0: 0, t1: tKnow - 0.05, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.95); const c = cam(32);
    const sunDir = V(-0.85, 0.28, 0.45).normalize();
    const p = icePlanet(1); scene.add(p); scene.add(new THREE.AmbientLight(0x1a2234, 0.25)); sunLight(scene, sunDir, 2.6);
    const sun = farSun(14, sunDir.clone().multiplyScalar(900)); scene.add(sun);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.78], exposure: 1.0,
      update(lt) { const k = ease(lt / 5.2); c.position.set(lerp(1.9, 1.2, k), lerp(0.55, 0.35, k), lerp(4.9, 3.9, k)); c.lookAt(lerp(0.25, 0.1, k), lerp(0.25, 0.1, k), 0); p.rotation.y = 1.2 + lt * 0.045; },
      overlay(ctx, lt, dur, t) {
        const ps = P2(V(0, 0, 0), c); const a = fadeIn(t, 1.0, 0.4) * (1 - ramp(lt, dur - 0.3, dur));
        tag(ctx, 'Earth-sized?', ps.x, 1110, a * fadeIn(t, 1.2), { size: 46, color: ICE, pop: pop(t, 1.2) });
        const sp = P2(sun.position, c); if (sp.vis && sp.x > 0 && sp.x < W) tag(ctx, 'the Sun', sp.x + 10, sp.y + 70, a * fadeIn(t, 2.4), { size: 30, bg: null, border: null });
        note(ctx, 'Illustration', 0.9);
      } };
  } });
  box(0.05);

  // ---------- B. "Why do we think there's another planet?" — a search reticle sweeping a dark sky ----------
  shots.push({ t0: tKnow - 0.05, t1: tStudy - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 1.0); const c = cam(26);
    return { scene, camera: c, bloom: [0.6, 0.5, 0.8], exposure: 1.0,
      update(lt) { c.position.set(0, 0, 0); c.rotation.set(0.1 + lt * 0.01, 0.4 - lt * 0.035, 0); },
      overlay(ctx, lt, dur, t) {
        const r = E.rng(9); const k = lt / dur;
        const tx = lerp(260, 760, smooth(k * 1.3 % 1)), ty = lerp(560, 1060, smooth((k * 0.9 + 0.2) % 1));
        ctx.save(); ctx.globalAlpha = 0.9 * fadeIn(t, tKnow + 0.2); ctx.strokeStyle = 'rgba(160,220,255,0.9)'; ctx.lineWidth = 3; ctx.shadowColor = ICE; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(tx, ty, 90, 0, 7); ctx.stroke(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.moveTo(tx + dx * 60, ty + dy * 60); ctx.lineTo(tx + dx * 130, ty + dy * 130); ctx.stroke(); } ctx.restore();
        bigText(ctx, '?', W / 2, 820, { size: 300, color: GOLD, alpha: fadeIn(t, A('there\'s another planet') - 0.1) * (1 - ramp(lt, dur - 0.25, dur)), pop: pop(t, A('there\'s another planet') - 0.1), glow: 'rgba(255,200,80,0.45)' });
        tag(ctx, 'nobody has ever seen it', W / 2, 420, fadeIn(t, tKnow + 0.3) * (1 - ramp(lt, dur - 0.25, dur)), { size: 40 });
      } };
  } });
  box(tKnow + 0.3);

  // ---------- C. The study: Earth vs. Planet X2 by mass, then its orbit way past Neptune ----------
  shots.push({ t0: tStudy - 0.1, t1: tCirc - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.75); const c = cam(30);
    const sunDir = V(-0.6, 0.25, 0.75).normalize();
    const e = await E.earth({ radius: 1, hi: true }); e.userData.uni.sunDir.value.copy(sunDir); e.position.set(-1.35, 0, 0); scene.add(e);
    const p = icePlanet(1.2); p.position.set(1.55, 0, 0); scene.add(p);
    scene.add(new THREE.AmbientLight(0x1a2234, 0.25)); sunLight(scene, sunDir, 3.0);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.85], exposure: 1.05,
      update(lt) { const k = ease(lt / 7); c.position.set(lerp(0, 0.15, k), lerp(0.1, 0.2, k), lerp(9.5, 8.6, k)); c.lookAt(0.1, 0, 0); e.rotation.y = 2.4 + lt * 0.05; p.rotation.y = lt * 0.05; },
      overlay(ctx, lt, dur, t) {
        const pe = P2(e.position, c), pp = P2(p.position, c);
        tag(ctx, 'Earth', pe.x, pe.y + 240, fadeIn(t, tStudy + 0.4), { size: 38 });
        tag(ctx, 'Planet X2', pp.x, pp.y + 280, fadeIn(t, tWorld), { size: 38, color: ICE });
        const am = fadeIn(t, tMass - 0.4);
        label(ctx, '1.5–2× Earth\'s mass', W / 2, 560, { size: 58, color: GOLD, alpha: am, pop: pop(t, tMass - 0.4), border: 'rgba(255,216,77,0.7)' });
        tag(ctx, 'new study · Monthly Notices of the RAS', W / 2, 430, fadeIn(t, tStudy + 0.1) * 0.95, { size: 30 });
        note(ctx, 'Illustration · sizes approximate', 0.9);
      } };
  } });
  box(tStudy + 0.1); box(tMass - 0.4);

  // ---------- D. Orbits: the planets out to Neptune, then a huge far orbit beyond ----------
  const ORB = [[1, '#7ab8ff', 'Earth'], [1.52, '#ff8a5a', ''], [5.2, '#e8c49a', 'Jupiter'], [9.58, '#f1dc9a', 'Saturn'], [19.2, '#9fe6ff', 'Uranus'], [30.1, '#6f8cff', 'Neptune']];
  const X2 = { a: 420, e: 0.5, rotY: 2.2, tilt: 0.12 };   // perihelion ~210 AU, a in the 350–500 AU range
  const x2pts = ellipsePts(X2.a, X2.e, { rotY: X2.rotY, tilt: X2.tilt, n: 600 });
  const x2pos = (th) => { const b = X2.a * Math.sqrt(1 - X2.e ** 2); return V(Math.cos(th) * X2.a - X2.a * X2.e, 0, Math.sin(th) * b).applyMatrix4(new THREE.Matrix4().makeRotationY(X2.rotY).multiply(new THREE.Matrix4().makeRotationX(X2.tilt))); };
  async function systemScene(gain = 0.7) { const scene = new THREE.Scene(); await sky(scene, gain); const sun = farSun(2.2, V(0, 0, 0)); scene.add(sun); scene.userData.sun = sun; return scene; }
  const sunScale = (scene, c) => scene.userData.sun.scale.setScalar(Math.max(0.04, c.position.length() / 95));
  shots.push({ t0: tCirc - 0.1, t1: tWhy - 0.1, build: async () => {
    const scene = await systemScene(0.7); const c = cam(40, 0.1, 100000);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], exposure: 1.0,
      update(lt, dur, t) { const k = ease((t - tCirc) / (tWhy - tCirc - 0.3)); const d = lerp(95, 1250, Math.pow(k, 1.6)); c.position.set(0, d * 0.62, d * 0.78); c.lookAt(0, 0, lerp(0, 110, k)); sunScale(scene, c); },
      overlay(ctx, lt, dur, t) {
        for (const [a, col, nm] of ORB) { const pts = ellipsePts(a, 0, { n: 160 }); strokePts(ctx, pts, c, { color: col, width: 2.5, alpha: 0.75 }); const p = P2(pts[40], c); planetDot(ctx, p, 7, col);
          if (nm === 'Neptune') tag(ctx, 'Neptune', p.x, p.y - 50, fadeIn(t, tNep - 0.3) * (1 - ramp(t, tWhy - 0.6, tWhy - 0.3)), { size: 34 }); }
        strokePts(ctx, x2pts, c, { color: ICE, width: 4, alpha: fadeIn(t, tNep + 0.2), prog: ease((t - tNep - 0.2) / 1.4), glow: ICE });
        const pp = P2(x2pos(2.6), c); planetDot(ctx, pp, 10, '#dff3ff', fadeIn(t, tNep + 1.2));
        tag(ctx, 'Planet X2?', pp.x, pp.y - 60, fadeIn(t, tNep + 1.3), { size: 40, color: ICE, pop: pop(t, tNep + 1.3) });
        note(ctx, 'Illustration · orbit shape from the study\'s range', 0.9);
      } };
  } });
  box(tNep + 1.3);

  // ---------- E. Distance: Earth 1×, Neptune 30×, Planet X2 350–500× ----------
  shots.push({ t0: tWhy - 0.1, t1: tOut - 0.1, cut: true, build: async () => {
    const scene = await systemScene(0.6); const c = cam(42, 0.1, 100000);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], exposure: 1.0,
      update(lt, dur, t) { const k1 = ease((t - tFar) / 2.2), k2 = ease((t - t350 + 0.2) / 3.2); const d = lerp(lerp(4.5, 120, k1), 1600, k2); c.position.set(d * 0.18, d * 0.85, d * 0.5); c.lookAt(0, 0, 0); sunScale(scene, c); },
      overlay(ctx, lt, dur, t) {
        const sp = P2(V(0, 0, 0), c);
        strokePts(ctx, ellipsePts(1, 0, { n: 120 }), c, { color: '#7ab8ff', width: 3, alpha: 0.9 }); planetDot(ctx, P2(V(1, 0, 0), c), 8, '#7ab8ff');
        strokePts(ctx, ellipsePts(30.1, 0, { n: 200 }), c, { color: '#6f8cff', width: 3, alpha: 0.85 * fadeIn(t, tFar - 0.2) });
        strokePts(ctx, x2pts, c, { color: ICE, width: 4, alpha: fadeIn(t, t350 - 0.2), glow: ICE });
        // shaded band for the 350–500 AU semi-major-axis range
        const rr = (a) => { const p = P2(V(a, 0, 0), c); return Math.hypot(p.x - sp.x, p.y - sp.y); };
        const ab = fadeIn(t, t500 - 0.2) * 0.22; if (ab > 0.01) { ctx.save(); ctx.globalAlpha = ab; ctx.fillStyle = ICE; ctx.beginPath(); const s0 = rr(350), s1 = rr(500); ctx.ellipse(sp.x, sp.y, s1, s1 * 0.53, 0, 0, 7); ctx.ellipse(sp.x, sp.y, s0, s0 * 0.53, 0, 0, 7, true); ctx.fill('evenodd'); ctx.restore(); }
        const yEarth = 560;
        tag(ctx, 'Earth: 1×', W / 2, yEarth, fadeIn(t, tWhy + 0.3) * (1 - ramp(t, t350 - 0.4, t350 - 0.1)), { size: 44 });
        tag(ctx, 'Neptune: 30×', W / 2, yEarth, fadeIn(t, tFar + 0.2) * (1 - ramp(t, t350 - 0.4, t350 - 0.1)), { size: 44, sub: 'times Earth\'s distance from the Sun' });
        counter(ctx, '350–500×', W / 2, 560, fadeIn(t, t350), 130);
        tag(ctx, 'farther from the Sun than Earth', W / 2, 700, fadeIn(t, tTimes - 0.2), { size: 40 });
        note(ctx, 'Illustration · not to scale (planets)', 0.9);
      } };
  } });
  box(tWhy + 0.3); box(tFar + 0.2); box(t350);

  // ---------- F. Out there: dark, frozen, faint — standing on the ice, the Sun just a bright star on the horizon ----------
  const ICE_GLSL = `
    float ih(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    float inz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ih(i),ih(i+vec2(1,0)),f.x), mix(ih(i+vec2(0,1)),ih(i+vec2(1,1)),f.x), f.y); }`;
  function iceMat(color = 0xc9d6e4, bumpK = 0.22) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.0 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp = (modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = ICE_GLSL + 'varying vec3 vWp;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec2 q = vWp.xz; float a = inz(q*0.05), b = inz(q*0.4), c = inz(q*3.0), th = smoothstep(0.55, 0.8, inz(q*0.018+7.0));
            diffuseColor.rgb *= (0.78 + 0.25*a + 0.12*b + 0.08*c); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42,0.33,0.27), th*0.65);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62,0.74,0.9), smoothstep(0.6,0.85,inz(q*0.11+3.0))*0.35); }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(0.62, 0.88, inz(vWp.xz*0.7));`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 q1 = vWp.xz * 1.6; float hh = inz(q1)*0.5 + inz(q1*2.3+1.7)*0.28 + inz(q1*6.1+4.1)*0.14 + inz(q1*17.0)*0.08;
            vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh);
            vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2);
            normal = normalize(abs(det) * normal - grad * ${bumpK.toFixed(3)}); }`);
    };
    return m;
  }
  shots.push({ t0: tOut - 0.1, t1: tThing - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 1.0); const c = cam(36, 0.05, 30000);
    const sunDir = V(0.75, 0.07, -0.66).normalize();
    const ground = new THREE.Mesh(E.terrain({ size: 260, seg: 360, height: 5.5, seed: 12, craters: 55 }), iceMat()); ground.receiveShadow = true; scene.add(ground);
    // ice boulders (Blender: assets/px2_ice.glb)
    const src = await E.gltf('assets/px2_ice.glb'); const kinds = []; src.traverse((o) => { if (o.isMesh) { o.material.envMapIntensity = 1.3; kinds.push(o); } });
    const r = E.rng(44); const ray = new THREE.Raycaster();
    for (let i = 0; i < 150; i++) { const sz = 0.12 + Math.pow(r(), 4) * 2.0; const m = kinds[Math.floor(r() * kinds.length)].clone(); m.position.set(0, 0, 0);
      const x = (r() - 0.5) * 70, z = -r() * 70 + 6; ray.set(V(x, 50, z), V(0, -1, 0)); const hit = ray.intersectObject(ground)[0];
      m.scale.setScalar(sz); m.position.set(x, (hit ? hit.point.y : 0) + sz * 0.12, z); m.rotation.set((r() - 0.5) * 0.4, r() * 6.28, (r() - 0.5) * 0.4); m.castShadow = m.receiveShadow = true; scene.add(m); }
    const L = new THREE.DirectionalLight(0xfff0dc, 1.6); L.position.copy(sunDir).multiplyScalar(120); L.castShadow = true; L.shadow.mapSize.set(4096, 4096);
    Object.assign(L.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 400 }); L.shadow.bias = -0.0004; scene.add(L);
    scene.add(new THREE.HemisphereLight(0x223048, 0x080a10, 0.18));
    scene.environment = spaceEnv(sunDir, { fill: 0.15 }); scene.environmentIntensity = 0.5;
    const sun = farSun(36, sunDir.clone().multiplyScalar(2400)); scene.add(sun);
    ray.set(V(0, 50, 8), V(0, -1, 0)); const gy = ray.intersectObject(ground)[0]?.point.y ?? 0;
    return { scene, camera: c, bloom: [0.9, 0.55, 0.7], exposure: 0.85,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-0.6, 0.4, k), gy + lerp(2.4, 1.7, k), lerp(9, 4.5, k)); c.lookAt(35, gy + lerp(1.5, 3.0, k), -100);
        L.intensity = lerp(1.7, 0.95, fadeIn(t, tDark, 1.2)); },
      overlay(ctx, lt, dur, t) {
        const items = [[tDark, 'dark'], [tFroz, 'frozen'], [tFaint, 'incredibly faint']];
        items.forEach(([tt, s], i) => tag(ctx, s, W / 2, 430 + i * 120, fadeIn(t, tt), { size: 52, color: i === 2 ? GOLD : '#fff', pop: pop(t, tt) }));
        const sp = P2(sun.position, c); if (sp.vis && sp.x > 80 && sp.x < W - 80 && sp.y > 80) tag(ctx, 'the Sun', sp.x, sp.y - 70, fadeIn(t, tOut + 0.6) * 0.9, { size: 28, bg: null, border: null });
        note(ctx, 'Illustration', 0.9);
      } };
  } });
  box(tDark); box(tFroz); box(tFaint);

  // ---------- G. No telescope — a computer simulation: icy objects past Neptune over 4.5 billion years ----------
  const KB = (() => { const r = E.rng(31); const o = []; for (let i = 0; i < 70; i++) { const q = 32 + r() * 30, Q = 120 + Math.pow(r(), 1.5) * 700; const a = (q + Q) / 2, e = (Q - q) / (Q + q);
    o.push({ a, e, rotY: (r() < 0.75 ? X2.rotY + Math.PI + (r() - 0.5) * 1.6 : r() * 6.28), tilt: (r() - 0.5) * 0.5, ph: r() * 6.28, scat: r() * 6.28 }); } return o; })();
  shots.push({ t0: tThing - 0.1, t1: tNot - 0.1, build: async () => {
    const scene = await systemScene(0.55); const c = cam(44, 0.1, 100000);
    // Kuiper belt + scattered disk points
    const N = 9000, pos = new Float32Array(N * 3), r = E.rng(5);
    for (let i = 0; i < N; i++) { const rad = r() < 0.8 ? 36 + r() * 16 : 50 + Math.pow(r(), 2) * 300, a = r() * 6.283; pos[i * 3] = Math.cos(a) * rad; pos[i * 3 + 1] = (r() - 0.5) * rad * 0.08; pos[i * 3 + 2] = Math.sin(a) * rad; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbfdcff, map: dotTex(), size: 1.6, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    scene.add(pts);
    return { scene, camera: c, bloom: [0.6, 0.5, 0.6], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); const d = lerp(260, 1500, ease((t - tWeird) / 3.5)); const az = 0.4 + lt * 0.02; c.position.set(Math.sin(az) * d * 0.55, d * 0.78, Math.cos(az) * d * 0.55); c.lookAt(0, 0, 0); pts.rotation.y = -lt * 0.05; sunScale(scene, c); },
      overlay(ctx, lt, dur, t) {
        // simulation framing
        const simA = fadeIn(t, tHow);
        if (simA > 0.01) { ctx.save(); ctx.globalAlpha = simA * 0.85; ctx.strokeStyle = 'rgba(160,200,255,0.7)'; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); E.roundRect(ctx, 50, 330, W - 100, 1240, 30); ctx.stroke(); ctx.restore(); }
        tag(ctx, '✗ no telescope sighting', W / 2, 520, fadeIn(t, tNobody) * (1 - ramp(t, tHow - 0.1, tHow + 0.2)), { size: 46, color: '#ff9a8a', pop: pop(t, tNobody) });
        label(ctx, 'COMPUTER SIMULATION', W / 2, 400, { size: 40, color: ICE, alpha: simA, pop: pop(t, tHow) });
        const yrs = clamp((t - t45 + 0.4) / 1.6) * 4.5; if (t > t45 - 0.4) counter(ctx, `${yrs.toFixed(1)} billion years`, W / 2, 560, fadeIn(t, t45 - 0.4) * (1 - ramp(t, tWeird + 0.5, tWeird + 0.9)), 84);
        // weird, stretched orbits of icy objects — clustered on one side; then the extra planet makes sense of them
        const oa = fadeIn(t, tIcy - 0.2, 0.6); const grow = ease((t - tIcy + 0.2) / 1.8);
        KB.forEach((o, i) => { const pts2 = ellipsePts(o.a, o.e, { rotY: o.rotY, tilt: o.tilt, n: 160 }); strokePts(ctx, pts2, c, { color: 'rgba(170,210,255,0.55)', width: 1.6, alpha: oa * 0.8, prog: grow }); });
        strokePts(ctx, x2pts, c, { color: GOLD, width: 4.5, alpha: fadeIn(t, tOne - 0.1), prog: ease((t - tOne + 0.1) / 1.2), glow: GOLD });
        const pp = P2(x2pos(2.6), c); planetDot(ctx, pp, 12, GOLD, fadeIn(t, tOne + 0.6));
        tag(ctx, 'weird, stretched orbits', W / 2, 560, fadeIn(t, tWeird + 0.7) * (1 - ramp(t, tOne - 0.3, tOne)), { size: 44 });
        tag(ctx, '+1 extra planet', W / 2, 560, fadeIn(t, tOne), { size: 54, color: GOLD, pop: pop(t, tOne), border: 'rgba(255,216,77,0.7)' });
        note(ctx, 'Illustration of a computer simulation', 0.9);
      } };
  } });
  box(tNobody); box(tHow); box(tOne);

  // ---------- H. Not Planet Nine: a heavier hypothetical world vs. smaller Planet X2 ----------
  shots.push({ t0: tNot - 0.1, t1: tSoon - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.75); const c = cam(32);
    const sunDir = V(-0.7, 0.3, 0.65).normalize();
    const nineMap = await E.tex('tex/europa.jpg');
    const nine = new THREE.Mesh(new THREE.SphereGeometry(1.9, 128, 64), new THREE.MeshStandardMaterial({ color: 0x6f86b8, map: nineMap, roughness: 0.7 })); nine.position.set(-1.25, 0.7, 0); scene.add(nine);
    nine.add(E.atmosphere(1.9 * 1.04, 0x8fb0ff, 3.0, 0.9, true));
    const x2 = icePlanet(1.0); x2.position.set(1.7, -0.6, 0.4); scene.add(x2);
    scene.add(new THREE.AmbientLight(0x1a2234, 0.25)); sunLight(scene, sunDir, 3.0);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.85], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); const f = ease((t - tSmall + 0.3) / 1.0);
        c.position.set(lerp(0, 1.4, f), lerp(0.1, -0.4, f), lerp(11.5, 7.0, f) - k * 0.4); c.lookAt(lerp(0.2, 1.7, f), lerp(0.05, -0.55, f), 0); nine.rotation.y = lt * 0.06; x2.rotation.y = lt * 0.08; },
      overlay(ctx, lt, dur, t) {
        const pn = P2(nine.position, c), px = P2(x2.position, c);
        const na = fadeIn(t, tNine - 0.2) * (1 - ramp(t, tSmall - 0.1, tSmall + 0.2));
        tag(ctx, 'Planet Nine', W / 2, 470, na, { size: 42, sub: 'a different idea · much heavier', pop: pop(t, tNine - 0.2) });
        if (t > tNine) { ctx.save(); ctx.globalAlpha = na * 0.95; ctx.strokeStyle = '#ff6b5a'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.shadowColor = '#ff6b5a'; ctx.shadowBlur = 16; const s = 150 * clamp((t - tNine) / 0.25);
          ctx.beginPath(); ctx.moveTo(pn.x - s, pn.y - s); ctx.lineTo(pn.x + s, pn.y + s); ctx.moveTo(pn.x + s, pn.y - s); ctx.lineTo(pn.x - s, pn.y + s); ctx.stroke(); ctx.restore(); }
        tag(ctx, 'smaller', W / 2, 470, fadeIn(t, tSmall + 0.3) * (1 - ramp(t, tCall - 0.1, tCall + 0.2)), { size: 46, color: ICE, pop: pop(t, tSmall) });
        bigText(ctx, 'PLANET X2', W / 2, 520, { size: 150, color: GOLD, alpha: fadeIn(t, tX2 - 0.5), pop: pop(t, tX2 - 0.5), glow: 'rgba(255,200,80,0.5)' });
        note(ctx, 'Illustration · both planets are hypothetical', 0.9);
      } };
  } });
  box(tNine - 0.2); box(tSmall); box(tX2 - 0.5);

  // ---------- I. Vera C. Rubin Observatory, Chile — real photo (Milky Way over Rubin), survey tiles sweeping the sky ----------
  const RUBIN = await E.img('tex/real/rubin_milkyway.jpg');
  function cover(ctx, im, k, { z0 = 1.0, z1 = 1.15, fx = 0.5, fy = 0.5, x0 = 0.5, y0 = 0.5 } = {}) {
    const z = lerp(z0, z1, k); const s = Math.max(W / im.width, H / im.height) * z; const dw = im.width * s, dh = im.height * s;
    const cx = lerp(x0, fx, k), cy = lerp(y0, fy, k); let x = W / 2 - cx * dw, y = H / 2 - cy * dh; x = clamp(x, W - dw, 0); y = clamp(y, H - dh, 0); ctx.drawImage(im, x, y, dw, dh);
  }
  shots.push({ t0: tSoon - 0.1, t1: tFollow - 0.1, cut: true, build: async () => {
    const b = { scene: new THREE.Scene(), camera: cam() }; b.scene.background = new THREE.Color(0);
    return { ...b, bloom: [0.0, 0.1, 1.0], exposure: 1.0,
      overlay(ctx, lt, dur, t) {
        cover(ctx, RUBIN, ease(lt / dur), { z0: 1.0, z1: 1.18, x0: 0.62, y0: 0.55, fx: 0.55, fy: 0.42 });
        const sa = fadeIn(t, tScan) * (1 - ramp(t, tProve + 0.4, tProve + 0.9));
        if (sa > 0.01) { const n = Math.floor(clamp((t - tScan) / 2.6) * 30); ctx.save(); ctx.strokeStyle = 'rgba(170,225,255,0.85)'; ctx.lineWidth = 2.5; ctx.shadowColor = ICE; ctx.shadowBlur = 10;
          for (let i = 0; i < n; i++) { const col = i % 6, row = Math.floor(i / 6); const x = 70 + col * 155 + (row % 2) * 40, y = 170 + row * 125; ctx.globalAlpha = sa * (i === n - 1 ? 1 : 0.5); ctx.strokeRect(x, y, 140, 112); } ctx.restore(); }
        tag(ctx, 'Vera C. Rubin Observatory', W / 2, 1060, fadeIn(t, tVera - 0.2) * (1 - ramp(t, tScan - 0.2, tScan + 0.1)), { size: 44, sub: 'Cerro Pachón, Chile · real photo', pop: pop(t, tVera - 0.2) });
        tag(ctx, 'scans the whole sky, over and over', W / 2, 1060, fadeIn(t, tWhole) * (1 - ramp(t, tProve - 0.3, tProve)), { size: 38 });
        tag(ctx, 'real?', W / 2 - 160, 620, fadeIn(t, tReal - 0.1), { size: 62, color: '#7CFF8A', pop: pop(t, tReal - 0.1), border: 'rgba(124,255,138,0.7)' });
        tag(ctx, 'or not?', W / 2 + 160, 620, fadeIn(t, tIsnt), { size: 62, color: '#ff9a8a', pop: pop(t, tIsnt), border: 'rgba(255,154,138,0.7)' });
        ctx.save(); ctx.globalAlpha = 0.85; ctx.font = '600 22px Inter'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8;
        ctx.fillText('Image: NSF–DOE Vera C. Rubin Observatory/NOIRLab/SLAC/AURA/H. Stockebrand', W - 30, H - 44); ctx.restore();
      } };
  } });
  box(tVera - 0.2); box(tReal - 0.1); box(tIsnt);

  // ---------- J. Outro: back to the frozen world, slow pull-out into the dark ----------
  shots.push({ t0: tFollow - 0.1, t1: tEnd, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.95); const c = cam(32);
    const sunDir = V(-0.9, 0.2, 0.4).normalize();
    const p = icePlanet(1); scene.add(p); scene.add(new THREE.AmbientLight(0x1a2234, 0.22)); sunLight(scene, sunDir, 2.4);
    scene.add(farSun(14, sunDir.clone().multiplyScalar(900)));
    return { scene, camera: c, bloom: [0.7, 0.5, 0.78], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(1.0, 2.2, k), lerp(0.3, 0.6, k), lerp(3.5, 6.2, k)); c.lookAt(0.2, 0.15, 0); p.rotation.y = 2.0 + lt * 0.05; },
      overlay(ctx, lt, dur, t) { tag(ctx, 'follow for the answer', W / 2, 560, fadeIn(t, tFollow + 0.2), { size: 44, color: GOLD, pop: pop(t, tFollow + 0.2), border: 'rgba(255,216,77,0.7)' }); note(ctx, 'Illustration', 0.9); } };
  } });
  box(tFollow + 0.2);

  window.__sfx = sfx;
  return { duration: tEnd, shots, captions: caps, hook: 'An *Earth-sized planet*\nhiding past *Neptune*?', xfade: 0.3 };
}
