import * as E from '../engine.js';
import { finder } from './common.js';
import { cloudyEarth } from './orbit_kit.js';
import { W, H, GOLD, V, tag, pop, cam, fadeIn, fade, small, sky, cover, blank, glb, sunLight, glowSprite, dotTex, spaceEnv } from './short_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'hubble';
// "Hubble Is Falling. Who's Going to Catch It?" (Jan 2027). Blender: hst.glb, blender_hubble2.py. Real photo: Hubble's back with the docking ring, STS-125 (2009).
export async function config(caps) {
  const A = finder(caps), tEnd = caps[caps.length - 1].t1 + 0.2, shots = [], sfx = [], box = (t) => sfx.push(+t.toFixed(2));
  const tNob = A('nobody has been'), tHang = A('but hang on'), tSpace = A('it is in space'), tPull = A('pulling it down'), tWell = A('well it turns'), tAir = A('air up there'), tDrag = A('drag on it'), tEng = A('and hubble has'), tNo = A('no engine'), tNow = A("now it's down"), t290 = A('290 miles'), tNasa = A('nasa figures'), t50 = A('50-50'), t2033 = A('2033'), tSize = A("and it's about"), tBus = A('school bus'), tSome = A('so some of it'), tOct = A('so in october'), tAny = A('anybody got'), tTow = A('tow truck'), tWant = A('they want it'), t370 = A('370'), tMoney = A('but there is'), tNoM = A('no money'), tCool = A('but here is'), t09 = A('2009'), tBolt = A('astronauts bolted'), tRing = A('docking ring'), tPut = A('it was put'), tMight = A('and it might'), tSave = A('saves it'), tFollow = A('follow along');
  const BACK = await E.img('tex/real/hubble_back_2009.jpg');
  // Hubble at the origin (aperture toward -Z, back plate toward +Z) with the detailed aft bulkhead; Earth below. 1 unit = 1 m.
  async function hubble({ ring = true } = {}) {
    const g = new THREE.Group(); g.add(await glb('hst', (o, n) => { if (/foil|gold|grey/.test(n)) o.material.envMapIntensity = 1.7; if (/foil/.test(n)) { o.material.color.setRGB(0.93, 0.93, 0.92); o.material.metalness = 0.62; o.material.roughness = 0.34; } if (/dark/.test(n)) { o.material.color.setRGB(0.004, 0.004, 0.006); o.material.envMapIntensity = 0.05; o.material.roughness = 1; } if (/cell/.test(n)) { o.material.envMapIntensity = 1.8; o.material.roughness = 0.14; } }));
    const a = await glb('h2_aft', (o, n) => { o.material.envMapIntensity = 0.8; if (/foil|alu/.test(n)) { o.material.metalness = 0.3; o.material.roughness = 0.75; o.material.color.multiplyScalar(0.55); } if (/white/.test(n)) o.material.color.multiplyScalar(0.7); }); a.rotation.x = Math.PI / 2; a.position.z = 5.74; g.add(a); const r = await glb('h2_ring', (o) => { o.material.envMapIntensity = 0.45; o.material.metalness = Math.min(o.material.metalness, 0.45); o.material.roughness = 0.55; o.material.color.multiplyScalar(0.8); }); const rg = new THREE.Group(); r.rotation.x = Math.PI / 2; rg.add(r); rg.position.z = 5.76; rg.visible = ring; g.add(rg); g.userData.ring = rg; return g;
  }
  async function space({ sun = V(0.65, 0.55, 0.55), earthR = 420, drop: drop0 = 960, night = 0.9, rot = [0.4, 1.2, 0.3], k = 3.8, env = 0.85 } = {}) {
    const scene = new THREE.Scene(); await sky(scene, 0.55); const s = sun.clone().normalize(), drop = 420 + (drop0 - 900) * 0.8; const e = await cloudyEarth({ radius: earthR, sun: s, night }); e.position.set(0, -drop, -120); e.rotation.set(...rot); scene.add(e); const L = sunLight(scene, s, { k, env, box: 16, fill: 0.45 }); const b = new THREE.DirectionalLight(0x6f9ae0, 0.9); b.position.set(0, -40, 10); scene.add(b); return { scene, e, L };
  }
  // altitude ruler drawn beside the model (miles)
  function ruler(ctx, a, { lo = 240, hi = 400, y0 = 1130, y1 = 330, x = 170, marks = [], cur = null } = {}) {
    if (a <= 0.01) return; const Y = (m) => lerp(y0, y1, (m - lo) / (hi - lo)); ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); for (let m = lo; m <= hi; m += 10) { ctx.lineWidth = m % 50 ? 3 : 6; ctx.beginPath(); ctx.moveTo(x, Y(m)); ctx.lineTo(x + (m % 50 ? 18 : 38), Y(m)); ctx.stroke(); }
    ctx.restore(); for (const [m, s, c, al, q] of marks) label(ctx, s, x + 60, Y(m), { size: q || 38, color: c, alpha: a * al, align: 'left' }); if (cur !== null) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(x - 8, Y(cur)); ctx.lineTo(x - 52, Y(cur) - 26); ctx.lineTo(x - 52, Y(cur) + 26); ctx.fill(); ctx.restore(); }
  }

  // ---------- A. Hook ----------
  shots.push({ t0: 0, t1: tHang - 0.1, build: async () => {
    const S = await space({ drop: 935 }); const h = await hubble(); S.scene.add(h); const c = cam(40, 0.5, 6000);
    return { scene: S.scene, camera: c, bloom: [0.4, 0.5, 0.86], exposure: 1.02,
      update(lt, dur) { const k = lt / dur; h.position.set(0, lerp(2.6, -1.8, ease(k)), 0); h.rotation.set(0.32, 0.75 + lt * 0.05, 0.12 + lt * 0.015); S.e.rotation.y = 1.2 + lt * 0.006; c.position.set(lerp(3, -2, k), 4.5, 31); c.lookAt(0, -2.0, 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'rescuers hired: 0', W / 2, 1205, fadeIn(t, tNob + 0.4), { size: 46, color: GOLD, pop: pop(t, tNob + 0.4) }); } };
  } });
  box(0.05); box(tNob + 0.4);
  // ---------- B. What's pulling it down? ----------
  shots.push({ t0: tHang - 0.1, t1: tWell - 0.1, cut: true, build: async () => {
    const S = await space({ sun: V(-0.6, 0.5, 0.6), drop: 930, rot: [0.1, 0.2, 0.2] }); const h = await hubble(); S.scene.add(h); const c = cam(38, 0.5, 6000);
    return { scene: S.scene, camera: c, bloom: [0.4, 0.5, 0.86], exposure: 1.02,
      update(lt, dur) { const k = lt / dur; h.position.set(0, 1.2 - lt * 0.15, 0); h.rotation.set(-0.15, -1.15 + lt * 0.06, -0.08); c.position.set(lerp(-10, -5, k), lerp(15, 12, k), 29); c.lookAt(0, -3.2, 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'floating in space…', W / 2, 330, fade(t, tSpace, tPull - 0.1), { size: 46, pop: pop(t, tSpace) }); const a = fadeIn(t, tPull - 0.15); if (a > 0) { const p = project(h.position, c), y = p.y + 150 + 24 * Math.sin(t * 6); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ff5b4a'; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(p.x - 34, y); ctx.lineTo(p.x + 34, y); ctx.lineTo(p.x + 34, y + 130); ctx.lineTo(p.x + 88, y + 130); ctx.lineTo(p.x, y + 230); ctx.lineTo(p.x - 88, y + 130); ctx.lineTo(p.x - 34, y + 130); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); } } };
  } });
  box(tSpace);
  // ---------- C. A tiny bit of air ----------
  shots.push({ t0: tWell - 0.1, t1: tEng - 0.1, cut: true, build: async () => {
    const S = await space({ sun: V(-0.85, 0.2, -0.5), drop: 925, rot: [0.6, 2.2, 0.1], k: 2.8, env: 0.7 }); const h = await hubble(); h.rotation.set(0.1, 0.5, 0); S.scene.add(h);
    { // open aperture: light shield lip, black baffled interior, spider vanes and secondary mirror
      const inn = new THREE.MeshStandardMaterial({ color: 0x0b0c0f, roughness: 0.95, side: THREE.DoubleSide }), foil = new THREE.MeshStandardMaterial({ color: 0xe6e4df, metalness: 0.62, roughness: 0.34, envMapIntensity: 1.5 }); const add = (g, m, z, rx = Math.PI / 2) => { const o = new THREE.Mesh(g, m); o.position.z = z; o.rotation.x = rx; o.castShadow = o.receiveShadow = true; h.add(o); return o; };
      add(new THREE.CylinderGeometry(1.56, 1.56, 1.5, 96, 1, true), foil, -9.5); add(new THREE.CylinderGeometry(1.5, 1.5, 1.5, 96, 1, true), inn, -9.5); add(new THREE.CircleGeometry(1.52, 96), new THREE.MeshBasicMaterial({ color: 0x010102, side: THREE.DoubleSide }), -8.83, 0); add(new THREE.TorusGeometry(1.53, 0.035, 14, 96), foil, -10.25, 0); for (let i = 0; i < 5; i++) add(new THREE.TorusGeometry(1.47, 0.028, 10, 96), new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 0.8 }), -10.1 + i * 0.27, 0);
      const st = new THREE.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.5, metalness: 0.6 }); for (let i = 0; i < 4; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.025, 0.12), st), a = Math.PI / 4 + i * Math.PI / 2; v.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.88, -9.75); v.rotation.z = a; h.add(v); } add(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 48), st, -9.75); add(new THREE.CircleGeometry(0.27, 48), new THREE.MeshStandardMaterial({ color: 0x9fb2cc, metalness: 1, roughness: 0.08, side: THREE.DoubleSide }), -9.97, 0); }
    const camL = V(0, 0, 0); const N = 1500, r = E.rng(5), P = Array.from({ length: N }, () => [(r() - 0.5) * 24, (r() - 0.5) * 24, r() * 70, 0.6 + r() * 0.8]); const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.85 }), N); m.frustumCulled = false; h.add(m); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(); const glow = glowSprite(9, 'rgba(160,205,255,0.5)', 'rgba(110,160,255,0.18)'); glow.position.set(0, 0, -9.4); h.add(glow); glow.visible = false; const c = cam(40, 0.3, 6000);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.55, 0.8], exposure: 1.02,
      update(lt, dur, t) { P.forEach(([x, y, z, s], i) => { let q = ((z + lt * 17 * s) % 70); let zz = q - 42, X = x, Y = y; const R = Math.hypot(x, y); if (R < 2.4 && zz > -9.4) { const f = clamp((zz + 9.4) / 2.5), nr = 2.4 + (R / 2.4) * 1.4; X = lerp(x, x / (R || 1) * nr, easeOut(f)); Y = lerp(y, y / (R || 1) * nr, easeOut(f)); } const nr = Math.hypot(X - camL.x, Y - camL.y, zz - camL.z) < 7 ? 1e-4 : 1; M.compose(V(X, Y, zz), Q, V(nr, nr, 3.4 * s * nr)); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; camL.copy(h.worldToLocal(c.position.clone())); glow.material.opacity = 0.12 + 0.16 * fadeIn(t, tDrag - 0.3); const k = lt / dur; c.position.set(lerp(-17, -13, k), lerp(5, 3, k), lerp(-17, -21, k)); c.lookAt(-0.5, -1.6, -1.5); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'a few stray air particles', W / 2, 1195, fadeIn(t, tAir - 0.2), { size: 44, pop: pop(t, tAir - 0.2) }); small(ctx, 'Illustration · particles enlarged'); } };
  } });
  box(tAir - 0.2);
  // ---------- D. No engine ----------
  shots.push({ t0: tEng - 0.1, t1: tNow - 0.1, cut: true, build: async () => {
    const S = await space({ sun: V(0.85, 0.6, 0.35), drop: 945, rot: [0.3, 0.6, 0.4], k: 3.0 }); const h = await hubble(); S.scene.add(h); const c = cam(38, 0.3, 6000);
    return { scene: S.scene, camera: c, bloom: [0.35, 0.5, 0.88], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); h.rotation.set(-0.18, 0.35 + lt * 0.05, 0.05); c.position.set(lerp(4, 2.5, k), lerp(3.6, 2.6, k), lerp(25, 21, k)); c.lookAt(0.2, -1.4, 0); },
      overlay(ctx, lt, dur, t) { label(ctx, 'NO ENGINE', W / 2, 330, { size: 84, color: '#ff7a68', alpha: fadeIn(t, tNo - 0.05), pop: pop(t, tNo - 0.05), border: 'rgba(255,110,90,0.7)' }); } };
  } });
  box(tNo - 0.05);
  // ---------- E. Down to 290 miles ----------
  shots.push({ t0: tNow - 0.1, t1: tNasa - 0.1, cut: true, build: async () => {
    const S = await space({ sun: V(0.8, 0.45, 0.35), drop: 1010, rot: [0.5, 4.2, 0.3] }); const h = await hubble(); S.scene.add(h); const c = cam(40, 0.5, 6000);
    return { scene: S.scene, camera: c, bloom: [0.4, 0.5, 0.86], exposure: 1.02,
      update(lt, dur, t) { const k = ease((t - tNow - 0.1) / (t290 - tNow + 0.2)); st.m = lerp(380, 290, k); h.scale.setScalar(0.62); h.position.set(3.0, lerp(8.6, -1.2, k), 0); h.rotation.set(0.3, 0.8 + lt * 0.07, 0.15); c.position.set(0, 3, 34); c.lookAt(0, -1.5, 0); },
      overlay(ctx, lt, dur, t) { ruler(ctx, fadeIn(t, tNow), { marks: [[380, '~380 mi · 1990', '#fff', 1], [290, '~290 mi · today', GOLD, fadeIn(t, t290 - 0.1), 46]], cur: st.m }); } };
  } });
  const st = { m: 380 }; box(tNow); box(t290 - 0.1);
  // ---------- F. 50-50 by the end of 2033 ----------
  shots.push({ t0: tNasa - 0.1, t1: tSize - 0.1, cut: true, build: async () => {
    const S = await space({ sun: V(0.4, 0.7, 0.7), drop: 1000, rot: [0.2, 5, 0.3], env: 1.1 }); const k0 = await glb('h2_coin', (o) => { o.material.envMapIntensity = 1.7; o.material.roughness = .56; /* low roughness flashes the whole frame white as it spins */ }); k0.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(k0); g.scale.setScalar(3.5); S.scene.add(g); const f = new THREE.DirectionalLight(0xffe2b0, 1.6); f.position.set(-3, 4, 20); S.scene.add(f); S.scene.traverse((o) => { if (o.isDirectionalLight && o !== f) { o.intensity *= 0.12; } }); f.intensity = 0.5; const c = cam(38, 0.3, 6000);
    return { scene: S.scene, camera: c, bloom: [0.2, 0.4, 0.95], exposure: 1.05,
      update(lt, dur, t) { const a = lt * 5.2; g.position.set(0, 0.7 + Math.sin(lt * 1.5) * 0.25, 0); g.rotation.set(a, 0.22 * Math.sin(lt * 1.3), 0.08); c.position.set(0, 1, 24); c.lookAt(0, -0.4, 0); },
      overlay(ctx, lt, dur, t) { bigText(ctx, '50 / 50', W / 2, 360, { size: 210, color: GOLD, alpha: fadeIn(t, t50 - 0.05), pop: pop(t, t50 - 0.05), glow: 'rgba(255,200,80,0.5)' }); tag(ctx, 'down by the end of 2033', W / 2, 1200, fadeIn(t, t2033 - 0.5), { size: 48, pop: pop(t, t2033 - 0.5) }); small(ctx, 'NASA estimate, if nothing is done'); } };
  } });
  box(t2033 - 0.5);
  // ---------- G. The size of a school bus ----------
  shots.push({ t0: tSize - 0.1, t1: tSome - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05070d); const h = await hubble(); const hg = new THREE.Group(); hg.add(h); scene.add(hg); const b = await glb('quasi_bus'); const bg = new THREE.Group(); bg.add(b); scene.add(bg); const bb = new THREE.Box3().setFromObject(b); b.position.y -= bb.min.y; const bc = bb.getCenter(V(0, 0, 0)); b.position.x -= bc.x; b.position.z -= bc.z;
    const t = await E.tex('tex/lunar_detail_c.jpg', { repeat: [8, 8] }), tb = await E.tex('tex/lunar_detail_c.jpg', { repeat: [8, 8], srgb: false }); const fl = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: t, bumpMap: tb, bumpScale: 0.4, color: 0x5a6070, roughness: 0.42, metalness: 0.15 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
    for (let i = -8; i <= 8; i++) for (const q of [0, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(q ? 160 : 0.06, 0.004, q ? 0.06 : 160), new THREE.MeshStandardMaterial({ color: 0x11141b, roughness: 0.9 })); l.position.set(q ? 0 : i * 8, 0.004, q ? i * 8 : 0); scene.add(l); }
    // display cradles under Hubble so it is planted, not floating
    const steel = new THREE.MeshStandardMaterial({ color: 0xd9a21c, roughness: 0.4, metalness: 0.4 }); for (const z of [-5.2, 3.6]) { const cr = new THREE.Group(); for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 0.3), steel); p.position.set(s * 1.25, 0.95, 0); p.rotation.z = s * 0.28; const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.8), steel); f.position.set(s * 1.55, 0.05, 0); cr.add(p, f); } const x = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.25), steel); x.position.y = 0.7; cr.add(x); cr.children.forEach((o) => { o.castShadow = o.receiveShadow = true; }); cr.position.z = z; h.add(cr); cr.position.y = -2.85 - (z < 0 ? 0 : 0); }
    hg.position.set(0, 2.85, -4.2); hg.rotation.y = Math.PI / 2; bg.position.set(0, 0, 4.6);
    sunLight(scene, V(0.45, 0.8, 0.55).normalize(), { k: 1.9, env: 0.75, box: 18, fill: 0.7 }); for (const x of [-9, 0, 9]) { const s = new THREE.SpotLight(0xdfe9ff, 70, 60, 0.6, 0.8, 1.8); s.position.set(x, 17, 6); s.target.position.set(x, 0, 0); scene.add(s, s.target); } scene.fog = new THREE.Fog(0x05070d, 45, 110); const c = cam(44, 0.3, 500);
    return { scene, camera: c, bloom: [0.35, 0.5, 0.88], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-14, -8, k), lerp(13, 11, k), lerp(36, 39, k)); c.lookAt(0, 0.2, 0); },
      overlay(ctx, lt, dur, t) { const p = project(V(0, 6.2, -4.2), c), q = project(V(0, 0.2, 7), c); tag(ctx, 'Hubble · 43 ft', p.x, p.y - 40, fadeIn(t, tSize + 0.2), { size: 42, pop: pop(t, tSize + 0.2) }); tag(ctx, 'school bus', q.x, q.y + 60, fadeIn(t, tBus - 0.1), { size: 42, color: GOLD, pop: pop(t, tBus - 0.1) }); } };
  } });
  box(tSize + 0.2); box(tBus - 0.1);
  // ---------- H. Reentry ----------
  shots.push({ t0: tSome - 0.1, t1: tOct - 0.1, cut: true, build: async () => {
    const S = await space({ sun: V(-0.75, 0.2, -0.45), drop: 945, night: 1.5, rot: [0.4, 3.0, 0.2], k: 1.6, env: 0.4 }); const h = await hubble(); const g = new THREE.Group(); g.add(h); S.scene.add(g); h.rotation.set(0, 0, 0);
    const fire = (len, r0, col, op) => { const geo = new THREE.CylinderGeometry(r0 * 0.12, r0, len, 48, 40, true); geo.translate(0, len / 2, 0); geo.rotateX(Math.PI / 2); const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(col) }, L: { value: len }, o: { value: op } }, vertexShader: `uniform float t, L; varying vec3 p; varying vec3 n, v; void main(){ p=position; float f=p.z/L; vec3 q=p; q.xy *= 1.+.28*sin(p.z*1.1-t*26.+p.x*3.)*f+.12*sin(p.z*3.-t*41.); vec4 mv=modelViewMatrix*vec4(q,1.); n=normalize(normalMatrix*normal); v=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float t, L, o; uniform vec3 c; varying vec3 p, n, v; float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5); } float N(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } void main(){ float f=clamp(p.z/L,0.,1.); float a=atan(p.y,p.x); float s=N(vec2(a*3.,p.z*.55-t*13.))*.6+N(vec2(a*8.,p.z*1.4-t*21.))*.4; float e=pow(clamp(abs(dot(n,v)),0.,1.),1.4); float k=pow(1.-f,1.5)*smoothstep(.18,.75,s+.35*(1.-f))*e*o; gl_FragColor=vec4(mix(c, vec3(1.,.92,.75), pow(1.-f,4.)*.8)*k*2.2, k); }` })); m.position.z = -9.3; g.add(m); return m; };
    const F = [fire(46, 4.2, 0xff5a14, 0.62), fire(30, 3.3, 0xff8a2a, 0.55), fire(16, 2.6, 0xffb060, 0.36)]; const nose = glowSprite(11, 'rgba(255,226,185,0.55)', 'rgba(255,120,30,0.28)'); nose.position.z = -9.6; g.add(nose); const PL = new THREE.PointLight(0xff8a3a, 260, 60, 1.6); PL.position.set(0, 3, -12); g.add(PL);
    const r = E.rng(12), chunkM = new THREE.MeshStandardMaterial({ color: 0x9a9490, metalness: 0.6, roughness: 0.4, emissive: 0xff5a14, emissiveIntensity: 1.4 }), C = Array.from({ length: 34 }, () => { const m = new THREE.Mesh(r() < 0.5 ? new THREE.BoxGeometry(0.2 + r() * 1.1, 0.06, 0.2 + r() * 0.9) : new THREE.CylinderGeometry(0.06, 0.09, 0.5 + r() * 1.3, 14), chunkM); g.add(m); const s = glowSprite(1.5, 'rgba(255,215,150,0.9)', 'rgba(255,110,30,0.35)'); m.add(s); return [m, (r() - 0.5) * 11, (r() - 0.5) * 9, r(), 8 + r() * 16, r() * 6]; }); const c = cam(44, 0.3, 6000);
    return { scene: S.scene, camera: c, bloom: [0.45, 0.55, 0.82], exposure: 0.95,
      update(lt, dur) { g.rotation.set(-0.42, -0.62, 0.25); g.position.set(-1.8 + Math.sin(lt * 37) * 0.04, 0.4 + Math.sin(lt * 43) * 0.05, 0); F.forEach((m, i) => { m.material.uniforms.t.value = lt * (1 + i * 0.2); }); C.forEach(([m, x, y, p, s, q]) => { const f = (p + lt * s / 42) % 1; m.position.set(x * (0.35 + f), y * (0.35 + f), -5 + f * 42); m.rotation.set(lt * q, lt * 3 + q, q); }); h.rotation.z = Math.sin(lt * 1.4) * 0.12; c.position.set(lerp(-46, -42, lt / dur), 9, lerp(-20, -16, lt / dur)); c.lookAt(0, -3.4, 6); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'some pieces could survive', W / 2, 1200, fadeIn(t, tSome + 0.5), { size: 44, pop: pop(t, tSome + 0.5) }); small(ctx, 'Illustration'); } };
  } });
  box(tSome + 0.5);
  // ---------- I. Anybody got a tow truck? ----------
  shots.push({ t0: tOct - 0.1, t1: tWant - 0.1, cut: true, build: async () => {
    const S = await space({ sun: V(0.5, 0.6, 0.65), drop: 940, rot: [0.3, 2.9, 0.1] }); const h = await hubble(); S.scene.add(h); const tr = await glb('h2_truck', (o, n) => { if (/chrome|red/.test(n)) o.material.envMapIntensity = 1.5; if (/amber/.test(n)) o.material = o.material.clone(); }); const tg = new THREE.Group(); tr.position.y = -1.1; tg.add(tr); S.scene.add(tg); const ambers = []; tr.traverse((o) => { if (o.isMesh && /amber/.test(o.material.name)) ambers.push(o.material); }); const L = new THREE.PointLight(0xffa020, 0, 18, 1.6); L.position.set(0.5, 2.2, 0); tg.add(L); const c = cam(40, 0.3, 6000);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.5, 0.84], exposure: 1.02,
      update(lt, dur, t) { const k = easeOut((t - tAny + 0.9) / 1.6); h.position.set(-0.6, 5.2, -7); h.rotation.set(0.25, 0.85 + lt * 0.03, 0.18); tg.scale.setScalar(1.3); tg.position.set(lerp(26, 0.3, k), lerp(-9, -3.6, k), 3); tg.rotation.set(0.10 + Math.sin(lt * 1.2) * 0.03, -0.62, 0.06 + Math.sin(lt * 1.5) * 0.03); const b = 0.5 + 0.5 * Math.sin(t * 14); ambers.forEach((m) => { m.emissiveIntensity = 0.25 + b * 0.8; }); L.intensity = 14 * b; c.position.set(lerp(-3, 0, lt / dur), 1.2, 29); c.lookAt(0, -0.2, 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'NASA, October 2026', W / 2, 330, fade(t, tOct, tAny - 0.1), { size: 44, pop: pop(t, tOct) }); label(ctx, '"Anybody got a tow truck?"', W / 2, 330, { size: 58, color: GOLD, alpha: fadeIn(t, tAny), pop: pop(t, tAny), border: 'rgba(255,216,77,0.7)' }); small(ctx, 'not an actual NASA quote'); } };
  } });
  box(tOct); box(tAny);
  // ---------- J. Back up to 370 miles ----------
  shots.push({ t0: tWant - 0.1, t1: tMoney - 0.1, cut: true, build: async () => {
    const S = await space({ sun: V(0.8, 0.45, 0.4), drop: 1010, rot: [0.5, 1.0, 0.3] }); const h = await hubble(); S.scene.add(h); const tg = await glb('h2_tug', (o) => { o.material.envMapIntensity = 1.3; }); tg.rotation.x = -Math.PI / 2; const g = new THREE.Group(); tg.position.z = 6.18; g.add(h, tg); S.scene.add(g); const fl = glowSprite(7, 'rgba(190,225,255,0.95)', 'rgba(90,150,255,0.4)'); fl.position.z = 11.4; g.add(fl); const c = cam(40, 0.5, 6000);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.55, 0.82], exposure: 1.02,
      update(lt, dur, t) { const k = ease((t - tWant - 0.3) / (t370 + 0.5 - tWant)); st.m = lerp(290, 370, k); g.scale.setScalar(0.4); g.position.set(2.2, lerp(-2.4, 5.2, k), 0); g.rotation.set(1.05, 0.35, 0); fl.scale.setScalar((6 + Math.sin(t * 50)) * (k > 0 && k < 1 ? 1 : 0.2)); c.position.set(0, 3, 34); c.lookAt(0, -1.5, 0); },
      overlay(ctx, lt, dur, t) { ruler(ctx, 1, { marks: [[290, 'today', '#fff', 1], [370, '~370 mi', GOLD, fadeIn(t, t370 - 0.1), 60]], cur: st.m }); small(ctx, 'Illustration · no spacecraft has been picked', 'right'); } };
  } });
  box(t370 - 0.1);
  // ---------- K. No money ----------
  shots.push({ t0: tMoney - 0.1, t1: tCool - 0.1, cut: true, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07060a); const wl = await glb('h2_wallet'); const g = new THREE.Group(); g.add(wl); g.scale.setScalar(15); scene.add(g); const wood = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.3, 128), new THREE.MeshStandardMaterial({ color: 0x3b2114, roughness: 0.38, bumpMap: await E.tex('tex/lunar_detail_c.jpg', { srgb: false, repeat: [1, 9] }), bumpScale: 0.6 })); wood.position.y = -0.15; wood.receiveShadow = true; scene.add(wood);
    const mo = new THREE.Group(), body = await glb('h2_mothbody'), wA = await glb('h2_mothwing', (o) => { o.material.side = THREE.DoubleSide; }), wB = wA.clone(); const lA = new THREE.Group(), lB = new THREE.Group(); lA.add(wA); lB.add(wB); lB.scale.x = -1; mo.add(body, lA, lB); mo.scale.setScalar(40); scene.add(mo); sunLight(scene, V(-0.5, 0.8, 0.6).normalize(), { k: 2.6, env: 0.5, box: 7, dist: 20 }); const s = new THREE.SpotLight(0xffd9a0, 120, 20, 0.5, 0.8, 1.8); s.position.set(2, 8, 5); scene.add(s, s.target); const c = cam(36, 0.05, 200);
    return { scene, camera: c, bloom: [0.35, 0.5, 0.86], exposure: 1.1,
      update(lt, dur, t) { g.rotation.y = Math.PI + 0.12 + lt * 0.05; const k = ease((t - tNoM + 0.35) / 1.9); mo.position.set(lerp(0.1, 1.0, k) + Math.sin(lt * 4) * 0.12 * k, lerp(0.7, 3.4, k) + Math.sin(lt * 6.5) * 0.12 * k, lerp(0.5, 1.6, k)); mo.rotation.set(-0.75 + 0.1 * Math.sin(lt * 5), 0.35 * Math.sin(lt * 2.4), -0.3); const f = Math.sin(t * 34) * 0.85; lA.rotation.y = -f; lB.rotation.y = f; mo.visible = k > 0.02; c.position.set(lerp(-1.0, 0.8, lt / dur), 4.4, lerp(12.0, 11.2, lt / dur)); c.lookAt(0, 1.2, 0); },
      overlay(ctx, lt, dur, t) { bigText(ctx, '$0', W / 2, 400, { size: 280, color: '#ff7a68', alpha: fadeIn(t, tNoM - 0.05), pop: pop(t, tNoM - 0.05), glow: 'rgba(255,90,70,0.45)' }); tag(ctx, 'set aside for a rescue so far', W / 2, 590, fadeIn(t, tNoM + 0.4), { size: 40, pop: pop(t, tNoM + 0.4) }); } };
  } });
  box(tNoM + 0.4);
  // ---------- L. 2009: astronauts bolt on a docking ring ----------
  shots.push({ t0: tCool - 0.1, t1: tRing + 0.75, cut: true, build: async () => {
    const S = await space({ sun: V(0.9, 0.55, 0.3), drop: 950, rot: [0.4, 0.2, 0.2], k: 2.8, env: 0.7 }); const h = await hubble({ ring: true }); S.scene.add(h); const ring = h.userData.ring; const as = []; for (const [x, y, ry, rz] of [[-1.75, -0.35, 1.05, -0.35], [1.75, 0.35, -1.05, 0.35]]) { const a = await glb('astronaut'); const b = new THREE.Box3().setFromObject(a), s = b.getSize(V(0, 0, 0)), k = 1.95 / Math.max(s.x, s.y, s.z), m = b.getCenter(V(0, 0, 0)); a.position.sub(m).multiplyScalar(1); const q = new THREE.Group(); a.position.copy(m).multiplyScalar(-k); a.scale.multiplyScalar(k); q.add(a); q.position.set(x, y, 7.3); q.rotation.set(0, ry + Math.PI, rz); h.add(q); as.push(q); }
    const f = new THREE.DirectionalLight(0xffffff, 0.8); f.position.set(0, 3, 30); S.scene.add(f); const c = cam(38, 0.3, 6000);
    return { scene: S.scene, camera: c, bloom: [0.35, 0.5, 0.88], exposure: 1.0,
      update(lt, dur, t) { const k = ease((t - tBolt + 0.5) / 1.7); ring.position.set(lerp(-0.2, 0, k), lerp(0.7, 0, k), lerp(8.9, 5.76, k)); ring.rotation.set(lerp(0.4, 0, k), lerp(0.5, 0, k), lerp(-0.8, 0, k)); as.forEach((q, i) => { q.position.y = (i ? 0.35 : -0.35) + Math.sin(lt * 1.1 + i * 2) * 0.06; q.position.z = lerp(8.2, 7.2, k); }); h.rotation.set(-0.12, 0.28 - lt * 0.04, 0.03); c.position.set(lerp(3.5, 1.5, lt / dur), 1.6, lerp(21.5, 18.8, lt / dur)); c.lookAt(0.7, -0.9, 4); },
      overlay(ctx, lt, dur, t) { label(ctx, '2009 · the last visit', W / 2, 330, { size: 50, color: GOLD, alpha: fadeIn(t, t09 - 0.3), pop: pop(t, t09 - 0.3), border: 'rgba(255,216,77,0.7)' }); tag(ctx, 'docking ring', W / 2, 1195, fadeIn(t, tRing), { size: 46, pop: pop(t, tRing) }); small(ctx, 'Illustration'); } };
  } });
  box(t09 - 0.3); box(tRing);
  // ---------- M. The real ring ----------
  shots.push({ t0: tRing + 0.75, t1: tMight - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0.1, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / (dur + 0.6)), z = lerp(1.0, 1.3, k), s = Math.max(W / BACK.width, H / BACK.height) * z, dw = BACK.width * s, dh = BACK.height * s, fx = 0.688, fy = lerp(0.47, 0.49, k); const ox = clamp(W / 2 - fx * dw, W - dw, 0), oy = clamp(H / 2 - fy * dh, H - dh, 0); ctx.drawImage(BACK, ox, oy, dw, dh); const cx = ox + 0.693 * dw, cy = oy + 0.523 * dh, r = 0.053 * dw; const a = fadeIn(t, tRing + 1.1); ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = GOLD; ctx.lineWidth = 8; ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(cx, cy, r * (1 + 0.04 * Math.sin(t * 5)), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * easeOut((t - tRing - 1.0) / 0.6)); ctx.stroke(); ctx.restore(); tag(ctx, 'the real ring', cx, cy - r - 62, a, { size: 46, color: GOLD, pop: pop(t, tRing + 1.1) }); small(ctx, 'Image: NASA (STS-125, 2009)'); } }) });
  box(tRing + 1.1);
  // ---------- N. It might be what saves Hubble ----------
  shots.push({ t0: tMight - 0.1, t1: tFollow - 0.1, cut: true, build: async () => {
    const S = await space({ sun: V(0.6, 0.55, 0.6), drop: 945, rot: [0.35, 2.0, 0.2] }); const g = new THREE.Group(); const h = await hubble(); g.add(h); const tg = await glb('h2_tug', (o) => { o.material.envMapIntensity = 1.3; }); tg.rotation.x = -Math.PI / 2; const tq = new THREE.Group(); tq.add(tg); g.add(tq); S.scene.add(g); const fl = [[.55, .55], [-.55, .55], [.55, -.55], [-.55, -.55]].map(([x, y]) => { const s = glowSprite(3, 'rgba(200,230,255,0.95)', 'rgba(90,150,255,0.4)'); s.position.set(x, y, 5.2); tq.add(s); return s; }); const c = cam(42, 0.3, 6000);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.55, 0.82], exposure: 1.02,
      update(lt, dur, t) { const k = ease((t - tMight) / (tSave - 0.25 - tMight)), on = ramp(t, tSave - 0.1, tSave + 0.35); tq.position.set(0, 0, lerp(13, 6.18, k)); fl.forEach((s) => s.scale.setScalar(on * (3.4 + Math.sin(t * 60) * 0.4) + 0.001)); g.rotation.set(0.62, 0.95, 0.0); g.position.set(-2.4, 2.2 + on * 1.5, -2); c.position.set(lerp(2, 4, lt / dur), 2.5, 42); c.lookAt(1.0, -1.4, 0); },
      overlay(ctx, lt, dur, t) { small(ctx, 'Illustration · concept, no mission approved'); } };
  } });
  // ---------- O. CTA ----------
  shots.push({ t0: tFollow - 0.1, t1: tEnd, cut: true, build: async () => {
    const S = await space({ sun: V(0.75, 0.35, 0.5), drop: 935, night: 1.2, rot: [0.3, 1.9, 0.1] }); const h = await hubble(); S.scene.add(h); const f = new THREE.DirectionalLight(0x9db8e8, 0.9); f.position.set(5, 6, 20); S.scene.add(f); const sg = glowSprite(120, 'rgba(255,250,235,1)', 'rgba(255,200,120,0.35)'); sg.position.copy(V(-0.35, 0.075, -0.93).multiplyScalar(420)); const c = cam(40, 0.5, 6000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.6, 0.78], exposure: 1.0,
      update(lt, dur) { h.position.set(0.4, 1.8 + lt * 0.12, 0); h.rotation.set(0.2, 0.7 + lt * 0.06, 0.1); S.e.rotation.y = 2.6 + lt * 0.006; c.position.set(lerp(-3, 1, lt / dur), 2.5, 32 + lt * 0.5); c.lookAt(0, -0.8, 0); } };
  } });
  window.__sfx = sfx; return { captions: caps, duration: tEnd, hook: 'Hubble is *falling*', shots, xfade: 0.35 };
}
