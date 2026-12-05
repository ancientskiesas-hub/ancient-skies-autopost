import * as E from '../engine.js';
import { at } from './common.js';
import { lensSky, glowSprite, tag } from './space_kit.js';
import * as G from './geminids_kit.js';
import { getGltf } from './titan_kit.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'geminids_rock';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const YEL = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
function cam(fov = 40) { return new THREE.PerspectiveCamera(fov, E.W / E.H, 0.05, 3000); }
const illus = (ctx, a) => label(ctx, 'ILLUSTRATION', 60, 1010, { size: 26, align: 'left', alpha: a, bg: 'rgba(0,0,0,0.55)', border: 'rgba(255,255,255,0.4)', pad: 14 });
function dotTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

// ---------- the night landscape (hero) ----------
async function nightLand({ radAlt = 42, radAz = 0, roll = 0.5, seed = 3, glowDir = V(0.7, 0, -0.7), mw = 1.0, twilight = 0, twiDir = V(-1, 0, 0) } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0);
  scene.fog = new THREE.FogExp2(0x0b0f18, 0.006);
  const radDir = V(Math.sin(radAz) * Math.cos(radAlt * Math.PI / 180), Math.sin(radAlt * Math.PI / 180), -Math.cos(radAz) * Math.cos(radAlt * Math.PI / 180));
  const C = G.celestial(radDir, roll);
  const sky = G.nightSky({ mw, glowDir, twilight, twiDir }); scene.add(sky);
  const stars = G.geminiStars(C); scene.add(stars);
  const hf = G.hills(seed); await G.nightGround(scene, hf);
  await G.forest(scene, hf, { n: 170, seed, rMin: 22, rMax: 170, skip: (x, z) => Math.abs(x) < 9 && z > -30 && z < 12 });
  scene.add(new THREE.HemisphereLight(0x3a4a70, 0x0a0a0a, 0.35));
  const mf = G.meteorField(C); scene.add(mf);
  return { scene, sky, stars, C, hf, mf };
}

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const Wd = (w, after = -1) => { for (const c of caps) for (const x of c.words) if (x.t >= after && x.w.toLowerCase().replace(/[^a-z0-9']/g, '') === w) return x.t; throw new Error('word not found: ' + w); };
  const tBest = T("called the year's"), tNot = T("and they don't"), tRock = T('rock'), tMost = T('most meteor'), tComets = T('from comets'), tIcy = T('icy snowballs'), tEarth = T('earth hits'), tVoila = T('and voila'), tShoot = T('shooting stars'),
    tBut = T('but the geminids'), tPha = T('3200'), tRocky = T('a rocky asteroid'), tMiles = T('three and a half'), tIce = T('little'), tHow = T('how does a rock'), tWell = T('well', 23), tMerc = T("mercury's orbit"), tSurf = T('its surface bakes'),
    t1400 = T('1,400'), tSci = T('scientists think'), tCrack = Wd('crack'), tFizz = T('and fizz'), tGrit = T('shredding its grit'), tHits = T('that grit hits'), t22 = T('22'), tBright = T('often bright'), tColor = T('sometimes colorful'),
    tNow = T('now the best'), tPeak = T('the peak is'), tDec = T('the night of december'), t13 = T('13th into'), tMoon = T('and the crescent'), tSets = T('sets early'), tDark = T('under really dark'), t100 = T('100 meteors'), tMid = T('go after midnight'), t2am = T('2 a.m.'),
    tEvery = T('so every streak'), tTiny = T('tiny'), tPiece = T('piece of a rock'), tClose = T('close to the sun'), tCool = T('pretty cool'), tEnd = caps[caps.length - 1].t1 + 0.3;
  const shots = [];

  // A. Hook: the Geminids from a dark hillside
  shots.push({ t0: 0, t1: tRock - 0.75, build: async () => {
    const N = await nightLand({ radAlt: 44, radAz: 0.15, roll: 0.4 }); const c = cam(62);
    const list = G.meteorList({ t0: -0.3, t1: 6, rate: 3.0, seed: 4, bright: 1.2, minD: 6, maxD: 38, phiC: -Math.PI / 2, phiW: 1.25 });
    list.push({ t0: 0.25, dur: 0.9, d0: 16, len: 32, phi: -2.3, col: [0.55, 1, 0.6], b: 1.6, w: 2.4, flare: 0.75 }, { t0: 1.6, dur: 0.7, d0: 12, len: 26, phi: -0.9, col: [1, 0.92, 0.6], b: 1.4, w: 2.0, flare: 0.6 }, { t0: 3.0, dur: 0.8, d0: 20, len: 28, phi: -1.7, col: [1, 1, 0.9], b: 1.5, w: 2.2 });
    return { scene: N.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur, t) { const y = N.hf(0, 0) + 1.6; c.position.set(0, y, 0); c.lookAt(Math.sin(0.15) * 10, y + lerp(4.6, 5.0, ease(lt / 5)), -10); N.sky.position.copy(c.position); N.stars.position.copy(c.position); N.mf.userData.update(list, t, c.position); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'The Geminids', E.W / 2, 1100, ramp(t, 0.4, 0.8) * (1 - ramp(t, tNot - 0.3, tNot)), { size: 52, sub: "often called the year's best meteor shower" });
        label(ctx, 'NOT from a comet', E.W / 2, 1110, { size: 56, color: '#FF8A8A', border: 'rgba(255,138,138,0.7)', alpha: ramp(t, tNot + 0.5, tNot + 0.75), pop: 0.85 + 0.15 * easeOut((t - tNot - 0.5) / 0.25) });
      } };
  } });

  // Phaethon model, shared by several shots
  async function phaethon() {
    const g = await getGltf('assets/phaethon.glb'); const lun = await E.tex('tex/lunar_terrain.jpg'); lun.wrapS = lun.wrapT = THREE.RepeatWrapping;
    const hot = { value: 0 }, sunV = { value: V(1, 0, 0) }, crackK = { value: 0 }, tt = { value: 0 };
    g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material;
      if (/crack/.test(m.name)) { o.visible = false; return; }
      m.vertexColors = false; m.roughness = 0.95; m.metalness = 0; m.color.setRGB(0.2, 0.195, 0.2); if (/boulder/.test(m.name)) m.color.setRGB(0.3, 0.29, 0.28);
      const rockMat = /rock/.test(m.name);
      m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { hot, sunV, crackK, tt });
        sh.vertexShader = 'varying vec3 vOP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position;');
        sh.fragmentShader = `uniform float hot, crackK, tt; uniform vec3 sunV; varying vec3 vOP;
          float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
          float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
          ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          { vec3 q0 = vOP * 4.0; float v = n3(q0) * 0.5 + n3(q0 * 3.1) * 0.3 + n3(q0 * 9.7) * 0.2; diffuseColor.rgb *= 0.75 + 0.5 * v; }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 q1 = vOP * 9.0; float hh = n3(q1) * 0.5 + n3(q1 * 2.3 + 1.7) * 0.3 + n3(q1 * 6.1 + 4.1) * 0.15 + n3(q1 * 15.0) * 0.05;
            vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh);
            vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2);
            normal = normalize(abs(det) * normal - grad * 0.06); }`).replace('#include <dithering_fragment>', `#include <dithering_fragment>
          float sd = max(dot(normal, normalize(sunV)), 0.0);
          gl_FragColor.rgb += vec3(1.0,0.28,0.05) * hot * (0.02 + 0.35*pow(sd, 2.0));
          ${rockMat ? `vec3 q = vOP * 3.0; float n1 = n3(q) * 0.65 + n3(q*2.1+7.0)*0.35; float n2 = n3(q*2.7+3.0)*0.6 + n3(q*5.3)*0.4;
          float cr = (1.0 - smoothstep(0.0, 0.018, abs(n1 - 0.5))) + (1.0 - smoothstep(0.0, 0.012, abs(n2 - 0.5))) * step(0.5, n1) * 0.8;
          gl_FragColor.rgb += vec3(1.0,0.42,0.1) * cr * crackK * (0.6 + 0.4*sd) * (0.85 + 0.15*sin(tt*7.0 + vOP.x*20.0));` : ''}`); }; });
    const grp = new THREE.Group(); grp.add(g); grp.userData = { hot, sunV, crackK, tt }; return grp;
  }
  function spaceBase(scene) { return lensSky().then((L) => { L.uni.lens.value = 0; L.uni.gain.value = 0.85; scene.add(L.mesh); return L; }); }

  // B. "They come from a rock": Phaethon reveal
  shots.push({ t0: tRock - 0.75, t1: tMost - 0.1, build: async () => {
    const scene = new THREE.Scene(); const L = await spaceBase(scene); const p = await phaethon(); scene.add(p);
    const sun = new THREE.DirectionalLight(0xfff1dc, 4.2); sun.position.set(-5, 2, 3); scene.add(sun); scene.add(new THREE.AmbientLight(0x30364a, 0.12));
    const rim = new THREE.DirectionalLight(0x9fb8ff, 1.2); rim.position.set(4, 3, -5); scene.add(rim);
    const c = cam(35);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.8], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0.3, 0.2, lerp(7.8, 6.8, k)); c.lookAt(0, 0.35, 0); L.mesh.position.copy(c.position); p.rotation.set(0.3, 0.6 + lt * 0.12, 0.1); },
      overlay(ctx, lt, dur, t) { bigText(ctx, 'A ROCK', E.W / 2, 1150, { size: 150, color: YEL, alpha: ramp(t, tRock - 0.05, tRock + 0.15), pop: 0.8 + 0.2 * easeOut((t - tRock) / 0.3), glow: GLOW }); illus(ctx, ramp(t, tRock - 0.6, tRock - 0.3)); } };
  } });

  // C. Most showers come from comets: icy snowballs shedding dust
  shots.push({ t0: tMost - 0.1, t1: tEarth - 0.1, build: async () => {
    const scene = new THREE.Scene(); const L = await spaceBase(scene);
    const nuc = await getGltf('assets/comet_nucleus.glb'); nuc.scale.setScalar(0.45); nuc.traverse((o) => { if (o.isMesh) { o.material.vertexColors = false; o.material.color.setRGB(0.14, 0.13, 0.12); o.material.roughness = 0.95; } }); scene.add(nuc);
    const sunD = V(0.55, 0.7, 0.45).normalize(); const anti = sunD.clone().negate();
    const sun = new THREE.DirectionalLight(0xfff1dc, 4.0); sun.position.copy(sunD).multiplyScalar(10); scene.add(sun); scene.add(new THREE.AmbientLight(0x30364a, 0.15));
    const coma = glowSprite(4.5, 'rgba(210,235,255,0.75)', 'rgba(120,190,255,0.18)'); scene.add(coma);
    const coma2 = glowSprite(1.4, 'rgba(255,255,255,0.8)', 'rgba(200,230,255,0.35)'); scene.add(coma2);
    const tx = dotTex(); const r = E.rng(5); const side = V(0, 0, 1).cross(anti).normalize(); const up2 = anti.clone().cross(side).normalize();
    const mk = (n, f, color, size, op) => { const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set(f(r(), r(), r(), r()), i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: tx, color, size, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(pts); return pts; };
    const gauss = (a, b) => Math.sqrt(-2 * Math.log(a + 1e-6)) * Math.cos(6.283 * b);
    // dust tail: broad, curved, yellow-white haze
    mk(60000, (a, b, c2, d) => { const s = Math.pow(a, 1.4) * 30; const curve = s * s * 0.01; const spread = 0.12 + s * 0.09; const p = anti.clone().multiplyScalar(s).addScaledVector(side, curve * 3 + gauss(b, d) * spread * 0.6).addScaledVector(up2, gauss(c2, b) * spread * 0.25); return [p.x, p.y, p.z]; }, 0xfff0d6, 0.05, 0.18);
    // ion tail: thin, straight, blue
    mk(25000, (a, b, c2, d) => { const s = Math.pow(a, 1.2) * 38; const spread = 0.04 + s * 0.018; const p = anti.clone().multiplyScalar(s).addScaledVector(side, -0.4 * s * 0.02 + gauss(b, d) * spread * 0.5).addScaledVector(up2, gauss(c2, d) * spread * 0.5); return [p.x, p.y, p.z]; }, 0x7fb6ff, 0.04, 0.22);
    // jets on the sunlit side
    mk(3000, (a, b, c2) => { const s = 0.4 + a * 1.6; const dd = sunD.clone().addScaledVector(side, (b - 0.5) * 0.6).addScaledVector(up2, (c2 - 0.5) * 0.6).normalize(); const p = dd.multiplyScalar(s); return [p.x, p.y, p.z]; }, 0xe8f4ff, 0.03, 0.35);
    for (let i = 0; i < 14; i++) { const s = 1 + i * 2.0; const g2 = glowSprite(1.6 + i * 0.5, 'rgba(255,240,215,0.10)', 'rgba(255,230,200,0.05)'); g2.position.copy(anti).multiplyScalar(s).addScaledVector(side, s * s * 0.01 * 3); scene.add(g2); }
    const c = cam(42);
    return { scene, camera: c, bloom: [0.7, 0.55, 0.45], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(2.6, 2.0, k), lerp(1.6, 1.2, k), lerp(12.5, 11.0, k)); c.lookAt(-0.9, -2.3, 0); L.mesh.position.copy(c.position); nuc.rotation.set(0.2, lt * 0.25, 0.1); },
      overlay(ctx, lt, dur, t) {
        illus(ctx, 1);
        tag(ctx, 'Comet: an icy "dirty snowball"', E.W / 2, 1120, ramp(t, tComets, tComets + 0.3), { size: 40, sub: 'sheds dust as the Sun warms it' });
      } };
  } });

  // D. Earth hits the dust: shooting stars
  shots.push({ t0: tEarth - 0.1, t1: tBut - 0.1, build: async () => {
    const scene = new THREE.Scene(); const L = await spaceBase(scene);
    const ea = await E.earth({ radius: 1, hi: true }); ea.userData.uni.sunDir.value.set(0.5, 0.2, -1).normalize(); scene.add(ea);
    const tx = dotTex(); const r = E.rng(8); const n = 26000; const pos = new Float32Array(n * 3); const seeds = [];
    for (let i = 0; i < n; i++) seeds.push([r(), r(), r()]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ map: tx, color: 0xffd9a0, size: 0.026, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(dust);
    const flashes = []; const fr = E.rng(12); for (let i = 0; i < 26; i++) { const s = glowSprite(0.12, 'rgba(255,255,230,1)', 'rgba(160,255,170,0.5)'); s.userData = { t: fr() * 2.6, a: fr() * Math.PI * 2, h: (fr() - 0.5) * 1.6 }; flashes.push(s); scene.add(s); }
    const c = cam(38);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.5],
      update(lt, dur, t) {
        const k = ease(lt / dur); c.position.set(lerp(-1.2, -0.9, k), 0.6, lerp(4.6, 4.1, k)); c.lookAt(0.3, 0.3, 0); L.mesh.position.copy(c.position); ea.rotation.y = 3.8 + lt * 0.05;
        // dust stream drifting across Earth's path (stream runs along z, Earth sweeps through it)
        for (let i = 0; i < n; i++) { const [a, b, cc] = seeds[i]; const z = ((a * 12 + lt * 0.8) % 12) - 6; const rr = Math.sqrt(b) * 1.8; const an = cc * Math.PI * 2; pos.set([Math.cos(an) * rr + 1.2 - lt * 0.05, Math.sin(an) * rr * 0.5 + 0.2, z], i * 3); }
        g.attributes.position.needsUpdate = true;
        flashes.forEach((s) => { const { a, h } = s.userData; const tt = (lt - s.userData.t); const on = t > tVoila - 0.4 ? Math.max(0, 1 - Math.abs(((tt % 1.3) + 1.3) % 1.3 - 0.15) / 0.15) : 0; const nrm = V(Math.cos(a) * Math.sqrt(1 - h * h * 0.3), h * 0.55, Math.sin(a) * Math.sqrt(1 - h * h * 0.3)).normalize();
          s.position.copy(nrm.multiplyScalar(1.03)); const facing = s.position.clone().normalize().dot(c.position.clone().normalize()) > 0.1; s.visible = facing && on > 0.01; s.material.opacity = on; });
      },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Earth plows through the dust', E.W / 2, 1100, ramp(t, tEarth + 0.2, tEarth + 0.5), { size: 40 });
        bigText(ctx, 'SHOOTING STARS!', E.W / 2, 1220, { size: 90, color: YEL, alpha: ramp(t, tShoot - 0.1, tShoot + 0.15), pop: 0.85 + 0.15 * easeOut((t - tShoot) / 0.25), glow: GLOW });
      } };
  } });

  // E. 3200 Phaethon close-up
  shots.push({ t0: tBut - 0.1, t1: tHow - 0.3, build: async () => {
    const scene = new THREE.Scene(); const L = await spaceBase(scene); const p = await phaethon(); scene.add(p);
    const sun = new THREE.DirectionalLight(0xfff1dc, 4.5); sun.position.set(-6, 1.5, 2); scene.add(sun); scene.add(new THREE.AmbientLight(0x30364a, 0.1));
    const rim = new THREE.DirectionalLight(0x9fb8ff, 1.0); rim.position.set(5, 2, -4); scene.add(rim);
    const c = cam(34);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.8], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); const a = 0.2 + lt * 0.03; c.position.set(Math.sin(a) * lerp(7.6, 6.4, k), lerp(0.9, 0.5, k), Math.cos(a) * lerp(7.6, 6.4, k)); c.lookAt(0, -0.2, 0); L.mesh.position.copy(c.position); p.rotation.set(0.25, 1.4 + lt * 0.08, 0.1); },
      overlay(ctx, lt, dur, t) {
        illus(ctx, 1);
        bigText(ctx, '3200 PHAETHON', E.W / 2, 1060, { size: 100, color: YEL, alpha: ramp(t, tPha, tPha + 0.25), pop: 0.85 + 0.15 * easeOut((t - tPha) / 0.25), glow: GLOW });
        tag(ctx, 'Rocky asteroid', E.W / 2, 1180, ramp(t, tRocky, tRocky + 0.3) * (1 - ramp(t, tMiles - 0.2, tMiles)), { size: 40 });
        tag(ctx, '~3.5 miles (5.8 km) wide', E.W / 2, 1180, ramp(t, tMiles, tMiles + 0.3) * (1 - ramp(t, tIce - 0.2, tIce)), { size: 40 });
        tag(ctx, 'little to no ice', E.W / 2, 1180, ramp(t, tIce, tIce + 0.3), { size: 40, sub: 'unlike a comet' });
      } };
  } });

  // F. Orbit diagram: Phaethon swings inside Mercury's orbit
  shots.push({ t0: tHow - 0.3, t1: tSurf - 0.1, build: async () => {
    const scene = new THREE.Scene(); const L = await spaceBase(scene); L.uni.gain.value = 0.55;
    const AU = 2.4; const sun = E.sunSprite(1.3); scene.add(sun); scene.add(glowSprite(0.35, 'rgba(255,255,240,1)', 'rgba(255,210,120,0.7)'));
    // Phaethon: a = 1.271 AU, e = 0.890 (perihelion ~0.14 AU, aphelion ~2.4 AU); tilt shown slightly
    const a = 1.271 * AU, e = 0.89, b = a * Math.sqrt(1 - e * e);
    const orbit = (E_) => { const p = V(a * (Math.cos(E_) - e), 0, b * Math.sin(E_)); p.applyAxisAngle(V(0, 1, 0), -Math.PI / 2 + 0.25); p.applyAxisAngle(V(1, 0, 0), 0.12); return p; };
    const circ = (r) => Array.from({ length: 181 }, (_, i) => V(Math.cos(i / 180 * Math.PI * 2) * r, 0, Math.sin(i / 180 * Math.PI * 2) * r));
    const pathM = circ(0.387 * AU), pathV = circ(0.723 * AU), pathE = circ(AU), pathP = Array.from({ length: 361 }, (_, i) => orbit(i / 360 * Math.PI * 2));
    const ph = glowSprite(0.45, 'rgba(255,240,220,1)', 'rgba(255,150,80,0.6)'); scene.add(ph);
    const me = glowSprite(0.22, 'rgba(230,230,230,1)', 'rgba(180,180,180,0.4)'); scene.add(me); const ea = glowSprite(0.32, 'rgba(200,230,255,1)', 'rgba(90,160,255,0.6)'); scene.add(ea);
    const c = cam(40); const tP = tMerc + 0.4;
    const Mof = (t) => { const M = (t - tP) * 0.5; let E_ = M; for (let i = 0; i < 12; i++) E_ = M + e * Math.sin(E_); return E_; };
    const stroke = (ctx, pts, color, w, al = 1, prog = 1) => { ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); const n = Math.floor((pts.length - 1) * prog); for (let i = 0; i <= n; i++) { const p = project(pts[i], c); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); ctx.restore(); };
    return { scene, camera: c, bloom: [0.6, 0.5, 0.6],
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(1.2, 0.6, k), lerp(17.5, 16.5, k), lerp(4.0, 3.6, k)); c.lookAt(0, 0, -1.9); L.mesh.position.copy(c.position);
        ph.position.copy(orbit(Mof(t))); me.position.set(Math.cos(lt * 0.9) * 0.387 * AU, 0, Math.sin(lt * 0.9) * 0.387 * AU); ea.position.set(Math.cos(2.4 + lt * 0.12) * AU, 0, Math.sin(2.4 + lt * 0.12) * AU); },
      overlay(ctx, lt, dur, t) {
        stroke(ctx, pathV, 'rgba(216,195,154,0.25)', 2);
        stroke(ctx, pathE, 'rgba(95,168,255,0.85)', 3);
        const hl = ramp(t, tMerc - 0.3, tMerc + 0.1);
        stroke(ctx, pathM, hl > 0.5 ? '#FFFFFF' : 'rgba(200,200,200,0.8)', 3 + hl * 3);
        stroke(ctx, pathP, '#FF9A4D', 4.5, 1, ramp(t, tHow - 0.2, tHow + 1.6));
        const ps = project(V(0, 0, 0), c), pm = project(me.position, c), pe = project(ea.position, c), pp = project(ph.position, c);
        tag(ctx, 'Sun', ps.x + 95, ps.y + 30, 1, { size: 28, bg: 'rgba(8,12,30,0.55)' });
        tag(ctx, 'Mercury', pm.x - 40, pm.y - 50, 0.4 + 0.6 * hl, { size: 26, bg: 'rgba(8,12,30,0.55)' });
        tag(ctx, 'Earth', pe.x, pe.y - 50, 1, { size: 28, bg: 'rgba(8,12,30,0.55)' });
        tag(ctx, 'Phaethon', pp.x + 10, pp.y - 52, 1, { size: 28, border: 'rgba(255,154,77,0.7)' });
        tag(ctx, 'How does a rock leave a trail?', E.W / 2, 1250, ramp(t, tHow, tHow + 0.3) * (1 - ramp(t, tMerc - 0.5, tMerc - 0.2)), { size: 40 });
        tag(ctx, 'Swings inside Mercury’s orbit', E.W / 2, 1240, ramp(t, tMerc - 0.2, tMerc + 0.1), { size: 42, sub: 'closest to the Sun: ~0.14 AU (13 million miles)', border: 'rgba(255,154,77,0.7)' });
      } };
  } });

  // G. Baking near the Sun: cracks, fizz, shedding grit
  shots.push({ t0: tSurf - 0.1, t1: tHits - 0.1, build: async () => {
    const scene = new THREE.Scene(); const L = await spaceBase(scene); L.uni.gain.value = 0.5; const p = await phaethon(); scene.add(p);
    const sunD = V(-0.45, 0.24, -0.86).normalize();
    const sun = new THREE.DirectionalLight(0xfff4e6, 6.0); sun.position.copy(sunD).multiplyScalar(10); scene.add(sun); scene.add(new THREE.AmbientLight(0x40303a, 0.08));
    const sunTex = await E.tex('tex/sun.jpg'); const sunBall = new THREE.Mesh(new THREE.SphereGeometry(9, 64, 48), new THREE.MeshBasicMaterial({ map: sunTex, color: new THREE.Color(1.35, 1.05, 0.7) })); sunBall.position.copy(sunD).multiplyScalar(80); scene.add(sunBall); const sunS = E.sunSprite(34); sunS.position.copy(sunBall.position).addScaledVector(sunD, -12); scene.add(sunS);
    const tx = dotTex(); const r = E.rng(21); const n = 3500; const pos = new Float32Array(n * 3); const seeds = []; for (let i = 0; i < n; i++) { const d = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); seeds.push([d, r(), r()]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const grit = new THREE.Points(g, new THREE.PointsMaterial({ map: tx, color: 0xffc890, size: 0.03, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(grit);
    const c = cam(36); const anti = sunD.clone().negate();
    return { scene, camera: c, bloom: [0.8, 0.55, 0.55], exposure: 1.05,
      update(lt, dur, t) {
        const k = ease(lt / dur); c.position.set(lerp(2.4, 2.0, k), lerp(0.3, 0.1, k), lerp(7.0, 6.3, k)); c.lookAt(lerp(-0.9, -0.8, k), lerp(0.9, 0.8, k), 0); L.mesh.position.copy(c.position);
        p.rotation.set(0.25, 0.4 + lt * 0.07, 0.1);
        p.userData.hot.value = 1.4 * ramp(t, t1400 - 0.6, t1400 + 0.6); p.userData.sunV.value.copy(sunD).transformDirection(c.matrixWorldInverse);
        p.userData.crackK.value = 5.0 * ramp(t, tCrack - 0.3, tCrack + 0.3); p.userData.tt.value = lt;
        grit.material.opacity = 0.8 * ramp(t, tFizz - 0.2, tFizz + 0.5);
        for (let i = 0; i < n; i++) { const [d, a, b] = seeds[i]; const life = (a + lt * 0.18) % 1; const q = d.clone().multiplyScalar(1.02 + life * 0.6).addScaledVector(anti, life * life * 3.2 * (0.5 + b)); pos.set([q.x, q.y, q.z], i * 3); }
        g.attributes.position.needsUpdate = true;
      },
      overlay(ctx, lt, dur, t) {
        illus(ctx, 1);
        bigText(ctx, '~1,400°F', E.W / 2, 1080, { size: 140, color: '#FF9A4D', alpha: ramp(t, t1400 - 0.1, t1400 + 0.2), pop: 0.85 + 0.15 * easeOut((t - t1400) / 0.3), glow: 'rgba(255,120,40,0.6)' });
        tag(ctx, 'surface temperature near the Sun', E.W / 2, 1180, ramp(t, t1400 + 0.3, t1400 + 0.6) * (1 - ramp(t, tSci - 0.3, tSci)), { size: 34 });
        tag(ctx, 'Heat cracks the rock', E.W / 2, 1200, ramp(t, tCrack, tCrack + 0.3) * (1 - ramp(t, tGrit - 0.3, tGrit)), { size: 40, sub: 'leading idea, still being studied' });
        tag(ctx, 'and sheds grit', E.W / 2, 1200, ramp(t, tGrit, tGrit + 0.3), { size: 42 });
      } };
  } });

  // H. 22 miles per second: grit burning up in Earth's atmosphere (night side, seen from orbit)
  shots.push({ t0: tHits - 0.1, t1: tNow - 0.1, build: async () => {
    const scene = new THREE.Scene(); const L = await spaceBase(scene);
    const ea = await E.earth({ radius: 1, hi: true, nightBoost: 0.85 }); ea.position.set(0, -1, 0); ea.userData.uni.sunDir.value.set(0.15, -0.97, 0.2).normalize(); ea.userData.atm.visible = false; { const mm = ea.userData.mesh.material; mm.fragmentShader = mm.fragmentShader.replace('c += vec3(0.25,0.5,1.0)*rim*(0.04+0.5*lit);', 'c += vec3(0.25,0.5,1.0)*rim*(0.004+0.5*lit);').replace('nl + col*0.012', 'nl + col*0.0025'); mm.needsUpdate = true; } scene.add(ea);
    // thin limb airglow + blue atmosphere edge (night side)
    const hm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
      vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vP; void main(){ vec3 C = vec3(0.,-1.,0.); vec3 d = normalize(vP - cameraPosition); float tc = dot(C - cameraPosition, d); float b = length(cameraPosition + d*tc - C); float h = b - 1.0; if (h < 0.0) discard;
        vec3 c = vec3(0.35,1.0,0.55) * exp(-pow((h-0.014)/0.0035, 2.0)) * 0.55 + vec3(0.25,0.5,1.0) * exp(-h/0.006) * 0.5; gl_FragColor = vec4(c, 1.0); }` });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.06, 160, 120), hm); halo.position.set(0, -1, 0); scene.add(halo);
    const c = cam(46); const r = E.rng(33); const cols = ['#B8FFC4', '#FFE9A8', '#FFFFFF', '#FFD27A', '#C8E6FF'];
    const surfY = (x, z) => Math.sqrt(Math.max(0, 1 - x * x - z * z)) - 1;
    const mets = []; for (let i = 0; i < 34; i++) { const x = (r() - 0.5) * 0.5, z = -0.12 - r() * 0.55; const h = 0.025 + r() * 0.03; const dir = V(0.35 + r() * 0.3, -0.55, 0.15 + r() * 0.2).normalize(); mets.push({ t0: tHits + 0.1 + r() * 5.6, dur: 0.45 + r() * 0.45, S: V(x, surfY(x, z) + h + 0.02, z), dir, len: 0.04 + r() * 0.04, col: cols[Math.floor(r() * cols.length)], b: 0.7 + r() * 0.5 }); }
    return { scene, camera: c, bloom: [0.55, 0.45, 0.6],
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, lerp(0.16, 0.13, k), lerp(0.25, 0.18, k)); c.lookAt(0, -0.06, -1); L.mesh.position.copy(c.position); ea.rotation.set(-0.85, 4.74 + lt * 0.006, 0); },
      overlay(ctx, lt, dur, t) {
        for (const m of mets) { const p = (t - m.t0) / m.dur; if (p < 0 || p > 1.3) continue; const s1 = clamp(p), s0 = Math.max(0, s1 - 0.6);
          const a = project(m.S.clone().addScaledVector(m.dir, m.len * s0), c), b = project(m.S.clone().addScaledVector(m.dir, m.len * s1), c); const al = (p < 1 ? Math.min(1, p / 0.1) : 1 - (p - 1) / 0.3) * m.b;
          const gr = ctx.createLinearGradient(a.x, a.y, b.x, b.y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, m.col);
          ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = gr; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.shadowColor = m.col; ctx.shadowBlur = 22; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore();
          E.dot(ctx, b, { r: 4, color: m.col, alpha: al }); }
        illus(ctx, 1);
        bigText(ctx, '22 MILES PER SECOND', E.W / 2, 1080, { size: 100, color: YEL, alpha: ramp(t, t22 - 0.1, t22 + 0.2), pop: 0.85 + 0.15 * easeOut((t - t22) / 0.3), glow: GLOW });
        tag(ctx, '~35 km/s · about 79,000 mph', E.W / 2, 1170, ramp(t, t22 + 0.6, t22 + 0.9) * (1 - ramp(t, tBright - 0.3, tBright)), { size: 34 });
        tag(ctx, 'Often bright · sometimes colorful', E.W / 2, 1170, ramp(t, tBright, tBright + 0.3), { size: 38 });
      } };
  } });

  // I. Peak night: Dec 13 -> 14, and the crescent moon sets early
  shots.push({ t0: tNow - 0.1, t1: tDark - 0.1, build: async () => {
    const N = await nightLand({ radAlt: 30, radAz: 2.6, roll: 0.2, seed: 7, twilight: 1, twiDir: V(-1, 0, 0.15), glowDir: V(0.5, 0, 0.8), mw: 0.6 });
    const moonDir = V(-0.97, 0, -0.2).normalize().applyAxisAngle(V(0, 1, 0), 0.09); moonDir.y = Math.tan(21 * Math.PI / 180); moonDir.normalize();
    const moon = await E.planet('tex/moon.jpg', { radius: 13, rough: 1 }); const mg = glowSprite(70, 'rgba(255,250,235,0.16)', 'rgba(200,210,255,0.06)'); N.scene.add(mg); moon.position.copy(moonDir).multiplyScalar(700); N.scene.add(moon);
    const obs = moonDir.clone().negate(); const perp = V(0, -1, 0).addScaledVector(moonDir, moonDir.y).normalize(); const ph = 125 * Math.PI / 180; const sunDir = obs.clone().multiplyScalar(Math.cos(ph)).addScaledVector(perp, Math.sin(ph)).normalize(); const ml = new THREE.DirectionalLight(0xfff4e0, 4.5); ml.position.copy(moon.position).addScaledVector(sunDir, 50); ml.target = moon; N.scene.add(ml);
    Object.assign(moon.userData.mesh.material, { fog: false, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }); moon.userData.mesh.material.emissive = new THREE.Color(0x05060a); // faint earthshine
    const c = cam(52);
    return { scene: N.scene, camera: c, bloom: [0.6, 0.5, 0.45], exposure: 1.2,
      update(lt, dur, t) { const y = N.hf(0, 0) + 1.7; c.position.set(0, y, 0); const k = ease(lt / dur); c.lookAt(c.position.clone().add(V(-1, lerp(0.2, 0.17, k), lerp(-0.25, -0.18, k)))); N.sky.position.copy(c.position); N.stars.position.copy(c.position);
        moon.position.copy(moonDir).multiplyScalar(700).add(c.position); mg.position.copy(moon.position).addScaledVector(moonDir, 20); ml.position.copy(moon.position).addScaledVector(sunDir, 50); },
      overlay(ctx, lt, dur, t) {
        const a = ramp(t, tPeak, tPeak + 0.3);
        if (a > 0.01) { ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, E.W / 2 - 260, 880, 520, 250, 26); ctx.fillStyle = 'rgba(6,8,24,0.8)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.55)'; ctx.lineWidth = 3; ctx.stroke();
          E.roundRect(ctx, E.W / 2 - 260, 880, 520, 70, 26); ctx.fillStyle = 'rgba(255,90,90,0.85)'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 34px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PEAK NIGHT · DEC 2026', E.W / 2, 917);
          ctx.font = '72px Anton'; ctx.fillStyle = YEL; ctx.globalAlpha = a * ramp(t, t13 - 0.2, t13 + 0.1); ctx.fillText('DEC 13 → 14', E.W / 2, 1020); ctx.globalAlpha = a; ctx.font = '700 28px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.9)'; ctx.fillText('evening of the 13th into the 14th', E.W / 2, 1090); ctx.restore(); }
        const pm = project(moon.position, c);
        tag(ctx, 'Crescent moon sets early', E.W / 2, 1220, ramp(t, tMoon + 0.2, tMoon + 0.5), { size: 38, sub: '→ dark skies for the meteors' });
        if (pm.vis) { const aa = ramp(t, tMoon + 0.2, tMoon + 0.5); ctx.save(); ctx.globalAlpha = aa; ctx.strokeStyle = YEL; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(pm.x, pm.y, 48, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      } };
  } });

  // J. Over 100 an hour under dark skies; go around 2 a.m.; radiant in Gemini
  shots.push({ t0: tDark - 0.1, t1: tEvery - 0.1, build: async () => {
    const N = await nightLand({ radAlt: 55, radAz: -0.2, roll: -0.3, seed: 11, mw: 1.1 }); const c = cam(58);
    const list = G.meteorList({ t0: tDark - 0.5, t1: tEvery + 0.5, rate: 3.4, seed: 9, minD: 2, maxD: 18, bright: 1.3, lenK: 0.6 });
    return { scene: N.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur, t) { const y = N.hf(0, 0) + 1.6; c.position.set(0, y, 0); c.lookAt(c.position.clone().add(N.C.R.clone().multiplyScalar(10)).add(V(0, -3.4, 0))); N.sky.position.copy(c.position); N.stars.position.copy(c.position); N.mf.userData.update(list, t, c.position); },
      overlay(ctx, lt, dur, t) {
        const P = N.stars.userData.pos; const pr = (d) => project(d.clone().multiplyScalar(790).add(c.position), c);
        const aL = ramp(t, tDark + 0.3, tDark + 0.8);
        ctx.save(); ctx.globalAlpha = aL * 0.55; ctx.strokeStyle = '#9fc0ff'; ctx.lineWidth = 2.5; for (const [a, b] of G.GEM_LINES) { const pa = pr(P[a]), pb = pr(P[b]); ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke(); } ctx.restore();
        const pc = pr(P.Castor), pp = pr(P.Pollux), prd = pr(N.C.R);
        tag(ctx, 'Castor', pc.x - 30, pc.y - 50, aL, { size: 26, bg: 'rgba(8,12,30,0.5)', border: null });
        tag(ctx, 'Pollux', pp.x + 10, pp.y + 50, aL, { size: 26, bg: 'rgba(8,12,30,0.5)', border: null });
        ctx.save(); ctx.globalAlpha = aL; ctx.strokeStyle = YEL; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(prd.x, prd.y, 60, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        tag(ctx, 'GEMINI', prd.x + 160, prd.y - 120, aL, { size: 30, color: '#9fc0ff', border: 'rgba(159,192,255,0.6)' });
        bigText(ctx, '100+ PER HOUR', E.W / 2, 1060, { size: 110, color: YEL, alpha: ramp(t, t100 - 0.1, t100 + 0.2), pop: 0.85 + 0.15 * easeOut((t - t100) / 0.3), glow: GLOW });
        tag(ctx, 'under really dark skies', E.W / 2, 1150, ramp(t, t100 + 0.3, t100 + 0.6) * (1 - ramp(t, tMid - 0.3, tMid)), { size: 34 });
        tag(ctx, 'Best time: after midnight, ~2 A.M.', E.W / 2, 1160, ramp(t, tMid, tMid + 0.3), { size: 40, sub: 'when Gemini is high' });
      } };
  } });

  // K. Ending: every streak is a tiny piece of a rock that got too close to the Sun
  shots.push({ t0: tEvery - 0.1, t1: tEnd, build: async () => {
    const N = await nightLand({ radAlt: 40, radAz: 0.3, roll: 0.6, seed: 3, mw: 1.2 }); const c = cam(64);
    const list = G.meteorList({ t0: tEvery - 0.5, t1: tEnd + 1, rate: 3.4, seed: 21, bright: 1.2, minD: 6, maxD: 40, phiC: -Math.PI / 2, phiW: 1.3 });
    list.push({ t0: tTiny - 0.15, dur: 1.2, d0: 14, len: 40, phi: -2.0, col: [0.55, 1, 0.6], b: 2.0, w: 3.2, flare: 0.7 }, { t0: tClose - 0.2, dur: 1.0, d0: 18, len: 34, phi: -0.8, col: [1, 0.9, 0.55], b: 1.8, w: 2.8, flare: 0.6 });
    return { scene: N.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur, t) { const y = N.hf(0, 0) + 1.6; const k = ease(lt / dur); c.position.set(0, y, 0); c.lookAt(Math.sin(0.3 - lt * 0.01) * 10, y + lerp(4.6, 5.4, k), -10); N.sky.position.copy(c.position); N.stars.position.copy(c.position); N.mf.userData.update(list, t, c.position); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'Every streak = a grain of Phaethon', E.W / 2, 1150, ramp(t, tTiny, tTiny + 0.3), { size: 42, sub: 'grit from a rock that got too close to the Sun' });
      } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'The best meteor shower\ncomes from a *rock*', xfade: 0.3 };
}
