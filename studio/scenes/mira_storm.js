import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import { starBall, NOISE } from './dec9_kit.js';
import { redGiant, glowSprite, spaceEnv } from './bh_kit.js';
import { radialStream } from './dec9b_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, ring } = K;
export const CAPS = 'mira_storm';
// "A dying star just threw a storm as big as Saturn's orbit" — Mira A (red giant, ~300 ly, Cetus).
// ALMA (Chile) saw a bright hot spot/flare on its surface in 2023; by 2025 a loop of gas reached ~10 AU (≈ Sun–Saturn).
// Team (Vlemmings, Andriantsaralaza, Chalmers) estimates its brightest flares beat any seen on comparable stars.
export const BOXES = [0.05];

const scrP = (cam, sx, sy, d) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const v = new THREE.Vector3(sx / W * 2 - 1, -(sy / H * 2 - 1), 0.5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().add(v.multiplyScalar(d)); };
const px2w = (cam, px, d) => px * d / (H / 2 / Math.tan(cam.fov * Math.PI / 360));
const RM = 10;                 // Mira's radius in scene units (~2 AU)
const AU = RM / 2;             // so 1 AU = 5 units; Saturn's orbit (9.5 AU) = 47.5 units
const SAT_ORBIT = 9.5 * AU;

// ---------- the star ----------
function mira(r = RM, gain = 1.05) {
  const g = redGiant(r, { gain });
  g.userData.halo.scale.multiplyScalar(0.8);
  return g;
}
const sunLike = (r, gain = 1.3) => starBall(r, { hot: [1.0, 0.93, 0.72], cool: [0.95, 0.5, 0.12], gain, cells: 3.4, glow: [255, 236, 190], atm: 0xffdc90 });

// ---------- a magnetic loop: a bundle of glowing plasma strands arching off the surface ----------
// built along +Y from the star's north pole; `apex` = height of the top above the surface, `sep` = footpoint separation
function magLoop({ r = RM, apex = 37.5, sep = 9, strands = 9, seed = 4, thick = 1.0 } = {}) {
  const rnd = E.rng(seed); const g = new THREE.Group();
  const uni = { t: { value: 0 }, a: { value: 1 }, grow: { value: 1 }, hot: { value: 1 }, ext: { value: 1 }, rr: { value: r * 0.98 } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `uniform float ext, rr; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec3 q = position; float L0 = length(q); q = normalize(q)*(rr + max(L0-rr,0.0)*ext); q.x *= mix(0.55,1.0,ext); vec4 mv = modelViewMatrix*vec4(q,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float t, a, grow, hot; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      float h(float x){ return fract(sin(x*127.1)*43758.5); }
      float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h(i),h(i+1.),f); }
      void main(){
        float u = vUv.x;
        float vis = 1.0 - smoothstep(grow*0.5-0.03, grow*0.5, abs(u-0.5));
        float side = abs(dot(normalize(vN), normalize(vV)));
        float edge = pow(1.0-side, 1.6)*0.9 + 0.35*side;           // limb-brightened tube
        float flow = 0.55 + 0.45*n1(u*38.0 - t*2.2) * (0.6+0.4*n1(u*9.0 + t*0.7 + vUv.y*3.0));
        float foot = smoothstep(0.0, 0.12, u)*smoothstep(1.0, 0.88, u);
        float base = 1.0 - foot;                                      // footpoints glow hottest
        vec3 cool = vec3(1.0, 0.22, 0.04), warm = vec3(1.0, 0.5, 0.15), white = vec3(1.0, 0.92, 0.75);
        vec3 c = mix(cool, warm, flow*0.8 + base*0.5);
        c = mix(c, white, base*0.3*hot);
        float I = edge*flow*(0.55 + 0.6*base)*a*vis;
        gl_FragColor = vec4(c*I*0.85, I);
      }` });
  for (let s = 0; s < strands; s++) {
    const off = V((rnd() - 0.5) * 2.2, 0, (rnd() - 0.5) * 2.2), lean = (rnd() - 0.5) * 0.18, ap = apex * (0.86 + rnd() * 0.22), sp = sep * (0.8 + rnd() * 0.4);
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, th = Math.PI * u;                          // half-ellipse
      const x = -Math.cos(th) * sp / 2 + off.x * Math.sin(th), y = r * 0.985 + Math.sin(th) * ap, z = off.z * Math.sin(th) + Math.sin(th * 2) * lean * ap * 0.15;
      pts.push(V(x * (1 + 0.15 * Math.sin(th)) + Math.sin(u * 9 + s) * 0.25 * Math.sin(th), y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const rad = (0.55 + rnd() * 0.6) * thick;
    const geo = new THREE.TubeGeometry(curve, 160, rad, 14, false);
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 5; g.add(m);
  }
  // a soft outer glow sheath
  const sheathPts = []; for (let i = 0; i <= 30; i++) { const th = Math.PI * i / 30; sheathPts.push(V(-Math.cos(th) * sep / 2, r * 0.98 + Math.sin(th) * apex, 0)); }
  const sheath = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sheathPts), 120, 3.2 * thick, 16, false), new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `uniform float ext, rr; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec3 q = position; float L0 = length(q); q = normalize(q)*(rr + max(L0-rr,0.0)*ext); q.x *= mix(0.55,1.0,ext); vec4 mv = modelViewMatrix*vec4(q,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float a, grow; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float vis = 1.0 - smoothstep(grow*0.5-0.05, grow*0.5, abs(vUv.x-0.5)); float s = abs(dot(normalize(vN), normalize(vV))); float I = pow(s, 2.0)*0.16*a*vis; gl_FragColor = vec4(vec3(1.0,0.35,0.1)*I, I); }` }));
  g.add(sheath);
  // footpoint glows
  for (const sx of [-1, 1]) { const f = glowSprite(sep * 0.5, 'rgba(255,220,170,0.75)', 'rgba(255,100,30,0.22)'); f.position.set(sx * sep / 2, r * 1.0, 0); f.renderOrder = 6; g.add(f); g.userData['f' + sx] = f; }
  g.userData.uni = uni;
  return g;
}

