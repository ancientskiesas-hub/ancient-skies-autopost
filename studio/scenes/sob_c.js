// Star of Bethlehem long-form, PART C: "The line about Herod" + "Candidate three: Jupiter and Venus" (+ the eclipse problem).
// Range: at('not the only thing') - 0.1  ->  at('starts with a coin') - 0.1
// Props: studio/blender_sob_c.py -> assets/sob_c_*.glb. Sky positions: timing/sob_c_sky.json (PyEphem, Jerusalem 31.78N 35.22E).
import * as E from '../engine16.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label } = E;
export const ENGINE = './engine16.js';
export const CAPS = 'star_of_bethlehem';
const W = E.W, H = E.H;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;
const YEL = '#FFD84D';

// ---------- timing ----------
function at(caps, phrase, after = -1) {
  const p = phrase.toLowerCase();
  for (const c of caps) {
    if (c.t0 < after) continue;
    const txt = c.words.map((w) => w.w.toLowerCase()).join(' ');
    const i = txt.indexOf(p);
    if (i >= 0) { const k = txt.slice(0, i).split(' ').filter(Boolean).length; return c.words[Math.min(k, c.words.length - 1)].t; }
  }
  throw new Error('phrase not found: ' + phrase);
}
const win = (t, a, b, d = 0.35) => ramp(t, a, a + d) * (1 - ramp(t, b - d, b));

// ---------- loaders ----------
const GL = {};
async function glb(path, prep) {
  if (!GL[path]) GL[path] = E.gltf(path).then(async (g) => { if (prep) await prep(g); return g; });
  return (await GL[path]).clone(true);
}
let SKY = null, CITYJ = null, HALLJ = null;
async function json(p) { return (await fetch(p)).json(); }
function cam(fov = 40, near = 0.1, far = 6000) { return new THREE.PerspectiveCamera(fov, W / H, near, far); }
const _ray = new THREE.Raycaster();
function groundAt(mesh, x, z) { _ray.set(V(x, 2000, z), V(0, -1, 0)); const h = _ray.intersectObject(mesh, false)[0]; return h ? h.point.y : 0; }

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let GLOW = null;
function glowTex() {
  if (GLOW) return GLOW;
  GLOW = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.07, 'rgba(255,255,255,0.95)'); g.addColorStop(0.2, 'rgba(255,255,255,0.28)'); g.addColorStop(0.5, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  return GLOW;
}
function glow(size, color, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false }));
  s.scale.setScalar(size); return s;
}
function warmEnv(k = 0.05) {
  const pm = new THREE.PMREMGenerator(E.renderer); const sc = new THREE.Scene(); sc.background = new THREE.Color(0x0b0705);
  const em = (c, x, y, z, s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 8), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); sc.add(m); };
  em(0xffa050, 3, 2, 2, 1.2); em(0xff8030, -4, 1.5, -3, 0.9); em(0x6070a0, 0, 6, 0, 1.5); em(0xffc080, 0, 1, 5, 0.7);
  const t = pm.fromScene(sc, k).texture; pm.dispose(); return t;
}

