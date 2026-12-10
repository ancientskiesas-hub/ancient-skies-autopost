import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as D from './dec9b_kit.js';
import { starBall } from './dec9_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank } = K;
export const CAPS = 'christmas_tree';

// "There's a real Christmas tree in space" (Dec 9 batch 2, evergreen). NGC 2264, Chandra release Dec 19 2023 (rotated 160° clockwise from north-up).
const BOXES = [0];
const CREDIT = 'Real image · NASA/CXC/SAO; T.A. Rector & B.A. Wolpa (NOIRLab); NASA/IPAC';
const ROT = -160 * Math.PI / 180;   // north-up orientation relative to the published "tree" image
const MON = { S: [100.24, 9.90, 4.66], m13: [98.23, 7.33, 4.5], eps: [95.94, 4.59, 4.4], beta: [97.20, -7.03, 3.7], gamma: [93.71, -6.27, 4.0], delta: [107.97, -0.49, 4.15],
  alpha: [115.31, -9.55, 3.9], m18: [101.97, 2.41, 4.5], Betelgeuse: [88.79, 7.41, 0.5, 0xffb27a], Procyon: [114.83, 5.22, 0.34], Sirius: [101.29, -16.72, -1.46, 0xeaf2ff],
  Bellatrix: [81.28, 6.35, 1.64, 0xdde8ff], Alhena: [99.43, 16.40, 1.9], Mintaka: [83.0, -0.3, 2.23], Alnilam: [84.05, -1.2, 1.69], Alnitak: [85.19, -1.94, 1.77] };
const LINES = [['S', 'm13'], ['m13', 'eps'], ['eps', 'm18'], ['m18', 'delta'], ['delta', 'alpha'], ['m18', 'beta'], ['beta', 'gamma']];

