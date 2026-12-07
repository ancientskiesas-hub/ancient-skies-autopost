import * as E from '../engine.js';
import { at } from './common.js';
import { bhSky, glowSprite, spaceEnv } from './bh_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'roman_first_images';
const W = E.W, H = E.H;
const GOLD = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
const tag = (ctx, text, x, y, a, opt = {}) => label(ctx, text, x, y, { size: 40, alpha: a, ...opt });
const credit = (ctx, s, a = 1) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.9; ctx.font = '600 22px Inter'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, W - 40, H - 40); ctx.restore(); };
const ROMAN_CREDIT = 'Real image · NASA, STScI, Caltech/IPAC';
const pop = (t, t0) => 0.88 + 0.12 * easeOut((t - t0) / 0.3);

// Roman (Blender model) lit by a hard sun from its Solar Array Sun Shield side, PMREM reflections, star sky
async function romanShot({ fov = 30, sunDir = new THREE.Vector3(0.35, 0.35, -1).normalize() } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.05, 4000);
  const S = await bhSky(); S.uni.lens.value = 0; S.uni.gain.value = 0.8; S.uni.milky.value = 0.7; scene.add(S.mesh);
  const g = await E.gltf('assets/roman.glb'); scene.add(g);
  scene.environment = spaceEnv(sunDir, { fill: 0.45 }); scene.environmentIntensity = 1.0;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const n = o.material.name || '';
    if (/silver_mli/.test(n)) { o.material.envMapIntensity = 1.4; }
    if (/solar_cell/.test(n)) { o.material.envMapIntensity = 1.6; o.material.roughness = 0.12; }
    if (/gold_mirror/.test(n)) { o.material.envMapIntensity = 2.0; } } });
  const sun = new THREE.DirectionalLight(0xfff1dc, 4.2); sun.position.copy(sunDir).multiplyScalar(40); scene.add(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -12; sc.right = sc.top = 12; sc.near = 1; sc.far = 100; sun.shadow.bias = -0.0004;
  const rim = new THREE.DirectionalLight(0xbfd2ff, 1.4); rim.position.set(-25, 14, 22); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0x8090b0, 0x151010, 0.25));
  const sunS = E.sunSprite(16); sunS.position.copy(sunDir).multiplyScalar(300); scene.add(sunS);
  return { scene, cam, g, S };
}

