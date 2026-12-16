import * as E from '../engine.js';
import { lensSky } from './space_kit.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
import { model, moonBall, moonSurface } from './dec9b_kit.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'hubble_flags';

// "Why Hubble can't see the flags on the Moon" (Dec 16, 2026). Blender: hst.glb, lro.glb, apollo_flag.glb; NASA LM model;
// real photos: Hubble eXtreme Deep Field, Apollo 16 / Apollo 11 surface photos, LRO landing-site images.
const W = E.W, H = E.H, GOLD = '#FFD84D';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tag = (ctx, s, x, y, a, opt = {}) => label(ctx, s, x, y, { size: 42, alpha: a, ...opt });
const pop = (t, t0, d = 0.3) => 0.86 + 0.14 * easeOut((t - t0) / d);
const cam = (fov = 38, near = 0.05, far = 60000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
const fadeIn = (t, t0, d = 0.3) => ramp(t, t0, t0 + d);
function note(ctx, s, a = 1) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.8; ctx.font = '600 24px Inter'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, 40, H - 44); ctx.restore(); }
function credit(ctx, s, a = 1) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.85; ctx.font = '600 22px Inter'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, W - 30, H - 44); ctx.restore(); }
async function sky(scene, gain = 0.85) { const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = gain; scene.add(L.mesh); return L; }
function cover(ctx, im, k, { z0 = 1.0, z1 = 1.15, fx = 0.5, fy = 0.5, x0 = 0.5, y0 = 0.5 } = {}) {
  const z = lerp(z0, z1, k); const s = Math.max(W / im.width, H / im.height) * z; const dw = im.width * s, dh = im.height * s;
  const cx = lerp(x0, fx, k), cy = lerp(y0, fy, k); let x = W / 2 - cx * dw, y = H / 2 - cy * dh; x = clamp(x, W - dw, 0); y = clamp(y, H - dh, 0); ctx.drawImage(im, x, y, dw, dh);
}
const blank = () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); return { scene, camera: cam() }; };

async function glb(path) { const g = await E.gltf(path); g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const n = o.material.name || '';
  if (/foil|silver|alu|gold/.test(n)) o.material.envMapIntensity = 1.6; if (/cell/.test(n)) { o.material.envMapIntensity = 2.0; o.material.roughness = 0.12; } }); return g; }
// US flag texture (drawn), mapped onto the Blender cloth
let FLAG = null;
function flagTex() {
  if (FLAG) return FLAG; const c = document.createElement('canvas'); c.width = 1140; c.height = 600; const x = c.getContext('2d');
  for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? '#f4f1ea' : '#b22234'; x.fillRect(0, i * 600 / 13, 1140, 600 / 13 + 1); }
  x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, 456, 600 * 7 / 13); x.fillStyle = '#f4f1ea';
  for (let r = 0; r < 9; r++) for (let k = 0; k < (r % 2 ? 5 : 6); k++) { const cx = 38 + k * 76 + (r % 2 ? 38 : 0), cy = 32 + r * 32; x.beginPath(); for (let p = 0; p < 10; p++) { const a = -Math.PI / 2 + p * Math.PI / 5, rr = p % 2 ? 5.5 : 13; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); }
  FLAG = new THREE.CanvasTexture(c); FLAG.flipY = false; FLAG.colorSpace = THREE.SRGBColorSpace; FLAG.anisotropy = 8; return FLAG;
}
async function apolloFlag() { const g = await E.gltf('assets/apollo_flag.glb'); g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
  if (/cloth/.test(o.name) || /flag_cloth/.test(o.material.name)) { o.material = new THREE.MeshStandardMaterial({ map: flagTex(), roughness: 0.85, side: THREE.DoubleSide }); } });
  return g; }   // Blender Z-up -> glTF Y-up: pole stands on +Y, cloth along +X

