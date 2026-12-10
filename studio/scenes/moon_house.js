import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as D from './dec9b_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank } = K;
export const CAPS = 'moon_house';

// "We're building a house on the Moon" (Dec 9 batch 2, NEWS). NASA–ASI agreement Dec 8 2026: Italy designs/builds a pressurized
// multi-purpose habitation module for Moon Base; NASA launches and lands it; stays up to 30 days; two flight opportunities for Italy.
const BOXES = [0];

export async function config(caps) {
  const T = K.finder(caps);
  const tHouse = T('house'), tRent = T('the rent'), tAir = T('air'), tDec = T('on december'), tItalian = T('italian'), tItaly = T('italy'), tPress = T('pressurized'), tHome = T('basically'),
    tLaunch = T('nasa launches'), tLands = T('lands'), tWeek = T('and this'), t30 = T('30'), tWhy = T('but why'), tBefore = T('before.'), tChunk = T('a big'), tBuilt = T('built'),
    tCupola = T('including'), tSeven = T('seven-window'), tPhotos = T('photos'), tBetter = T('and it gets'), tSouth = T('south'), tIce = T('ice'), tNever = T('never'),
    tWater = T('water'), tFuel = T('rocket'), tPlus = T('plus'), tTwo = T('two chances'), tSo = T('so the first'), tMade = T('made'), tWould = T('would'), tEnd = caps[caps.length - 1].t1 + 0.5;
  BOXES.push(...[tRent, tAir, tItalian, tCupola + 0.2, tSouth].map((x) => +x.toFixed(3)));
  const IM = { cupOut: await E.img('tex/real/cupola_window_view.jpg'), cupIn: await E.img('tex/real/iss_sunset_earth.jpg'), pole: await E.img('tex/real/moon_southpole_lro.jpg') };
  const shots = [];

  async function load(path, size) { const g = await E.gltf(path); const b = new THREE.Box3().setFromObject(g); const s = b.getSize(V(0, 0, 0)); g.scale.setScalar(size / Math.max(s.x, s.z));
    const b2 = new THREE.Box3().setFromObject(g); g.position.y -= b2.min.y; g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); const p = new THREE.Group(); p.add(g); return p; }
  async function astronaut(h = 1.8) { const g = await E.gltf('assets/astronaut.glb'); const b = new THREE.Box3().setFromObject(g); g.scale.setScalar(h / b.getSize(V(0, 0, 0)).y);
    const b2 = new THREE.Box3().setFromObject(g); g.position.y -= b2.min.y; g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); const p = new THREE.Group(); p.add(g); return p; }
  async function site({ astros = 0 } = {}) {
    const S = await D.moonSurface({ seed: 6, earthAt: V(-60, 55, -420), earthR: 26 });
    const hab = await load('assets/moon_hab.glb', 10); hab.position.y = S.hy(0, 0) - 0.05; hab.rotation.y = 0.5; S.scene.add(hab);
    const crew = []; for (let i = 0; i < astros; i++) { const a = await astronaut(1.8); S.scene.add(a); crew.push(a); }
    return { ...S, hab, crew };
  }

  // A. Hook: the habitat standing on the Moon, Earth hanging in the black sky
  shots.push({ t0: 0, t1: tDec - 0.1, build: async () => {
    const S = await site(); const c = K.cam(42, 0.1, 5000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(0.35, 0.7, k), r = lerp(36, 30, k); c.position.set(Math.sin(a) * r, S.hy(Math.sin(a) * r, Math.cos(a) * r) + 3.0, Math.cos(a) * r); c.lookAt(0, 6.5, 0); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Rent: free', W / 2, 1150, ramp(t, tRent, tRent + 0.25), { size: 50, pop: pop(t, tRent) });
        tag(ctx, 'Air: not included', W / 2, 1255, ramp(t, tAir, tAir + 0.25), { size: 50, pop: pop(t, tAir), color: GOLD });
        credit(ctx, 'Illustration'); } };
  } });

  // B. The deal: Dec 8, NASA + the Italian Space Agency; the habitat module turning in space
  shots.push({ t0: tDec - 0.1, t1: tLaunch - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 34 }); const key = V(-0.6, 0.5, 0.6).normalize(); D.lights(scene, key, { key: 3.2, rim: 1.6 });
    const hab = await load('assets/moon_hab.glb', 10); const piv = new THREE.Group(); hab.position.y -= 4; piv.add(hab); scene.add(piv);
    const earth = await E.earth({ radius: 40, hi: true }); earth.userData.uni.sunDir.value.copy(key); earth.position.set(30, -48, -120); scene.add(earth);
    return { scene, camera: c, bloom: [0.5, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, 2, 30); c.lookAt(0, -1, 0); piv.rotation.set(0.25, -0.6 + lt * 0.18, 0.05); piv.position.set(0, 2.2, 0); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'DEC 8, 2026', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tDec - 0.1, tDec + 0.1) * (1 - ramp(t, tPress - 0.3, tPress - 0.1)), pop: pop(t, tDec - 0.1), glow: GLOW });
        tag(ctx, 'NASA + the Italian Space Agency', W / 2, 470, ramp(t, tItalian, tItalian + 0.3), { size: 40, pop: pop(t, tItalian) });
        bigText(ctx, 'MADE IN ITALY', W / 2, 1150, { size: 130, color: '#fff', alpha: ramp(t, tPress - 0.1, tPress + 0.1) * (1 - ramp(t, tHome - 0.3, tHome - 0.1)), pop: pop(t, tPress - 0.1) });
        tag(ctx, 'a pressurized habitat', W / 2, 1270, ramp(t, tPress, tPress + 0.3) * (1 - ramp(t, tHome - 0.3, tHome - 0.1)), { size: 34 });
        bigText(ctx, 'A HOME', W / 2, 1150, { size: 150, color: GOLD, alpha: ramp(t, tHome + 0.6, tHome + 0.8), pop: pop(t, tHome + 0.6), glow: GLOW });
        tag(ctx, "for NASA's Moon Base", W / 2, 1270, ramp(t, tHome + 1.2, tHome + 1.5), { size: 34 });
        credit(ctx, 'Illustration · design not yet public'); } };
  } });

  // C. NASA launches it and lands it: the habitat touches down, engine glow and dust
  shots.push({ t0: tLaunch - 0.1, t1: tWeek - 0.1, build: async () => {
    const S = await site(); const c = K.cam(40, 0.1, 5000);
    const plume = D.glow(8, 'rgba(255,240,220,1)', 'rgba(255,180,120,0.4)'); S.scene.add(plume);
    const r = E.rng(2); const n = 2500; const pos = new Float32Array(n * 3); const sd = Array.from({ length: n }, () => [r() * 6.283, r(), r()]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xb9b2a6, map: D.dotTex(), size: 0.5, transparent: true, opacity: 0.6, depthWrite: false })); S.scene.add(dust);
    const y0 = S.hy(0, 0) - 0.05;
    return { scene: S.scene, camera: c, bloom: [0.6, 0.45, 0.8], exposure: 1.0,
      update(lt, dur, t) { const f = clamp((t - tLaunch) / (tLands - tLaunch + 0.9)); const h = Math.pow(1 - ease(f), 1.4) * 26; S.hab.position.y = y0 + h;
        c.position.set(20, S.hy(20, 16) + 2.0, 16); c.lookAt(0, lerp(14, 5, f), 0);
        plume.position.set(0, y0 + h + 0.3, 0); plume.material.opacity = f < 0.98 ? 0.9 : Math.max(0, 1 - (t - tLands - 0.9) * 2); plume.scale.setScalar(6 + 4 * Math.sin(t * 30) * 0.1);
        const dk = clamp(1 - h / 10); for (let i = 0; i < n; i++) { const [a, b, s] = sd[i]; const rr = (2 + ((s + lt * 0.6) % 1) * 16) * dk; pos[i * 3] = Math.cos(a) * rr; pos[i * 3 + 1] = y0 + 0.2 + b * 1.4 * dk; pos[i * 3 + 2] = Math.sin(a) * rr; }
        g.attributes.position.needsUpdate = true; dust.material.opacity = 0.55 * dk * (t < tLands + 2 ? 1 : Math.max(0, 1 - (t - tLands - 2))); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'NASA LANDS IT', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tLands - 0.1, tLands + 0.1), pop: pop(t, tLands - 0.1), glow: GLOW });
        tag(ctx, 'NASA launches it', W / 2, 1150, ramp(t, tLaunch, tLaunch + 0.3) * (1 - ramp(t, tLands - 0.3, tLands - 0.1)), { size: 40 });
        credit(ctx, 'Illustration'); } };
  } });

  // D. Not a weekend trip: up to 30 days, astronauts walking around the habitat
  shots.push({ t0: tWeek - 0.1, t1: tWhy - 0.1, build: async () => {
    const S = await site({ astros: 2 }); const c = K.cam(38, 0.1, 5000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-18, -14, k), S.hy(-16, 19) + 2.0, lerp(21, 18, k)); c.lookAt(0, 4.0, 0);
        S.crew.forEach((a, i) => { const x = -6 + i * 2.2 + lt * 0.45, z = 6.5 - i * 1.5; a.position.set(x, S.hy(x, z), z); a.rotation.y = Math.PI / 2 + 0.2; }); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'NOT A WEEKEND TRIP', W / 2, 1150, { size: 100, color: '#fff', alpha: ramp(t, tWeek + 0.3, tWeek + 0.5) * (1 - ramp(t, t30 - 0.4, t30 - 0.2)), pop: pop(t, tWeek + 0.3) });
        const d = Math.min(30, Math.max(1, Math.round(30 * ease(clamp((t - t30 + 0.2) / 1.0)))));
        bigText(ctx, `UP TO ${d} DAYS`, W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, t30 - 0.2, t30), pop: pop(t, t30 - 0.2), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // E. Why Italy: the Space Station over Earth; much of its living space was built in Italy
  shots.push({ t0: tWhy - 0.1, t1: tCupola - 0.1, build: async () => {
    const O = await K.orbitScene('assets/iss.glb'); const b = new THREE.Box3().setFromObject(O.g); const s = b.getSize(V(0, 0, 0)); O.g.scale.setScalar(110 / Math.max(s.x, s.z)); const b2 = new THREE.Box3().setFromObject(O.g); O.g.position.sub(b2.getCenter(V(0, 0, 0)));
    return { scene: O.scene, camera: O.cam, bloom: [0.5, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(0.6, 1.0, k); O.cam.position.set(Math.sin(a) * 160, lerp(40, 55, k), Math.cos(a) * 160); O.cam.lookAt(0, -30, 0); O.earth.rotation.y = lt * 0.01; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'WHY ITALY?', W / 2, 1150, { size: 140, color: '#fff', alpha: ramp(t, tWhy, tWhy + 0.2) * (1 - ramp(t, tChunk - 0.3, tChunk - 0.1)), pop: pop(t, tWhy) });
        tag(ctx, 'International Space Station', W / 2, 470, ramp(t, tChunk - 0.2, tChunk + 0.1), { size: 40, sub: 'NASA 3D model' });
        bigText(ctx, 'BUILT IN ITALY', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tBuilt - 0.1, tBuilt + 0.1), pop: pop(t, tBuilt - 0.1), glow: GLOW });
        tag(ctx, 'a big chunk of its living space', W / 2, 1270, ramp(t, tBuilt + 0.3, tBuilt + 0.6), { size: 32 });
        credit(ctx, 'Illustration · NASA 3D model'); } };
  } });

  // F. Real photos: the Cupola from outside, then an astronaut at its windows with Earth below
  shots.push({ t0: tCupola - 0.1, t1: tBetter - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const sw = ramp(t, tPhotos - 1.2, tPhotos - 0.8);
      K.photo(IM.cupOut, ctx, ease(clamp((t - tCupola) / 4)), { fx: 900, fy: 600, z0: 1.0, z1: 1.12 });
      if (sw > 0) { ctx.save(); ctx.globalAlpha = sw; K.photo(IM.cupIn, ctx, ease(clamp((t - tPhotos + 1.2) / 4)), { fx: 1000, fy: 640, z0: 1.0, z1: 1.1 }); ctx.restore(); }
      tag(ctx, 'The Cupola', W / 2, 470, ramp(t, tCupola + 0.2, tCupola + 0.5), { size: 46, pop: pop(t, tCupola + 0.2), sub: 'real photo · looking out its window' });
      tag(ctx, 'built in Italy · 7 windows', W / 2, 590, ramp(t, tSeven - 0.1, tSeven + 0.2) * (1 - sw), { size: 34 }); bigText(ctx, '7 WINDOWS', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tSeven - 0.1, tSeven + 0.1) * (1 - sw), pop: pop(t, tSeven - 0.1), glow: GLOW });
      bigText(ctx, 'THE BEST VIEW', W / 2, 1150, { size: 130, color: '#fff', alpha: sw, pop: pop(t, tPhotos - 1.0) });
      credit(ctx, 'Real photo · NASA'); } }) });

  // G. Real image: the Moon's south pole (LRO); ice in craters that never see sunlight
  shots.push({ t0: tBetter - 0.1, t1: tPlus - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const map = K.photo(IM.pole, ctx, ease(lt / dur), { fx: 760, fy: 760, z0: 1.15, z1: 1.45 });
      const cr = [map(770, 790), map(860, 700), map(700, 860)]; cr.forEach((p, i) => K.ring(ctx, p, 44, ramp(t, tNever - 0.2 + i * 0.15, tNever + i * 0.15), '#9fd8ff'));
      tag(ctx, "The Moon's south pole", W / 2, 470, ramp(t, tSouth, tSouth + 0.3), { size: 42, pop: pop(t, tSouth), sub: 'real image · NASA LRO' });
      bigText(ctx, 'HIDDEN ICE', W / 2, 1150, { size: 140, color: '#9fd8ff', alpha: ramp(t, tIce - 0.1, tIce + 0.1) * (1 - ramp(t, tWater - 0.4, tWater - 0.2)), pop: pop(t, tIce - 0.1), glow: 'rgba(120,200,255,0.5)' });
      tag(ctx, 'in craters that never see sunlight', W / 2, 1270, ramp(t, tNever, tNever + 0.3) * (1 - ramp(t, tWater - 0.4, tWater - 0.2)), { size: 32 });
      bigText(ctx, 'WATER · AIR', W / 2, 1100, { size: 120, color: '#fff', alpha: ramp(t, tWater - 0.1, tWater + 0.1), pop: pop(t, tWater - 0.1) });
      bigText(ctx, 'ROCKET FUEL', W / 2, 1225, { size: 120, color: GOLD, alpha: ramp(t, tFuel - 0.1, tFuel + 0.1), pop: pop(t, tFuel - 0.1), glow: GLOW });
      credit(ctx, 'Real image · NASA/GSFC/Arizona State University'); } }) });

  // H. Italy gets two flights for its astronauts
  shots.push({ t0: tPlus - 0.1, t1: tSo - 0.1, build: async () => {
    const S = await site({ astros: 2 }); const c = K.cam(36, 0.1, 5000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(14, 11, k), S.hy(14, 18) + 1.8, lerp(20, 18, k)); c.lookAt(0, 3.5, 0);
        S.crew.forEach((a, i) => { const x = 2.5 + i * 1.6, z = 5.0 + i * 0.6; a.position.set(x, S.hy(x, z), z); a.rotation.y = 0.9 + i * 0.4 + Math.sin(lt + i) * 0.1; }); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '2 CHANCES', W / 2, 1150, { size: 150, color: GOLD, alpha: ramp(t, tTwo - 0.1, tTwo + 0.1), pop: pop(t, tTwo - 0.1), glow: GLOW });
        tag(ctx, "for Italy's own astronauts", W / 2, 1270, ramp(t, tTwo + 0.5, tTwo + 0.8), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // I. Ending: wide shot of the first house on the Moon
  shots.push({ t0: tSo - 0.1, t1: tEnd, build: async () => {
    const S = await site(); const c = K.cam(42, 0.1, 5000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(0.9, 0.55, k), r = lerp(30, 44, k); c.position.set(Math.sin(a) * r, S.hy(Math.sin(a) * r, Math.cos(a) * r) + lerp(3, 6, k), Math.cos(a) * r); c.lookAt(-2, 7, -6); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'MADE IN ITALY', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tMade - 0.1, tMade + 0.1) * (1 - ramp(t, tWould - 0.2, tWould)), pop: pop(t, tMade - 0.1), glow: GLOW });
        bigText(ctx, 'WOULD YOU LIVE HERE?', W / 2, 1150, { size: 96, color: '#fff', alpha: ramp(t, tWould, tWould + 0.2), pop: pop(t, tWould) });
        credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'NASA is building\na *house on the Moon*', xfade: 0.3 };
}
