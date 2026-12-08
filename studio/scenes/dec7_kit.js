import * as E from '../engine.js';
import * as G from './geminids_kit.js';
import { spaceEnv } from './bh_kit.js';
const { THREE, clamp, lerp, easeOut, label } = E;
// Shared helpers for the Dec 7 Shorts batch (ISS solar wing, Orion Nebula, Moon/Mars/Jupiter, How far can your eyes see, Starlink).
export const W = E.W, H = E.H;
export const GOLD = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const tag = (ctx, text, x, y, a, opt = {}) => label(ctx, text, x, y, { size: 40, alpha: a, ...opt });
export const pop = (t, t0) => 0.88 + 0.12 * easeOut((t - t0) / 0.3);
export const credit = (ctx, s, a = 1) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.9; ctx.font = '600 22px Inter'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, W - 40, H - 40); ctx.restore(); };
export const blank = () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); return { scene, camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10) }; };
export const shade = (ctx, y0, y1, a = 0.55) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
export function cam(fov = 40, near = 0.05, far = 20000) { return new THREE.PerspectiveCamera(fov, W / H, near, far); }

// real photo, cover-fit into the vertical frame with a slow push toward (fx, fy) in image pixels
export function photo(im, ctx, k, { fx = null, fy = null, z0 = 1.0, z1 = 1.15, cx0 = null, cy0 = null, pan = 0.7 } = {}) {
  fx = fx ?? im.width / 2; fy = fy ?? im.height / 2;
  const cover = Math.max(W / im.width, H / im.height); const s = cover * lerp(z0, z1, k);
  const cx = lerp(cx0 ?? im.width / 2, fx, k * pan), cy = lerp(cy0 ?? im.height / 2, fy, k * pan);
  let x0 = W / 2 - cx * s, y0 = H / 2 - cy * s; x0 = clamp(x0, W - im.width * s, 0); y0 = clamp(y0, H - im.height * s, 0);
  ctx.drawImage(im, x0, y0, im.width * s, im.height * s);
  return (px, py) => ({ x: x0 + px * s, y: y0 + py * s, s });
}
// a framed "real photo" card (keeps the whole photo visible) over a blurred, darkened full-bleed copy of itself
export function photoCard(im, ctx, k, { y = 820, w = 980, z0 = 1.0, z1 = 1.08 } = {}) {
  ctx.save(); ctx.filter = 'blur(28px) brightness(0.45)'; photo(im, ctx, 0.3 * k, { z0: 1.1, z1: 1.15 }); ctx.restore();
  const s = lerp(z0, z1, k); const ww = w * s, hh = ww * im.height / im.width; const x0 = W / 2 - ww / 2, y0 = y - hh / 2;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 40; E.roundRect(ctx, x0, y0, ww, hh, 22); ctx.clip(); ctx.drawImage(im, x0, y0, ww, hh); ctx.restore();
  ctx.save(); E.roundRect(ctx, x0, y0, ww, hh, 22); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  return { x0, y0, w: ww, h: hh };
}

