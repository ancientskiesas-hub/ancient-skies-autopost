import * as E from '../engine.js';
import { at, ll } from './common.js';
import { lensSky, glowSprite, tag } from './space_kit.js';
import * as WK from './winter_kit.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'shortest_day';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const YEL = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
const deg = Math.PI / 180;
function cam(fov = 40, near = 0.1, far = 6000) { return new THREE.PerspectiveCamera(fov, E.W / E.H, near, far); }

// ---------- the snowy sunset landscape (Blender: winter_land.glb) ----------
async function winterScene({ elev = 5.6, az = 1.5, exposure = 0.9, fog = 0.0022, sheen = 1.0, skyOpt = {} } = {}) {
  const scene = new THREE.Scene();
  const sunD = V(Math.sin(az * deg) * Math.cos(elev * deg), Math.sin(elev * deg), -Math.cos(az * deg) * Math.cos(elev * deg));
  const sky = WK.duskSky({ sunDir: sunD, zen: [0.06, 0.1, 0.27], hor: [0.95, 0.4, 0.12], away: [0.34, 0.25, 0.38], clouds: 0.6, ...skyOpt }); scene.add(sky);
  const L = await WK.loadLand('assets/winter_land.glb'); scene.add(L.root);
  // low golden sun: long shadows across the snow toward the camera
  const sun = new THREE.DirectionalLight(0xffa860, 5.0); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); const sc = sun.shadow.camera; sc.left = -50; sc.right = 50; sc.top = 50; sc.bottom = -50; sc.near = 1; sc.far = 900; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  const tgt = V(-2, 0, -26); sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(sunD, 400); scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0x8fa8e8, 0xe8d8cc, 1.15)); // blue skylight + warm snow bounce
  const sunDisk = E.sunSprite(60, 0xffe0b0); const sunCore = glowSprite(26, 'rgba(255,250,235,1)', 'rgba(255,200,120,0.8)'); sunCore.material.fog = false; sunCore.position.copy(sunD).multiplyScalar(3890); scene.add(sunCore); sunDisk.material.fog = false; sunDisk.position.copy(sunD).multiplyScalar(3900); scene.add(sunDisk);
  scene.fog = new THREE.FogExp2(0xb98870, fog);
  WK.snowU.sunV.value.copy(sunD); WK.snowU.sheen.value = sheen; WK.snowU.glint.value.setRGB(1.0, 0.78, 0.5);
  // warm interior light spilling from the cabin windows + chimney smoke
  const cab = V(-10, L.heightAt(-10, -34), -34);
  const win = new THREE.PointLight(0xffa050, 8, 12, 2); win.position.copy(cab).add(V(-0.5, 1.5, 3.8)); scene.add(win);
  const sm = WK.smoke(cab.clone().add(V(3.7, 6.4, -2.0)), { wind: V(1.4, 0, 0.6), color: 0x9a9aa4 }); scene.add(sm);
  return { scene, L, sunD, sun, sm, sunDisk, sky, exposure };
}

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const Wd = (w, after = -1) => { for (const c of caps) for (const x of c.words) if (x.t >= after && x.w.toLowerCase().replace(/[^a-z0-9'.:,-]/g, '') === w) return x.t; throw new Error('word not found: ' + w); };
  const tShort = T('shortest day'), tWhy = T('but why'), tSol = T('the solstice'), t350 = T('3:50'), tTilt = T('earth is tilted'), t235 = T('23.5'), tNorth = T('northern half'), tLow = T('low sun'), tShortD = T('short days'),
    tThingy = T('but here is'), tLand = Wd('land'), tOceans = T('especially the oceans'), tSoak = T('soaked up'), tGo = T('go slowly'), tCold = T('so the cold'), tWeeks = T('for weeks'), tMid = T('mid-january'),
    tWeird = T('and it gets'), tEarliest = T('the earliest sunset'), t40 = T('around 40'), tDec8 = T('december 8th'), tLatest = T('the latest sunrise'), tJan5 = T('january 5th'), tSunTime = T('sun time'),
    tFav = T('but you know'), tStart = T('right at the start'), tDeep = T('deep in the cold'), tClosest = T('closest to the sun'), tFunny = T('which is kind'), tNotDist = T("so it's not"), tTiltEnd = T("it's the tilt"), tThat = T("that's why"),
    tEnd = caps[caps.length - 1].t1 + 0.3;
  const shots = [];

  // A. Hook: low winter sun setting over a snowy field, cabin, fence, bare trees
  shots.push({ t0: 0, t1: tSol - 0.1, build: async () => {
    const W = await winterScene({}); const c = cam(58);
    return { scene: W.scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: W.exposure,
      update(lt, dur) { const k = ease(lt / 5.5); const x = lerp(1.6, 0.6, k), z = lerp(5, 1.5, k); c.position.set(x, W.L.heightAt(x, z) + 2.3, z); c.lookAt(x - 4.2, c.position.y + 1.0, z - 30); W.sm.userData.update(lt + 3); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'DECEMBER 21', E.W / 2, 1080, { size: 120, color: YEL, alpha: ramp(t, 0.15, 0.45), pop: 0.85 + 0.15 * easeOut((t - 0.15) / 0.3), glow: GLOW });
        tag(ctx, 'Shortest day of the year', E.W / 2, 1200, ramp(t, tShort, tShort + 0.3) * (1 - ramp(t, tWhy - 0.2, tWhy)), { size: 42, sub: 'Northern Hemisphere' });
        tag(ctx, '…but not the coldest', E.W / 2, 1200, ramp(t, tWhy, tWhy + 0.3), { size: 44, color: '#9FD4FF', border: 'rgba(159,212,255,0.7)' });
      } };
  } });


  // shared: Earth tilted for the December solstice (north pole leaning away from a Sun on the left)
  async function tiltEarth(opts = {}) {
    const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.8; scene.add(LS.mesh);
    const ea = await E.earth({ radius: 1, hi: true }); const tilt = new THREE.Group(); tilt.rotation.z = -23.44 * deg; tilt.add(ea); scene.add(tilt);
    const sunDir = V(-1, 0, 0); ea.userData.uni.sunDir.value.copy(sunDir); { const mm = ea.userData.mesh.material; mm.fragmentShader = mm.fragmentShader.replace('*sp*0.18;', '*sp*0.03;'); mm.needsUpdate = true; }
    // axis rod through the poles (in the tilted frame)
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 3.0, 12), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.9 })); tilt.add(rod);
    const capN = glowSprite(0.12, 'rgba(255,240,190,1)', 'rgba(255,220,120,0.4)'); capN.position.set(0, 1.5, 0); tilt.add(capN);
    const sunS = E.sunSprite(40); sunS.position.set(-60, 0, 0); scene.add(sunS);
    const c = cam(opts.fov || 34);
    const npole = () => V(0, 1.0, 0).applyAxisAngle(V(0, 0, 1), -23.44 * deg);
    return { scene, LS, ea, tilt, c, npole };
  }
  function arcAngle(ctx, c, a, b, r, color, al) { // 2D arc between two projected rays from the origin
    const o = project(V(0, 0, 0), c); const pa = project(a, c), pb = project(b, c); r = Math.hypot(pa.x - o.x, pa.y - o.y) * 0.92;
    const aa = Math.atan2(pa.y - o.y, pa.x - o.x), ab = Math.atan2(pb.y - o.y, pb.x - o.x);
    ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(o.x, o.y, r, Math.min(aa, ab), Math.max(aa, ab)); ctx.stroke(); ctx.restore();
    return { x: o.x + Math.cos((aa + ab) / 2) * (r + 60), y: o.y + Math.sin((aa + ab) / 2) * (r + 60) };
  }
  function panel(ctx, x, y, w, h, a, head = null, headCol = 'rgba(255,170,60,0.9)') {
    ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, 26); ctx.fillStyle = 'rgba(6,8,24,0.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.55)'; ctx.lineWidth = 3; ctx.stroke();
    if (head) { E.roundRect(ctx, x, y, w, 66, 26); ctx.fillStyle = headCol; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 32px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(head, x + w / 2, y + 35); }
    ctx.restore();
  }
  function txt(ctx, s, x, y, { size = 30, color = '#fff', a = 1, align = 'center', weight = 700, font = 'Inter' } = {}) {
    if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.font = font === 'Anton' ? `${size}px Anton` : `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); ctx.restore();
  }
  const illus = (ctx, a) => label(ctx, 'ILLUSTRATION', 60, 1000, { size: 24, align: 'left', alpha: a, bg: 'rgba(0,0,0,0.55)', border: 'rgba(255,255,255,0.4)', pad: 14 });

  // B. The solstice moment: Earth lit exactly as at 20:50 UTC on Dec 21 (Sun over 23.4°S, 132.5°W)
  shots.push({ t0: tSol - 0.1, t1: tTilt - 0.1, build: async () => {
    const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.8; scene.add(LS.mesh);
    const ea = await E.earth({ radius: 1, hi: true }); scene.add(ea); ea.userData.uni.sunDir.value.copy(ll(-23.44, -132.5).normalize());
    { const mm = ea.userData.mesh.material; mm.fragmentShader = mm.fragmentShader.replace('float lit = smoothstep(-0.12, 0.25, d);', 'float lit = smoothstep(-0.10, 0.05, d);'); mm.needsUpdate = true; }
    const c = cam(30); const tp = ll(42, -62).normalize();
    return { scene, camera: c, bloom: [0.45, 0.4, 0.75], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); const p = ll(lerp(46, 42, k), lerp(-62, -70, k)).normalize(); c.position.copy(p.multiplyScalar(lerp(5.6, 5.1, k))); c.up.set(0, 1, 0); c.lookAt(tp.clone().multiplyScalar(0.3).add(V(0, -0.25, 0))); LS.mesh.position.copy(c.position); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tSol + 0.1, tSol + 0.4);
        panel(ctx, 140, 960, 800, 300, a, 'WINTER SOLSTICE', 'rgba(90,140,255,0.9)');
        txt(ctx, 'Monday, Dec 21, 2026', E.W / 2, 1075, { size: 40, a, weight: 800 });
        txt(ctx, '3:50 PM ET', E.W / 2, 1150, { size: 78, color: YEL, a: a * ramp(t, t350 - 0.15, t350 + 0.15), font: 'Anton' });
        txt(ctx, '20:50 UTC · Northern Hemisphere winter begins', E.W / 2, 1218, { size: 26, color: 'rgba(220,228,255,0.9)', a: a * ramp(t, t350 + 0.4, t350 + 0.7), weight: 600 });
      } };
  } });

  // C. The 23.5° tilt: the northern half leans away from the Sun
  shots.push({ t0: tTilt - 0.1, t1: tThingy - 0.1, build: async () => {
    const S = await tiltEarth({ fov: 34 }); const c = S.c;
    return { scene: S.scene, camera: c, bloom: [0.5, 0.45, 0.7], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(-0.22, -0.08, k); const r = lerp(7.6, 7.0, k); c.position.set(Math.sin(a) * r, lerp(0.9, 0.6, k), Math.cos(a) * r); c.lookAt(0, -0.15, 0); S.LS.mesh.position.copy(c.position); S.ea.rotation.y = 1.2 + lt * 0.08; },
      overlay(ctx, lt, dur, t) {
        const aT = ramp(t, tTilt + 0.2, tTilt + 0.6);
        const up = project(V(0, 1.45, 0), c), dn = project(V(0, -1.45, 0), c);
        E.line(ctx, dn, up, { color: 'rgba(255,255,255,0.75)', width: 4, dash: [14, 12], alpha: aT });
        const lab = arcAngle(ctx, c, V(0, 1.3, 0), S.npole().multiplyScalar(1.3), 150, YEL, ramp(t, t235 - 0.2, t235 + 0.2));
        bigText(ctx, '23.5°', lab.x + 40, lab.y - 30, { size: 84, color: YEL, alpha: ramp(t, t235 - 0.1, t235 + 0.2), pop: 0.85 + 0.15 * easeOut((t - t235) / 0.25), glow: GLOW });
        // sunlight arrows from the left
        const al = ramp(t, tTilt + 0.8, tTilt + 1.2);
        for (let i = 0; i < 4; i++) { const y = 700 + i * 150; const x0 = 40, x1 = 190 + 30 * Math.sin(t * 2 + i); E.line(ctx, { x: x0, y }, { x: x1, y }, { color: 'rgba(255,214,120,0.85)', width: 6, alpha: al }); ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = 'rgba(255,214,120,0.95)'; ctx.beginPath(); ctx.moveTo(x1 + 22, y); ctx.lineTo(x1, y - 13); ctx.lineTo(x1, y + 13); ctx.fill(); ctx.restore(); }
        tag(ctx, 'Sunlight', 130, 620, al, { size: 30, color: '#FFD27A', bg: 'rgba(8,12,30,0.55)' });
        const pn = project(S.npole().multiplyScalar(1.02), c);
        tag(ctx, 'North Pole: dark all day', clamp(pn.x + 120, 300, 800), pn.y - 70, ramp(t, tNorth + 0.8, tNorth + 1.2), { size: 32, border: 'rgba(159,212,255,0.7)' });
        tag(ctx, 'Northern half tilted AWAY from the Sun', E.W / 2, 1110, ramp(t, tNorth, tNorth + 0.3) * (1 - ramp(t, tLow - 0.3, tLow)), { size: 36 });
        bigText(ctx, 'LOW SUN', E.W / 2, 1080, { size: 100, color: '#FFB46A', alpha: ramp(t, tLow - 0.05, tLow + 0.15), pop: 0.85 + 0.15 * easeOut((t - tLow) / 0.25), glow: 'rgba(255,160,80,0.5)' });
        bigText(ctx, 'SHORT DAYS', E.W / 2, 1200, { size: 100, color: '#9FD4FF', alpha: ramp(t, tShortD - 0.05, tShortD + 0.15), pop: 0.85 + 0.15 * easeOut((t - tShortD) / 0.25), glow: 'rgba(120,190,255,0.5)' });
      } };
  } });

  // D. Oceans hold summer heat and give it back slowly (sea-surface warmth shown as an illustration)
  shots.push({ t0: tThingy - 0.1, t1: tCold - 0.1, build: async () => {
    const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.8; scene.add(LS.mesh);
    const ea = await E.earth({ radius: 1, hi: true }); scene.add(ea);
    const u = ea.userData.uni; u.sunDir.value.copy(ll(-15, -10).normalize()); u.heat = { value: 0 }; u.htime = { value: 0 };
    const mm = ea.userData.mesh.material;
    mm.fragmentShader = mm.fragmentShader.replace('uniform vec3 lightTint;', 'uniform vec3 lightTint; uniform float heat, htime;')
      .replace('vec3 dayc = col*max(d,0.0)*1.6*sunPower', `float ocean = texture2D(specMap, vUv).r; float lat = (vUv.y - 0.5) * 3.14159;
        float warm = clamp(pow(cos(lat - 0.08), 1.6) + 0.06 * sin(vUv.x * 50.0 + htime) * sin(vUv.y * 40.0 + htime * 0.7) - 0.05, 0.0, 1.0);
        vec3 sst = warm < 0.33 ? mix(vec3(0.05, 0.1, 0.5), vec3(0.0, 0.5, 0.7), warm / 0.33) : (warm < 0.66 ? mix(vec3(0.0, 0.5, 0.7), vec3(0.95, 0.8, 0.05), (warm - 0.33) / 0.33) : mix(vec3(0.95, 0.8, 0.05), vec3(0.9, 0.15, 0.03), (warm - 0.66) / 0.34));
        col = mix(col, pow(sst, vec3(2.2)) * 0.7, ocean * heat * 0.92);
        vec3 dayc = col*max(d,0.0)*1.6*sunPower`)
      .replace('float lit = smoothstep(-0.12, 0.25, d);', 'float lit = smoothstep(-0.12, 0.25, d); lit = max(lit, heat * 0.0);').replace('*sp*0.18;', '*sp*0.03;');
    mm.needsUpdate = true;
    const c = cam(32);
    return { scene, camera: c, bloom: [0.45, 0.4, 0.75], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); const p = ll(lerp(28, 24, k), lerp(-45, -36, k)).normalize(); c.position.copy(p.multiplyScalar(lerp(8.4, 7.8, k))); c.lookAt(0, -0.45, 0); LS.mesh.position.copy(c.position);
        u.heat.value = ramp(t, tOceans - 0.3, tOceans + 0.6) * (1 - 0.55 * ramp(t, tGo - 0.6, tCold)); u.htime.value = lt * 0.3; },
      overlay(ctx, lt, dur, t) {
        illus(ctx, ramp(t, tOceans - 0.3, tOceans));
        tag(ctx, 'Oceans stored summer heat', E.W / 2, 1110, ramp(t, tOceans, tOceans + 0.3) * (1 - ramp(t, tGo - 0.6, tGo - 0.3)), { size: 42, sub: 'land too, but water holds far more' });
        tag(ctx, '…and give it back slowly', E.W / 2, 1110, ramp(t, tGo - 0.3, tGo), { size: 44, color: '#FFB46A', border: 'rgba(255,180,106,0.7)' });
      } };
  } });

  // E. Seasonal lag: daylight bottoms out Dec 21, temperature ~4 weeks later
  shots.push({ t0: tCold - 0.1, t1: tWeird - 0.1, build: async () => {
    const W = await winterScene({ elev: 1.0, az: 4, exposure: 0.55 }); const c = cam(55);
    const lat = 40 * deg; const dayLen = (n) => { const dec = -23.44 * deg * Math.cos(2 * Math.PI / 365 * (n + 10)); const h = Math.acos((Math.cos(90.833 * deg) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec))); return 2 * h / deg / 15; };
    const temp = (n) => 55.5 - 23.5 * Math.cos(2 * Math.PI * (n - 18) / 365);
    const X0 = 140, X1 = 960, Y0 = 620, Y1 = 1180; // n runs Jul 1 (181) .. Jun 30 (+365)
    const xs = (i) => X0 + (X1 - X0) * i / 365; const nOf = (i) => (181 + i) % 365;
    return { scene: W.scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: W.exposure,
      update(lt, dur) { const x = lerp(-3, -2, lt / dur), z = 2; c.position.set(x, W.L.heightAt(x, z) + 2.0, z); c.lookAt(x + 2, c.position.y + 0.6, z - 30); W.sm.userData.update(lt); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tCold - 0.1, tCold + 0.2);
        panel(ctx, 70, 500, 940, 790, a, 'DAYLIGHT vs TEMPERATURE · ~40°N', 'rgba(90,140,255,0.9)');
        if (a < 0.02) return;
        ctx.save(); ctx.globalAlpha = a;
        const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
        ctx.font = '700 25px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.8)'; ctx.textAlign = 'center';
        months.forEach((m, i) => { const x = xs(i * 30.4 + 15); ctx.fillText(m, x, Y1 + 40); ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xs(i * 30.4), Y0 - 10); ctx.lineTo(xs(i * 30.4), Y1); ctx.stroke(); });
        const curve = (f, lo, hi, col, prog, w = 7) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.beginPath(); const N = Math.floor(365 * prog); for (let i = 0; i <= N; i++) { const y = Y1 - (f(nOf(i)) - lo) / (hi - lo) * (Y1 - Y0); i ? ctx.lineTo(xs(i), y) : ctx.moveTo(xs(i), y); } ctx.stroke(); ctx.shadowBlur = 0; };
        curve(dayLen, 8.6, 15.6, '#FFD84D', ramp(t, tCold, tCold + 1.4));
        curve(temp, 26, 86, '#FF7A59', ramp(t, tCold + 0.8, tWeeks + 0.8));
        ctx.restore();
        txt(ctx, '☀ Daylight', 230, 600, { size: 30, color: '#FFD84D', a: a, align: 'left', weight: 800 });
        txt(ctx, '● Typical temperature', 520, 600, { size: 30, color: '#FF7A59', a: a * ramp(t, tCold + 0.8, tCold + 1.2), align: 'left', weight: 800 });
        // markers
        const iSol = (355 - 181), iCold = (365 - 181 + 18);
        const aS = ramp(t, tCold + 1.2, tCold + 1.6), aC = ramp(t, tMid - 0.3, tMid + 0.1);
        const yS = Y1 - (dayLen(355) - 8.6) / 7 * (Y1 - Y0), yC = Y1 - (temp(18) - 26) / 60 * (Y1 - Y0);
        ctx.save(); ctx.globalAlpha = aS; ctx.setLineDash([10, 10]); ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xs(iSol), Y0); ctx.lineTo(xs(iSol), Y1); ctx.stroke(); ctx.restore();
        E.dot(ctx, { x: xs(iSol), y: yS }, { r: 12, color: '#FFD84D', alpha: aS });
        txt(ctx, 'Shortest day', xs(iSol) - 14, Y0 + 36, { size: 32, color: '#FFD84D', a: aS, align: 'right', weight: 800 });
        txt(ctx, 'Dec 21 · 9 h 20 m', xs(iSol) - 14, Y0 + 74, { size: 27, color: 'rgba(255,230,160,0.9)', a: aS, align: 'right' });
        ctx.save(); ctx.globalAlpha = aC; ctx.setLineDash([10, 10]); ctx.strokeStyle = '#FF7A59'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xs(iCold), Y0 + 110); ctx.lineTo(xs(iCold), Y1); ctx.stroke(); ctx.restore();
        E.dot(ctx, { x: xs(iCold), y: yC }, { r: 12, color: '#FF7A59', alpha: aC });
        txt(ctx, 'Coldest', xs(iCold) + 14, Y0 + 140, { size: 32, color: '#FF9A7A', a: aC, align: 'left', weight: 800 });
        txt(ctx, '~mid-January', xs(iCold) + 14, Y0 + 178, { size: 27, color: 'rgba(255,200,180,0.9)', a: aC, align: 'left' });
        // lag arrow
        const aL = ramp(t, tWeeks - 0.2, tWeeks + 0.2); const yA = Y1 - 40;
        E.line(ctx, { x: xs(iSol), y: yA }, { x: xs(iCold), y: yA }, { color: '#fff', width: 4, alpha: aL });
        txt(ctx, 'weeks of lag', (xs(iSol) + xs(iCold)) / 2, yA + 30, { size: 26, a: aL, weight: 900 });
      } };
  } });

  // F. Earliest sunset / latest sunrise calendar (Philadelphia, ~40°N), computed with NOAA solar formulas
  const RISE = [411.5, 412.6, 413.7, 414.8, 415.9, 417.0, 418.0, 419.1, 420.2, 421.2, 422.2, 423.2, 424.2, 425.2, 426.2, 427.1, 428.0, 428.9, 429.8, 430.6, 431.5, 432.3, 433.1, 433.8, 434.6, 435.3, 435.9, 436.6, 437.2, 437.8, 438.3, 438.9, 439.4, 439.8, 440.2, 440.6, 441.0, 441.3, 441.6, 441.8, 442.1, 442.2, 442.4, 442.5, 442.6, 442.6, 442.6, 442.6, 442.5, 442.4, 442.2, 442.0, 441.8, 441.6, 441.3, 440.9, 440.6, 440.2, 439.7, 439.3, 438.8, 438.2, 437.6, 437.0, 436.4, 435.7, 435.0, 434.3, 433.5, 432.7];
  const SET = [1001.1, 1000.5, 999.9, 999.3, 998.8, 998.3, 997.9, 997.5, 997.1, 996.8, 996.4, 996.2, 996.0, 995.8, 995.6, 995.5, 995.4, 995.4, 995.4, 995.4, 995.5, 995.6, 995.7, 995.9, 996.1, 996.4, 996.7, 997.0, 997.4, 997.8, 998.2, 998.7, 999.2, 999.7, 1000.3, 1000.9, 1001.5, 1002.1, 1002.8, 1003.5, 1004.3, 1005.1, 1005.9, 1006.7, 1007.6, 1008.4, 1009.3, 1010.3, 1011.2, 1012.2, 1013.1, 1014.2, 1015.2, 1016.2, 1017.3, 1018.3, 1019.4, 1020.5, 1021.6, 1022.8, 1023.9, 1025.0, 1026.2, 1027.4, 1028.5, 1029.7, 1030.9, 1032.1, 1033.3, 1034.4];
  // index 0 = Nov 20, 2026
  shots.push({ t0: tWeird - 0.1, t1: tSunTime - 0.1, build: async () => {
    const W = await winterScene({ elev: -0.6, az: 6, exposure: 0.75, sheen: 0.2, skyOpt: { hor: [0.75, 0.28, 0.1], zen: [0.03, 0.05, 0.15], away: [0.2, 0.15, 0.28], glow: 0.5, stars: 0.6 } }); const c = cam(56);
    W.sun.intensity = 0.0;
    const X0 = 150, X1 = 960; const xs = (i) => X0 + (X1 - X0) * i / 69;
    return { scene: W.scene, camera: c, bloom: [0.5, 0.5, 0.8], exposure: W.exposure,
      update(lt, dur) { const k = ease(lt / dur); const x = lerp(1.0, 0.0, k), z = lerp(3, 1, k); c.position.set(x, W.L.heightAt(x, z) + 2.2, z); c.lookAt(x - 4.5, c.position.y + 1.6, z - 30); W.sm.userData.update(lt + 8); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tEarliest - 0.4, tEarliest - 0.1);
        bigText(ctx, 'IT GETS WEIRDER', E.W / 2, 1100, { size: 104, color: YEL, alpha: ramp(t, tWeird, tWeird + 0.2) * (1 - a), glow: GLOW });
        panel(ctx, 70, 430, 940, 860, a, 'PHILADELPHIA (~40°N) · CLOCK TIMES', 'rgba(255,140,60,0.9)');
        if (a < 0.02) return;
        const plot = (arr, y0, y1, lo, hi, col, prog, flip) => { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.beginPath(); const N = Math.floor(69 * prog);
          for (let i = 0; i <= N; i++) { const v = (arr[i] - lo) / (hi - lo); const y = flip ? y0 + v * (y1 - y0) : y1 - v * (y1 - y0); i ? ctx.lineTo(xs(i), y) : ctx.moveTo(xs(i), y); } ctx.stroke(); ctx.restore(); };
        const ticks = [['Dec 1', 11], ['Dec 15', 25], ['Jan 1', 42], ['Jan 15', 56]];
        ctx.save(); ctx.globalAlpha = a; ctx.font = '700 26px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.8)'; ctx.textAlign = 'center';
        for (const [s, i] of ticks) { ctx.fillText(s, xs(i), 1262); ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xs(i), 540); ctx.lineTo(xs(i), 1235); ctx.stroke(); }
        ctx.restore();
        // solstice line
        const iS = 31; ctx.save(); ctx.globalAlpha = a * 0.9; ctx.setLineDash([10, 10]); ctx.strokeStyle = 'rgba(159,212,255,0.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xs(iS), 540); ctx.lineTo(xs(iS), 1235); ctx.stroke(); ctx.restore();
        txt(ctx, 'Solstice', xs(iS), 1235 - 0, { size: 1, a: 0 });
        // sunset panel (top): lower = earlier
        txt(ctx, 'SUNSET', 100, 548, { size: 34, color: '#FF9A4D', a, align: 'left', weight: 900 });
        plot(SET, 600, 840, 990, 1036, '#FF9A4D', ramp(t, tEarliest, tEarliest + 1.5), false);
        txt(ctx, 'SUNRISE', 100, 905, { size: 34, color: '#FFD84D', a: a * ramp(t, tLatest - 0.3, tLatest), align: 'left', weight: 900 });
        plot(RISE, 960, 1200, 408, 446, '#FFD84D', ramp(t, tLatest, tLatest + 1.5), false);
        const aE = ramp(t, tDec8 - 0.2, tDec8 + 0.2), pE = { x: xs(18), y: 840 - (995.4 - 990) / 46 * 240 };
        E.dot(ctx, pE, { r: 13, color: '#FF9A4D', alpha: aE });
        label(ctx, 'Earliest sunset', pE.x - 40, pE.y - 110, { size: 36, alpha: aE, align: 'left', sub: '~Dec 8 · 4:35 PM', subColor: '#FFB27A', border: 'rgba(255,154,77,0.7)' });
        const aR = ramp(t, tJan5 - 0.2, tJan5 + 0.2), pR = { x: xs(46), y: 1200 - (442.6 - 408) / 38 * 240 };
        E.dot(ctx, pR, { r: 13, color: '#FFD84D', alpha: aR });
        label(ctx, 'Latest sunrise', pR.x + 40, pR.y + 115, { size: 36, alpha: aR, align: 'right', sub: '~Jan 5 · 7:23 AM' });
        txt(ctx, 'shortest day', xs(iS) + 10, 560, { size: 26, color: 'rgba(159,212,255,0.95)', a: a * ramp(t, tEarliest + 0.5, tEarliest + 0.9), align: 'left', weight: 800 });
      } };
  } });

  // G. Sun time vs clock time: solar noon drifts later through the season
  shots.push({ t0: tSunTime - 0.1, t1: tFav - 0.1, build: async () => {
    const W = await winterScene({ elev: 24, az: 12, exposure: 0.8, sheen: 0.8, skyOpt: { hor: [0.75, 0.72, 0.72], zen: [0.08, 0.2, 0.55], away: [0.5, 0.58, 0.75], clouds: 0.5, cloudCol: [1.0, 0.95, 0.9] } }); const c = cam(60); W.sun.color.set(0xfff0dc); W.sun.intensity = 4.0; W.scene.fog.color.set(0xb8c4d8);
    return { scene: W.scene, camera: c, bloom: [0.45, 0.5, 0.85], exposure: W.exposure,
      update(lt, dur) { const k = ease(lt / dur); const x = lerp(4, 3, k), z = lerp(-2, -5, k); c.position.set(x, W.L.heightAt(x, z) + 1.7, z); c.lookAt(x + 2.5, c.position.y + lerp(9.5, 10.5, k), z - 30); W.sm.userData.update(lt + 14); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tSunTime, tSunTime + 0.3);
        panel(ctx, 110, 930, 860, 330, a, 'SUN TIME ≠ CLOCK TIME', 'rgba(255,140,60,0.9)');
        txt(ctx, 'Solar noon (Sun highest) in Philadelphia', E.W / 2, 1040, { size: 28, a, weight: 700, color: 'rgba(220,228,255,0.9)' });
        txt(ctx, 'Dec 8:  11:53 AM', E.W / 2, 1105, { size: 46, a: a * ramp(t, tSunTime + 0.3, tSunTime + 0.6), font: 'Anton', color: '#FFFFFF' });
        txt(ctx, 'Jan 5:  12:06 PM', E.W / 2, 1170, { size: 46, a: a * ramp(t, tSunTime + 0.9, tSunTime + 1.2), font: 'Anton', color: YEL });
        txt(ctx, 'drifting ~30 seconds later every day', E.W / 2, 1228, { size: 26, a: a * ramp(t, tSunTime + 1.6, tSunTime + 1.9), weight: 700, color: '#FFB46A' });
      } };
  } });

  // H. Orbit: perihelion in early January, aphelion in early July (shape exaggerated)
  shots.push({ t0: tFav - 0.1, t1: tNotDist - 0.1, build: async () => {
    const scene = new THREE.Scene(); const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.7; scene.add(LS.mesh);
    const sunTex = await E.tex('tex/sun.jpg'); const sunBall = new THREE.Mesh(new THREE.SphereGeometry(0.36, 64, 48), new THREE.MeshBasicMaterial({ map: sunTex, color: new THREE.Color(1.6, 1.2, 0.8) })); scene.add(sunBall);
    const sunG = E.sunSprite(1.6); scene.add(sunG);
    const a = 3.0, e = 0.3, b = a * Math.sqrt(1 - e * e); // exaggerated (real e ≈ 0.017)
    const orbit = (th) => { const r = a * (1 - e * e) / (1 + e * Math.cos(th)); return V(r * Math.sin(th), 0, -r * Math.cos(th)); }; // perihelion at -z (top of screen)
    const pts = Array.from({ length: 241 }, (_, i) => orbit(i / 240 * Math.PI * 2));
    const ea = await E.earth({ radius: 0.24, hi: false }); const tilt = new THREE.Group(); tilt.rotation.x = -23.44 * deg; tilt.add(ea); scene.add(tilt); // north pole leans toward +x: away from the Sun at perihelion
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); tilt.add(rod);
    const ghost = await E.earth({ radius: 0.24, hi: false }); const tilt2 = new THREE.Group(); tilt2.rotation.x = -23.44 * deg; tilt2.add(ghost); tilt2.position.copy(orbit(Math.PI)); scene.add(tilt2);
    const rod2 = rod.clone(); tilt2.add(rod2);
    const c = cam(40);
    const thAt = (t) => lerp(-1.5, 0, ease((t - tFav) / Math.max(0.5, tStart + 0.8 - tFav)));
    return { scene, camera: c, bloom: [0.6, 0.5, 0.6], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, lerp(19.5, 18.8, k), lerp(10.6, 10.0, k)); c.lookAt(0, 0, lerp(1.25, 1.15, k)); LS.mesh.position.copy(c.position);
        const p = orbit(thAt(t)); tilt.position.copy(p); ea.userData.uni.sunDir.value.copy(p.clone().negate().normalize()); ghost.userData.uni.sunDir.value.copy(tilt2.position.clone().negate().normalize()); ea.rotation.y = lt * 0.5; },
      overlay(ctx, lt, dur, t) {
        ctx.save(); ctx.strokeStyle = 'rgba(120,180,255,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([3, 12]); ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((p, i) => { const q = project(p, c); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke(); ctx.restore();
        const pp = project(orbit(0), c), pa = project(orbit(Math.PI), c), ps = project(V(0, 0, 0), c);
        const aP = ramp(t, tStart + 0.2, tStart + 0.6);
        E.line(ctx, ps, pp, { color: YEL, width: 4, dash: [10, 10], alpha: aP });
        E.line(ctx, ps, pa, { color: 'rgba(255,255,255,0.7)', width: 4, dash: [10, 10], alpha: ramp(t, tDeep, tDeep + 0.4) });
        label(ctx, 'Perihelion · ~Jan 3', pp.x + 55, pp.y, { size: 32, align: 'left', alpha: aP, sub: 'closest: ~91.4 million mi', border: 'rgba(255,216,77,0.8)' });
        label(ctx, 'Aphelion · early July', pa.x + 55, pa.y, { size: 30, align: 'left', alpha: ramp(t, tDeep, tDeep + 0.4), sub: 'farthest: ~94.5 million mi', subColor: '#CFE3FF' });
        tag(ctx, 'Orbit shape exaggerated', 210, 1285, 0.85, { size: 22, bg: 'rgba(0,0,0,0.5)', border: 'rgba(255,255,255,0.35)' });
        bigText(ctx, 'CLOSEST TO THE SUN', E.W / 2, 265, { size: 92, color: YEL, alpha: ramp(t, tClosest - 0.1, tClosest + 0.2), pop: 0.85 + 0.15 * easeOut((t - tClosest) / 0.25), glow: GLOW });
        tag(ctx, '…in the middle of northern winter', E.W / 2, 365, ramp(t, tFunny, tFunny + 0.3), { size: 34, color: '#9FD4FF' });
      } };
  } });

  // I. Ending: back to the tilted Earth
  shots.push({ t0: tNotDist - 0.1, t1: tEnd, build: async () => {
    const S = await tiltEarth({ fov: 34 }); const c = S.c;
    return { scene: S.scene, camera: c, bloom: [0.5, 0.45, 0.7], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); const a = lerp(0.05, -0.12, k); const r = lerp(8.0, 7.2, k); c.position.set(Math.sin(a) * r, lerp(0.5, 0.8, k), Math.cos(a) * r); c.lookAt(0, -0.25, 0); S.LS.mesh.position.copy(c.position); S.ea.rotation.y = 2.0 + lt * 0.08; },
      overlay(ctx, lt, dur, t) {
        const up = project(V(0, 1.45, 0), c), dn = project(V(0, -1.45, 0), c);
        E.line(ctx, dn, up, { color: 'rgba(255,255,255,0.6)', width: 4, dash: [14, 12], alpha: 0.8 });
        const lab = arcAngle(ctx, c, V(0, 1.3, 0), S.npole().multiplyScalar(1.3), 150, YEL, 1);
        tag(ctx, '23.5°', lab.x + 20, lab.y - 30, 1, { size: 36 });
        label(ctx, 'NOT distance', E.W / 2, 1050, { size: 52, color: '#FF8A8A', border: 'rgba(255,138,138,0.7)', alpha: ramp(t, tNotDist + 0.1, tNotDist + 0.35) });
        const aX = ramp(t, tNotDist + 0.5, tNotDist + 0.7); if (aX > 0) { ctx.save(); ctx.globalAlpha = aX; ctx.strokeStyle = '#FF5A5A'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(E.W / 2 - 190, 1050); ctx.lineTo(E.W / 2 - 190 + 380 * aX, 1050); ctx.stroke(); ctx.restore(); }
        bigText(ctx, "IT'S THE TILT", E.W / 2, 1180, { size: 120, color: YEL, alpha: ramp(t, tTiltEnd - 0.05, tTiltEnd + 0.2), pop: 0.85 + 0.15 * easeOut((t - tTiltEnd) / 0.25), glow: GLOW });
      } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: "The shortest day\nisn't the *coldest*", xfade: 0.3 };
}
