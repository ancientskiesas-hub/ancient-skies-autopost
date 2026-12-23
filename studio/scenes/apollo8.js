import * as E from '../engine.js';
import { finder } from './common.js';
import { lensSky } from './space_kit.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
import { moonBall, dotTex } from './dec9b_kit.js';
import { lunarSurface, SUN, cloudyEarth } from './orbit_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'apollo8';
// "The Most Famous Photo of Earth Wasn't on the Schedule" (Apollo 8 Earthrise, Dec 24 2026).
// Everything is modeled: Blender CSM, cabin, Hasselblad, film magazines, flight plan, astronaut (blender_apollo8.py) + displaced lunar surface. Real photos: AS08-13-2329, AS08-14-2383, crew.
const W = E.W, H = E.H, GOLD = '#FFD84D';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tag = (ctx, s, x, y, a, opt = {}) => label(ctx, s, x, y, { size: 42, alpha: a, ...opt });
const pop = (t, t0, d = 0.3) => 0.86 + 0.14 * easeOut((t - t0) / d);
const cam = (fov = 38, near = 0.5, far = 60000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
const fadeIn = (t, t0, d = 0.3) => ramp(t, t0, t0 + d);
const fade = (t, a, b) => fadeIn(t, a) * (1 - ramp(t, b - 0.3, b));
function small(ctx, s, align = 'left', a = 0.85) { ctx.save(); ctx.globalAlpha = a; ctx.font = '600 24px Inter'; ctx.textAlign = align; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, align === 'left' ? 40 : W - 40, H - 44); ctx.restore(); }
async function sky(scene, gain = 0.5) { const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = gain; scene.add(L.mesh); return L; }
async function glb(n) { const g = await E.gltf(`assets/apollo8_${n}.glb`); g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material, k = m.name || ''; m.envMapIntensity = /mylar|chrome|alu|gold|nozzle|lens/.test(k) ? 1.5 : 1;
  if (/a8c_glass/.test(k)) { o.material = new THREE.MeshBasicMaterial({ color: 0x9fc4e0, transparent: true, opacity: 0.018, depthWrite: false }); o.castShadow = false; } }); return g; }
const COVER = (ctx, im, k, { z0 = 1, z1 = 1.1, fx = .5, fy = .5 } = {}) => { const s = Math.max(W / im.width, H / im.height) * lerp(z0, z1, k), dw = im.width * s, dh = im.height * s; ctx.drawImage(im, clamp(W / 2 - fx * dw, W - dw, 0), clamp(H / 2 - fy * dh, H - dh, 0), dw, dh); };
const blank = () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); return { scene, camera: cam() }; };

