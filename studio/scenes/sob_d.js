// Star of Bethlehem, part d: Molnar's coin -> what experts think -> recap -> 2020 Christmas Star -> outro.
import * as E from '../engine16.js';
import { at, ll } from './common.js';
import * as G from './geminids_kit.js';
import * as WK from './winter_kit.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const ENGINE = './engine16.js';
export const CAPS = 'star_of_bethlehem';
const W = E.W, H = E.H;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const deg = Math.PI / 180;
const YEL = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
const SR = 800; // sky sprite radius

// ---------------------------------------------------------------- small helpers
function cam(fov = 45, near = 0.05, far = 5000) { return new THREE.PerspectiveCamera(fov, W / H, near, far); }
const win = (t, a, b, d = 0.3) => ramp(t, a, a + d) * (1 - ramp(t, b - d, b));
const popK = (t, a) => 0.85 + 0.15 * easeOut((t - a) / 0.25);
function txt(ctx, s, x, y, { size = 40, color = '#fff', a = 1, align = 'center', weight = 800, font = 'Inter', stroke = 0.14 } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = size * stroke; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore();
}
function panel(ctx, x, y, w, h, a = 1, border = 'rgba(140,170,255,0.5)', fill = 'rgba(6,10,28,0.86)') {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, 26); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = border; ctx.stroke(); ctx.restore();
}
const tag = (ctx, s, x, y, a, o = {}) => label(ctx, s, x, y, { size: 36, alpha: a, ...o });
const illus = (ctx, a = 1, s = 'ILLUSTRATION') => label(ctx, s, 40, 1030, { size: 20, align: 'left', alpha: a, bg: 'rgba(0,0,0,0.5)', border: 'rgba(255,255,255,0.35)', pad: 12, weight: 700 });
const credit = (ctx, s, a = 1) => label(ctx, s, W - 40, 1030, { size: 20, align: 'right', alpha: a, bg: 'rgba(0,0,0,0.55)', border: 'rgba(255,255,255,0.35)', pad: 12, weight: 700 });
function gradTex(stops, w = 4, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, h);
  stops.forEach(([p, col]) => g.addColorStop(p, col)); x.fillStyle = g; x.fillRect(0, 0, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let _dot = null;
function dotTex() {
  if (_dot) return _dot; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.07, 'rgba(255,255,255,0.95)'); g.addColorStop(0.2, 'rgba(255,255,255,0.25)'); g.addColorStop(0.5, 'rgba(255,255,255,0.05)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); _dot = new THREE.CanvasTexture(c); return _dot;
}
function dot(size, color = 0xffffff, op = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size); s.renderOrder = 5; return s;
}

