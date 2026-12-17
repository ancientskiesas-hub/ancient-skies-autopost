import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as D from './dec9b_kit.js';
import { ll } from './common.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank } = K;
export const CAPS = 'reindeer';

// "There's a reindeer in the night sky" (Dec 16 batch). Le Monnier's Rangifer (1743), near the North Star between Cassiopeia, Cepheus and Camelopardalis;
// commemorates the 1736-37 Lapland expedition (Earth flattened at the poles); dropped from the IAU's official list (1922);
// Dec 25, 2025 IAU star names Rangifer (49 Cas) and Tarandus (2 UMi, in Cepheus). The reindeer figure is original art.
const BOXES = [0];
const STARS = { Polaris: [37.95, 89.26, 2.0, 0xfff4e0], Schedar: [10.13, 56.54, 2.2, 0xffd9a8], Caph: [2.29, 59.15, 2.3], GammaCas: [14.18, 60.72, 2.2, 0xdde8ff],
  Ruchbah: [21.45, 60.24, 2.7], Segin: [28.6, 63.67, 3.4], Rangifer: [45.67, 76.11, 4.8, 0xffe0b0], Tarandus: [17.18, 86.26, 4.3, 0xffd2a0],
  Alderamin: [319.65, 62.59, 2.5], Errai: [354.84, 77.63, 3.2], Kochab: [222.68, 74.16, 2.1, 0xffc890] };
const CAS = [['Caph', 'Schedar'], ['Schedar', 'GammaCas'], ['GammaCas', 'Ruchbah'], ['Ruchbah', 'Segin']];
// reindeer figure: nodes in local degrees (x east-ish, y north-ish) around (RA 30, Dec 76)
const RD = { tail: [-9, 1.6], rump: [-6.5, 0.8], back: [0, 1.4], wither: [4.8, 2.0], neck: [7.2, 4.6], head: [9.2, 7.0], nose: [11.8, 6.2],
  ant: [8.6, 10.2], antA: [6.6, 12.6], antB: [9.8, 13.2], antC: [11.0, 10.4], chest: [5.2, -2.8], hip: [-5.4, -2.4],
  fk1: [5.8, -6.0], ff1: [6.0, -9.6], fk2: [3.4, -6.2], ff2: [2.8, -9.8], hk1: [-6.6, -6.0], hf1: [-6.0, -9.8], hk2: [-3.8, -6.2], hf2: [-4.4, -9.8] };
const RL = [['tail', 'rump'], ['rump', 'back'], ['back', 'wither'], ['wither', 'neck'], ['neck', 'head'], ['head', 'nose'], ['head', 'ant'], ['ant', 'antA'], ['ant', 'antB'], ['ant', 'antC'],
  ['wither', 'chest'], ['chest', 'hip'], ['hip', 'rump'], ['chest', 'fk1'], ['fk1', 'ff1'], ['chest', 'fk2'], ['fk2', 'ff2'], ['hip', 'hk1'], ['hk1', 'hf1'], ['hip', 'hk2'], ['hk2', 'hf2']];
const RA0 = 30, DEC0 = 75.5, SC = 0.95;
const rdDir = (C, [x, y]) => { const dec = DEC0 + y * SC; return C.dir(RA0 - x * SC / Math.cos(dec * Math.PI / 180), dec); };

// glowing constellation figure, drawn progressively (prog 0..1)
function figure(ctx, pts, a, prog = 1, { color = 'rgba(255,214,120,', width = 4 } = {}) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const n = RL.length;
  for (const pass of [[18, 0.16], [8, 0.35], [width, 0.95]]) {
    ctx.lineWidth = pass[0]; ctx.strokeStyle = color + pass[1] + ')'; ctx.shadowColor = 'rgba(255,190,90,0.9)'; ctx.shadowBlur = pass[0] === width ? 10 : 0;
    RL.forEach(([p, q], i) => { const k = clamp(prog * n - i); if (k <= 0) return; const A = pts[p], B = pts[q];
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(lerp(A.x, B.x, k), lerp(A.y, B.y, k)); ctx.stroke(); });
  }
  ctx.shadowBlur = 0;
  for (const [name, p] of Object.entries(pts)) { const idx = RL.findIndex(([u, v]) => u === name || v === name); if (clamp(prog * n - idx) <= 0) continue;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,225,160,0.7)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, 7); ctx.fill(); }
  ctx.restore();
}

