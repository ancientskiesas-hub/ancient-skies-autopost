import * as E from '../engine.js';
import { at } from './common.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'Venus_sour_candy';

async function venusGlobe(radius = 1) {
  const g = await E.planet('tex/venus_clouds.jpg', { radius, rough: 0.95, bump: 'tex/venus_clouds.jpg', bumpScale: 0.6, atmColor: 0xffd38a, atmK: 1.0 });
  const hz = E.atmosphere(radius * 1.001, 0xfff0c8, 2.5, 0.6, true); g.add(hz);
  return g;
}
async function candies() {
  const c = await E.gltf('assets/candy.glb');
  c.traverse((o) => { if (o.isMesh) { const m = o.material; if (m.name.startsWith('candy')) { m.transmission = 0; m.roughness = 0.35; m.clearcoat = 0.6; m.emissive = m.color.clone().multiplyScalar(0.12); } } });
  return c;
}

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const tSour = T('sour candy gets'), tCitric = T('citric'), tMalic = T('malic'), tLevel = T('venus is a'), tDrop = T('made of droplets'), t75 = T('roughly 75'), tBill = T('billions'), tRain = T('and it actually'), tNever = T('never reaches'), tEvap = T('evaporate'), tSurf = T('because the surface'), t465 = T("it's about 465"), tLead = T('melt lead'), tPress = T('and the air pressure'), tKm = T('a kilometer'), tNext = T('so next time'), tWin = T('venus would win'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const shots = [];
  const light = (scene) => { const k = new THREE.DirectionalLight(0xfff2dc, 3.2); k.position.set(5, 3, 6); scene.add(k); scene.add(new THREE.AmbientLight(0x8070a0, 0.35)); const r = new THREE.DirectionalLight(0xffb070, 1.5); r.position.set(-5, -2, -3); scene.add(r); };

  // A. Hook: sour candies tumbling toward Venus
  shots.push({ t0: 0, t1: tSour - 0.1, build: async () => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(38, E.W / E.H, 0.01, 1000);
    const v = await venusGlobe(3); v.position.set(0, -4.6, -6); scene.add(v);
    const c = await candies(); c.scale.setScalar(0.5); scene.add(c);
    scene.add(await E.starfield()); light(scene);
    return { scene, camera: cam, bloom: [0.45, 0.4, 0.8],
      update(lt) { cam.position.set(0, 0.3, 4.2 - lt * 0.15); cam.lookAt(0, -0.6, 0); c.position.set(0, 0.6 - lt * 0.25, 0); c.rotation.set(lt * 0.4, lt * 0.6, lt * 0.2); v.rotation.y = lt * 0.04; } };
  } });

  // B. Candy close-up: citric + malic acid
  shots.push({ t0: tSour - 0.1, t1: tLevel - 0.15, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x120a18);
    const cam = new THREE.PerspectiveCamera(36, E.W / E.H, 0.01, 100);
    const c = await candies(); scene.add(c); light(scene);
    const env = new THREE.PointLight(0xff7ad0, 8, 20, 2); env.position.set(-3, 2, 3); scene.add(env);
    return { scene, camera: cam, bloom: [0.35, 0.4, 0.85],
      update(lt) { const a = lt * 0.25; cam.position.set(Math.sin(a) * 6.2, 2.2, Math.cos(a) * 6.2); cam.lookAt(0, -0.5, -0.6); },
      overlay(ctx, lt, dur, t) {
        label(ctx, 'Citric acid', E.W / 2 - 200, 470, { size: 46, alpha: ramp(t, tCitric, tCitric + 0.2), border: 'rgba(255,220,80,0.7)' });
        label(ctx, 'Malic acid', E.W / 2 + 200, 470, { size: 46, alpha: ramp(t, tMalic, tMalic + 0.2), border: 'rgba(120,255,120,0.7)' });
        label(ctx, 'Sour, but safe to eat', E.W / 2, 1060, { size: 42, alpha: ramp(t, tMalic + 1.6, tMalic + 1.9), sub: 'mild acids' });
      } };
  } });

  // C. Venus: clouds of sulfuric acid
  shots.push({ t0: tLevel - 0.15, t1: tRain - 0.15, build: async () => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(36, E.W / E.H, 0.01, 1000);
    const v = await venusGlobe(1); scene.add(v); scene.add(await E.starfield());
    const k = new THREE.DirectionalLight(0xfff6e8, 3.4); k.position.set(4, 1, 3); scene.add(k); scene.add(new THREE.AmbientLight(0x403028, 0.3));
    // acid droplets drifting past the camera
    const drops = new THREE.Group(); const r = E.rng(8);
    const dm = new THREE.MeshPhysicalMaterial({ color: 0xfff0a0, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.8, emissive: 0x403000 });
    for (let i = 0; i < 70; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.004 + r() * 0.01, 16, 12), dm); s.userData = { p: new THREE.Vector3((r() - 0.5) * 0.25, (r() - 0.5) * 0.45, (r() - 0.5) * 0.2), v: 0.01 + r() * 0.02 }; drops.add(s); }
    scene.add(drops);
    return { scene, camera: cam, bloom: [0.4, 0.4, 0.85],
      update(lt, dur, t) {
        const z = ease((t - tDrop + 0.5) / 2.5);
        cam.position.set(lerp(0.6, 0.25, z), lerp(0.2, 0.05, z), lerp(3.6, 1.28, z)); cam.lookAt(0, 0, 0);
        v.rotation.y = lt * 0.05;
        drops.visible = z > 0.6;
        drops.children.forEach((d) => { d.position.copy(cam.position).add(new THREE.Vector3(d.userData.p.x, d.userData.p.y + ((lt * d.userData.v) % 0.45) - 0.22, -0.35 + d.userData.p.z)); });
      },
      overlay(ctx, lt, dur, t) {
        label(ctx, 'Venus', E.W / 2, 450, { size: 54, alpha: ramp(t, tLevel + 0.2, tLevel + 0.4) * (1 - ramp(t, tDrop - 0.3, tDrop)) });
        label(ctx, 'Droplets of sulfuric acid', E.W / 2, 450, { size: 46, alpha: ramp(t, tDrop + 0.3, tDrop + 0.6) * (1 - ramp(t, t75 - 0.2, t75)) });
        if (t > t75) { const p = Math.round(lerp(0, 90, smooth((t - t75 - 0.6) / 1.6))); bigText(ctx, `75–${Math.max(75, p)}%+`, E.W / 2, 470, { size: 130, color: '#FFE45A', alpha: ramp(t, t75, t75 + 0.2) * (1 - ramp(t, tBill - 0.3, tBill)), glow: 'rgba(255,220,60,0.7)' }); label(ctx, 'pure acid', E.W / 2, 580, { size: 40, bg: null, alpha: ramp(t, t75 + 0.4, t75 + 0.6) * (1 - ramp(t, tBill - 0.3, tBill)) }); }
        if (t > tBill) { bigText(ctx, 'BILLIONS', E.W / 2, 470, { size: 140, color: '#FF6B6B', alpha: ramp(t, tBill, tBill + 0.2), glow: 'rgba(255,80,80,0.6)' }); label(ctx, 'of times more acidic than anywhere life survives on Earth', E.W / 2, 590, { size: 30, alpha: ramp(t, tBill + 0.5, tBill + 0.8) }); }
      } };
  } });

  // D. Acid rain that never lands (virga), cross-section view
  shots.push({ t0: tRain - 0.15, t1: tSurf - 0.15, cut: true, build: async () => {
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(45, E.W / E.H, 0.1, 400);
    // sky gradient backdrop
    const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#e9cf8f'); gr.addColorStop(0.35, '#d79a48'); gr.addColorStop(0.75, '#a2481b'); gr.addColorStop(1, '#5a1e0a'); x.fillStyle = gr; x.fillRect(0, 0, 4, 512);
    const bgT = new THREE.CanvasTexture(c); bgT.colorSpace = THREE.SRGBColorSpace; scene.background = bgT;
    scene.fog = new THREE.Fog(0xb0602a, 20, 120);
    const ground = new THREE.Mesh(E.terrain({ size: 300, seg: 160, height: 4, seed: 9, craters: 6 }), new THREE.MeshStandardMaterial({ map: await E.tex('tex/venus_surface.jpg', { repeat: [3, 3] }), color: 0xd07a40, roughness: 1 }));
    ground.position.y = -20; scene.add(ground);
    // cloud deck
    const cloud = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: await E.tex('tex/venus_clouds.jpg', { repeat: [3, 3] }), color: 0xfff0c0, transparent: true, opacity: 0.92, side: THREE.DoubleSide }));
    cloud.rotation.x = Math.PI / 2; cloud.position.y = 22; scene.add(cloud);
    // rain streaks
    const N = 1600; const geo = new THREE.BufferGeometry(); const pos = new Float32Array(N * 6); const r = E.rng(5); const seeds = [];
    for (let i = 0; i < N; i++) seeds.push([(r() - 0.5) * 70, (r() - 0.5) * 40, r()]);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xffffe0, transparent: true, opacity: 1.0 })); scene.add(rain);
    const sunL = new THREE.HemisphereLight(0xffd9a0, 0x7a2a10, 1.6); scene.add(sunL);
    return { scene, camera: cam, bloom: [0.35, 0.4, 0.85], exposure: 1.0,
      update(lt, dur, t) {
        cam.position.set(0, -2, 40 - lt * 0.5); cam.lookAt(0, 7, 0);
        const rainOn = ramp(t, tRain + 0.4, tRain + 1.0);
        for (let i = 0; i < N; i++) {
          const [sx, sz, ph] = seeds[i]; const y = 21 - (((lt * 0.35 + ph) % 1) * 30); // falls from 21 down to -9
          const fade = y < 2 ? 0 : 1; const len = fade ? 2.2 : 0;
          pos.set([sx, y, sz, sx, y - len * rainOn, sz], i * 6);
        }
        geo.attributes.position.needsUpdate = true;
      },
      overlay(ctx, lt, dur, t) {
        // evaporation line
        const a = ramp(t, tNever - 0.2, tNever + 0.2);
        ctx.save(); ctx.globalAlpha = a; ctx.setLineDash([18, 14]); ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(60, 1130); ctx.lineTo(E.W - 60, 1130); ctx.stroke(); ctx.restore();
        label(ctx, 'Acid rain', E.W / 2, 450, { size: 50, alpha: ramp(t, tRain + 0.3, tRain + 0.6) });
        label(ctx, 'never reaches the ground', E.W / 2, 1060, { size: 40, alpha: ramp(t, tNever, tNever + 0.3) * (1 - ramp(t, tEvap - 0.4, tEvap - 0.1)) });
        label(ctx, 'evaporates on the way down', E.W / 2, 1060, { size: 40, alpha: ramp(t, tEvap - 0.1, tEvap + 0.2), sub: 'too hot below' });
      } };
  } });

  // E. The surface: 465C and 90x pressure
  shots.push({ t0: tSurf - 0.15, t1: tNext - 0.15, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xb46a2c); scene.fog = new THREE.FogExp2(0xb8692a, 0.028);
    const cam = new THREE.PerspectiveCamera(44, E.W / E.H, 0.05, 300);
    const ground = new THREE.Mesh(E.terrain({ size: 260, seg: 240, height: 6, seed: 12, craters: 10 }), new THREE.MeshStandardMaterial({ map: await E.tex('tex/venus_surface.jpg', { repeat: [5, 5] }), color: 0xc47b48, roughness: 0.95, bumpMap: await E.tex('tex/venus_surface.jpg', { repeat: [5, 5], srgb: false }), bumpScale: 1.5 }));
    scene.add(ground);
    // flat basalt slabs in the foreground
    const r = E.rng(2); const rock = new THREE.MeshStandardMaterial({ color: 0x5a3220, roughness: 0.9 });
    scene.add(new THREE.HemisphereLight(0xffc27a, 0x5a2410, 1.8));
    const d = new THREE.DirectionalLight(0xffb060, 1.4); d.position.set(10, 20, 5); scene.add(d);
    return { scene, camera: cam, bloom: [0.4, 0.4, 0.8], exposure: 1.0,
      update(lt) { cam.position.set(lt * 0.25, 3.2 + Math.sin(lt * 0.5) * 0.1, 12 - lt * 0.5); cam.lookAt(lt * 0.25 + 2, 1.5, -20); },
      overlay(ctx, lt, dur, t) {
        // heat shimmer tint
        ctx.save(); ctx.globalAlpha = 0.12 + 0.04 * Math.sin(t * 5); ctx.fillStyle = '#ff7a20'; ctx.fillRect(0, 0, E.W, E.H); ctx.restore();
        if (t > t465 && t < tPress) { const v = Math.round(lerp(0, 465, smooth((t - t465 - 0.4) / 1.2))); bigText(ctx, `${v}°C`, E.W / 2, 470, { size: 170, color: '#FFE45A', alpha: ramp(t, t465, t465 + 0.2) * (1 - ramp(t, tPress - 0.3, tPress)), glow: 'rgba(255,140,40,0.8)' }); label(ctx, `${Math.round(v * 9 / 5 + 32)}°F`, E.W / 2, 590, { size: 40, bg: null, alpha: ramp(t, t465 + 0.3, t465 + 0.5) * (1 - ramp(t, tPress - 0.3, tPress)) }); }
        label(ctx, 'Lead melts at 327°C', E.W / 2, 1060, { size: 42, alpha: ramp(t, tLead, tLead + 0.2) * (1 - ramp(t, tPress - 0.3, tPress)) });
        if (t > tPress) { bigText(ctx, '90×', E.W / 2, 470, { size: 190, color: '#FFE45A', alpha: ramp(t, tPress + 0.3, tPress + 0.5), glow: 'rgba(255,140,40,0.8)' }); label(ctx, "Earth's air pressure", E.W / 2, 600, { size: 40, bg: null, alpha: ramp(t, tPress + 0.5, tPress + 0.7) }); }
        label(ctx, '≈ 900 m underwater', E.W / 2, 1060, { size: 46, alpha: ramp(t, tKm - 0.2, tKm + 0.1), sub: 'the same squeeze' });
      } };
  } });

  // F. Winner: Venus
  shots.push({ t0: tNext - 0.15, t1: tEnd, build: async () => {
    const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(38, E.W / E.H, 0.01, 1000);
    const v = await venusGlobe(1.3); v.position.set(0, -1.2, -1); scene.add(v);
    const c = await candies(); c.scale.setScalar(0.32); c.position.set(0, 1.55, 0.6); scene.add(c);
    scene.add(await E.starfield()); light(scene);
    return { scene, camera: cam, bloom: [0.45, 0.4, 0.8],
      update(lt) { cam.position.set(0, 0.2, 5.6 - lt * 0.12); cam.lookAt(0, 0.1, 0); c.rotation.set(lt * 0.3, lt * 0.5, 0); v.rotation.y = lt * 0.05; },
      overlay(ctx, lt, dur, t) {
        label(ctx, 'Sour challenge', E.W / 2, 450, { size: 50, alpha: ramp(t, tNext + 0.3, tNext + 0.6) });
        if (t > tWin) label(ctx, 'WINNER: VENUS', E.W / 2, 1060, { size: 60, alpha: ramp(t, tWin, tWin + 0.15), pop: 0.8 + 0.2 * easeOut((t - tWin) / 0.25), border: 'rgba(255,215,80,0.9)', color: '#FFD84D' });
      } };
  } });

  return { duration: tEnd, hook: 'Sour candy vs\nthe clouds of *Venus*', captions: caps, shots };
}
