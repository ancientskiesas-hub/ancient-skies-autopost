import * as E from '../engine.js';
import { at } from './common.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'closest_black_hole';

// ---------- gravitational-lensing sky (dormant black hole: no disk, just bent starlight) ----------
async function lensSky() {
  const sky = await E.tex('tex/night_sky.png');
  const uni = { sky: { value: sky }, bh: { value: new THREE.Vector3(0, 0, -1) }, thE: { value: 0.12 }, shadow: { value: 0.05 }, lens: { value: 1 }, gain: { value: 1.0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: uni, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform sampler2D sky; uniform vec3 bh; uniform float thE, shadow, lens, gain; varying vec3 vW;
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      vec3 stars(vec3 d){
        vec3 c = vec3(0.0);
        for(int L=0; L<2; L++){
          float sc = L==0 ? 140.0 : 360.0;
          vec3 p = d*sc; vec3 cell = floor(p);
          for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) for(int k=-1;k<=1;k++){
            vec3 cc = cell+vec3(i,j,k); float h = h3(cc);
            float th = L==0 ? 0.975 : 0.955;
            if(h>th){
              vec3 sp = cc+vec3(h3(cc+1.3),h3(cc+2.7),h3(cc+5.1));
              vec3 sd = normalize(sp); float a = acos(clamp(dot(sd,d),-1.,1.))*sc;
              float b = (h-th)/(1.0-th); float sz = L==0 ? 0.05 : 0.035;
              vec3 tint = mix(vec3(0.75,0.85,1.0), vec3(1.0,0.85,0.65), h3(cc+9.0));
              c += tint * (exp(-a*a/(sz*sz)) * (L==0 ? 4.0 : 1.4) + exp(-a/(sz*3.))*0.10) * b;
            }
          }
        }
        return c;
      }
      vec3 skyAt(vec3 s){
        vec2 uv = vec2(atan(s.z, s.x)/6.2831853+0.5, asin(clamp(s.y,-1.,1.))/3.14159265+0.5);
        vec3 col = pow(texture2D(sky, uv).rgb, vec3(2.2))*0.9;
        return col + stars(s);
      }
      void main(){
        vec3 v = normalize(vW - cameraPosition);
        vec3 c = normalize(bh);
        float th = acos(clamp(dot(v,c),-1.,1.));
        vec3 col;
        if(lens < 0.5 || th > thE*12.0){ col = skyAt(v); }
        else {
          vec3 ax = cross(c, v); float sl = length(ax);
          vec3 perp = sl > 1e-6 ? normalize(cross(ax/sl, c)) : vec3(0,1,0);
          float beta = th - thE*thE/max(th,1e-4);
          vec3 s = normalize(c*cos(beta) + perp*sin(beta));
          float mag = clamp(abs(th*th*th*th/(th*th*th*th - thE*thE*thE*thE+1e-6)), 1.0, 6.0);
          col = skyAt(s) * mix(1.0, mag, 0.35);
          // ring glow of piled-up starlight + photon ring and shadow
          float ring = exp(-pow((th-thE)/(thE*0.10),2.0));
          col += vec3(0.55,0.65,1.0)*ring*0.10;
          float pr = exp(-pow((th-shadow*1.04)/(shadow*0.05),2.0));
          col += vec3(1.0,0.92,0.8)*pr*0.55;
          col *= smoothstep(shadow*0.98, shadow*1.03, th);
        }
        gl_FragColor = vec4(col*gain, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 96, 64), m);
  mesh.renderOrder = -20;
  return { mesh, uni };
}

function glowSprite(size, inner = 'rgba(255,255,255,1)', mid = 'rgba(170,200,255,0.5)') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, inner); g.addColorStop(0.08, inner); g.addColorStop(0.25, mid); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1); return s;
}

