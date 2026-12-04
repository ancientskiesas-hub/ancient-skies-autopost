import * as E from '../engine.js';
import { ll, at } from './common.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = '15_seconds_without_a_suit';

async function moonScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const cam = new THREE.PerspectiveCamera(40, E.W / E.H, 0.05, 3000);
  const g = E.terrain({ size: 260, seg: 280, height: 2.2, seed: 4, craters: 70 });
  const map = await E.tex('tex/lunar_terrain.jpg', { repeat: [7, 7] });
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, color: 0xb9b9b9, roughness: 1, bumpMap: map, bumpScale: 0.6 }));
  ground.receiveShadow = true; scene.add(ground);
  const sun = new THREE.DirectionalLight(0xffffff, 3.4); sun.position.set(-30, 18, 20); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 120 }); sun.shadow.bias = -0.0005;
  scene.add(sun); scene.add(new THREE.AmbientLight(0x404858, 0.25));
  scene.add(await E.starfield(1500, 0.5));
  const earth = await E.earth({ radius: 40, hi: false, dayOnly: false }); earth.userData.uni.sunDir.value.set(-1, 0.2, 0.9).normalize();
  earth.position.set(-60, 150, -520); earth.scale.setScalar(0.75); scene.add(earth);
  const astro = await E.gltf('assets/astronaut.glb');
  const box = new THREE.Box3().setFromObject(astro); const h = box.getSize(new THREE.Vector3()).y; astro.scale.setScalar(1.8 / h);
  const b2 = new THREE.Box3().setFromObject(astro); astro.position.y -= b2.min.y;
  astro.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const piv = new THREE.Group(); piv.add(astro); scene.add(piv);
  // drop the astronaut onto the terrain height at origin
  const ray = new THREE.Raycaster(new THREE.Vector3(0, 50, 0), new THREE.Vector3(0, -1, 0));
  const hit = ray.intersectObject(ground)[0]; piv.position.y = hit ? hit.point.y : 0;
  return { scene, cam, piv, earth, sun };
}

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const tSo = T('so what would'), tReal = T('the real problem'), tStr = T('but it gets'), tIn = T('in 1966'), tRes = T('research from'), tKeep = T('so on the moon', 40), tEnd = caps[caps.length - 1].t1 + 0.5;
  const tExplode = T("you don't explode"), tHold = T('hold you together'), tOxy = T('the oxygen'), tBlack = T('you black out'), tBoil = T('liquids boil'), tTongue = T('tongue started'), tSurv = T('he survived'), tRep = T('was repressurized'), t90 = T('up to about 90'), t15b = T('15 seconds is');
  const shots = [];
  const timer = (ctx, t, t0, from, y = 470, color = '#FFD84D', label2 = 'seconds') => {
    const left = Math.max(0, from - (t - t0));
    bigText(ctx, `${Math.ceil(left)}`, E.W / 2, y, { size: 200, color, alpha: ramp(t, t0, t0 + 0.2), glow: color });
    label(ctx, label2, E.W / 2, y + 125, { size: 38, bg: null, alpha: ramp(t, t0, t0 + 0.2) });
  };

  // A. Hook on the Moon
  shots.push({ t0: 0, t1: tSo - 0.1, build: async () => {
    const m = await moonScene();
    return { scene: m.scene, camera: m.cam, bloom: [0.4, 0.4, 0.85],
      update(lt) { const k = easeOut(lt / 5); const y0 = m.piv.position.y;
        m.cam.position.set(lerp(1.5, 1.2, k), y0 + 0.55, lerp(5.2, 4.2, k));
        const dir = new THREE.Vector3(0, y0 + 3.3, 0).sub(m.cam.position).normalize();
        m.earth.position.copy(m.cam.position).add(dir.multiplyScalar(520));
        m.cam.lookAt(0, y0 + 1.9, 0); m.piv.rotation.y = 0.25; } };
  } });

  // B. You don't explode
  shots.push({ t0: tSo - 0.1, t1: tReal - 0.2, build: async () => {
    const m = await moonScene();
    return { scene: m.scene, camera: m.cam, bloom: [0.4, 0.4, 0.85],
      update(lt) { const a = 0.9 + lt * 0.08; m.cam.position.set(Math.sin(a) * 3.2, m.piv.position.y + 1.25, Math.cos(a) * 3.2); m.cam.lookAt(0, m.piv.position.y + 1.0, 0); },
      overlay(ctx, lt, dur, t) {
        label(ctx, 'No exploding', E.W / 2, 1060, { size: 50, alpha: ramp(t, tExplode + 0.3, tExplode + 0.5) * (1 - ramp(t, tHold - 0.9, tHold - 0.7)), sub: '✕  movie myth', subColor: '#FF6B6B' });
        label(ctx, 'Skin holds you together', E.W / 2, 1060, { size: 46, alpha: ramp(t, tHold - 0.6, tHold - 0.4), sub: '✓  stays intact', subColor: '#7CFF8A' });
      } };
  } });

  // C. The air: oxygen drains, vision fades
  shots.push({ t0: tReal - 0.2, t1: tStr - 0.15, build: async () => {
    const m = await moonScene();
    return { scene: m.scene, camera: m.cam, bloom: [0.4, 0.4, 0.85],
      update(lt) { const k = ease(lt / 12); m.cam.position.set(lerp(1.6, 0.75, k), m.piv.position.y + lerp(1.7, 1.62, k), lerp(1.4, 0.95, k)); m.cam.lookAt(0, m.piv.position.y + 1.55, 0); },
      overlay(ctx, lt, dur, t) {
        const air = 1 - ramp(t, tReal + 1.6, tReal + 3.2);
        label(ctx, 'Air on the Moon', E.W / 2, 1060, { size: 44, alpha: ramp(t, tReal + 0.8, tReal + 1.1) * (1 - ramp(t, tOxy - 0.4, tOxy)), sub: air > 0.02 ? `${Math.round(air * 100)}%` : 'basically none', subColor: '#FF6B6B' });
        // O2 bar
        const o2 = 1 - ramp(t, tOxy + 0.2, tBlack);
        const a = ramp(t, tOxy, tOxy + 0.3);
        if (a > 0) {
          ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, 190, 1010, 700, 60, 30); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fill();
          E.roundRect(ctx, 196, 1016, 688 * o2, 48, 24); ctx.fillStyle = o2 > 0.35 ? '#5AC8FF' : '#FF6B6B'; ctx.fill();
          ctx.font = '800 34px Inter'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('O₂ to your brain', E.W / 2, 970); ctx.restore();
        }
        if (t > T('and in about 10') - 0.1 && t < tBlack + 0.6) timer(ctx, t, T('and in about 10') - 0.1, 15, 470, '#FF6B6B', 'seconds of consciousness');
        // blackout
        const bo = ramp(t, tBlack - 0.2, tBlack + 0.5) * (1 - ramp(t, tStr - 0.6, tStr - 0.15));
        if (bo > 0) { const g = ctx.createRadialGradient(E.W / 2, E.H / 2, E.H * 0.1 * (1 - bo), E.W / 2, E.H / 2, E.H * 0.7); g.addColorStop(0, `rgba(0,0,0,${bo * 0.5})`); g.addColorStop(1, `rgba(0,0,0,${bo})`); ctx.fillStyle = g; ctx.fillRect(0, 0, E.W, E.H); }
      } };
  } });

  // D. Liquids boil at body temperature
  shots.push({ t0: tStr - 0.15, t1: tIn - 0.2, cut: true, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x02030a);
    const cam = new THREE.PerspectiveCamera(40, E.W / E.H, 0.01, 100); cam.position.set(0, 0, 6);
    // a floating water blob that starts to bubble
    const blobG = new THREE.IcosahedronGeometry(1, 64); const base = blobG.attributes.position.array.slice();
    const blob = new THREE.Mesh(blobG, new THREE.MeshPhysicalMaterial({ color: 0x3aa0ff, roughness: 0.1, clearcoat: 1, emissive: 0x0a2850, emissiveIntensity: 0.5 }));
    scene.add(blob);
    const bubbles = new THREE.Group(); const r = E.rng(3);
    const bm = new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 });
    for (let i = 0; i < 90; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.03 + r() * 0.08, 16, 12), bm); s.userData = { d: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), t0: r() * 3, v: 0.4 + r() * 0.8 }; bubbles.add(s); }
    scene.add(bubbles);
    const k1 = new THREE.DirectionalLight(0xffffff, 3); k1.position.set(3, 4, 5); scene.add(k1); scene.add(new THREE.AmbientLight(0x6080ff, 0.4));
    scene.add(await E.starfield(50, 0.4));
    return { scene, camera: cam, bloom: [0.5, 0.4, 0.8],
      update(lt, dur, t) {
        const boil = ramp(t, tBoil, tBoil + 1.2);
        const p = blobG.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2]; const n = Math.sin(x * 5 + lt * 3) * Math.sin(y * 6 - lt * 2.5) * Math.sin(z * 4 + lt * 2); const s = 1 + n * (0.04 + 0.12 * boil); p.setXYZ(i, x * s, y * s, z * s); }
        p.needsUpdate = true; blobG.computeVertexNormals();
        blob.rotation.y = lt * 0.3;
        bubbles.children.forEach((b) => { const u = ((lt - b.userData.t0) * b.userData.v) % 2.2; b.visible = boil > 0.05 && u > 0; b.position.copy(b.userData.d).multiplyScalar(1.0 + u * 1.2); b.scale.setScalar(boil * (1 - u / 2.2)); });
        cam.position.z = lerp(6.5, 5.2, lt / dur);
      },
      overlay(ctx, lt, dur, t) {
        label(ctx, 'No air pressure', E.W / 2, 450, { size: 50, alpha: ramp(t, T('with no air') , T('with no air') + 0.3) });
        label(ctx, 'Water boils at body temperature', E.W / 2, 1060, { size: 40, alpha: ramp(t, tBoil + 0.4, tBoil + 0.7), sub: '37°C / 98.6°F' });
      } };
  } });

  // E. 1966 vacuum chamber test
  shots.push({ t0: tIn - 0.2, t1: tRes - 0.2, cut: true, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0d12); scene.fog = new THREE.Fog(0x0b0d12, 18, 45);
    const cam = new THREE.PerspectiveCamera(42, E.W / E.H, 0.05, 200);
    const ch = await E.gltf('assets/chamber.glb'); ch.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); scene.add(ch);
    let lamp = null; ch.traverse((o) => { if (o.isMesh && o.material.name.startsWith('warning')) lamp = o.material; });
    const astro = await E.gltf('assets/astronaut.glb'); const bb = new THREE.Box3().setFromObject(astro); astro.scale.setScalar(1.8 / bb.getSize(new THREE.Vector3()).y);
    const b2 = new THREE.Box3().setFromObject(astro); astro.position.y = -b2.min.y + 0.0; astro.rotation.y = 0.3; scene.add(astro);
    const top = new THREE.SpotLight(0xdfe8ff, 22, 20, 0.7, 0.5, 1.5); top.position.set(0, 4.2, 0); top.target.position.set(0, 0, 0); scene.add(top, top.target);
    const fill = new THREE.PointLight(0xffd9a8, 12, 30, 2); fill.position.set(3, 3, 6); scene.add(fill);
    const red = new THREE.PointLight(0xff2a1a, 0, 10, 2); red.position.set(-1.4, 3.9, 2.3); scene.add(red);
    scene.add(new THREE.HemisphereLight(0x8090b0, 0x101015, 0.6));
    return { scene, camera: cam, bloom: [0.5, 0.4, 0.75],
      update(lt, dur, t) {
        const k = ease(lt / dur);
        cam.position.set(lerp(2.6, 0.9, k), lerp(2.0, 1.85, k), lerp(8.8, 4.6, k)); cam.lookAt(0, 1.4, 0);
        const alarm = t > T('lost his suit') && t < tSurv ? (Math.sin(t * 9) > 0 ? 1 : 0.15) : 0.1;
        if (lamp) lamp.emissiveIntensity = alarm * 6; red.intensity = alarm * 12;
      },
      overlay(ctx, lt, dur, t) {
        label(ctx, '1966  ·  NASA vacuum chamber', E.W / 2, 450, { size: 44, alpha: ramp(t, tIn + 0.2, tIn + 0.5) });
        // pressure gauge
        const drop = ramp(t, T('lost his suit') + 0.3, T('lost his suit') + 1.2), up = ramp(t, tRep, tRep + 1.0);
        const p = lerp(lerp(100, 2, drop), 100, up);
        label(ctx, `Suit pressure ${Math.round(p)}%`, E.W / 2, 1060, { size: 44, alpha: ramp(t, T('lost his suit'), T('lost his suit') + 0.3) * (1 - ramp(t, tTongue - 0.6, tTongue - 0.3)), color: p < 50 ? '#FF6B6B' : '#fff' });
        label(ctx, 'Last memory: saliva boiling', E.W / 2, 1060, { size: 42, alpha: ramp(t, tTongue - 0.3, tTongue) * (1 - ramp(t, tSurv - 0.3, tSurv)) });
        label(ctx, '✓ He survived', E.W / 2, 1060, { size: 52, alpha: ramp(t, tSurv, tSurv + 0.2), sub: 'chamber repressurized in seconds', subColor: '#7CFF8A' });
      } };
  } });

  // F. Up to 90 seconds, back on the Moon
  shots.push({ t0: tRes - 0.2, t1: tKeep - 0.2, build: async () => {
    const m = await moonScene();
    return { scene: m.scene, camera: m.cam, bloom: [0.4, 0.4, 0.85],
      update(lt) { const a = -0.6 - lt * 0.05; m.cam.position.set(Math.sin(a) * 7, m.piv.position.y + 2.2, Math.cos(a) * 7); m.cam.lookAt(0, m.piv.position.y + 1.2, 0); },
      overlay(ctx, lt, dur, t) {
        label(ctx, '1950s–60s research', E.W / 2, 1060, { size: 44, alpha: ramp(t, tRes + 0.3, tRes + 0.6) * (1 - ramp(t, t90 - 0.3, t90)) });
        if (t > t90) { bigText(ctx, '90', E.W / 2, 470, { size: 220, color: '#7CFF8A', alpha: ramp(t, t90, t90 + 0.2), glow: '#7CFF8A' }); label(ctx, 'seconds max, with fast help', E.W / 2, 600, { size: 38, bg: null, alpha: ramp(t, t90 + 0.2, t90 + 0.4) }); }
      } };
  } });

  // G. Keep your helmet on
  shots.push({ t0: tKeep - 0.2, t1: tEnd, build: async () => {
    const m = await moonScene();
    return { scene: m.scene, camera: m.cam, bloom: [0.4, 0.4, 0.85],
      update(lt) { const k = easeOut(lt / 4); const y0 = m.piv.position.y;
        m.cam.position.set(lerp(0.9, 1.3, k), y0 + lerp(1.4, 0.6, k), lerp(2.0, 4.8, k));
        const dir = new THREE.Vector3(0, y0 + 3.3, 0).sub(new THREE.Vector3(1.3, y0 + 0.6, 4.8)).normalize();
        m.earth.position.copy(new THREE.Vector3(1.3, y0 + 0.6, 4.8)).add(dir.multiplyScalar(520));
        m.cam.lookAt(0, y0 + lerp(1.5, 1.9, k), 0); m.piv.rotation.y = 0.25; },
      overlay(ctx, lt, dur, t) { if (t > t15b - 0.1) timer(ctx, t, t15b - 0.1, 15, 760, '#FFD84D', 'seconds'); } };
  } });

  return { duration: tEnd, hook: '15 seconds without\na *helmet* on the Moon', captions: caps, shots };
}
