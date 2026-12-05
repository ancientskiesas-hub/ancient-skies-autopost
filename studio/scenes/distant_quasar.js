import * as E from '../engine.js';
import { at } from './common.js';
import { bhSky, glowSprite, galaxyPoints, spaceEnv } from './bh_kit.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'distant_quasar';

function baseScene(fov = 38) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const cam = new THREE.PerspectiveCamera(fov, E.W / E.H, 0.02, 3000);
  return { scene, cam };
}
const tag = (ctx, text, x, y, a, opt = {}) => label(ctx, text, x, y, { size: 40, alpha: a, ...opt });
const GOLD = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';

// quasar look shared by the hero shots
function quasarUni(S, { sc = 0.0115, tilt = 0.2, roll = 0.05 } = {}) {
  S.uni.diskAmt.value = 1; S.uni.jetAmt.value = 1; S.uni.sc.value = sc; S.uni.glow.value = 0.25; S.uni.diskGain.value = 0.38;
  S.uni.nrm.value.set(roll, 1, tilt).normalize(); S.uni.starGain.value = 0.75; S.uni.rOut.value = 15; S.uni.jetLen.value = 30;
}

// drifting foreground gas motes for parallax in front of the sky-sphere quasar
function motes(n, seed, spread = 6, color = [1.0, 0.7, 0.45]) {
  const r = E.rng(seed); const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos.set([(r() - 0.5) * spread * 1.2, (r() - 0.5) * spread * 2, -1 - r() * spread * 2], i * 3); const w = 0.2 + r() * 0.5; col.set([w * color[0], w * color[1], w * color[2]], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.035, map: glowSprite(64).material.map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
}

// relativistic jet as a 3D additive cone (used in the galaxy-scale shot)
function jet3D(len, r0, r1, color = new THREE.Color(0.55, 0.7, 1.0)) {
  const geo = new THREE.CylinderGeometry(r1, r0, len, 48, 64, true); geo.translate(0, len / 2, 0);
  const m = new THREE.ShaderMaterial({
    uniforms: { c: { value: color }, t: { value: 0 }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = position.y/${len.toFixed(2)}; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 c; uniform float t, k; varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float along = pow(1.0-vY, 1.6) * smoothstep(0.0, 0.04, vY);
        float knots = 0.75 + 0.25*sin(vY*60.0 - t*4.0);
        gl_FragColor = vec4(c*f*along*knots*k*1.6, 1.0); }`,
  });
  return new THREE.Mesh(geo, m);
}

// painted galaxy cards for the deep field / timeline
function galaxyTex(kind, seed) {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); const r = E.rng(seed);
  x.globalCompositeOperation = 'lighter';
  const warm = kind === 'ell' ? [255, 210, 160] : kind === 'irr' ? [170, 190, 255] : [235, 225, 255];
  const g0 = x.createRadialGradient(128, 128, 0, 128, 128, kind === 'ell' ? 110 : 60);
  g0.addColorStop(0, `rgba(${warm[0]},${warm[1]},${warm[2]},0.95)`); g0.addColorStop(0.3, `rgba(${warm[0]},${warm[1] * 0.85},${warm[2] * 0.7},0.35)`); g0.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g0; x.fillRect(0, 0, S, S);
  if (kind === 'sp') {
    for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 260; i++) {
      const tt = i / 260, rad = 10 + tt * 105, a = arm * Math.PI + tt * 5.2 + (r() - 0.5) * 0.35;
      const px = 128 + Math.cos(a) * rad, py = 128 + Math.sin(a) * rad; const s = 3 + r() * 7;
      const blue = r() < 0.7; x.fillStyle = blue ? `rgba(150,180,255,${0.10 * (1 - tt * 0.6)})` : `rgba(255,140,190,${0.12})`;
      x.beginPath(); x.arc(px, py, s, 0, 7); x.fill();
    }
  } else if (kind === 'irr') {
    for (let i = 0; i < 40; i++) { const px = 128 + (r() - 0.5) * 140, py = 128 + (r() - 0.5) * 140, s = 4 + r() * 16; const gg = x.createRadialGradient(px, py, 0, px, py, s);
      gg.addColorStop(0, r() < 0.3 ? 'rgba(255,150,200,0.5)' : 'rgba(160,190,255,0.5)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(px - s, py - s, 2 * s, 2 * s); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function galaxyCards(n, seed, place, { scaleMin = 0.4, scaleMax = 2.2 } = {}) {
  const texs = [galaxyTex('sp', 1), galaxyTex('sp', 2), galaxyTex('ell', 3), galaxyTex('irr', 4), galaxyTex('irr', 5), galaxyTex('sp', 6)];
  const grp = new THREE.Group(); const r = E.rng(seed);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texs[Math.floor(r() * texs.length)], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const p = place(r); m.position.copy(p.pos); const s = lerp(scaleMin, scaleMax, Math.pow(r(), 2)) * (p.scale ?? 1);
    m.scale.set(s, s * (0.35 + r() * 0.65), 1); m.rotation.set((r() - 0.5) * 1.2, (r() - 0.5) * 1.2, r() * Math.PI); m.material.opacity = 0.55 + r() * 0.45;
    if (p.tint) m.material.color.copy(p.tint);
    grp.add(m);
  }
  return grp;
}

// spacecraft shot helper: model + PMREM env + sun/fill lights + plain star sky
async function craftShot(path, { sunDir, fill = 0.6, fov = 32 }) {
  const { scene, cam } = baseScene(fov);
  const S = await bhSky(); S.uni.lens.value = 0; S.uni.gain.value = 0.85; scene.add(S.mesh);
  const g = await E.gltf(path); scene.add(g);
  scene.environment = spaceEnv(sunDir, { fill }); scene.environmentIntensity = 1.0;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const n = o.material.name || '';
    if (/gold_mirror/.test(n)) { o.material.roughness = 0.16; o.material.envMapIntensity = 1.5; o.material.color.setRGB(1.0, 0.74, 0.3); }
    if (/solar_cell/.test(n)) { o.material.envMapIntensity = 1.6; o.material.roughness = 0.12; } } });
  const sun = new THREE.DirectionalLight(0xfff1dc, 4.0); sun.position.copy(sunDir).multiplyScalar(40); scene.add(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -16; sc.right = sc.top = 16; sc.near = 1; sc.far = 100; sun.shadow.bias = -0.0005;
  const rim = new THREE.DirectionalLight(0xbfd2ff, 1.3); rim.position.set(25, 18, -20); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0x8090b0, 0x151010, 0.22));
  const sunS = E.sunSprite(14); sunS.position.copy(sunDir).multiplyScalar(300); scene.add(sunS);
  return { scene, cam, g, S };
}

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const t360 = T('360'), t630 = T('630'), tPowers = T('it powers'), tFeeding = T('a black hole feeding'), tOut = T('outshines'), tWhole = T('its whole galaxy'),
    tEuclid = T("esa's euclid"), tWebb = T('and webb'), tMost = T("it's the most distant"), tConf = T('ever confirmed'), tPrev = T('previous record'), tAlso = T('also from euclid'), t40 = T('40 million'),
    tNow = T('now'), tEarliest = T('the earliest'), tWebbF = T('webb found'), tGN = T('gn-z11'), t400 = T('400 million'), tBig = T('big bang'), tFull = T('full blown'), tNew = T("that's a new one"),
    tHere = T("and here's something"), tSlow = T('eating slowly'), tQuarter = T('a quarter'), tMax = T('max rate'), tSo = T('so', tMax), tHuge = T('this huge'), tFast = T('this fast'),
    tMassive = T('started out'), tSpurts = T('growth spurts'), tCrazy = T("you know what's"), tCalm = T("since it's"), tBright = T('even brighter'), tDust = T('hidden by dust'),
    tE360 = T('360', 60), tE630 = T('630', 60), tBiggest = T('even be the biggest'), tSink = T('let that sink'), tEnd = caps[caps.length - 1].t1 + 0.3;
  const shots = [];

  // A. Hook: the quasar itself, blazing disk + jets, slow push in
  shots.push({ t0: 0, t1: tPowers - 0.1, build: async () => {
    const { scene, cam } = baseScene(38);
    const S = await bhSky(); scene.add(S.mesh); quasarUni(S);
    const mo = motes(500, 3, 5); scene.add(mo);
    return { scene, camera: cam, bloom: [0.75, 0.55, 0.78],
      update(lt, dur) {
        const k = ease(lt / dur);
        cam.position.set(0, 0, 0); cam.up.set(Math.sin(lerp(-0.06, 0.02, k)), 1, 0); cam.lookAt(0, lerp(0.004, 0, k), -1);
        S.uni.sc.value = lerp(0.0102, 0.0126, k); S.uni.t.value = lt; S.uni.nrm.value.set(0.05, 1, lerp(0.24, 0.17, k)).normalize();
        mo.position.set(0, 0, lt * 0.35); mo.rotation.z = lt * 0.01;
      },
      overlay(ctx, lt, dur, t) {
        const a1 = ramp(t, t360 - 0.05, t360 + 0.2) * (1 - ramp(t, t630 - 0.5, t630 - 0.2));
        bigText(ctx, '360 MILLION SUNS', E.W / 2, 1120, { size: 112, color: GOLD, alpha: a1, pop: 0.88 + 0.12 * easeOut((t - t360) / 0.3), glow: GLOW });
        tag(ctx, 'Black hole mass', E.W / 2, 1230, a1, { size: 34 });
        const a2 = ramp(t, t630 - 0.15, t630 + 0.15);
        bigText(ctx, '630 MILLION YEARS', E.W / 2, 1100, { size: 104, color: GOLD, alpha: a2, pop: 0.88 + 0.12 * easeOut((t - t630) / 0.3), glow: GLOW });
        tag(ctx, 'after the Big Bang · we see it as it was then', E.W / 2, 1215, a2, { size: 32 });
      } };
  } });

  // B. Pull back: the quasar outshining its whole (young, clumpy) host galaxy
  shots.push({ t0: tPowers - 0.1, t1: tEuclid - 0.1, build: async () => {
    const { scene, cam } = baseScene(40);
    const S = await bhSky(); S.uni.lens.value = 0; S.uni.gain.value = 0.6; scene.add(S.mesh);
    const gal = galaxyPoints({ kind: 'clumpy', N: 60000, R: 14, size: 0.22, seed: 5 }); gal.material.opacity = 0.42; scene.add(gal);
    const streak = glowSprite(1, 'rgba(255,255,255,0.9)', 'rgba(200,220,255,0.25)'); streak.scale.set(30, 0.5, 1); scene.add(streak);
    const core = glowSprite(2.2, 'rgba(255,255,255,1)', 'rgba(255,225,190,0.6)'); scene.add(core);
    const halo = glowSprite(11, 'rgba(255,235,210,0.55)', 'rgba(255,170,120,0.12)'); scene.add(halo);
    const jA = jet3D(24, 0.04, 0.55), jB = jet3D(24, 0.04, 0.55); jA.material.uniforms.k.value = jB.material.uniforms.k.value = 0.55; jB.rotation.z = Math.PI; scene.add(jA, jB);
    const jets = new THREE.Group(); jets.add(jA, jB); jets.rotation.set(0.35, 0, 0.18); scene.add(jets);
    return { scene, camera: cam, bloom: [0.75, 0.5, 0.6],
      update(lt, dur) {
        const t = lt + tPowers - 0.1; const k = ease(clamp((t - tPowers + 0.1) / (tWhole + 0.6 - tPowers)));
        const d = lerp(13, 40, k), a = 0.6 + lt * 0.05;
        cam.position.set(Math.sin(a) * d, lerp(3, 16, k), Math.cos(a) * d); cam.lookAt(0, lerp(0, -3, k), 0);
        const flare = 1 + 0.5 * ramp(t, tOut, tOut + 0.6);
        core.scale.setScalar(2.2 * flare); halo.scale.setScalar(11 * flare); streak.scale.set(lerp(14, 34, k) * flare, 0.45 * flare, 1); jA.material.uniforms.t.value = jB.material.uniforms.t.value = lt;
        gal.rotation.y = lt * 0.02;
      },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'QUASAR', E.W / 2, 1090, { size: 130, color: GOLD, alpha: ramp(t, tPowers + 0.15, tPowers + 0.4), pop: 0.88 + 0.12 * easeOut((t - tPowers - 0.15) / 0.3), glow: GLOW });
        tag(ctx, 'a black hole feeding so hard it outshines its whole galaxy', E.W / 2, 1215, ramp(t, tFeeding, tFeeding + 0.3), { size: 30 });
      } };
  } });

  // C. ESA's Euclid (Blender model) — spotted it
  shots.push({ t0: tEuclid - 0.1, t1: tWebb - 0.1, build: async () => {
    const o = await craftShot('assets/euclid.glb', { sunDir: new THREE.Vector3(0.55, 0.3, -1).normalize(), fill: 0.35, fov: 30 });
    return { scene: o.scene, camera: o.cam, bloom: [0.4, 0.4, 0.88], exposure: 0.9,
      update(lt, dur) { const a = 1.95 + lt * 0.06; o.cam.position.set(Math.sin(a) * 18, lerp(6.0, 5.2, lt / dur), Math.cos(a) * 18); o.cam.lookAt(0, 1.6, 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, "ESA's Euclid space telescope", E.W / 2, 1215, ramp(t, tEuclid + 0.1, tEuclid + 0.4), { size: 42, sub: 'spotted the quasar' }); } };
  } });

  // D. JWST (Blender model) — weighed it
  shots.push({ t0: tWebb - 0.1, t1: tMost - 0.1, build: async () => {
    const o = await craftShot('assets/jwst.glb', { sunDir: new THREE.Vector3(0.25, -1, 0.3).normalize(), fill: 0.85, fov: 32 });
    o.g.traverse((m) => { if (m.isMesh && /gold_mirror/.test(m.material.name)) { m.material.color.setRGB(0.98, 0.66, 0.22); m.material.roughness = 0.22; m.material.emissive = new THREE.Color(0.35, 0.22, 0.05); m.material.emissiveIntensity = 0.35; } });
    const key = new THREE.DirectionalLight(0xffe2b0, 1.6); key.position.set(30, 25, 15); o.scene.add(key);
    return { scene: o.scene, camera: o.cam, bloom: [0.45, 0.4, 0.85], exposure: 1.0,
      update(lt, dur) { const a = 0.62 - lt * 0.05; o.cam.position.set(Math.cos(a) * 40, lerp(14, 13, lt / dur), Math.sin(a) * 40); o.cam.lookAt(-0.5, -1.2, 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'James Webb Space Telescope', E.W / 2, 1215, ramp(t, tWebb + 0.1, tWebb + 0.35), { size: 42, sub: 'weighed the black hole' }); } };
  } });

  // E. Deep field fly-through: the old record and the new one, further back
  shots.push({ t0: tMost - 0.1, t1: tNow - 0.1, build: async () => {
    const { scene, cam } = baseScene(42);
    const S = await bhSky(); S.uni.lens.value = 0; S.uni.gain.value = 0.55; S.uni.milky.value = 0.25; scene.add(S.mesh);
    const cards = galaxyCards(1700, 8, (r) => { const z = -r() * 330; const ang = r() * Math.PI * 2, rad = 5 + Math.pow(r(), 0.6) * (10 + -z * 0.12);
      const age = clamp(-z / 330); return { pos: new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad * 1.6, z), scale: 1.6 - age * 0.7, tint: new THREE.Color(1, lerp(1, 0.62, age), lerp(1, 0.45, age)) }; });
    scene.add(cards);
    const qPrev = new THREE.Vector3(3.2, 12.5, -232), qNew = new THREE.Vector3(-2.2, 8.5, -268);
    const mk = (p, s) => { const g = glowSprite(s, 'rgba(255,240,230,1)', 'rgba(255,120,80,0.5)'); g.position.copy(p); scene.add(g); return g; };
    const sPrev = mk(qPrev, 5), sNew = mk(qNew, 7);
    return { scene, camera: cam, bloom: [0.7, 0.5, 0.6],
      update(lt, dur) { const k = ease(lt / dur); cam.position.set(lerp(0.4, 0.2, k), lerp(0, 0.5, k), lerp(0, -150, k)); cam.lookAt(lerp(0, 0.3, k), lerp(0, 0.2, k), -300);
        const t = lt + tMost - 0.1; sPrev.material.opacity = ramp(t, tPrev, tPrev + 0.4); sNew.material.opacity = 0.35 + 0.65 * ramp(t, tMost, tMost + 0.4); },
      overlay(ctx, lt, dur, t) {
        const pp = project(qPrev, cam), pn = project(qNew, cam);
        const ring = (p, a, c) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.shadowColor = c; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(p.x, p.y, 34, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); };
        const aN = ramp(t, tMost + 0.1, tMost + 0.4), aP = ramp(t, tPrev, tPrev + 0.3);
        ring(pn, aN, GOLD); ring(pp, aP, '#9fb6ff');
        tag(ctx, 'J1504+6252 “Dún Aonghasa”', pn.x, pn.y + 95, aN, { size: 36, sub: 'redshift 8.13 · most distant quasar confirmed' });
        tag(ctx, 'Previous record', pp.x, pp.y - 95, aP, { size: 34, sub: 'redshift 7.77 · also Euclid, July 2026', border: 'rgba(159,182,255,0.7)', subColor: '#cfd9ff' });
        bigText(ctx, '~40 MILLION YEARS', E.W / 2, 1120, { size: 100, color: GOLD, alpha: ramp(t, t40 - 0.1, t40 + 0.2), pop: 0.88 + 0.12 * easeOut((t - t40) / 0.3), glow: GLOW });
        tag(ctx, 'closer to the Big Bang than the old record', E.W / 2, 1225, ramp(t, t40 + 0.3, t40 + 0.6), { size: 32 });
      } };
  } });

  // F. Cosmic timeline: Big Bang (top) → today (bottom); zoom into the first billion years
  shots.push({ t0: tNow - 0.1, t1: tHere - 0.1, build: async () => {
    const { scene, cam } = baseScene(40);
    const S = await bhSky(); S.uni.lens.value = 0; S.uni.gain.value = 0.45; S.uni.milky.value = 0.3; scene.add(S.mesh);
    const L = 13.8;
    const barM = new THREE.ShaderMaterial({ uniforms: { k: { value: 1 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: `varying float vA; void main(){ vA = -position.y/${L.toFixed(1)}; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float k; varying float vA; void main(){ vec3 c = mix(vec3(1.6,1.3,0.9), vec3(1.0,0.55,0.25), smoothstep(0.0,0.03,vA)); c = mix(c, vec3(0.35,0.5,1.1), smoothstep(0.03,0.4,vA)); c = mix(c, vec3(0.6,0.75,1.2), smoothstep(0.4,1.0,vA)); gl_FragColor = vec4(c*0.9*k,1.0); }` });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L, 24, 200), barM); bar.position.y = -L / 2; scene.add(bar);
    const barGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, L, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x3a4a90, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); barGlow.position.y = -L / 2; scene.add(barGlow);
    const bb = glowSprite(1.6, 'rgba(255,255,255,1)', 'rgba(255,220,160,0.6)'); scene.add(bb);
    const today = glowSprite(0.7, 'rgba(255,255,255,1)', 'rgba(140,190,255,0.6)'); today.position.y = -L; scene.add(today);
    for (let gy = 1; gy < 14; gy++) { const tk = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 8, 32), new THREE.MeshBasicMaterial({ color: 0x8899cc })); tk.rotation.x = Math.PI / 2; tk.position.y = -gy; scene.add(tk); }
    for (let my = 1; my < 10; my++) { const tk = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.004, 8, 32), new THREE.MeshBasicMaterial({ color: 0x6677aa })); tk.rotation.x = Math.PI / 2; tk.position.y = -my / 10; scene.add(tk); }
    const cards = galaxyCards(260, 12, (r) => { const age = Math.pow(r(), 0.8) * L; const a = r() * Math.PI * 2, rad = 0.4 + r() * 3.2; return { pos: new THREE.Vector3(Math.cos(a) * rad, -age, Math.sin(a) * rad - 1.5), scale: lerp(0.12, 0.7, age / L) }; }, { scaleMin: 0.5, scaleMax: 1.4 });
    scene.add(cards);
    const pGN = new THREE.Vector3(0, -0.4, 0), pQ = new THREE.Vector3(0, -0.63, 0);
    const gn = glowSprite(0.18, 'rgba(255,255,255,1)', 'rgba(160,200,255,0.7)'); gn.position.copy(pGN); scene.add(gn);
    const qs = glowSprite(0.3, 'rgba(255,255,255,1)', 'rgba(255,200,120,0.7)'); qs.position.copy(pQ); scene.add(qs);
    return { scene, camera: cam, bloom: [0.7, 0.5, 0.6],
      update(lt, dur) {
        const t = lt + tNow - 0.1; const z = ease(clamp((t - tWebbF + 0.3) / 2.4));
        const wide = { p: new THREE.Vector3(5.5, -6.6, 25), l: new THREE.Vector3(3.0, -7.4, 0) };
        const close = { p: new THREE.Vector3(0.22, -0.36, 2.35), l: new THREE.Vector3(0.17, -0.4, 0) };
        const drift = lt * 0.012;
        cam.position.lerpVectors(wide.p, close.p, z).add(new THREE.Vector3(Math.sin(drift) * 0.3 * (1 - z), 0, 0));
        cam.lookAt(new THREE.Vector3().lerpVectors(wide.l, close.l, z));
        qs.scale.setScalar(lerp(0.6, 0.16, z) * (1 + 0.8 * ramp(t, tFull, tFull + 0.5)) * (1 + 0.05 * Math.sin(lt * 6))); bb.scale.setScalar(lerp(1.6, 0.3, z)); gn.scale.setScalar(0.12);
        const bs = lerp(1, 0.22, z); bar.scale.set(bs, 1, bs); barGlow.scale.set(bs, 1, bs); barGlow.material.opacity = 0.25 * (1 - z * 0.7); barM.uniforms.k.value = lerp(1, 0.4, z);
        gn.material.opacity = ramp(t, tGN - 0.2, tGN + 0.2);
      },
      overlay(ctx, lt, dur, t) {
        const z = ramp(t, tWebbF - 0.3, tWebbF + 2.1);
        const pb = project(new THREE.Vector3(0, 0, 0), cam), pt = project(new THREE.Vector3(0, -L, 0), cam);
        const pg = project(pGN, cam), pq = project(pQ, cam);
        tag(ctx, 'Big Bang', pb.x + 60, pb.y - 10, 1 - z, { size: 36, align: 'left' });
        tag(ctx, 'Today · 13.8 billion years', pt.x + 60, pt.y, (1 - z) * ramp(t, tNow, tNow + 0.4), { size: 34, align: 'left' });
        { const aq = (1 - z) * ramp(t, tNow, tNow + 0.3); E.line(ctx, { x: pq.x + 10, y: pq.y + 4 }, { x: pq.x + 120, y: pq.y + 120 }, { color: 'rgba(255,216,77,0.9)', width: 3, alpha: aq });
          tag(ctx, 'This quasar', pq.x + 110, pq.y + 150, aq, { size: 34, align: 'left', sub: '630 million years in' }); }
        // zoomed labels
        tag(ctx, 'Big Bang', pb.x + 60, pb.y, z, { size: 34, align: 'left' });
        const aG = ramp(t, tGN - 0.2, tGN + 0.2);
        tag(ctx, 'GN-z11 (Webb)', pg.x + 60, pg.y, aG, { size: 36, align: 'left', sub: 'smaller black hole · ~400 million yrs', border: 'rgba(159,182,255,0.7)', subColor: '#cfd9ff' });
        const ringAt = (p, a, c, r) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.shadowColor = c; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); };
        ringAt(pg, aG * z, '#9fb6ff', 26); ringAt(pq, z, GOLD, 30 + 10 * ramp(t, tFull, tFull + 0.4));
        ctx.save(); ctx.globalAlpha = z * 0.85; ctx.font = '700 24px Inter'; ctx.fillStyle = 'rgba(200,210,255,0.9)'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        for (const my of [100, 200, 300, 500, 700, 800]) { const p = project(new THREE.Vector3(0, -my / 1000, 0), cam); ctx.fillText(`${my}M yrs`, p.x - 75, p.y); }
        ctx.restore();
        const aQ = ramp(t, tFull - 0.2, tFull + 0.2);
        tag(ctx, 'J1504+6252', pq.x + 60, pq.y, z, { size: 36, align: 'left', sub: 'full quasar · 630 million yrs' });
        bigText(ctx, 'A FULL QUASAR THIS EARLY', E.W / 2, 330, { size: 76, color: GOLD, alpha: aQ, pop: 0.88 + 0.12 * easeOut((t - tFull) / 0.3), glow: GLOW });
        label(ctx, 'NOT the earliest black hole known', E.W / 2, 1060, { size: 40, alpha: ramp(t, tEarliest, tEarliest + 0.3) * (1 - ramp(t, tWebbF - 0.3, tWebbF)), border: 'rgba(255,120,100,0.8)', bg: 'rgba(30,8,10,0.8)' });
        tag(ctx, 'First one seen this early', E.W / 2, 430, ramp(t, tNew, tNew + 0.3), { size: 34 });
      } };
  } });

  // G. Eating slowly: ~25% of its maximum (Eddington) rate
  shots.push({ t0: tHere - 0.1, t1: tSo - 0.1, build: async () => {
    const { scene, cam } = baseScene(38);
    const S = await bhSky(); scene.add(S.mesh); quasarUni(S, { sc: 0.02, tilt: 0.32, roll: -0.12 }); S.uni.jetAmt.value = 0.55; S.uni.glow.value = 0.12; S.uni.diskGain.value = 0.3;
    const mo = motes(400, 9, 5); scene.add(mo);
    return { scene, camera: cam, bloom: [0.65, 0.5, 0.8],
      update(lt, dur) { const k = ease(lt / dur); cam.position.set(0, 0, 0); cam.lookAt(lerp(-0.03, 0.02, k), lerp(-0.06, -0.04, k), -1); S.uni.t.value = 20 + lt * 0.8; S.uni.sc.value = lerp(0.019, 0.022, k); mo.position.z = lt * 0.3; },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tSlow - 0.1, tSlow + 0.25); if (a <= 0) return;
        const x0 = 150, x1 = E.W - 150, y = 1150, w = x1 - x0, f = 0.25 * ease((t - tQuarter + 0.1) / 0.8);
        ctx.save(); ctx.globalAlpha = a;
        E.roundRect(ctx, x0 - 40, y - 150, w + 80, 230, 26); ctx.fillStyle = 'rgba(6,8,24,0.74)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.font = '800 40px Inter'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('Feeding rate', x0, y - 95);
        ctx.textAlign = 'right'; ctx.fillStyle = GOLD; ctx.fillText(`${Math.round(f * 100)}%`, x1, y - 95);
        E.roundRect(ctx, x0, y - 30, w, 44, 22); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
        if (f > 0.005) { const gr = ctx.createLinearGradient(x0, 0, x0 + w * f, 0); gr.addColorStop(0, '#ff8a3d'); gr.addColorStop(1, GOLD); E.roundRect(ctx, x0, y - 30, Math.max(44, w * f), 44, 22); ctx.fillStyle = gr; ctx.shadowColor = GOLD; ctx.shadowBlur = 20; ctx.fill(); ctx.shadowBlur = 0; }
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(x1, y - 44); ctx.lineTo(x1, y + 28); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = '700 28px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.9)'; ctx.textAlign = 'right'; ctx.fillText('max (Eddington limit)', x1, y + 52);
        ctx.restore();
      } };
  } });

  // H. How did it get so big so fast? Two growth paths to 360 million suns by 630 Myr
  shots.push({ t0: tSo - 0.1, t1: tCrazy - 0.1, build: async () => {
    const { scene, cam } = baseScene(38);
    const S = await bhSky(); scene.add(S.mesh); quasarUni(S, { sc: 0.0042, tilt: 0.25 }); S.uni.gain.value = 0.55; S.uni.glow.value = 0.4;
    return { scene, camera: cam, bloom: [0.6, 0.5, 0.7],
      update(lt) { cam.position.set(0, 0, 0); cam.lookAt(0, -0.25, -1); S.uni.t.value = lt; },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tSo, tSo + 0.3);
        const X0 = 230, X1 = 950, Y0 = 1180, Y1 = 600; // axes box
        const lx = (myr) => X0 + (X1 - X0) * myr / 650, ly = (lm) => Y0 - (Y0 - Y1) * (lm - 1) / 8; // log10 mass 1..9
        ctx.save(); ctx.globalAlpha = a;
        E.roundRect(ctx, 60, 470, E.W - 120, 800, 30); ctx.fillStyle = 'rgba(6,8,24,0.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.45)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X0, Y1 - 20); ctx.lineTo(X0, Y0); ctx.lineTo(X1 + 20, Y0); ctx.stroke();
        ctx.font = '700 28px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.9)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('time after the Big Bang →', (X0 + X1) / 2, Y0 + 50);
        ctx.textAlign = 'left'; ctx.fillText('black hole mass, in suns (log scale)', 100, 525); ctx.textAlign = 'center';
        ctx.textAlign = 'right'; ctx.font = '700 24px Inter';
        for (const [lm, s] of [[2, '100'], [5, '100,000'], [8.56, '360 M']]) { ctx.fillText(s, X0 - 12 + 0, ly(lm)); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X0, ly(lm)); ctx.lineTo(X1, ly(lm)); ctx.stroke(); }
        // target point
        const px = lx(630), py = ly(8.56);
        E.dot(ctx, { x: px, y: py }, { r: 14, color: GOLD });
        ctx.font = '800 32px Inter'; ctx.fillStyle = GOLD; ctx.textAlign = 'right'; ctx.fillText('360 million suns at 630 Myr', px + 10, py - 40);
        bigText(ctx, 'HOW?', E.W / 2, 700, { size: 120, color: '#fff', alpha: ramp(t, tHuge - 0.2, tHuge + 0.1) * (1 - ramp(t, tMassive - 0.3, tMassive)), glow: 'rgba(255,255,255,0.3)' });
        // path 1: heavy seed (starts big, smooth growth)
        const draw = (fn, t0, col, prog) => { if (prog <= 0) return; ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.beginPath();
          const n = 140; for (let i = 0; i <= n * prog; i++) { const m = t0 + (630 - t0) * i / n; const p = { x: lx(m), y: ly(fn(m)) }; i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); ctx.shadowBlur = 0; };
        const heavy = (m) => lerp(5, 8.56, Math.pow((m - 150) / 480, 0.9));
        const light = (m) => { const u = (m - 100) / 530; const steps = [0.18, 0.42, 0.68, 0.9]; let v = 2; for (const s of steps) v += 1.64 * smooth((u - s) / 0.06); return v; };
        const p1 = ease((t - tMassive) / 1.4), p2 = ease((t - tSpurts + 0.6) / 1.8);
        draw(heavy, 150, '#7CC8FF', p1); draw(light, 100, '#FF8A5A', p2);
        tag(ctx, '1 · Started out massive', 420, 860, ramp(t, tMassive, tMassive + 0.3), { size: 32, color: '#9fd6ff', border: 'rgba(124,200,255,0.7)', sub: '“heavy seed”', subColor: '#cfe9ff' });
        tag(ctx, '2 · Extreme growth spurts', 640, 1070, ramp(t, tSpurts - 0.3, tSpurts), { size: 32, color: '#ffb08f', border: 'rgba(255,138,90,0.7)' });
        ctx.restore();
      } };
  } });

  // I. Dust-cocooned quasars: brighter ones could be hiding
  shots.push({ t0: tCrazy - 0.1, t1: tE360 - 0.1, build: async () => {
    const { scene, cam } = baseScene(40);
    const S = await bhSky(); scene.add(S.mesh); quasarUni(S, { sc: 0.006, tilt: 0.3 }); S.uni.glow.value = 0.6; S.uni.jetAmt.value = 0.8;
    // procedural dust cloud cards (value-noise alpha), lit from the core
    const dustTex = (seed) => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); const im = x.createImageData(N, N); const r = E.rng(seed);
      const G = 16, grid = Array.from({ length: (G + 1) * (G + 1) }, () => r()); const G2 = 48, grid2 = Array.from({ length: (G2 + 1) * (G2 + 1) }, () => r());
      const vn = (gr, g, u, v) => { const X = u * g, Y = v * g, i = Math.floor(X), j = Math.floor(Y), fx = X - i, fy = Y - j; const s = (q) => q * q * (3 - 2 * q); const A = gr[j * (g + 1) + i], B = gr[j * (g + 1) + i + 1], C = gr[(j + 1) * (g + 1) + i], D = gr[(j + 1) * (g + 1) + i + 1]; return lerp(lerp(A, B, s(fx)), lerp(C, D, s(fx)), s(fy)); };
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N; const d = Math.hypot(u - 0.5, v - 0.5) * 2; const n = vn(grid, G, u, v) * 0.65 + vn(grid2, G2, u, v) * 0.35;
        const a = clamp((n - 0.5) * 3.0) * clamp(1 - d * d); const k = (j * N + i) * 4; im.data[k] = 255; im.data[k + 1] = 255; im.data[k + 2] = 255; im.data[k + 3] = a * 255; }
      x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    const tx = [dustTex(1), dustTex(2), dustTex(3), dustTex(4)];
    const r = E.rng(17); const clouds = [];
    for (let i = 0; i < 46; i++) {
      const z = -4 - r() * 28; const a = r() * Math.PI * 2, rad = 0.6 + Math.pow(r(), 0.7) * (1.0 + (-z) * 0.3);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx[i % 4], transparent: true, depthWrite: false }));
      const s = 3 + r() * 8; m.scale.set(s, s * (0.5 + r() * 0.6), 1); m.position.set(Math.cos(a) * rad, Math.sin(a) * rad * 1.4, z); m.rotation.z = r() * 6;
      const lit = clamp(1.3 - Math.hypot(m.position.x, m.position.y) / (-z * 0.22 + 0.8)); m.material.color.setRGB(0.05 + 0.5 * lit * lit, 0.025 + 0.2 * lit * lit, 0.012 + 0.06 * lit * lit);
      m.userData = { z0: z, op: 0.5 + r() * 0.45 }; clouds.push(m); scene.add(m);
    }
    const warm = glowSprite(26, 'rgba(255,170,90,0.35)', 'rgba(255,110,40,0.1)'); warm.position.set(0, 0, -40); scene.add(warm);
    return { scene, camera: cam, bloom: [0.8, 0.6, 0.6],
      update(lt, dur) { const t = lt + tCrazy - 0.1; cam.position.set(0, 0, 0); cam.lookAt(0, 0, -1); S.uni.t.value = lt;
        // clouds part slowly to let the hidden core blaze through on "even brighter ones"
        const open = ramp(t, tBright - 0.2, tBright + 0.6) * (1 - ramp(t, tDust - 0.1, tDust + 0.9));
        clouds.forEach((m) => { let z = m.userData.z0 + lt * 0.8; if (z > -2) z -= 28; m.position.z = z; m.material.opacity = m.userData.op * smooth((-z - 2) / 4) * (1 - 0.45 * open); });
        S.uni.glow.value = 0.6 + 0.9 * open; S.uni.diskGain.value = 0.38 + 0.3 * open; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, "Since it's this calm…", E.W / 2, 1120, ramp(t, tCalm, tCalm + 0.3) * (1 - ramp(t, tBright + 0.4, tBright + 0.7)), { size: 40 });
        tag(ctx, 'even brighter quasars could be out there', E.W / 2, 1120, ramp(t, tBright + 0.5, tBright + 0.8), { size: 36 });
        bigText(ctx, 'HIDDEN BY DUST', E.W / 2, 1235, { size: 92, color: GOLD, alpha: ramp(t, tDust, tDust + 0.25), pop: 0.88 + 0.12 * easeOut((t - tDust) / 0.3), glow: GLOW });
      } };
  } });

  // J. Ending: back on the quasar, slow pull out
  shots.push({ t0: tE360 - 0.1, t1: tEnd, build: async () => {
    const { scene, cam } = baseScene(38);
    const S = await bhSky(); scene.add(S.mesh); quasarUni(S, { tilt: 0.14, roll: -0.08 });
    const mo = motes(500, 21, 5); scene.add(mo);
    return { scene, camera: cam, bloom: [0.75, 0.55, 0.78],
      update(lt, dur) { const k = ease(lt / dur); cam.position.set(0, 0, 0); cam.up.set(lerp(0.03, -0.03, k), 1, 0); cam.lookAt(0, lerp(-0.1, -0.12, k), -1); S.uni.sc.value = lerp(0.015, 0.0085, k); S.uni.nrm.value.set(-0.33, 1, 0.14).normalize(); S.uni.t.value = 40 + lt; mo.position.z = -lt * 0.25; },
      overlay(ctx, lt, dur, t) {
        const a1 = ramp(t, tE360, tE360 + 0.25);
        bigText(ctx, '360 MILLION SUNS', E.W / 2, 1040, { size: 100, color: GOLD, alpha: a1, pop: 0.88 + 0.12 * easeOut((t - tE360) / 0.3), glow: GLOW });
        bigText(ctx, '630 MILLION YEARS IN', E.W / 2, 1160, { size: 82, color: '#fff', alpha: ramp(t, tE630, tE630 + 0.25), pop: 0.88 + 0.12 * easeOut((t - tE630) / 0.3) });
        tag(ctx, '…and maybe not even the biggest', E.W / 2, 1255, ramp(t, tBiggest - 0.3, tBiggest), { size: 36 });
      } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'The most distant *quasar*\never found', xfade: 0.3 };
}
