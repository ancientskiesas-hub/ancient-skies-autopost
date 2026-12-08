import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import { galaxyPoints, glowSprite } from './bh_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, shade, photo, ring } = K;
export const CAPS = 'how_far_eyes';

const CAS = { Schedar: [10.13, 56.54, 2.24, 0xffd9a8], Caph: [2.29, 59.15, 2.28], Navi: [14.18, 60.72, 2.15], Ruchbah: [21.45, 60.24, 2.66], Segin: [28.60, 63.67, 3.35],
  Alpheratz: [2.10, 29.09, 2.06], Mirach: [17.43, 35.62, 2.07, 0xffc48a], Almach: [30.97, 42.33, 2.1, 0xffd9a8], muAnd: [14.19, 38.50, 3.87], nuAnd: [12.45, 41.08, 4.5], Mirfak: [51.08, 49.86, 1.8] };
const CAS_LINES = [['Caph', 'Schedar'], ['Schedar', 'Navi'], ['Navi', 'Ruchbah'], ['Ruchbah', 'Segin']];
const M31 = [10.68, 41.27], M33 = [23.46, 30.66];

export async function config(caps) {
  const T = K.finder(caps);
  const t25 = T('2.5'), tGal = T('whole galaxy'), tMost = T('most people'), tEvery = T('every star'), tMW = T('milky'), tFew = T('few hundred'), tTurns = T('turns out'), tSmudge = T('faint'),
    tW = T('w'), tAnd = T('andromeda galaxy'), tHund = T('hundreds of'), tTril = T('trillion'), tGlow = T('tiny'), tHuge = T('huge'), tLong = T('long-exposure'), tSix = T('six'),
    tEyes = T('your eyes only'), tCraz = T('craziest'), tLeft = T('left andromeda'), t25y = T('2.5', 42), tSpecies = T('species'), tIf = T('and if'), tTri = T('triangulum'), t3 = T('three million'),
    tLimit = T('limit'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const IM = { and: await E.img('tex/real/andromeda_galex.jpg'), tri: await E.img('tex/real/triangulum_galex.jpg') };
  const shots = [];
  const yard = async (opt = {}) => {
    const Y = await K.backyard({ ra0: 14, dec0: 50, alt: 50, az: -0.2, roll: 0.2, glowDir: V(-0.5, 0, -0.85), mw: 0.8, ...opt });
    const S = K.namedStars(Y.C, CAS, { size: 11 }); Y.sky2.add(S);
    const and = K.fuzzSprite(Y.C, ...M31, { size: 17, stretch: 2.5, rot: 0.6, color: 'rgba(255,240,225,0.9)', mid: 'rgba(190,185,230,0.28)', op: 0.85, midAt: 0.4 }); Y.sky2.add(and);
    const andCore = K.fuzzSprite(Y.C, ...M31, { size: 5.5, stretch: 1.8, rot: 0.6, color: 'rgba(255,245,230,1)', mid: 'rgba(230,220,240,0.45)', op: 1.0, midAt: 0.3 }); Y.sky2.add(andCore);
    return { ...Y, S, and, andCore };
  };
  const look = (c, Y, fov, target, y = 1.6) => { const p = V(0, Y.hf(0, 0) + y, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.clone().add(target)); Y.follow(c); };

  // A. Hook: dark backyard, the Andromeda smudge up high
  shots.push({ t0: 0, t1: tMost - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(58, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(62, 48, k), Y.C.dir(...M31).multiplyScalar(10).add(V(0, lerp(-2.4, -1.2, k), 0))); },
      overlay(ctx, lt, dur, t) { const p = K.projectSky(Y.C.dir(...M31), c); ring(ctx, p, 60, ramp(t, t25 - 0.3, t25), GOLD, [10, 8]);
        bigText(ctx, '2.5 MILLION', W / 2, 1100, { size: 120, color: GOLD, alpha: ramp(t, t25, t25 + 0.2), pop: pop(t, t25), glow: GLOW });
        tag(ctx, 'light-years away · a whole galaxy', W / 2, 1220, ramp(t, tGal - 0.4, tGal), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // B. Every star you see is inside our own Milky Way
  shots.push({ t0: tMost - 0.1, t1: tTurns - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(42, 0.1, 5000); scene.add(await E.starfield(3000, 0.35));
    const gal = galaxyPoints({ kind: 'spiral', N: 140000, R: 46, size: 0.45, seed: 11 }); scene.add(gal);
    const sunP = V(27, 0, 0); const bub = new THREE.Mesh(new THREE.SphereGeometry(2.2, 48, 24), new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); bub.position.copy(sunP); scene.add(bub);
    const you = glowSprite(1.2, 'rgba(255,255,255,1)', 'rgba(255,220,120,0.6)'); you.position.copy(sunP); scene.add(you);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.55],
      update(lt, dur, t) { const k = ease(lt / dur); const a = 0.4 + lt * 0.02; c.position.set(Math.cos(a) * lerp(110, 70, k), lerp(70, 40, k), Math.sin(a) * lerp(110, 70, k)); c.lookAt(lerp(0, 18, k), 0, 0); gal.rotation.y = lt * 0.01;
        bub.material.opacity = 0.25 * ramp(t, tFew - 0.3, tFew); },
      overlay(ctx, lt, dur, t) {
        const p = project(sunP, c); tag(ctx, 'You are here', p.x, p.y - 70, ramp(t, tEvery, tEvery + 0.3), { size: 28 });
        bigText(ctx, 'ALL IN THE MILKY WAY', W / 2, 1110, { size: 92, color: GOLD, alpha: ramp(t, tMW, tMW + 0.2), pop: pop(t, tMW), glow: GLOW });
        tag(ctx, 'most just a few hundred to a few thousand light-years away', W / 2, 1220, ramp(t, tFew, tFew + 0.3), { size: 28 });
        tag(ctx, 'Every star you can see…', W / 2, 470, ramp(t, tEvery - 0.2, tEvery + 0.1), { size: 38 });
        credit(ctx, 'Illustration'); } };
  } });

  // C. Follow the W of Cassiopeia down to the smudge
  shots.push({ t0: tTurns - 0.1, t1: tAnd - 0.15, build: async () => {
    const Y = await yard(); const c = K.cam(40, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(42, 34, k), Y.C.dir(14, lerp(54, 48, k)).multiplyScalar(10)); },
      overlay(ctx, lt, dur, t) {
        const P = Y.S.userData.pos; K.constLines(ctx, c, P, CAS_LINES, ramp(t, tW - 0.3, tW + 0.2), { color: 'rgba(255,216,77,0.85)', width: 4 });
        const pa = K.projectSky(Y.C.dir(...M31), c), ps = K.projectSky(P.Schedar, c);
        const aA = ramp(t, tW + 0.3, tW + 0.9); E.line(ctx, { x: ps.x, y: ps.y + 30 }, { x: pa.x, y: pa.y - 50 }, { color: 'rgba(255,255,255,0.8)', width: 3, alpha: aA, dash: [10, 8] });
        ring(ctx, pa, 50, ramp(t, tSmudge, tSmudge + 0.3), GOLD, [10, 8]);
        bigText(ctx, 'A FAINT SMUDGE', W / 2, 1110, { size: 100, color: '#fff', alpha: ramp(t, tSmudge, tSmudge + 0.2) * (1 - ramp(t, tW - 0.2, tW)), pop: pop(t, tSmudge) });
        bigText(ctx, 'FOLLOW THE "W"', W / 2, 1110, { size: 104, color: GOLD, alpha: ramp(t, tW, tW + 0.2), pop: pop(t, tW), glow: GLOW });
        tag(ctx, 'Cassiopeia', ps.x, ps.y - 90, ramp(t, tW, tW + 0.3), { size: 30 });
        credit(ctx, 'Illustration'); } };
  } });

  // D. The Andromeda Galaxy — real image
  shots.push({ t0: tAnd - 0.15, t1: tHuge - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.and, ctx, ease(lt / dur), { fx: 960, fy: 960, z0: 1.0, z1: 1.2 });
      tag(ctx, 'The Andromeda Galaxy', W / 2, 470, ramp(t, tAnd, tAnd + 0.3), { size: 44, sub: 'real image · NASA’s GALEX (ultraviolet)' });
      shade(ctx, 990, 1300, 0.6);
      bigText(ctx, 'HUNDREDS OF BILLIONS', W / 2, 1100, { size: 86, color: GOLD, alpha: ramp(t, tHund, tHund + 0.2) * (1 - ramp(t, tTril - 0.2, tTril)), pop: pop(t, tHund), glow: GLOW });
      tag(ctx, 'of stars', W / 2, 1210, ramp(t, tHund + 0.5, tHund + 0.8) * (1 - ramp(t, tTril - 0.2, tTril)), { size: 34 });
      bigText(ctx, 'MAYBE A TRILLION', W / 2, 1100, { size: 100, color: GOLD, alpha: ramp(t, tTril, tTril + 0.2), pop: pop(t, tTril), glow: GLOW });
      tag(ctx, 'blurred into one tiny glow', W / 2, 1210, ramp(t, tGlow - 0.3, tGlow), { size: 34 });
      credit(ctx, 'Real image · NASA/JPL-Caltech'); } }) });

  // E. Huge in our sky: ~6 full Moons wide (sky zoom with Moon-sized circles), eyes only catch the core
  shots.push({ t0: tHuge - 0.1, t1: tCraz - 0.1, build: async () => {
    const Y = await yard(); Y.and.material.opacity = 0.9; Y.and.scale.multiplyScalar(1.0); const c = K.cam(9, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.4], exposure: 1.2,
      update(lt, dur, t) { look(c, Y, lerp(9, 8.2, ease(lt / dur)), Y.C.dir(...M31).multiplyScalar(10)); const dim = ramp(t, tEyes, tEyes + 0.6); Y.and.material.opacity = lerp(0.9, 0.12, dim); Y.andCore.material.opacity = 0.95; },
      overlay(ctx, lt, dur, t) {
        const pc = K.projectSky(Y.C.dir(...M31), c); const ppu = H / (2 * (K.SKY_R - 6) * Math.tan(c.fov * Math.PI / 360)); const half = Y.and.scale.x / 2 * ppu * 0.82; const ang = -0.6;
        const p0 = { x: pc.x - Math.cos(ang) * half, y: pc.y - Math.sin(ang) * half }, p1 = { x: pc.x + Math.cos(ang) * half, y: pc.y + Math.sin(ang) * half };
        const a = ramp(t, tSix - 0.2, tSix + 0.3) * (1 - ramp(t, tEyes - 0.2, tEyes));
        for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6; const p = { x: lerp(p0.x, p1.x, f), y: lerp(p0.y, p1.y, f) }; const r = Math.hypot(p1.x - p0.x, p1.y - p0.y) / 12;
          ring(ctx, p, r, a * ramp(t, tSix + i * 0.08, tSix + i * 0.08 + 0.2), '#ffffff'); }
        bigText(ctx, 'HUGE IN OUR SKY', W / 2, 1120, { size: 100, color: '#fff', alpha: ramp(t, tHuge, tHuge + 0.2) * (1 - ramp(t, tSix - 0.2, tSix)), pop: pop(t, tHuge) });
        bigText(ctx, '~6 FULL MOONS WIDE', W / 2, 1120, { size: 96, color: GOLD, alpha: ramp(t, tSix, tSix + 0.2) * (1 - ramp(t, tEyes - 0.2, tEyes)), pop: pop(t, tSix), glow: GLOW });
        tag(ctx, 'in long-exposure photos', W / 2, 1230, ramp(t, tLong, tLong + 0.3) * (1 - ramp(t, tEyes - 0.2, tEyes)), { size: 32 });
        bigText(ctx, 'YOUR EYES: JUST THE CORE', W / 2, 1120, { size: 84, color: GOLD, alpha: ramp(t, tEyes, tEyes + 0.2), pop: pop(t, tEyes), glow: GLOW });
        credit(ctx, 'Illustration · circles = full Moon size'); } };
  } });

  // F. That light left Andromeda 2.5 million years ago — two galaxies, a light pulse crossing
  shots.push({ t0: tCraz - 0.1, t1: tIf - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(40, 0.1, 8000); scene.add(await E.starfield(5000, 0.3));
    const mw = galaxyPoints({ kind: 'spiral', N: 90000, R: 46, size: 0.5, seed: 11 }); mw.position.set(0, -150, 0); mw.rotation.set(0.9, 0, 0.2); scene.add(mw);
    const an = galaxyPoints({ kind: 'spiral', N: 110000, R: 58, size: 0.55, seed: 7 }); an.position.set(10, 160, -30); an.rotation.set(1.2, 0.3, -0.5); scene.add(an);
    const pulse = glowSprite(10, 'rgba(255,255,255,1)', 'rgba(255,230,160,0.6)'); scene.add(pulse);
    return { scene, camera: c, bloom: [0.75, 0.5, 0.55],
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-40, 30, k), 0, lerp(560, 520, k)); c.lookAt(0, 5, 0); mw.rotation.y = lt * 0.02; an.rotation.y = lt * 0.015;
        const f = clamp((t - tLeft) / (tIf - tLeft - 0.4)); pulse.position.lerpVectors(an.position, mw.position, f); pulse.material.opacity = t > tLeft ? 1 : 0; },
      overlay(ctx, lt, dur, t) {
        const pm = project(mw.position, c), pa = project(an.position, c);
        tag(ctx, 'Milky Way (us)', pm.x, pm.y + 110, 1, { size: 30 }); tag(ctx, 'Andromeda', pa.x, pa.y - 120, 1, { size: 30 });
        bigText(ctx, 'LEFT 2.5 MILLION', W / 2, 1100, { size: 96, color: GOLD, alpha: ramp(t, t25y, t25y + 0.2), pop: pop(t, t25y), glow: GLOW });
        tag(ctx, 'years ago', W / 2, 1210, ramp(t, t25y + 0.6, t25y + 0.9) * (1 - ramp(t, tSpecies - 0.3, tSpecies)), { size: 34 });
        tag(ctx, 'before our species even existed', W / 2, 1210, ramp(t, tSpecies - 0.1, tSpecies + 0.2), { size: 34 });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // G. Perfect sky + sharp eyes: the Triangulum Galaxy (real image), ~3 million light-years
  shots.push({ t0: tIf - 0.1, t1: tLimit - 0.6, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.tri, ctx, ease(lt / dur), { fx: 960, fy: 960, z0: 1.0, z1: 1.2 });
      tag(ctx, 'Perfectly dark sky + really sharp eyes', W / 2, 470, ramp(t, tIf, tIf + 0.3) * (1 - ramp(t, tTri - 0.3, tTri)), { size: 34 });
      tag(ctx, 'The Triangulum Galaxy', W / 2, 470, ramp(t, tTri, tTri + 0.3), { size: 44, sub: 'real image · NASA’s GALEX (ultraviolet)' });
      shade(ctx, 990, 1300, 0.6);
      bigText(ctx, '~3 MILLION', W / 2, 1100, { size: 120, color: GOLD, alpha: ramp(t, t3, t3 + 0.2), pop: pop(t, t3), glow: GLOW });
      tag(ctx, 'light-years away', W / 2, 1215, ramp(t, t3 + 0.5, t3 + 0.8), { size: 34 });
      credit(ctx, 'Real image · NASA/JPL-Caltech'); } }) });

  // H. Ending: the limit of the human eye — back in the backyard
  shots.push({ t0: tLimit - 0.6, t1: tEnd, build: async () => {
    const Y = await yard(); const c = K.cam(60, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(54, 64, k), Y.C.dir(...M31).multiplyScalar(10).add(V(0, lerp(-2.0, -3.0, k), 0))); },
      overlay(ctx, lt, dur, t) { bigText(ctx, 'THE LIMIT OF', W / 2, 1060, { size: 104, color: '#fff', alpha: ramp(t, tLimit - 0.4, tLimit - 0.2), pop: pop(t, tLimit - 0.4) });
        bigText(ctx, 'THE HUMAN EYE', W / 2, 1170, { size: 110, color: GOLD, alpha: ramp(t, tLimit, tLimit + 0.2), pop: pop(t, tLimit), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'How far can your eyes\n*actually see?*', xfade: 0.3 };
}
