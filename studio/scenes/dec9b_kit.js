import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
const { THREE, clamp, lerp, ease, ramp, easeOut } = E;
const { W, H, V, GOLD } = K;
// Shared helpers for the Dec 9 (batch 2) Shorts: Webb moons, IMAP filament, Christmas Tree Cluster, Mars, SN 1987A, Moon house.

// ---------- image helpers ----------
export async function frames(dir, n) { const a = []; for (let i = 1; i <= n; i++) a.push(await E.img(`${dir}/f${String(i).padStart(3, '0')}.jpg`)); return a; }
// photo drawn centred at (cx, cy), `size` px across its larger side, rotated by `ang`
export function rotPhoto(ctx, im, cx, cy, size, ang = 0, a = 1, { clip = null } = {}) {
  if (a <= 0.01) return; const s = size / Math.max(im.width, im.height);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.rotate(ang);
  if (clip) { ctx.beginPath(); ctx.arc(0, 0, clip, 0, 7); ctx.clip(); }
  ctx.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); ctx.restore();
}
// a cropped region of an image (sx, sy, sw, sh in image px) cover-fit into the vertical frame with a slow push-in
export function cropPhoto(ctx, im, [sx, sy, sw, sh], k, { z0 = 1.0, z1 = 1.12, fx = 0.5, fy = 0.5 } = {}) {
  const z = lerp(z0, z1, k); const cw = sw / z, ch = sh / z; const x = sx + (sw - cw) * fx, y = sy + (sh - ch) * fy;
  const cover = Math.max(W / cw, H / ch); const dw = cw * cover, dh = ch * cover;
  ctx.drawImage(im, x, y, cw, ch, (W - dw) / 2, (H - dh) / 2, dw, dh);
}
// subtle star backdrop for 2D shots
export function starBg(ctx, seed = 5, a = 1) {
  const r = E.rng(seed); ctx.save(); ctx.fillStyle = '#02030a'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { const x = r() * W, y = r() * H, s = Math.pow(r(), 6) * 2.6 + 0.4, b = 0.25 + r() * 0.7; ctx.globalAlpha = a * b; ctx.fillStyle = '#e8eeff'; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); }
  ctx.restore();
}
// glass card behind a small block of info (NOT behind big text)
export function card(ctx, x, y, w, h, a = 1) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, 26); ctx.fillStyle = 'rgba(8,12,30,0.78)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.stroke(); ctx.restore(); }
export function text(ctx, s, x, y, { size = 40, color = '#fff', a = 1, weight = 800, align = 'center', font = 'Inter' } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore();
}
export function arrow(ctx, a, b, { color = GOLD, width = 6, alpha = 1, prog = 1, head = 22 } = {}) {
  if (alpha <= 0.01) return; const ex = lerp(a.x, b.x, prog), ey = lerp(a.y, b.y, prog); const ang = Math.atan2(ey - a.y, ex - a.x);
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - head * Math.cos(ang - 0.45), ey - head * Math.sin(ang - 0.45)); ctx.lineTo(ex - head * Math.cos(ang + 0.45), ey - head * Math.sin(ang + 0.45)); ctx.closePath(); ctx.fill(); ctx.restore();
}

