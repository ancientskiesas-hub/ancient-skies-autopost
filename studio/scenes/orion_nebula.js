import * as E from '../engine.js';
import { at } from './common.js';
import * as K from './dec7_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, shade, photo, ring } = K;
export const CAPS = 'orion_nebula';

// Orion: RA, Dec (deg), magnitude, colour
const ORI = {
  Betelgeuse: [88.79, 7.41, 0.5, 0xffb27a], Rigel: [78.63, -8.20, 0.13, 0xcfe0ff], Bellatrix: [81.28, 6.35, 1.64, 0xdde8ff], Saiph: [86.94, -9.67, 2.06, 0xdde8ff],
  Alnitak: [85.19, -1.94, 1.77, 0xe0eaff], Alnilam: [84.05, -1.20, 1.69, 0xe0eaff], Mintaka: [83.00, -0.30, 2.23, 0xe0eaff], Meissa: [83.78, 9.93, 3.39],
  s42: [83.85, -4.84, 4.6], theta: [83.82, -5.39, 4.0], iota: [83.86, -5.91, 2.77],
  Sirius: [101.29, -16.72, -1.46, 0xeaf2ff], Aldebaran: [68.98, 16.51, 0.85, 0xffc48a], Procyon: [114.83, 5.22, 0.34],
};
const LINES = [['Betelgeuse', 'Meissa'], ['Meissa', 'Bellatrix'], ['Betelgeuse', 'Alnitak'], ['Bellatrix', 'Mintaka'], ['Mintaka', 'Alnilam'], ['Alnilam', 'Alnitak'], ['Alnitak', 'Saiph'], ['Mintaka', 'Rigel']];
const BELT = ['Mintaka', 'Alnilam', 'Alnitak'], SWORD = ['s42', 'theta', 'iota'];