async function saturn(radius = 1) {
  const g = await E.planet('tex/saturn8k.jpg', { radius, rough: 1 });
  const rt = await E.tex('tex/saturn_ring.png');
  const inner = radius * 1.24, outer = radius * 2.27;
  const geo = new THREE.RingGeometry(inner, outer, 256, 1);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (r - inner) / (outer - inner), 0.5); }
  const rg = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, roughness: 1, color: 0xf2e2c4, depthWrite: false }));
  rg.rotation.x = -Math.PI / 2; g.add(rg); g.rotation.z = 0.47;
  return g;
}

// a dashed orbit drawn in 2D from 3D points (hidden where it passes behind the star's disk)
function orbit2D(ctx, cam, center, radius, tilt, a, { color = 'rgba(160,190,255,0.85)', width = 4, dash = [14, 12], star = null, starR = 0, label: lab = null, labAng = 0 } = {}) {
  if (a <= 0.01) return;
  const sp = star ? project(star, cam) : null; let sr = 0;
  if (star) { const e = project(star.clone().add(V(starR, 0, 0).applyQuaternion(cam.quaternion)), cam); sr = Math.hypot(e.x - sp.x, e.y - sp.y); }
  const camD = star ? cam.position.distanceTo(star) : 0;
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.beginPath(); let pen = false;
  for (let i = 0; i <= 256; i++) {
    const th = i / 256 * Math.PI * 2; const p3 = V(Math.cos(th) * radius, 0, Math.sin(th) * radius).applyAxisAngle(V(1, 0, 0), tilt).add(center);
    const p = project(p3, cam);
    const hidden = star && cam.position.distanceTo(p3) > camD && Math.hypot(p.x - sp.x, p.y - sp.y) < sr;
    if (hidden || !p.vis) { pen = false; continue; }
    if (!pen) { ctx.moveTo(p.x, p.y); pen = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke(); ctx.restore();
}

function starScene(fov = 40, stars = 0.42) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
  const c = K.cam(fov, 0.1, 30000);
  return { scene, c, add: async () => scene.add(await E.starfield(12000, stars)) };
}


// ---------- Chajnantor ground: reddish-brown volcanic gravel (procedural albedo + normal map), scattered rocks, distant volcano ----------
function gravelTex(seed = 3) {
  const N = 512, r = E.rng(seed); const hc = document.createElement('canvas'); hc.width = hc.height = N; const hx = hc.getContext('2d');
  hx.fillStyle = '#808080'; hx.fillRect(0, 0, N, N);
  const ac = document.createElement('canvas'); ac.width = ac.height = N; const ax = ac.getContext('2d');
  ax.fillStyle = '#6e4a36'; ax.fillRect(0, 0, N, N);
  for (let i = 0; i < 9000; i++) { const x = r() * N, y = r() * N, rad = 0.6 + Math.pow(r(), 3) * 5.5; const v = r();
    const col = v < 0.35 ? [92, 60, 44] : v < 0.6 ? [128, 88, 64] : v < 0.8 ? [70, 52, 44] : v < 0.93 ? [150, 112, 86] : [52, 44, 42];
    const j = 0.85 + r() * 0.3; ax.fillStyle = `rgb(${col.map((c) => Math.round(c * j)).join(',')})`;
    for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) { ax.beginPath(); ax.ellipse(x + ox, y + oy, rad, rad * (0.6 + r() * 0.4), r() * 3, 0, 7); ax.fill();
      const g = hx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(128,128,128,0)'); hx.fillStyle = g; hx.beginPath(); hx.arc(x + ox, y + oy, rad, 0, 7); hx.fill(); } }
  const hd = hx.getImageData(0, 0, N, N).data; const nc = document.createElement('canvas'); nc.width = nc.height = N; const nx = nc.getContext('2d'); const nd = nx.createImageData(N, N);
  const H = (x, y) => hd[(((y + N) % N) * N + ((x + N) % N)) * 4] / 255;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * 3.0, dy = (H(x, y + 1) - H(x, y - 1)) * 3.0; const l = Math.hypot(dx, dy, 1);
    const i = (y * N + x) * 4; nd.data[i] = (-dx / l * 0.5 + 0.5) * 255; nd.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; nd.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; nd.data[i + 3] = 255; }
  nx.putImageData(nd, 0, 0);
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: mk(ac, true), normal: mk(nc, false) };
}
function rockField(hf, { n = 1400, seed = 5, x0 = -60, x1 = 70, z0 = 2, z1 = -150 } = {}) {
  const r = E.rng(seed); const geo = new THREE.IcosahedronGeometry(1, 3); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const k = 0.78 + 0.3 * Math.sin(v.x * 3.1 + 1.3) * Math.cos(v.y * 2.7) + 0.12 * Math.sin(v.z * 7.3 + v.x * 4.1) + 0.05 * Math.sin(v.y * 17.0 + v.z * 13.0); v.multiplyScalar(k); v.y *= 0.62; p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const gtr = gravelTex(11); gtr.map.repeat.set(2, 2); gtr.normal.repeat.set(2, 2);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: gtr.map, normalMap: gtr.normal, roughness: 0.9, metalness: 0.0 });
  const im = new THREE.InstancedMesh(geo, m, n); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Sx = V(1, 1, 1);
  for (let i = 0; i < n; i++) { const z = lerp(z0, z1, Math.pow(r(), 1.6)), x = lerp(x0, x1, r()); const sc = (0.04 + Math.pow(r(), 4) * 0.55) * (1 + Math.abs(z) / 120);
    Q.setFromEuler(new THREE.Euler(r() * 0.4, r() * 6.3, r() * 0.4)); Sx.set(sc * (0.8 + r() * 0.5), sc, sc * (0.8 + r() * 0.5));
    M.compose(V(x, hf(x, z) + sc * 0.18, z), Q, Sx); im.setMatrixAt(i, M); const sh = 0.75 + r() * 0.4; im.setColorAt(i, new THREE.Color(0.95 * sh, 0.85 * sh, 0.8 * sh)); }
  im.castShadow = im.receiveShadow = true; return im;
}
function volcano(R, Hh, seed = 2) {
  const g = new THREE.ConeGeometry(R, Hh, 160, 24, true); const p = g.attributes.position; const r = E.rng(seed);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const k = 1 + 0.04 * Math.sin(a * 7 + 1) + 0.025 * Math.sin(a * 23) * (0.5 - y / Hh);
    const yy = y + Hh * 0.02 * Math.sin(a * 5); p.setXYZ(i, x * k, Math.min(yy, Hh / 2 - Hh * 0.04), z * k); }
  g.computeVertexNormals();
  const cols = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const h = clamp(p.getY(i) / Hh + 0.5); const a = Math.atan2(p.getZ(i), p.getX(i)); const rim = 0.04 * Math.max(0, Math.cos(a - 0.6));
    cols.set([lerp(0.075, 0.035, h) + rim * 0.3, lerp(0.06, 0.03, h) + rim * 0.25, lerp(0.085, 0.05, h) + rim * 0.2], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); const mesh = new THREE.Mesh(g, m); return mesh;
}

