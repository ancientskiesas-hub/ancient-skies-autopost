import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, shade, ring } = K;
export const CAPS = 'starlink_satellites';

function dotTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
// satellites on circular orbits: Starlink shells (gold) + everything else (blue, wider spread of heights)
function swarm({ nS = 11000, nO = 6000, R = 10, seed = 3 } = {}) {
  const r = E.rng(seed); const n = nS + nO; const el = [];
  for (let i = 0; i < n; i++) { const sl = i < nS; const inc = sl ? [53, 43, 70, 97.6][Math.floor(r() * 4)] * Math.PI / 180 : r() * Math.PI;
    const h = sl ? R * (1 + 0.075 + r() * 0.01) : R * (1 + 0.06 + Math.pow(r(), 2.5) * (r() < 0.1 ? 4.6 : 0.5)); el.push({ inc, raan: r() * Math.PI * 2, u0: r() * Math.PI * 2, h, w: Math.pow(R / h, 1.5) * 1.0, sl }); }
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  el.forEach((e, i) => { const c = e.sl ? [1.0, 0.82, 0.32] : [0.45, 0.7, 1.0]; col.set(c, i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.2, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.userData.update = (t, speed = 0.25, showOthers = 1, showSL = 1) => { const p = g.attributes.position.array, cc = g.attributes.color.array;
    el.forEach((e, i) => { const u = e.u0 + t * e.w * speed; const x = Math.cos(u), y = Math.sin(u) * Math.cos(e.inc), z = Math.sin(u) * Math.sin(e.inc);
      const cr = Math.cos(e.raan), sr = Math.sin(e.raan); p[i * 3] = (x * cr - y * sr) * e.h; p[i * 3 + 2] = (x * sr + y * cr) * e.h; p[i * 3 + 1] = z * e.h;
      const k = e.sl ? showSL : showOthers; const base = e.sl ? [1.0, 0.82, 0.32] : [0.45, 0.7, 1.0]; cc[i * 3] = base[0] * k; cc[i * 3 + 1] = base[1] * k; cc[i * 3 + 2] = base[2] * k; });
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; };
  return pts;
}
async function earthScene({ sunDir = V(0.6, 0.3, 0.75).normalize(), R = 10 } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = K.cam(36, 0.05, 6000);
  scene.add(await E.starfield(3000, 0.45));
  const e = await E.earth({ radius: R, hi: true }); e.userData.uni.sunDir.value.copy(sunDir); e.rotation.set(0.35, 1.2, 0); scene.add(e);
  return { scene, cam: c, earth: e };
}

export async function config(caps) {
  const T = K.finder(caps);
  const tTwo = T('two'), tOne = T('one company'), t17 = T('17,000'), t11 = T('11,000'), tSL = T('starlink.'), tThink = T("you'd"), tNope = T('but nope'), tLow = T('flying'),
    t300 = T('300'), tISS = T('space station'), tFast = T('fast'), tLaps = T('each one'), tHour = T('hour'), t15 = T('15'), tWeird = T('weirder'), tLasers = T('lasers'),
    tForever = T('forever'), tFive = T('five'), tSteered = T('steered'), tBurn = T('burn'), t2000 = T('2,000'), tComing = T('coming'), tStarship = T('starship'), t26 = T('26'),
    tNext = T('so next'), tLine = T('straight'), tThose = T('those'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const shots = [];

  // A. Hook: Earth wrapped in ~17,000 working satellites; Starlink ones glow gold
  shots.push({ t0: 0, t1: t17 - 0.15, build: async () => {
    const o = await earthScene(); const S = swarm(); o.scene.add(S);
    return { scene: o.scene, camera: o.cam, bloom: [0.6, 0.45, 0.6],
      update(lt, dur, t) { const k = ease(lt / dur); const a = 0.3 + lt * 0.03; o.cam.position.set(Math.sin(a) * lerp(62, 54, k), lerp(16, 12, k), Math.cos(a) * lerp(62, 54, k)); o.cam.lookAt(0, 0, 0);
        S.userData.update(t + 3, 0.25, 1 - 0.75 * ramp(t, tTwo + 0.3, tTwo + 1.0), 1); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '2 OUT OF 3', W / 2, 1140, { size: 130, color: GOLD, alpha: ramp(t, tTwo + 0.2, tTwo + 0.4), pop: pop(t, tTwo + 0.2), glow: GLOW });
        tag(ctx, 'working satellites belong to one company', W / 2, 1255, ramp(t, tOne - 0.3, tOne), { size: 32 });
        credit(ctx, 'Illustration · each dot = 1 satellite'); } };
  } });

  // B. 17,000 working; 11,000+ are Starlink
  shots.push({ t0: t17 - 0.15, t1: tThink - 0.1, build: async () => {
    const o = await earthScene(); const S = swarm(); o.scene.add(S);
    return { scene: o.scene, camera: o.cam, bloom: [0.6, 0.45, 0.6],
      update(lt, dur, t) { const k = ease(lt / dur); const a = 1.2 + lt * 0.03; o.cam.position.set(Math.sin(a) * lerp(52, 46, k), lerp(-6, 4, k), Math.cos(a) * lerp(52, 46, k)); o.cam.lookAt(0, 0, 0);
        const sep = ramp(t, t11 - 0.2, t11 + 0.4); S.userData.update(t + 9, 0.25, 1 - 0.8 * sep, 1); },
      overlay(ctx, lt, dur, t) {
        const n17 = Math.round(17000 * easeOut(clamp((t - t17 + 0.1) / 0.8)) / 10) * 10, n11 = Math.round(11000 * easeOut(clamp((t - t11 + 0.1) / 0.8)) / 10) * 10;
        bigText(ctx, `~${n17.toLocaleString()}`, W / 2, 420, { size: 110, color: '#7CC8FF', alpha: ramp(t, t17 - 0.1, t17 + 0.1), pop: pop(t, t17) });
        tag(ctx, 'working satellites in orbit', W / 2, 520, ramp(t, t17, t17 + 0.3), { size: 32, border: 'rgba(124,200,255,0.8)' });
        bigText(ctx, `${n11.toLocaleString()}+`, W / 2, 1130, { size: 130, color: GOLD, alpha: ramp(t, t11 - 0.1, t11 + 0.1), pop: pop(t, t11), glow: GLOW });
        tag(ctx, 'are Starlink', W / 2, 1245, ramp(t, tSL - 0.3, tSL), { size: 36 });
        credit(ctx, 'Illustration · counts: Jonathan McDowell, late 2026'); } };
  } });

  // C. Not way out in space: ~300 miles up, just above the space station (side view of the limb)
  shots.push({ t0: tThink - 0.1, t1: tFast - 0.1, build: async () => {
    const o = await earthScene({ sunDir: V(0.2, 0.8, 0.55).normalize() }); const S = swarm({ nO: 0 }); o.scene.add(S);
    const issOrbit = new THREE.Mesh(new THREE.TorusGeometry(10 * (1 + 0.066), 0.012, 8, 512), new THREE.MeshBasicMaterial({ color: 0x7cc8ff, transparent: true, opacity: 0.0 })); issOrbit.rotation.x = Math.PI / 2; o.scene.add(issOrbit);
    return { scene: o.scene, camera: o.cam, bloom: [0.6, 0.45, 0.6],
      update(lt, dur, t) { const k = ease(lt / dur); o.cam.position.set(lerp(0, 0, k), lerp(14, 11.6, ease(clamp((t - tNope) / 2))), lerp(30, 3.5, ease(clamp((t - tNope) / 2)))); o.cam.lookAt(0, lerp(0, 10.4, ease(clamp((t - tNope) / 2))), lerp(0, -4, ease(clamp((t - tNope) / 2))));
        S.userData.update(t, 0.25, 0, 1); issOrbit.material.opacity = 0.9 * ramp(t, tISS - 0.4, tISS); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'WAY OUT IN SPACE?', W / 2, 1120, { size: 92, color: '#fff', alpha: ramp(t, tThink + 0.3, tThink + 0.5) * (1 - ramp(t, tNope - 0.2, tNope)), pop: pop(t, tThink + 0.3) });
        bigText(ctx, 'NOPE: ~300 MILES UP', W / 2, 1120, { size: 92, color: GOLD, alpha: ramp(t, t300, t300 + 0.2), pop: pop(t, t300), glow: GLOW });
        tag(ctx, 'just above the space station (blue line)', W / 2, 1235, ramp(t, tISS, tISS + 0.3), { size: 32, border: 'rgba(124,200,255,0.8)' });
        credit(ctx, 'Illustration · heights exaggerated'); } };
  } });

  // D. One satellite (Blender model) racing over Earth: a lap every ~90 minutes
  shots.push({ t0: tFast - 0.1, t1: tWeird - 0.15, build: async () => {
    const o = await K.orbitScene('assets/starlink.glb', { sunDir: V(0.5, 0.6, 0.6).normalize(), earthR: 3000, earthY: -3260, fov: 36 });
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.45, 0.85],
      update(lt, dur) { const k = ease(lt / dur); o.cam.position.set(lerp(-10, -2, k), lerp(7, 5, k), lerp(26, 28, k)); o.cam.lookAt(6, 0, 0); o.earth.rotation.x = 0.2 + lt * 0.02; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'FAST', W / 2, 1120, { size: 150, color: '#fff', alpha: ramp(t, tFast, tFast + 0.2) * (1 - ramp(t, tHour - 0.3, tHour)), pop: pop(t, tFast) });
        bigText(ctx, 'A LAP EVERY ~1.5 HRS', W / 2, 1120, { size: 90, color: GOLD, alpha: ramp(t, tHour, tHour + 0.2) * (1 - ramp(t, t15 - 0.2, t15)), pop: pop(t, tHour), glow: GLOW });
        bigText(ctx, '~15 TIMES A DAY', W / 2, 1120, { size: 110, color: GOLD, alpha: ramp(t, t15, t15 + 0.2), pop: pop(t, t15), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // E. Lasers: satellites passing data across the sky
  shots.push({ t0: tWeird - 0.15, t1: tForever - 0.1, build: async () => {
    const o = await K.orbitScene(null, { sunDir: V(0.5, 0.6, 0.6).normalize(), earthR: 3000, earthY: -3120, fov: 40 });
    const src = await E.gltf('assets/starlink.glb'); const sats = [];
    for (let i = 0; i < 5; i++) { const s = src.clone(); s.position.set(-40 + i * 20, Math.sin(i * 1.7) * 3, -i * 6); s.rotation.y = 0.2; o.scene.add(s); sats.push(s); }
    const beams = []; for (let i = 0; i < 4; i++) { const g = new THREE.CylinderGeometry(0.08, 0.08, 1, 8, 1, true); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x66ff88, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); o.scene.add(m); beams.push(m); }
    const pulse = glowSprite(3, 'rgba(200,255,210,1)', 'rgba(80,255,140,0.5)'); o.scene.add(pulse);
    return { scene: o.scene, camera: o.cam, bloom: [0.8, 0.5, 0.6],
      update(lt, dur, t) { const k = ease(lt / dur); o.cam.position.set(lerp(-22, -8, k), lerp(9, 7, k), lerp(34, 30, k)); o.cam.lookAt(0, 0, -10);
        const on = ramp(t, tLasers - 0.3, tLasers + 0.2);
        beams.forEach((b, i) => { const a = sats[i].position.clone().add(V(0, 0.6, 0)), c2 = sats[i + 1].position.clone().add(V(0, 0.6, 0)); const mid = a.clone().add(c2).multiplyScalar(0.5); const d = c2.clone().sub(a);
          b.position.copy(mid); b.scale.set(1, d.length(), 1); b.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); b.material.opacity = 0.85 * on; });
        const f = clamp((t - tLasers) / 2.6) * 4; const i = Math.min(3, Math.floor(f)); const fr = f - i; pulse.position.lerpVectors(sats[i].position, sats[i + 1].position, fr).add(V(0, 0.6, 0)); pulse.material.opacity = on; },
      overlay(ctx, lt, dur, t) { bigText(ctx, 'LASERS', W / 2, 1120, { size: 150, color: '#7CFF8A', alpha: ramp(t, tLasers, tLasers + 0.2), pop: pop(t, tLasers), glow: 'rgba(120,255,140,0.5)' });
        tag(ctx, 'passing data across the sky', W / 2, 1245, ramp(t, tLasers + 0.6, tLasers + 0.9), { size: 32 });
        credit(ctx, 'Illustration · laser beams made visible'); } };
  } });

  // F. ~5-year life, then steered down to burn up — a fiery reentry streak
  shots.push({ t0: tForever - 0.1, t1: tComing - 0.15, build: async () => {
    const o = await K.orbitScene('assets/starlink.glb', { sunDir: V(0.3, 0.5, 0.8).normalize(), earthR: 3000, earthY: -3100, fov: 42 });
    const fire = glowSprite(8, 'rgba(255,255,230,1)', 'rgba(255,130,40,0.7)'); o.scene.add(fire);
    const trailN = 60; const trail = []; for (let i = 0; i < trailN; i++) { const s = glowSprite(3 - i * 0.03, 'rgba(255,200,120,0.9)', 'rgba(255,90,20,0.4)'); o.scene.add(s); trail.push(s); }
    return { scene: o.scene, camera: o.cam, bloom: [0.9, 0.55, 0.5],
      update(lt, dur, t) { const d = ramp(t, tSteered, tBurn + 0.8); const pos = V(lerp(0, 60, d), lerp(0, -85, d * d), lerp(0, -30, d)); o.g.position.copy(pos); o.g.rotation.z = -d * 0.6;
        o.cam.position.set(lerp(-14, 10, d), lerp(6, -30, d), lerp(18, 60, d)); o.cam.lookAt(pos);
        const b = ramp(t, tBurn - 0.4, tBurn + 0.4); fire.position.copy(pos).add(V(-1, 0.5, 0)); fire.material.opacity = b; fire.scale.setScalar(8 + 6 * b);
        trail.forEach((s, i) => { s.position.copy(pos).add(V(-i * 0.9, i * 1.25, i * 0.45)); s.material.opacity = b * (1 - i / trailN); });
        o.g.visible = d < 0.97; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '~5 YEARS', W / 2, 1120, { size: 140, color: GOLD, alpha: ramp(t, tFive, tFive + 0.2) * (1 - ramp(t, tSteered - 0.2, tSteered)), pop: pop(t, tFive), glow: GLOW });
        tag(ctx, "they don't last forever", W / 2, 470, ramp(t, tForever - 0.2, tForever + 0.1) * (1 - ramp(t, tSteered - 0.2, tSteered)), { size: 36 });
        bigText(ctx, 'BURNED UP', W / 2, 1100, { size: 130, color: '#FF8A3D', alpha: ramp(t, tBurn - 0.1, tBurn + 0.1) * (1 - ramp(t, t2000 - 0.2, t2000)), pop: pop(t, tBurn), glow: 'rgba(255,120,40,0.5)' });
        tag(ctx, 'steered down on purpose', W / 2, 1215, ramp(t, tSteered, tSteered + 0.3) * (1 - ramp(t, t2000 - 0.2, t2000)), { size: 34 });
        bigText(ctx, '~2,000', W / 2, 1100, { size: 140, color: GOLD, alpha: ramp(t, t2000, t2000 + 0.2), pop: pop(t, t2000), glow: GLOW });
        tag(ctx, 'already come down or been lost', W / 2, 1215, ramp(t, t2000 + 0.3, t2000 + 0.6), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // G. And they keep coming: bigger ones ride up on Starship, 26 at a time
  shots.push({ t0: tComing - 0.15, t1: tNext - 0.1, build: async () => {
    const o = await K.orbitScene(null, { sunDir: V(0.5, 0.6, 0.6).normalize(), earthR: 3000, earthY: -3150, fov: 40 });
    const src = await E.gltf('assets/starlink.glb'); const sats = [];
    for (let i = 0; i < 26; i++) { const s = src.clone(); s.scale.setScalar(1.25); o.scene.add(s); sats.push(s); }
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.45, 0.85],
      update(lt, dur, t) { const spread = ease(clamp((t - t26 + 0.6) / 2.0)); sats.forEach((s, i) => { s.position.set((i - 12.5) * lerp(0.5, 6.0, spread), i * lerp(0.55, 0.1, spread) - 6, -i * lerp(0, 1.2, spread)); s.rotation.set(0, lerp(0, 0.3, spread), 0); });
        o.cam.position.set(lerp(-26, -18, ease(lt / dur)), lerp(10, 14, ease(lt / dur)), lerp(38, 64, ease(lt / dur))); o.cam.lookAt(0, 0, -8); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Newer, bigger Starlinks', W / 2, 470, ramp(t, tComing, tComing + 0.3), { size: 38, sub: 'ride up on Starship' });
        bigText(ctx, '26 AT A TIME', W / 2, 1120, { size: 120, color: GOLD, alpha: ramp(t, t26, t26 + 0.2), pop: pop(t, t26), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // H. Next time you see a "star" sliding in a straight line…
  shots.push({ t0: tNext - 0.1, t1: tEnd, build: async () => {
    const Y = await K.backyard({ ra0: 60, dec0: 30, alt: 45, az: 0.1, roll: 0, glowDir: V(0.4, 0, -0.9), mw: 0.6 });
    const sats = []; for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.starSpriteTex(), color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(9); Y.sky2.add(s); sats.push(s); }
    const c = K.cam(62, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur, t) { const p = V(0, Y.hf(0, 0) + 1.6, 0); c.position.copy(p); c.lookAt(p.clone().add(V(0, lerp(4.5, 5.5, ease(lt / dur)), -10))); Y.follow(c);
        sats.forEach((s, i) => { const f = (lt * 0.075 - i * 0.022); const a = V(-0.9, 0.35, -0.6).normalize(), b = V(0.9, 0.75, -0.5).normalize(); const d = a.clone().lerp(b, f).normalize(); s.position.copy(d).multiplyScalar(K.SKY_R - 8); s.material.opacity = f > 0 && f < 1 ? 0.85 : 0; }); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'IN A STRAIGHT LINE?', W / 2, 1110, { size: 92, color: '#fff', alpha: ramp(t, tLine, tLine + 0.2) * (1 - ramp(t, tThose - 0.6, tThose - 0.3)), pop: pop(t, tLine) });
        bigText(ctx, 'PROBABLY STARLINK', W / 2, 1110, { size: 100, color: GOLD, alpha: ramp(t, tThose - 0.6, tThose - 0.4), pop: pop(t, tThose - 0.6), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: '2 out of 3 satellites\n*belong to one company*', xfade: 0.3 };
}