// ---------- shared textures ----------
async function stoneTex() { const t = await E.tex('tex/lunar_terrain.jpg', { repeat: [1, 1] }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
let WOOD = null;
function woodTex() {
  if (WOOD) return WOOD;
  WOOD = canvasTex(1024, 1024, (x, w, h) => {
    const r = E.rng(7); x.fillStyle = '#5a3418'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) { const y = r() * h; const a = 0.05 + r() * 0.16; x.strokeStyle = r() < 0.5 ? `rgba(30,14,5,${a})` : `rgba(140,90,50,${a * 0.7})`; x.lineWidth = 0.6 + r() * 2.6; x.beginPath(); x.moveTo(0, y); for (let k = 0; k <= 20; k++) x.lineTo(k / 20 * w, y + Math.sin(k * 0.6 + i) * 3 + (r() - 0.5) * 2); x.stroke(); }
    for (let i = 0; i < 9; i++) { const cx = r() * w, cy = r() * h; for (let k = 0; k < 8; k++) { x.strokeStyle = `rgba(30,12,4,${0.25 - k * 0.025})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx, cy, 24 + k * 9, 6 + k * 3, 0, 0, 7); x.stroke(); } }
  });
  WOOD.wrapS = WOOD.wrapT = THREE.RepeatWrapping; return WOOD;
}
const GREEK = 'ΤΟΤΕΗΡΩΔΗΣΛΑΘΡΑΚΑΛΕΣΑΣΤΟΥΣΜΑΓΟΥΣΗΚΡΙΒΩΣΕΝΠΑΡΑΥΤΩΝΤΟΝΧΡΟΝΟΝΤΟΥΦΑΙΝΟΜΕΝΟΥΑΣΤΕΡΟΣΚΑΙΙΔΟΥΟΑΣΤΗΡΟΝΕΙΔΟΝΕΝΤΗΑΝΑΤΟΛΗΠΡΟΗΓΕΝΑΥΤΟΥΣ';
let SCRIPT = null;
function scriptTex() {
  if (SCRIPT) return SCRIPT;
  SCRIPT = canvasTex(2048, 1024, (x, w, h) => {
    const r = E.rng(3); const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#d8c08e'); g.addColorStop(0.5, '#e2cc9c'); g.addColorStop(1, '#c9ad78'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${90 + r() * 60},${60 + r() * 40},${30 + r() * 20},${r() * 0.06})`; x.beginPath(); x.arc(r() * w, r() * h, 2 + r() * 22, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(48,28,14,0.85)'; x.font = '44px Cardo'; x.textBaseline = 'alphabetic';
    let k = 0;
    for (const col of [[110, 700], [1140, 1700]]) {
      for (let y = 120; y < h - 60; y += 58) { let xx = col[0]; while (xx < col[1]) { const ch = GREEK[k++ % GREEK.length]; x.fillText(ch, xx, y + (r() - 0.5) * 2); xx += x.measureText(ch).width + 2; } }
    }
    x.strokeStyle = 'rgba(90,60,30,0.25)'; x.lineWidth = 3; x.strokeRect(70, 60, 680, h - 110); x.strokeRect(1100, 60, 650, h - 110);
  });
  return SCRIPT;
}

// ---------- the sky ----------
// alt/az (deg) -> world direction; north = -z, east = +x.
function dirAA(alt, az) { const a = alt * D2R, z = az * D2R; return V(Math.sin(z) * Math.cos(a), Math.sin(a), -Math.cos(z) * Math.cos(a)); }
const SKY_R = 2400;
function skyDome({ sunDir = dirAA(-30, 270), twi = 0, stars = 1, mw = 0.8, mwN = V(0.6, 0.3, 0.74).normalize(), seed = 0 } = {}) {
  const uni = { sunDir: { value: sunDir.clone().normalize() }, twi: { value: twi }, starK: { value: stars }, mw: { value: mw }, mwN: { value: mwN }, seed: { value: seed } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 sunDir, mwN; uniform float twi, starK, mw, seed; varying vec3 vW;
      float h3(vec3 p){ return fract(sin(dot(p+seed, vec3(127.1,311.7,74.7)))*43758.5453); }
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
            float th = L==0 ? 0.99 : (L==1 ? 0.975 : 0.958);
            if(h>th){
              vec3 sp = cc+vec3(h3(cc+1.3),h3(cc+2.7),h3(cc+5.1));
              vec3 sd = normalize(sp); float a = acos(clamp(dot(sd,d),-1.,1.))*sc;
              float b = (h-th)/(1.0-th); float sz = L==0 ? 0.05 : (L==1 ? 0.04 : 0.036);
              vec3 tint = mix(vec3(0.72,0.82,1.0), vec3(1.0,0.82,0.6), h3(cc+9.0));
              c += tint * (exp(-a*a/(sz*sz)) * (L==0 ? 2.6 : (L==1 ? 1.2 : 0.65)) + exp(-a*a/(sz*sz*9.))*0.04) * b;
            }
          }
        }
        return c;
      }
      void main(){
        vec3 d = normalize(vW - cameraPosition); float alt = max(d.y, 0.0);
        vec3 col = mix(vec3(0.026,0.03,0.05), vec3(0.004,0.006,0.016), pow(alt, 0.45));
        col += vec3(0.02,0.035,0.03) * exp(-alt*12.0) * 0.5;
        vec3 sh = normalize(vec3(sunDir.x,0.0001,sunDir.z)); vec3 dh = normalize(vec3(d.x,0.0001,d.z));
        float tw = dot(dh, sh)*0.5+0.5; float hz = exp(-alt*6.5);
        vec3 zen = vec3(0.012,0.03,0.09), away = vec3(0.045,0.055,0.11), warm = vec3(1.0,0.34,0.07), band = vec3(1.0,0.58,0.24);
        vec3 tc = mix(zen, mix(away, mix(band*0.45, warm, pow(tw,6.0)), pow(tw,3.5)), hz);
        tc += band * pow(tw, 30.0) * exp(-alt*12.0) * 0.7;
        tc += vec3(0.08,0.1,0.22) * pow(tw,2.0) * exp(-alt*2.0) * 0.5;
        col += tc * twi;
        float gb = dot(d, mwN); float bandm = exp(-gb*gb/(0.13*0.13));
        float n = fb(d*5.0); float n2 = fb(d*14.0 + 3.0);
        float lane = smoothstep(0.45, 0.7, fb(d*7.0+11.0)) * exp(-pow((gb+0.02)/0.05, 2.0));
        float dark = clamp(1.0 - twi*(0.3 + 2.2*hz*pow(tw,2.0)), 0.0, 1.0);
        col += vec3(0.62,0.66,0.8) * bandm * (0.35 + 0.9*n*n2) * (1.0 - 0.75*lane) * 0.11 * mw * smoothstep(0.0, 0.25, alt) * dark;
        col += stars(d) * starK * smoothstep(-0.01, 0.1, alt) * (1.0 + bandm*0.5*mw) * dark * (1.0 - 0.6*exp(-alt*8.0));
        if (d.y < 0.0) col = vec3(0.01,0.01,0.012);
        gl_FragColor = vec4(col, 1.0);
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(SKY_R + 50, 96, 64), m); mesh.renderOrder = -20; mesh.frustumCulled = false; mesh.userData.uni = uni; return mesh;
}
// a star or planet as a sprite on the sky sphere (relative to the dome's centre)
function skyPoint(dir, mag, color = 0xffffff, k = 1) {
  const deg = clamp(0.15 * Math.pow(2.512, (1.0 - mag) / 2.4), 0.07, 0.95) * k;
  const s = glow(SKY_R * deg * D2R * 2.2, color, clamp(0.45 + (2.5 - mag) * 0.15, 0.35, 1));
  s.position.copy(dir).multiplyScalar(SKY_R - 10); s.renderOrder = 2; return s;
}
const LEO = ['Regulus', 'eta Leo', 'Algieba', 'Adhafera', 'Rasalas', 'Ras Elased', 'Zosma', 'Chertan', 'Denebola'];
const LEO_LINES = [['Regulus', 'eta Leo'], ['eta Leo', 'Algieba'], ['Algieba', 'Adhafera'], ['Adhafera', 'Rasalas'], ['Rasalas', 'Ras Elased'], ['Algieba', 'Zosma'], ['Zosma', 'Denebola'], ['Denebola', 'Chertan'], ['Chertan', 'Regulus'], ['Zosma', 'Chertan']];
const STAR_COL = { Regulus: 0xcfdcff, Pollux: 0xffd2a0, Arcturus: 0xffc890, Antares: 0xff9a70, Betelgeuse: 0xffa878, Aldebaran: 0xffb888, Mars: 0xff8a5a, Jupiter: 0xfff0d8, Venus: 0xfffaf0, Saturn: 0xffe8b8, Mercury: 0xffe9d0 };
function catalogue(group, sky, skip = []) {
  const pos = {};
  for (const [n, [alt, az, mag]] of Object.entries(sky)) {
    if (['Sun', 'Moon'].includes(n) || skip.includes(n)) continue;
    const d = dirAA(alt, az); pos[n] = d;
    if (alt < -1) continue;
    const planet = ['Venus', 'Jupiter', 'Saturn', 'Mars', 'Mercury'].includes(n);
    const s = skyPoint(d, mag, STAR_COL[n] || 0xffffff, planet ? 1.15 : 0.8); group.add(s); s.userData.name = n;
  }
  return pos;
}

// ---------- desert ground ----------
function vnoise(seed) {
  const r = E.rng(seed); const P = Array.from({ length: 1024 }, () => r());
  const h = (a, b) => P[((a * 73856093) ^ (b * 19349663)) & 1023];
  const n2 = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    return lerp(lerp(h(xi, zi), h(xi + 1, zi), u), lerp(h(xi, zi + 1), h(xi + 1, zi + 1), u), v); };
  return (x, z, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * n2(x * f, z * f); a *= 0.5; f *= 2.03; } return s; };
}
async function desert(scene, { seed = 4, view = V(0, 0, -1), near = 1.0, color = 0x6a5238 } = {}) {
  const fb = vnoise(seed);
  const vd = V(view.x, 0, view.z).normalize();
  const hf = (x, z) => { const d = Math.hypot(x, z); const along = (x * vd.x + z * vd.z);
    const far = smooth((d - 60) / 900); const dunes = (fb(x * 0.004 + 3, z * 0.004, 5) - 0.45) * lerp(6 * near, 90, far) + far * 30;
    const ridge = Math.abs(Math.sin(along * 0.012 + fb(x * 0.003, z * 0.003) * 6)) * 6 * smooth((d - 40) / 300);
    return dunes + ridge + (fb(x * 0.06, z * 0.06, 3) - 0.5) * 0.9; };
  const size = 5200, seg = 300;
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  // squeeze resolution toward the centre
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const sx = Math.sign(x) * Math.pow(Math.abs(x) / (size / 2), 2.2) * size / 2, sz = Math.sign(z) * Math.pow(Math.abs(z) / (size / 2), 2.2) * size / 2; p.setXYZ(i, sx, hf(sx, sz), sz); }
  g.computeVertexNormals();
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 9, p.getZ(i) / 9);
  const t = await stoneTex();
  const m = new THREE.MeshStandardMaterial({ color, map: t, roughness: 1, bumpMap: t, bumpScale: 1.2 });
  const ground = new THREE.Mesh(g, m); ground.receiveShadow = true; scene.add(ground);
  return { ground, hf };
}
let FAR = null;
async function farLand() {
  if (!FAR) {
    const fb = vnoise(17); const size = 12000, seg = 240;
    const hf = (x, z) => { const r = Math.hypot(x, z); if (r < 470) return -25; const f = smooth((r - 520) / 2600);
      return lerp(-4, 0, smooth((r - 470) / 60)) + (fb(x * 0.0016 + 5, z * 0.0016, 5) - 0.35) * 300 * f + f * 60 + (fb(x * 0.02, z * 0.02, 3) - 0.5) * 4; };
    const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const sx = Math.sign(x) * Math.pow(Math.abs(x) / (size / 2), 1.8) * size / 2, sz = Math.sign(z) * Math.pow(Math.abs(z) / (size / 2), 1.8) * size / 2; p.setXYZ(i, sx, hf(sx, sz), sz); }
    g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 14, p.getZ(i) / 14);
    const t = await stoneTex();
    FAR = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3a3024, map: t, bumpMap: t, bumpScale: 1.5, roughness: 1 })); FAR.receiveShadow = true; FAR.userData.hf = hf;
  }
  return FAR.clone();
}
async function palms() {
  return glb('assets/sob_c_palms.glb', (g) => g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material.side = THREE.DoubleSide; } }));
}
async function addPalms(scene, hf, list) {
  const P = await palms();
  for (const [k, az, dist, s, ry] of list) { const d = dirAA(0, az).multiplyScalar(dist); const x = d.x, z = d.z; const src = P.getObjectByName(k); const c = src.clone(true); c.position.set(x, hf(x, z) - 0.2, z); c.scale.setScalar(s); c.rotation.y = ry; scene.add(c); }
}

// ---------- props ----------
async function city() {
  return glb('assets/sob_c_city.glb', async (g) => {
    const st = await stoneTex();
    g.traverse((o) => {
      if (!o.isMesh) return; const m = o.material; o.receiveShadow = true; o.castShadow = !/ground|scrub/.test(m.name);
      if (/stone|citywall|palace|temple_white|ground/.test(m.name)) { m.map = st; m.bumpMap = st; m.bumpScale = /ground/.test(m.name) ? 2.0 : 1.4; m.roughness = 0.95; m.needsUpdate = true; }
      if (/ground/.test(m.name)) { m.color.setRGB(0.3, 0.25, 0.19); const t2 = st.clone(); t2.repeat.set(0.12, 0.12); t2.needsUpdate = true; m.map = t2; m.bumpMap = t2; }
      if (/palm_frond/.test(m.name)) m.side = THREE.DoubleSide;
      if (/torch_flame|lamp_window/.test(m.name)) { m.toneMapped = true; }
    });
  });
}
function cityLights(scene, J, { torches = 1, windows = 1, near = null, nLights = 6, k = 1 } = {}) {
  const grp = new THREE.Group(); scene.add(grp);
  for (const p of J.torches) { const s = glow(4.5 * torches, 0xffa050, 0.7); s.position.set(...p); grp.add(s); const s2 = glow(1.2, 0xffe2b0, 1); s2.position.set(...p); grp.add(s2); }
  for (const p of J.windows) { const s = glow(3 * windows, 0xff9a40, 0.5); s.position.set(...p); grp.add(s); }
  if (near) { const L = [...J.torches].sort((a, b) => V(...a).distanceTo(near) - V(...b).distanceTo(near)).slice(0, nLights);
    for (const p of L) { const l = new THREE.PointLight(0xff9a48, 140 * k, 70, 2); l.position.set(...p); scene.add(l); } }
  return grp;
}

