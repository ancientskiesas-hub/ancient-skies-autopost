// "The Star of Bethlehem" long-form, PART A (0 s -> "so, what was in the sky"): hook, intro, Audible break, calendar problem.
// Blender props: blender_sob_a.py -> assets/sob_a_town.glb, sob_a_props.glb, sob_a_camel.glb
import * as E from '../engine16.js';
import { at } from './common.js';
export const ENGINE = './engine16.js';
export const CAPS = 'star_of_bethlehem';
const { THREE, clamp, lerp, smooth, ease, easeOut, ramp } = E;
const W = E.W, H = E.H;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const deg = Math.PI / 180;
const YEL = '#FFD84D';
const SKY_R = 900;
// direction for altitude / azimuth (az from north = -Z, clockwise through east = +X)
const altaz = (alt, az) => V(Math.sin(az * deg) * Math.cos(alt * deg), Math.sin(alt * deg), -Math.cos(az * deg) * Math.cos(alt * deg));
const win = (t, a, b, d = 0.35) => ramp(t, a, a + d) * (1 - ramp(t, b - d, b));
const pop = (t, a) => 0.86 + 0.14 * easeOut((t - a) / 0.25);

// ---------------------------------------------------------------- shared noise / material detail
const NOISE = `
  float sb_h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float sb_n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(sb_h3(i),sb_h3(i+vec3(1,0,0)),f.x), mix(sb_h3(i+vec3(0,1,0)),sb_h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(sb_h3(i+vec3(0,0,1)),sb_h3(i+vec3(1,0,1)),f.x), mix(sb_h3(i+vec3(0,1,1)),sb_h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
`;
function addWorldPos(sh) {
  sh.vertexShader = 'varying vec3 sbP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
    { vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      sbP = (modelMatrix * wp).xyz; }`);
  sh.fragmentShader = 'varying vec3 sbP;\n' + NOISE + sh.fragmentShader;
}
// kinds: 'ashlar' (dressed stone blocks with mortar joints), 'plaster', 'ground', 'grain' (generic fine grain)
function detail(m, kind = 'grain', { scale = 1, bump = 1 } = {}) {
  m.onBeforeCompile = (sh) => {
    addWorldPos(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 wN = inverseTransformDirection(normal, viewMatrix); vec3 q = sbP * ${scale.toFixed(3)};
        float dist = length(vViewPosition); float hh = 0.0; float tint = 1.0;
        ${kind === 'ashlar' ? `
        vec2 uv = abs(wN.y) > 0.7 ? q.xz : (abs(wN.x) > abs(wN.z) ? vec2(q.z, q.y) : vec2(q.x, q.y));
        float row = floor(uv.y / 0.48); vec2 g = vec2(uv.x / 0.85 + 0.5 * mod(row, 2.0) + sb_h3(vec3(row, 3.0, 1.0)) * 0.3, uv.y / 0.48);
        vec2 f = fract(g); vec2 id = floor(g);
        float dx = min(f.x, 1.0 - f.x) * 0.85, dy = min(f.y, 1.0 - f.y) * 0.48;
        float j = smoothstep(0.012, 0.035, min(dx, dy));
        float far = (1.0 - smoothstep(30.0, 170.0, dist)); if (abs(wN.y) > 0.7) far = 0.0;
        float b = sb_h3(vec3(id, 7.0));
        tint = mix(1.0, (0.8 + 0.34 * b) * mix(0.5, 1.0, j), far);
        hh = far * (j * 0.7 + sb_n3(q * 9.0) * 0.25 + sb_n3(q * 31.0) * 0.12) + sb_n3(q * 2.0) * 0.2;
        ` : kind === 'plaster' ? `
        hh = sb_n3(q * 3.0) * 0.5 + sb_n3(q * 13.0) * 0.3 + sb_n3(q * 47.0) * 0.15; tint = 0.86 + 0.24 * sb_n3(q * 0.7) - 0.1 * sb_n3(q * 5.0);
        ` : kind === 'ground' ? `
        float n1 = sb_n3(q * 0.05), n2 = sb_n3(q * 0.4), n3 = sb_n3(q * 3.0), n4 = sb_n3(q * 17.0);
        hh = n2 * 0.6 + n3 * 0.5 + n4 * 0.25 + step(0.82, sb_n3(q * 6.0)) * 0.5;
        tint = 0.72 + 0.45 * n1 + 0.2 * n2 - 0.15 * n4;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.08, 1.0, 0.86), smoothstep(0.4, 0.8, n1));
        ` : `
        hh = sb_n3(q * 20.0) * 0.6 + sb_n3(q * 70.0) * 0.4; tint = 0.9 + 0.2 * sb_n3(q * 4.0);
        `}
        diffuseColor.rgb *= tint;
        vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh);
        vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2);
        normal = normalize(abs(det) * normal - grad * ${(0.02 * bump).toFixed(4)}); }`);
  };
  m.customProgramCacheKey = () => 'sbd' + kind + scale + bump;
  m.needsUpdate = true;
  return m;
}

function instancify(root) {
  root.updateMatrixWorld(true);
  const groups = new Map(); const remove = [];
  root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { const k = o.geometry.uuid + '|' + o.material.uuid; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); } });
  for (const list of groups.values()) {
    if (list.length < 3) continue;
    const im = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length);
    im.name = list[0].name;
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    list.forEach((o, i) => { im.setMatrixAt(i, inv.clone().multiply(o.matrixWorld)); remove.push(o); });
    im.computeBoundingSphere(); im.frustumCulled = false; root.add(im);
  }
  for (const o of remove) o.parent.remove(o);
  return root;
}
const GL = {};
async function glb(p, inst = false) { if (!GL[p]) { GL[p] = await E.gltf(p); if (inst) instancify(GL[p]); } return GL[p].clone(true); }
function ownMats(root) { const map = new Map(); root.traverse((o) => { if (o.isMesh) { if (!map.has(o.material)) map.set(o.material, o.material.clone()); o.material = map.get(o.material); } }); return [...new Set(map.values())]; }

// ---------------------------------------------------------------- sky
function skyDome({ zen = [0.003, 0.005, 0.014], hor = [0.02, 0.026, 0.045], glowDir = V(1, 0, 0), glowCol = [0, 0, 0], glowK = 1, glowW = 2.0, stars = 1, mw = 0.8, gN = V(0.3, 0.55, 0.78).normalize(),
  sunDir = V(0, 1, 0), sunK = 0, moonDir = V(0, -1, 0), moonK = 0, moonCol = [0.16, 0.19, 0.27], below = 0.35 } = {}) {
  const uni = { zen: { value: V(...zen) }, hor: { value: V(...hor) }, glowDir: { value: glowDir.clone().setY(0).normalize() }, glowCol: { value: V(...glowCol) }, glowK: { value: glowK }, glowW: { value: glowW },
    starK: { value: stars }, mw: { value: mw }, gN: { value: gN.clone().normalize() }, sunDir: { value: sunDir.clone().normalize() }, sunK: { value: sunK }, moonDir: { value: moonDir.clone().normalize() }, moonK: { value: moonK }, moonCol: { value: V(...moonCol) }, below: { value: below } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 zen, hor, glowDir, glowCol, gN, sunDir, moonDir, moonCol; uniform float glowK, glowW, starK, mw, sunK, moonK, below; varying vec3 vD;
      ${NOISE}
      float fb(vec3 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*sb_n3(p); p*=2.07; a*=.5; } return s; }
      vec3 stars(vec3 d){
        vec3 c = vec3(0.0);
        for(int L=0; L<3; L++){
          float sc = L==0 ? 110.0 : (L==1 ? 260.0 : 520.0);
          vec3 p = d*sc; vec3 cell = floor(p);
          for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) for(int k=-1;k<=1;k++){
            vec3 cc = cell+vec3(i,j,k); float h = sb_h3(cc);
            float th = L==0 ? 0.988 : (L==1 ? 0.972 : 0.955);
            if(h>th){
              vec3 sp = cc+vec3(sb_h3(cc+1.3),sb_h3(cc+2.7),sb_h3(cc+5.1));
              vec3 sd = normalize(sp); float a = acos(clamp(dot(sd,d),-1.,1.))*sc;
              float b = (h-th)/(1.0-th); float sz = L==0 ? 0.06 : (L==1 ? 0.045 : 0.04);
              vec3 tint = mix(vec3(0.72,0.82,1.0), vec3(1.0,0.82,0.6), sb_h3(cc+9.0));
              c += tint * (exp(-a*a/(sz*sz)) * (L==0 ? 4.0 : (L==1 ? 1.4 : 0.7)) + exp(-a*a/(sz*sz*9.))*0.05) * b;
            }
          }
        }
        return c;
      }
      void main(){
        vec3 d = normalize(vD); float alt = max(d.y, 0.0);
        vec3 col = mix(hor, zen, pow(alt, 0.45));
        vec3 dh = normalize(vec3(d.x, 0.0, d.z) + 1e-5);
        float gd = max(dot(dh, glowDir), 0.0);
        col += glowCol * glowK * (pow(gd, glowW) * exp(-alt * 5.5) + 0.25 * pow(gd, 1.0) * exp(-alt * 1.6));
        col += vec3(0.012,0.02,0.016) * exp(-alt*14.0) * starK;
        float cm = max(dot(d, moonDir), 0.0);
        col += moonCol * moonK * (pow(cm, 12.0) * 0.6 + pow(cm, 120.0) * 1.2 + 0.08 * exp(-alt * 2.0));
        float cs = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.96, 0.88) * sunK * (pow(cs, 3000.0) * 60.0 + pow(cs, 300.0) * 2.0 + pow(cs, 30.0) * 0.35 + pow(cs, 4.0) * 0.12);
        float gb = dot(d, gN); float band = exp(-gb*gb/(0.14*0.14));
        float n = fb(d*5.0); float n2 = fb(d*14.0 + 3.0);
        float lane = smoothstep(0.45, 0.7, fb(d*7.0+11.0)) * exp(-pow((gb+0.02)/0.05, 2.0));
        vec3 mwc = vec3(0.62,0.66,0.8) * band * (0.35 + 0.9*n*n2) * (1.0 - 0.75*lane);
        col += mwc * 0.13 * mw * smoothstep(0.0, 0.25, alt);
        col += stars(d) * starK * smoothstep(-0.02, 0.14, alt) * (1.0 + band*0.6*mw);
        if (d.y < 0.0) col = hor * below;
        gl_FragColor = vec4(col, 1.0);
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(SKY_R + 60, 96, 64), m); mesh.renderOrder = -20; mesh.frustumCulled = false; mesh.userData.uni = uni; return mesh;
}
let _starTex = null;
function starTex() {
  if (_starTex) return _starTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.07, 'rgba(255,255,255,0.95)'); g.addColorStop(0.2, 'rgba(255,255,255,0.2)'); g.addColorStop(0.5, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  _starTex = new THREE.CanvasTexture(c); return _starTex;
}
function point(color = 0xffffff, size = 10, op = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: op }));
  s.scale.setScalar(size); s.renderOrder = -4; return s;
}
function glowSprite(size, inner = 'rgba(255,255,255,1)', mid = 'rgba(170,200,255,0.5)') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, inner); g.addColorStop(0.08, inner); g.addColorStop(0.25, mid); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  s.scale.set(size, size, 1); return s;
}
// celestial frame: RA/Dec (deg) -> world direction, with (ra0, dec0) placed at world direction `center`
function celestial(center, ra0, dec0, roll = 0) {
  const R = center.clone().normalize(); const up = V(0, 1, 0);
  let e = up.clone().cross(R).normalize(); let n = R.clone().cross(e).normalize();
  const c = Math.cos(roll), s = Math.sin(roll); const e2 = e.clone().multiplyScalar(c).addScaledVector(n, s), n2 = n.clone().multiplyScalar(c).addScaledVector(e, -s);
  return (ra, dec) => { let dra = ra - ra0; if (dra > 180) dra -= 360; if (dra < -180) dra += 360;
    const x = -dra * Math.cos(dec * deg) * deg, y = (dec - dec0) * deg; const th = Math.hypot(x, y); if (th < 1e-7) return R.clone();
    const t = e2.clone().multiplyScalar(-x / th).addScaledVector(n2, y / th); // RA grows to the east (screen-left when facing south)
    return R.clone().multiplyScalar(Math.cos(th)).addScaledVector(t, Math.sin(th)).normalize(); };
}
// ecliptic (lon, lat) -> RA/Dec, J2000 obliquity
function ecl2eq(l, b) { const e = 23.44 * deg; l *= deg; b *= deg;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)); const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  return [((ra / deg) + 360) % 360, dec / deg]; }

