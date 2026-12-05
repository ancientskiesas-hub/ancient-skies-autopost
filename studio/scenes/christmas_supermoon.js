import * as E from '../engine.js';
import { at } from './common.js';
import { lensSky, glowSprite, tag } from './space_kit.js';
import * as WK from './winter_kit.js';
import { Water } from 'three/addons/objects/Water.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'christmas_supermoon';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const YEL = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
const deg = Math.PI / 180;
const MOON_ANG_R = 0.279 * deg; // angular radius at ~356,740 km
function cam(fov = 40, near = 0.1, far = 9000) { return new THREE.PerspectiveCamera(fov, E.W / E.H, near, far); }
const illus = (ctx, a, y = 1000) => label(ctx, 'ILLUSTRATION', 60, y, { size: 24, align: 'left', alpha: a, bg: 'rgba(0,0,0,0.55)', border: 'rgba(255,255,255,0.4)', pad: 14 });
function txt(ctx, s, x, y, { size = 30, color = '#fff', a = 1, align = 'center', weight = 700, font = 'Inter' } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.font = font === 'Anton' ? `${size}px Anton` : `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore();
}
function panel(ctx, x, y, w, h, a, head = null, headCol = 'rgba(255,90,90,0.88)') {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, 26); ctx.fillStyle = 'rgba(6,8,24,0.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  if (head) { E.roundRect(ctx, x, y, w, 66, 26); ctx.fillStyle = headCol; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 32px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(head, x + w / 2, y + 35); }
  ctx.restore();
}

// ---------- the Moon: real albedo map (tex/moon.jpg), crisp relief, faces the camera ----------
async function moonMat({ tint = [1, 1, 1], bright = 1.6, relief = 1.0, phaseDir = null } = {}) {
  const map = await E.tex('tex/moon.jpg'); map.anisotropy = 16;
  const uni = { map: { value: map }, tint: { value: new THREE.Vector3(...tint) }, bright: { value: bright }, relief: { value: relief }, L: { value: phaseDir ? phaseDir.clone() : new THREE.Vector3(0, 0, 1) }, useL: { value: phaseDir ? 1 : 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, fog: false,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vWN; void main(){ vUv = uv; vN = normalize(normalMatrix*normal); vWN = normalize(mat3(modelMatrix)*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tint, L; uniform float bright, relief, useL; varying vec2 vUv; varying vec3 vN, vV, vWN;
      float lum(vec2 u){ return dot(texture2D(map, u).rgb, vec3(0.3,0.59,0.11)); }
      void main(){
        vec3 a = pow(texture2D(map, vUv).rgb, vec3(2.2));
        // relief from the albedo gradient (craters/ridges), strongest toward the limb like a real full Moon
        vec2 e = vec2(1.0/4096.0, 1.0/2048.0) * 1.5;
        float gx = lum(vUv + vec2(e.x,0.)) - lum(vUv - vec2(e.x,0.)); float gy = lum(vUv + vec2(0.,e.y)) - lum(vUv - vec2(0.,e.y));
        float mu = max(dot(normalize(vN), normalize(vV)), 0.0);
        float limb = 0.78 + 0.22 * pow(mu, 0.35);
        float shade = limb * (1.0 + relief * (gx * 1.2 - gy * 0.8) * (0.3 + 0.7 * (1.0 - mu)));
        if (useL > 0.5) shade *= smoothstep(-0.03, 0.12, dot(normalize(vWN), normalize(L)));
        gl_FragColor = vec4(a * shade * bright * tint, 1.0);
      }` });
  return m;
}
async function makeMoon(radius, opt = {}) {
  const g = new THREE.SphereGeometry(radius, 192, 128); g.rotateY(-Math.PI / 2); // u = 0.5 (near-side centre) faces +Z
  const mesh = new THREE.Mesh(g, await moonMat(opt)); mesh.renderOrder = -5;
  const grp = new THREE.Group(); grp.add(mesh);
  const halo = glowSprite(radius * (opt.halo || 7), opt.haloIn || 'rgba(255,248,230,0.55)', opt.haloMid || 'rgba(190,205,255,0.12)'); halo.material.fog = false; halo.renderOrder = -6; grp.add(halo);
  grp.userData = { mesh, halo };
  grp.userData.face = (camPos) => { mesh.lookAt(camPos); mesh.rotateZ(opt.roll || 0); };
  return grp;
}

