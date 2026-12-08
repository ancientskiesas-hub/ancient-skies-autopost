import * as E from '../engine.js';
import * as K from './dec7_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, shade, photo, ring } = K;
export const CAPS = 'moon_mars_jupiter';

const STARS = { Regulus: [152.09, 11.97, 1.35, 0xdde8ff], Algieba: [154.99, 19.84, 2.0, 0xffd9a8], Denebola: [177.26, 14.57, 2.1], Zosma: [168.53, 20.52, 2.5], Chertan: [168.56, 15.43, 3.3],
  Adhafera: [154.17, 23.42, 3.4], RasElased: [148.19, 23.77, 3.0], eta: [151.83, 16.76, 3.5], Pollux: [116.33, 28.03, 1.1, 0xffd9a8], Procyon: [114.83, 5.22, 0.34] };
const PL = { jup: [149.0, 15.0], mars: [163.0, 7.5] };
const MOON = { d26: [139.5, 17.5], d27: [151.5, 13.4], d28: [158.0, 10.2] };

async function skyBodies(Y, { moonAt = MOON.d27, moonR = 7 } = {}) {
  const sunDir = V(-0.4, -0.3, 0.86).normalize();
  const moonT = await E.tex('tex/moon.jpg');
  const moon = new THREE.Mesh(new THREE.SphereGeometry(moonR, 96, 64), new THREE.MeshStandardMaterial({ map: moonT, roughness: 1, metalness: 0, fog: false, emissive: 0x111111 }));
  const md = Y.C.dir(...moonAt); moon.position.copy(md).multiplyScalar(K.SKY_R - 40); moon.lookAt(0, 0, 0); Y.sky2.add(moon);
  const ml = new THREE.DirectionalLight(0xffffff, 4.5); ml.position.copy(moon.position).add(sunDir.clone().multiplyScalar(300)); ml.target = moon; Y.sky2.add(ml); Y.sky2.add(ml.target);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.starSpriteTex(), color: 0xbfd0ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0.35 }));
  halo.scale.setScalar(moonR * 9); halo.position.copy(moon.position).multiplyScalar(1.01); Y.sky2.add(halo);
  const S = K.namedStars(Y.C, STARS, { size: 8 }); Y.sky2.add(S);
  const P = K.namedStars(Y.C, { Jupiter: [...PL.jup, -2.4, 0xfff2dc], Mars: [...PL.mars, -0.6, 0xff9a62] }, { size: 4.2 }); Y.sky2.add(P);
  return { moon, halo, S, P, moonDir: md };
}
const yardAt = async (opt = {}) => K.backyard({ ra0: 152, dec0: 13, alt: 34, az: 0.25, roll: -0.25, glowDir: V(0.4, 0, -0.9), mw: 0.25, ...opt });
const look = (c, Y, fov, target, y = 1.6) => { const p = V(0, Y.hf(0, 0) + y, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.clone().add(target)); Y.follow(c); };

