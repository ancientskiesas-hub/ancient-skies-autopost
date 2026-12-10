import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as D from './dec9b_kit.js';
import { starBall } from './dec9_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank } = K;
export const CAPS = 'imap_filament';

// "NASA just found a filament at the edge of our solar system" (Dec 9 batch 2, NEWS). IMAP first-six-months results, AGU Dec 8 2026.
const BOXES = [0];

export async function config(caps) {
  const T = K.finder(caps);
  const tBub = T('bubble.'), tIsnt = T("isn't"), tSo = T("so here's"), tWind = T('wind'), tEvery = T('every direction'), tThat = T('that wind'), tHelio = T('heliosphere'),
    tPlanet = T('every planet'), tShield = T('shields'), tCosmic = T('cosmic'), tNasa = T("nasa's"), tSix = T('six'), tFound = T('it found'), tFil = T('filament'),
    tSci = T('scientists'), tFast = T('fast'), tSlow = T('slow'), tCrash = T('crash'), tSwirl = T('swirls'), tScal = T('scallop'), tFirst = T("it's the first"), tVortex = T('vortex'),
    tHere = T('and here'), t10 = T('10'), tNever = T('never'), tPark = T("it's parked"), tMil = T('million'), tCatch = T('catching'), tBack = T('back'), tWall = T('so the wall'),
    tWavy = T('wavy'), tMoving = T('moving'), tEnd = caps[caps.length - 1].t1 + 0.5;
  BOXES.push(...[tHelio, tNasa + 0.2, tFound + 0.6, tPark].map((x) => +x.toFixed(3)));
  const IM = { chamber: await E.img('tex/real/imap_chamber.jpg') };
  const VIZ = await D.frames('tex/real/imap_viz', 210);
  const shots = [];

  // heliosphere scene: Sun at the centre, bubble nose pointing up (tail down) so it fits the vertical frame
  async function helio({ wind = true } = {}) {
    const { scene, c } = await D.space({ fov: 40, stars: 0.4 });
    const sun = starBall(0.5, { gain: 2.2 }); scene.add(sun); const halo = E.sunSprite(6); scene.add(halo);
    const hb = D.heliosphere(10); hb.rotation.z = -Math.PI / 2; scene.add(hb);
    const sw = wind ? D.radialStream({ n: 5000, r0: 0.6, r1: 9.5, speed: 3, size: 0.12, opacity: 0.5 }) : null; if (sw) scene.add(sw);
    // planet orbits (tiny, near the Sun)
    for (const r of [0.9, 1.3, 2.0, 2.8]) { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.005, r + 0.005, 128), new THREE.MeshBasicMaterial({ color: 0x8fa8ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2 + 0.25; scene.add(m); }
    return { scene, c, sun, hb, sw };
  }
  const tick = (o, lt) => { o.sun.userData.uni.t.value = lt; o.hb.material.uniforms.t.value = lt; o.sw?.userData.update(lt); };
  const viz = (ctx, t, t0, { z0 = 1.0, z1 = 1.12, fx = 0.42 } = {}) => { const f = VIZ[Math.min(VIZ.length - 1, Math.floor((t - t0) * 15))]; const k = ease(clamp((t - t0) / 8));
    // crop the 16:9 frame around the bubble's nose so it fills the vertical frame
    D.cropPhoto(ctx, f, [f.width * 0.04, 0, f.width * 0.62, f.height], k, { z0, z1, fx, fy: 0.5 }); };

  // A. Hook: the bubble around the solar system; its edge turns wavy
  shots.push({ t0: 0, t1: tSo - 0.1, build: async () => {
    const o = await helio();
    return { scene: o.scene, camera: o.c, bloom: [0.7, 0.5, 0.6], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); tick(o, lt); o.c.position.set(lerp(-10, 8, k), lerp(8, 4, k), lerp(60, 54, k)); o.c.lookAt(0, -9, 0); o.hb.material.uniforms.wavy.value = ramp(t, tIsnt - 0.2, tIsnt + 0.6); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'A BUBBLE', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tBub - 0.6, tBub - 0.4) * (1 - ramp(t, tIsnt - 0.3, tIsnt - 0.1)), pop: pop(t, tBub - 0.6), glow: GLOW });
        bigText(ctx, "ISN'T SMOOTH", W / 2, 1150, { size: 130, color: '#fff', alpha: ramp(t, tIsnt - 0.1, tIsnt + 0.1), pop: pop(t, tIsnt - 0.1) });
        credit(ctx, 'Illustration'); } };
  } });

  // B. The Sun blasts the solar wind out in every direction
  shots.push({ t0: tSo - 0.1, t1: tThat - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 40 }); const sun = starBall(2.2, { gain: 2.0 }); scene.add(sun); const h = E.sunSprite(14); scene.add(h);
    const sw = D.radialStream({ n: 9000, r0: 2.3, r1: 30, speed: 6, size: 0.22, opacity: 0.75 }); scene.add(sw);
    return { scene, camera: c, bloom: [0.8, 0.5, 0.55], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, 1, lerp(16, 22, k)); c.lookAt(0, 0, 0); sun.userData.uni.t.value = lt; sun.rotation.y = lt * 0.05; sw.userData.update(lt); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'SOLAR WIND', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tWind - 0.1, tWind + 0.1), pop: pop(t, tWind - 0.1), glow: GLOW });
        tag(ctx, 'particles, in every direction', W / 2, 1270, ramp(t, tEvery - 0.1, tEvery + 0.2), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // C. Pull back: the wind carves out the heliosphere
  shots.push({ t0: tThat - 0.1, t1: tPlanet - 0.1, build: async () => {
    const o = await helio();
    return { scene: o.scene, camera: o.c, bloom: [0.7, 0.5, 0.6], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); tick(o, lt); o.c.position.set(lerp(1, -6, k), lerp(2, 6, k), lerp(9, 58, k)); o.c.lookAt(0, lerp(0, -9, k), 0); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'THE HELIOSPHERE', W / 2, 470, ramp(t, tHelio, tHelio + 0.3), { size: 50, pop: pop(t, tHelio), sub: 'the Sun\'s giant bubble' });
        bigText(ctx, 'GIANT BUBBLE', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tThat + 1.2, tThat + 1.4), pop: pop(t, tThat + 1.2), glow: GLOW });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // D. Every planet inside; cosmic rays from the galaxy mostly bounce off the edge
  shots.push({ t0: tPlanet - 0.1, t1: tNasa - 0.1, build: async () => {
    const o = await helio({ wind: false }); const r = E.rng(7); const rays = [];
    for (let i = 0; i < 40; i++) { const g = D.glow(0.9, 'rgba(255,255,255,1)', 'rgba(140,200,255,0.6)'); const a = r() * 6.283, b = (r() - 0.5) * 1.4; const d = V(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)); rays.push({ g, d, ph: r() }); o.scene.add(g); }
    return { scene: o.scene, camera: o.c, bloom: [0.75, 0.5, 0.55], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); tick(o, lt); o.c.position.set(-6, 5, 58); o.c.lookAt(0, -8, 0);
        for (const R of rays) { const f = (R.ph + lt * 0.35) % 1; const dist = lerp(40, 10.6, Math.min(1, f * 1.15)); R.g.position.copy(R.d).multiplyScalar(dist); R.g.material.opacity = f < 0.87 ? 1 : 1 - (f - 0.87) / 0.13; R.g.scale.setScalar(f > 0.8 ? 1.6 : 0.9); } },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'A SHIELD', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tShield - 0.1, tShield + 0.1), pop: pop(t, tShield - 0.1), glow: GLOW });
        tag(ctx, 'against cosmic radiation', W / 2, 1270, ramp(t, tCosmic - 0.1, tCosmic + 0.2), { size: 34 });
        tag(ctx, 'every planet lives inside', W / 2, 470, ramp(t, tPlanet + 0.2, tPlanet + 0.5), { size: 36 });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // E. Real photo: NASA's IMAP spacecraft before launch
  shots.push({ t0: tNasa - 0.1, t1: tFound + 0.5, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { K.photo(IM.chamber, ctx, ease(lt / dur), { fx: 960, fy: 640, z0: 1.0, z1: 1.15 });
      tag(ctx, "NASA's IMAP", W / 2, 470, ramp(t, tNasa + 0.2, tNasa + 0.5), { size: 46, pop: pop(t, tNasa + 0.2), sub: 'real photo · in a test chamber, 2025' });
      bigText(ctx, '6 MONTHS', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tSix - 0.1, tSix + 0.1), pop: pop(t, tSix - 0.1), glow: GLOW });
      tag(ctx, 'mapping the bubble', W / 2, 1270, ramp(t, tSix + 0.5, tSix + 0.8), { size: 34 });
      credit(ctx, 'Real photo · NASA/Johns Hopkins APL/Princeton/Ed Whitman'); } }) });

  // F. NASA's visualization of the filament found in IMAP's maps
  shots.push({ t0: tFound + 0.5, t1: tSci - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { viz(ctx, t, tFound + 0.5);
      tag(ctx, 'NASA visualization', W / 2, 470, ramp(t, tFound + 0.6, tFound + 0.9), { size: 40, pop: pop(t, tFound + 0.6), sub: 'the heliosphere, from IMAP\'s first results' });
      bigText(ctx, 'THE FILAMENT', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tFil - 0.1, tFil + 0.1), pop: pop(t, tFil - 0.1), glow: GLOW });
      tag(ctx, 'a wispy structure no one had seen', W / 2, 1270, ramp(t, tFil + 0.5, tFil + 0.8), { size: 32 });
      credit(ctx, 'NASA/Scientific Visualization Studio'); } }) });

  // G. Fast and slow wind collide; swirls curl out and scallop the edge
  shots.push({ t0: tSci - 0.1, t1: tFirst - 0.1, build: async () => {
    const o = await helio(); const fast = D.radialStream({ n: 2500, r0: 0.6, r1: 9.5, speed: 6, size: 0.14, color: 0x9fd0ff, seed: 9, opacity: 0.7 }); o.scene.add(fast);
    return { scene: o.scene, camera: o.c, bloom: [0.75, 0.5, 0.55], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); tick(o, lt); fast.userData.update(lt); o.c.position.set(lerp(4, -4, k), lerp(10, 6, k), lerp(40, 34, k)); o.c.lookAt(0, -1, 0);
        o.hb.material.uniforms.wavy.value = ramp(t, tSwirl - 0.6, tScal + 0.4) * 1.3; o.hb.material.uniforms.fil.value = 0.4 + 0.6 * ramp(t, tSwirl, tScal); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'fast wind', 280, 600, ramp(t, tFast - 0.1, tFast + 0.2), { size: 34, color: '#9fd0ff' }); tag(ctx, 'slow wind', 800, 600, ramp(t, tSlow - 0.1, tSlow + 0.2), { size: 34, color: '#ffd9a0' });
        bigText(ctx, 'CRASH', W / 2, 1150, { size: 150, color: '#fff', alpha: ramp(t, tCrash - 0.1, tCrash + 0.1) * (1 - ramp(t, tSwirl - 0.3, tSwirl - 0.1)), pop: pop(t, tCrash - 0.1) });
        bigText(ctx, 'GIANT SWIRLS', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tSwirl - 0.1, tSwirl + 0.1), pop: pop(t, tSwirl - 0.1), glow: GLOW });
        tag(ctx, 'that scallop the edge', W / 2, 1270, ramp(t, tScal - 0.1, tScal + 0.2), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // H. First evidence of a vortex like that (NASA visualization again)
  shots.push({ t0: tFirst - 0.1, t1: tHere - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { viz(ctx, t, tFirst - 5.5, { z0: 1.12, z1: 1.3, fx: 0.25 });
      bigText(ctx, 'FIRST EVIDENCE', W / 2, 1100, { size: 120, color: GOLD, alpha: ramp(t, tFirst + 0.2, tFirst + 0.4), pop: pop(t, tFirst + 0.2), glow: GLOW });
      bigText(ctx, 'OF A VORTEX', W / 2, 1220, { size: 110, color: '#fff', alpha: ramp(t, tVortex - 0.1, tVortex + 0.1), pop: pop(t, tVortex - 0.1) });
      credit(ctx, 'NASA/Scientific Visualization Studio'); } }) });

  // I. The edge is 10+ billion miles out
  shots.push({ t0: tHere - 0.1, t1: tPark - 0.1, build: async () => {
    const o = await helio();
    return { scene: o.scene, camera: o.c, bloom: [0.7, 0.5, 0.6], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); tick(o, lt); o.c.position.set(0, 0, lerp(52, 60, k)); o.c.lookAt(0, -9, 0); o.hb.material.uniforms.wavy.value = 0.8; o.hb.material.uniforms.fil.value = 0.5; },
      overlay(ctx, lt, dur, t) {
        const ps = project(V(0, 0, 0), o.c), pe = project(V(0, 10.3, 0), o.c); const a = ramp(t, t10 - 0.4, t10);
        D.arrow(ctx, { x: ps.x + 40, y: ps.y - 20 }, { x: pe.x + 40, y: pe.y + 20 }, { alpha: a, prog: ease((t - t10 + 0.4) / 0.8) });
        tag(ctx, 'Sun', ps.x - 70, ps.y + 10, a, { size: 28 });
        bigText(ctx, '10+ BILLION MILES', W / 2, 1150, { size: 100, color: GOLD, alpha: ramp(t, t10 - 0.1, t10 + 0.1), pop: pop(t, t10 - 0.1), glow: GLOW });
        tag(ctx, 'from the Sun to the edge', W / 2, 1270, ramp(t, t10 + 0.5, t10 + 0.8) * (1 - ramp(t, tNever - 0.3, tNever - 0.1)), { size: 32 });
        tag(ctx, 'IMAP never goes there', W / 2, 1270, ramp(t, tNever, tNever + 0.3), { size: 32 });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // J. IMAP parked a million miles out, catching particles flying back from the edge
  shots.push({ t0: tPark - 0.1, t1: tWall - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 34 }); const key = V(-0.9, 0.35, 0.3).normalize(); D.lights(scene, key, { key: 3.6, rim: 1.8 });
    const im = await D.model('assets/imap.glb', { size: 4.2 }); scene.add(im);
    const earth = await E.earth({ radius: 10, hi: true }); earth.userData.uni.sunDir.value.copy(key); earth.position.set(-12, -9, -55); scene.add(earth);
    const sunS = E.sunSprite(60); sunS.position.copy(key).multiplyScalar(400); scene.add(sunS);
    const r = E.rng(5); const n = 1400; const pos = new Float32Array(n * 3); const seeds = Array.from({ length: n }, () => [r(), r(), r()]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd8b8ff, map: D.dotTex(), size: 0.25, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(pts);
    return { scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-3, 2, k), lerp(2.5, 1.2, k), lerp(14, 12, k)); c.lookAt(0, 0.1, 0); im.position.set(0, 0.6, 0); im.rotation.set(0.3, lt * 0.5, 0.1);
        const on = ramp(t, tCatch - 0.6, tCatch);
        for (let i = 0; i < n; i++) { const [a, b, s] = seeds[i]; const f = (s + lt * 0.4) % 1; const ang = a * 6.283; const rad = lerp(40, 1.5, f); pos[i * 3] = Math.cos(ang) * rad * (0.4 + b); pos[i * 3 + 1] = 0.6 + Math.sin(ang * 3) * rad * 0.3; pos[i * 3 + 2] = Math.sin(ang) * rad * (0.4 + b) - rad * 0.5; }
        g.attributes.position.needsUpdate = true; pts.material.opacity = 0.85 * on; },
      overlay(ctx, lt, dur, t) {
        const pe = project(earth.position, c); tag(ctx, 'Earth', pe.x, pe.y - 150, ramp(t, tPark + 0.3, tPark + 0.6), { size: 30 });
        tag(ctx, 'IMAP', W / 2, 470, ramp(t, tPark, tPark + 0.3), { size: 46, pop: pop(t, tPark), sub: 'parked ~1 million miles from Earth' });
        bigText(ctx, '1 MILLION MILES', W / 2, 1150, { size: 110, color: GOLD, alpha: ramp(t, tMil - 0.1, tMil + 0.1) * (1 - ramp(t, tCatch - 0.2, tCatch)), pop: pop(t, tMil - 0.1), glow: GLOW });
        bigText(ctx, 'CATCHING PARTICLES', W / 2, 1150, { size: 100, color: GOLD, alpha: ramp(t, tCatch, tCatch + 0.2), pop: pop(t, tCatch), glow: GLOW });
        tag(ctx, 'that fly back from the edge', W / 2, 1270, ramp(t, tBack - 0.3, tBack), { size: 32 });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // K. Ending: the wavy, moving wall around the solar system
  shots.push({ t0: tWall - 0.1, t1: tEnd, build: async () => {
    const o = await helio();
    return { scene: o.scene, camera: o.c, bloom: [0.7, 0.5, 0.6], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); tick(o, lt * 2.5); o.c.position.set(lerp(-12, 10, k), lerp(10, 3, k), lerp(56, 60, k)); o.c.lookAt(0, -9, 0); o.hb.material.uniforms.wavy.value = 1.4; o.hb.material.uniforms.fil.value = 0.7; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'WAVY', W / 2, 1100, { size: 150, color: GOLD, alpha: ramp(t, tWavy - 0.1, tWavy + 0.1), pop: pop(t, tWavy - 0.1), glow: GLOW });
        bigText(ctx, 'AND MOVING', W / 2, 1230, { size: 120, color: '#fff', alpha: ramp(t, tMoving - 0.1, tMoving + 0.1), pop: pop(t, tMoving - 0.1) });
        credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'The solar system\nhas a *wavy edge*', xfade: 0.3 };
}