// ---------- the moonlit Christmas street (Blender: xmas_street.glb) ----------
async function street({ moonAlt = 6, moonAz = 0, exposure = 1.25, extend = true, glowCol = [0.1, 0.07, 0.045], moonGlow = 1.0, hemi = 1.5 } = {}) {
  const scene = new THREE.Scene();
  const mDir = V(Math.sin(moonAz * deg) * Math.cos(moonAlt * deg), Math.sin(moonAlt * deg), -Math.cos(moonAz * deg) * Math.cos(moonAlt * deg));
  const sky = WK.duskSky({ sunDir: mDir, zen: [0.0025, 0.005, 0.015], hor: [0.013, 0.02, 0.042], away: [0.009, 0.013, 0.03], glow: 0.0, clouds: 0.0, cloudCol: [0.06, 0.07, 0.1], stars: 0.55 });
  // a broad moon-glow + town light-dome in the sky shader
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
    if (/^siding|paint|concrete|wreath|bow|door|brick|mailbox|iron|gutter/.test(n)) return false;
    return false;
  } });
  scene.add(L.root);
  if (extend) { // the snowy field running toward a distant camera
    const pm = WK.snowify(new THREE.MeshStandardMaterial(), { sparkle: 0.6, bump: 0.7 });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000, 1, 1), pm); pl.rotation.x = -Math.PI / 2; pl.position.set(0, -0.25, 3000 + 55); pl.receiveShadow = true; scene.add(pl);
    const pl2 = pl.clone(); pl2.position.set(0, -0.3, -3000 - 380); scene.add(pl2);
  }
  const moonL = new THREE.DirectionalLight(0xb9c9ff, 0.55); moonL.castShadow = true; moonL.shadow.mapSize.set(4096, 4096);
  const sc = moonL.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 1200; moonL.shadow.bias = -0.0005; moonL.shadow.normalBias = 0.05;
  moonL.target.position.set(0, 0, -20); moonL.position.copy(moonL.target.position).addScaledVector(mDir, 500); scene.add(moonL, moonL.target);
  scene.add(new THREE.HemisphereLight(0x5a74c0, 0x262838, hemi));
  // warm spill from porches / lamps / light strings
  const houses = [[-24, -22], [-8, -21], [12, -22], [29, -21.5], [-41, -22], [46, -22]];
  const cols = [0xffb070, 0xff8a60, 0xffc890, 0xff9f70, 0xffd0a0, 0xffa080];
  houses.forEach(([x, z], i) => { const p = new THREE.PointLight(cols[i], 45, 18, 2); p.position.set(x, 3.0, z + 7.5); scene.add(p); });
  for (const lx of [-50, -16, 3.5, 21, 55]) { const p = new THREE.PointLight(0xffc58a, 10, 14, 2); p.position.set(lx, 3.4, -9); scene.add(p); }
  scene.fog = new THREE.FogExp2(0x0b1020, 0.0016);
  WK.snowU.sunV.value.copy(mDir); WK.snowU.sheen.value = 0.25; WK.snowU.glint.value.setRGB(0.75, 0.82, 1.0);
  return { scene, L, mDir, sky, exposure, moonL };
}


// tileable ripple normal map (sum of integer-frequency waves) for three's Water
function waterNormals(N = 512) {
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); const img = x.createImageData(N, N); const r = E.rng(17);
  const waves = Array.from({ length: 28 }, () => { const kx = Math.round((r() - 0.5) * 24), ky = Math.round((r() - 0.5) * 24); const k = Math.hypot(kx, ky) || 1; return [kx, ky, r() * 6.28, 0.9 / Math.pow(k, 1.1)]; });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let dx = 0, dy = 0; const u = i / N * 6.2832, v = j / N * 6.2832;
    for (const [kx, ky, ph, a] of waves) { const cc = Math.cos(kx * u + ky * v + ph) * a; dx += kx * cc; dy += ky * cc; }
    const n = new THREE.Vector3(-dx * 0.08, -dy * 0.08, 1).normalize(); const o = (j * N + i) * 4; img.data[o] = (n.x * 0.5 + 0.5) * 255; img.data[o + 1] = (n.y * 0.5 + 0.5) * 255; img.data[o + 2] = (n.z * 0.5 + 0.5) * 255; img.data[o + 3] = 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------- moonlit shoreline at high tide (Blender: beach.glb) ----------