// real photo, cover-fit into the vertical frame, slow push-in toward (fx, fy) in image pixels
function photo(im, ctx, k, { fx, fy, z0 = 1.0, z1 = 1.15, cx0 = null, cy0 = null, pan = 0.7 }) {
  const cover = Math.max(W / im.width, H / im.height); const s = cover * lerp(z0, z1, k);
  const cx = lerp(cx0 ?? im.width / 2, fx, k * pan), cy = lerp(cy0 ?? im.height / 2, fy, k * pan);
  let x0 = W / 2 - cx * s, y0 = H / 2 - cy * s; x0 = clamp(x0, W - im.width * s, 0); y0 = clamp(y0, H - im.height * s, 0);
  ctx.drawImage(im, x0, y0, im.width * s, im.height * s);
  return (px, py) => ({ x: x0 + px * s, y: y0 + py * s, s });
}
const blank = () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); return { scene, camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10) }; };
const shade = (ctx, y0, y1, a = 0.55) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const t300 = T('300'), tCalled = T("it's called"), tShowed = T('showed'), tThink = T("you'd"), tTrick = T('trick') - 0.6,
    tSharp = T('sharp as'), tEvery = T('every'), t100 = T('100'), tPulled = T('pulled') - 0.3, tCenter = T('center'),
    t10b = T('10'), t300b = T('300', 33), tSome = T('somewhere'), tBH = T('black'), t4m = T('4'),
    tBetter = T('better'), tBlocked = T('blocked'), tPlanets = T('millions', 44), tFaint = T('fainter'),
    tWarm = T('warm-up') - 1.6, tReal = T('real'), tOver = T('over'), tMap = T('hundreds'), tThousands = T('thousands'),
    tOne = T('scientist') - 0.3, tTeary = T('teary'), tEnd = caps[caps.length - 1].t1 + 0.4;

  const IM = {
    gc: await E.img('tex/real/roman_galactic-center-crop.jpg'), all: await E.img('tex/real/roman_roman-first-7.jpg'),
    abell: await E.img('tex/real/roman_abell3128-crop.jpg'), orion: await E.img('tex/real/roman_orion-crop.jpg'),
    carina: await E.img('tex/real/roman_carina-crop.jpg'), lmc: await E.img('tex/real/roman_lmc-crop.jpg'),
  };
  const shots = [];

  // A. Hook: Roman hero shot, slow orbit + push
  shots.push({ t0: 0, t1: t300 - 0.15, build: async () => {
    const o = await romanShot({ fov: 30, sunDir: new THREE.Vector3(0.75, 0.35, -0.8).normalize() });
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.45, 0.86], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(1.2, 1.55, k), d = lerp(36, 31, k);
        o.cam.position.set(Math.sin(a) * d, lerp(5, 3.5, k), Math.cos(a) * d); o.cam.lookAt(0, lerp(6.2, 6.6, k), 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Nancy Grace Roman Space Telescope', W / 2, 1560, ramp(t, 1.0, 1.4) * (1 - ramp(t, 4.6, 5.0)), { size: 36, sub: 'NASA · launched Aug 30, 2026' }); } };
  } });

  // B. "300 million stars in it" — flash cut to the real Milky Way core image
  shots.push({ t0: t300 - 0.15, t1: tCalled - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.gc, ctx, ease(lt / dur), { fx: 1300, fy: 700, z0: 1.05, z1: 1.2 });
      shade(ctx, 980, 1280, 0.6);
      bigText(ctx, '300 MILLION STARS', W / 2, 1080, { size: 104, color: GOLD, alpha: ramp(t, t300, t300 + 0.2), pop: pop(t, t300), glow: GLOW });
      tag(ctx, 'in ONE picture', W / 2, 1190, ramp(t, t300 + 0.5, t300 + 0.8), { size: 36 });
      credit(ctx, ROMAN_CREDIT); } }) });

  // C. "It's called Roman" — close pass along the barrel and aperture cover
  shots.push({ t0: tCalled - 0.1, t1: tShowed - 0.1, build: async () => {
    const o = await romanShot({ fov: 34, sunDir: new THREE.Vector3(0.75, 0.45, -0.7).normalize() });
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.45, 0.86], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(0.85, 1.15, k); o.cam.position.set(Math.sin(a) * 13, lerp(12, 10.5, k), Math.cos(a) * 13); o.cam.lookAt(0, 7.0, 0); },
      overlay(ctx, lt, dur, t) { bigText(ctx, 'ROMAN', W / 2, 1120, { size: 140, color: '#fff', alpha: ramp(t, tCalled + 0.1, tCalled + 0.35), pop: pop(t, tCalled + 0.1), glow: 'rgba(160,190,255,0.5)' });
        tag(ctx, "NASA's newest space telescope", W / 2, 1240, ramp(t, tCalled + 0.4, tCalled + 0.7), { size: 34 }); } };
  } });

  // D. The first seven images (real collage), panning across the strips
  shots.push({ t0: tShowed - 0.1, t1: tThink - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur); photo(IM.all, ctx, k, { cx0: 700, cy0: 1080, fx: 3150, fy: 1080, z0: 1.0, z1: 1.06, pan: 1 });
      tag(ctx, "Roman's first 7 images", W / 2, 470, ramp(t, tShowed + 0.1, tShowed + 0.4), { size: 44, sub: 'released Dec 7, 2026' });
      credit(ctx, ROMAN_CREDIT); } }) });

  // E. "Sharper pictures?" — looking down the barrel at the 2.4 m mirror
  shots.push({ t0: tThink - 0.1, t1: tSharp - 0.1, build: async () => {
    const o = await romanShot({ fov: 40, sunDir: new THREE.Vector3(-0.4, 0.6, -1).normalize() });
    return { scene: o.scene, camera: o.cam, bloom: [0.5, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); o.cam.position.set(lerp(9, 7.5, k), lerp(0.5, 1.5, k), lerp(9, 7, k)); o.cam.lookAt(0, lerp(6.5, 7.5, k), -1); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'SHARPER?', W / 2, 1120, { size: 120, color: '#fff', alpha: ramp(t, tThink + 1.0, tThink + 1.3) * (1 - ramp(t, tTrick - 0.2, tTrick)), pop: pop(t, tThink + 1.0) });
        bigText(ctx, 'NOT THE TRICK', W / 2, 1120, { size: 110, color: GOLD, alpha: ramp(t, tTrick + 0.4, tTrick + 0.6), pop: pop(t, tTrick + 0.4), glow: GLOW });
        tag(ctx, 'Its mirror: 2.4 m, the same size as Hubble’s', W / 2, 520, ramp(t, tThink + 0.3, tThink + 0.6), { size: 32 }); } };
  } });

  // F. Field of view: one Hubble shot vs one Roman shot, over the real Milky Way core image
  shots.push({ t0: tSharp - 0.1, t1: tPulled - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.gc, ctx, ease(lt / dur) * 0.4, { fx: 1256, fy: 706, z0: 1.0, z1: 1.04 });
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 0, W, H);
      const cx = W / 2, cy = 760;
      const big = 760 * easeOut((t - tEvery) / 0.8), small = 76;
      const box = (s, col, a, lw) => { if (a <= 0.01 || s < 2) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.strokeRect(cx - s / 2, cy - s / 2, s, s); ctx.restore(); };
      const aH = ramp(t, tSharp + 0.3, tSharp + 0.6), aR = ramp(t, tEvery, tEvery + 0.3);
      box(small, '#7CC8FF', aH, 5); box(big, GOLD, aR, 6);
      tag(ctx, 'Hubble · one shot', cx, cy + small / 2 + 50, aH * (1 - aR * 0.0), { size: 28, border: 'rgba(124,200,255,0.8)' });
      tag(ctx, 'Roman · one shot', cx, cy - big / 2 - 44, aR, { size: 32 });
      bigText(ctx, '~100× MORE SKY', W / 2, 1220, { size: 104, color: GOLD, alpha: ramp(t, t100, t100 + 0.2), pop: pop(t, t100), glow: GLOW });
      label(ctx, 'About as sharp as Hubble', W / 2, 1220, { size: 38, alpha: ramp(t, tSharp + 0.4, tSharp + 0.7) * (1 - ramp(t, t100 - 0.3, t100)) });
      credit(ctx, ROMAN_CREDIT + ' · boxes to scale (approx.)'); } }) });

  // G. The center of our galaxy (real): wide, then push in
  shots.push({ t0: tPulled - 0.1, t1: tSome - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur); photo(IM.gc, ctx, k, { cx0: 1256, cy0: 706, fx: 1500, fy: 760, z0: 1.0, z1: 1.9 });
      tag(ctx, 'The center of our Milky Way', W / 2, 470, ramp(t, tCenter, tCenter + 0.3), { size: 40, sub: 'seen by Roman' });
      shade(ctx, 980, 1290, 0.55);
      const aB = ramp(t, t10b - 0.1, t10b + 0.15) * (1 - ramp(t, t300b - 0.3, t300b - 0.05));
      bigText(ctx, '10 BILLION PIXELS', W / 2, 1110, { size: 104, color: GOLD, alpha: aB, pop: pop(t, t10b), glow: GLOW });
      tag(ctx, 'many shots stitched into one image', W / 2, 1220, aB * ramp(t, tBunch(), tBunch() + 0.3), { size: 30 });
      bigText(ctx, '~300 MILLION STARS', W / 2, 1110, { size: 100, color: GOLD, alpha: ramp(t, t300b - 0.05, t300b + 0.2), pop: pop(t, t300b), glow: GLOW });
      credit(ctx, ROMAN_CREDIT); } }) });
  function tBunch() { return T('bunch'); }

  // H. The black hole at the center (illustration)
  shots.push({ t0: tSome - 0.1, t1: tBetter - 0.1, build: async () => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(38, W / H, 0.02, 3000);
    const S = await bhSky(); scene.add(S.mesh); S.uni.diskAmt.value = 1; S.uni.diskGain.value = 0.32; S.uni.glow.value = 0.15; S.uni.dense.value = 1; S.uni.milky.value = 1.2;
    S.uni.nrm.value.set(0.1, 1, 0.3).normalize();
    return { scene, camera: cam, bloom: [0.7, 0.55, 0.78],
      update(lt, dur) { const k = ease(lt / dur); cam.position.set(0, 0, 0); cam.lookAt(0, lerp(0.02, 0, k), -1); S.uni.sc.value = lerp(0.006, 0.012, k); S.uni.t.value = lt; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Sagittarius A*', W / 2, 470, ramp(t, tBH, tBH + 0.3), { size: 42, sub: 'the black hole at the center' });
        bigText(ctx, '4 MILLION SUNS', W / 2, 1150, { size: 112, color: GOLD, alpha: ramp(t, t4m, t4m + 0.2), pop: pop(t, t4m), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // I. Coronagraph: block a star's glare, faint planets appear (illustration)
  shots.push({ t0: tBetter - 0.1, t1: tWarm - 0.1, build: async () => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(34, W / H, 0.05, 2000);
    const S = await bhSky(); S.uni.lens.value = 0; S.uni.gain.value = 0.55; scene.add(S.mesh);
    const star = glowSprite(9, 'rgba(255,255,255,1)', 'rgba(170,200,255,0.55)'); scene.add(star);
    const spikes = glowSprite(1, 'rgba(255,255,255,0.9)', 'rgba(200,220,255,0.2)'); spikes.scale.set(26, 0.35, 1); scene.add(spikes);
    const spikes2 = spikes.clone(); spikes2.material = spikes.material.clone(); spikes2.material.rotation = Math.PI / 2; scene.add(spikes2);
    const light = new THREE.PointLight(0xfff0dd, 60, 0, 1.2); scene.add(light);
    const planets = [[1.6, 0.9, 0.18, 0xd8a070], [-1.9, -1.3, 0.24, 0x88aadd], [0.9, -2.7, 0.14, 0xc8c0b0]].map(([x, y, r, c]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })); m.position.set(x, y, 0); scene.add(m);
      const gl = glowSprite(r * 5, 'rgba(255,240,220,0.9)', 'rgba(255,200,150,0.2)'); gl.position.copy(m.position); scene.add(gl); return { m, gl }; });
    return { scene, camera: cam, bloom: [0.9, 0.6, 0.6],
      update(lt, dur) { const t = lt + tBetter - 0.1; const k = ease(lt / dur); cam.position.set(0, 0, lerp(17, 14, k)); cam.lookAt(0, -0.6, 0);
        const block = ramp(t, tBlocked + 0.2, tBlocked + 1.0);
        star.material.opacity = 1 - 0.97 * block; spikes.material.opacity = spikes2.material.opacity = 1 - block; star.scale.setScalar(lerp(9, 2.5, block));
        const show = ramp(t, tPlanets - 0.2, tPlanets + 0.5);
        planets.forEach((p, i) => { p.gl.material.opacity = 0.12 + 0.7 * show; p.m.material.opacity = 1; p.m.position.applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.0006 * (i + 1)); p.gl.position.copy(p.m.position); }); },
      overlay(ctx, lt, dur, t) {
        const c = project(new THREE.Vector3(0, 0, 0), cam); const block = ramp(t, tBlocked + 0.2, tBlocked + 1.0);
        if (block > 0.01) { ctx.save(); ctx.globalAlpha = block; const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 120); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,0.98)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, 120, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(255,216,77,0.7)'; ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y, 92, 0, 7); ctx.stroke(); ctx.restore(); }
        tag(ctx, 'Coronagraph', W / 2, 470, ramp(t, tBlocked, tBlocked + 0.3), { size: 42, sub: 'blocks the star’s glare' });
        const show = ramp(t, tPlanets, tPlanets + 0.4);
        planets.forEach((p) => { const q = project(p.m.position, cam); ctx.save(); ctx.globalAlpha = show; ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x, q.y, 34, 0, 7); ctx.stroke(); ctx.restore(); });
        bigText(ctx, 'MILLIONS OF TIMES FAINTER', W / 2, 1180, { size: 78, color: GOLD, alpha: ramp(t, tFaint - 0.6, tFaint - 0.3), pop: pop(t, tFaint - 0.6), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // J. Roman at L2, Earth and Moon far away — "real science starts next month"
  shots.push({ t0: tWarm - 0.1, t1: tMap - 0.15, build: async () => {
    const o = await romanShot({ fov: 32, sunDir: new THREE.Vector3(-0.3, 0.25, -1).normalize() });
    const e = await E.earth({ radius: 1.6 }); e.position.set(-14, 7, -60); o.scene.add(e);
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.45, 0.86], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); o.cam.position.set(lerp(9, 12, k), lerp(-2, 1, k), lerp(19, 22, k)); o.cam.lookAt(lerp(-1, -2, k), 4.5, -6); e.rotation.y = lt * 0.03; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'JUST THE WARM-UP', W / 2, 1120, { size: 100, color: '#fff', alpha: ramp(t, tWarm + 0.3, tWarm + 0.5) * (1 - ramp(t, tReal - 0.2, tReal)), pop: pop(t, tWarm + 0.3) });
        bigText(ctx, 'SCIENCE STARTS', W / 2, 1080, { size: 96, color: '#fff', alpha: ramp(t, tReal, tReal + 0.2), pop: pop(t, tReal) });
        bigText(ctx, 'JANUARY 2027', W / 2, 1190, { size: 104, color: GOLD, alpha: ramp(t, tReal + 0.5, tReal + 0.7), pop: pop(t, tReal + 0.5), glow: GLOW });
        tag(ctx, '5-year main mission', W / 2, 470, ramp(t, tOver, tOver + 0.3), { size: 36 });
        credit(ctx, 'Illustration'); } };
  } });

  // K. Hundreds of millions of galaxies — real Abell 3128 image
  shots.push({ t0: tMap - 0.15, t1: tThousands - 0.15, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.abell, ctx, ease(lt / dur), { fx: 1300, fy: 700, z0: 1.0, z1: 1.18 });
      shade(ctx, 980, 1300, 0.6);
      bigText(ctx, 'HUNDREDS OF MILLIONS', W / 2, 1090, { size: 92, color: GOLD, alpha: ramp(t, tMap, tMap + 0.2), pop: pop(t, tMap), glow: GLOW });
      bigText(ctx, 'OF GALAXIES', W / 2, 1195, { size: 92, color: '#fff', alpha: ramp(t, tMap + 0.4, tMap + 0.6), pop: pop(t, tMap + 0.4) });
      tag(ctx, 'Galaxy cluster Abell 3128', W / 2, 470, ramp(t, tMap - 0.1, tMap + 0.2), { size: 34, sub: '800+ million light-years away' });
      credit(ctx, ROMAN_CREDIT); } }) });

  // L. Thousands of new planets — real Orion Nebula image (young stars + planet-forming disks)
  shots.push({ t0: tThousands - 0.15, t1: tOne - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.orion, ctx, ease(lt / dur), { fx: 1250, fy: 760, z0: 1.05, z1: 1.25 });
      shade(ctx, 980, 1300, 0.6);
      bigText(ctx, 'THOUSANDS OF', W / 2, 1090, { size: 96, color: '#fff', alpha: ramp(t, tThousands, tThousands + 0.2), pop: pop(t, tThousands) });
      bigText(ctx, 'NEW PLANETS', W / 2, 1195, { size: 104, color: GOLD, alpha: ramp(t, tThousands + 0.5, tThousands + 0.7), pop: pop(t, tThousands + 0.5), glow: GLOW });
      tag(ctx, 'Orion Nebula · seen by Roman', W / 2, 470, ramp(t, tThousands - 0.1, tThousands + 0.2), { size: 34 });
      credit(ctx, ROMAN_CREDIT); } }) });

  // M. Ending: the Carina Nebula (real), slow push, the "teary" quote
  shots.push({ t0: tOne - 0.1, t1: tEnd, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.carina, ctx, ease(lt / dur), { fx: 1200, fy: 650, z0: 1.0, z1: 1.16 });
      tag(ctx, 'Carina Nebula · seen by Roman', W / 2, 470, ramp(t, tOne, tOne + 0.3), { size: 34, sub: '~2.5 million stars in one image' });
      label(ctx, '“I got a bit teary.”', W / 2, 1130, { size: 46, alpha: ramp(t, tTeary - 0.2, tTeary + 0.1), sub: 'Dominic Benford · Roman program scientist', subColor: '#cfd9ff' });
      credit(ctx, ROMAN_CREDIT); } }) });

  return { duration: tEnd, shots, captions: caps, hook: "NASA's newest telescope\n*just opened its eyes*", xfade: 0.3 };
}
