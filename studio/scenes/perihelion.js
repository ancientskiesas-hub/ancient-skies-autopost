import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import { ll } from './common.js';
import { lensSky, glowSprite } from './space_kit.js';
import * as WK from './winter_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit } = K;
export const CAPS = 'perihelion';

// "Earth is closest to the Sun in January". Perihelion Jan 3 2027 02:33 UTC = Jan 2, ~8:30 PM CT, 91.4 M mi (147.1 M km);
// aphelion Jul 5 2027, 94.5 M mi (152.1 M km): ~3 M mi closer (3.3%), ~7% more sunlight; 30.29 vs 29.29 km/s (~67,800 vs ~65,500 mph);
// seasons come from the 23.4° tilt; northern winter (Dec 21 - Mar 20) ~89 days vs summer ~94 days.
const deg = Math.PI / 180;
const cam = (fov = 40, near = 0.1, far = 6000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
const illus = (ctx, a, y = 1000) => label(ctx, 'ILLUSTRATION', 60, y, { size: 24, align: 'left', alpha: a, bg: 'rgba(0,0,0,0.55)', border: 'rgba(255,255,255,0.4)', pad: 14 });
function txt(ctx, s, x, y, { size = 30, color = '#fff', a = 1, align = 'center', weight = 700, font = 'Inter' } = {}) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.font = font === 'Anton' ? `${size}px Anton` : `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore();
}
function panel(ctx, x, y, w, h, a, head = null, headCol = 'rgba(255,170,60,0.9)') {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, 26); ctx.fillStyle = 'rgba(6,8,24,0.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  if (head) { E.roundRect(ctx, x, y, w, 66, 26); ctx.fillStyle = headCol; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 32px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(head, x + w / 2, y + 35); }
  ctx.restore();
}
function bar(ctx, x, y, w, h, frac, color, a) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill(); if (frac > 0.01) { E.roundRect(ctx, x, y, w * frac, h, h / 2); ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.fill(); } ctx.restore(); }

// ---------- the snowy landscape (Blender: winter_land.glb), from "The Shortest Day" Short ----------
async function winterScene({ elev = 5.6, az = 1.5, exposure = 0.9, fog = 0.0022, sheen = 1.0, skyOpt = {} } = {}) {
  const scene = new THREE.Scene();
  const sunD = V(Math.sin(az * deg) * Math.cos(elev * deg), Math.sin(elev * deg), -Math.cos(az * deg) * Math.cos(elev * deg));
  const sky = WK.duskSky({ sunDir: sunD, zen: [0.06, 0.1, 0.27], hor: [0.95, 0.4, 0.12], away: [0.34, 0.25, 0.38], clouds: 0.6, ...skyOpt }); scene.add(sky);
  const L = await WK.loadLand('assets/winter_land.glb'); scene.add(L.root);
  const sun = new THREE.DirectionalLight(0xffa860, 5.0); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = -50; sc.right = 50; sc.top = 50; sc.bottom = -50; sc.near = 1; sc.far = 900; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  const tgt = V(-2, 0, -26); sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(sunD, 400); scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0x8fa8e8, 0xe8d8cc, 1.15));
  const sunDisk = E.sunSprite(60, 0xffe0b0); const sunCore = glowSprite(26, 'rgba(255,250,235,1)', 'rgba(255,200,120,0.8)'); sunCore.material.fog = false; sunCore.position.copy(sunD).multiplyScalar(3890); scene.add(sunCore); sunDisk.material.fog = false; sunDisk.position.copy(sunD).multiplyScalar(3900); scene.add(sunDisk);
  scene.fog = new THREE.FogExp2(0xb98870, fog);
  WK.snowU.sunV.value.copy(sunD); WK.snowU.sheen.value = sheen; WK.snowU.glint.value.setRGB(1.0, 0.78, 0.5);
  const cab = V(-10, L.heightAt(-10, -34), -34);
  const win = new THREE.PointLight(0xffa050, 8, 12, 2); win.position.copy(cab).add(V(-0.5, 1.5, 3.8)); scene.add(win);
  const sm = WK.smoke(cab.clone().add(V(3.7, 6.4, -2.0)), { wind: V(1.4, 0, 0.6), color: 0x9a9aa4 }); scene.add(sm);
  return { scene, L, sunD, sun, sm, exposure };
}

// ---------- orbit diagram: Sun at the centre, Earth on an exaggerated ellipse (perihelion at the top, -z) ----------
const OA = 3.0, OE = 0.3; // exaggerated (real e ≈ 0.017)
const orbitP = (th) => { const r = OA * (1 - OE * OE) / (1 + OE * Math.cos(th)); return V(r * Math.sin(th), 0, -r * Math.cos(th)); };
async function orbitScene() {
  const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.7; scene.add(LS.mesh);
  const sunTex = await E.tex('tex/sun.jpg'); const sunBall = new THREE.Mesh(new THREE.SphereGeometry(0.36, 64, 48), new THREE.MeshBasicMaterial({ map: sunTex, color: new THREE.Color(1.6, 1.2, 0.8) })); scene.add(sunBall);
  const sunG = E.sunSprite(1.6); scene.add(sunG);
  const ea = await E.earth({ radius: 0.24, hi: false }); const tilt = new THREE.Group(); tilt.rotation.x = -23.44 * deg; tilt.add(ea); scene.add(tilt);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); tilt.add(rod);
  const ghost = await E.earth({ radius: 0.24, hi: false }); const tilt2 = new THREE.Group(); tilt2.rotation.x = -23.44 * deg; tilt2.add(ghost); tilt2.position.copy(orbitP(Math.PI)); scene.add(tilt2); tilt2.add(rod.clone());
  ghost.userData.uni.sunDir.value.copy(tilt2.position.clone().negate().normalize());
  const pts = Array.from({ length: 241 }, (_, i) => orbitP(i / 240 * Math.PI * 2));
  const place = (th, lt) => { const p = orbitP(th); tilt.position.copy(p); ea.userData.uni.sunDir.value.copy(p.clone().negate().normalize()); ea.rotation.y = lt * 0.5; };
  const drawOrbit = (ctx, c, a = 1) => { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(120,180,255,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([3, 12]); ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((p, i) => { const q = project(p, c); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke(); ctx.restore(); };
  return { scene, LS, tilt, tilt2, place, drawOrbit };
}
// Kepler-like motion on the diagram: angular speed ∝ (1 + e cos th)^2 (faster near perihelion)
function keplerTh(th0, dt, k = 0.35) { let th = th0; const n = Math.max(1, Math.ceil(Math.abs(dt) / 0.02)); const h = dt / n; for (let i = 0; i < n; i++) th += h * k * Math.pow(1 + OE * Math.cos(th), 2); return th; }

export async function config(caps) {
  const T = K.finder(caps);
  const tClosest = T('be the closest'), tJan = T('in january.'), tMid = T('in the middle'), tOn = T('on january'), t830 = T('around 8:30'), tPeri = T('point called'), t914 = T("we'll be about"), tJuly = T('in july'), t945 = T("we're about 94.5"),
    tSo = T('so in winter'), t3m = T('around 3'), tWhy = T('why in the'), tFreeze = T('is it freezing?'), tBecause = T("that's because"), tDist = T("distance isn't"), tTilted = T('earth is tilted.'), tNorth = T('the north is'), tLow = T('a low angle'), tShort = T('are short.'),
    tBut = T('but being'), tWhole = T('the whole planet'), t7 = T('7%'), tEarly = T('in early january'), tAnd = T('and', 50), tFaster = T('it moves faster.'), t2000 = T('about 2,000'), tThan = T('than in july.'), tThats = T("that's why winter"), t5 = T('5'),
    tIf = T('so if winter'), tKind = T('it kind of is.'), tFollow = T('follow'), tWarm = T('and stay warm'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const BOXES = [0];
  const B = (x) => { BOXES.push(+x.toFixed(3)); return x; };
  const shots = [];

  // A. Hook: Earth swinging in toward the Sun (orbit diagram)
  shots.push({ t0: 0, t1: tJan - 0.1, build: async () => {
    const O = await orbitScene(); const c = cam(40);
    return { scene: O.scene, camera: c, bloom: [0.6, 0.5, 0.6], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(3, 0, k), lerp(11, 13.5, k), lerp(9, 8.0, k)); c.lookAt(0, 0, lerp(0.6, 0.2, k)); O.LS.mesh.position.copy(c.position); O.place(lerp(-1.3, -0.05, ease(lt / dur)), lt); },
      overlay(ctx, lt, dur, t) { O.drawOrbit(ctx, c, 0.9); const pp = project(orbitP(0), c);
        label(ctx, 'closest point', pp.x + 70, pp.y - 60, { size: 30, align: 'left', alpha: ramp(t, tClosest + 0.3, tClosest + 0.6), border: 'rgba(255,216,77,0.8)' });
        tag(ctx, 'Orbit shape exaggerated', 210, 1285, 0.85, { size: 22, bg: 'rgba(0,0,0,0.5)', border: 'rgba(255,255,255,0.35)' }); illus(ctx, 1); } };
  } });

  // A2. ...in January, in the middle of winter (snowy evening)
  shots.push({ t0: tJan - 0.1, t1: tOn - 0.1, build: async () => {
    const Wn = await winterScene({}); const c = cam(58);
    return { scene: Wn.scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: Wn.exposure,
      update(lt, dur) { const k = ease(lt / 4); const x = lerp(1.6, 0.9, k), z = lerp(5, 3, k); c.position.set(x, Wn.L.heightAt(x, z) + 2.3, z); c.lookAt(x - 4.2, c.position.y + 1.0, z - 30); Wn.sm.userData.update(lt + 3); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'IN JANUARY', W / 2, 1080, { size: 130, color: GOLD, alpha: ramp(t, tJan - 0.05, tJan + 0.15) * (1 - ramp(t, tMid - 0.2, tMid)), pop: pop(t, tJan - 0.05), glow: GLOW });
        bigText(ctx, 'IN WINTER', W / 2, 1080, { size: 140, color: '#9FD4FF', alpha: ramp(t, tMid, tMid + 0.2), pop: pop(t, tMid), glow: 'rgba(120,190,255,0.5)' });
      } };
  } });

  // B + C. Perihelion on Jan 2 (~8:30 PM CT): 91.4 M mi vs 94.5 M mi in July -> ~3 M mi closer
  const bDate = B(tOn - 0.05), bPeri = B(tPeri + 0.4), bJuly = B(tJuly - 0.05);
  shots.push({ t0: tOn - 0.1, t1: tWhy - 0.1, build: async () => {
    const O = await orbitScene(); const c = cam(40);
    const thAt = (t) => lerp(-0.9, 0, ease((t - tOn + 0.1) / Math.max(0.5, tPeri + 0.3 - tOn)));
    return { scene: O.scene, camera: c, bloom: [0.6, 0.5, 0.6], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, lerp(19.5, 18.5, k), lerp(10.6, 9.8, k)); c.lookAt(0, 0, lerp(1.25, 1.1, k)); O.LS.mesh.position.copy(c.position); O.place(thAt(t), lt); },
      overlay(ctx, lt, dur, t) {
        O.drawOrbit(ctx, c, 1);
        const pp = project(orbitP(0), c), pa = project(orbitP(Math.PI), c), ps = project(V(0, 0, 0), c);
        const aD = ramp(t, bDate, bDate + 0.3) * (1 - ramp(t, t914 - 0.3, t914 - 0.1));
        panel(ctx, 160, 400, 760, 180, aD, null);
        txt(ctx, 'Saturday, January 2', W / 2, 455, { size: 44, a: aD, weight: 800 });
        txt(ctx, '~8:30 PM CT', W / 2, 525, { size: 60, a: aD * ramp(t, t830 - 0.1, t830 + 0.2), font: 'Anton', color: GOLD });
        const aP = ramp(t, bPeri, bPeri + 0.3);
        bigText(ctx, 'PERIHELION', W / 2, 1210, { size: 120, color: GOLD, alpha: aP * (1 - ramp(t, t914 - 0.3, t914 - 0.1)), pop: pop(t, bPeri), glow: GLOW });
        const aN = ramp(t, t914 - 0.1, t914 + 0.3);
        E.line(ctx, ps, pp, { color: GOLD, width: 5, dash: [10, 10], alpha: aN });
        label(ctx, 'Jan: 91.4 million mi', pp.x + 50, pp.y - 10, { size: 34, align: 'left', alpha: aN, border: 'rgba(255,216,77,0.8)', sub: 'closest' });
        const aJ = ramp(t, bJuly, bJuly + 0.3);
        E.line(ctx, ps, pa, { color: 'rgba(255,255,255,0.75)', width: 5, dash: [10, 10], alpha: aJ });
        label(ctx, 'July: 94.5 million mi', pa.x + 50, pa.y - 80, { size: 32, align: 'left', alpha: aJ, sub: 'farthest', subColor: '#CFE3FF' });
        bigText(ctx, '~3 MILLION MILES CLOSER', W / 2, 470, { size: 84, color: GOLD, alpha: ramp(t, t3m - 0.05, t3m + 0.15), pop: pop(t, t3m - 0.05), glow: GLOW });
        tag(ctx, 'in winter (northern)', W / 2, 560, ramp(t, t3m + 0.5, t3m + 0.8), { size: 30, bg: 'rgba(8,12,30,0.6)' });
        tag(ctx, 'Orbit shape exaggerated', 210, 1285, 0.85, { size: 22, bg: 'rgba(0,0,0,0.5)', border: 'rgba(255,255,255,0.35)' }); illus(ctx, 1);
      } };
  } });

  // D. So why is it freezing? Distance isn't what makes the seasons
  const bNot = B(tDist - 0.05);
  shots.push({ t0: tWhy - 0.1, t1: tTilted - 0.1, build: async () => {
    const Wn = await winterScene({ elev: 3.2, az: -8, exposure: 0.85 }); const c = cam(52);
    return { scene: Wn.scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: Wn.exposure,
      update(lt, dur) { const k = ease(lt / dur); const x = lerp(-2, -4.5, k), z = lerp(-2, -6, k); c.position.set(x, Wn.L.heightAt(x, z) + 1.9, z); c.lookAt(x - 6, c.position.y + 0.6, z - 30); Wn.sm.userData.update(lt + 9); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'SO WHY IS IT', W / 2, 980, { size: 110, color: '#fff', alpha: ramp(t, tWhy - 0.05, tWhy + 0.15) * (1 - ramp(t, bNot - 0.25, bNot - 0.05)), pop: pop(t, tWhy - 0.05) });
        bigText(ctx, 'FREEZING?', W / 2, 1110, { size: 140, color: '#9FD4FF', alpha: ramp(t, tFreeze - 0.05, tFreeze + 0.15) * (1 - ramp(t, bNot - 0.25, bNot - 0.05)), pop: pop(t, tFreeze - 0.05), glow: 'rgba(120,190,255,0.5)' });
        label(ctx, 'Distance doesn’t make the seasons', W / 2, 1060, { size: 44, color: '#FF8A8A', border: 'rgba(255,138,138,0.7)', alpha: ramp(t, bNot, bNot + 0.3), pop: pop(t, bNot) });
      } };
  } });

  // E. Earth is tilted 23.4°: in winter the north leans away -> low sun, short days
  const bTilt = B(tTilted + 0.3);
  shots.push({ t0: tTilted - 0.1, t1: tBut - 0.1, build: async () => {
    const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.8; scene.add(LS.mesh);
    const ea = await E.earth({ radius: 1, hi: true }); const tilt = new THREE.Group(); tilt.rotation.z = -23.44 * deg; tilt.add(ea); scene.add(tilt);
    ea.userData.uni.sunDir.value.set(-1, 0, 0); { const mm = ea.userData.mesh.material; mm.fragmentShader = mm.fragmentShader.replace('*sp*0.18;', '*sp*0.03;'); mm.needsUpdate = true; }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3.0, 12), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.9 })); tilt.add(rod);
    const capN = glowSprite(0.12, 'rgba(255,240,190,1)', 'rgba(255,220,120,0.4)'); capN.position.set(0, 1.5, 0); tilt.add(capN);
    const sunS = E.sunSprite(40); sunS.position.set(-60, 0, 0); scene.add(sunS);
    const npole = () => V(0, 1.0, 0).applyAxisAngle(V(0, 0, 1), -23.44 * deg);
    const c = cam(34);
    return { scene, camera: c, bloom: [0.5, 0.45, 0.7], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(-0.22, -0.08, k); const r = lerp(7.6, 7.0, k); c.position.set(Math.sin(a) * r, lerp(0.9, 0.6, k), Math.cos(a) * r); c.lookAt(0, -0.15, 0); LS.mesh.position.copy(c.position); ea.rotation.y = 1.2 + lt * 0.08; },
      overlay(ctx, lt, dur, t) {
        const aT = ramp(t, tTilted + 0.2, tTilted + 0.6);
        const up = project(V(0, 1.45, 0), c), dn = project(V(0, -1.45, 0), c);
        E.line(ctx, dn, up, { color: 'rgba(255,255,255,0.75)', width: 4, dash: [14, 12], alpha: aT });
        const o = project(V(0, 0, 0), c), pa = project(V(0, 1.3, 0), c), pb = project(npole().multiplyScalar(1.3), c); const rr = Math.hypot(pa.x - o.x, pa.y - o.y) * 0.92;
        const aa = Math.atan2(pa.y - o.y, pa.x - o.x), ab = Math.atan2(pb.y - o.y, pb.x - o.x);
        ctx.save(); ctx.globalAlpha = aT; ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(o.x, o.y, rr, Math.min(aa, ab), Math.max(aa, ab)); ctx.stroke(); ctx.restore();
        tag(ctx, 'tilted 23.4°', o.x + Math.cos((aa + ab) / 2) * (rr + 70) + 60, o.y + Math.sin((aa + ab) / 2) * (rr + 70), ramp(t, bTilt, bTilt + 0.3), { size: 36, pop: pop(t, bTilt) });
        const al = ramp(t, tNorth - 0.3, tNorth + 0.1);
        for (let i = 0; i < 4; i++) { const y = 700 + i * 150; const x0 = 40, x1 = 190 + 30 * Math.sin(t * 2 + i); E.line(ctx, { x: x0, y }, { x: x1, y }, { color: 'rgba(255,214,120,0.85)', width: 6, alpha: al }); ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = 'rgba(255,214,120,0.95)'; ctx.beginPath(); ctx.moveTo(x1 + 22, y); ctx.lineTo(x1, y - 13); ctx.lineTo(x1, y + 13); ctx.fill(); ctx.restore(); }
        tag(ctx, 'Sunlight', 130, 620, al, { size: 30, color: '#FFD27A', bg: 'rgba(8,12,30,0.55)' });
        tag(ctx, 'North tipped AWAY from the Sun', W / 2, 1110, ramp(t, tNorth, tNorth + 0.3) * (1 - ramp(t, tLow - 0.3, tLow)), { size: 36 });
        bigText(ctx, 'LOW SUN', W / 2, 1080, { size: 100, color: '#FFB46A', alpha: ramp(t, tLow - 0.05, tLow + 0.15), pop: pop(t, tLow - 0.05), glow: 'rgba(255,160,80,0.5)' });
        bigText(ctx, 'SHORT DAYS', W / 2, 1200, { size: 100, color: '#9FD4FF', alpha: ramp(t, tShort - 0.05, tShort + 0.15), pop: pop(t, tShort - 0.05), glow: 'rgba(120,190,255,0.5)' });
        illus(ctx, 1);
      } };
  } });

  // F. Being closer still does something: ~7% more sunlight in early January than early July
  const bSun = B(tWhole - 0.05);
  shots.push({ t0: tBut - 0.1, t1: tAnd - 0.1, build: async () => {
    const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.7; scene.add(LS.mesh);
    const sunTex = await E.tex('tex/sun.jpg'); const sunBall = new THREE.Mesh(new THREE.SphereGeometry(4, 96, 64), new THREE.MeshBasicMaterial({ map: sunTex, color: new THREE.Color(1.7, 1.25, 0.8) })); sunBall.position.set(-16, 9, -60); scene.add(sunBall);
    const sg = E.sunSprite(22); sg.position.copy(sunBall.position); scene.add(sg);
    const ea = await E.earth({ radius: 1.3, hi: true }); ea.position.set(0.4, -1.0, 0); scene.add(ea); ea.userData.uni.sunDir.value.set(-0.75, 0.45, 0.5).normalize();
    const c = cam(42);
    return { scene, camera: c, bloom: [0.6, 0.5, 0.7], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-0.6, -0.3, k), lerp(1.2, 1.0, k), lerp(8.2, 7.4, k)); c.lookAt(lerp(-1.4, -1.1, k), lerp(1.0, 0.8, k), -3); LS.mesh.position.copy(c.position); ea.rotation.y = 2.4 + lt * 0.06; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'BUT…', W / 2, 520, { size: 120, color: '#fff', alpha: ramp(t, tBut - 0.05, tBut + 0.15) * (1 - ramp(t, bSun - 0.25, bSun - 0.05)), pop: pop(t, tBut - 0.05) });
        const a = ramp(t, bSun, bSun + 0.3);
        panel(ctx, 110, 380, 860, 300, a, 'SUNLIGHT HITTING EARTH', 'rgba(255,170,60,0.9)');
        txt(ctx, 'Early January', 160, 500, { size: 32, a, align: 'left', weight: 800 }); txt(ctx, 'Early July', 160, 600, { size: 32, a, align: 'left', weight: 800 });
        const g = ease(clamp((t - bSun - 0.2) / 1.2));
        bar(ctx, 420, 482, 500, 36, g * 1.0, GOLD, a); bar(ctx, 420, 582, 500, 36, g * 0.935, 'rgba(160,200,255,0.9)', a);
        bigText(ctx, '~7% MORE', W / 2, 1180, { size: 130, color: GOLD, alpha: ramp(t, t7 - 0.05, t7 + 0.15), pop: pop(t, t7 - 0.05), glow: GLOW });
        illus(ctx, 1);
      } };
  } });

  // G. Closer = faster: ~2,000 mph faster than in July -> northern winter ~5 days shorter than summer
  const bSpeed = B(t2000 - 0.05), bSeason = B(tThats - 0.05);
  shots.push({ t0: tAnd - 0.1, t1: tIf - 0.1, build: async () => {
    const O = await orbitScene(); const c = cam(40); const tA = tAnd - 0.1;
    return { scene: O.scene, camera: c, bloom: [0.6, 0.5, 0.6], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, lerp(18.5, 19.5, k), lerp(9.6, 10.2, k)); c.lookAt(0, 0, lerp(1.1, 1.3, k)); O.LS.mesh.position.copy(c.position); O.place(keplerTh(-1.6, t - tA, 0.42), lt); },
      overlay(ctx, lt, dur, t) {
        O.drawOrbit(ctx, c, 1);
        const pe = project(O.tilt.position, c); const sp = Math.pow(1 + OE * Math.cos(keplerTh(-1.6, t - tA, 0.42)), 2);
        bigText(ctx, 'FASTER', W / 2, 470, { size: 130, color: GOLD, alpha: ramp(t, tFaster + 0.4, tFaster + 0.6) * (1 - ramp(t, bSpeed - 0.25, bSpeed - 0.05)), pop: pop(t, tFaster + 0.4), glow: GLOW });
        const aS = ramp(t, bSpeed, bSpeed + 0.3) * (1 - ramp(t, bSeason - 0.3, bSeason - 0.1));
        panel(ctx, 130, 380, 820, 250, aS, 'EARTH’S ORBITAL SPEED', 'rgba(90,140,255,0.9)');
        txt(ctx, 'Early January   ~67,800 mph', W / 2, 500, { size: 38, a: aS, weight: 800, color: GOLD });
        txt(ctx, 'Early July   ~65,500 mph', W / 2, 570, { size: 38, a: aS * ramp(t, tThan - 0.2, tThan + 0.1), weight: 800, color: '#CFE3FF' });
        const aW = ramp(t, bSeason, bSeason + 0.3);
        panel(ctx, 130, 380, 820, 280, aW, 'NORTHERN SEASONS', 'rgba(90,140,255,0.9)');
        txt(ctx, 'Winter', 180, 500, { size: 34, a: aW, align: 'left', weight: 800, color: '#9FD4FF' }); txt(ctx, 'Summer', 180, 590, { size: 34, a: aW, align: 'left', weight: 800, color: GOLD });
        const g = ease(clamp((t - bSeason - 0.2) / 1.2)); bar(ctx, 360, 482, 400, 36, g * 89 / 94, 'rgba(160,210,255,0.95)', aW); bar(ctx, 360, 572, 400, 36, g, GOLD, aW);
        txt(ctx, '89 days', 920, 500, { size: 30, a: aW * g, weight: 800, align: 'right' }); txt(ctx, '94 days', 920, 590, { size: 30, a: aW * g, weight: 800, align: 'right' });
        bigText(ctx, '~5 DAYS SHORTER', W / 2, 1210, { size: 104, color: '#9FD4FF', alpha: ramp(t, t5 - 0.05, t5 + 0.15), pop: pop(t, t5 - 0.05), glow: 'rgba(120,190,255,0.5)' });
        tag(ctx, `speed ×${sp.toFixed(2)}`, pe.x, pe.y + 70, 0, { size: 24 });
        tag(ctx, 'Orbit shape exaggerated', 210, 1285, 0.85, { size: 22, bg: 'rgba(0,0,0,0.5)', border: 'rgba(255,255,255,0.35)' }); illus(ctx, 1);
      } };
  } });

  // H. Ending: winter flying by; stay warm (cosy cabin at sunset)
  shots.push({ t0: tIf - 0.1, t1: tEnd, build: async () => {
    const Wn = await winterScene({ elev: 2.2, az: 4 }); const c = cam(50);
    return { scene: Wn.scene, camera: c, bloom: [0.45, 0.5, 0.85], exposure: Wn.exposure,
      update(lt, dur) { const k = ease(lt / dur); const x = lerp(3.0, 1.2, k), z = lerp(4, -2, k); c.position.set(x, Wn.L.heightAt(x, z) + 1.8, z); c.lookAt(-10, Wn.L.heightAt(-10, -34) + 2.8, -34); Wn.sm.userData.update(lt + 20); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'FLYING BY', W / 2, 1100, { size: 130, color: GOLD, alpha: ramp(t, tKind - 0.6, tKind - 0.4) * (1 - ramp(t, tWarm - 0.3, tWarm - 0.1)), pop: pop(t, tKind - 0.6), glow: GLOW });
        bigText(ctx, 'STAY WARM', W / 2, 1100, { size: 140, color: '#fff', alpha: ramp(t, tWarm - 0.05, tWarm + 0.15), pop: pop(t, tWarm - 0.05), glow: 'rgba(255,170,90,0.5)' });
      } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'Earth is *closest to the Sun*\nin January', xfade: 0.3 };
}