async function beachScene({ moonAlt = 9, moonAz = -8, level = 0.5 } = {}) {
  const scene = new THREE.Scene();
  const mDir = V(Math.sin(moonAz * deg) * Math.cos(moonAlt * deg), Math.sin(moonAlt * deg), -Math.cos(moonAz * deg) * Math.cos(moonAlt * deg));
  const sky = WK.duskSky({ sunDir: mDir, zen: [0.003, 0.006, 0.02], hor: [0.02, 0.03, 0.06], away: [0.012, 0.018, 0.04], glow: 0.0, clouds: 0.35, cloudCol: [0.1, 0.11, 0.15], stars: 0.5 });
  sky.material.fragmentShader = sky.material.fragmentShader.replace('gl_FragColor = vec4(col, 1.0);', `float cm = max(dot(d, normalize(sunDir)), 0.0); col += vec3(0.05, 0.065, 0.1) * pow(cm, 40.0) * 0.6 + vec3(0.2, 0.22, 0.27) * pow(cm, 4000.0) * 0.4; gl_FragColor = vec4(col, 1.0);`);
  scene.add(sky);
  const L = await WK.loadLand('assets/beach.glb', { snowAmt: 0, matHook: (n, m) => {
    if (n === 'sand_ground') { m.color.setRGB(0.55, 0.5, 0.42); m.roughness = 0.9; m.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 bP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n bP = (modelMatrix * vec4(transformed, 1.0)).xyz;'); sh.fragmentShader = 'varying vec3 bP;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float wet = 1.0 - smoothstep(${(level + 0.05).toFixed(2)}, ${(level + 0.6).toFixed(2)}, bP.y); diffuseColor.rgb *= mix(1.0, 0.45, wet); roughnessFactor = mix(roughnessFactor, 0.32, wet);
        float g = fract(sin(dot(floor(bP.xz * 40.0), vec2(12.9898, 78.233))) * 43758.5453); diffuseColor.rgb *= 0.9 + 0.2 * g;`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0.0, 0.6);'); }; m.needsUpdate = true; return true; }
    if (n === 'lamp_light') { m.emissiveIntensity = 1.4; return true; }
    if (/wood|rock|grass|fence/.test(n)) return true;
    return false;
  } });
  scene.add(L.root);
  const water = new Water(new THREE.PlaneGeometry(8000, 8000), { textureWidth: 1024, textureHeight: 1024, waterNormals: waterNormals(), sunDirection: mDir.clone(), sunColor: 0xe8ecff, waterColor: 0x03070e, distortionScale: 2.0, fog: false });
  water.rotation.x = -Math.PI / 2; water.position.y = level; water.material.uniforms.size.value = 2.4; scene.add(water);
  { const wm = water.material; wm.fragmentShader = wm.fragmentShader.replace('sunLight( surfaceNormal, eyeDirection, 100.0, 2.0, 0.5, diffuseLight, specularLight );', 'sunLight( surfaceNormal, eyeDirection, 900.0, 6.0, 0.5, diffuseLight, specularLight );').replace('( vec3( 0.1 ) + reflectionSample * 0.9 + reflectionSample * specularLight )', '( reflectionSample * 0.5 + specularLight )'); wm.needsUpdate = true; }
  // shore foam: bands of swash rolling up the beach and fading
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, lev: { value: level } },
    vertexShader: `varying vec3 wP; void main(){ vec4 w = modelMatrix*vec4(position,1.); wP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float t, lev; varying vec3 wP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        float shore = lev / 0.075; float dz = shore - wP.z; // metres seaward of the waterline
        float a = 0.0;
        for (int k = 0; k < 3; k++) { float ph = fract(t * 0.11 + float(k) / 3.0); float front = mix(22.0, -1.2, ph * ph * (3.0 - 2.0 * ph)) + (n2(vec2(wP.x * 0.08, float(k) * 7.0)) - 0.5) * 2.5;
          float band = exp(-pow((dz - front) / (0.18 + ph * 0.5), 2.0)) * (1.0 - ph * 0.6);
          float trail = smoothstep(front, front + 3.0 + ph * 4.0, dz) * (1.0 - smoothstep(front + 3.0, front + 9.0, dz)) * 0.35 * ph;
          a += (band + trail) * (0.55 + 0.45 * n2(wP.xz * vec2(1.6, 3.0) + float(k) * 3.1)); }
        a *= smoothstep(-1.5, -0.2, dz) * (1.0 - smoothstep(18.0, 26.0, dz));
        float lace = n2(wP.xz * 2.4 + t * 0.2) * n2(wP.xz * 5.1 - t * 0.1); a *= 0.5 + 0.9 * lace;
        gl_FragColor = vec4(vec3(0.55, 0.6, 0.72), clamp(a * 0.45, 0.0, 0.55)); }` });
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(400, 60, 1, 1), fm); foam.rotation.x = -Math.PI / 2; foam.position.set(0, level + 0.02, level / 0.075 - 22); scene.add(foam);
  const moonL = new THREE.DirectionalLight(0xc4d2ff, 0.6); moonL.castShadow = true; moonL.shadow.mapSize.set(4096, 4096); const sc = moonL.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 1200; moonL.shadow.bias = -0.0005; moonL.shadow.normalBias = 0.05;
  moonL.target.position.set(0, 0, -10); moonL.position.copy(moonL.target.position).addScaledVector(mDir, 500); scene.add(moonL, moonL.target);
  scene.add(new THREE.HemisphereLight(0x4a62a8, 0x2a2622, 1.0));
  for (let k = 0; k < 6; k++) { const p = new THREE.PointLight(0xffc080, 14, 14, 2); p.position.set(14 + 1.75, 7.2, -(2 + k * 16)); scene.add(p); }
  scene.fog = new THREE.FogExp2(0x0a0f1c, 0.0025);
  return { scene, L, mDir, water, foam: fm };
}

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const Wd = (w, after = -1) => { for (const c of caps) for (const x of c.words) if (x.t >= after && x.w.toLowerCase().replace(/[^a-z0-9'.:,%-]/g, '') === w) return x.t; throw new Error('word not found: ' + w); };
  const tClosest = T('is the closest'), t2018 = T('january 2018'), tCold = T("it's the cold"), tSuper = T('a supermoon'), tTurns = T('it turns full'), tEve = T('the evening of'), t23 = T('23rd'), tStill = T("so it'll"), tXmas = T('full on christmas'),
    tSpecial = T("but here's why"), tOrbit = T("the moon's orbit"), tCircle = T('a perfect circle'), tThis = T('and this time'), tHours = T('turns full just'), tPoint = T('before its closest'), tMiles = T('about 221'),
    tCompared = T('compared to'), tFar = T('moon at its farthest'), t14 = T('14%'), t30 = T('and 30%'),
    tHonest = T('honestly'), tNotice = T('your eye might'), tTrick = T("but here's the trick"), tRises = T('catch it right'), tHorizon = T('near the horizon'), tBigger = T('moon look way'), tSci = T('and scientists'),
    tOcean = T('it even reaches'), tClose = T('with the moon this'), tLined = T('close and lined'), tSun = T('with the sun'), tHigher = T('tides run'), tKing = Wd('king'), tInches = T('usually it'), tFew = T('few inches'),
    tStep = T('so on christmas'), tLook = T('step outside'), tAlmost = T("it's the closest full"), tNine = T('moon in almost'), tEnd = caps[caps.length - 1].t1 + 0.3;
  const shots = [];

  // shared: place a moon at true angular size at a given alt/az, far away
  async function skyMoon(scene, dir, dist, opt = {}) {
    const R = dist * Math.tan(MOON_ANG_R) * (opt.scale || 1);
    const m = await makeMoon(R, opt); m.position.copy(dir).multiplyScalar(dist); scene.add(m); return m;
  }

  // A. Hook: the full moon over a snowy street of Christmas lights (telephoto across a field)
  shots.push({ t0: 0, t1: tCold - 0.1, build: async () => {
    const S = await street({ moonAlt: 2.9, moonAz: 1.0, exposure: 1.0, moonGlow: 0.18 }); const c = cam(6.2, 5, 9000);
    const moon = await skyMoon(S.scene, S.mDir, 7000, { bright: 7.5, tint: [1.0, 0.93, 0.8], halo: 4 });
    const base = V(-2, 0, 260);
    return { scene: S.scene, camera: c, bloom: [0.4, 0.45, 0.75], exposure: S.exposure,
      update(lt, dur) { const k = ease(lt / 5); c.position.set(base.x + lerp(-1.5, 1.5, k), 1.7, base.z - lt * 1.5); c.lookAt(lerp(-1.4, 1.2, k), lerp(11.6, 12.4, k), -22); moon.position.copy(S.mDir).multiplyScalar(7000).add(c.position); moon.position.y += lt * 1.6; moon.userData.face(c.position); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'CLOSEST SINCE 2018', E.W / 2, 1110, { size: 104, color: YEL, alpha: ramp(t, t2018 - 0.1, t2018 + 0.15), pop: 0.85 + 0.15 * easeOut((t - t2018) / 0.3), glow: GLOW });
        tag(ctx, "This week's full moon", E.W / 2, 1110, ramp(t, 0.2, 0.5) * (1 - ramp(t, t2018 - 0.3, t2018 - 0.1)), { size: 44 });
      } };
  } });

  // B. Close-up: December's full "Cold Moon", a supermoon
  shots.push({ t0: tCold - 0.1, t1: tTurns - 0.1, build: async () => {
    const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.35; scene.add(LS.mesh);
    const moon = await makeMoon(1, { bright: 4.6, relief: 0.5, halo: 3.2, haloIn: 'rgba(255,248,230,0.35)', haloMid: 'rgba(170,190,255,0.08)', roll: 0 }); scene.add(moon);
    const c = cam(30, 0.05, 2000);
    return { scene, camera: c, bloom: [0.35, 0.5, 0.8], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(0.1, -0.05, k), lerp(-1.45, -1.38, k), lerp(13.0, 12.0, k)); c.lookAt(0, lerp(-1.45, -1.38, k), 0); LS.mesh.position.copy(c.position); moon.userData.face(c.position.clone().add(V(0.25, 0, 0))); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'December’s full moon: the “Cold Moon”', E.W / 2, 1060, ramp(t, tCold + 0.1, tCold + 0.4), { size: 40 });
        bigText(ctx, 'SUPERMOON', E.W / 2, 1185, { size: 130, color: YEL, alpha: ramp(t, tSuper + 0.05, tSuper + 0.3), pop: 0.85 + 0.15 * easeOut((t - tSuper) / 0.3), glow: GLOW });
      } };
  } });

  // C. When: full on the evening of Dec 23 (US), still looks full on Christmas Eve
  shots.push({ t0: tTurns - 0.1, t1: tSpecial - 0.1, build: async () => {
    const S = await street({ moonAlt: 6.9, moonAz: 0.6, exposure: 1.0, moonGlow: 0.25 }); const c = cam(10, 2, 9000);
    const moon = await skyMoon(S.scene, S.mDir, 7000, { bright: 7.0, tint: [1.0, 0.92, 0.78], halo: 2.6 });
    return { scene: S.scene, camera: c, bloom: [0.4, 0.45, 0.75], exposure: S.exposure,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-30, -24, k), 1.7, 170); c.lookAt(lerp(-22, -19, k), lerp(17.6, 18.0, k), -22); moon.position.copy(S.mDir).multiplyScalar(7000).add(c.position); moon.position.y += lt * 1.2; moon.userData.face(c.position); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tTurns + 0.1, tTurns + 0.4);
        panel(ctx, 120, 905, 840, 360, a, 'FULL MOON · DECEMBER 2026');
        txt(ctx, 'Wednesday, Dec 23', E.W / 2, 1020, { size: 44, a: a * ramp(t, tEve, tEve + 0.3), weight: 800 });
        txt(ctx, '8:28 PM ET · 7:28 PM CT', E.W / 2, 1092, { size: 60, color: YEL, a: a * ramp(t, t23 - 0.1, t23 + 0.2), font: 'Anton' });
        txt(ctx, '(01:28 UTC, Dec 24)', E.W / 2, 1150, { size: 28, a: a * ramp(t, t23 + 0.3, t23 + 0.6), color: 'rgba(220,228,255,0.85)' });
        txt(ctx, 'Christmas Eve: still looks full', E.W / 2, 1218, { size: 36, a: a * ramp(t, tXmas - 0.1, tXmas + 0.2), color: '#7CFF8A', weight: 800 });
      } };
  } });

  // D. The Moon's orbit is an ellipse: full moon just hours before perigee
  shots.push({ t0: tSpecial - 0.1, t1: tMiles - 0.1, build: async () => {
    const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.55; scene.add(LS.mesh);
    const ea = await E.earth({ radius: 0.5, hi: true }); scene.add(ea); ea.userData.uni.sunDir.value.set(0, 0, -1);
    const a = 3.2, e = 0.32; // exaggerated (real e ≈ 0.055)
    const orbit = (th) => { const r = a * (1 - e * e) / (1 + e * Math.cos(th)); return V(r * Math.sin(th), 0, r * Math.cos(th)); }; // perigee at +z (bottom of screen), Sun far toward -z
    const pts = Array.from({ length: 241 }, (_, i) => orbit(i / 240 * Math.PI * 2));
    const moon = await makeMoon(0.3, { bright: 4.5, halo: 3, haloIn: 'rgba(255,250,240,0.4)' }); scene.add(moon);
    const sunG = E.sunSprite(14); sunG.position.set(0, 0, -40); scene.add(sunG);
    // phase lighting on the diagram Moon: Sun toward -z
    
    const c = cam(38, 0.05, 2000);
    const th0 = -2.2, thFull = -0.18; // Moon reaches 'full' (opposite the Sun) just before perigee (th = 0)
    const thAt = (t) => t < tHours ? lerp(th0, thFull, ease((t - tSpecial) / (tHours - tSpecial))) : lerp(thFull, 0, ease((t - tHours) / (tPoint + 0.6 - tHours)));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, lerp(18.5, 17.8, k), lerp(6.6, 6.2, k)); c.lookAt(0, 0, lerp(0.45, 0.4, k)); LS.mesh.position.copy(c.position); ea.rotation.y = lt * 0.2;
        moon.position.copy(orbit(thAt(t))); moon.userData.face(moon.position.clone().add(V(0, 0, 0)).sub(V(0, -3, 0)).add(c.position.clone().sub(moon.position).multiplyScalar(0))); moon.userData.mesh.lookAt(c.position); },
      overlay(ctx, lt, dur, t) {
        const aO = ramp(t, tOrbit - 0.2, tOrbit + 0.4);
        ctx.save(); ctx.globalAlpha = aO; ctx.strokeStyle = 'rgba(160,190,255,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([3, 12]); ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((p, i) => { const q = project(p, c); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke(); ctx.restore();
        const pp = project(orbit(0), c), pa = project(orbit(Math.PI), c), pe = project(V(0, 0, 0), c), pm = project(moon.position, c);
        // sunlight from the top
        const al = ramp(t, tSpecial + 0.2, tSpecial + 0.6);
        tag(ctx, '↑ toward the Sun', 200, 300, al, { size: 28, color: '#FFD27A', bg: 'rgba(8,12,30,0.55)' });
        tag(ctx, 'Earth', pe.x + 140, pe.y, ramp(t, tSpecial + 0.2, tSpecial + 0.5), { size: 30 });
        const aP = ramp(t, tCircle, tCircle + 0.3);
        label(ctx, 'Perigee: closest', pp.x + 60, pp.y + 10, { size: 32, align: 'left', alpha: aP, border: 'rgba(255,216,77,0.8)' });
        label(ctx, 'Apogee: farthest', pa.x + 40, pa.y - 60, { size: 30, align: 'left', alpha: aP });
        tag(ctx, 'Orbit shape exaggerated', 210, 380, aO * 0.9, { size: 22, bg: 'rgba(0,0,0,0.5)', border: 'rgba(255,255,255,0.35)' });
        const aF = ramp(t, tHours, tHours + 0.3);
        label(ctx, 'Full moon · 01:28 UTC Dec 24', pm.x - 60, pm.y - 70, { size: 30, align: 'right', alpha: aF * (1 - ramp(t, tPoint - 0.2, tPoint + 0.1)), border: 'rgba(255,255,255,0.6)' });
        label(ctx, 'Closest point ~7 hours later', pm.x - 60, pm.y - 70, { size: 30, align: 'right', alpha: ramp(t, tPoint, tPoint + 0.3), color: YEL, border: 'rgba(255,216,77,0.8)', sub: 'perigee · 08:30 UTC Dec 24 · 221,667 mi' });
      } };
  } });

  // E. 221,667 miles: the full moon over Earth's night side
  shots.push({ t0: tMiles - 0.1, t1: tCompared - 0.1, build: async () => {
    const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.6; scene.add(LS.mesh);
    const ea = await E.earth({ radius: 1, hi: true, nightBoost: 1.0 }); ea.position.set(0, -1, 0); scene.add(ea); ea.userData.atm.visible = false;
    const mDir = V(0.0, 0.07, -1).normalize(); ea.userData.uni.sunDir.value.copy(mDir.clone().negate()); { const mm = ea.userData.mesh.material; mm.fragmentShader = mm.fragmentShader.replace('float lit = smoothstep(-0.12, 0.25, d);', 'float lit = smoothstep(-0.05, 0.08, d);').replace('nl + col*0.012', 'nl*1.3 + col*0.003').replace('c += vec3(0.25,0.5,1.0)*rim*(0.04+0.5*lit);', 'c += vec3(0.25,0.5,1.0)*rim*(0.003+0.5*lit);'); mm.needsUpdate = true; } ea.rotation.set(-0.9, 4.2, 0);
    const hm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
      vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vP; void main(){ vec3 C = vec3(0.,-1.,0.); vec3 d = normalize(vP - cameraPosition); float tc = dot(C - cameraPosition, d); float b = length(cameraPosition + d*tc - C); float h = b - 1.0; if (h < 0.0) discard;
        vec3 c = vec3(0.35,1.0,0.55) * exp(-pow((h-0.014)/0.0035, 2.0)) * 0.45 + vec3(0.25,0.5,1.0) * exp(-h/0.006) * 0.4; gl_FragColor = vec4(c, 1.0); }` });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.06, 160, 120), hm); halo.position.set(0, -1, 0); scene.add(halo);
    const c = cam(62, 0.001, 4000);
    const D = 2000; const moon = await makeMoon(D * Math.tan(MOON_ANG_R) * 4.0, { bright: 6.5, halo: 6 }); scene.add(moon);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, 0.16, 0); c.lookAt(c.position.clone().add(V(0, Math.tan(lerp(-17.5, -16.5, k) * deg), -1))); LS.mesh.position.copy(c.position); moon.position.copy(mDir).multiplyScalar(D).add(c.position); moon.userData.face(c.position); ea.rotation.y = 4.2 + lt * 0.004; },
      overlay(ctx, lt, dur, t) {
        const pm = project(moon.position, c);
        const a = ramp(t, tMiles + 0.1, tMiles + 0.4);
        E.line(ctx, { x: pm.x, y: 1000 }, { x: pm.x, y: pm.y + 70 }, { color: 'rgba(255,216,77,0.9)', width: 5, dash: [14, 12], alpha: a, prog: ease((t - tMiles) / 1.0) });
        bigText(ctx, '221,667 MILES', E.W / 2, 1080, { size: 112, color: YEL, alpha: ramp(t, tMiles + 0.2, tMiles + 0.5), pop: 0.85 + 0.15 * easeOut((t - tMiles - 0.2) / 0.3), glow: GLOW });
        tag(ctx, '356,740 km · center to center at perigee', E.W / 2, 1190, ramp(t, tMiles + 0.9, tMiles + 1.2), { size: 32 });
        illus(ctx, a, 1265);
      } };
  } });

  // F. Side by side: a micromoon (farthest) vs this supermoon
  shots.push({ t0: tCompared - 0.1, t1: tHonest - 0.1, build: async () => {
    const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.25; scene.add(LS.mesh);
    const r1 = 1.0, r2 = 1.14; // apparent diameter ratio ~1.14 (≈ 406,700 km vs 356,740 km)
    const mA = await makeMoon(r1, { bright: 6.0 / 1.3, halo: 2.6, haloIn: 'rgba(255,248,230,0.22)', haloMid: 'rgba(170,190,255,0.05)' }); const mB = await makeMoon(r2, { bright: 6.0, halo: 2.6, haloIn: 'rgba(255,248,230,0.32)', haloMid: 'rgba(170,190,255,0.07)' });
    mA.position.set(-1.22, 0, 0); mB.position.set(1.3, 0, 0); scene.add(mA, mB);
    const c = cam(30, 0.05, 2000);
    return { scene, camera: c, bloom: [0.35, 0.5, 0.8], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, -1.9, lerp(19.2, 18.4, k)); c.lookAt(0, -1.9, 0); LS.mesh.position.copy(c.position); mA.userData.face(c.position); mB.userData.face(c.position);
        const g = ramp(t, t14 - 0.1, t14 + 0.4); mB.scale.setScalar(lerp(1 / 1.14, 1, g)); mB.userData.mesh.material.uniforms.bright.value = lerp(6.0 / 1.3, 6.0, ramp(t, t30 - 0.1, t30 + 0.4)); },
      overlay(ctx, lt, dur, t) {
        const pa = project(mA.position, c), pb = project(mB.position, c);
        const ra = Math.abs(project(V(-1.22, 1, 0), c).y - pa.y), rb = Math.abs(project(V(1.3, 1.14, 0), c).y - pb.y);
        tag(ctx, 'Micromoon', pa.x, pa.y + ra + 70, ramp(t, tFar - 0.3, tFar), { size: 34, sub: 'full moon at its farthest', subColor: '#CFE3FF' });
        tag(ctx, 'This supermoon', pb.x, pb.y + rb * 1.0 + 70, ramp(t, tFar, tFar + 0.3), { size: 34, sub: 'Dec 23–24, 2026', border: 'rgba(255,216,77,0.8)' });
        bigText(ctx, '~14% BIGGER', E.W / 2, 1100, { size: 100, color: YEL, alpha: ramp(t, t14 - 0.05, t14 + 0.2), pop: 0.85 + 0.15 * easeOut((t - t14) / 0.25), glow: GLOW });
        bigText(ctx, '~30% BRIGHTER', E.W / 2, 1215, { size: 100, color: '#FFFFFF', alpha: ramp(t, t30 - 0.05, t30 + 0.2), pop: 0.85 + 0.15 * easeOut((t - t30) / 0.25), glow: 'rgba(255,255,255,0.45)' });
      } };
  } });

  // G. Up high it looks ordinary: wide street view, small Moon
  shots.push({ t0: tHonest - 0.1, t1: tRises - 0.3, build: async () => {
    const S = await street({ moonAlt: 32, moonAz: 6, exposure: 1.1 }); const c = cam(52, 0.1, 9000);
    const moon = await skyMoon(S.scene, S.mDir, 7000, { bright: 7.5, halo: 12 });
    return { scene: S.scene, camera: c, bloom: [0.45, 0.45, 0.72], exposure: S.exposure,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(2, 0, k), 1.65, lerp(16, 15, k)); c.lookAt(lerp(3, 1.5, k), 13, -22); moon.position.copy(S.mDir).multiplyScalar(7000).add(c.position); moon.userData.face(c.position); },
      overlay(ctx, lt, dur, t) {
        const pm = project(moon.position, c);
        tag(ctx, 'High in the sky it just looks… normal', E.W / 2, 1110, ramp(t, tNotice, tNotice + 0.3), { size: 38 });
        const a = ramp(t, tNotice + 0.3, tNotice + 0.6) * (1 - ramp(t, tTrick, tTrick + 0.3)); if (a > 0 && pm.vis) { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = YEL; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(pm.x, pm.y, 46, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
        bigText(ctx, "HERE'S THE TRICK", E.W / 2, 1210, { size: 90, color: YEL, alpha: ramp(t, tTrick + 0.1, tTrick + 0.3), glow: GLOW });
      } };
  } });

  // H. GOLDEN SHOT: a huge moonrise behind rooftops, bare trees and Christmas lights (long telephoto)
  shots.push({ t0: tRises - 0.3, t1: tOcean - 0.1, build: async () => {
    const S = await street({ moonAlt: 0.62, moonAz: 2.6, exposure: 1.05, glowCol: [0.04, 0.03, 0.02], moonGlow: 0.1, hemi: 0.55 }); S.scene.fog.density = 0.00022; S.scene.fog.color.set(0x141a2c);
    const c = cam(1.55, 40, 12000);
    const D = 9000; const moon = await skyMoon(S.scene, S.mDir, D, { bright: 9.5, tint: [1.0, 0.8, 0.55], relief: 0.8, halo: 1.6, haloIn: 'rgba(255,215,160,0.5)', haloMid: 'rgba(255,170,90,0.12)' });
    const camP = V(-60, 1.7, 1250);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.55, 0.62], exposure: S.exposure,
      update(lt, dur, t) { const k = lt / dur; c.position.copy(camP); c.position.x += lt * 0.4; const tg = V(lerp(1.0, 2.0, k), 16.7, -26); c.lookAt(tg); const d = tg.clone().sub(c.position); d.y = 0; d.normalize(); const alt = lerp(0.38, 0.7, ease(k)) * deg; const yaw = 0.06 * deg; d.applyAxisAngle(V(0, 1, 0), yaw); d.multiplyScalar(Math.cos(alt)); d.y = Math.sin(alt); moon.position.copy(d).multiplyScalar(D).add(c.position); moon.userData.face(c.position); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Catch it as it RISES', E.W / 2, 1230, ramp(t, tRises, tRises + 0.3) * (1 - ramp(t, tHorizon - 0.3, tHorizon)), { size: 46 });
        label(ctx, 'THE MOON ILLUSION', E.W / 2, 1150, { size: 56, color: YEL, border: 'rgba(255,216,77,0.8)', alpha: ramp(t, tHorizon, tHorizon + 0.3), pop: 0.85 + 0.15 * easeOut((t - tHorizon) / 0.3) });
        tag(ctx, 'near the horizon it LOOKS bigger', E.W / 2, 1245, ramp(t, tBigger, tBigger + 0.3) * (1 - ramp(t, tSci - 0.3, tSci)), { size: 36 });
        tag(ctx, 'Why? Scientists still argue', E.W / 2, 1245, ramp(t, tSci, tSci + 0.3), { size: 38 });
        tag(ctx, 'Telephoto view', 150, 1010, 0.8, { size: 22, bg: 'rgba(0,0,0,0.5)', border: 'rgba(255,255,255,0.35)' });
      } };
  } });

  // I. It even reaches the ocean: king tides on a moonlit shore
  shots.push({ t0: tOcean - 0.1, t1: tStep - 0.1, build: async () => {
    const B = await beachScene({ moonAlt: 7.5, moonAz: 2, level: 0.55 }); const c = cam(46, 0.1, 9000);
    const moon = await skyMoon(B.scene, B.mDir, 7000, { bright: 5.0, tint: [1.0, 0.95, 0.86], halo: 2.2, haloIn: 'rgba(255,248,230,0.3)', scale: 2.2 });
    return { scene: B.scene, camera: c, bloom: [0.4, 0.4, 0.8], exposure: 1.1,
      update(lt, dur, t) { const k = ease(lt / dur); const x = lerp(-6, -4.5, k), z = lerp(21, 19.5, k); c.position.set(x, B.L.heightAt(x, z) + 1.6, z); c.lookAt(x + lerp(3.6, 4.2, k), c.position.y - 1.1, z - 30);
        moon.position.copy(B.mDir).multiplyScalar(7000).add(c.position); moon.userData.face(c.position); B.water.material.uniforms.time.value = lt * 0.6; B.foam.uniforms.t.value = lt; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'It even reaches the ocean', E.W / 2, 1110, ramp(t, tOcean + 0.1, tOcean + 0.4) * (1 - ramp(t, tClose - 0.3, tClose)), { size: 42 });
        // mini diagram: Sun, Earth, Moon in a line (not to scale)
        const aD = ramp(t, tClose - 0.1, tClose + 0.3) * (1 - ramp(t, tKing - 0.4, tKing - 0.1));
        if (aD > 0.01) {
          panel(ctx, 110, 960, 860, 290, aD, 'MOON CLOSE + LINED UP WITH THE SUN', 'rgba(90,140,255,0.9)');
          ctx.save(); ctx.globalAlpha = aD; const y = 1120;
          E.line(ctx, { x: 200, y }, { x: 880, y }, { color: 'rgba(255,255,255,0.35)', width: 3, dash: [8, 10], prog: ease((t - tLined) / 0.8) });
          const gS = ctx.createRadialGradient(215, y, 0, 215, y, 60); gS.addColorStop(0, '#fff6d0'); gS.addColorStop(0.5, '#ffc040'); gS.addColorStop(1, 'rgba(255,160,40,0)'); ctx.fillStyle = gS; ctx.beginPath(); ctx.arc(215, y, 60, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(90,160,255,0.35)'; ctx.beginPath(); ctx.ellipse(600, y, 70, 46, 0, 0, 7); ctx.fill();
          ctx.fillStyle = '#3d7fe0'; ctx.beginPath(); ctx.arc(600, y, 38, 0, 7); ctx.fill();
          ctx.fillStyle = '#d8d8d8'; ctx.beginPath(); ctx.arc(830, y, 18, 0, 7); ctx.fill();
          ctx.restore();
          txt(ctx, 'Sun', 215, 1215, { size: 26, a: aD, color: '#FFD27A', weight: 800 }); txt(ctx, 'Earth + tidal bulge', 600, 1215, { size: 26, a: aD, color: '#9FC8FF', weight: 800 }); txt(ctx, 'Moon', 830, 1215, { size: 26, a: aD, weight: 800 });
          txt(ctx, 'not to scale', 880, 1048, { size: 20, a: aD * 0.8, color: 'rgba(255,255,255,0.7)', align: 'right' });
        }
        bigText(ctx, 'KING TIDES', E.W / 2, 1090, { size: 130, color: YEL, alpha: ramp(t, tKing - 0.05, tKing + 0.2), pop: 0.85 + 0.15 * easeOut((t - tKing) / 0.25), glow: GLOW });
        tag(ctx, 'usually just a few inches higher', E.W / 2, 1210, ramp(t, tInches, tInches + 0.3), { size: 40 });
      } };
  } });

  // J. Ending: Christmas Eve, step outside and look up
  shots.push({ t0: tStep - 0.1, t1: tEnd, build: async () => {
    const S = await street({ moonAlt: 13, moonAz: 12, exposure: 1.1 }); const c = cam(24, 0.1, 9000);
    const moon = await skyMoon(S.scene, S.mDir, 7000, { bright: 7.5, halo: 10 });
    return { scene: S.scene, camera: c, bloom: [0.45, 0.45, 0.72], exposure: S.exposure,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-5, -3, k), 1.7, lerp(34, 29, k)); c.lookAt(lerp(9, 9.5, k), lerp(7.2, 8.4, k), -22); moon.position.copy(S.mDir).multiplyScalar(7000).add(c.position); moon.userData.face(c.position); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Christmas Eve · Dec 24', E.W / 2, 1060, ramp(t, tStep + 0.1, tStep + 0.4), { size: 44 });
        tag(ctx, 'Step outside and look up', E.W / 2, 1160, ramp(t, tLook, tLook + 0.3) * (1 - ramp(t, tAlmost - 0.3, tAlmost)), { size: 40, color: '#9FD4FF' });
        bigText(ctx, 'CLOSEST SINCE 2018', E.W / 2, 1180, { size: 104, color: YEL, alpha: ramp(t, tAlmost, tAlmost + 0.25), pop: 0.85 + 0.15 * easeOut((t - tAlmost) / 0.3), glow: GLOW });
      } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'The closest full moon\nsince *2018*', xfade: 0.3 };
}
