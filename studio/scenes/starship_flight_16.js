import * as E from '../engine.js';
import { at, ll } from './common.js';
import { spaceEnv } from './bh_kit.js';
import * as K from './starship_kit.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { V } = K;
export const CAPS = 'starship_flight_16';

// "Starship Is About to Fly Again" (Flight 15 recap: ship caught from orbit, booster lost; Flight 16 NET Dec 16).
const GOLD = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
const tag = (ctx, text, x, y, a, opt = {}) => label(ctx, text, x, y, { size: 40, alpha: a, ...opt });
const pop = (t, t0, d = 0.3) => 0.88 + 0.12 * easeOut((t - t0) / d);
export const BASE_Y = K.MOUNT_TOP + 0.7;                         // booster bell exits sit on the mount clamps
const SHIP_PIN = 34.1 - 0.35, BOOST_PIN = 64.0 - 0.45, RAIL = 2.53;  // pin heights above each vehicle's base; rail above carriage
export const shipBaseFor = (carY) => carY + RAIL - SHIP_PIN;
export const boostBaseFor = (carY) => carY + RAIL - BOOST_PIN;

// golden late-afternoon light (the Nov 14 catch was mid-afternoon)
export const AFTERNOON = { sunDir: V(-0.86, 0.13, -0.48), zen: [0.07, 0.17, 0.44], hor: [1.0, 0.58, 0.3], away: [0.48, 0.55, 0.74], cloudCol: [1.0, 0.68, 0.42], glow: 1.1, clouds: 0.75, groundCol: [0.34, 0.27, 0.19] };
const SUNSET = { sunDir: V(-0.9, 0.07, -0.42), zen: [0.08, 0.14, 0.34], hor: [1.0, 0.5, 0.22], away: [0.42, 0.42, 0.6], cloudCol: [1.0, 0.5, 0.28], glow: 1.2, clouds: 0.8, groundCol: [0.28, 0.18, 0.12] };
const DAWN = { sunDir: V(0.7, 0.02, 0.71), zen: [0.06, 0.1, 0.26], hor: [1.0, 0.56, 0.42], away: [0.3, 0.33, 0.5], cloudCol: [1.0, 0.55, 0.5], glow: 0.55, clouds: 0.75, sunK: 0.4, groundCol: [0.16, 0.13, 0.13] };

export async function padScene(sky, { fov = 40, sunK = 3.6, sunCol = 0xffc58a, hemi = 0.3, fog = 0.00045 } = {}) {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(fov, E.W / E.H, 0.5, 30000);
  scene.add(K.skyDome(sky));
  scene.environment = K.skyEnv(sky); scene.environmentIntensity = 1.0;
  const fogC = new THREE.Color(...sky.hor).multiplyScalar(0.8).lerp(new THREE.Color(...sky.away), 0.4);
  scene.fog = new THREE.FogExp2(fogC, fog);
  const oc = K.ocean(sky); oc.position.z = K.SHORE + 15000 - 40; scene.add(oc);
  K.ground(scene);
  const sun = K.sunLight(scene, sky.sunDir, { k: sunK, color: sunCol });
  scene.add(new THREE.HemisphereLight(new THREE.Color(...sky.away), new THREE.Color(...sky.groundCol), hemi));
  const base = await K.starbase(scene);
  return { scene, cam, oc, sun, base };
}
// three sea-level Raptor plumes under the ship (blender coords mapped into the model's frame)
export function shipPlumes(ship, { len = 18, k = 1 } = {}) {
  const m = ship.children[0]; const out = [];
  for (let i = 0; i < 3; i++) { const a = Math.PI * 2 * i / 3 + 0.3; const p = K.plume({ r0: 0.55, r1: 2.4, len, k });
    p.position.set(Math.cos(a) * 1.05, -0.45, -Math.sin(a) * 1.05); m.add(p); out.push(p);
    const gsp = K.glowSprite(7); gsp.position.copy(p.position).add(V(0, -1.0, 0)); m.add(gsp); out.push(gsp); }
  return out;
}
export function boosterPlumes(b, { n = 13, len = 26, k = 1 } = {}) {
  const m = b.children[0]; const out = [];
  const rings = [[3, 0.95, 0.3], [10, 2.45, 0.0], [20, 3.85, 0.15]];
  let c = 0;
  for (const [cnt, rr, ph] of rings) for (let i = 0; i < cnt; i++) { if (c++ >= n) break; const a = Math.PI * 2 * i / cnt + ph;
    const p = K.plume({ r0: 0.5, r1: 2.0, len, k }); p.position.set(Math.cos(a) * rr, 0.0, -Math.sin(a) * rr); m.add(p); out.push(p); }
  const gsp = K.glowSprite(14); gsp.material.opacity = 0.7; gsp.position.set(0, -3, 0); m.add(gsp); out.push(gsp);
  return out;
}
export const setPl = (pl, k, t) => pl.forEach((p) => { if (p.isSprite) { p.material.opacity = k; p.visible = k > 0.01; } else { p.userData.uni.k.value = k; p.userData.uni.t.value = t; p.visible = k > 0.01; } });