// Accretion disk (only used as a "what it is NOT doing" ghost)
function diskGhost(r0, r1) {
  const m = new THREE.ShaderMaterial({
    uniforms: { a: { value: 1 }, t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float a, t; varying vec2 vP;
      void main(){ float r = length(vP); float ang = atan(vP.y,vP.x);
        float k = smoothstep(${r0.toFixed(3)}, ${(r0 * 1.15).toFixed(3)}, r) * (1.0 - smoothstep(${(r1 * 0.6).toFixed(3)}, ${r1.toFixed(3)}, r));
        float sw = 0.6 + 0.4*sin(ang*3.0 - r*9.0 + t*2.0) * sin(ang*7.0 + r*4.0 - t);
        vec3 c = mix(vec3(1.0,0.55,0.18), vec3(1.0,0.9,0.7), smoothstep(${(r1 * 0.7).toFixed(3)}, ${r0.toFixed(3)}, r));
        gl_FragColor = vec4(c*k*sw*a*1.6, k*a); }`,
  });
  return new THREE.Mesh(new THREE.RingGeometry(r0, r1, 256, 8), m);
}

function baseScene(fov = 40) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const cam = new THREE.PerspectiveCamera(fov, E.W / E.H, 0.01, 2000);
  return { scene, cam };
}

function tag(ctx, text, x, y, a, opt = {}) { label(ctx, text, x, y, { size: 40, alpha: a, ...opt }); }

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const tWorry = T("don't worry"), tNoDanger = T("it's no danger"), tUntil = T('until this week'), tBH1 = T('gaia bh1'), t1560 = T('1,560'),
    tNew = T('this new one'), tBH21 = T('bh21'), tHalf = T('half that'), tNobody = T('and nobody'), tDormant = T("it's dormant"), tFeed = T('not feeding'), tGlow = T('glow.'),
    tESA = T("esa's gaia"), tWatch = T('found it by'), tWobble = T('wobble'), tPartner = T('and that partner'), tWD = T('white dwarf'), tFaint = T('the faint'),
    tPicture = T('so picture'), tTen = T('ten times'), tCircle = T('quietly circling'), tDead = T('dead star'), tAlone = T("it wasn't"), tData = T("gaia's new"), t23 = T('23'),
    tSleep = T('sleeping'), tSo = T('so yeah'), tChanged = T('changed'), tBet = T("and i wouldn't"), tEnd = caps[caps.length - 1].t1 + 0.3;
  const shots = [];

  // A. Hook: the dormant black hole bending the stars behind it
  shots.push({ t0: 0, t1: tWorry - 0.1, build: async () => {
    const { scene, cam } = baseScene(38);
    const L = await lensSky(); scene.add(L.mesh);
    L.uni.thE.value = 0.16; L.uni.shadow.value = 0.062;
    return { scene, camera: cam, bloom: [0.55, 0.45, 0.6],
      update(lt) {
        const a = lt * 0.035; cam.position.set(0, 0, 0);
        cam.lookAt(Math.sin(a) * 10 * 0.3, lerp(0.35, 0.05, ease(lt / 7)), -10);
        L.mesh.position.copy(cam.position);
        L.uni.bh.value.set(0.0, 0.0, -1).normalize();
        L.uni.thE.value = lerp(0.13, 0.17, ease(lt / 7));
        L.uni.shadow.value = L.uni.thE.value * 0.39;
      },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '650 LIGHT-YEARS', E.W / 2, 1110, { size: 104, color: '#FFD84D', alpha: ramp(t, 1.2, 1.5), pop: 0.9 + 0.1 * easeOut((t - 1.2) / 0.3), glow: 'rgba(255,200,80,0.5)' });
        tag(ctx, 'Gaia BH21: closest black hole known', E.W / 2, 1210, ramp(t, 3.4, 3.8), { size: 36 });
      } };
  } });

  // B. Way too far to matter: Earth up close, the black hole a speck far away
  shots.push({ t0: tWorry - 0.1, t1: tUntil - 0.1, build: async () => {
    const { scene, cam } = baseScene(40);
    const L = await lensSky(); scene.add(L.mesh);
    const earth = await E.earth({ radius: 1, hi: true }); scene.add(earth);
    const sunDir = new THREE.Vector3(-1, 0.25, 0.6).normalize();
    earth.userData.uni.sunDir.value.copy(sunDir);
    return { scene, camera: cam, bloom: [0.45, 0.4, 0.7],
      update(lt) {
        cam.position.set(lerp(-0.6, -0.45, ease(lt / 5)), lerp(-1.35, -1.25, ease(lt / 5)), lerp(3.3, 3.0, ease(lt / 5)));
        cam.lookAt(0.55, 0.35, 0);
        L.mesh.position.copy(cam.position);
        L.uni.bh.value.set(0.25, 0.62, -0.74).normalize();
        L.uni.thE.value = 0.028; L.uni.shadow.value = 0.011;
        earth.rotation.y = 2.4 + lt * 0.03;
      },
      overlay(ctx, lt, dur, t) {
        const p = project(cam.position.clone().add(new THREE.Vector3(0.25, 0.62, -0.74).normalize().multiplyScalar(400)), cam);
        const pe = { x: E.W * 0.36, y: E.H * 0.6 };
        const a = ramp(t, tWorry + 0.4, tWorry + 0.9);
        E.line(ctx, pe, p, { color: 'rgba(255,216,77,0.9)', width: 5, dash: [18, 16], alpha: a, prog: ease((t - tWorry - 0.4) / 1.2) });
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 34, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        tag(ctx, 'Gaia BH21', p.x, p.y + 80, a, { size: 36 });
        tag(ctx, 'Earth', pe.x, pe.y + 120, a, { size: 36 });
        tag(ctx, '650 light-years ≈ 6 quadrillion km', E.W / 2, 1110, ramp(t, tWorry + 1.4, tWorry + 1.8), { size: 38, sub: 'light from it set off around the 1300s' });
        label(ctx, 'NO DANGER', E.W / 2, 980, { size: 70, alpha: ramp(t, tNoDanger, tNoDanger + 0.25), color: '#7CFF8A', border: 'rgba(124,255,138,0.7)', pop: 0.85 + 0.15 * easeOut((t - tNoDanger) / 0.25) });
      } };
  } });

  // C. The record: old vs new, on a map of our stellar neighbourhood
  shots.push({ t0: tUntil - 0.1, t1: tNobody - 0.1, build: async () => {
    const { scene, cam } = baseScene(42);
    scene.add(await E.starfield(800, 0.35));
    const r = E.rng(7); const N = 2600; const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const rad = Math.sqrt(r()) * 2.6, a = r() * Math.PI * 2; pos.set([Math.cos(a) * rad, (r() - 0.5) * 0.12, Math.sin(a) * rad], i * 3); const w = 0.5 + r() * 0.5; const warm = r(); col.set([w, w * (0.85 + 0.15 * warm), w * (1.05 - 0.35 * warm)], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const sprite = glowSprite(64).material.map;
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.035, map: sprite, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    const sun = glowSprite(0.28, 'rgba(255,250,230,1)', 'rgba(255,210,120,0.55)'); scene.add(sun);
    const ringMat = (c) => new THREE.LineDashedMaterial({ color: c, dashSize: 0.05, gapSize: 0.035, transparent: true });
    const circle = (rad, c) => { const pts = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * rad, 0, Math.sin(a) * rad)); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat(c)); l.computeLineDistances(); return l; };
    const r1 = circle(1.56, 0xff7a7a), r2 = circle(0.65, 0xffd84d); scene.add(r1, r2);
    const p1 = new THREE.Vector3(Math.cos(-1.25) * 1.56, 0, Math.sin(-1.25) * 1.56), p2 = new THREE.Vector3(Math.cos(-2.1) * 0.65, 0, Math.sin(-2.1) * 0.65);
    const m1 = glowSprite(0.22, 'rgba(10,10,14,1)', 'rgba(255,120,120,0.45)'), m2 = glowSprite(0.22, 'rgba(10,10,14,1)', 'rgba(255,216,77,0.55)');
    m1.material.blending = m2.material.blending = THREE.NormalBlending; m1.position.copy(p1); m2.position.copy(p2); scene.add(m1, m2);
    return { scene, camera: cam, bloom: [0.5, 0.4, 0.6],
      update(lt, dur) {
        const k = ease(lt / dur); cam.position.set(lerp(0.2, -0.1, k), lerp(4.6, 4.0, k), lerp(2.4, 2.1, k)); cam.lookAt(0, 0, -0.55);
        r1.material.opacity = ramp(lt + tUntil, tBH1, tBH1 + 0.4); m1.material.opacity = r1.material.opacity;
        r2.material.opacity = ramp(lt + tUntil, tBH21, tBH21 + 0.4); m2.material.opacity = r2.material.opacity;
        m1.scale.setScalar(0.22 * (0.8 + 0.2 * easeOut((lt + tUntil - tBH1) / 0.4))); m2.scale.setScalar(0.22 * (0.8 + 0.2 * easeOut((lt + tUntil - tBH21) / 0.4)));
      },
      overlay(ctx, lt, dur, t) {
        const ps = project(new THREE.Vector3(0, 0, 0), cam), q1 = project(p1, cam), q2 = project(p2, cam);
        tag(ctx, 'Sun', ps.x, ps.y + 70, 1, { size: 34 });
        tag(ctx, 'Old record: Gaia BH1', q1.x, q1.y - 90, ramp(t, tBH1, tBH1 + 0.3), { size: 36, sub: '~1,560 light-years', border: 'rgba(255,122,122,0.7)' });
        tag(ctx, 'New record: Gaia BH21', q2.x, q2.y - 90, ramp(t, tBH21, tBH21 + 0.3), { size: 36, sub: '~650 light-years' });
        bigText(ctx, 'LESS THAN HALF', E.W / 2, 1110, { size: 100, color: '#FFD84D', alpha: ramp(t, tHalf - 0.1, tHalf + 0.15), pop: 0.85 + 0.15 * easeOut((t - tHalf) / 0.25), glow: 'rgba(255,200,80,0.5)' });
      } };
  } });

  // D. Nobody saw it: a feeding black hole would glow; this one doesn't
  shots.push({ t0: tNobody - 0.1, t1: tESA - 0.1, build: async () => {
    const { scene, cam } = baseScene(38);
    const L = await lensSky(); scene.add(L.mesh);
    const disk = diskGhost(0.2, 0.9); disk.rotation.x = -Math.PI / 2 + 0.22; disk.position.set(0, 0, -10); scene.add(disk);
    return { scene, camera: cam, bloom: [0.7, 0.5, 0.5],
      update(lt) {
        cam.position.set(0, 0, 0); cam.lookAt(0, 0.05, -10); L.mesh.position.copy(cam.position);
        L.uni.bh.value.set(0, 0, -1); L.uni.thE.value = 0.095; L.uni.shadow.value = 0.037;
        const t = lt + tNobody; disk.material.uniforms.t.value = lt; disk.material.uniforms.a.value = ramp(t, tDormant, tDormant + 0.4) * (1 - ramp(t, tFeed + 0.4, tGlow - 0.2));
        disk.rotation.z = lt * 0.3;
      },
      overlay(ctx, lt, dur, t) {
        const fed = ramp(t, tDormant, tDormant + 0.4) * (1 - ramp(t, tFeed + 0.4, tGlow - 0.2));
        tag(ctx, 'A FEEDING black hole glows', E.W / 2, 1110, fed, { size: 40, color: '#FFB46A' });
        label(ctx, 'DORMANT: no glow at all', E.W / 2, 1110, { size: 44, alpha: ramp(t, tGlow - 0.2, tGlow + 0.1), color: '#FFFFFF' });
        tag(ctx, 'Nobody saw it', E.W / 2, 1110, ramp(t, tNobody + 0.2, tNobody + 0.5) * (1 - ramp(t, tDormant - 0.3, tDormant)), { size: 44 });
      } };
  } });

  // E. ESA's Gaia spacecraft (built in Blender)
  shots.push({ t0: tESA - 0.1, t1: tWobble - 0.4, build: async () => {
    const { scene, cam } = baseScene(36);
    const LS = await lensSky(); LS.uni.lens.value = 0; LS.uni.gain.value = 0.9; scene.add(LS.mesh);
    const g = await E.gltf('assets/gaia.glb'); scene.add(g);
    g.traverse((o) => { if (o.isMesh) { o.material.envMapIntensity = 1.0; o.castShadow = o.receiveShadow = true; } });
    const pm = new THREE.PMREMGenerator(E.renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.9;
    const sunL = new THREE.DirectionalLight(0xfff3e0, 4.2); sunL.position.set(-3, -8, 2); scene.add(sunL);
    const rim = new THREE.DirectionalLight(0xdfe8ff, 2.6); rim.position.set(6, 9, 5); scene.add(rim);
    scene.add(new THREE.HemisphereLight(0x8090c0, 0x201810, 0.35));
    const sunS = E.sunSprite(10); sunS.position.set(-60, -160, 40); scene.add(sunS);
    // simple env map from a gradient so metals reflect
    const envScene = new THREE.Scene(); envScene.background = new THREE.Color(0x0a0c14);
    const envGlow = new THREE.Mesh(new THREE.SphereGeometry(5, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff0d0 })); envGlow.position.set(-20, -50, 10); envScene.add(envGlow);
    const blue = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x223355 })); blue.position.set(60, 40, -40); envScene.add(blue);
    g.userData.envScene = envScene;
    return { scene, camera: cam, bloom: [0.5, 0.45, 0.75], exposure: 1.05,
      update(lt, dur) {
        if (!g.userData.env && E.renderer) {}
        const a = 0.55 + lt * 0.07;
        cam.position.set(Math.cos(a) * 26, lerp(10, 6.5, ease(lt / dur)), Math.sin(a) * 26); cam.lookAt(0, -1.2, 0); LS.mesh.position.copy(cam.position);
        g.rotation.set(0, lt * 0.05, 0);
      },
      overlay(ctx, lt, dur, t) {
        tag(ctx, "ESA's Gaia spacecraft", E.W / 2, 1250, ramp(t, tESA + 0.1, tESA + 0.4), { size: 42, sub: 'measured ~2 billion stars, 2014–2025' });
      } };
  } });

  // F. The wobble: a star dancing around something invisible
  shots.push({ t0: tWobble - 0.4, t1: tPartner - 0.1, build: async () => {
    const { scene, cam } = baseScene(30);
    const L = await lensSky(); scene.add(L.mesh); L.uni.lens.value = 0; L.uni.gain.value = 0.8;
    const star = glowSprite(0.9, 'rgba(255,255,255,1)', 'rgba(190,215,255,0.55)'); scene.add(star);
    const pts = [];
    const path = (s) => new THREE.Vector3(lerp(-1.3, 1.3, s) + 0.22 * Math.sin(s * 14), lerp(-0.9, 1.1, s) + 0.22 * Math.cos(s * 14) - 0.22, -12);
    return { scene, camera: cam, bloom: [0.6, 0.5, 0.6],
      update(lt, dur) {
        cam.position.set(0, 0, 0); cam.lookAt(0, 0, -10); L.mesh.position.copy(cam.position);
        star.position.copy(path(clamp(lt / dur)));
      },
      overlay(ctx, lt, dur, t) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,216,77,0.85)'; ctx.lineWidth = 5; ctx.setLineDash([2, 12]); ctx.lineCap = 'round'; ctx.beginPath();
        const s1 = clamp(lt / dur);
        for (let i = 0; i <= 120; i++) { const s = s1 * i / 120; const p = project(path(s), cam); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
        ctx.stroke(); ctx.restore();
        tag(ctx, 'The star WOBBLES', E.W / 2, 1230, ramp(t, tWobble - 0.2, tWobble + 0.1), { size: 44, sub: 'tugged by something unseen' });
      } };
  } });

  // G. The pair: a white dwarf circling a ten-Sun black hole
  shots.push({ t0: tPartner - 0.1, t1: tAlone - 0.1, build: async () => {
    const { scene, cam } = baseScene(36);
    const L = await lensSky(); scene.add(L.mesh);
    const wd = new THREE.Mesh(new THREE.SphereGeometry(0.16, 64, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.8, 2.4) })); scene.add(wd);
    const wdg = glowSprite(2.4, 'rgba(235,245,255,1)', 'rgba(140,180,255,0.45)'); scene.add(wdg);
    const C = new THREE.Vector3(0, 0, -14);
    const orbit = []; for (let i = 0; i <= 200; i++) { const a = i / 200 * Math.PI * 2; orbit.push(new THREE.Vector3(Math.cos(a) * 2.3, Math.sin(a) * 2.3 * 0.35, Math.sin(a) * 2.3).add(C)); }
    const ol = new THREE.Line(new THREE.BufferGeometry().setFromPoints(orbit), new THREE.LineBasicMaterial({ color: 0x8fb3ff, transparent: true, opacity: 0.35 })); scene.add(ol);
    let wpos = new THREE.Vector3();
    return { scene, camera: cam, bloom: [0.7, 0.5, 0.55],
      update(lt, dur) {
        const k = ease(lt / dur);
        cam.position.set(lerp(-1.2, 1.0, k), lerp(1.6, 1.1, k), lerp(0, -2.5, k)); cam.lookAt(C);
        L.mesh.position.copy(cam.position);
        L.uni.bh.value.copy(C).sub(cam.position).normalize();
        L.uni.thE.value = 0.085; L.uni.shadow.value = 0.033;
        const a = 2.2 + lt * 0.35; wpos.set(Math.cos(a) * 2.3, Math.sin(a) * 2.3 * 0.35, Math.sin(a) * 2.3).add(C);
        wd.position.copy(wpos); wdg.position.copy(wpos);
        // hide the white dwarf when it is directly behind the shadow
        const behind = wpos.distanceTo(cam.position) > C.distanceTo(cam.position);
        const ang = wpos.clone().sub(cam.position).normalize().angleTo(C.clone().sub(cam.position).normalize());
        const occ = behind && ang < 0.04 ? 0 : 1; wd.visible = !!occ; wdg.visible = !!occ;
      },
      overlay(ctx, lt, dur, t) {
        const pw = project(wpos, cam), pb = project(C, cam);
        tag(ctx, 'White dwarf', pw.x, pw.y - 90, ramp(t, tWD, tWD + 0.3), { size: 36, sub: 'leftover core of a dead star' });
        tag(ctx, 'Black hole', pb.x, pb.y - 250, ramp(t, tPicture, tPicture + 0.3), { size: 36 });
        bigText(ctx, '~10× THE SUN', E.W / 2, 1240, { size: 96, color: '#FFD84D', alpha: ramp(t, tTen - 0.1, tTen + 0.15) * (1 - ramp(t, tDead + 0.6, tDead + 0.9)), glow: 'rgba(255,200,80,0.5)' });
        tag(ctx, 'First confirmed black hole + white dwarf pair', E.W / 2, 1110, ramp(t, tDead + 0.7, tDead + 1.0), { size: 32 });
      } };
  } });

  // H. 23 new sleeping black holes across the galaxy
  shots.push({ t0: tAlone - 0.1, t1: tSo - 0.1, build: async () => {
    const { scene, cam } = baseScene(40);
    scene.add(await E.starfield(800, 0.3));
    const r = E.rng(11); const N = 90000; const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const bulge = r() < 0.18; let x, y, z;
      if (bulge) { const rad = Math.pow(r(), 1.6) * 7; const a = r() * Math.PI * 2; x = Math.cos(a) * rad; z = Math.sin(a) * rad * 0.75; y = (r() - 0.5) * 2.2 * Math.exp(-rad / 5); }
      else { const arm = Math.floor(r() * 4); const rad = 4 + Math.pow(r(), 0.8) * 46; const a = arm * Math.PI / 2 + Math.log(rad) * 2.3 + (r() - 0.5) * (0.9 - rad / 120); x = Math.cos(a) * rad; z = Math.sin(a) * rad; y = (r() - 0.5) * 0.9; }
      pos.set([x, y, z], i * 3);
      const rr = Math.hypot(x, z); const warm = clamp(1 - rr / 18); const w = 0.35 + r() * 0.65;
      col.set([w * (0.75 + 0.25 * warm), w * (0.75 + 0.1 * warm), w * (1.0 - 0.45 * warm)], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const sprite = glowSprite(64).material.map;
    const gal = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.5, map: sprite, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(gal);
    const core = glowSprite(26, 'rgba(255,235,200,0.9)', 'rgba(255,190,120,0.25)'); scene.add(core);
    const sunP = new THREE.Vector3(26, 0, 0); const sun = glowSprite(1.6, 'rgba(255,255,255,1)', 'rgba(120,200,255,0.6)'); sun.position.copy(sunP); scene.add(sun);
    const marks = []; const mr = E.rng(23);
    for (let i = 0; i < 23; i++) { const a = mr() * Math.PI * 2, d = 0.6 + Math.pow(mr(), 0.7) * 9; marks.push(sunP.clone().add(new THREE.Vector3(Math.cos(a) * d, (mr() - 0.5) * 0.6, Math.sin(a) * d))); }
    return { scene, camera: cam, bloom: [0.8, 0.55, 0.35],
      update(lt, dur) {
        const k = ease(lt / dur);
        cam.position.set(lerp(60, 44, k), lerp(46, 26, k), lerp(42, 22, k)); cam.lookAt(lerp(10, 22, k), 0, lerp(0, 0, k));
        gal.rotation.y = 0;
      },
      overlay(ctx, lt, dur, t) {
        const ps = project(sunP, cam);
        tag(ctx, 'You are here', ps.x, ps.y + 80, ramp(t, tAlone + 0.2, tAlone + 0.5), { size: 32 });
        let shown = 0;
        marks.forEach((m, i) => {
          const ti = t23 - 0.3 + i * 0.09; const a = ramp(t, ti, ti + 0.15); if (a <= 0) return; shown++;
          const p = project(m, cam); const pop = 1 + 0.6 * (1 - easeOut((t - ti) / 0.25));
          ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#05060a'; ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 4; ctx.shadowColor = '#FFD84D'; ctx.shadowBlur = 18;
          ctx.beginPath(); ctx.arc(p.x, p.y, 13 * pop, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
        });
        if (t > t23 - 0.3) bigText(ctx, `${shown} NEW`, E.W / 2, 1060, { size: 120, color: '#FFD84D', glow: 'rgba(255,200,80,0.5)' });
        tag(ctx, 'sleeping black holes in one data release', E.W / 2, 1160, ramp(t, tSleep - 0.2, tSleep + 0.1), { size: 34 });
      } };
  } });

  // I. Ending: back to the black hole, slow push in
  shots.push({ t0: tSo - 0.1, t1: tEnd, build: async () => {
    const { scene, cam } = baseScene(38);
    const L = await lensSky(); scene.add(L.mesh);
    return { scene, camera: cam, bloom: [0.55, 0.45, 0.6],
      update(lt, dur) {
        const k = ease(lt / dur);
        cam.position.set(0, 0, 0); cam.lookAt(Math.sin(0.15 - lt * 0.02) * 10 * 0.4, -0.1, -10); L.mesh.position.copy(cam.position);
        L.uni.bh.value.set(0.12, 0.05, -1).normalize(); L.uni.thE.value = lerp(0.12, 0.2, k); L.uni.shadow.value = L.uni.thE.value * 0.39;
      },
      overlay(ctx, lt, dur, t) {
        label(ctx, 'Closest known black hole', E.W / 2, 1050, { size: 40, alpha: ramp(t, tSo + 0.4, tSo + 0.7), sub: 'Gaia BH21 · ~650 light-years' });
        bigText(ctx, 'FOR NOW', E.W / 2, 1180, { size: 96, color: '#FFD84D', alpha: ramp(t, tBet + 0.6, tBet + 0.9), glow: 'rgba(255,200,80,0.5)' });
      } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'The closest *black hole*\nto Earth just changed', xfade: 0.3 };
}
