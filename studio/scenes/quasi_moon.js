import * as E from '../engine.js';
import { at } from './common.js';
import { lensSky } from './space_kit.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
import { lights, moonBall, dotTex, card, text, arrow } from './dec9b_kit.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'quasi_moon';

// "China just grabbed a piece of Earth's quasi-moon" (Tianwen-2 at Kamo'oalewa, Dec 5 2026).
const W = E.W, H = E.H, GOLD = '#FFD84D';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tag = (ctx, s, x, y, a, opt = {}) => label(ctx, s, x, y, { size: 42, alpha: a, ...opt });
const pop = (t, t0, d = 0.3) => 0.86 + 0.14 * easeOut((t - t0) / d);
const cam = (fov = 38, near = 0.05, far = 50000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
const fadeIn = (t, t0, d = 0.3) => ramp(t, t0, t0 + d);
async function sky(scene, gain = 0.85) { const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = gain; scene.add(L.mesh); return L; }
function credit(ctx, s, a = 1) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.85; ctx.font = '600 24px Inter'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, 40, H - 44); ctx.restore(); }

// ---------- Kamo'oalewa: Blender body + procedural lunar-regolith shading ----------
const ROCK_GLSL = `
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
`;
async function rock({ tint = [0.2, 0.188, 0.172], bumpK = 0.16 } = {}) {
  const g = await E.gltf('assets/quasi_rock.glb');
  g.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material;
    m.vertexColors = false; m.roughness = 0.97; m.metalness = 0; m.color.setRGB(...tint);
    if (/boulder/.test(m.name)) m.color.setRGB(tint[0] * 1.15, tint[1] * 1.12, tint[2] * 1.1);
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec3 vOP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;');
      sh.fragmentShader = ROCK_GLSL + 'varying vec3 vOP;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec3 q = vOP * 0.35; float v = n3(q)*0.5 + n3(q*2.7)*0.3 + n3(q*8.1)*0.2; float dark = smoothstep(0.55, 0.8, n3(vOP*0.12+3.0));
            diffuseColor.rgb *= (0.72 + 0.55*v) * (1.0 - 0.25*dark); diffuseColor.rgb *= vec3(1.0, 0.97, 0.93) + 0.05*vec3(n3(vOP*0.5+9.0)-0.5); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 q1 = vOP * 2.4; float hh = n3(q1)*0.5 + n3(q1*2.3+1.7)*0.28 + n3(q1*6.1+4.1)*0.14 + n3(q1*17.0)*0.08;
            vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh);
            vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2);
            normal = normalize(abs(det) * normal - grad * ${bumpK.toFixed(3)}); }`);
    };
  });
  const p = new THREE.Group(); p.add(g); return p;
}
async function glb(path, { env = true } = {}) {
  const g = await E.gltf(path);
  g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const n = o.material.name || '';
    if (/cell/.test(n)) { o.material.roughness = 0.12; o.material.envMapIntensity = 1.8; }
    if (/silver|alu|chrome|radiator|grid/.test(n)) { o.material.envMapIntensity = 1.2; }
    if (/gold/.test(n)) { o.material.color.setRGB(1.0, 0.72, 0.3); o.material.metalness = 0.85; o.material.roughness = 0.32; o.material.envMapIntensity = 1.6; }
    if (/qp_white/.test(n)) o.material.color.setRGB(0.62, 0.62, 0.6); });
  return g;
}
function sunLight(scene, dir, k = 3.4) {
  const L = new THREE.DirectionalLight(0xfff1de, k); L.position.copy(dir).multiplyScalar(60); L.castShadow = true;
  L.shadow.mapSize.set(2048, 2048); const c = L.shadow.camera; c.left = c.bottom = -30; c.right = c.top = 30; c.near = 1; c.far = 200; L.shadow.bias = -0.0005; L.shadow.normalBias = 0.04;
  scene.add(L); scene.add(L.target); return L;
}
function sunDisc(size, pos) { const g = new THREE.Group(); const a = glowSprite(size, 'rgba(255,255,250,1)', 'rgba(255,220,160,0.55)'); g.add(a); const b = glowSprite(size * 4, 'rgba(255,240,210,0.35)', 'rgba(255,190,120,0.08)'); g.add(b); g.position.copy(pos); return g; }
// soft grey regolith puff (normal blending so it reads as dust, not glow)
function dustPuff(n = 900, seed = 5) {
  const r = E.rng(seed), dirs = [], sp = [], pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, el = 0.15 + r() * 1.2; dirs.push([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]); sp.push(0.6 + r() * 2.6); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: 0x9b9288, map: dotTex(), size: 0.22, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
  const pts = new THREE.Points(geo, m);
  pts.userData.update = (k) => { for (let i = 0; i < n; i++) { const d = sp[i] * Math.pow(Math.max(k, 0), 0.6) * 1.6; pos[i * 3] = dirs[i][0] * d; pos[i * 3 + 1] = dirs[i][1] * d; pos[i * 3 + 2] = dirs[i][2] * d; } geo.attributes.position.needsUpdate = true; m.opacity = k <= 0 ? 0 : 0.85 * (1 - smooth(k)); m.size = 0.18 + 0.25 * k; };
  return pts;
}

export async function config(caps) {
  const A = (p, after) => at(caps, p, after);
  const tName = A("it's called"), t20 = A('about 20'), tBus = A('so roughly'), tOrbit = A("it doesn't actually"), tSun = A('it orbits the sun'),
    tSync = A('so in sync'), tLoop = A('from earth'), tQuasi = A('a quasi-moon'), tDec = A('on december'), tTian = A('tianwen-2'),
    tSpin = A('matched its spin'), tTouch = A('touched down'), tScoop = A('and scooped up'), tThird = A('that makes china'), tThird2 = A('the third country'),
    tJapan = A('after japan'), tUS = A('the united states'), tCrazy = A("but what's crazy"), tLight = A('the light bouncing'),
    tMoonRock = A('like a moon rock'), tSci = A('some scientists'), tImpact = A('an ancient impact'), tSo = A('so the first sample'),
    tPart = A('part of our moon'), tCap = A("so the capsule's"), t2027 = A('end of 2027'), tFollow = A('follow along');
  const tEnd = caps[caps.length - 1].t1 + 0.35;
  const shots = [];
  const sfx = [];
  const box = (t) => sfx.push(+t.toFixed(2));

  // ---------- A. Hook: Earth, the Moon, and a tiny rock tagging along ----------
  shots.push({ t0: 0, t1: tName - 0.1, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.9); const c = cam(34, 0.01, 30000);
    const sun = V(1, 0.25, 0.55).normalize();
    const e = await E.earth({ radius: 1, hi: true }); e.userData.uni.sunDir.value.copy(sun); e.rotation.set(0.35, -2.2, 0.15); scene.add(e);
    const moon = await moonBall(0.27); moon.position.set(-1.0, 1.95, -1.0); scene.add(moon);
    const rk = await rock(); rk.scale.setScalar(0.006); rk.position.set(1.0, 1.65, 0.6); scene.add(rk);
    scene.add(new THREE.AmbientLight(0x202430, 0.5)); const L = new THREE.DirectionalLight(0xfff3e4, 3.2); L.position.copy(sun).multiplyScalar(20); scene.add(L);
    return { scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 1.05,
      update(lt) { const k = ease(lt / 5.4); c.position.set(lerp(0.5, 0.2, k), lerp(-0.4, -0.3, k), lerp(7.2, 6.3, k)); c.lookAt(0.0, 1.75, -1.5); e.rotation.y = -2.2 + lt * 0.03; rk.rotation.set(lt * 0.9, lt * 0.5, 0.2); },
      overlay(ctx, lt, dur, t) {
        const p = project(rk.getWorldPosition(V(0, 0, 0)), c), a = fadeIn(t, 1.0, 0.4) * (1 - ramp(lt, dur - 0.3, dur));
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.shadowColor = GOLD; ctx.shadowBlur = 14;
        const r = 42 + 6 * Math.sin(t * 5); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        tag(ctx, 'a 2nd "moon"?', p.x, p.y + 92, a * fadeIn(t, 1.2), { size: 36, pop: pop(t, 1.2) });
        const pm = project(moon.getWorldPosition(V(0, 0, 0)), c); tag(ctx, 'the Moon', pm.x, pm.y + 80, a * fadeIn(t, 1.6), { size: 30, bg: null, border: null });
        ctx.save(); ctx.globalAlpha = 0.7 * a; ctx.font = '600 24px Inter'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.shadowColor = '#000'; ctx.shadowBlur = 8; ctx.fillText('not to scale', 40, H - 44); ctx.restore();
      } };
  } });
  box(0.05); box(1.2);

  // ---------- B. The rock itself: name + pronunciation, then two school buses for scale ----------
  shots.push({ t0: tName - 0.1, t1: tOrbit - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.8); const c = cam(36, 0.1, 30000);
    const sun = V(-0.85, 0.5, 0.25).normalize(); lights(scene, sun, { key: 0.0, fill: 0.12, rim: 0.9, env: 0.35, envK: 0.55 }); sunLight(scene, sun, 4.4);
    const rk = await rock(); scene.add(rk);
    const bus1 = await glb('assets/quasi_bus.glb'), bus2 = await glb('assets/quasi_bus.glb');
    const buses = new THREE.Group(); bus1.position.set(-5.65 + 1.06, 0, 0); bus2.position.set(5.65 + 1.06, 0, 0); buses.add(bus1, bus2); scene.add(buses);
    const sunG = sunDisc(9, sun.clone().multiplyScalar(900)); scene.add(sunG);
    return { scene, camera: c, bloom: [0.45, 0.5, 0.85], exposure: 1.1,
      update(lt, dur, t) {
        const kb = ease((t - tBus + 0.2) / 1.0);
        rk.rotation.set(0.25, -0.35 + lt * 0.05, 0.12 + lt * 0.03);
        buses.position.set(lerp(-70, 0, kb), -9.0, 0.5); buses.rotation.set(0, 0.0, 0);
        const k = ease(lt / dur); const zoom = lerp(1, 1.22, ease((t - tBus + 0.3) / 1.2));
        c.position.set(lerp(2.5, 1.0, k), lerp(5, 3, k), lerp(52, 56, k) * zoom); c.lookAt(0.4, lerp(-5.5, -8.5, ease((t - tBus + 0.3) / 1.2)), 0);
      },
      overlay(ctx, lt, dur, t) {
        const aT = fadeIn(t, tName + 0.4) * (1 - ramp(t, tBus - 0.35, tBus - 0.05));
        bigText(ctx, 'Kamoʻoalewa', W / 2, 1070, { size: 120, color: GOLD, alpha: aT, pop: pop(t, tName + 0.4), glow: 'rgba(255,200,80,0.5)' });
        tag(ctx, '(kah-MOH-oh-ah-LEH-vah)', W / 2, 1180, aT * fadeIn(t, tName + 0.75), { size: 38, sub: 'sorry if I mispronounced it', pop: pop(t, tName + 0.75) });
        // 20 m dimension line along the rock
        const aD = fadeIn(t, t20 - 0.05) * (1 - ramp(lt, dur - 0.3, dur));
        if (aD > 0.01) {
          const p0 = project(V(-10.2, -5.0, 0.5), c), p1 = project(V(10.2, -5.0, 0.5), c), pr = ease((t - t20) / 0.6);
          ctx.save(); ctx.globalAlpha = aD; ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6;
          const xm = (p0.x + p1.x) / 2, ym = (p0.y + p1.y) / 2; ctx.beginPath(); ctx.moveTo(lerp(xm, p0.x, pr), lerp(ym, p0.y, pr)); ctx.lineTo(lerp(xm, p1.x, pr), lerp(ym, p1.y, pr)); ctx.stroke();
          for (const p of [p0, p1]) { ctx.beginPath(); ctx.moveTo(p.x, p.y - 18); ctx.lineTo(p.x, p.y + 18); ctx.globalAlpha = aD * pr; ctx.stroke(); }
          ctx.restore();
          tag(ctx, '≈ 20 meters long', xm, ym + 62, aD * (1 - ramp(t, tBus - 0.3, tBus)), { size: 40, pop: pop(t, t20) });
        }
        tag(ctx, '2 school buses ≈ 20 m', W / 2, 1150, fadeIn(t, tBus + 0.5) * (1 - ramp(lt, dur - 0.3, dur)), { size: 44, pop: pop(t, tBus + 0.5) });
      } };
  } });
  box(tName + 0.75); box(t20); box(tBus + 0.5);

  // ---------- C. Orbits: both go around the Sun, then Earth's view: the rock loops around us ----------
  shots.push({ t0: tOrbit - 0.1, t1: tDec - 0.1, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.55); const c = cam(40, 0.05, 30000);
    const AU = 10, e = 0.1, inc = 0.12;
    const sunM = new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 32), new THREE.MeshBasicMaterial({ map: await E.tex('tex/sun.jpg'), color: new THREE.Color(1.6, 1.35, 1.0) })); scene.add(sunM);
    scene.add(sunDisc(6, V(0, 0, 0)));
    const earth = await E.earth({ radius: 0.42, hi: false }); scene.add(earth);
    const rkG = new THREE.Group(); const rd = glowSprite(1.1, 'rgba(255,230,190,1)', 'rgba(255,170,90,0.45)'); rkG.add(rd); scene.add(rkG);
    scene.add(new THREE.AmbientLight(0xffffff, 0.2)); const pl = new THREE.PointLight(0xfff1dc, 60, 0, 1.2); scene.add(pl);
    // mean anomaly over time: ~0.55 yr in the inertial view, then faster loops in Earth's frame
    const tSw = tLoop - 0.35;
    const M = (t) => t < tSw ? 0.35 + (t - tOrbit) * 0.62 : 0.35 + (tSw - tOrbit) * 0.62 + (t - tSw) * 1.65;
    const kep = (m) => { let Ea = m; for (let i = 0; i < 6; i++) Ea = m + e * Math.sin(Ea); const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(Ea / 2), Math.sqrt(1 - e) * Math.cos(Ea / 2)); const r = AU * (1 - e * Math.cos(Ea)); return [r, nu]; };
    const earthAt = (m) => V(AU * Math.cos(m), 0, -AU * Math.sin(m));
    const rockAt = (m) => { const [r, nu] = kep(m); return V(r * Math.cos(nu), r * Math.sin(nu) * Math.sin(inc) * 0.0 + Math.sin(m) * AU * inc * 0.5, -r * Math.sin(nu)); };
    const st = { m: 0, f: 0 };
    return { scene, camera: c, bloom: [0.7, 0.5, 0.7], exposure: 1.0,
      update(lt, dur, t) {
        const m = M(t); st.m = m; const pe = earthAt(m), pr = rockAt(m);
        earth.position.copy(pe); earth.userData.uni.sunDir.value.copy(pe.clone().negate().normalize()); earth.rotation.y = t * 1.5;
        rkG.position.copy(pr);
        const f = ease((t - tSw) / 1.4); st.f = f;
        // inertial: high oblique view of the whole orbit; Earth frame: camera rides with Earth, looking down at it
        const camA = V(0, 18, 9.5), lookA = V(0, 0, -4.2);
        const along = V(-Math.sin(m), 0, -Math.cos(m));
        const camB = pe.clone().add(V(0, 8.6, 0)).addScaledVector(along, -1.4), lookB = pe.clone().addScaledVector(along, 0.15);
        c.position.lerpVectors(camA, camB, f); const lk = lookA.clone().lerp(lookB, f);
        c.up.copy(V(0, 1, 0).lerp(along, f).normalize());
        rd.scale.setScalar(lerp(1.1, 0.45, f));
        c.lookAt(lk);
      },
      overlay(ctx, lt, dur, t) {
        const f = st.f, m = st.m;
        const pathE = [], pathR = [], N = 160;
        for (let i = 0; i <= N; i++) { const mm = i / N * Math.PI * 2; pathE.push(project(earthAt(mm), c)); pathR.push(project(rockAt(mm), c)); }
        const stroke = (pts, col, w, a, dash) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.shadowColor = col; ctx.shadowBlur = 10; if (dash) ctx.setLineDash(dash); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); ctx.restore(); };
        const aI = fadeIn(t, tOrbit + 0.1, 0.5) * (1 - f);
        stroke(pathE, 'rgba(110,180,255,0.9)', 4, aI);
        stroke(pathR, 'rgba(255,190,100,0.9)', 4, aI * fadeIn(t, tSun), [14, 10]);
        const pe = project(earth.position, c), pr = project(rkG.position, c);
        tag(ctx, 'Earth', pe.x, pe.y + 70, aI, { size: 32 });
        tag(ctx, 'Kamoʻoalewa', pr.x, pr.y - 64, aI * fadeIn(t, tOrbit + 0.4), { size: 32, color: GOLD });
        tag(ctx, 'both orbit the Sun', W / 2, 1120, fadeIn(t, tSun) * (1 - ramp(t, tLoop - 0.6, tLoop - 0.3)), { size: 44, pop: pop(t, tSun) });
        // Earth frame: the rock's path relative to Earth (retrograde loop) as a growing trail
        const aL = fadeIn(t, tLoop - 0.1, 0.5);
        if (aL > 0.01) {
          const trail = []; const m0 = Math.max(M(tLoop - 0.35), m - Math.PI * 2.2);
          for (let mm = m0; mm <= m; mm += 0.03) { const rel = rockAt(mm).sub(earthAt(mm)).applyAxisAngle(V(0, 1, 0), -(mm - m)); trail.push(project(earth.position.clone().add(rel), c)); }
          stroke(trail, 'rgba(255,200,110,0.95)', 5, aL);
          tag(ctx, 'seen from Earth', W / 2, 1590, aL * (1 - ramp(t, tQuasi - 0.3, tQuasi)), { size: 44, pop: pop(t, tLoop) });
          label(ctx, 'QUASI-MOON', W / 2, 1580, { size: 60, color: GOLD, alpha: fadeIn(t, tQuasi), pop: pop(t, tQuasi), border: 'rgba(255,216,77,0.7)' });
        }
        ctx.save(); ctx.globalAlpha = 0.65 * fadeIn(t, tOrbit); ctx.font = '600 24px Inter'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.shadowColor = '#000'; ctx.shadowBlur = 8; ctx.fillText('not to scale', 40, H - 44); ctx.restore();
      } };
  } });
  box(tSun); box(tLoop); box(tQuasi);

  // ---------- D. Tianwen-2 matches the spin and touches down ----------
  shots.push({ t0: tDec - 0.1, t1: tThird - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.75); const c = cam(40, 0.05, 30000);
    const sun = V(0.55, 0.78, 0.3).normalize(); lights(scene, sun, { key: 0.0, fill: 0.15, rim: 0.5, env: 0.6, envK: 0.8 }); const SL = sunLight(scene, sun, 3.2);
    const fillL = new THREE.DirectionalLight(0x9db4ff, 0.55); fillL.position.set(-40, 10, -30); scene.add(fillL);
    const spin = new THREE.Group(); scene.add(spin); const rk = await rock(); rk.rotation.set(Math.PI / 2, 0, 0); spin.add(rk);
    // contact site: top of the rock, find surface height by raycast
    const rc = new THREE.Raycaster(V(0.7, 40, 0.3), V(0, -1, 0)); rk.updateMatrixWorld(true); const hit = rc.intersectObject(rk, true)[0]; const site = hit ? hit.point.clone() : V(1.5, 5, 0.5);
    const probe = await glb('assets/quasi_probe.glb'); probe.rotation.set(0, 0, 0); const pG = new THREE.Group(); pG.add(probe); scene.add(pG);
    // brush head sits ~3.5 m below the probe centre (arm), so park centre above the site
    const armDrop = 4.6;
    const puff = dustPuff(1100, 7); scene.add(puff);
    const W0 = 0.33, spinA = (t) => (t - tDec) * W0;      // the rock turns the whole shot
    const tgt = site.clone().add(V(0, 6.5, 0));
    return { scene, camera: c, bloom: [0.35, 0.4, 0.97], exposure: 1.0,
      update(lt, dur, t) {
        const a = spinA(t); spin.rotation.y = a;
        // probe: holds position, then matches the surface motion (keeps its attitude) and descends
        const sync = ease((t - tSpin + 0.4) / 1.2);
        const siteW = site.clone().applyAxisAngle(V(0, 1, 0), a);
        const site0 = site.clone().applyAxisAngle(V(0, 1, 0), spinA(tSpin - 0.4));
        const base = site0.clone().lerp(siteW, sync);
        const desc = ease((t - tTouch + 1.1) / 1.1) * (1 - ease((t - tScoop - 0.3) / 1.4));
        const h = lerp(9, 6, sync) * (1 - desc);
        pG.position.copy(base).add(V(0, armDrop + h, 0)); pG.rotation.y = -0.25;
        puff.position.copy(siteW); puff.userData.update((t - tTouch) / 2.4);
        const k = ease(lt / dur), D = lerp(34, 25, k), el = 30 * Math.PI / 180, az = 0.32;
        c.position.copy(tgt).add(V(Math.cos(el) * Math.cos(az) * D, Math.sin(el) * D, Math.cos(el) * Math.sin(az) * D));
        c.lookAt(tgt.clone().add(V(0, lerp(1.5, 0.5, k), 0)));
        SL.target.position.copy(siteW); SL.position.copy(siteW.clone().add(sun.clone().multiplyScalar(60)));
      },
      overlay(ctx, lt, dur, t) {
        const a = 1 - ramp(lt, dur - 0.25, dur);
        tag(ctx, 'Dec 5, 2026', W / 2, 330, a * fadeIn(t, tDec + 0.15), { size: 48, pop: pop(t, tDec + 0.15) });
        const pp = project(pG.position, c);
        tag(ctx, 'Tianwen-2', Math.min(pp.x + 250, W - 180), pp.y + 40, a * fadeIn(t, tTian) * (1 - ramp(t, tSpin + 0.8, tSpin + 1.1)), { size: 40, color: GOLD, pop: pop(t, tTian) });
        tag(ctx, 'matching the spin', W / 2, 470, a * fadeIn(t, tSpin) * (1 - ramp(t, tTouch - 0.3, tTouch)), { size: 42, pop: pop(t, tSpin) });
        tag(ctx, 'touch-and-go', W / 2, 470, a * fadeIn(t, tTouch), { size: 46, color: GOLD, pop: pop(t, tTouch) });
      } };
  } });
  box(tDec + 0.15); box(tTian); box(tSpin); box(tTouch);

  // ---------- E. The third country ever: probe pulls away; Earth far off ----------
  shots.push({ t0: tThird - 0.1, t1: tCrazy - 0.1, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.8); const c = cam(36, 0.05, 50000);
    const sun = V(0.55, 0.78, 0.3).normalize(); lights(scene, sun, { key: 0.0, fill: 0.15, rim: 0.4, env: 0.6, envK: 0.8 }); sunLight(scene, sun, 3.2); const fillL = new THREE.DirectionalLight(0x9db4ff, 0.55); fillL.position.set(-40, 10, -30); scene.add(fillL);
    const rk = await rock(); rk.position.set(-4, -16, -3); rk.rotation.set(0.4, 0.3, 0.2); scene.add(rk);
    const probe = await glb('assets/quasi_probe.glb'); probe.rotation.set(0.0, -0.25, 0.08); scene.add(probe);
    const earth = await E.earth({ radius: 60, hi: true }); earth.position.set(-260, 340, -2600); earth.userData.uni.sunDir.value.copy(sun); scene.add(earth);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.85], exposure: 1.08,
      update(lt, dur, t) { const k = ease(lt / dur); probe.position.set(0, lerp(0, 3, k), 0); rk.rotation.y = 0.3 + lt * 0.05;
        const D = lerp(36, 31, k); c.position.set(Math.cos(0.52) * Math.cos(0.3) * D, probe.position.y + Math.sin(0.52) * D, Math.cos(0.52) * Math.sin(0.3) * D); c.lookAt(0, probe.position.y + 3.6, 0); },
      overlay(ctx, lt, dur, t) {
        const a = 1 - ramp(lt, dur - 0.25, dur);
        const row = (s, sub, y, t0, col = '#fff') => tag(ctx, s, W / 2, y, a * fadeIn(t, t0), { size: 42, sub, color: col, pop: pop(t, t0) });
        row('1 · Japan', 'Hayabusa (2010) · Hayabusa2 (2020)', 440, tJapan);
        row('2 · United States', 'OSIRIS-REx (2023)', 610, tUS);
        row('3 · China', 'Tianwen-2 (2026)', 780, tThird2, GOLD);
        tag(ctx, 'asteroid samples', W / 2, 300, a * fadeIn(t, tThird + 0.2), { size: 36, bg: null, border: null });
      } };
  } });
  box(tThird2); box(tJapan); box(tUS);

  // ---------- F. Not a normal asteroid: the reflected-light fingerprint matches Moon rock ----------
  shots.push({ t0: tCrazy - 0.1, t1: tSci - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.7); const c = cam(34, 0.1, 30000);
    const sun = V(-0.95, 0.15, 0.3).normalize(); lights(scene, sun, { key: 0.0, fill: 0.12, rim: 0.6, env: 0.3, envK: 0.5 }); sunLight(scene, sun, 4.2);
    const rk = await rock({ bumpK: 0.11 }); scene.add(rk); scene.add(sunDisc(10, sun.clone().multiplyScalar(900)));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.85], exposure: 1.1,
      update(lt, dur) { rk.rotation.set(0.5, 0.9 + lt * 0.12, -0.25); const k = ease(lt / dur); c.position.set(lerp(-6, -2, k), lerp(9, 6, k), lerp(34, 27, k)); c.lookAt(0, lerp(-3, -6, k), 0); },
      overlay(ctx, lt, dur, t) {
        const a = 1 - ramp(lt, dur - 0.25, dur);
        tag(ctx, 'not a normal asteroid?', W / 2, 330, a * fadeIn(t, tCrazy + 0.4) * (1 - ramp(t, tLight - 0.3, tLight)), { size: 46, pop: pop(t, tCrazy + 0.4) });
        // spectrum card
        const aC = a * fadeIn(t, tLight - 0.05, 0.35); if (aC <= 0.01) return;
        const x0 = 90, y0 = 360, w = 900, h = 560; ctx.save(); ctx.globalAlpha = aC; ctx.translate(W / 2, y0 + h / 2); const s = pop(t, tLight - 0.05); ctx.scale(s, s); ctx.translate(-W / 2, -(y0 + h / 2));
        card(ctx, x0, y0, w, h, 1);
        text(ctx, 'Reflected sunlight', W / 2, y0 + 50, { size: 38 });
        const gx = x0 + 90, gy = y0 + 110, gw = w - 150, gh = h - 200;
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();
        text(ctx, 'visible  →  infrared', gx + gw / 2, gy + gh + 40, { size: 28, weight: 700, color: 'rgba(230,235,255,0.9)' });
        ctx.save(); ctx.translate(gx - 34, gy + gh / 2); ctx.rotate(-Math.PI / 2); text(ctx, 'brightness', 0, 0, { size: 28, weight: 700, color: 'rgba(230,235,255,0.9)' }); ctx.restore();
        const curve = (f, col, wd, dash, pr) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.shadowColor = col; ctx.shadowBlur = 10; if (dash) ctx.setLineDash(dash); ctx.beginPath(); const n = 80; for (let i = 0; i <= n * pr; i++) { const u = i / n; const x = gx + 10 + u * (gw - 20), y = gy + gh - f(u) * gh; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); };
        const dip = (u) => 0.08 * Math.exp(-Math.pow((u - 0.45) / 0.1, 2));
        const pr1 = ease((t - tLight) / 0.9), pr2 = ease((t - tLight - 0.5) / 0.9), pr3 = ease((t - tMoonRock + 0.2) / 0.8);
        curve((u) => 0.3 + 0.28 * u - dip(u), 'rgba(140,175,255,0.95)', 5, null, pr1);                                // typical stony asteroid
        curve((u) => 0.12 + 0.72 * Math.pow(u, 1.15) - dip(u) * 0.9, '#FFD84D', 7, null, pr2);                     // Kamo'oalewa: very red slope
        curve((u) => 0.13 + 0.7 * Math.pow(u, 1.18) - dip(u) * 0.8 + 0.012 * Math.sin(u * 20), '#ffffff', 4, [14, 10], pr3); // lunar sample
        const leg = (s, col, y, aa) => { ctx.save(); ctx.globalAlpha = aC * aa; ctx.fillStyle = col; ctx.fillRect(gx + 30, y - 4, 40, 8); ctx.restore(); text(ctx, s, gx + 84, y, { size: 28, weight: 700, align: 'left', a: aa }); };
        leg('typical asteroid', 'rgba(140,175,255,1)', gy + 30, pr1); leg('Kamoʻoalewa', GOLD, gy + 72, pr2); leg('Moon rock (Apollo 14 sample)', '#fff', gy + 114, pr3);
        ctx.restore();
        tag(ctx, 'looks like Moon rock', W / 2, 1110, a * fadeIn(t, tMoonRock), { size: 48, color: GOLD, pop: pop(t, tMoonRock), border: 'rgba(255,216,77,0.7)' });
      } };
  } });
  box(tCrazy + 0.4); box(tLight - 0.05); box(tMoonRock);

  // ---------- G. An ancient impact on the Moon flings debris into space ----------
  shots.push({ t0: tSci - 0.1, t1: tSo - 0.1, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.75); const c = cam(36, 0.05, 30000);
    const sun = V(0.85, 0.2, 0.5).normalize();
    const moon = await moonBall(10); moon.rotation.y = -1.9; scene.add(moon);
    scene.add(new THREE.AmbientLight(0x30323a, 0.25)); const L = new THREE.DirectionalLight(0xfff3e4, 3.4); L.position.copy(sun).multiplyScalar(60); scene.add(L);
    const site = V(0.62, 0.74, 0.26).normalize().multiplyScalar(10.02);
    const flash = glowSprite(1, 'rgba(255,250,235,1)', 'rgba(255,190,120,0.6)'); flash.position.copy(site); scene.add(flash);
    // ejecta: a cone of debris thrown up from the site (fine dust + bigger chunks)
    const n = 1400, r = E.rng(11), dirs = [], sp = [], pos = new Float32Array(n * 3); const nrm = site.clone().normalize();
    const tA = new THREE.Vector3().crossVectors(nrm, V(0, 1, 0)).normalize(), tB = new THREE.Vector3().crossVectors(nrm, tA);
    for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, op = 0.25 + r() * 0.55; const d = nrm.clone().multiplyScalar(Math.cos(op)).add(tA.clone().multiplyScalar(Math.sin(op) * Math.cos(a))).add(tB.clone().multiplyScalar(Math.sin(op) * Math.sin(a))); dirs.push(d); sp.push(2 + r() * 9); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: 0xd9cbb6, map: dotTex(), size: 0.38, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }); const ej = new THREE.Points(geo, pm); scene.add(ej);
    const chunk = await rock(); chunk.scale.setScalar(0.035); scene.add(chunk);
    const tHit = tSci + 0.3;
    return { scene, camera: c, bloom: [0.8, 0.5, 0.6], exposure: 1.05,
      update(lt, dur, t) {
        const k = (t - tHit);
        flash.scale.setScalar(k < 0 ? 0.001 : 9 * Math.exp(-k * 1.2) * (1 + k * 2)); flash.material.opacity = k < 0 ? 0 : Math.exp(-k * 0.8);
        for (let i = 0; i < n; i++) { const d = k < 0 ? 0 : sp[i] * Math.pow(k, 0.85); const p = site.clone().addScaledVector(dirs[i], d); pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; }
        geo.attributes.position.needsUpdate = true; pm.opacity = k < 0 ? 0 : 1.0 * (1 - 0.5 * smooth(k / 4));
        chunk.position.copy(site.clone().addScaledVector(nrm, k < 0 ? -1 : 1.5 + k * 4.5)); chunk.rotation.set(k * 2, k * 1.4, 0);
        const kk = ease(lt / dur); c.position.set(lerp(-2, 0, kk), lerp(1, 3, kk), lerp(36, 32, kk)); c.lookAt(lerp(3.5, 5, kk), lerp(6, 9, kk), 0);
      },
      overlay(ctx, lt, dur, t) { const a = 1 - ramp(lt, dur - 0.25, dur);
        tag(ctx, 'blasted off our Moon?', W / 2, 1120, a * fadeIn(t, tImpact - 0.2), { size: 46, pop: pop(t, tImpact - 0.2) });
        tag(ctx, 'one leading idea', W / 2, 330, a * fadeIn(t, tSci + 0.2), { size: 36, bg: null, border: null }); } };
  } });
  box(tImpact - 0.2);

  // ---------- H. The sample might really be a piece of the Moon ----------
  shots.push({ t0: tSo - 0.1, t1: tCap - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.8); const c = cam(36, 0.05, 30000);
    const sun = V(0.55, 0.78, 0.3).normalize(); lights(scene, sun, { key: 0.0, fill: 0.15, rim: 0.5, env: 0.6, envK: 0.8 }); sunLight(scene, sun, 3.2);
    const probe = await glb('assets/quasi_probe.glb'); probe.rotation.set(0, -0.25, 0); scene.add(probe); const fillL = new THREE.DirectionalLight(0x9db4ff, 0.55); fillL.position.set(-40, 10, -30); scene.add(fillL);
    const moon = await moonBall(70); const CP = V(17.5, 9.5, 6.5); moon.position.copy(CP.clone().add(V(-0.84, -0.2, -0.31).normalize().multiplyScalar(320))); moon.rotation.y = -1.6; scene.add(moon);
    const L = new THREE.DirectionalLight(0xfff3e4, 0.0); scene.add(L);
    probe.updateMatrixWorld(true); const hW = probe.localToWorld(V(-0.7, -4.5, 0));
    const gr = new THREE.Group(); const rr = E.rng(3); const gm = new THREE.MeshStandardMaterial({ color: 0x4d4741, roughness: 0.95 });
    for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.015 + rr() * 0.04, 1), gm); m.position.set((rr() - 0.5) * 0.5, -rr() * 0.1, (rr() - 0.5) * 0.5); m.scale.set(1, 0.6 + rr() * 0.6, 0.8 + rr() * 0.4); gr.add(m); }
    gr.position.copy(hW); scene.add(gr);
    const g1 = glowSprite(2.6, 'rgba(255,240,200,0.9)', 'rgba(255,200,120,0.25)'); g1.position.copy(hW); scene.add(g1);
    return { scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 1.08,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.copy(CP).multiplyScalar(lerp(1.08, 0.95, k)); c.lookAt(0, lerp(0.6, 0.2, k), 0);
        g1.material.opacity = fadeIn(t, tPart - 0.3) * (0.85 + 0.15 * Math.sin(t * 4)); },
      overlay(ctx, lt, dur, t) { const a = 1 - ramp(lt, dur - 0.25, dur);
        const ph = project(hW, c), pm = project(moon.position, c);
        if (t > tPart - 0.5) { const pr = ease((t - tPart + 0.5) / 0.8); ctx.save(); ctx.globalAlpha = a * fadeIn(t, tPart - 0.5); ctx.setLineDash([16, 12]); ctx.lineDashOffset = -t * 40; ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.shadowColor = GOLD; ctx.shadowBlur = 10;
          const cx = (pm.x + ph.x) / 2 + 220, cy = (pm.y + ph.y) / 2; ctx.beginPath(); const n = 40; for (let i = 0; i <= n * pr; i++) { const u = i / n; const x = (1 - u) * (1 - u) * pm.x + 2 * u * (1 - u) * cx + u * u * ph.x, y = (1 - u) * (1 - u) * (pm.y + 140) + 2 * u * (1 - u) * cy + u * u * (ph.y - 40); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); }
        tag(ctx, 'the sample', ph.x, ph.y + 90, a * fadeIn(t, tSo + 0.6) * (1 - ramp(t, tPart - 0.5, tPart - 0.2)), { size: 36 });
        tag(ctx, 'a piece of our Moon?', W / 2, 1580, a * fadeIn(t, tPart), { size: 50, color: GOLD, pop: pop(t, tPart), border: 'rgba(255,216,77,0.7)' }); } };
  } });
  box(tSo + 0.6); box(tPart);

  // ---------- I. The capsule comes home: re-entry over Earth (chase camera) ----------
  shots.push({ t0: tCap - 0.1, t1: tEnd, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.7); const c = cam(38, 0.05, 30000);
    const sun = V(0.5, -0.12, -0.86).normalize();
    const earth = await E.earth({ radius: 400, hi: true }); earth.position.set(0, -412, -40); earth.userData.uni.sunDir.value.copy(sun); earth.rotation.set(0.3, 2.6, 0.1); scene.add(earth);
    lights(scene, sun, { key: 0.0, fill: 0.3, rim: 1.0, env: 0.6, envK: 1.0 }); const SL = new THREE.DirectionalLight(0xfff1de, 3.0); SL.position.copy(sun).multiplyScalar(50); scene.add(SL);
    const cap = await glb('assets/quasi_capsule.glb'); const cg = new THREE.Group(); cg.add(cap); scene.add(cg);
    const vel = V(1.0, -0.55, -0.35).normalize();
    cg.quaternion.setFromUnitVectors(V(0, -1, 0), vel);
    const hot = glowSprite(1.8, 'rgba(255,245,220,1)', 'rgba(255,130,50,0.55)'); hot.position.set(0, -0.35, 0); cg.add(hot);
    const wakeM = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, tt: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float k, tt; varying vec2 vU; void main(){ float l = vU.y; float a = pow(1.0-l, 2.0) * (0.75 + 0.25*sin(vU.x*40.0 + tt*30.0 + l*20.0)); vec3 c = mix(vec3(1.0,0.38,0.1), vec3(1.0,0.92,0.75), pow(1.0-l, 6.0)); gl_FragColor = vec4(c*a*k, a*k); }' });
    const wake = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.95, 9, 32, 1, true), wakeM); wake.position.set(0, 4.3, 0); cg.add(wake);
    return { scene, camera: c, bloom: [0.6, 0.5, 0.7], exposure: 1.0,
      update(lt, dur, t) { const k = lt / dur; const p = V(-6, 22, 0).addScaledVector(vel, k * 26); cg.position.copy(p); cap.rotation.y = t * 0.6;
        wakeM.uniforms.k.value = 0.55 + 0.45 * fadeIn(t, tCap + 0.4, 1.0); wakeM.uniforms.tt.value = t;
        hot.material.opacity = 0.85 + 0.15 * Math.sin(t * 23);
        c.position.copy(p.clone().add(V(-6.5, 3.0, 19))); c.lookAt(p.clone().add(V(0.6, -1.8, 0))); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'back on Earth by end of 2027', W / 2, 1120, fadeIn(t, t2027) * (1 - ramp(t, tFollow + 1.6, tFollow + 1.9)), { size: 44, pop: pop(t, t2027) }); } };
  } });
  box(t2027);

  window.__sfx = sfx;
  return { duration: tEnd, shots, captions: caps, hook: 'Earth has a *second moon*\n(kind of)', xfade: 0.3 };
}
