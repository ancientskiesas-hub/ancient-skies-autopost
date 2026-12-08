import * as E from '../engine.js';
import { at } from './common.js';
import * as K from './dec7_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, shade, photo, photoCard } = K;
export const CAPS = 'iss_solar_wing';

export async function config(caps) {
  const T = K.finder(caps);
  const tThird = T('third'), tThink = T("you'd"), tNope = T('nope'), tOrig = T('original'), t2000 = T('2000'), t20 = T('20'), tWear = T('wearing'),
    tInstead = T('instead'), tTop = T('right on'), tCool = T('cool'), tArrays = T('arrays'), tYoga = T('yoga'), tBolted = T('bolted'), tUnroll = T('unroll'),
    tMotors = T('no motors'), tEnergy = T('energy'), t60 = T('60'), tNov = T('november'), tAstro = T('astronauts'), tSeven = T('seven'), tFinal = T('final'),
    tTakes = T('that takes'), t160 = T('160'), t215 = T('215'), tTwist = T('twist'), tPlanned = T('planned'), t2030 = T('2030'), tSo = T('so this'), tLast = T('last', 55),
    tEnd = caps[caps.length - 1].t1 + 0.4;
  const IM = { fly: await E.img('tex/real/iss_flyaround_2021.jpg'), rolled: await E.img('tex/real/iss_irosa_rolled.jpg'),
    kut: await E.img('tex/real/iss_kutryk_irosa.jpg'), ir21: await E.img('tex/real/iss_irosa_2021.jpg') };
  const shots = [];
  const issShot = async (opt = {}) => { const o = await K.orbitScene('assets/iss.glb', opt); return o; };

  // A. Hook: the whole station over Earth, slow orbit
  shots.push({ t0: 0, t1: tThink - 0.1, build: async () => {
    const o = await issShot({ sunDir: V(0.6, 0.45, 0.65).normalize() });
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(0.55, 0.8, k), d = lerp(360, 300, k); o.cam.position.set(Math.sin(a) * d, lerp(90, 60, k), Math.cos(a) * d); o.cam.lookAt(0, lerp(-30, -20, k), 0); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'International Space Station', W / 2, 1560, ramp(t, 0.8, 1.2) * (1 - ramp(t, 4.6, 5.0)), { size: 36 });
        bigText(ctx, '+ ~1/3 MORE POWER', W / 2, 1120, { size: 100, color: GOLD, alpha: ramp(t, tThird, tThird + 0.2), pop: pop(t, tThird), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // B. "Just swapped the old panels out? Nope." — along an old wing
  shots.push({ t0: tThink - 0.1, t1: tOrig - 0.1, build: async () => {
    const o = await issShot({ sunDir: V(0.3, 0.3, 0.9).normalize() });
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); o.cam.position.set(lerp(115, 105, k), lerp(55, 60, k), lerp(110, 95, k)); o.cam.lookAt(43, lerp(8, 12, k), 0); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'SWAP THEM OUT?', W / 2, 1120, { size: 100, color: '#fff', alpha: ramp(t, tThink + 0.4, tThink + 0.6) * (1 - ramp(t, tNope - 0.2, tNope)), pop: pop(t, tThink + 0.4) });
        bigText(ctx, 'NOPE', W / 2, 1120, { size: 150, color: GOLD, alpha: ramp(t, tNope, tNope + 0.15), pop: pop(t, tNope), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // C. The original wings (real photo, 2021 flyaround): 2000 + 20 years of sunlight
  shots.push({ t0: tOrig - 0.1, t1: tInstead - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.fly, ctx, ease(lt / dur), { fx: 1500, fy: 400, z0: 1.0, z1: 1.25 });
      tag(ctx, 'The original wings · launched from 2000', W / 2, 470, ramp(t, tOrig, tOrig + 0.3), { size: 34 });
      shade(ctx, 980, 1290, 0.55);
      bigText(ctx, '20+ YEARS', W / 2, 1090, { size: 120, color: GOLD, alpha: ramp(t, t20, t20 + 0.2), pop: pop(t, t20), glow: GLOW });
      tag(ctx, 'of harsh sunlight', W / 2, 1210, ramp(t, t20 + 0.5, t20 + 0.8), { size: 34 });
      label(ctx, 'Slowly wearing down', W / 2, 1210, { size: 36, alpha: ramp(t, tWear, tWear + 0.3), border: 'rgba(255,120,100,0.8)', bg: 'rgba(30,8,10,0.8)' });
      credit(ctx, 'Real photo · Image: NASA'); } }) });

  // D. New ones right on top — Blender close-up of an IROSA above an old wing
  shots.push({ t0: tInstead - 0.1, t1: tArrays - 0.1, build: async () => {
    const o = await issShot({ sunDir: V(0.55, 0.6, 0.6).normalize() });
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); o.cam.position.set(lerp(5, 12, k), lerp(55, 62, k), lerp(70, 62, k)); o.cam.lookAt(43, 18, 0); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'RIGHT ON TOP', W / 2, 1120, { size: 120, color: GOLD, alpha: ramp(t, tTop, tTop + 0.2), pop: pop(t, tTop), glow: GLOW });
        tag(ctx, 'New roll-out arrays (IROSA)', W / 2, 470, ramp(t, tInstead + 0.5, tInstead + 0.8), { size: 36, sub: 'mounted over the old wings' });
        credit(ctx, 'Illustration'); } };
  } });

  // E. Rolled up like a yoga mat (real photo of a rolled IROSA on the robot arm)
  shots.push({ t0: tArrays - 0.1, t1: tBolted - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.rolled, ctx, ease(lt / dur), { fx: 1000, fy: 520, z0: 1.0, z1: 1.2 });
      tag(ctx, 'A real IROSA, still rolled up', W / 2, 470, ramp(t, tArrays, tArrays + 0.3), { size: 36, sub: 'on the station’s robot arm' });
      shade(ctx, 980, 1290, 0.55);
      bigText(ctx, 'LIKE A YOGA MAT', W / 2, 1120, { size: 104, color: GOLD, alpha: ramp(t, tYoga, tYoga + 0.2), pop: pop(t, tYoga), glow: GLOW });
      credit(ctx, 'Real photo · Image: NASA'); } }) });

  // F. Unrolling itself (Blender IROSA, animated deploy), no motors, ~60 ft
  shots.push({ t0: tBolted - 0.1, t1: tNov - 0.1, build: async () => {
    const o = await K.orbitScene(null, { sunDir: V(0.5, 0.5, 0.7).normalize(), earthR: 3000, earthY: -3200 });
    const full = await E.gltf('assets/irosa_full.glb'); const grp = new THREE.Group(); grp.add(full); o.scene.add(grp);
    full.traverse((m) => { if (m.isMesh && /solar_cell/.test(m.material.name)) { m.material.envMapIntensity = 1.6; m.material.roughness = 0.14; } });
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 5.6, 32), new THREE.MeshStandardMaterial({ color: 0x9a9ca2, metalness: 0.6, roughness: 0.35 })); roll.rotation.z = Math.PI / 2; o.scene.add(roll);
    grp.rotation.set(0, 0, 0);
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.45, 0.85], exposure: 1.0,
      update(lt, dur, t) { const dep = clamp(0.05 + 0.95 * ease((t - tUnroll + 0.2) / (t60 - tUnroll + 0.4)));
        full.scale.set(1, dep, 1); const tipY = 18.3 * dep; roll.position.set(0, tipY, 0); const rr = lerp(0.9, 0.35, dep); roll.scale.set(rr, 1, rr); roll.rotation.x = -t * 2 * (dep < 0.999 ? 1 : 0);
        const k = ease(lt / dur); o.cam.position.set(lerp(16, 20, k), lerp(6, 12, k), lerp(22, 26, k)); o.cam.lookAt(0, lerp(5, 9, k), 0); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'NO MOTORS', W / 2, 1120, { size: 120, color: GOLD, alpha: ramp(t, tMotors, tMotors + 0.2) * (1 - ramp(t, t60 - 0.4, t60 - 0.1)), pop: pop(t, tMotors), glow: GLOW });
        tag(ctx, 'stored energy in its springy frame', W / 2, 1230, ramp(t, tEnergy, tEnergy + 0.3) * (1 - ramp(t, t60 - 0.4, t60 - 0.1)), { size: 32 });
        bigText(ctx, '~60 FEET LONG', W / 2, 1120, { size: 110, color: GOLD, alpha: ramp(t, t60, t60 + 0.2), pop: pop(t, t60), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // G. The Nov 5 spacewalk — real photo by astronaut Joshua Kutryk during the power upgrade
  shots.push({ t0: tNov - 0.1, t1: tTakes - 0.1, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { photo(IM.kut, ctx, ease(lt / dur), { fx: 1000, fy: 640, z0: 1.0, z1: 1.18 });
      tag(ctx, 'November 5, 2026 · spacewalk', W / 2, 470, ramp(t, tNov, tNov + 0.3), { size: 36, sub: 'Anil Menon (NASA) & Joshua Kutryk (CSA)' });
      shade(ctx, 980, 1290, 0.55);
      bigText(ctx, '~7 HOURS OUTSIDE', W / 2, 1110, { size: 100, color: GOLD, alpha: ramp(t, tSeven, tSeven + 0.2), pop: pop(t, tSeven), glow: GLOW });
      tag(ctx, '8th and final new array', W / 2, 1225, ramp(t, tFinal - 0.2, tFinal + 0.1), { size: 34 });
      credit(ctx, 'Real photo · Image: CSA/Joshua Kutryk'); } }) });

  // H. Power gauge 160 -> 215 kW over the station
  shots.push({ t0: tTakes - 0.1, t1: tTwist - 0.1, build: async () => {
    const o = await issShot({ sunDir: V(0.7, 0.4, 0.55).normalize() });
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.45, 0.85], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(-0.6, -0.35, k); o.cam.position.set(Math.sin(a) * 330, lerp(140, 120, k), Math.cos(a) * 330); o.cam.lookAt(0, 40, 0); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tTakes, tTakes + 0.3); if (a <= 0.01) return;
        const v = lerp(160, 215, ease((t - t215 + 0.3) / 0.9)); const x0 = 140, x1 = W - 140, y = 1120, w = x1 - x0, f = (v - 0) / 240;
        ctx.save(); ctx.globalAlpha = a;
        E.roundRect(ctx, x0 - 40, y - 170, w + 80, 260, 26); ctx.fillStyle = 'rgba(6,8,24,0.78)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.font = '800 40px Inter'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('Station power', x0, y - 110);
        ctx.textAlign = 'right'; ctx.fillStyle = GOLD; ctx.font = '900 64px Inter'; ctx.fillText(`${Math.round(v)} kW`, x1, y - 110);
        E.roundRect(ctx, x0, y - 40, w, 48, 24); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
        const gr = ctx.createLinearGradient(x0, 0, x0 + w * f, 0); gr.addColorStop(0, '#ff8a3d'); gr.addColorStop(1, GOLD); E.roundRect(ctx, x0, y - 40, w * f, 48, 24); ctx.fillStyle = gr; ctx.shadowColor = GOLD; ctx.shadowBlur = 20; ctx.fill(); ctx.shadowBlur = 0;
        ctx.font = '700 28px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.9)'; ctx.textAlign = 'left'; ctx.fillText('before: ~160 kW', x0, y + 50); ctx.textAlign = 'right'; ctx.fillText('after: ~215 kW', x1, y + 50);
        ctx.restore(); credit(ctx, 'Illustration'); } };
  } });

  // I. The twist: retirement ~2030 — station drifting over the night side
  shots.push({ t0: tTwist - 0.1, t1: tEnd, build: async () => {
    const o = await issShot({ sunDir: V(-0.2, 0.35, 0.9).normalize() });
    o.earth.userData.uni.sunDir.value.set(-0.9, 0.1, 0.4).normalize();
    return { scene: o.scene, camera: o.cam, bloom: [0.5, 0.45, 0.8], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(2.4, 2.75, k), d = lerp(300, 420, k); o.cam.position.set(Math.sin(a) * d, lerp(40, 70, k), Math.cos(a) * d); o.cam.lookAt(0, lerp(-20, -60, k), 0); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'THE TWIST', W / 2, 1110, { size: 120, color: '#fff', alpha: ramp(t, tTwist, tTwist + 0.2) * (1 - ramp(t, t2030 - 0.3, t2030 - 0.05)), pop: pop(t, tTwist) });
        bigText(ctx, 'PLANNED TO RETIRE', W / 2, 1060, { size: 86, color: '#fff', alpha: ramp(t, t2030 - 0.1, t2030 + 0.15), pop: pop(t, t2030 - 0.1) });
        bigText(ctx, '~2030', W / 2, 1170, { size: 130, color: GOLD, alpha: ramp(t, t2030, t2030 + 0.2), pop: pop(t, t2030), glow: GLOW });
        tag(ctx, 'Maybe its last big power upgrade', W / 2, 470, ramp(t, tLast - 0.3, tLast), { size: 36 });
        credit(ctx, 'Illustration'); } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'The space station just got\n*its last new solar wing*', xfade: 0.3 };
}
