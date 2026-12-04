import * as E from '../engine.js';
import { ll, at } from './common.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'if_earth_was_jupiters_moon';

const JUP_DEG = 12.2, MOON_DEG = 0.52;

// Ground view on Earth with Jupiter filling part of the sky
async function groundSky({ dusk = 0.0 } = {}) {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(42, E.W / E.H, 0.1, 6000);
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#03040c'); gr.addColorStop(0.55, '#0b1230'); gr.addColorStop(0.8, '#2a2f5a'); gr.addColorStop(1, '#5a4a6a');
  x.fillStyle = gr; x.fillRect(0, 0, 4, 512); const bg = new THREE.CanvasTexture(c); bg.colorSpace = THREE.SRGBColorSpace;
  scene.background = bg;
  const stars = await E.starfield(5000, 0.5); scene.add(stars);
  const ground = new THREE.Mesh(E.terrain({ size: 1200, seg: 200, height: 18, seed: 21, craters: 0 }), new THREE.MeshBasicMaterial({ color: 0x05070a }));
  ground.position.y = -6; scene.add(ground);
  // tree line
  const tm = new THREE.MeshBasicMaterial({ color: 0x020305 }); const r = E.rng(4);
  for (let i = 0; i < 160; i++) { const h = 6 + r() * 10; const t = new THREE.Mesh(new THREE.ConeGeometry(h * 0.28, h, 7), tm); const a = (r() - 0.5) * 2.2, d = 60 + r() * 220; t.position.set(Math.sin(a) * d, h / 2 - 4, -Math.cos(a) * d); scene.add(t); }
  // lake
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(400, 160), new THREE.MeshBasicMaterial({ color: 0x0b1228 }));
  lake.rotation.x = -Math.PI / 2; lake.position.set(0, -3.5, -70); scene.add(lake);
  const D = 2000, R = Math.tan((JUP_DEG / 2) * Math.PI / 180) * D;
  const jup = await E.planet('tex/jupiter.jpg', { radius: R, rough: 1, atmColor: 0xffe2b0, atmK: 0.5 });
  scene.add(jup);
  const sun = new THREE.DirectionalLight(0xffffff, 3.2); scene.add(sun); scene.add(sun.target);
  const amb = new THREE.HemisphereLight(0x6070a0, 0x101010, 0.35); scene.add(amb);
  const place = (elev, az) => new THREE.Vector3(Math.sin(az) * Math.cos(elev), Math.sin(elev), -Math.cos(az) * Math.cos(elev)).multiplyScalar(D);
  return { scene, cam, jup, sun, place, D, R, stars, amb, bg };
}

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const tPut = T("let's put"), tFrom = T('from there'), tFull = T('our full moon'), tNever = T('never move'), tLocked = T('locked facing'), tOther = T('on the other side'), tWeird = T('but it gets'), tDay = T('one full day'), tSide = T('and on the', 22), tNoon = T('around noon'), tEcl = T('a total eclipse'), tSince = T('and since jupiter'), tBday = T('one birthday'), tWorst = T('and the worst'), t25 = T('about 25'), tFreeze = T('freeze over'), tEuropa = T('lot like europa'), tEnd = caps[caps.length - 1].t1 + 0.5;
  const shots = [];

  // A. Hook: Jupiter hanging over a lake at night
  shots.push({ t0: 0, t1: tPut - 0.15, build: async () => {
    const g = await groundSky();
    g.jup.position.copy(g.place(0.46, 0.05)); g.sun.position.copy(g.place(0.4, -1.9)); g.sun.target.position.copy(g.jup.position);
    g.sun.position.add(g.jup.position);
    return { scene: g.scene, camera: g.cam, bloom: [0.35, 0.4, 0.85],
      update(lt) { g.cam.position.set(0, 2, 30); g.cam.lookAt(g.place(lerp(0.47, 0.44, lt / 4), 0.05)); g.jup.rotation.y = lt * 0.02; } };
  } });

  // B. Orbit diagram: Earth where Europa is
  shots.push({ t0: tPut - 0.15, t1: tFrom - 0.15, build: async () => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, E.W / E.H, 0.01, 1000);
    const jup = await E.planet('tex/jupiter.jpg', { radius: 1, rough: 1, atmColor: 0xffe2b0, atmK: 0.4 }); scene.add(jup);
    const orbitR = 671000 / 71492;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(orbitR, 0.02, 8, 256), new THREE.MeshBasicMaterial({ color: 0x7fd3ff })); ring.rotation.x = Math.PI / 2; scene.add(ring);
    const earth = await E.earth({ radius: 6371 / 71492 * 2.5 }); earth.userData.uni.dayAmt.value = 0.3; scene.add(earth);
    scene.add(await E.starfield()); const k = new THREE.DirectionalLight(0xffffff, 3); k.position.set(20, 4, 10); scene.add(k); scene.add(new THREE.AmbientLight(0x404060, 0.3));
    earth.userData.uni.sunDir.value.set(20, 4, 10).normalize();
    return { scene, camera: cam, bloom: [0.4, 0.4, 0.8],
      update(lt) { const a = 1.25 + lt * 0.08; earth.position.set(Math.cos(a) * orbitR, 0, Math.sin(a) * orbitR); cam.position.set(0, lerp(24, 21, ease(lt / 3)), lerp(21, 19, ease(lt / 3))); cam.lookAt(0, 0, 2.5); jup.rotation.y = lt * 0.1; },
      overlay(ctx, lt, dur, t) { label(ctx, 'Earth', project(earth.position, cam).x, project(earth.position, cam).y - 80, { size: 40, alpha: ramp(t, tPut + 0.6, tPut + 0.9) }); label(ctx, "Europa's orbit", E.W / 2, 1060, { size: 42, alpha: ramp(t, T('europa') + 0.2, T('europa') + 0.5), sub: '671,000 km from Jupiter' }); } };
  } });

  // C. Moon vs Jupiter, same sky, true sizes
  shots.push({ t0: tFrom - 0.15, t1: tNever - 0.15, build: async () => {
    const g = await groundSky();
    g.jup.position.copy(g.place(0.44, 0.09)); const moon = await E.planet('tex/moon.jpg', { radius: Math.tan((MOON_DEG / 2) * Math.PI / 180) * g.D, rough: 1, emissive: 0xbbbbbb }); moon.position.copy(g.place(0.55, -0.12)); g.scene.add(moon);
    g.sun.position.copy(g.place(0.3, -1.0)).add(g.jup.position); g.sun.target.position.copy(g.jup.position);
    return { scene: g.scene, camera: g.cam, bloom: [0.35, 0.4, 0.85],
      update(lt) { g.cam.position.set(0, 2, 30); g.cam.lookAt(g.place(0.38, 0.0)); g.jup.rotation.y = lt * 0.02; },
      overlay(ctx, lt, dur, t) {
        const pm = project(moon.position, g.cam), pj = project(g.jup.position, g.cam);
        ctx.save(); ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 4; ctx.globalAlpha = ramp(t, tFull - 0.2, tFull + 0.1); ctx.beginPath(); ctx.arc(pm.x, pm.y, 26, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        label(ctx, 'Our Moon', pm.x - 60, pm.y + 80, { size: 34, alpha: ramp(t, tFull - 0.2, tFull + 0.1) });
        if (t > T('24 times') - 0.1) bigText(ctx, '24× wider', pj.x, pj.y + 330, { size: 110, color: '#FFD84D', alpha: ramp(t, T('24 times') - 0.1, T('24 times') + 0.1), glow: 'rgba(255,200,80,0.6)' });
      } };
  } });

  // D. Tidal lock: one side always faces Jupiter
  shots.push({ t0: tNever - 0.15, t1: tDay - 0.15, build: async () => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, E.W / E.H, 0.01, 1000);
    const jup = await E.planet('tex/jupiter.jpg', { radius: 1, rough: 1, atmColor: 0xffe2b0, atmK: 0.4 }); scene.add(jup);
    const orbitR = 3.2; const er = 0.36;
    const earth = await E.earth({ radius: er }); earth.userData.uni.dayAmt.value = 0.55; scene.add(earth);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 16), new THREE.MeshBasicMaterial({ color: 0xffd84d })); scene.add(pin);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(orbitR, 0.01, 8, 256), new THREE.MeshBasicMaterial({ color: 0x7fd3ff, transparent: true, opacity: 0.6 })); ring.rotation.x = Math.PI / 2; scene.add(ring);
    scene.add(await E.starfield()); const k = new THREE.DirectionalLight(0xffffff, 3); k.position.set(10, 3, 6); scene.add(k); scene.add(new THREE.AmbientLight(0x404060, 0.4));
    earth.userData.uni.sunDir.value.set(10, 3, 6).normalize();
    return { scene, camera: cam, bloom: [0.4, 0.4, 0.8],
      update(lt) {
        const a = lt * 0.5; earth.position.set(Math.cos(a) * orbitR, 0, Math.sin(a) * orbitR);
        earth.rotation.y = -a + Math.PI; // locked: same face toward Jupiter
        const face = earth.position.clone().multiplyScalar(-1).normalize();
        pin.position.copy(earth.position).add(face.clone().multiplyScalar(er + 0.08)); pin.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), face);
        cam.position.set(0, 7.5, 7.5); cam.lookAt(0, -1.2, 0);
      },
      overlay(ctx, lt, dur, t) {
        label(ctx, 'Locked facing Jupiter', E.W / 2, 450, { size: 46, alpha: ramp(t, tLocked, tLocked + 0.3) });
        label(ctx, 'Jupiter side: overhead forever', E.W / 2, 1060, { size: 40, alpha: ramp(t, T('so on one side'), T('so on one side') + 0.3) * (1 - ramp(t, tOther - 0.3, tOther)), border: 'rgba(255,215,80,0.8)' });
        label(ctx, 'Other side: never see it', E.W / 2, 1060, { size: 40, alpha: ramp(t, tOther, tOther + 0.3) });
      } };
  } });

  // E + F. A 3.5-day day, then the noon eclipse (ground view)
  shots.push({ t0: tDay - 0.15, t1: tSince - 0.15, build: async () => {
    const g = await groundSky();
    g.jup.position.copy(g.place(0.62, 0.0));
    const sunS = E.sunSprite(300); g.scene.add(sunS);
    const rimG = E.atmosphere(g.R * 1.06, 0xffc070, 1.6, 0.0); rimG.position.copy(g.jup.position); g.scene.add(rimG);
    const sky0 = g.scene.background;
    return { scene: g.scene, camera: g.cam, bloom: [0.5, 0.45, 0.8], exposure: 1.0,
      update(lt, dur, t) {
        // Sun slides toward Jupiter and slips behind it
        const k = ease((t - tSide) / (tEcl + 0.8 - tSide));
        const sp = g.place(lerp(0.42, 0.62, k), lerp(-0.42, 0.0, k)).multiplyScalar(1.2);
        sunS.position.copy(sp);
        const behind = smooth((k - 0.92) / 0.08);
        sunS.material.opacity = 1 - behind; sunS.visible = behind < 0.999;
        g.sun.position.copy(sp); g.sun.target.position.copy(g.jup.position);
        g.sun.intensity = 3.2 * (1 - behind);
        g.amb.intensity = lerp(0.9, 0.15, behind); rimG.material.uniforms.k.value = 4.0 * behind; g.stars.material.color.setScalar(lerp(0.35, 0.8, behind));
        g.cam.position.set(0, 2, 30); g.cam.lookAt(g.place(0.5, -0.1));
        g.jup.rotation.y = lt * 0.03;
      },
      overlay(ctx, lt, dur, t) {
        if (t > tDay && t < tSide) { bigText(ctx, '1 day = 3.5 days', E.W / 2, 470, { size: 96, color: '#FFD84D', alpha: ramp(t, tDay + 0.2, tDay + 0.4) * (1 - ramp(t, tSide - 0.3, tSide)) }); label(ctx, 'about 85 hours of day + night', E.W / 2, 570, { size: 36, bg: null, alpha: ramp(t, tDay + 0.6, tDay + 0.8) * (1 - ramp(t, tSide - 0.3, tSide)) }); }
        label(ctx, 'Every day at noon…', E.W / 2, 1060, { size: 44, alpha: ramp(t, tNoon - 0.2, tNoon + 0.1) * (1 - ramp(t, tEcl - 0.3, tEcl)) });
        if (t > tEcl) { bigText(ctx, 'TOTAL ECLIPSE', E.W / 2, 470, { size: 110, color: '#FFFFFF', alpha: ramp(t, tEcl, tEcl + 0.2), glow: 'rgba(255,220,150,0.6)' }); label(ctx, 'for a couple of hours', E.W / 2, 580, { size: 38, bg: null, alpha: ramp(t, tEcl + 0.4, tEcl + 0.6) }); }
      } };
  } });

  // G. One birthday every 12 years
  shots.push({ t0: tSince - 0.15, t1: tWorst - 0.15, cut: true, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0d0a16);
    const cam = new THREE.PerspectiveCamera(36, E.W / E.H, 0.05, 200);
    const cake = await E.gltf('assets/cake.glb'); scene.add(cake);
    let flame = null; cake.traverse((o) => { if (o.isMesh && o.material.name.startsWith('flame')) { flame = o; o.material.emissiveIntensity = 1.2; } });
    const candle = new THREE.PointLight(0xffa850, 3, 10, 2); candle.position.set(0, 2.4, 0); scene.add(candle);
    scene.add(new THREE.HemisphereLight(0x8a80c0, 0x201018, 0.5)); const k = new THREE.DirectionalLight(0xffe8d0, 1.2); k.position.set(3, 6, 5); scene.add(k);
    const table = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.2, 64), new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.6 })); table.position.y = -0.1; scene.add(table);
    return { scene, camera: cam, bloom: [0.35, 0.4, 0.85],
      update(lt) { const a = lt * 0.2; cam.position.set(Math.sin(a) * 6, 3.4, Math.cos(a) * 6); cam.lookAt(0, 1.0, 0); if (flame) flame.scale.y = 1 + 0.12 * Math.sin(lt * 17); candle.intensity = 3 + 0.5 * Math.sin(lt * 23); },
      overlay(ctx, lt, dur, t) {
        const yrs = Math.min(12, Math.floor(1 + 11 * smooth((t - T('about 12') ) / 1.8)));
        if (t > T('about 12') - 0.1) { bigText(ctx, `${yrs} years`, E.W / 2, 470, { size: 130, color: '#FFD84D', alpha: ramp(t, T('about 12') - 0.1, T('about 12') + 0.1) }); label(ctx, '= one trip around the Sun', E.W / 2, 580, { size: 36, bg: null, alpha: ramp(t, T('about 12') + 0.3, T('about 12') + 0.5) }); }
        label(ctx, '1 birthday every 12 years', E.W / 2, 1060, { size: 46, alpha: ramp(t, tBday, tBday + 0.2), border: 'rgba(255,215,80,0.8)' });
      } };
  } });

  // H. Weak sunlight: Earth freezes into a Europa
  shots.push({ t0: tWorst - 0.15, t1: tEnd, build: async () => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(34, E.W / E.H, 0.01, 1000);
    const earth = await E.earth({ radius: 1, hi: true }); scene.add(earth);
    const u = earth.userData.uni; u.iceMap.value = await E.tex('tex/europa.jpg'); u.sunDir.value.set(1, 0.25, 0.8).normalize();
    const jup = await E.planet('tex/jupiter.jpg', { radius: 4, rough: 1, atmColor: 0xffe2b0, atmK: 0.4 }); jup.position.set(-7.5, 2.5, -14); scene.add(jup);
    scene.add(await E.starfield()); const k = new THREE.DirectionalLight(0xffffff, 2.2); k.position.set(10, 2.5, 8); scene.add(k); scene.add(new THREE.AmbientLight(0x404060, 0.25));
    return { scene, camera: cam, bloom: [0.4, 0.4, 0.85],
      update(lt, dur, t) {
        u.sunPower.value = lerp(1.0, 0.35, ramp(t, t25 - 0.2, t25 + 1.5));
        u.iceAmt.value = ramp(t, tFreeze - 0.6, tEuropa + 0.8);
        earth.userData.atm.material.uniforms.k.value = lerp(1.1, 0.35, u.iceAmt.value);
        earth.rotation.y = lt * 0.06;
        cam.position.set(0.4, 0.3, lerp(4.4, 3.5, ease(lt / dur))); cam.lookAt(-0.2, -0.15, 0);
      },
      overlay(ctx, lt, dur, t) {
        if (t > t25 - 0.1) { bigText(ctx, '25× weaker', E.W / 2, 470, { size: 110, color: '#7FD3FF', alpha: ramp(t, t25 - 0.1, t25 + 0.1) * (1 - ramp(t, tFreeze - 0.3, tFreeze)) }); label(ctx, 'sunlight', E.W / 2, 575, { size: 38, bg: null, alpha: ramp(t, t25 + 0.2, t25 + 0.4) * (1 - ramp(t, tFreeze - 0.3, tFreeze)) }); }
        label(ctx, 'Oceans freeze over', E.W / 2, 450, { size: 48, alpha: ramp(t, tFreeze - 0.2, tFreeze + 0.1) * (1 - ramp(t, tEuropa - 0.3, tEuropa)) });
        label(ctx, 'Earth → Europa', E.W / 2, 450, { size: 54, alpha: ramp(t, tEuropa, tEuropa + 0.3), sub: 'frozen shell, ocean underneath', subColor: '#7FD3FF' });
      } };
  } });

  return { duration: tEnd, hook: "If Earth were\n*Jupiter's* moon", captions: caps, shots };
}
