import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as D from './dec9b_kit.js';
import { starBall } from './dec9_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank } = K;
export const CAPS = 'mars_brighter';

// "Mars is getting brighter every single night" (Dec 9 batch 2, evergreen). Mars +0.5 -> -0.1 in Dec 2026, disc 7" -> 10", opposition Feb 19 2027, in Leo near Jupiter and Regulus.
const BOXES = [0];
const STARS = { Regulus: [152.09, 11.97, 1.35, 0xdde8ff], Algieba: [154.99, 19.84, 2.0, 0xffd9a8], Denebola: [177.26, 14.57, 2.1], Zosma: [168.53, 20.52, 2.5], Chertan: [168.56, 15.43, 3.3],
  Adhafera: [154.17, 23.42, 3.4], RasElased: [148.19, 23.77, 3.0], eta: [151.83, 16.76, 3.5] };
const LEO = [['Regulus', 'eta'], ['eta', 'Algieba'], ['Algieba', 'Adhafera'], ['Adhafera', 'RasElased'], ['Algieba', 'Zosma'], ['Zosma', 'Denebola'], ['Denebola', 'Chertan'], ['Chertan', 'Regulus']];
const PL = { jup: [149.0, 15.0], mars: [161.5, 8.5] };

export async function config(caps) {
  const T = K.finder(caps);
  const tGroup = T('group'), tNo = T('and no'), tWe = T('we are.'), tLaps = T('laps'), tInside = T('inside'), tCatch = T('catching'), tEvery = T('every night'), tBigger = T('bigger'),
    tDec = T('just this'), t40 = T('40%'), tBut = T("but that's"), tOnce = T('once'), tFeb = T('february'), tOpp = T('opposition.'), tSlides = T('slides'), tAll = T('all night'),
    tHere = T("and here's"), tSouth = T('south'), tSunrise = T('sunrise.'), tOrange = T('orange'), tLeo = T('leo'), tJup = T('jupiter'), tCheck = T('check it'), tHot = T('hot.'),
    tEnd = caps[caps.length - 1].t1 + 0.5;
  BOXES.push(...[tInside, tDec, tSouth].map((x) => +x.toFixed(3)));
  const IM = { mars: await E.img('tex/real/mars_hubble.jpg') };
  const shots = [];

  const yard = async () => {
    const Y = await K.backyard({ ra0: 157, dec0: 13, alt: 36, az: 0.2, roll: -0.25, glowDir: V(0.4, 0, -0.9), mw: 0.25 });
    const S = K.namedStars(Y.C, STARS, { size: 8 }); Y.sky2.add(S);
    const P = K.namedStars(Y.C, { Jupiter: [...PL.jup, -2.4, 0xfff2dc], Mars: [...PL.mars, -0.3, 0xff8a4a] }, { size: 6 }); Y.sky2.add(P);
    return { ...Y, S, P };
  };
  const look = (c, Y, fov, target) => { const p = V(0, Y.hf(0, 0) + 1.6, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.clone().add(target)); Y.follow(c); };

  // orbit "racetrack": Sun, Earth (inside lane) and Mars on glowing lanes; ang(t) gives each planet's angle
  async function orbits() {
    const { scene, c } = await D.space({ fov: 50, stars: 0.4 });
    const sun = starBall(1.3, { gain: 1.5 }); scene.add(sun); const sh = E.sunSprite(5); scene.add(sh);
    const lane = (r, col) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.3, r + 0.3, 256), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m);
      const e = new THREE.Mesh(new THREE.RingGeometry(r - 0.06, r + 0.06, 256), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); e.rotation.x = -Math.PI / 2; scene.add(e); };
    lane(10, 0x5aa8ff); lane(15.2, 0xff8a4a);
    const earth = await E.earth({ radius: 1.4 }); scene.add(earth); const mars = await E.planet('tex/mars.jpg', { radius: 1.1, atmColor: 0xff9a62, atmK: 0.5 }); scene.add(mars);
    const key = new THREE.PointLight(0xfff2dc, 600, 0, 1.6); scene.add(key); scene.add(new THREE.AmbientLight(0x404050, 0.4));
    const place = (aE, aM) => { earth.position.set(Math.cos(aE) * 10, 0, -Math.sin(aE) * 10); mars.position.set(Math.cos(aM) * 15.2, 0, -Math.sin(aM) * 15.2);
      earth.userData.uni.sunDir.value.copy(earth.position).multiplyScalar(-1).normalize(); };
    return { scene, c, sun, earth, mars, place };
  }

  // A. Hook: predawn sky, Mars glowing brighter and brighter
  shots.push({ t0: 0, t1: tNo - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(52, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(54, 44, k), Y.C.dir(156, 13).multiplyScalar(10).add(V(0, lerp(-1.6, -1.0, k), 0)));
        const s = Y.P.userData.spr.Mars; s.scale.setScalar(lerp(16, 34, ease(clamp(lt / 3)))); },
      overlay(ctx, lt, dur, t) { const p = K.projectSky(Y.P.userData.pos.Mars, c); K.ring(ctx, p, 44 + 6 * Math.sin(t * 4), ramp(t, 0.6, 1.0), GOLD, [10, 8]);
        tag(ctx, 'Mars', p.x, p.y + 90, ramp(t, 0.8, 1.1), { size: 32 }); credit(ctx, 'Illustration'); } };
  } });

  // B. The race: Earth on the inside lane, catching up to Mars
  shots.push({ t0: tNo - 0.1, t1: tEvery - 0.1, build: async () => {
    const o = await orbits();
    return { scene: o.scene, camera: o.c, bloom: [0.7, 0.5, 0.6], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); o.c.position.set(lerp(0, 3, k), lerp(62, 56, k), lerp(40, 36, k)); o.c.lookAt(0, 0, 3); o.sun.userData.uni.t.value = lt;
        const d = lt * 0.5; o.place(1.0 + d * 1.0, 1.5 + d * 0.53); o.earth.rotation.y = lt; o.mars.rotation.y = lt * 0.9; },
      overlay(ctx, lt, dur, t) {
        const pe = project(o.earth.position, o.c), pm = project(o.mars.position, o.c);
        tag(ctx, 'Earth', pe.x, pe.y + 70, ramp(t, tLaps - 0.4, tLaps - 0.1), { size: 30 }); tag(ctx, 'Mars', pm.x, pm.y - 70, ramp(t, tLaps - 0.4, tLaps - 0.1), { size: 30 });
        bigText(ctx, 'WE ARE', W / 2, 1150, { size: 150, color: '#fff', alpha: ramp(t, tWe - 0.15, tWe + 0.05) * (1 - ramp(t, tLaps - 0.3, tLaps - 0.1)), pop: pop(t, tWe - 0.15) });
        tag(ctx, 'inside lane = faster', W / 2, 470, ramp(t, tInside, tInside + 0.3), { size: 40, pop: pop(t, tInside) });
        bigText(ctx, 'RUNNING LAPS', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tLaps - 0.1, tLaps + 0.1) * (1 - ramp(t, tCatch - 0.3, tCatch - 0.1)), pop: pop(t, tLaps - 0.1), glow: GLOW });
        bigText(ctx, 'CATCHING UP', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tCatch - 0.1, tCatch + 0.1), pop: pop(t, tCatch - 0.1), glow: GLOW });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // C. Through a telescope: Mars on Dec 1 vs Dec 31 (real Hubble photo, sizes in proportion 7" -> 10")
  shots.push({ t0: tEvery - 0.1, t1: tBut - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { D.starBg(ctx, 21);
      const eye = (x, y, r, d, lab, a) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#020308'; ctx.fill(); ctx.clip();
        const m = IM.mars; const k = d / (m.width * 0.62); ctx.drawImage(m, x - m.width / 2 * k, y - m.height / 2 * k, m.width * k, m.height * k); ctx.restore();
        ctx.save(); ctx.globalAlpha = a; ctx.lineWidth = 10; ctx.strokeStyle = '#1b1f2e'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(190,205,255,0.5)'; ctx.stroke(); ctx.restore();
        tag(ctx, lab, x, y + r + 50, a, { size: 32 }); };
      const grow = ramp(t, tBigger - 0.4, tBigger + 0.6);
      eye(W / 2, 560, 330, lerp(210, 300, grow), grow > 0.5 ? 'Dec 31 · 10 arcseconds' : 'Dec 1 · 7 arcseconds', 1);
      bigText(ctx, '40% WIDER', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, t40 - 0.1, t40 + 0.1), pop: pop(t, t40 - 0.1), glow: GLOW });
      tag(ctx, 'in December alone', W / 2, 1270, ramp(t, tDec, tDec + 0.3) * (1 - ramp(t, t40 - 0.2, t40)), { size: 34, pop: pop(t, tDec) });
      bigText(ctx, 'BIGGER & BRIGHTER', W / 2, 1150, { size: 104, color: '#fff', alpha: ramp(t, tBigger - 0.1, tBigger + 0.1) * (1 - ramp(t, tDec - 0.2, tDec)), pop: pop(t, tBigger - 0.1) });
      credit(ctx, 'Real image · NASA, ESA, STScI · sizes in proportion'); } }) });

  // D. The lap: every 2 years 2 months; Feb 19 2027 Earth lines up between Mars and the Sun
  shots.push({ t0: tBut - 0.1, t1: tHere - 0.1, build: async () => {
    const o = await orbits();
    return { scene: o.scene, camera: o.c, bloom: [0.7, 0.5, 0.6], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); o.c.position.set(0, lerp(58, 64, k), lerp(38, 28, k)); o.c.lookAt(0, 0, 3); o.sun.userData.uni.t.value = lt;
        const al = ease(clamp((t - tFeb + 0.6) / 2.6)); const aM = 2.3; o.place(lerp(aM - 0.8, aM, al), aM); o.earth.rotation.y = lt; o.mars.rotation.y = lt; },
      overlay(ctx, lt, dur, t) {
        const ps = project(V(0, 0, 0), o.c), pm = project(o.mars.position, o.c), pe = project(o.earth.position, o.c);
        const la = ramp(t, tSlides - 0.1, tSlides + 0.4); if (la > 0) E.line(ctx, ps, pm, { color: GOLD, width: 5, alpha: la, dash: [14, 10], prog: ease((t - tSlides + 0.1) / 0.8) });
        tag(ctx, 'Earth', pe.x - 40, pe.y + 70, 1, { size: 28 }); tag(ctx, 'Mars', pm.x + 30, pm.y - 70, 1, { size: 28 }); tag(ctx, 'Sun', ps.x, ps.y + 110, ramp(t, tSlides, tSlides + 0.3), { size: 28 });
        bigText(ctx, 'EVERY 2 YEARS', W / 2, 1100, { size: 120, color: GOLD, alpha: ramp(t, tOnce - 0.1, tOnce + 0.1) * (1 - ramp(t, tFeb - 0.3, tFeb - 0.1)), pop: pop(t, tOnce - 0.1), glow: GLOW });
        tag(ctx, '& 2 months', W / 2, 1220, ramp(t, tOnce + 1.4, tOnce + 1.7) * (1 - ramp(t, tFeb - 0.3, tFeb - 0.1)), { size: 34 });
        bigText(ctx, 'FEB 19, 2027', W / 2, 1100, { size: 130, color: GOLD, alpha: ramp(t, tFeb - 0.1, tFeb + 0.1) * (1 - ramp(t, tAll - 0.3, tAll - 0.1)), pop: pop(t, tFeb - 0.1), glow: GLOW });
        tag(ctx, 'opposition', W / 2, 1220, ramp(t, tOpp - 0.1, tOpp + 0.2) * (1 - ramp(t, tAll - 0.3, tAll - 0.1)), { size: 36 });
        bigText(ctx, 'UP ALL NIGHT', W / 2, 1100, { size: 130, color: '#fff', alpha: ramp(t, tAll - 0.1, tAll + 0.1), pop: pop(t, tAll - 0.1) });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // E. Your backyard: look south before sunrise, Mars in Leo beside Jupiter
  shots.push({ t0: tHere - 0.1, t1: tCheck - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(48, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(62, 40, k), Y.C.dir(lerp(158, 156, k), 14).multiplyScalar(10).add(V(0, lerp(-3.2, -0.8, k), 0))); },
      overlay(ctx, lt, dur, t) {
        const P = Y.P.userData.pos; const pm = K.projectSky(P.Mars, c), pj = K.projectSky(P.Jupiter, c);
        K.constLines(ctx, c, Y.S.userData.pos, LEO, ramp(t, tLeo - 0.3, tLeo + 0.3) * 0.8);
        tag(ctx, 'Look south', W / 2, 470, ramp(t, tSouth - 0.1, tSouth + 0.2), { size: 42, pop: pop(t, tSouth), sub: 'before sunrise' });
        K.ring(ctx, pm, 40, ramp(t, tOrange - 0.2, tOrange + 0.1), GOLD); tag(ctx, 'Mars', pm.x, pm.y + 84, ramp(t, tOrange, tOrange + 0.3), { size: 30 });
        K.ring(ctx, pj, 46, ramp(t, tJup - 0.2, tJup + 0.1), '#fff'); tag(ctx, 'Jupiter', pj.x, pj.y - 88, ramp(t, tJup, tJup + 0.3), { size: 30 });
        tag(ctx, 'Leo', K.projectSky(Y.S.userData.pos.Algieba, c).x, K.projectSky(Y.S.userData.pos.Algieba, c).y + 70, ramp(t, tLeo, tLeo + 0.3), { size: 30 });
        credit(ctx, 'Illustration · early-morning sky, December'); } };
  } });

  // F. Ending: zoom onto Mars; coming in hot
  shots.push({ t0: tCheck - 0.1, t1: tEnd, build: async () => {
    const Y = await yard(); const c = K.cam(30, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.85, 0.5, 0.4], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); look(c, Y, lerp(30, 12, k), Y.C.dir(...PL.mars).multiplyScalar(10)); Y.P.userData.spr.Mars.scale.setScalar(lerp(14, 26, k)); },
      overlay(ctx, lt, dur, t) { const pm = K.projectSky(Y.P.userData.pos.Mars, c); K.ring(ctx, pm, 60 + 6 * Math.sin(t * 4), 1, GOLD, [10, 8]);
        bigText(ctx, 'TONIGHT', W / 2, 1150, { size: 140, color: '#fff', alpha: ramp(t, tCheck + 0.4, tCheck + 0.6) * (1 - ramp(t, tHot - 1.4, tHot - 1.2)), pop: pop(t, tCheck + 0.4) });
        bigText(ctx, 'COMING IN HOT', W / 2, 1150, { size: 126, color: GOLD, alpha: ramp(t, tHot - 1.1, tHot - 0.9), pop: pop(t, tHot - 1.1), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'Mars is getting\n*brighter every night*', xfade: 0.3 };
}