// ---------- 2D helpers ----------
function txt(ctx, s, x, y, { size = 40, color = '#fff', a = 1, align = 'center', weight = 800, font = 'Inter', stroke = 0.14, italic = false, shadow = true } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 18; }
  if (stroke) { ctx.lineWidth = size * stroke; ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.shadowBlur = 0; ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore();
}
function tag(ctx, text, x, y, a, opt = {}) { label(ctx, text, x, y, { size: 40, alpha: a, pop: 0.9 + 0.1 * clamp(a * 1.5), ...opt }); }
function simNote(ctx, a, s = 'Simulated sky · Jerusalem') { label(ctx, s, 44, 1030, { size: 22, align: 'left', alpha: a * 0.9, bg: 'rgba(0,0,0,0.5)', border: 'rgba(255,255,255,0.3)', pad: 12, weight: 700 }); }
function illus(ctx, a, s = 'ILLUSTRATION') { label(ctx, s, 44, 1030, { size: 22, align: 'left', alpha: a * 0.9, bg: 'rgba(0,0,0,0.5)', border: 'rgba(255,255,255,0.3)', pad: 12, weight: 700 }); }
function dateCard(ctx, top, main, a, x = W / 2, y = 170, color = YEL) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; const pop = 0.92 + 0.08 * easeOut(a);
  ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.font = '700 26px Inter'; const w1 = ctx.measureText(top).width; ctx.font = '86px Anton'; const w2 = ctx.measureText(main).width; const bw = Math.max(w1, w2) + 90;
  E.roundRect(ctx, -bw / 2, -78, bw, 156, 22); ctx.fillStyle = 'rgba(6,8,22,0.72)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,216,77,0.55)'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 26px Inter'; ctx.fillStyle = 'rgba(225,230,255,0.9)'; ctx.fillText(top.toUpperCase(), 0, -42);
  ctx.font = '86px Anton'; ctx.fillStyle = color; ctx.fillText(main, 0, 22); ctx.restore();
}
function skyLabel(ctx, p, text, a, { dx = 0, dy = -46, size = 30, color = '#fff', sub = null, ring = 0 } = {}) {
  if (a <= 0.01 || !p.vis) return;
  if (ring) { ctx.save(); ctx.globalAlpha = a * 0.8; ctx.strokeStyle = 'rgba(255,216,77,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, ring, 0, 7); ctx.stroke(); ctx.restore(); }
  label(ctx, text, p.x + dx, p.y + dy, { size, alpha: a, color, sub, bg: 'rgba(6,10,26,0.62)', border: 'rgba(160,180,255,0.4)', pad: 14 });
}
function constLines(ctx, pts, lines, a, color = 'rgba(170,195,255,0.55)') {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash([]);
  for (const [u, v] of lines) { const p = pts[u], q = pts[v]; if (!p || !q || !p.vis || !q.vis) continue; const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy); if (L < 30) continue; const g = 12 / L;
    ctx.beginPath(); ctx.moveTo(p.x + dx * g, p.y + dy * g); ctx.lineTo(q.x - dx * g, q.y - dy * g); ctx.stroke(); }
  ctx.restore();
}
function quote(ctx, a, t) {
  if (a <= 0.01) return;
  const lines = ['“…enquired of them diligently', 'what time the star appeared.”'];
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, 220, 0, 640); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, 'rgba(0,0,0,0.5)'); g.addColorStop(0.75, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 220, W, 420);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => { const k = ramp(a, 0.2 + i * 0.25, 0.7 + i * 0.25); ctx.globalAlpha = a * (0.3 + 0.7 * k);
    ctx.font = 'italic 600 78px "Crimson Text"'; ctx.shadowColor = 'rgba(255,170,80,0.55)'; ctx.shadowBlur = 26; ctx.fillStyle = '#fbe9c6'; ctx.fillText(l, W / 2, 360 + i * 96); });
  ctx.shadowBlur = 0; ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(255,216,140,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 230, 520); ctx.lineTo(W / 2 + 230, 520); ctx.stroke();
  ctx.font = '600 30px "Crimson Text"'; ctx.fillStyle = 'rgba(255,226,170,0.95)'; ctx.fillText('MATTHEW 2:7  ·  KING JAMES VERSION', W / 2, 560);
  ctx.restore();
}
// timeline 7 BC ... AD 1 (no year zero). idx 0 = start of 7 BC, idx 7 = start of AD 1
const TLX = (idx) => 250 + idx * 202;
function timeline(ctx, a, { herod = 3.25, herodGhost = null, aug = 0, jun = 0, junOK = 0, bad = 0, y = 470, ecl = null } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a;
  E.roundRect(ctx, 150, y - 230, W - 300, 420, 30); ctx.fillStyle = 'rgba(6,9,24,0.78)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(140,170,255,0.45)'; ctx.stroke();
  // shaded 'after Herod' region
  if (bad > 0.01) { ctx.save(); ctx.globalAlpha = a * bad; ctx.fillStyle = 'rgba(255,70,70,0.16)'; ctx.fillRect(TLX(herod), y - 150, TLX(7) - TLX(herod) + 40, 250); ctx.restore(); }
  ctx.strokeStyle = 'rgba(220,228,255,0.85)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(TLX(0) - 30, y); ctx.lineTo(TLX(7) + 40, y); ctx.stroke();
  const names = ['7 BC', '6 BC', '5 BC', '4 BC', '3 BC', '2 BC', '1 BC', 'AD 1'];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) { ctx.fillStyle = '#e8ecff'; ctx.fillRect(TLX(i) - 2, y - 14, 4, 28); ctx.font = '800 30px Inter'; ctx.fillStyle = 'rgba(230,236,255,0.95)'; ctx.fillText(names[i], TLX(i) + (i < 7 ? 101 : 0), y + 50); }
  const pin = (idx, text, sub, col, k, up = true, off = 110) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = a * k; const x = TLX(idx); const yy = up ? y - off : y + 120;
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, yy + (up ? 30 : -30)); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill();
    ctx.font = '800 30px Inter'; const tw = Math.max(ctx.measureText(text).width, sub ? (ctx.font = '600 22px Inter', ctx.measureText(sub).width) : 0) + 36;
    const bx = clamp(x - tw / 2, 170, W - 170 - tw); E.roundRect(ctx, bx, yy - 32, tw, sub ? 74 : 60, 14); ctx.fillStyle = 'rgba(10,14,34,0.95)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
    ctx.font = '800 30px Inter'; ctx.fillStyle = '#fff'; ctx.fillText(text, bx + tw / 2, yy - 4); if (sub) { ctx.font = '600 22px Inter'; ctx.fillStyle = col; ctx.fillText(sub, bx + tw / 2, yy + 26); }
    ctx.restore(); };
  if (herodGhost !== null) { ctx.save(); ctx.globalAlpha = a * 0.35; ctx.fillStyle = '#ff7a7a'; ctx.beginPath(); ctx.arc(TLX(herodGhost), y, 10, 0, 7); ctx.fill(); ctx.restore(); }
  if (ecl) pin(ecl.idx, ecl.text, ecl.sub, '#ff9a6a', ecl.k, false);
  pin(herod, 'Herod dies', herod < 4 ? '4 BC' : 'early 1 BC?', '#ff7a7a', 1, true, 178);
  const ok = junOK;
  pin(4.62, 'Aug 12, 3 BC', 'Jupiter + Venus', ok > 0.5 ? '#7CFF8A' : bad > 0.5 ? '#ff9a9a' : YEL, aug, false);
  pin(5.46, 'Jun 17, 2 BC', 'Jupiter + Venus', ok > 0.5 ? '#7CFF8A' : bad > 0.5 ? '#ff9a9a' : YEL, jun, true, 96);
  ctx.restore();
}

