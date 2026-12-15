import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import { galaxyPoints, galaxyGlow, glowSprite, spaceEnv } from './bh_kit.js';
import { karooNight, karooHF } from './seti_kit.js';
import { arrow } from './dec9b_kit.js';
import { ll } from './common.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project, smooth } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, ring } = K;
export const CAPS = 'seti_2_trillion';

// "We just searched 2 trillion stars for aliens" — MeerKAT (South Africa) technosignature survey of 18 galaxy clusters,
// July–Dec 2023, ~2×10^12 stars, the largest SETI survey of galaxy clusters ever, commensal (piggyback) observing,
// millions of candidate signals, all human radio interference; only transmitters far stronger than anything humans
// have built would have been detectable (Uno et al., AJ, arXiv:2612.01554).
const BLUE = '#8fd3ff';
const AZ = 0.35, EL = 0.95;

// ---------- galaxy cluster: giant ellipticals + spirals + intracluster glow ----------
function fuzzTex(inner, mid, outer = 'rgba(0,0,0,0)', S = 128) {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, inner); g.addColorStop(0.12, inner); g.addColorStop(0.35, mid); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function galaxyCluster({ n = 420, R = 260, seed = 5 } = {}) {
  const g = new THREE.Group(); const r = E.rng(seed);
  const ell = fuzzTex('rgba(255,236,200,1)', 'rgba(255,190,120,0.28)');
  const ell2 = fuzzTex('rgba(255,245,225,1)', 'rgba(240,200,150,0.18)');
  const gs = () => (r() + r() + r() - 1.5) / 1.5;
  // brightest cluster galaxy at the centre
  const bcg = new THREE.Sprite(new THREE.SpriteMaterial({ map: ell, color: 0xffe3b8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.95 }));
  bcg.scale.set(60, 44, 1); bcg.material.opacity = 0.8; g.add(bcg);
  const icl = new THREE.Sprite(new THREE.SpriteMaterial({ map: fuzzTex('rgba(255,210,160,0.35)', 'rgba(200,150,110,0.08)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
  icl.scale.set(R * 2.6, R * 2.0, 1); icl.material.opacity = 0.35; g.add(icl);
  for (let i = 0; i < n; i++) {
    const p = V(gs() * R, gs() * R * 0.75, gs() * R); const core = Math.exp(-p.length() / (R * 0.6));
    const isSpiral = r() < 0.18 + 0.4 * (1 - core);
    if (isSpiral && r() < 0.16) {
      const s = galaxyPoints({ kind: 'spiral', N: 5000, R: 7 + r() * 6, size: 0.9, seed: 100 + i }); s.position.copy(p); s.rotation.set(r() * 3, r() * 3, r() * 3); s.material.opacity = 0.9; g.add(s);
    } else {
      const big = Math.pow(r(), 3) * (1 + 2.5 * core);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: r() < 0.5 ? ell : ell2, color: isSpiral ? 0xbcd2ff : 0xffe0b8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.3 + 0.35 * r(), rotation: r() * 3 }));
      const s = 3.5 + big * 22; sp.scale.set(s * (1 + r() * 0.6), s, 1); sp.position.copy(p); g.add(sp);
    }
  }
  // far background field galaxies
  const N = 6000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const a = r() * 6.28, b = Math.acos(2 * r() - 1), d = 2500 + r() * 1500; pos.set([d * Math.sin(b) * Math.cos(a), d * Math.cos(b), d * Math.sin(b) * Math.sin(a)], i * 3); const w = 0.3 + r() * 0.7; const warm = r() < 0.5; col.set(warm ? [w, w * 0.8, w * 0.6] : [w * 0.7, w * 0.8, w], i * 3); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.add(new THREE.Points(bg, new THREE.PointsMaterial({ size: 9, map: glowSprite(64).material.map, vertexColors: true, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })));
  return g;
}

// ---------- waterfall plot (frequency vs time) drawn into a canvas each frame ----------
function waterfall() {
  const S = { w: 840, h: 720 }; const c = document.createElement('canvas'); c.width = S.w; c.height = S.h; const x = c.getContext('2d');
  const r = E.rng(31); const sig = Array.from({ length: 140 }, () => ({ f: r(), drift: (r() - 0.5) * 0.6, t0: r() * 5.5, b: 0.5 + r() * 0.5, w: 1 + r() * 2.5 }));
  const noise = document.createElement('canvas'); noise.width = 210; noise.height = 180; const nx = noise.getContext('2d'); const id = nx.createImageData(210, 180);
  for (let i = 0; i < 210 * 180; i++) { const v = Math.pow(r(), 2.2) * 120; id.data[i * 4] = v * 0.35; id.data[i * 4 + 1] = v * 0.55; id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  nx.putImageData(id, 0, 0);
  return { canvas: c, draw(lt, red) {
    x.imageSmoothingEnabled = false; const off = (lt * 60) % S.h;
    x.drawImage(noise, 0, 0, 210, 180, 0, off - S.h, S.w, S.h); x.drawImage(noise, 0, 0, 210, 180, 0, off, S.w, S.h);
    x.imageSmoothingEnabled = true;
    const shown = Math.min(sig.length, Math.floor(Math.pow(clamp(lt / 5.5), 1.4) * sig.length));
    for (let i = 0; i < shown; i++) { const s = sig[i]; const age = lt - s.t0 * 0.2; x.save(); x.globalAlpha = s.b * clamp(age * 3);
      const col = red > 0 ? `rgba(${Math.round(lerp(140, 255, red))},${Math.round(lerp(230, 80, red))},${Math.round(lerp(255, 80, red))},1)` : 'rgba(140,230,255,1)';
      x.strokeStyle = col; x.shadowColor = col; x.shadowBlur = 8; x.lineWidth = s.w; x.beginPath(); const fx = s.f * S.w; x.moveTo(fx, 0); x.lineTo(fx + s.drift * S.h * 0.5, S.h); x.stroke(); x.restore(); }
    return shown;
  } };
}

export async function config(caps) {
  const T = K.finder(caps);
  const tMeer = T('the meerkat'), tSix = T('spent six'), t18 = T('listening to 18'), tThose = T('those are giant'), t2T = T('two trillion stars', 10),
    tBig = T("it's the biggest"), tMain = T("and that wasn't"), tHunt = T('the alien hunt'), tOther = T('while other'), tBut = T('but it gets'),
    tMill = T('because it caught'), tEvery = T('and every single'), tNoise = T('our own radio'), tSat = T('satellites'), tPh = T('phones'), tUs = T('us', tPh),
    tAlone = T('so are we'), tFast = T('not so fast'), tFar = T('those galaxies are'), tTrans = T('a transmitter'), tBuilt = T("we've ever built"),
    tDoes = T("so this doesn't"), tLoud = T('nobody is loud'), tHon = T('honestly'), tSmart = T('the smart move'), tFol = T('follow'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const shots = [];
  const BOX = [];   // times of boxed labels (for the whoosh cue list)
  const box = (t) => t;

  // A. Hook: the MeerKAT array under the Milky Way, Karoo, night
  shots.push({ t0: 0, t1: t18 - 0.1, build: async () => {
    const S = await karooNight({ el: EL, az: AZ, shadowC: V(30, 0, -60), shadowR: 220 }); const c = K.cam(44, 0.3, 6000);
    const hero = S.dishes.reduce((a, b) => (Math.hypot(b.p.x - 0, b.p.z + 30) < Math.hypot(a.p.x - 0, a.p.z + 30) ? b : a));
    const hp = hero.obj.position;
    return { scene: S.scene, camera: c, bloom: [0.7, 0.45, 0.6], exposure: 1.35,
      update(lt, dur) { const k = ease(lt / dur); const p = V(hp.x + lerp(-50, -42, k), karooHF(hp.x - 46, hp.z + 40) + lerp(1.6, 2.2, k), hp.z + lerp(44, 36, k)); c.position.copy(p);
        c.lookAt(hp.x + lerp(9, 7, k), hp.y + lerp(16, 13, k), hp.z - 2); S.follow(c); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'MeerKAT', W / 2, 1090, { size: 140, color: GOLD, alpha: ramp(t, tMeer, tMeer + 0.2) * (1 - ramp(t, t18 - 0.4, t18 - 0.15)), pop: pop(t, tMeer), glow: GLOW });
        tag(ctx, 'radio telescope · South Africa', W / 2, 1210, ramp(t, box(tMeer + 0.6), tMeer + 0.9) * (1 - ramp(t, tSix - 0.2, tSix)), { size: 34 });
        tag(ctx, 'listening July – December 2023', W / 2, 1210, ramp(t, box(tSix), tSix + 0.3), { size: 34 });
        credit(ctx, 'Illustration · MeerKAT, Karoo, South Africa'); } };
  } });

  // B. A galaxy cluster: "18 galaxy clusters" ... "two trillion stars"
  shots.push({ t0: t18 - 0.1, t1: tBig - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = K.cam(42, 1, 12000);
    const cl = galaxyCluster({}); scene.add(cl);
    const fg = galaxyPoints({ kind: 'spiral', N: 60000, R: 30, size: 0.75, seed: 3 }); fg.position.set(-70, -120, 380); fg.rotation.set(1.1, 0.2, 0.5); scene.add(fg);
    const fgg = galaxyGlow(30); fgg.position.copy(fg.position); fgg.rotation.copy(fg.rotation); scene.add(fgg);
    return { scene, camera: c, bloom: [0.55, 0.4, 0.45], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(160, 40, k), lerp(-40, 10, k), lerp(980, 640, k)); c.lookAt(0, 0, 0); cl.rotation.y = lt * 0.02; },
      overlay(ctx, lt, dur, t) {
        const a1 = ramp(t, t18 + 0.15, t18 + 0.35) * (1 - ramp(t, t2T - 0.35, t2T - 0.1));
        bigText(ctx, '18', W / 2, 1010, { size: 200, color: GOLD, alpha: a1, pop: pop(t, t18 + 0.15), glow: GLOW });
        bigText(ctx, 'GALAXY CLUSTERS', W / 2, 1160, { size: 96, color: '#fff', alpha: a1, pop: pop(t, t18 + 0.25) });
        tag(ctx, 'each one: hundreds to thousands of galaxies', W / 2, 400, ramp(t, box(tThose + 0.2), tThose + 0.5) * (1 - ramp(t, t2T - 0.35, t2T - 0.1)), { size: 32 });
        const a2 = ramp(t, t2T - 0.05, t2T + 0.15);
        bigText(ctx, '2 TRILLION', W / 2, 330, { size: 150, color: GOLD, alpha: a2, pop: pop(t, t2T - 0.05), glow: GLOW });
        bigText(ctx, 'STARS', W / 2, 460, { size: 96, color: '#fff', alpha: a2, pop: pop(t, t2T + 0.05) });
        tag(ctx, '2,000,000,000,000', W / 2, 1180, ramp(t, box(t2T + 0.5), t2T + 0.8), { size: 40, color: GOLD });
        credit(ctx, 'Illustration · a galaxy cluster'); } };
  } });

  // C. Wide aerial over the array: biggest search of its kind ... wasn't even the main job
  shots.push({ t0: tBig - 0.1, t1: tHunt - 0.1, build: async () => {
    const S = await karooNight({ el: EL, az: AZ, shadowC: V(40, 0, -260), shadowR: 520, scrubN: 7000 }); const c = K.cam(40, 1, 8000);
    return { scene: S.scene, camera: c, bloom: [0.7, 0.45, 0.6], exposure: 1.35,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-260, -200, k), lerp(55, 42, k), lerp(170, 120, k)); c.lookAt(lerp(60, 80, k), lerp(20, 30, k), -320); S.follow(c); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tBig + 0.25, tBig + 0.45) * (1 - ramp(t, tMain - 0.3, tMain - 0.05));
        bigText(ctx, 'THE BIGGEST', W / 2, 330, { size: 130, color: GOLD, alpha: a, pop: pop(t, tBig + 0.25), glow: GLOW });
        tag(ctx, 'search of its kind ever', W / 2, 460, ramp(t, box(tBig + 0.7), tBig + 1.0) * (1 - ramp(t, tMain - 0.3, tMain - 0.05)), { size: 38 });
        tag(ctx, 'the telescope was busy with other science', W / 2, 400, ramp(t, box(tMain + 0.6), tMain + 0.9), { size: 34 });
        credit(ctx, 'Illustration · MeerKAT\'s 64 dishes'); } };
  } });

  // D. One dish close: the main data stream goes to astronomers' science; the alien search taps in quietly
  shots.push({ t0: tHunt - 0.1, t1: tBut - 0.1, build: async () => {
    const S = await karooNight({ el: EL, az: AZ, shadowC: V(0, 0, -60), shadowR: 160, scrubN: 6000 }); const c = K.cam(38, 0.3, 6000);
    const d = S.dishes.reduce((a, b) => (Math.hypot(b.p.x - 0, b.p.z + 30) < Math.hypot(a.p.x - 0, a.p.z + 30) ? b : a));
    const dp = d.obj.position.clone();
    const feed = V(0, 9.35, 0);
    return { scene: S.scene, camera: c, bloom: [0.75, 0.45, 0.55], exposure: 1.45,
      update(lt, dur) { const k = ease(lt / dur); const a = 2.2 + 0.35 * k; c.position.set(dp.x + Math.cos(a) * 30, dp.y + lerp(5.5, 8, k), dp.z + Math.sin(a) * 30); c.lookAt(dp.x, dp.y + 11, dp.z); S.follow(c); },
      overlay(ctx, lt, dur, t) {
        d.obj.updateMatrixWorld(true); const fp = project(d.obj.localToWorld(feed.clone()), c);
        const A = { x: 300, y: 1130 }, B = { x: 800, y: 470 };
        const a1 = ramp(t, tHunt + 0.2, tHunt + 0.5);
        // flowing dashes: main science stream (gold) and the quiet alien-search tap (blue)
        const flow = (P, Q, color, wd, a, speed) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.setLineDash([18, 22]); ctx.lineDashOffset = -t * speed;
          ctx.shadowColor = color; ctx.shadowBlur = 16; ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.quadraticCurveTo((P.x + Q.x) / 2, Math.min(P.y, Q.y) - 120, Q.x, Q.y); ctx.stroke(); ctx.restore(); };
        flow(fp, A, GOLD, 10, ramp(t, tOther - 0.2, tOther + 0.2), 140);
        flow(fp, B, BLUE, 5, a1, 90);
        tag(ctx, "astronomers' own science", A.x, A.y + 50, ramp(t, box(tOther), tOther + 0.3), { size: 32, color: GOLD });
        tag(ctx, 'alien search · listening in', B.x - 60, B.y - 50, ramp(t, box(tHunt + 0.3), tHunt + 0.6), { size: 32, color: BLUE });
        credit(ctx, 'Illustration · one MeerKAT dish (13.5 m)'); } };
  } });

  // E. The waterfall: millions of possible signals ... all our own radio noise
  shots.push({ t0: tBut - 0.1, t1: tSat - 0.1, build: async () => {
    const S = await karooNight({ el: EL, az: AZ, shadowC: V(30, 0, -60), shadowR: 220, scrubN: 5000 }); const c = K.cam(46, 0.3, 6000);
    const WF = waterfall();
    return { scene: S.scene, camera: c, bloom: [0.7, 0.45, 0.6], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-60, -40, k), karooHF(-50, 60) + 3, lerp(80, 60, k)); c.lookAt(30, 30, -200); S.follow(c); },
      overlay(ctx, lt, dur, t) {
        const red = ramp(t, tNoise, tNoise + 0.4); const n = WF.draw(Math.max(0, t - tMill + 0.4), red);
        const a = ramp(t, tBut, tBut + 0.3); const x0 = (W - 840) / 2, y0 = 560;
        if (a > 0.01) { ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x0 - 14, y0 - 70, 868, 820, 26); ctx.fillStyle = 'rgba(6,10,24,0.86)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(140,170,255,0.55)'; ctx.stroke();
          ctx.drawImage(WF.canvas, x0, y0); ctx.font = '700 26px Inter'; ctx.fillStyle = 'rgba(220,230,255,0.85)'; ctx.textAlign = 'left'; ctx.fillText('frequency →', x0 + 4, y0 - 30);
          ctx.textAlign = 'right'; ctx.fillText('time ↓', x0 + 836, y0 - 30); ctx.restore(); }
        const cnt = Math.floor(Math.pow(clamp((t - tMill) / 2.0), 1.6) * 6300000);
        bigText(ctx, 'MILLIONS', W / 2, 340, { size: 140, color: GOLD, alpha: ramp(t, tMill + 0.4, tMill + 0.6) * (1 - ramp(t, tNoise - 0.3, tNoise - 0.05)), pop: pop(t, tMill + 0.4), glow: GLOW });
        tag(ctx, 'of possible signals', W / 2, 460, ramp(t, box(tMill + 0.9), tMill + 1.2) * (1 - ramp(t, tNoise - 0.3, tNoise - 0.05)), { size: 36 });
        bigText(ctx, 'ALL HUMAN', W / 2, 330, { size: 130, color: '#FF6B6B', alpha: ramp(t, tNoise, tNoise + 0.2), pop: pop(t, tNoise), glow: 'rgba(255,90,90,0.5)' });
        tag(ctx, 'radio interference · zero from aliens', W / 2, 455, ramp(t, box(tNoise + 0.4), tNoise + 0.7), { size: 34 });
        credit(ctx, 'Illustration · how radio signals look in the data'); } };
  } });

  // F. Satellites, phones, us: Earth's night side from orbit
  shots.push({ t0: tSat - 0.1, t1: tAlone - 0.1, build: async () => {
    const sunDir = V(0.1, -0.5, 0.86).normalize();
    const O = await K.orbitScene(null, { sunDir, earthR: 3000, earthY: -3380, fov: 40, fill: 0.5 }); const c = O.cam;
    O.earth.userData.uni.nightBoost.value = 0.55; O.earth.userData.atm.material.uniforms.k.value = 0.6; O.earth.quaternion.setFromUnitVectors(ll(47, 8), V(0, 0.93, -0.37).normalize());
    const sat = await E.gltf('assets/starlink.glb'); const sats = [];
    for (let i = 0; i < 5; i++) { const s = sat.clone(true); O.scene.add(s); sats.push(s); }
    const fill = new THREE.DirectionalLight(0x9fb4ff, 0.6); fill.position.set(30, 40, 60); O.scene.add(fill);
    return { scene: O.scene, camera: c, bloom: [0.8, 0.45, 0.45], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-4, 4, k), lerp(16, 12, k), lerp(44, 36, k)); c.lookAt(0, lerp(-60, -70, k), -150);
        sats.forEach((s, i) => { s.position.set(-10 + i * 15 + lt * 3, -2 - i * 3, -8 - i * 28); s.rotation.set(0.25, 0.5 + i * 0.1, 0.15); }); },
      overlay(ctx, lt, dur, t) {
        // radio "noise" ripples from the lit cities
        const ra = ramp(t, tSat, tSat + 0.3);
        for (let i = 0; i < 6; i++) { const ph = ((t * 0.6 + i / 6) % 1); ctx.save(); ctx.globalAlpha = ra * (1 - ph) * 0.55; ctx.strokeStyle = '#FF8A6B'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(W / 2, 1500, 120 + ph * 700, 40 + ph * 230, 0, Math.PI, Math.PI * 2); ctx.stroke(); ctx.restore(); }
        const sp = project(sats[0].position, c);
        tag(ctx, 'satellites', sp.x, sp.y - 90, ramp(t, box(tSat), tSat + 0.2), { size: 40 });
        tag(ctx, 'phones', W / 2 + 230, 1180, ramp(t, box(tPh), tPh + 0.2), { size: 40 });
        bigText(ctx, 'US.', W / 2, 860, { size: 160, color: GOLD, alpha: ramp(t, tUs, tUs + 0.15), pop: pop(t, tUs), glow: GLOW });
        credit(ctx, 'Illustration · Earth at night'); } };
  } });

  // G. So are we alone? Not so fast. Our galaxy vs a cluster far, far away
  shots.push({ t0: tAlone - 0.1, t1: tTrans - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = K.cam(44, 1, 30000);
    scene.add(await E.starfield(20000, 0.3));
    const mw = galaxyPoints({ kind: 'spiral', N: 110000, R: 46, size: 0.55, seed: 11 }); mw.rotation.set(1.05, 0, 0.25); scene.add(mw);
    const mg = galaxyGlow(46); mg.rotation.copy(mw.rotation); scene.add(mg);
    const cl = galaxyCluster({ n: 300, R: 260, seed: 9 }); cl.position.set(900, 500, -9000); scene.add(cl);
    return { scene, camera: c, bloom: [0.8, 0.55, 0.25], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(20, -60, k), lerp(40, 160, k), lerp(140, 520, k)); c.lookAt(lerp(0, 300, k), lerp(0, 160, k), lerp(0, -3000, k)); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'ARE WE ALONE?', W / 2, 330, { size: 120, color: '#fff', alpha: ramp(t, tAlone + 0.1, tAlone + 0.3) * (1 - ramp(t, tFast - 0.2, tFast)), pop: pop(t, tAlone + 0.1) });
        bigText(ctx, 'NOT SO FAST', W / 2, 330, { size: 130, color: GOLD, alpha: ramp(t, tFast, tFast + 0.2) * (1 - ramp(t, tFar - 0.1, tFar + 0.1)), pop: pop(t, tFast), glow: GLOW });
        const a = ramp(t, tFar + 0.2, tFar + 0.6);
        if (a > 0.01) { mw.updateMatrixWorld(); const P = project(V(0, 0, 0), c), Q = project(cl.position, c);
          ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.setLineDash([16, 14]); ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(lerp(P.x, Q.x, ramp(t, tFar + 0.2, tFar + 1.4)), lerp(P.y, Q.y, ramp(t, tFar + 0.2, tFar + 1.4))); ctx.stroke(); ctx.restore();
          tag(ctx, 'us', P.x, P.y + 70, a, { size: 34 }); ring(ctx, Q, 70, ramp(t, tFar + 1.2, tFar + 1.5)); tag(ctx, 'a galaxy cluster', Q.x, Q.y + 110, ramp(t, box(tFar + 1.3), tFar + 1.6), { size: 32 }); }
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // H. How loud would they have to be? A transmitter scale comparison
  shots.push({ t0: tTrans - 0.1, t1: tDoes - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = K.cam(44, 1, 30000);
    scene.add(await E.starfield(20000, 0.35));
    const cl = galaxyCluster({ n: 300, R: 260, seed: 9 }); scene.add(cl);
    return { scene, camera: c, bloom: [0.8, 0.55, 0.25], exposure: 0.8,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-200, -120, k), lerp(-100, -60, k), lerp(1400, 1150, k)); c.lookAt(0, 0, 0); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tTrans, tTrans + 0.3); if (a <= 0.01) return;
        const x0 = 110, wMax = W - 220;
        // bar 1: strongest human transmitter (tiny)
        tag(ctx, 'the strongest transmitter humans have built', W / 2, 640, ramp(t, box(tTrans + 0.1), tTrans + 0.4), { size: 30 });
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#8fd3ff'; ctx.shadowColor = '#8fd3ff'; ctx.shadowBlur = 18; E.roundRect(ctx, x0, 700, 22, 46, 10); ctx.fill(); ctx.restore();
        // bar 2: what would show up from there (runs off the screen)
        const b = ramp(t, tTrans + 1.3, tTrans + 3.0);
        tag(ctx, "what it would take to be heard from there", W / 2, 860, ramp(t, box(tTrans + 1.2), tTrans + 1.5), { size: 30, color: GOLD });
        if (b > 0.01) { ctx.save(); ctx.globalAlpha = a; const g = ctx.createLinearGradient(x0, 0, x0 + wMax, 0); g.addColorStop(0, '#FFD84D'); g.addColorStop(1, '#FF8A3D');
          ctx.fillStyle = g; ctx.shadowColor = GOLD; ctx.shadowBlur = 24; E.roundRect(ctx, x0, 920, Math.max(30, wMax * b + 200 * b), 46, 10); ctx.fill(); ctx.restore();
          if (b > 0.95) arrow(ctx, { x: W - 140, y: 943 }, { x: W - 20, y: 943 }, { color: '#FF8A3D', width: 8 }); }
        bigText(ctx, 'WAY, WAY LOUDER', W / 2, 330, { size: 110, color: GOLD, alpha: ramp(t, tTrans + 2.0, tTrans + 2.2), pop: pop(t, tTrans + 2.0), glow: GLOW });
        credit(ctx, 'Illustration · not to scale (the real gap is far bigger)'); } };
  } });

  // I. Silence isn't emptiness: a quiet spiral galaxy
  shots.push({ t0: tDoes - 0.1, t1: tHon - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = K.cam(42, 1, 30000);
    scene.add(await E.starfield(20000, 0.35));
    const gx = galaxyPoints({ kind: 'spiral', N: 120000, R: 50, size: 0.55, seed: 23 }); gx.rotation.set(0.75, 0, -0.35); scene.add(gx);
    const gg = galaxyGlow(50); gg.rotation.copy(gx.rotation); scene.add(gg);
    // a few faint "maybe" lights in the arms
    const r = E.rng(4); const pings = Array.from({ length: 7 }, () => { const a = r() * 6.28, d = 15 + r() * 25; return V(Math.cos(a) * d, 0, Math.sin(a) * d); });
    return { scene, camera: c, bloom: [0.85, 0.55, 0.25], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(0, 10, k), lerp(70, 55, k), lerp(110, 85, k)); c.lookAt(0, 0, 0); gx.rotation.y = lt * 0.03; gg.rotation.y = gx.rotation.y; },
      overlay(ctx, lt, dur, t) {
        gx.updateMatrixWorld();
        pings.forEach((p, i) => { const q = project(gx.localToWorld(p.clone()), c); const ph = ((t * 0.5 + i * 0.37) % 1); ctx.save(); ctx.globalAlpha = 0.35 * (1 - ph) * ramp(t, tLoud, tLoud + 0.4); ctx.strokeStyle = BLUE; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, 6 + ph * 40, 0, 6.28); ctx.stroke(); ctx.restore(); });
        tag(ctx, "silence doesn't mean empty", W / 2, 400, ramp(t, box(tDoes + 0.8), tDoes + 1.1), { size: 36 });
        tag(ctx, 'just too quiet for us to hear (for now)', W / 2, 1180, ramp(t, box(tLoud + 0.2), tLoud + 0.5), { size: 32, color: BLUE });
        credit(ctx, 'Illustration'); } };
  } });

  // J. The joke: an alien world quietly switching its lights off
  shots.push({ t0: tHon - 0.1, t1: tFol - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = K.cam(36, 0.05, 5000);
    scene.add(await E.starfield(3000, 0.45));
    const p = await E.earth({ radius: 10, hi: true }); p.rotation.set(0.4, 1.0, 2.6); { const uv = p.userData.mesh.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (1.0 - uv.getX(i) + 0.37) % 1.0); uv.needsUpdate = true; } scene.add(p);
    const u = p.userData.uni; u.sunDir.value.set(0.9, 0.2, -0.9).normalize(); u.lightTint.value.setRGB(0.55, 1.0, 0.85); u.nightBoost.value = 1.1;
    p.userData.atm.material.uniforms.c.value.set(0x7affd0);
    return { scene, camera: c, bloom: [0.9, 0.5, 0.3], exposure: 1.2,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(-6, lerp(4, 3, k), lerp(26, 22, k)); c.lookAt(1.5, lerp(-2.5, -2.0, k), 0); p.rotation.y = 1.0 + lt * 0.02;
        u.nightBoost.value = 1.1 * (1 - ramp(t, tSmart + 0.2, tSmart + 1.1) * 0.94); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'meanwhile, somewhere out there...', W / 2, 380, ramp(t, box(tHon), tHon + 0.25), { size: 34 });
        bigText(ctx, 'LIGHTS OUT', W / 2, 1120, { size: 120, color: '#7affd0', alpha: ramp(t, tSmart + 0.9, tSmart + 1.1), pop: pop(t, tSmart + 0.9), glow: 'rgba(120,255,210,0.45)' });
        credit(ctx, 'Illustration · just a joke'); } };
  } });

  // K. CTA: back with the dishes, rising up toward the Milky Way
  shots.push({ t0: tFol - 0.1, t1: tEnd, build: async () => {
    const S = await karooNight({ el: EL, az: AZ, shadowC: V(30, 0, -60), shadowR: 220 }); const c = K.cam(46, 0.3, 6000);
    const hero = S.dishes.reduce((a, b) => (Math.hypot(b.p.x - 60, b.p.z + 90) < Math.hypot(a.p.x - 60, a.p.z + 90) ? b : a)); const hp = hero.obj.position;
    return { scene: S.scene, camera: c, bloom: [0.7, 0.45, 0.6], exposure: 1.35,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(hp.x + lerp(-30, -38, k), hp.y + lerp(3, 9, k), hp.z + lerp(30, 40, k)); c.lookAt(hp.x + 5, hp.y + lerp(16, 40, k), hp.z - 30); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'still listening', W / 2, 1180, ramp(t, box(tFol + 0.8), tFol + 1.1), { size: 36 }); credit(ctx, 'Illustration · MeerKAT'); } };
  } });

  // sound cues: mouse click at 0, Matthew's whoosh on the hook box and each boxed label

  return { duration: tEnd, shots, captions: caps, hook: 'We checked *2 trillion*\nstars for *aliens*', xfade: 0.3 };
}
