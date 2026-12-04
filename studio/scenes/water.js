import * as E from '../engine.js';
import { ll, at, waterBall } from './common.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project, dot, line } = E;
export const CAPS = 'earths_water';

const R_ALL = 860 / 7918, R_FRESH = 169.5 / 7918, R_LAKE = 34.9 / 7918, R_MOON = 2159 / 7918;

async function base(sunLL = [20, -60]) {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(36, E.W / E.H, 0.0005, 1000);
  const e = await E.earth({ radius: 1, hi: true, nightBoost: 0.4 });
  const sun = ll(...sunLL).normalize();
  e.userData.uni.sunDir.value.copy(sun);
  scene.add(e); scene.add(await E.starfield());
  const key = new THREE.DirectionalLight(0xfff4e0, 3.2); key.position.copy(sun.clone().multiplyScalar(10)); scene.add(key);
  scene.add(new THREE.AmbientLight(0x6080c0, 0.25));
  return { scene, cam, e, sun };
}

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const tOcean = T("that's every ocean"), tStretch = T('and it would stretch'), tNext = T('next to earth'), tSmaller = T('but it gets smaller'),
    tSo = T('if you only kept'), tLake = T('and the water in'), tPlanet = T('so we live on'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const site = ll(39, -101).normalize();
  const shots = [];

  // A. Hook: all of Earth's water rises out of the planet as one ball
  shots.push({ t0: 0, t1: tOcean - 0.2, build: async () => {
    const { scene, cam, e } = await base([25, -70]);
    const ball = waterBall(R_ALL); scene.add(ball);
    return { scene, camera: cam, bloom: [0.45, 0.4, 0.8],
      update(lt) {
        const rise = easeOut((lt - 0.2) / 3.0);
        ball.position.copy(site.clone().multiplyScalar(1 + R_ALL * lerp(-1, 1.02, rise)));
        ball.scale.setScalar(lerp(0.3, 1, rise));
        e.rotation.y = lt * 0.01;
        const d = lerp(3.0, 2.2, easeOut(lt / 7));
        cam.position.copy(site.clone().multiplyScalar(d).add(new THREE.Vector3(0.35, -0.55, 0)));
        cam.lookAt(site.clone().multiplyScalar(0.85));
      },
      overlay(ctx, lt, dur, t) {
        const p = project(ball.position, cam);
        if (t > 4.6) bigText(ctx, '860 miles', p.x, p.y + 330, { size: 110, color: '#7FD3FF', alpha: ramp(t, 4.6, 4.9), glow: 'rgba(90,180,255,0.7)' });
      } };
  } });

  // B. What's inside: checklist orbiting the ball
  shots.push({ t0: tOcean - 0.2, t1: tStretch - 0.2, build: async () => {
    const { scene, cam } = await base([10, -40]);
    const ball = waterBall(R_ALL); ball.position.copy(site.clone().multiplyScalar(1 + R_ALL * 1.02)); scene.add(ball);
    const items = [['every ocean', 'ocean'], ['every glacier', 'glacier'], ['every lake', 'lake'], ['every cloud', 'cloud'], ['inside of you', 'you']].map(([p, l]) => [T(p, tOcean - 0.5), l]);
    return { scene, camera: cam, bloom: [0.45, 0.4, 0.8],
      update(lt) {
        const a = 0.6 + lt * 0.12; const r = R_ALL * 7.5;
        const up = site.clone(); const side = new THREE.Vector3(0, 1, 0).cross(up).normalize(); const fwd = up.clone().cross(side);
        cam.position.copy(ball.position).add(side.clone().multiplyScalar(Math.cos(a) * r)).add(fwd.clone().multiplyScalar(Math.sin(a) * r)).add(up.clone().multiplyScalar(R_ALL * 1.6));
        cam.lookAt(ball.position.clone().add(up.clone().multiplyScalar(-R_ALL * 0.6)));
      },
      overlay(ctx, lt, dur, t) {
        items.forEach(([ti, l], i) => {
          const a = ramp(t, ti, ti + 0.2);
          label(ctx, (t > ti ? '✓ ' : '') + l[0].toUpperCase() + l.slice(1), E.W / 2, 440 + i * 105, { size: 46, alpha: a, pop: 0.85 + 0.15 * easeOut((t - ti) / 0.2), border: 'rgba(120,200,255,0.6)' });
        });
      } };
  } });

  // C. On the map: Salt Lake City to Topeka
  shots.push({ t0: tStretch - 0.2, t1: tNext - 0.15, build: async () => {
    const { scene, cam } = await base([39, -104]);
    const slc = ll(40.76, -111.89), top = ll(39.05, -95.68);
    const mid = slc.clone().add(top).normalize();
    
    return { scene, camera: cam, bloom: [0.35, 0.4, 0.85],
      update(lt) {
        const up = mid.clone(); const north = new THREE.Vector3(0, 1, 0).sub(up.clone().multiplyScalar(up.y)).normalize();
        cam.position.copy(mid.clone().multiplyScalar(lerp(1.55, 1.48, lt / 5))).add(north.clone().multiplyScalar(-0.42));
        cam.up.copy(north); cam.lookAt(mid);

      },
      overlay(ctx, lt, dur, t) {
        const a = project(slc, cam), b = project(top, cam);
        const prog = smooth((t - tStretch - 0.6) / 1.4);
        line(ctx, a, b, { prog, width: 8, color: '#FFD84D' });
        dot(ctx, a, { r: 14, alpha: ramp(t, tStretch + 0.5, tStretch + 0.8) }); dot(ctx, b, { r: 14, alpha: ramp(t, tStretch + 1.9, tStretch + 2.1) });
        label(ctx, 'Salt Lake City', a.x, a.y + 70, { size: 36, alpha: ramp(t, tStretch + 0.5, tStretch + 0.8) });
        label(ctx, 'Topeka', b.x, b.y + 70, { size: 36, alpha: ramp(t, tStretch + 1.9, tStretch + 2.1) });
        label(ctx, '≈ 860 miles', (a.x + b.x) / 2, (a.y + b.y) / 2 - 330, { size: 52, alpha: ramp(t, tStretch + 2.2, tStretch + 2.5) });
      } };
  } });

  // D. To scale: Earth, the Moon and the water ball
  shots.push({ t0: tNext - 0.15, t1: tSmaller - 0.15, build: async () => {
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, E.W / E.H, 0.01, 1000);
    const e = await E.earth({ radius: 1, hi: true }); e.userData.uni.sunDir.value.set(1, 0.3, 1).normalize(); scene.add(e);
    const moon = await E.planet('tex/moon.jpg', { radius: R_MOON, rough: 1 }); moon.position.set(0.15, -1.75, 0.5); scene.add(moon);
    const ball = waterBall(R_ALL); ball.position.set(0.15, -2.35, 0.5); scene.add(ball);
    scene.add(await E.starfield());
    const key = new THREE.DirectionalLight(0xfff4e0, 3); key.position.set(10, 3, 10); scene.add(key); scene.add(new THREE.AmbientLight(0x6080c0, 0.2));
    return { scene, camera: cam, bloom: [0.4, 0.4, 0.85],
      update(lt) { cam.position.set(lerp(0.3, 0.2, lt / 6), lerp(-0.6, -1.05, ease(lt / 5)), lerp(7.2, 6.4, lt / 6)); cam.lookAt(0.1, lerp(-0.6, -1.15, ease(lt / 5)), 0.4); e.rotation.y = lt * 0.03; },
      overlay(ctx, lt, dur, t) {
        const pe = project(new THREE.Vector3(0, 0.35, 0), cam), pm = project(moon.position, cam), pb = project(ball.position, cam);
        label(ctx, 'Earth  ·  7,918 mi', pe.x, pe.y, { size: 38, alpha: ramp(t, tNext + 0.2, tNext + 0.5) });
        label(ctx, 'Moon  ·  2,159 mi', pm.x + 280, pm.y, { size: 36, alpha: ramp(t, tNext + 2.3, tNext + 2.6) });
        label(ctx, 'All water  ·  860 mi', pb.x + 280, pb.y, { size: 36, alpha: ramp(t, tNext + 1.2, tNext + 1.5), border: 'rgba(120,200,255,0.7)' });
      } };
  } });

  // E. 96% is ocean, salty
  shots.push({ t0: tSmaller - 0.15, t1: tSo - 0.6, build: async () => {
    const { scene, cam } = await base([15, -50]);
    const ball = waterBall(R_ALL); ball.position.copy(site.clone().multiplyScalar(1 + R_ALL * 1.02)); scene.add(ball);
    return { scene, camera: cam, bloom: [0.45, 0.4, 0.8],
      update(lt) { const up = site.clone(); const side = new THREE.Vector3(0, 1, 0).cross(up).normalize();
        cam.position.copy(ball.position).add(side.multiplyScalar(R_ALL * 3.2)).add(up.clone().multiplyScalar(R_ALL * 1.2)).add(new THREE.Vector3(0, -R_ALL * 3.2, 0));
        cam.lookAt(ball.position); },
      overlay(ctx, lt, dur, t) {
        const p = project(ball.position, cam); const k = ramp(t, tSmaller + 1.1, tSmaller + 2.3);
        ctx.save(); ctx.lineWidth = 28; ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.arc(p.x, p.y, 330, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#7FD3FF'; ctx.beginPath(); ctx.arc(p.x, p.y, 330, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.965 * k); ctx.stroke();
        ctx.strokeStyle = '#7CFF8A'; if (t > tSmaller + 2.4) { ctx.beginPath(); ctx.arc(p.x, p.y, 330, -Math.PI / 2 + Math.PI * 2 * 0.965, Math.PI * 1.5); ctx.stroke(); } ctx.restore();
        if (t > tSmaller + 1.0) bigText(ctx, `${Math.round(96 * k)}%`, E.W / 2, 430, { size: 140, color: '#7FD3FF', alpha: ramp(t, tSmaller + 1.0, tSmaller + 1.2) });
        label(ctx, 'in the oceans  ·  salty', E.W / 2, 545, { size: 42, alpha: ramp(t, tSmaller + 2.6, tSmaller + 2.9), sub: 'the small green slice is everything else', subColor: '#7CFF8A' });
      } };
  } });

  // F + G. Fresh liquid water (170 mi), then lakes & rivers (35 mi)
  shots.push({ t0: tSo - 0.6, t1: tPlanet - 0.2, build: async () => {
    const { scene, cam } = await base([37, -88]);
    const ky = ll(37.5, -85.3).normalize();
    const big = waterBall(R_ALL); big.position.copy(site.clone().multiplyScalar(1 + R_ALL * 1.02)); scene.add(big);
    const fresh = waterBall(R_FRESH); fresh.position.copy(ky.clone().multiplyScalar(1 + R_FRESH * 1.05)); scene.add(fresh);
    const lake = waterBall(R_LAKE); const lk = ll(38.5, -80.5).normalize(); lake.position.copy(lk.clone().multiplyScalar(1 + R_LAKE * 1.1)); scene.add(lake);
    return { scene, camera: cam, bloom: [0.45, 0.4, 0.8],
      update(lt, dur, t) {
        const sf = easeOut((t - tSo - 1.6) / 1.2); fresh.scale.setScalar(Math.max(0.001, sf));
        const sl = easeOut((t - tLake - 0.6) / 1.0); lake.scale.setScalar(Math.max(0.001, sl));
        const zoom = ease((t - tLake + 0.3) / 3.5);
        const focus = new THREE.Vector3().lerpVectors(ky, lk, zoom).normalize();
        const d = lerp(1.95, 1.3, zoom);
        cam.position.copy(focus.clone().multiplyScalar(d)).add(new THREE.Vector3(0, -0.28 * (d - 1) - 0.02, 0));
        cam.lookAt(focus.clone().multiplyScalar(1 + R_LAKE * (zoom)));
        big.visible = zoom < 0.8;
      },
      overlay(ctx, lt, dur, t) {
        const pf = project(fresh.position, cam), pl = project(lake.position, cam);
        label(ctx, 'Liquid fresh water', pf.x, pf.y - 150, { size: 40, alpha: ramp(t, tSo + 1.8, tSo + 2.1) * (1 - ramp(t, tLake - 0.4, tLake)), sub: 'mostly underground' });
        if (t > tSo + 3.6 && t < tLake) bigText(ctx, '170 miles', E.W / 2, 470, { size: 120, color: '#7FD3FF', alpha: ramp(t, tSo + 3.6, tSo + 3.9) * (1 - ramp(t, tLake - 0.4, tLake)) });
        label(ctx, 'Every lake + river', pl.x, pl.y - 120, { size: 40, alpha: ramp(t, tLake + 1.0, tLake + 1.3) });
        if (t > tLake + 5.4) bigText(ctx, '35 miles', E.W / 2, 470, { size: 130, color: '#7FD3FF', alpha: ramp(t, tLake + 5.4, tLake + 5.7), glow: 'rgba(90,180,255,0.7)' });
      } };
  } });

  // H. The water planet, pulling back
  shots.push({ t0: tPlanet - 0.2, t1: tEnd, build: async () => {
    const { scene, cam, e } = await base([20, -75]);
    const big = waterBall(R_ALL); big.position.copy(site.clone().multiplyScalar(1 + R_ALL * 1.02)); scene.add(big);
    const lake = waterBall(R_LAKE); lake.position.copy(ll(38.5, -80.5).normalize().multiplyScalar(1 + R_LAKE * 1.1)); scene.add(lake);
    return { scene, camera: cam, bloom: [0.45, 0.4, 0.8],
      update(lt) { const d = lerp(2.0, 3.4, easeOut(lt / 5)); cam.position.copy(ll(30, -92).normalize().multiplyScalar(d)).add(new THREE.Vector3(0, -0.4, 0)); cam.lookAt(ll(36, -92).multiplyScalar(0.7)); e.rotation.y = lt * 0.01; },
      overlay(ctx, lt, dur, t) {
        const pl = project(lake.position, cam);
        ctx.save(); ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 5; ctx.globalAlpha = ramp(t, tPlanet + 2.2, tPlanet + 2.5); ctx.beginPath(); ctx.arc(pl.x, pl.y, 34, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        label(ctx, 'all the drinkable water you can see', pl.x, pl.y - 110, { size: 34, alpha: ramp(t, tPlanet + 2.4, tPlanet + 2.7) });
      } };
  } });

  return { duration: tEnd, hook: 'All of Earth’s water\nin *one ball*', captions: caps, shots };
}
