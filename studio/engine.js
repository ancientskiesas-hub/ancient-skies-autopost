// Ancient Skies Shorts render engine: three.js scenes + 2D overlays, frame-by-frame.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const W = 1080, H = 1920, FPS = 30;
export let renderer = null;
export { THREE };

// ---------- math helpers ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const ease = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------- loaders ----------
const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
const draco = new DRACOLoader(); draco.setDecoderPath('node_modules/three/examples/jsm/libs/draco/gltf/'); gltfLoader.setDRACOLoader(draco);
const texCache = {};
export async function tex(path, { srgb = true, repeat = null } = {}) {
  const key = path + (repeat ? repeat.join(',') : '') + srgb;
  if (texCache[key]) return texCache[key];
  const t = await texLoader.loadAsync(path);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  texCache[key] = t;
  return t;
}
export async function gltf(path) { const g = await gltfLoader.loadAsync(path); return g.scene; }
export function img(path) { return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = path; }); }

// ---------- reusable 3D builders ----------
export async function starfield(radius = 400, brightness = 0.55) {
  const t = await tex('tex/night_sky.png');
  const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, color: new THREE.Color(brightness, brightness, brightness), depthWrite: false, blending: THREE.AdditiveBlending, transparent: true });
  const s = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 32), m);
  s.renderOrder = -10;
  return s;
}

export function atmosphere(radius, color = 0x4da6ff, power = 3.0, intensity = 1.2, inner = false) {
  const m = new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, p: { value: power }, k: { value: intensity } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: inner
      ? `uniform vec3 c; uniform float p; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-max(dot(vN,vV),0.0), p); gl_FragColor = vec4(c*f*k, f*k); }`
      : `uniform vec3 c; uniform float p; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(max(dot(vN,vV),0.0), p); gl_FragColor = vec4(c*f*k, f*k); }`,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    side: inner ? THREE.FrontSide : THREE.BackSide,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), m);
}

