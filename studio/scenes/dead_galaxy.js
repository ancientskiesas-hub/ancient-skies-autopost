import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as D from './dec9b_kit.js';
import { glowSprite } from './bh_kit.js';
import { blackHole } from './bh_pair.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank } = K;
export const CAPS = 'dead_galaxy';

// "The galaxy that quit making stars" (Dec 16 batch). RUBIES-UDS-QG-z7 (z = 7.3), ~700 million years after the Big Bang: the youngest known massive
// quiescent ("dead") galaxy; ~16 billion Suns of stars; ALMA (ESO release eso2615, Dec 10 2026) found [CII] gas stretching ~28,000 light-years;
// A. Pensabene: "like a fire that has gone out in a room full of firewood"; favoured cause: an earlier active black hole expelled/heated the gas.
const BOXES = [0];
const CREDIT = 'Real image · ALMA (ESO/NAOJ/NRAO)/F. Valentino et al.; NASA/ESA/CSA (Webb)';
const GX = 1840, GY = 1082; // galaxy position in the wide ESO image (3840x2160)

// old, red, smooth elliptical galaxy of points + a soft core
function deadGalaxy({ N = 70000, R = 6, seed = 3 } = {}) {
  const r = E.rng(seed); const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const rad = R * Math.pow(r(), 2.2) * 1.2; const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1);
    pos.set([rad * Math.sin(b) * Math.cos(a) * 1.25, rad * Math.cos(b) * 0.72, rad * Math.sin(b) * Math.sin(a)], i * 3);
    const w = 0.25 + r() * 0.55; const red = r() < 0.75; col.set(red ? [w * 1.05, w * 0.58, w * 0.38] : [w * 1.0, w * 0.82, w * 0.62], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, map: glowSprite(64).material.map, vertexColors: true, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  const grp = new THREE.Group(); grp.add(pts);
  const core = glowSprite(R * 0.9, 'rgba(255,210,160,0.65)', 'rgba(255,120,80,0.12)'); grp.add(core);
  const halo = glowSprite(R * 3.2, 'rgba(255,150,110,0.12)', 'rgba(200,90,60,0.03)'); grp.add(halo);
  grp.userData = { pts, core, halo }; return grp;
}
// big, cool, lumpy gas cloud (the unused "firewood"), ALMA-style blue: overlapping soft sprites
function gasCloud(R = 22, { seed = 5, n = 130 } = {}) {
  const r = E.rng(seed); const g = new THREE.Group(); const sprites = [];
  for (let i = 0; i < n; i++) { const s = glowSprite(R * (0.5 + r() * 0.6), 'rgba(110,200,255,0.5)', 'rgba(60,120,220,0.1)');
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.8) * R * 0.75; s.position.set(Math.cos(a) * d * 1.3, (r() - 0.5) * R * 0.5, Math.sin(a) * d * 0.7);
    s.material.opacity = 0.05 + r() * 0.07; g.add(s); sprites.push(s); }
  g.userData.sprites = sprites; g.material = { color: new THREE.Color(1, 1, 1), set opacity(v) { sprites.forEach((x) => x.material.opacity = v * 0.4); } };
  g.userData.tint = (r_, g_, b_) => sprites.forEach((x) => x.material.color.setRGB(r_, g_, b_));
  return g;
}
// timeline bar: Big Bang -> today (13.8 billion years) with a marker
function timeline(ctx, t, a, { mark = 0.7, y = 580, label2 = '700 million years' } = {}) {
  if (a <= 0.01) return; const x0 = 110, x1 = W - 110, xm = lerp(x0, x1, mark / 13.8);
  ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  const g = ctx.createLinearGradient(x0, 0, xm, 0); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, GOLD); ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(xm, y); ctx.stroke();
  ctx.restore();
  E.dot(ctx, { x: xm, y }, { r: 16, alpha: a });
  D.text(ctx, 'Big Bang', x0, y + 60, { size: 30, a, align: 'left' }); D.text(ctx, 'Today', x1, y + 60, { size: 30, a, align: 'right' });
  K.tag(ctx, label2, Math.max(xm, 300), y - 70, a, { size: 32 });
}

