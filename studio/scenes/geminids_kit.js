import * as E from '../engine.js';
import { fbm, vnoise } from './titan_kit.js';
const { THREE, clamp, lerp, smooth, easeOut } = E;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Geminids kit: night sky dome (procedural stars + Milky Way + horizon glow), Gemini stars, meteor ribbons, ground with pines.

const SKY_R = 800;
const deg = Math.PI / 180;

// ---------- celestial placement: a tangent frame around the radiant ----------
// RA/Dec (deg) of Gemini's brighter stars. Radiant of the Geminids: RA ~112°, Dec ~+33° (right by Castor).
export const GEM = {
  Castor: [113.65, 31.89, 1.6], Pollux: [116.33, 28.03, 1.1], Alhena: [99.43, 16.40, 1.9], Mebsuta: [100.98, 25.13, 3.0], Tejat: [95.74, 22.51, 2.9],
  Propus: [93.72, 22.51, 3.3], Wasat: [110.03, 21.98, 3.5], Mekbuda: [106.03, 20.57, 3.9], Alzirr: [101.32, 12.90, 3.4], kappa: [116.11, 24.40, 3.6],
  upsilon: [113.98, 26.90, 4.1], iota: [111.43, 27.80, 3.8], tau: [107.78, 30.25, 4.4], theta: [103.2, 33.96, 3.6], lambda: [109.52, 16.54, 3.6], nu: [97.24, 20.21, 4.1],
};
export const GEM_LINES = [['Castor', 'tau'], ['tau', 'Mebsuta'], ['Mebsuta', 'Tejat'], ['Tejat', 'Propus'], ['tau', 'theta'], ['tau', 'iota'], ['iota', 'upsilon'], ['upsilon', 'Pollux'],
  ['upsilon', 'Wasat'], ['Wasat', 'Mekbuda'], ['Mekbuda', 'Alhena'], ['Wasat', 'lambda'], ['Mebsuta', 'nu'], ['Mebsuta', 'Alzirr'], ['Pollux', 'kappa']];
export const RADIANT = [112.3, 32.5];
export function celestial(radDir, roll = 0) {
  // world direction of the radiant + basis: e = east-ish (screen-left when looking up), n = north-ish
  const R = radDir.clone().normalize(); const up = V(0, 1, 0);
  let e = up.clone().cross(R).normalize(); let n = R.clone().cross(e).normalize();
  const c = Math.cos(roll), s = Math.sin(roll); const e2 = e.clone().multiplyScalar(c).addScaledVector(n, s), n2 = n.clone().multiplyScalar(c).addScaledVector(e, -s);
  const dir = (ra, dec) => { const x = -(ra - RADIANT[0]) * Math.cos(dec * deg) * deg, y = (dec - RADIANT[1]) * deg; const th = Math.hypot(x, y); if (th < 1e-6) return R.clone();
    const t = e2.clone().multiplyScalar(-x / th).addScaledVector(n2, y / th); // RA grows to the east (screen-left)
    return R.clone().multiplyScalar(Math.cos(th)).addScaledVector(t, Math.sin(th)).normalize(); };
  return { R, e: e2, n: n2, dir };
}