// ---------- 3D helpers ----------
export function glow(size, inner, mid) { return glowSprite(size, inner, mid); }
export async function space({ fov = 40, stars = 0.45, R = 6000 } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = K.cam(fov, 0.05, R * 2);
  scene.add(await E.starfield(R, stars)); return { scene, c };
}
export function lights(scene, keyDir, { key = 3.2, fill = 0.5, rim = 1.6, env = 0.6, envK = 1.0 } = {}) {
  scene.environment = spaceEnv(keyDir, { fill: env }); scene.environmentIntensity = envK;
  const k = new THREE.DirectionalLight(0xfff1dc, key); k.position.copy(keyDir).multiplyScalar(60); scene.add(k);
  const r = new THREE.DirectionalLight(0x9fb8ff, rim); r.position.set(-keyDir.x * 40, 10, -keyDir.z * 40 - 30); scene.add(r);
  scene.add(new THREE.HemisphereLight(0x8090c0, 0x101018, fill)); return k;
}
export async function model(path, { size = 1, center = true, ground = false } = {}) {
  const g = await E.gltf(path); const piv = new THREE.Group(); piv.add(g);
  const b = new THREE.Box3().setFromObject(g); const s = b.getSize(V(0, 0, 0)); const k = size / Math.max(s.x, s.y, s.z); g.scale.setScalar(k);
  const b2 = new THREE.Box3().setFromObject(g); const c = b2.getCenter(V(0, 0, 0));
  if (center) g.position.sub(c); if (ground) g.position.y += -b2.min.y + (center ? c.y : 0) - (center ? 0 : 0);
  if (ground) { const b3 = new THREE.Box3().setFromObject(g); g.position.y -= b3.min.y; }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return piv;
}
// rocky moon / exomoon with a puffy hydrogen envelope
export async function moonBall(r, { map = 'tex/moon.jpg', tint = 0xffffff, haze = 0 } = {}) {
  const t = await E.tex(map); const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: 1, bumpMap: t, bumpScale: 0.02 })); g.add(m);
  if (haze > 0) { g.add(E.atmosphere(r * (1 + haze), 0x9cc8ff, 3.0, 0.9, true)); g.add(E.atmosphere(r * (1 + haze * 1.25), 0x8fb6ff, 5.0, 0.55)); }
  g.userData.mesh = m; return g;
}
// soft particle points texture
let dotT = null; export function dotTex() { if (dotT) return dotT; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); dotT = new THREE.CanvasTexture(c); return dotT; }
// particles streaming radially out from the origin (solar wind); update(t) moves them
export function radialStream({ n = 6000, r0 = 1, r1 = 40, speed = 6, size = 0.35, color = 0xffd9a0, seed = 3, opacity = 0.7 } = {}) {
  const r = E.rng(seed); const dirs = [], ph = []; const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); dirs.push([s * Math.cos(th), u, s * Math.sin(th)]); ph.push(r()); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, map: dotTex(), size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  pts.userData.update = (t) => { for (let i = 0; i < n; i++) { const f = (ph[i] + t * speed / (r1 - r0)) % 1; const d = r0 + f * (r1 - r0); pos[i * 3] = dirs[i][0] * d; pos[i * 3 + 1] = dirs[i][1] * d; pos[i * 3 + 2] = dirs[i][2] * d; } geo.attributes.position.needsUpdate = true; };
  pts.userData.update(0); return pts;
}

// heliosphere: a comet-shaped shell (round nose toward -X, long tail toward +X) with a fresnel glow;
// `wavy` scallops the edge with moving swirls, `filament` brightens a thin wispy band
export function heliosphere(R = 10, { color = [0.55, 0.45, 1.0], color2 = [1.0, 0.45, 0.8] } = {}) {
  const geo = new THREE.SphereGeometry(1, 256, 160); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (x > 0) { const s = 1 + x * 0.3; x *= 2.4; y *= s * 0.92; z *= s * 0.92; } p.setXYZ(i, x * R, y * R, z * R); }
  geo.computeVertexNormals();
  const uni = { t: { value: 0 }, wavy: { value: 0 }, fil: { value: 0 }, c1: { value: new THREE.Vector3(...color) }, c2: { value: new THREE.Vector3(...color2) }, k: { value: 0.55 }, R: { value: R } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `uniform float t, wavy, R; varying vec3 vN; varying vec3 vW; varying vec3 vP;
      float h(vec3 q){ return sin(q.x*1.7+t*0.6)*sin(q.y*2.3-t*0.4)*sin(q.z*1.9+t*0.5); }
      void main(){ vP = position/R; vec3 n = normalize(normal); float d = wavy * (0.10*h(vP*3.0) + 0.05*h(vP*7.0+2.0)) * R;
        vec3 pos = position + n*d; vN = normalize(mat3(modelMatrix)*n); vec4 w = modelMatrix*vec4(pos,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float t, fil, k; uniform vec3 c1, c2; varying vec3 vN; varying vec3 vW; varying vec3 vP;
      float hs(vec3 q){ return fract(sin(dot(q, vec3(127.1,311.7,74.7)))*43758.5453); }
      float vn(vec3 q){ vec3 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 V = normalize(cameraPosition - vW); float mu = abs(dot(normalize(vN), V)); float fr = pow(1.0-mu, 2.2);
        float n = vn(vP*4.0 + vec3(t*0.1, 0., t*0.05))*0.6 + vn(vP*9.0 - t*0.07)*0.4;
        vec3 col = mix(c1, c2, smoothstep(0.35, 0.8, n)) * (0.06 + 1.2*pow(fr,1.5)) * (0.6 + 0.7*n);
        float tail = smoothstep(0.0, 2.4, vP.x); col *= 1.0 - 0.65*tail;
        // wispy filament: a thin band wrapped around the nose/flank, wobbling with time
        float band = vP.y*0.8 + 0.35*sin(vP.z*3.0 + t*0.4) + 0.15*sin(vP.x*5.0 - t*0.3);
        float f = exp(-pow(band/0.06, 2.0)) * smoothstep(1.4, -0.6, vP.x) * (0.6 + 0.8*vn(vP*14.0+t*0.2));
        col += vec3(1.0, 0.6, 0.9) * f * fil * 1.1;
        gl_FragColor = vec4(col*k, 1.0); }` });
  const mesh = new THREE.Mesh(geo, m); mesh.userData.uni = uni; return mesh;
}