export async function config(caps) {
  const T = K.finder(caps);
  const tStopped = T('it just'), tLess = T('and it happened'), tSeeing = T("we're seeing"), t700 = T('700'), tDead = T('a dead'), tDone = T("that means"), tYoung = T("it's the youngest"),
    tSmall = T("and it's not"), t16 = T('16'), tObv = T('so the obvious'), tGas = T('out of gas'), tNot = T('not quite'), tAlma = T('the alma'), tChile = T('in chile'), tCloud = T('found a huge'),
    t28 = T('28,000'), tOne = T('one of the'), tFire = T("it's like"), tShut = T('so what shut'), tBest = T('the best'), tBH = T('giant black'), tPoint = T('at some point'), tWild = T('gone wild'),
    tBlast = T('blasted'), tHeat = T('out and heated'), tCouldnt = T('so it couldn\'t'), tThing = T("and here's"), tA = T('a galaxy', tThing), tShouldnt = T("shouldn't"), tEarly = T('this early.'),
    tFollow = T('follow'), tEnd = caps[caps.length - 1].t1 + 0.6;
  BOXES.push(...[tDone, tAlma, tOne + 0.4, tBH].map((x) => +x.toFixed(3)));
  const IM = { wide: await E.img('tex/real/deadgal_eso_wide.jpg'), close: await E.img('tex/real/deadgal_eso_close.jpg') };
  const shots = [];

  // A. Hook: the real ALMA + Webb image, pushing in on the galaxy
  shots.push({ t0: 0, t1: tSeeing - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur); const map = K.photo(IM.wide, ctx, k, { fx: GX, fy: GY, z0: 1.0, z1: 2.1, pan: 1 });
      const P = map(GX, GY); K.ring(ctx, P, 70 * P.s * 2.2 + 30, ramp(t, 0.6, 1.0), GOLD, [10, 8]);
      bigText(ctx, 'IT JUST STOPPED', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tStopped - 0.1, tStopped + 0.1) * (1 - ramp(t, tLess - 0.3, tLess - 0.1)), pop: pop(t, tStopped - 0.1), glow: GLOW });
      bigText(ctx, '< 1 BILLION YEARS', W / 2, 1150, { size: 110, color: '#fff', alpha: ramp(t, tLess + 0.6, tLess + 0.8), pop: pop(t, tLess + 0.6) });
      tag(ctx, 'after the Big Bang', W / 2, 1560, ramp(t, tLess + 1.6, tLess + 1.9), { size: 36 });
      credit(ctx, CREDIT); } }) });

  // B. When: 700 million years after the Big Bang (timeline) and already "dead"
  shots.push({ t0: tSeeing - 0.1, t1: tSmall - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 36, stars: 0.4 }); const G = deadGalaxy(); scene.add(G);
    return { scene, camera: c, bloom: [0.8, 0.5, 0.5], exposure: 0.9,
      update(lt, dur) { const k = ease(lt / dur); G.rotation.y = lt * 0.04; c.position.set(lerp(-3, 3, k), lerp(4, 2.5, k), lerp(19, 15, k)); c.lookAt(0, -1.6, 0); },
      overlay(ctx, lt, dur, t) {
        timeline(ctx, t, ramp(t, tSeeing, tSeeing + 0.4) * (1 - ramp(t, tDone - 0.4, tDone - 0.1)), { mark: lerp(13.8, 0.7, ease(clamp((t - tSeeing) / 1.0))) });
        bigText(ctx, '700 MILLION YEARS', W / 2, 1150, { size: 104, color: GOLD, alpha: ramp(t, t700 - 0.1, t700 + 0.1) * (1 - ramp(t, tDead - 0.3, tDead - 0.1)), pop: pop(t, t700 - 0.1), glow: GLOW });
        bigText(ctx, 'ALREADY DEAD', W / 2, 1150, { size: 130, color: '#ff8a7a', alpha: ramp(t, tDead - 0.1, tDead + 0.1) * (1 - ramp(t, tYoung - 0.3, tYoung - 0.1)), pop: pop(t, tDead - 0.1) });
        tag(ctx, 'no new stars being made', W / 2, 470, ramp(t, tDone, tDone + 0.3), { size: 40, pop: pop(t, tDone) });
        bigText(ctx, 'YOUNGEST EVER', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tYoung + 0.2, tYoung + 0.4), pop: pop(t, tYoung + 0.2), glow: GLOW });
        tag(ctx, 'big “dead” galaxy found', W / 2, 1560, ramp(t, tYoung + 0.8, tYoung + 1.1), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // C. Not small: ~16 billion Suns' worth of stars (fly through the old, red stars)
  shots.push({ t0: tSmall - 0.1, t1: tAlma - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 40, stars: 0.4 }); const G = deadGalaxy({ N: 90000 }); scene.add(G);
    return { scene, camera: c, bloom: [0.85, 0.5, 0.5], exposure: 0.9,
      update(lt, dur, t) { const k = ease(lt / dur); G.rotation.y = 0.4 + lt * 0.05; c.position.set(lerp(2, -1, k), lerp(1.5, 0.6, k), lerp(15, 9.5, k)); c.lookAt(0, -1.0, 0);
        const fade = ramp(t, tObv, tGas + 0.3); G.userData.core.material.opacity = lerp(1, 0.75, fade); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '16 BILLION SUNS', W / 2, 1150, { size: 112, color: GOLD, alpha: ramp(t, t16 - 0.1, t16 + 0.1) * (1 - ramp(t, tObv - 0.3, tObv - 0.1)), pop: pop(t, t16 - 0.1), glow: GLOW });
        tag(ctx, 'worth of stars', W / 2, 1560, ramp(t, t16 + 0.8, t16 + 1.1) * (1 - ramp(t, tObv - 0.3, tObv - 0.1)), { size: 34 });
        // fuel gauge
        const ga = ramp(t, tObv, tObv + 0.4); if (ga > 0) { const cx = W / 2, cy = 560, R = 150; ctx.save(); ctx.globalAlpha = ga; ctx.lineWidth = 22; ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
          const lvl = t < tNot ? lerp(0.9, 0.05, ease(clamp((t - tObv) / 1.6))) : lerp(0.05, 0.95, ease(clamp((t - tNot) / 0.8)));
          const nA = Math.PI * 1.1 + Math.PI * 0.8 * lvl; ctx.strokeStyle = t < tNot ? '#ff7a6e' : '#7fd0ff'; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.1, nA); ctx.stroke();
          ctx.lineWidth = 8; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(nA) * (R - 40), cy + Math.sin(nA) * (R - 40)); ctx.stroke();
          D.text(ctx, 'E', cx - R + 10, cy + 30, { size: 34, a: ga }); D.text(ctx, 'F', cx + R - 10, cy + 30, { size: 34, a: ga }); D.text(ctx, 'GAS', cx, cy + 40, { size: 30, a: ga, color: 'rgba(255,255,255,0.8)' }); ctx.restore(); }
        bigText(ctx, 'OUT OF GAS?', W / 2, 1150, { size: 130, color: '#fff', alpha: ramp(t, tGas - 0.1, tGas + 0.1) * (1 - ramp(t, tNot - 0.3, tNot - 0.1)), pop: pop(t, tGas - 0.1) });
        bigText(ctx, 'NOT QUITE', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tNot - 0.1, tNot + 0.1), pop: pop(t, tNot - 0.1), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // D. The real ALMA image: a huge cloud of gas (blue) around the galaxy (red), ~28,000 light-years across
  shots.push({ t0: tAlma - 0.1, t1: tOne - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      const s = lerp(1.0, 1.12, k) * 1.05; const im = IM.close; const w = W * s, h = w; ctx.drawImage(im, W / 2 - w / 2, 820 - h / 2, w, h);
      tag(ctx, 'ALMA telescope · Chile', W / 2, 330, ramp(t, tAlma, tAlma + 0.3), { size: 42, pop: pop(t, tAlma) });
      const ga = ramp(t, tCloud + 0.3, tCloud + 0.7);
      tag(ctx, 'gas', W / 2 - 300, 420, ga, { size: 34, color: '#9fe0ff' }); tag(ctx, 'the galaxy', W / 2 + 330, 860, ga, { size: 34 });
      const la = ramp(t, t28 - 0.3, t28 + 0.1); if (la > 0) { const y = 1255; E.line(ctx, { x: 120, y }, { x: W - 120, y }, { color: GOLD, width: 5, alpha: la, prog: ease((t - t28 + 0.3) / 0.7) }); }
      bigText(ctx, '28,000 LIGHT-YEARS', W / 2, 1150, { size: 100, color: GOLD, alpha: la, pop: pop(t, t28 - 0.1), glow: GLOW });
      credit(ctx, 'Real image · ALMA (ESO/NAOJ/NRAO)/F. Valentino et al.'); } }) });

  // E. The quote, over the real image: a fire gone out in a room full of firewood
  shots.push({ t0: tOne - 0.1, t1: tShut - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur);
      ctx.save(); ctx.filter = 'blur(10px) brightness(0.55)'; K.photo(IM.wide, ctx, 0.6 + 0.4 * k, { fx: GX, fy: GY, z0: 1.6, z1: 2.4, pan: 1 }); ctx.restore();
      const a = ramp(t, tOne + 0.3, tOne + 0.7); D.card(ctx, 90, 380, W - 180, 640, a);
      ctx.save(); ctx.globalAlpha = a; ctx.font = '900 140px Georgia'; ctx.fillStyle = GOLD; ctx.textAlign = 'left'; ctx.fillText('“', 140, 520); ctx.restore();
      const lines = ['It’s like a fire', 'that has gone out', 'in a room full', 'of firewood.']; lines.forEach((l, i) => D.text(ctx, l, W / 2, 560 + i * 86, { size: 62, a: a * ramp(t, tFire + i * 0.55, tFire + i * 0.55 + 0.3), weight: 800 }));
      D.text(ctx, '— Antonio Pensabene, astronomer', W / 2, 950, { size: 30, a: a * ramp(t, tFire + 1.4, tFire + 1.8), color: 'rgba(220,228,255,0.85)', weight: 600 });
      credit(ctx, CREDIT); } }) });

  // F. What shut it down: the central black hole went wild, blasted the gas out and heated it
  shots.push({ t0: tShut - 0.1, t1: tThing - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 38, stars: 0.4 }); const G = deadGalaxy({ N: 60000, R: 6 }); scene.add(G);
    const BH = blackHole({ size: 0.55, hue: [1.0, 0.6, 0.25], jets: true }); scene.add(BH);
    const gas = gasCloud(16); scene.add(gas);
    const wind = D.radialStream({ n: 5000, r0: 0.8, r1: 22, speed: 9, size: 0.3, color: 0xffb070, opacity: 0.75 }); scene.add(wind);
    return { scene, camera: c, bloom: [0.9, 0.55, 0.5], exposure: 0.9,
      update(lt, dur, t) { const k = ease(lt / dur); BH.userData.tick(lt); G.rotation.y = lt * 0.04;
        const on = ramp(t, tWild - 0.3, tWild + 0.6); wind.visible = on > 0.01; wind.material.opacity = 0.75 * on; wind.userData.update(lt);
        BH.userData.jA.material.uniforms.k.value = BH.userData.jB.material.uniforms.k.value = lerp(0.15, 1.2, on);
        const push = ramp(t, tBlast, tHeat + 1.0); gas.scale.setScalar(lerp(0.75, 1.35, push)); const hh = ramp(t, tHeat, tHeat + 1); gas.userData.tint(lerp(1, 2.2, hh), lerp(1, 0.75, hh), lerp(1, 0.35, hh));
        const z = ramp(t, tBH - 0.4, tBH + 0.8); c.position.set(lerp(4, 1.5, z), lerp(6, 3.0, z), lerp(40, 20, z) + lerp(0, 14, ramp(t, tWild, tHeat))); c.lookAt(0, 0, 0); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'giant black hole at its center', W / 2, 470, ramp(t, tBH, tBH + 0.3) * (1 - ramp(t, tWild - 0.3, tWild)), { size: 40, pop: pop(t, tBH) });
        bigText(ctx, 'BEST GUESS', W / 2, 1150, { size: 130, color: '#fff', alpha: ramp(t, tBest - 0.1, tBest + 0.1) * (1 - ramp(t, tWild - 0.3, tWild - 0.1)), pop: pop(t, tBest - 0.1) });
        bigText(ctx, 'GONE WILD', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tWild - 0.1, tWild + 0.1) * (1 - ramp(t, tBlast + 0.3, tBlast + 0.5)), pop: pop(t, tWild - 0.1), glow: GLOW });
        bigText(ctx, 'BLASTED OUT', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tBlast + 0.5, tBlast + 0.7) * (1 - ramp(t, tHeat + 0.6, tHeat + 0.8)), pop: pop(t, tBlast + 0.5), glow: GLOW });
        bigText(ctx, '& HEATED UP', W / 2, 1150, { size: 130, color: '#ff9a6a', alpha: ramp(t, tHeat + 0.8, tHeat + 1.0), pop: pop(t, tHeat + 0.8) });
        credit(ctx, 'Illustration'); } };
  } });

  // G. The real puzzle: too big, too early (timeline again)
  shots.push({ t0: tThing - 0.1, t1: tFollow - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 36, stars: 0.4 }); const G = deadGalaxy(); scene.add(G); const gas = gasCloud(18); scene.add(gas);
    return { scene, camera: c, bloom: [0.8, 0.5, 0.5], exposure: 0.9,
      update(lt, dur) { const k = ease(lt / dur); G.rotation.y = lt * 0.05; gas.rotation.y = -lt * 0.02; c.position.set(lerp(6, -3, k), lerp(4, 2, k), lerp(30, 24, k)); c.lookAt(0, -3, 0); },
      overlay(ctx, lt, dur, t) {
        timeline(ctx, t, ramp(t, tA, tA + 0.4), { mark: 0.7, label2: 'grown AND shut down by here' });
        bigText(ctx, 'TOO BIG', W / 2, 1150, { size: 150, color: GOLD, alpha: ramp(t, tShouldnt - 0.1, tShouldnt + 0.1) * (1 - ramp(t, tEarly - 0.6, tEarly - 0.4)), pop: pop(t, tShouldnt - 0.1), glow: GLOW });
        bigText(ctx, 'TOO EARLY', W / 2, 1150, { size: 150, color: '#fff', alpha: ramp(t, tEarly - 0.4, tEarly - 0.2), pop: pop(t, tEarly - 0.4) });
        credit(ctx, 'Illustration'); } };
  } });

  // H. Outro: back to the real image, case open
  shots.push({ t0: tFollow - 0.1, t1: tEnd, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur); const map = K.photo(IM.wide, ctx, 1 - k, { fx: GX, fy: GY, z0: 1.0, z1: 1.9, pan: 1 }); const P = map(GX, GY);
      K.ring(ctx, P, 60 + 50 * (1 - k), 1, GOLD, [10, 8]);
      bigText(ctx, 'CASE OPEN', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tFollow + 0.8, tFollow + 1.0), pop: pop(t, tFollow + 0.8), glow: GLOW });
      credit(ctx, CREDIT); } }) });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'This galaxy has fuel...\nbut it *quit making stars*', xfade: 0.3 };
}