export async function config(caps) {
  const T = K.finder(caps);
  const tTwo = T('two planets'), tBack = T('backyard'), tMid = T('midnight'), t26 = T('26th'), t27 = T('27th'), tLook = T('look for'), tStars2 = T('two bright'), tNot = T('not stars'),
    tJup = T('jupiter'), tBig = T('biggest'), tRed = T('reddish'), tMars = T('mars'), tWild = T('wild'), tNeigh = T('neighbors'), tClose = T('not even'), tMoonIs = T('the moon is'),
    tQuarter = T('quarter'), tFar = T('jupiter is'), tHalf = T('half an'), tMoment = T('mars is'), tBright = T('brighter'), tCatch = T('catching'), tEarly = T('early next'), tBest = T('best'),
    t28 = T('28th'), tTri = T('triangle'), tUp = T('if'), tVenus = T('venus'), tEast = T('east'), tFour = T('four'), tPlus = T('plus'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const IM = { mars: await E.img('tex/real/mars_hubble.jpg') };
  const shots = [];

  // A. Hook: Christmas night, bright Moon with two "stars" beside it over the trees
  shots.push({ t0: 0, t1: tMid - 0.1, build: async () => {
    const Y = await yardAt(); const B = await skyBodies(Y, { moonAt: MOON.d26 }); const c = K.cam(56, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(60, 52, k), Y.C.dir(146, 15).multiplyScalar(10).add(V(0, lerp(-1.4, -0.8, k), 0))); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'The night after Christmas', W / 2, 1560, ramp(t, 0.6, 1.0) * (1 - ramp(t, 4.6, 5.0)), { size: 36 }); credit(ctx, 'Illustration'); } };
  } });

  // B. When: Dec 26 & 27 around midnight
  shots.push({ t0: tMid - 0.1, t1: tLook - 0.1, build: async () => {
    const Y = await yardAt(); const B = await skyBodies(Y, { moonAt: MOON.d26 }); const c = K.cam(48, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, 48, Y.C.dir(lerp(141, 147, k), 15).multiplyScalar(10).add(V(0, -1.6, 0))); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'DEC 26 & 27', W / 2, 1100, { size: 120, color: GOLD, alpha: ramp(t, t26 - 0.2, t26), pop: pop(t, t26 - 0.2), glow: GLOW });
        tag(ctx, 'around midnight', W / 2, 1220, ramp(t, tMid, tMid + 0.3), { size: 36 });
        credit(ctx, 'Illustration'); } };
  } });

  // C. Moon + two "stars" — not stars
  shots.push({ t0: tLook - 0.1, t1: tJup - 0.1, build: async () => {
    const Y = await yardAt(); const B = await skyBodies(Y, { moonAt: MOON.d27 }); const c = K.cam(26, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(28, 22, k), Y.C.dir(154, 12).multiplyScalar(10)); },
      overlay(ctx, lt, dur, t) {
        const pj = K.projectSky(B.P.userData.pos.Jupiter, c), pm = K.projectSky(B.P.userData.pos.Mars, c);
        const a = ramp(t, tStars2, tStars2 + 0.3); ring(ctx, pj, 34, a); ring(ctx, pm, 34, a);
        bigText(ctx, 'NOT STARS', W / 2, 1120, { size: 130, color: GOLD, alpha: ramp(t, tNot, tNot + 0.2), pop: pop(t, tNot), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // D1. Jupiter (Blender-lit planet)
  shots.push({ t0: tJup - 0.1, t1: tRed - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(30, 0.1, 5000); scene.add(await E.starfield(3000, 0.45));
    const j = await E.planet('tex/jupiter.jpg', { radius: 10, rough: 0.95 }); j.rotation.z = 0.05; scene.add(j);
    const sun = new THREE.DirectionalLight(0xfff4e6, 3.2); sun.position.set(-40, 10, 30); scene.add(sun); scene.add(new THREE.AmbientLight(0x202020, 0.3));
    return { scene, camera: c, bloom: [0.4, 0.4, 0.9], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, 0, lerp(70, 58, k)); c.lookAt(0, 0, 0); j.rotation.y = lt * 0.12; },
      overlay(ctx, lt, dur, t) { tag(ctx, 'JUPITER', W / 2, 470, ramp(t, tJup, tJup + 0.3), { size: 52, sub: 'the biggest planet we’ve got' }); credit(ctx, 'Illustration'); } };
  } });

  // D2. Mars — real Hubble photo
  shots.push({ t0: tRed - 0.1, t1: tWild - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); const k = ease(lt / dur); const s = lerp(0.95, 1.08, k); const w = 900 * s;
      ctx.drawImage(IM.mars, W / 2 - w / 2, 860 - w / 2, w, w * IM.mars.height / IM.mars.width);
      tag(ctx, 'MARS', W / 2, 330, ramp(t, tRed, tRed + 0.3), { size: 52, sub: 'the reddish one · real Hubble photo' });
      credit(ctx, 'Real photo · Image: NASA, ESA'); } }) });

  // E. Not even close: distance diagram + light from Jupiter takes 30+ minutes
  shots.push({ t0: tWild - 0.1, t1: tMoment - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(40, 0.1, 5000); scene.add(await E.starfield(3000, 0.4));
    return { scene, camera: c, bloom: [0.6, 0.5, 0.6], update(lt) { c.position.set(0, 0, 0); c.lookAt(Math.sin(lt * 0.01), 0.1, -1); },
      overlay(ctx, lt, dur, t) {
        const y = 900, xE = 120, xM = 230, xJ = W - 160, xMa = 560;
        const a0 = ramp(t, tNeigh, tNeigh + 0.4);
        ctx.save(); ctx.globalAlpha = a0; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.setLineDash([6, 10]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xE, y); ctx.lineTo(xJ, y); ctx.stroke(); ctx.restore();
        const body = (x, r, col, name, sub, a) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0.9)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
          tag(ctx, name, x, y + (name === 'Moon' || name === 'Mars' ? -(r + 50) : r + 50), a, { size: 30, sub }); };
        body(xE, 46, '#4a8cff', 'Earth', null, a0); body(xM, 16, '#cfcfcf', 'Moon', null, a0); body(xMa, 22, '#ff8a50', 'Mars', null, a0); body(xJ, 62, '#e8c9a0', 'Jupiter', null, a0);
        ctx.save(); ctx.globalAlpha = a0 * 0.85; ctx.font = '700 24px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.85)'; ctx.textAlign = 'center'; ctx.fillText('not to scale (real gaps are far bigger)', W / 2, y + 200); ctx.restore();
        bigText(ctx, '~250,000 MILES', W / 2, 1150, { size: 96, color: GOLD, alpha: ramp(t, tQuarter, tQuarter + 0.2) * (1 - ramp(t, tFar - 0.2, tFar)), pop: pop(t, tQuarter), glow: GLOW });
        tag(ctx, 'to the Moon', W / 2, 1260, ramp(t, tQuarter + 0.3, tQuarter + 0.6) * (1 - ramp(t, tFar - 0.2, tFar)), { size: 32 });
        if (t > tFar) { const k = clamp((t - tFar) / (tMoment - tFar - 0.3)); const x = lerp(xJ, xE, k); ctx.save(); const g = ctx.createRadialGradient(x, y, 0, x, y, 40); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,230,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 40, 0, 7); ctx.fill(); ctx.restore(); }
        bigText(ctx, '30+ MINUTES', W / 2, 1150, { size: 110, color: GOLD, alpha: ramp(t, tHalf, tHalf + 0.2), pop: pop(t, tHalf), glow: GLOW });
        tag(ctx, "for Jupiter's light to reach you", W / 2, 1260, ramp(t, tHalf + 0.3, tHalf + 0.6), { size: 32 });
        tag(ctx, 'They look like neighbors…', W / 2, 470, ramp(t, tNeigh - 0.2, tNeigh + 0.1) * (1 - ramp(t, tClose + 0.5, tClose + 0.8)), { size: 38 });
        tag(ctx, 'They’re not even close', W / 2, 470, ramp(t, tClose + 0.5, tClose + 0.8), { size: 38 });
        credit(ctx, 'Illustration'); } };
  } });

  // F. Mars is having a moment: Earth catching up on the inside track
  shots.push({ t0: tMoment - 0.1, t1: t28 - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(38, 0.1, 5000); scene.add(await E.starfield(3000, 0.4));
    const sun = E.sunSprite(3); scene.add(sun);
    const orbit = (r, col) => { const g = new THREE.RingGeometry(r - 0.04, r + 0.04, 256); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; scene.add(m); };
    orbit(10, 0x5aa8ff); orbit(15.2, 0xff8a50);
    const earth = await E.planet('tex/earth_day.jpg', { radius: 1.3 }); scene.add(earth); const mars = await E.planet('tex/mars.jpg', { radius: 1.0 }); scene.add(mars);
    const pl = new THREE.PointLight(0xffffff, 900, 0, 1.4); scene.add(pl); scene.add(new THREE.AmbientLight(0x404040, 0.4));
    return { scene, camera: c, bloom: [0.7, 0.5, 0.7],
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(8, 10, k), lerp(46, 40, k), lerp(34, 28, k)); c.lookAt(lerp(8, 10, k), 0, 0);
        const ae = lerp(-0.9, 0.25, clamp((t - tMoment) / (tEarly - tMoment))), am = lerp(-0.1, 0.32, clamp((t - tMoment) / (tEarly - tMoment)));
        earth.position.set(Math.cos(ae) * 10, 0, Math.sin(ae) * 10); mars.position.set(Math.cos(am) * 15.2, 0, Math.sin(am) * 15.2); earth.rotation.y = t; mars.rotation.y = t * 0.9; },
      overlay(ctx, lt, dur, t) {
        const pe = project(earth.position, c), pm = project(mars.position, c);
        tag(ctx, 'Earth', pe.x, pe.y + 60, 1, { size: 28 }); tag(ctx, 'Mars', pm.x, pm.y - 60, 1, { size: 28 });
        tag(ctx, 'Earth is catching up to Mars', W / 2, 470, ramp(t, tCatch - 0.3, tCatch), { size: 36 });
        bigText(ctx, 'GETTING BRIGHTER', W / 2, 1150, { size: 100, color: GOLD, alpha: ramp(t, tBright, tBright + 0.2) * (1 - ramp(t, tEarly - 0.2, tEarly)), pop: pop(t, tBright), glow: GLOW });
        bigText(ctx, 'BEST IN 2 YEARS', W / 2, 1100, { size: 104, color: GOLD, alpha: ramp(t, tBest, tBest + 0.2), pop: pop(t, tBest), glow: GLOW });
        tag(ctx, 'early 2027', W / 2, 1215, ramp(t, tBest + 0.3, tBest + 0.6), { size: 34 });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // G. Dec 28: the Moon slides over → a little triangle
  shots.push({ t0: t28 - 0.1, t1: tUp - 0.1, build: async () => {
    const Y = await yardAt(); const B = await skyBodies(Y, { moonAt: MOON.d28 }); const c = K.cam(30, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(32, 26, k), Y.C.dir(157, 11).multiplyScalar(10)); },
      overlay(ctx, lt, dur, t) {
        const pj = K.projectSky(B.P.userData.pos.Jupiter, c), pm = K.projectSky(B.P.userData.pos.Mars, c), po = K.projectSky(B.moonDir, c);
        const a = ramp(t, tTri - 0.4, tTri + 0.2);
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(pj.x, pj.y); ctx.lineTo(pm.x, pm.y); ctx.lineTo(po.x, po.y); ctx.closePath(); ctx.stroke(); ctx.restore();
        tag(ctx, 'Jupiter', pj.x, pj.y - 60, a, { size: 26 }); tag(ctx, 'Mars', pm.x, pm.y + 60, a, { size: 26 });
        bigText(ctx, 'DEC 28', W / 2, 1110, { size: 120, color: GOLD, alpha: ramp(t, t28, t28 + 0.2), pop: pop(t, t28), glow: GLOW });
        tag(ctx, 'a little triangle', W / 2, 1225, ramp(t, tTri - 0.3, tTri), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // H. Up early? Venus blazing in the east before sunrise
  shots.push({ t0: tUp - 0.1, t1: tFour - 0.1, build: async () => {
    const Y = await K.backyard({ ra0: 280, dec0: -20, alt: 12, az: 0.0, roll: 0, glowDir: V(0, 0, -1), mw: 0.1 });
    Y.sky.userData.uni.twi.value = 1.0; Y.sky.userData.uni.twiDir.value.set(0, 0, -1);
    const S = K.namedStars(Y.C, { Venus: [280, -20, -4.6, 0xfffbe8] }, { size: 10 }); Y.sky2.add(S);
    const c = K.cam(50, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.9, 0.55, 0.4], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(52, 46, k), V(0, lerp(2.0, 2.4, k), -10)); },
      overlay(ctx, lt, dur, t) { const pv = K.projectSky(S.userData.pos.Venus, c); tag(ctx, 'Venus', pv.x, pv.y - 70, ramp(t, tVenus, tVenus + 0.3), { size: 34 });
        bigText(ctx, 'BEFORE SUNRISE', W / 2, 1110, { size: 100, color: GOLD, alpha: ramp(t, tVenus, tVenus + 0.2), pop: pop(t, tVenus), glow: GLOW });
        tag(ctx, 'look east', W / 2, 1220, ramp(t, tEast, tEast + 0.3), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // I. Ending: four worlds in one night (+ the one you're standing on)
  shots.push({ t0: tFour - 0.1, t1: tEnd, build: async () => {
    const Y = await yardAt(); const B = await skyBodies(Y, { moonAt: MOON.d27 }); const c = K.cam(56, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(46, 64, k), Y.C.dir(154, 12).multiplyScalar(10).add(V(0, lerp(-1.5, -4.2, k), 0))); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '4 WORLDS', W / 2, 1090, { size: 130, color: GOLD, alpha: ramp(t, tFour, tFour + 0.2), pop: pop(t, tFour), glow: GLOW });
        tag(ctx, 'Moon · Jupiter · Mars · Venus', W / 2, 1200, ramp(t, tFour + 0.4, tFour + 0.7), { size: 34 });
        bigText(ctx, '+ THE ONE YOU’RE ON', W / 2, 1300, { size: 72, color: '#fff', alpha: ramp(t, tPlus, tPlus + 0.2), pop: pop(t, tPlus) });
        credit(ctx, 'Illustration'); } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'The Moon meets\n*Mars and Jupiter*', xfade: 0.3 };
}
