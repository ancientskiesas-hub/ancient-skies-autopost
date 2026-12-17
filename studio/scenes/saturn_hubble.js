import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as J from './jup_kit.js';
import { spaceEnv } from './bh_kit.js';
import { lensSky } from './space_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, ring, photo } = K;
export const CAPS = 'saturn_hubble';

// "Your telescope vs. Hubble: Saturn" (Dec 16). Hubble 2.4 m (~8 ft) mirror, 0.05" resolution (a dime from 86 miles), >20x sharper than a
// 4-inch (~1.1"); rings at 25x, Titan in a 2-inch, faint belts in a 6-inch; rings edge-on March 2025, ~6 deg now, opening; Saturn in Cetus,
// south after sunset, sets ~midnight. Eyepiece views are simulated and labelled as such.
const BOXES = [0];
const STARS = { Diphda: [10.90, -17.99, 2.0, 0xffe2b8], Algenib: [3.31, 15.18, 2.8], Markab: [346.19, 15.21, 2.5], Scheat: [345.94, 28.08, 2.4, 0xffd0a0], Alpheratz: [2.10, 29.09, 2.1],
  Fomalhaut: [344.41, -29.62, 1.2], Menkar: [45.57, 4.09, 2.5, 0xffc890], Hamal: [31.79, 23.46, 2.0, 0xffd9a8] };
const SAT = [4.0, 0.5];

async function saturn(radius = 1) {
  const g = new THREE.Group();
  const body = await E.planet('tex/saturn8k.jpg', { radius, rough: 1 }); g.add(body);
  const rt = await E.tex('tex/saturn_ring.png'); rt.anisotropy = 8;
  const inner = radius * 1.24, outer = radius * 2.27;
  const geo = new THREE.RingGeometry(inner, outer, 384, 1);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const rr = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (rr - inner) / (outer - inner), 0.5); }
  const rm = new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, color: new THREE.Color(0.78, 0.72, 0.62), depthWrite: false });
  const ringM = new THREE.Mesh(geo, rm); ringM.rotation.x = -Math.PI / 2; g.add(ringM);
  g.add(E.atmosphere(radius * 1.02, 0xffe0b0, 4, 0.35));
  g.userData = { ring: ringM, body };
  return g;
}

