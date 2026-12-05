import * as E from '../engine.js';
import { at } from './common.js';
import { bhSky, redGiant, glowSprite, galaxyPoints, galaxyGlow, spaceEnv } from './bh_kit.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'heaviest_black_hole';

const GOLD = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
const tag = (ctx, text, x, y, a, opt = {}) => label(ctx, text, x, y, { size: 40, alpha: a, ...opt });
function baseScene(fov = 38) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const cam = new THREE.PerspectiveCamera(fov, E.W / E.H, 0.02, 3000);
  return { scene, cam };
}

// screen-space placement: world point at pixel (sx, sy) and distance d from the camera; px2w converts pixels to world size at d
function scr(cam, sx, sy, d) { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const v = new THREE.Vector3(sx / E.W * 2 - 1, -(sy / E.H * 2 - 1), 0.5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().add(v.multiplyScalar(d)); }
const px2w = (cam, px, d) => px * d / (E.H / 2 / Math.tan(cam.fov * Math.PI / 360));
// Black hole at C (drawn by the sky shader, so its lensing bends the real background) + a 3D red giant.
// rsW: Schwarzschild radius in world units (artistic scale).
async function pairScene({ fov = 38, rsW = 0.3, giantR = 1.4, band = 0.55 } = {}) {
  // (rsW and giantR may be changed later through P.setSizes before the first sync)
  const { scene, cam } = baseScene(fov);
  const S = await bhSky(); scene.add(S.mesh);
  S.uni.band.value = band; S.uni.bandN.value.set(0.25, 1, 0.1).normalize(); S.uni.bandC.value.set(-1, 0.25, -0.6).normalize();
  S.uni.lensK.value = 5.0; S.uni.starGain.value = 0.95;
  const giant = redGiant(1); scene.add(giant); giant.scale.setScalar(giantR);
  const C = new THREE.Vector3(0, 0, 0);
  const setSizes = (rs, gr) => { rsW = rs; giantR = gr; giant.scale.setScalar(gr); };
  function sync(t = 0) {
    S.mesh.position.copy(cam.position);
    const toC = C.clone().sub(cam.position); const D = toC.length();
    S.uni.bh.value.copy(toC).normalize(); S.uni.sc.value = rsW / D; S.uni.t.value = t;
    giant.userData.uni.t.value = t;
    // giant behind the hole: hide the mesh and let the lens shader draw its (bent) images instead
    const toG = giant.position.clone().sub(cam.position); const dG = toG.length();
    const behind = dG > D && toG.clone().normalize().angleTo(toC.clone().normalize()) < S.uni.sc.value * 2.6 * 1.6 + Math.asin(Math.min(0.99, giantR / dG));
    giant.visible = !behind; S.uni.gOn.value = behind ? 1 : 0;
    S.uni.gDir.value.copy(toG).normalize(); S.uni.gRad.value = Math.asin(Math.min(0.99, giantR / dG));
  }
  return { scene, cam, S, giant, C, sync, setSizes };
}

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const tHiding = T('hiding in plain'), tAsleep = T('fast asleep'), tPicture = T('you probably picture'), tGlowing = T('glowing gas'), tSwirl = T('swirling in'),
    tLots = T('but lots of them'), tEating = T("aren't eating"), tDormant = T("they're dormant"), tDark = T('totally dark'), tHow = T('so how do you'), tNeighbor = T('watch its neighbor'),
    tESA = T("esa's gaia"), tRG = T('a red giant'), tSag = T('in sagittarius'), t9000 = T('9,000'), tLoop = T('looping around'), tInvisible = T('something invisible'), t72 = T('7.2'),
    tNotOnly = T("and it's not the"), tDR = T("gaia's newest"), t23 = T('23'), tSleeping = T('sleeping black holes'), tAllFound = T('all found'), tWobble = T('same wobble'),
    tThisOne = T('this one'), tBH15 = T('gaia bh15'), tChamp = T('heavyweight champ'), t37 = T('37'), tSunMass = T('mass of our sun'),
    tCounting = T("and that's not counting"), tGiantBH = T('the giant black hole'), tCenter = T("galaxy's center"), tDifferent = T('which is a different'),
    tCrazy = T("here's the crazy"), tOld = T('the old record'), tBH3 = T('gaia bh3'), tRemeasured = T('remeasured'), tShrank = T('shrank'), t33 = T('33'), t31 = T('to 31'),
    tNewChamp = T('so the new champ'), tMargin = T('wins by a good'), tAsleep2 = T('and it was asleep'), tEnd = caps[caps.length - 1].t1 + 0.3;
  const shots = [];

  // A. Hook: the red giant and its dark, lensing companion against the Milky Way
  shots.push({ t0: 0, t1: tPicture - 0.1, build: async () => {
    const P = await pairScene({ fov: 36, band: 0.6 });
    P.cam.position.set(0, 0, 0); P.cam.lookAt(0, 0, -1);
    P.C.copy(scr(P.cam, 470, 760, 16)); P.giant.position.copy(scr(P.cam, 830, 1060, 10));
    P.setSizes(px2w(P.cam, 120, 16) / 2.6, px2w(P.cam, 170, 10));
    return { scene: P.scene, camera: P.cam, bloom: [0.65, 0.5, 0.75],
      update(lt, dur) { const k = ease(lt / dur);
        P.cam.position.set(lerp(0, -0.35, k), lerp(0, 0.12, k), lerp(0, -1.6, k)); P.cam.lookAt(P.cam.position.x * 0.5, P.cam.position.y * 0.5, -20); P.sync(lt); P.giant.rotation.y = lt * 0.02; },
      overlay(ctx, lt, dur, t) {
        const pb = project(P.C, P.cam);
        tag(ctx, 'Gaia BH15', pb.x, pb.y - 170, ramp(t, tHiding, tHiding + 0.3) * (1 - ramp(t, 4.6, 5.0)), { size: 38, sub: 'a dormant black hole' });
        bigText(ctx, 'FAST ASLEEP', E.W / 2, 1150, { size: 108, color: GOLD, alpha: ramp(t, tAsleep, tAsleep + 0.2), pop: 0.88 + 0.12 * easeOut((t - tAsleep) / 0.3), glow: GLOW });
      } };
  } });

  // B. What we picture (a feeding hole with a glowing disk) → what most are (dark) → find it by its neighbour
  shots.push({ t0: tPicture - 0.1, t1: tESA - 0.1, build: async () => {
    const P = await pairScene({ fov: 38, band: 0.45 });
    const dX = 1.4; // sideways dolly: parallax brings the neighbour star in from the left
    P.cam.position.set(0, 0, 0); P.cam.lookAt(0, 0, -1);
    P.C.copy(scr(P.cam, 540, 800, 15));
    P.cam.position.set(-dX, 0, 0); P.cam.lookAt(-dX, 0, -1);
    P.giant.position.copy(scr(P.cam, 200, 900, 10));
    P.setSizes(px2w(P.cam, 140, 15) / 2.6, px2w(P.cam, 135, 10));
    const S = P.S; S.uni.diskAmt.value = 1; S.uni.diskGain.value = 0.32; S.uni.hot.value = 0.7; S.uni.rOut.value = 13; S.uni.nrm.value.set(0.1, 1, 0.28).normalize();
    return { scene: P.scene, camera: P.cam, bloom: [0.75, 0.5, 0.75],
      update(lt, dur) { const t = lt + tPicture - 0.1;
        const pan = ease((t - tHow + 0.2) / (tNeighbor + 0.6 - tHow));
        P.cam.position.set(-dX * pan, 0, -lt * 0.05); P.cam.lookAt(P.cam.position.x, 0, P.cam.position.z - 1);
        P.sync(lt);
        S.uni.diskAmt.value = 1 - ramp(t, tEating - 0.2, tDormant + 0.2);
      },
      overlay(ctx, lt, dur, t) {
        const aPic = ramp(t, tPicture + 0.2, tPicture + 0.5) * (1 - ramp(t, tEating - 0.3, tEating));
        tag(ctx, 'What we usually picture', E.W / 2, 1120, aPic, { size: 40, sub: 'a feeding black hole: hot gas swirling in', subColor: '#FFB46A' });
        bigText(ctx, 'DORMANT', E.W / 2, 1110, { size: 120, color: '#fff', alpha: ramp(t, tDormant - 0.05, tDormant + 0.2) * (1 - ramp(t, tHow - 0.2, tHow + 0.1)), pop: 0.88 + 0.12 * easeOut((t - tDormant) / 0.3) });
        tag(ctx, 'not feeding · totally dark', E.W / 2, 1225, ramp(t, tDark - 0.1, tDark + 0.2) * (1 - ramp(t, tHow - 0.2, tHow + 0.1)), { size: 36 });
        const pg = project(P.giant.position, P.cam);
        tag(ctx, 'Watch its neighbor', E.W / 2, 1130, ramp(t, tNeighbor, tNeighbor + 0.3), { size: 44, sub: 'a star circling something unseen' });
        void pg;
      } };
  } });

  // C. ESA's Gaia spacecraft (Blender model) tracking the red giant
  shots.push({ t0: tESA - 0.1, t1: tSag - 0.1, build: async () => {
    const { scene, cam } = baseScene(34);
    const S = await bhSky(); S.uni.lens.value = 0; S.uni.gain.value = 0.85; S.uni.band.value = 0.5; S.uni.bandN.value.set(0.4, 1, 0.3).normalize(); S.uni.bandC.value.set(1, -0.3, -0.2).normalize(); scene.add(S.mesh);
    const g = await E.gltf('assets/gaia.glb'); scene.add(g);
    const sunDir = new THREE.Vector3(-0.35, -1, 0.25).normalize();
    scene.environment = spaceEnv(sunDir, { fill: 0.55 }); scene.environmentIntensity = 1.0;
    g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = 1.3; } });
    const sun = new THREE.DirectionalLight(0xfff1dc, 3.6); sun.position.copy(sunDir).multiplyScalar(40); scene.add(sun);
    const key = new THREE.DirectionalLight(0xffe6c0, 1.8); key.position.set(-20, 18, 22); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    const kc = key.shadow.camera; kc.left = kc.bottom = -8; kc.right = kc.top = 8; kc.far = 80; key.shadow.bias = -0.0006; scene.add(key);
    const rim = new THREE.DirectionalLight(0xbfd2ff, 2.0); rim.position.set(22, 10, -18); scene.add(rim);
    scene.add(new THREE.HemisphereLight(0x8090b0, 0x151010, 0.25));
    const sunS = E.sunSprite(16); sunS.position.copy(sunDir).multiplyScalar(300); scene.add(sunS);
    const rgDir = new THREE.Vector3(-0.55, 0.62, -0.55).normalize(); const rgS = glowSprite(9, 'rgba(255,200,150,1)', 'rgba(255,110,40,0.45)'); scene.add(rgS);
    return { scene, camera: cam, bloom: [0.5, 0.45, 0.8], exposure: 1.0,
      update(lt, dur) { const a = 0.75 + lt * 0.045; cam.position.set(Math.cos(a) * 27, lerp(9.0, 7.5, ease(lt / dur)), Math.sin(a) * 27); cam.lookAt(0, lerp(-0.3, 0.3, ease(lt / dur)), 0); S.mesh.position.copy(cam.position);
        rgS.position.copy(scr(cam, 300, 430, 200)); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, "ESA's Gaia spacecraft", E.W / 2, 1110, ramp(t, tESA + 0.1, tESA + 0.4), { size: 42, sub: 'mapped the positions of ~2 billion stars' });
        tag(ctx, 'tracked one red giant very closely', E.W / 2, 1225, ramp(t, tRG, tRG + 0.3), { size: 32 });
        const pr = project(rgS.position, cam); if (pr.vis) tag(ctx, 'red giant', pr.x, pr.y + 70, ramp(t, tRG, tRG + 0.3), { size: 30, border: 'rgba(255,140,80,0.7)' });
      } };
  } });

  // D/F galaxy builder shared by the two Milky Way shots
  const R = 46, sunP = new THREE.Vector3(24, 0, 0);
  const toC = sunP.clone().negate().normalize();
  const bhP = sunP.clone().add(toC.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.17).multiplyScalar(8.3)); // ~9,000 ly toward Sagittarius
  async function milkyWay() {
    const { scene, cam } = baseScene(40);
    const S = await bhSky(); S.uni.lens.value = 0; S.uni.gain.value = 0.7; scene.add(S.mesh);
    const gal = galaxyPoints({ N: 120000, R, size: 0.45, seed: 11 }); scene.add(gal);
    scene.add(galaxyGlow(R));
    const core = glowSprite(22, 'rgba(255,230,190,0.5)', 'rgba(255,190,120,0.14)'); scene.add(core); gal.material.opacity = 0.75;
    const sun = glowSprite(1.4, 'rgba(255,255,255,1)', 'rgba(120,200,255,0.6)'); sun.position.copy(sunP); scene.add(sun);
    return { scene, cam, S };
  }

  // D. Where it is: ~9,000 light-years from us, toward Sagittarius
  shots.push({ t0: tSag - 0.1, t1: tLoop - 0.1, build: async () => {
    const { scene, cam, S } = await milkyWay();
    return { scene, camera: cam, bloom: [0.75, 0.55, 0.38],
      update(lt, dur) { const k = ease(lt / dur); cam.position.set(lerp(58, 46, k), lerp(44, 32, k), lerp(30, 22, k)); cam.lookAt(lerp(14, 17, k), lerp(-9, -8, k), lerp(4, 4, k)); S.mesh.position.copy(cam.position); },
      overlay(ctx, lt, dur, t) {
        const ps = project(sunP, cam), pb = project(bhP, cam), pc = project(new THREE.Vector3(0, 0, 0), cam);
        tag(ctx, 'You are here', ps.x, ps.y + 75, ramp(t, tSag - 0.1, tSag + 0.2), { size: 32 });
        const aA = ramp(t, tSag, tSag + 0.4);
        E.line(ctx, ps, pc, { color: 'rgba(160,190,255,0.8)', width: 4, dash: [6, 14], alpha: aA, prog: ease((t - tSag) / 1.0) });
        tag(ctx, 'toward Sagittarius', lerp(ps.x, pc.x, 0.72), lerp(ps.y, pc.y, 0.72) - 60, aA, { size: 30, border: 'rgba(160,190,255,0.6)' });
        const a9 = ramp(t, t9000 - 0.3, t9000);
        E.line(ctx, ps, pb, { color: GOLD, width: 6, alpha: a9, prog: ease((t - t9000 + 0.3) / 0.7) });
        ctx.save(); ctx.globalAlpha = a9; ctx.fillStyle = '#05060a'; ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.shadowColor = GOLD; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(pb.x, pb.y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
        tag(ctx, 'Gaia BH15', pb.x, pb.y - 80, a9, { size: 36 });
        bigText(ctx, '~9,000 LIGHT-YEARS', E.W / 2, 1150, { size: 96, color: GOLD, alpha: a9, pop: 0.88 + 0.12 * easeOut((t - t9000) / 0.3), glow: GLOW });
      } };
  } });

  // E. The orbit: the red giant loops around nothing visible, once every 7.2 years
  shots.push({ t0: tLoop - 0.1, t1: tNotOnly - 0.1, build: async () => {
    const P = await pairScene({ fov: 38, band: 0.5 });
    P.S.uni.lensK.value = 4.0;
    P.cam.position.set(0, 3.4, 19); P.cam.lookAt(0, -0.8, 0);
    P.setSizes(px2w(P.cam, 55, 19) / 2.6, px2w(P.cam, 105, 19));
    const tilt = new THREE.Matrix4().makeRotationX(0.1);
    const Ro = 2.6, ecc = 0.2; // eccentric loop
    const orbitAt = (ph) => { const r = Ro * (1 - ecc * ecc) / (1 + ecc * Math.sin(ph)); return new THREE.Vector3(Math.cos(ph) * r, 0, Math.sin(ph) * r).applyMatrix4(tilt); };
    const pts = []; for (let i = 0; i <= 256; i++) pts.push(orbitAt(i / 256 * Math.PI * 2));
    const ol = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xffc070, dashSize: 0.18, gapSize: 0.14, transparent: true, opacity: 0.6 })); ol.computeLineDistances(); P.scene.add(ol);
    let ph = 0;
    return { scene: P.scene, camera: P.cam, bloom: [0.6, 0.5, 0.8],
      update(lt, dur) { const k = ease(lt / dur); P.cam.position.set(lerp(1.0, -1.0, k), lerp(3.4, 2.9, k), lerp(19, 18, k)); P.cam.lookAt(0, -0.8, 0);
        ph = 0.9 + lt * 1.3; P.giant.position.copy(orbitAt(ph)); P.sync(lt); ol.material.opacity = 0.6 * ramp(lt, 0.2, 1.2); },
      overlay(ctx, lt, dur, t) {
        const pb = project(P.C, P.cam);
        const aQ = ramp(t, tInvisible, tInvisible + 0.3) * (1 - ramp(t, t72 - 0.3, t72));
        tag(ctx, 'something invisible?', pb.x, pb.y - 170, aQ, { size: 36 });
        bigText(ctx, '7.2 YEARS', E.W / 2, 1110, { size: 120, color: GOLD, alpha: ramp(t, t72 - 0.1, t72 + 0.2), pop: 0.88 + 0.12 * easeOut((t - t72) / 0.3), glow: GLOW });
        tag(ctx, 'for one full loop', E.W / 2, 1225, ramp(t, t72 + 0.2, t72 + 0.5), { size: 34 });
        tag(ctx, 'Red giant', project(P.giant.position, P.cam).x, project(P.giant.position, P.cam).y - 140, ramp(t, tLoop, tLoop + 0.3) * (1 - ramp(t, t72 - 0.3, t72)), { size: 32 });
      } };
  } });

  // F. Gaia DR4: 23 new sleeping black holes, all found by the same wobble
  shots.push({ t0: tNotOnly - 0.1, t1: tThisOne - 0.1, build: async () => {
    const { scene, cam, S } = await milkyWay();
    const marks = []; const mr = E.rng(23);
    for (let i = 0; i < 23; i++) { const a = mr() * Math.PI * 2, d = 0.8 + Math.pow(mr(), 0.8) * 9.5; marks.push(sunP.clone().add(new THREE.Vector3(Math.cos(a) * d, (mr() - 0.5) * 0.5, Math.sin(a) * d))); }
    marks[9] = bhP.clone();
    return { scene, camera: cam, bloom: [0.75, 0.55, 0.38],
      update(lt, dur) { const k = ease(lt / dur); cam.position.set(lerp(56, 44, k), lerp(42, 30, k), lerp(32, 22, k)); cam.lookAt(lerp(16, 18, k), lerp(-9, -8, k), lerp(4, 3, k)); S.mesh.position.copy(cam.position); },
      overlay(ctx, lt, dur, t) {
        const ps = project(sunP, cam);
        tag(ctx, 'Sun', ps.x, ps.y + 70, 1, { size: 30 });
        tag(ctx, "Gaia's newest data release (DR4)", E.W / 2, 1230, ramp(t, tDR, tDR + 0.3) * (1 - ramp(t, t23 - 0.4, t23 - 0.1)), { size: 36 });
        let shown = 0; const wob = ramp(t, tWobble - 0.4, tWobble);
        marks.forEach((m, i) => {
          const ti = t23 - 0.2 + i * 0.07; const a = ramp(t, ti, ti + 0.15); if (a <= 0) return; shown++;
          const p = project(m, cam); const pop = 1 + 0.6 * (1 - easeOut((t - ti) / 0.25));
          const wx = Math.sin(t * 9 + i) * 7 * wob, wy = Math.cos(t * 9 + i * 1.7) * 5 * wob;
          ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#05060a'; ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.shadowColor = GOLD; ctx.shadowBlur = 18;
          ctx.beginPath(); ctx.arc(p.x + wx, p.y + wy, 13 * pop, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
        });
        if (t > t23 - 0.2) bigText(ctx, `${shown} NEW`, E.W / 2, 1060, { size: 124, color: GOLD, glow: GLOW });
        tag(ctx, 'sleeping black holes', E.W / 2, 1170, ramp(t, tSleeping - 0.2, tSleeping + 0.1) * (1 - ramp(t, tAllFound - 0.2, tAllFound)), { size: 38 });
        tag(ctx, 'all found by the same wobble', E.W / 2, 1170, ramp(t, tAllFound, tAllFound + 0.3), { size: 38 });
      } };
  } });

  // G. This one: Gaia BH15, ~37 times the Sun's mass
  shots.push({ t0: tThisOne - 0.1, t1: tCounting - 0.1, build: async () => {
    const P = await pairScene({ fov: 34, band: 0.65 });
    P.cam.position.set(0, 0, 0); P.cam.lookAt(0, 0, -1);
    P.C.copy(scr(P.cam, 600, 690, 18)); P.giant.position.copy(scr(P.cam, 170, 420, 9));
    P.setSizes(px2w(P.cam, 150, 18) / 2.6, px2w(P.cam, 250, 9));
    return { scene: P.scene, camera: P.cam, bloom: [0.65, 0.5, 0.75],
      update(lt, dur) { const k = ease(lt / dur); P.cam.position.set(lerp(0.3, -0.3, k), lerp(-0.15, 0.1, k), lerp(0, -1.8, k)); P.cam.lookAt(P.cam.position.x, P.cam.position.y, -20); P.sync(lt + 10); },
      overlay(ctx, lt, dur, t) {
        const pb = project(P.C, P.cam);
        tag(ctx, 'Gaia BH15', pb.x, pb.y + 230, ramp(t, tBH15, tBH15 + 0.3), { size: 46, sub: '~9,000 light-years away' });
        bigText(ctx, 'HEAVYWEIGHT CHAMP', E.W / 2, 1110, { size: 92, color: '#fff', alpha: ramp(t, tChamp, tChamp + 0.2) * (1 - ramp(t, t37 - 0.3, t37 - 0.05)), pop: 0.88 + 0.12 * easeOut((t - tChamp) / 0.3) });
        bigText(ctx, '37× THE SUN', E.W / 2, 1110, { size: 116, color: GOLD, alpha: ramp(t, t37 - 0.05, t37 + 0.2), pop: 0.88 + 0.12 * easeOut((t - t37) / 0.3), glow: GLOW });
        tag(ctx, 'heaviest star-made black hole known in the Milky Way', E.W / 2, 1225, ramp(t, tSunMass, tSunMass + 0.3), { size: 30 });
      } };
  } });

  // H. Not counting Sagittarius A*, the supermassive hole at the galaxy's centre
  shots.push({ t0: tCounting - 0.1, t1: tCrazy - 0.1, build: async () => {
    const { scene, cam } = baseScene(40);
    const S = await bhSky(); scene.add(S.mesh);
    S.uni.band.value = 0.8; S.uni.bandN.value.set(0.35, 1, 0).normalize(); S.uni.bandC.value.set(0, 0, -1); S.uni.dense.value = 0.7; S.uni.milky.value = 0.6;
    S.uni.lensK.value = 4.2; S.uni.diskAmt.value = 0.5; S.uni.diskGain.value = 0.12; S.uni.hot.value = 0; S.uni.rOut.value = 9; S.uni.nrm.value.set(0.4, 1, 0.5).normalize(); S.uni.glow.value = 0.05;
    return { scene, camera: cam, bloom: [0.65, 0.5, 0.55],
      update(lt, dur) { const k = ease(lt / dur); cam.position.set(0, 0, 0); cam.up.set(lerp(0.32, 0.36, k), 1, 0); cam.lookAt(lerp(0.02, 0.0, k), lerp(-0.13, -0.16, k), -1);
        S.uni.sc.value = lerp(0.005, 0.012, ease(clamp((lt + tCounting - 0.1 - tGiantBH + 0.5) / 3.5))); S.uni.t.value = lt * 0.5; },
      overlay(ctx, lt, dur, t) {
        const pb = project(new THREE.Vector3(0, 0, -1), cam);
        tag(ctx, 'Sagittarius A*', pb.x, pb.y - 210, ramp(t, tGiantBH, tGiantBH + 0.3), { size: 44, sub: 'supermassive · ~4 million suns' });
        tag(ctx, "The Milky Way's center", E.W / 2, 1150, ramp(t, tCounting, tCounting + 0.3) * (1 - ramp(t, tDifferent - 0.3, tDifferent)), { size: 38 });
        tag(ctx, 'A different kind of black hole', E.W / 2, 1150, ramp(t, tDifferent, tDifferent + 0.3), { size: 40, sub: 'not made from a single star' });
      } };
  } });

  // I. The twist: Gaia BH3 shrank from ~33 to ~31 suns; BH15 (~37) wins
  shots.push({ t0: tCrazy - 0.1, t1: tAsleep2 - 0.1, build: async () => {
    const { scene, cam } = baseScene(38);
    const S = await bhSky(); scene.add(S.mesh); S.uni.band.value = 0.6; S.uni.bandN.value.set(-0.3, 1, 0.2).normalize(); S.uni.bandC.value.set(0.4, 0.1, -1).normalize(); S.uni.gain.value = 0.7;
    S.uni.lensK.value = 5; S.uni.sc.value = 0.006;
    return { scene, camera: cam, bloom: [0.55, 0.45, 0.65],
      update(lt) { cam.position.set(0, 0, 0); cam.lookAt(0, -0.27, -1); S.uni.t.value = lt; },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tOld - 0.2, tOld + 0.2);
        bigText(ctx, 'PLOT TWIST', E.W / 2, 600, { size: 110, color: '#fff', alpha: ramp(t, tCrazy, tCrazy + 0.2) * (1 - ramp(t, tOld - 0.3, tOld)), pop: 0.88 + 0.12 * easeOut((t - tCrazy) / 0.3) });
        if (a <= 0.01) return;
        const base = 1195, px = 610 / 40; // px per solar mass
        ctx.save(); ctx.globalAlpha = a;
        E.roundRect(ctx, 70, 430, E.W - 140, 860, 30); ctx.fillStyle = 'rgba(6,8,24,0.62)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.45)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.font = '800 34px Inter'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Black hole mass (× the Sun)', E.W / 2, 485);
        // gridlines
        ctx.font = '700 24px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.6)'; ctx.textAlign = 'right';
        for (const m of [10, 20, 30, 40]) { const y = base - m * px; ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(150, y); ctx.lineTo(E.W - 110, y); ctx.stroke(); ctx.fillText(String(m), 138, y); }
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(150, base); ctx.lineTo(E.W - 110, base); ctx.stroke();
        const bar = (cx, m, c1, c2, alpha) => { if (m <= 0.05) return; const h = m * px, w = 210; const g = ctx.createLinearGradient(0, base - h, 0, base); g.addColorStop(0, c1); g.addColorStop(1, c2);
          ctx.save(); ctx.globalAlpha = a * alpha; E.roundRect(ctx, cx - w / 2, base - h, w, h, 18); ctx.fillStyle = g; ctx.shadowColor = c1; ctx.shadowBlur = 26; ctx.fill(); ctx.restore();
          // little dormant black hole icon on top
          ctx.save(); ctx.globalAlpha = a * alpha; ctx.fillStyle = '#000'; ctx.strokeStyle = 'rgba(255,240,220,0.9)'; ctx.lineWidth = 3; ctx.shadowColor = '#fff'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(cx, base - h - 40, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); };
        // BH3: grows to 33, then shrinks to 31 (ghost of 33 remains)
        const x3 = 360, x15 = 720;
        const m3 = 33 * ease((t - tOld) / 0.8) - 2 * ease((t - t31 + 0.1) / 0.6);
        const shr = ramp(t, t31 - 0.1, t31 + 0.4);
        if (shr > 0) { ctx.save(); ctx.globalAlpha = a * shr; ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(255,150,130,0.85)'; ctx.lineWidth = 3; E.roundRect(ctx, x3 - 105, base - 33 * px, 210, 33 * px, 18); ctx.stroke(); ctx.restore(); }
        bar(x3, m3, '#ff8a6a', '#7a2a3a', 1);
        ctx.font = '900 44px Inter'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        if (m3 > 1) ctx.fillText(t > t31 ? '31' : String(Math.round(m3)), x3, base - m3 * px + 40);
        ctx.font = '800 32px Inter'; ctx.fillStyle = '#ffd0c4'; ctx.fillText('Gaia BH3', x3, base + 40);
        ctx.font = '700 24px Inter'; ctx.fillStyle = 'rgba(255,210,200,0.85)'; ctx.fillText(t > t31 ? 'was ~33 · now ~31' : 'old record', x3, base + 74);
        // BH15
        const m15 = 37.4 * ease((t - tNewChamp + 0.1) / 0.9);
        bar(x15, m15, '#FFD84D', '#8a5a10', 1);
        ctx.font = '900 44px Inter'; ctx.fillStyle = '#1a1200';
        if (m15 > 1) ctx.fillText(String(Math.round(m15)), x15, base - m15 * px + 40);
        ctx.font = '800 32px Inter'; ctx.fillStyle = GOLD; ctx.globalAlpha = a * ramp(t, tNewChamp - 0.1, tNewChamp + 0.2); ctx.fillText('Gaia BH15', x15, base + 40);
        ctx.font = '700 24px Inter'; ctx.fillStyle = 'rgba(255,230,160,0.9)'; ctx.fillText('new champ', x15, base + 74);
        // margin bracket
        const am = ramp(t, tMargin, tMargin + 0.3);
        if (am > 0) { ctx.globalAlpha = a * am; const y1 = base - 37.4 * px, y2 = base - 31 * px, xb = x15 + 140;
          ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(xb - 15, y1); ctx.lineTo(xb, y1); ctx.lineTo(xb, y2); ctx.lineTo(xb - 15, y2); ctx.stroke();
          ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(255,216,77,0.5)'; ctx.beginPath(); ctx.moveTo(x3 + 105, y2); ctx.lineTo(xb, y2); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '900 40px Inter'; ctx.fillStyle = GOLD; ctx.textAlign = 'left'; ctx.fillText('+6', xb + 14, (y1 + y2) / 2); }
        ctx.restore();
      } };
  } });

  // J. Ending: the red giant swings past its sleeping companion
  shots.push({ t0: tAsleep2 - 0.1, t1: tEnd, build: async () => {
    const P = await pairScene({ fov: 36, band: 0.75 });
    P.cam.position.set(0, 0, 0); P.cam.lookAt(0, 0, -1);
    P.C.copy(scr(P.cam, 540, 700, 17));
    const gA = scr(P.cam, 930, 860, 11.5), gB = scr(P.cam, 760, 900, 12.5);
    P.setSizes(px2w(P.cam, 135, 17) / 2.6, px2w(P.cam, 150, 11.5));
    return { scene: P.scene, camera: P.cam, bloom: [0.65, 0.5, 0.75],
      update(lt, dur) { const k = ease(lt / dur); P.cam.position.set(lerp(0, 0.2, k), lerp(0, -0.1, k), lerp(0, 1.4, k)); P.cam.lookAt(P.cam.position.x, P.cam.position.y, -20);
        P.giant.position.lerpVectors(gA, gB, k); P.giant.rotation.y = lt * 0.03; P.sync(lt + 30); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'ASLEEP THE ENTIRE TIME', E.W / 2, 1140, { size: 80, color: GOLD, alpha: ramp(t, tAsleep2 + 0.2, tAsleep2 + 0.5), pop: 0.9 + 0.1 * easeOut((t - tAsleep2 - 0.2) / 0.3), glow: GLOW });
        tag(ctx, 'Gaia BH15 · ~37 suns · ~9,000 light-years', E.W / 2, 1240, ramp(t, tAsleep2 + 0.6, tAsleep2 + 0.9), { size: 32 });
      } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'The heaviest black hole\nfrom a star was *asleep*', xfade: 0.3 };
}