// an original "old star atlas" plate (parchment, engraved grid, sepia reindeer) drawn in canvas
function atlasPlate(ctx, k, a, t) {
  if (a <= 0.01) return;
  const w = 860, h = 1000, x0 = W / 2 - w / 2, y0 = 780 - h / 2;
  ctx.save(); ctx.globalAlpha = a; const s = lerp(1.0, 1.06, k); ctx.translate(W / 2, 780); ctx.scale(s, s); ctx.rotate(-0.025 + 0.02 * k); ctx.translate(-W / 2, -780);
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 50;
  const g = ctx.createRadialGradient(W / 2, 800, 100, W / 2, 820, 720); g.addColorStop(0, '#efe0bd'); g.addColorStop(0.7, '#dcc595'); g.addColorStop(1, '#b8975e');
  ctx.fillStyle = g; E.roundRect(ctx, x0, y0, w, h, 10); ctx.fill(); ctx.shadowBlur = 0;
  // paper fibres
  const r = E.rng(7); ctx.globalAlpha = a * 0.18; ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 1;
  for (let i = 0; i < 260; i++) { const x = x0 + r() * w, y = y0 + r() * h, l = 6 + r() * 26, an = r() * 6.3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); ctx.stroke(); }
  ctx.globalAlpha = a;
  // engraved border + declination circles around the pole
  ctx.strokeStyle = 'rgba(70,45,20,0.85)'; ctx.lineWidth = 3; ctx.strokeRect(x0 + 30, y0 + 30, w - 60, h - 60); ctx.lineWidth = 1.2; ctx.strokeRect(x0 + 42, y0 + 42, w - 84, h - 84);
  ctx.save(); ctx.beginPath(); ctx.rect(x0 + 42, y0 + 42, w - 84, h - 84); ctx.clip();
  const pc = { x: W / 2 + 60, y: y0 + 150 };
  ctx.strokeStyle = 'rgba(80,55,25,0.45)'; ctx.lineWidth = 1.3;
  for (let i = 1; i <= 9; i++) { ctx.beginPath(); ctx.arc(pc.x, pc.y, i * 110, 0, 7); ctx.stroke(); }
  for (let i = 0; i < 12; i++) { const an = i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(pc.x, pc.y); ctx.lineTo(pc.x + Math.cos(an) * 1400, pc.y + Math.sin(an) * 1400); ctx.stroke(); }
  // the reindeer, sepia ink
  const cx = W / 2 - 10, cy = y0 + 590, S2 = 30;
  const P = {}; for (const [n, [x, y]] of Object.entries(RD)) P[n] = { x: cx + x * S2, y: cy - y * S2 };
  // soft ink fill silhouette from the figure lines
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(60,35,12,0.18)'; ctx.lineWidth = 46; for (const [p, q] of RL.slice(0, 13)) { ctx.beginPath(); ctx.moveTo(P[p].x, P[p].y); ctx.lineTo(P[q].x, P[q].y); ctx.stroke(); }
  ctx.lineWidth = 22; for (const [p, q] of RL.slice(13)) { ctx.beginPath(); ctx.moveTo(P[p].x, P[p].y); ctx.lineTo(P[q].x, P[q].y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(55,30,10,0.9)'; ctx.lineWidth = 3.2; for (const [p, q] of RL) { ctx.beginPath(); ctx.moveTo(P[p].x, P[p].y); ctx.lineTo(P[q].x, P[q].y); ctx.stroke(); }
  for (const p of Object.values(P)) { ctx.fillStyle = '#3a210a'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 7); ctx.fill(); }
  // pole star mark
  ctx.fillStyle = '#3a210a'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 7 : 18, an = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(pc.x + Math.cos(an) * rr, pc.y + Math.sin(an) * rr); } ctx.closePath(); ctx.fill();
  ctx.font = 'italic 600 30px Georgia'; ctx.fillStyle = 'rgba(60,35,12,0.9)'; ctx.textAlign = 'left'; ctx.fillText('Polus', pc.x + 26, pc.y + 10);
  ctx.restore();
  ctx.font = '700 64px Georgia'; ctx.fillStyle = 'rgba(60,35,12,0.95)'; ctx.textAlign = 'center'; ctx.fillText('RANGIFER', W / 2, y0 + h - 110);
  ctx.font = 'italic 30px Georgia'; ctx.fillText('the Reindeer', W / 2, y0 + h - 68);
  ctx.restore();
}