// ---------- sky dome ----------
export function nightSky({ gN = V(0.92, 0.05, 0.38).normalize(), mw = 1.0, glow = 1.0, glowDir = V(0.6, 0, -0.8), glowCol = [0.22, 0.12, 0.06], twilight = 0, twiDir = V(-1, 0, 0), stars = 1 } = {}) {
  const uni = { gN: { value: gN }, mw: { value: mw }, glow: { value: glow }, glowDir: { value: glowDir.clone().normalize() }, glowCol: { value: new THREE.Vector3(...glowCol) }, twi: { value: twilight }, twiDir: { value: twiDir.clone().normalize() }, starK: { value: stars } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 gN, glowDir, glowCol, twiDir; uniform float mw, glow, twi, starK; varying vec3 vW;
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
      float fb(vec3 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n3(p); p*=2.07; a*=.5; } return s; }
      vec3 stars(vec3 d){
        vec3 c = vec3(0.0);
        for(int L=0; L<3; L++){
          float sc = L==0 ? 110.0 : (L==1 ? 260.0 : 520.0);
          vec3 p = d*sc; vec3 cell = floor(p);
          for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) for(int k=-1;k<=1;k++){
            vec3 cc = cell+vec3(i,j,k); float h = h3(cc);
            float th = L==0 ? 0.988 : (L==1 ? 0.972 : 0.955);
            if(h>th){
              vec3 sp = cc+vec3(h3(cc+1.3),h3(cc+2.7),h3(cc+5.1));
              vec3 sd = normalize(sp); float a = acos(clamp(dot(sd,d),-1.,1.))*sc;
              float b = (h-th)/(1.0-th); float sz = L==0 ? 0.06 : (L==1 ? 0.045 : 0.04);
              vec3 tint = mix(vec3(0.72,0.82,1.0), vec3(1.0,0.82,0.6), h3(cc+9.0));
              c += tint * (exp(-a*a/(sz*sz)) * (L==0 ? 4.0 : (L==1 ? 1.4 : 0.7)) + exp(-a*a/(sz*sz*9.))*0.05) * b;
            }
          }
        }
        return c;
      }
      void main(){
        vec3 d = normalize(vW - cameraPosition); float y = d.y;
        float alt = max(y, 0.0);
        vec3 zen = vec3(0.004,0.006,0.016), hor = vec3(0.028,0.034,0.055);
        vec3 col = mix(hor, zen, pow(alt, 0.45));
        // light dome / airglow near the horizon
        float gd = max(dot(normalize(vec3(d.x,0.,d.z)), glowDir), 0.0);
        col += glowCol * pow(gd, 3.0) * exp(-alt*7.0) * glow;
        col += vec3(0.02,0.035,0.03) * exp(-alt*12.0) * 0.6; // faint green airglow
        // twilight (for the crescent-moon shot)
        float td = max(dot(normalize(vec3(d.x,0.,d.z)), twiDir), 0.0);
        col += twi * (vec3(0.55,0.25,0.08) * pow(td, 2.0) * exp(-alt*9.0) + vec3(0.05,0.09,0.2) * pow(td, 1.0) * exp(-alt*2.5));
        // Milky Way band with dust lanes
        float gb = dot(d, gN);
        float band = exp(-gb*gb/(0.13*0.13));
        float n = fb(d*5.0); float n2 = fb(d*14.0 + 3.0);
        float lane = smoothstep(0.45, 0.7, fb(d*7.0+11.0)) * exp(-pow((gb+0.02)/0.05, 2.0));
        vec3 mwc = vec3(0.62,0.66,0.8) * band * (0.35 + 0.9*n*n2) * (1.0 - 0.75*lane);
        col += mwc * 0.12 * mw * smoothstep(0.0, 0.2, alt);
        col += stars(d) * starK * smoothstep(-0.02, 0.12, alt) * (1.0 + band*0.6*mw) * (1.0 - twi*0.7*exp(-alt*3.0));
        if (y < 0.0) col = hor * 0.4;
        gl_FragColor = vec4(col, 1.0);
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(SKY_R + 50, 96, 64), m); mesh.renderOrder = -20; mesh.frustumCulled = false; mesh.userData.uni = uni; return mesh;
}

// ---------- named star sprites ----------
let starTex = null;
function starSprite() {
  if (starTex) return starTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.08, 'rgba(255,255,255,0.9)'); g.addColorStop(0.25, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  starTex = new THREE.CanvasTexture(c); return starTex;
}
export function geminiStars(C) {
  const g = new THREE.Group(); const pos = {};
  for (const [name, [ra, dec, mag]] of Object.entries(GEM)) {
    const d = C.dir(ra, dec); pos[name] = d;
    const col = name === 'Pollux' ? 0xffd9a8 : name === 'Castor' ? 0xe6eeff : 0xffffff;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starSprite(), color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
    const k = Math.pow(2.512, (2.0 - mag) / 2.2); s.scale.setScalar(9 * k); s.position.copy(d).multiplyScalar(SKY_R - 5); s.material.opacity = clamp(0.55 + 0.25 * k); g.add(s);
  }
  g.userData.pos = pos; return g;
}

