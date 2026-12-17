import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as J from './jup_kit.js';
import { starBg, arrow } from './dec9b_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, ring, photo, photoCard } = K;
export const CAPS = 'europa_clipper';

// "NASA's spacecraft just looked back at Earth" (Dec 16). Europa Clipper Earth gravity assist Dec 3, 2026 (2,006 mi up), real Earth images
// released Dec 9 (E-THEMIS thermal infrared; star-tracker crescent). ~100 ft (30.5 m) solar-array span vs a 94 ft basketball court.
// Jupiter April 2030, 49 Europa flybys, ~1.8 billion miles. Spacecraft model built in Blender (blender_clipper.py).
const BOXES = [0];

export async function config(caps) {
  const T = K.finder(caps);
  const tCalled = T("it's called"), tLaunch = T('it launched'), tDec = T('and on december'), tFly = T('flying past'), t2000 = T('2,000'), tWhy = T('so why'), tSteal = T('to steal'),
    tGrav = T("earth's gravity"), tFuel = T('so it saves'), tSnap = T('and while it'), tHeat = T('its heat-sensing'), tSA = T('south america'), tWA = T('west africa'), tAnt = T('antarctica'),
    tStar = T('and one of'), tCres = T('crescent'), tThing = T("but here's the thing"), tPract = T('practice'), tBecause = T('because this'), tHuge = T('huge'), tPanels = T('with its solar'),
    t100 = T('hundred feet'), tCourt = T("that's longer"), t2030 = T('in 2030'), t49 = T("then it'll"), tFlybys = T('49'), tMoon = T('and that is'), tOcean = T('hides a giant'), tAll = T('all in'),
    tBil = T('1.8'), tSo = T('so that picture'), tWave = T('waving'), tFollow = T('follow'), tEnd = caps[caps.length - 1].t1 + 0.4;
  BOXES.push(...[tCalled, t2000 + 0.2, tHeat + 0.3, tStar + 0.4, t100, tMoon].map((x) => +x.toFixed(3)));
  const IM = { ir: await E.img('tex/real/clipper_ethemis.jpg'), cres: await E.img('tex/real/clipper_crescent.jpg') };
  const shots = [];
  const CLIP = 'assets/europa_clipper.glb';

  // Clipper near Earth: Earth (radius 3000) far below, craft at the origin (1 unit = 1 m, ~30 m span)
  async function nearEarth({ sunDir = V(0.45, 0.35, 0.82).normalize(), earthPos = V(0, -4000, -3400), fov = 34, hi = false } = {}) {
    const o = await K.orbitScene(CLIP, { sunDir, earthR: 3000, earthY: 0, fov, hi });
    o.e = o.earth; o.e.position.copy(earthPos); return o;
  }

  // A. Hook: Europa Clipper swinging past Earth
  shots.push({ t0: 0, t1: tLaunch - 0.1, build: async () => {
    const o = await nearEarth(); const c = o.cam;
    return { scene: o.scene, camera: c, bloom: [0.3, 0.4, 0.92], exposure: 0.82,
      update(lt, dur, t) { const k = ease(lt / dur); const a = lerp(-0.35, 0.15, k); c.position.set(Math.sin(a) * 52, lerp(14, 8, k), Math.cos(a) * 52); c.lookAt(0, lerp(-6, -2, k), 0);
        o.g.rotation.set(0.25, lt * 0.05 + 0.4, 0.1); o.e.rotation.y = 1.0 + t * 0.004; },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Europa Clipper', W / 2, 1180, ramp(t, tCalled, tCalled + 0.3), { size: 44, sub: 'NASA', pop: pop(t, tCalled) }); credit(ctx, 'Illustration'); } };
  } });

  // B. Launched 2024; Dec 3 flew past Earth just over 2,000 miles up
  shots.push({ t0: tLaunch - 0.1, t1: tWhy - 0.1, build: async () => {
    const o = await nearEarth({ earthPos: V(-600, -4200, -3800), fov: 40 }); const c = o.cam; c.fov = 40; c.updateProjectionMatrix();
    return { scene: o.scene, camera: c, bloom: [0.3, 0.4, 0.92], exposure: 0.82,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-30, 10, k), lerp(-4, 6, k), lerp(70, 60, k)); c.lookAt(lerp(-4, 2, k), lerp(-14, -10, k), 0); o.g.rotation.set(0.1, 1.2 + lt * 0.04, 0.05); o.e.rotation.y = 1.2 + t * 0.004; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Launched 2024', W / 2, 1180, ramp(t, tLaunch + 0.2, tLaunch + 0.5) * (1 - ramp(t, tDec - 0.3, tDec - 0.1)), { size: 42 });
        bigText(ctx, 'DEC 3, 2026', W / 2, 330, { size: 120, color: GOLD, alpha: ramp(t, tDec + 0.2, tDec + 0.4), pop: pop(t, tDec + 0.2), glow: GLOW });
        tag(ctx, '2,006 miles up', W / 2, 460, ramp(t, t2000 + 0.2, t2000 + 0.5), { size: 44, sub: 'just over 2,000 miles above Earth', pop: pop(t, t2000 + 0.2) });
        credit(ctx, 'Illustration'); } };
  } });

  // C. Why come back? Gravity assist: the path bends around Earth and the craft leaves faster
  shots.push({ t0: tWhy - 0.1, t1: tSnap - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(await E.starfield(4000, 0.45));
    const sunDir = V(0.8, 0.2, 0.55).normalize();
    const e = await E.earth({ radius: 6, hi: false }); e.userData.uni.sunDir.value.copy(sunDir); e.rotation.set(0.3, 2.2, 0); scene.add(e);
    const g = await E.gltf(CLIP); const craft = new THREE.Group(); craft.add(g); g.scale.setScalar(0.22); scene.add(craft);
    J.sunLight(scene, sunDir, 3.2);
    // hyperbolic-looking path in the x-z plane, perigee on the sunlit side
    const pathPt = (u) => { const a = u * 2.6 - 1.3; return V(Math.sinh(a) * 7.0, 0, 9.4 - Math.cosh(a) * 0.0 - 0.9 * Math.cosh(a) * 0 ).add(V(0, 0, 0)).setZ(9.4 - (Math.cosh(a) - 1) * 9.0); };
    const pts = Array.from({ length: 120 }, (_, i) => pathPt(i / 119));
    const c = K.cam(36, 0.1, 9000);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.75], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-6, 2, k), lerp(46, 40, k), lerp(26, 22, k)); c.lookAt(0, 0, 2); e.rotation.y = 2.2 + t * 0.02;
        const u = clamp((t - tWhy) / (tFuel + 1.2 - tWhy)); craft.position.copy(pathPt(u)); const d = pathPt(Math.min(1, u + 0.01)).sub(pathPt(u)); craft.lookAt(craft.position.clone().add(d)); craft.rotateX(Math.PI / 2); },
      overlay(ctx, lt, dur, t) {
        const u = clamp((t - tWhy) / (tFuel + 1.2 - tWhy));
        ctx.save(); ctx.strokeStyle = 'rgba(255,216,77,0.9)'; ctx.lineWidth = 5; ctx.setLineDash([12, 10]); ctx.shadowColor = GOLD; ctx.shadowBlur = 10; ctx.beginPath();
        pts.forEach((p, i) => { if (i / 119 > u + 0.02) return; const q = project(p, c); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke(); ctx.restore();
        const pe = project(V(0, 0, 0), c); tag(ctx, 'Earth', pe.x, pe.y + 170, 1, { size: 32 });
        const pc = project(craft.position, c); ring(ctx, pc, 34, ramp(t, tWhy + 0.3, tWhy + 0.6), GOLD); tag(ctx, 'Europa Clipper', pc.x, pc.y - 70, ramp(t, tWhy + 0.4, tWhy + 0.7) * (1 - ramp(t, tSteal + 1.5, tSteal + 1.8)), { size: 26 });
        bigText(ctx, 'STEAL A LITTLE SPEED', W / 2, 330, { size: 96, color: GOLD, alpha: ramp(t, tSteal, tSteal + 0.2) * (1 - ramp(t, tGrav - 0.2, tGrav)), pop: pop(t, tSteal), glow: GLOW });
        tag(ctx, "Earth's gravity flings it outward", W / 2, 330, ramp(t, tGrav, tGrav + 0.3) * (1 - ramp(t, tFuel - 0.2, tFuel)), { size: 38 });
        bigText(ctx, 'SAVES FUEL', W / 2, 330, { size: 120, color: GOLD, alpha: ramp(t, tFuel, tFuel + 0.2), pop: pop(t, tFuel), glow: GLOW });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // D. Real image: E-THEMIS thermal infrared view of Earth
  shots.push({ t0: tSnap - 0.1, t1: tStar - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { starBg(ctx, 11); const k = ease(lt / dur); const r = photoCard(IM.ir, ctx, k, { y: 860, w: 980 });
      tag(ctx, "Europa Clipper's real photo", W / 2, r.y0 - 70, ramp(t, tSnap + 0.2, tSnap + 0.5), { size: 38 });
      tag(ctx, 'Heat-sensing camera', W / 2, r.y0 + r.h + 70, ramp(t, tHeat + 0.3, tHeat + 0.6), { size: 36, sub: 'thermal infrared · Dec 2026', pop: pop(t, tHeat + 0.3) });
      credit(ctx, 'Real image · NASA/JPL-Caltech/ASU'); } }) });

  // E. Real image: star camera's thin crescent Earth
  shots.push({ t0: tStar - 0.1, t1: tThing - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { starBg(ctx, 12); const k = ease(lt / dur); const r = photoCard(IM.cres, ctx, k, { y: 860, w: 980 });
      tag(ctx, 'Star camera', W / 2, r.y0 - 70, ramp(t, tStar + 0.4, tStar + 0.7), { size: 38, sub: 'a thin crescent Earth · real image', pop: pop(t, tStar + 0.4) });
      credit(ctx, 'Real image · NASA/JPL-Caltech'); } }) });

  // F. Just practice: Clipper leaving, Earth behind
  shots.push({ t0: tThing - 0.1, t1: tPanels - 0.1, build: async () => {
    const o = await nearEarth({ sunDir: V(0.6, 0.35, 0.7).normalize(), earthPos: V(300, -3900, -5200), hi: true }); const c = o.cam;
    return { scene: o.scene, camera: c, bloom: [0.3, 0.4, 0.92], exposure: 0.82,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(18, 6, k), lerp(2, 10, k), lerp(36, 46, k)); c.lookAt(0, lerp(-3, -6, k), 0); o.g.rotation.set(-0.2, 2.6 + lt * 0.05, 0.15); o.e.rotation.y = 2.0 + t * 0.004; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'PRACTICE', W / 2, 330, { size: 140, color: GOLD, alpha: ramp(t, tPract - 0.1, tPract + 0.1) * (1 - ramp(t, tBecause - 0.2, tBecause)), pop: pop(t, tPract - 0.1), glow: GLOW });
        bigText(ctx, "IT'S HUGE", W / 2, 330, { size: 140, color: '#fff', alpha: ramp(t, tHuge - 0.1, tHuge + 0.1), pop: pop(t, tHuge - 0.1) });
        credit(ctx, 'Illustration'); } };
  } });

  // G. ~100 ft wide vs a 94 ft basketball court (model standing on the court, to scale)
  shots.push({ t0: tPanels - 0.1, t1: t2030 - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05060a); scene.fog = new THREE.Fog(0x05060a, 60, 160);
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1090; const x = cv.getContext('2d');
    const wg = x.createLinearGradient(0, 0, 0, 1090); wg.addColorStop(0, '#c98d52'); wg.addColorStop(1, '#b97c45'); x.fillStyle = wg; x.fillRect(0, 0, 2048, 1090);
    const r = E.rng(5); for (let i = 0; i < 1090; i += 14) { x.fillStyle = `rgba(${90 + r() * 40},${50 + r() * 25},20,${0.08 + r() * 0.08})`; x.fillRect(0, i, 2048, 2); for (let j = 0; j < 12; j++) { x.fillStyle = 'rgba(60,30,10,0.12)'; x.fillRect(r() * 2048, i, 2, 14); } }
    x.strokeStyle = '#f4f1ea'; x.lineWidth = 7; const s = 2048 / 28.65;
    x.strokeRect(4, 4, 2040, 1082); x.beginPath(); x.moveTo(1024, 0); x.lineTo(1024, 1090); x.stroke(); x.beginPath(); x.arc(1024, 545, 1.8 * s, 0, 7); x.stroke();
    for (const side of [0, 1]) { const bx = side ? 2048 : 0, dir = side ? -1 : 1; x.fillStyle = 'rgba(150,40,30,0.55)'; x.fillRect(side ? bx - 5.8 * s : bx, 545 - 2.44 * s, 5.8 * s, 4.88 * s); x.strokeRect(side ? bx - 5.8 * s : bx, 545 - 2.44 * s, 5.8 * s, 4.88 * s);
      x.beginPath(); x.arc(bx + dir * 1.6 * s, 545, 7.24 * s, -Math.PI / 2 + (side ? Math.PI : 0) + (side ? 0.38 : 0.38), Math.PI / 2 + (side ? Math.PI : 0) - 0.38); x.stroke(); }
    const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8;
    const court = new THREE.Mesh(new THREE.PlaneGeometry(28.65, 15.24), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.35, metalness: 0 })); court.rotation.x = -Math.PI / 2; court.receiveShadow = true; scene.add(court);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; floor.receiveShadow = true; scene.add(floor);
    const g = await E.gltf(CLIP); g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const piv = new THREE.Group(); piv.add(g); g.rotation.y = Math.PI / 2; scene.add(piv); // wings along the court's length
    const bb = new THREE.Box3().setFromObject(piv); piv.position.y = -bb.min.y; // engine nozzles rest on the floor
    const span = new THREE.Box3().setFromObject(piv).getSize(V(0, 0, 0));
    scene.add(new THREE.HemisphereLight(0xbfc8e0, 0x201810, 0.6));
    const key = new THREE.DirectionalLight(0xfff1dc, 2.0); key.position.set(18, 30, 14); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 100 }); scene.add(key);
    for (const sx of [-12, 0, 12]) { const sp = new THREE.SpotLight(0xffe8c8, 60, 60, 0.6, 0.6, 1.5); sp.position.set(sx, 20, 0); sp.target.position.set(sx, 0, 0); scene.add(sp); scene.add(sp.target); }
    const c = K.cam(46, 0.1, 2000);
    return { scene, camera: c, bloom: [0.3, 0.4, 0.9], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-3, 3, k), lerp(58, 62, k), lerp(44, 40, k)); c.lookAt(0, 0, 1.5); },
      overlay(ctx, lt, dur, t) {
        const a = project(V(-span.x / 2, 6.5, -6), c), b = project(V(span.x / 2, 6.5, -6), c); const al = ramp(t, t100 - 0.2, t100 + 0.2);
        E.line(ctx, a, b, { color: GOLD, width: 5, alpha: al, prog: ease((t - t100 + 0.2) / 0.6) }); tag(ctx, '~100 ft (30.5 m) wide', W / 2, Math.min(a.y, b.y) - 70, al, { size: 40, pop: pop(t, t100) });
        const c1 = project(V(-14.3, 0, 9.5), c), c2 = project(V(14.3, 0, 9.5), c); const al2 = ramp(t, tCourt + 0.4, tCourt + 0.8);
        E.line(ctx, c1, c2, { color: '#fff', width: 4, alpha: al2, prog: ease((t - tCourt - 0.4) / 0.6) }); tag(ctx, 'basketball court · 94 ft', (c1.x + c2.x) / 2, Math.max(c1.y, c2.y) + 60, al2, { size: 32 });
        credit(ctx, 'Illustration · to scale'); } };
  } });

  // H. 2030: Jupiter, then 49 Europa flybys
  shots.push({ t0: t2030 - 0.1, t1: tMoon - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(await E.starfield(4000, 0.45));
    const L = V(-0.6, 0.15, 0.8).normalize();
    const j = await J.jupiter(30, { L }); j.position.set(-30, 10, -90); scene.add(j);
    const eu = await J.moon(3, 'tex/europa.jpg', { tint: 0xfff6ea }); eu.position.set(6, -6, -10); scene.add(eu);
    const g = await E.gltf(CLIP); const craft = new THREE.Group(); craft.add(g); g.scale.setScalar(0.09); scene.add(craft);
    J.sunLight(scene, L, 3.2); scene.add(new THREE.HemisphereLight(0x8090b0, 0x101018, 0.3));
    const c = K.cam(38, 0.1, 9000);
    return { scene, camera: c, bloom: [0.4, 0.45, 0.85], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(4, 8, k), lerp(-2, -3, k), lerp(16, 12, k)); c.lookAt(lerp(2, 5, k), lerp(-2, -5, k), -10); j.userData.uni.rot.value = t * 0.003; eu.rotation.y = t * 0.05;
        const a = t * 0.35; craft.position.set(6 + Math.cos(a) * 5.5, -5 + Math.sin(a) * 1.0, -8 + Math.abs(Math.sin(a)) * 5.0); craft.rotation.set(0.3, -a, 0.2); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '2030', W / 2, 330, { size: 150, color: GOLD, alpha: ramp(t, t2030, t2030 + 0.2) * (1 - ramp(t, t49 - 0.2, t49)), pop: pop(t, t2030), glow: GLOW });
        tag(ctx, 'arrives at Jupiter', W / 2, 460, ramp(t, t2030 + 0.4, t2030 + 0.7) * (1 - ramp(t, t49 - 0.2, t49)), { size: 36 });
        bigText(ctx, '49 FLYBYS', W / 2, 330, { size: 140, color: GOLD, alpha: ramp(t, tFlybys - 0.1, tFlybys + 0.1), pop: pop(t, tFlybys - 0.1), glow: GLOW });
        const pe = project(eu.position, c); tag(ctx, 'Europa', pe.x, pe.y - 230, ramp(t, t49, t49 + 0.3), { size: 34 });
        const pc = project(craft.position, c); ring(ctx, pc, 30, ramp(t, t49, t49 + 0.3), GOLD);
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // I. Europa cut open: ice shell over a hidden ocean (what scientists think is there)
  shots.push({ t0: tMoon - 0.1, t1: tAll - 0.1, build: async () => {
    E.renderer.localClippingEnabled = true;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(await E.starfield(4000, 0.45));
    const planes = [new THREE.Plane(V(-1, 0, 0), 0), new THREE.Plane(V(0, 0, -1), 0)];
    const t1 = await E.tex('tex/europa.jpg');
    const shell = new THREE.Mesh(new THREE.SphereGeometry(10, 128, 96), new THREE.MeshStandardMaterial({ map: t1, color: 0xfff6ea, roughness: 0.85, bumpMap: t1, bumpScale: 0.03, clippingPlanes: planes, clipIntersection: true, side: THREE.DoubleSide }));
    const ice = new THREE.Mesh(new THREE.SphereGeometry(9.6, 96, 64), new THREE.MeshStandardMaterial({ color: 0xcfe6f2, roughness: 0.6, clippingPlanes: planes, clipIntersection: true, side: THREE.BackSide }));
    const ocean = new THREE.Mesh(new THREE.SphereGeometry(9.0, 96, 64), new THREE.MeshStandardMaterial({ color: 0x0f4fa8, roughness: 0.2, metalness: 0.1, emissive: 0x06224d, emissiveIntensity: 0.6, clippingPlanes: planes, clipIntersection: true, side: THREE.DoubleSide }));
    const rock = new THREE.Mesh(new THREE.SphereGeometry(7.4, 96, 64), new THREE.MeshStandardMaterial({ color: 0x6b5a4c, roughness: 0.95 }));
    // flat cut faces (quarter wedge) so the layers read clearly
    const g = new THREE.Group(); g.add(shell, ice, ocean, rock);
    const face = (rot) => { const fg = new THREE.Group(); const mk = (r0, r1, col, em = 0x000000) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 96, 1, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7, side: THREE.DoubleSide, emissive: em, emissiveIntensity: 0.5 })); fg.add(m); };
      mk(9.0, 10.0, 0xdcecf5); mk(7.4, 9.0, 0x1a5fc0, 0x0a2c6a); mk(0.01, 7.4, 0x6b5a4c); fg.rotation.copy(rot); g.add(fg); };
    face(new THREE.Euler(0, 0, 0)); face(new THREE.Euler(0, -Math.PI / 2, 0));
    scene.add(g); J.sunLight(scene, V(0.7, 0.4, 0.6).normalize(), 3.0); scene.add(new THREE.HemisphereLight(0x8090b0, 0x101018, 0.4));
    const c = K.cam(36, 0.1, 9000);
    return { scene, camera: c, bloom: [0.35, 0.45, 0.85], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); g.rotation.y = lerp(-0.2, 0.25, k) - 0.8; c.position.set(lerp(30, 26, k), lerp(16, 12, k), lerp(40, 36, k)); c.lookAt(0, 0, 0); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Europa', W / 2, 330, ramp(t, tMoon, tMoon + 0.3), { size: 44, sub: "Jupiter's icy moon" });
        tag(ctx, 'ice shell', 260, 1150, ramp(t, tOcean - 0.2, tOcean + 0.1), { size: 32 });
        tag(ctx, 'hidden ocean?', W - 260, 1150, ramp(t, tOcean + 0.2, tOcean + 0.5), { size: 32, sub: 'what scientists think' });
        credit(ctx, 'Illustration · cutaway'); } };
  } });

  // J. The trip: about 1.8 billion miles (simplified path: launch 2024, Mars flyby 2025, Earth flyby 2026, Jupiter 2030)
  shots.push({ t0: tAll - 0.1, t1: tSo - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { starBg(ctx, 21); const cx = W / 2, cy = 860, s = 82;
      const orbit = (r, col) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(cx, cy, r * s, 0, 7); ctx.stroke(); ctx.restore(); };
      orbit(1, '#5aa8ff'); orbit(1.52, '#ff8a50'); orbit(5.2, '#e8c9a0');
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 34); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ffd27a'); g.addColorStop(1, 'rgba(255,180,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, 7); ctx.fill();
      const P = (r, a) => ({ x: cx + Math.cos(a) * r * s, y: cy - Math.sin(a) * r * s });
      const way = [[1, 1.2], [1.25, 2.4], [1.52, 3.4], [1.3, 4.6], [1, 5.9], [2.2, 7.0], [3.8, 7.7], [5.2, 8.3]];
      const pts = []; for (let i = 0; i < way.length - 1; i++) for (let k = 0; k < 20; k++) { const u = k / 20; const r = lerp(way[i][0], way[i + 1][0], u), a = lerp(way[i][1], way[i + 1][1], u); pts.push(P(r, a)); }
      pts.push(P(...way[way.length - 1]));
      const prog = ease(clamp((t - tAll) / 2.6));
      ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.shadowColor = GOLD; ctx.shadowBlur = 12; ctx.beginPath(); pts.forEach((p, i) => { if (i / (pts.length - 1) > prog) return; i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.stroke(); ctx.restore();
      const dotAt = (p, col, r) => { ctx.save(); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); ctx.restore(); };
      dotAt(P(1, 5.9), '#5aa8ff', 13); dotAt(P(1.52, 3.4), '#ff8a50', 11); dotAt(P(5.2, 8.3), '#e8c9a0', 22);
      tag(ctx, 'Earth flyby · 2026', P(1, 5.9).x + 40, P(1, 5.9).y + 60, ramp(t, tAll + 1.4, tAll + 1.7), { size: 26 });
      tag(ctx, 'Mars flyby · 2025', P(1.52, 3.4).x - 30, P(1.52, 3.4).y - 50, ramp(t, tAll + 0.8, tAll + 1.1), { size: 26 });
      tag(ctx, 'Jupiter · 2030', P(5.2, 8.3).x, P(5.2, 8.3).y + 60, ramp(t, tAll + 2.4, tAll + 2.7), { size: 28 });
      bigText(ctx, '1.8 BILLION MILES', W / 2, 330, { size: 108, color: GOLD, alpha: ramp(t, tBil - 0.1, tBil + 0.1), pop: pop(t, tBil - 0.1), glow: GLOW });
      credit(ctx, 'Illustration · simplified path, not to scale'); } }) });

  // K. That picture of Earth: waving goodbye (real crescent again, slow pull-away)
  shots.push({ t0: tSo - 0.1, t1: tFollow - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { starBg(ctx, 12); const k = ease(lt / dur); photoCard(IM.cres, ctx, 1 - k, { y: 860, w: lerp(980, 820, k), z0: 1.0, z1: 1.0 });
      bigText(ctx, 'WAVING GOODBYE', W / 2, 330, { size: 116, color: GOLD, alpha: ramp(t, tWave - 0.1, tWave + 0.1), pop: pop(t, tWave - 0.1), glow: GLOW });
      credit(ctx, 'Real image · NASA/JPL-Caltech'); } }) });

  // L. Ending: Clipper heading out toward Jupiter
  shots.push({ t0: tFollow - 0.1, t1: tEnd, build: async () => {
    const o = await nearEarth({ sunDir: V(0.5, 0.25, 0.8).normalize(), earthPos: V(2200, -2400, -7200) }); const c = o.cam;
    return { scene: o.scene, camera: c, bloom: [0.3, 0.4, 0.92], exposure: 0.82,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-22, -30, k), lerp(6, 4, k), lerp(28, 44, k)); c.lookAt(0, 0, 0); o.g.rotation.set(0.1, 0.8 + lt * 0.04, 0.05); o.e.rotation.y = 2.4 + t * 0.004; },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Next stop: Jupiter', W / 2, 1180, ramp(t, tFollow + 0.4, tFollow + 0.7), { size: 38 }); credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: "NASA's spacecraft\n*looked back at Earth*", xfade: 0.3 };
}
