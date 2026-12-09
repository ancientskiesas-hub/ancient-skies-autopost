import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import { starBall } from './dec9_kit.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, ring } = K;
export const CAPS = 'hail_mary_star';

// "The star in Project Hail Mary is real" — Tau Ceti: G8 dwarf, 11.9 ly, mag 3.5 in Cetus, ~0.79 solar radii,
// Project Ozma target (1960, 26 m Tatel telescope, Green Bank), debris disk >10x the Solar System's dust,
// Tau Ceti e ("Adrian") demoted to a likely false positive (NASA Exoplanet Archive, 2026).
const BOXES = [0];
// Cetus (RA, Dec, mag, colour)
const CET = { Menkar: [45.57, 4.09, 2.53, 0xffc48a], Diphda: [10.90, -17.99, 2.04, 0xffe2b0], gamma: [40.83, 3.24, 3.47], delta: [39.87, 0.33, 4.07], Mira: [34.84, -2.98, 4.2, 0xff9a70],
  zeta: [27.87, -10.34, 3.73, 0xffd9a8], theta: [21.01, -8.18, 3.6, 0xffe0b0], eta: [17.15, -10.18, 3.45, 0xffd9a8], iota: [4.86, -8.82, 3.56, 0xffd9a8], tau: [26.02, -15.94, 3.5, 0xfff0c8],
  upsilon: [30.0, -21.08, 4.0, 0xffc48a], lambda: [45.59, 8.91, 4.7], mu: [41.24, 10.11, 4.27], xi2: [37.04, 8.46, 4.3] };
const LINES = [['Diphda', 'iota'], ['Diphda', 'eta'], ['eta', 'theta'], ['theta', 'zeta'], ['zeta', 'tau'], ['tau', 'Diphda'], ['zeta', 'Mira'], ['Mira', 'delta'], ['delta', 'gamma'],
  ['gamma', 'Menkar'], ['Menkar', 'lambda'], ['lambda', 'mu'], ['mu', 'xi2'], ['xi2', 'gamma']];
const TAU = CET.tau;
const sunLike = (r, gain = 1.2) => starBall(r, { hot: [1.0, 0.9, 0.66], cool: [0.9, 0.42, 0.1], gain, cells: 3.2, glow: [255, 232, 180], atm: 0xffd890 });
const scrP = (cam, sx, sy, d) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const v = new THREE.Vector3(sx / W * 2 - 1, -(sy / H * 2 - 1), 0.5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().add(v.multiplyScalar(d)); };
const px2w = (cam, px, d) => px * d / (H / 2 / Math.tan(cam.fov * Math.PI / 360));