export async function config(caps) {
  const A = (() => { const ws = []; for (const c of caps) for (const w of c.words) ws.push({ w: w.w.toLowerCase().replace(/[’]/g, "'").replace(/[.,?!]/g, ''), t: w.t });
    return (p, after = -1) => { const q = p.toLowerCase().replace(/[.,?!]/g, '').split(/\s+/); for (let i = 0; i < ws.length; i++) { if (ws[i].t < after) continue; let ok = true; for (let j = 0; j < q.length; j++) if (!ws[i + j] || ws[i + j].w !== q[j]) { ok = false; break; } if (ok) return ws[i].t; } throw new Error('phrase not found: ' + p); }; })();
  const tBill = A('billions of'), tBut = A("but it can't"), tFlags = A('the flags that'), tEmb = A('embarrassing'), tEasy = A("you'd think"), tDoor = A("it's right next"), t240 = A('240000'),
    tHere = A('but here is'), tFar = A('seeing far'), tSmall = A('as seeing small'), tAt = A("at the moon's"), t90 = A('90 meters'), tField = A('roughly a football'), tBlur = A('and anything smaller'), tPix = A('a single pixel'),
    tFlag = A('an apollo flag'), tFeet = A('a few feet'), tLander = A('a whole lunar'), t4 = A('about 4 meters'), tToo = A('it is way'),
    tHow = A('so how in the'), tSource = A('source'), tBro = A('just trust me'), tBroW = A('bro', 41), tKid = A('no', 42), tCam = A('we sent a'), tLRO = A("nasa's"), t50 = A('low as 50'),
    tPhoto = A("and it's photographed"), tLanders = A('the landers'), tFoot = A('footprint'), tCool = A('and you know'), t12 = A('at apollo 12'), tShadow = A('still casting'), tStand = A('still standing'),
    tOnly = A('the only one'), tA11 = A('isn\'t is apollo'), tBuzz = A('buzz aldrin'), tBlast = A('blast'), tKnock = A('knock it over');
  const tEnd = caps[caps.length - 1].t1 + 0.5;
  const shots = []; const sfx = []; const box = (t) => sfx.push(+t.toFixed(2));
  const XDF = await E.img('tex/real/hubble_xdf.jpg'), A16 = await E.img('tex/real/apollo16_flag.jpg');

  // shared: Hubble in orbit over Earth
  async function hubbleOrbit({ moon = false } = {}) {
    const scene = new THREE.Scene(); await sky(scene, 0.8); const sunDir = V(0.7, 0.35, 0.6).normalize();
    const e = await E.earth({ radius: 400, hi: true }); e.position.set(0, -418, 0); e.userData.uni.sunDir.value.copy(sunDir); e.rotation.set(0.2, 1.7, 0.4); scene.add(e);
    const hst = await glb('assets/hst.glb'); scene.add(hst);
    scene.environment = spaceEnv(sunDir, { fill: 0.4, renderer: E.renderer }); scene.environmentIntensity = 1.0;
    const L = new THREE.DirectionalLight(0xfff3e4, 3.6); L.position.copy(sunDir).multiplyScalar(60); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 200 }); L.shadow.bias = -0.0005; scene.add(L);
    scene.add(new THREE.HemisphereLight(0x8090b0, 0x203050, 0.25)); const es = new THREE.DirectionalLight(0x6f90c8, 0.7); es.position.set(0, -50, 0); scene.add(es);
    let mo = null; if (moon) { mo = await moonBall(26); mo.position.set(-60, 40, -330); scene.add(mo); }
    return { scene, hst, e, mo, L };
  }

  // ---------- A. Hook: Hubble in orbit ----------
  shots.push({ t0: 0, t1: tBill - 0.1, build: async () => {
    const o = await hubbleOrbit(); const c = cam(38, 0.1, 5000);
    return { scene: o.scene, camera: c, bloom: [0.45, 0.45, 0.85], exposure: 1.0,
      update(lt) { const a = 0.9 + lt * 0.12; c.position.set(Math.sin(a) * 26, 4 + lt * 0.4, Math.cos(a) * 26); c.lookAt(0, 3.2, 0); o.hst.rotation.set(0.15, 0.5, 0.05); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Hubble Space Telescope', W / 2, 1120, fadeIn(t, 0.4), { size: 40 }); note(ctx, 'Illustration', 0.9); } };
  } });
  box(0.05);
  // ---------- A2. billions of light-years: the eXtreme Deep Field (real) ----------
  shots.push({ t0: tBill - 0.1, t1: tBut - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0.1, 1],
    overlay(ctx, lt, dur, t) { cover(ctx, XDF, ease(lt / dur), { z0: 1.0, z1: 1.25 }); tag(ctx, 'real Hubble image', W / 2, 1120, fadeIn(t, tBill + 0.2), { size: 34 }); credit(ctx, 'Image: NASA/ESA, Hubble eXtreme Deep Field'); } }) });
  // ---------- A3. ...but not the flags on the Moon: Hubble pointed at the Moon ----------
  shots.push({ t0: tBut - 0.1, t1: tEasy - 0.1, cut: true, build: async () => {
    const o = await hubbleOrbit({ moon: true }); const c = cam(34, 0.1, 5000);
    o.hst.lookAt(o.mo.position);
    return { scene: o.scene, camera: c, bloom: [0.45, 0.45, 0.85], exposure: 1.0,
      update(lt) { const k = ease(lt / 6); const ax = o.mo.position.clone().normalize(); const right = V(0, 1, 0).cross(ax).normalize();
        c.position.copy(ax).multiplyScalar(lerp(-44, -36, k)).addScaledVector(right, lerp(7, 5, k)).add(V(0, lerp(-6, -4, k), 0)); c.lookAt(o.mo.position.clone().multiplyScalar(0.16)); },
      overlay(ctx, lt, dur, t) { const pm = project(o.mo.position, c); tag(ctx, 'the flags?', pm.x, pm.y + 160, fadeIn(t, tFlags + 0.3), { size: 44, color: GOLD, pop: pop(t, tFlags + 0.3), border: 'rgba(255,216,77,0.7)' });
        bigText(ctx, '✗', pm.x, pm.y, { size: 260, color: '#ff6b5a', alpha: fadeIn(t, tEmb - 0.3) * 0.95, pop: pop(t, tEmb - 0.3) }); note(ctx, 'Illustration · Moon not to scale', 0.9); } };
  } });
  box(tFlags + 0.3); box(tEmb - 0.3);

  // ---------- B. The Moon is right next door: Earth–Moon with 240,000 miles ----------
  shots.push({ t0: tEasy - 0.1, t1: tHere - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.7); const sunDir = V(0.8, 0.2, 0.55).normalize();
    const e = await E.earth({ radius: 1, hi: true }); e.userData.uni.sunDir.value.copy(sunDir); e.position.set(0, -6, 0); scene.add(e);
    const mo = await moonBall(0.273); mo.position.set(0, 6, 0); scene.add(mo); scene.add(new THREE.AmbientLight(0x1a2234, 0.3));
    const L = new THREE.DirectionalLight(0xfff3e4, 3.2); L.position.copy(sunDir).multiplyScalar(30); scene.add(L);
    const c = cam(34, 0.05, 5000);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.85], exposure: 1.05,
      update(lt) { const k = ease(lt / 6); c.position.set(lerp(3, 1.5, k), 0, lerp(24, 22, k)); c.lookAt(0, 0, 0); e.rotation.y = lt * 0.05; },
      overlay(ctx, lt, dur, t) { const pe = project(e.position, c), pm = project(mo.position, c); const pr = ease((t - tDoor) / 1.0);
        E.line(ctx, { x: pe.x + 40, y: pe.y - 70 }, { x: pm.x + 40, y: pm.y + 30 }, { color: GOLD, width: 5, dash: [16, 12], prog: pr, alpha: fadeIn(t, tDoor) });
        tag(ctx, 'Earth', pe.x, pe.y + 140, 1, { size: 36 }); tag(ctx, 'the Moon', pm.x, pm.y - 90, 1, { size: 36 });
        bigText(ctx, '240,000 miles', W / 2 + 120, H / 2 - 40, { size: 96, color: GOLD, alpha: fadeIn(t, t240 - 0.4), pop: pop(t, t240 - 0.4), glow: 'rgba(255,200,80,0.45)' });
        tag(ctx, 'next door, in space terms', W / 2 + 120, H / 2 + 50, fadeIn(t, t240 + 0.4), { size: 34 }); note(ctx, 'Illustration · sizes and distance to scale', 0.9); } };
  } });
  box(t240 - 0.4);

  // ---------- C. Seeing far ≠ seeing small: overhead of a landing site, one Hubble pixel = 90 m ----------
  shots.push({ t0: tHere - 0.1, t1: tFlag - 0.1, cut: true, build: async () => {
    const M = await moonSurface({ seed: 7, size: 900, height: 6, sunDir: V(-0.75, 0.35, 0.4).normalize(), earthAt: V(-900, 600, -3000), earthR: 60 });
    const lm = await model('assets/lm.glb', { size: 9.4, center: false, ground: true }); lm.position.set(0, M.hy(0, 0), 0); M.scene.add(lm);
    const fl = await apolloFlag(); fl.position.set(9, M.hy(9, 4), 4); fl.rotation.y = -0.4; M.scene.add(fl);
    M.sun.shadow.camera.left = M.sun.shadow.camera.bottom = -60; M.sun.shadow.camera.right = M.sun.shadow.camera.top = 60; M.sun.shadow.camera.updateProjectionMatrix();
    { const gm = M.ground.material; gm.map = null; gm.bumpMap = null; gm.color.setRGB(0.55, 0.54, 0.52); gm.needsUpdate = true;
      gm.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vRp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vRp = (modelMatrix*vec4(transformed,1.)).xyz;');
        sh.fragmentShader = 'varying vec3 vRp;\nfloat rh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }\nfloat rn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rh(i),rh(i+vec2(1,0)),f.x), mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x), f.y); }\n' + sh.fragmentShader
          .replace('#include <color_fragment>', '#include <color_fragment>\n { vec2 q = vRp.xz; diffuseColor.rgb *= 0.7 + 0.25*rn(q*0.01) + 0.15*rn(q*0.07) + 0.1*rn(q*0.5) + 0.06*rn(q*4.0); }'); }; }
    const c = cam(40, 0.5, 20000); const tmp = document.createElement('canvas'); const tc = tmp.getContext('2d');
    return { scene: M.scene, camera: c, bloom: [0.3, 0.4, 0.9], exposure: 1.0,
      update(lt, dur, t) { const z = lerp(60, 520, ease((t - tAt) / 2.6)); c.position.set(0, z, z * 0.08 + 2); c.lookAt(0, 0, 0); M.sun.castShadow = z < 110; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'seeing FAR', W / 2, 430, fadeIn(t, tFar) * (1 - ramp(t, tAt - 0.3, tAt)), { size: 48 });
        tag(ctx, '≠ seeing SMALL', W / 2, 545, fadeIn(t, tSmall) * (1 - ramp(t, tAt - 0.3, tAt)), { size: 48, color: GOLD });
        // 90 m Hubble-pixel grid on the ground + a football field inside one cell
        const ga = fadeIn(t, t90 - 0.3);
        if (ga > 0.01) { ctx.save(); ctx.globalAlpha = ga * 0.8; ctx.strokeStyle = 'rgba(120,200,255,0.9)'; ctx.lineWidth = 2.5;
          for (let i = -4; i <= 4; i++) { const a = project(V(i * 90 - 45, 0, -405), c), b = project(V(i * 90 - 45, 0, 405), c); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            const a2 = project(V(-405, 0, i * 90 - 45), c), b2 = project(V(405, 0, i * 90 - 45), c); ctx.beginPath(); ctx.moveTo(a2.x, a2.y); ctx.lineTo(b2.x, b2.y); ctx.stroke(); }
          ctx.restore(); }
        const fa = fadeIn(t, tField - 0.2);
        if (fa > 0.01) { const q = [V(-45.7, 0, -24.4), V(45.7, 0, -24.4), V(45.7, 0, 24.4), V(-45.7, 0, 24.4)].map((v) => project(v.add(V(0, 0, 0)), c));
          ctx.save(); ctx.globalAlpha = fa; ctx.fillStyle = 'rgba(60,170,80,0.55)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fill(); ctx.stroke();
          for (let k = 1; k < 10; k++) { const a = project(V(-45.7 + k * 9.14, 0, -24.4), c), b = project(V(-45.7 + k * 9.14, 0, 24.4), c); ctx.globalAlpha = fa * 0.7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } ctx.restore(); }
        // pixelate everything into Hubble-sized blocks
        const pa = ramp(t, tBlur + 0.6, tPix + 0.3);
        if (pa > 0.01) { const cellPx = Math.max(8, Math.abs(project(V(90, 0, 0), c).x - project(V(0, 0, 0), c).x)); const bs = Math.round(lerp(4, cellPx, pa));
          tmp.width = Math.ceil(W / bs); tmp.height = Math.ceil(H / bs); tc.imageSmoothingEnabled = true; tc.drawImage(ctx.canvas, 0, 0, tmp.width, tmp.height);
          ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(tmp, 0, 0, tmp.width * bs, tmp.height * bs); ctx.restore(); }
        label(ctx, '1 Hubble pixel ≈ 90 m', W / 2, 430, { size: 50, color: GOLD, alpha: fadeIn(t, t90 - 0.3), pop: pop(t, t90 - 0.3), border: 'rgba(255,216,77,0.7)' });
        tag(ctx, '≈ a football field', W / 2, 545, fadeIn(t, tField), { size: 44, pop: pop(t, tField) });
        note(ctx, 'Illustration · real Hubble resolution at the Moon', 0.9);
      } };
  } });
  box(tFar); box(tSmall); box(t90 - 0.3); box(tField);

  // ---------- D. A flag is a few feet, a lander about 4 m: ground-level with the LM, flag and an astronaut ----------
  shots.push({ t0: tFlag - 0.1, t1: tHow - 0.1, cut: true, build: async () => {
    const M = await moonSurface({ seed: 7, size: 400, height: 2.0, sunDir: V(-0.8, 0.32, 0.5).normalize(), earthAt: V(-200, 260, -900), earthR: 22 });
    const lm = await model('assets/lm.glb', { size: 9.4, center: false, ground: true }); lm.position.set(0, M.hy(0, 0), 0); lm.rotation.y = 0.6; M.scene.add(lm);
    const fl = await apolloFlag(); fl.position.set(7, M.hy(7, 5), 5); fl.rotation.y = -0.5; M.scene.add(fl);
    const as = await model('assets/astronaut.glb', { size: 1.8, center: false, ground: true }); as.position.set(5.6, M.hy(5.6, 6.4), 6.4); as.rotation.y = -0.9; M.scene.add(as);
    const c = cam(40, 0.1, 20000);
    return { scene: M.scene, camera: c, bloom: [0.35, 0.4, 0.9], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); const f = ease((t - tLander) / 1.2); c.position.set(lerp(14, lerp(17, 26, f), k), lerp(1.8, 4, f), lerp(16, 22, f)); c.lookAt(lerp(7, 2, f), lerp(1.4, 3, f), lerp(5, 1, f)); },
      overlay(ctx, lt, dur, t) {
        const p0 = project(fl.position.clone().add(V(0.0, 2.0, 0)), c), p1 = project(fl.position.clone().add(V(1.5 * Math.cos(0.5), 2.0, 1.5 * Math.sin(0.5))), c);
        tag(ctx, 'flag: a few feet wide', W / 2, 430, fadeIn(t, tFeet - 0.2) * (1 - ramp(t, tLander - 0.2, tLander + 0.1)), { size: 46, pop: pop(t, tFeet - 0.2) });
        tag(ctx, 'lunar lander: ~4 m', W / 2, 430, fadeIn(t, t4 - 0.2), { size: 46, color: GOLD, pop: pop(t, t4 - 0.2) });
        tag(ctx, 'way smaller than 1 pixel', W / 2, 545, fadeIn(t, tToo), { size: 42, color: '#ff9a8a', pop: pop(t, tToo) });
        note(ctx, 'Illustration', 0.9);
      } };
  } });
  box(tFeet - 0.2); box(t4 - 0.2); box(tToo);

  // ---------- E. "Source? Just trust me bro." (joke beat, vine boom) ----------
  shots.push({ t0: tHow - 0.1, t1: tCam - 0.1, cut: true, build: async () => {
    const o = await hubbleOrbit({ moon: true }); const c = cam(36, 0.1, 5000); o.hst.lookAt(o.mo.position);
    return { scene: o.scene, camera: c, bloom: [0.45, 0.45, 0.85], exposure: 1.0,
      update(lt, dur, t) { const punch = ease((t - tBroW - 0.3) / 0.12) * (1 - ease((t - tKid) / 0.4)); const sh = punch * Math.sin(t * 90) * 0.5;
        const ax = o.mo.position.clone().normalize(); const right = V(0, 1, 0).cross(ax).normalize();
        c.position.copy(ax).multiplyScalar(lerp(-46, -30, punch)).addScaledVector(right, 6 + sh).add(V(0, -7 + sh, 0)); c.lookAt(o.mo.position.clone().multiplyScalar(0.14)); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '?', W / 2, 640, { size: 260, color: '#fff', alpha: fadeIn(t, tHow) * (1 - ramp(t, tSource - 0.2, tSource)), pop: pop(t, tHow) });
        const ma = fadeIn(t, tSource, 0.15) * (1 - ramp(t, tKid - 0.1, tKid + 0.15));
        bigText(ctx, 'SOURCE:', W / 2, 520, { size: 130, color: '#fff', alpha: ma, pop: pop(t, tSource, 0.15) });
        bigText(ctx, 'TRUST ME BRO', W / 2, 680, { size: 130, color: GOLD, alpha: fadeIn(t, tBro, 0.12) * (1 - ramp(t, tKid - 0.1, tKid + 0.15)), pop: pop(t, tBroW + 0.3, 0.12), glow: 'rgba(255,200,80,0.5)' });
        tag(ctx, '(just kidding)', W / 2, 600, fadeIn(t, tKid + 0.1), { size: 46, pop: pop(t, tKid + 0.1) });
        note(ctx, 'Illustration', 0.9);
      } };
  } });

  // ---------- F. We sent a camera closer: LRO skimming the Moon ----------
  shots.push({ t0: tCam - 0.1, t1: tCool - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); await sky(scene, 0.75); const sunDir = V(-0.7, 0.45, 0.5).normalize();
    const mo = await moonBall(1737); scene.add(mo);   // km units
    const lro = await glb('assets/lro.glb'); const lg = new THREE.Group(); lg.add(lro); lro.scale.setScalar(0.004); scene.add(lg);
    scene.environment = spaceEnv(sunDir, { fill: 0.4, renderer: E.renderer }); scene.environmentIntensity = 1.0;
    const L = new THREE.DirectionalLight(0xfff3e4, 3.4); L.position.copy(sunDir).multiplyScalar(4000); scene.add(L); scene.add(new THREE.AmbientLight(0x202430, 0.25));
    const c = cam(36, 0.003, 8000);
    lro.traverse((m) => { if (!m.isMesh || !/gold|black/.test(m.material.name)) return; m.material.envMapIntensity = 1.1; m.material.roughness = 0.38;
      m.material.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vOP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;');
        sh.fragmentShader = 'varying vec3 vOP;\nfloat wh(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }\nfloat wn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x), mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x), f.y), mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x), mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x), f.y), f.z); }\n' + sh.fragmentShader
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
            { vec3 q = vOP * 6.0; float hh = abs(wn(q)-0.5)*0.9 + abs(wn(q*2.7+3.0)-0.5)*0.4 + wn(q*9.0)*0.1;
              vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh);
              vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2);
              normal = normalize(abs(det) * normal - grad * 0.9); }`)
          .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.85 + 0.3*wn(vOP*3.0);'); }; });
    return { scene, camera: c, bloom: [0.35, 0.45, 0.9], exposure: 0.9,
      update(lt, dur, t) { const alt = lerp(1737 + 100, 1737 + 50, ease((t - t50 + 0.6) / 1.5)); const a = 0.4 + lt * 0.0016;
        lg.position.set(Math.sin(a) * alt, 120, Math.cos(a) * alt); lg.lookAt(0, 0, 0); lro.rotation.set(0, 0, 0);
        const dir = lg.position.clone().normalize(); const fwd = V(Math.cos(a), 0, -Math.sin(a)); const right = fwd.clone().cross(dir).normalize();
        c.position.copy(lg.position).addScaledVector(dir, 0.03).addScaledVector(fwd, -0.11).addScaledVector(right, 0.01); c.up.copy(dir); c.lookAt(lg.position.clone().addScaledVector(fwd, 0.06).addScaledVector(dir, -0.05)); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Lunar Reconnaissance Orbiter', W / 2, 430, fadeIn(t, tLRO), { size: 44, sub: 'NASA · orbiting the Moon since 2009', pop: pop(t, tLRO) });
        tag(ctx, 'as low as 50 km up', W / 2, 1120, fadeIn(t, t50), { size: 46, color: GOLD, pop: pop(t, t50) });
        note(ctx, 'Illustration', 0.9);
      } };
  } });
  box(tLRO); box(t50);

  // ---------- G. Flags still standing, still casting shadows (Apollo 16 photo, then 3D flag + long shadow) ----------
  shots.push({ t0: tCool - 0.1, t1: tShadow - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0.1, 1],
    overlay(ctx, lt, dur, t) { cover(ctx, A16, ease(lt / dur), { z0: 1.0, z1: 1.2, x0: 0.35, y0: 0.3, fx: 0.1, fy: 0.15 });
      tag(ctx, 'Apollo 12 · 16 · 17', W / 2, 430, fadeIn(t, t12), { size: 48, color: GOLD, pop: pop(t, t12) }); tag(ctx, 'Apollo 16, 1972', W / 2, 1120, fadeIn(t, tCool + 0.2) * 0.9, { size: 32 }); credit(ctx, 'Image: NASA (AS16-114-18439)'); } }) });
  box(t12);
  shots.push({ t0: tShadow - 0.1, t1: tOnly - 0.1, cut: true, build: async () => {
    const M = await moonSurface({ seed: 3, size: 300, height: 1.0, sunDir: V(-0.9, 0.3, 0.3).normalize(), earthAt: V(-200, 260, -900), earthR: 22 });
    const fl = await apolloFlag(); fl.position.set(0, M.hy(0, 0), 0); fl.rotation.y = -0.25; M.scene.add(fl);
    M.sun.shadow.camera.left = M.sun.shadow.camera.bottom = -14; M.sun.shadow.camera.right = M.sun.shadow.camera.top = 14; M.sun.shadow.camera.updateProjectionMatrix(); M.sun.target.position.set(4, 0, 0); M.scene.add(M.sun.target);
    const c = cam(40, 0.05, 20000);
    return { scene: M.scene, camera: c, bloom: [0.3, 0.4, 0.9], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-4.5, -3.2, k), lerp(2.6, 2.0, k), lerp(7.5, 6.2, k)); c.lookAt(lerp(1.4, 1.8, k), 1.0, 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'still casting shadows', W / 2, 430, fadeIn(t, tShadow), { size: 46, pop: pop(t, tShadow) });
        tag(ctx, 'still standing ✓', W / 2, 545, fadeIn(t, tStand), { size: 50, color: '#7CFF8A', pop: pop(t, tStand), border: 'rgba(124,255,138,0.7)' }); note(ctx, 'Illustration', 0.9); } };
  } });
  box(tShadow); box(tStand);

  // ---------- H0. Apollo 11, the real photo: Buzz Aldrin and the flag ----------
  const A11 = await E.img('tex/real/apollo11_aldrin_flag.jpg');
  shots.push({ t0: tOnly - 0.1, t1: tBuzz - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0.1, 1],
    overlay(ctx, lt, dur, t) { cover(ctx, A11, ease(lt / dur), { z0: 1.0, z1: 1.12, x0: 0.45, y0: 0.5, fx: 0.42, fy: 0.42 });
      tag(ctx, 'Apollo 11, July 1969', W / 2, 430, fadeIn(t, tA11 - 0.2), { size: 48, color: GOLD, pop: pop(t, tA11 - 0.2) }); credit(ctx, 'Image: NASA (AS11-40-5875)'); } }) });
  box(tA11 - 0.2);
  // ---------- H. Apollo 11: knocked over by the ascent engine blast ----------
  shots.push({ t0: tBuzz - 0.1, t1: tEnd, cut: true, build: async () => {
    const M = await moonSurface({ seed: 11, size: 300, height: 1.4, sunDir: V(-0.85, 0.3, 0.45).normalize(), earthAt: V(-200, 260, -900), earthR: 22 });
    const fl = await apolloFlag(); const piv = new THREE.Group(); piv.position.set(0, M.hy(0, 0), 0); piv.add(fl); M.scene.add(piv); fl.rotation.y = 0.3;
    // ascent-engine blast: a bright glow + streaming dust off to the right (LM out of frame)
    const glow = glowSprite(30, 'rgba(255,250,235,1)', 'rgba(255,190,120,0.35)'); glow.position.set(26, 6, -8); M.scene.add(glow);
    const blastL = new THREE.PointLight(0xffd8a8, 0, 120, 1.6); blastL.position.set(22, 5, -6); M.scene.add(blastL);
    const N = 2600, pos = new Float32Array(N * 3), seed = []; const r = E.rng(8);
    for (let i = 0; i < N; i++) seed.push([r() * 30, (r() - 0.5) * 18, r() * 1.2, 0.4 + r()]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xb8b2a8, size: 0.09, transparent: true, opacity: 0.0, depthWrite: false })); M.scene.add(dust);
    const c = cam(40, 0.05, 20000);
    return { scene: M.scene, camera: c, bloom: [0.5, 0.45, 0.8], exposure: 1.0,
      update(lt, dur, t) { const b = ramp(t, tBlast - 0.6, tBlast); glow.material.opacity = b; blastL.intensity = 900 * b * (0.85 + 0.15 * Math.sin(t * 40));
        piv.rotation.z = lerp(0, 1.42, ease((t - tKnock) / 0.9)) + b * 0.04 * Math.sin(t * 30);
        dust.material.opacity = 0.75 * b; for (let i = 0; i < N; i++) { const [x0, z0, y0, v] = seed[i]; const x = 24 - ((x0 + (t - tBlast + 1) * 26 * v) % 34); pos[i * 3] = x; pos[i * 3 + 1] = y0 * (0.3 + 0.7 * Math.abs(Math.sin(i))) ; pos[i * 3 + 2] = z0 * 0.4 - 4; } geo.attributes.position.needsUpdate = true;
        const k = ease(lt / dur); c.position.set(lerp(-3, -2.2, k), 1.7, lerp(7.5, 6, k)); c.lookAt(1.2, 1.1, 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Apollo 11 liftoff', W / 2, 430, 1, { size: 50, color: GOLD });
        tag(ctx, 'knocked over by the engine blast', W / 2, 545, fadeIn(t, tKnock), { size: 40, pop: pop(t, tKnock) });
        tag(ctx, 'Buzz Aldrin saw it fall', W / 2, 1120, fadeIn(t, tBuzz + 0.3) * (1 - ramp(t, tKnock - 0.2, tKnock)), { size: 36 }); note(ctx, 'Illustration', 0.9); } };
  } });
  box(tKnock);

  window.__sfx = sfx; window.__boom = +(tBroW + 0.3).toFixed(2);
  return { duration: tEnd, shots, captions: caps, hook: 'Hubble *can\'t* see the\nflags on the *Moon*', xfade: 0.3 };
}
