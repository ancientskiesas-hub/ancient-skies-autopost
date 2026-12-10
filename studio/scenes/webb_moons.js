import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as D from './dec9b_kit.js';
import { gasGiant } from './dec9_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank } = K;
export const CAPS = 'webb_moons';

// "Webb may have found the first moons outside our solar system" (Dec 9 batch 2, NEWS).
// STORM 58 (~8 Jupiter masses, Orion Nebula, ~1,500 ly) and its three candidate exomoons (CfA / ApJL, Dec 9 2026).
const BOXES = [0];
const ORION_CREDIT = 'Real image · NASA, ESA, M. Robberto (STScI/ESA) & the Hubble Orion Treasury Project Team';

export async function config(caps) {
  const T = K.finder(caps);
  const t6500 = T('6,500'), tConf = T('confirmed'), tUntil = T('until'), tJames = T('the james'), t36 = T('36'), tOrion = T('orion'), t1500 = T('1,500'),
    tCaught = T('and it caught'), tStorm = T('storm'), t8 = T('8'), tWeird = T('weird'), tLight = T('its light'), tDip = T('dipping'), tThree = T('three somethings'),
    tPoss = T('three possible'), tEach = T('each one'), tPuffy = T('puffy'), tHyd = T('hydrogen'), tUnder = T('underneath'), tCrazy = T('and something'), tLess = T('less than'),
    tEven = T('but the even'), tMil = T('one million'), tNew = T('basically'), tOur = T('our moon'), tNow = T("now there's"), tDust = T('clumps'), tWebb2 = T('webb needs'),
    tIf = T('but if'), tBorn = T('watched'), tEnd = caps[caps.length - 1].t1 + 0.5;
  BOXES.push(...[tOrion + 0.1, tStorm, tHyd].map((x) => +x.toFixed(3)));
  const IM = { orion: await E.img('tex/real/orion_hubble.jpg'), moon: await E.img('tex/real/moon_full_gsfc.jpg') };
  const orionTex = await E.tex('tex/real/orion_hubble.jpg');
  const shots = [];
  const scrP = (cam, sx, sy, d) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const v = new THREE.Vector3(sx / W * 2 - 1, -(sy / H * 2 - 1), 0.5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().add(v.multiplyScalar(d)); };

  // the young super-Jupiter: banded giant lit dimly by the nebula's stars, glowing deep red from its own heat
  async function storm58(R = 3) {
    const g = await gasGiant(R, { grade: 1, shift: 0.62, atm: 0xff6a3a });
    g.userData.uni.L1.value.set(-0.8, 0.35, 0.6); g.userData.uni.C1.value.set(1.0, 0.62, 0.48); g.userData.uni.amb.value = 0.1;
    g.add(E.atmosphere(R * 1.02, 0xff3a10, 1.4, 0.9, true)); g.add(E.atmosphere(R * 1.12, 0xff5530, 6.0, 0.35));
    return g;
  }
  // Orion Nebula photo as a far backdrop
  function orionBackdrop(scene, cam, dist = 900, size = 1500, op = 0.55) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: orionTex, transparent: true, opacity: op, depthWrite: false }));
    m.position.set(0, 0, -dist); scene.add(m); return m;
  }
  const moonSet = async () => [await D.moonBall(0.32, { map: 'tex/ganymede.jpg', haze: 0.35, tint: 0xd8d0c8 }), await D.moonBall(0.26, { map: 'tex/europa.jpg', haze: 0.4, tint: 0xd0d8e0 }), await D.moonBall(0.22, { map: 'tex/moon.jpg', haze: 0.45 })];

  // A. Hook: a giant world, the counter of known planets, and zero confirmed moons
  shots.push({ t0: 0, t1: tJames - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 34 }); orionBackdrop(scene, c, 1200, 2600, 0.28);
    const P = await storm58(3); scene.add(P); const ms = await moonSet(); const peek = ms[0]; scene.add(peek); D.lights(scene, V(-0.5, 0.4, 0.75).normalize(), { key: 2.4, rim: 1.0 });
    return { scene, camera: c, bloom: [0.55, 0.5, 0.82], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-1.5, 1.0, k), 0.4, 0); c.lookAt(lerp(-1.5, 1.0, k), 0.4, -10); P.position.copy(scrP(c, W / 2, 780, lerp(30, 27, k))); P.rotation.y = lt * 0.05;
        const pk = ramp(t, tUntil, tUntil + 1.4); peek.position.copy(P.position).add(V(lerp(2.4, 3.6, pk), lerp(0.4, 1.8, pk), 2.0)); peek.visible = t > tUntil; peek.rotation.y = lt * 0.2; },
      overlay(ctx, lt, dur, t) {
        const n = Math.round(6500 * ease(clamp((t - t6500 + 0.3) / 1.0)));
        bigText(ctx, `${n.toLocaleString('en-US')} PLANETS`, W / 2, 1110, { size: 104, color: GOLD, alpha: ramp(t, t6500 - 0.3, t6500) * (1 - ramp(t, tConf - 0.4, tConf - 0.2)), pop: pop(t, t6500 - 0.3), glow: GLOW });
        tag(ctx, 'found outside our solar system', W / 2, 1225, ramp(t, t6500 + 0.6, t6500 + 0.9) * (1 - ramp(t, tConf - 0.4, tConf - 0.2)), { size: 34 });
        bigText(ctx, '0 CONFIRMED MOONS', W / 2, 1110, { size: 100, color: '#fff', alpha: ramp(t, tConf - 0.1, tConf + 0.1) * (1 - ramp(t, tUntil - 0.2, tUntil)), pop: pop(t, tConf - 0.1) });
        bigText(ctx, 'UNTIL MAYBE NOW?', W / 2, 1110, { size: 110, color: GOLD, alpha: ramp(t, tUntil, tUntil + 0.2), pop: pop(t, tUntil), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // B. James Webb: the real telescope model, 36 hours on one patch of sky
  shots.push({ t0: tJames - 0.1, t1: tOrion - 0.15, build: async () => {
    const { scene, c } = await D.space({ fov: 36 }); const key = V(-0.6, 0.5, 0.65).normalize(); D.lights(scene, key, { key: 3.4, rim: 1.8 });
    const jw = await D.model('assets/jwst.glb', { size: 9 }); scene.add(jw);
    return { scene, camera: c, bloom: [0.35, 0.4, 0.92], exposure: 0.85,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, 0, 0); c.lookAt(0, 0, -10); jw.position.copy(scrP(c, W / 2, 780, lerp(30, 26, k))); jw.rotation.set(0.35, lerp(-0.9, -0.4, k), 0.1); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'James Webb Space Telescope', W / 2, 470, ramp(t, tJames + 0.2, tJames + 0.5), { size: 40, sub: 'NASA 3D model' });
        bigText(ctx, '36 HOURS', W / 2, 1110, { size: 130, color: GOLD, alpha: ramp(t, t36 - 0.1, t36 + 0.1), pop: pop(t, t36 - 0.1), glow: GLOW });
        tag(ctx, 'staring at one spot', W / 2, 1225, ramp(t, t36 + 0.8, t36 + 1.1), { size: 34 });
        credit(ctx, 'Illustration · NASA 3D model'); } };
  } });

  // C. Real image: the Orion Nebula, push toward the Trapezium where STORM 58 lives
  shots.push({ t0: tOrion - 0.15, t1: tCaught - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { K.photo(IM.orion, ctx, ease(lt / dur), { fx: 1520, fy: 1180, z0: 1.0, z1: 1.35 });
      tag(ctx, 'The Orion Nebula', W / 2, 470, ramp(t, tOrion + 0.1, tOrion + 0.4), { size: 42, pop: pop(t, tOrion + 0.1), sub: 'real image · Hubble' });
      bigText(ctx, '1,500 LIGHT-YEARS', W / 2, 1110, { size: 96, color: GOLD, alpha: ramp(t, t1500 - 0.1, t1500 + 0.1), pop: pop(t, t1500 - 0.1), glow: GLOW });
      credit(ctx, ORION_CREDIT); } }) });

  // D. STORM 58: a hot, young super-Jupiter glowing red in the nebula
  shots.push({ t0: tCaught - 0.1, t1: tLight - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 32 }); orionBackdrop(scene, c, 1000, 2200, 0.4);
    const P = await storm58(3); scene.add(P);
    return { scene, camera: c, bloom: [0.6, 0.5, 0.8], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, 0, 0); c.lookAt(0, 0, -10); P.position.copy(scrP(c, W / 2, 760, lerp(32, 25, k))); P.rotation.y = 0.5 + lt * 0.06; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'STORM 58', W / 2, 470, ramp(t, tStorm, tStorm + 0.3), { size: 48, pop: pop(t, tStorm), sub: 'a giant planet in the Orion Nebula' });
        bigText(ctx, '8× JUPITER', W / 2, 1110, { size: 130, color: GOLD, alpha: ramp(t, t8 - 0.1, t8 + 0.1) * (1 - ramp(t, tWeird - 0.3, tWeird - 0.1)), pop: pop(t, t8 - 0.1), glow: GLOW });
        tag(ctx, "Jupiter's mass", W / 2, 1225, ramp(t, t8 + 0.4, t8 + 0.7) * (1 - ramp(t, tWeird - 0.3, tWeird - 0.1)), { size: 34 });
        bigText(ctx, 'SOMETHING WEIRD', W / 2, 1110, { size: 104, color: '#fff', alpha: ramp(t, tWeird - 0.1, tWeird + 0.1), pop: pop(t, tWeird - 0.1) });
        credit(ctx, 'Illustration'); } };
  } });

  // E. The light dips: moons cross in front of the planet, the light curve dips three times
  shots.push({ t0: tLight - 0.1, t1: tEach - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 30 }); orionBackdrop(scene, c, 1000, 2200, 0.35);
    const P = await storm58(3); scene.add(P); const ms = await moonSet(); ms.forEach((m) => scene.add(m)); D.lights(scene, V(0.3, 0.3, -1).normalize(), { key: 1.5, rim: 0.8, fill: 0.15 });
    return { scene, camera: c, bloom: [0.6, 0.5, 0.8], exposure: 1.05,
      update(lt, dur, t) { c.position.set(0, 0, 0); c.lookAt(0, 0, -10); const cp = scrP(c, W / 2, 700, 28); P.position.copy(cp); P.rotation.y = 0.5 + lt * 0.06;
        const tr = [[tDip - 0.6, 2.6], [tThree - 0.2, 2.2], [tThree + 0.9, 2.0]];
        ms.forEach((m, i) => { const [s, d] = tr[i]; const f = clamp((t - s) / d); m.visible = t > s - 0.3 || t > tPoss; const x = lerp(-4.4, 4.4, t > tPoss ? 0.15 + 0.35 * i : f); m.position.copy(cp).add(V(x, lerp(-0.6, 0.7, i / 2), 4)); m.rotation.y = lt * 0.3; }); },
      overlay(ctx, lt, dur, t) {
        D.lightCurve(ctx, t, tLight, { y: 1580, w: 860, x: 110, h: 220, span: tPoss - tLight + 0.6, dips: [[(tDip - tLight + 0.7) / (tPoss - tLight + 0.6), 0.03, 0.55], [(tThree - tLight + 0.9) / (tPoss - tLight + 0.6), 0.03, 0.4], [(tThree - tLight + 1.9) / (tPoss - tLight + 0.6), 0.03, 0.35]], a: ramp(t, tLight, tLight + 0.3) * (1 - ramp(t, tPoss - 0.2, tPoss)) });
        bigText(ctx, 'THE LIGHT DIPS', W / 2, 1180, { size: 104, color: GOLD, alpha: ramp(t, tDip - 0.1, tDip + 0.1) * (1 - ramp(t, tThree - 0.3, tThree - 0.1)), pop: pop(t, tDip - 0.1), glow: GLOW });
        bigText(ctx, '3 POSSIBLE MOONS', W / 2, 1110, { size: 110, color: GOLD, alpha: ramp(t, tPoss - 0.1, tPoss + 0.1), pop: pop(t, tPoss - 0.1), glow: GLOW });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // F. Puffy moons: one candidate next to Earth, its hydrogen envelope fades to show the small core
  shots.push({ t0: tEach - 0.1, t1: tCrazy - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 30 }); const key = V(-0.7, 0.3, 0.6).normalize(); D.lights(scene, key, { key: 2.6 });
    const core = await D.moonBall(1.0, { map: 'tex/ganymede.jpg', tint: 0xcfc6bc }); scene.add(core);
    const envM = new THREE.Mesh(new THREE.SphereGeometry(3.6, 96, 64), new THREE.MeshStandardMaterial({ color: 0x9fbfff, transparent: true, opacity: 0.32, roughness: 0.6, depthWrite: false })); scene.add(envM);
    const envG = E.atmosphere(3.6, 0x9cc8ff, 2.4, 1.0, true); scene.add(envG); const envH = E.atmosphere(4.0, 0x8fb6ff, 5.0, 0.6); scene.add(envH);
    const earth = await E.earth({ radius: 1.0 }); earth.userData.uni.sunDir.value.copy(key); scene.add(earth);
    return { scene, camera: c, bloom: [0.55, 0.5, 0.82], exposure: 1.05,
      update(lt, dur, t) { c.position.set(0, 0, 0); c.lookAt(0, 0, -10); const mp = scrP(c, W / 2 + 110, 690, 44), ep = scrP(c, 220, 930, 44);
        core.position.copy(mp); envM.position.copy(mp); envG.position.copy(mp); envH.position.copy(mp); earth.position.copy(ep); earth.rotation.y = lt * 0.1; core.rotation.y = lt * 0.1;
        const show = 1 - ramp(t, tUnder, tUnder + 1.0) * 0.85; envM.material.opacity = 0.32 * show; envG.material.uniforms.k.value = 1.0 * show; envH.material.uniforms.k.value = 0.6 * show;
        const g = 0.6 + 0.4 * ramp(t, tEach, tEach + 1.4); envM.scale.setScalar(g); envG.scale.setScalar(g); envH.scale.setScalar(g); },
      overlay(ctx, lt, dur, t) {
        const ep = project(earth.position, c); tag(ctx, 'Earth', ep.x, ep.y + 120, ramp(t, tEach + 0.2, tEach + 0.5), { size: 30 });
        bigText(ctx, '3–7× WIDER', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tEach + 0.6, tEach + 0.8) * (1 - ramp(t, tPuffy - 0.3, tPuffy - 0.1)), pop: pop(t, tEach + 0.6), glow: GLOW });
        tag(ctx, 'than Earth', W / 2, 1265, ramp(t, tEach + 1.0, tEach + 1.3) * (1 - ramp(t, tPuffy - 0.3, tPuffy - 0.1)), { size: 34 });
        bigText(ctx, 'PUFFY', W / 2, 1150, { size: 150, color: '#fff', alpha: ramp(t, tPuffy - 0.1, tPuffy + 0.1) * (1 - ramp(t, tUnder - 0.3, tUnder - 0.1)), pop: pop(t, tPuffy - 0.1) });
        tag(ctx, 'wrapped in hydrogen gas', W / 2, 1270, ramp(t, tHyd - 0.1, tHyd + 0.2) * (1 - ramp(t, tUnder - 0.3, tUnder - 0.1)), { size: 34, pop: pop(t, tHyd - 0.1) });
        bigText(ctx, '≈ EARTH-MASS CORE', W / 2, 1150, { size: 96, color: GOLD, alpha: ramp(t, tUnder + 0.6, tUnder + 0.8), pop: pop(t, tUnder + 0.6), glow: GLOW });
        tag(ctx, 'probably', W / 2, 1265, ramp(t, tUnder + 1.0, tUnder + 1.3), { size: 32 });
        credit(ctx, 'Illustration · sizes to scale'); } };
  } });

  // G. Orbits from above: one moon laps the planet in under a day
  shots.push({ t0: tCrazy - 0.1, t1: tEven - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 34 }); orionBackdrop(scene, c, 1200, 2600, 0.3);
    const P = await storm58(2.2); scene.add(P); const ms = await moonSet(); ms.forEach((m) => scene.add(m)); D.lights(scene, V(-0.5, 0.7, 0.5).normalize(), { key: 2.6 });
    const R = [3.8, 5.4, 7.0], sp = [2.4, 0.8, 0.45]; const rings = R.map((r, i) => { const g = new THREE.RingGeometry(r - 0.02, r + 0.02, 256); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: i === 0 ? 0xffd84d : 0x9fb4ff, transparent: true, opacity: i === 0 ? 0.8 : 0.35, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });
    return { scene, camera: c, bloom: [0.6, 0.5, 0.8], exposure: 1.05,
      update(lt, dur, t) { c.position.set(0, 26, 14); c.lookAt(0, 0, 1.5); P.rotation.y = lt * 0.1;
        ms.forEach((m, i) => { const a = 1.2 + i * 2.1 + lt * sp[i]; m.position.set(Math.cos(a) * R[i], 0, Math.sin(a) * R[i]); m.rotation.y = lt; }); },
      overlay(ctx, lt, dur, t) {
        const p = project(ms[0].position, c); K.ring(ctx, p, 50, ramp(t, tCrazy + 0.8, tCrazy + 1.1), GOLD);
        bigText(ctx, 'UNDER 1 DAY', W / 2, 1150, { size: 124, color: GOLD, alpha: ramp(t, tLess - 0.1, tLess + 0.1), pop: pop(t, tLess - 0.1), glow: GLOW });
        tag(ctx, 'for one full lap', W / 2, 1265, ramp(t, tLess + 0.4, tLess + 0.7), { size: 34 });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // H. Age: about a million years vs our Moon's 4.5 billion (real Moon photo)
  shots.push({ t0: tEven - 0.1, t1: tNow - 0.1, cut: true, build: async () => {
    const { scene, c } = await D.space({ fov: 34 }); orionBackdrop(scene, c, 1200, 2600, 0.3);
    const P = await storm58(2.2); scene.add(P); const ms = await moonSet(); ms.forEach((m) => scene.add(m)); D.lights(scene, V(-0.5, 0.4, 0.75).normalize(), { key: 2.6 });
    return { scene, camera: c, bloom: [0.6, 0.5, 0.8], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, 0, 0); c.lookAt(lerp(-0.6, 0.6, k), -2.5, -20); const cp = scrP(c, W / 2, 560, 26); P.position.copy(cp); P.rotation.y = lt * 0.08;
        ms.forEach((m, i) => { const a = 0.5 + i * 2.1 + lt * [1.0, 0.5, 0.3][i]; m.position.copy(cp).add(V(Math.cos(a) * (3.3 + i * 1.2), Math.sin(a) * 0.4, Math.sin(a) * (3.3 + i * 1.2))); }); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '~1 MILLION YEARS', W / 2, 1060, { size: 100, color: GOLD, alpha: ramp(t, tMil - 0.1, tMil + 0.1), pop: pop(t, tMil - 0.1), glow: GLOW });
        tag(ctx, 'old · brand new for a moon', W / 2, 1170, ramp(t, tNew - 0.1, tNew + 0.2), { size: 34, pop: pop(t, tNew - 0.1) });
        const a = ramp(t, tOur - 0.2, tOur + 0.1); if (a > 0.01) { const m = IM.moon, d = 230, x = 250, y = 1620; ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, d / 2, 0, 7); ctx.clip(); const k = d / (m.width * 0.78); ctx.drawImage(m, x - m.width / 2 * k, y - m.height / 2 * k, m.width * k, m.height * k); ctx.restore();
          D.text(ctx, 'Our Moon', 640, 1580, { size: 44, a }); D.text(ctx, '4.5 BILLION YEARS', 640, 1650, { size: 52, a, color: GOLD, font: 'Anton', weight: 400 }); }
        credit(ctx, a > 0.5 ? 'Illustration · Moon: real image, NASA' : 'Illustration'); } };
  } });

  // I. Still candidates: a drifting dust clump could fake the dips; Webb needs another look
  shots.push({ t0: tNow - 0.1, t1: tIf - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 30 }); orionBackdrop(scene, c, 1000, 2200, 0.35);
    const P = await storm58(3); scene.add(P);
    const r = E.rng(9); const n = 2500; const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r() * 6.283, rr = Math.pow(r(), 0.6) * 1.6; pos[i * 3] = Math.cos(a) * rr * 1.6; pos[i * 3 + 1] = (r() - 0.5) * 1.4 * Math.exp(-rr * 0.4); pos[i * 3 + 2] = Math.sin(a) * rr * 0.6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xc8a07a, map: D.dotTex(), size: 0.16, transparent: true, opacity: 0.75, depthWrite: false })); scene.add(dust);
    return { scene, camera: c, bloom: [0.6, 0.5, 0.8], exposure: 1.05,
      update(lt, dur, t) { c.position.set(0, 0, 0); c.lookAt(0, 0, -10); const cp = scrP(c, W / 2, 700, 28); P.position.copy(cp); P.rotation.y = lt * 0.06;
        dust.position.copy(cp).add(V(lerp(-5.5, 5.5, clamp((t - tDust + 0.5) / 3.6)), 0.1, 4)); dust.rotation.y = lt * 0.2; dust.visible = t > tDust - 0.6; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'STILL CANDIDATES', W / 2, 1110, { size: 110, color: '#fff', alpha: ramp(t, tNow + 0.4, tNow + 0.6) * (1 - ramp(t, tDust + 0.2, tDust + 0.4)), pop: pop(t, tNow + 0.4) });
        bigText(ctx, 'OR... DUST?', W / 2, 1110, { size: 130, color: GOLD, alpha: ramp(t, tDust + 0.4, tDust + 0.6) * (1 - ramp(t, tWebb2 - 0.2, tWebb2)), pop: pop(t, tDust + 0.4), glow: GLOW });
        bigText(ctx, 'ANOTHER LOOK', W / 2, 1110, { size: 120, color: GOLD, alpha: ramp(t, tWebb2, tWebb2 + 0.2), pop: pop(t, tWebb2), glow: GLOW });
        tag(ctx, 'they need a 3rd dip to be sure', W / 2, 1225, ramp(t, tWebb2 + 0.4, tWebb2 + 0.7), { size: 32 });
        credit(ctx, 'Illustration'); } };
  } });

  // J. Ending: the planet and its three possible moons circling in the Orion Nebula
  shots.push({ t0: tIf - 0.1, t1: tEnd, build: async () => {
    const { scene, c } = await D.space({ fov: 36 }); orionBackdrop(scene, c, 1100, 2400, 0.45);
    const P = await storm58(2.4); scene.add(P); const ms = await moonSet(); ms.forEach((m) => scene.add(m)); D.lights(scene, V(-0.5, 0.4, 0.75).normalize(), { key: 2.6 });
    return { scene, camera: c, bloom: [0.6, 0.5, 0.8], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, 0, 0); c.lookAt(lerp(0.5, -0.5, k), -3, -20); const cp = scrP(c, W / 2, 680, lerp(24, 30, k)); P.position.copy(cp); P.rotation.y = lt * 0.06;
        ms.forEach((m, i) => { const a = 0.9 + i * 2.1 + lt * [1.0, 0.5, 0.3][i]; m.position.copy(cp).add(V(Math.cos(a) * (3.6 + i * 1.3), Math.sin(a) * 0.5, Math.sin(a) * (3.6 + i * 1.3))); m.rotation.y = lt * 0.4; }); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'IF THEY\'RE REAL...', W / 2, 1080, { size: 100, color: '#fff', alpha: ramp(t, tIf, tIf + 0.2), pop: pop(t, tIf) });
        bigText(ctx, 'BRAND-NEW MOONS', W / 2, 1200, { size: 104, color: GOLD, alpha: ramp(t, tBorn - 0.1, tBorn + 0.1), pop: pop(t, tBorn - 0.1), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'Webb may have found\n*the first alien moons*', xfade: 0.3 };
}