// comet: curved dust tail + straight ion tail + coma, drawn on a sky-facing quad
function comet({ len = 230, wid = 70, curve = 0.0016, bright = 1.0 } = {}) {
  const g = new THREE.PlaneGeometry(1, 1, 1, 1); g.translate(0, 0.5, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { L: { value: len }, Wd: { value: wid }, k: { value: curve }, b: { value: bright }, t: { value: 0 } },
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float L, Wd, k, b, t; varying vec2 vU; ${NOISE}
      void main(){
        float px = (vU.x - 0.5) * Wd, py = vU.y * L - 4.0;
        float r2 = px*px + py*py;
        float coma = exp(-r2 / 9.0) * 1.2 + exp(-r2 / 0.5) * 6.0 + exp(-r2 / 60.0) * 0.18;
        float yy = max(py, 0.0);
        float cx = k * yy * yy;
        float w = 1.2 + yy * 0.16;
        float streak = 0.75 + 0.5 * sb_n3(vec3((px - cx) * 0.9, yy * 0.02, 1.0));
        float dust = exp(-pow((px - cx) / w, 2.0)) * exp(-yy / (L * 0.33)) * smoothstep(-2.0, 6.0, py) * streak;
        float iw = 0.5 + yy * 0.035;
        float ion = exp(-pow(px / iw, 2.0)) * exp(-yy / (L * 0.55)) * smoothstep(-2.0, 10.0, py) * (0.6 + 0.6 * sb_n3(vec3(px * 3.0, yy * 0.05 - t * 0.2, 4.0)));
        float edge = (1.0 - smoothstep(0.42, 0.5, abs(vU.x - 0.5))) * (1.0 - smoothstep(0.85, 1.0, vU.y));
        vec3 col = vec3(1.0, 0.95, 0.85) * (dust * 0.85 + coma) + vec3(0.55, 0.75, 1.0) * ion * 0.55;
        gl_FragColor = vec4(col * b * edge, 1.0);
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -3;
  mesh.userData.place = (dir, tailUp, dist = SKY_R - 20) => { // tailUp: world direction the tail points (projected into the sky plane)
    const p = dir.clone().normalize(); mesh.position.copy(p).multiplyScalar(dist);
    const yv = tailUp.clone().addScaledVector(p, -tailUp.dot(p)).normalize(); const zv = p.clone().negate(); const xv = yv.clone().cross(zv).normalize();
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xv, yv, zv)); mesh.scale.set(wid, len, 1);
  };
  return mesh;
}

// the Moon (real albedo map) with optional phase and an eclipse umbra
async function makeMoon(radius, { bright = 1.6, tint = [1, 1, 1], relief = 0.8, halo = 5, umbra = null } = {}) {
  const map = await E.tex('tex/moon.jpg'); map.anisotropy = 16;
  const uni = { map: { value: map }, tint: { value: V(...tint) }, bright: { value: bright }, relief: { value: relief }, L: { value: V(0, 0, 1) }, useL: { value: 0 }, uc: { value: new THREE.Vector2(9, 9) }, ur: { value: 2.7 }, R: { value: radius } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, fog: false,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vWN; varying vec3 vL; void main(){ vUv = uv; vL = position; vN = normalize(normalMatrix*normal); vWN = normalize(mat3(modelMatrix)*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tint, L; uniform float bright, relief, useL, ur, R; uniform vec2 uc; varying vec2 vUv; varying vec3 vN, vV, vWN, vL;
      float lum(vec2 u){ return dot(texture2D(map, u).rgb, vec3(0.3,0.59,0.11)); }
      void main(){
        vec3 a = pow(texture2D(map, vUv).rgb, vec3(2.2));
        vec2 e = vec2(1.0/4096.0, 1.0/2048.0) * 1.5;
        float gx = lum(vUv + vec2(e.x,0.)) - lum(vUv - vec2(e.x,0.)); float gy = lum(vUv + vec2(0.,e.y)) - lum(vUv - vec2(0.,e.y));
        float mu = max(dot(normalize(vN), normalize(vV)), 0.0);
        float shade = (0.78 + 0.22 * pow(mu, 0.35)) * (1.0 + relief * (gx * 1.2 - gy * 0.8) * (0.3 + 0.7 * (1.0 - mu)));
        if (useL > 0.5) shade *= smoothstep(-0.03, 0.1, dot(normalize(vWN), normalize(L)));
        vec3 col = a * shade * bright * tint;
        float du = length(vL.xy / R - uc);
        float pen = 1.0 - 0.6 * (1.0 - smoothstep(ur, ur + 1.8, du));
        float umb = smoothstep(ur - 0.05, ur + 0.06, du);
        col *= pen;
        col = mix(col * vec3(0.24, 0.07, 0.03) * (0.6 + 0.6 * smoothstep(ur - 1.2, ur, du)), col, umb);
        gl_FragColor = vec4(col, 1.0);
      }` });
  const g = new THREE.SphereGeometry(radius, 160, 100); g.rotateY(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = -5;
  const grp = new THREE.Group(); grp.add(mesh);
  if (halo) { const h = glowSprite(radius * halo, 'rgba(255,248,230,0.5)', 'rgba(190,205,255,0.1)'); h.renderOrder = -6; grp.add(h); grp.userData.halo = h; }
  grp.userData.mesh = mesh; grp.userData.uni = uni;
  grp.userData.face = (camPos, roll = 0) => { mesh.lookAt(camPos); mesh.rotateZ(roll); };
  return grp;
}

// ---------------------------------------------------------------- the town world (Blender: sob_a_town.glb)
async function townWorld({ rot = 0, palace = false, sky = {}, mode = 'night', moonDir = null, key = 0.5, keyCol = 0xa9bcff, hemi = 0.55, fog = 0.0022, fogCol = 0x0a0e1a, focus = V(0, 30, 10), shadowBox = 90, lamps = 1, windows = 1, lampN = 14 } = {}) {
  const scene = new THREE.Scene();
  const root = await glb('assets/sob_a_town.glb', true);
  root.rotation.y = rot; scene.add(root);
  const mats = ownMats(root);
  const day = mode === 'day';
  for (const m of mats) {
    const n = m.name;
    if (/^stone_|^stone_wall|^stone_palace/.test(n)) detail(m, 'ashlar', { bump: 1.2 });
    else if (/plaster_roof/.test(n)) detail(m, 'plaster', { bump: 0.7 });
    else if (n === 'earth_ground') { detail(m, 'ground', { bump: 1.3 }); m.roughness = 1; }
    else if (/rock/.test(n)) detail(m, 'plaster', { scale: 2, bump: 1.5 });
    else if (/wood|beam|palm_trunk|olive_bark/.test(n)) detail(m, 'grain', { bump: 0.8 });
    if (n === 'window_lit') m.emissiveIntensity = day ? 0.0 : 1.6 * windows;
    if (n === 'window_dim') m.emissiveIntensity = day ? 0.0 : 1.0 * windows;
    if (day && /^window_(lit|dim)/.test(n)) m.color.setRGB(0.03, 0.025, 0.02);
    if (n === 'flame') m.emissiveIntensity = day ? 1.5 : 3.0;
    if (n === 'gilt') { m.metalness = 1; m.roughness = 0.3; }
    if (n === 'marble') m.roughness = 0.4;
    if (n === 'palm_frond' || n === 'olive_leaf') { m.side = THREE.DoubleSide; if (n === 'olive_leaf') detail(m, 'plaster', { scale: 5, bump: 2.0 }); }
  }
  let ground = null; const lit = [];
  root.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; if (o.name.startsWith('town_ground')) { ground = o; o.castShadow = false; } if (o.material.name === 'window_lit') lit.push(o); });
  const pal = root.getObjectByName('palace'); if (pal) pal.visible = palace;
  root.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const heightAt = (x, z) => { ray.set(V(x, 800, z), V(0, -1, 0)); const h = ray.intersectObject(ground, false)[0]; return h ? h.point.y : 0; };
  const topAt = (x, z) => { ray.set(V(x, 800, z), V(0, -1, 0)); const h = ray.intersectObject(root, true).filter((i) => i.object.visible && (i.object.parent?.visible ?? true))[0]; return h ? h.point.y : 0; };
  // local (town) coordinates -> world
  const L = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), rot);
  // sky
  const sk = skyDome(sky); scene.add(sk);
  const skyG = new THREE.Group(); scene.add(skyG);
  // lights
  const kd = moonDir || altaz(40, 200);
  const key_ = new THREE.DirectionalLight(keyCol, key); key_.castShadow = true; key_.shadow.mapSize.set(4096, 4096);
  const sc = key_.shadow.camera; sc.left = -shadowBox; sc.right = shadowBox; sc.top = shadowBox; sc.bottom = -shadowBox; sc.near = 1; sc.far = 2000; key_.shadow.bias = -0.0004; key_.shadow.normalBias = 0.06;
  key_.target.position.copy(focus); key_.position.copy(focus).addScaledVector(kd, 700); scene.add(key_, key_.target);
  const hl = day ? new THREE.HemisphereLight(0xbcd4ff, 0x9a7a58, hemi) : new THREE.HemisphereLight(0x4a5f9a, 0x2a2015, hemi); scene.add(hl);
  // warm spill from lit windows near the focus point (window boxes are 8-vertex boxes: take their centres)
  if (!day && lamps > 0) {
    const cents = [];
    for (const o of lit) { const p = o.geometry.attributes.position; const mw = o.matrixWorld; for (let i = 0; i + 7 < p.count; i += 8) { const c = V(0, 0, 0); for (let k = 0; k < 8; k++) c.add(V(p.getX(i + k), p.getY(i + k), p.getZ(i + k))); c.multiplyScalar(1 / 8).applyMatrix4(mw); cents.push(c); } }
    cents.sort((a, b) => a.distanceTo(focus) - b.distanceTo(focus));
    const used = [];
    for (const c of cents) { if (used.length >= lampN) break; if (used.some((u) => u.distanceTo(c) < 9)) continue; used.push(c);
      const pl = new THREE.PointLight(0xff9a48, 26 * lamps, 16, 2); pl.position.copy(c).add(L(0, -0.3, 1.6)); scene.add(pl); }
  }
  { // distant ridges beyond the ground's edge
    const N = 540, rp = [], ri = []; const r = E.rng(77);
    const ph = Array.from({ length: 6 }, () => r() * 6.28);
    for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2; const h = 95 + 45 * Math.sin(t * 3 + ph[0]) + 25 * Math.sin(t * 7 + ph[1]) + 12 * Math.sin(t * 17 + ph[2]) + 5 * Math.sin(t * 41 + ph[3]);
      for (const [rad, y] of [[1500, -20], [1500, h], [1900, h * 1.5 + 30]]) rp.push(Math.cos(t) * rad, y, Math.sin(t) * rad); }
    for (let i = 0; i < N; i++) { const a0 = i * 3, b0 = (i + 1) * 3; ri.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1, a0 + 1, b0 + 1, a0 + 2, a0 + 2, b0 + 1, b0 + 2); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri); rg.computeVertexNormals();
    const ring = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: day ? 0x8a7a66 : 0x2a241c, roughness: 1, side: THREE.DoubleSide })); scene.add(ring);
    const flat = new THREE.Mesh(new THREE.RingGeometry(700, 1600, 64, 1), new THREE.MeshStandardMaterial({ color: day ? 0x9a8468 : 0x2c241a, roughness: 1 })); flat.rotation.x = -Math.PI / 2; flat.position.y = 30; scene.add(flat);
  }
  // a nearby rooftop (roof top well above the ground) for first-person shots
  const roofSpot = (x, z) => { let best = null; for (let r = 0; r <= 16; r += 2) for (let k = 0; k < 12; k++) { const px = x + Math.cos(k / 12 * 6.283) * r, pz = z + Math.sin(k / 12 * 6.283) * r; const tp = topAt(px, pz), g = heightAt(px, pz); if (tp - g > 2.4 && tp - g < 9 && Math.abs(topAt(px + 0.8, pz) - tp) < 0.05 && Math.abs(topAt(px, pz + 0.8) - tp) < 0.05) { best = V(px, tp, pz); break; } if (r === 0) break; } return best || V(x, topAt(x, z), z); };
  if (fog) scene.fog = new THREE.FogExp2(fogCol, fog);
  return { scene, root, heightAt, topAt, roofSpot, L, sky: sk, skyG, key: key_, rot, mats };
}
function cam(fov = 40, near = 0.3, far = 5000) { return new THREE.PerspectiveCamera(fov, W / H, near, far); }
// keep sky things centred on the camera
function follow(world, c) { world.sky.position.copy(c.position); world.skyG.position.copy(c.position); }

// ---------------------------------------------------------------- camels
async function camel() {
  const g = await glb('assets/sob_a_camel.glb');
  const legs = {}; for (const k of ['FL', 'FR', 'BL', 'BR']) legs[k] = [g.getObjectByName(`camel_leg_${k}`), g.getObjectByName(`camel_leg_${k}_lo`)];
  const body = g.getObjectByName('camel_body');
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; detail(o.material, 'grain', { bump: 0.6 }); } });
  const grp = new THREE.Group(); grp.add(g);
  // camels pace: both legs on one side swing together
  grp.userData.walk = (ph) => {
    for (const [k, [u, l]] of Object.entries(legs)) {
      const side = k[1] === 'L' ? 0 : Math.PI; const front = k[0] === 'F';
      const s = Math.sin(ph + side);
      u.rotation.z = s * (front ? 0.32 : 0.28);
      l.rotation.z = (front ? -1 : 1) * Math.max(0, Math.cos(ph + side)) * 0.55;
    }
    body.position.y = Math.abs(Math.sin(ph)) * 0.05; body.rotation.x = Math.sin(ph) * 0.03;
  };
  return grp;
}

// ---------------------------------------------------------------- overlay helpers
function card(ctx, title, sub, a, { y = 190, size = 60, color = '#fff', hi = null, p = 1, x: cxo = W / 2 } = {}) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(cxo - W / 2, 0);
  ctx.font = `${size}px Anton`; const tw = ctx.measureText(title).width; ctx.font = '700 30px Inter'; const sw = sub ? ctx.measureText(sub).width : 0;
  const bw = Math.max(tw, sw) + 90, bh = size * 1.3 + (sub ? 52 : 0) + 24, bx = W / 2 - bw / 2, by = y - bh / 2;
  ctx.translate(W / 2, y); ctx.scale(p, p); ctx.translate(-W / 2, -y);
  E.roundRect(ctx, bx, by, bw, bh, 22); ctx.fillStyle = 'rgba(8,10,28,0.74)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${size}px Anton`;
  if (hi) { // title with one highlighted word
    const parts = title.split(hi); const w0 = ctx.measureText(parts[0]).width, wh = ctx.measureText(hi).width, w1 = ctx.measureText(parts[1] || '').width; let x = W / 2 - (w0 + wh + w1) / 2;
    ctx.textAlign = 'left'; ctx.fillStyle = color; ctx.fillText(parts[0], x, by + 12 + size * 0.66); x += w0; ctx.fillStyle = YEL; ctx.fillText(hi, x, by + 12 + size * 0.66); x += wh; ctx.fillStyle = color; ctx.fillText(parts[1] || '', x, by + 12 + size * 0.66);
    ctx.textAlign = 'center';
  } else { ctx.fillStyle = color; ctx.fillText(title, W / 2, by + 12 + size * 0.66); }
  if (sub) { ctx.font = '700 30px Inter'; ctx.fillStyle = YEL; ctx.fillText(sub, W / 2, by + 12 + size * 1.3 + 22); }
  ctx.restore();
}
function tag(ctx, text, x, y, a, opt = {}) { E.label(ctx, text, x, y, { size: 34, alpha: a, ...opt }); }
function credit(ctx, s, a = 1) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.85; ctx.font = '600 20px Inter'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 6; ctx.fillText(s, W - 40, H - 30); ctx.restore(); }
function scr(v, c) { return E.project(v, c); }
// thin stick-figure lines between projected stars
function stick(ctx, pts, lines, a, col = 'rgba(170,200,255,0.55)', w = 2) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  for (const [p, q] of lines) { const A = pts[p], B = pts[q]; if (!A || !B) continue; const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy); if (d < 20) continue; const k = 9 / d;
    ctx.beginPath(); ctx.moveTo(A.x + dx * k, A.y + dy * k); ctx.lineTo(B.x - dx * k, B.y - dy * k); ctx.stroke(); }
  ctx.restore();
}

