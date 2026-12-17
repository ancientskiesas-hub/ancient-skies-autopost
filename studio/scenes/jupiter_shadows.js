import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as J from './jup_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, ring, photo } = K;
export const CAPS = 'jupiter_shadows';

// "Two shadows on Jupiter on Christmas Eve" (Dec 16). Io + Ganymede double shadow transit, early Dec 24 2026, about 12:45-2:45 AM CT
// (our own calculation from Meeus E5 theory, so on-screen times say "about"). Jupiter in Leo near Regulus, high in the sky across the US.
const BOXES = [0];
const STARS = { Regulus: [152.09, 11.97, 1.35, 0xdde8ff], Algieba: [154.99, 19.84, 2.0, 0xffd9a8], Denebola: [177.26, 14.57, 2.1], Zosma: [168.53, 20.52, 2.5], Chertan: [168.56, 15.43, 3.3],
  Adhafera: [154.17, 23.42, 3.4], RasElased: [148.19, 23.77, 3.0], eta: [151.83, 16.76, 3.5], Pollux: [116.33, 28.03, 1.1, 0xffd9a8], Castor: [113.65, 31.89, 1.6], Procyon: [114.83, 5.22, 0.34] };
const LEO = [['Regulus', 'eta'], ['eta', 'Algieba'], ['Algieba', 'Adhafera'], ['Adhafera', 'RasElased'], ['Algieba', 'Zosma'], ['Zosma', 'Denebola'], ['Denebola', 'Chertan'], ['Chertan', 'Regulus']];
const JUP = [149.0, 15.0];