// element tile (periodic-table style card)
function elementTile(ctx, x, y, sym, name, num, a, p = 1, color = '#FFD84D') {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(p, p);
  const w = 230, h = 250; E.roundRect(ctx, -w / 2, -h / 2, w, h, 26);
  ctx.fillStyle = 'rgba(8,12,30,0.8)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 24; ctx.stroke(); ctx.shadowBlur = 0;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 30px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.8)'; ctx.fillText(String(num), -w / 2 + 34, -h / 2 + 34);
  ctx.font = '120px Anton'; ctx.fillStyle = color; ctx.fillText(sym, 0, -10);
  ctx.font = '800 32px Inter'; ctx.fillStyle = '#fff'; ctx.fillText(name, 0, h / 2 - 40);
  ctx.restore();
}

export async function config(caps) {
  const T = K.finder(caps);
  const _tSci = T('and scientists');
  const tCalled = T("it's called"), tOld = T("it's an old"), tBigger = T('way bigger'), tEnd = T('end of its'), t2023 = T('in 2023'), tAlma = T('alma'), tFlare = T('a flare'),
    t2025 = T('by 2025'), tLoop = T('a giant loop'), tAsFar = T('as far from'), tSaturn = T('saturn is'), tWilder = T('and it gets'), tBright = T("mira's brightest"), tStar = T('star like it'),
    tWhy = T("but here's"), tStorms = T('storms like these'), tC = T('carbon'), tO = T('oxygen'), tN = T('and nitrogen'), tSci = T('and scientists'), tCloud = T('the cloud'),
    tOurSun = T('our sun and', _tSci), tEarth = T('earth formed'), tAtoms = T('so some'), tInside = T('atoms inside'), tFew = T('and in a'), tBillion = T('few billion'), tOwn = T('our own sun'), tLike = T('a star like mira', tOwn),
    tFollow = T('follow if'), tFin = caps[caps.length - 1].t1 + 0.45;
  const shots = [];

  // ===== A. HOOK: a magnetic loop erupts from Mira and arcs out as far as Saturn's orbit (low, dramatic angle) =====
  shots.push({ t0: 0, t1: tCalled - 0.1, build: async () => {
    const S = starScene(40); await S.add();
    const st = mira(RM, 1.1); S.scene.add(st); st.userData.halo.scale.multiplyScalar(1.6); st.userData.halo.material.opacity = 1.0;
    const corona = glowSprite(RM * 3.4, 'rgba(255,120,60,0.55)', 'rgba(255,60,20,0.18)'); corona.renderOrder = -4; S.scene.add(corona);
    // the orbit is drawn in a plane through the loop (tilted back 0.55 rad) so it passes through the loop's top
    const PH = 0.55, hA = V(Math.cos(PH), 0, -Math.sin(PH)), up = V(0, 1, 0);
    const ringPt = (th) => hA.clone().multiplyScalar(Math.cos(th) * SAT_ORBIT).addScaledVector(up, Math.sin(th) * SAT_ORBIT);
    const L = magLoop({ apex: SAT_ORBIT - RM * 0.985, sep: 12, strands: 11, seed: 3, thick: 1.4 }); L.rotation.y = -PH * 0.0; S.scene.add(L);
    const sat = await saturn(3.0); sat.position.copy(ringPt(Math.PI / 2 - 0.22)); sat.rotation.set(0.75, 0, 0.35); S.scene.add(sat);
    sat.traverse((o) => { if (o.isMesh) { const m = o.material; if (m.map) { m.emissive = new THREE.Color(1, 1, 1); m.emissiveMap = m.map; m.emissiveIntensity = m.transparent ? 0.3 : 0.1; m.color = new THREE.Color(m.transparent ? 0xd8c8a8 : 0xe0d0b8); } } });
    const sk = new THREE.DirectionalLight(0xffc49a, 1.5); sk.position.set(0, 0, 0); sk.target = sat; S.scene.add(sk);
    const sf = new THREE.DirectionalLight(0x9fb4ff, 0.6); sf.position.set(30, 80, 120); sf.target = sat; S.scene.add(sf);
    S.scene.add(new THREE.AmbientLight(0x50505e, 0.45)); const key = new THREE.PointLight(0xffa070, 3.2, 0, 0); S.scene.add(key);
    return { scene: S.scene, camera: S.c, bloom: [0.7, 0.5, 0.5], exposure: 1.0,
      update(lt, dur, t) {
        const k = ease(lt / dur);
        const g = easeOut(ramp(t, 0.0, 3.6)); L.userData.uni.ext.value = lerp(0.1, 1.0, g); L.userData.uni.t.value = t; st.userData.uni.t.value = t; st.rotation.y = t * 0.02;
        const pull = ease(ramp(t, 0.0, 5.9));
        S.c.position.set(lerp(9, 4, pull), lerp(-2, -6, pull), lerp(78, 112, pull)); S.c.lookAt(0, lerp(25, 28, pull), 0);
        sat.rotation.y = t * 0.15; sat.visible = t > 4.2; sat.scale.setScalar(Math.max(0.001, easeOut(ramp(t, 4.2, 4.8))));
      },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, 4.1, 4.7);
        if (a > 0.01) {
          ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,216,77,0.9)'; ctx.lineWidth = 4; ctx.setLineDash([14, 12]); ctx.shadowColor = GOLD; ctx.shadowBlur = 10; ctx.beginPath(); let pen = false;
          const spp = project(sat.position, S.c);
          for (let i = 0; i <= 200; i++) { const p = project(ringPt(Math.PI * (0.05 + 0.9 * i / 200)), S.c); if (!p.vis || Math.hypot(p.x - spp.x, p.y - spp.y) < 120) { pen = false; continue; } if (!pen) { ctx.moveTo(p.x, p.y); pen = true; } else ctx.lineTo(p.x, p.y); }
          ctx.stroke(); ctx.restore();
          const p = project(sat.position, S.c); tag(ctx, "Saturn's orbit · to scale", W / 2, Math.max(p.y + 130, 620), a, { size: 32 });
        }
        credit(ctx, 'Illustration · orbit to scale, Saturn enlarged');
      } };
  } });

  // ===== B. "It's called Mira": full disk, old red giant ~300 ly away; our Sun to scale =====
  shots.push({ t0: tCalled - 0.1, t1: t2023 - 0.1, build: async () => {
    const S = starScene(36); await S.add();
    const d = 110; S.c.position.set(0, 0, 0); S.c.lookAt(0, 0, -1);
    const R = px2w(S.c, 360, d); const st = mira(R); st.position.copy(scrP(S.c, W / 2, 900, d)); S.scene.add(st);
    const L = magLoop({ r: R, apex: R * 0.55, sep: R * 0.22, strands: 7, seed: 9, thick: R / RM * 0.7 }); L.rotation.z = -0.9; st.add(L);
    const sunR = R / 350; const sun = sunLike(Math.max(sunR, px2w(S.c, 1.6, d)), 1.6); sun.position.copy(scrP(S.c, 880, 420, d)); S.scene.add(sun);
    return { scene: S.scene, camera: S.c, bloom: [0.8, 0.5, 0.5], exposure: 1.0,
      update(lt, dur, t) { st.userData.uni.t.value = t; L.userData.uni.t.value = t; st.rotation.y = lt * 0.03; sun.userData.uni.t.value = t; S.c.position.z = lerp(0, -3, ease(lt / dur)); sun.visible = t > tBigger - 0.3; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'MIRA', W / 2, 455, { size: 150, color: GOLD, alpha: ramp(t, tCalled + 0.1, tCalled + 0.3) * (1 - ramp(t, tBigger - 0.4, tBigger - 0.1)), pop: pop(t, tCalled + 0.1), glow: GLOW });
        tag(ctx, 'Red giant · ~300 light-years away', W / 2, 1225, ramp(t, tOld + 0.4, tOld + 0.7) * (1 - ramp(t, tBigger - 0.3, tBigger)), { size: 38, sub: 'in the constellation Cetus' });
        const sa = ramp(t, tBigger, tBigger + 0.3); if (sa > 0.01) { const p = project(sun.position, S.c); ring(ctx, p, 30 + 3 * Math.sin(t * 4), sa, GOLD); tag(ctx, 'our Sun', p.x - 120, p.y - 70, sa, { size: 30, sub: 'to scale' }); }
        credit(ctx, 'Illustration · Mira A');
      } };
  } });

  // ===== C. ALMA in Chile: 12 m antennas on the Chajnantor plateau under the Milky Way =====
  shots.push({ t0: t2023 - 0.1, t1: tFlare - 0.1, build: async () => {
    const Y = await K.backyard({ ra0: 34.8, dec0: -3, alt: 48, az: 0.25, roll: 0.25, mw: 1.0, glowDir: V(-0.3, 0, -0.95), forestN: 0, seed: 7 });
    Y.scene.fog = new THREE.FogExp2(0x0c0e18, 0.0028);
    Y.scene.traverse((o) => { if (o.isMesh && o.geometry.type === 'PlaneGeometry') { const gt = gravelTex(7); gt.map.repeat.set(1, 1); gt.normal.repeat.set(1, 1);
      o.material = new THREE.MeshStandardMaterial({ map: gt.map, normalMap: gt.normal, normalScale: new THREE.Vector2(1.4, 1.4), color: 0xffffff, roughness: 0.95 }); o.receiveShadow = true; } });
    Y.scene.add(rockField(Y.hf, { n: 1600, seed: 5 }));
    const vD = V(0.33, 0, -0.94).normalize();
    const vol = volcano(330, 360); vol.position.copy(vD.clone().multiplyScalar(1250).add(V(140, 0, 0))); vol.position.y = 190; Y.scene.add(vol);
    const vol2 = volcano(520, 280, 5); vol2.position.copy(vD.clone().multiplyScalar(1350).add(V(-420, 0, 0))); vol2.position.y = 165; Y.scene.add(vol2);
    const ridge = volcano(800, 150, 9); ridge.position.copy(vD.clone().multiplyScalar(1450).add(V(700, 0, 0))); ridge.position.y = 50; Y.scene.add(ridge);
    Y.sky.userData.uni.twi.value = 0.55; Y.sky.userData.uni.twiDir.value.copy(V(0.45, 0, -0.9).normalize());
    const c = K.cam(42, 0.1, 4000);
    const ant = await E.gltf('assets/mira_alma_antenna.glb');
    const moonDir = V(0.55, 0.45, 0.35).normalize();
    Y.scene.environment = spaceEnv(moonDir, { fill: 0.45 }); Y.scene.environmentIntensity = 0.5;
    const spots = [[0, -16, 0.2], [9, -28, 0.25], [20, -40, 0.15], [-4, -46, 0.3], [30, -60, 0.2], [14, -70, 0.22], [42, -88, 0.28], [24, -100, 0.18], [55, -120, 0.24], [36, -140, 0.2], [70, -165, 0.26], [-15, -30, 0.25], [-30, -55, 0.3], [-12, -100, 0.24]];
    const ants = spots.map(([x, z, ry], i) => { const a = ant.clone(true); a.scale.setScalar(0.25); a.position.set(x, Y.hf(x, z) - 0.05, z); a.rotation.y = Math.PI * 0.72 + ry; Y.scene.add(a); return a; });
    ants.forEach((a) => a.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = /panel/.test(o.material.name) ? 0.3 : 0.7; } }));
    const key = new THREE.DirectionalLight(0xc8d6ff, 1.7); key.position.set(40, 60, 30); key.target = ants[0]; key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    const kc = key.shadow.camera; kc.left = kc.bottom = -30; kc.right = kc.top = 30; kc.far = 200; key.shadow.bias = -0.0004; Y.scene.add(key);
    Y.scene.add(new THREE.HemisphereLight(0x5a6c9a, 0x2a2016, 0.7));
    const mp = K.namedStars(Y.C, { Mira: [34.84, -2.98, 2.6, 0xff9a70] }, { size: 16 }); Y.sky2.add(mp);
    return { scene: Y.scene, camera: c, bloom: [0.55, 0.45, 0.7], exposure: 1.2,
      update(lt, dur) { const k = ease(lt / dur); const p = V(lerp(-7, -5.5, k), Y.hf(-6, -2) + lerp(1.4, 1.9, k), lerp(-1.5, -3.2, k)); c.position.copy(p); c.lookAt(lerp(4, 5, k), p.y + lerp(5.5, 7.0, k), -30); Y.follow(c); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '2023', W / 2, 330, { size: 150, color: GOLD, alpha: ramp(t, t2023 + 0.05, t2023 + 0.25), pop: pop(t, t2023 + 0.05), glow: GLOW });
        tag(ctx, 'ALMA · Chajnantor plateau, Chile', W / 2, 1225, ramp(t, tAlma, tAlma + 0.3), { size: 36, sub: '5,000 m up in the Andes' });
        const mp2 = K.projectSky(mp.userData.pos.Mira, c); const ma = ramp(t, tAlma + 0.8, tAlma + 1.2);
        if (mp2.vis && mp2.y > 60) { ring(ctx, mp2, 30, ma, GOLD); tag(ctx, 'Mira', mp2.x, mp2.y - 60, ma, { size: 28 }); }
        credit(ctx, 'Illustration · ALMA 12 m antennas');
      } };
  } });

  // ===== D. A flare goes off on Mira's surface (2023 hot spot) =====
  shots.push({ t0: tFlare - 0.1, t1: t2025 - 0.1, build: async () => {
    const S = starScene(40); await S.add();
    const st = mira(RM, 0.7); S.scene.add(st);
    const spotDir = V(0.35, 0.45, 0.82).normalize();
    const hot = glowSprite(9, 'rgba(255,250,230,1)', 'rgba(255,150,60,0.45)'); hot.position.copy(spotDir.clone().multiplyScalar(RM * 1.03)); hot.renderOrder = 8; hot.material.depthTest = false; S.scene.add(hot);
    const core = glowSprite(3, 'rgba(255,255,255,1)', 'rgba(255,230,180,0.6)'); core.material.depthTest = false; core.renderOrder = 9; core.position.copy(spotDir.clone().multiplyScalar(RM * 1.03)); S.scene.add(core);
    const L = magLoop({ apex: 6, sep: 3.6, strands: 7, seed: 12, thick: 0.5 }); L.quaternion.setFromUnitVectors(V(0, 1, 0), spotDir); S.scene.add(L);
    return { scene: S.scene, camera: S.c, bloom: [1.0, 0.6, 0.4], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); st.userData.uni.t.value = t; L.userData.uni.t.value = t; S.c.position.copy(spotDir.clone().applyAxisAngle(V(0, 1, 0), -0.95).applyAxisAngle(V(1, 0, 0), 0.25).multiplyScalar(RM + lerp(34, 27, k))); S.c.lookAt(spotDir.clone().multiplyScalar(RM * 0.85).add(V(0, -2.5, 0)));
        const f = ramp(t, tFlare + 0.25, tFlare + 0.9); hot.material.opacity = f * (0.85 + 0.15 * Math.sin(t * 13)); hot.scale.setScalar(lerp(1.5, 7.5, f)); core.material.opacity = f; core.scale.setScalar(lerp(0.5, 2.6, f) * (1 + 0.08 * Math.sin(t * 17))); L.userData.uni.grow.value = lerp(0.05, 1, ramp(t, tFlare + 0.4, tFlare + 2.0)); L.userData.uni.a.value = f; },
      overlay(ctx, lt, dur, t) { tag(ctx, 'a bright flare on the surface', W / 2, 1225, ramp(t, tFlare + 0.4, tFlare + 0.7), { size: 36, sub: 'spotted by ALMA in 2023' }); credit(ctx, 'Illustration'); } };
  } });

  // ===== E. REAL ALMA IMAGE (2025): Mira's surface and the giant loop =====
  shots.push({ t0: t2025 - 0.1, t1: tAsFar - 0.1, build: async () => {
    const im = await E.img('tex/real/mira_alma.jpg');
    return { ...K.blank(), overlay(ctx, lt, dur, t) {
      const k = clamp(lt / dur);
      K.photoCard(im, ctx, k, { y: 800, w: 960, z0: 1.0, z1: 1.07 });
      label(ctx, 'Real ALMA image', W / 2, 240, { size: 46, alpha: ramp(t, t2025 + 0.05, t2025 + 0.3), pop: pop(t, t2025 + 0.05) });
      bigText(ctx, '2025', W / 2, 360, { size: 110, color: GOLD, alpha: ramp(t, t2025 + 0.05, t2025 + 0.3), pop: pop(t, t2025 + 0.05), glow: GLOW });
      tag(ctx, "Mira's surface + a giant loop of gas", W / 2, 1290, ramp(t, tLoop, tLoop + 0.3), { size: 34 });
      credit(ctx, 'Image: ALMA (ESO/NAOJ/NRAO)/W. Vlemmings et al.');
    } };
  } });

  // ===== F. Scale: the loop reaches as far from Mira as Saturn is from the Sun (~10 AU) =====
  shots.push({ t0: tAsFar - 0.1, t1: tWilder - 0.1, build: async () => {
    const S = starScene(40); await S.add();
    const st = mira(); S.scene.add(st);
    const L = magLoop({ apex: SAT_ORBIT - RM * 0.985, sep: 12, strands: 10, seed: 5, thick: 1.4 }); L.rotation.z = -0.5; st.add(L);
    const sat = await saturn(1.8); S.scene.add(sat);
    S.scene.add(new THREE.AmbientLight(0x404050, 0.35)); const key = new THREE.PointLight(0xff9a60, 2.6, 0, 0); S.scene.add(key);
    return { scene: S.scene, camera: S.c, bloom: [0.85, 0.55, 0.45], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); st.userData.uni.t.value = t; L.userData.uni.t.value = t; st.rotation.y = 0;
        S.c.position.set(Math.sin(lerp(-0.12, 0.12, k)) * 150, lerp(60, 70, k), Math.cos(lerp(-0.12, 0.12, k)) * 150); S.c.lookAt(0, 8, 0);
        sat.position.set(Math.sin(0.5 - 0.14) * SAT_ORBIT, Math.cos(0.5 - 0.14) * SAT_ORBIT, 0); sat.rotation.y = t * 0.2; },
      overlay(ctx, lt, dur, t) {
        orbit2D(ctx, S.c, V(0, 0, 0), SAT_ORBIT, Math.PI / 2, ramp(t, tAsFar, tAsFar + 0.5), { star: V(0, 0, 0), starR: RM, color: 'rgba(255,216,77,0.9)' });
        orbit2D(ctx, S.c, V(0, 0, 0), 5.2 * AU, Math.PI / 2, ramp(t, tAsFar + 0.3, tAsFar + 0.8) * 0.8, { star: V(0, 0, 0), starR: RM, color: 'rgba(160,190,255,0.75)', width: 3 });
        const sp = project(sat.position, S.c); tag(ctx, 'Saturn', sp.x + 120, sp.y, ramp(t, tSaturn - 0.2, tSaturn + 0.1), { size: 32 });
        const jp = project(V(5.2 * AU * Math.sin(0.9), 5.2 * AU * Math.cos(0.9), 0), S.c); tag(ctx, 'Jupiter', jp.x + 110, jp.y, ramp(t, tAsFar + 0.5, tAsFar + 0.8) * 0.85, { size: 28 });
        label(ctx, '≈ the Sun-to-Saturn distance', W / 2, 1225, { size: 38, alpha: ramp(t, tSaturn, tSaturn + 0.3), pop: pop(t, tSaturn), sub: 'about 10 times Earth–Sun' });
        credit(ctx, 'Illustration · orbits to scale');
      } };
  } });

  // ===== G. Record flares: a huge flash on Mira's limb =====
  shots.push({ t0: tWilder - 0.1, t1: tWhy - 0.1, build: async () => {
    const S = starScene(38); await S.add();
    const st = mira(); S.scene.add(st);
    const L = magLoop({ apex: 15, sep: 8, strands: 9, seed: 21, thick: 1.0 }); L.rotation.z = 0.75; st.add(L);
    const fl = glowSprite(40, 'rgba(255,252,240,1)', 'rgba(255,170,80,0.5)'); fl.renderOrder = 9; fl.material.depthTest = false; S.scene.add(fl);
    const fdir = V(-Math.sin(0.75), Math.cos(0.75), 0.15).normalize(); fl.position.copy(fdir.clone().multiplyScalar(RM * 1.02));
    return { scene: S.scene, camera: S.c, bloom: [1.05, 0.65, 0.35], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); st.userData.uni.t.value = t; L.userData.uni.t.value = t; st.rotation.y = 0.2 + lt * 0.02;
        S.c.position.set(lerp(10, 4, k), lerp(-6, -2, k), lerp(92, 80, k)); S.c.lookAt(-3, 5, 0);
        const f = ramp(t, tBright + 0.2, tBright + 0.7) * (1 - 0.55 * ramp(t, tBright + 1.4, tStar + 1.2)); fl.material.opacity = f; fl.scale.setScalar(lerp(6, 30, f));
        L.userData.uni.hot.value = 1 + 2 * f; L.userData.uni.grow.value = lerp(0.3, 1, ramp(t, tWilder, tWilder + 2.0)); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'BRIGHTER THAN ANY FLARE', W / 2, 1110, { size: 84, color: GOLD, alpha: ramp(t, tBright + 0.4, tBright + 0.6), pop: pop(t, tBright + 0.4), glow: GLOW });
        tag(ctx, 'seen on a star like it · the team’s estimate', W / 2, 1225, ramp(t, tStar, tStar + 0.3), { size: 32 });
        credit(ctx, 'Illustration');
      } };
  } });

  // ===== H. Why it matters to you: carbon, oxygen, nitrogen flung into space =====
  shots.push({ t0: tWhy - 0.1, t1: tSci - 0.1, build: async () => {
    const S = starScene(44); await S.add();
    const st = mira(); S.scene.add(st);
    const L = magLoop({ apex: 18, sep: 9, strands: 8, seed: 31, thick: 1.0 }); L.rotation.z = -0.6; st.add(L);
    const cols = [0xffd84d, 0x7fd0ff, 0xff8a6a];
    const streams = cols.map((col, i) => { const s = radialStream({ n: 2600, r0: RM * 1.05, r1: 120, speed: 14, size: 0.9, color: col, seed: 5 + i, opacity: 0 }); S.scene.add(s); return s; });
    const dust = radialStream({ n: 5000, r0: RM * 1.05, r1: 140, speed: 9, size: 0.6, color: 0xff7a3a, seed: 2, opacity: 0.45 }); S.scene.add(dust);
    const T3 = [tC, tO, tN];
    return { scene: S.scene, camera: S.c, bloom: [0.85, 0.5, 0.45], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); st.userData.uni.t.value = t; L.userData.uni.t.value = t; S.c.position.set(lerp(30, 20, k), lerp(12, 6, k), lerp(70, 92, k)); S.c.lookAt(lerp(12, 22, k), 0, 0);
        dust.userData.update(t); streams.forEach((s, i) => { s.userData.update(t + i * 2); s.material.opacity = 0.85 * ramp(t, T3[i] + 0.1, T3[i] + 0.6); }); },
      overlay(ctx, lt, dur, t) {
        elementTile(ctx, 230, 1000, 'C', 'Carbon', 6, ramp(t, tC + 0.1, tC + 0.3), pop(t, tC + 0.1), '#FFD84D');
        elementTile(ctx, 540, 1000, 'O', 'Oxygen', 8, ramp(t, tO, tO + 0.2), pop(t, tO), '#7FD0FF');
        elementTile(ctx, 850, 1000, 'N', 'Nitrogen', 7, ramp(t, tN + 0.2, tN + 0.4), pop(t, tN + 0.2), '#FF8A6A');
        credit(ctx, 'Illustration');
      } };
  } });

  // ===== I. The cloud our Sun and Earth formed from: a swirling gas cloud collapses into the young Sun and its disk =====
  shots.push({ t0: tSci - 0.1, t1: tAtoms - 0.1, build: async () => {
    const S = starScene(40, 0.35); await S.add();
    const N = 9000, r = E.rng(14), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), base = [];
    for (let i = 0; i < N; i++) { const rad = 5 + Math.pow(r(), 0.75) * 42; const a = r() * Math.PI * 2; const h = (r() + r() + r() - 1.5) * 0.09 * Math.pow(rad, 1.25);
      base.push([rad, a, h]); const kind = r(); const w = 0.5 + r() * 0.5;
      const c = kind < 0.55 ? [1.0, 0.6, 0.35] : kind < 0.9 ? [0.95, 0.78, 0.55] : [0.7, 0.6, 0.75]; col.set(c.map((x) => x * w), i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const cloud = new THREE.Points(g, new THREE.PointsMaterial({ size: 5.5, map: glowSprite(64, 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0.2)').material.map, vertexColors: true, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false })); S.scene.add(cloud);
    // the dusty disk
    const du = { a: { value: 0 }, t: { value: 0 } };
    const disk = new THREE.Mesh(new THREE.RingGeometry(3.5, 46, 256, 8), new THREE.ShaderMaterial({ uniforms: du, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float a, t; varying vec2 vP;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5); }
        float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){ float r = length(vP); float th = atan(vP.y, vP.x);
          float rings = 0.78 + 0.22*sin(r*1.9);
          float gap = 1.0 - 0.8*exp(-pow((r-13.0)/1.1,2.0)) - 0.75*exp(-pow((r-21.0)/1.3,2.0)) - 0.7*exp(-pow((r-30.0)/1.5,2.0));
          float cl = 0.8 + 0.35*n2(vec2(th*6.0 + t*0.05, r*0.6));
          float fall = smoothstep(46.0, 34.0, r) * smoothstep(3.5, 6.5, r);
          float I = rings*gap*cl*fall*(0.35 + 0.9*exp(-r/14.0))*a;
          vec3 c = mix(vec3(1.0,0.84,0.6), vec3(0.9,0.45,0.2), smoothstep(5.0, 36.0, r));
          gl_FragColor = vec4(c*I, I); }` }));
    disk.rotation.x = -Math.PI / 2; S.scene.add(disk);
    const sun = sunLike(3.0, 1.6); S.scene.add(sun);
    const pu = { t: { value: 0 } };
    const earth = new THREE.Group(); const pm = new THREE.Mesh(new THREE.SphereGeometry(2.3, 128, 96), new THREE.ShaderMaterial({ uniforms: pu,
      vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float t; varying vec3 vP; varying vec3 vN; varying vec3 vW;
        ${NOISE}
        vec2 wor(vec3 p){ vec3 i=floor(p); float d1=9., d2=9.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 c=i+vec3(x,y,z); vec3 o=vec3(h3(c),h3(c+4.1),h3(c+8.3)); float d=length(c+o-p); if(d<d1){d2=d1;d1=d;} else if(d<d2) d2=d; } return vec2(d1,d2-d1); }
        void main(){ vec3 p = normalize(vP); vec3 N = normalize(vN); vec3 L = normalize(-vW); float dl = max(dot(N,L),0.0);
          vec2 w = wor(p*4.0 + 0.3*vec3(fbm(p*3.0)));
          float crack = 1.0 - smoothstep(0.0, 0.07, w.y);                 // glowing lava seams between crust plates
          float n = fbm(p*7.0);
          vec2 cr = wor(p*9.0); float crater = smoothstep(0.32, 0.18, cr.x)*0.5;
          vec3 crust = mix(vec3(0.16,0.1,0.08), vec3(0.34,0.22,0.16), n) * (1.0 - crater*0.6);
          vec3 lava = mix(vec3(1.0,0.35,0.05), vec3(1.0,0.75,0.3), n) * (1.4 + 0.4*sin(t*2.0 + n*12.0));
          vec3 c = crust*(0.1 + 0.9*dl) + lava*crack*1.2 + vec3(1.0,0.3,0.05)*0.06;
          gl_FragColor = vec4(c, 1.0); }` }));
    earth.add(pm); earth.add(E.atmosphere(2.3 * 1.08, 0xff6a2a, 4.0, 0.7)); S.scene.add(earth);
    S.scene.add(new THREE.AmbientLight(0x303040, 0.35)); const pl = new THREE.PointLight(0xfff0d0, 4, 0, 0); S.scene.add(pl);
    const el = { position: V(), target: null }; earth.traverse((o) => { if (o.isMesh) o.renderOrder = 20; });
    const EO = 19;
    return { scene: S.scene, camera: S.c, bloom: [0.7, 0.5, 0.5], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); const cc = ramp(t, tSci - 0.1, tOurSun + 0.4);
        for (let i = 0; i < N; i++) { const [rad, a, h] = base[i]; const rr = rad * lerp(1.0, 0.7, cc) + 1.5; const aa = a + lt * 0.12 * Math.pow(10 / rr, 0.5); const hh = h * lerp(1.0, 0.35, cc);
          pos[i * 3] = Math.cos(aa) * rr; pos[i * 3 + 1] = hh; pos[i * 3 + 2] = Math.sin(aa) * rr; }
        g.attributes.position.needsUpdate = true; du.a.value = lerp(0.25, 0.55, cc); du.t.value = lt; cloud.material.opacity = lerp(0.14, 0.07, cc);
        sun.userData.uni.t.value = t; sun.scale.setScalar(lerp(0.35, 1, ramp(t, tSci, tOurSun)));
        const ea = -2.35 + lt * 0.12; earth.position.set(Math.cos(ea) * EO, 1.2, Math.sin(ea) * EO); el.position.set(0, 0, 0); el.target = earth; earth.visible = t > tEarth - 0.5; earth.scale.setScalar(Math.max(0.001, ramp(t, tEarth - 0.5, tEarth))); earth.rotation.y = t * 0.3; pu.t.value = t;
        S.c.position.set(lerp(8, 2, k), lerp(34, 27, k), lerp(90, 72, k)); S.c.lookAt(0, -8, 0); },
      overlay(ctx, lt, dur, t) {
        const sp = project(V(0, 0, 0), S.c); tag(ctx, 'our Sun', sp.x, sp.y - 120, ramp(t, tOurSun, tOurSun + 0.3), { size: 32 });
        const ep = project(earth.position, S.c); tag(ctx, 'young Earth', ep.x, ep.y - 80, ramp(t, tEarth, tEarth + 0.3), { size: 30 });
        tag(ctx, '4.6 billion years ago', W / 2, 1225, ramp(t, tCloud, tCloud + 0.3), { size: 36 });
        credit(ctx, 'Illustration');
      } };
  } });

  // ===== J. Atoms inside you: star stuff raining onto a young Earth =====
  shots.push({ t0: tAtoms - 0.1, t1: tFew - 0.1, build: async () => {
    const S = starScene(34, 0.35); await S.add();
    const e = await E.earth({ radius: 10, hi: true }); e.userData.uni.sunDir.value.set(0.8, 0.25, 0.55).normalize(); e.rotation.set(0.35, -1.4, 0.1); S.scene.add(e);
    const sp = radialStream({ n: 4000, r0: 10.4, r1: 46, speed: -7, size: 0.18, color: 0xffd08a, seed: 9, opacity: 0.7 }); S.scene.add(sp);
    return { scene: S.scene, camera: S.c, bloom: [0.7, 0.5, 0.55], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); e.rotation.y = -1.4 + lt * 0.03; sp.userData.update(t); S.c.position.set(lerp(-4, -2, k), lerp(4, 2, k), lerp(56, 47, k)); S.c.lookAt(0, lerp(-3, -2, k), 0); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'STAR STUFF', W / 2, 330, { size: 150, color: GOLD, alpha: ramp(t, tInside + 0.2, tInside + 0.4), pop: pop(t, tInside + 0.2), glow: GLOW });
        credit(ctx, 'Illustration');
      } };
  } });

  // ===== K. Our Sun swells into a red giant in a few billion years =====
  shots.push({ t0: tFew - 0.1, t1: tFollow - 0.1, build: async () => {
    const S = starScene(38, 0.4); await S.add();
    const d = 120; S.c.position.set(0, 0, 0); S.c.lookAt(0, 0, -1);
    const center = scrP(S.c, W / 2, 760, d); const Rmax = px2w(S.c, 470, d);
    const sun = sunLike(1, 1.4); sun.position.copy(center); S.scene.add(sun);
    const rg = mira(1, 1.05); rg.position.copy(center); S.scene.add(rg);
    const earth = await E.planet('tex/earth_day.jpg', { radius: px2w(S.c, 18, d), atmColor: 0x5aa8ff }); earth.position.copy(scrP(S.c, 985, 1290, d * 0.9)); S.scene.add(earth);
    S.scene.add(new THREE.AmbientLight(0x303040, 0.25)); const pl = new THREE.PointLight(0xffd0a0, 4, 0, 0); pl.position.copy(center); S.scene.add(pl);
    return { scene: S.scene, camera: S.c, bloom: [0.85, 0.55, 0.45], exposure: 1.0,
      update(lt, dur, t) { const g = ease(ramp(t, tOwn - 0.2, tLike + 0.6)); const R = lerp(px2w(S.c, 120, d), Rmax, g);
        sun.scale.setScalar(R); rg.scale.setScalar(R * 1.002); const m = clamp((g - 0.15) / 0.5);
        sun.visible = m < 0.5; rg.visible = m >= 0.5; S._k = Math.max(0, 1 - Math.abs(m - 0.5) * 5); S._R = R;
        sun.traverse((o) => { if (o.material) { o.material.transparent = true; o.material.opacity = 1 - m; } }); rg.traverse((o) => { if (o.material) { o.material.transparent = true; o.material.opacity = m; } });
        sun.userData.uni.t.value = t; rg.userData.uni.t.value = t; earth.rotation.y = t * 0.3; pl.color.setRGB(1, lerp(0.95, 0.55, m), lerp(0.8, 0.35, m)); },
      overlay(ctx, lt, dur, t) {
        if (S._k > 0.001) { const cp = project(center, S.c); const rr = 520; const gr = ctx.createRadialGradient(cp.x, cp.y, 0, cp.x, cp.y, rr); gr.addColorStop(0, `rgba(255,236,200,${0.95 * S._k})`); gr.addColorStop(0.45, `rgba(255,190,120,${0.6 * S._k})`); gr.addColorStop(1, 'rgba(255,150,80,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(cp.x - rr, cp.y - rr, rr * 2, rr * 2); ctx.restore(); }
        bigText(ctx, 'A FEW BILLION YEARS', W / 2, 330, { size: 104, color: GOLD, alpha: ramp(t, tBillion, tBillion + 0.2), pop: pop(t, tBillion), glow: GLOW });
        const ep = project(earth.position, S.c); tag(ctx, 'Earth', ep.x - 20, ep.y + 70, ramp(t, tFew, tFew + 0.3), { size: 28 });
        credit(ctx, 'Illustration');
      } };
  } });

  // ===== L. CTA: Mira and its loop, slow orbit =====
  shots.push({ t0: tFollow - 0.1, t1: tFin, build: async () => {
    const S = starScene(38); await S.add();
    const st = mira(); st.rotation.set(0.2, 0, 0.1); S.scene.add(st);
    const L = magLoop({ apex: SAT_ORBIT - RM, sep: 11, strands: 10, seed: 3, thick: 1.3 }); L.rotation.z = 0.35; st.add(L);
    return { scene: S.scene, camera: S.c, bloom: [0.85, 0.55, 0.45], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); st.userData.uni.t.value = t; L.userData.uni.t.value = t; const az = lerp(-0.25, 0.1, k); S.c.position.set(Math.sin(az) * 140, lerp(18, 24, k), Math.cos(az) * 140); S.c.lookAt(-6, 20, 0); },
      overlay(ctx) { credit(ctx, 'Illustration'); } };
  } });

  // boxed labels → swoosh cues
  const boxes = [tOld + 0.4, tAlma, tFlare + 0.4, t2025 + 0.05, tLoop, tSaturn, tStar, tC + 0.1, tO, tN + 0.2, tCloud];
  BOXES.push(...boxes.map((x) => +x.toFixed(3)));
  window.__boxes = BOXES;
  return { duration: tFin, shots, captions: caps, hook: 'A storm as big as\n*Saturn’s orbit*', xfade: 0.3 };
}