// ---------- red Moon (eclipse) ----------
async function eclipseMoon(radius, { red = 1 } = {}) {
  const t = await E.tex('tex/moon.jpg');
  const uni = { map: { value: t }, red: { value: red }, sh: { value: V(0.35, 0.25, 0) } };
  const m = new THREE.ShaderMaterial({ uniforms: uni,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float red; uniform vec3 sh; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 c = pow(texture2D(map, vUv).rgb, vec3(2.2));
        vec2 q = vN.xy; float d = length(q - sh.xy*0.9);
        float limb = pow(max(dot(vN, vV), 0.0), 0.35);
        vec3 full = c * 2.2 * limb;
        float L = dot(c, vec3(0.333));
        vec3 cop = L * mix(vec3(0.85,0.06,0.015), vec3(1.0,0.26,0.06), smoothstep(0.2, 1.3, d)) * (0.5 + 1.0*smoothstep(0.3,1.2,d)) * limb * 2.0;
        cop += vec3(0.05,0.09,0.16) * smoothstep(0.95, 1.25, d) * 0.25 * limb;
        vec3 o = mix(full, cop * 0.42, red);
        gl_FragColor = vec4(red > 0.5 ? o : pow(o, vec3(1.0/2.2)), 1.0); }` });
  const g = new THREE.Group(); const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 128, 96), m); mesh.rotation.y = -1.6; g.add(mesh);
  const halo = glow(radius * 6, 0xc04020, 0.22); g.add(halo);
  g.userData = { uni, halo }; return g;
}

// =====================================================================
export async function partShots(caps) {
  const A0 = at(caps, 'not the only thing') - 2; const T = (p, a = A0) => at(caps, p, a);
  SKY = await json('timing/sob_c_sky.json'); CITYJ = await json('assets/sob_c_city.json'); HALLJ = await json('assets/sob_c_hall.json');
  try { await document.fonts.load('italic 600 60px "Crimson Text"'); await document.fonts.load('600 30px "Crimson Text"'); await document.fonts.load('44px Cardo'); } catch (e) {}
  const START = T('not the only thing') - 0.1, END = T('starts with a coin') - 0.1;
  const a = {
    herod: T('remember king herod'), read: T("read matthew's account"), magi: T('when the magi show'), troubled: T('herod is troubled'), calls: T('he calls them in privately'), inq: T('inquired of them'),
    now: T('now', T('time the star appeared')), ifhuge: T('if a huge blazing'), king: T("the king wouldn't need"), so: T('so', T('strangers when it showed')), clue: T('big clue'), maybe: T("maybe the star wasn't"),
    maybe2: T('maybe it was something'), only: T('only trained sky watchers'), hang: T('hang on to that idea'), modern: T('most talked about modern'), first: T('but first'), bright: T('the brightest candidate'),
    ifwant: T('if you want something truly'), aug: T('on the morning of august'), leo: T('dawn sky in the constellation leo'), very: T('they were very close'), within: T('well within the width'), venus: T('venus is the brightest'),
    jup2: T('is usually') - 0.45, put: T('put them'), june: T('then on the evening of june'), again: T('jupiter and venus met again'), soclose: T('and this time they were so'), merged: T('merged into'), single: T('a single'),
    west: T('in the west after sunset'), hoping: T('if you were hoping'), best: T('this is the best match'), problem: T("but here's the problem"), remember: T('remember that eclipse'), if4: T('if herod died in 4 bc'), both: T('then both of these'),
    gone: T("after he's gone"), deal: T('deal'), unless: T('unless the eclipse'), some: T('some scholars argue'), total: T('total lunar eclipse'), jan: T('in january of 1 bc'), push: T('which would push'), room: T('make room'),
    debate: T('this debate is still alive'), just: T('just this year'), paper: T('a paper by geologist'), argued: T('argued for the 3'), coins: T('using coins'), governors: T('of roman governors'), most: T('most historians still favor'),
    lives: T('lives or'), theory: T('but the theory a lot'), nothing: T("doesn't need anything bright"),
  };
  const shots = []; const add = (t0, build, extra = {}) => shots.push({ t0, build, ...extra });

  // ---------------------------------------------------------- city night scene factory
  async function nightCity({ fog = 0.0016, twi = 0, sun = dirAA(-30, 280), mw = 0.9, hemi = 0.7, moon = 0.9 } = {}) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
    scene.fog = new THREE.FogExp2(0x0a0e1c, fog);
    const sky = skyDome({ sunDir: sun, twi, mw, mwN: V(0.55, 0.45, 0.7).normalize() }); scene.add(sky);
    const c = await city(); scene.add(c);
    scene.add(await farLand());
    scene.add(new THREE.HemisphereLight(0x5a6c9a, 0x1a1208, hemi));
    const ml = new THREE.DirectionalLight(0x9fb4ff, moon); ml.position.set(-300, 260, 200); scene.add(ml);
    let ground = null; c.traverse((o) => { if (o.isMesh && o.material.name === 'ground') ground = o; }); c.updateMatrixWorld(true);
    return { scene, sky, city: c, ground };
  }

  // 1. Jerusalem at night, torch-lit; "remember King Herod?"
  add(START, async () => {
    const N = await nightCity({ fog: 0.0011 }); const c = cam(36, 0.5, 8000);
    cityLights(N.scene, CITYJ, { near: V(-120, 40, 10), nLights: 8, k: 1.4 });
    return { scene: N.scene, camera: c, bloom: [0.9, 0.55, 0.35], exposure: 1.25,
      update(lt) { const k = ease(lt / 5.0); c.position.set(lerp(-420, -380, k), lerp(95, 82, k), lerp(150, 120, k)); c.lookAt(lerp(-60, -70, k), 22, lerp(-10, -5, k)); N.sky.position.copy(c.position); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'King Herod', W / 2, 190, win(t, a.herod, a.read + 0.4), { sub: 'ruler of Judea · palace in Jerusalem', size: 50 });
        illus(ctx, ramp(lt, 0.3, 0.8));
      } };
  });

  // 2. "Read Matthew's account closely" - an old scroll by lamplight
  add(a.read - 0.1, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050302); scene.fog = new THREE.Fog(0x050302, 3, 9);
    const d = await deskProp(); scene.add(d);
    scene.environment = warmEnv(); scene.environmentIntensity = 0.5;
    const lamp = new THREE.PointLight(0xffa860, 2.2, 6, 2); lamp.position.set(-0.015, 1.03, -0.38); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; scene.add(lamp);
    const fill = new THREE.PointLight(0x6070b0, 0.6, 10, 2); fill.position.set(-1.8, 1.8, 1.6); scene.add(fill);
    const rim = new THREE.SpotLight(0xffb070, 5, 8, 0.6, 0.7, 2); rim.position.set(-2.2, 2.0, -1.2); rim.target.position.set(-0.6, 0.9, 0); scene.add(rim, rim.target);
    const flame = glow(0.06, 0xffb060, 0.8); flame.position.set(-0.015, 0.975, -0.38); scene.add(flame); const fl2 = glow(0.3, 0xff9040, 0.18); fl2.position.copy(flame.position); scene.add(fl2);
    const c = cam(30, 0.02, 50);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.75], exposure: 1.0,
      update(lt) { const k = ease(lt / 3.4); c.position.set(lerp(-0.95, -0.75, k), lerp(1.32, 1.22, k), lerp(0.62, 0.5, k)); c.lookAt(lerp(-0.6, -0.5, k), 0.92, -0.02); lamp.intensity = 2.2 * (0.93 + 0.07 * Math.sin(lt * 23) * Math.sin(lt * 7.3)); },
      overlay(ctx, lt, dur, t) { tag(ctx, "Matthew's account", W / 2, 170, win(t, a.read + 0.3, a.magi + 0.4), { sub: 'Gospel of Matthew, chapter 2' }); } };
  });

  // 3. the Magi arrive at Jerusalem - silhouettes against the torch-lit walls
  add(a.magi - 0.1, async () => {
    const N = await nightCity({ fog: 0.0016, hemi: 0.5 }); const c = cam(30, 0.3, 8000);
    cityLights(N.scene, CITYJ, { near: V(-160, 30, 0), nLights: 8, k: 1.0 });
    const cv = await caravan(); N.scene.add(cv.root);
    const gx = (x, z) => groundAt(N.ground, x, z);
    return { scene: N.scene, camera: c, bloom: [0.85, 0.55, 0.35], exposure: 1.3,
      update(lt) { cv.walk(lt, -266 + lt * 1.15, 60, gx); const k = ease(lt / 6);
        const cx = lerp(-302, -298, k), cz = 86; c.position.set(cx, gx(cx, cz) + 1.1, cz); c.lookAt(-180, gx(-180, 20) + 9, 20); N.sky.position.copy(c.position); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Jerusalem', W / 2, 170, win(t, a.magi + 1.2, a.calls + 0.3)); illus(ctx, ramp(lt, 0.2, 0.6)); } };
  });

  // 4. Herod's hall - the quote
  add(a.calls - 0.1, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020101); scene.fog = new THREE.FogExp2(0x140905, 0.022);
    const h = await hallProp(); scene.add(h);
    scene.environment = warmEnv(0.04); scene.environmentIntensity = 0.35;
    scene.add(new THREE.HemisphereLight(0x302030, 0x100604, 0.25));
    const fl = [];
    HALLJ.torches.forEach((p, i) => { const s = glow(i >= 16 ? 2.6 : 1.4, 0xffa040, 0.9); s.position.set(...p); scene.add(s); const s2 = glow(i >= 16 ? 0.7 : 0.4, 0xfff0c0, 1); s2.position.set(...p); scene.add(s2);
      if (i >= 16 || i % 3 === 0) { const l = new THREE.PointLight(0xff8a3a, i >= 16 ? 16 : 7, 22, 1.7); l.position.set(p[0], p[1] + 0.3, p[2]); scene.add(l); fl.push([l, l.intensity, i]); } });
    const throneL = new THREE.SpotLight(0xffb070, 70, 30, 0.45, 0.8, 1.6); throneL.position.set(0, 8, -9); throneL.target.position.set(0, 2, -17.6); throneL.castShadow = true; throneL.shadow.mapSize.set(1024, 1024); scene.add(throneL, throneL.target);
    // drifting smoke / dust motes in the light
    const motes = dust(900, V(0, 3, -8), V(14, 6, 24), 0xffc090, 0.06); scene.add(motes);
    const c = cam(38, 0.05, 200);
    return { scene, camera: c, bloom: [0.6, 0.5, 0.7], exposure: 0.95,
      update(lt) { const k = ease(lt / 8.5); c.position.set(lerp(1.4, 0.6, k), lerp(1.75, 1.7, k), lerp(-1.5, -3.6, k)); c.lookAt(lerp(0.3, 0.1, k), 2.4, -17.6);
        for (const [l, i0, i] of fl) l.intensity = i0 * (0.88 + 0.12 * Math.sin(lt * 9 + i * 1.7) * Math.sin(lt * 5.3 + i)); motes.rotation.y = lt * 0.01; motes.position.y = Math.sin(lt * 0.3) * 0.1; },
      overlay(ctx, lt, dur, t) { tag(ctx, "Herod's court", W / 2, 150, win(t, a.calls + 0.2, a.inq - 0.1)); quote(ctx, win(t, a.inq - 0.25, a.now + 0.3, 0.5), t); illus(ctx, ramp(lt, 0.2, 0.6)); } };
  });

  // 5. hypothetical: a huge blazing object hanging over the city for weeks
  add(a.now - 0.1, async () => {
    const N = await nightCity({ fog: 0.0012, mw: 0.5 }); const c = cam(44, 0.5, 8000);
    cityLights(N.scene, CITYJ, { near: V(-60, 40, 60), nLights: 6, k: 1.3 });
    const com = comet(); N.scene.add(com);
    const lightC = new THREE.DirectionalLight(0xbfd8ff, 0); lightC.position.set(100, 400, -300); N.scene.add(lightC);
    return { scene: N.scene, camera: c, bloom: [0.9, 0.6, 0.35], exposure: 1.2,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-60, -40, k), 70, lerp(260, 240, k)); c.lookAt(lerp(-10, 0, k), lerp(75, 92, k), -100); N.sky.position.copy(c.position);
        const on = ramp(t, a.ifhuge, a.ifhuge + 1.2) * (1 - ramp(t, a.king + 1.0, a.so - 0.2)); com.userData.set(on, c); lightC.intensity = on * 0.5; },
      overlay(ctx, lt, dur, t) { tag(ctx, 'If it were huge and blazing…', W / 2, 160, win(t, a.ifhuge + 0.4, a.king + 0.2), { color: '#fff' });
        tag(ctx, '…why ask strangers when it appeared?', W / 2, 160, win(t, a.king + 0.25, a.so + 0.2), { color: YEL });
        illus(ctx, ramp(lt, 0.2, 0.6), 'HYPOTHETICAL'); } };
  });

  // 6. "that line is a big clue. Maybe the star wasn't spectacular at all." - an ordinary night over the rooftops
  add(a.so - 0.1, async () => {
    const N = await nightCity({ fog: 0.0012, mw: 1.0 }); const c = cam(50, 0.5, 8000);
    cityLights(N.scene, CITYJ, { near: V(0, 40, 0), nLights: 8, k: 1.3 });
    return { scene: N.scene, camera: c, bloom: [0.85, 0.55, 0.4], exposure: 1.25,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-20, -16, k), 72, lerp(125, 120, k)); c.lookAt(lerp(60, 80, k), lerp(60, 105, k), lerp(-160, -170, k)); N.sky.position.copy(c.position); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'A big clue', W / 2, 170, win(t, a.clue - 0.2, a.maybe + 0.1), { color: YEL });
        tag(ctx, 'Maybe it wasn’t spectacular at all', W / 2, 170, win(t, a.maybe + 0.15, a.maybe2 + 0.5)); illus(ctx, ramp(lt, 0.2, 0.6)); } };
  });

  // 7. trained sky-watchers on a rooftop
  add(a.maybe2 - 0.1, async () => {
    const N = await nightCity({ fog: 0.0014, mw: 1.1, hemi: 0.35 }); const c = cam(40, 0.05, 8000);
    cityLights(N.scene, CITYJ, { near: V(30, 40, 30), nLights: 4 });
    const r = await roofProp(); const gx = (x, z) => groundAt(N.ground, x, z); const rx = 46, rz = 110; r.position.set(rx, gx(rx, rz) + 7, rz); r.rotation.y = 0.4; N.scene.add(r);
    const lamp = new THREE.PointLight(0xffa860, 3, 6, 2); const lp = V(0.62, 0.55, -0.85).applyAxisAngle(V(0, 1, 0), 0.4).add(r.position); lamp.position.copy(lp); N.scene.add(lamp);
    const fl = glow(0.12, 0xffc070, 1); fl.position.copy(lp); N.scene.add(fl);
    const rimL = new THREE.DirectionalLight(0x8aa0ff, 0.5); rimL.position.set(rx - 30, 60, rz - 60); N.scene.add(rimL);
    return { scene: N.scene, camera: c, bloom: [0.85, 0.55, 0.4], exposure: 1.3,
      update(lt, dur) { const k = ease(lt / dur); const off = V(lerp(-1.6, -2.0, k), lerp(0.9, 0.75, k), lerp(3.4, 3.9, k)).applyAxisAngle(V(0, 1, 0), 0.4); c.position.copy(r.position).add(off);
        const tg = V(lerp(-0.6, -0.9, k), lerp(3.4, 4.4, k), -8).applyAxisAngle(V(0, 1, 0), 0.4).add(r.position); c.lookAt(tg); N.sky.position.copy(c.position); lamp.intensity = 3 * (0.92 + 0.08 * Math.sin(lt * 19)); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Only trained sky-watchers would notice', W / 2, 170, win(t, a.only - 0.1, a.hang + 0.2)); illus(ctx, ramp(lt, 0.2, 0.6)); } };
  });

  // ---------------------------------------------------------- dusk / dawn sky scene factory
  async function skyScene(key, { view, camH = 1.7, twi = 1, palmsList = [], seed = 4, groundCol = 0x5a4430, mw = 0.4, skip = [] }) {
    const S = SKY[key]; const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
    const sun = dirAA(S.Sun[0], S.Sun[1]);
    const sky = skyDome({ sunDir: sun, twi, mw, seed: 2 }); scene.add(sky);
    const cel = new THREE.Group(); scene.add(cel); const pos = catalogue(cel, S, skip);
    const D = await desert(scene, { seed, view, color: groundCol });
    const sh = V(sun.x, 0, sun.z).normalize();
    const hemi = new THREE.HemisphereLight(0x8a90c0, 0x140c06, 0.18 + 0.3 * twi); scene.add(hemi);
    const dl = new THREE.DirectionalLight(0xff9a60, 0.12 * twi); dl.position.copy(sh.clone().multiplyScalar(500).add(V(0, 40, 0))); scene.add(dl);
    scene.fog = new THREE.FogExp2(0x2a2a3a, 0.00045);
    if (palmsList.length) await addPalms(scene, D.hf, palmsList);
    return { scene, sky, cel, pos, hf: D.hf, ground: D.ground, sun };
  }
  const follow = (S, c) => { S.sky.position.copy(c.position); S.cel.position.copy(c.position); };
  const P = (S, n, c) => E.project(S.pos[n].clone().multiplyScalar(SKY_R).add(c.position), c);

  // 8. "Hang on to that idea... But first, the brightest candidate" - dusk over the desert, chapter card
  add(a.hang - 0.1, async () => {
    const S = await skyScene('jun2bc', { view: dirAA(0, 276), twi: 0.85, palmsList: [['palm2', 262, 70, 1, 0.4], ['palm0', 259, 78, 1.1, 1.2], ['palm3', 256, 74, 0.9, 2.2], ['palm1', 300, 95, 1, 2], ['shrub0', 280, 26, 1.2, 0], ['shrub1', 292, 34, 1.4, 1]] });
    // the planets stay faint until "truly dazzling"
    const pl = S.cel.children.filter((s) => ['Venus', 'Jupiter'].includes(s.userData.name)); pl.forEach((s) => { s.userData.o = s.material.opacity; s.userData.s = s.scale.x; });
    const c = cam(42, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.85, 0.5, 0.45], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); const p = dirAA(0, 276 - 90); c.position.set(p.x * lerp(-14, 14, k), S.hf(0, 0) + lerp(2.0, 5.0, k), p.z * lerp(-14, 14, k)); c.position.y = S.hf(c.position.x, c.position.z) + lerp(2, 5, k);
        const look = dirAA(lerp(9, 16, k), 276); c.lookAt(c.position.clone().add(look)); follow(S, c);
        const b = ramp(t, a.ifwant, a.ifwant + 1.5); pl.forEach((s) => { s.material.opacity = s.userData.o * (0.3 + 0.7 * b); s.scale.setScalar(s.userData.s * (0.6 + 0.4 * b)); }); },
      overlay(ctx, lt, dur, t) {
        const ca = win(t, a.first + 0.1, a.aug - 0.2, 0.4);
        if (ca > 0.01) { E.bigText(ctx, 'CANDIDATE 3', W / 2, 300, { size: 120, alpha: ca, color: '#fff', pop: 0.9 + 0.1 * easeOut(ca) }); txt(ctx, 'Jupiter + Venus', W / 2, 410, { size: 54, color: YEL, a: ca }); }
        tag(ctx, 'The most talked-about modern theory → later', W / 2, 170, win(t, a.modern - 0.3, a.first - 0.1), { size: 34 });
        simNote(ctx, ramp(lt, 0.3, 0.8), 'Simulated sky · evening, June 2 BC');
      } };
  });

  // 9. Aug 12, 3 BC - dawn, Leo, the pair low in the east
  add(a.aug - 0.15, async () => {
    const S = await skyScene('aug3bc', { view: dirAA(0, 72), twi: 0.55, mw: 0.5, seed: 7, palmsList: [['palm1', 52, 60, 1.1, 0.3], ['palm2', 49, 66, 1.0, 1.4], ['palm0', 90, 85, 1, 2.2], ['shrub0', 75, 20, 1.4, 0]] });
    const c = cam(34, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, S.hf(0, 0) + 1.8, 0); c.lookAt(c.position.clone().add(dirAA(lerp(11, 13.5, k), lerp(68, 70.5, k)))); c.fov = lerp(34, 30, k); c.updateProjectionMatrix(); follow(S, c); },
      overlay(ctx, lt, dur, t) {
        const pts = {}; for (const n of LEO) pts[n] = P(S, n, c);
        constLines(ctx, pts, LEO_LINES, 0.7 * ramp(t, a.leo, a.leo + 0.8));
        const pl = P(S, 'Venus', c); const pr = pts.Regulus;
        txt(ctx, 'LEO', pts.Adhafera.x - 10, pts.Adhafera.y - 70, { size: 34, color: 'rgba(190,210,255,0.95)', a: ramp(t, a.leo + 0.3, a.leo + 1.0), weight: 800 });
        skyLabel(ctx, pl, 'Venus + Jupiter', ramp(t, a.aug + 1.6, a.aug + 2.2), { dy: -70, ring: 28 });
        if (pr.vis) txt(ctx, 'Regulus', pr.x, pr.y + 34, { size: 24, color: 'rgba(210,225,255,0.85)', a: ramp(t, a.leo + 0.5, a.leo + 1.2), weight: 700 });
        dateCard(ctx, 'dawn · looking east', 'AUGUST 12, 3 BC', win(t, a.aug + 0.1, a.very + 0.2, 0.4), W / 2, 170);
        simNote(ctx, ramp(lt, 0.3, 0.8), 'Simulated sky · dawn, Aug 12, 3 BC · Jerusalem');
      } };
  });

  // 10. zoom: well within the width of the Moon; Venus brightest, Jupiter second
  add(a.very - 0.1, async () => {
    const S = await skyScene('aug3bc', { view: dirAA(0, 72), twi: 0.18, mw: 0.5, seed: 7, skip: ['Venus', 'Jupiter'] });
    // the pair drawn as real separate points (0.14 deg apart)
    const vd = dirAA(SKY.aug3bc.Venus[0], SKY.aug3bc.Venus[1]), jd = dirAA(SKY.aug3bc.Jupiter[0], SKY.aug3bc.Jupiter[1]);
    const mid = vd.clone().add(jd).normalize();
    const c = cam(30, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.4, 0.6], exposure: 1.1,
      update(lt, dur) { const k = ease(clamp(lt / 3.2)); c.position.set(0, S.hf(0, 0) + 1.8, 0); c.lookAt(c.position.clone().add(mid)); c.fov = Math.exp(lerp(Math.log(30), Math.log(1.25), k)); c.updateProjectionMatrix(); follow(S, c); S.sky.material.uniforms.starK.value = lerp(1, 0, clamp(k * 1.6)); S.sky.material.uniforms.twi.value = lerp(0.18, 0.07, k); },
      overlay(ctx, lt, dur, t) {
        // planets drawn in 2D so their glow keeps a natural size while the lens zooms
        const pv = E.project(vd.clone().multiplyScalar(SKY_R).add(c.position), c), pj = E.project(jd.clone().multiplyScalar(SKY_R).add(c.position), c);
        const pxDeg = H / c.fov;
        const star = (p, r, col, k) => { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, col.replace('A', '0.95')); g.addColorStop(0.35, col.replace('A', String(0.25 * k))); g.addColorStop(1, col.replace('A', '0')); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); };
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; star(pv, 64, 'rgba(255,250,240,A)', 1.3); star(pj, 40, 'rgba(255,236,200,A)', 1); ctx.restore();
        const zk = ramp(lt, 2.6, 3.4);
        // Moon-width ring for scale (0.52 deg)
        const cx = (pv.x + pj.x) / 2, cy = (pv.y + pj.y) / 2; const R = 0.26 * pxDeg;
        if (zk > 0.01) { ctx.save(); ctx.globalAlpha = zk * 0.9; ctx.setLineDash([14, 10]); ctx.strokeStyle = 'rgba(220,230,255,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); ctx.restore();
          txt(ctx, 'width of the full Moon', cx, cy - R - 34, { size: 28, color: 'rgba(225,232,255,0.95)', a: zk, weight: 700 });
          txt(ctx, 'about 0.14° apart', cx, cy + 70, { size: 30, color: YEL, a: win(t, a.within + 0.4, a.venus + 0.2), weight: 800 }); }
        skyLabel(ctx, pv, 'Venus', win(t, a.venus, dur + a.very, 0.3), { dx: -150, dy: 0, sub: 'brightest planet', size: 32 });
        skyLabel(ctx, pj, 'Jupiter', win(t, a.jup2 - 0.1, dur + a.very, 0.3), { dx: 150, dy: 0, sub: 'usually 2nd brightest', size: 32 });
        simNote(ctx, ramp(lt, 0.3, 0.8), 'Simulated sky · zoomed in');
      } };
  });

  // 11. GOLDEN SHOT: June 17, 2 BC - the two planets merge in the west after sunset
  add(a.june - 0.15, async () => {
    const S = await skyScene('jun2bc', { view: dirAA(0, 276), twi: 0.8, mw: 0.3, seed: 5, skip: ['Venus', 'Jupiter'], palmsList: [['palm2', 262, 95, 1.2, 0.4], ['palm0', 259, 104, 1.0, 1.2], ['palm3', 265, 110, 0.9, 2.5], ['shrub0', 285, 30, 1.5, 0], ['shrub1', 270, 40, 1.6, 1]] });
    const R17 = SKY.jun2bc.Regulus;
    const dayPos = (d, n) => { const s = SKY['jun2bc_' + d]; const r = s.Regulus; return [s[n][0] - r[0] + R17[0], s[n][1] - r[1] + R17[1]]; };
    const ven = skyPoint(V(0, 1, 0), -4.3, STAR_COL.Venus, 1.15), jup = skyPoint(V(0, 1, 0), -1.6, STAR_COL.Jupiter, 1.15); S.cel.add(ven, jup);
    const merged = glow(SKY_R * 1.1 * D2R * 2.2, 0xfff6e6, 0); merged.renderOrder = 3; S.cel.add(merged);
    const c = cam(46, 0.5, 9000); let day = 14, vd = V(), jd = V();
    return { scene: S.scene, camera: c, bloom: [0.9, 0.5, 0.42], exposure: 1.12,
      update(lt, dur, t) {
        const f = clamp((t - (a.june + 0.4)) / (a.merged + 0.5 - a.june - 0.4)) * 3; day = 14 + f; const i0 = Math.min(2, Math.floor(f)), fr = f - i0;
        const pv = dayPos(14 + i0, 'Venus'), pv1 = dayPos(15 + i0, 'Venus'), pj = dayPos(14 + i0, 'Jupiter'), pj1 = dayPos(15 + i0, 'Jupiter');
        const sm = smooth(fr);
        vd.copy(dirAA(lerp(pv[0], pv1[0], sm), lerp(pv[1], pv1[1], sm))); jd.copy(dirAA(lerp(pj[0], pj1[0], sm), lerp(pj[1], pj1[1], sm)));
        ven.position.copy(vd).multiplyScalar(SKY_R - 10); jup.position.copy(jd).multiplyScalar(SKY_R - 10);
        const mk = ramp(t, a.merged + 0.2, a.single + 0.8); merged.material.opacity = 0.9 * mk; merged.position.copy(vd).multiplyScalar(SKY_R - 12);
        const k = ease(lt / dur); c.position.set(0, S.hf(0, 0) + 2.2 + k * 1.5, 0); const mid = vd.clone().add(jd).normalize();
        const look = dirAA(lerp(15, 17.5, k), lerp(271, 272.5, k)); c.lookAt(c.position.clone().add(look)); c.fov = lerp(46, 40, k); c.updateProjectionMatrix(); follow(S, c);
      },
      overlay(ctx, lt, dur, t) {
        const pts = {}; for (const n of LEO) pts[n] = P(S, n, c);
        constLines(ctx, pts, LEO_LINES, 0.45 * ramp(lt, 0.8, 1.6) * (1 - ramp(t, a.west - 0.5, a.west)));
        const pv = E.project(vd.clone().multiplyScalar(SKY_R).add(c.position), c), pj = E.project(jd.clone().multiplyScalar(SKY_R).add(c.position), c);
        const sep = pv.vis ? Math.hypot(pv.x - pj.x, pv.y - pj.y) : 0;
        const lk = ramp(lt, 0.8, 1.3) * (1 - ramp(t, a.merged - 0.2, a.merged + 0.3));
        if (sep > 60) { skyLabel(ctx, pv, 'Venus', lk, { dx: -110, dy: 20, size: 28 }); skyLabel(ctx, pj, 'Jupiter', lk, { dx: 110, dy: -20, size: 28 }); }
        skyLabel(ctx, pv, 'one brilliant “star”', ramp(t, a.single, a.single + 0.5), { dy: -80, size: 34, color: YEL });
        const dd = Math.min(17, Math.floor(14 + clamp((t - (a.june + 0.4)) / (a.merged + 0.5 - a.june - 0.4)) * 3 + 0.5));
        dateCard(ctx, 'after sunset · looking west', `JUNE ${dd}, 2 BC`, win(t, a.june + 0.05, a.west - 0.1, 0.4), 470, 190, dd === 17 ? YEL : '#fff');
        const mm = P(S, 'Mercury', c), ma = P(S, 'Mars', c), rg = pts.Regulus; const sa = 0.8 * ramp(lt, 1.5, 2.2);
        if (mm.vis) txt(ctx, 'Mercury', mm.x, mm.y + 30, { size: 22, color: 'rgba(220,225,240,0.8)', a: sa, weight: 700 });
        if (ma.vis) txt(ctx, 'Mars', ma.x, ma.y + 30, { size: 22, color: 'rgba(255,190,160,0.85)', a: sa, weight: 700 });
        if (rg.vis) txt(ctx, 'Regulus', rg.x, rg.y + 30, { size: 22, color: 'rgba(210,225,255,0.8)', a: sa, weight: 700 });
        simNote(ctx, ramp(lt, 0.3, 0.8), 'Simulated sky · Jerusalem · evenings of June 14–17, 2 BC');
      } };
  });

  // 12. "In the west after sunset" - travellers on a ridge under the single bright light
  add(a.west - 0.1, async () => {
    const S = await skyScene('jun2bc', { view: dirAA(0, 276), twi: 0.7, mw: 0.35, seed: 9, skip: ['Venus', 'Jupiter'], palmsList: [['palm1', 252, 150, 1.3, 0.4], ['palm2', 249, 160, 1.1, 1.8]] });
    const vd = dirAA(SKY.jun2bc.Venus[0], SKY.jun2bc.Venus[1]);
    const one = skyPoint(vd, -4.6, 0xfff8ee, 1.25); S.cel.add(one);
    const cv = await caravan(); S.scene.add(cv.root); cv.root.rotation.y = Math.PI * 0.08 - Math.PI * 0.0;
    const gx = (x, z) => S.hf(x, z);
    const c = cam(60, 0.3, 9000);
    // the caravan walks west (-x in its own frame turned toward az ~276)
    const dirW = dirAA(0, 284); const head = Math.atan2(-dirW.z, dirW.x); const camP0 = V(40, 0, 14); const cv0 = camP0.clone().add(dirAA(0, 255).multiplyScalar(15));
    return { scene: S.scene, camera: c, bloom: [0.9, 0.5, 0.42], exposure: 1.15,
      update(lt, dur) { cv.root.rotation.y = head; cv.walkDir(lt, cv0.clone().add(dirW.clone().multiplyScalar(lt * 1.1)), head, gx);
        const k = ease(lt / dur); c.position.set(lerp(40, 39, k), 0, lerp(14, 13, k)); c.position.y = gx(c.position.x, c.position.z) + 0.6; c.lookAt(c.position.clone().add(dirAA(lerp(16, 18, k), 272))); follow(S, c); },
      overlay(ctx, lt, dur, t) {
        const p = E.project(vd.clone().multiplyScalar(SKY_R).add(c.position), c);
        tag(ctx, 'In the west, after sunset', W / 2, 170, win(t, a.west + 0.2, a.hoping));
        tag(ctx, 'Best match for “one blazing light”', W / 2, 170, win(t, a.hoping + 0.2, a.problem + 0.2), { color: YEL });
        simNote(ctx, ramp(lt, 0.3, 0.8), 'Illustration · sky of June 17, 2 BC');
      } };
  });

  // timeline background
  async function tlBg() { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const sky = skyDome({ mw: 1.2, stars: 1.1, seed: 5 }); scene.add(sky); const c = cam(60, 0.5, 9000); return { scene, sky, c }; }

  // 13. the problem: both meetups come after Herod's death (4 BC)
  add(a.problem - 0.1, async () => {
    const B = await tlBg();
    return { scene: B.scene, camera: B.c, bloom: [0.5, 0.4, 0.6], exposure: 1.0,
      update(lt) { B.c.position.set(0, 0, 0); B.c.lookAt(dirAA(40 + lt * 0.25, 200 + lt * 0.4)); },
      overlay(ctx, lt, dur, t) {
        const A = ramp(lt, 0.1, 0.6);
        timeline(ctx, A, { herod: 3.25, aug: ramp(t, a.both, a.both + 0.4), jun: ramp(t, a.both + 0.5, a.both + 0.9), bad: ramp(t, a.gone - 0.4, a.gone + 0.3),
          ecl: { idx: 3.2, text: 'Lunar eclipse', sub: 'March 13, 4 BC', k: win(t, a.remember, a.if4 + 0.4) } });
        tag(ctx, 'Both happen AFTER Herod’s death', W / 2, 170, ramp(t, a.gone - 0.3, a.gone + 0.1), { color: '#FF8A8A', border: 'rgba(255,138,138,0.7)' });
        tag(ctx, 'If Herod died in 4 BC…', W / 2, 170, win(t, a.if4, a.gone - 0.3));
        if (t > a.deal) E.bigText(ctx, 'DEAL-BREAKER?', W / 2, 760 - 40, { size: 76, color: '#FF6A6A', alpha: ramp(t, a.deal, a.deal + 0.25), pop: 0.85 + 0.15 * easeOut((t - a.deal) / 0.25) });
      } };
  }, { cut: false });

  // 14. "unless the eclipse is the wrong one" - a red, totally eclipsed Moon over Herod's towers (telephoto)
  add(a.unless - 0.1, async () => {
    const N = await nightCity({ fog: 0.0, mw: 0.6, hemi: 0.3 }); const c = cam(5.0, 5, 12000);
    cityLights(N.scene, CITYJ, { near: V(-130, 40, 30), nLights: 6, k: 1.2 });
    const moon = await eclipseMoon(1); N.scene.add(moon); N.sky.material.uniforms.starK.value = 0; N.sky.material.uniforms.mw.value = 0;
    const camP = V(-1300, 60, 520); const tgt = V(-131, 60, 34);
    const md = tgt.clone().sub(camP).normalize(); md.y += 0.03; md.normalize();
    const mpos = camP.clone().add(md.clone().multiplyScalar(4000));
    { const r = E.rng(4); for (let i = 0; i < 16; i++) { const d = md.clone().add(V((r() - 0.5) * 0.12, (r() - 0.2) * 0.08, (r() - 0.5) * 0.12)).normalize(); const s = glow(1.5 + r() * 2.5, 0xdfe8ff, 0.4 + r() * 0.5); s.position.copy(camP).add(d.multiplyScalar(2300)); N.scene.add(s); } } moon.position.copy(mpos); moon.scale.setScalar(4000 * Math.tan(0.26 * D2R) * 1.0);
    return { scene: N.scene, camera: c, bloom: [0.9, 0.6, 0.3], exposure: 1.3,
      update(lt, dur) { const k = ease(lt / dur); c.position.copy(camP).add(V(0, lerp(0, -8, k), lerp(0, 30, k))); c.lookAt(tgt.clone().add(V(0, lerp(6, 14, k), 0))); N.sky.position.copy(c.position); moon.userData.uni.red.value = 1; moon.position.copy(mpos).add(V(0, k * 14, 0)); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Josephus: Herod died soon after a lunar eclipse', W / 2, 170, win(t, a.unless + 0.2, a.total - 0.1), { size: 34 });
        tag(ctx, 'Total lunar eclipse', W / 2, 170, ramp(t, a.total, a.total + 0.4), { sub: 'January 10, 1 BC', size: 44 });
        illus(ctx, ramp(lt, 0.2, 0.6));
      } };
  });

  // 15. pushing Herod's death to 1 BC makes room for the 2 BC sky show
  add(T('which would put') - 0.1, async () => {
    const B = await tlBg();
    return { scene: B.scene, camera: B.c, bloom: [0.5, 0.4, 0.6], exposure: 1.0,
      update(lt) { B.c.position.set(0, 0, 0); B.c.lookAt(dirAA(44 + lt * 0.25, 204 + lt * 0.4)); },
      overlay(ctx, lt, dur, t) {
        const m = ease(clamp((t - a.push - 0.2) / 1.6)); const hp = lerp(3.25, 6.12, m);
        timeline(ctx, ramp(lt, 0.05, 0.4), { herod: hp, herodGhost: m > 0.05 ? 3.25 : null, aug: 1, jun: 1, junOK: ramp(t, a.room, a.room + 0.3), bad: 1 - m,
          ecl: { idx: 6.03, text: 'Total eclipse', sub: 'Jan 10, 1 BC', k: 1 } });
        tag(ctx, 'Herod’s death moves later → room for 2 BC', W / 2, 170, win(t, a.push + 0.2, a.debate), { color: '#7CFF8A', border: 'rgba(124,255,138,0.6)' });
        tag(ctx, 'Still debated today', W / 2, 170, ramp(t, a.debate, a.debate + 0.3), { color: YEL });
      } };
  });

  // 16. 2026: Alan Dickin's paper - coins and records of Roman governors
  add(a.just - 0.1, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x040302); scene.fog = new THREE.Fog(0x040302, 3, 10);
    const d = await deskProp(); scene.add(d);
    scene.environment = warmEnv(0.03); scene.environmentIntensity = 0.9;
    const key = new THREE.SpotLight(0xffd2a0, 40, 10, 0.5, 0.6, 2); key.position.set(1.4, 2.6, 0.9); key.target.position.set(0.55, 0.9, 0.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0008; scene.add(key, key.target);
    const lamp = new THREE.PointLight(0xffa860, 3, 5, 2); lamp.position.set(-0.015, 1.03, -0.38); scene.add(lamp);
    const rim = new THREE.SpotLight(0x8098ff, 10, 8, 0.5, 0.7, 2); rim.position.set(0.2, 1.6, -2.2); rim.target.position.set(0.55, 0.9, 0.2); scene.add(rim, rim.target);
    const flame = glow(0.09, 0xffb060, 1); flame.position.set(-0.015, 0.975, -0.38); scene.add(flame);
    const c = cam(28, 0.02, 50);
    return { scene, camera: c, bloom: [0.45, 0.45, 0.7], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(0.2, 1.05, k), lerp(1.2, 1.12, k), lerp(0.75, 0.62, k)); c.lookAt(lerp(0.45, 0.62, k), 0.88, lerp(0.15, 0.22, k)); },
      overlay(ctx, lt, dur, t) {
        dateCard(ctx, 'new research', '2026', win(t, a.just + 0.05, a.paper + 0.3, 0.35), W / 2, 190);
        tag(ctx, 'Alan Dickin · geologist', W / 2, 170, ramp(t, a.paper + 0.2, a.paper + 0.6), { sub: 'argues for 3–2 BC', size: 44 });
        const lk = ramp(t, a.coins, a.coins + 0.4), gk = ramp(t, a.governors - 0.4, a.governors);
        label(ctx, 'coins', W / 2 - 220, 320, { size: 34, alpha: lk, color: YEL, pad: 18 }); label(ctx, 'Roman governor records', W / 2 + 160, 320, { size: 34, alpha: gk, color: YEL, pad: 18 });
        illus(ctx, ramp(lt, 0.2, 0.6));
      } };
  });

  // 17. "Most historians still favor 4 BC... lives or dies on one eclipse" - the red Moon + two date cards
  add(a.most - 0.1, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const sky = skyDome({ mw: 0, stars: 0, seed: 8 }); scene.add(sky);
    { const r = E.rng(9); for (let i = 0; i < 26; i++) { const s = glow(0.012 + r() * 0.02, 0xdfe8ff, 0.4 + r() * 0.5); s.position.set((r() - 0.5) * 9, 24 + (r() - 0.5) * 5, -60); scene.add(s); } }
    const moon = await eclipseMoon(1); scene.add(moon); moon.position.set(0, 24, -60);
    const c = cam(4.2, 1, 9000);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.4], exposure: 1.2,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, 0, 0); c.fov = lerp(4.0, 3.4, k); c.updateProjectionMatrix(); c.lookAt(0, 24, -60); moon.rotation.z = lt * 0.01; },
      overlay(ctx, lt, dur, t) {
        const card = (x, yr, sub, sub2, col, k, hi) => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = k; const pop = 0.9 + 0.1 * easeOut(k); ctx.translate(x, 470); ctx.scale(pop, pop);
          E.roundRect(ctx, -190, -140, 380, 280, 26); ctx.fillStyle = 'rgba(8,10,26,0.82)'; ctx.fill(); ctx.lineWidth = hi ? 5 : 3; ctx.strokeStyle = col; ctx.stroke();
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '120px Anton'; ctx.fillStyle = col; ctx.fillText(yr, 0, -30);
          ctx.font = '700 26px Inter'; ctx.fillStyle = '#fff'; ctx.fillText(sub, 0, 62); ctx.font = '600 22px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.85)'; ctx.fillText(sub2, 0, 98); ctx.restore(); };
        card(370, '4 BC', 'March 13 · partial eclipse', 'most historians', '#ff9a8a', ramp(lt, 0.2, 0.6), t < a.lives);
        card(W - 370, '1 BC', 'January 10 · total eclipse', 'room for Jupiter + Venus', '#7CFF8A', ramp(lt, 0.7, 1.1), false);
        txt(ctx, 'One eclipse decides it', W / 2, 170, { size: 46, color: YEL, a: ramp(t, a.lives - 0.2, a.lives + 0.3) });
        illus(ctx, ramp(lt, 0.2, 0.6));
      } };
  });

  // 18. "the theory a lot of astronomers find most convincing doesn't need anything bright at all"
  add(a.theory - 0.1, async () => {
    const S = await skyScene('jun2bc', { view: dirAA(0, 200), twi: 0.0, mw: 1.3, seed: 12, palmsList: [['palm0', 222, 90, 1.2, 0.4], ['palm2', 226, 96, 1.0, 1.8]] });
    S.cel.children.forEach((s) => { s.userData.o = s.material.opacity; });
    const c = cam(52, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.7, 0.5, 0.45], exposure: 1.25,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, S.hf(0, 0) + 1.8, 0); c.lookAt(c.position.clone().add(dirAA(lerp(22, 38, k), lerp(210, 196, k)))); follow(S, c);
        const f = 1 - 0.7 * ramp(t, a.nothing, a.nothing + 1.5); S.cel.children.forEach((s) => { s.material.opacity = s.userData.o * (['Venus', 'Jupiter', 'Saturn', 'Mars', 'Mercury'].includes(s.userData.name) ? f : 1); }); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Nothing bright at all', W / 2, 170, ramp(t, a.nothing + 0.3, a.nothing + 0.8), { color: YEL }); simNote(ctx, ramp(lt, 0.3, 0.8), 'Illustration'); } };
  });

  // close the ranges
  shots.forEach((s, i) => { s.t1 = i < shots.length - 1 ? shots[i + 1].t0 : END; });
  return shots;
}

// ---------- prop builders that need loaded GLBs ----------
async function deskProp() {
  return glb('assets/sob_c_desk.glb', (g) => {
    const wood = woodTex(); const sc = scriptTex();
    g.traverse((o) => {
      if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; const m = o.material;
      if (/^wood/.test(m.name)) { m.map = wood; m.roughness = 0.6; m.bumpMap = wood; m.bumpScale = 0.4; m.needsUpdate = true; }
      if (/scroll_sheet|ink_sheet/.test(m.name)) { const t = sc.clone(); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.flipY = false;
        if (/scroll/.test(m.name)) { t.repeat.set(0.25, 1 / 1.92); t.offset.set(1.05, -0.24 / 1.92); } else { t.repeat.set(0.12, 0.12); t.offset.set(0.4, 0.3); }
        t.needsUpdate = true; m.map = t; m.color.setRGB(1, 1, 1); m.side = THREE.DoubleSide; m.roughness = 0.85; m.needsUpdate = true; }
      if (/back_stone/.test(m.name)) { E.tex('tex/lunar_terrain.jpg').then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; m.map = t; m.bumpMap = t; m.bumpScale = 2; m.needsUpdate = true; }); }
      if (/coin/.test(m.name)) { m.roughness = /silver/.test(m.name) ? 0.28 : 0.38; m.envMapIntensity = 1.4; }
    });
  });
}
async function hallProp() {
  const st = await stoneTex();
  return glb('assets/sob_c_hall.glb', (g) => {
    g.traverse((o) => {
      if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; const m = o.material;
      if (/hall_wall|column|ceiling/.test(m.name)) { m.bumpMap = st; m.bumpScale = 1.0; m.needsUpdate = true; }
      if (/marble_floor/.test(m.name)) { m.roughness = 0.18; m.metalness = 0.0; m.envMapIntensity = 1.2; }
      if (/drape/.test(m.name)) m.side = THREE.DoubleSide;
    });
  });
}
async function roofProp() {
  const st = await stoneTex();
  return glb('assets/sob_c_roof.glb', (g) => g.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; if (/roof_/.test(o.material.name)) { o.material.map = st; o.material.bumpMap = st; o.material.bumpScale = 1; o.material.needsUpdate = true; } }));
}
async function caravan() {
  const root = await glb('assets/sob_c_caravan.glb', (g) => g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }));
  // group the parts per animal / walker
  const groups = {}; const kids = [...root.children];
  for (const o of kids) { const id = o.name.split('_')[0]; if (!groups[id]) { const g = new THREE.Group(); g.name = id; groups[id] = g; root.add(g); } groups[id].attach(o); }
  const legs = []; root.traverse((o) => { const m = /^camel(\d)_leg(\d)/.exec(o.name); if (m && o.parent && /^camel\d$/.test(o.parent.name)) legs.push([o, +m[1], +m[2]]); });
  const cx = {}; for (const [id, g] of Object.entries(groups)) { const b = new THREE.Box3().setFromObject(g); cx[id] = b.getCenter(V()).x; }
  const anim = (lt) => {
    for (const [o, ci, li] of legs) { const ph = lt * 2 * Math.PI * 0.85 + ci * 1.9 + ((li === 0 || li === 2) ? 0 : Math.PI); o.rotation.z = Math.sin(ph) * 0.32; }
    for (const [id, g] of Object.entries(groups)) if (/walker/.test(id)) g.userData.bob = Math.abs(Math.sin(lt * 2 * Math.PI * 0.9 + id.length)) * 0.04;
  };
  return {
    root,
    walk(lt, x, z, gy) { root.position.set(x, 0, z); anim(lt); for (const [id, g] of Object.entries(groups)) { const wx = x + cx[id]; g.position.y = gy(wx, z) + (g.userData.bob || 0); } },
    walkDir(lt, p, head, gy) { root.position.set(p.x, 0, p.z); anim(lt); const c = Math.cos(head), s = Math.sin(head);
      for (const [id, g] of Object.entries(groups)) { const wx = p.x + cx[id] * c, wz = p.z - cx[id] * s; g.position.y = gy(wx, wz) + (g.userData.bob || 0); } },
  };
}
function dust(n, center, size, color, sz) {
  const r = E.rng(5); const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = center.x + (r() - 0.5) * size.x; pos[i * 3 + 1] = center.y + (r() - 0.5) * size.y; pos[i * 3 + 2] = center.z + (r() - 0.5) * size.z; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color, size: sz, map: glowTex(), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
}
function comet() {
  const g = new THREE.Group();
  const tailTex = canvasTex(256, 1024, (x, w, h) => {
    for (let k = 0; k < 3; k++) { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.15, k === 2 ? 'rgba(140,190,255,0.55)' : 'rgba(230,240,255,0.5)'); gr.addColorStop(1, 'rgba(120,160,255,0)');
      x.fillStyle = gr; x.beginPath(); const sp = [0.42, 0.3, 0.12][k]; x.moveTo(w / 2, 0); x.quadraticCurveTo(w / 2 + w * sp * (k === 2 ? -0.2 : 0.3), h * 0.5, w / 2 + w * sp * (k === 2 ? -1 : 1), h); x.lineTo(w / 2 - w * sp * (k === 2 ? 0.1 : 1), h); x.quadraticCurveTo(w / 2 - w * sp * 0.4, h * 0.5, w / 2, 0); x.fill(); }
  });
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tailTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0, side: THREE.DoubleSide }));
  tail.geometry.translate(0, -0.5, 0);
  const head = glow(1, 0xeaf2ff, 0); const coma = glow(1, 0x9fc4ff, 0);
  g.add(tail, head, coma); g.renderOrder = 4;
  g.userData.set = (on, c) => {
    g.position.copy(V(-50, 70, 250)).add(dirAA(15, 2).multiplyScalar(1800));
    head.scale.setScalar(70); coma.scale.setScalar(320); head.material.opacity = on; coma.material.opacity = 0.7 * on;
    tail.material.opacity = 1.0 * on; tail.scale.set(440, 1500, 1); tail.quaternion.copy(c.quaternion); tail.rotateZ(Math.PI - 0.35);
  };
  return g;
}

// ---------- standalone preview ----------
export async function config(caps) {
  const shots = await partShots(caps);
  const START = shots[0].t0;
  const filler = { t0: 0, t1: START, build: async () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); return { scene, camera: cam() }; } };
  return { duration: caps[caps.length - 1].t1 + 1.0, shots: START > 0 ? [filler, ...shots] : shots, captions: caps, xfade: 0.4 };
}
