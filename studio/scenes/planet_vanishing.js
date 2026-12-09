import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import { starBall, gasGiant } from './dec9_kit.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, ring } = K;
export const CAPS = 'planet_vanishing';

// "This planet is about to vanish from our view" — TOI-1355 b (Watanabe et al. 2026, PASJ): ~5.8 Jupiter masses,
// 2.17-day orbit, e = 0.22, around a fast-spinning A3 star (~8,700 K). Nodal precession is pushing its transit off the
// star's edge: impact parameter 0.85 (2019) → 0.93 (2024); no more transits from mid-2033.
const BOXES = [0];
const BLUE = '#BFD4FF', BGLOW = 'rgba(140,180,255,0.5)';
const aStar = (r) => starBall(r, { hot: [0.86, 0.93, 1.0], cool: [0.42, 0.55, 0.95], gain: 1.0, cells: 3.4, glow: [200, 220, 255], atm: 0xbcd4ff });
const scrP = (cam, sx, sy, d) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const v = new THREE.Vector3(sx / W * 2 - 1, -(sy / H * 2 - 1), 0.5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().add(v.multiplyScalar(d)); };
const px2w = (cam, px, d) => px * d / (H / 2 / Math.tan(cam.fov * Math.PI / 360));

// a hot Jupiter: banded giant + glowing day side (emissive shell facing the star)
async function hotGiant(r) {
  const G = await gasGiant(r, { atm: 0xffa070 }); const u = G.userData.uni; u.C1.value.set(1.0, 0.97, 1.0).multiplyScalar(1.15); u.amb.value = 0.0;
  const glowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { L: { value: new THREE.Vector3(1, 0, 0) }, k: { value: 1 } },
    vertexShader: `varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 L; uniform float k; varying vec3 vN; void main(){ float d = dot(normalize(vN), normalize(L)); float g = smoothstep(0.1, 0.95, d);
      gl_FragColor = vec4(vec3(1.0,0.32,0.08)*g*0.55*k + vec3(1.0,0.7,0.3)*pow(g,4.0)*0.35*k, 1.0); }` });
  const sh = new THREE.Mesh(new THREE.SphereGeometry(r * 1.003, 96, 64), glowM); G.add(sh); G.userData.glow = glowM;
  return G;
}
// face-on star disc with a planet silhouette crossing it at impact parameter b (in star radii)
function transitView(cam, sx, sy, Rpx, d) {
  const C = scrP(cam, sx, sy, d), R = px2w(cam, Rpx, d);
  const S = aStar(R); S.position.copy(C); const pl = new THREE.Mesh(new THREE.SphereGeometry(R * 0.076 * 1.6, 48, 24), new THREE.MeshBasicMaterial({ color: 0x050302 }));
  pl.visible = false; const st = { x: 0, b: 0 };
  return { C, R, S, pl, place(x, b) { st.x = x; st.b = b; },
    draw(ctx, cam2) { const p = project(C, cam2); const x = p.x + st.x * Rpx, y = p.y - st.b * Rpx, r = Rpx * 0.15;
      ctx.save(); const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 1.6); g.addColorStop(0, 'rgba(0,0,0,0.0)'); g.addColorStop(0.45, 'rgba(255,150,90,0.18)'); g.addColorStop(1, 'rgba(255,150,90,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, 7); ctx.fill(); ctx.fillStyle = '#07040a'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); } };
}

export async function config(caps) {
  const T = K.finder(caps);
  const tDis = T('disappear'), tDad = T('just like'), tThey = T("and they've"), t2033 = T('2033'), tCalled = T("it's called"), tToi = T('toi-1355'), t800 = T('about 800'),
    tSix = T('six times'), tWhips = T('whips'), tTwo = T('two days'), tSo = T('so how'), tVanish = T('vanish'), tDoesnt = T("it doesn't"), tWe = T('we find'), tCross = T('crossing'),
    tThis = T("and this one's"), tSlide = T('sliding'), tWhy = T("here's why"), tSpins = T('spins'), tBulge = T('bulges'), tTugs = T('that bulge'), tOrbit = T("planet's orbit"),
    tTip = T('tipping'), tLike = T('like a wobbling'), tTop = T('spinning top'), tEvery = T('every year'), tDrifts = T('drifts'), tEdge = T('to the edge'), tNow = T('right now'),
    tClip = T('clipping'), tMid = T('middle of'), tMiss = T('miss completely'), tOh = T('oh'), tFacing = T('facing'), t3000 = T('3,000'), tHotter = T('hotter'), tSome = T('some stars'),
    tSoIf = T('so if'), tSecrets = T('secrets'), tTick = T('ticking'), tEnd = caps[caps.length - 1].t1 + 0.4;
  const BOOM = tThey - 0.62;   // the vine boom lands right after "Just like my dad."
  BOXES.push(...[t800, tWhips - 0.2, tDoesnt, tCross + 0.2, tSpins + 0.2, tTugs, tNow - 0.2, tHotter].map((x) => +x.toFixed(3)));
  const shots = [];
  const sky = async (g = 0.5) => { const s = await E.starfield(3000, g); return s; };

  // A. Hook: the giant crossing in front of its blazing white star; punch-zoom on the vine boom
  shots.push({ t0: 0, t1: tThey - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = K.cam(36, 0.05, 6000); scene.add(await sky(0.45));
    const S = aStar(9); S.position.set(-6, -15, -40); scene.add(S);
    const G = await hotGiant(1.6); scene.add(G);
    return { scene, camera: c, bloom: [0.85, 0.55, 0.55], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur);
        const punch = t > BOOM ? 1 + 0.16 * Math.exp(-(t - BOOM) * 2.2) * (t - BOOM < 0.08 ? (t - BOOM) / 0.08 : 1) : 1;
        const shake = t > BOOM && t < BOOM + 0.35 ? (1 - (t - BOOM) / 0.35) * 0.12 : 0;
        c.position.set(lerp(0.8, 0.2, k) + Math.sin(t * 90) * shake, lerp(1.4, 1.0, k) + Math.cos(t * 77) * shake, 9); c.fov = 36 / punch; c.updateProjectionMatrix(); c.lookAt(-1.2, -2.2, -10);
        G.position.set(lerp(1.5, -1.4, k), lerp(-1.0, -1.9, k), -3); G.rotation.y = lt * 0.05; S.userData.uni.t.value = lt;
        const L = S.position.clone().sub(G.position).normalize(); G.userData.uni.L1.value.copy(L); G.userData.glow.uniforms.L.value.copy(L); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'ABOUT TO DISAPPEAR', W / 2, 1150, { size: 100, color: GOLD, alpha: ramp(t, tDis - 0.05, tDis + 0.15) * (1 - ramp(t, tDad - 0.15, tDad)), pop: pop(t, tDis), glow: GLOW });
        credit(ctx, 'Illustration · TOI-1355 b and its star'); } };
  } });

  // B. Until 2033: a countdown over the wide system
  shots.push({ t0: tThey - 0.1, t1: tCalled - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(38, 0.05, 6000); scene.add(await sky(0.5));
    const S = aStar(1.1); scene.add(S); const G = await hotGiant(0.34); scene.add(G);
    return { scene, camera: c, bloom: [0.85, 0.55, 0.55],
      update(lt, dur, t) { const k = ease(lt / dur); const a = 2.3 + lt * 0.35; c.position.set(Math.sin(0.4 + lt * 0.03) * 17, lerp(4, 2.5, k), Math.cos(0.4 + lt * 0.03) * 17); c.lookAt(0, -1.3, 0);
        G.position.set(Math.cos(a) * 3.0, 0, Math.sin(a) * 3.0); G.rotation.y = lt * 0.1; S.userData.uni.t.value = lt + 10;
        const L = G.position.clone().negate().normalize(); G.userData.uni.L1.value.copy(L); G.userData.glow.uniforms.L.value.copy(L); },
      overlay(ctx, lt, dur, t) {
        const yrs = Math.max(0, 2033 - Math.floor(lerp(2026, 2033, clamp((t - t2033 + 0.2) / 1.2))));
        bigText(ctx, 'UNTIL 2033', W / 2, 1110, { size: 130, color: GOLD, alpha: ramp(t, t2033 - 0.1, t2033 + 0.1), pop: pop(t, t2033 - 0.1), glow: GLOW });
        if (t > t2033 + 0.3) tag(ctx, 'to study it', W / 2, 1225, ramp(t, t2033 + 0.3, t2033 + 0.6), { size: 34 });
        void yrs; credit(ctx, 'Illustration'); } };
  } });

  // C. Who it is: name, distance, mass, a 2-day year (top-down orbit)
  shots.push({ t0: tCalled - 0.1, t1: tSo - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(40, 0.05, 6000); scene.add(await sky(0.45));
    const S = aStar(0.8); scene.add(S); const G = await hotGiant(0.3); scene.add(G);
    const e = 0.22, a = 2.5; const pts = []; for (let i = 0; i <= 256; i++) { const E_ = i / 256 * Math.PI * 2; pts.push(new THREE.Vector3(a * (Math.cos(E_) - e), 0, a * Math.sqrt(1 - e * e) * Math.sin(E_))); }
    const orbit = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xffd84d, dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: 0 })); orbit.computeLineDistances(); scene.add(orbit);
    const posAt = (M) => { let E_ = M; for (let i = 0; i < 6; i++) E_ = M + e * Math.sin(E_); return new THREE.Vector3(a * (Math.cos(E_) - e), 0, a * Math.sqrt(1 - e * e) * Math.sin(E_)); };
    return { scene, camera: c, bloom: [0.85, 0.55, 0.55],
      update(lt, dur, t) { const k = ease(lt / dur); const el = lerp(0.35, 1.05, ramp(t, tWhips - 0.6, tWhips + 0.8));
        c.position.set(Math.sin(0.6) * Math.cos(el) * 18, Math.sin(el) * 18, Math.cos(0.6) * Math.cos(el) * 18); c.lookAt(0, lerp(-1.4, -2.0, k), 0);
        const M = 1.5 + 0.4 * lt + 2.2 * Math.max(0, t - tWhips - 0.3); G.position.copy(posAt(M));
        orbit.material.opacity = 0.8 * ramp(t, tWhips - 0.3, tWhips + 0.3); S.userData.uni.t.value = lt + 20; G.rotation.y = lt * 0.2;
        const L = G.position.clone().negate().normalize(); G.userData.uni.L1.value.copy(L); G.userData.glow.uniforms.L.value.copy(L); },
      overlay(ctx, lt, dur, t) {
        const pg = project(G.position, c);
        if (t < tSix - 0.1) tag(ctx, 'TOI-1355 b', pg.x, pg.y - 80, ramp(t, tToi, tToi + 0.3), { size: 30 });
        bigText(ctx, 'TOI-1355 b', W / 2, 1110, { size: 126, color: GOLD, alpha: ramp(t, tToi - 0.1, tToi + 0.1) * (1 - ramp(t, tSix - 0.3, tSix - 0.1)), pop: pop(t, tToi - 0.1), glow: GLOW });
        tag(ctx, '~800 light-years away', W / 2, 1225, ramp(t, t800, t800 + 0.3) * (1 - ramp(t, tSix - 0.3, tSix - 0.1)), { size: 34 });
        bigText(ctx, "~6X JUPITER'S MASS", W / 2, 1110, { size: 96, color: GOLD, alpha: ramp(t, tSix, tSix + 0.2) * (1 - ramp(t, tTwo - 0.25, tTwo - 0.05)), pop: pop(t, tSix), glow: GLOW });
        tag(ctx, 'one orbit = just over 2 days', W / 2, 1225, ramp(t, tWhips - 0.2, tWhips + 0.1), { size: 34 });
        bigText(ctx, 'A 2-DAY YEAR', W / 2, 1110, { size: 120, color: GOLD, alpha: ramp(t, tTwo - 0.05, tTwo + 0.15), pop: pop(t, tTwo - 0.05), glow: GLOW });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // D. "So how does it vanish?" — it doesn't go anywhere (the planet stays, a ? hovers)
  shots.push({ t0: tSo - 0.1, t1: tWe - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(34, 0.05, 6000); scene.add(await sky(0.45));
    const S = aStar(14); S.position.set(-70, 25, 40); S.visible = false; scene.add(S); const G = await hotGiant(0.7); scene.add(G); G.userData.uni.C1.value.set(0.55, 0.57, 0.62); G.userData.glow.uniforms.k.value = 0.6;
    return { scene, camera: c, bloom: [0.5, 0.5, 0.75],
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(0, 0, lerp(10.5, 9.5, k)); c.lookAt(0, -0.35, 0); G.position.set(0, 0.3, 0); G.rotation.y = lt * 0.08; S.userData.uni.t.value = lt;
        const L = S.position.clone().sub(G.position).normalize(); G.userData.uni.L1.value.copy(L); G.userData.glow.uniforms.L.value.copy(L);
        const f = ramp(t, tVanish, tVanish + 0.5) * (1 - ramp(t, tDoesnt, tDoesnt + 0.4)); G.scale.setScalar(1 - 0.92 * f); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'VANISH?', W / 2, 1110, { size: 150, color: '#fff', alpha: ramp(t, tVanish - 0.1, tVanish + 0.1) * (1 - ramp(t, tDoesnt - 0.2, tDoesnt)), pop: pop(t, tVanish - 0.1) });
        tag(ctx, "it's not going anywhere", W / 2, 1225, ramp(t, tDoesnt, tDoesnt + 0.3), { size: 36, color: '#fff' });
        credit(ctx, 'Illustration'); } };
  } });

  // E. How we find it: a transit across the star's face + the brightness dip; then the path slides toward the edge
  shots.push({ t0: tWe - 0.1, t1: tWhy - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(36, 0.05, 6000); c.position.set(0, 0, 0); c.lookAt(0, 0, -1); scene.add(await sky(0.35));
    const X = transitView(c, W / 2, 760, 390, 60); scene.add(X.S, X.pl);
    const T0 = tWe - 0.1;
    let bNow = 0.85, xNow = -1.4;
    return { scene, camera: c, bloom: [0.55, 0.5, 0.82], exposure: 0.95,
      update(lt, dur, t) { X.S.userData.uni.t.value = lt; bNow = lerp(0.5, 0.95, ramp(t, tSlide - 0.2, tSlide + 1.2)); xNow = lerp(-1.35, 1.35, ((t - T0) % 3.2) / 3.2); X.place(xNow, bNow); },
      overlay(ctx, lt, dur, t) {
        const p0 = project(X.C, c), R = 390; X.draw(ctx, c);
        // ghost chords: where the crossing used to be
        const ac = ramp(t, tSlide - 0.3, tSlide + 0.2);
        for (const [b, a] of [[0.5, 0.25], [0.7, 0.45], [0.85, 0.7]]) { if (ac <= 0.01) break; const y = p0.y - b * R; const w = Math.sqrt(Math.max(0, 1 - b * b)) * R;
          ctx.save(); ctx.globalAlpha = ac * a; ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.setLineDash([8, 9]); ctx.beginPath(); ctx.moveTo(p0.x - w - 40, y); ctx.lineTo(p0.x + w + 40, y); ctx.stroke(); ctx.restore(); }
        // light curve below the star
        const gx0 = 120, gx1 = W - 120, gy = 1215, dip = 48; const aL = ramp(t, tCross, tCross + 0.4);
        if (aL > 0.01) { ctx.save(); ctx.globalAlpha = aL; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5; ctx.beginPath();
          for (let i = 0; i <= 200; i++) { const x = lerp(-1.5, 1.5, i / 200); if (x > xNow) break; const dx = Math.abs(x), half = Math.sqrt(Math.max(0, 1 - bNow * bNow)); const inT = clamp((half + 0.12 - dx) / 0.24);
            const px = lerp(gx0, gx1, i / 200), py = gy + dip * inT * (0.6 + 0.4 * (1 - bNow)); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
          ctx.stroke(); ctx.font = '700 24px Inter'; ctx.fillStyle = 'rgba(220,230,255,0.85)'; ctx.textAlign = 'left'; ctx.fillText("star's brightness", gx0, gy - 34); ctx.restore(); }
        tag(ctx, 'the transit method', W / 2, 330, ramp(t, tCross + 0.2, tCross + 0.5) * (1 - ramp(t, tThis - 0.3, tThis)), { size: 36, sub: 'a tiny dip each time it crosses' });
        bigText(ctx, 'SLIDING OFF THE EDGE', W / 2, 330, { size: 84, color: GOLD, alpha: ramp(t, tSlide - 0.1, tSlide + 0.1), pop: pop(t, tSlide - 0.1), glow: GLOW });
        credit(ctx, 'Illustration · path shift exaggerated'); } };
  } });

  // F. Why: the star spins so fast it bulges; the bulge tilts the orbit, which slowly swings around like a top
  shots.push({ t0: tWhy - 0.1, t1: tLike - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(38, 0.05, 6000); scene.add(await sky(0.4));
    const S = aStar(2.4); const sp = new THREE.Group(); sp.add(S); scene.add(sp); const G = await hotGiant(0.36); scene.add(G);
    const axis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, -4.2, 0), V(0, 4.2, 0)]), new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.2, gapSize: 0.14, transparent: true, opacity: 0.7 })); axis.computeLineDistances(); scene.add(axis);
    const ringPts = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; ringPts.push(V(Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4)); }
    const orb = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0 })); const op = new THREE.Group(); op.add(orb); scene.add(op);
    return { scene, camera: c, bloom: [0.85, 0.55, 0.55],
      update(lt, dur, t) { c.position.set(0, 3.2, 17); c.lookAt(0, -0.7, 0);
        const fl = ramp(t, tBulge - 0.2, tBulge + 0.6); S.scale.set(1 + 0.12 * fl, 1 - 0.14 * fl, 1 + 0.12 * fl); S.rotation.y = lt * lerp(0.6, 3.0, ramp(t, tSpins, tSpins + 0.5)); S.userData.uni.t.value = lt * 3;
        const ao = ramp(t, tOrbit - 0.3, tOrbit + 0.2); orb.material.opacity = 0.85 * ao;
        const tilt = 0.55; const prec = ramp(t, tTip - 0.3, tTip + 0.5) * (lt - (tTip - tWhy)) * 0.9; op.rotation.set(0, prec, 0); orb.rotation.set(tilt, 0, 0);
        const m = lt * 1.3; const local = V(Math.cos(m) * 5.4, 0, Math.sin(m) * 5.4).applyEuler(orb.rotation).applyEuler(op.rotation); G.position.copy(local); G.visible = ao > 0.05; G.rotation.y = lt * 0.2;
        const L = G.position.clone().negate().normalize(); G.userData.uni.L1.value.copy(L); G.userData.glow.uniforms.L.value.copy(L); },
      overlay(ctx, lt, dur, t) {
        const pc = project(V(0, 0, 0), c); const aB = ramp(t, tBulge, tBulge + 0.3);
        if (aB > 0.01) for (const sgn of [-1, 1]) { const x = pc.x + sgn * 260; E.line(ctx, { x: x - sgn * 10, y: pc.y }, { x: x + sgn * 90, y: pc.y }, { color: GOLD, width: 7, alpha: aB, prog: ease((t - tBulge) / 0.4) });
          ctx.save(); ctx.globalAlpha = aB; ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(x + sgn * 112, pc.y); ctx.lineTo(x + sgn * 84, pc.y - 18); ctx.lineTo(x + sgn * 84, pc.y + 18); ctx.closePath(); ctx.fill(); ctx.restore(); }
        tag(ctx, 'spins at least ~40X faster than our Sun', W / 2, 330, ramp(t, tSpins + 0.2, tSpins + 0.5) * (1 - ramp(t, tTugs - 0.3, tTugs)), { size: 32 });
        bigText(ctx, 'IT BULGES', W / 2, 1110, { size: 130, color: GOLD, alpha: ramp(t, tBulge - 0.05, tBulge + 0.15) * (1 - ramp(t, tTugs - 0.2, tTugs)), pop: pop(t, tBulge - 0.05), glow: GLOW });
        tag(ctx, "the bulge tugs on the planet's orbit", W / 2, 330, ramp(t, tTugs, tTugs + 0.3), { size: 32 });
        bigText(ctx, 'TIPPING THE ORBIT', W / 2, 1110, { size: 104, color: GOLD, alpha: ramp(t, tTip - 0.05, tTip + 0.15), pop: pop(t, tTip - 0.05), glow: GLOW });
        credit(ctx, 'Illustration · bulge exaggerated'); } };
  } });

  // G. Like a wobbling spinning top (Blender model on a table, precessing)
  shots.push({ t0: tLike - 0.1, t1: tEvery - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07080d); const c = K.cam(34, 0.02, 200);
    const top = await E.gltf('assets/spin_top.glb'); const spin = new THREE.Group(); spin.add(top); const tiltG = new THREE.Group(); tiltG.add(spin); const prec = new THREE.Group(); prec.add(tiltG); scene.add(prec);
    top.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const tableM = new THREE.MeshPhysicalMaterial({ color: 0x2a1a10, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 });
    const tex = document.createElement('canvas'); tex.width = 1024; tex.height = 1024; const x = tex.getContext('2d'); const r = E.rng(5);
    x.fillStyle = '#3b2617'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${20 + r() * 40},${10 + r() * 20},${5 + r() * 10},${0.25 + r() * 0.35})`; x.lineWidth = 1 + r() * 4; x.beginPath(); const y = r() * 1024; x.moveTo(0, y); for (let k = 0; k <= 16; k++) x.lineTo(k * 64, y + Math.sin(k * 0.7 + i) * 6 + (r() - 0.5) * 4); x.stroke(); }
    const wt = new THREE.CanvasTexture(tex); wt.colorSpace = THREE.SRGBColorSpace; wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(3, 3); tableM.map = wt;
    const table = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), tableM); scene.fog = new THREE.Fog(0x07080d, 5, 14); table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);
    const keyDir = V(-0.6, 1, 0.5).normalize(); scene.environment = spaceEnv(keyDir, { fill: 0.8 }); scene.environmentIntensity = 0.8;
    const key = new THREE.SpotLight(0xffe2c0, 60, 30, 0.5, 0.6); key.position.set(-3, 6, 3); key.target.position.set(0, 0.4, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; scene.add(key, key.target);
    const rim = new THREE.DirectionalLight(0x9fb8ff, 1.4); rim.position.set(3, 3, -4); scene.add(rim); scene.add(new THREE.HemisphereLight(0x8090b0, 0x140c06, 0.3));
    return { scene, camera: c, bloom: [0.4, 0.4, 0.9], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(2.4, 2.0, k), lerp(1.3, 1.1, k), lerp(4.6, 4.0, k)); c.lookAt(0, 0.75, 0);
        spin.rotation.y = lt * 22; tiltG.rotation.z = 0.22; prec.rotation.y = lt * 2.4; },
      overlay(ctx, lt, dur, t) { bigText(ctx, 'LIKE A SPINNING TOP', W / 2, 1110, { size: 100, color: GOLD, alpha: ramp(t, tTop - 0.3, tTop - 0.1), pop: pop(t, tTop - 0.3), glow: GLOW }); credit(ctx, 'Illustration'); } };
  } });

  // H. Year by year the path creeps to the edge: 2019 → 2024 → now → 2033, a miss
  shots.push({ t0: tEvery - 0.1, t1: tOh - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(36, 0.05, 6000); c.position.set(0, 0, 0); c.lookAt(0, 0, -1); scene.add(await sky(0.35));
    const X = transitView(c, W / 2, 900, 420, 60); scene.add(X.S, X.pl);
    // grazing-geometry values from the paper; the drawn spacing is exaggerated so the shift is visible
    const YRS = [[2019, 0.62, tDrifts - 0.2], [2022, 0.74, tDrifts + 0.4], [2024, 0.84, tEdge], [2026, 0.93, tNow], [2033, 1.13, tMid + 0.3]];
    let bNow = 0.62, xNow = 0;
    return { scene, camera: c, bloom: [0.55, 0.5, 0.82], exposure: 0.95,
      update(lt, dur, t) { X.S.userData.uni.t.value = lt; let cur = YRS[0]; for (const y of YRS) if (t >= y[2]) cur = y; bNow = cur[1]; xNow = lerp(-1.3, 1.3, ((t - cur[2]) % 1.6) / 1.6); X.place(xNow, bNow); },
      overlay(ctx, lt, dur, t) {
        const p0 = project(X.C, c), R = 420; X.draw(ctx, c);
        for (const [yr, b, ty] of YRS) { const a = ramp(t, ty, ty + 0.25); if (a <= 0.01) continue; const y = p0.y - b * R, miss = b > 1.08; const w = miss ? 0.55 * R : Math.sqrt(Math.max(0, 1 - b * b)) * R + 60;
          ctx.save(); ctx.globalAlpha = a * 0.9; ctx.strokeStyle = miss ? '#ff7a6a' : (yr === 2026 ? GOLD : 'rgba(255,216,77,0.7)'); ctx.lineWidth = 6; ctx.setLineDash([10, 9]); ctx.beginPath(); ctx.moveTo(p0.x - w, y); ctx.lineTo(p0.x + w, y); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '800 34px Inter'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = miss ? '#ff9a8a' : '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8; ctx.fillText(yr === 2026 ? 'now' : String(yr), p0.x + w + 14, y); ctx.restore(); }
        tag(ctx, 'each year: a little closer to the edge', W / 2, 330, ramp(t, tDrifts, tDrifts + 0.3) * (1 - ramp(t, tNow - 0.3, tNow - 0.1)), { size: 32 });
        bigText(ctx, 'BARELY CLIPPING IT', W / 2, 330, { size: 92, color: GOLD, alpha: ramp(t, tClip - 0.1, tClip + 0.1) * (1 - ramp(t, tMid - 0.2, tMid)), pop: pop(t, tClip - 0.1), glow: GLOW });
        tag(ctx, 'the crossing is already just a graze', W / 2, 1225, ramp(t, tNow - 0.2, tNow + 0.1) * (1 - ramp(t, tMid - 0.2, tMid)), { size: 30 });
        bigText(ctx, '2033: A MISS', W / 2, 330, { size: 120, color: '#ff8a7a', alpha: ramp(t, tMiss - 0.1, tMiss + 0.1), pop: pop(t, tMiss - 0.1), glow: 'rgba(255,110,90,0.45)' });
        credit(ctx, 'Illustration · shift exaggerated · data: Watanabe et al. 2026'); } };
  } });

  // I. The scorching day side
  shots.push({ t0: tOh - 0.1, t1: tSoIf - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(34, 0.05, 6000); scene.add(await sky(0.45));
    const S = aStar(16); S.position.set(-60, 8, 25); S.visible = false; scene.add(S); const G = await hotGiant(1.15); scene.add(G); G.userData.uni.C1.value.set(0.5, 0.52, 0.58);
    return { scene, camera: c, bloom: [0.55, 0.5, 0.7],
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(2.5, 1.8, k), lerp(0.6, 0.3, k), lerp(12.5, 11.0, k)); c.lookAt(0, -0.9, 0); G.rotation.y = lt * 0.06; S.userData.uni.t.value = lt;
        const L = S.position.clone().sub(G.position).normalize(); G.userData.uni.L1.value.copy(L); G.userData.glow.uniforms.L.value.copy(L); G.userData.glow.uniforms.k.value = lerp(0.8, 1.7, ramp(t, t3000 - 0.4, t3000 + 0.5)); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'the side facing its star', W / 2, 330, ramp(t, tFacing - 0.2, tFacing + 0.1), { size: 34 });
        bigText(ctx, 'OVER 3,000°C', W / 2, 1110, { size: 124, color: '#FF9A5A', alpha: ramp(t, t3000 - 0.1, t3000 + 0.1), pop: pop(t, t3000 - 0.1), glow: 'rgba(255,120,60,0.55)' });
        tag(ctx, 'hotter than the surface of some red dwarf stars', W / 2, 1225, ramp(t, tHotter, tHotter + 0.3), { size: 30 });
        credit(ctx, 'Illustration'); } };
  } });

  // J. Ending: the last grazing crossings; the clock is ticking
  shots.push({ t0: tSoIf - 0.1, t1: tEnd, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(36, 0.05, 6000); c.position.set(0, 0, 0); c.lookAt(0, 0, -1); scene.add(await sky(0.35));
    const X = transitView(c, W / 2, 900, 330, 60); scene.add(X.S, X.pl);
    return { scene, camera: c, bloom: [0.55, 0.5, 0.82], exposure: 0.95,
      update(lt, dur) { X.S.userData.uni.t.value = lt; X.place(lerp(-1.25, 0.6, lt / dur), 0.95); },
      overlay(ctx, lt, dur, t) {
        X.draw(ctx, c);
        // a ring clock counting down to 2033
        const cx = W / 2, cy = 300, r = 100, f = 1 - clamp(lt / dur) * 0.15;
        ctx.save(); ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
        ctx.strokeStyle = GOLD; ctx.shadowColor = GOLD; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + f * 0.93 * Math.PI * 2); ctx.stroke(); ctx.restore();
        bigText(ctx, '2033', cx, cy + 6, { size: 96, color: '#fff' });
        bigText(ctx, 'THE CLOCK IS TICKING', W / 2, 1265, { size: 94, color: GOLD, alpha: ramp(t, tTick - 0.6, tTick - 0.4), pop: pop(t, tTick - 0.6), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'This planet is about\nto *disappear*', xfade: 0.3 };
}
