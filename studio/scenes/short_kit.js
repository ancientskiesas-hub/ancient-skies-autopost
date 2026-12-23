import * as E from '../engine.js';
import { lensSky } from './space_kit.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
import { dotTex } from './dec9b_kit.js';
const { THREE, ramp, easeOut, lerp, clamp, label } = E;
// Small shared helpers for the Dec 23 (2026) batch of Shorts.
export const W = E.W, H = E.H, GOLD = '#FFD84D';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const tag = (ctx, s, x, y, a, opt = {}) => label(ctx, s, x, y, { size: 42, alpha: a, ...opt });
export const pop = (t, t0, d = 0.3) => 0.86 + 0.14 * easeOut((t - t0) / d);
export const cam = (fov = 38, near = 0.1, far = 5000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
export const fadeIn = (t, t0, d = 0.3) => ramp(t, t0, t0 + d);
export const fade = (t, a, b) => fadeIn(t, a) * (1 - ramp(t, b - 0.3, b));
export function small(ctx, s, align = 'left', a = 0.85) { ctx.save(); ctx.globalAlpha = a; ctx.font = '600 24px Inter'; ctx.textAlign = align; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, align === 'left' ? 40 : W - 40, H - 44); ctx.restore(); }
export async function sky(scene, gain = 0.7) { const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = gain; scene.add(L.mesh); return L; }
export const cover = (ctx, im, k, { z0 = 1, z1 = 1.1, fx = .5, fy = .5 } = {}) => { const s = Math.max(W / im.width, H / im.height) * lerp(z0, z1, k), dw = im.width * s, dh = im.height * s; ctx.drawImage(im, clamp(W / 2 - fx * dw, W - dw, 0), clamp(H / 2 - fy * dh, H - dh, 0), dw, dh); };
export const blank = () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); return { scene, camera: cam() }; };
export async function glb(n, fn = null) { const g = await E.gltf(`assets/${n}.glb`); g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; if (o.material.transparent) o.castShadow = false; fn?.(o, o.material.name || ''); }); return g; }
// key light with shadows + reflections
export function sunLight(scene, dir, { k = 3.6, box = 12, env = 0.7, fill = 0.35, color = 0xfff1df, dist = 60 } = {}) {
  const L = new THREE.DirectionalLight(color, k); L.position.copy(dir).multiplyScalar(dist); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -box, right: box, top: box, bottom: -box, near: 1, far: dist * 2.5 }); L.shadow.bias = -0.0004; L.shadow.normalBias = 0.02; scene.add(L); scene.add(L.target);
  scene.environment = spaceEnv(dir, { fill, renderer: E.renderer }); scene.environmentIntensity = env; return L;
}
// a textured, glowing Sun with a moving-granulation shader
export async function sun3d(r = 1, { glow = 5, gain = 1.5 } = {}) {
  const t = await E.tex('tex/sun.jpg'); const g = new THREE.Group(); const uni = { t: { value: t }, time: { value: 0 }, gain: { value: gain } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 128, 96), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: `varying vec2 u; varying vec3 vN, vV; void main(){ u=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D t; uniform float time, gain; varying vec2 u; varying vec3 vN, vV; void main(){ vec2 d = vec2(sin(u.y*40.+time*.7), cos(u.x*50.+time*.6))*.0012; vec3 c = pow(texture2D(t, u+d+vec2(time*.002,0.)).rgb, vec3(1.7)); float mu = max(dot(vN,vV),0.); c *= mix(vec3(1.,.42,.12), vec3(1.15,1.,.8), pow(mu,.55)); gl_FragColor = vec4(c*gain*(.55+.6*mu), 1.); }` }));
  g.add(m); const a = glowSprite(r * glow, 'rgba(255,214,140,0.55)', 'rgba(255,140,50,0.22)'); g.add(a); g.userData = { uni, mesh: m, glow: a }; return g;
}
// stars smeared into streaks rushing past along -dir (feeling of speed); update(t)
export function streaks({ n = 500, R = 30, L = 60, len = 3, speed = 40, seed = 3, color = 0xbfd4ff, opacity = 0.7, hole = 4, axis = 'z' } = {}) {
  const r = E.rng(seed), b = [], pos = new Float32Array(n * 6), col = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const a = r() * 6.283, q = hole + Math.sqrt(r()) * (R - hole); b.push([Math.cos(a) * q, Math.sin(a) * q, r() * L, 0.5 + r()]); const k = 0.3 + r() * 0.7; col.set([k, k, k, 0, 0, 0], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const s = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); s.frustumCulled = false;
  s.userData.update = (t) => { b.forEach(([x, y, z, k], i) => { const p = ((z + t * speed * k) % L + L) % L - L / 2, e = p - len * k; if (axis === 'z') pos.set([x, y, p, x, y, e], i * 6); else pos.set([p, y, x, e, y, x], i * 6); }); g.attributes.position.needsUpdate = true; }; s.userData.update(0); return s;
}
// firework bursts: list of {t, p:[x,y,z], c:hex, s:size}
export function fireworks(list, { n = 170, scale = 1, size = 2.2, seed = 6 } = {}) {
  const g = new THREE.Group(); const r = E.rng(seed);
  for (const f of list) { const d = [], pos = new Float32Array(n * 9), col = new Float32Array(n * 9), C = new THREE.Color(f.c); for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u), k = (0.85 + r() * 0.2) * (f.s || 20) * scale; d.push(V(q * Math.cos(a) * k, u * k, q * Math.sin(a) * k)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: dotTex(), size: size * scale, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.frustumCulled = false; m.position.set(...f.p); g.add(m);
    m.userData.up = (t) => { const lt = t - f.t; m.visible = lt > 0 && lt < 2.6; if (!m.visible) return; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const q = Math.max(0, lt - j * 0.055), e = 1 - Math.exp(-q * 2.6); pos.set([d[i].x * e, d[i].y * e - 4.2 * scale * q * q, d[i].z * e], (i * 3 + j) * 3); const b = (j ? 0.45 / j : 1) * Math.pow(clamp(1 - lt / 2.5), 1.3) * (lt > 1.1 && ((i * 7 + Math.floor(lt * 18)) % 5 === 0) ? 2.2 : 1) * 1.6; const w = Math.exp(-lt * 5); col.set([lerp(C.r, 1, w) * b, lerp(C.g, 1, w) * b, lerp(C.b, 1, w) * b], (i * 3 + j) * 3); } geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; }; }
  g.userData.update = (t) => g.children.forEach((c) => c.userData.up(t)); return g;
}
// a glowing tube along a curve, revealed with .reveal(0..1)
export function trail(curve, r = 0.02, color = 0xffd36a, seg = 300) { const g = new THREE.TubeGeometry(curve, seg, r, 10); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })); const n = g.index.count; m.userData.reveal = (k) => g.setDrawRange(0, Math.floor(seg * clamp(k)) / seg * n); return m; }
export { glowSprite, spaceEnv, dotTex };
