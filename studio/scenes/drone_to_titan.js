import * as E from '../engine.js';
import { at } from './common.js';
import { lensSky, glowSprite, tag } from './space_kit.js';
import * as K from './titan_kit.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'drone_to_titan';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function cam(fov = 40) { return new THREE.PerspectiveCamera(fov, E.W / E.H, 0.05, 3000); }
const YEL = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
function pointer(ctx, from, to, a, color = 'rgba(255,216,77,0.9)') {
  if (a <= 0.01) return; E.line(ctx, from, to, { color, width: 4, alpha: a, prog: a });
  E.dot(ctx, to, { r: 9, alpha: a });
}

// ---------- space: Titan (hazy ball) + Saturn ----------
async function titanGlobe(r = 1, sunDir = V(-1, 0.2, 0.5)) {
  // Titan seen from space: an opaque butterscotch haze ball with faint banding, soft terminator and a glowing limb.
  const map = await E.tex('tex/titan.jpg');
  const uni = { map: { value: map }, sun: { value: sunDir.clone().normalize() } };
  const m = new THREE.ShaderMaterial({ uniforms: uni,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sun; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){ vec3 N = normalize(vN); vec3 Vd = normalize(cameraPosition - vP);
        vec3 t = texture2D(map, vUv).rgb; float l = dot(t, vec3(0.3,0.5,0.2));
        vec3 base = mix(vec3(0.58,0.25,0.04), vec3(0.9,0.46,0.10), smoothstep(0.25, 0.6, l));
        base *= 0.92 + 0.12*sin(vUv.y*40.0 + l*6.0) * 0.5;
        float d = dot(N, normalize(sun)); float lit = smoothstep(-0.25, 0.7, d);
        float mu = max(dot(N, Vd), 0.0); float limb = pow(1.0 - mu, 2.5);
        vec3 c = base * (0.02 + 1.05*lit) * mix(1.0, 0.75, pow(1.0-mu, 1.5));
        c += vec3(1.0,0.55,0.18) * limb * (0.12 + 0.7*smoothstep(-0.4, 0.4, d));
        gl_FragColor = vec4(c, 1.0); }` });
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 128, 96), m));
  // haze halo: brightness falls off with the view ray's closest approach above the limb
  const hm = new THREE.ShaderMaterial({ uniforms: { r: { value: r }, sun: uni.sun }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    vertexShader: `varying vec3 vP; varying vec3 vC; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vC = (modelMatrix*vec4(0.,0.,0.,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float r; uniform vec3 sun; varying vec3 vP; varying vec3 vC;
      void main(){ vec3 d = normalize(vP - cameraPosition); vec3 oc = vC - cameraPosition; float tc = dot(oc, d); vec3 cp = cameraPosition + d*tc; float b = length(cp - vC);
        float h = (b - r) / r; if (h < 0.0) discard;
        float side = smoothstep(-0.5, 0.6, dot(normalize(cp - vC), normalize(sun)));
        vec3 c = vec3(1.0,0.55,0.18) * exp(-h/0.035) * 1.3 + vec3(1.0,0.7,0.35) * exp(-h/0.12) * 0.25 + vec3(0.45,0.6,1.0) * exp(-pow((h-0.045)/0.008, 2.0)) * 0.35;
        gl_FragColor = vec4(c * (0.08 + side), 1.0); }` });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.6, 96, 64), hm));
  g.userData.uni = uni; return g;
}
async function saturn(radius = 1) {
  const g = await E.planet('tex/saturn8k.jpg', { radius, rough: 1 });
  const rt = await E.tex('tex/saturn_ring.png');
  const inner = radius * 1.24, outer = radius * 2.27;
  const geo = new THREE.RingGeometry(inner, outer, 256, 1);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const rr = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (rr - inner) / (outer - inner), 0.5); }
  const ring = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, roughness: 1, color: 0xf2e2c4, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; g.add(ring); g.add(E.atmosphere(radius * 1.02, 0xffe0b0, 4, 0.35));
  return g;
}
async function spaceScene() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
  const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = 0.8; scene.add(L.mesh);
  const sun = new THREE.DirectionalLight(0xfff2e0, 3.0); sun.position.set(-6, 2, 4); scene.add(sun);
  scene.add(new THREE.AmbientLight(0x404050, 0.08));
  return { scene, L, sun };
}

// ---------- flight helpers ----------
function flyPose(d, f, x, z, alt, heading, pitch, bank = 0) {
  d.position.set(x, f.h(x, z) + alt, z); d.rotation.set(0, heading, 0); d.children[0].rotation.set(bank, 0, -pitch);
}
const FWD = (heading) => V(Math.cos(heading), 0, -Math.sin(heading)); // model +X rotated by heading about Y

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const Wd = (w, after = -1) => { for (const c of caps) for (const x of c.words) if (x.t >= after && x.w.toLowerCase().replace(/[^a-z0-9']/g, '') === w) return x.t; throw new Error('word not found: ' + w); };
  const tNuke = T('nuclear power drone'), tSaturn = T("saturn's moon"), tCalled = T("it's called"), tCar = T('car sized'), tEight = T('eight rotors'), tRuns = T('it runs on'), tSun = T('because sunlight'),
    tRotors = T('its rotors'), tTunnel = T('tunnel mimicking'), tWhy = T('but why'), tBuilt = T("that's because"), tFour = T('four times'), tGrav = T('and gravity'), tSeventh = T('one seventh'),
    tLead = T("the mission's"), tForty = T('40 times'), tPerson = T('a person could'), tWings = T('strap wings'), tBetter = T('and it gets'), tClouds = T('titan has clouds'), tRain = Wd('rain', tClouds),
    tLakes = T('even lakes'), tMethane = T('liquid methane'), tCool = T('but the coolest'), tJoy = T('a joystick'), tSignals = T('signals take'), tHour = T('hour to get'), tItself = T('so dragonfly'),
    tLand = T('own landing'), tLaunch = T("it's set to"), tJuly = T('july 2028'), tLate = T('late 2034'), tBoy = T('boy'), tSelf = T('a self-flying'), tRains = T('it rains methane'), tDoes = T('does it get'),
    tNo = Wd('no', tDoes + 0.5), tDebate = T("it's not up"), tEnd = caps[caps.length - 1].t1 + 0.3;
  const shots = [];

  // A. Hook: Dragonfly flying low over Titan's dark dunes
  const fA = K.dunes({ seed: 2, spacing: 75, height: 12, lake: [-40, -330, 140] });
  shots.push({ t0: 0, t1: tSaturn - 0.1, build: async () => {
    const S = K.titanScene(fA, { size: 900, seg: 300, cz: -150, fog: 0.006, shadowBox: 8 });
    const d = await K.dragonfly(); S.scene.add(d); S.scene.add(K.lake(-1.3));
    const c = cam(50);
    return { scene: S.scene, camera: c, bloom: [0.35, 0.5, 0.85], exposure: 1.0,
      update(lt, dur, t) {
        const z = -lt * 6, x = 0; flyPose(d, fA, x, z, 9, Math.PI / 2, 0.16, 0.04); d.userData.spin(t, 1);
        const p = d.position; const k = ease(lt / dur); c.position.set(p.x + lerp(7.5, 6.2, k), p.y + lerp(-0.4, 0.3, k), p.z + lerp(-6.0, -5.0, k));
        c.lookAt(p.x - 0.5, p.y + 0.9, p.z + 0.8);
        S.dl.position.copy(p).add(V(25, 40, -45)); S.dl.target.position.copy(p);
      },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'NUCLEAR-POWERED DRONE', E.W / 2, 1180, { size: 88, color: YEL, alpha: ramp(t, tNuke - 0.1, tNuke + 0.2), pop: 0.9 + 0.1 * easeOut((t - tNuke) / 0.3), glow: GLOW });
      } };
  } });

  // B. Saturn's moon Titan, from orbit
  shots.push({ t0: tSaturn - 0.1, t1: tCalled - 0.1, build: async () => {
    const { scene, L, sun } = await spaceScene();
    const ti = await titanGlobe(1, V(-6, 1.5, 3.5)); scene.add(ti);
    const sa = await saturn(2.2); sa.position.set(-6.5, 10.5, -40); sa.rotation.set(0.5, 0, 0.35); scene.add(sa);
    sun.position.set(-6, 1.5, 3.5);
    const c = cam(36);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7],
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(0.3, 0.1, k), lerp(0.1, 0.0, k), lerp(6.6, 6.0, k)); c.lookAt(-0.15, 1.05, 0); L.mesh.position.copy(c.position); ti.rotation.y = 1.2 + lt * 0.03; },
      overlay(ctx, lt, dur, t) {
        const pt = project(V(0, -0.2, 0), c), ps = project(sa.position, c);
        ps.y = Math.max(ps.y, 450);
        tag(ctx, 'Titan', pt.x + 40, 1110, ramp(t, tSaturn + 0.6, tSaturn + 0.9), { size: 44, sub: "Saturn's largest moon" });
        tag(ctx, 'Saturn', ps.x, ps.y + 130, ramp(t, tSaturn, tSaturn + 0.3), { size: 36 });
      } };
  } });

  // C. It's called Dragonfly: landed hero reveal, orbit to the rear (MMRTG) for "nuclear power"
  const fC = K.dunes({ seed: 5, spacing: 60, height: 9, pad: [0, 0, 10, 0] });
  shots.push({ t0: tCalled - 0.1, t1: tRotors - 0.1, build: async () => {
    const S = K.titanScene(fC, { size: 500, seg: 320, fog: 0.012, shadowBox: 6, sun: V(0.25, 0.6, 0.75), sunK: 0.45 });
    const d = await K.dragonfly(); S.scene.add(d); d.position.y = fC.h(0, 0) - 0.01;
    S.scene.add(K.pebbles(fC, { n: 420, R: 11, skip: [0, 0, 1.4, 1.0] }));
    const c = cam(46);
    const rtg = V(-1.2, 1.07, 0);
    const hubs = []; d.traverse((o) => { if (/^rotor_[UL]\d$/.test(o.name)) hubs.push(o); });
    hubs.sort((a, b) => (a.name[7] - b.name[7]) || (a.name[6] < b.name[6] ? -1 : 1));
    return { scene: S.scene, camera: c, bloom: [0.3, 0.5, 0.9], exposure: 1.1,
      update(lt, dur, t) {
        d.userData.spin(t, 0);
        const k1 = ease((t - tCalled) / (tRuns - tCalled + 0.5)), k2 = ease((t - tRuns) / (tRotors - tRuns));
        const az = lerp(0.55, 1.5, k1) + lerp(0, 0.85, k2);
        const R = lerp(8.0, 7.4, k1) - lerp(0, 1.4, k2), y = lerp(1.0, 2.2, k1) + lerp(0, 0.2, k2);
        c.position.set(Math.cos(az) * R, y, Math.sin(az) * R);
        c.lookAt(lerp(0.1, -0.2, k1) + lerp(0, -0.8, k2), lerp(0.2, 0.1, k1), 0);
      },
      overlay(ctx, lt, dur, t) {
        d.updateMatrixWorld(true);
        bigText(ctx, 'DRAGONFLY', E.W / 2, 1150, { size: 130, color: YEL, alpha: ramp(t, tCalled + 0.1, tCalled + 0.35) * (1 - ramp(t, tCar - 0.25, tCar)), pop: 0.85 + 0.15 * easeOut((t - tCalled - 0.1) / 0.3), glow: GLOW });
        tag(ctx, 'Car-sized: about 3.85 m (12.6 ft) across', E.W / 2, 1210, ramp(t, tCar, tCar + 0.25) * (1 - ramp(t, tEight - 0.2, tEight)), { size: 38, sub: '~875 kg (1,900 lb) on Earth' });
        // count the 8 rotors
        let n = 0;
        hubs.forEach((h, i) => { const ti = tEight + 0.1 + i * 0.12; const a = ramp(t, ti, ti + 0.12) * (1 - ramp(t, tRuns - 0.2, tRuns)); if (a <= 0) return; n++;
          const p = project(h.getWorldPosition(V(0, 0, 0)), c);
          ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = YEL; ctx.lineWidth = 5; ctx.shadowColor = YEL; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(p.x, p.y, 26 * (1 + 0.4 * (1 - easeOut((t - ti) / 0.25))), 0, Math.PI * 2); ctx.stroke(); ctx.restore(); });
        if (n) tag(ctx, `${n} ROTORS`, E.W / 2, 1150, (1 - ramp(t, tRuns - 0.2, tRuns)), { size: 56, sub: n === 8 ? '4 arms × 2 stacked rotors, each ~1.35 m wide' : null });
        const pr = project(rtg.clone().applyMatrix4(d.matrixWorld), c);
        const aN = ramp(t, tRuns + 0.3, tRuns + 0.7);
        pointer(ctx, { x: E.W / 2, y: 1060 }, pr, aN);
        tag(ctx, 'Nuclear power source', E.W / 2, 1060, aN, { size: 40, sub: 'MMRTG: heat from decaying plutonium → electricity' });
        tag(ctx, 'Sunlight at Titan: ~1% of Earth’s', E.W / 2, 1210, ramp(t, tSun + 0.3, tSun + 0.6), { size: 36, sub: 'and the thick haze dims it even more', border: 'rgba(255,180,90,0.7)' });
      } };
  } });

  // D. Rotor test in a NASA Langley wind tunnel (illustration)
  shots.push({ t0: tRotors - 0.1, t1: tWhy - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0d12); scene.fog = new THREE.Fog(0x0b1016, 12, 40);
    const g = await K.getGltf('assets/titan_tunnel.glb'); scene.add(g);
    const rot = []; g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (/titanium|hub|wt_wall/.test(o.material.name)) { o.material.normalMap = K.grainNormal(); o.material.normalScale = new THREE.Vector2(0.15, 0.15); } } if (/^rotor_[UL]\d$/.test(o.name)) rot.push(o); });
    const pm = new THREE.PMREMGenerator(E.renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.5;
    scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x202428, 0.6));
    const key = new THREE.SpotLight(0xffffff, 200, 30, 0.6, 0.6); key.position.set(3, 4.6, 2.5); key.target.position.set(0, 2.1, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key, key.target);
    const rim = new THREE.PointLight(0x9fc8ff, 40, 14); rim.position.set(-3, 4, -2); scene.add(rim);
    for (let i = -3; i <= 3; i++) { const p = new THREE.PointLight(0xdfeaff, 6, 9); p.position.set(i * 4, 4.6, 0); scene.add(p); }
    // flow streaks (air moving through the test section, pulled down through the rotor)
    const N = 700, r = E.rng(4), seeds = Array.from({ length: N }, () => [r(), r(), r()]); const pos = new Float32Array(N * 6);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const flow = new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })); flow.frustumCulled = false; scene.add(flow);
    const fpos = (s, a, b) => { const x = -14 + ((s) % 1) * 28; let y = 0.4 + a * 4.2, z = -2.3 + b * 4.6; const dx = x, rr = Math.hypot(z, 0); const near = Math.exp(-(dx * dx) / 6) * Math.exp(-((y - 2.23) ** 2) / 1.0) * Math.exp(-(z * z) / 1.0); y -= near * 0.8 * clamp((x + 1) / 3, 0, 1) + Math.max(0, x) * 0.12 * Math.exp(-(z * z) / 1.0) * Math.exp(-((y - 2.23) ** 2) / 1.0); return [x, y, z]; };
    const discs = rot.map((r) => { const dd = new THREE.Mesh(new THREE.CircleGeometry(0.675, 64), new THREE.MeshBasicMaterial({ color: 0x222226, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide })); dd.rotation.x = -Math.PI / 2; dd.position.copy(r.position); r.parent.add(dd); return dd; });
    const c = cam(46);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: 1.0,
      update(lt, dur, t) {
        rot.forEach((o, i) => { o.rotation.y = (o.name[6] === 'U' ? 1 : -1) * (t * 47.3 + i); });
        for (let i = 0; i < N; i++) { const [s, a, b] = seeds[i]; const ss = s + lt * 0.35 * (0.8 + a * 0.4); const p0 = fpos(ss, a, b), p1 = fpos(ss + 0.03, a, b); pos.set([...p0, ...p1], i * 6); }
        fg.attributes.position.needsUpdate = true;
        const k = ease(lt / dur); c.position.set(lerp(3.6, 2.9, k), lerp(3.0, 2.8, k), lerp(2.4, 1.9, k)); c.lookAt(0, lerp(1.75, 1.85, k), 0);
        discs.forEach((dd) => { dd.rotation.z = t * 13; });
      },
      overlay(ctx, lt, dur, t) {
        label(ctx, 'ILLUSTRATION', 60, 1010, { size: 26, align: 'left', alpha: ramp(t, tRotors, tRotors + 0.3), bg: 'rgba(0,0,0,0.55)', border: 'rgba(255,255,255,0.4)', pad: 14 });
        tag(ctx, 'Rotor tests in a NASA Langley wind tunnel', E.W / 2, 1120, ramp(t, tRotors + 0.4, tRotors + 0.7), { size: 38, sub: 'tuned to mimic flying in Titan’s thick air' });
      } };
  } });

  // E. Why fly on a moon? Dragonfly lifts off: 4x denser air, 1/7 gravity
  const fE = K.dunes({ seed: 8, spacing: 55, height: 10, pad: [0, 0, 9, 0] });
  shots.push({ t0: tWhy - 0.1, t1: tLead - 0.1, build: async () => {
    const S = K.titanScene(fE, { size: 600, seg: 320, fog: 0.01, shadowBox: 9, sun: V(-0.4, 0.55, -0.7) });
    const d = await K.dragonfly(); S.scene.add(d);
    S.scene.add(K.pebbles(fE, { n: 300, R: 12, skip: [0, 0, 1.4, 1.0], seed: 8 }));
    const du = K.dust(); S.scene.add(du);
    const c = cam(40); const t0 = tWhy + 0.6;
    return { scene: S.scene, camera: c, bloom: [0.3, 0.5, 0.9], exposure: 1.08,
      update(lt, dur, t) {
        const lift = ease((t - t0) / 6.5); const alt = lift * 7 + smooth((t - t0 - 6) / 6) * 3;
        d.position.set(0, fE.h(0, 0) - 0.01 + alt, 0); d.rotation.y = 0.4; d.children[0].rotation.set(0, 0, -0.02 * lift);
        d.userData.spin(t, clamp((t - tWhy + 0.2) / 0.6));
        du.userData.update(lt, d.position, fE.h, clamp((t - t0 + 0.5) / 0.6) * (1 - smooth((alt - 1.5) / 4)));
        const k = ease(lt / dur);
        c.position.set(lerp(9, 8, k), lerp(0.9, 5.5, k), lerp(9, 9.5, k));
        c.lookAt(0, Math.max(1.0, d.position.y - 0.9), 0);
      },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Why fly on a moon?', E.W / 2, 1150, ramp(t, tWhy + 0.1, tWhy + 0.4) * (1 - ramp(t, tFour - 0.6, tFour - 0.3)), { size: 46 });
        const a1 = ramp(t, tFour - 0.1, tFour + 0.15), a2 = ramp(t, tSeventh - 0.1, tSeventh + 0.15);
        bigText(ctx, '4 TIMES DENSER AIR', E.W / 2, 1060, { size: 96, color: YEL, alpha: a1, pop: 0.85 + 0.15 * easeOut((t - tFour) / 0.25), glow: GLOW });
        label(ctx, 'than Earth’s', E.W / 2, 1135, { size: 30, alpha: a1, bg: null });
        bigText(ctx, '1/7 THE GRAVITY', E.W / 2, 1215, { size: 96, color: '#FFFFFF', alpha: a2, pop: 0.85 + 0.15 * easeOut((t - tSeventh) / 0.25), glow: 'rgba(255,255,255,0.35)' });
      } };
  } });

  // F. ~40x easier: fast low pass over the dunes
  const fF = K.dunes({ seed: 11, spacing: 70, height: 13, lake: [120, -420, 160] });
  shots.push({ t0: tLead - 0.1, t1: tPerson - 0.1, build: async () => {
    const S = K.titanScene(fF, { size: 900, seg: 300, cz: -200, fog: 0.0065, shadowBox: 8, sun: V(0.5, 0.5, -0.7), sunK: 0.5 });
    S.scene.add(K.lake(-1.3)); const d = await K.dragonfly(); S.scene.add(d);
    const c = cam(50);
    return { scene: S.scene, camera: c, bloom: [0.35, 0.5, 0.85], exposure: 1.05,
      update(lt, dur, t) {
        const z = 20 - lt * 9, x = Math.sin(lt * 0.4) * 2; flyPose(d, fF, x, z, 5.5, Math.PI / 2 + 0.15, 0.2, -0.08); d.userData.spin(t, 1);
        const p = d.position; const k = ease(lt / dur);
        c.position.set(p.x + lerp(-4.5, -2.0, k), p.y - 2.2, p.z - lerp(10, 8, k)); c.lookAt(p.x, p.y - 0.4, p.z);
        S.dl.position.copy(p).add(V(30, 30, -40)); S.dl.target.position.copy(p);
      },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '~40 TIMES EASIER', E.W / 2, 1110, { size: 110, color: YEL, alpha: ramp(t, tForty - 0.1, tForty + 0.15), pop: 0.85 + 0.15 * easeOut((t - tForty) / 0.25), glow: GLOW });
        tag(ctx, 'to fly on Titan than on Earth', E.W / 2, 1225, ramp(t, tForty + 0.3, tForty + 0.6), { size: 34, sub: 'per the mission’s lead scientist' });
        tag(ctx, 'Flying on Titan', E.W / 2, 1150, ramp(t, tLead + 0.1, tLead + 0.4) * (1 - ramp(t, tForty - 0.4, tForty - 0.15)), { size: 44 });
      } };
  } });

  // G. A person with strap-on wings gliding in the orange haze
  const fG = K.dunes({ seed: 14, spacing: 80, height: 14 });
  shots.push({ t0: tPerson - 0.1, t1: tBetter - 0.1, build: async () => {
    const S = K.titanScene(fG, { size: 900, seg: 260, cz: -150, fog: 0.008, shadowBox: 6, sun: V(0.2, 0.6, -0.75), sunK: 0.6 });
    const astro = await K.getGltf('assets/astronaut.glb'); const bb = new THREE.Box3().setFromObject(astro); astro.scale.setScalar(1.8 / bb.getSize(V(0, 0, 0)).y);
    const b2 = new THREE.Box3().setFromObject(astro); astro.position.sub(b2.getCenter(V(0, 0, 0)));
    astro.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material.envMapIntensity = 1.2; } });
    const wings = await K.getGltf('assets/titan_wings.glb'); wings.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material.side = THREE.DoubleSide; } });
    const flyer = new THREE.Group(); const body = new THREE.Group(); body.add(astro); flyer.add(body); S.scene.add(flyer);
    // astronaut lies prone (head forward = -z), wings on the back
    body.rotation.x = Math.PI / 2 - 0.2; wings.position.set(0, 0.42, 0.15); wings.rotation.set(0, -Math.PI / 2, 0); flyer.add(wings);
    const c = cam(44);
    return { scene: S.scene, camera: c, bloom: [0.35, 0.5, 0.85], exposure: 1.08,
      update(lt, dur, t) {
        const z = lt * 5, x = 0; flyer.position.set(x, fG.h(x, z) + 12 + Math.sin(lt * 0.8) * 0.3, z); flyer.rotation.set(-0.05, 0, Math.sin(lt * 0.6) * 0.12);
        const p = flyer.position; const k = ease(lt / dur);
        c.position.set(p.x + lerp(10, 8.5, k), p.y + lerp(3.4, 2.4, k), p.z + lerp(-8.5, -6.5, k)); c.lookAt(p.x - 0.6, p.y - 1.4, p.z + 0.6);
        S.dl.position.copy(p).add(V(12, 36, -45)); S.dl.target.position.copy(p);
      },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'In theory: human-powered flight', E.W / 2, 1180, ramp(t, tWings, tWings + 0.3), { size: 40, sub: 'dense air + low gravity' });
        label(ctx, 'ILLUSTRATION', 60, 1010, { size: 26, align: 'left', alpha: ramp(t, tPerson, tPerson + 0.3), bg: 'rgba(0,0,0,0.55)', border: 'rgba(255,255,255,0.4)', pad: 14 });
      } };
  } });

  // H. Clouds, methane rain, lakes and seas
  const fH = K.dunes({ seed: 21, spacing: 60, height: 5, lake: [0, -48, 42] });
  shots.push({ t0: tBetter - 0.1, t1: tCool - 0.1, build: async () => {
    const S = K.titanScene(fH, { size: 700, seg: 300, fog: 0.007, shadowBox: 10, sun: V(-0.3, 0.6, -0.7), sunK: 0.15, clouds: 1.0, key: 1.1, hemi: 1.2 });
    S.scene.add(K.lake(-1.3)); const rn = K.rain({ n: 3500, R: 30, top: 26 }); S.scene.add(rn);
    S.scene.add(K.pebbles(fH, { n: 700, R: 9, cx: 0, cz: 2, seed: 21 }));
    // rain rings on the lake
    const rings = []; const rr = E.rng(31);
    for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffd8b0, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.userData.s = [rr(), rr(), rr()]; rings.push(m); S.scene.add(m); }
    const c = cam(44);
    return { scene: S.scene, camera: c, bloom: [0.3, 0.5, 0.9], exposure: 1.05,
      update(lt, dur, t) {
        S.sky.userData.uni.t.value = lt;
        const k1 = ease((t - tBetter) / (tLakes - tBetter + 0.3));
        c.position.set(lerp(-2, 1, ease(lt / dur)), fH.h(0, 8) + 2.2, lerp(10, 7, ease(lt / dur)));
        c.lookAt(0, lerp(10, -3.2, k1), -18);
        rn.userData.update(lt, c.position); rn.material.opacity = 0.55 * ramp(t, tRain - 0.4, tRain);
        rings.forEach((m) => { const [a, b, s] = m.userData.s; const life = (s + lt * 0.8) % 1; m.position.set(c.position.x + (a - 0.5) * 24, -1.29, c.position.z - 6 - b * 20); m.scale.setScalar(0.05 + life * 0.35); m.material.opacity = (1 - life) * 0.4 * ramp(t, tRain, tRain + 0.4); });
      },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Clouds', E.W / 2 - 220, 1010, ramp(t, tClouds + 0.2, tClouds + 0.4), { size: 40 });
        tag(ctx, 'Rain', E.W / 2 + 220, 1010, ramp(t, tRain, tRain + 0.2), { size: 40 });
        tag(ctx, 'Lakes & seas of liquid methane', E.W / 2, 1150, ramp(t, tLakes, tLakes + 0.3), { size: 42, sub: '(and ethane): the only other known world with surface liquid' });
      } };
  } });

  // I. Signals take over an hour: Earth -> Titan
  shots.push({ t0: tCool - 0.1, t1: tItself - 0.1, build: async () => {
    const { scene, L, sun } = await spaceScene(); sun.position.set(-4, 1, 3);
    const ea = await E.earth({ radius: 1 }); ea.position.set(-1.0, -3.0, 0); ea.userData.uni.sunDir.value.set(-1, 0.2, 0.6).normalize(); scene.add(ea);
    const sa = await saturn(1.1); sa.position.set(2.2, 6.2, -14); sa.rotation.set(0.55, 0, 0.3); scene.add(sa);
    const ti = await titanGlobe(0.22, V(-4, 1, 3)); ti.position.set(0.3, 4.6, -12); scene.add(ti);
    const c = cam(44);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7],
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(0.4, 0.2, k), lerp(-0.9, -0.7, k), lerp(8.8, 8.2, k)); c.lookAt(0, 0.4, -4); L.mesh.position.copy(c.position); ea.rotation.y = 2 + lt * 0.05; },
      overlay(ctx, lt, dur, t) {
        const pe = project(ea.position.clone().add(V(0.4, 0.8, 0.5)), c), pt = project(ti.position, c);
        const a = ramp(t, tSignals - 0.3, tSignals);
        E.line(ctx, pe, pt, { color: 'rgba(124,200,255,0.8)', width: 4, dash: [14, 14], alpha: a });
        const k = clamp((t - tSignals) / (tItself - tSignals));
        for (let i = 0; i < 3; i++) { const kk = clamp(k * 1.0 - i * 0.07); if (kk <= 0 || kk >= 1) continue; const p = { x: lerp(pe.x, pt.x, kk), y: lerp(pe.y, pt.y, kk) }; E.dot(ctx, p, { r: 14 - i * 3, color: '#9fd8ff', alpha: a * (1 - i * 0.3) }); }
        tag(ctx, 'Earth', pe.x, pe.y + 90, ramp(t, tCool, tCool + 0.3), { size: 34 });
        tag(ctx, 'Titan', pt.x - 120, pt.y + 10, ramp(t, tCool, tCool + 0.3), { size: 34 });
        label(ctx, 'NO JOYSTICK', E.W / 2, 1060, { size: 64, color: '#FF7A7A', border: 'rgba(255,122,122,0.7)', alpha: ramp(t, tJoy - 0.1, tJoy + 0.1) * (1 - ramp(t, tSignals - 0.3, tSignals)), pop: 0.85 + 0.15 * easeOut((t - tJoy) / 0.25) });
        bigText(ctx, 'OVER 1 HOUR', E.W / 2, 1100, { size: 110, color: YEL, alpha: ramp(t, tHour - 0.2, tHour + 0.1), glow: GLOW });
        tag(ctx, 'for a signal to reach Titan, one way', E.W / 2, 1200, ramp(t, tHour, tHour + 0.3), { size: 34 });
      } };
  } });

  // J. It flies itself and picks its own landing spot
  const fJ = K.dunes({ seed: 31, spacing: 65, height: 11, pad: [0, -40, 7, 0] });
  shots.push({ t0: tItself - 0.1, t1: tLaunch - 0.1, build: async () => {
    const S = K.titanScene(fJ, { size: 700, seg: 300, cz: -40, fog: 0.008, shadowBox: 10, sun: V(0.3, 0.6, -0.7), shadowAt: V(0, 0, -30) });
    const d = await K.dragonfly(); S.scene.add(d); S.scene.add(K.pebbles(fJ, { n: 200, R: 8, cz: -40, seed: 33 }));
    // lidar scan fan
    const fan = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x7cff8a, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); S.scene.add(fan);
    const spot = V(0, fJ.h(0, -40), -40);
    const c = cam(44);
    const path = (k) => { const z = lerp(14, -40, ease(k)); const alt = lerp(14, 0, smooth((k - 0.45) / 0.55)); return V(Math.sin(k * 2) * 2 * (1 - k), fJ.h(0, z) * (1 - smooth((k - 0.6) / 0.3)) + spot.y * smooth((k - 0.6) / 0.3) + alt, z); };
    return { scene: S.scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: 1.08,
      update(lt, dur, t) {
        const k = clamp(lt / (dur + 1.5)); const p = path(k); d.position.copy(p); d.rotation.y = Math.PI / 2; d.children[0].rotation.set(0, 0, -0.14 * (1 - smooth((k - 0.4) / 0.4))); d.userData.spin(t, 1);
        const h = Math.max(1, p.y - spot.y); fan.scale.set(h * 0.16, h, h * 0.16); fan.position.set(p.x, p.y - h / 2, p.z - 0.8); fan.visible = false;
        c.position.set(p.x - 4.5, p.y + 3.0, p.z + 9.5); c.lookAt(p.x + 0.6, p.y - 2.6, p.z - 6);
        S.dl.position.copy(p).add(V(20, 40, -45)); S.dl.target.position.copy(p);
      },
      overlay(ctx, lt, dur, t) {
        const ps = project(spot, c); const a = ramp(t, tItself + 0.8, tItself + 1.1);
        // lidar: sweeping scan lines from the belly to the ground ahead
        const pd = project(d.position.clone().add(V(0, 0.4, 0)), c); const aS = ramp(t, tItself + 0.2, tItself + 0.5) * (1 - ramp(t, tLand + 0.6, tLand + 1.0));
        if (aS > 0.01) { ctx.save(); ctx.globalAlpha = aS * 0.7; ctx.strokeStyle = '#7CFF8A'; ctx.lineWidth = 2; ctx.shadowColor = '#7CFF8A'; ctx.shadowBlur = 10;
          for (let i = 0; i < 9; i++) { const sw = Math.sin(t * 2.2 + i * 0.35) * 5; const gx = d.position.x + sw, gz = d.position.z - 5 - i * 2.2; const pg = project(V(gx, fJ.h(gx, gz), gz), c);
            ctx.beginPath(); ctx.moveTo(pd.x, pd.y); ctx.lineTo(pg.x, pg.y); ctx.stroke(); E.dot(ctx, pg, { r: 5, color: '#7CFF8A', alpha: aS }); }
          ctx.restore(); }
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#7CFF8A'; ctx.lineWidth = 5; ctx.shadowColor = '#7CFF8A'; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.ellipse(ps.x, ps.y, 80, 34, 0, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ps.x - 110, ps.y); ctx.lineTo(ps.x - 60, ps.y); ctx.moveTo(ps.x + 60, ps.y); ctx.lineTo(ps.x + 110, ps.y); ctx.stroke(); ctx.restore();
        tag(ctx, 'SAFE SPOT', ps.x, ps.y - 80, a, { size: 30, color: '#7CFF8A', border: 'rgba(124,255,138,0.7)' });
        tag(ctx, 'Flies itself', E.W / 2, 1080, ramp(t, tItself + 0.1, tItself + 0.4), { size: 46, sub: 'scans the ground, picks its own landing spots' });
      } };
  } });

  // K. Timeline: launch July 2028, arrive late 2034
  shots.push({ t0: tLaunch - 0.1, t1: tSelf - 0.1, build: async () => {
    const { scene, L, sun } = await spaceScene(); sun.position.set(5, 2, 2.5);
    const ti = await titanGlobe(1, V(5, 1, 1.5)); scene.add(ti);
    const sa = await saturn(5); sa.position.set(14, 9, -48); sa.rotation.set(0.25, 0, -0.35); scene.add(sa);
    const c = cam(38);
    return { scene, camera: c, bloom: [0.55, 0.5, 0.65],
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-1.4, -1.0, k), lerp(1.6, 1.2, k), lerp(4.6, 3.9, k)); c.lookAt(0.4, 1.5, 0); L.mesh.position.copy(c.position); ti.rotation.y = lt * 0.03; },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tLaunch, tLaunch + 0.4); if (a <= 0.01) return;
        const x0 = 150, x1 = E.W - 150, y = 1120; const yr = (v) => lerp(x0, x1, (v - 2026.9) / (2035.2 - 2026.9));
        ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, 60, 925, E.W - 120, 360, 28); ctx.fillStyle = 'rgba(6,8,24,0.78)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
        E.line(ctx, { x: x0, y }, { x: x1, y }, { color: 'rgba(255,255,255,0.35)', width: 6, alpha: a });
        const prog = ramp(t, tJuly - 0.2, tLate + 0.8); E.line(ctx, { x: yr(2028.5), y }, { x: lerp(yr(2028.5), yr(2034.85), prog), y }, { color: YEL, width: 8, alpha: a });
        ctx.save(); ctx.globalAlpha = a; ctx.font = '700 28px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.8)'; ctx.textAlign = 'center';
        for (let yy = 2027; yy <= 2035; yy++) { ctx.fillRect(yr(yy) - 1.5, y - 14, 3, 28); if (yy % 2 === 1 || yy === 2034) {} }
        ctx.fillText('2027', yr(2027), y + 48); ctx.fillText('2031', yr(2031), y + 48); ctx.restore();
        E.dot(ctx, { x: yr(2026.93), y }, { r: 10, color: '#9fd8ff', alpha: a }); label(ctx, 'now', yr(2026.93) + 10, y - 50, { size: 26, alpha: a, bg: null });
        const aL = ramp(t, tJuly - 0.1, tJuly + 0.2), aA = ramp(t, tLate - 0.1, tLate + 0.2);
        E.dot(ctx, { x: yr(2028.5), y }, { r: 14, alpha: aL }); label(ctx, 'LAUNCH', yr(2028.5), 1010, { size: 34, alpha: aL, sub: 'July 2028', pop: 0.9 + 0.1 * easeOut((t - tJuly) / 0.25) });
        E.dot(ctx, { x: yr(2034.85), y }, { r: 14, color: '#FF9A4D', alpha: aA }); label(ctx, 'ARRIVE AT TITAN', yr(2034.85), 1222, { size: 34, alpha: aA, sub: 'late 2034', pop: 0.9 + 0.1 * easeOut((t - tLate) / 0.25), border: 'rgba(255,154,77,0.7)' });
        tag(ctx, 'about 8 years from now', E.W / 2, 830, ramp(t, tBoy + 0.2, tBoy + 0.5), { size: 40 });
      } };
  } });

  // L. Hero: flying over dunes toward a methane sea in the rain
  const fL = K.dunes({ seed: 41, spacing: 70, height: 12, lake: [-30, -260, 150] });
  shots.push({ t0: tSelf - 0.1, t1: tEnd, build: async () => {
    const S = K.titanScene(fL, { size: 1000, seg: 320, cz: -200, fog: 0.0055, shadowBox: 8, sun: V(0.1, 0.5, -0.85), sunK: 0.6, clouds: 0.8 });
    S.scene.add(K.lake(-1.3)); const d = await K.dragonfly(); S.scene.add(d);
    const rn = K.rain({ n: 2500, R: 30, top: 30, opacity: 0.25 }); S.scene.add(rn);
    const c = cam(42);
    return { scene: S.scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: 1.05,
      update(lt, dur, t) {
        S.sky.userData.uni.t.value = lt;
        const z = -lt * 7, x = Math.sin(lt * 0.25) * 4; flyPose(d, fL, x, z, 10 + lt * 0.4, Math.PI / 2 - 0.1, 0.15, 0.06 * Math.cos(lt * 0.25)); d.userData.spin(t, 1);
        const p = d.position; const k = ease(lt / dur);
        const az = lerp(-0.8, 0.7, k); c.position.set(p.x + Math.sin(az) * 10.5, p.y + lerp(2.5, 1.2, k), p.z + Math.cos(az) * 10.5); c.lookAt(p.x, p.y - 0.9, p.z - 1);
        rn.userData.update(lt, c.position); rn.material.opacity = 0.25 * ramp(t, tRains - 0.3, tRains + 0.3);
        S.dl.position.copy(p).add(V(8, 40, -50)); S.dl.target.position.copy(p);
      },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'NOT UP FOR DEBATE', E.W / 2, 1150, { size: 100, color: YEL, alpha: ramp(t, tDebate - 0.1, tDebate + 0.15), pop: 0.85 + 0.15 * easeOut((t - tDebate) / 0.25), glow: GLOW });
        tag(ctx, 'NASA Dragonfly · arriving 2034', E.W / 2, 1150, ramp(t, tSelf + 0.3, tSelf + 0.6) * (1 - ramp(t, tDebate - 0.4, tDebate - 0.1)), { size: 40 });
      } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'NASA is sending a *drone*\nto Titan', xfade: 0.3 };
}