// ---------- sky: tangent frame around any (ra0, dec0) pointed at a world direction ----------
const deg = Math.PI / 180;
export function celestialAt(ra0, dec0, worldDir, roll = 0) {
  const R = worldDir.clone().normalize(); const up = V(0, 1, 0);
  let e = up.clone().cross(R).normalize(); let n = R.clone().cross(e).normalize();
  const c = Math.cos(roll), s = Math.sin(roll); const e2 = e.clone().multiplyScalar(c).addScaledVector(n, s), n2 = n.clone().multiplyScalar(c).addScaledVector(e, -s);
  const dir = (ra, dec) => { const x = -(ra - ra0) * Math.cos(dec * deg) * deg, y = (dec - dec0) * deg; const th = Math.hypot(x, y); if (th < 1e-6) return R.clone();
    const t = e2.clone().multiplyScalar(-x / th).addScaledVector(n2, y / th); return R.clone().multiplyScalar(Math.cos(th)).addScaledVector(t, Math.sin(th)).normalize(); };
  return { R, dir };
}
let starTex = null;
export function starSpriteTex() {
  if (starTex) return starTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.08, 'rgba(255,255,255,0.9)'); g.addColorStop(0.25, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  starTex = new THREE.CanvasTexture(c); return starTex;
}
export const SKY_R = 800;
// stars: {name: [ra, dec, mag, color?]}
export function namedStars(C, cat, { size = 9 } = {}) {
  const g = new THREE.Group(); const pos = {}; const spr = {};
  for (const [name, [ra, dec, mag, col]] of Object.entries(cat)) {
    const d = C.dir(ra, dec); pos[name] = d;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starSpriteTex(), color: col ?? 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    const k = Math.pow(2.512, (2.0 - mag) / 2.2); s.scale.setScalar(size * k); s.position.copy(d).multiplyScalar(SKY_R - 5); s.material.opacity = clamp(0.55 + 0.25 * k); g.add(s); spr[name] = s;
  }
  g.userData = { pos, spr }; return g;
}
// soft fuzzy patch (nebula / galaxy) on the sky dome
export function fuzzSprite(C, ra, dec, { size = 6, color = 'rgba(255,190,210,1)', mid = 'rgba(200,140,190,0.35)', stretch = 1, rot = 0, op = 0.8, midAt = 0.15 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, color); g.addColorStop(midAt, mid); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, rotation: rot, opacity: op }));
  s.scale.set(size * stretch, size, 1); s.position.copy(C.dir(ra, dec)).multiplyScalar(SKY_R - 6); return s;
}
// backyard night landscape (hills, pines, horizon glow) with the sky frame centred on (ra0, dec0) at alt/az
export async function backyard({ ra0, dec0, alt = 35, az = 0, roll = 0, seed = 3, mw = 0.6, glowDir = V(0.6, 0, -0.8), forestN = 150 } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.fog = new THREE.FogExp2(0x0b0f18, 0.006);
  const dirW = V(Math.sin(az) * Math.cos(alt * deg), Math.sin(alt * deg), -Math.cos(az) * Math.cos(alt * deg));
  const C = celestialAt(ra0, dec0, dirW, roll);
  const sky = G.nightSky({ mw, glowDir }); scene.add(sky);
  const hf = G.hills(seed); await G.nightGround(scene, hf);
  await G.forest(scene, hf, { n: forestN, seed, rMin: 22, rMax: 170, skip: (x, z) => Math.abs(x) < 14 && z > -60 && z < 12 });
  scene.add(new THREE.HemisphereLight(0x3a4a70, 0x0a0a0a, 0.35));
  const sky2 = new THREE.Group(); scene.add(sky2); // things pinned to the sky follow the camera
  return { scene, C, hf, sky, sky2, follow(c) { sky.position.copy(c.position); sky2.position.copy(c.position); } };
}
export function projectSky(dir, cam) { return E.project(dir.clone().multiplyScalar(SKY_R - 5).add(cam.position), cam); }
export function constLines(ctx, cam, pos, lines, a, { color = 'rgba(160,190,255,0.75)', width = 3 } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  for (const [p, q] of lines) { const A = projectSky(pos[p], cam), B = projectSky(pos[q], cam); const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy); if (L < 30) continue; const gap = 16 / L;
    ctx.beginPath(); ctx.moveTo(A.x + dx * gap, A.y + dy * gap); ctx.lineTo(B.x - dx * gap, B.y - dy * gap); ctx.stroke(); }
  ctx.restore();
}
export function ring(ctx, p, r, a, color = GOLD, dash = null) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.shadowColor = color; ctx.shadowBlur = 14; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }

// a craft in orbit over Earth (sun-lit, PMREM reflections, Earth below with atmosphere)
export async function orbitScene(path, { sunDir = V(0.7, 0.35, -0.6).normalize(), earthR = 3000, earthY = -3330, fov = 34, fill = 0.4, hi = true } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
  const c = cam(fov, 0.3, 40000);
  const st = await E.starfield(20000, 0.5); scene.add(st);
  const e = await E.earth({ radius: earthR, hi }); e.position.set(0, earthY, 0); e.userData.uni.sunDir.value.copy(sunDir); e.rotation.set(0.0, 0.0, 1.3); scene.add(e);
  let g = null; if (path) { g = await E.gltf(path); scene.add(g); }
  scene.environment = spaceEnv(sunDir, { fill }); scene.environmentIntensity = 1.0;
  if (g) g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const n = o.material.name || '';
    if (/solar_cell/.test(n)) { o.material.envMapIntensity = 1.6; o.material.roughness = 0.14; }
    if (/mli/.test(n)) o.material.envMapIntensity = 1.4; } });
  const sun = new THREE.DirectionalLight(0xfff1dc, 4.0); sun.position.copy(sunDir).multiplyScalar(200); scene.add(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.near = 1; sc.far = 500; sun.shadow.bias = -0.0005;
  const earthshine = new THREE.DirectionalLight(0x6f90c8, 0.9); earthshine.position.set(0, -100, 0); scene.add(earthshine);
  scene.add(new THREE.HemisphereLight(0x8090b0, 0x203050, 0.25));
  const sunS = E.sunSprite(600); sunS.position.copy(sunDir).multiplyScalar(18000); scene.add(sunS);
  return { scene, cam: c, g, earth: e };
}

// phrase -> time of its first word, matching across caption chunks (punctuation-insensitive)
export function finder(caps) {
  const norm = (s) => s.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9',.\-/]/g, '').replace(/[.,]+$/, '');
  const ws = []; for (const c of caps) for (const w of c.words) ws.push({ w: norm(w.w), t: w.t });
  return (phrase, after = -1) => { const q = phrase.split(/\s+/).map(norm);
    for (let i = 0; i < ws.length; i++) { if (ws[i].t < after) continue; let ok = true; for (let j = 0; j < q.length; j++) if (!ws[i + j] || ws[i + j].w !== q[j]) { ok = false; break; } if (ok) return ws[i].t; }
    throw new Error('phrase not found: ' + phrase); };
}
