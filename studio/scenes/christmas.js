import * as E from '../engine.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project, dot } = E;
export const CAPS = 'christmas_lights';

const ll = (lat, lon, r = 1) => {
  const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};
// 70 large US cities (approximate lat/lon)
const CITIES = [[40.7,-74],[34.05,-118.2],[41.9,-87.6],[29.8,-95.4],[33.4,-112.1],[39.95,-75.2],[29.4,-98.5],[32.7,-117.2],[32.8,-96.8],[37.3,-121.9],[30.3,-97.7],[30.3,-81.7],[32.75,-97.3],[39.96,-83],[35.2,-80.8],[37.8,-122.4],[39.8,-86.2],[47.6,-122.3],[39.7,-105],[38.9,-77],[42.4,-71.1],[31.8,-106.4],[36.2,-86.8],[42.3,-83],[35.5,-97.5],[45.5,-122.7],[36.2,-115.1],[35.1,-90],[38.25,-85.8],[39.3,-76.6],[43.05,-87.9],[35.1,-106.6],[32.2,-110.9],[36.7,-119.8],[38.6,-121.5],[33.4,-111.8],[39.1,-94.6],[33.75,-84.4],[25.8,-80.2],[41.3,-96],[35.8,-78.6],[38.8,-104.8],[44.98,-93.3],[36.15,-95.99],[41.5,-81.7],[37.7,-97.3],[29.95,-90.1],[32.75,-97.1],[27.95,-82.5],[33.8,-118.2],[36.85,-76.3],[40.4,-80],[39.1,-84.5],[38.6,-90.2],[42.9,-78.9],[27.8,-97.4],[33.75,-117.9],[40.75,-111.9],[43.6,-116.2],[41.6,-93.6],[35.05,-85.3],[34.75,-92.3],[32.3,-90.2],[30.45,-91.15],[37.55,-77.45],[42.65,-73.75],[43.05,-76.15],[41.8,-71.4],[33.5,-86.8],[46.9,-96.8]];
const ME = [[30.05,31.25],[24.7,46.7],[21.5,39.2],[25.2,55.3],[35.7,51.4],[33.3,44.4],[31.95,35.9],[29.4,48],[25.3,51.5],[33.9,35.5],[36.2,37.2],[33.5,36.3]];

async function earthShot({ target, dist0, dist1, sunAway = true, boostFn, ov }) {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(34, E.W / E.H, 0.01, 1000);
  const e = await E.earth({ radius: 1, nightBoost: 1, hi: true });
  scene.add(e); scene.add(await E.starfield());
  const tp = ll(...target).normalize();
  // sun on the far side so the target is in deep night, terminator just off-frame
  const sun = tp.clone().multiplyScalar(-1).add(new THREE.Vector3(0, 0.15, 0)).normalize();
  e.userData.uni.sunDir.value.copy(sun);
  return {
    scene, camera: cam, bloom: [0.55, 0.45, 0.72], e, tp,
    update(lt, dur) {
      const k = easeOut(lt / Math.max(dur, 0.1));
      const d = lerp(dist0, dist1, k);
      const side = new THREE.Vector3(0, 1, 0).cross(tp).normalize();
      cam.position.copy(tp.clone().multiplyScalar(d)).add(side.multiplyScalar(0.06 * lt / 10)).add(new THREE.Vector3(0, -0.12 * d * 0.25, 0));
      cam.lookAt(tp.clone().multiplyScalar(0.92).add(new THREE.Vector3(0, -0.05, 0)));
      e.userData.uni.nightBoost.value = boostFn ? boostFn(lt) : 1;
    },
    overlay: ov,
  };
}

