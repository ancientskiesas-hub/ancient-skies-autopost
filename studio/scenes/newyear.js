import * as E from '../engine.js';
import { finder, ll } from './common.js';
import { cloudyEarth } from './orbit_kit.js';
import { galaxyPoints, galaxyGlow } from './bh_kit.js';
import { W, H, GOLD, V, tag, pop, cam, fadeIn, fade, small, sky, glb, sunLight, sun3d, streaks, fireworks, trail, glowSprite, spaceEnv } from './short_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'newyear';
// "You'll Travel 185 Miles During the New Year's Countdown" (Dec 31 2026). Blender models: blender_newyear.py.
export async function config(caps) {
  const A = finder(caps), tEnd = caps[caps.length - 1].t1 + 0.2, shots = [], sfx = [], box = (t) => sfx.push(+t.toFixed(2));
  const t185 = A('185 miles'), tDrink = A("and you won't"), tEarth = A('earth is flying'), t67 = A('67,000'), tNY = A("that's new york"), tTwo = A('two minutes'), tWhy = A('so why'), tSmooth = A("because it's smooth"), tBumps = A('no bumps'), tBrakes = A('no brakes'), tAll = A('and everything'), tAdd = A('add it up'), t584 = A('584'), tLap = A('so congrats'), tFin = A('finished a lap'), tBut = A("but here's"), tNot = A("you're not back"), tSun = A('the sun is moving'), tHalf = A('close to half'), tSpot = A('so the spot'), t4 = A('4 billion'), tTrip = A('and one trip'), t230 = A('230'), tLast = A('last time'), tDino = A('the dinosaurs'), tHappy = A('have a happy'), tFollow = A('follow along');

  // rooftop + skyline. terrace floor at y = 60; ball on its tower 262 m away
  async function roof({ fire = null, dim = 1 } = {}) {
    const scene = new THREE.Scene(); const L = await sky(scene, 0.35); const city = await glb('ny_skyline', (o, n) => { o.castShadow = false; o.receiveShadow = false; if (/win/.test(n)) { o.material.emissiveIntensity = 0.34; o.material.color.multiplyScalar(0.05); } }); scene.add(city); const top = new THREE.Group(); top.position.y = 60; scene.add(top); top.add(await glb('ny_rooftop', (o, n) => { if (/glass|ice|champagne/.test(n)) { o.renderOrder = /champagne/.test(n) ? 1 : 2; o.material.depthWrite = false; o.material.envMapIntensity = 1.8; } if (/silver/.test(n)) { o.material.metalness = 0.55; o.material.roughness = 0.35; } }));
    const ball = await glb('ny_ball', (o, n) => { if (/crystal/.test(n)) o.material.emissiveIntensity *= 0.62; }); const bg = new THREE.Group(); bg.add(ball); bg.scale.setScalar(5.4); scene.add(bg); const halo = glowSprite(34, 'rgba(210,225,255,0.55)', 'rgba(160,150,255,0.16)'); scene.add(halo);
    scene.fog = new THREE.Fog(0x141b33, 240, 1000); const haze = new THREE.Mesh(new THREE.CylinderGeometry(900, 900, 420, 64, 1, true), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying float h; void main(){ h = position.y/420.+.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; void main(){ gl_FragColor = vec4(vec3(.34,.20,.26)*pow(clamp(1.-h, 0., 1.), 2.4)*.75, 1.); }' })); haze.position.y = 200; haze.renderOrder = -15; scene.add(haze);
    scene.environment = spaceEnv(V(0.3, 0.6, 0.7).normalize(), { fill: 0.55, renderer: E.renderer }); scene.environmentIntensity = 0.28 * dim;
    const k = new THREE.SpotLight(0xffc98a, 26 * dim, 12, 0.7, 0.8, 1.7); k.position.set(-1.0, 63.0, 1.5); k.target.position.set(0, 60.9, 0); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0005; k.shadow.camera.near = 0.3; k.shadow.camera.far = 8; scene.add(k, k.target);
    const b1 = new THREE.PointLight(0xffb066, 7 * dim, 7, 1.7); b1.position.set(0.9, 62.3, -0.9); scene.add(b1); const c = new THREE.PointLight(0xa9c2ff, 3.5, 7, 1.7); c.position.set(-0.3, 61.7, -1.1); scene.add(c); const m = new THREE.DirectionalLight(0x8ea6ff, 0.35); m.position.set(-40, 160, 60); scene.add(m);
    const set = (y, spin) => { bg.position.set(0, y, -262); halo.position.set(0, y, -258); ball.rotation.y = spin; }; const fw = fire ? fireworks(fire, { n: 190, size: 3.2 }) : null; if (fw) scene.add(fw);
    return { scene, top, set, fw, colour: c };
  }

  // ---------- A. Hook: ten seconds to midnight on the roof ----------
  shots.push({ t0: 0, t1: t185 - 0.55, build: async () => {
    const R = await roof(); const c = cam(60, 0.05, 2500);
    return { scene: R.scene, camera: c, bloom: [0.55, 0.55, 0.8], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); R.set(lerp(181, 168, lt / 8.75), lt * 0.9); c.position.set(lerp(0.5, 0.12, k), lerp(61.72, 61.55, k), lerp(1.95, 1.6, k)); c.lookAt(0, lerp(61.6, 61.9, k), -14); },
      overlay(ctx, lt, dur, t) { const n = Math.max(0, 10 - t); label(ctx, `0:${String(Math.ceil(n)).padStart(2, '0')}`, W / 2, 1235, { size: 78, color: GOLD, alpha: fadeIn(t, 0.1), pop: 1 + 0.1 * Math.exp(-((t % 1) * 9)), border: 'rgba(255,216,77,0.7)' }); } };
  } });
  box(0.05); box(0.1);
  // ---------- A2. 185 miles ----------
  shots.push({ t0: t185 - 0.55, t1: tDrink - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.6); const sun = V(0.9, 0.35, 0.1).normalize(); const e = await cloudyEarth({ radius: 5, sun, night: 1.3 }); e.rotation.set(0.45, 3.3, 0.1); scene.add(e); const st = streaks({ n: 700, R: 26, L: 90, len: 5, speed: 60, hole: 6.5 }); st.rotation.y = -1.15; scene.add(st); const c = cam(40);
    return { scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 1.05,
      update(lt, dur) { st.userData.update(lt); e.rotation.y = 3.3 + lt * 0.03; e.position.set(lerp(-1.2, 0.6, lt / dur), -0.6 + Math.sin(lt * 30) * 0.008, 0); c.position.set(0, 1.2, 19); c.lookAt(0, 0.1, 0); },
      overlay(ctx, lt, dur, t) { const v = Math.round(185 * easeOut((t - t185 + 0.35) / 1.1)); bigText(ctx, `${v} MILES`, W / 2, 1190, { size: 190, color: GOLD, alpha: fadeIn(t, t185 - 0.4), pop: pop(t, t185 - 0.4), glow: 'rgba(255,200,80,0.5)' }); tag(ctx, 'in 10 seconds', W / 2, 1035, fadeIn(t, t185 + 0.15), { size: 40, pop: pop(t, t185 + 0.15) }); } };
  } });
  box(t185 + 0.15);
  // ---------- A3. The drink doesn't spill ----------
  shots.push({ t0: tDrink - 0.1, t1: tEarth - 0.1, cut: true, build: async () => {
    const R = await roof({ dim: 0.95 }); const c = cam(30, 0.03, 2500); const N = 46, bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.00085, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.75, emissive: 0xfff0c8, emissiveIntensity: 0.5 }), N); bub.renderOrder = 3; R.top.add(bub); const r = E.rng(8), B = Array.from({ length: N }, () => [r() * 6.28, Math.sqrt(r()) * 0.015, r(), 0.25 + r() * 0.35]), M = new THREE.Matrix4();
    return { scene: R.scene, camera: c, bloom: [0.5, 0.55, 0.8], exposure: 1.1,
      update(lt, dur, t) { R.set(lerp(181, 168, t / 8.75), t * 0.9); B.forEach(([a, q, p, s], i) => { const f = (p + lt * s) % 1, y = lerp(0.105, 0.182, f), k = q * clamp(0.3 + f * 1.4); M.makeTranslation(Math.cos(a) * k, 0.921 + y, 0.22 + Math.sin(a) * k); bub.setMatrixAt(i, M); }); bub.instanceMatrix.needsUpdate = true; const k = ease(lt / dur); c.position.set(lerp(0.34, 0.22, k), 61.14, lerp(1.08, 0.92, k)); c.lookAt(0.0, 61.075, 0.2); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'zero spills', W / 2, 1210, fadeIn(t, tDrink + 1.0), { size: 48, color: GOLD, pop: pop(t, tDrink + 1.0) }); } };
  } });
  box(tDrink + 1.0);

  // ---------- B. 67,000 mph around the Sun ----------
  shots.push({ t0: tEarth - 0.1, t1: tNY - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.65); const S = await sun3d(5.2, { glow: 4.2 }); S.position.set(-7.5, 7.5, -34); scene.add(S); const sun = V(-0.55, 0.42, -0.35).normalize(); const e = await cloudyEarth({ radius: 2.2, sun: V(-0.75, 0.45, 0.35), night: 1.1 }); scene.add(e); const st = streaks({ n: 420, R: 24, L: 80, len: 4, speed: 46, hole: 4, axis: 'x', opacity: 0.55 }); scene.add(st);
    const cv = new THREE.CatmullRomCurve3([V(-30, 3.2, -22), V(-14, 0.4, -6), V(-5, -0.9, -0.6), V(0, -1, 0)]); const tr = trail(cv, 0.045, 0x7fb6ff); scene.add(tr); const c = cam(40);
    return { scene, camera: c, bloom: [0.7, 0.6, 0.72], exposure: 1.0,
      update(lt, dur) { S.userData.uni.time.value = lt; st.userData.update(-lt); e.position.set(0, -1, 0); e.rotation.set(0.35, lt * 0.12, 0.2); tr.userData.reveal(1); const k = ease(lt / dur); c.position.set(lerp(7, 3.5, k), lerp(1.8, 1.2, k), lerp(13.5, 15.5, k)); c.lookAt(-1.4, 0.9, -5); },
      overlay(ctx, lt, dur, t) { bigText(ctx, '67,000 MPH', W / 2, 1195, { size: 176, color: GOLD, alpha: fadeIn(t, t67 - 0.1), pop: pop(t, t67 - 0.1), glow: 'rgba(255,200,80,0.5)' }); small(ctx, 'Illustration · not to scale'); } };
  } });

  // ---------- C. New York to LA in about two minutes ----------
  shots.push({ t0: tNY - 0.1, t1: tWhy - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.6); const mid = ll(39, -98, 1); const e = await cloudyEarth({ radius: 5, sun: mid.clone().add(V(0.3, 0.5, 0)).normalize(), cloud: 0.35 }); scene.add(e); const a = ll(40.7, -74, 5.02), b = ll(34.05, -118.25, 5.02); const pts = []; for (let i = 0; i <= 40; i++) { const k = i / 40; pts.push(a.clone().lerp(b, k).normalize().multiplyScalar(5.02 + 0.55 * Math.sin(Math.PI * k))); } const cv = new THREE.CatmullRomCurve3(pts), tr = trail(cv, 0.022, 0xffd24a); scene.add(tr);
    for (const p of [a, b]) { const g = new THREE.Group(); const pin = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 24), new THREE.MeshStandardMaterial({ color: 0xff4a3a, roughness: 0.3, emissive: 0xff2a1a, emissiveIntensity: 0.5 })); const s = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 24), pin.material); pin.position.y = 0.24; s.position.y = 0.1; s.rotation.x = Math.PI; g.add(pin, s); g.position.copy(p); g.quaternion.setFromUnitVectors(V(0, 1, 0), p.clone().normalize()); scene.add(g); }
    const head = glowSprite(0.55, 'rgba(255,245,210,1)', 'rgba(255,190,70,0.5)'); scene.add(head); const L = new THREE.DirectionalLight(0xffffff, 3); L.position.copy(mid).multiplyScalar(20); scene.add(L); scene.add(new THREE.AmbientLight(0x8899bb, 0.8)); const c = cam(34); const c0 = mid.clone().multiplyScalar(19.5).add(V(0, -1.4, 0));
    return { scene, camera: c, bloom: [0.45, 0.5, 0.82], exposure: 1.0,
      update(lt, dur, t) { const k = ease((t - tNY - 0.15) / (tTwo + 0.3 - tNY)); tr.userData.reveal(k); head.position.copy(cv.getPointAt(clamp(k))); c.position.copy(c0).multiplyScalar(1 - 0.05 * lt / dur); c.up.set(0, 1, 0); c.lookAt(mid.clone().multiplyScalar(4.4)); st.k = k; },
      overlay(ctx, lt, dur, t) { const pa = project(a, c), pb = project(b, c); tag(ctx, 'New York', pa.x - 20, pa.y - 95, fadeIn(t, tNY + 0.1), { size: 38 }); tag(ctx, 'Los Angeles', pb.x + 60, pb.y + 78, fadeIn(t, tNY + 0.8), { size: 38 }); const s = Math.round(132 * st.k); bigText(ctx, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, W / 2, 430, { size: 210, color: GOLD, alpha: fadeIn(t, tNY + 0.2), glow: 'rgba(255,200,80,0.45)' }); tag(ctx, 'at Earth’s speed', W / 2, 585, fadeIn(t, tNY + 0.4), { size: 38 }); } };
  } });
  const st = { k: 0 }; box(tNY + 0.1); box(tNY + 0.8);

  // ---------- D. Why you can't feel it: the smoothest train ride ever ----------
  shots.push({ t0: tWhy - 0.1, t1: tAdd - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.8); const T = await glb('ny_train', (o, n) => { if (/glass|pane|champagne/.test(n)) { o.material.depthWrite = false; o.renderOrder = /champagne/.test(n) ? 1 : 2; o.material.envMapIntensity = 1.8; } if (/wall/.test(n)) o.material.side = THREE.DoubleSide; if (/pane/.test(n)) o.material = new THREE.MeshBasicMaterial({ color: 0xa8c8ff, transparent: true, opacity: 0.02, depthWrite: false }); if (/light/.test(n)) o.material.emissiveIntensity = 0.7; }); scene.add(T);
    const e = await cloudyEarth({ radius: 2.1, sun: V(-0.7, 0.4, 0.55), night: 0.8 }); e.position.set(1.3, 2.0, -15); scene.add(e); const s = streaks({ n: 900, R: 16, L: 90, len: 5, speed: 95, hole: 0, axis: 'x', opacity: 0.85 }); s.position.z = -20; scene.add(s);
    scene.environment = spaceEnv(V(0.3, 0.7, 0.6).normalize(), { fill: 0.6, renderer: E.renderer }); scene.environmentIntensity = 0.3; const k = new THREE.SpotLight(0xffe0b5, 9, 8, 0.9, 0.8, 1.6); k.position.set(-0.7, 2.3, 1.7); k.target.position.set(0, 0.8, 0.3); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0005; scene.add(k, k.target); const w = new THREE.PointLight(0x8fb4ff, 1.6, 4, 1.6); w.position.set(0, 1.35, 0.12); scene.add(w); const f = new THREE.PointLight(0xffd9a8, 1.6, 5, 1.6); f.position.set(0.9, 1.6, 1.8); scene.add(f); const c = cam(56, 0.05, 2000);
    return { scene, camera: c, bloom: [0.45, 0.5, 0.82], exposure: 1.05,
      update(lt, dur) { s.userData.update(lt); e.rotation.y = lt * 0.1; const q = ease(lt / dur); c.position.set(lerp(-0.35, 0.12, q), lerp(1.42, 1.28, q), lerp(2.7, 2.15, q)); c.lookAt(0, lerp(1.12, 1.08, q), 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'smooth', W / 2, 330, fade(t, tSmooth + 0.35, tBumps), { size: 54, color: GOLD, pop: pop(t, tSmooth + 0.35) }); tag(ctx, 'no bumps', W / 2 - 200, 330, fade(t, tBumps, tAll + 0.3), { size: 50, pop: pop(t, tBumps) }); tag(ctx, 'no brakes', W / 2 + 200, 330, fade(t, tBrakes, tAll + 0.3), { size: 50, pop: pop(t, tBrakes) }); tag(ctx, 'everything moves with you', W / 2, 330, fade(t, tAll + 0.5, tAdd - 0.1), { size: 48, color: GOLD, pop: pop(t, tAll + 0.5) }); } };
  } });
  box(tSmooth + 0.35); box(tBumps); box(tBrakes); box(tAll + 0.5);

  // ---------- E. One lap: 584 million miles ----------
  shots.push({ t0: tAdd - 0.1, t1: tBut - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.6); const S = await sun3d(1.25, { glow: 6 }); scene.add(S); const R = 6.2, a0 = Math.PI * 0.5; const cv = new THREE.CatmullRomCurve3(Array.from({ length: 129 }, (_, i) => { const a = a0 - i / 128 * Math.PI * 2; return V(Math.cos(a) * R, 0, Math.sin(a) * R); })); const tr = trail(cv, 0.05, 0xffd24a, 400); scene.add(tr); const ring = trail(cv, 0.018, 0x5f7fbf, 400); ring.material.opacity = 0.5; scene.add(ring);
    const e = await cloudyEarth({ radius: 0.62, sun: V(1, 0, 0) }); scene.add(e); const fl = await glb('ny_flag'); const fg = new THREE.Group(); fg.add(fl); fg.scale.setScalar(1.1); fg.position.set(0.72, -0.1, R - 0.3); scene.add(fg);
    sunLight(scene, V(0.3, 0.7, 0.8).normalize(), { k: 2.4, env: 0.6 }); const c = cam(40); const fw = fireworks([{ t: tFin + 0.1, p: [-2, 2.2, R - 1], c: 0xffc24a, s: 2.6 }, { t: tFin + 0.45, p: [2.4, 3.0, R - 2], c: 0x66b8ff, s: 2.4 }], { n: 130, size: 0.2, scale: 1 }); scene.add(fw); fw.children.forEach((m) => { m.material.size = 0.16; });
    return { scene, camera: c, bloom: [0.6, 0.55, 0.78], exposure: 1.0,
      update(lt, dur, t) { const k = ease((t - tAdd) / (tFin + 0.15 - tAdd)); tr.userData.reveal(k); const p = cv.getPointAt(clamp(k) % 1); e.position.copy(p); e.userData.uni.sunDir.value.copy(p).negate().normalize(); e.rotation.y = t * 1.2; S.userData.uni.time.value = lt; const z = ease((t - tLap + 0.4) / 1.3); c.position.set(lerp(0, 0.6, z), lerp(17.5, 3.6, z), lerp(15.5, 15.4, z)); c.lookAt(lerp(0, 0.75, z), lerp(0, 0.35, z), lerp(1.2, 3, z)); fw.userData.update(t); },
      overlay(ctx, lt, dur, t) { const a = fade(t, t584 - 0.1, tLap + 0.1); bigText(ctx, '584 MILLION', W / 2, 340, { size: 176, color: GOLD, alpha: a, pop: pop(t, t584 - 0.1), glow: 'rgba(255,200,80,0.5)' }); tag(ctx, 'miles in one year', W / 2, 475, a * fadeIn(t, t584 + 0.5), { size: 44, pop: pop(t, t584 + 0.5) }); bigText(ctx, 'LAP COMPLETE', W / 2, 340, { size: 150, color: '#fff', alpha: fadeIn(t, tFin), pop: pop(t, tFin), glow: 'rgba(120,170,255,0.6)' }); small(ctx, 'Illustration · not to scale'); } };
  } });
  box(t584 + 0.5);

  // ---------- F. Not back where you started: the Sun drags everything along ----------
  shots.push({ t0: tBut - 0.1, t1: tTrip - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.6); const S = await sun3d(0.95, { glow: 6 }); scene.add(S); const e = await cloudyEarth({ radius: 0.42, sun: V(1, 0, 0) }); scene.add(e); const R = 3.1, N = 700, vx = 1.35; const tilt = new THREE.Euler(0, 0, 1.05); const P = (s) => V(0, Math.cos(s * 2.3) * R, Math.sin(s * 2.3) * R).applyEuler(new THREE.Euler(0, 0, 1.1)).add(V(s * vx * .55, s * vx * 1.1, 0));
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const mk = (r, colr) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: colr, transparent: true, opacity: 0.95 }), N); m.frustumCulled = false; scene.add(m); return m; }; const tE = mk(0.05, 0x6fb0ff), tS = mk(0.07, 0xffc04a); const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    // "last New Year's" marker: the modeled flag, left behind
    const fl = await glb('ny_flag'); const fg = new THREE.Group(); fg.add(fl); fg.scale.setScalar(0.9); scene.add(fg); sunLight(scene, V(0.3, 0.6, 0.8).normalize(), { k: 2.2, env: 0.6 }); const c = cam(42);
    return { scene, camera: c, bloom: [0.65, 0.55, 0.75], exposure: 1.0,
      update(lt, dur, t) { const s = Math.max(0, t - tNot + 0.6) * 0.7 * ramp(t, tNot - 0.6, tSun + 0.4) + 0.001; const s0 = 0; const cs = V(s * vx * .55, s * vx * 1.1, 0); S.position.copy(cs); const pe = P(s); e.position.copy(pe); e.userData.uni.sunDir.value.copy(cs).sub(pe).normalize(); e.rotation.y = t; S.userData.uni.time.value = lt; for (let i = 0; i < N; i++) { const q = s * i / (N - 1), a = 0.25 + 0.75 * i / N; M.compose(P(q), Q, V(a, a, a)); tE.setMatrixAt(i, M); const p = V(q * vx * .55, q * vx * 1.1, 0); M.compose(p, Q, V(a, a, a)); tS.setMatrixAt(i, M); } tE.instanceMatrix.needsUpdate = tS.instanceMatrix.needsUpdate = true; const p0 = P(s0); fg.position.copy(p0).add(V(0, 0.1, 0)); fg.visible = t > tNot;
        const z = ease((t - tSpot + 0.4) / 1.6), mid = cs.clone().multiplyScalar(lerp(0.8, 0.46, z)); const d = lerp(15, 22, ease((t - tSun) / 5)) + z * 6; c.position.set(mid.x + lerp(-2, 3, lt / dur), mid.y + 2.6, d); c.lookAt(mid.x, mid.y + 0.3 + z * 2.6, 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'the Sun moves too', W / 2, 330, fade(t, tSun + 0.4, tHalf), { size: 48, pop: pop(t, tSun + 0.4) }); bigText(ctx, '~500,000 MPH', W / 2, 340, { size: 160, color: GOLD, alpha: fade(t, tHalf, tSpot + 0.1), pop: pop(t, tHalf), glow: 'rgba(255,200,80,0.5)' }); const p = project(fg.position.clone().add(V(0.6, 2.7, 0)), c); tag(ctx, "last New Year's", clamp(p.x, 230, 850), p.y - 40, fadeIn(t, tSpot + 0.4), { size: 40, pop: pop(t, tSpot + 0.4) }); bigText(ctx, '4 BILLION MILES', W / 2, 340, { size: 158, color: GOLD, alpha: fadeIn(t, t4 - 0.1), pop: pop(t, t4 - 0.1), glow: 'rgba(255,200,80,0.5)' }); small(ctx, 'Illustration · not to scale'); } };
  } });
  box(tSun + 0.4); box(tSpot + 0.4);

  // ---------- G. One trip around the galaxy ----------
  shots.push({ t0: tTrip - 0.1, t1: tLast - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.4); const g = new THREE.Group(); g.add(galaxyPoints({ N: 150000, size: 0.55 })); g.add(galaxyGlow()); scene.add(g); const R = 25, cv = new THREE.CatmullRomCurve3(Array.from({ length: 129 }, (_, i) => { const a = 1.2 + i / 128 * Math.PI * 2; return V(Math.cos(a) * R, 0.3, Math.sin(a) * R); })); const tr = trail(cv, 0.22, 0xffd24a, 400); scene.add(tr); const s = glowSprite(5, 'rgba(255,250,225,1)', 'rgba(255,200,90,0.55)'); scene.add(s); const c = cam(42);
    return { scene, camera: c, bloom: [0.55, 0.6, 0.7], exposure: 1.0,
      update(lt, dur, t) { const k = ease((t - tTrip) / (dur - 0.3)); tr.userData.reveal(k); s.position.copy(cv.getPointAt(clamp(k) % 1)); g.rotation.y = lt * 0.03; c.position.set(lerp(-10, 6, lt / dur), lerp(66, 74, lt / dur), 82); c.lookAt(0, -2, 0); },
      overlay(ctx, lt, dur, t) { const p = project(s.position, c); tag(ctx, 'us', p.x, p.y - 58, fadeIn(t, tTrip + 0.2), { size: 34 }); bigText(ctx, '230 MILLION YEARS', W / 2, 340, { size: 142, color: GOLD, alpha: fadeIn(t, t230 - 0.1), pop: pop(t, t230 - 0.1), glow: 'rgba(255,200,80,0.5)' }); small(ctx, 'Illustration'); } };
  } });
  box(tTrip + 0.2);

  // ---------- H. Last time we were here: the first dinosaurs ----------
  shots.push({ t0: tLast - 0.1, t1: tHappy - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); const L = await sky(scene, 1.0); L.mesh.rotation.set(0.5, 0.6, 0.9); const dusk = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ float h = max(p.y, 0.); vec3 c = mix(vec3(1.0,.42,.14), vec3(.28,.14,.34), smoothstep(0.,.22,h)); gl_FragColor = vec4(c*exp(-h*6.5)*.85, 1.); }' })); dusk.renderOrder = -12; scene.add(dusk);
    const geo = E.terrain({ size: 120, seg: 256, height: 2.2, seed: 12, craters: 0 }); const t = await E.tex('tex/lunar_detail_c.jpg', { repeat: [22, 22] }), tb = await E.tex('tex/lunar_detail_c.jpg', { repeat: [22, 22], srgb: false }); const gr = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, bumpMap: tb, bumpScale: 3, color: 0xc9a27a, roughness: 1 })); gr.receiveShadow = true; scene.add(gr); const rc = new THREE.Raycaster(), hy = (x, z) => { rc.set(V(x, 50, z), V(0, -1, 0)); return rc.intersectObject(gr)[0]?.point.y ?? 0; };
    const uni = { time: { value: 0 } }; const D = []; for (const [n, x, z, ry, s] of [[0, -0.25, 0.4, -0.35, 1.25], [1, 1.0, -2.6, 0.5, 1.1], [0, -2.6, -5.2, 0.15, 1.05]]) { const d = await glb('ny_dino' + n, (o, k) => { if (/skin/.test(k)) { o.material.onBeforeCompile = (sh) => { sh.uniforms.time = uni.time; sh.vertexShader = 'uniform float time; varying vec3 vO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position; float tl = smoothstep(-.3,-1.7,position.x); transformed.z += sin(time*1.8 - position.x*1.3)*.22*tl; float nk = smoothstep(.45,1.0,position.x); transformed.y += sin(time*1.3)*.03*nk;'); sh.fragmentShader = 'varying vec3 vO;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          { float back = smoothstep(.72,.86, vO.y + max(0.,-vO.x-.9)*-.12); float st = smoothstep(.15,.55, sin(vO.x*26. + sin(vO.y*9.)*.8)); float body = smoothstep(.62,.35,vO.x); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*.24, st*back*body); diffuseColor.rgb = mix(diffuseColor.rgb*1.0, vec3(.50,.40,.25), smoothstep(.78,.66,vO.y)*smoothstep(.46,.60,vO.y)*step(-.3,vO.x)*.8); }`); }; } }); const g = new THREE.Group(); g.add(d); g.scale.setScalar(s); g.position.set(x, hy(x, z) - 0.01, z); g.rotation.y = ry; scene.add(g); D.push(g); }
    for (const [x, z, s, ry] of [[0.5, -7, 1.0, 0], [-6, -14, 1.2, 2], [7.5, -17, 1.15, 4], [-14, -30, 1.5, 1], [15, -33, 1.6, 3]]) { const p = await glb('ny_plants', (o) => { o.material.side = THREE.DoubleSide; }); const g = new THREE.Group(); g.add(p); g.position.set(x, hy(x, z) - 0.08, z); g.scale.setScalar(s); g.rotation.y = ry; scene.add(g); }
    const k = sunLight(scene, V(-0.75, 0.42, 0.55).normalize(), { k: 4.2, box: 9, env: 0.6, color: 0xffd2a4 }); scene.add(new THREE.HemisphereLight(0x8a8fc8, 0x5a3c24, 1.3)); const rim = new THREE.DirectionalLight(0xff7a3a, 1.6); rim.position.set(10, 6, -30); scene.add(rim); scene.fog = new THREE.Fog(0x4a2432, 14, 75); const c = cam(40); const y0 = hy(0, 5.4);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: 1.1,
      update(lt, dur) { uni.time.value = lt; const q = ease(lt / dur); c.position.set(lerp(1.9, 0.9, q), y0 + lerp(0.8, 1.05, q), lerp(8.6, 7.6, q)); c.lookAt(-0.15, y0 + lerp(1.75, 1.6, q), -1.5); },
      overlay(ctx, lt, dur, t) { tag(ctx, '~230 million years ago', W / 2, 330, fadeIn(t, tLast + 0.3), { size: 46, color: GOLD, pop: pop(t, tLast + 0.3) }); small(ctx, 'Illustration · early dinosaurs'); } };
  } });
  box(tLast + 0.3);

  // ---------- I. Happy New Year ----------
  shots.push({ t0: tHappy - 0.1, t1: tEnd, cut: true, build: async () => {
    const t0 = tHappy - 0.1, C = [0xffc24a, 0x66b8ff, 0xff5a7a, 0x9cff8a, 0xc68cff, 0xffffff], r = E.rng(21); const list = Array.from({ length: 17 }, (_, i) => ({ t: t0 - 0.35 + i * 0.26, p: [(r() - 0.5) * 150, 150 + r() * 95, -215 - r() * 70], c: C[i % 6], s: 26 + r() * 20 })); const R = await roof({ fire: list }); const c = cam(58, 0.05, 2500);
    return { scene: R.scene, camera: c, bloom: [0.65, 0.6, 0.75], exposure: 1.08,
      update(lt, dur, t) { R.set(146, t); R.fw.userData.update(t); R.colour.color.setHSL((t * 0.35) % 1, 0.7, 0.7); R.colour.intensity = 5; const k = ease(lt / dur); c.position.set(lerp(-0.3, 0.1, k), lerp(61.6, 61.75, k), lerp(1.6, 2.1, k)); c.lookAt(0, lerp(62.4, 62.8, k), -14); },
      overlay(ctx, lt, dur, t) { bigText(ctx, 'HAPPY NEW YEAR', W / 2, 330, { size: 160, color: GOLD, alpha: fadeIn(t, tHappy), pop: pop(t, tHappy), glow: 'rgba(255,200,80,0.55)' }); } };
  } });
  window.__sfx = sfx; return { captions: caps, duration: tEnd, hook: '10 seconds to midnight =\n*185 miles traveled*', shots, xfade: 0.35 };
}