export async function config(caps) {
  const T = K.finder(caps);
  const tReal = T('a real'), tVanish = T('and then'), tBack = T('back in'), tFrench = T('a french'), tDrew = T('drew'), tNorth = T('near the north'), tCalled = T('he called'),
    tRang = T('rangifer.'), tLatin = T("that's latin"), tWhy = T('why a'), tFew = T('a few years'), tExp = T('an expedition'), tLap = T('way up'), tArctic = T('in the arctic'),
    tShape = T('shape'), tNailed = T('and they'), tFlat = T('flattened'), tSo = T('so he put'), tRemember = T('to remember'), tWell = T('for well'), tMaps = T('it showed'),
    t1922 = T('but in'), tOfficial = T('official constellations.'), tCut = T('didn\'t'), tFav = T("but here's"), tLast = T('last christmas'), tDec = T('on december'), tGroup = T('group gave'),
    tNames = T('the sky new'), tRang2 = T('rangifer', tNames), tTar = T('and tarandus.'), tBoth = T('both mean'), tIsBack = T('so the reindeer'), tSmaller = T('just a little'),
    tThis = T('this christmas'), tW = T('the w'), tCas = T('cassiopeia'), tStar = T('and the north star.', tCas), tLived = T("that's where"), tFollow = T('follow'),
    tEnd = caps[caps.length - 1].t1 + 0.6;
  BOXES.push(...[tFrench, tLatin, tExp, tOfficial - 0.4, tGroup, tThis].map((x) => +x.toFixed(3)));
  const shots = [];

  const yard = async (opt = {}) => {
    const Y = await K.backyard({ ra0: RA0, dec0: 74, alt: 40, az: 0.05, roll: 0.0, glowDir: V(0.2, 0, -0.98), mw: 0.55, ...opt });
    const S = K.namedStars(Y.C, STARS, { size: 9 }); Y.sky2.add(S);
    const R = {}; for (const [n, p] of Object.entries(RD)) R[n] = rdDir(Y.C, p);
    return { ...Y, S, R };
  };
  const look = (c, Y, fov, ra, dec, drop = 0) => { const p = V(0, Y.hf(0, 0) + 1.6, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix();
    c.lookAt(p.clone().add(Y.C.dir(ra, dec).multiplyScalar(10)).add(V(0, -drop, 0))); Y.follow(c); };
  const proj = (Y, c) => { const o = {}; for (const [n, d] of Object.entries(Y.R)) o[n] = K.projectSky(d, c); return o; };
  const sp = (Y, c, n) => K.projectSky(Y.S.userData.pos[n], c);

  // A. Hook: the northern sky, a glowing reindeer draws itself in, then fades away ("vanished")
  shots.push({ t0: 0, t1: tBack - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(56, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(64, 58, k), RA0, 79, 0); },
      overlay(ctx, lt, dur, t) { const pts = proj(Y, c);
        figure(ctx, pts, (1 - ramp(t, tVanish + 0.4, tVanish + 1.3)), ramp(t, 0.2, 2.6));
        tag(ctx, 'North Star', sp(Y, c, 'Polaris').x, sp(Y, c, 'Polaris').y - 70, ramp(t, 2.6, 3.0) * (1 - ramp(t, tVanish + 0.4, tVanish + 1.0)), { size: 28 });
        bigText(ctx, 'VANISHED', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tVanish + 0.5, tVanish + 0.7), pop: pop(t, tVanish + 0.5), glow: GLOW });
        credit(ctx, 'Illustration · northern sky'); } };
  } });

  // B. 1743: Le Monnier draws the reindeer near the North Star; "Rangifer = Latin for reindeer"
  shots.push({ t0: tBack - 0.1, t1: tWhy - 0.2, build: async () => {
    const Y = await yard(); const c = K.cam(48, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(62, 58, k), lerp(RA0 + 8, RA0, k), lerp(73, 72, k), 0); },
      overlay(ctx, lt, dur, t) { const pts = proj(Y, c);
        bigText(ctx, '1743', W / 2, 1150, { size: 170, color: GOLD, alpha: ramp(t, tBack, tBack + 0.2) * (1 - ramp(t, tDrew - 0.3, tDrew - 0.1)), pop: pop(t, tBack), glow: GLOW });
        tag(ctx, 'Pierre Charles Le Monnier', W / 2, 470, ramp(t, tFrench, tFrench + 0.3) * (1 - ramp(t, tNorth - 0.4, tNorth - 0.1)), { size: 40, pop: pop(t, tFrench), sub: 'French astronomer' });
        figure(ctx, pts, 1, ramp(t, tDrew, tDrew + 2.4));
        const pp = sp(Y, c, 'Polaris'); K.ring(ctx, pp, 34, ramp(t, tNorth, tNorth + 0.3), '#fff');
        tag(ctx, 'North Star', pp.x, pp.y - 70, ramp(t, tNorth + 0.1, tNorth + 0.4), { size: 28 });
        bigText(ctx, 'RANGIFER', W / 2, 1150, { size: 150, color: GOLD, alpha: ramp(t, tRang - 0.1, tRang + 0.1), pop: pop(t, tRang - 0.1), glow: GLOW });
        tag(ctx, 'Latin for “reindeer”', W / 2, 1560, ramp(t, tLatin, tLatin + 0.3), { size: 40, pop: pop(t, tLatin) });
        credit(ctx, 'Illustration · figure drawn for this video'); } };
  } });

  // C. Why: the 1736-37 expedition to Lapland in the Arctic, to measure the shape of the Earth -> flattened at the poles
  shots.push({ t0: tWhy - 0.2, t1: tSo - 0.1, cut: true, build: async () => {
    const { scene, c } = await D.space({ fov: 34, stars: 0.5 });
    const earth = await E.earth({ radius: 1, hi: true }); scene.add(earth);
    const sunDir = V(-0.6, 0.35, 0.75).normalize(); earth.userData.uni.sunDir.value.copy(sunDir);
    const lap = ll(67.5, 24.0, 1.0);
    return { scene, camera: c, bloom: [0.45, 0.4, 0.7], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur);
        const flat = 1 - 0.16 * ease(clamp((t - tFlat + 0.2) / 1.0));
        earth.scale.set(1, flat, 1);
        // turn Lapland toward the camera, tilted to show the pole
        earth.rotation.set(lerp(0.15, 0.55, ease(clamp((t - tLap + 0.5) / 2))), lerp(-0.6, -2.0, ease(clamp((t - tFew) / 4))) + lt * 0.01, 0);
        const zoom = ramp(t, tArctic - 0.3, tShape - 0.2) * (1 - ramp(t, tShape, tNailed));
        const out = ramp(t, tShape - 0.3, tShape + 0.6); c.position.set(0, lerp(0.2, 0.9, zoom), lerp(lerp(4.3, 7.6, out), 2.8, zoom)); c.lookAt(0, lerp(lerp(0, -0.15, out), 0.55, zoom), 0); },
      overlay(ctx, lt, dur, t) {
        const w = earth.localToWorld(lap.clone()); const p = project(w, c); const vis = w.clone().sub(c.position).dot(w) < 0 ? 1 : 0;
        const la = ramp(t, tLap, tLap + 0.3) * (1 - ramp(t, tShape - 0.1, tShape + 0.2)) * vis;
        if (la > 0) { E.dot(ctx, p, { r: 11, alpha: la }); K.ring(ctx, p, 34, la, GOLD); tag(ctx, 'Lapland', p.x, p.y + 80, la, { size: 34 }); }
        tag(ctx, '1736–37 expedition', W / 2, 1580, ramp(t, tExp, tExp + 0.3) * (1 - ramp(t, tShape - 0.2, tShape)), { size: 40, pop: pop(t, tExp) });
        bigText(ctx, 'THE SHAPE OF EARTH', W / 2, 1150, { size: 100, color: '#fff', alpha: ramp(t, tShape - 0.1, tShape + 0.1) * (1 - ramp(t, tNailed - 0.2, tNailed)), pop: pop(t, tShape - 0.1) });
        // pole-to-pole vs equator guides once flattened
        const fa = ramp(t, tFlat - 0.1, tFlat + 0.4);
        if (fa > 0) { const top = project(earth.localToWorld(V(0, 1, 0)), c), bot = project(earth.localToWorld(V(0, -1, 0)), c);
          const lft = project(V(-1, 0, 0).applyQuaternion(c.quaternion).add(earth.position), c), rgt = project(V(1, 0, 0).applyQuaternion(c.quaternion).add(earth.position), c);
          E.line(ctx, top, bot, { color: '#9fd0ff', width: 4, alpha: fa, dash: [12, 10] }); E.line(ctx, lft, rgt, { color: GOLD, width: 4, alpha: fa, dash: [12, 10] }); }
        bigText(ctx, 'FLATTENED', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tFlat - 0.1, tFlat + 0.1), pop: pop(t, tFlat - 0.1), glow: GLOW });
        tag(ctx, 'at the poles', W / 2, 1270, ramp(t, tFlat + 0.4, tFlat + 0.7), { size: 34 });
        credit(ctx, ramp(t, tFlat - 0.3, tFlat) > 0.5 ? 'Illustration · flattening exaggerated (real: about 0.3%)' : 'Illustration'); } };
  } });

  // D. The reindeer goes up in the sky and into star maps for over a century (original "old atlas" plate)
  shots.push({ t0: tSo - 0.1, t1: t1922 - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(46, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(48, 44, k), RA0, 77, 0.6); },
      overlay(ctx, lt, dur, t) { const pts = proj(Y, c); figure(ctx, pts, 1 - ramp(t, tMaps - 1.0, tMaps - 0.3), 1);
        const pa = ramp(t, tWell - 0.6, tWell - 0.1); atlasPlate(ctx, ease(clamp((t - tWell + 0.6) / 5)), pa, t);
        tag(ctx, 'to remember the trip', W / 2, 470, ramp(t, tRemember, tRemember + 0.3) * (1 - pa), { size: 40, pop: pop(t, tRemember) });
        bigText(ctx, '100+ YEARS', W / 2, 1530, { size: 130, color: GOLD, alpha: ramp(t, tWell + 0.6, tWell + 0.8), pop: pop(t, tWell + 0.6), glow: GLOW });
        credit(ctx, pa > 0.5 ? 'Illustration · in the style of an old star atlas' : 'Illustration'); } };
  } });

  // E. 1922: the official constellations are set; the reindeer is left out
  shots.push({ t0: t1922 - 0.1, t1: tFav - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(52, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(58, 62, k), RA0, 73, 0); },
      overlay(ctx, lt, dur, t) { const pts = proj(Y, c); const P = Y.S.userData.pos;
        const gone = ramp(t, tCut - 0.1, tCut + 0.8);
        figure(ctx, pts, lerp(1, 0.0, gone), 1, { color: gone > 0.05 ? 'rgba(255,120,110,' : 'rgba(255,214,120,' });
        bigText(ctx, '1922', W / 2, 1150, { size: 170, color: GOLD, alpha: ramp(t, t1922 + 0.2, t1922 + 0.4) * (1 - ramp(t, tOfficial - 0.2, tOfficial)), pop: pop(t, t1922 + 0.2), glow: GLOW });
        tag(ctx, '88 official constellations', W / 2, 1580, ramp(t, tOfficial - 0.4, tOfficial - 0.1), { size: 40, pop: pop(t, tOfficial - 0.4), sub: 'set by the International Astronomical Union' });
        bigText(ctx, 'DIDN\'T MAKE THE CUT', W / 2, 1150, { size: 92, color: '#ff7a6e', alpha: ramp(t, tCut - 0.1, tCut + 0.1), pop: pop(t, tCut - 0.1) });
        credit(ctx, 'Illustration'); } };
  } });

  // F. Dec 25, 2025: two stars in that patch of sky get official names, Rangifer and Tarandus
  shots.push({ t0: tFav - 0.1, t1: tIsBack - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(44, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.2,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(50, 36, k), lerp(RA0, 31, k), lerp(78, 81, k), 0.2); },
      overlay(ctx, lt, dur, t) { const pts = proj(Y, c);
        figure(ctx, pts, 0.28 * ramp(t, tNames - 0.5, tNames), 1, { width: 3 });
        bigText(ctx, 'DEC 25, 2025', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tDec - 0.1, tDec + 0.1) * (1 - ramp(t, tGroup - 0.3, tGroup - 0.1)), pop: pop(t, tDec - 0.1), glow: GLOW });
        tag(ctx, 'IAU star-naming group', W / 2, 470, ramp(t, tGroup, tGroup + 0.3) * (1 - ramp(t, tRang2 - 0.3, tRang2)), { size: 40, pop: pop(t, tGroup) });
        const pr = sp(Y, c, 'Rangifer'), pt = sp(Y, c, 'Tarandus');
        K.ring(ctx, pr, 40 + 4 * Math.sin(t * 4), ramp(t, tRang2 - 0.2, tRang2 + 0.1), GOLD, [10, 8]);
        tag(ctx, 'Rangifer', pr.x, pr.y + 92, ramp(t, tRang2, tRang2 + 0.3), { size: 36, pop: pop(t, tRang2), sub: '49 Cassiopeiae' });
        K.ring(ctx, pt, 40 + 4 * Math.sin(t * 4 + 1), ramp(t, tTar - 0.1, tTar + 0.2), GOLD, [10, 8]);
        tag(ctx, 'Tarandus', pt.x, pt.y - 96, ramp(t, tTar + 0.1, tTar + 0.4), { size: 36, pop: pop(t, tTar + 0.1), sub: '2 Ursae Minoris' });
        bigText(ctx, 'BOTH = REINDEER', W / 2, 1150, { size: 110, color: '#fff', alpha: ramp(t, tBoth - 0.1, tBoth + 0.1), pop: pop(t, tBoth - 0.1) });
        credit(ctx, 'Illustration · real star positions'); } };
  } });

  // G. How to find it: look north, between Cassiopeia's W and the North Star
  shots.push({ t0: tIsBack - 0.1, t1: tFollow - 0.1, build: async () => {
    const Y = await yard({ dec0: 72 }); const c = K.cam(60, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(74, 70, k), RA0 - 6, 71, 0); },
      overlay(ctx, lt, dur, t) { const pts = proj(Y, c); const P = Y.S.userData.pos;
        figure(ctx, pts, ramp(t, tIsBack, tIsBack + 0.6) * lerp(1, 0.6, ramp(t, tSmaller, tSmaller + 0.5)), 1, { width: 3 });
        bigText(ctx, "IT'S BACK", W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tIsBack + 0.3, tIsBack + 0.5) * (1 - ramp(t, tThis - 0.3, tThis - 0.1)), pop: pop(t, tIsBack + 0.3), glow: GLOW });
        tag(ctx, 'Look north', W / 2, 1580, ramp(t, tThis, tThis + 0.3), { size: 42, pop: pop(t, tThis), sub: 'any clear night this Christmas' });
        K.constLines(ctx, c, P, CAS, ramp(t, tW - 0.2, tW + 0.3) * 0.95, { color: 'rgba(160,210,255,0.9)', width: 4 });
        const gc = sp(Y, c, 'GammaCas'); tag(ctx, 'Cassiopeia (the W)', gc.x, gc.y - 70, ramp(t, tCas - 0.1, tCas + 0.2), { size: 30 });
        const pp = sp(Y, c, 'Polaris'); K.ring(ctx, pp, 36, ramp(t, tStar, tStar + 0.3), '#fff'); tag(ctx, 'North Star', pp.x, pp.y - 72, ramp(t, tStar + 0.1, tStar + 0.4), { size: 30 });
        if (ramp(t, tLived - 0.2, tLived) > 0) { const pb = pts.back; K.ring(ctx, pb, 150, ramp(t, tLived - 0.2, tLived + 0.1), GOLD, [14, 10]); }
        credit(ctx, 'Illustration · northern sky, evening'); } };
  } });

  // H. Outro: the reindeer glows again over the trees
  shots.push({ t0: tFollow - 0.1, t1: tEnd, build: async () => {
    const Y = await yard(); const c = K.cam(52, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.85, 0.5, 0.4], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(52, 44, k), RA0, 76, 0.9); },
      overlay(ctx, lt, dur, t) { const pts = proj(Y, c); figure(ctx, pts, 1, 1);
        bigText(ctx, 'BRING ONE BACK?', W / 2, 1150, { size: 110, color: GOLD, alpha: ramp(t, tFollow + 0.8, tFollow + 1.0), pop: pop(t, tFollow + 0.8), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'There used to be a\n*reindeer* in the sky', xfade: 0.3 };
}