// ---------- meteors ----------
// m: {t0, dur, d0 (deg from radiant), len (deg), phi (rad), col [r,g,b], b (brightness), w (width)}
export function meteorField(C, maxN = 48) {
  const SEG = 24, NV = maxN * SEG * 2;
  const pos = new Float32Array(NV * 3), col = new Float32Array(NV * 4); const idx = [];
  for (let m = 0; m < maxN; m++) for (let s = 0; s < SEG - 1; s++) { const a = (m * SEG + s) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('acol', new THREE.BufferAttribute(col, 4)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 acol; varying vec4 vC; void main(){ vC = acol; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec4 vC; void main(){ gl_FragColor = vec4(vC.rgb*vC.a, vC.a); }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 5;
  const heads = []; const grp = new THREE.Group(); grp.add(mesh);
  for (let i = 0; i < maxN; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starSprite(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.visible = false; heads.push(s); grp.add(s); }
  const at = (th, phi) => { const t = C.e.clone().multiplyScalar(Math.cos(phi)).addScaledVector(C.n, Math.sin(phi)); return C.R.clone().multiplyScalar(Math.cos(th)).addScaledVector(t, Math.sin(th)); };
  grp.userData.update = (list, t, center) => {
    col.fill(0); let k = 0;
    for (const m of list) {
      if (k >= maxN) break; const lt = t - m.t0; if (lt < 0 || lt > m.dur + 0.25) continue;
      const p = clamp(lt / m.dur); const headTh = (m.d0 + m.len * easeOut(p) * 1.0) * deg; const trail = Math.min(m.len * 0.65, m.len * easeOut(p) * 0.9 + 0.5) * deg;
      const env = Math.min(1, lt / 0.06) * (p < 1 ? (0.55 + 0.45 * Math.sin(p * Math.PI * 0.9 + 0.2)) : Math.max(0, 1 - (lt - m.dur) / 0.25)) * m.b;
      const flare = m.flare ? Math.exp(-Math.pow((p - m.flare) / 0.08, 2)) * 1.6 : 0;
      for (let s = 0; s < SEG; s++) {
        const f = s / (SEG - 1); const th = headTh - trail * f; const d = at(th, m.phi);
        const tang = at(th + 0.001, m.phi).sub(d).normalize(); const side = tang.clone().cross(d).normalize();
        const w = 1.5 * (m.w || 1.4) * (1 - f) ** 0.7 * (1 + flare * 0.6 * (1 - f));
        const pc = d.clone().multiplyScalar(SKY_R).add(center);
        const a = 2.2 * env * (1 - f) ** 1.4 * (1 + flare);
        const cr = lerp(1, m.col[0], f * 0.9 + 0.1), cg = lerp(1, m.col[1], f * 0.9 + 0.1), cb = lerp(1, m.col[2], f * 0.9 + 0.1);
        const base = (k * SEG + s) * 2;
        pos.set([pc.x + side.x * w, pc.y + side.y * w, pc.z + side.z * w, pc.x - side.x * w, pc.y - side.y * w, pc.z - side.z * w], base * 3);
        col.set([cr, cg, cb, a, cr, cg, cb, a], base * 4);
      }
      const h = heads[k]; h.visible = true; h.position.copy(at(headTh, m.phi)).multiplyScalar(SKY_R - 2).add(center); h.scale.setScalar(14 * env * (1 + flare) * (m.w || 1.4) / 1.4); h.material.color.setRGB(lerp(1, m.col[0], 0.4), lerp(1, m.col[1], 0.4), lerp(1, m.col[2], 0.4));
      k++;
    }
    for (let i = k; i < maxN; i++) heads[i].visible = false;
    g.attributes.position.needsUpdate = true; g.attributes.acol.needsUpdate = true;
  };
  return grp;
}
const PAL = [[1.0, 1.0, 0.95], [1.0, 0.92, 0.6], [0.55, 1.0, 0.6], [1.0, 1.0, 0.85], [0.75, 0.9, 1.0], [1.0, 0.85, 0.45]];
export function meteorList({ t0 = 0, t1 = 10, rate = 1.2, seed = 1, minD = 8, maxD = 60, bright = 1, phiC = null, phiW = Math.PI, lenK = 1 } = {}) {
  const r = E.rng(seed); const L = []; let t = t0 + r() * 0.5;
  while (t < t1) { L.push({ t0: t, dur: 0.35 + r() * 0.6, d0: minD + Math.pow(r(), 0.8) * (maxD - minD), len: (6 + r() * 18) * lenK, phi: phiC === null ? r() * Math.PI * 2 : phiC + (r() - 0.5) * 2 * phiW, col: PAL[Math.floor(r() * PAL.length)], b: (0.45 + r() * 0.8) * bright, w: 0.9 + r() * 1.2, flare: r() < 0.25 ? 0.5 + r() * 0.4 : 0 }); t += (0.2 + r() * 1.6) / rate; }
  return L;
}

// ---------- ground: rolling hills, distant ridge, pines ----------
export function hills(seed = 3) {
  return (x, z) => { const d = Math.hypot(x, z); const far = smooth((d - 40) / 220);
    return (fbm(x * 0.012 + seed, z * 0.012, 4) - 0.5) * lerp(5, 40, far) + far * 14 + (fbm(x * 0.08, z * 0.08, 3) - 0.5) * 0.8; };
}
export async function nightGround(scene, hf, { size = 1600, seg = 260, seed = 3 } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hf(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 8, p.getZ(i) / 8);
  const t = await E.tex('tex/lunar_terrain.jpg', { repeat: [1, 1] }); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ color: 0x1a1d16, map: t, roughness: 1, bumpMap: t, bumpScale: 0.6 });
  const ground = new THREE.Mesh(g, m); scene.add(ground);
  // distant mountain ridge silhouette (ring)
  const N = 720, rr = E.rng(seed + 5); const rp = []; const ri = [];
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; const h = 18 + (fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3, 5) - 0.3) * 70; rp.push(Math.cos(a) * 640, -10, Math.sin(a) * 640, Math.cos(a) * 640, h, Math.sin(a) * 640); }
  for (let i = 0; i < N; i++) { const a = i * 2; ri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri);
  scene.add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0x07090e, side: THREE.DoubleSide, fog: false })));
  return ground;
}
let pinesSrc = null;
export async function pines() {
  if (!pinesSrc) { pinesSrc = await E.gltf('assets/pines.glb'); }
  const out = [];
  for (let i = 0; i < 4; i++) { const n = pinesSrc.getObjectByName(`pine${i}`); n.position.set(0, 0, 0); n.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: 0x020304, side: THREE.DoubleSide }); } }); out.push(n); }
  return out;
}
export async function forest(scene, hf, { n = 140, seed = 2, rMin = 25, rMax = 160, arc = [-Math.PI, Math.PI], skip = null } = {}) {
  const P = await pines(); const r = E.rng(seed);
  for (let i = 0; i < n; i++) {
    const a = lerp(arc[0], arc[1], r()); const d = lerp(rMin, rMax, Math.pow(r(), 0.7)); const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (skip && skip(x, z)) continue;
    const t = P[Math.floor(r() * 4)].clone(); const s = 0.7 + r() * 0.7; t.scale.setScalar(s); t.rotation.y = r() * 6; t.position.set(x, hf(x, z) - 0.3, z); scene.add(t);
  }
}