// ---------------------------------------------------------------- sky data
// Pisces (J2000 RA, Dec, mag)
const PSC = { alpha: [30.51, 2.76, 3.8], eta: [22.87, 15.35, 3.6], omicron: [26.35, 9.16, 4.3], nu: [25.36, 5.49, 4.4], mu: [22.55, 6.14, 4.8], epsilon: [15.74, 7.89, 4.3], delta: [12.17, 7.59, 4.4],
  omega: [359.83, 6.86, 4.0], iota: [354.99, 5.63, 4.1], theta: [351.99, 6.38, 4.3], gamma: [349.29, 3.28, 3.7], kappa: [351.73, 1.26, 4.9], lambda: [355.51, 1.78, 4.5], phi: [18.44, 24.58, 4.7], upsilon: [19.87, 27.26, 4.8], tau: [17.92, 30.09, 4.5] };
const PSC_L = [['gamma', 'theta'], ['theta', 'iota'], ['iota', 'lambda'], ['lambda', 'kappa'], ['kappa', 'gamma'], ['iota', 'omega'], ['omega', 'delta'], ['delta', 'epsilon'], ['epsilon', 'mu'], ['mu', 'nu'], ['nu', 'alpha'], ['alpha', 'omicron'], ['omicron', 'eta'], ['eta', 'phi'], ['phi', 'upsilon'], ['upsilon', 'tau']];
// a few bright neighbours so the field is not empty
const NEAR = { Hamal: [31.79, 23.46, 2.0], Sheratan: [28.66, 20.81, 2.6], Mesarthim: [28.38, 19.29, 3.9], Algenib: [3.31, 15.18, 2.8], Alpheratz: [2.10, 29.09, 2.1], Markab: [346.19, 15.21, 2.5], Scheat: [345.94, 28.08, 2.4], Diphda: [10.90, -17.99, 2.0], Menkar: [45.57, 4.09, 2.5] };

// Jupiter-Saturn triple conjunction, 7 BC: circular-orbit geocentric model (time in years from 1 Jan 7 BC).
// Both planets line up with the Sun-Earth line near opposition (~ end of Sept), so their paths cross three times.
const TO = 0.745;
function geo(t, a, P) { const thE = 2 * Math.PI * (t - TO), thP = 2 * Math.PI * (t - TO) / P; const x = a * Math.cos(thP) - Math.cos(thE), y = a * Math.sin(thP) - Math.sin(thE); return Math.atan2(y, x) / deg; }
const JUP = (t) => [18 + geo(t, 5.203, 11.862), -0.45 + 0.35 * Math.cos(2 * Math.PI * (t - TO))], SAT = (t) => [18 + geo(t, 9.537, 29.457), 0.55 + 0.25 * Math.cos(2 * Math.PI * (t - TO))];
function conjTimes() { const out = []; let prev = null; for (let t = 0.2; t < 1.1; t += 0.0005) { const d = JUP(t)[0] - SAT(t)[0]; if (prev !== null && Math.sign(d) !== Math.sign(prev)) out.push(t); prev = d; } return out; }