// ---------------------------------------------------------------- GLB + materials
const GLC = {};
async function glb(path) {
  if (!GLC[path]) GLC[path] = await E.gltf(path);
  const m = GLC[path].clone(true);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material = o.material.clone(); } });
  return m;
}
const NOISE = `
float sd_h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
float sd_n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(sd_h3(i),sd_h3(i+vec3(1,0,0)),f.x), mix(sd_h3(i+vec3(0,1,0)),sd_h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(sd_h3(i+vec3(0,0,1)),sd_h3(i+vec3(1,0,1)),f.x), mix(sd_h3(i+vec3(0,1,1)),sd_h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
float sd_fb(vec3 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*sd_n3(p); p*=2.03; a*=.5; } return s; }
`;
// procedural stone/plaster/wood surface: world-space colour mottling + bump
function stoneify(m, { scale = 1.5, amt = 0.35, bump = 0.5, stretch = [1, 1, 1] } = {}) {
  const st = `vec3(${stretch.map((v) => v.toFixed(3)).join(',')})`;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 sdP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n sdP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 sdP;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = sdP * ${st} * ${scale.toFixed(3)}; float v = sd_fb(q); float v2 = sd_n3(q * 7.0); diffuseColor.rgb *= (1.0 - ${amt.toFixed(3)}) + ${amt.toFixed(3)} * 2.0 * (0.3 + 0.55 * v + 0.15 * v2); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 q = sdP * ${st} * ${(scale * 3).toFixed(3)}; float hh = sd_fb(q) * 0.7 + sd_n3(q * 4.0) * 0.3;
        vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh);
        vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2);
        normal = normalize(abs(det) * normal - grad * ${(bump / (scale * 3)).toFixed(4)}); }`);
  };
  m.customProgramCacheKey = () => `stone${scale}${amt}${bump}${stretch}`; m.needsUpdate = true; return m;
}
let ENV = null;
function roomEnv() { if (!ENV) { const pm = new THREE.PMREMGenerator(E.renderer); ENV = pm.fromScene(new RoomEnvironment(), 0.04).texture; } return ENV; }
function groundProbe(mesh) {
  const ray = new THREE.Raycaster(); mesh.updateMatrixWorld(true);
  return (x, z) => { ray.set(V(x, 600, z), V(0, -1, 0)); const h = ray.intersectObject(mesh, false)[0]; return h ? h.point.y : 0; };
}

// ---------------------------------------------------------------- the sky: frames, stars, constellations
function celFrame(R, ra0, dec0, roll = 0) {
  R = R.clone().normalize(); const up = V(0, 1, 0);
  const e = up.clone().cross(R).normalize(), n = R.clone().cross(e).normalize();
  const c = Math.cos(roll), s = Math.sin(roll); const e2 = e.clone().multiplyScalar(c).addScaledVector(n, s), n2 = n.clone().multiplyScalar(c).addScaledVector(e, -s);
  const dir = (ra, dec) => { let dra = ((ra - ra0 + 540) % 360) - 180; const x = -dra * Math.cos(dec * deg) * deg, y = (dec - dec0) * deg; const th = Math.hypot(x, y); if (th < 1e-6) return R.clone();
    const t = e2.clone().multiplyScalar(-x / th).addScaledVector(n2, y / th); return R.clone().multiplyScalar(Math.cos(th)).addScaledVector(t, Math.sin(th)).normalize(); };
  return { R, dir };
}
const altAz = (alt, az = 0) => V(Math.sin(az * deg) * Math.cos(alt * deg), Math.sin(alt * deg), -Math.cos(az * deg) * Math.cos(alt * deg));
const ARIES = { Hamal: [31.79, 23.46, 2.0], Sheratan: [28.66, 20.81, 2.64], Mesarthim: [28.38, 19.29, 3.88], a41: [42.50, 27.26, 3.63] };
const ARIES_L = [['a41', 'Hamal'], ['Hamal', 'Sheratan'], ['Sheratan', 'Mesarthim']];
const PISCES = { eta: [22.87, 15.35, 3.62], gam: [349.29, 3.28, 3.69], ome: [359.83, 6.86, 4.03], iot: [354.99, 5.63, 4.13], the: [351.99, 6.38, 4.27], lam: [355.51, 1.78, 4.5], kap: [351.73, 1.26, 4.9],
  alp: [30.51, 2.76, 3.82], omi: [26.35, 9.16, 4.26], eps: [15.74, 7.89, 4.27], del: [12.17, 7.59, 4.43], nu: [25.36, 5.49, 4.44], mu: [22.55, 6.14, 4.84], tau: [17.92, 30.09, 4.5], phi: [18.44, 24.58, 4.65], ups: [19.87, 27.26, 4.74] };
const PISCES_L = [['gam', 'the'], ['the', 'iot'], ['iot', 'lam'], ['lam', 'kap'], ['kap', 'gam'], ['iot', 'ome'], ['ome', 'del'], ['del', 'eps'], ['eps', 'mu'], ['mu', 'nu'], ['nu', 'alp'], ['alp', 'omi'], ['omi', 'eta'], ['eta', 'phi'], ['phi', 'ups'], ['ups', 'tau'], ['tau', 'phi']];
const EPS = 23.44;
const eclRD = (lam, beta = 0) => { const l = lam * deg, b = beta * deg, e = EPS * deg; const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) / deg; const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) / deg; return [(ra + 360) % 360, dec]; };
function constellation(C, stars, lines, { k = 1, tint = 0xffffff } = {}) {
  const g = new THREE.Group(); const pos = {};
  for (const [n, [ra, dec, mag]] of Object.entries(stars)) { const d = C.dir(ra, dec); pos[n] = d; const kk = Math.pow(2.512, (2.0 - mag) / 2.2); const s = dot(16 * kk * k, tint, clamp(0.5 + 0.35 * kk)); s.position.copy(d).multiplyScalar(SR); g.add(s); }
  g.userData = { pos, lines }; return g;
}
// 2D stick figure lines (crisp), drawn in the overlay
function drawFigure(ctx, camera, skyCenter, fig, a, { color = 'rgba(150,190,255,0.75)', width = 2.5, name = null, nameAt = null, nameColor = '#cfe0ff', size = 30 } = {}) {
  if (a <= 0.01) return; const P = (d) => project(d.clone().multiplyScalar(SR).add(skyCenter), camera);
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  for (const [p, q] of fig.userData.lines) { const A = P(fig.userData.pos[p]), B = P(fig.userData.pos[q]); const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, g = Math.min(14, L * 0.2);
    ctx.beginPath(); ctx.moveTo(A.x + dx / L * g, A.y + dy / L * g); ctx.lineTo(B.x - dx / L * g, B.y - dy / L * g); ctx.stroke(); }
  ctx.restore();
  if (name && nameAt) { const p = P(nameAt); txt(ctx, name, p.x, p.y, { size, color: nameColor, a, weight: 800 }); }
}
function skyLabelPos(camera, skyCenter, d) { return project(d.clone().multiplyScalar(SR).add(skyCenter), camera); }

// ---------------------------------------------------------------- environments
// Judean hill town (Blender) in three lighting moods
async function townScene(mode = 'night', { stars = 1, mw = 1.0, sunDir = null } = {}) {
  const scene = new THREE.Scene(); const T = await glb('assets/sob_d_town.glb'); scene.add(T);
  let ground = null;
  T.traverse((o) => { if (!o.isMesh) return; const m = o.material, n = m.name;
    if (o.name === 'ground') { ground = o; o.castShadow = false; m.color.setRGB(0.22, 0.17, 0.12); stoneify(m, { scale: 0.25, amt: 0.4, bump: 0.6 }); }
    else if (/limestone|plaster|terrace/.test(n)) stoneify(m, { scale: 1.2, amt: 0.35, bump: 0.8 });
    else if (/palm_trunk|olive_bark|wood/.test(n)) stoneify(m, { scale: 6, amt: 0.4, bump: 0.6, stretch: [1, 0.15, 1] });
    if (/palm_frond|olive_leaf/.test(n)) { m.side = THREE.DoubleSide; stoneify(m, { scale: 4, amt: 0.45, bump: 0.5 }); }
    if (n === 'window_lamp') m.emissiveIntensity = mode === 'night' ? 3.0 : mode === 'dawn' ? 0.9 : 0.0;
    if (n === 'oil_flame') { m.emissiveIntensity = mode === 'day' ? 0 : 0.6; if (mode === 'day') o.visible = false; }
  });
  const gY = groundProbe(ground);
  const ray2 = new THREE.Raycaster(); T.updateMatrixWorld(true);
  const topY = (x, z) => { ray2.set(V(x, 600, z), V(0, -1, 0)); const h = ray2.intersectObject(T, true).find((h) => h.object.visible); return h ? h.point.y : 0; };
  let sky;
  if (mode === 'night') {
    sky = G.nightSky({ mw, stars, glow: 0.6, glowDir: V(0.2, 0, -1), glowCol: [0.12, 0.08, 0.05], gN: V(0.85, 0.35, 0.4).normalize() }); scene.add(sky);
    scene.add(new THREE.HemisphereLight(0x5a6ca8, 0x1a140e, 0.9));
    const sk = new THREE.DirectionalLight(0x8098d0, 0.55); sk.position.set(-200, 300, 100); scene.add(sk);
    scene.fog = new THREE.FogExp2(0x0b0f1a, 0.0032);
  } else if (mode === 'dawn') {
    const sd = sunDir || V(0, -0.07, -1).normalize();
    sky = WK.duskSky({ sunDir: sd, zen: [0.015, 0.03, 0.09], hor: [0.75, 0.38, 0.17], away: [0.07, 0.07, 0.13], glow: 0.55, clouds: 0.35, cloudCol: [0.9, 0.45, 0.25], stars: 0.6 }); scene.add(sky);
    scene.add(new THREE.HemisphereLight(0x6a7cb0, 0x2a1a10, 0.6));
    const sl = new THREE.DirectionalLight(0xffa070, 0.6); sl.position.copy(sd).setY(0.15).multiplyScalar(300); scene.add(sl);
    scene.fog = new THREE.FogExp2(0x4a3a48, 0.0035);
  } else {
    const sd = sunDir || altAz(66, 0);
    sky = WK.duskSky({ sunDir: sd, zen: [0.16, 0.36, 0.78], hor: [0.78, 0.84, 0.9], away: [0.6, 0.72, 0.88], glow: 2.0, clouds: 0.0, stars: 0 });
    sky.material.fragmentShader = sky.material.fragmentShader.replace('gl_FragColor = vec4(col, 1.0);', 'col = mix(col, vec3(0.62,0.74,0.9), exp(-alt*4.0)*0.35) + vec3(1.0,0.97,0.9)*pow(ca, 60.0)*0.5; gl_FragColor = vec4(col, 1.0);');
    scene.add(sky);
    const sun = new THREE.DirectionalLight(0xfff2dc, 3.2); sun.position.copy(sd).multiplyScalar(300); sun.target.position.set(0, 10, -70); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 900 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.3; scene.add(sun, sun.target);
    scene.add(new THREE.HemisphereLight(0xa8c4ee, 0x6a5a44, 1.1));
    scene.fog = new THREE.FogExp2(0xbfcfe2, 0.0022);
  }
  const skyG = new THREE.Group(); scene.add(skyG);
  return { scene, gY, topY, sky, skyG, follow(c) { sky.position.copy(c.position); skyG.position.copy(c.position); } };
}
// open desert hills under the Milky Way (no town)
async function hillScene({ mw = 1.2, stars = 1.1, twilight = 0, twiDir = V(-1, 0, 0), seed = 6 } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
  const sky = G.nightSky({ mw, stars, twilight, twiDir, glow: 0.8, glowCol: [0.1, 0.07, 0.05], gN: V(0.9, 0.3, 0.3).normalize() }); scene.add(sky);
  const hf = G.hills(seed); const ground = await G.nightGround(scene, hf); ground.material.color.setHex(0x221c14);
  scene.add(new THREE.HemisphereLight(0x3a4a70, 0x0a0a0a, 0.45)); scene.fog = new THREE.FogExp2(0x0b0f18, 0.004);
  const skyG = new THREE.Group(); scene.add(skyG);
  return { scene, hf, sky, skyG, follow(c) { sky.position.copy(c.position); skyG.position.copy(c.position); } };
}

// ---------------------------------------------------------------- props
async function heroCoin() {
  const g = await glb('assets/sob_d_coin.glb');
  const col = await E.tex('tex/sob_d_coin_color.png'); const nrm = await E.tex('tex/sob_d_coin_normal.png', { srgb: false }); const orm = await E.tex('tex/sob_d_coin_orm.png', { srgb: false });
  let coin = null, velvet = null;
  g.traverse((o) => { if (!o.isMesh) return;
    if (o.material.name === 'coin_bronze') { coin = o; const p = o.geometry.attributes.position; const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + 1) / 2; uv[i * 2 + 1] = (1 - p.getZ(i)) / 2; }
      o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      o.material = new THREE.MeshPhysicalMaterial({ map: col, normalMap: nrm, normalScale: new THREE.Vector2(0.8, 0.8), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, clearcoat: 0.15, clearcoatRoughness: 0.5, envMapIntensity: 1.0 }); }
    else if (o.material.name === 'coin_back') { stoneify(o.material, { scale: 30, amt: 0.4, bump: 0.3 }); }
    else if (/velvet/.test(o.material.name)) { velvet = o; o.castShadow = false;
      o.material = stoneify(new THREE.MeshPhysicalMaterial({ color: 0x4a0812, roughness: 0.95, sheen: 1.0, sheenColor: new THREE.Color(0xff6070), sheenRoughness: 0.4 }), { scale: 25, amt: 0.15, bump: 0.5 }); }
  });
  return { g, coin, velvet };
}

// ======================================================================== shots
export async function partShots(caps) {
  const T = (p, after = 640) => at(caps, p, after);
  const A = {
    coin: T('starts with a coin'), y1990: T('in nineteen ninety'), rutgers: T('an astronomer at rutgers'), show: T('at a coin show'), minted: T('it was minted'), turkey: T("what's now turkey"), first: T('first century ad'),
    ram: T('on it there is a ram'), star: T('a star', 667), aries: T('the ram is aries'), judea: T('aries was the sign'), pisces: T('not pisces'), looking: T('so he went looking'), april: T('april 17th'),
    jup: T('that morning jupiter'), kings: T('linked with kings'), rising: T('was rising in the east'), months: T('for the first time in months'), big: T('in ancient astrology', 695),
    argued: T('and molnar argued'), tech: T('technical term'), morning: T("a planet's first appearance"), sun3: T('the sun', 712), moon3: T('the moon', 713), saturn3: T('and saturn were also'),
    occ: T('the moon passed right'), called: T("that's called an occultation"), midday: T('it happened around midday'), bright: T('the sky was bright'), setting: T('jupiter was setting'), nobody: T('nobody could have seen'), how: T('how could invisible'),
    because: T('because the argument goes'), astrologers: T('there were astrologers'), tothem: T('to them', 740), royal: T('this was a royal horoscope'), paper: T('readable on paper'), invis: T('invisible to everyone else'),
    herod: T('which fits that line'), king: T("the king didn't notice"), nothing: T('nothing obvious'), where: T('so where does that leave'), book: T('molnar published'), serious: T('serious attention'),
    ging: T('harvard astronomer'), orig: T('most original'), y2014: T('in 2014'), gron: T('university of groningen'), four: T('four hundred years'), schaefer: T('bradley schaefer'), strongest: T('the strongest explanation'),
    est: T('he estimated'), k12: T('12,000'), deal: T('not a done deal'), doubt: T('many astronomers still doubt'), others: T('others point out'), astro: T('and astronomy can only'), notwhat: T('not what anyone'),
    beautiful: T("here's what i find"), five: T('in about five years'), triple: T('triple meetup'), broom: T('a broom star'), royalp: T('a royal planet'), behind: T('behind the moon'), two: T('2 planets meeting'), amazing: T('amazing sky'),
    taste: T("and you've actually had"), dec21: T('21st'), jsc: T('jupiter and saturn came'), tenth: T('tenth of a degree'), closest: T("the closest they'd look"), y1226: T('1226'), xstar: T('a lot of people called it', 850), xs2: T('the christmas star', 850), walked: T('some of you probably'),
    question: T("so here's my question"), c1: T('the jupiter-saturn triple'), c2: T('the chinese broom star', 860), c3: T('the jupiter-venus merger'), c4: T("or molnar's invisible"), choose: T('which would you choose'), els: T('something else entirely'),
    comments: T('let me know in the comments'), enjoyed: T('if you enjoyed this', 870), subscribe: T('hit subscribe'), bell: T('turn on notifications'), audible: T('and if you want to try', 880), m99: T('months for 99'), bonus: T('plus a $20'), renew: T('at $8.99'), ends: T('ending december 28th'), link: T("the link's in the description"), thanks: T('thanks for hanging out'),
  };
  const START = A.coin - 0.1, END = caps[caps.length - 1].t1 + 0.4;
  const shots = []; const add = (t0, build) => shots.push({ t0, build });

  // ---------- 1. The coin show (1990)
  add(START, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x141210); scene.environment = roomEnv(); scene.environmentIntensity = 0.5;
    const S = await glb('assets/sob_d_coinshow.glb'); scene.add(S);
    S.traverse((o) => { if (!o.isMesh) return; const n = o.material.name;
      if (/felt/.test(n)) o.material.color.setRGB(0.012, 0.05, 0.03);
      if (/felt|tablecloth|tray_velvet/.test(n)) stoneify(o.material, { scale: 60, amt: 0.15, bump: 0.3 });
      if (/tray_wood/.test(n)) stoneify(o.material, { scale: 18, amt: 0.35, bump: 0.4, stretch: [1, 1, 0.1] });
      if (/hall_floor/.test(n)) stoneify(o.material, { scale: 2, amt: 0.3, bump: 0.3 });
      if (/^coin_/.test(n)) o.material.envMapIntensity = 1.6;
      if (n === 'magnifier_glass') { o.material.transparent = true; o.material.opacity = 0.25; }
    });
    { const list = await (await fetch('assets/sob_d_coinshow_coins.json')).json();
      const nrm = await E.tex('tex/sob_d_coin_normal.png', { srgb: false }), orm = await E.tex('tex/sob_d_coin_orm.png', { srgb: false }), col = await E.tex('tex/sob_d_coin_color.png');
      const geo = new THREE.CylinderGeometry(1, 1, 0.09, 48);
      const mk = (o) => new THREE.MeshPhysicalMaterial({ normalMap: nrm, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.38, metalness: 1, envMapIntensity: 1.5, ...o });
      const mats = [mk({ color: 0xd6d6da }), mk({ map: col, roughnessMap: orm, metalnessMap: orm, roughness: 1 }), mk({ map: col, color: 0xb0a090, roughnessMap: orm, metalnessMap: orm, roughness: 1 }), mk({ color: 0x5f7a66, metalness: 0.3, roughness: 0.8 }), mk({ color: 0xf2c46a }), mk({ color: 0x8a8a90, roughness: 0.55 })];
      const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
      mats.forEach((m, k) => { const L = list.filter((c) => c[4] === k); const im = new THREE.InstancedMesh(geo, m, L.length); im.castShadow = im.receiveShadow = true;
        L.forEach(([x, y, z, r, , sp], i) => { Q.setFromAxisAngle(V(0, 1, 0), sp); M4.compose(V(x, y + 0.045 * r, z), Q, V(r, r, r)); im.setMatrixAt(i, M4); }); scene.add(im); }); }
    const H0 = await heroCoin(); H0.velvet.visible = false; H0.g.scale.setScalar(0.034); H0.g.position.set(0, 0.795, 0.25); H0.g.rotation.y = 0.3; scene.add(H0.g);
    scene.add(new THREE.HemisphereLight(0xfff4e0, 0x2a2420, 0.5));
    const top = new THREE.DirectionalLight(0xfff1dd, 1.2); top.position.set(-2, 6, 3); top.castShadow = true; top.shadow.mapSize.set(2048, 2048); Object.assign(top.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 }); top.shadow.bias = -0.0003; top.shadow.normalBias = 0.01; scene.add(top);
    const lamp = new THREE.SpotLight(0xffd7a0, 3, 4, 0.7, 0.6, 1.5); lamp.position.set(0.9, 1.12, -0.24); lamp.target.position.set(0.1, 0.78, 0.15); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.normalBias = 0.01; scene.add(lamp, lamp.target);
    scene.fog = new THREE.Fog(0x141210, 6, 16);
    const c = cam(38, 0.01, 100);
    return { scene, camera: c, bloom: [0.35, 0.5, 0.85], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-0.9, -0.12, k), lerp(1.75, 1.08, k), lerp(2.0, 0.75, k)); c.lookAt(lerp(-0.1, 0, k), 0.79, lerp(0.0, 0.25, k)); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, '1990 · a coin show', W / 2, 150, win(t, A.y1990 - 0.2, A.show + 0.2), { size: 38 });
        label(ctx, 'Michael Molnar', W / 2, 260, { size: 44, alpha: win(t, A.rutgers + 0.3, A.minted - 0.1), sub: 'astronomer · Rutgers University', pop: popK(t, A.rutgers + 0.3) });
        illus(ctx, 1);
      } };
  });

  // ---------- 2. Antioch on the globe
  add(A.minted - 0.1, async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(await E.starfield(1500, 0.5));
    const ea = await E.earth({ radius: 1, hi: true }); ea.userData.uni.sunDir.value.copy(ll(25, 60, 1)).normalize(); scene.add(ea);
    const c = cam(32);
    const pA = ll(36.2, 36.16, 1.003), pJ = ll(31.7, 35.2, 1.003);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.8],
      update(lt, dur) { const k = ease(lt / dur); const p = ll(lerp(28, 33, k), lerp(28, 35, k), lerp(3.2, 1.75, k)); c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(ll(34, 35.5, 0.85)); },
      overlay(ctx, lt, dur, t) {
        const a = project(pA, c), j = project(pJ, c); const fa = ramp(t, A.minted + 0.3, A.minted + 0.7);
        E.dot(ctx, a, { r: 9, color: YEL, alpha: fa }); E.dot(ctx, j, { r: 7, color: '#9fd0ff', alpha: ramp(t, A.minted + 1.2, A.minted + 1.6) });
        label(ctx, 'Antioch', a.x + 30, a.y - 46, { size: 34, align: 'left', alpha: fa, sub: 'today Antakya, Turkey', border: 'rgba(255,215,80,0.8)' });
        tag(ctx, 'Judea', j.x - 30, j.y + 40, ramp(t, A.minted + 1.2, A.minted + 1.6), { size: 28, align: 'right' });
        tag(ctx, 'Minted in the early 1st century AD', W / 2, 150, ramp(t, A.first - 0.4, A.first), { size: 36 });
      } };
  });

  // ---------- 3. The coin: a ram looking back at a star (macro)
  const coinShot = (camFn, overlayFn, lightAng = 2.4) => async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050203); scene.environment = roomEnv(); scene.environmentIntensity = 0.35;
    const H0 = await heroCoin(); H0.g.rotation.y = -0.35; scene.add(H0.g);
    const key = new THREE.SpotLight(0xffe2b8, 60, 20, 0.45, 0.5, 1.5); key.position.set(Math.cos(lightAng) * 4, 1.6, Math.sin(lightAng) * 4); key.target.position.set(0, 0, 0); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.01; key.shadow.radius = 4; scene.add(key, key.target);
    const rim = new THREE.DirectionalLight(0x9fb8ff, 0.6); rim.position.set(2, 1.5, -4); scene.add(rim);
    scene.add(new THREE.HemisphereLight(0x302830, 0x050203, 0.3));
    const c = cam(30, 0.01, 100);
    return { scene, camera: c, bloom: [0.3, 0.5, 0.88], exposure: 1.05, update(lt, dur, t) { camFn(c, lt, dur, t); key.position.set(Math.cos(lightAng + lt * 0.04) * 4, 1.6, Math.sin(lightAng + lt * 0.04) * 4); }, overlay: overlayFn };
  };
  add(A.ram - 0.1, coinShot((c, lt, dur) => { const k = ease(lt / dur); c.position.set(lerp(0.2, 0.05, k), lerp(3.4, 2.7, k), lerp(1.6, 0.9, k)); c.lookAt(0, 0, lerp(0.05, -0.02, k)); }, (ctx, lt, dur, t) => {
    tag(ctx, 'A ram looking back at a star', W / 2, 150, ramp(t, A.ram + 1.0, A.ram + 1.4), { size: 38 });
    tag(ctx, 'Bronze coin of Antioch', W / 2, 150, 0, {}); illus(ctx, 1, 'ILLUSTRATION · based on Antioch coins');
  }));

  // ---------- 4. Aries over the town at night (not Pisces)
  add(A.aries - 0.1, async () => {
    const S = await townScene('night'); const c = cam(55, 0.1, 4000);
    const C = celFrame(altAz(23, 32), 20, 14, 0.2); const ar = constellation(C, ARIES, ARIES_L, { k: 1.1 }); const pi = constellation(C, PISCES, PISCES_L, { k: 0.9 }); S.skyG.add(ar, pi);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.55], exposure: 1.25,
      update(lt, dur) { const k = ease(lt / dur); const x = lerp(-46, -38, k), z = 2; c.position.set(x, S.gY(x, z) + 4, z); c.lookAt(lerp(-4, 0, k), lerp(40, 44, k), -60); S.follow(c); },
      overlay(ctx, lt, dur, t) {
        const sc = c.position; const fa = ramp(t, A.aries + 0.2, A.aries + 0.8), fp = ramp(t, A.pisces - 0.2, A.pisces + 0.3);
        drawFigure(ctx, c, sc, ar, fa, { color: 'rgba(255,216,77,0.85)', width: 3 });
        drawFigure(ctx, c, sc, pi, fp * 0.8, { color: 'rgba(160,190,255,0.6)', width: 2 });
        const pa = skyLabelPos(c, sc, ar.userData.pos.Hamal), pp = skyLabelPos(c, sc, C.dir(5, 12));
        tag(ctx, 'ARIES · the Ram', pa.x + 40, pa.y + 70, fa, { size: 34, border: 'rgba(255,215,80,0.8)' });
        label(ctx, 'In ancient astrology: the sign tied to Judea', W / 2, 140, { size: 34, alpha: win(t, A.judea + 0.3, dur + A.aries + 5) });
        tag(ctx, 'Pisces', pp.x, pp.y + 60, fp, { size: 30, color: '#ff9a9a', sub: 'used by many earlier theories', subColor: '#cfd8ff' });
      } };
  });

  // ---------- 5/6/7. Dawn over the town: April 17, 6 BC, Jupiter rising just ahead of the Sun
  const SUND = V(0.05, -0.06, -1).normalize(); const JUPD = altAz(9, -3);
  const dawnShot = (camFn, overlayFn, { jupK = 1 } = {}) => async () => {
    const S = await townScene('dawn', { sunDir: SUND }); const c = cam(50, 0.1, 5000);
    const jup = dot(30, 0xfff4e0); jup.position.copy(JUPD).multiplyScalar(SR); S.skyG.add(jup);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.5, 0.6], exposure: 1.15, jup,
      update(lt, dur, t) { camFn(c, lt, dur, t, S); S.follow(c); jup.material.opacity = jupK; }, overlay: (ctx, lt, dur, t) => overlayFn(ctx, lt, dur, t, c) };
  };
  add(A.looking - 0.1, dawnShot((c, lt, dur, t, S) => { const k = ease(lt / dur); const x = 6, z = lerp(-88, -92, k), h = S.topY(6, -90) + 3; c.position.set(x, h, z); c.lookAt(0, h + lerp(120, 14, k), -300); }, (ctx, lt, dur, t) => {
    bigText(ctx, 'APRIL 17, 6 BC', W / 2, 330, { size: 130, color: YEL, alpha: ramp(t, A.april - 0.1, A.april + 0.2), pop: popK(t, A.april), glow: GLOW });
    tag(ctx, 'Something special in Aries', W / 2, 150, win(t, A.looking + 0.6, A.april), { size: 36 }); illus(ctx, 1);
  }));
  add(A.jup - 0.1, dawnShot((c, lt, dur, t, S) => { const k = ease(lt / dur); const x = lerp(4, 8, k), h = Math.max(S.topY(4, -91), S.topY(6, -91), S.topY(8, -91)) + 3; c.position.set(x, h, -91); c.lookAt(14, h + 22, -300); }, (ctx, lt, dur, t, c) => {
    const p = project(JUPD.clone().multiplyScalar(SR).add(c.position), c);
    tag(ctx, 'Jupiter', p.x, p.y - 70, ramp(t, A.jup + 0.3, A.jup + 0.6), { size: 34, sub: 'the planet linked with kings', border: 'rgba(255,215,80,0.8)' });
    label(ctx, 'Rising in the east, just ahead of the Sun', W / 2, 140, { size: 34, alpha: ramp(t, A.rising, A.rising + 0.3) });
    const sp = project(SUND.clone().multiplyScalar(SR).add(c.position), c);
    txt(ctx, '☀ Sun (below the horizon)', sp.x, Math.min(sp.y, 740) , { size: 26, color: '#ffd9a8', a: ramp(t, A.rising + 1, A.rising + 1.4), weight: 700 });
    tag(ctx, 'first time in months', p.x, p.y + 70, ramp(t, A.months, A.months + 0.3), { size: 28, color: YEL });
    illus(ctx, 1);
  }));
  add(A.argued - 0.1, dawnShot((c, lt, dur, t, S) => { const k = ease(lt / dur); const h = S.topY(20, -70) + 6; c.position.set(lerp(24, 18, k), h, -70); c.lookAt(lerp(5, 0, k), h + 10, -300); }, (ctx, lt, dur, t) => {
    const a = ramp(t, A.argued + 0.5, A.argued + 1.0); panel(ctx, 460, 150, 1000, 390, a, 'rgba(255,215,80,0.6)', 'rgba(20,14,8,0.82)');
    txt(ctx, 'Matthew 2:2 · “we saw his star…”', W / 2, 205, { size: 30, a, weight: 700, color: '#e8dcc4' });
    txt(ctx, 'ἐν τῇ ἀνατολῇ', W / 2, 290, { size: 72, a, weight: 700, font: 'DejaVu Serif', color: '#ffe7b0' });
    txt(ctx, 'usually translated “in the east”', W / 2, 370, { size: 32, a, weight: 600, color: '#e8dcc4' });
    const b = ramp(t, A.morning - 0.2, A.morning + 0.2); txt(ctx, 'Molnar: a planet’s first appearance as a morning star', W / 2, 470, { size: 34, a: b, color: YEL });
    illus(ctx, 1);
  }, { jupK: 1 }));

  // ---------- 8 / 18. Sky chart of Aries with the Sun, Moon, Jupiter, Saturn (daylight removed)
  const chartShot = (opts) => async () => {
    const scene = new THREE.Scene();
    const sky = G.nightSky({ mw: 0.4, stars: 0.9, glow: 0 }); scene.add(sky);
    const skyG = new THREE.Group(); scene.add(skyG);
    const C = celFrame(V(0, 0.9, -1).normalize(), 34, 18, 0);
    const ar = constellation(C, ARIES, ARIES_L, { k: 1.3 }); skyG.add(ar);
    const pl = { Saturn: [26, 0xffe0a0, 16], Jupiter: [37, 0xfff4e6, 30], Moon: [37.6, 0xffffff, 0], Sun: [46, 0xffd080, 0] };
    const P = {}; for (const [n, [lam, col, s]] of Object.entries(pl)) P[n] = C.dir(...eclRD(lam));
    const sat = dot(16, 0xffe0a0); const jup = dot(32, 0xfff4e6); skyG.add(sat, jup);
    const sun = E.sunSprite(120, 0xffe6b0); skyG.add(sun);
    const moon = await E.planet('tex/moon.jpg', { radius: 4.2 }); skyG.add(moon);
    const ml = new THREE.DirectionalLight(0xffffff, 3); scene.add(ml, ml.target);
    scene.add(new THREE.AmbientLight(0x223355, 0.12));
    const c = cam(40, 0.1, 3000); c.position.set(0, 0, 0);
    const off = { Saturn: V(-60, -40, 0), Jupiter: V(40, 60, 0), Moon: V(90, -30, 0), Sun: V(80, 40, 0) };
    return { scene, camera: c, bloom: [0.7, 0.5, 0.4], exposure: 1.1,
      update(lt, dur, t) { const k = ease(lt / dur); c.lookAt(C.dir(lerp(opts.ra0, opts.ra1, k), lerp(17, 18, k))); c.fov = lerp(opts.fov0, opts.fov1, k); c.updateProjectionMatrix(); sky.position.copy(c.position);
        const g = opts.gather ? ease(clamp((t - opts.gather) / 5)) : 1;
        const pos = (n) => P[n].clone().multiplyScalar(SR).addScaledVector(off[n], 1 - g);
        sat.position.copy(pos('Saturn')); jup.position.copy(pos('Jupiter')); sun.position.copy(pos('Sun')); moon.position.copy(pos('Moon')).add(V(0, 0, 0));
        const toSun = sun.position.clone().sub(moon.position).normalize(); ml.position.copy(moon.position).addScaledVector(toSun, 50); ml.target.position.copy(moon.position); moon.lookAt(c.position); },
      overlay(ctx, lt, dur, t) {
        drawFigure(ctx, c, c.position, ar, 1, { color: 'rgba(255,216,77,0.7)', width: 3 });
        // ecliptic
        ctx.save(); ctx.setLineDash([10, 10]); ctx.strokeStyle = 'rgba(160,200,255,0.45)'; ctx.lineWidth = 2; ctx.beginPath();
        for (let l = 0; l <= 70; l += 1) { const p = project(C.dir(...eclRD(l)).multiplyScalar(SR), c); l ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); ctx.restore();
        const pa = skyLabelPos(c, c.position, ar.userData.pos.a41); txt(ctx, 'ARIES', pa.x - 70, pa.y + 10, { size: 36, color: YEL });
        const L = (o, s, a, dy = -46) => { const p = project(o.position, c); tag(ctx, s, p.x, p.y + dy, a, { size: 28, pad: 14 }); };
        opts.labels(ctx, t, L, { sat, jup, sun, moon });
        illus(ctx, 1, 'SKY CHART · daylight removed · Moon enlarged');
        opts.extra?.(ctx, t);
      } };
  };
  add(A.sun3 - 0.1, chartShot({ ra0: 30, ra1: 34, fov0: 46, fov1: 40, labels: (ctx, t, L, o) => {
    L(o.sun, 'Sun', ramp(t, A.sun3, A.sun3 + 0.3), -90); L(o.moon, 'Moon', ramp(t, A.moon3, A.moon3 + 0.3), 70); L(o.sat, 'Saturn', ramp(t, A.saturn3, A.saturn3 + 0.3)); L(o.jup, 'Jupiter', 1, -60);
    label(ctx, 'All in Aries on April 17, 6 BC', W / 2, 140, { size: 34, alpha: ramp(t, A.saturn3 + 0.6, A.saturn3 + 1.0) }); } }));

  // ---------- 9. The occultation (illustration, daytime blue sky)
  add(A.occ - 0.1, async () => {
    const scene = new THREE.Scene(); scene.background = gradTex([[0, '#3f74b8'], [1, '#86acd8']]);
    const moon = await E.planet('tex/moon.jpg', { radius: 1, bump: 'tex/moon.jpg', bumpScale: 0.015 }); const mm = moon.userData.mesh.material; mm.emissive = new THREE.Color(0x3f6fae); mm.emissiveIntensity = 0.38; mm.transparent = false; scene.add(moon);
    const jup = await E.planet('tex/jupiter.jpg', { radius: 0.085 }); jup.userData.mesh.material.emissive = new THREE.Color(0x9a8a70); jup.userData.mesh.material.emissiveMap = jup.userData.mesh.material.map; jup.userData.mesh.material.emissiveIntensity = 1.3; jup.position.set(-1.3, 0.22, -2); scene.add(jup);
    const glow = dot(0.9, 0xffffff, 0.9); jup.add(glow);
    const sun = new THREE.DirectionalLight(0xffffff, 3.6); sun.position.set(-10, 1.5, -13); scene.add(sun); const jl = new THREE.PointLight(0xffffff, 2, 3); jl.position.set(-1.3, 0.22, -1.6); scene.add(jl);
    const c = cam(26, 0.1, 100); c.position.set(0, 0, 7.5); c.lookAt(-0.6, 0.1, 0);
    return { scene, camera: c, bloom: [0.3, 0.5, 0.9], exposure: 1.0,
      update(lt, dur) { moon.position.x = lerp(0.35, -0.75, lt / dur); moon.rotation.y = 0.3; },
      overlay(ctx, lt, dur, t) { bigText(ctx, 'OCCULTATION', W / 2, 160, { size: 96, color: '#fff', alpha: ramp(t, A.called + 0.3, A.called + 0.5), pop: popK(t, A.called + 0.3), glow: 'rgba(255,255,255,0.4)' });
        const jp = project(jup.position, c); tag(ctx, 'Jupiter', jp.x - 40, jp.y - 64, win(t, A.occ + 0.4, A.called + 0.2), { size: 30 });
        tag(ctx, 'the Moon slides in front of Jupiter', W / 2, 700, win(t, A.occ + 0.8, A.midday), { size: 32 });
        illus(ctx, 1, 'ILLUSTRATION · not to scale'); } };
  });

  // ---------- 10. Real photo: a daytime occultation
  const photoShot = (path, { fx, fy, z0 = 1.0, z1 = 1.12, cx0 = null, cy0 = null }, overlayFn) => async () => {
    const im = await E.img(path); const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = cam();
    return { scene, camera: c, bloom: [0, 0, 1], overlay(ctx, lt, dur, t) {
      const k = ease(lt / dur); const cover = Math.max(W / im.width, H / im.height); const s = cover * lerp(z0, z1, k);
      const cx = lerp(cx0 ?? im.width / 2, fx, k * 0.6), cy = lerp(cy0 ?? im.height / 2, fy, k * 0.6);
      let x0 = W / 2 - cx * s, y0 = H / 2 - cy * s; x0 = clamp(x0, W - im.width * s, 0); y0 = clamp(y0, H - im.height * s, 0);
      ctx.drawImage(im, x0, y0, im.width * s, im.height * s); overlayFn(ctx, lt, dur, t, (px, py) => ({ x: x0 + px * s, y: y0 + py * s }));
    } };
  };
  add(A.midday - 0.1, photoShot('tex/real/lunar_occultation_venus_2026.jpg', { fx: 1250, fy: 640, z1: 1.14 }, (ctx, lt, dur, t, P) => {
    label(ctx, 'A real daytime occultation', W / 2, 140, { size: 36, sub: 'the Moon about to cover Venus · June 2026', subColor: '#ffffff', alpha: ramp(lt, 0.2, 0.5) });
    const v = P(891, 861); ctx.save(); ctx.globalAlpha = ramp(lt, 0.8, 1.1); ctx.strokeStyle = YEL; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(v.x, v.y, 34, 0, 7); ctx.stroke(); ctx.restore();
    txt(ctx, 'Venus', v.x + 50, v.y - 10, { size: 28, a: ramp(lt, 0.8, 1.1), align: 'left' });
    credit(ctx, 'Real photo · Image: NASA/Joel Kowsky');
  }));

  // ---------- 11. Midday over the town: invisible
  add(A.setting - 0.1, async () => {
    const sd = altAz(58, 4); const S = await townScene('day', { sunDir: sd }); const c = cam(62, 0.1, 5000);
    const jd = altAz(55, -5);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.6, 0.8], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); const x = lerp(-4, 3, k), z = 8; c.position.set(x, S.gY(x, z) + 2.0, z); c.lookAt(x * 0.4, S.gY(x, z) + lerp(52, 58, k), -60); S.follow(c); },
      overlay(ctx, lt, dur, t) { const p = project(jd.clone().multiplyScalar(SR).add(c.position), c); const a = ramp(t, A.setting + 0.3, A.setting + 0.7) * (1 - ramp(t, A.how - 0.3, A.how));
        ctx.save(); ctx.globalAlpha = a; ctx.setLineDash([10, 8]); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.arc(p.x, p.y, 48, 0, 7); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = YEL; ctx.stroke(); ctx.restore();
        tag(ctx, 'Moon + Jupiter: right next to the Sun', p.x - 380, p.y + 85, a, { size: 30 });
        tag(ctx, 'Around midday · bright sky', W / 2, 740, win(t, A.setting - 0.1, A.nobody), { size: 34 });
        bigText(ctx, 'NOBODY COULD SEE IT', W / 2, 560, { size: 96, color: '#fff', alpha: win(t, A.nobody + 0.1, A.how + 0.1, 0.2), pop: popK(t, A.nobody + 0.1), glow: 'rgba(0,0,0,0.4)' });
        bigText(ctx, 'INVISIBLE?', W / 2, 560, { size: 120, color: YEL, alpha: ramp(t, A.how + 0.4, A.how + 0.6), pop: popK(t, A.how + 0.4), glow: GLOW }); illus(ctx, 1); } };
  });

  // ---------- 12/13. The astrologers' study
  const studyShot = (camFn, overlayFn, chartProg = null) => async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
    const R = await glb('assets/sob_d_study.glb'); scene.add(R); let sheet = null;
    R.traverse((o) => { if (!o.isMesh) return; const n = o.material.name;
      if (/floor_stone|wall_limestone|clay|terracotta/.test(n)) stoneify(o.material, { scale: n === 'wall_limestone' ? 3 : 8, amt: 0.45, bump: 0.8 });
      if (/wood|table/.test(n)) stoneify(o.material, { scale: 10, amt: 0.4, bump: 0.5, stretch: [1, 0.12, 0.12] });
      if (/papyrus|linen|rug/.test(n)) stoneify(o.material, { scale: 30, amt: 0.25, bump: 0.3, stretch: [1, 0.2, 1] });
      if (/bronze/.test(n)) { o.material.envMapIntensity = 1.2; }
      if (n === 'chart_sheet') sheet = o;
    });
    scene.environment = roomEnv(); scene.environmentIntensity = 0.06;
    // right wall to close the room
    const rw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.6, 7), stoneify(new THREE.MeshStandardMaterial({ color: 0x9d8a6c, roughness: 0.95 }), { scale: 3, amt: 0.45, bump: 0.8 })); rw.position.set(3.6, 1.8, -0.5); rw.receiveShadow = true; scene.add(rw);
    // chart drawn on a canvas, laid on the blank sheet
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 760; const cx = cv.getContext('2d'); const ctex = new THREE.CanvasTexture(cv); ctex.colorSpace = THREE.SRGBColorSpace; ctex.anisotropy = 8;
    sheet.geometry.computeBoundingBox(); const bb = sheet.geometry.boundingBox; const ctr = bb.getCenter(V(0, 0, 0));
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.445), new THREE.MeshStandardMaterial({ map: ctex, roughness: 0.9 })); plane.rotation.set(-Math.PI / 2, 0, 0.06); plane.position.set(ctr.x, bb.max.y + 0.0015, ctr.z); plane.receiveShadow = true; scene.add(plane);
    const drawChart = (p) => { const x = cx; x.fillStyle = '#d8c39a'; x.fillRect(0, 0, 1024, 760);
      const g = x.createRadialGradient(512, 380, 100, 512, 380, 620); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,55,20,0.35)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 760);
      for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(110,80,40,${0.03 + (i % 7) * 0.006})`; x.fillRect((i * 397) % 1024, (i * 211) % 760, 2 + (i % 5), 1 + (i % 3)); }
      x.strokeStyle = 'rgba(45,25,10,0.9)'; x.fillStyle = 'rgba(45,25,10,0.9)'; x.lineWidth = 4; const R0 = 330, R1 = 250, R2 = 120; const cxx = 512, cyy = 380;
      const arcP = clamp(p * 1.6); x.beginPath(); x.arc(cxx, cyy, R0, -Math.PI / 2, -Math.PI / 2 + arcP * Math.PI * 2); x.stroke(); x.beginPath(); x.arc(cxx, cyy, R1, -Math.PI / 2, -Math.PI / 2 + arcP * Math.PI * 2); x.stroke();
      if (p > 0.3) { x.beginPath(); x.arc(cxx, cyy, R2, 0, Math.PI * 2); x.stroke(); }
      const signs = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
      x.font = '44px DejaVu Sans'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) { const q = clamp((p - 0.15 - i * 0.02) * 4); if (q <= 0) continue; const a = -Math.PI / 2 - i * Math.PI / 6; x.globalAlpha = q;
        x.beginPath(); x.moveTo(cxx + Math.cos(a) * R2, cyy + Math.sin(a) * R2); x.lineTo(cxx + Math.cos(a) * R0, cyy + Math.sin(a) * R0); x.stroke();
        const am = a - Math.PI / 12; x.fillText(signs[i] + '︎', cxx + Math.cos(am) * (R0 + R1) / 2, cyy + Math.sin(am) * (R0 + R1) / 2); }
      x.globalAlpha = 1;
      if (p > 0.55) { const a = -Math.PI / 2 - Math.PI / 12; x.globalAlpha = clamp((p - 0.55) * 4); x.fillStyle = 'rgba(150,60,20,0.25)'; x.beginPath(); x.moveTo(cxx, cyy); x.arc(cxx, cyy, R1, a - Math.PI / 12, a + Math.PI / 12); x.closePath(); x.fill();
        x.fillStyle = 'rgba(45,25,10,0.95)'; x.font = '40px DejaVu Sans'; ['☉', '☽', '♃', '♄'].forEach((s, i) => { const r = R2 + 28 + i * 30, aa = a + (i - 1.5) * 0.08; x.fillText(s + '︎', cxx + Math.cos(aa) * r, cyy + Math.sin(aa) * r); }); x.globalAlpha = 1; }
      ctex.needsUpdate = true; };
    drawChart(chartProg ? 0 : 1);
    // lamps, moonlight through the window, night sky outside
    const sky = G.nightSky({ mw: 1.2, stars: 1.2, glow: 0.4 }); scene.add(sky);
    const flames = [V(-0.03, 0.86, -1.92), V(1.17, 0.86, -1.9), V(0.97, 1.08, -2.95)];
    const pls = flames.map((p, i) => { const l = new THREE.PointLight(0xffa24a, i === 2 ? 1.2 : 2.2, 6, 1.6); l.position.copy(p).add(V(0, 0.08, 0)); l.castShadow = i === 0; if (i === 0) { l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.03; } scene.add(l); return l; });
    const halos = flames.map((p) => { const s = dot(0.25, 0xffb060, 0.35); s.position.copy(p).add(V(0, 0.02, 0)); scene.add(s); return s; });
    const moonL = new THREE.DirectionalLight(0x8aa4e0, 0.5); moonL.position.set(2.5, 5, -9); moonL.target.position.set(0.2, 0.7, -1.4); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048); Object.assign(moonL.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); moonL.shadow.normalBias = 0.02; moonL.shadow.bias = -0.0005; scene.add(moonL, moonL.target);
    scene.add(new THREE.HemisphereLight(0x3a4466, 0x140c06, 0.12));
    const c = cam(42, 0.01, 3000);
    return { scene, camera: c, bloom: [0.45, 0.5, 0.8], exposure: 1.0,
      update(lt, dur, t) { camFn(c, lt, dur, t); sky.position.copy(c.position); pls.forEach((l, i) => { l.intensity = (i === 2 ? 1.2 : 2.2) * (0.9 + 0.1 * Math.sin(t * 13 + i * 2) * Math.sin(t * 7.3 + i)); }); if (chartProg) drawChart(chartProg(t)); },
      overlay: overlayFn };
  };
  add(A.because - 0.1, studyShot((c, lt, dur) => { const k = ease(lt / dur); c.position.set(lerp(-1.5, -1.0, k), lerp(1.45, 1.3, k), lerp(0.9, 0.3, k)); c.lookAt(lerp(0.4, 0.2, k), 0.95, -1.9); }, (ctx, lt, dur, t) => {
    tag(ctx, "The Magi didn't need to see it", W / 2, 140, win(t, A.because + 1.0, A.astrologers), { size: 36 });
    tag(ctx, 'Astrologers could calculate where the planets were', W / 2, 140, ramp(t, A.astrologers + 0.3, A.astrologers + 0.6), { size: 34 }); illus(ctx, 1);
  }));
  add(A.tothem - 0.1, studyShot((c, lt, dur) => { const k = ease(lt / dur); c.position.set(lerp(0.0, 0.12, k), lerp(1.55, 1.18, k), lerp(-0.75, -1.2, k)); c.lookAt(0.15, 0.78, -1.5); }, (ctx, lt, dur, t) => {
    label(ctx, 'A royal horoscope', W / 2, 140, { size: 40, alpha: ramp(t, A.royal + 0.3, A.royal + 0.6), border: 'rgba(255,215,80,0.8)' });
    tag(ctx, 'readable on paper', 560, 760, ramp(t, A.paper, A.paper + 0.3), { size: 32, color: YEL }); tag(ctx, 'invisible to everyone else', 1360, 760, ramp(t, A.invis, A.invis + 0.3), { size: 32 });
    illus(ctx, 1);
  }, (t) => clamp((t - A.tothem) / 4.5)));

  // ---------- 14. Herod's town at night: nothing to notice
  add(A.herod - 0.1, async () => {
    const S = await townScene('night', { mw: 1.3 }); const c = cam(48, 0.1, 4000);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.55], exposure: 1.3,
      update(lt, dur) { const k = ease(lt / dur); const x = lerp(-34, -26, k), z = lerp(-12, -18, k); c.position.set(x, S.gY(x, z) + 3.5, z); c.lookAt(lerp(10, 16, k), S.gY(0, -70) + 14, -80); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, "Herod didn't notice", W / 2, 140, win(t, A.herod + 0.5, A.nothing), { size: 36 }); tag(ctx, 'Nothing obvious in the sky', W / 2, 140, ramp(t, A.nothing, A.nothing + 0.3), { size: 36, color: YEL }); illus(ctx, 1); } };
  });

  // ---------- 15. What experts think now (the coin again, grazing light)
  add(A.where - 0.1, coinShot((c, lt, dur) => { const a = 0.9 + lt * 0.05; c.position.set(Math.cos(a) * 1.9, 0.75, Math.sin(a) * 1.9); c.lookAt(0, 0.0, 0); }, (ctx, lt, dur, t) => {
    bigText(ctx, 'WHAT EXPERTS THINK NOW', W / 2, 300, { size: 100, color: '#fff', alpha: win(t, A.where + 0.1, A.book), pop: popK(t, A.where + 0.1), glow: 'rgba(120,160,255,0.5)' });
    label(ctx, 'Michael Molnar · 1999', W / 2, 160, { size: 40, sub: 'The Star of Bethlehem: The Legacy of the Magi', subColor: '#ffe2a8', alpha: ramp(t, A.book + 0.3, A.book + 0.6) });
    tag(ctx, 'serious attention', W / 2, 700, ramp(t, A.serious, A.serious + 0.3), { size: 32, color: YEL }); illus(ctx, 1);
  }, 0.4));

  // ---------- 16/17. Gingerich quote, Groningen 2014 (night hills)
  const hillShot = (camFn, overlayFn, o = {}) => async () => {
    const S = await hillScene(o); const c = cam(o.fov || 55, 0.1, 4000);
    if (o.decor) await o.decor(S);
    return { scene: S.scene, camera: c, bloom: [0.7, 0.5, 0.5], exposure: 1.2, S, update(lt, dur, t) { camFn(c, lt, dur, t, S); S.follow(c); o.upd?.(S, c, t); }, overlay: (ctx, lt, dur, t) => overlayFn(ctx, lt, dur, t, c, S) };
  };
  add(A.ging - 0.1, hillShot((c, lt, dur, t, S) => { const y = S.hf(0, 0) + 1.7; c.position.set(0, y, 0); c.lookAt(Math.sin(0.4 + lt * 0.006) * 10, y + lerp(3.2, 3.8, lt / dur), -10); }, (ctx, lt, dur, t) => {
    const a = ramp(t, A.ging + 0.2, A.ging + 0.6); panel(ctx, 360, 190, 1200, 400, a);
    txt(ctx, 'Owen Gingerich', W / 2, 270, { size: 46, a }); txt(ctx, 'Harvard astronomer & historian', W / 2, 325, { size: 28, a, weight: 600, color: '#cfd8ff' });
    const b = ramp(t, A.orig - 0.2, A.orig + 0.2); txt(ctx, '“the most original and', W / 2, 425, { size: 50, a: b, color: YEL, font: 'DejaVu Serif', weight: 700 }); txt(ctx, 'important contribution”', W / 2, 495, { size: 50, a: b, color: YEL, font: 'DejaVu Serif', weight: 700 });
  }, { mw: 1.3 }));
  add(A.y2014 - 0.1, hillShot((c, lt, dur, t, S) => { const y = S.hf(0, 0) + 1.6; c.position.set(0, y, 0); c.lookAt(Math.sin(2.0 - lt * 0.008) * 10, y + 4.5, Math.cos(2.0 - lt * 0.008) * -10); }, (ctx, lt, dur, t) => {
    const a = ramp(t, A.y2014 + 0.2, A.y2014 + 0.6); panel(ctx, 260, 200, 1400, 420, a);
    const x0 = 420, x1 = 1500, y = 440; const p = ease(clamp((t - A.four) / 1.5));
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.strokeStyle = YEL; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, p), y); ctx.stroke(); ctx.restore();
    E.dot(ctx, { x: x1, y }, { r: 14, alpha: a }); E.dot(ctx, { x: x0, y }, { r: 14, color: '#9fd0ff', alpha: ramp(t, A.four, A.four + 0.3) });
    txt(ctx, '2014', x1, y - 70, { size: 56, a, font: 'Anton', weight: 400 }); txt(ctx, 'Conference · University of Groningen', x1 - 60, y + 70, { size: 28, a: ramp(t, A.gron, A.gron + 0.3), align: 'right' });
    txt(ctx, '1614', x0, y - 70, { size: 56, a: ramp(t, A.four, A.four + 0.3), font: 'Anton', weight: 400, color: '#9fd0ff' }); txt(ctx, "Kepler's treatise on the star", x0, y + 70, { size: 28, a: ramp(t, A.four + 0.5, A.four + 0.8), align: 'left' });
    bigText(ctx, '400 YEARS', W / 2, y - 140, { size: 70, color: YEL, alpha: ramp(t, A.four + 1.2, A.four + 1.5), glow: GLOW });
  }, { mw: 1.1 }));

  // ---------- 18. Schaefer: strongest explanation, ~once in 12,000+ years
  add(A.schaefer - 0.1, chartShot({ ra0: 40, ra1: 32, fov0: 36, fov1: 44, gather: A.est - 1.0, labels: (ctx, t, L, o) => {
    label(ctx, 'Bradley Schaefer · astronomer', W / 2, 140, { size: 34, sub: "sees Molnar's idea as the strongest explanation", alpha: win(t, A.schaefer + 0.3, A.est, 0.3) });
    L(o.jup, 'Jupiter', ramp(t, A.est, A.est + 0.3), -60); L(o.sat, 'Saturn', ramp(t, A.est, A.est + 0.3)); L(o.sun, 'Sun', ramp(t, A.est, A.est + 0.3), -90); L(o.moon, 'Moon', ramp(t, A.est, A.est + 0.3), 70); },
  extra: (ctx, t) => { bigText(ctx, '~1 IN 12,000+ YEARS', W / 2, 150, { size: 96, color: YEL, alpha: ramp(t, A.k12 - 0.1, A.k12 + 0.2), pop: popK(t, A.k12), glow: GLOW }); } }));

  // ---------- 19. Not a done deal (town at night with Aries)
  add(A.deal - 0.1, async () => {
    const S = await townScene('night'); const c = cam(50, 0.1, 4000);
    const C = celFrame(altAz(30, 12), 33, 22, 0.3); const ar = constellation(C, ARIES, ARIES_L, { k: 1.1 }); S.skyG.add(ar);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.55], exposure: 1.25,
      update(lt, dur) { const k = ease(lt / dur); const x = lerp(30, 24, k), z = 5; c.position.set(x, S.gY(x, z) + 2.5, z); c.lookAt(8, S.gY(x, z) + 24, -60); S.follow(c); },
      overlay(ctx, lt, dur, t) { drawFigure(ctx, c, c.position, ar, 0.8, { color: 'rgba(255,216,77,0.7)', width: 3 });
        bigText(ctx, 'NOT A DONE DEAL', W / 2, 160, { size: 90, color: '#fff', alpha: ramp(t, A.deal, A.deal + 0.25), pop: popK(t, A.deal), glow: 'rgba(0,0,0,0.5)' });
        label(ctx, '?  Did Aries really stand for Judea?', W / 2, 330, { size: 38, alpha: ramp(t, A.doubt + 0.4, A.doubt + 0.7), border: 'rgba(255,138,138,0.7)' });
        label(ctx, '?  An invisible star is a strange thing to follow', W / 2, 450, { size: 38, alpha: ramp(t, A.others + 0.4, A.others + 0.7), border: 'rgba(255,138,138,0.7)' }); illus(ctx, 1); } };
  });

  // ---------- 20. What the sky did vs what people made of it
  add(A.astro - 0.1, hillShot((c, lt, dur, t, S) => { const y = S.hf(0, 0) + 1.7; c.position.set(0, y, 0); c.lookAt(Math.sin(-0.6 + lt * 0.01) * 10, y + 5.5, -10); }, (ctx, lt, dur, t) => {
    const a = ramp(t, A.astro + 0.3, A.astro + 0.6), b = ramp(t, A.notwhat, A.notwhat + 0.3);
    panel(ctx, 300, 250, 600, 300, a, 'rgba(90,255,160,0.7)'); txt(ctx, 'What the sky did', 600, 360, { size: 44, a }); txt(ctx, 'astronomy can answer ✓', 600, 440, { size: 30, a, color: '#7CFFAA', weight: 700 });
    panel(ctx, 1020, 250, 600, 300, b, 'rgba(255,215,80,0.7)'); txt(ctx, 'What anyone made of it', 1320, 360, { size: 44, a: b }); txt(ctx, 'still an open question ?', 1320, 440, { size: 30, a: b, color: YEL, weight: 700 });
  }, { mw: 1.4 }));

  // ---------- 21/22. Recap: an amazing sky to read
  const ICONS = ['Jupiter–Saturn triple conjunction', 'Chinese “broom star”', 'Jupiter–Venus merger', "Molnar's invisible event in Aries"];
  const recapStrip = (ctx, t, show) => {
    const items = [['7 BC', 'triple meetup'], ['5 BC', 'broom star'], ['6 BC', 'royal planet hidden'], ['2 BC', 'two planets merge']];
    items.forEach(([y, s], i) => { const a = ramp(t, show[i], show[i] + 0.3); const x = 330 + i * 420; panel(ctx, x - 180, 70, 360, 110, a, i === show.findLastIndex((v) => t >= v) ? 'rgba(255,215,80,0.9)' : 'rgba(140,170,255,0.5)');
      txt(ctx, y, x, 108, { size: 36, a, font: 'Anton', weight: 400, color: YEL }); txt(ctx, s, x, 152, { size: 26, a, weight: 700 }); });
  };
  const SHOW = [A.triple, A.broom, A.royalp, A.two];
  add(A.beautiful - 0.1, hillShot((c, lt, dur, t, S) => { const y = S.hf(0, 0) + 1.7; c.position.set(0, y, 0); c.lookAt(Math.sin(-0.15 + lt * 0.012) * 10, y + 3.6, -10); }, (ctx, lt, dur, t, c, S) => {
    const pj = project(S.jup.getWorldPosition(V(0, 0, 0)), c), pc = project(S.com.getWorldPosition(V(0, 0, 0)), c);
    tag(ctx, 'Jupiter & Saturn', pj.x, pj.y + 60, ramp(t, A.triple, A.triple + 0.3), { size: 28 }); tag(ctx, 'a “broom star” (comet)', pc.x - 80, pc.y + 90, ramp(t, A.broom, A.broom + 0.3), { size: 28 });
    recapStrip(ctx, t, SHOW); illus(ctx, 1);
  }, { mw: 1.3, decor: (S) => {
    const jd = altAz(32, -14), sdv = altAz(33.1, -13.2); S.jup = dot(30, 0xfff4e6); S.jup.position.copy(jd).multiplyScalar(SR); S.sat = dot(20, 0xffe0a0); S.sat.position.copy(sdv).multiplyScalar(SR); S.skyG.add(S.jup, S.sat);
    // comet: glowing head with a long faint fan tail
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d');
    for (let i = 0; i < 60; i++) { const g = x.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.7, 'rgba(200,225,255,0.006)'); g.addColorStop(0.97, 'rgba(230,240,255,0.03)'); g.addColorStop(1, 'rgba(230,240,255,0.0)'); x.fillStyle = g; const w = 4 + i * 0.9; x.beginPath(); x.moveTo(500, 64); x.lineTo(0, 64 - w); x.lineTo(0, 64 + w); x.closePath(); x.fill(); }
    const tt = new THREE.CanvasTexture(cv); const tail = new THREE.Mesh(new THREE.PlaneGeometry(260, 60), new THREE.MeshBasicMaterial({ map: tt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    const cd = altAz(22, 18); const com = new THREE.Group(); com.position.copy(cd).multiplyScalar(SR - 30); com.add(tail); tail.position.x = -125; const head = dot(22, 0xdfeeff); com.add(head); com.lookAt(0, 0, 0); com.rotateZ(-2.4); S.skyG.add(com); S.com = head;
  } }));
  add(A.royalp - 0.1, hillShot((c, lt, dur, t, S) => { const y = S.hf(30, 10) + 1.7; c.position.set(30, y, 10); c.lookAt(30 + Math.sin(0.5 - lt * 0.01) * 10, y + 3.2, 0); }, (ctx, lt, dur, t, c, S) => {
    const pm = project(S.moon.getWorldPosition(V(0, 0, 0)), c), pv = project(S.vj.getWorldPosition(V(0, 0, 0)), c);
    tag(ctx, 'Jupiter hidden by the Moon', pm.x, pm.y + 80, win(t, A.royalp + 0.3, A.amazing + 0.2), { size: 28 }); tag(ctx, 'Jupiter + Venus: one light', pv.x, pv.y + 70, ramp(t, A.two, A.two + 0.3), { size: 28 });
    recapStrip(ctx, t, [A.triple - 99, A.broom - 99, A.royalp, A.two]);
    bigText(ctx, 'AN AMAZING SKY TO READ', W / 2, 330, { size: 90, color: YEL, alpha: ramp(t, A.amazing - 0.3, A.amazing), pop: popK(t, A.amazing - 0.3), glow: GLOW }); illus(ctx, 1);
  }, { mw: 1.2, decor: async (S) => {
    const md = altAz(26, 22); S.moon = await E.planet('tex/moon.jpg', { radius: 13 }); S.moon.userData.mesh.material.fog = false; S.moon.position.copy(md).multiplyScalar(SR - 40); S.skyG.add(S.moon);
    const side = V(0, 1, 0).cross(md).normalize(); const l = new THREE.DirectionalLight(0xfff6ea, 3.0); l.position.copy(S.moon.position).addScaledVector(side, 300).addScaledVector(md, -120).add(V(0, -60, 0)); l.target = S.moon; S.skyG.add(l);
    const mj = dot(26, 0xfff4e6); mj.position.copy(S.moon.position).addScaledVector(side, 15).add(V(0, 2, 0)).addScaledVector(md, 20); S.skyG.add(mj);
    S.vj = dot(56, 0xffffff); S.vj.position.copy(altAz(24, -14)).multiplyScalar(SR); S.skyG.add(S.vj);
  } }));

  // ---------- 23. December 21, 2020: twilight over the hills
  add(A.taste - 0.1, hillShot((c, lt, dur, t, S) => { const y = S.hf(0, 0) + 1.6; c.position.set(0, y, 0); c.lookAt(Math.sin(-0.1) * 10, y + lerp(2.6, 2.0, lt / dur), -10); }, (ctx, lt, dur, t, c, S) => {
    const p = project(S.pair.getWorldPosition(V(0, 0, 0)), c);
    bigText(ctx, 'DECEMBER 21, 2020', W / 2, 200, { size: 110, color: YEL, alpha: ramp(t, A.dec21 - 0.4, A.dec21 - 0.1), pop: popK(t, A.dec21 - 0.4), glow: GLOW });
    tag(ctx, 'Jupiter & Saturn', p.x, p.y + 60, ramp(t, A.taste + 0.6, A.taste + 1.0), { size: 28 }); illus(ctx, 1);
  }, { mw: 0.3, stars: 0.6, twilight: 1.0, twiDir: V(-0.1, 0, -1), decor: (S) => { S.pair = new THREE.Group(); const j = dot(34, 0xfff6ea), s = dot(16, 0xffe2a8); s.position.set(-4.5, 4.5, 0); S.pair.add(j, s); S.pair.position.copy(altAz(12, -6)).multiplyScalar(SR); S.skyG.add(S.pair); } }));

  // ---------- 24. Real photo: Jupiter & Saturn, December 2020
  add(A.jsc - 0.1, photoShot('tex/real/great_conjunction_2020.jpg', { cx0: 960, cy0: 540, fx: 990, fy: 330, z1: 1.3 }, (ctx, lt, dur, t, P) => {
    const j = P(798, 216), s = P(1203, 303);
    txt(ctx, 'Jupiter', j.x - 30, j.y + 55, { size: 28, a: ramp(lt, 0.5, 0.8), align: 'right' }); txt(ctx, 'Saturn', s.x + 30, s.y + 50, { size: 28, a: ramp(lt, 0.5, 0.8), align: 'left' });
    label(ctx, 'Dec 21: within a tenth of a degree', W / 2, 560, { size: 38, alpha: win(t, A.tenth, A.closest), border: 'rgba(255,215,80,0.8)' });
    label(ctx, 'Closest easily visible since 1226', W / 2, 560, { size: 38, alpha: ramp(t, A.y1226 - 0.3, A.y1226), border: 'rgba(255,215,80,0.8)' });
    credit(ctx, 'Real photo · Jupiter & Saturn, Dec 2020 · Image: NASA/Bill Ingalls');
  }));

  // ---------- 25. The "Christmas Star" over a snowy street
  add(A.xstar - 0.1, async () => {
    const scene = new THREE.Scene(); const sd = V(0.15, -0.05, -1).normalize();
    const sky = WK.duskSky({ sunDir: sd, zen: [0.012, 0.025, 0.07], hor: [0.32, 0.17, 0.12], away: [0.03, 0.04, 0.08], glow: 0.25, clouds: 0.2, cloudCol: [0.4, 0.22, 0.18], stars: 0.45 }); scene.add(sky);
    const L = await WK.loadLand('assets/xmas_street.glb', { matHook: (n, m) => { if (/^xmas_/.test(n)) { m.emissiveIntensity = 2.6; return true; } if (/^cane_/.test(n)) { m.emissiveIntensity = 0.55; return true; } if (n === 'window_glow') { m.emissiveIntensity = 1.25; return true; } if (n === 'lamp_light') { m.emissiveIntensity = 1.2; return true; } if (n === 'road_wet') { m.roughness = 0.28; m.metalness = 0.1; return true; } return false; } });
    scene.add(L.root);
    const pm = WK.snowify(new THREE.MeshStandardMaterial(), { sparkle: 0.6, bump: 0.7 }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), pm); pl.rotation.x = -Math.PI / 2; pl.position.set(0, -0.25, 3055); scene.add(pl);
    scene.add(new THREE.HemisphereLight(0x6070a8, 0x262838, 1.4));
    [[-24, -22], [-8, -21], [12, -22], [29, -21.5]].forEach(([x, z], i) => { const p = new THREE.PointLight([0xffb070, 0xff8a60, 0xffc890, 0xff9f70][i], 45, 18, 2); p.position.set(x, 3, z + 7.5); scene.add(p); });
    scene.fog = new THREE.FogExp2(0x101626, 0.0016);
    const skyG = new THREE.Group(); scene.add(skyG); const pair = new THREE.Group(); const j = dot(40, 0xfff6ea), s = dot(20, 0xffe2a8); s.position.set(-4, 4, 0); pair.add(j, s); pair.position.copy(altAz(19, 4)).multiplyScalar(SR); skyG.add(pair);
    const c = cam(50, 0.1, 9000);
    return { scene, camera: c, bloom: [0.5, 0.45, 0.65], exposure: 1.2,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(2, 0, k), 1.65, lerp(17, 15, k)); c.lookAt(lerp(3, 1.5, k), 11, -22); skyG.position.copy(c.position); sky.position.copy(c.position); },
      overlay(ctx, lt, dur, t) { const p = project(pair.getWorldPosition(V(0, 0, 0)), c); label(ctx, 'the “Christmas Star”', p.x, p.y - 80, { size: 36, alpha: ramp(t, A.xs2, A.xs2 + 0.3), border: 'rgba(255,215,80,0.8)' }); illus(ctx, 1); } };
  });

  // ---------- 26. Which gets your vote? (4 candidate cards)
  const icon = (ctx, k, x, y, t, a) => { ctx.save(); ctx.globalAlpha = a;
    const g = (px, py, r, col) => { ctx.shadowColor = col; ctx.shadowBlur = r * 3; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; };
    if (k === 0) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 110, y + 20); ctx.bezierCurveTo(x - 30, y - 50, x + 10, y + 50, x + 110, y - 15); ctx.stroke(); ctx.setLineDash([]); g(x - 10, y, 10, '#fff6ea'); g(x + 14, y - 12, 6, '#ffe0a0'); }
    if (k === 1) { const gr = ctx.createLinearGradient(x + 30, y - 20, x - 130, y + 50); gr.addColorStop(0, 'rgba(220,235,255,0.8)'); gr.addColorStop(1, 'rgba(220,235,255,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x + 40, y - 22); ctx.lineTo(x - 130, y + 20); ctx.lineTo(x - 110, y + 70); ctx.closePath(); ctx.fill(); g(x + 40, y - 22, 9, '#e8f2ff'); }
    if (k === 2) { ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 100, y - 30); ctx.lineTo(x - 8, y); ctx.moveTo(x + 100, y + 30); ctx.lineTo(x + 8, y); ctx.stroke(); g(x, y, 14, '#ffffff'); }
    if (k === 3) { g(x + 40, y - 6, 7, '#fff6ea'); ctx.fillStyle = '#0a0f26'; ctx.beginPath(); ctx.arc(x + 10, y, 48, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(230,235,255,0.95)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x + 10, y, 46, -0.6, 0.6); ctx.stroke(); ctx.strokeStyle = 'rgba(255,216,77,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 110, y - 40); ctx.lineTo(x - 70, y - 50); ctx.lineTo(x - 50, y - 30); ctx.stroke(); }
    ctx.restore(); };
  const CARDS = [['Jupiter–Saturn', 'triple conjunction', '7 BC'], ['The Chinese', '“broom star”', '5 BC'], ['Jupiter–Venus', 'merger', '2 BC'], ["Molnar's invisible", 'event in Aries', '6 BC']];
  const cards = (ctx, t, a0, hi) => CARDS.forEach(([l1, l2, y], i) => { const x = 300 + i * 440, a = a0 * ramp(t, hi[i] - 0.3, hi[i]); const on = t >= hi[i] && (i === 3 || t < hi[i + 1]) && t < A.choose; const s = on ? 1.06 : 1;
    ctx.save(); ctx.translate(x, 450); ctx.scale(s, s); ctx.translate(-x, -450); panel(ctx, x - 200, 250, 400, 400, a, on ? 'rgba(255,215,80,0.95)' : 'rgba(140,170,255,0.5)'); icon(ctx, i, x, 370, t, a);
    txt(ctx, l1, x, 500, { size: 34, a }); txt(ctx, l2, x, 545, { size: 34, a }); txt(ctx, y, x, 605, { size: 34, a, font: 'Anton', weight: 400, color: YEL }); ctx.restore(); });
  add(A.question - 0.1, hillShot((c, lt, dur, t, S) => { const y = S.hf(0, 0) + 1.7; c.position.set(0, y, 0); c.lookAt(Math.sin(0.9 + lt * 0.008) * 10, y + 4.2, Math.cos(0.9 + lt * 0.008) * -10); }, (ctx, lt, dur, t) => {
    txt(ctx, 'Which one gets your vote?', W / 2, 150, { size: 58, a: ramp(t, A.question + 0.2, A.question + 0.6), font: 'Anton', weight: 400 });
    cards(ctx, t, 1, [A.c1, A.c2, A.c3, A.c4]);
    label(ctx, '…or something else entirely?', W / 2, 720, { size: 36, alpha: ramp(t, A.els - 0.6, A.els - 0.3), border: 'rgba(255,215,80,0.8)' });
  }, { mw: 1.2 }));

  // ---------- 27. Comments + subscribe & bell
  const LOGO = await E.img('brand/logo_mark_transparent.png');
  add(A.comments - 0.1, hillShot((c, lt, dur, t, S) => { const y = S.hf(0, 0) + 1.7; c.position.set(0, y, 0); c.lookAt(Math.sin(1.4 + lt * 0.01) * 10, y + 4.0, Math.cos(1.4 + lt * 0.01) * -10); }, (ctx, lt, dur, t) => {
    // comment prompt
    const ca = win(t, A.comments, A.enjoyed + 0.1, 0.25); panel(ctx, 610, 300, 700, 150, ca); txt(ctx, '💬  Tell me in the comments', W / 2, 375, { size: 40, a: ca });
    // subscribe card
    const a = ramp(t, A.enjoyed, A.enjoyed + 0.3); const clickT = A.subscribe + 0.35, clicked = t > clickT; const bx = 520, by = 280, bw = 880, bh = 260;
    panel(ctx, bx, by, bw, bh, a); if (a > 0.01) { ctx.save(); ctx.globalAlpha = a; const lw = 170, lh = lw * LOGO.height / LOGO.width; ctx.drawImage(LOGO, bx + 50, by + bh / 2 - lh / 2, lw, lh); ctx.restore(); }
    txt(ctx, 'Ancient Skies', bx + 260, by + 85, { size: 46, a, align: 'left', stroke: 0 });
    const press = clicked ? 1 - 0.08 * Math.max(0, 1 - (t - clickT) / 0.15) : 1; const btx = bx + 260, bty = by + 135, btw = 300, bth = 80;
    if (a > 0.01) { ctx.save(); ctx.globalAlpha = a; ctx.translate(btx + btw / 2, bty + bth / 2); ctx.scale(press, press); ctx.translate(-(btx + btw / 2), -(bty + bth / 2)); E.roundRect(ctx, btx, bty, btw, bth, 40); ctx.fillStyle = clicked ? '#3a3f55' : '#E62E2E'; ctx.fill(); ctx.restore(); }
    txt(ctx, clicked ? 'SUBSCRIBED' : 'SUBSCRIBE', btx + btw / 2, bty + bth / 2 + 2, { size: 32, a, stroke: 0 });
    // bell
    const bt = A.bell + 0.2, bxp = btx + btw + 110, byp = bty + bth / 2; const ring = t > bt ? Math.sin((t - bt) * 30) * Math.exp(-(t - bt) * 2.5) * 0.5 : 0;
    if (a > 0.01) { ctx.save(); ctx.globalAlpha = a; ctx.translate(bxp, byp - 30); ctx.rotate(ring); ctx.translate(0, 30); ctx.fillStyle = t > bt ? YEL : '#ffffff';
      ctx.beginPath(); ctx.moveTo(-30, 18); ctx.quadraticCurveTo(-26, -34, 0, -36); ctx.quadraticCurveTo(26, -34, 30, 18); ctx.lineTo(36, 26); ctx.lineTo(-36, 26); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, 32, 8, 0, 7); ctx.fill(); ctx.restore(); }
    txt(ctx, 'notifications on', bxp, byp + 75, { size: 22, a: a * ramp(t, bt, bt + 0.3), weight: 700, color: YEL, stroke: 0 });
    if (t > clickT - 0.6 && t < clickT + 0.5) { const k = clamp((t - (clickT - 0.6)) / 0.6); const px = lerp(btx + btw + 60, btx + btw * 0.6, easeOut(k)), py = lerp(bty + bth + 90, bty + bth * 0.7, easeOut(k)); ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(px, py, 22, 0, 7); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill(); ctx.restore(); }
  }, { mw: 1.3 }));

  // ---------- 28. Audible reminder
  add(A.audible - 0.1, hillShot((c, lt, dur, t, S) => { const y = S.hf(0, 0) + 1.7; c.position.set(0, y, 0); c.lookAt(Math.sin(-1.0 + lt * 0.006) * 10, y + 4.5, Math.cos(-1.0 + lt * 0.006) * -10); }, (ctx, lt, dur, t) => {
    const a = ramp(t, A.audible + 0.1, A.audible + 0.5); panel(ctx, 460, 150, 1000, 590, a);
    if (a > 0.01) { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#FF9F1C'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(W / 2, 270, 60, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#FF9F1C'; E.roundRect(ctx, W / 2 - 78, 262, 34, 62, 12); ctx.fill(); E.roundRect(ctx, W / 2 + 44, 262, 34, 62, 12); ctx.fill(); ctx.restore(); }
    txt(ctx, 'Audible', W / 2, 385, { size: 58, a, stroke: 0 });
    txt(ctx, '3 months for $0.99/month', W / 2, 465, { size: 42, color: YEL, a: ramp(t, A.m99 - 0.6, A.m99 - 0.2), stroke: 0 });
    txt(ctx, '+ $20 bonus credit', W / 2, 530, { size: 36, a: ramp(t, A.bonus, A.bonus + 0.3), stroke: 0 });
    txt(ctx, 'then renews at $8.99/month', W / 2, 585, { size: 30, weight: 600, color: 'rgba(220,228,255,0.9)', a: ramp(t, A.renew, A.renew + 0.3), stroke: 0 });
    txt(ctx, 'Offer ends December 28', W / 2, 640, { size: 30, weight: 700, color: '#FF9F1C', a: ramp(t, A.ends, A.ends + 0.3), stroke: 0 });
    txt(ctx, 'Link in the description', W / 2, 700, { size: 26, weight: 600, color: 'rgba(220,228,255,0.9)', a: ramp(t, A.link, A.link + 0.3), stroke: 0 });
  }, { mw: 1.0 }));

  // ---------- 29. Thanks for hanging out: wide night sky over the hills + logo
  add(A.thanks - 0.1, async () => {
    const S = await townScene('night', { mw: 1.6, stars: 1.2 }); const c = cam(62, 0.1, 4000);
    return { scene: S.scene, camera: c, bloom: [0.7, 0.5, 0.5], exposure: 1.3,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, S.gY(0, 60) + 6, 60); c.lookAt(0, S.gY(0, 60) + lerp(38, 44, k), -60); S.follow(c); },
      overlay(ctx, lt, dur) { const a = ramp(lt, 0.4, 1.2); const w = 360, h = w * LOGO.height / LOGO.width; ctx.save(); ctx.globalAlpha = a; ctx.drawImage(LOGO, W / 2 - w / 2, 330 - h / 2, w, h); ctx.restore();
        txt(ctx, 'ANCIENT SKIES', W / 2, 330 + h / 2 + 60, { size: 54, a, font: 'Anton', weight: 400, stroke: 0 }); } };
  });

  // assign t1s
  shots.forEach((s, i) => { s.t1 = i < shots.length - 1 ? shots[i + 1].t0 : END; });
  return shots;
}

export async function config(caps) {
  const shots = await partShots(caps);
  const START = shots[0].t0;
  const filler = { t0: 0, t1: START, build: async () => ({ scene: new THREE.Scene(), camera: cam() }) };
  return { duration: caps[caps.length - 1].t1 + 0.4, shots: START > 0 ? [filler, ...shots] : shots, captions: caps, xfade: 0.4 };
}
