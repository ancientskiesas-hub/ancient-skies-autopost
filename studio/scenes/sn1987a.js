import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as D from './dec9b_kit.js';
import { starBall } from './dec9_kit.js';
import { galaxyPoints, galaxyGlow, glowSprite } from './bh_kit.js';
import { ll } from './common.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank } = K;
export const CAPS = 'sn1987a';

// "The last exploding star you could see with your own eyes" (Dec 9 batch 2, evergreen). SN 1987A in the Large Magellanic Cloud.
const BOXES = [0];
const WEBB_CREDIT = 'Real image · NASA, ESA, CSA, STScI, C. Fransson, M. Matsuura et al.';

export async function config(caps) {
  const T = K.finder(caps);
  const tBlew = T('blew'), tBare = T('bare'), tSince = T('since.'), tFeb = T('february'), tChile = T('chile'), tIan = T('ian'), tLmc = T('large'), tThere = T('and there'),
    tBright = T('a bright'), tExcept = T('except'), tGiant = T('a giant'), t15 = T('15'), tExpl = T('exploding.'), tSuper = T('supernova'), tAnd = T('and that'), t168 = T('168,000'),
    tLight = T('the light'), tYou = T('you want'), tHours = T('hours'), tDet = T('detectors'), tJapan = T('japan'), tUs = T('us'), tSov = T('soviet'), tDozen = T('two dozen'),
    tNeut = T('neutrinos.'), tBeat = T('beat'), tOh = T('oh boy'), tDecades = T('for decades'), tLeft = T('left'), t2024 = T('2024'), tSigns = T('signs'), tNS = T('a neutron'),
    tCity = T('city'), tHeavier = T('heavier than the'), tClosest = T("it's the closest"), t400 = T('400'), tStill = T('still'), tEnd = caps[caps.length - 1].t1 + 0.5;
  BOXES.push(...[tChile, tLmc + 0.2, tBright + 0.2, tDet, t2024 + 0.2].map((x) => +x.toFixed(3)));
  const IM = { lmc: await E.img('tex/real/lmc_iss.jpg'), hub: await E.img('tex/real/sn1987a_hubble.jpg'), webb: await E.img('tex/real/sn1987a_webb.jpg') };
  { const cv = document.createElement('canvas'); cv.width = 880; cv.height = 834; cv.getContext('2d').drawImage(IM.webb, 0, 0, 880, 834, 0, 0, 880, 834); IM.nir = cv; }
  const shots = [];

  // exploding blue supergiant: star, then flash + expanding glowing shell of debris
  async function supernova(R = 2.2) {
    const { scene, c } = await D.space({ fov: 38 }); const star = starBall(R, { hot: [0.8, 0.88, 1.0], cool: [0.3, 0.45, 1.0], gain: 1.05, glow: [170, 200, 255], atm: 0x9fc0ff }); scene.add(star);
    const flash = glowSprite(40, 'rgba(255,255,255,1)', 'rgba(170,200,255,0.55)'); scene.add(flash);
    const shell = D.radialStream({ n: 4000, r0: 0.1, r1: 30, speed: 0, size: 0.28, color: 0xffb890, opacity: 0.85 }); scene.add(shell);
    const shell2 = D.radialStream({ n: 2500, r0: 0.1, r1: 30, speed: 0, size: 0.4, color: 0x9fc8ff, seed: 9, opacity: 0.7 }); scene.add(shell2);
    const neb = glowSprite(30, 'rgba(255,170,120,0.55)', 'rgba(120,150,255,0.2)'); scene.add(neb);
    const boom = (f) => { star.visible = f < 0.15; star.scale.setScalar(1 + f * 2); flash.material.opacity = f > 0 ? Math.max(0, 1 - f * 4) : 0; flash.scale.setScalar(10 + 60 * f);
      const pos = (s, k) => { const p = s.geometry.attributes.position; s.visible = f > 0.02; s.scale.setScalar(0.02 + f * k); }; pos(shell, 0.42); pos(shell2, 0.36); neb.material.opacity = f > 0.02 ? Math.min(1, f * 4) * (1 - f * 0.5) : 0; neb.scale.setScalar(4 + 40 * f); };
    // freeze the shells on the unit sphere (randomised radii) so scaling them expands the debris
    for (const s of [shell, shell2]) { const p = s.geometry.attributes.position; const r = E.rng(s === shell ? 4 : 8); for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)).normalize().multiplyScalar(18 + Math.pow(r(), 3) * 6); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; s.userData.update = () => {}; }
    return { scene, c, star, boom };
  }

  // A. Hook: a giant star blows up
  shots.push({ t0: 0, t1: tFeb - 0.1, build: async () => {
    const o = await supernova();
    return { scene: o.scene, camera: o.c, bloom: [0.6, 0.5, 0.7], exposure: 0.95,
      update(lt, dur, t) { o.c.position.set(0, 0, lerp(22, 30, ease(lt / dur))); o.c.lookAt(0, -1.6, 0); o.star.userData.uni.t.value = lt; o.boom(clamp((t - tBlew + 0.2) / 6)); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '1987', W / 2, 1150, { size: 170, color: GOLD, alpha: ramp(t, 0.1, 0.3) * (1 - ramp(t, tBare - 0.3, tBare - 0.1)), pop: pop(t, 0.1), glow: GLOW });
        bigText(ctx, 'NO TELESCOPE', W / 2, 1150, { size: 130, color: '#fff', alpha: ramp(t, tBare - 0.1, tBare + 0.1) * (1 - ramp(t, tSince - 1.4, tSince - 1.2)), pop: pop(t, tBare - 0.1) });
        bigText(ctx, 'NONE SINCE', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tSince - 0.2, tSince), pop: pop(t, tSince - 0.2), glow: GLOW });
        tag(ctx, 'none we could see with bare eyes', W / 2, 1270, ramp(t, tSince + 0.1, tSince + 0.4), { size: 30 });
        credit(ctx, 'Illustration'); } };
  } });

  // B. Real photo: the Large Magellanic Cloud from the ISS; Chile, Ian Shelton
  shots.push({ t0: tFeb - 0.1, t1: tExcept - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const map = K.photo(IM.lmc, ctx, ease(lt / dur), { fx: 1060, fy: 520, z0: 1.0, z1: 1.25 });
      const sn = map(1090, 560); const na = ramp(t, tBright - 0.2, tBright + 0.2);
      if (na > 0.01) { ctx.save(); const g = ctx.createRadialGradient(sn.x, sn.y, 0, sn.x, sn.y, 70); g.addColorStop(0, `rgba(255,255,255,${na})`); g.addColorStop(0.15, `rgba(220,235,255,${0.8 * na})`); g.addColorStop(1, 'rgba(180,200,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sn.x, sn.y, 70, 0, 7); ctx.fill(); ctx.restore(); K.ring(ctx, sn, 70, na, GOLD, [10, 8]); }
      bigText(ctx, 'FEB 1987', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tFeb - 0.1, tFeb + 0.1) * (1 - ramp(t, tChile - 0.3, tChile - 0.1)), pop: pop(t, tFeb - 0.1), glow: GLOW });
      tag(ctx, 'Ian Shelton · Chile', W / 2, 470, ramp(t, tChile, tChile + 0.3) * (1 - ramp(t, tLmc - 0.2, tLmc)), { size: 40, pop: pop(t, tChile), sub: 'Las Campanas Observatory' });
      tag(ctx, 'The Large Magellanic Cloud', W / 2, 470, ramp(t, tLmc + 0.2, tLmc + 0.5) * (1 - ramp(t, tBright - 0.2, tBright)), { size: 40, pop: pop(t, tLmc + 0.2), sub: 'real photo · from the Space Station' });
      tag(ctx, 'a new star?', sn.x, sn.y - 120, na, { size: 36, pop: pop(t, tBright + 0.2) });
      bigText(ctx, 'NEXT DOOR', W / 2, 1150, { size: 140, color: '#fff', alpha: ramp(t, tLmc - 0.3, tLmc - 0.1) * (1 - ramp(t, tThere - 0.3, tThere - 0.1)), pop: pop(t, tLmc - 0.3) });
      bigText(ctx, "WASN'T THERE", W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tBright + 0.8, tBright + 1.0), pop: pop(t, tBright + 0.8), glow: GLOW });
      credit(ctx, na > 0.1 ? 'Real photo · NASA/Don Pettit · new star added for illustration' : 'Real photo · NASA/Don Pettit'); } }) });

  // C. A blue supergiant, 15–20× the Sun's mass, exploding
  shots.push({ t0: tExcept - 0.1, t1: tAnd - 0.1, build: async () => {
    const o = await supernova(); const sun = starBall(0.35, { gain: 1.8 }); o.scene.add(sun);
    return { scene: o.scene, camera: o.c, bloom: [0.6, 0.5, 0.7], exposure: 0.95,
      update(lt, dur, t) { o.c.position.set(0, 0, 20); o.c.lookAt(0, -1.2, 0); o.star.userData.uni.t.value = lt; o.star.position.set(0, 1.2, 0); sun.position.set(3.8, -1.0, 2); sun.userData.uni.t.value = lt;
        sun.visible = t < tExpl - 0.2; o.boom(clamp((t - tExpl + 0.15) / 5)); },
      overlay(ctx, lt, dur, t) { const ps = project(sun.position, o.c); if (t < tExpl - 0.2) tag(ctx, 'our Sun', ps.x, ps.y + 70, ramp(t, t15, t15 + 0.3), { size: 28 });
        bigText(ctx, 'A GIANT STAR', W / 2, 1150, { size: 130, color: '#9fc8ff', alpha: ramp(t, tGiant - 0.1, tGiant + 0.1) * (1 - ramp(t, t15 - 0.3, t15 - 0.1)), pop: pop(t, tGiant - 0.1), glow: 'rgba(120,170,255,0.5)' });
        bigText(ctx, '15–20× THE SUN', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, t15 - 0.1, t15 + 0.1) * (1 - ramp(t, tExpl - 0.3, tExpl - 0.1)), pop: pop(t, t15 - 0.1), glow: GLOW });
        tag(ctx, "in mass · sizes not to scale", W / 2, 1270, ramp(t, t15 + 0.4, t15 + 0.7) * (1 - ramp(t, tExpl - 0.3, tExpl - 0.1)), { size: 30 });
        bigText(ctx, 'SUPERNOVA 1987A', W / 2, 1150, { size: 110, color: GOLD, alpha: ramp(t, tSuper - 0.1, tSuper + 0.1), pop: pop(t, tSuper - 0.1), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // D. 168,000 years: the light crosses from the LMC to the Milky Way
  shots.push({ t0: tAnd - 0.1, t1: tYou - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 40, R: 5000, stars: 0.3 });
    const mw = galaxyPoints({ kind: 'spiral', N: 110000, R: 46, size: 0.5, seed: 11 }); mw.position.set(0, 40, -40); mw.rotation.set(1.0, 0, 0.2); scene.add(mw); const mg = galaxyGlow(46); mg.position.copy(mw.position); mg.rotation.copy(mw.rotation); scene.add(mg);
    const lmc = galaxyPoints({ kind: 'spiral', N: 30000, R: 12, size: 0.45, seed: 5 }); lmc.position.set(-6, -110, 10); lmc.rotation.set(0.6, 0.4, 0.8); scene.add(lmc);
    const sn = glowSprite(10, 'rgba(255,255,255,1)', 'rgba(170,200,255,0.6)'); sn.position.copy(lmc.position).add(V(2, 2, 0)); scene.add(sn);
    const pulse = glowSprite(9, 'rgba(255,255,255,1)', 'rgba(255,230,160,0.6)'); scene.add(pulse);
    const trail = []; for (let i = 0; i < 24; i++) { const s = glowSprite(6 - i * 0.2, 'rgba(255,240,200,0.5)', 'rgba(255,200,120,0.1)'); scene.add(s); trail.push(s); }
    return { scene, camera: c, bloom: [0.8, 0.5, 0.5],
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-40, 30, k), -30, 300); c.lookAt(0, -35, 0); mw.rotation.y = lt * 0.02;
        const f = clamp((t - tAnd) / (tLight - tAnd + 0.8)); const tgt = mw.position.clone().add(V(14, -3, 6)); pulse.position.lerpVectors(sn.position, tgt, f);
        trail.forEach((s, i) => { s.position.lerpVectors(sn.position, tgt, Math.max(0, f - i * 0.006)); s.material.opacity = 0.7 * (1 - i / 24); }); sn.material.opacity = 0.6 + 0.4 * Math.sin(t * 6); },
      overlay(ctx, lt, dur, t) {
        const pl = project(lmc.position, c), pm = project(mw.position, c);
        tag(ctx, 'Large Magellanic Cloud', pl.x, pl.y + 120, 1, { size: 30 }); tag(ctx, 'Milky Way (us)', pm.x, pm.y - 150, 1, { size: 30 });
        bigText(ctx, '168,000 YEARS', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, t168 - 0.1, t168 + 0.1), pop: pop(t, t168 - 0.1), glow: GLOW });
        tag(ctx, 'for its light to reach us', W / 2, 1270, ramp(t, tLight - 0.1, tLight + 0.2), { size: 32 });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // E. Neutrinos: three underground detectors catch about two dozen, hours before the light
  shots.push({ t0: tYou - 0.1, t1: tOh - 0.1, build: async () => {
    const { scene, c } = await D.space({ fov: 34 }); const sunDir = V(-0.6, 0.3, 0.75).normalize();
    const earth = await E.earth({ radius: 3, hi: true }); earth.userData.uni.sunDir.value.copy(sunDir); scene.add(earth);
    const sites = [['Japan', 36.4, 137.3, tJapan], ['U.S.', 41.7, -81.3, tUs], ['Soviet Union', 43.3, 42.7, tSov]];
    const pins = sites.map(([n, la, lo]) => { const g = glowSprite(0.9, 'rgba(255,230,120,1)', 'rgba(255,200,80,0.5)'); g.position.copy(ll(la, lo, 3.05)); earth.add(g); return g; });
    const r = E.rng(3); const nu = []; for (let i = 0; i < 26; i++) { const g = glowSprite(0.35, 'rgba(220,255,240,1)', 'rgba(120,255,200,0.5)'); g.userData = { x: (r() - 0.5) * 7, z: (r() - 0.5) * 4, ph: r() }; scene.add(g); nu.push(g); }
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], exposure: 1.05,
      update(lt, dur, t) { c.position.set(0, 0, 0); c.lookAt(0, 0, -10); earth.position.set(0, 1.6, -22); earth.rotation.set(0.35, 2.4 + lt * 0.08, 0);
        const on = ramp(t, tDozen - 1.0, tDozen - 0.6); nu.forEach((g) => { const f = (g.userData.ph + lt * 0.5) % 1; g.position.set(earth.position.x + g.userData.x, earth.position.y + lerp(-9, 9, f), earth.position.z + g.userData.z); g.material.opacity = on; }); },
      overlay(ctx, lt, dur, t) {
        sites.forEach(([n, , , tt], i) => { const wp = new THREE.Vector3(); pins[i].getWorldPosition(wp); const p = project(wp, c); tag(ctx, n, p.x, p.y - 60, ramp(t, tt - 0.2, tt + 0.1), { size: 28 }); });
        bigText(ctx, 'HOURS BEFORE', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tHours - 0.1, tHours + 0.1) * (1 - ramp(t, tDozen - 0.3, tDozen - 0.1)), pop: pop(t, tHours - 0.1), glow: GLOW });
        tag(ctx, '3 detectors, deep underground', W / 2, 1270, ramp(t, tDet, tDet + 0.3), { size: 38, pop: pop(t, tDet) });
        bigText(ctx, '~2 DOZEN NEUTRINOS', W / 2, 1150, { size: 96, color: GOLD, alpha: ramp(t, tDozen - 0.1, tDozen + 0.1) * (1 - ramp(t, tBeat - 0.3, tBeat - 0.1)), pop: pop(t, tDozen - 0.1), glow: GLOW });
        tag(ctx, 'ghostly particles that pass right through Earth', W / 2, 1270, ramp(t, tNeut - 0.1, tNeut + 0.2) * (1 - ramp(t, tBeat - 0.3, tBeat - 0.1)), { size: 28 });
        bigText(ctx, 'BEAT THE LIGHT', W / 2, 1150, { size: 130, color: '#fff', alpha: ramp(t, tBeat - 0.1, tBeat + 0.1), pop: pop(t, tBeat - 0.1) });
        credit(ctx, 'Illustration'); } };
  } });

  // F. Real images: Hubble (the glowing ring, no remnant found) then Webb 2024 (signs of the neutron star)
  shots.push({ t0: tOh - 0.1, t1: tClosest - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) {
      const wa = ramp(t, t2024 - 0.2, t2024 + 0.3);
      if (wa < 1) { const im = IM.hub; ctx.save(); ctx.globalAlpha = 1; D.cropPhoto(ctx, im, [im.width * 0.2, im.height * 0.08, im.width * 0.6, im.height * 0.84], ease(clamp((t - tOh) / 6)), { z0: 1.0, z1: 1.15 }); ctx.restore(); }
      if (wa > 0) { ctx.save(); ctx.globalAlpha = wa; K.photoCard(IM.nir, ctx, ease(clamp((t - t2024) / 8)), { y: 800, w: 1000, z0: 1.0, z1: 1.05 }); ctx.restore(); }
      const ia = ramp(t, tSigns - 0.1, tSigns + 0.3); if (ia > 0.01) { const x0 = 640, y0 = 980, w = 380; ctx.save(); ctx.globalAlpha = ia; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 30; E.roundRect(ctx, x0, y0, w, w * 392 / 488, 18); ctx.clip(); ctx.drawImage(IM.webb, 900, 15, 488, 392, x0, y0, w, w * 392 / 488); ctx.restore();
        K.ring(ctx, { x: x0 + w * 0.48, y: y0 + w * 392 / 488 * 0.5 }, 46, ia, GOLD); tag(ctx, 'the bright spot', x0 + w / 2, y0 + w * 392 / 488 + 40, ia, { size: 28 }); }
      tag(ctx, 'Hubble · real image', W / 2, 470, ramp(t, tOh + 0.2, tOh + 0.5) * (1 - wa), { size: 40, sub: 'the ring of debris, but no leftover star' });
      tag(ctx, 'James Webb · 2024', W / 2, 260 + 60, wa * (1 - ia * 0), { size: 40, pop: pop(t, t2024 + 0.2), sub: 'real image' });
      bigText(ctx, 'NOTHING LEFT?', W / 2, 1150, { size: 130, color: '#fff', alpha: ramp(t, tLeft - 0.2, tLeft) * (1 - wa), pop: pop(t, tLeft - 0.2) });
      bigText(ctx, 'A NEUTRON STAR', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tNS - 0.1, tNS + 0.1), pop: pop(t, tNS - 0.1), glow: GLOW });
      tag(ctx, 'city-sized · heavier than the Sun', W / 2, 1270, ramp(t, tCity - 0.2, tCity + 0.1), { size: 32 });
      credit(ctx, wa > 0.5 ? WEBB_CREDIT : 'Real image · NASA, ESA, R. Kirshner, M. Mutchler & R. Avila'); } }) });

  // G. Ending: the closest supernova in ~400 years; we're still watching it
  shots.push({ t0: tClosest - 0.1, t1: tEnd, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { K.photoCard(IM.nir, ctx, ease(lt / dur), { y: 760, w: 1000, z0: 1.05, z1: 1.15 });
      bigText(ctx, 'CLOSEST IN', W / 2, 1060, { size: 120, color: '#fff', alpha: ramp(t, tClosest + 0.2, tClosest + 0.4), pop: pop(t, tClosest + 0.2) });
      bigText(ctx, '~400 YEARS', W / 2, 1185, { size: 130, color: GOLD, alpha: ramp(t, t400 - 0.1, t400 + 0.1), pop: pop(t, t400 - 0.1), glow: GLOW });
      credit(ctx, WEBB_CREDIT); } }) });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'The last exploding star\n*you could actually see*', xfade: 0.3 };
}
