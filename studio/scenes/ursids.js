import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as G from './geminids_kit.js';
import * as WK from './winter_kit.js';
import { lensSky, glowSprite } from './space_kit.js';
import { getGltf } from './titan_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit } = K;
export const CAPS = 'ursids';

// "The meteor shower almost nobody watches" (Ursids). Peak night Dec 21-22 2026 (longest night), ZHR ~10 (5-10/hr),
// outbursts ~100/hr in 1945 & 1986, ~5x normal in 2025; parent comet 8P/Tuttle (13.6-yr orbit); radiant RA 217, Dec +76 by Kochab; nearly full Moon.
const deg = Math.PI / 180;
const SKY_R = 800;
const RAD = [217.0, 75.8];
const UMI = { Polaris: [37.95, 89.26, 2.0, 0xfff4e0], Kochab: [222.68, 74.16, 2.1, 0xffc890], Pherkad: [230.18, 71.83, 3.0], Yildun: [263.05, 86.59, 4.4], eps: [251.49, 82.04, 4.2], zeta: [236.01, 77.79, 4.3], eta: [244.38, 75.76, 5.0] };
const UMA = { Dubhe: [165.93, 61.75, 1.8, 0xffd9a8], Merak: [165.46, 56.38, 2.4], Phecda: [178.46, 53.69, 2.4], Megrez: [183.86, 57.03, 3.3], Alioth: [193.51, 55.96, 1.8], Mizar: [200.98, 54.93, 2.2], Alkaid: [206.89, 49.31, 1.9] };
const UMI_L = [['Polaris', 'Yildun'], ['Yildun', 'eps'], ['eps', 'zeta'], ['zeta', 'Kochab'], ['Kochab', 'Pherkad'], ['Pherkad', 'eta'], ['eta', 'zeta']];
const UMA_L = [['Dubhe', 'Merak'], ['Merak', 'Phecda'], ['Phecda', 'Megrez'], ['Megrez', 'Dubhe'], ['Megrez', 'Alioth'], ['Alioth', 'Mizar'], ['Mizar', 'Alkaid']];
const cam = (fov = 40, near = 0.05, far = 9000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
const illus = (ctx, a, y = 1000) => label(ctx, 'ILLUSTRATION', 60, y, { size: 24, align: 'left', alpha: a, bg: 'rgba(0,0,0,0.55)', border: 'rgba(255,255,255,0.4)', pad: 14 });
function txt(ctx, s, x, y, { size = 30, color = '#fff', a = 1, align = 'center', weight = 700, font = 'Inter' } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.font = font === 'Anton' ? `${size}px Anton` : `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore();
}
function panel(ctx, x, y, w, h, a, head = null, headCol = 'rgba(90,140,255,0.9)') {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, 26); ctx.fillStyle = 'rgba(6,8,24,0.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  if (head) { E.roundRect(ctx, x, y, w, 66, 26); ctx.fillStyle = headCol; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 32px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(head, x + w / 2, y + 35); }
  ctx.restore();
}

// tangent frame around the Ursid radiant, with the e/n basis the meteor field needs
function celestial(radDir, roll = 0) {
  const R = radDir.clone().normalize(); const up = V(0, 1, 0);
  let e = up.clone().cross(R).normalize(); let n = R.clone().cross(e).normalize();
  const c = Math.cos(roll), s = Math.sin(roll); const e2 = e.clone().multiplyScalar(c).addScaledVector(n, s), n2 = n.clone().multiplyScalar(c).addScaledVector(e, -s);
  const dir = (ra, dec) => { let dra = ra - RAD[0]; if (dra > 180) dra -= 360; if (dra < -180) dra += 360;
    const x = -dra * Math.cos(dec * deg) * deg, y = (dec - RAD[1]) * deg; const th = Math.hypot(x, y); if (th < 1e-6) return R.clone();
    const t = e2.clone().multiplyScalar(-x / th).addScaledVector(n2, y / th); return R.clone().multiplyScalar(Math.cos(th)).addScaledVector(t, Math.sin(th)).normalize(); };
  return { R, e: e2, n: n2, dir };
}

// frosty hillside under the northern sky, Little Dipper + Big Dipper, meteors from the radiant
async function northSky({ radAlt = 40, radAz = 0, roll = 0.35, seed = 5, mw = 0.55, stars = 1, glowCol = [0.16, 0.1, 0.06], forestN = 170 } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.fog = new THREE.FogExp2(0x0b0f18, 0.006);
  const radDir = V(Math.sin(radAz) * Math.cos(radAlt * deg), Math.sin(radAlt * deg), -Math.cos(radAz) * Math.cos(radAlt * deg));
  const C = celestial(radDir, roll);
  const sky = G.nightSky({ mw, glowDir: V(0.5, 0, -0.85), glowCol, stars }); scene.add(sky);
  const S = K.namedStars(C, { ...UMI, ...UMA }, { size: 9 });
  const hf = G.hills(seed); const ground = await G.nightGround(scene, hf);
  ground.material.color.setRGB(0.16, 0.17, 0.19); // frost on the grass
  await G.forest(scene, hf, { n: forestN, seed, rMin: 22, rMax: 170, skip: (x, z) => Math.abs(x) < 12 && z > -40 && z < 12 });
  scene.add(new THREE.HemisphereLight(0x3a4a70, 0x0a0a0a, 0.4));
  const sk = new THREE.Group(); sk.add(S); scene.add(sk);
  const mf = G.meteorField(C, 64); scene.add(mf);
  const radGlow = glowSprite(26, 'rgba(255,240,210,0.0)', 'rgba(255,220,140,0.0)');
  return { scene, sky, sk, S, C, hf, mf, follow(c) { sky.position.copy(c.position); sk.position.copy(c.position); } };
}
const look = (c, N, fov, target) => { const p = V(0, N.hf(0, 0) + 1.6, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.clone().add(target)); N.follow(c); };

// ---------- the moonlit Christmas street (Blender: xmas_street.glb), from the Christmas Eve supermoon Short ----------
async function street({ moonAlt = 6, moonAz = 0, exposure = 1.25, glowCol = [0.1, 0.07, 0.045], moonGlow = 1.0, hemi = 1.5, stars = 0.55 } = {}) {
  const scene = new THREE.Scene();
  const mDir = V(Math.sin(moonAz * deg) * Math.cos(moonAlt * deg), Math.sin(moonAlt * deg), -Math.cos(moonAz * deg) * Math.cos(moonAlt * deg));
  const sky = WK.duskSky({ sunDir: mDir, zen: [0.0025, 0.005, 0.015], hor: [0.013, 0.02, 0.042], away: [0.009, 0.013, 0.03], glow: 0.0, clouds: 0.0, cloudCol: [0.06, 0.07, 0.1], stars });
  sky.material.fragmentShader = sky.material.fragmentShader.replace('gl_FragColor = vec4(col, 1.0);', `float cm = max(dot(d, normalize(sunDir)), 0.0);
        col += (vec3(0.05, 0.065, 0.1) * pow(cm, 40.0) * 0.5 + vec3(0.2, 0.22, 0.27) * pow(cm, 4000.0) * 0.4) * ${moonGlow.toFixed(3)};
        col += vec3(${glowCol.join(',')}) * exp(-alt * 22.0) * 0.18;
        gl_FragColor = vec4(col, 1.0);`);
  scene.add(sky);
  const L = await WK.loadLand('assets/xmas_street.glb', { matHook: (n, m) => {
    if (/^xmas_/.test(n)) { m.emissiveIntensity = 2.6; return true; }
    if (/^cane_/.test(n)) { m.emissiveIntensity = 0.55; return true; }
    if (n === 'window_glow') { m.emissiveIntensity = 1.25; return true; }
    if (n === 'window_dim') { m.emissiveIntensity = 0.9; return true; }
    if (n === 'lamp_light') { m.emissiveIntensity = 1.2; return true; }
    if (n === 'road_wet') { m.roughness = 0.28; m.metalness = 0.1; return true; }
    return false;
  } });
  scene.add(L.root);
  const pm = WK.snowify(new THREE.MeshStandardMaterial(), { sparkle: 0.6, bump: 0.7 });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000, 1, 1), pm); pl.rotation.x = -Math.PI / 2; pl.position.set(0, -0.25, 3000 + 55); pl.receiveShadow = true; scene.add(pl);
  const pl2 = pl.clone(); pl2.position.set(0, -0.3, -3000 - 380); scene.add(pl2);
  const moonL = new THREE.DirectionalLight(0xb9c9ff, 0.55); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 2048);
  const sc = moonL.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 1200; moonL.shadow.bias = -0.0005; moonL.shadow.normalBias = 0.05;
  moonL.target.position.set(0, 0, -20); moonL.position.copy(moonL.target.position).addScaledVector(mDir, 500); scene.add(moonL, moonL.target);
  scene.add(new THREE.HemisphereLight(0x5a74c0, 0x262838, hemi));
  const houses = [[-24, -22], [-8, -21], [12, -22], [29, -21.5], [-41, -22], [46, -22]];
  const cols = [0xffb070, 0xff8a60, 0xffc890, 0xff9f70, 0xffd0a0, 0xffa080];
  houses.forEach(([x, z], i) => { const p = new THREE.PointLight(cols[i], 45, 18, 2); p.position.set(x, 3.0, z + 7.5); scene.add(p); });
  for (const lx of [-50, -16, 3.5, 21, 55]) { const p = new THREE.PointLight(0xffc58a, 10, 14, 2); p.position.set(lx, 3.4, -9); scene.add(p); }
  scene.fog = new THREE.FogExp2(0x0b1020, 0.0016);
  WK.snowU.sunV.value.copy(mDir); WK.snowU.sheen.value = 0.25; WK.snowU.glint.value.setRGB(0.75, 0.82, 1.0);
  return { scene, L, mDir, sky, exposure };
}
async function moonMat({ tint = [1, 1, 1], bright = 1.6, relief = 1.0 } = {}) {
  const map = await E.tex('tex/moon.jpg'); map.anisotropy = 16;
  const uni = { map: { value: map }, tint: { value: new THREE.Vector3(...tint) }, bright: { value: bright }, relief: { value: relief }, L: { value: new THREE.Vector3(0.35, 0.05, 1).normalize() } };
  return new THREE.ShaderMaterial({ uniforms: uni, fog: false,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vWN; void main(){ vUv = uv; vN = normalize(normalMatrix*normal); vWN = normalize(mat3(modelMatrix)*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tint, L; uniform float bright, relief; varying vec2 vUv; varying vec3 vN, vV, vWN;
      float lum(vec2 u){ return dot(texture2D(map, u).rgb, vec3(0.3,0.59,0.11)); }
      void main(){ vec3 a = pow(texture2D(map, vUv).rgb, vec3(2.2)); vec2 e = vec2(1.0/4096.0, 1.0/2048.0) * 1.5;
        float gx = lum(vUv + vec2(e.x,0.)) - lum(vUv - vec2(e.x,0.)); float gy = lum(vUv + vec2(0.,e.y)) - lum(vUv - vec2(0.,e.y));
        float mu = max(dot(normalize(vN), normalize(vV)), 0.0); float limb = 0.78 + 0.22 * pow(mu, 0.35);
        float shade = limb * (1.0 + relief * (gx * 1.2 - gy * 0.8) * (0.3 + 0.7 * (1.0 - mu)));
        gl_FragColor = vec4(a * shade * bright * tint, 1.0); }` });
}
async function makeMoon(radius, opt = {}) {
  const g = new THREE.SphereGeometry(radius, 192, 128); g.rotateY(-Math.PI / 2);
  const mesh = new THREE.Mesh(g, await moonMat(opt)); mesh.renderOrder = -5;
  const grp = new THREE.Group(); grp.add(mesh);
  const halo = glowSprite(radius * (opt.halo || 7), opt.haloIn || 'rgba(255,248,230,0.55)', opt.haloMid || 'rgba(190,205,255,0.12)'); halo.material.fog = false; halo.renderOrder = -6; grp.add(halo);
  grp.userData = { mesh, halo, face: (p) => mesh.lookAt(p) };
  return grp;
}
function dotTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