export async function config(caps) {
  const T = K.finder(caps);
  const tBack = T("and here's what"), tHonest = T('and honestly'), tMirror = T("hubble's mirror"), tFeet = T('8 feet'), tDime = T('it can pick'), t86 = T('86'), tPaper = T('on paper'),
    t20 = T('20'), tInch4 = T('4-inch'), tSoYeah = T('so yeah'), tWins = T('hubble wins'), tThing = T("but here's the thing"), t25 = T('25'), tRings = T('the rings'), t2in = T('a 2-inch'),
    tTitan = T('titan'), t6in = T('a 6-inch'), tBands = T('cloud bands'), tBetter = T('and it gets'), t2025 = T('2025'), tEdge = T('edge-on'), tGone = T('disappeared'), tNow = T("right now"),
    t6deg = T('6 degrees'), tSkinny = T('skinny'), tOpen = T("and they'll"), tSouth = T('saturn is up'), tSets = T('and it sets'), tDetail = T('so hubble gets'), tEye = T('but you can'),
    tLive = T('live'), tFollow = T('follow along'), tEnd = caps[caps.length - 1].t1 + 0.4;
  BOXES.push(...[tMirror + 0.2, tDime + 0.3, t25, t2in, t6in, tSouth].map((x) => +x.toFixed(3)));
  const IM = { hst: await E.img('tex/real/saturn_hubble.jpg') };
  const shots = [];

  // ---- eyepiece view: 3D Saturn far away, softened by "seeing" ----
  async function eyeScene({ tilt = 6, moons = [] } = {}) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
    const s = await saturn(1); s.rotation.x = -tilt * Math.PI / 180; s.rotation.z = 0.06; scene.add(s);
    J.sunLight(scene, V(-0.35, 0.15, 1).normalize(), 3.6);
    const ms = []; for (const [x, r, b] of moons) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(b, b * 0.93, b * 0.8) })); m.position.set(x, 0.02 * x, 0); scene.add(m); ms.push(m); }
    return { scene, s, ms };
  }
  // soften (atmospheric seeing) a round region of the frame
  const TMP = document.createElement('canvas'); TMP.width = W; TMP.height = H; const tctx = TMP.getContext('2d');
  function seeing(ctx, cx, cy, r, px) { if (px <= 0.05) return; tctx.clearRect(0, 0, W, H); tctx.drawImage(ctx.canvas, 0, 0);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip(); ctx.filter = `blur(${px}px)`; ctx.drawImage(TMP, 0, 0); ctx.restore(); }
  const EYE = { x: W / 2, y: 860, r: 450 };
  // eyepiece shot: d = camera distance (sets the apparent size), blur = seeing in px
  function eyeShot(t0, t1, { d0 = 30, d1 = 26, tilt = 6, moons = [], blur = 3, over = null, cut = false } = {}) {
    shots.push({ t0, t1, cut, build: async () => {
      const S = await eyeScene({ tilt, moons }); const c = K.cam(20, 0.05, 2000);
      return { scene: S.scene, camera: c, bloom: [0.3, 0.4, 0.9], exposure: 1.1,
        update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, 0, lerp(d0, d1, k)); c.lookAt(0, 0, 0); },
        overlay(ctx, lt, dur, t) { seeing(ctx, EYE.x, EYE.y, EYE.r, blur); J.eyepiece(ctx, EYE.x, EYE.y, EYE.r, 1); over?.(ctx, lt, dur, t, S, c); credit(ctx, 'Simulated view'); } };
    } });
  }
  // ---- Hubble in orbit over Earth (NASA Hubble model, Blender-lit) ----
  async function hubbleOrbit() {
    const scene = new THREE.Scene(); const L0 = await lensSky(); L0.uni.lens.value = 0; L0.uni.gain.value = 0.8; scene.add(L0.mesh);
    const sunDir = V(0.7, 0.35, 0.6).normalize();
    const e = await E.earth({ radius: 400, hi: true }); e.position.set(0, -418, 0); e.userData.uni.sunDir.value.copy(sunDir); e.rotation.set(0.2, 1.7, 0.4); scene.add(e);
    const hst = await E.gltf('assets/hst.glb'); hst.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const n = o.material.name || '';
      if (/foil|silver|alu|gold/.test(n)) o.material.envMapIntensity = 1.6; if (/cell/.test(n)) { o.material.envMapIntensity = 2.0; o.material.roughness = 0.12; } }); scene.add(hst);
    scene.environment = spaceEnv(sunDir, { fill: 0.4, renderer: E.renderer }); scene.environmentIntensity = 1.0;
    const L = new THREE.DirectionalLight(0xfff3e4, 3.6); L.position.copy(sunDir).multiplyScalar(60); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 200 }); L.shadow.bias = -0.0005; scene.add(L);
    scene.add(new THREE.HemisphereLight(0x8090b0, 0x203050, 0.25)); const es = new THREE.DirectionalLight(0x6f90c8, 0.7); es.position.set(0, -50, 0); scene.add(es);
    return { scene, hst, e };
  }
  const yard = async () => {
    const Y = await K.backyard({ ra0: 2, dec0: 2, alt: 30, az: 0.05, roll: 0.1, glowDir: V(-0.7, 0, -0.5), mw: 0.25 });
    const S = K.namedStars(Y.C, STARS, { size: 8 }); Y.sky2.add(S);
    const P = K.namedStars(Y.C, { Saturn: [...SAT, 0.6, 0xffe7b8] }, { size: 6 }); Y.sky2.add(P);
    return { ...Y, S, P };
  };
  const look = (c, Y, fov, target) => { const p = V(0, Y.hf(0, 0) + 1.6, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.clone().add(target)); Y.follow(c); };

  // A. Hook: real Hubble photo of Saturn
  shots.push({ t0: 0, t1: tBack - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); const k = ease(lt / dur); const w = lerp(1000, 1080, k);
      ctx.drawImage(IM.hst, W / 2 - w / 2, 900 - w * IM.hst.height / IM.hst.width / 2, w, w * IM.hst.height / IM.hst.width);
      tag(ctx, 'Hubble', W / 2, 1180, ramp(t, 0.6, 0.9), { size: 40, sub: 'real photo' });
      credit(ctx, 'Real photo · Image: NASA, ESA, E. Karkoschka (U. Arizona)'); } }) });

  // B. ...and through a backyard telescope (simulated eyepiece)
  eyeShot(tBack - 0.1, tMirror - 0.1, { d0: 34, d1: 30, blur: 3.2, cut: true, over: (ctx, lt, dur, t) => {
    tag(ctx, 'Backyard telescope', W / 2, 1560, ramp(t, tBack + 0.3, tBack + 0.6), { size: 40, sub: 'simulated view' });
    bigText(ctx, 'STILL BLOWS MY MIND', W / 2, 1160, { size: 92, color: GOLD, alpha: ramp(t, tHonest + 0.8, tHonest + 1.0), pop: pop(t, tHonest + 0.8), glow: GLOW }); } });

  // C. Hubble's mirror: 2.4 m, almost 8 ft (NASA Hubble model over Earth)
  shots.push({ t0: tMirror - 0.1, t1: tPaper - 0.1, build: async () => {
    const o = await hubbleOrbit(); const c = K.cam(38, 0.1, 5000);
    return { scene: o.scene, camera: c, bloom: [0.45, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const a = 1.15 + lt * 0.06; c.position.set(Math.sin(a) * 36, 7 + lt * 0.25, Math.cos(a) * 36); c.lookAt(0, 1.5, 0); o.hst.rotation.set(0.15, 0.5, 0.05); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Mirror: 2.4 m', W / 2, 470, ramp(t, tMirror + 0.2, tMirror + 0.5) * (1 - ramp(t, tDime, tDime + 0.2)), { size: 44, sub: 'almost 8 feet across', pop: pop(t, tMirror + 0.2) });
        tag(ctx, 'A dime from 86 miles away', W / 2, 470, ramp(t, tDime + 0.3, tDime + 0.6), { size: 42, sub: 'that’s how fine it can see', pop: pop(t, tDime + 0.3) });
        credit(ctx, 'Illustration · NASA Hubble model'); } };
  } });

  // D. More than 20x sharper than a 4-inch: the same Hubble photo, top sharp, bottom blurred to 4-inch resolution
  shots.push({ t0: tPaper - 0.1, t1: tThing - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); const k = ease(lt / dur);
      const w = lerp(860, 900, k), h = w * IM.hst.height / IM.hst.width;
      const panel = (y, blur) => { ctx.save(); ctx.beginPath(); E.roundRect(ctx, 40, y - 330, W - 80, 660, 26); ctx.clip(); ctx.fillStyle = '#000'; ctx.fillRect(0, y - 330, W, 660);
        if (blur) ctx.filter = `blur(${blur}px)`; ctx.drawImage(IM.hst, W / 2 - w / 2, y - h / 2, w, h); ctx.restore();
        ctx.save(); E.roundRect(ctx, 40, y - 330, W - 80, 660, 26); ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); };
      panel(560, 0); panel(1240, lerp(0, 14, ramp(t, tInch4 - 0.6, tInch4 + 0.4)));
      tag(ctx, 'Hubble · 0.05″', W / 2, 270, 1, { size: 34 });
      tag(ctx, '4-inch telescope · ~1.1″', W / 2, 950, ramp(t, tInch4 - 0.4, tInch4), { size: 34, sub: 'simulated' });
      bigText(ctx, '20x SHARPER', W / 2, 870, { size: 120, color: GOLD, alpha: ramp(t, t20 - 0.1, t20 + 0.1) * (1 - ramp(t, tWins - 0.4, tWins - 0.2)), pop: pop(t, t20 - 0.1), glow: GLOW });
      bigText(ctx, 'HUBBLE WINS', W / 2, 870, { size: 130, color: '#fff', alpha: ramp(t, tWins - 0.1, tWins + 0.1), pop: pop(t, tWins - 0.1) });
      credit(ctx, 'Real photo: NASA, ESA, E. Karkoschka (U. Arizona) · bottom blurred to simulate a 4-inch'); } }) });

  // E. Even a tiny telescope at 25x shows the rings
  eyeShot(tThing - 0.1, t2in - 0.1, { d0: 120, d1: 110, blur: 1.5, cut: true, over: (ctx, lt, dur, t) => {
    tag(ctx, 'Tiny telescope · 25x', W / 2, 330, ramp(t, t25, t25 + 0.3), { size: 42, sub: 'simulated view', pop: pop(t, t25) });
    bigText(ctx, 'RINGS!', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tRings - 0.1, tRings + 0.1), pop: pop(t, tRings - 0.1), glow: GLOW }); } });

  // F. A 2-inch shows Titan
  eyeShot(t2in - 0.1, t6in - 0.1, { d0: 80, d1: 74, blur: 1.8, moons: [[-6.2, 0.07, 1.0]], over: (ctx, lt, dur, t, S, c) => {
    tag(ctx, '2-inch telescope', W / 2, 330, ramp(t, t2in, t2in + 0.3), { size: 42, sub: 'simulated view', pop: pop(t, t2in) });
    const p = project(S.ms[0].position, c); ring(ctx, p, 28, ramp(t, tTitan - 0.1, tTitan + 0.2), GOLD); tag(ctx, 'Titan', p.x, p.y + 70, ramp(t, tTitan, tTitan + 0.3), { size: 32, sub: "Saturn's biggest moon" }); } });

  // G. A 6-inch: faint cloud bands
  eyeShot(t6in - 0.1, tBetter - 0.1, { d0: 34, d1: 28, blur: 2.2, moons: [[-4.4, 0.05, 1.0]], over: (ctx, lt, dur, t) => {
    tag(ctx, '6-inch telescope', W / 2, 330, ramp(t, t6in, t6in + 0.3), { size: 42, sub: 'simulated view', pop: pop(t, t6in) });
    bigText(ctx, 'CLOUD BANDS', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tBands - 0.1, tBands + 0.1), pop: pop(t, tBands - 0.1), glow: GLOW }); } });

  // H. Ring tilt: edge-on in 2025 (almost gone) -> about 6 deg now -> opening up
  shots.push({ t0: tBetter - 0.1, t1: tSouth - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(await E.starfield(3000, 0.4));
    const s = await saturn(4); s.rotation.z = 0.06; scene.add(s); J.sunLight(scene, V(-0.45, 0.2, 1).normalize(), 3.6);
    const c = K.cam(30, 0.1, 5000);
    const tiltAt = (t) => t < tEdge ? 3 : t < tNow ? lerp(3, 0, ease((t - tEdge) / 1.2)) : t < tOpen ? lerp(0, 6, ease((t - tNow) / 1.6)) : lerp(6, 13, ease((t - tOpen) / 2.2));
    return { scene, camera: c, bloom: [0.35, 0.4, 0.9], exposure: 1.08,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, 0, lerp(78, 70, k)); c.lookAt(0, 0, 0); s.rotation.x = -tiltAt(t) * Math.PI / 180; s.userData.body.rotation.y = t * 0.05; },
      overlay(ctx, lt, dur, t) {
        const deg = tiltAt(t);
        tag(ctx, 'March 2025', W / 2, 470, ramp(t, t2025, t2025 + 0.3) * (1 - ramp(t, tNow - 0.3, tNow - 0.1)), { size: 42, sub: 'rings edge-on to Earth', pop: pop(t, t2025) });
        bigText(ctx, 'ALMOST GONE', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tGone - 0.1, tGone + 0.1) * (1 - ramp(t, tNow - 0.3, tNow - 0.1)), pop: pop(t, tGone - 0.1), glow: GLOW });
        tag(ctx, `Ring tilt: ${deg.toFixed(0)}°`, W / 2, 470, ramp(t, tNow, tNow + 0.3), { size: 42, sub: t > tOpen + 0.3 ? 'opening up over the next few years' : 'right now', pop: pop(t, tNow) });
        bigText(ctx, 'SUPER SKINNY', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tSkinny - 0.15, tSkinny + 0.05) * (1 - ramp(t, tOpen - 0.2, tOpen)), pop: pop(t, tSkinny - 0.15), glow: GLOW });
        credit(ctx, 'Illustration · tilt as seen from Earth'); } };
  } });

  // I. Where: in the south after sunset (Cetus), sets around midnight
  shots.push({ t0: tSouth - 0.1, t1: tDetail - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(56, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(62, 52, k), Y.C.dir(4, 0).multiplyScalar(10).add(V(0, lerp(-2.0, -1.5, k), 0))); },
      overlay(ctx, lt, dur, t) {
        const p = K.projectSky(Y.P.userData.pos.Saturn, c); ring(ctx, p, 42 + 4 * Math.sin(t * 4), ramp(t, tSouth + 0.2, tSouth + 0.5), GOLD, [10, 8]);
        tag(ctx, 'Saturn', p.x, p.y + 88, ramp(t, tSouth + 0.3, tSouth + 0.6), { size: 32 });
        tag(ctx, 'Look south after sunset', W / 2, 330, ramp(t, tSouth, tSouth + 0.3), { size: 42, sub: 'sets around midnight', pop: pop(t, tSouth) });
        credit(ctx, 'Illustration · evening sky, late December'); } };
  } });

  // J. Hubble gets the detail... but you see it yourself. Live.
  eyeShot(tDetail - 0.1, tFollow - 0.1, { d0: 36, d1: 30, blur: 2.6, moons: [[-5.2, 0.05, 1.0]], cut: true, over: (ctx, lt, dur, t) => {
    if (t < tEye) { ctx.save(); ctx.globalAlpha = 1 - ramp(t, tEye - 0.3, tEye); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); const w = 1000; ctx.drawImage(IM.hst, W / 2 - w / 2, 860 - w * IM.hst.height / IM.hst.width / 2, w, w * IM.hst.height / IM.hst.width); ctx.restore();
      tag(ctx, 'Hubble: the detail', W / 2, 330, ramp(t, tDetail, tDetail + 0.3) * (1 - ramp(t, tEye - 0.3, tEye)), { size: 42 }); }
    tag(ctx, 'You: the real thing', W / 2, 330, ramp(t, tEye, tEye + 0.3), { size: 42, sub: 'simulated view' });
    bigText(ctx, 'LIVE', W / 2, 1160, { size: 170, color: GOLD, alpha: ramp(t, tLive - 0.1, tLive + 0.1), pop: pop(t, tLive - 0.1), glow: GLOW }); } });

  // K. Ending: go show somebody Saturn
  shots.push({ t0: tFollow - 0.1, t1: tEnd, build: async () => {
    const Y = await yard(); const c = K.cam(40, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(44, 26, k), Y.C.dir(4, 0.5).multiplyScalar(10).add(V(0, lerp(-1.6, 0, k), 0))); },
      overlay(ctx, lt, dur, t) { const p = K.projectSky(Y.P.userData.pos.Saturn, c); ring(ctx, p, 50 + 5 * Math.sin(t * 4), 1, GOLD, [10, 8]);
        tag(ctx, 'Saturn · this week', p.x, p.y + 100, ramp(t, tFollow + 0.3, tFollow + 0.6), { size: 34 }); credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'Your telescope\n*vs. Hubble*', xfade: 0.3 };
}