export async function config(caps) {
  const shots = [];
  // 1. Hook: the US at night from orbit
  shots.push({ t0: 0, t1: 3.75, build: async () => earthShot({ target: [37, -96], dist0: 2.9, dist1: 2.45, boostFn: (t) => 0.95 + 0.05 * Math.sin(t * 6) }) });

  // 2. Suomi NPP over the night side
  shots.push({ t0: 3.75, t1: 15.6, build: async () => {
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(38, E.W / E.H, 0.001, 1000);
    const e = await E.earth({ radius: 1, nightBoost: 0.8, hi: true });
    scene.add(e); scene.add(await E.starfield());
    const tp = ll(39, -92).normalize();
    e.userData.uni.sunDir.value.copy(ll(10, 40).normalize());
    const sat = await E.gltf('assets/suomi_npp.glb');
    const box = new THREE.Box3().setFromObject(sat); const sz = box.getSize(new THREE.Vector3()).length();
    sat.scale.setScalar(0.05 / sz);
    const piv = new THREE.Group(); piv.add(sat); scene.add(piv);
    const key = new THREE.DirectionalLight(0xfff1d6, 4.0); key.position.copy(ll(10, 40).multiplyScalar(5)); scene.add(key);
    scene.add(new THREE.HemisphereLight(0x9fb8ff, 0x101020, 0.9));
    const rim = new THREE.DirectionalLight(0x6fa8ff, 1.2); scene.add(rim);
    return {
      scene, camera: cam, bloom: [0.5, 0.4, 0.75],
      update(lt) {
        const orbitPos = ll(39 + lt * 0.35, -98 + lt * 1.1, 1.13);
        piv.position.copy(orbitPos);
        piv.lookAt(0, 0, 0); sat.rotation.set(0.3 + lt * 0.01, lt * 0.05, 0.2);
        const back = orbitPos.clone().normalize();
        const side = new THREE.Vector3(0, 1, 0).cross(back).normalize();
        cam.position.copy(orbitPos).add(back.clone().multiplyScalar(0.045)).add(side.multiplyScalar(-0.13 + lt * 0.002)).add(new THREE.Vector3(0, 0.02, 0));
        cam.lookAt(orbitPos.clone().add(back.clone().multiplyScalar(-0.025)));
        rim.position.copy(cam.position.clone().multiplyScalar(-1));
      },
      overlay(ctx, lt, dur, t) {
        const p = project(piv.position, cam);
        label(ctx, "Can't spot one roof", E.W / 2, 1080, { size: 46, alpha: ramp(t, 7.7, 8.0) * (1 - ramp(t, 9.2, 9.4)), sub: '✕  too small', subColor: '#FF6B6B' });
        label(ctx, 'Sees whole cities', E.W / 2, 1080, { size: 46, alpha: ramp(t, 9.4, 9.7) * (1 - ramp(t, 10.8, 11.0)), sub: '✓  city glow', subColor: '#7CFF8A' });
        const a = ramp(t, 13.7, 14.0);
        label(ctx, 'Suomi NPP', clamp(p.x, 260, 820), clamp(p.y - 230, 520, 1200), { size: 52, alpha: a, sub: 'NASA–NOAA satellite', pop: 0.9 + 0.1 * easeOut((t - 13.7) / 0.2) });
      },
    };
  } });

  // 3. US close-up: 70 cities, then the holiday brightening
  shots.push({ t0: 15.6, t1: 29.9, build: async () => {
    const s = await earthShot({ target: [37.5, -95], dist0: 1.9, dist1: 1.7, boostFn: (lt) => {
      const t = lt + 15.6; return 0.55 + 0.5 * smooth((t - 20.2) / 7.5); } });
    s.overlay = (ctx, lt, dur, t) => {
      const shown = Math.floor(70 * clamp((t - 17.6) / 1.4));
      for (let i = 0; i < shown; i++) {
        const c = CITIES[i]; const p = project(ll(c[0], c[1], 1.002), s.camera);
        dot(ctx, p, { r: 9, color: '#FFD84D', alpha: (t < 19.6 ? 1 : 1 - ramp(t, 19.6, 20.2)) });
      }
      label(ctx, `${shown} US cities`, E.W / 2, 470, { size: 58, alpha: ramp(t, 17.6, 17.8) * (1 - ramp(t, 19.8, 20.1)) });
      label(ctx, 'Day after Thanksgiving → New Year', E.W / 2, 470, { size: 40, alpha: ramp(t, 20.3, 20.6) * (1 - ramp(t, 25.6, 25.9)) });
      const pct = Math.round(lerp(0, 50, smooth((t - 26.3) / 1.4)));
      const lo = Math.round(lerp(0, 20, smooth((t - 26.3) / 0.6)));
      if (t > 26.2) bigText(ctx, `+${lo}–${pct}%`, E.W / 2, 500, { size: 150, color: '#FFD84D', alpha: ramp(t, 26.2, 26.4), glow: 'rgba(255,200,80,0.8)' });
      if (t > 26.4) label(ctx, 'brighter at night', E.W / 2, 620, { size: 40, bg: null, alpha: ramp(t, 26.5, 26.8) });
    };
    return s;
  } });

  // 4. The neighborhood: suburbs vs downtown (Blender model)
  shots.push({ t0: 29.9, t1: 44.4, cut: true, build: async () => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05070f); scene.fog = new THREE.FogExp2(0x070a16, 0.012);
    const cam = new THREE.PerspectiveCamera(45, E.W / E.H, 0.1, 600);
    const g = await E.gltf('assets/neighborhood.glb'); scene.add(g);
    const xmas = [], down = [];
    g.traverse((o) => { if (o.isMesh) { const m = o.material; if (m.name.startsWith('xmas')) { xmas.push(m); m.userData.base = 1.6; } if (m.name.startsWith('downtown')) { down.push(m); m.userData.base = 0.55; } if (m.name.startsWith('window_warm')) m.emissiveIntensity = 0.6; } });
    scene.add(new THREE.HemisphereLight(0x5a6ea8, 0x0a0c14, 0.55));
    const moon = new THREE.DirectionalLight(0x9db4ff, 0.7); moon.position.set(-40, 80, 30); scene.add(moon);
    const sky = await E.starfield(500, 0.35); scene.add(sky);
    return {
      scene, camera: cam, bloom: [0.75, 0.35, 0.55], exposure: 1.0,
      update(lt, dur, t) {
        // aerial orbit, drifting from downtown out to the suburbs, then back
        const a = -0.6 + lt * 0.035;
        const pull = smooth((t - 33.8) / 3) * (1 - smooth((t - 40.8) / 2.5));
        const r = lerp(34, 40, pull), h = lerp(30, 34, pull);
        const fx = lerp(0, 24, pull), fz = lerp(0, -18, pull);
        cam.position.set(fx + Math.cos(a) * r, h, fz + Math.sin(a) * r);
        cam.lookAt(fx, 2, fz);
        const sub = lerp(0.35, 2.4, smooth((t - 37.8) / 2.6));
        for (const m of xmas) m.emissiveIntensity = m.userData.base * sub * (0.9 + 0.1 * Math.sin(t * 7 + m.id));
        const dn = lerp(1.0, 1.25, smooth((t - 41.5) / 1.5));
        for (const m of down) m.emissiveIntensity = m.userData.base * dn;
      },
      overlay(ctx, lt, dur, t) {
        label(ctx, 'Downtown', E.W / 2, 1040, { size: 50, alpha: ramp(t, 32.3, 32.6) * (1 - ramp(t, 34.0, 34.3)) });
        label(ctx, 'Suburbs', E.W / 2, 1040, { size: 50, alpha: ramp(t, 34.3, 34.6) * (1 - ramp(t, 38.0, 38.3)) });
        label(ctx, 'Suburbs', E.W / 2, 470, { size: 50, alpha: ramp(t, 38.3, 38.6) * (1 - ramp(t, 41.0, 41.3)), sub: '+30 to 50% brighter' });
        label(ctx, 'Downtown', E.W / 2, 470, { size: 50, alpha: ramp(t, 41.1, 41.4), sub: '+20 to 30% brighter' });
      },
    };
  } });

  // 5. Middle East during Ramadan
  shots.push({ t0: 44.4, t1: 51.95, build: async () => {
    const s = await earthShot({ target: [28, 42], dist0: 2.2, dist1: 1.8, boostFn: (lt) => 0.7 + 0.55 * smooth((lt + 44.4 - 48.6) / 2.0) });
    s.overlay = (ctx, lt, dur, t) => {
      for (const c of ME) dot(ctx, project(ll(c[0], c[1], 1.002), s.camera), { r: 8, color: '#7CFFB0', alpha: ramp(t, 46.4, 47.0) * (1 - ramp(t, 48.3, 48.8)) });
      label(ctx, 'Middle Eastern cities', E.W / 2, 470, { size: 46, alpha: ramp(t, 46.3, 46.6) * (1 - ramp(t, 48.6, 48.9)) });
      if (t > 49.0) bigText(ctx, '50%+', E.W / 2, 480, { size: 150, color: '#7CFFB0', alpha: ramp(t, 49.0, 49.2), glow: 'rgba(120,255,170,0.7)' });
      label(ctx, 'brighter during Ramadan', E.W / 2, 600, { size: 40, bg: null, alpha: ramp(t, 50.0, 50.3) });
    };
    return s;
  } });

  // 6. Your house + ladder, camera rises
  shots.push({ t0: 51.95, t1: 55.05, cut: true, build: async () => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060812); scene.fog = new THREE.FogExp2(0x070a16, 0.02);
    const cam = new THREE.PerspectiveCamera(42, E.W / E.H, 0.1, 400);
    const g = await E.gltf('assets/ladder_house.glb'); scene.add(g);
    g.traverse((o) => { if (o.isMesh) { const m = o.material; if (m.name.startsWith('xmas')) m.emissiveIntensity = 2.2; if (m.name.startsWith('window_warm')) m.emissiveIntensity = 0.9; if (m.name.startsWith('flame')) m.emissiveIntensity = 2; } });
    scene.add(new THREE.HemisphereLight(0x5a6ea8, 0x0a0c14, 0.7));
    const moon = new THREE.DirectionalLight(0xa9bcff, 0.9); moon.position.set(-10, 20, -12); scene.add(moon);
    const porch = new THREE.PointLight(0xffb070, 7, 14, 2); porch.position.set(0, 2.2, 3.2); scene.add(porch);
    scene.add(await E.starfield(300, 0.4));
    return {
      scene, camera: cam, bloom: [0.7, 0.4, 0.6], exposure: 1.05,
      update(lt) {
        const k = ease(lt / 3.1);
        cam.position.set(lerp(6.5, 2.5, k), lerp(2.4, 24, k * k), lerp(12.5, 9, k));
        cam.lookAt(0.8, lerp(2.0, 0, k), lerp(1.5, 0, k));
      },
    };
  } });

  // 7. Pull back to orbit (echo of the hook)
  shots.push({ t0: 55.05, t1: 57.2, cut: true, build: async () => earthShot({ target: [37, -96], dist0: 1.25, dist1: 2.7, boostFn: () => 1.0 }) });

  return { duration: 57.2, hook: 'NASA can see your\n*Christmas lights*', captions: caps, shots };
}