export async function config(caps) {
  const T = K.finder(caps);
  const tAunt = T("aunt's"), tFake = T('fake.'), tOkay = T('okay'), tCluster = T('cluster'), tNgc = T('ngc'), t2500 = T('2,500'), tMono = T('monoceros.'), tUni = T('unicorn.'),
    tGreen = T('the green'), tGas = T('glowing'), tLights = T('lights?'), tStars = T('those'), tThing = T('the thing'), tNoUp = T('no up'), tMake = T('to make'), tSpun = T('spun'),
    t160 = T('160'), tBack = T('turn it back'), tJust = T("it's just"), tBetter = T('but it gets'), tOnly = T('only'), tSun = T('our sun'), tLittle = T('so these'), tLike = T('and like'),
    tTant = T('tantrums.'), tBlast = T('they blast'), tXray = T('x-ray'), tChandra = T('chandra'), tIn = T('in nasa\'s'), tBlinks = T('blinks'), tYeah = T('so yeah'), tBefore = T('before you'),
    tRight = T('right side'), tEnd = caps[caps.length - 1].t1 + 0.5;
  BOXES.push(...[tNgc, tMono, tChandra + 0.2, tIn + 0.1].map((x) => +x.toFixed(3)));
  const IM = { tree: await E.img('tex/real/xmas_tree_chandra.jpg'), xray: await E.img('tex/real/xmas_tree_xray.jpg') };
  const BLINK = await D.frames('tex/real/xmas_blink', 90);
  const shots = [];
  // tree photo in a circle (so it can rotate without showing corners); image px -> screen
  const C0 = { x: W / 2, y: 700 };
  const treeCircle = (ctx, ang, k, r = 460, a = 1) => { D.starBg(ctx, 11); D.rotPhoto(ctx, IM.tree, C0.x, C0.y, lerp(1.9, 2.05, k) * r, ang, a, { clip: r });
    ctx.save(); ctx.globalAlpha = a * 0.35; ctx.strokeStyle = 'rgba(190,210,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(C0.x, C0.y, r, 0, 7); ctx.stroke(); ctx.restore(); };

  // A. Hook: the real image, full frame; "kinda fake" — the picture tilts as if caught out
  shots.push({ t0: 0, t1: tOkay - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur); const tilt = ramp(t, tFake - 0.3, tFake + 0.3) * 0.08;
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(tilt); ctx.translate(-W / 2, -H / 2); K.photo(IM.tree, ctx, k, { fx: 1180, fy: 1000, z0: 1.05, z1: 1.2 }); ctx.restore();
      bigText(ctx, 'KINDA FAKE', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tFake - 0.25, tFake - 0.05), pop: pop(t, tFake - 0.25), glow: GLOW });
      credit(ctx, CREDIT); } }) });

  // B. Where it is: winter sky beside Orion, the faint unicorn Monoceros
  shots.push({ t0: tOkay - 0.1, t1: tGreen - 0.1, build: async () => {
    const Y = await K.backyard({ ra0: 99, dec0: 3, alt: 34, az: 0.1, roll: 0.3, glowDir: V(0.3, 0, -0.95), mw: 0.7 });
    const S = K.namedStars(Y.C, MON, { size: 10 }); Y.sky2.add(S);
    const neb = K.fuzzSprite(Y.C, 100.24, 9.7, { size: 2.6, color: 'rgba(170,255,190,1)', mid: 'rgba(90,200,120,0.35)', op: 0.6 }); Y.sky2.add(neb);
    const c = K.cam(44, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur, t) { const k = ease(lt / dur); const p = V(0, Y.hf(0, 0) + 1.6, 0); c.position.copy(p); c.fov = lerp(46, 34, k); c.updateProjectionMatrix(); c.lookAt(p.clone().add(Y.C.dir(lerp(98, 101, k), lerp(0, 5, k)).multiplyScalar(10))); Y.follow(c); },
      overlay(ctx, lt, dur, t) {
        const P = S.userData.pos; K.constLines(ctx, c, P, LINES, ramp(t, tMono - 0.4, tMono + 0.2) * 0.85);
        const pn = K.projectSky(Y.C.dir(100.24, 9.8), c); K.ring(ctx, pn, 46, ramp(t, tNgc - 0.2, tNgc + 0.1), GOLD, [10, 8]);
        tag(ctx, 'NGC 2264', pn.x, pn.y - 90, ramp(t, tNgc, tNgc + 0.3), { size: 34, pop: pop(t, tNgc) });
        tag(ctx, 'Orion', K.projectSky(P.Alnilam, c).x, K.projectSky(P.Alnilam, c).y + 70, ramp(t, tOkay + 0.5, tOkay + 0.8) * 0.9, { size: 28 });
        bigText(ctx, 'YOUNG STARS', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tCluster - 0.1, tCluster + 0.1) * (1 - ramp(t, t2500 - 0.3, t2500 - 0.1)), pop: pop(t, tCluster - 0.1), glow: GLOW });
        bigText(ctx, '2,500 LIGHT-YEARS', W / 2, 1150, { size: 100, color: GOLD, alpha: ramp(t, t2500 - 0.1, t2500 + 0.1) * (1 - ramp(t, tMono - 0.3, tMono - 0.1)), pop: pop(t, t2500 - 0.1), glow: GLOW });
        tag(ctx, 'Monoceros', W / 2, 470, ramp(t, tMono, tMono + 0.3), { size: 44, pop: pop(t, tMono), sub: 'a faint winter constellation' });
        bigText(ctx, 'THE UNICORN', W / 2, 1150, { size: 130, color: '#fff', alpha: ramp(t, tUni - 0.1, tUni + 0.1), pop: pop(t, tUni - 0.1) });
        credit(ctx, 'Illustration'); } };
  } });

  // C. Real image with labels: green gas = needles, stars = lights
  shots.push({ t0: tGreen - 0.1, t1: tThing - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur); const map = K.photo(IM.tree, ctx, k, { fx: 1150, fy: 1150, z0: 1.0, z1: 1.1 });
      const gp = map(900, 1500), sp = [map(1255, 1395), map(1140, 690), map(1350, 1170)];
      const ag = ramp(t, tGas - 0.2, tGas + 0.1); D.arrow(ctx, { x: 170, y: 1080 }, { x: gp.x - 20, y: gp.y - 40 }, { alpha: ag, prog: ease((t - tGas + 0.2) / 0.5) });
      tag(ctx, 'glowing gas', 230, 1130, ag, { size: 34 });
      const as = ramp(t, tStars - 0.2, tStars + 0.1); sp.forEach((p, i) => K.ring(ctx, p, 34, ramp(t, tStars - 0.2 + i * 0.12, tStars + i * 0.12), GOLD));
      bigText(ctx, 'PINE NEEDLES', W / 2, 1230, { size: 110, color: '#7CFF8A', alpha: ramp(t, tGreen + 0.3, tGreen + 0.5) * (1 - ramp(t, tLights - 0.3, tLights - 0.1)), pop: pop(t, tGreen + 0.3), glow: 'rgba(80,255,120,0.5)' });
      bigText(ctx, 'THE LIGHTS = STARS', W / 2, 1230, { size: 100, color: GOLD, alpha: ramp(t, tStars - 0.1, tStars + 0.1), pop: pop(t, tStars - 0.1), glow: GLOW });
      credit(ctx, CREDIT); } }) });

  // D. No up or down: the real image shown north-up, spun 160° into a tree, then turned back
  shots.push({ t0: tThing - 0.1, t1: tBetter - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) {
      const toTree = ease(clamp((t - tSpun) / 2.2)), back = ease(clamp((t - tBack) / 1.4));
      const ang = t < tMake ? lerp(0, ROT, ease(clamp((t - tThing - 0.4) / 1.4))) : lerp(ROT, 0, toTree) + lerp(0, ROT, back);
      treeCircle(ctx, ang, ease(lt / dur));
      // angle arc
      const aa = ramp(t, tSpun, tSpun + 0.3) * (1 - ramp(t, tBack - 0.2, tBack)); if (aa > 0.01) { ctx.save(); ctx.globalAlpha = aa; ctx.strokeStyle = GOLD; ctx.lineWidth = 8; ctx.shadowColor = GOLD; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(C0.x, C0.y, 505, -Math.PI / 2 + ROT, -Math.PI / 2 + ROT + (0 - ROT) * toTree); ctx.stroke(); ctx.restore(); }
      bigText(ctx, 'NO UP OR DOWN', W / 2, 1245, { size: 110, color: '#fff', alpha: ramp(t, tNoUp - 0.1, tNoUp + 0.1) * (1 - ramp(t, tSpun - 0.3, tSpun - 0.1)), pop: pop(t, tNoUp - 0.1) });
      bigText(ctx, 'SPUN 160°', W / 2, 1245, { size: 140, color: GOLD, alpha: ramp(t, t160 - 0.2, t160) * (1 - ramp(t, tBack - 0.3, tBack - 0.1)), pop: pop(t, t160 - 0.2), glow: GLOW });
      bigText(ctx, 'JUST A CLUSTER', W / 2, 1245, { size: 120, color: '#fff', alpha: ramp(t, tJust - 0.1, tJust + 0.1), pop: pop(t, tJust - 0.1) });
      tag(ctx, t < tSpun || t > tBack + 0.6 ? 'north up · how it sits in the sky' : 'how NASA released it', W / 2, 150 + 60, ramp(t, tThing + 0.5, tThing + 0.8) * (1 - ramp(t, tSpun - 0.1, tSpun) * (1 - ramp(t, tSpun + 1.6, tSpun + 1.9))), { size: 30 });
      credit(ctx, CREDIT); } }) });

  // E. Ages: a clutch of young stars vs our Sun
  shots.push({ t0: tBetter - 0.1, t1: tLike - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 36, stars: 0.5 }); const r = E.rng(4); const stars = [];
    for (let i = 0; i < 14; i++) { const hot = r() > 0.5; const s = starBall(0.25 + r() * 0.55, { hot: hot ? [0.85, 0.92, 1.0] : [1.0, 0.95, 0.85], cool: hot ? [0.4, 0.55, 1.0] : [0.95, 0.6, 0.25], gain: 1.8, glow: hot ? [180, 210, 255] : [255, 220, 170], atm: hot ? 0x9fc0ff : 0xffc070 });
      s.position.set((r() - 0.5) * 16, (r() - 0.5) * 12 + 2, -r() * 10); scene.add(s); stars.push(s); }
    const neb = D.glow(40, 'rgba(90,220,130,0.25)', 'rgba(40,140,90,0.08)'); neb.position.set(0, 2, -14); scene.add(neb);
    const sun = starBall(1.1, { gain: 1.8 }); scene.add(sun);
    return { scene, camera: c, bloom: [0.75, 0.5, 0.5], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-2, 2, k), 0, 24); c.lookAt(0, 1, 0); stars.forEach((s) => { s.userData.uni.t.value = lt; });
        sun.userData.uni.t.value = lt; sun.position.set(0, -4.2, 6); sun.visible = t > tSun - 0.3; sun.scale.setScalar(easeOut(clamp((t - tSun + 0.3) / 0.4))); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '1–5 MILLION YEARS', W / 2, 1100, { size: 100, color: GOLD, alpha: ramp(t, tOnly - 0.1, tOnly + 0.1), pop: pop(t, tOnly - 0.1), glow: GLOW });
        tag(ctx, 'old', W / 2, 1210, ramp(t, tOnly + 0.6, tOnly + 0.9) * (1 - ramp(t, tSun - 0.3, tSun)), { size: 34 });
        tag(ctx, 'Our Sun: 4.5 billion years', W / 2, 1210, ramp(t, tSun, tSun + 0.3), { size: 36 });
        const ps = project(sun.position, c); tag(ctx, 'Sun', ps.x, ps.y + 140, ramp(t, tSun + 0.2, tSun + 0.5), { size: 28 });
        credit(ctx, 'Illustration'); } };
  } });

  // F. Tantrums: a young star throwing X-ray flares; then Chandra's real X-ray view
  shots.push({ t0: tLike - 0.1, t1: tIn - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 34 }); const s = starBall(3.0, { hot: [1.0, 0.85, 0.7], cool: [0.9, 0.35, 0.1], gain: 1.05, cells: 4 }); scene.add(s);
    const fl = []; const r = E.rng(3); for (let i = 0; i < 6; i++) { const g = D.glow(5, 'rgba(255,255,255,1)', 'rgba(150,190,255,0.6)'); const a = r() * 6.28; g.userData = { a, t0: tTant - 0.6 + i * 0.55 }; scene.add(g); fl.push(g); }
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], exposure: 0.9,
      update(lt, dur, t) { c.position.set(0, 0, 21); c.lookAt(0, 0, 0); s.userData.uni.t.value = lt; s.rotation.y = lt * 0.1; s.position.set(0, 1.0, 0);
        fl.forEach((g) => { const f = clamp((t - g.userData.t0) / 0.9); const a = g.userData.a; g.position.set(Math.cos(a) * 3.1, 1.0 + Math.sin(a) * 3.1, 1.0); g.material.opacity = f > 0 && f < 1 ? Math.sin(f * Math.PI) : 0; g.scale.setScalar(2 + 7 * f); }); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'TANTRUMS', W / 2, 1150, { size: 150, color: '#fff', alpha: ramp(t, tTant - 0.2, tTant) * (1 - ramp(t, tXray - 0.3, tXray - 0.1)), pop: pop(t, tTant - 0.2) });
        bigText(ctx, 'X-RAY FLARES', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tXray - 0.1, tXray + 0.1) * (1 - ramp(t, tChandra - 0.2, tChandra)), pop: pop(t, tXray - 0.1), glow: GLOW });
        const ca = ramp(t, tChandra - 0.1, tChandra + 0.3); if (ca > 0.01) { ctx.save(); ctx.globalAlpha = ca; ctx.fillStyle = 'rgba(0,0,0,0.88)'; ctx.fillRect(0, 0, W, H); ctx.restore(); ctx.save(); ctx.filter = 'brightness(2.6) contrast(1.25) saturate(1.3)'; D.rotPhoto(ctx, IM.xray, W / 2, 760, 900, 0, ca, { clip: 440 }); ctx.restore();
          tag(ctx, "Chandra's X-ray view", W / 2, 230 + 60, ca, { size: 40, pop: pop(t, tChandra + 0.2), sub: 'real image · each dot is a young star' }); }
        credit(ctx, ca > 0.5 ? 'Real image · NASA/CXC/SAO' : 'Illustration'); } };
  } });

  // G. NASA's actual blinking animation
  shots.push({ t0: tIn - 0.1, t1: tYeah - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const f = BLINK[Math.floor(lt * 15) % BLINK.length]; D.cropPhoto(ctx, f, [f.width * 0.12, 0, f.width * 0.76, f.height], ease(lt / dur), { z0: 1.0, z1: 1.08, fy: 0.3 });
      tag(ctx, "NASA's animation", W / 2, 470, ramp(t, tIn + 0.1, tIn + 0.4), { size: 42, pop: pop(t, tIn + 0.1), sub: 'the stars blink to show where they are' });
      bigText(ctx, 'PLUGGED IN', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tBlinks + 0.6, tBlinks + 0.8), pop: pop(t, tBlinks + 0.6), glow: GLOW });
      credit(ctx, 'NASA/CXC/SAO · animation'); } }) });

  // H. Ending: back to the tree, right side up
  shots.push({ t0: tYeah - 0.1, t1: tEnd, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur); const ang = lerp(ROT, 0, ease(clamp((t - tRight + 0.6) / 1.2))); treeCircle(ctx, ang, k);
      bigText(ctx, 'BEFORE YOU DID', W / 2, 1245, { size: 116, color: GOLD, alpha: ramp(t, tBefore - 0.1, tBefore + 0.1) * (1 - ramp(t, tRight - 0.8, tRight - 0.6)), pop: pop(t, tBefore - 0.1), glow: GLOW });
      bigText(ctx, 'RIGHT SIDE UP', W / 2, 1245, { size: 130, color: '#fff', alpha: ramp(t, tRight - 0.1, tRight + 0.1), pop: pop(t, tRight - 0.1) });
      credit(ctx, CREDIT); } }) });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: "There's a real\n*Christmas tree* in space", xfade: 0.3 };
}