// Earth with day/night terminator, city lights, ocean glint and clouds-in-day-map.
export async function earth({ radius = 1, nightBoost = 1.0, dayOnly = false, hi = false } = {}) {
  const day = await tex(hi ? 'tex/earth_day8k.jpg' : 'tex/earth_day.jpg');
  const night = await tex(hi ? 'tex/earth_night8k.jpg' : 'tex/earth_night.jpg');
  const spec = await tex('tex/earth_spec.jpg', { srgb: false });
  const normal = await tex('tex/earth_normal.jpg', { srgb: false });
  const uni = {
    dayMap: { value: day }, nightMap: { value: night }, specMap: { value: spec }, normalMap: { value: normal },
    sunDir: { value: new THREE.Vector3(1, 0.2, 0.5).normalize() }, nightBoost: { value: nightBoost },
    dayAmt: { value: dayOnly ? 1 : 0 }, lightTint: { value: new THREE.Color(1, 0.92, 0.7) }, iceAmt: { value: 0 },
    iceMap: { value: null }, sunPower: { value: 1.0 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec2 vUv; varying vec3 vNw; varying vec3 vPw; void main(){ vUv=uv; vNw=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vPw=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform sampler2D dayMap, nightMap, specMap, normalMap, iceMap; uniform vec3 sunDir; uniform float nightBoost, dayAmt, iceAmt, sunPower; uniform vec3 lightTint;
      varying vec2 vUv; varying vec3 vNw; varying vec3 vPw;
      void main(){
        vec3 N = normalize(vNw);
        vec3 nm = texture2D(normalMap, vUv).xyz*2.0-1.0;
        // cheap bump: tilt normal by tangent-ish offsets
        vec3 T = normalize(cross(vec3(0.,1.,0.), N)+1e-4); vec3 B = cross(N,T);
        vec3 Nb = normalize(N + (T*nm.x + B*nm.y)*0.35);
        float d = dot(Nb, normalize(sunDir));
        float lit = smoothstep(-0.12, 0.25, d);
        lit = max(lit, dayAmt);
        vec3 col = texture2D(dayMap, vUv).rgb;
        col = pow(col, vec3(2.2));
        vec3 ice = vec3(0.86,0.9,0.95);
        if(iceAmt>0.0){ vec3 im = pow(texture2D(iceMap, vUv).rgb, vec3(2.2)); col = mix(col, mix(ice*0.8, im, 0.6), iceAmt); }
        vec3 V = normalize(cameraPosition - vPw);
        vec3 Hh = normalize(normalize(sunDir)+V);
        float sp = texture2D(specMap, vUv).r * (1.0-iceAmt);
        float glint = pow(max(dot(N,Hh),0.0), 200.0)*sp*0.18;
        vec3 dayc = col*max(d,0.0)*1.6*sunPower + vec3(1.0,0.95,0.85)*glint*sunPower;
        vec3 nl = pow(texture2D(nightMap, vUv).rgb, vec3(2.2)) * lightTint * nightBoost * 2.6 * (1.0-iceAmt);
        vec3 c = mix(nl + col*0.012, dayc, lit);
        float rim = pow(1.0-max(dot(N,V),0.0), 3.0);
        c += vec3(0.25,0.5,1.0)*rim*(0.04+0.5*lit);
        gl_FragColor = vec4(pow(c, vec3(1.0/2.2)), 1.0);
      }`,
  });
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 192, 128), m);
  g.add(mesh);
  const atm = atmosphere(radius * 1.035, 0x5aa8ff, 4.5, 1.1);
  g.add(atm);
  g.userData = { uni, mesh, atm };
  return g;
}

export async function planet(map, { radius = 1, bump = null, bumpScale = 0.02, rough = 0.9, atmColor = null, atmK = 0.8, emissive = null } = {}) {
  const t = await tex(map);
  const opt = { map: t, roughness: rough, metalness: 0 };
  if (bump) { opt.bumpMap = await tex(bump, { srgb: false }); opt.bumpScale = bumpScale; }
  if (emissive) { opt.emissiveMap = t; opt.emissive = new THREE.Color(emissive); }
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 160, 96), new THREE.MeshStandardMaterial(opt));
  const g = new THREE.Group(); g.add(m);
  if (atmColor) g.add(atmosphere(radius * 1.03, atmColor, 4, atmK));
  g.userData.mesh = m;
  return g;
}

export function sunSprite(size = 1, color = 0xfff2d0) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,248,225,1)'); gr.addColorStop(0.3, 'rgba(255,220,150,0.45)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1);
  return s;
}

// Deterministic fBm noise terrain
export function terrain({ size = 200, seg = 256, height = 3, seed = 1, craters = 40 } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const r = rng(seed);
  const perm = Array.from({ length: 512 }, () => r());
  const n2 = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    const h = (a, b) => perm[((a * 73856093) ^ (b * 19349663)) & 511];
    const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    return lerp(lerp(h(xi, zi), h(xi + 1, zi), u), lerp(h(xi, zi + 1), h(xi + 1, zi + 1), u), v); };
  const cr = Array.from({ length: craters }, () => [(r() - 0.5) * size, (r() - 0.5) * size, 2 + r() * 14]);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let y = 0, a = 1, f = 0.02;
    for (let o = 0; o < 6; o++) { y += (n2(x * f, z * f) - 0.5) * a; a *= 0.5; f *= 2.1; }
    y *= height;
    for (const [cx, cz, rad] of cr) { const d = Math.hypot(x - cx, z - cz) / rad; if (d < 1.4) y += (d < 1 ? (d * d - 1) * rad * 0.18 : Math.sin((d - 1) / 0.4 * Math.PI) * rad * 0.04); }
    p.setY(i, y);
  }
  g.computeVertexNormals();
  return g;
}

// ---------- 2D overlay helpers ----------
export function project(v, cam) {
  const p = v.clone().project(cam);
  return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, vis: p.z < 1 && p.z > -1 };
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
export { rr as roundRect };

export function label(ctx, text, x, y, { size = 44, color = '#fff', bg = 'rgba(8,12,30,0.72)', alpha = 1, align = 'center', sub = null, subColor = '#FFD84D', border = 'rgba(140,170,255,0.55)', font = 'Inter', weight = 800, pad = 22, pop = 1 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  const tw = ctx.measureText(text).width;
  let sw = 0; const ss = Math.round(size * 0.62);
  if (sub) { ctx.font = `700 ${ss}px Inter`; sw = ctx.measureText(sub).width; }
  const bw = Math.max(tw, sw) + pad * 2, bh = size * 1.25 + (sub ? ss * 1.3 : 0) + pad * 0.6;
  let bx = align === 'center' ? x - bw / 2 : align === 'left' ? x : x - bw;
  bx = clamp(bx, 30, W - 30 - bw);
  const by = y - bh / 2;
  ctx.translate(bx + bw / 2, y); ctx.scale(pop, pop); ctx.translate(-(bx + bw / 2), -y);
  if (bg) { rr(ctx, bx, by, bw, bh, 18); ctx.fillStyle = bg; ctx.fill(); if (border) { ctx.lineWidth = 3; ctx.strokeStyle = border; ctx.stroke(); } }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color;
  ctx.fillText(text, bx + bw / 2, by + pad * 0.3 + size * 0.66);
  if (sub) { ctx.font = `700 ${ss}px Inter`; ctx.fillStyle = subColor; ctx.fillText(sub, bx + bw / 2, by + pad * 0.3 + size * 1.25 + ss * 0.55); }
  ctx.restore();
}

export function bigText(ctx, text, x, y, { size = 120, color = '#fff', alpha = 1, stroke = 'rgba(0,0,0,0.85)', font = 'Anton', pop = 1, glow = null } = {}) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.font = `${size}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 40; }
  ctx.lineWidth = size * 0.12; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color; ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function line(ctx, a, b, { color = '#FFD84D', width = 6, alpha = 1, dash = null, prog = 1 } = {}) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(lerp(a.x, b.x, prog), lerp(a.y, b.y, prog)); ctx.stroke(); ctx.restore();
}

export function dot(ctx, p, { r = 12, color = '#FFD84D', alpha = 1 } = {}) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

// ---------- captions / cards ----------
const CAP_Y = 0.71 * H, CAP_SIZE = 64, CAP_MAX = 900;
function drawCaptions(ctx, t, caps) {
  const c = caps.find((c) => t >= c.t0 && t < c.t1);
  if (!c) return;
  const age = t - c.t0;
  const pop = 0.86 + 0.14 * easeOut(age / 0.12);
  ctx.save();
  ctx.font = `900 ${CAP_SIZE}px Inter`;
  ctx.textBaseline = 'middle';
  // wrap words into lines
  const lines = [[]]; let lw = 0; const space = ctx.measureText(' ').width;
  for (const w of c.words) { const ww = ctx.measureText(w.w).width; if (lw + ww > CAP_MAX && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push({ ...w, ww }); lw += ww + space; }
  const lh = CAP_SIZE * 1.18; const y0 = CAP_Y - (lines.length - 1) * lh / 2;
  ctx.translate(W / 2, CAP_Y); ctx.scale(pop, pop); ctx.translate(-W / 2, -CAP_Y);
  lines.forEach((ln, i) => {
    const tw = ln.reduce((s, w) => s + w.ww, 0) + space * (ln.length - 1);
    let x = W / 2 - tw / 2; const y = y0 + i * lh;
    for (const w of ln) {
      const active = t >= w.t;
      ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 12;
      ctx.strokeText(w.w, x, y); ctx.shadowBlur = 0;
      ctx.fillStyle = w.hl ? '#FFD84D' : (active ? '#FFFFFF' : 'rgba(255,255,255,0.55)');
      ctx.fillText(w.w, x, y);
      x += w.ww + space;
    }
  });
  ctx.restore();
}

function drawHook(ctx, t, hook) {
  if (!hook || t > 5.2) return;
  const a = clamp(t / 0.25) * (1 - ramp(t, 4.6, 5.1));
  const pop = 0.9 + 0.1 * easeOut(t / 0.3);
  ctx.save(); ctx.globalAlpha = a;
  const y = 250;
  ctx.font = `86px Anton`;
  // two-line support with yellow accent words wrapped in *
  const lines = hook.split('\n');
  const lh = 100; const bh = lines.length * lh + 60;
  let maxw = 0; for (const l of lines) maxw = Math.max(maxw, ctx.measureText(l.replace(/\*/g, '')).width);
  const bw = Math.min(W - 80, maxw + 90);
  ctx.translate(W / 2, y + bh / 2); ctx.scale(pop, pop); ctx.translate(-W / 2, -(y + bh / 2));
  rr(ctx, W / 2 - bw / 2, y, bw, bh, 28); ctx.fillStyle = 'rgba(6,8,24,0.78)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(150,170,255,0.6)'; ctx.stroke();
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => {
    const parts = l.split('*'); let total = 0; for (const p of parts) total += ctx.measureText(p).width;
    let x = W / 2 - total / 2; const yy = y + 30 + lh * i + lh / 2;
    parts.forEach((p, k) => { ctx.fillStyle = k % 2 ? '#FFD84D' : '#FFFFFF'; ctx.textAlign = 'left'; ctx.fillText(p, x, yy); x += ctx.measureText(p).width; });
  });
  ctx.restore();
}

let LOGO = null;
const confetti = (() => { const r = rng(99); return Array.from({ length: 70 }, () => ({ a: r() * Math.PI * 2, v: 300 + r() * 700, s: 8 + r() * 10, c: ['#FFD84D', '#FF5A7A', '#5AC8FF', '#7CFF8A', '#C68CFF'][Math.floor(r() * 5)], rot: r() * 6 })); })();
function drawFollow(ctx, t) {
  const t0 = 5.0, t1 = 9.2;
  if (t < t0 || t > t1) return;
  const lt = t - t0;
  const a = clamp(lt / 0.3) * (1 - ramp(t, t1 - 0.5, t1));
  const slide = (1 - easeOut(lt / 0.4)) * -60;
  const clickT = 1.6; const clicked = lt > clickT;
  const bw = 900, bh = 150, bx = (W - bw) / 2, by = 200 + slide;
  ctx.save(); ctx.globalAlpha = a;
  rr(ctx, bx, by, bw, bh, 34); ctx.fillStyle = 'rgba(10,12,30,0.85)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.stroke();
  // logo circle
  ctx.save(); ctx.beginPath(); ctx.arc(bx + 80, by + bh / 2, 52, 0, Math.PI * 2); ctx.fillStyle = '#141a3a'; ctx.fill(); ctx.clip();
  if (LOGO) ctx.drawImage(LOGO, bx + 80 - 46, by + bh / 2 - 40, 92, 78);
  ctx.restore();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = '800 40px Inter'; ctx.fillStyle = '#fff'; ctx.fillText('Ancient Skies', bx + 150, by + 52);
  ctx.font = '600 30px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.85)'; ctx.fillText('Follow for more space videos', bx + 150, by + 100);
  // button
  const btw = 190, bth = 76, btx = bx + bw - btw - 30, bty = by + (bh - bth) / 2;
  const press = clicked ? 1 - 0.08 * Math.max(0, 1 - (lt - clickT) / 0.15) : 1;
  ctx.save(); ctx.translate(btx + btw / 2, bty + bth / 2); ctx.scale(press, press); ctx.translate(-(btx + btw / 2), -(bty + bth / 2));
  rr(ctx, btx, bty, btw, bth, 38); ctx.fillStyle = clicked ? '#3a3f55' : '#FFFFFF'; ctx.fill();
  ctx.textAlign = 'center'; ctx.font = '800 34px Inter'; ctx.fillStyle = clicked ? '#fff' : '#0b0d1c';
  ctx.fillText(clicked ? 'Following' : 'Follow', btx + btw / 2, bty + bth / 2 + 2);
  ctx.restore();
  // tap indicator
  if (lt > clickT - 0.6 && lt < clickT + 0.5) {
    const k = clamp((lt - (clickT - 0.6)) / 0.6);
    const px = lerp(btx + btw + 60, btx + btw * 0.6, easeOut(k)), py = lerp(bty + bth + 90, bty + bth * 0.7, easeOut(k));
    ctx.beginPath(); ctx.arc(px, py, 24, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
    if (lt > clickT) { ctx.beginPath(); ctx.arc(px, py, 24 + (lt - clickT) * 160, 0, Math.PI * 2); ctx.strokeStyle = `rgba(255,255,255,${1 - (lt - clickT) * 2})`; ctx.lineWidth = 4; ctx.stroke(); }
  }
  // confetti burst
  if (clicked) {
    const ct = lt - clickT; const cx = btx + btw / 2, cy = bty + bth / 2;
    for (const p of confetti) {
      const x = cx + Math.cos(p.a) * p.v * ct, y = cy + Math.sin(p.a) * p.v * ct * 0.7 + 900 * ct * ct;
      ctx.save(); ctx.globalAlpha = a * clamp(1.4 - ct); ctx.translate(x, y); ctx.rotate(p.rot + ct * 8); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
    }
  }
  ctx.restore();
}

function drawLogo(ctx) {
  if (!LOGO) return;
  ctx.save(); ctx.globalAlpha = 0.78; const w = 118, h = w * LOGO.height / LOGO.width;
  ctx.drawImage(LOGO, W - w - 34, 60, w, h); ctx.restore();
}

// ---------- main runner ----------
export async function setup(cfg) {
  await document.fonts.load('900 64px Inter'); await document.fonts.load('86px Anton'); await document.fonts.load('800 40px Inter');
  LOGO = await img('assets/logo.png');
  const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
  gl.setPixelRatio(1); gl.setSize(W, H, false); renderer = gl;
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.0;
  gl.outputColorSpace = THREE.SRGBColorSpace;
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
  const ctx = out.getContext('2d');
  const composer = new EffectComposer(gl);
  const rp = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.6, 0.5, 0.85);
  // one bad (NaN/inf) pixel turns into a big black box once bloom blurs it, so patch those from a neighbour first
  const clean = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; bool bad(vec4 c){ return any(isnan(c)) || any(isinf(c)); } void main(){ vec4 c = texture2D(tDiffuse, vUv); if (bad(c)) { vec2 p = vec2(2./1080., 0.); vec4 a = texture2D(tDiffuse, vUv + p), b = texture2D(tDiffuse, vUv - p); c = !bad(a) ? a : (!bad(b) ? b : vec4(0., 0., 0., 1.)); } gl_FragColor = c; }' });
  composer.addPass(rp); composer.addPass(clean); composer.addPass(bloom); composer.addPass(new OutputPass());
  const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; const tctx = tmp.getContext('2d');
  // build all shots
  for (const s of cfg.shots) { s.obj = await s.build(); }
  const shotAt = (t) => { let k = 0; cfg.shots.forEach((s, i) => { if (t >= s.t0) k = i; }); return k; };
  const XF = cfg.xfade ?? 0.35;
  function renderShot(s, t, target) {
    const lt = t - s.t0, dur = s.t1 - s.t0;
    s.obj.update?.(lt, dur, t);
    gl.toneMappingExposure = s.obj.exposure ?? 1.0;
    rp.scene = s.obj.scene; rp.camera = s.obj.camera;
    const b = s.obj.bloom || [0.6, 0.5, 0.85];
    bloom.strength = b[0]; bloom.radius = b[1]; bloom.threshold = b[2];
    composer.render();
    target.drawImage(gl.domElement, 0, 0);
    s.obj.overlay?.(target, lt, dur, t);
  }
  window.renderFrame = (i, quality = 0.93) => {
    const t = i / FPS;
    const k = shotAt(t); const s = cfg.shots[k];
    ctx.globalAlpha = 1;
    renderShot(s, t, ctx);
    const lt = t - s.t0;
    if (k > 0 && lt < XF && !s.cut) {
      // crossfade from previous shot
      renderShot(cfg.shots[k - 1], t, tctx);
      ctx.save(); ctx.globalAlpha = 1 - smooth(lt / XF); ctx.drawImage(tmp, 0, 0); ctx.restore();
    }
    // global flash on cut shots
    if (s.cut && lt < 0.18) { ctx.save(); ctx.globalAlpha = 0.5 * (1 - lt / 0.18); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    // soft vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    cfg.overlay?.(ctx, t);
    drawLogo(ctx);
    drawHook(ctx, t, cfg.hook);
    drawFollow(ctx, t);
    drawCaptions(ctx, t, cfg.captions);
    return out.toDataURL('image/jpeg', quality);
  };
  window.duration = cfg.duration;
  window.ready = true;
}