export async function config(caps) {
  const T = K.finder(caps);
  const tTonight = T('tonight'), tWeek = T('this week'), tDark = T('dark'), tGo = T('go outside'), tEast = T('east'), tOrion = T('orion'), tThree = T('three'), tBelt = T('belt'),
    tNow = T('now look'), tLine = T('little'), tSword = T('sword'), tBut = T("but here's"), tMiddle = T('middle'), tStar = T("isn't"), tClose = T('look closely'), tFuzzy = T('fuzzy'),
    tNeb = T('nebula'), tGas = T('gas'), tThousands = T('thousands'), tCrazier = T('crazier'), t24 = T('24'), tLight = T('light,'), t24y = T('24', 41), tHit = T('hitting'),
    t1300 = T('1,300'), tViking = T('viking'), tSo = T('so tonight'), tPast = T('past'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const IM = { orion: await E.img('tex/real/roman_orion-crop.jpg') };
  const shots = [];
  const yard = async (opt = {}) => {
    const Y = await K.backyard({ ra0: 84.5, dec0: -1.5, alt: 30, az: 0.12, roll: 0.35, glowDir: V(0.3, 0, -0.95), mw: 0.45, ...opt });
    const S = K.namedStars(Y.C, ORI, { size: 11 }); Y.sky2.add(S);
    const neb = K.fuzzSprite(Y.C, 83.82, -5.39, { size: 3.2, op: 0.55 }); Y.sky2.add(neb);
    return { ...Y, S, neb };
  };
  const look = (c, Y, { fov, target, y = 1.6 }) => { const p = V(0, Y.hf(0, 0) + y, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.clone().add(target)); Y.follow(c); };

  // A. Hook: a dark backyard, Orion rising in the east over the hills
  shots.push({ t0: 0, t1: tWeek - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(60, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, { fov: lerp(62, 56, k), target: Y.C.R.clone().multiplyScalar(10).add(V(0, lerp(-2.2, -1.2, k), 0)) }); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'No telescope needed', W / 2, 1560, ramp(t, tTonight, tTonight + 0.4) * (1 - ramp(t, 4.6, 5.0)), { size: 36 }); credit(ctx, 'Illustration'); } };
  } });

  // B. This week: the Moon is barely there → darkest sky of the month
  shots.push({ t0: tWeek - 0.1, t1: tGo - 0.1, build: async () => {
    const Y = await yard({ mw: 0.7 }); const c = K.cam(70, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.2,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, { fov: 72, target: V(lerp(-4, -2, k), lerp(3.5, 5.5, k), -10) }); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'NEW MOON WEEK', W / 2, 1110, { size: 104, color: '#fff', alpha: ramp(t, tWeek + 0.2, tWeek + 0.4), pop: pop(t, tWeek + 0.2) });
        tag(ctx, 'the darkest skies of the month', W / 2, 1225, ramp(t, tDark, tDark + 0.3), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // C. Find Orion: lines appear, the belt glows
  shots.push({ t0: tGo - 0.1, t1: tNow - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(44, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, { fov: lerp(48, 40, k), target: Y.C.R.clone().multiplyScalar(10).add(V(0, lerp(-1.0, -0.4, k), 0)) }); },
      overlay(ctx, lt, dur, t) {
        const P = Y.S.userData.pos;
        K.constLines(ctx, c, P, LINES, ramp(t, tOrion, tOrion + 0.6) * 0.8);
        const aB = ramp(t, tThree, tThree + 0.4); for (const s of BELT) ring(ctx, K.projectSky(P[s], c), 26, aB);
        tag(ctx, 'Look east', W / 2, 470, ramp(t, tEast - 0.1, tEast + 0.2), { size: 38 });
        bigText(ctx, "ORION'S BELT", W / 2, 1140, { size: 104, color: GOLD, alpha: ramp(t, tBelt, tBelt + 0.2), pop: pop(t, tBelt), glow: GLOW });
        tag(ctx, '3 bright stars in a row', W / 2, 1140, ramp(t, tThree, tThree + 0.3) * (1 - ramp(t, tBelt - 0.2, tBelt)), { size: 36 });
        credit(ctx, 'Illustration · Orion as it looks in the east'); } };
  } });

  // D. Just below: the sword
  shots.push({ t0: tNow - 0.1, t1: tBut - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(30, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); const tg = Y.C.dir(84.2, lerp(-2.5, -4.6, k)).multiplyScalar(10); look(c, Y, { fov: lerp(32, 22, k), target: tg }); },
      overlay(ctx, lt, dur, t) {
        const P = Y.S.userData.pos;
        K.constLines(ctx, c, P, LINES, 0.6);
        const a = ramp(t, tLine, tLine + 0.4); const p0 = K.projectSky(P.s42, c), p1 = K.projectSky(P.iota, c);
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.shadowColor = GOLD; ctx.shadowBlur = 12;
        const cx = (p0.x + p1.x) / 2, cy = (p0.y + p1.y) / 2, rx = 70, ry = Math.max(90, Math.hypot(p1.x - p0.x, p1.y - p0.y) / 2 + 50), ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) - Math.PI / 2;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, ang, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        bigText(ctx, 'THE SWORD', W / 2, 1140, { size: 110, color: GOLD, alpha: ramp(t, tSword, tSword + 0.2), pop: pop(t, tSword), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // E. The middle "star" isn't a star — zoom until it's a fuzzy glow
  shots.push({ t0: tBut - 0.1, t1: tNeb - 0.15, build: async () => {
    const Y = await yard(); const c = K.cam(20, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.4], exposure: 1.2,
      update(lt, dur, t) { const k = ease((t - tMiddle + 0.4) / (tFuzzy - tMiddle + 0.8)); const tg = Y.C.dir(83.83, -5.3).multiplyScalar(10); look(c, Y, { fov: lerp(20, 4.5, k), target: tg });
        Y.neb.material.opacity = lerp(0.55, 0.95, k); },
      overlay(ctx, lt, dur, t) {
        const p = K.projectSky(Y.S.userData.pos.theta, c);
        ring(ctx, p, lerp(34, 110, ramp(t, tMiddle, tFuzzy)), ramp(t, tMiddle, tMiddle + 0.3), GOLD, [10, 8]);
        bigText(ctx, 'NOT A STAR', W / 2, 1140, { size: 120, color: GOLD, alpha: ramp(t, tStar, tStar + 0.2) * (1 - ramp(t, tFuzzy - 0.2, tFuzzy)), pop: pop(t, tStar), glow: GLOW });
        bigText(ctx, 'A FUZZY GLOW', W / 2, 1140, { size: 116, color: '#fff', alpha: ramp(t, tFuzzy, tFuzzy + 0.2), pop: pop(t, tFuzzy) });
        credit(ctx, 'Illustration'); } };
  } });

  // F. Real image: the Orion Nebula, seen by NASA's Roman telescope this week
  shots.push({ t0: tNeb - 0.15, t1: tCrazier - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.orion, ctx, ease(lt / dur), { fx: 1250, fy: 760, z0: 1.0, z1: 1.2 });
      tag(ctx, 'The Orion Nebula', W / 2, 470, ramp(t, tNeb, tNeb + 0.3), { size: 42, sub: 'real image · NASA’s Roman telescope' });
      shade(ctx, 980, 1290, 0.55);
      bigText(ctx, 'A STAR NURSERY', W / 2, 1100, { size: 104, color: GOLD, alpha: ramp(t, tGas, tGas + 0.2) * (1 - ramp(t, tThousands - 0.2, tThousands)), pop: pop(t, tGas), glow: GLOW });
      bigText(ctx, 'THOUSANDS OF YOUNG STARS', W / 2, 1100, { size: 76, color: GOLD, alpha: ramp(t, tThousands, tThousands + 0.2), pop: pop(t, tThousands), glow: GLOW });
      credit(ctx, 'Real image · NASA, STScI, Caltech/IPAC'); } }) });

  // G. 24 light-years across: a beam of light crossing the nebula
  shots.push({ t0: tCrazier - 0.1, t1: tHit - 0.15, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.orion, ctx, 0.3 + 0.2 * ease(lt / dur), { fx: 1256, fy: 706, z0: 1.0, z1: 1.04 });
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 0, W, H);
      const y = 760, x0 = 90, x1 = W - 90; const aA = ramp(t, t24 - 0.1, t24 + 0.3);
      E.line(ctx, { x: x0, y }, { x: x1, y }, { color: 'rgba(255,255,255,0.85)', width: 4, alpha: aA });
      for (const x of [x0, x1]) E.line(ctx, { x, y: y - 26 }, { x, y: y + 26 }, { color: 'rgba(255,255,255,0.85)', width: 4, alpha: aA });
      bigText(ctx, '~24 LIGHT-YEARS', W / 2, y - 80, { size: 90, color: GOLD, alpha: aA, pop: pop(t, t24), glow: GLOW });
      const lp = clamp((t - tLight) / (tHit - tLight - 0.3)); if (t > tLight) { const x = lerp(x0, x1, lp); ctx.save(); const g = ctx.createRadialGradient(x, y, 0, x, y, 60); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,240,200,0.6)'); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 60, 0, 7); ctx.fill(); ctx.restore(); }
      shade(ctx, 1000, 1290, 0.5);
      bigText(ctx, '24 YEARS', W / 2, 1110, { size: 120, color: GOLD, alpha: ramp(t, t24y, t24y + 0.2), pop: pop(t, t24y), glow: GLOW });
      tag(ctx, 'for light just to cross it', W / 2, 1225, ramp(t, t24y + 0.4, t24y + 0.7), { size: 34 });
      tag(ctx, 'Light · the fastest thing there is', W / 2, 1180, ramp(t, tLight, tLight + 0.3) * (1 - ramp(t, t24y - 0.3, t24y)), { size: 34 });
      credit(ctx, 'Real image · NASA, STScI, Caltech/IPAC'); } }) });

  // H. The light hitting your eyes left ~1,300 years ago — back in the backyard, a timeline
  shots.push({ t0: tHit - 0.15, t1: tSo - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(36, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, { fov: lerp(30, 38, k), target: Y.C.dir(84.0, -3.5).multiplyScalar(10) }); },
      overlay(ctx, lt, dur, t) {
        const p = K.projectSky(Y.S.userData.pos.theta, c); ring(ctx, p, 30, ramp(t, tHit, tHit + 0.3), GOLD, [8, 6]);
        bigText(ctx, '~1,300 YEARS AGO', W / 2, 1110, { size: 100, color: GOLD, alpha: ramp(t, t1300, t1300 + 0.2), pop: pop(t, t1300), glow: GLOW });
        tag(ctx, 'when this light left the nebula', W / 2, 1225, ramp(t, t1300 + 0.5, t1300 + 0.8) * (1 - ramp(t, tViking - 0.3, tViking)), { size: 32 });
        tag(ctx, 'before the first Viking raid (793 AD)', W / 2, 1225, ramp(t, tViking, tViking + 0.3), { size: 32 });
        credit(ctx, 'Illustration'); } };
  } });

  // I. Ending: wide backyard, Orion over the trees
  shots.push({ t0: tSo - 0.1, t1: tEnd, build: async () => {
    const Y = await yard({ mw: 0.6 }); const c = K.cam(56, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, { fov: lerp(46, 58, k), target: Y.C.R.clone().multiplyScalar(10).add(V(0, lerp(-1.6, -3.0, k), 0)) }); },
      overlay(ctx, lt, dur, t) {
        K.constLines(ctx, c, Y.S.userData.pos, LINES, 0.45);
        bigText(ctx, 'STARS BEING BORN', W / 2, 1090, { size: 100, color: '#fff', alpha: ramp(t, tSo + 0.4, tSo + 0.6), pop: pop(t, tSo + 0.4) });
        bigText(ctx, '1,300 YEARS AGO', W / 2, 1200, { size: 100, color: GOLD, alpha: ramp(t, tPast - 1.6, tPast - 1.4), pop: pop(t, tPast - 1.6), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'You can see stars\n*being born tonight*', xfade: 0.3 };
}