// ================================================================ PART A
export async function partShots(caps) {
  const T = (p, after) => at(caps, p, after);
  const END = T('what was in the sky') - 0.1;
  const a = {
    broom: T('a broom star'), year7: T('and for the year 7'), clay: T('and on clay'), jup: T('that jupiter and saturn'), once: T('not once'), twice: T('not twice'), three: T('but 3 times'),
    somewhere: T('and somewhere in that'), gospel: T('according to the gospel'), magi: T('a group of magi'), trip: T('on a long trip'), see: T('so what did they actually'), arguing: T('astronomers have been arguing'),
    years400: T('for 400 years'), interesting: T('and the astronomers are way'), card: T('christmas card'), stick: T('now stick with me'), herod: T('that suggests king herod'), powerful: T('the most powerful man'),
    noticed: T("hadn't even noticed"), night: T("there's a night when"), blazing: T('looked like one blazing'), cand: T('and the candidate a lot'), nobody: T("it's one that basically"), eyes: T('own eyes'),
    today: T("so today we're looking"), history: T('as a piece'), prove: T('not trying to prove'), asking: T("we're basically just asking"), mideast: T('middle east between'), upthere: T('what was actually up there'),
    which: T('and which of those'), quick: T('real quick'), deal: T("there's a deal where"), credit20: T('$20 bonus credit'), renews: T('it renews at'), ends: T('and the deal ends'), catalog: T('you get a huge catalog'),
    notspons: T("i'm not sponsored"), back: T('back to the sky'), calendar: T('a weird little calendar'), almost: T('almost every serious'), wait: T('wait', 140), before: T('before christ'),
    mathslip: T('the answer is a math'), monk: T('by a monk named'), off: T('off by a few years'), anchor: T('the big anchor point'), court: T('court', 160), alive: T('while herod is still'),
    josephus: T('the ancient historian josephus'), lunar: T('a lunar'), most: T('most historians match'), march: T('eclipse in march'), hold: T('but hold on to that'), settled: T("it's not as settled"),
    trouble: T('cause trouble for one'),
  };
  const shots = []; const add = (t0, t1, build) => shots.push({ t0, t1, build });

  // ============ HOOK 1: pre-dawn over Bethlehem's hills, a broom star low in the east (Capricornus rises before dawn in spring)
  const cometAz = 112, cometAlt = 17;
  const hookSky = { zen: [0.0035, 0.0055, 0.016], hor: [0.03, 0.036, 0.06], glowDir: altaz(0, 98), glowCol: [0.20, 0.11, 0.06], glowK: 0.9, glowW: 3.0, stars: 1.1, mw: 0.9, gN: altaz(35, 20) };
  async function hookWorld() {
    const w = await townWorld({ rot: -cometAz * deg, sky: hookSky, moonDir: altaz(30, 230), key: 0.35, hemi: 0.5, focus: V(0, 30, 20), fog: 0.0018, fogCol: 0x0c1220 });
    const cm = comet({ len: 260, wid: 70, curve: 0.0011, bright: 1.15 }); w.skyG.add(cm);
    const cd = altaz(cometAlt, cometAz); cm.userData.place(cd, V(0, 1, 0).add(altaz(0, cometAz + 90).multiplyScalar(0.35)).normalize());
    // a few bright stars of the morning sky
    return { ...w, cm, cd };
  }
  add(0, a.broom - 0.1, async () => {
    const w = await hookWorld(); const c = cam(38);
    const p0 = w.L(-40, 0, 230), p1 = w.L(-25, 0, 212);
    return { scene: w.scene, camera: c, bloom: [0.55, 0.55, 0.7], exposure: 1.25,
      update(lt, dur) { const k = ease(lt / 7.5); const p = p0.clone().lerp(p1, k); c.position.set(p.x, w.heightAt(p.x, p.z) + 9 + k * 3, p.z);
        const tg = w.L(lerp(-10, 0, k), 0, 0); tg.y = lerp(52, 58, k); c.lookAt(tg); follow(w, c); w.cm.material.uniforms.t.value = lt; },
      overlay(ctx, lt, dur, t) { card(ctx, 'Spring, 5 BC', 'Recorded by Chinese court astronomers', win(t, 0.35, dur + 1, 0.4), { y: 170, size: 66, p: pop(t, 0.35), x: 1290 }); } };
  });
  add(a.broom - 0.1, a.year7 - 0.1, async () => {
    const w = await hookWorld(); const c = cam(30);
    const base = w.L(-18, 0, 150);
    return { scene: w.scene, camera: c, bloom: [0.6, 0.55, 0.7], exposure: 1.3,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(base.x, w.heightAt(base.x, base.z) + 3 + k * 0.6, base.z);
        const look = c.position.clone().addScaledVector(altaz(lerp(14, 15.5, k), cometAz - 2), 100); c.lookAt(look); follow(w, c); w.cm.material.uniforms.t.value = lt + 7; },
      overlay(ctx, lt, dur, t) {
        const p = scr(w.cm.position.clone().add(w.skyG.position), c);
        card(ctx, 'A “broom star”', 'in the sky for more than 70 days', win(t, a.broom + 0.1, dur + a.broom + 2, 0.35), { y: 300, size: 66, p: pop(t, a.broom + 0.1), x: 760 });
      } };
  });

  // ============ HOOK 2: Babylonian almanac on clay, 7 BC
  add(a.year7 - 0.1, a.jup - 0.1, async () => {
    const scene = new THREE.Scene(); const c = cam(34, 0.01, 4000);
    const sky = skyDome({ zen: [0.003, 0.005, 0.014], hor: [0.035, 0.03, 0.04], glowDir: altaz(0, 200), glowCol: [0.06, 0.04, 0.03], stars: 1.2, mw: 1.0, gN: altaz(50, 120) }); scene.add(sky);
    const props = await glb('assets/sob_a_props.glb'); const ts = props.getObjectByName('tablet_set'); scene.add(ts);
    ownMats(ts).forEach((m) => { if (/clay|brick|mortar/.test(m.name)) detail(m, m.name.startsWith('clay') ? 'plaster' : 'grain', { scale: m.name.startsWith('clay') ? 70 : 0.5, bump: m.name.startsWith('clay') ? 0.05 : 0.08 }); if (m.name === 'lamp_flame') m.emissiveIntensity = 1.0; });
    ts.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    // flat Mesopotamian horizon with distant lamplit houses
    const plain = new THREE.Mesh(new THREE.CircleGeometry(3000, 64), detail(new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1 }), 'ground', { bump: 0.4 })); plain.rotation.x = -Math.PI / 2; plain.position.y = -8; scene.add(plain);
    const lights = new THREE.Group(); const r = E.rng(5); for (let i = 0; i < 40; i++) { const s = point(0xffa050, 1.2 + r() * 2.2, 0.8); s.position.set(-200 + r() * 260, -7.2 + r() * 2, -300 - r() * 400); lights.add(s); } scene.add(lights);
    const flame = V(0.34, 0.065, -0.12);
    const pl = new THREE.PointLight(0xff9a40, 0.3, 3, 2); pl.position.copy(flame).add(V(0, 0.02, 0)); pl.castShadow = true; pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -0.0005; pl.shadow.camera.near = 0.005; scene.add(pl);
    const fl = glowSprite(0.1, 'rgba(255,200,120,1)', 'rgba(255,140,60,0.35)'); fl.position.copy(flame); scene.add(fl);
    const moonL = new THREE.DirectionalLight(0x9fb4ff, 0.6); moonL.position.set(-2, 3, -1); scene.add(moonL);
    scene.add(new THREE.HemisphereLight(0x4a5a8a, 0x201810, 0.25));
    scene.fog = new THREE.FogExp2(0x0a0c16, 0.0012);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.75], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(0.23, 0.2, k), lerp(0.19, 0.17, k), lerp(0.22, 0.19, k)); c.lookAt(lerp(0.12, 0.11, k), 0.01, lerp(-0.05, -0.04, k)); sky.position.copy(c.position);
        pl.intensity = 0.3 * (1 + 0.06 * Math.sin(lt * 23) + 0.04 * Math.sin(lt * 37)); },
      overlay(ctx, lt, dur, t) { card(ctx, '7 BC · Babylonian astronomers', 'worked out the planets in advance, on clay', win(t, a.year7 + 0.2, a.jup + 1, 0.35), { y: 170, size: 60, p: pop(t, a.year7 + 0.2) }); } };
  });

  // ============ HOOK 3: Jupiter + Saturn meet three times in Pisces (time-lapse diagram over rooftops)
  add(a.jup - 0.1, a.somewhere - 0.1, async () => {
    const skyAz = 160, skyAlt = 38;
    const w = await townWorld({ rot: -skyAz * deg, sky: { zen: [0.003, 0.005, 0.014], hor: [0.022, 0.028, 0.048], stars: 0.9, mw: 0.5, gN: altaz(30, 70) }, key: 0.3, focus: V(0, 30, 20), fog: 0.002 });
    const C = celestial(altaz(skyAlt, skyAz), 15, 7.5, 0.12);
    const pts = {}; for (const [n, [ra, dec, mag]] of Object.entries({ ...PSC, ...NEAR })) { const d = C(ra, dec); const s = point(0xdde6ff, 9 * Math.pow(2.512, (3.0 - mag) / 2.3), clamp(0.55 + (4.5 - mag) * 0.15, 0.4, 1)); s.position.copy(d).multiplyScalar(SKY_R - 10); w.skyG.add(s); pts[n] = s; }
    const jup = point(0xfff2dc, 30), sat = point(0xffe2a8, 19); w.skyG.add(jup, sat);
    const jg = glowSprite(55, 'rgba(255,240,210,0.5)', 'rgba(255,220,170,0.08)'); w.skyG.add(jg);
    const CT = conjTimes(); // 3 crossings
    const kv = [[a.jup + 0.2, CT[0] - 0.12], [a.once + 0.35, CT[0]], [a.twice + 0.35, CT[1]], [a.three + 0.45, CT[2]], [a.somewhere, CT[2] + 0.03]];
    const simT = (t) => { if (t <= kv[0][0]) return kv[0][1]; for (let i = 1; i < kv.length; i++) if (t <= kv[i][0]) return lerp(kv[i - 1][1], kv[i][1], smooth((t - kv[i - 1][0]) / (kv[i][0] - kv[i - 1][0])) * 0.3 + 0.7 * ((t - kv[i - 1][0]) / (kv[i][0] - kv[i - 1][0]))); return kv[kv.length - 1][1]; };
    const pos = (f, t) => { const [l, b] = f(t); const [ra, dec] = ecl2eq(l, b); return C(ra, dec).multiplyScalar(SKY_R - 12); };
    const c = cam(30); const base = w.L(0, 0, 95);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const conjLbl = ['late May', 'early fall', 'early December'];
    const ctim = [a.once + 0.35, a.twice + 0.35, a.three + 0.45];
    return { scene: w.scene, camera: c, bloom: [0.5, 0.5, 0.72], exposure: 1.2,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(base.x, w.heightAt(base.x, base.z) + 22, base.z); const look = c.position.clone().addScaledVector(altaz(skyAlt - 4 + k * 1.0, skyAz + 0.5 - k), 100); c.lookAt(look); follow(w, c);
        const st = simT(t); jup.position.copy(pos(JUP, st)); sat.position.copy(pos(SAT, st)); jg.position.copy(jup.position); },
      overlay(ctx, lt, dur, t) {
        const st = simT(t); const off = w.skyG.position;
        const P = {}; for (const [n, s] of Object.entries(pts)) P[n] = scr(s.position.clone().add(off), c);
        stick(ctx, P, PSC_L, ramp(t, a.jup + 0.1, a.jup + 0.6) * 0.8);
        const pp = scr(pts.omega.position.clone().add(off), c); E.label(ctx, 'PISCES', pp.x + 10, pp.y + 70, { size: 26, alpha: ramp(t, a.jup + 0.3, a.jup + 0.7) * 0.9, bg: null, color: 'rgba(190,210,255,0.85)', weight: 700 });
        // trails
        for (const [f, col] of [[JUP, 'rgba(255,236,200,0.75)'], [SAT, 'rgba(255,210,140,0.65)']]) {
          ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash([2, 9]); ctx.lineCap = 'round'; ctx.beginPath(); let first = true;
          for (let s = kv[0][1]; s <= st; s += 0.004) { const q = scr(pos(f, s).add(off), c); if (first) { ctx.moveTo(q.x, q.y); first = false; } else ctx.lineTo(q.x, q.y); }
          ctx.stroke(); ctx.restore();
        }
        const pj = scr(jup.position.clone().add(off), c), ps = scr(sat.position.clone().add(off), c);
        tag(ctx, 'Jupiter', pj.x, pj.y + 58, ramp(t, a.jup + 0.3, a.jup + 0.7) * (1 - ramp(t, a.once, a.once + 0.3)), { size: 26, bg: null, weight: 700 });
        tag(ctx, 'Saturn', ps.x, ps.y - 52, ramp(t, a.jup + 0.3, a.jup + 0.7) * (1 - ramp(t, a.once, a.once + 0.3)), { size: 26, bg: null, weight: 700, color: '#ffe2a8' });
        // conjunction markers 1, 2, 3
        CT.forEach((ct, i) => { const ta = ctim[i]; if (t < ta - 0.05) return; const q = scr(pos(JUP, ct).add(off).lerp(pos(SAT, ct).add(off), 0.5), c);
          ctx.save(); ctx.globalAlpha = ramp(t, ta - 0.05, ta + 0.2); ctx.strokeStyle = YEL; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x, q.y, 30 * pop(t, ta - 0.05), 0, 7); ctx.stroke(); ctx.restore();
          E.bigText(ctx, String(i + 1), q.x, q.y + (i === 1 ? 70 : -70), { size: 54, color: YEL, alpha: ramp(t, ta - 0.05, ta + 0.2), pop: pop(t, ta - 0.05) });
          E.label(ctx, `${i + 1} · ${conjLbl[i]}`, W / 2 - 420 + i * 420, 700, { size: 30, alpha: ramp(t, ta, ta + 0.25), pop: pop(t, ta), color: i === 2 ? YEL : '#fff' }); });
        const rk = [[CT[0] - 0.12, 0.408 - 0.12], [CT[0], 0.408], [CT[1], 0.745], [CT[2], 0.923], [CT[2] + 0.03, 0.95]]; let rt = 0.29; for (let i = 1; i < rk.length; i++) if (st <= rk[i][0]) { rt = lerp(rk[i - 1][1], rk[i][1], clamp((st - rk[i - 1][0]) / (rk[i][0] - rk[i - 1][0]))); break; } else rt = rk[i][1];
        const mi = clamp(Math.floor(rt * 12), 0, 11);
        card(ctx, '7 BC: Jupiter meets Saturn', null, ramp(t, a.jup + 0.1, a.jup + 0.45), { y: 150, size: 54, hi: 'Saturn' });
        E.label(ctx, `${months[mi]}, 7 BC`, W - 220, 250, { size: 30, alpha: ramp(t, a.jup + 0.3, a.jup + 0.6), weight: 800 });
        E.label(ctx, 'closest: about 1° apart', W / 2, 245, { size: 26, alpha: ramp(t, a.three + 0.8, a.three + 1.1) * 0.95, weight: 700 });
      } };
  });

  // ============ HOOK 4: the Magi from the east (silhouetted riders at a distance)
  const caravan = async (w, n, start, heading, spacing = 5.5) => {
    const list = []; for (let i = 0; i < n; i++) { const cm = await camel(); cm.rotation.y = heading; w.scene.add(cm); list.push(cm); }
    const dir = V(Math.cos(heading), 0, -Math.sin(heading));
    return (lt) => list.forEach((cm, i) => { const p = start.clone().addScaledVector(dir, lt * 1.15 - i * spacing); p.y = w.heightAt(p.x, p.z) - 0.05; cm.position.copy(p); cm.userData.walk(lt * 3.6 + i * 1.3); });
  };
  const magiSky = { zen: [0.003, 0.005, 0.015], hor: [0.03, 0.032, 0.05], glowDir: altaz(0, 270), glowCol: [0.05, 0.04, 0.04], stars: 1.2, mw: 1.1, gN: altaz(60, 300) };
  add(a.somewhere - 0.1, a.magi - 0.1, async () => {
    const w = await townWorld({ rot: 0, palace: true, sky: magiSky, moonDir: altaz(25, 120), key: 0.45, hemi: 0.45, focus: V(230, 10, 40), fog: 0.0016 });
    const go = await caravan(w, 4, V(214, 0, 46), Math.PI * 0.94, 6.5);
    const c = cam(30);
    return { scene: w.scene, camera: c, bloom: [0.5, 0.55, 0.72], exposure: 1.3,
      update(lt, dur) { go(lt + 2); const k = ease(lt / dur); const x = lerp(196, 192, k), z = lerp(70, 68, k); c.position.set(x, w.heightAt(x, z) + 0.9, z); c.lookAt(lerp(212, 206, k), w.heightAt(210, 46) + 4.5, 46); follow(w, c); },
      overlay(ctx, lt, dur, t) { card(ctx, 'The Gospel of Matthew', null, win(t, a.gospel, dur + a.somewhere + 2, 0.35), { y: 170, size: 60, p: pop(t, a.gospel) }); } };
  });
  add(a.magi - 0.1, a.see - 0.1, async () => {
    const w = await townWorld({ rot: 0, palace: true, sky: { ...magiSky, glowDir: altaz(0, 290), glowCol: [0.09, 0.06, 0.04] }, moonDir: altaz(25, 120), key: 0.45, hemi: 0.45, focus: V(120, 20, 10), fog: 0.0016, lampN: 20, shadowBox: 160 });
    const go = await caravan(w, 4, V(200, 0, 46), Math.PI * 0.94, 6.5);
    const c = cam(28);
    return { scene: w.scene, camera: c, bloom: [0.55, 0.55, 0.7], exposure: 1.3,
      update(lt, dur) { go(lt + 8); const k = ease(lt / dur); const x = lerp(262, 256, k), z = lerp(84, 80, k); c.position.set(x, w.heightAt(x, z) + 7, z); c.lookAt(lerp(150, 140, k), 26, lerp(20, 16, k)); follow(w, c); },
      overlay(ctx, lt, dur, t) { card(ctx, 'Magi “from the east”', null, win(t, a.magi + 0.4, a.trip + 0.2, 0.35), { y: 170, size: 60, hi: 'from the east', p: pop(t, a.magi + 0.4) });
        card(ctx, 'A long trip to Jerusalem', null, ramp(t, a.trip + 0.2, a.trip + 0.5), { y: 170, size: 60, hi: 'Jerusalem', p: pop(t, a.trip + 0.2) }); } };
  });

  // ============ HOOK 5: astronomers arguing for 400 years (Kepler-era study)
  add(a.see - 0.1, a.interesting - 0.1, async () => {
    const scene = new THREE.Scene(); const c = cam(40, 0.02, 4000);
    const sky = skyDome({ zen: [0.003, 0.005, 0.016], hor: [0.02, 0.026, 0.05], stars: 1.2, mw: 0.9, gN: altaz(40, 30), moonDir: altaz(30, 10), moonK: 0.5 }); scene.add(sky);
    const props = await glb('assets/sob_a_props.glb'); const room = props.getObjectByName('kepler_room'); scene.add(room);
    ownMats(room).forEach((m) => { if (/plaster|sill/.test(m.name)) { detail(m, 'plaster', { scale: 3, bump: 0.6 }); m.color.multiplyScalar(0.7); } else if (/oak|floor/.test(m.name)) detail(m, 'grain', { scale: 1.5, bump: 0.5 }); else if (/leather/.test(m.name)) detail(m, 'plaster', { scale: 12, bump: 0.15 }); else if (/paper/.test(m.name)) detail(m, 'plaster', { scale: 20, bump: 0.1 }); if (m.name === 'candle_flame') m.emissiveIntensity = 0.5; if (m.name === 'brass') { m.metalness = 1; m.roughness = 0.28; } });
    room.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const pmrem = new THREE.PMREMGenerator(E.renderer); const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.12;
    // the page: hand-drawn orbit sketch (canvas)
    const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 700; const x = pc.getContext('2d');
    x.fillStyle = '#d9c9a0'; x.fillRect(0, 0, 1024, 700); x.strokeStyle = 'rgba(60,40,20,0.85)'; x.lineWidth = 3;
    for (const [r, e] of [[60, 1], [130, 0.96], [230, 0.93]]) { x.beginPath(); x.ellipse(256, 350, r, r * e, 0.2, 0, 7); x.stroke(); }
    x.beginPath(); x.arc(256, 350, 12, 0, 7); x.fillStyle = 'rgba(60,40,20,0.9)'; x.fill();
    x.font = 'italic 30px Georgia'; x.fillStyle = 'rgba(50,32,18,0.85)'; const lines = ['De Stella Nova', 'in pede Serpentarii', '', 'Jupiter et Saturnus', 'in Piscibus...', '', 'anno ante aeram', 'vulgarem'];
    lines.forEach((s, i) => x.fillText(s, 560, 110 + i * 62)); for (let i = 0; i < 8; i++) { x.fillRect(560, 620 + (i % 2) * 0, 380 - i * 30, 0); }
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.33), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.9 })); page.rotation.x = -Math.PI / 2; page.position.set(10 - 0.25, 0.8495, -0.95); page.receiveShadow = true; scene.add(page);
    const flame = V(10 + 0.22, 1.045, -0.82);
    const fl = glowSprite(0.12, 'rgba(255,210,140,1)', 'rgba(255,150,60,0.3)'); fl.position.copy(flame); scene.add(fl);
    const pl = new THREE.PointLight(0xff9a48, 0.9, 6, 2); pl.position.copy(flame).add(V(0, 0.03, 0)); pl.castShadow = true; pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -0.002; scene.add(pl);
    const moonL = new THREE.DirectionalLight(0x9fb4ff, 0.7); moonL.position.set(10.9 - 3, 4.5, -1.8 - 6); moonL.target.position.set(10.4, 0.8, -0.6); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048); Object.assign(moonL.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); scene.add(moonL, moonL.target);
    scene.add(new THREE.HemisphereLight(0x3a4a7a, 0x1a1008, 0.18));
    { const r = E.rng(21); const sm = new THREE.MeshBasicMaterial({ color: 0x06070c }); const wm = new THREE.MeshBasicMaterial({ color: 0xffa860 });
      for (let i = 0; i < 46; i++) { const ang = lerp(-0.9, 0.9, i / 45) + (r() - 0.5) * 0.03, d = 45 + r() * 60; const w = 5 + r() * 6, h = 4 + r() * 9; const cx = 10.9 + Math.sin(ang) * d, cz = -1.8 - Math.cos(ang) * d;
        const sh = new THREE.Shape(); sh.moveTo(-w / 2, -14); sh.lineTo(w / 2, -14); sh.lineTo(w / 2, h); sh.lineTo(0, h + w * 0.6); sh.lineTo(-w / 2, h); sh.closePath();
        const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), sm); m.position.set(cx, -6, cz); m.lookAt(10.9, -6, -1.8); scene.add(m);
        if (r() < 0.6) { const wq = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), wm); wq.position.set(cx, -6 + h * r(), cz); wq.lookAt(10.9, wq.position.y, -1.8); wq.translateZ(0.05); scene.add(wq); }
        if (r() < 0.12) { const sp = new THREE.Mesh(new THREE.ConeGeometry(1.6, 18, 8), sm); sp.position.set(cx, -6 + h + 14, cz); scene.add(sp); } } }
    return { scene, camera: c, bloom: [0.45, 0.5, 0.78], exposure: 1.2,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(9.15, 9.35, k), lerp(1.32, 1.25, k), lerp(0.55, 0.35, k)); c.lookAt(lerp(10.3, 10.35, k), lerp(1.2, 1.15, k), -1.7); sky.position.copy(c.position); pl.intensity = 0.9 * (1 + 0.05 * Math.sin(lt * 21) + 0.04 * Math.sin(lt * 33)); },
      overlay(ctx, lt, dur, t) { card(ctx, 'Astronomers have argued about it…', null, win(t, a.arguing + 0.1, a.years400 + 0.1, 0.3), { y: 170, size: 54 });
        E.bigText(ctx, 'FOR 400 YEARS', W / 2, 190, { size: 110, color: YEL, alpha: ramp(t, a.years400, a.years400 + 0.2), pop: pop(t, a.years400) }); } };
  });

  // ============ HOOK 6: "more interesting than a big shiny star on a Christmas card"
  add(a.interesting - 0.1, a.stick - 0.1, async () => {
    const w = await townWorld({ rot: 0, sky: { zen: [0.004, 0.007, 0.02], hor: [0.03, 0.035, 0.06], stars: 0.8, mw: 0.4 }, key: 0.35, focus: V(0, 30, 20), fog: 0.002 });
    // the classic greeting-card star: eight long rays
    const sc = document.createElement('canvas'); sc.width = sc.height = 1024; const x = sc.getContext('2d'); x.translate(512, 512);
    const gg = x.createRadialGradient(0, 0, 0, 0, 0, 512); gg.addColorStop(0, 'rgba(255,250,230,1)'); gg.addColorStop(0.04, 'rgba(255,240,200,0.9)'); gg.addColorStop(0.2, 'rgba(255,220,150,0.18)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(-512, -512, 1024, 1024);
    for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); const L = i % 2 ? 260 : (i === 2 ? 500 : 420); const g2 = x.createLinearGradient(0, 0, 0, L); g2.addColorStop(0, 'rgba(255,245,215,0.95)'); g2.addColorStop(1, 'rgba(255,230,180,0)'); x.fillStyle = g2; x.beginPath(); x.moveTo(-14, 0); x.lineTo(0, L); x.lineTo(14, 0); x.fill(); x.restore(); }
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
    const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); star.scale.setScalar(260); star.position.copy(altaz(26, 2)).multiplyScalar(SKY_R - 30); w.skyG.add(star);
    const c = cam(36); const base = w.L(0, 0, 150);
    return { scene: w.scene, camera: c, bloom: [0.7, 0.6, 0.6], exposure: 1.2,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(base.x - 6 + k * 6, w.heightAt(base.x, base.z) + 10, base.z - k * 8); c.lookAt(0, 52 + k * 3, 0); follow(w, c); star.material.rotation = lt * 0.03; },
      overlay(ctx, lt, dur, t) { card(ctx, 'Not just a big shiny star', 'on a Christmas card', ramp(t, a.card - 0.6, a.card - 0.3), { y: 170, size: 60, p: pop(t, a.card - 0.6) }); } };
  });

  // ============ HOOK 7: Herod's palace — did he even notice the star?
  const herodShot = (t0, t1, cfg) => add(t0, t1, async () => {
    const w = await townWorld({ rot: 0, palace: true, sky: { zen: [0.003, 0.005, 0.015], hor: [0.026, 0.03, 0.05], stars: 1.0, mw: 0.7, gN: altaz(45, 40), moonDir: altaz(25, 120), moonK: 0.3 }, moonDir: altaz(30, 130), key: 0.5, hemi: 0.5, focus: V(70, 35, -10), fog: 0.0018, lampN: 18, shadowBox: 80 });
    // torch glow (gate torches at podium + 4.9 m, wall torches at podium + 8.4 m)
    const pod = w.topAt(60, -3);
    for (const [x, hgt] of [[74.5, 4.9], [81.5, 4.9], [50, 8.4], [94, 8.4], [68, 8.4]]) { const pl = new THREE.PointLight(0xff8a30, 14, 18, 2); pl.position.set(x, pod + hgt, 12.6); w.scene.add(pl); }
    const c = cam(cfg.fov);
    return { scene: w.scene, camera: c, bloom: [0.6, 0.55, 0.7], exposure: 1.3,
      update(lt, dur) { cfg.move(c, w, ease(lt / dur), lt); follow(w, c); },
      overlay(ctx, lt, dur, t) { cfg.overlay(ctx, lt, dur, t); } };
  });
  herodShot(a.stick - 0.1, a.night - 0.1, { fov: 34,
    move(c, w, k) { c.position.set(lerp(100, 92, k), w.heightAt(100, 70) + lerp(3, 7, k), lerp(78, 70, k)); c.lookAt(lerp(66, 64, k), lerp(52, 54, k), -10); },
    overlay(ctx, lt, dur, t) { card(ctx, 'King Herod', 'the most powerful man in Judea', win(t, a.herod + 0.4, a.noticed - 0.1, 0.3), { y: 170, size: 66, p: pop(t, a.herod + 0.4) });
      card(ctx, 'Hadn’t even noticed the star?', null, ramp(t, a.noticed, a.noticed + 0.3), { y: 170, size: 60, hi: 'noticed', p: pop(t, a.noticed) }); } });

  // ============ HOOK 8: a night two planets merged into one light (Venus + Jupiter, evening twilight in the west)
  add(a.night - 0.1, a.cand - 0.1, async () => {
    const az = 282, alt = 11;
    const w = await townWorld({ rot: -az * deg, sky: { zen: [0.006, 0.012, 0.035], hor: [0.09, 0.07, 0.07], glowDir: altaz(0, 296), glowCol: [0.42, 0.18, 0.06], glowK: 0.75, glowW: 2.6, stars: 0.6, mw: 0.0 }, moonDir: altaz(10, 300), key: 0.35, keyCol: 0xc8a8ff, hemi: 0.55, focus: V(0, 30, 30), fog: 0.0022, fogCol: 0x1a1420 });
    const ven = point(0xffffff, 40), jupi = point(0xfff0d8, 26); const glow = glowSprite(120, 'rgba(255,250,235,0.55)', 'rgba(255,230,200,0.08)'); w.skyG.add(ven, jupi, glow);
    const center = altaz(alt, az); const e = V(0, 1, 0).cross(center).normalize(); const n = center.clone().cross(e).normalize();
    const c = cam(24); const rs0 = w.L(4, 0, -6); const base = w.roofSpot(rs0.x, rs0.z); const y0 = base.y;
    const merge = a.blazing + 0.2;
    return { scene: w.scene, camera: c, bloom: [0.7, 0.6, 0.6], exposure: 1.25,
      update(lt, dur, t) { const s = lerp(1.3, 0.0, smooth((t - a.night - 0.3) / (merge - a.night - 0.3))) * deg; const tilt = 0.5;
        ven.position.copy(center.clone().addScaledVector(e, -s * Math.cos(tilt)).addScaledVector(n, -s * Math.sin(tilt) * 0.6)).normalize().multiplyScalar(SKY_R - 10);
        jupi.position.copy(center.clone().addScaledVector(e, s * Math.cos(tilt)).addScaledVector(n, s * Math.sin(tilt) * 0.6)).normalize().multiplyScalar(SKY_R - 11);
        const m = smooth((t - merge + 0.6) / 0.8); glow.position.copy(center).multiplyScalar(SKY_R - 12); glow.material.opacity = 0.35 + 0.65 * m; ven.scale.setScalar(40 + m * 18);
        const k = ease(lt / dur); c.position.set(base.x, y0 + 5.5, base.z); const look = c.position.clone().addScaledVector(altaz(alt - 6.5 + k * 0.5, az), 100); c.lookAt(look); follow(w, c); },
      overlay(ctx, lt, dur, t) {
        const off = w.skyG.position; const pv = scr(ven.position.clone().add(off), c), pj = scr(jupi.position.clone().add(off), c);
        const sep = 1 - ramp(t, merge - 1.2, merge - 0.6);
        tag(ctx, 'Venus', pv.x - 40, pv.y - 70, ramp(t, a.night + 0.3, a.night + 0.6) * sep, { size: 26, bg: null, weight: 700 });
        tag(ctx, 'Jupiter', pj.x + 40, pj.y + 70, ramp(t, a.night + 0.3, a.night + 0.6) * sep, { size: 26, bg: null, weight: 700 });
        card(ctx, 'Two planets → one blazing light', null, ramp(t, a.blazing - 0.2, a.blazing + 0.1), { y: 170, size: 56, hi: 'one blazing light', p: pop(t, a.blazing - 0.2) }); } };
  });

  // ============ HOOK 9: the top candidate, which nobody could see (midday, a planet behind a thin Moon near the Sun)
  add(a.cand - 0.1, a.today - 0.1, async () => {
    const sunAz = 175, sunAlt = 58; const sd = altaz(sunAlt, sunAz);
    const w = await townWorld({ rot: -sunAz * deg, mode: 'day', sky: { zen: [0.06, 0.16, 0.45], hor: [0.42, 0.55, 0.72], glowDir: altaz(0, 175), glowCol: [0.25, 0.25, 0.2], glowK: 0.4, stars: 0, mw: 0, sunDir: sd, sunK: 1.0, below: 0.5 }, moonDir: sd, key: 3.2, keyCol: 0xfff1dc, hemi: 1.1, focus: V(0, 30, 10), fog: 0.0016, fogCol: 0xb8c4d0, lamps: 0 });
    const md = altaz(sunAlt - 9, sunAz + 11); const R = (SKY_R - 40) * Math.tan(0.26 * deg);
    const moon = await makeMoon(R, { bright: 3.0, tint: [0.75, 0.82, 0.95], halo: 0, relief: 0.4 }); moon.position.copy(md).multiplyScalar(SKY_R - 40); w.skyG.add(moon);
    moon.userData.uni.useL.value = 1; moon.userData.uni.L.value.copy(sd);
    moon.userData.mesh.material.blending = THREE.AdditiveBlending; moon.userData.mesh.material.transparent = true;
    const c = cam(60); const base = w.L(-6, 0, 70);
    return { scene: w.scene, camera: c, bloom: [0.45, 0.5, 0.85], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(base.x, w.heightAt(base.x, base.z) + 9 + k * 0.6, base.z); const look = c.position.clone().addScaledVector(altaz(lerp(27, 29, k), sunAz + 8), 100); c.lookAt(look); follow(w, c); moon.userData.face(c.position); },
      overlay(ctx, lt, dur, t) {
        const q = scr(moon.position.clone().add(w.skyG.position), c);
        const aa = ramp(t, a.nobody + 0.3, a.nobody + 0.7);
        ctx.save(); ctx.globalAlpha = aa; ctx.strokeStyle = YEL; ctx.lineWidth = 3; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.arc(q.x, q.y, 70, 0, 7); ctx.stroke(); ctx.restore();
        E.bigText(ctx, '?', q.x + 105, q.y - 40, { size: 90, color: YEL, alpha: aa, pop: pop(t, a.nobody + 0.3) });
        card(ctx, 'Near the top of the list today', null, win(t, a.cand + 0.3, a.nobody + 0.2, 0.3), { y: 140, size: 52, p: pop(t, a.cand + 0.3) });
        card(ctx, 'Nobody could see it', 'not with their own eyes', ramp(t, a.nobody + 0.2, a.nobody + 0.5), { y: 150, size: 54, p: pop(t, a.nobody + 0.2), x: 600 }); } };
  });

  // ============ INTO THE TOPIC 1: title over Bethlehem at night
  const nightSky = { zen: [0.003, 0.005, 0.015], hor: [0.026, 0.03, 0.052], glowDir: altaz(0, 330), glowCol: [0.05, 0.05, 0.06], stars: 1.2, mw: 1.15, gN: altaz(55, 200) };
  add(a.today - 0.1, a.asking - 0.1, async () => {
    const w = await townWorld({ rot: 0, sky: nightSky, moonDir: altaz(35, 150), key: 0.5, focus: V(0, 30, 10), fog: 0.0018, lampN: 20, shadowBox: 120 });
    const c = cam(42);
    return { scene: w.scene, camera: c, bloom: [0.55, 0.55, 0.7], exposure: 1.3,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-60, -20, k), lerp(70, 62, k), lerp(170, 150, k)); c.lookAt(lerp(-10, 0, k), lerp(70, 62, k), -60); follow(w, c); },
      overlay(ctx, lt, dur, t) { E.bigText(ctx, 'THE STAR OF BETHLEHEM', W / 2, 250, { size: 118, color: '#fff', alpha: ramp(t, a.today + 0.6, a.today + 1.0), pop: pop(t, a.today + 0.6), glow: 'rgba(255,216,77,0.35)' });
        E.label(ctx, 'as a piece of sky history', W / 2, 370, { size: 38, alpha: win(t, a.history, a.prove + 0.1, 0.3), color: YEL });
        E.label(ctx, 'Not proving it · not knocking it down', W / 2, 370, { size: 36, alpha: ramp(t, a.prove + 0.1, a.prove + 0.4) }); } };
  });
  // INTO 2: rooftop POV, standing outside in the Middle East, 7-2 BC
  add(a.asking - 0.1, a.which - 0.1, async () => {
    const w = await townWorld({ rot: -200 * deg, sky: { ...nightSky, gN: altaz(70, 160), mw: 1.25 }, moonDir: altaz(35, 60), key: 0.4, focus: V(0, 30, 0), fog: 0.0018, lampN: 18 });
    const c = cam(50); const rs = w.roofSpot(...[w.L(8, 0, 22)].map((v) => [v.x, v.z])[0]); const base = rs; const y0 = rs.y;
    return { scene: w.scene, camera: c, bloom: [0.55, 0.55, 0.7], exposure: 1.3,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(base.x, y0 + 1.65, base.z); const look = c.position.clone().addScaledVector(altaz(lerp(4, 30, k), 200 + lerp(-8, 6, k)), 100); c.lookAt(look); follow(w, c); },
      overlay(ctx, lt, dur, t) { card(ctx, 'Middle East · 7 to 2 BC', null, win(t, a.mideast + 0.3, a.upthere, 0.3), { y: 170, size: 60, hi: '7 to 2 BC', p: pop(t, a.mideast + 0.3) });
        E.bigText(ctx, 'WHAT WAS UP THERE?', W / 2, 200, { size: 104, color: YEL, alpha: ramp(t, a.upthere + 0.05, a.upthere + 0.3), pop: pop(t, a.upthere + 0.05) }); } };
  });
  // INTO 3: the candidates astronomers have put forward
  add(a.which - 0.1, a.quick - 0.1, async () => {
    const w = await townWorld({ rot: -200 * deg, sky: { ...nightSky, gN: altaz(70, 160), mw: 1.25 }, moonDir: altaz(35, 60), key: 0.4, focus: V(0, 30, 0), fog: 0.0018 });
    const c = cam(62); const rs = w.roofSpot(...[w.L(8, 0, 22)].map((v) => [v.x, v.z])[0]); const base = rs; const y0 = rs.y;
    const spots = [[44, 168, 'Jupiter + Saturn · 7 BC'], [24, 222, 'A comet · 5 BC'], [52, 226, 'Venus + Jupiter · 2 BC'], [30, 183, 'Jupiter behind the Moon · 6 BC']];
    const sp = spots.map(([al, az]) => { const s = point(0xfff4dc, 18); s.position.copy(altaz(al, az)).multiplyScalar(SKY_R - 10); w.skyG.add(s); return s; });
    return { scene: w.scene, camera: c, bloom: [0.55, 0.55, 0.7], exposure: 1.3,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(base.x, y0 + 1.65, base.z); const look = c.position.clone().addScaledVector(altaz(lerp(34, 40, k), 200), 100); c.lookAt(look); follow(w, c); },
      overlay(ctx, lt, dur, t) { spots.forEach(([al, az, s], i) => { const ta = a.which + 0.35 + i * 0.75; const q = scr(sp[i].position.clone().add(w.skyG.position), c);
        ctx.save(); ctx.globalAlpha = ramp(t, ta, ta + 0.2); ctx.strokeStyle = YEL; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x, q.y, 26 * pop(t, ta), 0, 7); ctx.stroke(); ctx.restore();
        E.label(ctx, s, q.x, q.y + (i % 2 ? -62 : 62), { size: 28, alpha: ramp(t, ta, ta + 0.2), pop: pop(t, ta) }); });
        card(ctx, 'The candidates', null, ramp(t, a.which + 0.1, a.which + 0.4), { y: 140, size: 50, x: 380 }); } };
  });

  // ============ AUDIBLE BREAK: calm establishing shots of the moonlit town; a simple card (no logo)
  const audCard = (ctx, t) => {
    const aa = win(t, a.deal, a.catalog + 4.9, 0.5); if (aa <= 0.01) return;
    ctx.save(); ctx.globalAlpha = aa; const bw = 920, bh = 236, bx = W / 2 - bw / 2, by = 92;
    E.roundRect(ctx, bx, by, bw, bh, 26); ctx.fillStyle = 'rgba(8,10,28,0.78)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '62px Anton'; ctx.fillStyle = '#fff'; ctx.fillText('Audible', W / 2, by + 56);
    ctx.font = '800 36px Inter'; ctx.fillStyle = YEL; ctx.fillText('3 months for $0.99/mo + $20 bonus credit', W / 2, by + 122);
    ctx.font = '600 27px Inter'; ctx.fillStyle = 'rgba(225,232,255,0.92)'; ctx.fillText('Link in description · deal ends Dec 28, 2026', W / 2, by + 180);
    ctx.restore();
  };
  const audSky = { ...nightSky, mw: 1.0, moonDir: altaz(32, 140), moonK: 0.12 };
  async function moonIn(w, md, k = 1) { const R = (SKY_R - 40) * Math.tan(0.26 * deg); const m = await makeMoon(R, { bright: 16.0 * k, tint: [1, 0.96, 0.88], halo: 3.5 }); m.position.copy(md).multiplyScalar(SKY_R - 40); w.skyG.add(m); return m; }
  add(a.quick - 0.1, a.renews - 0.1, async () => {
    const md = altaz(30, 150);
    const w = await townWorld({ rot: 0, sky: { ...audSky, moonDir: md }, moonDir: md, key: 0.6, focus: V(0, 30, 10), fog: 0.0017, lampN: 22, shadowBox: 120 });
    const moon = await moonIn(w, md); const c = cam(40);
    return { scene: w.scene, camera: c, bloom: [0.55, 0.55, 0.72], exposure: 1.3,
      update(lt, dur) { const k = lt / dur; c.position.set(lerp(-70, 10, k), lerp(55, 50, k), lerp(70, 55, k)); c.lookAt(lerp(-30, 40, k), 22, lerp(-10, -20, k)); follow(w, c); moon.userData.face(c.position); },
      overlay(ctx, lt, dur, t) { audCard(ctx, t); } };
  });
  add(a.renews - 0.1, a.notspons - 0.1, async () => {
    const md = altaz(30, 150);
    const w = await townWorld({ rot: 0, sky: { ...audSky, moonDir: md }, moonDir: md, key: 0.6, focus: V(-40, 25, 40), fog: 0.0017, lampN: 16, shadowBox: 70 });
    const moon = await moonIn(w, md); const c = cam(36);
    return { scene: w.scene, camera: c, bloom: [0.55, 0.55, 0.72], exposure: 1.35,
      update(lt, dur) { const k = lt / dur; const x = lerp(-75, -62, k), z = lerp(92, 86, k); c.position.set(x, w.heightAt(x, z) + 2.4, z); c.lookAt(lerp(-35, -25, k), 34, 10); follow(w, c); moon.userData.face(c.position); },
      overlay(ctx, lt, dur, t) { audCard(ctx, t); } };
  });
  add(a.notspons - 0.1, a.back - 0.1, async () => {
    const md = altaz(16, 4);
    const w = await townWorld({ rot: 0, sky: { ...audSky, moonDir: md }, moonDir: md, key: 0.5, focus: V(0, 30, 10), fog: 0.0016, lampN: 24, shadowBox: 140 });
    const moon = await moonIn(w, md, 1.1); const c = cam(30);
    return { scene: w.scene, camera: c, bloom: [0.55, 0.55, 0.72], exposure: 1.3,
      update(lt, dur) { const k = lt / dur; const x = lerp(-30, -10, k), z = lerp(270, 262, k); c.position.set(x, w.heightAt(x, z) + 16, z); c.lookAt(lerp(-8, 2, k), 48, 0); follow(w, c); moon.userData.face(c.position); },
      overlay(ctx, lt, dur, t) { audCard(ctx, t); } };
  });

  // ============ CALENDAR PROBLEM 1: back to the sky + the BC/AD timeline
  add(a.back - 0.1, a.mathslip - 0.1, async () => {
    const w = await townWorld({ rot: 0, sky: nightSky, moonDir: altaz(35, 150), key: 0.45, focus: V(0, 30, 10), fog: 0.0018 });
    const c = cam(44);
    return { scene: w.scene, camera: c, bloom: [0.55, 0.55, 0.7], exposure: 1.3,
      update(lt, dur) { const k = ease(lt / 5); c.position.set(-10, w.heightAt(-10, 120) + 8, 120); c.lookAt(0, lerp(35, 95, k), 0); follow(w, c); },
      overlay(ctx, lt, dur, t) {
        card(ctx, 'A weird little calendar problem', null, win(t, a.calendar + 0.2, a.almost + 0.2, 0.3), { y: 200, size: 60, hi: 'calendar problem', p: pop(t, a.calendar + 0.2) });
        const ta = a.almost + 0.1, aa = ramp(t, ta, ta + 0.4); if (aa <= 0.01) return;
        const yrs = ['10 BC', '9', '8', '7', '6', '5', '4', '3', '2', '1 BC', 'AD 1', '2', '3', '4', '5'];
        const x0 = 260, x1 = W - 260, y = 470, dx = (x1 - x0) / (yrs.length - 1);
        ctx.save(); ctx.globalAlpha = aa;
        E.roundRect(ctx, x0 - 70, y - 120, x1 - x0 + 140, 250, 26); ctx.fillStyle = 'rgba(8,10,28,0.72)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,170,255,0.45)'; ctx.stroke();
        // band 7-2 BC
        const bA = x0 + 3 * dx, bB = x0 + 8 * dx, bp = ramp(t, ta + 0.6, ta + 1.4);
        ctx.fillStyle = 'rgba(255,216,77,0.28)'; ctx.fillRect(bA - 12, y - 48, (bB - bA + 24) * bp, 96);
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0 - 30, y); ctx.lineTo(x1 + 30, y); ctx.stroke();
        yrs.forEach((s, i) => { const x = x0 + i * dx; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x, y + 14); ctx.stroke(); ctx.font = `${i === 9 || i === 10 ? 800 : 700} 26px Inter`; ctx.fillStyle = i >= 3 && i <= 8 ? YEL : '#fff'; ctx.textAlign = 'center'; ctx.fillText(s, x, y + 50); });
        ctx.font = '800 30px Inter'; ctx.fillStyle = YEL; ctx.globalAlpha = aa * bp; ctx.fillText('Most attempts to date the star', (bA + bB) / 2, y - 76);
        ctx.globalAlpha = aa * ramp(t, ta + 1.4, ta + 1.8); ctx.font = '600 22px Inter'; ctx.fillStyle = 'rgba(210,220,255,0.85)'; ctx.fillText('(there is no year 0)', x0 + 9.5 * dx, y + 92);
        ctx.restore();
        E.bigText(ctx, '“BEFORE CHRIST”?', W / 2, 220, { size: 104, color: YEL, alpha: ramp(t, a.wait + 0.05, a.wait + 0.3), pop: pop(t, a.wait + 0.05) });
      } };
  });
  // CALENDAR 2: Dionysius Exiguus at his desk (500s)
  add(a.mathslip - 0.1, a.anchor - 0.1, async () => {
    const scene = new THREE.Scene(); const c = cam(38, 0.02, 4000);
    const sky = skyDome({ zen: [0.003, 0.005, 0.016], hor: [0.02, 0.026, 0.05], stars: 1.2, mw: 0.9, gN: altaz(40, 20), moonDir: altaz(25, 0), moonK: 0.4 }); scene.add(sky);
    const props = await glb('assets/sob_a_props.glb'); const room = props.getObjectByName('scriptorium'); scene.add(room);
    ownMats(room).forEach((m) => { if (/stone|flag/.test(m.name)) detail(m, 'plaster', { scale: 6, bump: 0.35 }); else if (/wood|codex|inkhorn/.test(m.name)) detail(m, 'grain', { scale: 0.6, bump: 0.15 }); if (m.name === 'candle_flame2') m.emissiveIntensity = 0.5; });
    room.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    // the vellum page: an Easter table in Roman numerals, years counted "Anni Domini nostri Iesu Christi" from 532
    const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 640; const x = pc.getContext('2d');
    const gg = x.createRadialGradient(512, 320, 100, 512, 320, 700); gg.addColorStop(0, '#e2d2a6'); gg.addColorStop(1, '#b89f70'); x.fillStyle = gg; x.fillRect(0, 0, 1024, 640);
    x.fillStyle = '#7a1a10'; x.font = 'bold 34px Georgia'; x.fillText('ANNI DOMINI NOSTRI IESV CHRISTI', 90, 70);
    const rn = (n) => { const m = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of m) while (n >= v) { s += r; n -= v; } return s; };
    x.strokeStyle = 'rgba(80,40,20,0.5)'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(90 + i * 230 + 210, 100); x.lineTo(90 + i * 230 + 210, 610); x.stroke(); }
    x.font = '28px Georgia'; x.fillStyle = 'rgba(40,24,12,0.9)';
    for (let r = 0; r < 12; r++) { const yy = 130 + r * 40; x.fillText(rn(532 + r), 100, yy); x.fillText(['IND', 'EP', 'CON', 'CL'][0] + ' ' + rn((532 + r) % 15 + 1), 330, yy); x.fillText('EP ' + (r % 3 ? rn(((r * 11) % 30) + 1) : 'NVLLA'), 560, yy); x.fillText(rn(((r * 7) % 7) + 1), 790, yy); }
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.39), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.85 })); page.rotation.x = -Math.PI / 2 + 0.32; page.position.set(20 - 0.3, 0.92 + 0.03, -1.2 + 0.01); page.receiveShadow = true; scene.add(page);
    const flame = V(20 + 0.1, 1.255, -1.62);
    const fl = glowSprite(0.14, 'rgba(255,210,140,1)', 'rgba(255,150,60,0.3)'); fl.position.copy(flame); scene.add(fl);
    const pl = new THREE.PointLight(0xff9a48, 2.0, 7, 2); pl.position.copy(flame).add(V(0, 0.05, 0.05)); pl.castShadow = true; pl.shadow.mapSize.set(1024, 1024); pl.shadow.bias = -0.002; scene.add(pl);
    const moonL = new THREE.DirectionalLight(0x9fb4ff, 0.5); moonL.position.set(20.6 + 2, 6, -2.2 - 8); moonL.target.position.set(20.2, 0.5, -0.5); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048); Object.assign(moonL.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); scene.add(moonL, moonL.target);
    scene.add(new THREE.HemisphereLight(0x3a4a7a, 0x1a1008, 0.2));
    return { scene, camera: c, bloom: [0.45, 0.5, 0.78], exposure: 1.25,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(19.0, 19.3, k), lerp(1.55, 1.42, k), lerp(-0.1, -0.35, k)); c.lookAt(lerp(19.85, 19.8, k), lerp(1.05, 0.98, k), -1.35); sky.position.copy(c.position); pl.intensity = 2.0 * (1 + 0.05 * Math.sin(lt * 19) + 0.04 * Math.sin(lt * 31)); },
      overlay(ctx, lt, dur, t) { card(ctx, 'Dionysius Exiguus', 'a monk who worked out our AD count in the 500s', ramp(t, a.monk + 0.4, a.monk + 0.7) * (1 - ramp(t, a.off - 0.3, a.off)), { y: 170, size: 64, p: pop(t, a.monk + 0.4) });
        card(ctx, 'Off by a few years', null, ramp(t, a.off, a.off + 0.3), { y: 170, size: 64, hi: 'a few years', p: pop(t, a.off) }); } };
  });
  // CALENDAR 3: the anchor point, King Herod
  herodShot(a.anchor - 0.1, a.josephus - 0.1, { fov: 30,
    move(c, w, k) { c.position.set(lerp(40, 52, k), w.heightAt(40, 50) + lerp(14, 12, k), lerp(64, 58, k)); c.lookAt(lerp(58, 62, k), 50, -12); },
    overlay(ctx, lt, dur, t) { card(ctx, 'The anchor point: King Herod', null, ramp(t, a.anchor + 0.3, a.anchor + 0.6) * (1 - ramp(t, a.alive - 0.6, a.alive - 0.3)), { y: 170, size: 60, hi: 'King Herod', p: pop(t, a.anchor + 0.3) });
      card(ctx, 'The star has to appear', 'while Herod is still alive', ramp(t, a.alive - 0.3, a.alive), { y: 170, size: 60, p: pop(t, a.alive - 0.3) }); } });

  // ============ CALENDAR 4-6: Josephus, the lunar eclipse of March 4 BC, "hold on to that eclipse"
  const eclMoon = async (w, md, scale = 1, bright = 2.2) => { const R = (SKY_R - 40) * Math.tan(0.26 * deg) * scale; const m = await makeMoon(R, { bright: bright * 2.4, tint: [1, 0.95, 0.86], halo: 3 }); m.position.copy(md).multiplyScalar(SKY_R - 40); w.skyG.add(m); return m; };
  // umbra centre (in Moon radii) for a partial eclipse: umbral radius ~2.7 R, magnitude ~0.36 at greatest
  const umbraAt = (m, k) => { const d = lerp(4.6, 2.98, k); m.userData.uni.uc.value.set(-0.35 * d, 0.94 * d); m.userData.uni.ur.value = 2.7; };
  add(a.josephus - 0.1, a.most - 0.1, async () => {
    const md = altaz(11, 72);
    const w = await townWorld({ rot: 0, palace: true, sky: { ...nightSky, moonDir: md, moonK: 0.08, mw: 0.6 }, moonDir: md, key: 0.4, focus: V(70, 35, -10), fog: 0.0018, lampN: 18, shadowBox: 90 });
    const moon = await eclMoon(w, md, 1.0, 6.0); const c = cam(26);
    return { scene: w.scene, camera: c, bloom: [0.55, 0.55, 0.72], exposure: 1.3,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-30, -24, k), w.heightAt(-30, 60) + 12, lerp(60, 56, k)); c.lookAt(lerp(70, 72, k), 48, -10); follow(w, c); moon.userData.face(c.position, 0); umbraAt(moon, smooth(lt / dur) * 0.6); },
      overlay(ctx, lt, dur, t) { card(ctx, 'Josephus, ancient historian', 'Herod died not long after a lunar eclipse', ramp(t, a.josephus + 0.3, a.josephus + 0.6), { y: 170, size: 60, p: pop(t, a.josephus + 0.3) }); } };
  });
  add(a.most - 0.1, a.hold - 0.1, async () => {
    const md = altaz(7.4, 110);
    const w = await townWorld({ rot: -110 * deg, sky: { ...nightSky, zen: [0.002, 0.003, 0.009], moonDir: md, moonK: 0.02, mw: 0.0, stars: 0.0 }, moonDir: md, key: 0.3, focus: V(0, 30, 10), fog: 0.0012, lampN: 22, shadowBox: 130 });
    const moon = await eclMoon(w, md, 1.0, 2.6); const c = cam(4.2);
    const base = w.L(0, 0, 330);
    return { scene: w.scene, camera: c, bloom: [0.5, 0.5, 0.75], exposure: 1.25,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(base.x, w.heightAt(base.x, base.z) + 3, base.z); const look = c.position.clone().addScaledVector(altaz(lerp(6.4, 6.7, k), lerp(110.3, 109.9, k)), 100); c.lookAt(look); follow(w, c); moon.userData.face(c.position, 0); umbraAt(moon, 0.6 + 0.4 * smooth(lt / (dur * 0.6))); },
      overlay(ctx, lt, dur, t) { card(ctx, 'A lunar eclipse in March, 4 BC', 'most historians’ match (a partial eclipse)', ramp(t, a.march - 0.2, a.march + 0.1), { y: 170, size: 60, hi: 'March, 4 BC', p: pop(t, a.march - 0.2) }); } };
  });
  add(a.hold - 0.1, END, async () => {
    const scene = new THREE.Scene(); const c = cam(2.2, 1, 5000);
    const sky = skyDome({ zen: [0.002, 0.003, 0.008], hor: [0.004, 0.005, 0.01], stars: 0, mw: 0 }); scene.add(sky);
    const md = V(0, 0.2, -1).normalize(); const R = (SKY_R - 40) * Math.tan(0.26 * deg);
    const moon = await makeMoon(R, { bright: 2.4, tint: [1, 0.95, 0.86], halo: 3, relief: 1.0 }); moon.position.copy(md).multiplyScalar(SKY_R - 40); scene.add(moon); umbraAt(moon, 1);
    return { scene, camera: c, bloom: [0.45, 0.5, 0.8], exposure: 1.2,
      update(lt, dur) { const k = ease(lt / dur); c.fov = lerp(2.4, 1.9, k); c.updateProjectionMatrix(); c.position.set(0, 0, 0); const look = md.clone().multiplyScalar(100); look.x += lerp(-0.06, 0.04, k); c.lookAt(look); moon.userData.face(c.position, 0); },
      overlay(ctx, lt, dur, t) { card(ctx, 'Hold on to that eclipse…', null, ramp(t, a.hold + 0.1, a.hold + 0.4) * (1 - ramp(t, a.settled - 0.1, a.settled + 0.2)), { y: 170, size: 64, p: pop(t, a.hold + 0.1) });
        card(ctx, 'Not as settled as it sounds', null, ramp(t, a.settled + 0.1, a.settled + 0.4), { y: 170, size: 64, hi: 'settled', p: pop(t, a.settled + 0.1) }); } };
  });

  shots[0].t0 = 0; shots[shots.length - 1].t1 = END;
  return shots;
}

export async function config(caps) {
  const shots = await partShots(caps);
  return { duration: caps[caps.length - 1].t1 + 1.5, shots, captions: caps, xfade: 0.4 };
}