export async function config(caps) {
  const T = K.finder(caps);
  const tCalled = T('ursids.'), tPeaks = T('it peaks'), tDec = T('of december 21st'), tLong = T('longest'), tCold = T("it's cold"), tBusy = T('busy with'), tNormal = T('on a normal'), t510 = T('5 to'), tThat = T("that's it."),
    tBut = T("but here's"), tOff = T('goes off.'), t45 = T('1945'), t86 = T('1986'), t100 = T('hundred an hour.'), tLast = T('and just last'), t5x = T('5 times'), tNobody = T("nobody's predicting"), tFun = T('the fun'), tNever = T('you never'),
    tCooler = T('and it gets cooler.'), tDust = T('these meteors'), tComet = T('from a comet'), tTuttle = T('called tuttle'), t13 = T('sun every 13'), tSeem = T('they seem'), tDipper = T('the little dipper.'), tNevSet = T('the sky never'), tAll = T('all night long.'),
    tCatch = T('one catch.'), tMoon = T("the moon's"), tBright = T('so only the'), tBundle = T('bundle up'), tNorth = T('look north'), tTell = T('and tell me'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const BOXES = [0];
  const B = (x) => { BOXES.push(+x.toFixed(3)); return x; };
  const shots = [];
  const centerOn = (N, raDec, off = V(0, 0, 0)) => N.C.dir(...raDec).multiplyScalar(10).add(off);

  // A + B. Hook: frosty hillside facing north, meteors streaking out of the Little Dipper; name + peak night
  const bUrs = B(tCalled - 0.05), bPeak = B(tDec - 0.05);
  shots.push({ t0: 0, t1: tCold - 0.1, build: async () => {
    const N = await northSky({ radAlt: 38, roll: 0.3 }); const c = cam(62);
    const list = G.meteorList({ t0: -0.4, t1: 13, rate: 0.9, seed: 7, bright: 1.15, minD: 6, maxD: 40, lenK: 1.1 });
    list.push({ t0: 0.35, dur: 0.95, d0: 9, len: 30, phi: -2.4, col: [1, 0.95, 0.75], b: 1.7, w: 2.4, flare: 0.7 }, { t0: 2.3, dur: 0.8, d0: 12, len: 24, phi: -0.6, col: [0.75, 0.9, 1], b: 1.4, w: 2.0 }, { t0: 7.6, dur: 0.9, d0: 10, len: 28, phi: -1.9, col: [1, 0.92, 0.6], b: 1.6, w: 2.2, flare: 0.6 });
    return { scene: N.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); look(c, N, lerp(64, 56, k), centerOn(N, [205, 72], V(0, lerp(-1.5, -0.9, k), 0))); N.mf.userData.update(list, t, c.position); },
      overlay(ctx, lt, dur, t) {
        const pr = K.projectSky(N.C.dir(...RAD), c);
        K.constLines(ctx, c, N.S.userData.pos, UMI_L, ramp(t, tCalled, tCalled + 0.5) * 0.8);
        tag(ctx, 'The Ursids', W / 2, 1110, ramp(t, bUrs, bUrs + 0.3) * (1 - ramp(t, tLong - 0.3, tLong - 0.1)), { size: 56, pop: pop(t, bUrs), sub: 'December meteor shower' });
        const aD = ramp(t, bPeak, bPeak + 0.3);
        panel(ctx, 170, 470, 740, 150, aD, null);
        txt(ctx, 'PEAK: night of Dec 21', W / 2, 520, { size: 44, a: aD, weight: 800 });
        txt(ctx, 'into the morning of Dec 22', W / 2, 578, { size: 30, a: aD, color: 'rgba(220,228,255,0.9)' });
        bigText(ctx, 'LONGEST NIGHT', W / 2, 1000, { size: 120, color: GOLD, alpha: ramp(t, tLong - 0.05, tLong + 0.15), pop: pop(t, tLong - 0.05), glow: GLOW });
        credit(ctx, 'Illustration · northern sky, before dawn');
      } };
  } });

  // C. Cold + Christmas: snowy street of lights
  const bXmas = B(tBusy - 0.05);
  shots.push({ t0: tCold - 0.1, t1: tNormal - 0.1, build: async () => {
    const S = await street({ moonAlt: 32, moonAz: 160, exposure: 1.0, moonGlow: 0.0, stars: 0.9 }); const c = cam(30, 0.1, 9000);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.45, 0.7], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-8, 2, k), 1.7, lerp(52, 44, k)); c.lookAt(lerp(-6, 3, k), lerp(5.5, 6.0, k), -22); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, "IT'S COLD", W / 2, 1060, { size: 130, color: '#9FD4FF', alpha: ramp(t, tCold - 0.05, tCold + 0.15) * (1 - ramp(t, bXmas - 0.25, bXmas - 0.05)), pop: pop(t, tCold - 0.05), glow: 'rgba(120,190,255,0.5)' });
        tag(ctx, '…and everyone’s busy with Christmas', W / 2, 1090, ramp(t, bXmas, bXmas + 0.3), { size: 40, pop: pop(t, bXmas) });
        credit(ctx, 'Illustration');
      } };
  } });

  // D. A normal year: 5-10 an hour (a lonely meteor or two)
  shots.push({ t0: tNormal - 0.1, t1: tBut - 0.1, build: async () => {
    const N = await northSky({ radAlt: 36, roll: 0.3, seed: 8 }); const c = cam(60);
    const list = [{ t0: tNormal + 1.2, dur: 0.8, d0: 14, len: 22, phi: -2.2, col: [1, 0.95, 0.8], b: 1.3, w: 1.8 }, { t0: tNormal + 3.6, dur: 0.6, d0: 10, len: 16, phi: -0.8, col: [0.8, 0.9, 1], b: 0.9, w: 1.4 }];
    return { scene: N.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); look(c, N, lerp(58, 54, k), centerOn(N, [210, 70], V(lerp(-0.6, 0.4, k), -1.3, 0))); N.mf.userData.update(list, t, c.position); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, t510 - 0.15, t510 + 0.1);
        bigText(ctx, '5–10', W / 2, 940, { size: 190, color: '#fff', alpha: a, pop: pop(t, t510 - 0.15) });
        txt(ctx, 'METEORS AN HOUR', W / 2, 1075, { size: 56, a: ramp(t, t510 + 0.6, t510 + 0.9), font: 'Anton', color: GOLD });
        txt(ctx, 'under dark skies', W / 2, 1140, { size: 30, a: ramp(t, t510 + 0.9, t510 + 1.2), color: 'rgba(220,228,255,0.85)' });
        credit(ctx, 'Illustration');
      } };
  } });

  // E. ...but sometimes it goes off: 1945, 1986 ~100/hr; 2025 ~5x normal
  const bLast = B(tLast - 0.05);
  shots.push({ t0: tBut - 0.1, t1: tNobody - 0.1, build: async () => {
    const N = await northSky({ radAlt: 42, roll: 0.25, seed: 4, mw: 0.7 }); const c = cam(70);
    const storm = G.meteorList({ t0: tOff - 0.3, t1: tLast - 0.2, rate: 7.0, seed: 21, bright: 1.25, minD: 4, maxD: 48, lenK: 1.15 });
    const mid = G.meteorList({ t0: tLast - 0.2, t1: tNobody + 0.5, rate: 2.2, seed: 22, bright: 1.1, minD: 5, maxD: 42 });
    const list = [...storm, ...mid];
    return { scene: N.scene, camera: c, bloom: [0.85, 0.45, 0.42], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); look(c, N, lerp(72, 62, k), centerOn(N, RAD, V(0, lerp(-1.8, -1.0, k), 0))); N.mf.userData.update(list, t, c.position); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'IT GOES OFF', W / 2, 1000, { size: 130, color: GOLD, alpha: ramp(t, tOff - 0.1, tOff + 0.1) * (1 - ramp(t, t45 - 0.25, t45 - 0.05)), pop: pop(t, tOff - 0.1), glow: GLOW });
        const aY = ramp(t, t45 - 0.1, t45 + 0.1) * (1 - ramp(t, bLast - 0.25, bLast - 0.05));
        bigText(ctx, '1945', W / 2 - 220, 900, { size: 120, color: '#fff', alpha: aY, pop: pop(t, t45 - 0.1) });
        bigText(ctx, '1986', W / 2 + 220, 900, { size: 120, color: '#fff', alpha: aY * ramp(t, t86 - 0.1, t86 + 0.1), pop: pop(t, t86 - 0.1) });
        bigText(ctx, '~100 AN HOUR', W / 2, 1060, { size: 120, color: GOLD, alpha: aY * ramp(t, t100 - 0.15, t100 + 0.05), pop: pop(t, t100 - 0.15), glow: GLOW });
        tag(ctx, 'Last year (2025)', W / 2, 930, ramp(t, bLast, bLast + 0.3), { size: 44, pop: pop(t, bLast) });
        bigText(ctx, '~5× NORMAL', W / 2, 1070, { size: 130, color: GOLD, alpha: ramp(t, t5x - 0.1, t5x + 0.1), pop: pop(t, t5x - 0.1), glow: GLOW });
        tag(ctx, 'for a little while', W / 2, 1180, ramp(t, t5x + 1.4, t5x + 1.7), { size: 32, bg: 'rgba(8,12,30,0.55)' });
        credit(ctx, 'Illustration · not a real count');
      } };
  } });

  // F. Nobody predicts an outburst this year... but you never know
  const bPred = B(tNobody + 0.1);
  shots.push({ t0: tNobody - 0.1, t1: tCooler - 0.1, build: async () => {
    const N = await northSky({ radAlt: 30, roll: 0.3, seed: 11, forestN: 220 }); const c = cam(52);
    const list = [{ t0: tNever + 0.3, dur: 0.9, d0: 14, len: 26, phi: -1.6, col: [1, 0.93, 0.7], b: 1.6, w: 2.2, flare: 0.65 }, { t0: tFun - 0.2, dur: 0.6, d0: 20, len: 14, phi: -0.4, col: [0.8, 0.9, 1], b: 0.9, w: 1.3 }];
    return { scene: N.scene, camera: c, bloom: [0.8, 0.45, 0.45], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); const y = N.hf(0, 6) + 1.6; c.position.set(lerp(0.5, -0.5, k), y, 6); c.lookAt(c.position.clone().add(centerOn(N, [215, 72], V(0, -0.5, 0)))); N.follow(c); N.mf.userData.update(list, t, c.position); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'No outburst predicted for 2026', W / 2, 1020, ramp(t, bPred, bPred + 0.3) * (1 - ramp(t, tNever - 0.3, tNever - 0.1)), { size: 40, pop: pop(t, bPred) });
        bigText(ctx, 'BUT YOU NEVER KNOW', W / 2, 1040, { size: 100, color: GOLD, alpha: ramp(t, tNever - 0.05, tNever + 0.15), pop: pop(t, tNever - 0.05), glow: GLOW });
        credit(ctx, 'Illustration');
      } };
  } });

  // G. The source: comet 8P/Tuttle shedding dust, loops around the Sun every 13.6 years
  const bTut = B(tTuttle - 0.05);
  shots.push({ t0: tCooler - 0.1, t1: tSeem - 0.1, build: async () => {
    const scene = new THREE.Scene(); const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = 0.85; scene.add(L.mesh);
    const nuc = await getGltf('assets/comet_nucleus.glb'); nuc.scale.setScalar(0.45); nuc.traverse((o) => { if (o.isMesh) { o.material.vertexColors = false; o.material.color.setRGB(0.14, 0.13, 0.12); o.material.roughness = 0.95; } }); scene.add(nuc);
    const sunD = V(0.55, 0.7, 0.45).normalize(); const anti = sunD.clone().negate();
    const sun = new THREE.DirectionalLight(0xfff1dc, 4.0); sun.position.copy(sunD).multiplyScalar(10); scene.add(sun); scene.add(new THREE.AmbientLight(0x30364a, 0.15));
    scene.add(glowSprite(4.5, 'rgba(210,235,255,0.75)', 'rgba(120,190,255,0.18)')); scene.add(glowSprite(1.4, 'rgba(255,255,255,0.8)', 'rgba(200,230,255,0.35)'));
    const tx = dotTex(); const r = E.rng(5); const side = V(0, 0, 1).cross(anti).normalize(); const up2 = anti.clone().cross(side).normalize();
    const mk = (n, f, color, size, op) => { const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set(f(r(), r(), r(), r()), i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: tx, color, size, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(pts); return pts; };
    const gauss = (a, b) => Math.sqrt(-2 * Math.log(a + 1e-6)) * Math.cos(6.283 * b);
    mk(60000, (a, b, c2, d) => { const s = Math.pow(a, 1.4) * 30; const curve = s * s * 0.01; const spread = 0.12 + s * 0.09; const p = anti.clone().multiplyScalar(s).addScaledVector(side, curve * 3 + gauss(b, d) * spread * 0.6).addScaledVector(up2, gauss(c2, b) * spread * 0.25); return [p.x, p.y, p.z]; }, 0xfff0d6, 0.05, 0.18);
    mk(25000, (a, b, c2, d) => { const s = Math.pow(a, 1.2) * 38; const spread = 0.04 + s * 0.018; const p = anti.clone().multiplyScalar(s).addScaledVector(side, -0.4 * s * 0.02 + gauss(b, d) * spread * 0.5).addScaledVector(up2, gauss(c2, d) * spread * 0.5); return [p.x, p.y, p.z]; }, 0x7fb6ff, 0.04, 0.22);
    // the dust trail left behind along the orbit (what Earth runs into)
    mk(40000, (a, b, c2, d) => { const s = (a - 0.5) * 60; const p = side.clone().multiplyScalar(s).addScaledVector(up2, gauss(b, c2) * 0.5 - 1.6).addScaledVector(anti, gauss(c2, d) * 0.5 + 3); return [p.x, p.y, p.z]; }, 0xffd9a0, 0.035, 0.28);
    mk(3000, (a, b, c2) => { const s = 0.4 + a * 1.6; const dd = sunD.clone().addScaledVector(side, (b - 0.5) * 0.6).addScaledVector(up2, (c2 - 0.5) * 0.6).normalize(); const p = dd.multiplyScalar(s); return [p.x, p.y, p.z]; }, 0xe8f4ff, 0.03, 0.35);
    for (let i = 0; i < 14; i++) { const s = 1 + i * 2.0; const g2 = glowSprite(1.6 + i * 0.5, 'rgba(255,240,215,0.10)', 'rgba(255,230,200,0.05)'); g2.position.copy(anti).multiplyScalar(s).addScaledVector(side, s * s * 0.01 * 3); scene.add(g2); }
    const c = cam(42);
    return { scene, camera: c, bloom: [0.7, 0.55, 0.45], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(2.6, 1.6, k), lerp(1.6, 1.0, k), lerp(12.5, 10.5, k)); c.lookAt(-0.9, -2.3, 0); L.mesh.position.copy(c.position); nuc.rotation.set(0.2, lt * 0.25, 0.1); },
      overlay(ctx, lt, dur, t) {
        illus(ctx, 1);
        tag(ctx, 'Ursid meteors = comet dust', W / 2, 1110, ramp(t, tDust, tDust + 0.3) * (1 - ramp(t, bTut - 0.3, bTut - 0.1)), { size: 40 });
        tag(ctx, 'Comet 8P/Tuttle', W / 2, 1080, ramp(t, bTut, bTut + 0.3), { size: 52, pop: pop(t, bTut), sub: 'sheds dust as the Sun warms it' });
        bigText(ctx, 'EVERY 13.6 YEARS', W / 2, 1230, { size: 96, color: GOLD, alpha: ramp(t, t13 - 0.1, t13 + 0.1), pop: pop(t, t13 - 0.1), glow: GLOW });
      } };
  } });

  // H. Where to look: the radiant beside the Little Dipper; circumpolar, so it's up all night
  const bRad = B(tDipper - 0.05);
  shots.push({ t0: tSeem - 0.1, t1: tCatch - 0.1, build: async () => {
    const N = await northSky({ radAlt: 40, roll: 0.3, seed: 6 }); const c = cam(56);
    const list = G.meteorList({ t0: tSeem, t1: tCatch + 0.5, rate: 1.6, seed: 31, bright: 1.15, minD: 4, maxD: 34, lenK: 1.0 });
    return { scene: N.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); look(c, N, lerp(60, 46, k), centerOn(N, [lerp(205, 200, k), lerp(74, 79, k)], V(0, lerp(-1.0, 0.2, k), 0))); N.mf.userData.update(list, t, c.position); },
      overlay(ctx, lt, dur, t) {
        const P = N.S.userData.pos; const pr = K.projectSky(N.C.dir(...RAD), c); const pp = K.projectSky(P.Polaris, c); const pk = K.projectSky(P.Kochab, c);
        K.constLines(ctx, c, P, UMI_L, ramp(t, tSeem + 0.6, tSeem + 1.2));
        K.ring(ctx, pr, 56 + 5 * Math.sin(t * 4), ramp(t, bRad - 0.2, bRad + 0.1), GOLD, [10, 8]);
        tag(ctx, 'Radiant', pr.x, pr.y + 100, ramp(t, bRad, bRad + 0.3) * (1 - ramp(t, tNevSet - 0.4, tNevSet - 0.1)), { size: 34, pop: pop(t, bRad), sub: 'next to the Little Dipper' });
        tag(ctx, 'Kochab', pk.x + 110, pk.y - 10, ramp(t, bRad + 0.6, bRad + 0.9) * (1 - ramp(t, tNevSet - 0.4, tNevSet - 0.1)), { size: 26, bg: 'rgba(8,12,30,0.55)' });
        tag(ctx, 'Polaris', pp.x, pp.y - 60, ramp(t, tSeem + 1.0, tSeem + 1.3), { size: 28, bg: 'rgba(8,12,30,0.55)' });
        // circumpolar: a curved arrow circling the North Star
        const aC = ramp(t, tNevSet - 0.1, tNevSet + 0.3);
        if (aC > 0.01) { const R = Math.hypot(pr.x - pp.x, pr.y - pp.y) * 1.05; const a0 = Math.atan2(pr.y - pp.y, pr.x - pp.x); const sweep = 1.7 * ease((t - tNevSet + 0.1) / 1.4);
          ctx.save(); ctx.globalAlpha = aC; ctx.strokeStyle = 'rgba(160,210,255,0.9)'; ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.shadowColor = 'rgba(120,190,255,0.8)'; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(pp.x, pp.y, R, a0 - sweep, a0); ctx.stroke(); ctx.setLineDash([]);
          const ea = a0 - sweep; const hx = pp.x + Math.cos(ea) * R, hy = pp.y + Math.sin(ea) * R; const tx2 = Math.sin(ea), ty2 = -Math.cos(ea);
          ctx.fillStyle = 'rgba(160,210,255,0.95)'; ctx.beginPath(); ctx.moveTo(hx - tx2 * 22, hy - ty2 * 22); ctx.lineTo(hx + ty2 * 13, hy - tx2 * 13); ctx.lineTo(hx - ty2 * 13, hy + tx2 * 13); ctx.fill(); ctx.restore(); }
        bigText(ctx, 'NEVER SETS', W / 2, 1185, { size: 120, color: '#9FD4FF', alpha: ramp(t, tNevSet - 0.05, tNevSet + 0.15) * (1 - ramp(t, tAll - 0.25, tAll - 0.05)), pop: pop(t, tNevSet - 0.05), glow: 'rgba(120,190,255,0.5)' });
        bigText(ctx, 'UP ALL NIGHT', W / 2, 1185, { size: 120, color: GOLD, alpha: ramp(t, tAll - 0.05, tAll + 0.15), pop: pop(t, tAll - 0.05), glow: GLOW });
        credit(ctx, 'Illustration · looking north');
      } };
  } });

  // I. One catch: a nearly full Moon over the snowy street washes out the faint ones
  const bMoon = B(tMoon - 0.05);
  shots.push({ t0: tCatch - 0.1, t1: tBundle - 0.1, build: async () => {
    const S = await street({ moonAlt: 3.4, moonAz: 1.0, exposure: 1.0, moonGlow: 0.3, stars: 0.2 }); const c = cam(6.4, 5, 9000);
    const moon = await makeMoon(7000 * Math.tan(0.279 * deg), { bright: 7.5, tint: [1.0, 0.93, 0.8], halo: 4.5 }); S.scene.add(moon);
    return { scene: S.scene, camera: c, bloom: [0.45, 0.45, 0.75], exposure: S.exposure,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-1.5, 1.5, k) - 2, 1.7, 260 - lt * 1.5); c.lookAt(lerp(-1.4, 1.2, k), lerp(12.4, 13.4, k), -22); moon.position.copy(S.mDir).multiplyScalar(7000).add(c.position); moon.position.y += lt * 1.6; moon.userData.face(c.position); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Nearly full Moon', W / 2, 1050, ramp(t, bMoon, bMoon + 0.3) * (1 - ramp(t, tBright - 0.3, tBright - 0.1)), { size: 48, pop: pop(t, bMoon), sub: 'full on Dec 23 (US)' });
        bigText(ctx, 'ONLY THE BRIGHTEST', W / 2, 1060, { size: 104, color: GOLD, alpha: ramp(t, tBright - 0.05, tBright + 0.15), pop: pop(t, tBright - 0.05), glow: GLOW });
        credit(ctx, 'Illustration');
      } };
  } });

  // J. Ending: bundle up, face north on the 21st
  const bLook = B(tNorth - 0.05);
  shots.push({ t0: tBundle - 0.1, t1: tEnd, build: async () => {
    const N = await northSky({ radAlt: 34, roll: 0.3, seed: 9, mw: 0.45, stars: 0.75, glowCol: [0.1, 0.12, 0.18] }); const c = cam(64);
    const list = G.meteorList({ t0: tBundle, t1: tEnd + 1, rate: 1.1, seed: 41, bright: 1.3, minD: 6, maxD: 36 });
    list.push({ t0: tTell + 0.1, dur: 1.0, d0: 10, len: 30, phi: -2.0, col: [1, 0.95, 0.75], b: 1.8, w: 2.5, flare: 0.7 });
    return { scene: N.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); const z = lerp(8, 3, k); const y = N.hf(0, z) + 1.6; c.position.set(0, y, z); c.lookAt(c.position.clone().add(centerOn(N, [212, 70], V(0, lerp(-0.7, -0.2, k), 0)))); N.follow(c); N.mf.userData.update(list, t, c.position); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, bLook, bLook + 0.3);
        panel(ctx, 190, 930, 700, 170, a, null);
        txt(ctx, 'LOOK NORTH', W / 2, 990, { size: 64, a, font: 'Anton', color: GOLD });
        txt(ctx, 'night of Dec 21 · best before dawn', W / 2, 1060, { size: 30, a, color: 'rgba(220,228,255,0.9)' });
        credit(ctx, 'Illustration');
      } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'The meteor shower\n*almost nobody watches*', xfade: 0.3 };
}