export async function config(caps) {
  const T = K.finder(caps);
  const tReal = T('is real'), tTonight = T('see it tonight'), tNo = T('no telescope'), tCalled = T("it's called"), tMovie = T('in the movie'), tMicrobes = T('sun-eating'), tDim = T('seem to dim'),
    tRyland = T('so ryland'), tBut = T("but here's"), tSunlike = T('real sun-like'), t12 = T('just under'), tDark = T('on a dark'), tSouth = T('southern sky'), tCetus = T('cetus'),
    tWhale = T('the whale'), tBetter = T('and it gets'), t1960 = T('back in'), tFirst = T('very first'), tRadio = T('aimed a radio'), tAliens = T('listening for'), tWrapped = T("it's also"),
    tDust = T('disk of'), tTen = T('more than ten'), tWell = T('well'), tGrace = T('the planet grace'), tAdrian = T('adrian'), tBased = T("it's based"), tE = T('tau ceti e'),
    tNewer = T('and newer'), tQuirk = T('quirk'), tSoStar = T('so the star'), tPlanet = T('the planet', tSoStar), tProb = T('probably', tSoStar), tGo = T('go find'), tEnd = caps[caps.length - 1].t1 + 0.4;
  BOXES.push(...[tNo, tMovie, t12 + 0.5, tSouth, t1960 + 0.5, tTen + 0.4, tAdrian, tNewer].map((x) => +x.toFixed(3)));
  const shots = [];

  const yard = async (opt = {}) => {
    const Y = await K.backyard({ ra0: 26, dec0: -5, alt: 30, az: 0.05, roll: 0.15, glowDir: V(0.4, 0, -0.9), mw: 0.35, ...opt });
    const S = K.namedStars(Y.C, CET, { size: 11 }); Y.sky2.add(S); return { ...Y, S };
  };
  const look = (c, Y, fov, target, y = 1.6) => { const p = V(0, Y.hf(0, 0) + y, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.clone().add(target)); Y.follow(c); };

  // A. Hook: a dark backyard in December, Tau Ceti ringed low in the south
  shots.push({ t0: 0, t1: tCalled - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(60, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(62, 50, k), Y.C.dir(...TAU.slice(0, 2)).multiplyScalar(10).add(V(0, lerp(-1.6, -0.6, k), 0))); },
      overlay(ctx, lt, dur, t) { const p = K.projectSky(Y.S.userData.pos.tau, c); ring(ctx, p, 44 + 4 * Math.sin(t * 3), ramp(t, tTonight - 0.2, tTonight + 0.2), GOLD, [10, 8]);
        if (t > 9.3) tag(ctx, 'Tau Ceti', p.x, p.y - 80, 1, { size: 30 });
        tag(ctx, 'no telescope needed', W / 2, 1225, ramp(t, tNo, tNo + 0.3), { size: 36 });
        credit(ctx, 'Illustration · Tau Ceti in the December evening sky'); } };
  } });

  // B. "Tau Ceti" — in the movie it's the nearby star the microbes can't dim: neighbour stars fade, Tau Ceti stays bright
  shots.push({ t0: tCalled - 0.1, t1: tBut - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(40, 0.05, 6000); scene.add(await E.starfield(3000, 0.45));
    c.position.set(0, 0, 0); c.lookAt(0, 0, -1);
    const S = sunLike(px2w(c, 150, 40)); S.position.copy(scrP(c, W / 2, 760, 40)); scene.add(S);
    const others = [[180, 420, 0xff9a6a], [880, 500, 0xffe0b0], [240, 1080, 0xfff0d0], [860, 1020, 0xffc090], [560, 330, 0xd8e4ff]].map(([x, y, col]) => {
      const g = glowSprite(px2w(c, 90, 40), 'rgba(255,255,255,1)', 'rgba(255,220,170,0.4)'); g.material.color = new THREE.Color(col); g.position.copy(scrP(c, x, y, 40)); scene.add(g); return g; });
    return { scene, camera: c, bloom: [0.8, 0.5, 0.6],
      update(lt, dur, t) { S.userData.uni.t.value = lt; S.rotation.y = lt * 0.05; const d = ramp(t, tMicrobes, tDim + 0.4);
        others.forEach((g, i) => { g.material.opacity = 1 - 0.85 * d; g.material.color.lerp(new THREE.Color(0x802010), d * 0.05); }); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'TAU CETI', W / 2, 1110, { size: 140, color: GOLD, alpha: ramp(t, tCalled + 0.3, tCalled + 0.5) * (1 - ramp(t, tMovie - 0.2, tMovie)), pop: pop(t, tCalled + 0.3), glow: GLOW });
        tag(ctx, 'in the movie', W / 2, 1225, ramp(t, tMovie, tMovie + 0.3), { size: 36 });
        bigText(ctx, "THE STAR THAT WON'T DIM", W / 2, 1110, { size: 88, color: GOLD, alpha: ramp(t, tDim - 0.1, tDim + 0.1), pop: pop(t, tDim - 0.1), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // C. A real Sun-like star: the Sun and Tau Ceti side by side, to scale; ~12 light-years away
  shots.push({ t0: tBut - 0.1, t1: tDark - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(36, 0.05, 6000); scene.add(await E.starfield(3000, 0.4)); c.position.set(0, 0, 0); c.lookAt(0, 0, -1);
    const d = 40, R = px2w(c, 230, d); const sun = sunLike(R, 1.25), tau = sunLike(R * 0.793, 1.15);
    sun.position.copy(scrP(c, 285, 760, d)); tau.position.copy(scrP(c, 800, 760, d)); scene.add(sun, tau);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.7],
      update(lt, dur) { sun.userData.uni.t.value = lt; tau.userData.uni.t.value = lt + 5; sun.rotation.y = lt * 0.04; tau.rotation.y = -lt * 0.05; c.position.z = lerp(0, -0.6, ease(lt / dur)); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tSunlike - 0.3, tSunlike);
        tag(ctx, 'our Sun', project(sun.position, c).x, 470, a, { size: 32 }); tag(ctx, 'Tau Ceti', project(tau.position, c).x, 470, a, { size: 32, sub: '~80% of the Sun’s width' });
        bigText(ctx, 'A REAL SUN-LIKE STAR', W / 2, 1110, { size: 92, color: GOLD, alpha: ramp(t, tSunlike - 0.1, tSunlike + 0.1) * (1 - ramp(t, t12 - 0.2, t12)), pop: pop(t, tSunlike - 0.1), glow: GLOW });
        bigText(ctx, '~12 LIGHT-YEARS', W / 2, 1110, { size: 120, color: GOLD, alpha: ramp(t, t12, t12 + 0.2), pop: pop(t, t12), glow: GLOW });
        tag(ctx, 'one of our closest neighbours', W / 2, 1225, ramp(t, t12 + 0.5, t12 + 0.8), { size: 34 });
        credit(ctx, 'Illustration · sizes to scale'); } };
  } });

  // D. How to find it: look south, trace Cetus the whale
  shots.push({ t0: tDark - 0.1, t1: tBetter - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(50, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(80, 72, k), Y.C.dir(27, -9).multiplyScalar(10).add(V(0, lerp(-1.4, -1.0, k), 0))); },
      overlay(ctx, lt, dur, t) {
        const P = Y.S.userData.pos; K.constLines(ctx, c, P, LINES, ramp(t, tCetus - 0.2, tCetus + 0.5) * 0.85);
        const p = K.projectSky(P.tau, c); ring(ctx, p, 36, ramp(t, tDark, tDark + 0.3), GOLD); tag(ctx, 'Tau Ceti', p.x, p.y + 70, ramp(t, tDark, tDark + 0.3), { size: 30 });
        tag(ctx, 'look south, after dark', W / 2, 1225, ramp(t, tSouth, tSouth + 0.3), { size: 36 });
        bigText(ctx, 'CETUS', W / 2, 300, { size: 130, color: GOLD, alpha: ramp(t, tCetus - 0.05, tCetus + 0.15), pop: pop(t, tCetus - 0.05), glow: GLOW });
        bigText(ctx, 'THE WHALE', W / 2, 420, { size: 96, color: '#fff', alpha: ramp(t, tWhale - 0.05, tWhale + 0.15), pop: pop(t, tWhale - 0.05) });
        credit(ctx, 'Illustration · Cetus in the December evening sky'); } };
  } });

  // E. 1960, Project Ozma: a 26 m radio dish (Blender model) on the ground at night, listening
  shots.push({ t0: tBetter - 0.1, t1: tWrapped - 0.1, build: async () => {
    const Y = await yard({ mw: 0.6, forestN: 220 }); const c = K.cam(44, 0.1, 3000);
    const dish = await E.gltf('assets/radio_dish.glb'); const s = 0.09; dish.scale.setScalar(s);
    const dp = V(2.2, 0, -14); dp.y = Y.hf(dp.x, dp.z) - 0.05; dish.position.copy(dp); dish.rotation.y = 0.3; Y.scene.add(dish);
    const moonDir = V(-0.5, 0.55, 0.4).normalize(); Y.scene.environment = spaceEnv(moonDir, { fill: 0.35 }); Y.scene.environmentIntensity = 0.35;
    dish.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = 0.6; } });
    const key = new THREE.DirectionalLight(0xbfd0ff, 1.5); key.position.copy(dp).add(moonDir.clone().multiplyScalar(30)); key.target = dish; key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    const kc = key.shadow.camera; kc.left = kc.bottom = -6; kc.right = kc.top = 6; kc.far = 80; key.shadow.bias = -0.0005; Y.scene.add(key);
    const lamp = new THREE.PointLight(0xffc27a, 2.2, 6, 2); lamp.position.copy(dp).add(V(1.0, 0.4, 0.6)); Y.scene.add(lamp);
    return { scene: Y.scene, camera: c, bloom: [0.7, 0.45, 0.5], exposure: 1.25,
      update(lt, dur) { const k = ease(lt / dur); const p = V(lerp(-1.6, -0.8, k), Y.hf(0, 0) + lerp(1.2, 1.5, k), lerp(-2, -4.5, k)); c.position.copy(p); c.lookAt(dp.x, dp.y + lerp(0.6, 1.2, k), dp.z); Y.follow(c); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tAliens - 0.3, tAliens + 0.2);
        if (a > 0.01) { const fp = project(dish.localToWorld(V(0, 17.5 + 6, 6)), c); for (let i = 0; i < 4; i++) { const ph = ((t * 0.7 + i / 4) % 1); ctx.save(); ctx.globalAlpha = a * (1 - ph) * 0.8; ctx.strokeStyle = '#9fd0ff'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(fp.x, fp.y, 40 + (1 - ph) * 260, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke(); ctx.restore(); } }
        bigText(ctx, '1960', W / 2, 1090, { size: 150, color: GOLD, alpha: ramp(t, t1960 + 0.1, t1960 + 0.3), pop: pop(t, t1960 + 0.1), glow: GLOW });
        tag(ctx, 'Project Ozma · Green Bank, West Virginia', W / 2, 1215, ramp(t, t1960 + 0.5, t1960 + 0.8), { size: 32 });
        tag(ctx, 'one of the first targets in the search for alien signals', W / 2, 400, ramp(t, tFirst, tFirst + 0.3), { size: 28 });
        credit(ctx, 'Illustration · 26 m (85 ft) radio telescope'); } };
  } });

  // F. A huge disk of dust around Tau Ceti
  shots.push({ t0: tWrapped - 0.1, t1: tWell - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(40, 0.05, 6000); scene.add(await E.starfield(3000, 0.4));
    const S = sunLike(0.9, 1.2); scene.add(S);
    const N = 70000, r = E.rng(8), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const rad = 6 + Math.pow(r(), 0.7) * 16 + (r() < 0.6 ? (r() - 0.5) * 3 : 0); const a = r() * Math.PI * 2; const h = (r() + r() + r() - 1.5) * 0.35 * (rad / 12);
      pos.set([Math.cos(a) * rad, h, Math.sin(a) * rad], i * 3); const w = 0.4 + r() * 0.6; col.set([w, w * 0.78, w * 0.55], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, map: glowSprite(64).material.map, vertexColors: true, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(dust);
    const haze = new THREE.Mesh(new THREE.RingGeometry(4, 24, 128, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float a; varying vec2 vP; void main(){ float r = length(vP); float g = exp(-pow((r-14.0)/6.5,2.0))*0.16; gl_FragColor = vec4(vec3(1.0,0.75,0.5)*g*a, 1.0); }` }));
    haze.rotation.x = -Math.PI / 2; scene.add(haze);
    const T0 = tWrapped - 0.1;
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6],
      update(lt, dur, t) { const k = ease(lt / dur); const az = 0.4 + lt * 0.05; const el = lerp(0.55, 0.38, k), d = lerp(52, 44, k);
        c.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); c.lookAt(0, -4, 0); S.userData.uni.t.value = lt; dust.rotation.y = lt * 0.02;
        const a = ramp(t, tWrapped, tWrapped + 0.9); dust.material.opacity = a; haze.material.uniforms.a.value = 0.45 * a; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'A HUGE DISK OF DUST', W / 2, 1110, { size: 96, color: GOLD, alpha: ramp(t, tDust - 0.1, tDust + 0.1) * (1 - ramp(t, tTen - 0.2, tTen)), pop: pop(t, tDust - 0.1), glow: GLOW });
        bigText(ctx, '10X MORE DUST', W / 2, 1110, { size: 124, color: GOLD, alpha: ramp(t, tTen, tTen + 0.2), pop: pop(t, tTen), glow: GLOW });
        tag(ctx, 'than our own solar system', W / 2, 1225, ramp(t, tTen + 0.4, tTen + 0.7), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // G. "Adrian": the planet candidate Tau Ceti e — then the signal breaks up: probably a quirk in the data
  shots.push({ t0: tWell - 0.1, t1: tSoStar - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(36, 0.05, 6000); scene.add(await E.starfield(3000, 0.45));
    const S = sunLike(14, 1.2); S.position.set(-70, 25, 20); S.visible = false; scene.add(S);
    const P = await E.planet('tex/venus_clouds.jpg', { radius: 0.9, rough: 0.8, atmColor: 0xffd0a0, atmK: 0.7 }); scene.add(P);
    const sun = new THREE.DirectionalLight(0xfff0d8, 3.2); sun.position.copy(S.position); scene.add(sun); scene.add(new THREE.AmbientLight(0x202030, 0.25));
    return { scene, camera: c, bloom: [0.7, 0.5, 0.65],
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(0.6, 0.2, k), 0.3, lerp(8.5, 7.8, k)); c.lookAt(0, -0.45, 0); P.rotation.y = lt * 0.1; S.userData.uni.t.value = lt; },
      overlay(ctx, lt, dur, t) {
        const pp = project(P.position, c), pr = project(P.position.clone().add(V(0.9, 0, 0)), c).x - pp.x;
        const g = ramp(t, tQuirk - 0.3, tQuirk + 0.6); // glitch: shift strips of the frame, then fade the planet into noise
        if (g > 0.01) { const r = E.rng(Math.floor(t * 24)); const y0 = 400, y1 = 1100;
          for (let i = 0; i < 14; i++) { const y = y0 + r() * (y1 - y0), h = 10 + r() * 50, dx = (r() - 0.5) * 120 * g; ctx.drawImage(ctx.canvas, 0, y, W, h, dx, y, W, h); }
          ctx.save(); ctx.globalAlpha = 0.9 * g; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(pp.x, pp.y, pr * 1.06, 0, 7); ctx.fill(); ctx.restore();
          ctx.save(); ctx.globalAlpha = 0.45 * g * (1 - g * 0.6); for (let i = 0; i < 2600; i++) { const a = r() * 7, rr = Math.sqrt(r()) * pr; const v = Math.floor(120 + r() * 135); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(pp.x + Math.cos(a) * rr, pp.y + Math.sin(a) * rr, 3, 3); } ctx.restore(); }
        tag(ctx, '"Adrian" in the movie', W / 2, 400, ramp(t, tAdrian - 0.1, tAdrian + 0.2) * (1 - ramp(t, tE - 0.4, tE - 0.1)), { size: 36 });
        tag(ctx, 'based on: Tau Ceti e (a 2017 planet candidate)', W / 2, 400, ramp(t, tE - 0.1, tE + 0.2) * (1 - ramp(t, tNewer - 0.3, tNewer - 0.05)), { size: 32 });
        tag(ctx, 'newer studies (2024–2025)', W / 2, 400, ramp(t, tNewer, tNewer + 0.3), { size: 34 });
        bigText(ctx, 'A QUIRK IN THE DATA?', W / 2, 1110, { size: 92, color: GOLD, alpha: ramp(t, tQuirk - 0.1, tQuirk + 0.1), pop: pop(t, tQuirk - 0.1), glow: GLOW });
        credit(ctx, 'Illustration · not what Tau Ceti e would look like'); } };
  } });

  // H. Verdict: the star ✓ real, the planet ✗ probably not
  shots.push({ t0: tSoStar - 0.1, t1: tGo - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(36, 0.05, 6000); scene.add(await E.starfield(3000, 0.4)); c.position.set(0, 0, 0); c.lookAt(0, 0, -1);
    const S = sunLike(px2w(c, 190, 40), 1.2); S.position.copy(scrP(c, W / 2, 700, 40)); scene.add(S);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.65],
      update(lt) { S.userData.uni.t.value = lt; S.rotation.y = lt * 0.05; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'STAR: REAL', W / 2, 1060, { size: 110, color: '#7CFF8A', alpha: ramp(t, tSoStar + 0.4, tSoStar + 0.6), pop: pop(t, tSoStar + 0.4), glow: 'rgba(124,255,138,0.45)' });
        bigText(ctx, 'PLANET: PROBABLY NOT', W / 2, 1180, { size: 86, color: '#ff8a7a', alpha: ramp(t, tProb - 0.1, tProb + 0.1), pop: pop(t, tProb - 0.1), glow: 'rgba(255,110,90,0.45)' });
        credit(ctx, 'Illustration'); } };
  } });

  // I. Ending: back in the backyard, go find it tonight
  shots.push({ t0: tGo - 0.1, t1: tEnd, build: async () => {
    const Y = await yard(); const c = K.cam(54, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(48, 58, k), Y.C.dir(...TAU.slice(0, 2)).multiplyScalar(10).add(V(0, lerp(-0.8, -1.8, k), 0))); },
      overlay(ctx, lt, dur, t) { const P = Y.S.userData.pos; K.constLines(ctx, c, P, LINES, 0.5); const p = K.projectSky(P.tau, c); ring(ctx, p, 36, 1, GOLD, [10, 8]); tag(ctx, 'Tau Ceti', p.x, p.y + 70, 1, { size: 30 });
        bigText(ctx, 'GO FIND IT TONIGHT', W / 2, 1110, { size: 100, color: GOLD, alpha: ramp(t, tGo, tGo + 0.2), pop: pop(t, tGo), glow: GLOW }); credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'The star from\n*Project Hail Mary* is real', xfade: 0.3 };
}