export async function config(caps) {
  const T = K.finder(caps);
  const tYard = T('and you can'), tShadows = T('those dots'), tTwo = T('two of'), tIo = T('io'), tGany = T('ganymede'), tBetween = T('will both'), tSun = T('and the sun'),
    tDrops = T('so each'), tEcl = T("it's basically"), tSame = T('the same time'), tWild = T("but here's"), tBig = T('ganymede is'), tMerc = T('mercury'), tShadow2 = T('and its shadow'),
    tTiny = T('tiny'), tHuge = T("that's how"), tWhen = T('so when'), tMid = T('midnight'), tFrom = T('from about'), tBoth = T('both shadows'), tHigh = T('and jupiter will'),
    tUS = T('the us'), tFancy = T("you don't"), tScope = T('a small'), tHundred = T('hundred'), tAnyone = T('and if'), tOne = T('at 1'), tSanta = T('santa'), tFollow = T('follow'),
    tEnd = caps[caps.length - 1].t1 + 0.4;
  BOXES.push(...[tShadows, tBig, tFrom, tScope].map((x) => +x.toFixed(3)));
  const IM = { hst: await E.img('tex/real/jupiter_hubble_shadows_2015.jpg') };
  const shots = [];
  const L = V(0.62, 0.12, 0.78).normalize();

  // Jupiter close-up with two moons in front of the Sun, shadows on the clouds (illustration, moons enlarged)
  async function closeJup({ fov = 30, ioOff = V(-4.2, 2.6, 0), gaOff = V(3.6, -3.0, 0), ioR = 0.55, gaR = 0.8, showMoons = true } = {}) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(await E.starfield(4000, 0.4));
    const j = await J.jupiter(10, { L }); j.rotation.z = 0.05; scene.add(j);
    const io = await J.io(ioR); const ga = await J.moon(gaR, 'tex/ganymede.jpg');
    // place each moon on the Sun-side of Jupiter so its shadow falls at the given sky-plane offset
    const place = (m, off, dist) => { const e1 = V(0, 1, 0).cross(L).normalize(), e2 = L.clone().cross(e1).normalize();
      m.position.copy(L).multiplyScalar(dist).addScaledVector(e1, off.x).addScaledVector(e2, off.y); };
    place(io, ioOff, 15); place(ga, gaOff, 24);
    if (showMoons) { scene.add(io); scene.add(ga); }
    J.sunLight(scene, L, 3.2);
    return { scene, j, io, ga, place, upd(t) { j.userData.uni.rot.value = t * 0.004; j.userData.setMoons(io, ga); } };
  }
  const yard = async (alt = 40) => {
    const Y = await K.backyard({ ra0: 150, dec0: 15, alt, az: 0.15, roll: -0.2, glowDir: V(0.4, 0, -0.9), mw: 0.2 });
    const S = K.namedStars(Y.C, STARS, { size: 8 }); Y.sky2.add(S);
    const P = K.namedStars(Y.C, { Jupiter: [...JUP, -2.4, 0xfff2dc] }, { size: 5.5 }); Y.sky2.add(P);
    return { ...Y, S, P };
  };
  const look = (c, Y, fov, target) => { const p = V(0, Y.hf(0, 0) + 1.6, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.clone().add(target)); Y.follow(c); };

  // A1. Hook: Jupiter with two black dots on it
  shots.push({ t0: 0, t1: tYard - 0.1, build: async () => {
    const S = await closeJup(); const c = K.cam(26, 0.1, 9000);
    return { scene: S.scene, camera: c, bloom: [0.35, 0.4, 0.9], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-2, 0, k), lerp(-3, -1, k), lerp(102, 86, k)); c.lookAt(lerp(-1, 0, k), lerp(-3.2, -2.2, k), 0); S.upd(t); },
      overlay(ctx, lt, dur, t) { credit(ctx, 'Illustration · moons enlarged'); } };
  } });

  // A2. ...and you can see them from your backyard
  shots.push({ t0: tYard - 0.1, t1: tShadows - 0.1, build: async () => {
    const Y = await yard(24); const c = K.cam(52, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(60, 52, k), Y.C.dir(151, 13).multiplyScalar(10).add(V(0, lerp(-0.6, -0.3, k), 0))); },
      overlay(ctx, lt, dur, t) { const p = K.projectSky(Y.P.userData.pos.Jupiter, c); ring(ctx, p, 40 + 5 * Math.sin(t * 4), ramp(t, tYard + 0.3, tYard + 0.6), GOLD, [10, 8]);
        tag(ctx, 'Jupiter', p.x, p.y + 86, ramp(t, tYard + 0.5, tYard + 0.8), { size: 32 }); credit(ctx, 'Illustration'); } };
  } });

  // B. Those dots are shadows: real Hubble photo (Jan 2015, three moons and their shadows)
  shots.push({ t0: tShadows - 0.1, t1: tTwo - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); const k = ease(lt / dur);
      const m = photo(IM.hst, ctx, k, { fx: 520, fy: 520, z0: 1.0, z1: 1.1, pan: 0.4 });
      const a = ramp(t, tShadows + 0.5, tShadows + 0.8);
      for (const [x, y] of [[710, 237], [315, 775]]) { const p = m(x, y); ring(ctx, p, 46 + 4 * Math.sin(t * 5), a, GOLD); }
      const p1 = m(710, 237); tag(ctx, 'moon shadow', p1.x, p1.y + 92, a, { size: 30 }); const p2 = m(315, 775); tag(ctx, 'moon shadow', p2.x + 30, p2.y + 92, a, { size: 30 });
      tag(ctx, 'Real Hubble photo', W / 2, 470, ramp(t, tShadows, tShadows + 0.3), { size: 40, sub: 'January 2015' });
      credit(ctx, 'Real photo · Image: NASA, ESA (Hubble)'); } }) });

  // C. Geometry: Io and Ganymede pass between the Sun and Jupiter; each drops a shadow on the clouds
  shots.push({ t0: tTwo - 0.1, t1: tEcl - 0.1, build: async () => {
    const S = await closeJup({ ioR: 0.7, gaR: 1.0 }); const c = K.cam(34, 0.1, 9000);
    const sunS = E.sunSprite(60); sunS.position.copy(L).multiplyScalar(900); S.scene.add(sunS);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.5, 0.8], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur);
        // swing from a side view (moons clearly between Sun and Jupiter) round toward the Sun-side view
        const ang = lerp(1.15, 0.6, k); c.position.set(Math.sin(ang) * 86 - 6, 10, Math.cos(ang) * 86 + 4); c.lookAt(lerp(7, 4, k), 0, lerp(8, 6, k));
        const drift = (t - tTwo) * 0.08; S.place(S.io, V(-4.2 + drift, 2.6, 0), 15); S.place(S.ga, V(3.6 - drift * 0.5, -3.0, 0), 24); S.upd(t); S.io.rotation.y = t * 0.2; S.ga.rotation.y = t * 0.1; },
      overlay(ctx, lt, dur, t) {
        const pi = project(S.io.position, c), pg = project(S.ga.position, c), ps = project(L.clone().multiplyScalar(900), c);
        const shadowPt = (m) => { const P = m.position.clone(); const a = P.dot(L); const perp = P.clone().addScaledVector(L, -a); const h = Math.sqrt(Math.max(0, 100 - perp.lengthSq())); return perp.addScaledVector(L, h); };
        const ra = ramp(t, tDrops, tDrops + 0.6);
        for (const m of [S.io, S.ga]) { const a = project(m.position, c), b = project(shadowPt(m), c); E.line(ctx, a, b, { color: 'rgba(255,216,77,0.9)', width: 4, alpha: ra, dash: [10, 10], prog: ease((t - tDrops) / 0.8) }); }
        tag(ctx, 'Io', pi.x, pi.y - 70, ramp(t, tIo - 0.1, tIo + 0.2), { size: 32 });
        tag(ctx, 'Ganymede', pg.x, pg.y - 80, ramp(t, tGany - 0.1, tGany + 0.2), { size: 32 });
        if (ps.x > 40 && ps.x < W - 40 && ps.y > 40 && ps.y < H - 40) tag(ctx, 'Sun', ps.x, ps.y + 90, ramp(t, tSun - 0.1, tSun + 0.2), { size: 30 });
        else tag(ctx, '← sunlight', 200, 1420, ramp(t, tSun - 0.1, tSun + 0.2), { size: 30 });
        credit(ctx, 'Illustration · moons enlarged, not to scale'); } };
  } });

  // D. Two solar eclipses at once: skim the cloud tops past both shadows
  shots.push({ t0: tEcl - 0.1, t1: tWild - 0.1, build: async () => {
    const S = await closeJup({ ioOff: V(-2.6, 2.0, 0), gaOff: V(2.0, -2.6, 0) }); const c = K.cam(30, 0.05, 9000); S.io.visible = false; S.ga.visible = false;
    return { scene: S.scene, camera: c, bloom: [0.35, 0.4, 0.9], exposure: 1.08,
      update(lt, dur, t) { const k = ease(lt / dur); const e1 = V(0, 1, 0).cross(L).normalize(), e2 = L.clone().cross(e1).normalize(); const p = L.clone().multiplyScalar(lerp(46, 40, k)).addScaledVector(e1, lerp(-3, 1, k)).addScaledVector(e2, lerp(1.5, -0.5, k)); c.position.copy(p); c.lookAt(L.clone().multiplyScalar(6).addScaledVector(e1, lerp(-0.5, 0.5, k)).addScaledVector(e2, -0.6)); S.upd(t); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '2 SOLAR ECLIPSES', W / 2, 1120, { size: 112, color: GOLD, alpha: ramp(t, tEcl + 0.4, tEcl + 0.6), pop: pop(t, tEcl + 0.4), glow: GLOW });
        tag(ctx, 'at the same time', W / 2, 1240, ramp(t, tSame - 0.1, tSame + 0.2), { size: 36 });
        credit(ctx, 'Illustration · moons enlarged'); } };
  } });

  // E. Ganymede vs Mercury, side by side, lit the same way
  shots.push({ t0: tWild - 0.1, t1: tShadow2 - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(await E.starfield(4000, 0.45));
    const ga = await J.moon(5.268, 'tex/ganymede.jpg'); ga.position.set(-2.6, 2.4, 0); scene.add(ga);
    let merc; try { merc = await J.moon(4.879, 'tex/mercury.jpg', { bump: 0.02 }); } catch (e) { merc = await J.moon(4.879, 'tex/moon.jpg', { tint: 0xc9bfb3 }); }
    merc.position.set(2.9, -8.4, 0); scene.add(merc);
    J.sunLight(scene, V(-0.7, 0.35, 0.62).normalize(), 3.4);
    const c = K.cam(40, 0.1, 9000);
    return { scene, camera: c, bloom: [0.3, 0.4, 0.9], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, -1.2, lerp(56, 52, k)); c.lookAt(0, -1.2, 0); ga.rotation.y = t * 0.15; merc.rotation.y = t * 0.12; },
      overlay(ctx, lt, dur, t) {
        const pg = project(ga.position, c), pm = project(merc.position, c);
        tag(ctx, 'Ganymede', pg.x, pg.y - 255, ramp(t, tBig, tBig + 0.3), { size: 38, sub: '5,268 km wide', pop: pop(t, tBig) });
        tag(ctx, 'Mercury', pm.x, pm.y - 250, ramp(t, tMerc - 0.2, tMerc + 0.1), { size: 38, sub: '4,879 km wide', pop: pop(t, tMerc - 0.2) });
        bigText(ctx, 'BIGGEST MOON', W / 2, 330, { size: 108, color: GOLD, alpha: ramp(t, tBig + 0.6, tBig + 0.8) * (1 - ramp(t, tMerc - 0.5, tMerc - 0.3)), pop: pop(t, tBig + 0.6), glow: GLOW });
        bigText(ctx, 'BIGGER THAN MERCURY', W / 2, 330, { size: 88, color: '#fff', alpha: ramp(t, tMerc - 0.1, tMerc + 0.1), pop: pop(t, tMerc - 0.1) });
        credit(ctx, 'Illustration · sizes to scale'); } };
  } });

  // F. ...and its shadow is still a tiny black dot: true-scale moons, pull back to the whole planet
  shots.push({ t0: tShadow2 - 0.1, t1: tWhen - 0.1, build: async () => {
    const S = await closeJup({ ioR: 0.26, gaR: 0.377, ioOff: V(-4.8, 3.0, 0), gaOff: V(2.2, -2.4, 0) }); const c = K.cam(30, 0.1, 9000);
    return { scene: S.scene, camera: c, bloom: [0.35, 0.4, 0.9], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); const d = lerp(18, 74, ease(clamp((t - tShadow2) / 3.2))); const tgt = V(lerp(2.0, 0, k), lerp(-2.2, 0, k), 0);
        c.position.copy(L).multiplyScalar(d * 0.35).add(V(lerp(1.5, 0, k), lerp(-1.5, 0, k), d)); c.lookAt(tgt); S.upd(t); },
      overlay(ctx, lt, dur, t) {
        const P = S.ga.position.clone(); const a = P.dot(L); const perp = P.clone().addScaledVector(L, -a); const sp = perp.addScaledVector(L, Math.sqrt(Math.max(0, 100 - perp.lengthSq())));
        const p = project(sp, c); ring(ctx, p, 30, ramp(t, tTiny - 0.1, tTiny + 0.2) * (1 - 0.6 * ramp(t, tHuge - 0.3, tHuge - 0.1)), GOLD);
        tag(ctx, "Ganymede's shadow", p.x, p.y + 78, ramp(t, tTiny, tTiny + 0.3) * (1 - ramp(t, tHuge - 0.3, tHuge - 0.1)), { size: 30 });
        bigText(ctx, "THAT'S HOW HUGE", W / 2, 1140, { size: 116, color: GOLD, alpha: ramp(t, tHuge - 0.05, tHuge + 0.15), pop: pop(t, tHuge - 0.05), glow: GLOW });
        tag(ctx, 'Jupiter is', W / 2, 1255, ramp(t, tHuge + 0.4, tHuge + 0.7), { size: 36 });
        credit(ctx, 'Illustration · moons to scale'); } };
  } });

  // G. When: right after midnight, early Christmas Eve morning
  shots.push({ t0: tWhen - 0.1, t1: tHigh - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(56, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(62, 56, k), Y.C.dir(150, 13).multiplyScalar(10).add(V(0, lerp(-3.6, -3.2, k), 0))); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'DEC 24', W / 2, 1000, { size: 150, color: GOLD, alpha: ramp(t, tMid - 0.2, tMid), pop: pop(t, tMid - 0.2), glow: GLOW });
        tag(ctx, 'just after midnight', W / 2, 1130, ramp(t, tMid + 0.2, tMid + 0.5) * (1 - ramp(t, tFrom - 0.3, tFrom - 0.1)), { size: 36 });
        tag(ctx, 'about 12:45 – 2:45 AM', W / 2, 1130, ramp(t, tFrom, tFrom + 0.3), { size: 44, sub: 'Central time · both shadows on Jupiter', pop: pop(t, tFrom) });
        const p = K.projectSky(Y.P.userData.pos.Jupiter, c); ring(ctx, p, 36, ramp(t, tBoth - 0.2, tBoth + 0.2), GOLD);
        credit(ctx, 'Illustration · times are our own calculation'); } };
  } });

  // H. Jupiter high in the sky, in Leo near Regulus
  shots.push({ t0: tHigh - 0.1, t1: tFancy - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(48, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(60, 44, k), Y.C.dir(lerp(150, 152, k), 15).multiplyScalar(10).add(V(0, lerp(-3.5, -0.6, k), 0))); },
      overlay(ctx, lt, dur, t) {
        const pos = Y.S.userData.pos; K.constLines(ctx, c, pos, LEO, ramp(t, tHigh + 0.6, tHigh + 1.0) * 0.8);
        const pj = K.projectSky(Y.P.userData.pos.Jupiter, c), pr = K.projectSky(pos.Regulus, c);
        ring(ctx, pj, 44, ramp(t, tHigh, tHigh + 0.3), GOLD); tag(ctx, 'Jupiter', pj.x, pj.y - 92, ramp(t, tHigh + 0.1, tHigh + 0.4), { size: 32 });
        tag(ctx, 'Regulus', pr.x + 10, pr.y + 70, ramp(t, tHigh + 0.8, tHigh + 1.1), { size: 26 });
        tag(ctx, 'High in the sky', W / 2, 1180, ramp(t, tHigh + 0.4, tHigh + 0.7), { size: 40, sub: 'in Leo · across most of the US' });
        credit(ctx, 'Illustration · sky around 1:30 AM, Dec 24'); } };
  } });

  // I. Small telescope, about 100x (simulated eyepiece view: Jupiter, two shadows, moons strung out beside it)
  shots.push({ t0: tFancy - 0.1, t1: tAnyone - 0.1, build: async () => {
    const S = await closeJup({ ioR: 0.26, gaR: 0.377, ioOff: V(-3.6, 2.4, 0), gaOff: V(2.4, -2.0, 0) }); const c = K.cam(9, 0.1, 9000);
    return { scene: S.scene, camera: c, bloom: [0.4, 0.4, 0.85], exposure: 1.1,
      update(lt, dur, t) { const k = ease(lt / dur); const d = lerp(540, 480, k); c.position.copy(L).multiplyScalar(d * 0.02).add(V(0, 0, d)); c.lookAt(0, 0, 0); S.upd(t); },
      overlay(ctx, lt, dur, t) {
        // two other Galilean moons strung out in a line (as in a real eyepiece)
        const pj = project(V(0, 0, 0), c); const s = 10 / Math.tan((c.fov / 2) * Math.PI / 180) / c.position.length() * (H / 2);
        for (const [dx, r] of [[-3.3, 4], [4.6, 4.5]]) { ctx.save(); ctx.fillStyle = '#e9e2d0'; ctx.shadowColor = '#fff'; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(pj.x + dx * s, pj.y + dx * s * 0.05, r, 0, 7); ctx.fill(); ctx.restore(); }
        J.eyepiece(ctx, W / 2, 840, 470, ramp(t, tFancy - 0.1, tFancy + 0.3));
        tag(ctx, 'Small telescope', W / 2, 330, ramp(t, tScope, tScope + 0.3), { size: 40, sub: 'about 100x · simulated view', pop: pop(t, tScope) });
        credit(ctx, 'Simulated view'); } };
  } });

  // J. Looking for Santa
  shots.push({ t0: tAnyone - 0.1, t1: tFollow - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(58, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(60, 40, k), Y.C.dir(150, 14).multiplyScalar(10).add(V(0, lerp(-3.6, -2.0, k), 0))); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, '1 AM · Christmas Eve', W / 2, 1150, ramp(t, tOne - 0.1, tOne + 0.2) * (1 - ramp(t, tSanta - 0.3, tSanta - 0.1)), { size: 40 });
        const pj = K.projectSky(Y.P.userData.pos.Jupiter, c); ring(ctx, pj, 40 + 4 * Math.sin(t * 4), ramp(t, tAnyone + 0.2, tAnyone + 0.5), GOLD, [10, 8]); tag(ctx, 'Jupiter', pj.x, pj.y + 84, ramp(t, tAnyone + 0.4, tAnyone + 0.7), { size: 30 });
        bigText(ctx, 'LOOKING FOR SANTA', W / 2, 1130, { size: 104, color: GOLD, alpha: ramp(t, tSanta - 0.05, tSanta + 0.15), pop: pop(t, tSanta - 0.05), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // K. Ending: Jupiter turning with both shadows
  shots.push({ t0: tFollow - 0.1, t1: tEnd, build: async () => {
    const S = await closeJup(); const c = K.cam(26, 0.1, 9000);
    return { scene: S.scene, camera: c, bloom: [0.35, 0.4, 0.9], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(2, -1, k), lerp(-1, -2, k), lerp(84, 66, k)); c.lookAt(lerp(0.5, -0.5, k), lerp(-1.5, -2.2, k), 0); S.upd(t); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Dec 24 · about 12:45–2:45 AM CT', W / 2, 1150, ramp(t, tFollow + 0.3, tFollow + 0.6), { size: 36 }); credit(ctx, 'Illustration · moons enlarged'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'Two shadows on Jupiter\n*this Christmas Eve*', xfade: 0.3 };
}