function pageTex() {   // the flight-plan page (drawn, then mapped onto the modeled booklet)
  const c = document.createElement('canvas'); c.width = 1000; c.height = 1300; const x = c.getContext('2d'); x.fillStyle = '#efe9d6'; x.fillRect(0, 0, 1000, 1300);
  const r = E.rng(4); for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(90,70,40,${r() * 0.05})`; x.fillRect(r() * 1000, r() * 1300, r() * 5, r() * 3); }
  x.fillStyle = '#16181c'; x.textAlign = 'center'; x.font = '700 52px "Courier New", monospace'; x.fillText('LUNAR ORBIT', 500, 130); x.fillText('PHOTO PLAN', 500, 190); x.fillRect(80, 225, 840, 5);
  const rows = ['LANDING SITE STRIP', 'TERMINATOR', 'FAR SIDE CRATERS', 'RED FILTER SET']; x.textAlign = 'left';
  rows.forEach((s, i) => { const y = 330 + i * 118; x.lineWidth = 6; x.strokeStyle = '#16181c'; x.strokeRect(100, y - 42, 50, 50); x.font = '700 46px "Courier New", monospace'; x.fillText(s, 190, y); if (i < 4) { x.strokeStyle = '#1d3f8f'; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.moveTo(106, y - 22); x.lineTo(124, y + 2); x.lineTo(164, y - 58); x.stroke(); } });
  x.fillRect(80, 1000, 840, 4); x.font = '700 40px "Courier New", monospace'; x.fillText('EARTH:', 100, 1085); x.fillStyle = '#a3201a'; x.fillText('(NOTHING LISTED)', 300, 1085); x.fillStyle = 'rgba(22,24,28,.55)'; x.font = '600 28px "Courier New", monospace'; x.fillText('ILLUSTRATION', 100, 1220);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.flipY = false; return t;
}

export async function config(caps) {
  const A = finder(caps); const tEnd = caps[caps.length - 1].t1 + 0.15;
  const tSched = A('not on the schedule') , tXmas = A("it's christmas"), t68 = A('1968'), tThree = A('three astronauts'), tFirst = A('the first humans'), tMoon = A('so the moon'), tBig = A('big moment'), tBut = A("but here's"), tUp = A('earth had'), tLaps = A('first three laps'), tMiss = A('missed it'),
    tFour = A('then on'), tRoll = A('the ship'), tSlide = A('and earth slides'), tHe = A('he says'), tCom = A('and the commander'), tHey = A('hey'), tNot = A("it's not scheduled"), tSo = A('so of course'), tTake = A('takes it'), tBW = A('in black'), tFilm = A("that's the film"), tNow = A("now he's"), tColor = A('color'), tPlanet = A('while our'), tClimb = A('climbs past'),
    tJim = A('jim lovell'), tDown = A('down a roll'), tThis = A('anders gets'), tEr = A('earthrise'), tReal = A('the real one'), tFlew = A('they flew'), t230 = A('230,000'), tShot = A('and the shot'), tHome = A('home'), tFollow = A('follow for');
  const shots = [], sfx = [], box = (t) => sfx.push(+t.toFixed(2)); const PAGE = pageTex();
  const REAL = await E.img('tex/real/earthrise_as08_14_2383.jpg'), BW = await E.img('tex/real/earthrise_bw_as08_13_2329.jpg'), CREW = await E.img('tex/real/apollo8_crew.jpg');

  // ---- shared: Moon + Earth outside (S units per km) ----
  async function outside(scene, { S = 10, gain = 1, yaw = 0, earth = 1, seg = 900 } = {}) {
    await sky(scene, 0.35); const land = await lunarSurface({ S, gain, seg }); land.rotation.y = yaw; scene.add(land); const sun = SUN.clone().applyAxisAngle(V(0, 1, 0), yaw);
    const e = await cloudyEarth({ radius: 62 * S * earth, sun: V(0.22, 0.95, 0.12), night: 0.05 }); e.rotation.set(-0.9, 1.0, 0.5); scene.add(e);   // drawn about 2.5x its true size in the sky
    // place Earth by elevation above the camera's level and azimuth from -Z (degrees)
    const put = (el, az = 0, D = 2000) => { const a = az * Math.PI / 180, b = el * Math.PI / 180; e.position.set(Math.sin(a) * Math.cos(b) * D * S, Math.sin(b) * D * S, -Math.cos(a) * Math.cos(b) * D * S); };
    const aim = (c, x, y) => { c.updateMatrixWorld(); const d = V(x, y, 0.1).sub(c.position).normalize(); e.position.copy(c.position).addScaledVector(d, 2000 * S); };   // put Earth behind a point of the window
    return { land, e, put, sun, aim };
  }
  const HOR = -19.8;     // the lunar horizon sits ~20 deg below level from 110 km up

  // ---- shared: ship in orbit; 1 unit = 1 m near the ship, terrain at S=10 ----
  async function orbit({ yaw = 0, gain = 1, earth = 1 } = {}) {
    const scene = new THREE.Scene(); const o = await outside(scene, { yaw, gain, earth }); const ship = new THREE.Group(), body = await glb('csm'); ship.add(body); scene.add(ship);
    scene.environment = spaceEnv(o.sun, { fill: 0.25, renderer: E.renderer }); scene.environmentIntensity = 0.75;
    const L = new THREE.DirectionalLight(0xfff4e6, 4.0); L.position.copy(o.sun).multiplyScalar(40); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 90 }); L.shadow.bias = -0.0004; L.shadow.normalBias = 0.02; scene.add(L);
    const b = new THREE.DirectionalLight(0xb8a890, 0.55); b.position.set(0, -20, 0); scene.add(b); const f = new THREE.DirectionalLight(0xdfe6ff, 0.9); f.position.set(4, 6, 20); scene.add(f); return { scene, ship, body, ...o };
  }
  // ---- shared: cabin with the window; 1 unit = 1 m, terrain at S=0.1 ----
  async function cabin({ yaw = 0.5, earth = 1.35, dim = 1 } = {}) {
    const scene = new THREE.Scene(); const o = await outside(scene, { S: 0.1, yaw, gain: 0.95, earth, seg: 700 }); const wall = await glb('cabin'); scene.add(wall);
    scene.environment = spaceEnv(V(-0.5, 0.7, 0.6).normalize(), { fill: 0.5, renderer: E.renderer }); scene.environmentIntensity = 0.32 * dim;
    const s = new THREE.SpotLight(0xffe2b8, 5.5 * dim, 6, 0.75, 0.7, 1.6); s.position.set(-0.75, 1.15, 1.1); s.target.position.set(0, 0, 0); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.camera.near = 0.2; s.shadow.camera.far = 5; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.004; scene.add(s, s.target);
    const w = new THREE.PointLight(0xcfe0ff, 0.32, 2.2, 1.6); w.position.set(0, -0.02, 0.12); scene.add(w); const r = new THREE.PointLight(0x7fb0ff, 0.28 * dim, 3, 1.4); r.position.set(0.8, -0.5, 0.7); scene.add(r);
    const kf = new THREE.PointLight(0xffe9cc, 0.55 * dim, 3, 1.5); kf.position.set(-0.35, 0.45, 1.15); scene.add(kf); return { scene, wall, w, ...o };
  }
  async function hassy(mag = 'bw') { const g = new THREE.Group(); g.add(await glb('hassy')); const m = {}; for (const k of ['bw', 'color']) { m[k] = await glb('mag_' + k); m[k].visible = k === mag; g.add(m[k]); } g.userData = m; return g; }  // lens along +X
  async function plan() { const g = await glb('plan'); g.traverse((o) => { if (o.isMesh && /a8p_page/.test(o.material.name)) { o.material = new THREE.MeshStandardMaterial({ map: PAGE, roughness: 0.9, side: THREE.DoubleSide }); } }); g.rotation.x = Math.PI / 2; const p = new THREE.Group(); p.add(g); return p; }   // faces +Z

  // ---------- A. Hook: the window, the camera and the photo plan ----------
  shots.push({ t0: 0, t1: tXmas - 0.12, build: async () => {
    const C = await cabin({ yaw: 0.35 }); const c = cam(40, 0.03, 2000); const h = await hassy(); C.scene.add(h); const pl = await plan(); C.scene.add(pl); C.put(HOR + 3.8, -2);
    return { scene: C.scene, camera: c, bloom: [0.35, 0.5, 0.85], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur), b = ease((t - tSched + 0.6) / 1.0); c.position.set(lerp(0.12, 0.03, k), lerp(0.40, 0.36, k), lerp(1.16, 1.0, k)); c.lookAt(lerp(0.02, 0, k), lerp(-0.02, -0.05, k), 0);
        C.aim(c, lerp(0.05, 0.02, k), lerp(0.02, 0.045, k));
        h.position.set(lerp(-0.13, -0.15, k), lerp(-0.13, -0.10, k) + Math.sin(lt * 1.1) * 0.005, 0.30); h.rotation.set(0.12 + lt * 0.03, -0.45 + lt * 0.05, 0.12 + Math.sin(lt * 0.8) * 0.03); h.scale.setScalar(0.8);
        pl.position.set(lerp(0.3, 0.085, b), lerp(-0.42, -0.17, b) + Math.sin(lt * 0.9 + 1) * 0.004, 0.36); pl.rotation.set(-0.12, -0.12, lerp(0.35, 0.07, b)); pl.scale.setScalar(0.66); } };
  } });
  box(0.05);

  // ---------- B. Christmas Eve 1968: Apollo 8 over the Moon ----------
  shots.push({ t0: tXmas - 0.12, t1: tThree - 0.1, cut: true, build: async () => {
    const O = await orbit({ yaw: 0.3 }); const c = cam(38); O.e.visible = false;
    return { scene: O.scene, camera: c, bloom: [0.35, 0.45, 0.88], exposure: 1.0,
      update(lt) { O.ship.rotation.set(-0.35, 0, 1.15); O.body.rotation.y = 0.5 + lt * 0.05; O.ship.position.set(-1.6 - lt * 0.2, 1.2, 0); O.land.position.set(0, 0, lt * 90); c.position.set(-4 + lt * 0.5, 5.0, 29 - lt * 0.8); c.lookAt(0, -2.6, 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'APOLLO 8', W / 2, 1105, fadeIn(t, tXmas + 0.1), { size: 40 }); bigText(ctx, 'DEC 24, 1968', W / 2, 1230, { size: 128, color: GOLD, alpha: fadeIn(t, t68 - 0.25), pop: pop(t, t68 - 0.25), glow: 'rgba(255,200,80,0.45)' }); } };
  } });
  box(tXmas + 0.1);
  // ---------- B2. The crew (real photo) ----------
  shots.push({ t0: tThree - 0.1, t1: tFirst - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0.1, 1],
    overlay(ctx, lt, dur, t) { COVER(ctx, CREW, ease(lt / (dur + .5)), { z0: 1.0, z1: 1.09, fx: .5, fy: .45 }); tag(ctx, 'Lovell · Anders · Borman', W / 2, 1210, fadeIn(t, tThree + 0.3), { size: 40, pop: pop(t, tThree + 0.3) }); small(ctx, 'Image: NASA'); } }) });
  box(tThree + 0.3);
  // ---------- C. First humans ever / the Moon should be the big moment: over the ship, craters sliding by ----------
  shots.push({ t0: tFirst - 0.1, t1: tBut - 0.1, cut: true, build: async () => {
    const O = await orbit({ yaw: 0.95, gain: 1.15 }); const c = cam(42); O.e.visible = false;
    return { scene: O.scene, camera: c, bloom: [0.35, 0.45, 0.88], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); O.ship.rotation.set(-1.9, 0.0, -0.35 + lt * 0.03); O.ship.position.set(0, 0, 0); O.land.position.set(-200, 0, -500 + lt * 110); c.position.set(lerp(9, 6, k), lerp(14, 18, k), lerp(20, 17, k)); c.lookAt(-1.6, lerp(-3.4, -2.8, k), lerp(-1, 0, k)); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'first humans to orbit the Moon', W / 2, 1200, fade(t, tFirst + 0.2, tMoon), { size: 40, pop: pop(t, tFirst + 0.2) }); } };
  } });
  box(tFirst + 0.2);

  // ---------- D. Three laps, three missed Earthrises ----------
  shots.push({ t0: tBut - 0.1, t1: tFour - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.7); const c = cam(36, 0.05, 3000); const sun = V(0.75, 0.35, 0.6).normalize();
    const mo = await moonBall(3); mo.userData.mesh.material.bumpScale = 1.2; mo.position.set(0, -1.6, 0); mo.rotation.set(0.1, 0.8, 0); scene.add(mo);
    const e = await cloudyEarth({ radius: 1.7, sun: V(0.8, 0.5, 0.35) }); e.position.set(1.2, 9.2, -13); e.rotation.set(0.35, 1.0, 0.2); scene.add(e);
    const L = new THREE.DirectionalLight(0xfff4e6, 3.6); L.position.copy(sun).multiplyScalar(30); scene.add(L); scene.add(new THREE.AmbientLight(0x202838, 0.45)); scene.environment = spaceEnv(sun, { fill: 0.4, renderer: E.renderer }); scene.environmentIntensity = 0.5;
    const ship = await glb('csm'); ship.traverse((o) => { o.castShadow = o.receiveShadow = false; }); const sg = new THREE.Group(); sg.add(ship); sg.scale.setScalar(0.15); scene.add(sg);
    const RO = 3.55, tilt = new THREE.Euler(0.42, 0, -0.32), P = (a) => V(Math.cos(a) * RO, 0, Math.sin(a) * RO).applyEuler(tilt).add(mo.position);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(RO, 0.012, 10, 240), new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.65 })); ring.rotation.x = Math.PI / 2; const rg = new THREE.Group(); rg.add(ring); rg.rotation.copy(tilt); rg.position.copy(mo.position); scene.add(rg);
    // laps finish at evenly spaced beats up to "three laps", passing the Earth-side at each finish
    const beats = [tUp + 0.55, (tUp + 0.55 + tLaps + 0.55) / 2, tLaps + 0.55], a0 = -Math.PI * 0.30; const lap = (t) => { const s = tBut - 0.1; if (t < beats[0]) return (t - s) / (beats[0] - s) * 0.85 + 0.15; if (t < beats[1]) return 1 + (t - beats[0]) / (beats[1] - beats[0]); if (t < beats[2]) return 2 + (t - beats[1]) / (beats[2] - beats[1]); return 3 + (t - beats[2]) * 0.12; };
    return { scene, camera: c, bloom: [0.5, 0.5, 0.82], exposure: 1.05,
      update(lt, dur, t) { const a = a0 + lap(t) * Math.PI * 2, p = P(a), q = P(a + 0.02); sg.position.copy(p); sg.up.copy(p.clone().sub(mo.position).normalize()); sg.quaternion.setFromUnitVectors(V(0, 1, 0), q.sub(p).normalize()); mo.rotation.y = 0.8 + lt * 0.015; e.rotation.y = 1 + lt * 0.04; c.position.set(lerp(-1.2, 0.4, lt / dur), 3.4, 24 - lt * 0.25); c.lookAt(0, 0.7, 0); },
      overlay(ctx, lt, dur, t) { const pe = project(e.position, c); tag(ctx, 'Earth, coming up', pe.x, pe.y + 175, fadeIn(t, tUp + 0.1), { size: 34, bg: null, border: null });
        beats.forEach((b, i) => { const x = W / 2 + (i - 1) * 290, a = fadeIn(t, b - 0.1); label(ctx, `LAP ${i + 1}`, x, 1205, { size: 46, alpha: a, pop: pop(t, b - 0.1) }); const m = fadeIn(t, tMiss + i * 0.22, 0.15); bigText(ctx, '✗', x + 95, 1160, { size: 110, color: '#ff5b4a', alpha: m, pop: 1.5 - 0.5 * m }); }); small(ctx, 'Illustration · not to scale'); } };
  } });
  { const b0 = tUp + 0.55, b2 = tLaps + 0.55; box(b0 - 0.1); box((b0 + b2) / 2 - 0.1); box(b2 - 0.1); }

  // ---------- E. Lap four: the ship rolls and Earth comes up over the horizon ----------
  shots.push({ t0: tFour - 0.1, t1: tSlide - 0.05, cut: true, build: async () => {
    const O = await orbit({ yaw: 0.3, earth: 1.5 }); const c = cam(38);
    return { scene: O.scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: 1.0,
      update(lt, dur, t) { const r = ease((t - tRoll) / 2.2); O.put(HOR + 0.1 + lt * 1.5, 1.5); O.ship.rotation.set(-1.45, 0, 0); O.body.rotation.y = -0.6 + r * 2.4; O.ship.position.set(-1.7, -7.6, -6); O.land.position.set(150, 0, lt * 90); c.position.set(1.4 - lt * 0.2, 2.1, 22 - lt * 0.5); c.lookAt(0.2, -5.2, -3); },
      overlay(ctx, lt, dur, t) { label(ctx, 'LAP 4', W / 2, 330, { size: 64, color: GOLD, alpha: fadeIn(t, tFour), pop: pop(t, tFour), border: 'rgba(255,216,77,0.7)' }); small(ctx, 'Illustration · Earth enlarged'); } };
  } });
  box(tFour);

  // ---------- F. Earth slides into Bill Anders' window ----------
  shots.push({ t0: tSlide - 0.05, t1: tHe - 0.05, cut: true, build: async () => {
    const C = await cabin({ yaw: 0.35, earth: 1.5 }); const c = cam(36, 0.03, 2000);
    return { scene: C.scene, camera: c, bloom: [0.4, 0.5, 0.82], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0.05, 0.27, lerp(0.92, 0.76, k)); c.lookAt(0, -0.045, 0); C.aim(c, lerp(-0.30, 0.0, easeOut(lt / (dur * 0.95))), 0.0 + lt * 0.006); },
      overlay(ctx, lt, dur, t) { tag(ctx, "Bill Anders' window", W / 2, 1205, fadeIn(t, tSlide + 0.7), { size: 40, pop: pop(t, tSlide + 0.7) }); } };
  } });
  box(tSlide + 0.7);
  // ---------- F2. "Oh my God, look at that picture over there!" ----------
  shots.push({ t0: tHe - 0.05, t1: tCom - 0.05, cut: true, build: async () => {
    const C = await cabin({ yaw: 0.35, earth: 1.5, dim: 0.9 }); const c = cam(42, 0.03, 2000); const m = await glb('crew'); m.rotation.y = 0; const mg = new THREE.Group(); mg.add(m); C.scene.add(mg); const h = await hassy(); h.scale.setScalar(0.85); h.position.set(-0.012, 0.245, -0.245); h.rotation.y = Math.PI / 2; mg.add(h); C.w.intensity = 0.1;
    return { scene: C.scene, camera: c, bloom: [0.4, 0.5, 0.82], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); mg.position.set(0.17, -0.30, 0.52 - 0.05 * k); mg.rotation.set(0.02, 0.32 + 0.03 * Math.sin(lt * 2), 0.03 * Math.sin(lt * 1.4)); c.position.set(-0.16, 0.34, lerp(1.36, 1.25, k)); c.lookAt(0.05, -0.07, 0); C.aim(c, -0.045, 0.05 + lt * 0.006); },
      overlay(ctx, lt, dur, t) { label(ctx, 'BILL ANDERS', W / 2, 330, { size: 50, color: GOLD, alpha: fadeIn(t, tHe + 0.1), pop: pop(t, tHe + 0.1), border: 'rgba(255,216,77,0.7)' }); } };
  } });
  box(tHe + 0.1);
  // ---------- F3. "Don't take that, it's not scheduled" ----------
  shots.push({ t0: tCom - 0.05, t1: tSo - 0.05, cut: true, build: async () => {
    const C = await cabin({ yaw: 0.35, earth: 1.5 }); const c = cam(36, 0.03, 2000); const pl = await plan(); C.scene.add(pl);
    return { scene: C.scene, camera: c, bloom: [0.35, 0.5, 0.85], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); pl.position.set(0.0, lerp(-0.045, -0.03, k), 0.40); pl.rotation.set(-0.06, lerp(0.22, 0.05, k), lerp(-0.1, -0.03, k)); c.position.set(0.02, 0.05, lerp(0.98, 0.9, k)); c.lookAt(0, 0.0, 0.3); C.aim(c, 0.07, 0.10); },
      overlay(ctx, lt, dur, t) { label(ctx, 'COMMANDER FRANK BORMAN', W / 2, 330, { size: 46, color: GOLD, alpha: fadeIn(t, tCom + 0.1), pop: pop(t, tCom + 0.1), border: 'rgba(255,216,77,0.7)' });
        const a = fadeIn(t, tNot + 0.15, 0.12); if (a > 0) { ctx.save(); ctx.translate(W / 2, 830); ctx.rotate(-0.2); const s = 1.4 - 0.4 * a; ctx.scale(s, s); ctx.globalAlpha = a; ctx.strokeStyle = ctx.fillStyle = '#e5382b'; ctx.lineWidth = 12; E.roundRect(ctx, -385, -78, 770, 156, 20); ctx.fillStyle = 'rgba(20,6,6,.55)'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff5b4a'; ctx.font = '112px Anton'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('NOT SCHEDULED', 0, 8); ctx.restore(); } } };
  } });
  box(tCom + 0.1);

  // ---------- G. So of course, he takes it ----------
  shots.push({ t0: tSo - 0.05, t1: tBW - 0.05, cut: true, build: async () => {
    const C = await cabin({ yaw: 0.35, earth: 1.5 }); const c = cam(36, 0.03, 2000); const h = await hassy(); C.scene.add(h); C.w.intensity = 0.05;
    return { scene: C.scene, camera: c, bloom: [0.35, 0.5, 0.85], exposure: 1.08,
      update(lt, dur, t) { const k = easeOut(lt / 0.8); h.position.set(lerp(-0.12, -0.075, k), lerp(-0.3, -0.055, k), 0.34); h.rotation.set(0, lerp(0.3, 0.62, k), 0.10); h.scale.setScalar(0.9); c.position.set(0.0, 0.13, lerp(1.0, 0.94, ease(lt / dur))); c.lookAt(0.0, 0.0, 0); C.aim(c, 0.055, 0.075); },
      overlay(ctx, lt, dur, t) { const s = t - (tTake + 0.42); if (s > 0 && s < 0.3) { ctx.save(); ctx.globalAlpha = 1 - s / 0.3; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore(); } } };
  } });
  // ---------- G2. In black and white (real AS08-13-2329) ----------
  shots.push({ t0: tBW - 0.05, t1: tFilm - 0.15, cut: true, build: async () => ({ ...blank(), bloom: [0, 0.1, 1],
    overlay(ctx, lt, dur, t) { COVER(ctx, BW, ease(lt / (dur + .4)), { z0: 1.0, z1: 1.08, fx: .5, fy: .5 }); tag(ctx, 'the real first shot', W / 2, 330, fadeIn(t, tBW + 0.15), { size: 44, pop: pop(t, tBW + 0.15) }); small(ctx, 'Image: NASA (AS08-13-2329)'); } }) });
  box(tBW + 0.15);
  // ---------- G3. ...because that's the film he had loaded ----------
  shots.push({ t0: tFilm - 0.15, t1: tNow - 0.05, cut: true, build: async () => {
    const C = await cabin({ yaw: 0.35, earth: 1.5 }); const c = cam(30, 0.03, 2000); const h = await hassy(); C.scene.add(h);
    return { scene: C.scene, camera: c, bloom: [0.35, 0.5, 0.85], exposure: 1.12,
      update(lt, dur) { const k = ease(lt / dur); h.position.set(0, -0.02, 0.35); h.rotation.set(0.0, lerp(1.95, 2.25, k), 0.0); c.position.set(-0.02, lerp(0.20, 0.17, k), lerp(0.86, 0.78, k)); c.lookAt(-0.005, 0.0, 0.35); C.aim(c, 0.1, 0.12); } };
  } });

  // ---------- H. Scrambling for colour: film magazines everywhere ----------
  shots.push({ t0: tNow - 0.05, t1: tPlanet - 0.05, cut: true, build: async () => {
    const C = await cabin({ yaw: 0.35, earth: 1.5 }); const c = cam(40, 0.03, 2000); const M = []; const spec = [[-0.13, 0.06, .42, 0], [0.12, -0.05, .5, 1], [-0.05, -0.17, .55, 2], [0.13, 0.19, .34, 3], [-0.17, 0.25, .25, 4], [0.02, 0.07, .30, 5]];
    for (const s of spec) { const g = await glb('mag_bw'); const p = new THREE.Group(); p.add(g); g.position.x = 0.035; C.scene.add(p); M.push([p, s]); }
    return { scene: C.scene, camera: c, bloom: [0.35, 0.5, 0.85], exposure: 1.1,
      update(lt) { for (const [p, [x, y, z, i]] of M) { p.position.set(x + Math.sin(lt * 1.3 + i * 2) * 0.025, y + Math.cos(lt * 1.1 + i) * 0.03 + lt * 0.012, z); p.rotation.set(lt * (0.5 + i * 0.13) + i, 1.6 + lt * (0.7 - i * 0.1) + i * 0.4, lt * 0.35 + i * 0.7); } c.position.set(Math.sin(lt * 1.7) * 0.05, 0.10 + Math.sin(lt * 2.3) * 0.015, 1.06 - lt * 0.05); c.lookAt(Math.sin(lt * 2) * 0.02, 0.0, 0.2); C.aim(c, 0.03, 0.04 + lt * 0.01); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'color film?!', W / 2, 1205, fadeIn(t, tColor - 0.1), { size: 48, color: GOLD, pop: pop(t, tColor - 0.1) }); } };
  } });
  box(tColor - 0.1);
  // ---------- H2. while our whole planet climbs past the window ----------
  shots.push({ t0: tPlanet - 0.05, t1: tJim - 0.05, cut: true, build: async () => {
    const C = await cabin({ yaw: 0.35, earth: 2.0 }); const c = cam(32, 0.03, 2000);
    return { scene: C.scene, camera: c, bloom: [0.45, 0.5, 0.82], exposure: 1.08,
      update(lt, dur) { const k = lt / dur; c.position.set(0.0, 0.17, 0.62); c.lookAt(0, -0.035, 0); C.aim(c, lerp(-0.02, 0.02, k), lerp(-0.09, 0.27, k)); } };
  } });

  // ---------- I. Jim Lovell finds the colour roll; it clicks on ----------
  shots.push({ t0: tJim - 0.05, t1: tThis + 0.35, cut: true, build: async () => {
    const C = await cabin({ yaw: 0.35, earth: 1.5 }); const c = cam(34, 0.03, 2000); const h = await hassy('none'); C.scene.add(h); const mg = await glb('mag_color'); C.scene.add(mg); const tC = tDown + 0.45;
    return { scene: C.scene, camera: c, bloom: [0.35, 0.5, 0.85], exposure: 1.12,
      update(lt, dur, t) { const k = ease((t - tJim) / (tC - tJim)), on = 1 - k, kick = Math.max(0, 1 - Math.abs(t - tC - 0.04) / 0.09); h.position.set(0.02 + kick * 0.004, -0.045, 0.36); h.rotation.set(0.02, 2.55 - 0.12 * Math.sin(lt * 0.6), 0.03); h.updateMatrixWorld();
        const o = V(-0.02 - on * 0.34, on * 0.10, on * 0.05).applyMatrix4(h.matrixWorld); mg.position.copy(o); mg.rotation.set(h.rotation.x + on * 2.6, h.rotation.y - on * 1.0, h.rotation.z + on * 0.9); if (on < 0.001) mg.position.copy(V(0, 0, 0).applyMatrix4(h.matrixWorld)); else mg.position.lerp(V(0, 0, 0).applyMatrix4(h.matrixWorld), k * k);
        c.position.set(-0.05, 0.13, lerp(0.98, 0.88, ease(lt / dur))); c.lookAt(0.0, -0.01, 0.33); C.aim(c, 0.08, 0.13); },
      overlay(ctx, lt, dur, t) { label(ctx, 'JIM LOVELL', W / 2, 330, { size: 50, color: GOLD, alpha: fadeIn(t, tJim + 0.1), pop: pop(t, tJim + 0.1), border: 'rgba(255,216,77,0.7)' }); } };
  } });
  box(tJim + 0.1);

  // ---------- J. Earthrise (the real photo) ----------
  shots.push({ t0: tThis + 0.35, t1: tFlew - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0.1, 1],
    overlay(ctx, lt, dur, t) { COVER(ctx, REAL, ease(lt / (dur + .6)), { z0: 1.0, z1: 1.16, fx: .565, fy: .52 }); bigText(ctx, 'EARTHRISE', W / 2, 420, { size: 170, color: '#fff', alpha: fadeIn(t, tEr - 0.05), pop: pop(t, tEr - 0.05), glow: 'rgba(120,170,255,0.5)' }); tag(ctx, 'the real photo · December 24, 1968', W / 2, 560, fadeIn(t, tReal - 0.4), { size: 38, pop: pop(t, tReal - 0.4) }); small(ctx, 'Image: NASA / Bill Anders (AS08-14-2383)'); } }) });
  box(tReal - 0.4);

  // ---------- K. 230,000 miles to see the Moon ----------
  shots.push({ t0: tFlew - 0.1, t1: tShot - 0.05, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.75); const c = cam(40, 0.05, 3000), sun = V(-0.8, 0.35, 0.65).normalize(); const e = await cloudyEarth({ radius: 2.6, sun }); e.position.set(-2.1, -6.2, 0); e.rotation.set(0.35, 0.2, 0.2); scene.add(e);
    const mo = await moonBall(0.95); mo.position.set(2.0, 6.6, -3); scene.add(mo); const L = new THREE.DirectionalLight(0xfff4e6, 3.4); L.position.copy(sun).multiplyScalar(30); scene.add(L); scene.add(new THREE.AmbientLight(0x202838, 0.4)); scene.environment = spaceEnv(sun, { fill: 0.4, renderer: E.renderer }); scene.environmentIntensity = 0.6;
    const cv = new THREE.CatmullRomCurve3([V(-0.4, -4.3, 1.9), V(2.6, -2.4, 1.4), V(1.2, 1.6, 0), V(0.3, 5.0, -1.8), V(1.1, 6.6, -1.9)]); const NP = 260, tub = new THREE.Mesh(new THREE.TubeGeometry(cv, NP, 0.022, 10), new THREE.MeshBasicMaterial({ color: 0xffd36a })); scene.add(tub); const total = tub.geometry.index.count;
    const ship = await glb('csm'); const sg = new THREE.Group(); sg.add(ship); sg.scale.setScalar(0.17); scene.add(sg);
    return { scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 1.05,
      update(lt, dur) { const k = clamp(0.04 + ease(lt / (dur * 1.02)) * 0.93); tub.geometry.setDrawRange(0, Math.floor(NP * k) / NP * total); const p = cv.getPointAt(k), d = cv.getTangentAt(k); sg.position.copy(p); sg.quaternion.setFromUnitVectors(V(0, 1, 0), d); e.rotation.y = 0.2 + lt * 0.06; c.position.set(lerp(0.8, -0.4, lt / dur), lerp(-1.5, 0.3, lt / dur), 23); c.lookAt(0, 0.2, 0); },
      overlay(ctx, lt, dur, t) { bigText(ctx, '230,000+ miles', W / 2, 1215, { size: 124, color: GOLD, alpha: fadeIn(t, t230 - 0.1), pop: pop(t, t230 - 0.1), glow: 'rgba(255,200,80,0.45)' }); small(ctx, 'Illustration · not to scale'); } };
  } });

  // ---------- L. Home ----------
  shots.push({ t0: tShot - 0.05, t1: tEnd, cut: true, build: async () => {
    const O = await orbit({ yaw: 0.3, earth: 2.6 }); const c = cam(40);
    return { scene: O.scene, camera: c, bloom: [0.45, 0.55, 0.82], exposure: 1.0,
      update(lt, dur) { O.put(HOR + 3.6 + lt * 1.0, 1.5); O.e.rotation.y = 1.0 + lt * 0.03; O.ship.rotation.set(-1.5, 0.0, -0.12); O.body.rotation.y = 1.4 + lt * 0.05; O.ship.position.set(-4.4 + lt * 0.12, -10.6, -10 - lt * 0.9); O.land.position.set(-250, 0, 200 + lt * 80); c.position.set(0, 1.0, 19); c.lookAt(0, -4.6, -6); },
      overlay(ctx, lt, dur, t) { bigText(ctx, 'HOME', W / 2, 330, { size: 190, color: '#fff', alpha: fade(t, tHome - 0.05, tFollow + 0.1), pop: pop(t, tHome - 0.05), glow: 'rgba(120,170,255,0.6)' }); small(ctx, 'Illustration · Earth enlarged'); } };
  } });

  window.__sfx = sfx; window.__marks = { shutter: tTake + 0.42, click: tDown + 0.45, stamp: tNot + 0.15 };
  return { captions: caps, duration: tEnd, hook: "The photo that\n*wasn't on the schedule*", shots, xfade: 0.35 };
}
