import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import * as D from './dec9b_kit.js';
import { glowSprite, galaxyPoints } from './bh_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank } = K;
export const CAPS = 'bh_pair';

// "Two giant black holes, only 570 light-years apart" (Dec 16 batch). MG B2016+112, Chandra release Dec 9 2026:
// seen ~2 billion years after the Big Bang; 2021 analysis: second X-ray source maybe a lensed jet; deeper data: a second, gas-hidden
// supermassive black hole; 570 ly apart (smallest separation of any confirmed pair at that distance); lensed by a foreground galaxy;
// each >= 10 million Suns; not yet bound, may merge in ~2 billion years.
const BOXES = [0];
const IMC = 'NASA/CXC/SAO';
const XCR = 'Real image · X-ray: NASA/CXC/SAO/D. Schwartz et al.; IR: NASA/ESA/STScI/Univ. of Arizona';
const CCR = 'Artist\'s concept: NASA/CXC/SAO/M. Weiss · inset: NASA/CXC/SAO/D. Schwartz et al.';

const NOISE = `float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
  float fbm(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }`;

// swirling accretion disk (hot inner edge, Doppler-bright side, spiral turbulence)
export function disk(r0, r1, { hue = [1.0, 0.62, 0.25], gain = 1.6 } = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: 1 }, g: { value: gain }, hue: { value: new THREE.Vector3(...hue) } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float t, a, g; uniform vec3 hue; varying vec2 vP; ${NOISE}
      void main(){ float r = length(vP); float ang = atan(vP.y, vP.x);
        float x = (r - ${r0.toFixed(3)})/(${(r1 - r0).toFixed(3)});
        float k = smoothstep(0.0, 0.05, x) * (1.0 - smoothstep(0.55, 1.0, x));
        float sw = fbm(vec3(cos(ang - t*0.9/(0.3+x))*r*1.6, sin(ang - t*0.9/(0.3+x))*r*1.6, r*0.8));
        float bands = 0.55 + 0.45*sin(r*14.0 - ang*2.0 + sw*6.0);
        float hot = pow(clamp(1.0 - x, 0.0, 1.0), 2.2);
        float dop = 0.65 + 0.55*sin(ang);
        vec3 c = mix(hue, vec3(1.0, 0.95, 0.85), hot) * (0.35 + hot*1.8) * (0.55 + 0.7*sw) * bands * dop;
        gl_FragColor = vec4(c*k*a*g, k*a); }`,
  });
  return new THREE.Mesh(new THREE.RingGeometry(r0, r1, 256, 16), m);
}
export function jet(len, r0, r1, color = new THREE.Color(0.55, 0.72, 1.0)) {
  const geo = new THREE.CylinderGeometry(r1, r0, len, 48, 64, true); geo.translate(0, len / 2, 0);
  const m = new THREE.ShaderMaterial({
    uniforms: { c: { value: color }, t: { value: 0 }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = position.y/${len.toFixed(2)}; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 c; uniform float t, k; varying float vY; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 2.2); float along = pow(clamp(1.0-vY, 0.0, 1.0), 1.5) * smoothstep(0.0, 0.03, vY);
        float knots = 0.7 + 0.3*sin(vY*70.0 - t*5.0); gl_FragColor = vec4(c*f*along*knots*k*1.8, 1.0); }`,
  });
  return new THREE.Mesh(geo, m);
}
// thick, lumpy dust/gas cocoon (hides the second black hole)
function cocoon(R) {
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float t, a; varying vec3 vP; varying vec3 vN; varying vec3 vV; ${NOISE}
      void main(){ float n = fbm(vP*2.2 + vec3(t*0.05, 0.0, t*0.03)); float rim = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 1.5);
        vec3 c = mix(vec3(0.22,0.07,0.04), vec3(0.85,0.32,0.16), smoothstep(0.45, 0.8, n)) * (0.6 + rim*0.6);
        float al = clamp(0.15 + 0.75*smoothstep(0.35, 0.8, n), 0.0, 1.0) * (1.0 - rim*0.85) * a; gl_FragColor = vec4(c, al); }`,
  });
  return new THREE.Mesh(new THREE.TorusGeometry(R, R * 0.42, 64, 128), m);
}
// a black hole with disk, glow and optional jets / dust
export function blackHole({ size = 1, hue, jets = false, dust = false } = {}) {
  const g = new THREE.Group();
  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.42 * size, 64, 48), new THREE.MeshBasicMaterial({ color: 0x000000 })); g.add(hole);
  const d = disk(0.55 * size, 2.6 * size, { hue }); d.rotation.x = -Math.PI / 2 + 0.18; g.add(d);
  const ring = glowSprite(1.6 * size, 'rgba(255,240,215,0.9)', 'rgba(255,170,90,0.25)'); g.add(ring);
  const halo = glowSprite(6.5 * size, 'rgba(255,200,150,0.25)', 'rgba(255,140,80,0.06)'); g.add(halo);
  let jA = null, jB = null;
  if (jets) { jA = jet(7 * size, 0.02 * size, 0.26 * size); jB = jet(7 * size, 0.02 * size, 0.26 * size); jB.rotation.z = Math.PI; const jg = new THREE.Group(); jg.add(jA, jB); jg.rotation.z = 0.18; g.add(jg); }
  let co = null; if (dust) { co = cocoon(1.9 * size); co.rotation.x = Math.PI / 2 - 0.25; g.add(co); }
  g.userData = { d, ring, halo, jA, jB, co, hole };
  g.userData.tick = (t) => { d.material.uniforms.t.value = t; if (jA) jA.material.uniforms.t.value = jB.material.uniforms.t.value = t; if (co) co.material.uniforms.t.value = t; };
  return g;
}

export async function config(caps) {
  const T = K.finder(caps);
  const tTurns = T('turns out'), tSecond = T('second black'), tSys = T('this system'), tMG = T('mg'), tSeeing = T("we're seeing"), t2b = T('2', T('only about')),
    tBack = T('back in'), tChandra = T("nasa's chandra"), tSpotted = T('spotted'), tOne = T('one was'), tOther = T('the other'), tJet = T('a jet blasting'),
    tKept = T('but chandra'), tDeeper = T('and the deeper'), tAnother = T('explained by'), tSuper = T('supermassive'), tHidden = T('hidden behind'),
    tOnly = T("and they're"), t570 = T('570'), tClosest = T("that's the closest"), tFar = T('far back'), tHow = T('so how'), tGalaxy = T('a galaxy'), tMag = T('like a giant'),
    tBend = T('bending'), tBigger = T('and it gets'), tEach = T('each one'), t10 = T('10'), tMerge = T('and if they'), tMerge2 = T('they could'), t2by = T('2 billion', T('in about')),
    tFollow = T('follow'), tEnd = caps[caps.length - 1].t1 + 0.6;
  BOXES.push(...[tMG, tChandra, tHidden, tGalaxy, tEach].map((x) => +x.toFixed(3)));
  const IM = {};
  for (const [k, f] of [['real', 'tex/real/bhpair_chandra.jpg'], ['concept', 'tex/real/bhpair_concept.jpg']]) { try { if ((await fetch(f, { method: 'HEAD' })).ok) IM[k] = await E.img(f); } catch (e) {} }
  const shots = [];

  const space = async (fov = 40) => { const { scene, c } = await D.space({ fov, stars: 0.5 }); return { scene, c }; };
  const pair = async (scene) => {
    const A = blackHole({ size: 1, hue: [1.0, 0.6, 0.22], jets: true }); const B = blackHole({ size: 0.9, hue: [1.0, 0.55, 0.3], dust: true });
    scene.add(A, B); return { A, B };
  };

  // A. Hook: what looked like a jet... is a second black hole
  shots.push({ t0: 0, t1: tSys - 0.1, build: async () => {
    const { scene, c } = await space(36); const { A, B } = await pair(scene);
    return { scene, camera: c, bloom: [0.9, 0.55, 0.55], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); A.userData.tick(lt); B.userData.tick(lt);
        const rev = ease(clamp((t - tTurns + 0.2) / 1.6));
        A.position.set(lerp(0, -2.6, rev), lerp(-1.5, -0.4, rev), 0); B.position.set(lerp(1.0, 2.8, rev), lerp(6.0, 1.6, rev), lerp(-1, 0, rev));
        B.scale.setScalar(lerp(0.01, 1, rev)); B.userData.co.material.uniforms.a.value = 0.55;
        A.userData.jA.material.uniforms.k.value = lerp(1.0, 0.45, rev); A.userData.jB.material.uniforms.k.value = lerp(1.0, 0.45, rev);
        c.position.set(lerp(-2, 1, k), lerp(2, 3, k), lerp(36, 32, k)); c.lookAt(0, 0.6, 0); },
      overlay(ctx, lt, dur, t) {
        const pa = project(new THREE.Vector3(0.9, 4.5, 0), c);
        tag(ctx, 'a jet?', W / 2 + 150, 820, ramp(t, 1.0, 1.3) * (1 - ramp(t, tTurns - 0.3, tTurns)), { size: 38 });
        bigText(ctx, 'SECOND BLACK HOLE', W / 2, 1150, { size: 100, color: GOLD, alpha: ramp(t, tSecond - 0.1, tSecond + 0.1), pop: pop(t, tSecond - 0.1), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // B. The real system: MG B2016+112 in X-ray (purple) + infrared, seen when the universe was ~2 billion years old
  shots.push({ t0: tSys - 0.1, t1: tBack - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur);
      const r = K.photoCard(IM.real, ctx, k, { y: 780, w: 1000, z0: 1.0, z1: 1.06 });
      tag(ctx, 'MG B2016+112', W / 2, 330, ramp(t, tMG, tMG + 0.3), { size: 46, pop: pop(t, tMG), sub: 'X-ray (purple) + infrared' });
      bigText(ctx, '2 BILLION YEARS', W / 2, 1200, { size: 110, color: GOLD, alpha: ramp(t, t2b - 0.1, t2b + 0.1), pop: pop(t, t2b - 0.1), glow: GLOW });
      tag(ctx, 'after the Big Bang', W / 2, 1560, ramp(t, t2b + 0.4, t2b + 0.7), { size: 36 });
      credit(ctx, XCR); } }) });

  // C. 2021: Chandra spots two X-ray sources — a known giant black hole, and maybe a jet
  shots.push({ t0: tBack - 0.1, t1: tKept - 0.1, build: async () => {
    const { scene, c } = await space(38); const { A, B } = await pair(scene);
    const fog = glowSprite(7, 'rgba(120,150,255,0.35)', 'rgba(80,90,200,0.08)'); scene.add(fog);
    return { scene, camera: c, bloom: [0.85, 0.55, 0.55], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); A.userData.tick(lt); B.userData.tick(lt);
        A.position.set(-2.4, -1.0, 0); B.position.set(2.6, 1.9, 0); B.scale.setScalar(1);
        const hid = 1 - ramp(t, tOther, tJet + 0.5) * 0.0; B.userData.co.material.uniforms.a.value = 1.0; B.userData.d.material.uniforms.a.value = 0.15; B.userData.halo.material.opacity = 0.35;
        fog.position.copy(B.position);
        c.position.set(lerp(1, -1, k), lerp(3, 2, k), lerp(36, 32, k)); c.lookAt(0, 0.3, 0); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '2021', W / 2, 1150, { size: 160, color: GOLD, alpha: ramp(t, tBack, tBack + 0.2) * (1 - ramp(t, tChandra - 0.2, tChandra)), pop: pop(t, tBack), glow: GLOW });
        tag(ctx, "NASA's Chandra X-ray Observatory", W / 2, 470, ramp(t, tChandra, tChandra + 0.3) * (1 - ramp(t, tOne - 0.3, tOne)), { size: 40, pop: pop(t, tChandra) });
        const pa = project(A.position, c), pb = project(B.position, c);
        K.ring(ctx, pa, 120, ramp(t, tSpotted, tSpotted + 0.3), '#9fd0ff', [12, 9]); K.ring(ctx, pb, 120, ramp(t, tSpotted + 0.3, tSpotted + 0.6), '#9fd0ff', [12, 9]);
        tag(ctx, 'known giant black hole', pa.x, pa.y + 170, ramp(t, tOne, tOne + 0.3), { size: 32, pop: pop(t, tOne) });
        tag(ctx, 'a magnified jet?', pb.x, pb.y - 170, ramp(t, tOther, tOther + 0.3), { size: 32, pop: pop(t, tOther) });
        credit(ctx, 'Illustration'); } };
  } });

  // D. Deeper data: only a second supermassive black hole, wrapped in thick gas, explains it
  shots.push({ t0: tKept - 0.1, t1: tOnly - 0.1, build: async () => {
    const { scene, c } = await space(34); const B = blackHole({ size: 1.2, hue: [1.0, 0.58, 0.26], dust: true }); scene.add(B);
    const key = new THREE.PointLight(0xffc890, 30, 0, 2); scene.add(key);
    return { scene, camera: c, bloom: [0.9, 0.55, 0.5], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); B.userData.tick(lt);
        const peel = ramp(t, tAnother, tSuper + 0.5) * (1 - ramp(t, tHidden, tHidden + 1.2) * 0.7);
        B.userData.co.material.uniforms.a.value = lerp(1.0, 0.35, peel); B.userData.d.material.uniforms.a.value = lerp(0.25, 1.0, peel);
        const a = 0.5 + lt * 0.08; c.position.set(Math.sin(a) * lerp(26, 19, k), lerp(5, 3.5, k), Math.cos(a) * lerp(26, 19, k)); c.lookAt(0, 0.2, 0); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'KEPT LOOKING', W / 2, 1150, { size: 130, color: '#fff', alpha: ramp(t, tKept + 0.2, tKept + 0.4) * (1 - ramp(t, tAnother - 0.3, tAnother - 0.1)), pop: pop(t, tKept + 0.2) });
        bigText(ctx, 'SUPERMASSIVE', W / 2, 1150, { size: 130, color: GOLD, alpha: ramp(t, tSuper - 0.1, tSuper + 0.1) * (1 - ramp(t, tHidden - 0.3, tHidden - 0.1)), pop: pop(t, tSuper - 0.1), glow: GLOW });
        tag(ctx, 'hidden behind thick gas', W / 2, 470, ramp(t, tHidden, tHidden + 0.3), { size: 42, pop: pop(t, tHidden) });
        bigText(ctx, 'HIDDEN', W / 2, 1150, { size: 140, color: GOLD, alpha: ramp(t, tHidden + 0.1, tHidden + 0.3), pop: pop(t, tHidden + 0.1), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // E. NASA's artist's concept: two gas-wrapped black holes, 570 light-years apart; the closest confirmed pair that early
  // black-hole centres in the full NASA graphic (2400x1600 px version)
  shots.push({ t0: tOnly - 0.1, t1: tHow - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) { const k = ease(lt / dur); const r = K.photoCard(IM.concept, ctx, k, { y: 700, w: 1020, z0: 1.0, z1: 1.05 });
      const sx = r.w / IM.concept.width; const pa = { x: r.x0 + 810 * sx, y: r.y0 + 940 * sx }, pb = { x: r.x0 + 1770 * sx, y: r.y0 + 390 * sx };
      const la = ramp(t, t570 - 0.3, t570 + 0.1); if (la > 0) { E.line(ctx, pa, pb, { color: GOLD, width: 6, alpha: la, prog: ease((t - t570 + 0.3) / 0.7) }); E.dot(ctx, pa, { r: 10, alpha: la }); E.dot(ctx, pb, { r: 10, alpha: la }); }
      bigText(ctx, '570 LIGHT-YEARS', W / 2, 1180, { size: 110, color: GOLD, alpha: la * (1 - ramp(t, tClosest - 0.3, tClosest - 0.1)), pop: pop(t, t570 - 0.1), glow: GLOW });
      bigText(ctx, 'CLOSEST PAIR', W / 2, 1180, { size: 130, color: '#fff', alpha: ramp(t, tClosest - 0.1, tClosest + 0.1), pop: pop(t, tClosest - 0.1) });
      tag(ctx, 'ever confirmed that far back in time', W / 2, 1560, ramp(t, tFar - 0.4, tFar - 0.1), { size: 34 });
      credit(ctx, CCR); } }) });

  // F. Gravitational lensing: a foreground galaxy acts like a magnifying glass (vertical layout: pair on top, galaxy middle, Earth bottom)
  shots.push({ t0: tHow - 0.1, t1: tBigger - 0.1, build: async () => {
    const { scene, c } = await space(40);
    const gal = galaxyPoints({ kind: 'spiral', N: 70000, R: 4.2, size: 0.1, seed: 4 }); gal.rotation.set(0.9, 0, 0.2); scene.add(gal);
    const gcore = glowSprite(2.2, 'rgba(255,235,200,0.9)', 'rgba(255,200,140,0.2)'); scene.add(gcore);
    const src = new THREE.Group(); const A = blackHole({ size: 0.28, hue: [1.0, 0.6, 0.22] }), B = blackHole({ size: 0.25, hue: [1.0, 0.55, 0.3] }); A.position.set(-0.7, 0, 0); B.position.set(0.7, 0.15, 0); src.add(A, B); src.position.set(0, 11, -2); scene.add(src);
    const earth = await E.earth({ radius: 1.1 }); earth.position.set(0, -10.5, 2); earth.userData.uni.sunDir.value.set(-1, 0.5, 0.6).normalize(); scene.add(earth);
    return { scene, camera: c, bloom: [0.85, 0.55, 0.5], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); A.userData.tick(lt); B.userData.tick(lt); gal.rotation.z = 0.2 + lt * 0.03;
        c.position.set(lerp(6, 3, k), 0, lerp(42, 40, k)); c.lookAt(0, 0, 0); },
      overlay(ctx, lt, dur, t) {
        const ps = project(src.position, c), pe = project(earth.position, c), pg = project(V(0, 0, 0), c);
        const ra = ramp(t, tMag - 0.4, tMag + 0.4);
        for (const off of [-1, 1]) { const side = { x: pg.x + off * 330, y: pg.y };
          ctx.save(); ctx.globalAlpha = ra; ctx.strokeStyle = 'rgba(160,200,255,0.95)'; ctx.lineWidth = 5; ctx.shadowColor = 'rgba(160,200,255,0.9)'; ctx.shadowBlur = 14; ctx.setLineDash([2, 0]);
          const pr = clamp((t - tMag + 0.4) / 1.4); ctx.beginPath(); ctx.moveTo(ps.x, ps.y + 40);
          ctx.bezierCurveTo(ps.x + off * 120, ps.y + 200, side.x, side.y - 260, side.x, side.y);
          ctx.bezierCurveTo(side.x, side.y + 260, pe.x + off * 120, pe.y - 200, pe.x, pe.y - 60); ctx.stroke(); ctx.restore(); }
        const ba = ramp(t, tBend, tBend + 0.4); if (ba > 0) for (const off of [-1, 1]) { ctx.save(); ctx.globalAlpha = ba; const g = ctx.createRadialGradient(pg.x + off * 330, pg.y, 0, pg.x + off * 330, pg.y, 70); g.addColorStop(0, 'rgba(200,225,255,0.9)'); g.addColorStop(1, 'rgba(160,200,255,0)'); ctx.fillStyle = g; ctx.fillRect(pg.x + off * 330 - 70, pg.y - 70, 140, 140); ctx.restore(); }
        tag(ctx, 'the black hole pair', ps.x, ps.y - 90, ramp(t, tHow + 0.3, tHow + 0.6), { size: 30 });
        tag(ctx, 'a galaxy in between', pg.x, pg.y - 290, ramp(t, tGalaxy, tGalaxy + 0.3), { size: 36, pop: pop(t, tGalaxy) });
        tag(ctx, 'Earth', pe.x, pe.y + 90, ramp(t, tGalaxy + 0.6, tGalaxy + 0.9), { size: 30 });
        bigText(ctx, 'MAGNIFYING GLASS', W / 2, 1150, { size: 104, color: GOLD, alpha: ramp(t, tMag + 0.2, tMag + 0.4) * (1 - ramp(t, tBend - 0.3, tBend - 0.1)), pop: pop(t, tMag + 0.2), glow: GLOW });
        bigText(ctx, 'BENT & BOOSTED', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tBend - 0.1, tBend + 0.1), pop: pop(t, tBend - 0.1), glow: GLOW });
        credit(ctx, 'Illustration · gravitational lensing, not to scale'); } };
  } });

  // G. Each at least 10 million Suns; if they keep closing in, they could merge in ~2 billion years
  shots.push({ t0: tBigger - 0.1, t1: tFollow - 0.1, build: async () => {
    const { scene, c } = await space(36); const { A, B } = await pair(scene); B.userData.co.material.uniforms.a.value = 0.4;
    return { scene, camera: c, bloom: [0.9, 0.55, 0.5], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); A.userData.tick(lt); B.userData.tick(lt);
        const m = ease(clamp((t - tMerge2) / (t2by - tMerge2 + 0.6))); const r = lerp(3.2, 1.1, m), ang = lt * lerp(0.25, 1.6, m);
        A.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r); B.position.set(-Math.cos(ang) * r, 0.2, -Math.sin(ang) * r);
        c.position.set(0, lerp(9, 12, k), lerp(32, 27, k)); c.lookAt(0, 0, 0); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '10 MILLION SUNS', W / 2, 1150, { size: 110, color: GOLD, alpha: ramp(t, t10 - 0.1, t10 + 0.1) * (1 - ramp(t, tMerge - 0.3, tMerge - 0.1)), pop: pop(t, t10 - 0.1), glow: GLOW });
        tag(ctx, 'each one, at least', W / 2, 470, ramp(t, tEach, tEach + 0.3) * (1 - ramp(t, tMerge - 0.3, tMerge - 0.1)), { size: 40, pop: pop(t, tEach) });
        bigText(ctx, 'MERGE', W / 2, 1150, { size: 150, color: '#fff', alpha: ramp(t, tMerge2 + 0.5, tMerge2 + 0.7) * (1 - ramp(t, t2by - 0.3, t2by - 0.1)), pop: pop(t, tMerge2 + 0.5) });
        bigText(ctx, '~2 BILLION YEARS', W / 2, 1150, { size: 104, color: GOLD, alpha: ramp(t, t2by - 0.1, t2by + 0.1), pop: pop(t, t2by - 0.1), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  // H. Outro: the pair circling
  shots.push({ t0: tFollow - 0.1, t1: tEnd, build: async () => {
    const { scene, c } = await space(36); const { A, B } = await pair(scene); B.userData.co.material.uniforms.a.value = 0.45;
    return { scene, camera: c, bloom: [0.9, 0.55, 0.5], exposure: 1.05,
      update(lt, dur) { A.userData.tick(lt); B.userData.tick(lt); const ang = lt * 0.35; A.position.set(Math.cos(ang) * 2.8, 0, Math.sin(ang) * 2.8); B.position.set(-Math.cos(ang) * 2.8, 0.2, -Math.sin(ang) * 2.8);
        c.position.set(0, 8, lerp(32, 27, ease(lt / dur))); c.lookAt(0, 0, 0); },
      overlay(ctx, lt, dur, t) { bigText(ctx, 'THE NEXT PAIR?', W / 2, 1150, { size: 120, color: GOLD, alpha: ramp(t, tFollow + 0.8, tFollow + 1.0), pop: pop(t, tFollow + 0.8), glow: GLOW }); credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'It wasn\'t a jet.\nIt was a *second black hole*', xfade: 0.3 };
}