export async function config(caps) {
  const tEnd = caps[caps.length - 1].t1 + 0.4;
  const tStarship = at(caps, 'starship is') - 0.15, t124 = at(caps, 'about 124'), tStatue = at(caps, 'statue of liberty');
  const tFlight15 = at(caps, 'on flight 15') - 0.15, tDropped = at(caps, 'dropped off'), t22 = at(caps, 'for about 22');
  const tThen = at(caps, 'then it came') - 0.15, tArms = at(caps, 'arms caught it'), tFirst = at(caps, 'the first time ever');
  const tBut = at(caps, 'but it was') - 0.15, tShut = at(caps, 'engines shut off'), tCalled = at(caps, 'it called off'), tLost = at(caps, 'lost in the'), tGulf = at(caps, 'gulf of mexico');
  const tNow = at(caps, 'and now we') - 0.15, tF16 = at(caps, 'flight 16 lined'), tNew = at(caps, 'with a brand');
  const tReal = at(caps, 'and the real') - 0.15, tBoth = at(caps, 'catch both halves'), tAgain = at(caps, 'fly them again'), tPlanes = at(caps, 'more like airplanes');
  const tFollow = at(caps, 'follow and') - 0.15;
  const shots = [];

  // A. HOOK: the ship comes down beside the tower and the chopsticks close on it (golden afternoon)
  shots.push({ t0: 0, t1: tStarship, build: async () => {
    const P = await padScene(AFTERNOON, { fov: 42 });
    const ship = await K.vehicle('ship'); P.scene.add(ship);
    const pl = shipPlumes(ship, { len: 20 });
    const carY = 121, tClose0 = 4.35, tClose1 = 5.35;
    const yCatch = shipBaseFor(carY);
    return { scene: P.scene, camera: P.cam, exposure: 1.0, bloom: [0.55, 0.5, 0.88],
      update(lt) { const t = lt;
        const desc = ease(clamp(t / 5.0));
        let y = lerp(yCatch + 14, yCatch + 1.2, desc);
        if (t > 5.0) y = yCatch + 1.2 * (1 - easeOut((t - 5.0) / 0.5)) - 0.25 * Math.sin(clamp((t - 5.4) / 0.6) * Math.PI);
        ship.position.set(0, y, K.PAD_Z);
        P.base.setArms(carY, ease(clamp((t - tClose0) / (tClose1 - tClose0))));
        setPl(pl, 1 - ramp(t, 5.0, 5.5), t);
        const k = ease(t / 8.3);
        P.cam.position.set(lerp(150, 128, k), lerp(34, 46, k), lerp(-118, -104, k));
        P.cam.lookAt(lerp(-4, -2, k), lerp(124, 116, k), K.PAD_Z);
        P.oc.userData.uni.time.value = t; },
    };
  } });

  // B. The full stack on the launch mount: 124 m, next to the Statue of Liberty's 93 m
  shots.push({ t0: tStarship, t1: tFlight15, build: async () => {
    const P = await padScene(AFTERNOON, { fov: 38 });
    const st = await K.stack(); st.position.set(0, BASE_Y, K.PAD_Z); P.scene.add(st);
    P.base.setArms(BASE_Y + K.BOOSTER_H + 28, 0);
    const top = V(0, BASE_Y + K.BOOSTER_H + K.SHIP_H, K.PAD_Z), bot = V(0, BASE_Y, K.PAD_Z), lib = V(0, BASE_Y + 93, K.PAD_Z);
    const T0 = tStarship;
    return { scene: P.scene, camera: P.cam, bloom: [0.45, 0.5, 0.9],
      update(lt, dur) { const k = ease(clamp(lt / 2.6)), k2 = ease(clamp((lt - 2.6) / (dur - 2.6)));
        P.cam.position.set(lerp(70, 118, k) + k2 * 10, lerp(12, 74, k), lerp(-96, -196, k) - k2 * 8);
        P.cam.lookAt(0, lerp(42, 82, k), K.PAD_Z);
        P.oc.userData.uni.time.value = lt + 9; },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, t124 - 0.15, t124 + 0.2);
        const pt = project(top, P.cam), pb = project(bot, P.cam), pl = project(lib, P.cam);
        const x = Math.max(pt.x, pb.x) + 150;
        if (a > 0.01) {
          ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.shadowColor = GLOW; ctx.shadowBlur = 14;
          const yb = pb.y, yt = lerp(pb.y, pt.y, easeOut((t - t124 + 0.15) / 0.6));
          ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x, yt); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x - 26, yb); ctx.lineTo(x + 26, yb); ctx.moveTo(x - 26, yt); ctx.lineTo(x + 26, yt); ctx.stroke(); ctx.restore();
          bigText(ctx, '124 m', x + 10, lerp(pb.y, pt.y, 0.5) + 30, { size: 96, color: GOLD, alpha: ramp(t, t124 + 0.1, t124 + 0.35), pop: pop(t, t124 + 0.1), glow: GLOW });
        }
        const b = ramp(t, tStatue - 0.1, tStatue + 0.25);
        if (b > 0.01) {
          ctx.save(); ctx.globalAlpha = b; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.setLineDash([22, 14]);
          const w = easeOut((t - tStatue + 0.1) / 0.5);
          ctx.beginPath(); ctx.moveTo(pl.x - 330 * w, pl.y); ctx.lineTo(pl.x + 330 * w, pl.y); ctx.stroke(); ctx.restore();
          tag(ctx, 'Statue of Liberty + pedestal · 93 m', E.W / 2, pl.y - 62, b, { size: 34, pop: pop(t, tStatue) });
        }
        tag(ctx, 'Starship · Super Heavy + Ship', E.W / 2, 1070, ramp(t, T0 + 0.3, T0 + 0.6) * (1 - ramp(t, t124 - 0.4, t124 - 0.1)), { size: 40, pop: pop(t, T0 + 0.3) });
      } };
  } });

  // C. Flight 15 in orbit: Starlink satellites leave the payload slot over a crisp Earth limb; then ~22 hours, across the terminator into night
  shots.push({ t0: tFlight15, t1: tThen, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
    const cam = new THREE.PerspectiveCamera(46, E.W / E.H, 0.3, 80000);
    scene.add(await E.starfield(40000, 0.55));
    const sunDir = V(-0.62, 0.68, -0.39).normalize();   // behind-left of the camera, high enough to light the Earth ahead
    const ER = 6371, EY = -ER - 700;                     // ~700 km up
    const earth = await E.earth({ radius: ER, hi: true, nightBoost: 2.0 }); earth.position.set(0, EY, 0); earth.userData.uni.sunDir.value.copy(sunDir); earth.userData.uni.sunPower.value = 0.9;
    const look = V(0.62, 0, 0.78).normalize(); const tgt = V(0, 1, 0).multiplyScalar(Math.cos(0.33)).addScaledVector(look, Math.sin(0.33)).normalize();
    earth.quaternion.setFromUnitVectors(ll(25, -91).normalize(), tgt); const q0 = earth.quaternion.clone(); scene.add(earth);
    earth.userData.atm.scale.setScalar(1.012 / 1.035);
    { // low-orbit view: the stock rim haze is tuned for whole-Earth shots and washes the surface out when viewed this close
      const mm = earth.userData.mesh.material;
      mm.fragmentShader = mm.fragmentShader.replace('c += vec3(0.25,0.5,1.0)*rim*(0.04+0.5*lit);', 'float rr = pow(1.0-max(dot(N,V),0.0), 7.0); c = mix(c, vec3(0.32,0.55,1.0)*(0.03+0.75*lit), rr*0.75);');
      mm.fragmentShader = mm.fragmentShader.replace('void main(){', K.GLSL_NOISE + '\n void main(){').replace('col = pow(col, vec3(2.2));', `col = pow(col, vec3(2.2));
        { float lum = dot(col, vec3(0.3,0.5,0.2)); float cloud = smoothstep(0.18, 0.55, lum);
          float dn = sk_fbm(vec3(vUv*vec2(9000.0,4500.0), 1.0)); float dn2 = sk_n3(vec3(vUv*vec2(30000.0,15000.0), 2.0));
          col *= mix(0.92 + 0.16*dn, 0.72 + 0.5*dn + 0.12*dn2, cloud);
          float ocean = smoothstep(0.06, 0.01, lum) * (1.0 - cloud); col = mix(col, col*vec3(0.55,0.8,1.15), ocean*0.6); }`);
      mm.needsUpdate = true; }
    scene.environment = spaceEnv(sunDir, { fill: 0.7 }); scene.environmentIntensity = 1.1;
    const sun = new THREE.DirectionalLight(0xfff2e0, 6.0); sun.position.copy(sunDir).multiplyScalar(300); scene.add(sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.near = 50; sc.far = 800; sun.shadow.bias = -0.0004;
    const eshine = new THREE.DirectionalLight(0x5f80c0, 0.45); eshine.position.set(0, -200, 0); scene.add(eshine);
    const ship = await K.vehicle('ship'); scene.add(ship);
    ship.rotation.set(0, 0, -Math.PI / 2); ship.position.set(-26, 0, 0);
    const m = ship.children[0]; let best = -9, bestR = 0; const want = V(-0.35, 0.45, -0.82).normalize();
    for (let r = 0; r < 96; r++) { m.rotation.set(0, r / 96 * Math.PI * 2, 0); ship.updateMatrixWorld(true); const n = V(1, 0, 0).transformDirection(m.matrixWorld); if (n.dot(want) > best) { best = n.dot(want); bestR = r; } }
    m.rotation.set(0, bestR / 96 * Math.PI * 2, 0); ship.updateMatrixWorld(true);
    const slotP = m.localToWorld(V(4.55, 28.0, 0)), slotN = V(1, 0, 0).transformDirection(m.matrixWorld), along = V(0, 1, 0).transformDirection(m.matrixWorld);
    const side = slotN.clone().cross(along).normalize();
    // the real Starlink prop (flat panel bus + long solar wing), released one after another as a stack
    const sl = await E.gltf('assets/starlink.glb'); const sats = [];
    for (let i = 0; i < 10; i++) { const s = sl.clone(true); s.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (/solar_cell/.test(o.material.name)) { o.material = o.material.clone(); o.material.envMapIntensity = 1.6; o.material.roughness = 0.14; } } });
      const g = new THREE.Group(); s.position.set(-2.05, 0, 0); s.scale.setScalar(0.75); g.add(s); scene.add(g); sats.push(g); }
    const T0 = tFlight15, tRel = tDropped - T0 - 0.7;
    return { scene, camera: cam, bloom: [0.45, 0.45, 0.92], exposure: 1.0,
      update(lt, dur) { const t = lt + T0;
        const night = ease(ramp(t, t22 - 0.2, tThen + 0.3));
        const sd = sunDir.clone().applyAxisAngle(V(sunDir.z, 0, -sunDir.x).normalize(), night * 1.6).normalize();
        earth.userData.uni.sunDir.value.copy(sd); sun.position.copy(sd).multiplyScalar(300);
        sun.intensity = 6.0 * (1 - smooth(clamp(night * 1.6))); scene.environmentIntensity = 1.1 * (1 - 0.75 * night);
        earth.quaternion.copy(q0).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), lt * 0.004));
        sats.forEach((g, i) => { const ti = lt - tRel - i * 0.42; const k = Math.max(ti, 0);
          const p = slotP.clone().addScaledVector(along, (i % 3 - 1) * 1.6).addScaledVector(slotN, ti < 0 ? -3 : -1.0 + k * 4.2 + k * k * 0.5).addScaledVector(side, k * ((i % 2) ? 0.6 : -0.6)).addScaledVector(along, k * ((i % 5) - 2) * 0.7);
          g.position.copy(p); g.visible = ti > 0.0;
          const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), slotN); g.quaternion.copy(q); g.rotateZ(Math.PI / 2 + k * 0.12 * (i % 2 ? 1 : -1)); g.rotateX(k * 0.07 * (i % 3 - 1)); });
        const k = ease(lt / dur);
        cam.position.set(lerp(-66, -54, k), lerp(30, 26, k), lerp(-70, -80, k)); cam.lookAt(lerp(-4, 2, k), lerp(-30, -27, k), lerp(4, 0, k)); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Flight 15 · Nov 13, 2026', E.W / 2, 1120, ramp(t, T0 + 0.25, T0 + 0.55) * (1 - ramp(t, tDropped - 0.3, tDropped)), { size: 42, pop: pop(t, T0 + 0.25) });
        tag(ctx, '26 Starlink V3 satellites', E.W / 2, 1120, ramp(t, tDropped + 0.1, tDropped + 0.4) * (1 - ramp(t, t22 - 0.3, t22)), { size: 42, pop: pop(t, tDropped + 0.1) });
        bigText(ctx, '~22 HOURS', E.W / 2, 1060, { size: 104, color: GOLD, alpha: ramp(t, t22 + 0.05, t22 + 0.3), pop: pop(t, t22 + 0.05), glow: GLOW });
        tag(ctx, 'in space', E.W / 2, 1172, ramp(t, t22 + 0.2, t22 + 0.45), { size: 38 });
      } };
  } });

  // D. Coming home: the ship drops between the arms and settles onto them (first catch from orbit)
  shots.push({ t0: tThen, t1: tBut, build: async () => {
    const P = await padScene(AFTERNOON, { fov: 34 });
    const ship = await K.vehicle('ship'); P.scene.add(ship);
    const pl = shipPlumes(ship, { len: 18 });
    const carY = 121, yC = shipBaseFor(carY); const T0 = tThen;
    return { scene: P.scene, camera: P.cam, bloom: [0.55, 0.5, 0.88],
      update(lt, dur) { const t = lt + T0;
        const d = ease(clamp((t - T0) / (tArms - T0 - 0.1)));
        let y = lerp(yC + 34, yC + 1.0, d);
        if (t > tArms - 0.1) y = yC + 1.0 * (1 - easeOut((t - tArms + 0.1) / 0.35)) - 0.3 * Math.sin(clamp((t - tArms - 0.2) / 0.5) * Math.PI);
        ship.position.set(0, y, K.PAD_Z);
        P.base.setArms(carY, ease(clamp((t - (tArms - 1.3)) / 1.0)));
        setPl(pl, 1 - ramp(t, tArms - 0.15, tArms + 0.3), t);
        const k = ease(lt / dur);
        P.cam.position.set(lerp(-30, -38, k), lerp(110, 118, k), lerp(-62, -74, k));
        P.cam.lookAt(0, lerp(126, 120, k), K.PAD_Z + 2);
        P.oc.userData.uni.time.value = t; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Nov 14 · caught by the tower', E.W / 2, 1110, ramp(t, tArms, tArms + 0.3) * (1 - ramp(t, tFirst - 0.25, tFirst)), { size: 40, pop: pop(t, tArms) });
        bigText(ctx, 'FIRST TIME EVER', E.W / 2, 1100, { size: 96, color: GOLD, alpha: ramp(t, tFirst, tFirst + 0.25), pop: pop(t, tFirst), glow: GLOW });
        tag(ctx, 'a Starship caught coming back from orbit', E.W / 2, 1212, ramp(t, tFirst + 0.3, tFirst + 0.6), { size: 34 });
      } };
  } });

  // E. The booster: landing burn over the Gulf, engines cut out early, catch called off, splash
  shots.push({ t0: tBut, t1: tNow, build: async () => {
    const sky = { ...SUNSET, sunDir: V(-0.2, 0.08, 0.98), clouds: 0.85, sunK: 0.7 };
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(46, E.W / E.H, 0.5, 40000);
    scene.add(K.skyDome(sky)); scene.environment = K.skyEnv({ ...sky, groundCol: [0.05, 0.1, 0.12] });
    scene.fog = new THREE.FogExp2(new THREE.Color(0.85, 0.55, 0.38), 0.00035);
    const oc = K.ocean(sky, { chop: 1.2 }); scene.add(oc);
    K.sunLight(scene, sky.sunDir, { k: 2.4, color: 0xffb070, span: 120, center: V(0, 60, 0) });
    const fillL = new THREE.DirectionalLight(0x9db4e0, 0.9); fillL.position.set(-200, 80, -300); scene.add(fillL);
    scene.add(new THREE.HemisphereLight(0x8090b0, 0x102028, 0.4));
    const b = await K.vehicle('booster'); scene.add(b);
    const pl = boosterPlumes(b, { n: 13, len: 30, k: 0.75 });
    const sp = K.splash({ center: V(0, 0, 0) }); scene.add(sp);
    const T0 = tBut, tc = tShut + 0.15; const yCut = 96, g = 9.8;
    const yAt = (t) => { if (t < tc) return lerp(140, yCut, ease(clamp((t - T0) / (tc - T0)))); const d = t - tc; return yCut - 6 * d - 0.5 * g * d * d; };
    let tSplash = tc; while (yAt(tSplash) > -1) tSplash += 0.01;
    return { scene, camera: cam, bloom: [0.7, 0.55, 0.85],
      update(lt) { const t = lt + T0;
        const y = yAt(t); b.position.set(0, Math.max(y, -90), 0); b.rotation.z = t > tc ? -0.05 * (t - tc) : 0;
        b.visible = y > -80;
        setPl(pl, 1 - ramp(t, tc - 0.05, tc + 0.25), t);
        sp.userData.update(t - tSplash);
        const k = ease(clamp(lt / 9.3));
        cam.position.set(lerp(-150, -160, k), lerp(12, 8, k), lerp(-292, -300, k));
        cam.lookAt(0, lerp(lerp(66, 56, k), 30, ramp(t, tSplash - 1.0, tSplash + 0.3)), 0);
        oc.userData.uni.time.value = t; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Super Heavy booster', E.W / 2, 1110, ramp(t, T0 + 0.3, T0 + 0.6) * (1 - ramp(t, tShut - 0.3, tShut)), { size: 40, pop: pop(t, T0 + 0.3) });
        tag(ctx, 'engines shut off too early', E.W / 2, 1110, ramp(t, tShut + 0.1, tShut + 0.4) * (1 - ramp(t, tCalled - 0.3, tCalled)), { size: 40, pop: pop(t, tShut + 0.1), border: 'rgba(255,120,90,0.75)' });
        tag(ctx, 'catch called off', E.W / 2, 1110, ramp(t, tCalled + 0.1, tCalled + 0.4) * (1 - ramp(t, tLost - 0.3, tLost)), { size: 40, pop: pop(t, tCalled + 0.1), border: 'rgba(255,120,90,0.75)' });
        tag(ctx, 'lost in the Gulf of Mexico', E.W / 2, 1110, ramp(t, tGulf, tGulf + 0.3), { size: 40, pop: pop(t, tGulf) });
      } };
  } });

  // F. Flight 16 on the pad at dawn: new booster, new ship
  shots.push({ t0: tNow, t1: tReal, build: async () => {
    const P = await padScene(DAWN, { fov: 36, sunK: 1.6, sunCol: 0xffb8a0, hemi: 0.5, fog: 0.0006 });
    const st = await K.stack(); st.position.set(0, BASE_Y, K.PAD_Z); P.scene.add(st);
    P.base.setArms(BASE_Y + K.BOOSTER_H + 28, 0);
    // pad floodlights
    for (const [x, z] of [[60, -70], [-70, -60], [50, 40]]) { const l = new THREE.SpotLight(0xffe2b8, 2500, 400, 0.35, 0.6, 2); l.position.set(x, 40, z); l.target.position.set(0, 60, K.PAD_Z); P.scene.add(l, l.target);
      const g = K.glowSprite(10, 'rgba(255,240,215,1)', 'rgba(255,200,140,0.4)'); g.position.copy(l.position); P.scene.add(g); }
    const T0 = tNow;
    return { scene: P.scene, camera: P.cam, bloom: [0.6, 0.5, 0.82], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur);
        const a = lerp(-0.75, -0.35, k), r = lerp(250, 225, k);
        P.cam.position.set(Math.sin(a) * r, lerp(30, 46, k), K.PAD_Z + -Math.cos(a) * r); P.cam.lookAt(0, 70, K.PAD_Z);
        P.oc.userData.uni.time.value = lt + 20; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Flight 16 · NET Dec 16', E.W / 2, 1080, ramp(t, tF16, tF16 + 0.3), { size: 46, pop: pop(t, tF16), color: '#fff' });
        tag(ctx, 'Booster 23 · Ship 43', E.W / 2, 1190, ramp(t, tNew, tNew + 0.3), { size: 40, pop: pop(t, tNew) });
      } };
  } });

  // G. The real goal: catch both halves and fly them again (the booster in the chopsticks at sunset)
  shots.push({ t0: tReal, t1: tFollow, build: async () => {
    const P = await padScene(SUNSET, { fov: 40, sunK: 3.4, sunCol: 0xffb070 });
    const b = await K.vehicle('booster'); P.scene.add(b);
    const carY = 104; P.base.setArms(carY, 1); b.position.set(0, boostBaseFor(carY), K.PAD_Z);
    const T0 = tReal;
    return { scene: P.scene, camera: P.cam, bloom: [0.55, 0.5, 0.88],
      update(lt, dur) { const k = ease(lt / dur);
        P.cam.position.set(lerp(-44, -96, k), lerp(96, 70, k), lerp(-58, -150, k)); P.cam.lookAt(0, lerp(104, 82, k), K.PAD_Z);
        P.oc.userData.uni.time.value = lt + 40; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'catch both halves', E.W / 2, 1100, ramp(t, tBoth, tBoth + 0.3) * (1 - ramp(t, tAgain - 0.25, tAgain)), { size: 44, pop: pop(t, tBoth) });
        bigText(ctx, 'FLY AGAIN', E.W / 2, 1080, { size: 110, color: GOLD, alpha: ramp(t, tAgain, tAgain + 0.25), pop: pop(t, tAgain), glow: GLOW });
        tag(ctx, 'like an airliner', E.W / 2, 1200, ramp(t, tPlanes, tPlanes + 0.3), { size: 40, pop: pop(t, tPlanes) });
      } };
  } });

  // H. CTA: liftoff
  shots.push({ t0: tFollow, t1: tEnd, build: async () => {
    const P = await padScene(SUNSET, { fov: 42, sunK: 3.0, sunCol: 0xffb070 });
    const st = await K.stack(); P.scene.add(st);
    P.base.setArms(BASE_Y + K.BOOSTER_H + 28, 0);
    const pl = boosterPlumes(st.userData.b, { n: 33, len: 52, k: 1.7 });
    const smk = K.smokeCloud({ n: 200, center: V(0, 0, K.PAD_Z), R: 150, rise: 16, size: 44, seed: 7 }); P.scene.add(smk);
    const fl = new THREE.PointLight(0xffa050, 60000, 600, 2); P.scene.add(fl);
    return { scene: P.scene, camera: P.cam, bloom: [0.8, 0.6, 0.8],
      update(lt, dur) { const lift = 6 + 3.0 * lt * lt + 4 * lt;
        st.position.set(0, BASE_Y + lift, K.PAD_Z); setPl(pl, 1, lt);
        smk.userData.update(clamp(lt / 3.6)); fl.position.set(0, BASE_Y + lift - 12, K.PAD_Z - 10); fl.intensity = 60000 * ramp(lt, 0, 0.3);
        const k = ease(lt / dur);
        P.cam.position.set(lerp(160, 150, k), lerp(8, 12, k), lerp(-330, -320, k)); P.cam.lookAt(0, 72 + lift * 0.55, K.PAD_Z);
        P.oc.userData.uni.time.value = lt + 50; },
    };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'SpaceX caught a *spaceship*\nwith a *tower*', xfade: 0.3 };
}