// ---------- lunar surface ----------
export async function moonSurface({ seed = 4, size = 300, height = 2.4, sunDir = V(-0.85, 0.22, 0.45).normalize(), earthAt = V(-90, 70, -520), earthR = 30 } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
  scene.add(await E.starfield(2000, 0.5));
  const map = await E.tex('tex/lunar_terrain.jpg', { repeat: [8, 8] }); const bump = await E.tex('tex/lunar_terrain.jpg', { repeat: [8, 8], srgb: false });
  const ground = new THREE.Mesh(E.terrain({ size, seg: 320, height, seed, craters: 70 }), new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.2, color: 0xbdbab4, roughness: 1 }));
  ground.receiveShadow = true; scene.add(ground);
  // flatten a pad at the origin for the habitat
  { const p = ground.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); if (d < 14) { const k = smoothK(d / 14); p.setY(i, lerp(0.2, p.getY(i), k)); } } ground.geometry.computeVertexNormals(); }
  // rocks
  const r = E.rng(seed * 5); const rockM = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2, color: 0x9a978f, roughness: 1 });
  for (let i = 0; i < 220; i++) { const s = 0.08 + r() ** 4 * 1.3; const g = new THREE.DodecahedronGeometry(s, 1); g.scale(0.8 + r() * 0.5, 0.5 + r() * 0.4, 0.8 + r() * 0.5); const m = new THREE.Mesh(g, rockM); const x = (r() - 0.5) * 140, z = (r() - 0.5) * 140; if (Math.hypot(x, z) < 9) continue; m.position.set(x, 0, z); m.rotation.set(r() * 3, r() * 3, r() * 3); m.castShadow = true; m.receiveShadow = true; m.userData.s = s; scene.add(m); rocks.push(m); }
  const sun = new THREE.DirectionalLight(0xfff6ea, 4.2); sun.position.copy(sunDir).multiplyScalar(120); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 400 }); sun.shadow.bias = -0.0004; scene.add(sun);
  scene.add(new THREE.HemisphereLight(0x4a5468, 0x151515, 0.35));
  scene.environment = spaceEnv(sunDir, { fill: 0.35 }); scene.environmentIntensity = 0.9;
  const earth = await E.earth({ radius: earthR, hi: true }); earth.userData.uni.sunDir.value.copy(sunDir); earth.position.copy(earthAt); scene.add(earth);
  const sunS = E.sunSprite(900); sunS.position.copy(sunDir).multiplyScalar(1500); scene.add(sunS);
  const ray = new THREE.Raycaster(); const hy = (x, z) => { ray.set(V(x, 100, z), V(0, -1, 0)); const h = ray.intersectObject(ground, false)[0]; return h ? h.point.y : 0; };
  for (const m of rocks.splice(0)) m.position.y = hy(m.position.x, m.position.z) + m.userData.s * 0.2;
  return { scene, ground, sun, earth, hy };
}
const rocks = [];
const smoothK = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// ---------- light curve overlay (dips when moons pass in front) ----------
export function lightCurve(ctx, t, t0, { x = 90, y = 1360, w = 900, h = 230, dips = [], a = 1, label = 'brightness of STORM 58', span = 6 } = {}) {
  if (a <= 0.01) return; card(ctx, x - 30, y - 70, w + 60, h + 110, a * 0.95);
  text(ctx, label, x + w / 2, y - 30, { size: 30, a, weight: 700, color: 'rgba(220,228,255,0.9)' });
  const p = clamp((t - t0) / span); ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.shadowColor = GOLD; ctx.shadowBlur = 12; ctx.beginPath();
  const N = 220; for (let i = 0; i <= N * p; i++) { const u = i / N; let v = 0; for (const [c, wd, dp] of dips) v += dp * Math.exp(-Math.pow((u - c) / wd, 2)); const yy = y + 30 + v * (h - 60) + Math.sin(u * 90) * 2; if (i === 0) ctx.moveTo(x + u * w, yy); else ctx.lineTo(x + u * w, yy); }
  ctx.stroke(); ctx.restore();
}
