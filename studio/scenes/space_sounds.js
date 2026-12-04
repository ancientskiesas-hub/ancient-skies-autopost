import * as E from '../engine16.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText } = E;
export const CAPS = 'space_sounds';
export const ENGINE = './engine16.js';
const W = E.W, H = E.H;

// ---------- timing helpers ----------
let CAPW = [];
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9'$%]+/g, ' ').trim();
function at(phrase, after = -1) {
  const p = norm(phrase).split(' ');
  for (let i = 0; i < CAPW.length; i++) {
    if (CAPW[i].t < after) continue;
    let ok = true;
    for (let k = 0; k < p.length; k++) if (!CAPW[i + k] || CAPW[i + k].n !== p[k]) { ok = false; break; }
    if (ok) return CAPW[i].t;
  }
  throw new Error('phrase not found: ' + phrase);
}

// ---------- builders ----------
const cache = {};
async function model(path, size = 1) {
  if (!cache[path]) cache[path] = await E.gltf(path);
  const m = cache[path].clone(true);
  // hide stray parts that sit far away from the rest of the model
  m.updateMatrixWorld(true); const cs = []; m.traverse((o) => { if (o.isSkinnedMesh) o.visible = false; else if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); cs.push([o, b.getCenter(new THREE.Vector3())]); } });
  if (cs.length > 4) { const med = (k) => cs.map((c) => c[1][k]).sort((x, y) => x - y)[cs.length >> 1]; const mc = new THREE.Vector3(med('x'), med('y'), med('z'));
    const ds = cs.map((c) => c[1].distanceTo(mc)).sort((x, y) => x - y); const lim = Math.max(ds[Math.floor(ds.length * 0.8)] * 2.5, 1e-6); cs.forEach(([o, c]) => { if (c.distanceTo(mc) > lim) o.visible = false; }); }
  const box = new THREE.Box3(); m.traverse((o) => { if (o.isMesh && o.visible) box.expandByObject(o); }); const s = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
  const k = size / Math.max(s.x, s.y, s.z);
  const g = new THREE.Group(); m.position.sub(c); g.add(m); g.scale.setScalar(k);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) { o.material.envMapIntensity = 1.2; } } });
  g.userData.height = s.y * k;
  return g;
}
function gradientBg(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 512); stops.forEach(([p, col]) => gr.addColorStop(p, col)); x.fillStyle = gr; x.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function cam(fov = 40) { return new THREE.PerspectiveCamera(fov, W / H, 0.01, 5000); }
function sunLight(scene, pos = [5, 3, 4], k = 3.2, amb = 0.12) {
  const d = new THREE.DirectionalLight(0xfff4e0, k); d.position.set(...pos); scene.add(d);
  scene.add(new THREE.AmbientLight(0x8890b0, amb)); return d;
}
async function space(scene, b = 0.55) { scene.background = new THREE.Color(0x000000); scene.add(await E.starfield(1500, b)); }
async function globe(map, radius = 1, opt = {}) { return E.planet(map, { radius, ...opt }); }
async function saturn(radius = 1) {
  const g = await globe('tex/saturn8k.jpg', radius, { rough: 1 });
  const rt = await E.tex('tex/saturn_ring.png');
  const inner = radius * 1.24, outer = radius * 2.27;
  const geo = new THREE.RingGeometry(inner, outer, 256, 1);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (r - inner) / (outer - inner), 0.5); }
  const ring = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, roughness: 1, color: 0xf2e2c4, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; g.add(ring); g.rotation.z = 0.47; g.userData.ring = ring;
  return g;
}
async function marsGround({ seed = 3, size = 600, height = 7, haze = 0xc98a5a } = {}) {
  const scene = new THREE.Scene();
  scene.background = gradientBg([[0, '#c9a27a'], [0.55, '#d9a873'], [1, '#e8b98a']]);
  scene.fog = new THREE.Fog(haze, 30, 230);
  const mt = await E.tex('tex/lunar_terrain.jpg', { repeat: [5, 5] }); const mb = await E.tex('tex/lunar_terrain.jpg', { repeat: [5, 5], srgb: false });
  const ground = new THREE.Mesh(E.terrain({ size, seg: 200, height, seed, craters: 30 }), new THREE.MeshStandardMaterial({ map: mt, bumpMap: mb, bumpScale: 2.0, color: 0xd28a5a, roughness: 0.97 }));
  ground.receiveShadow = true; scene.add(ground); scene.userData.ground = ground;
  // scattered rocks
  const r = E.rng(seed * 7); const rockM = new THREE.MeshStandardMaterial({ map: mt, color: 0x9a5a3a, roughness: 0.95, bumpMap: mb, bumpScale: 3 });
  for (let i = 0; i < 160; i++) { const s = 0.12 + r() ** 4 * 1.1; const g = new THREE.DodecahedronGeometry(s, 1); g.scale(0.8 + r() * 0.5, 0.45 + r() * 0.35, 0.8 + r() * 0.5); const pp = g.attributes.position; for (let j = 0; j < pp.count; j++) { const n = 1 + (Math.sin(pp.getX(j) * 9 + seed) * Math.cos(pp.getZ(j) * 7) * 0.08); pp.setXYZ(j, pp.getX(j) * n, pp.getY(j) * n, pp.getZ(j) * n); } g.computeVertexNormals(); const m = new THREE.Mesh(g, rockM); { const rx = (r() - 0.5) * 120, rz = (r() - 0.5) * 120 - 20; m.position.set(rx, groundY(scene, rx, rz) + s * 0.15, rz); } m.rotation.set(r() * 3, r() * 3, r() * 3); m.castShadow = true; scene.add(m); }
  const sun = new THREE.DirectionalLight(0xffe2c0, 3.0); sun.position.set(30, 40, 20); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, far: 200 }); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xf0c9a0, 0x5a3020, 1.1));
  return scene;
}
function dustDevil({ n = 6000, height = 60, radius = 6, color = 0xa87048 } = {}) {
  const geo = new THREE.BufferGeometry(); const pos = new Float32Array(n * 3); const r = E.rng(11);
  const seeds = Array.from({ length: n }, () => [r(), r(), r()]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pc = document.createElement('canvas'); pc.width = pc.height = 64; const px = pc.getContext('2d'); const pg = px.createRadialGradient(32, 32, 0, 32, 32, 32); pg.addColorStop(0, 'rgba(255,255,255,1)'); pg.addColorStop(1, 'rgba(255,255,255,0)'); px.fillStyle = pg; px.fillRect(0, 0, 64, 64);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, map: new THREE.CanvasTexture(pc), size: 3.0, transparent: true, opacity: 0.4, depthWrite: false, sizeAttenuation: true }));
  pts.userData.update = (t) => {
    for (let i = 0; i < n; i++) {
      const [a, b, c] = seeds[i]; const h = ((b + t * 0.08) % 1); const y = h * height;
      const rad = radius * (0.35 + h * 1.4) * (0.6 + c * 0.6); const ang = a * Math.PI * 2 + t * (2.4 - h * 1.2);
      pos[i * 3] = Math.cos(ang) * rad + Math.sin(y * 0.08 + t) * 1.5; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}
function waveRing(color = 0x9fd8ff) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 128), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  return m;
}
function glowSprite(size, color) { const s = E.sunSprite(size, color); return s; }

const _ray = new THREE.Raycaster();
function groundY(scene, x, z) { const g = scene.userData.ground; if (!g) return 0; g.updateMatrixWorld(); _ray.set(new THREE.Vector3(x, 500, z), new THREE.Vector3(0, -1, 0)); const h = _ray.intersectObject(g, false)[0]; return h ? h.point.y : 0; }
function plant(scene, obj, x, z, sink = 0.05) { obj.position.set(x, groundY(scene, x, z) + obj.userData.height / 2 - sink, z); return obj; }

// ---------- 2D overlays ----------
const LAYERS = ['Microphones on Mars', 'Worlds that fight back', 'Sounds through the ground', 'Radio waves you can hear', 'Past the edge of the solar system', 'The one place space has real sound', 'Space itself shaking'];
function iceberg(ctx, active, a = 1, { x = W / 2, y = 120, w = 760, h = 700, reveal = 7 } = {}) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a;
  // water line
  const tipH = 130; const lh = (h - tipH) / 6;
  ctx.fillStyle = 'rgba(20,60,120,0.35)'; ctx.fillRect(x - w * 0.8, y + tipH, w * 1.6, h - tipH + 20);
  ctx.strokeStyle = 'rgba(160,210,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - w * 0.8, y + tipH); ctx.lineTo(x + w * 0.8, y + tipH); ctx.stroke();
  const widthAt = (yy) => { const k = (yy - y) / h; return k < tipH / h ? lerp(0.12, 0.42, k / (tipH / h)) * w : lerp(0.42, 1.0, Math.sin(clamp((k - tipH / h) / (1 - tipH / h)) * Math.PI * 0.62)) * w; };
  for (let i = 0; i < 7; i++) {
    const y0 = i === 0 ? y : y + tipH + (i - 1) * lh, y1 = i === 0 ? y + tipH : y + tipH + i * lh;
    const w0 = widthAt(y0), w1 = widthAt(y1);
    ctx.beginPath(); ctx.moveTo(x - w0 / 2, y0); ctx.lineTo(x + w0 / 2, y0); ctx.lineTo(x + w1 / 2, y1); ctx.lineTo(x - w1 / 2, y1); ctx.closePath();
    const on = i === active; const dim = i > reveal - 1;
    const base = i === 0 ? [235, 245, 255] : [lerp(190, 40, i / 6), lerp(225, 90, i / 6), lerp(250, 170, i / 6)];
    ctx.fillStyle = `rgba(${base.map(Math.round).join(',')},${dim ? 0.25 : on ? 1 : 0.75})`; ctx.fill();
    ctx.strokeStyle = on ? '#FFD84D' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = on ? 6 : 2; ctx.stroke();
    if (!dim) {
      ctx.font = `${on ? 800 : 700} ${on ? 30 : 24}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = i === 0 ? '#0b1630' : '#ffffff'; if (on) ctx.fillStyle = i === 0 ? '#0b1630' : '#FFD84D';
      if (i === 0) { ctx.textAlign = 'left'; ctx.fillStyle = on ? '#FFD84D' : '#ffffff'; ctx.fillText(`1. ${LAYERS[0]}`, x + w1 / 2 + 24, (y0 + y1) / 2 + 20); } else ctx.fillText(`${i + 1}. ${LAYERS[i]}`, x, (y0 + y1) / 2);
    }
  }
  ctx.restore();
}
function badge(ctx, text, sub, a, color) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.font = '800 30px Inter'; const tw = ctx.measureText(text).width; ctx.font = '600 20px Inter'; const sw = sub ? ctx.measureText(sub).width : 0;
  const bw = Math.max(tw + 70, sw + 50), bh = sub ? 92 : 62, bx = W / 2 - bw / 2, by = 64;
  E.roundRect(ctx, bx, by, bw, bh, 18); ctx.fillStyle = 'rgba(6,10,26,0.82)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(bx + 30, by + 31, 9, 0, 7); ctx.fill();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '800 30px Inter'; ctx.fillStyle = '#fff'; ctx.fillText(text, bx + 50, by + 32);
  if (sub) { ctx.textAlign = 'center'; ctx.font = '600 20px Inter'; ctx.fillStyle = 'rgba(210,220,255,0.85)'; ctx.fillText(sub, W / 2, by + 70); }
  ctx.restore();
}
function waveform(ctx, env, prog, a, color) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a;
  const bw = 1100, x0 = W / 2 - bw / 2, yc = H - 150, n = 160;
  E.roundRect(ctx, x0 - 30, yc - 80, bw + 60, 160, 24); ctx.fillStyle = 'rgba(4,8,22,0.6)'; ctx.fill();
  for (let i = 0; i < n; i++) {
    const k = Math.floor(i / n * env.length); const v = Math.max(0.04, env[k] ?? 0);
    const hh = v * 62; const x = x0 + i * bw / n; const played = i / n <= prog;
    ctx.fillStyle = played ? color : 'rgba(255,255,255,0.28)'; ctx.fillRect(x, yc - hh, bw / n * 0.6, hh * 2);
  }
  ctx.fillStyle = '#fff'; ctx.fillRect(x0 + prog * bw - 1.5, yc - 74, 3, 148);
  ctx.restore();
}
function panel(ctx, x, y, w, h, a = 1) { ctx.save(); ctx.globalAlpha = a * 0.82; E.roundRect(ctx, x, y, w, h, 26); ctx.fillStyle = 'rgba(6,10,28,0.9)'; ctx.fill(); ctx.globalAlpha = a; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(140,170,255,0.5)'; ctx.stroke(); ctx.restore(); }
function txt(ctx, s, x, y, { size = 40, color = '#fff', a = 1, align = 'center', weight = 800, font = 'Inter' } = {}) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineWidth = size * 0.14; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore(); }
const fadeIn = (t, a, d = 0.3) => ramp(t, a, a + d);
const win = (t, a, b, d = 0.3) => ramp(t, a, a + d) * (1 - ramp(t, b - d, b));
const YEL = '#FFD84D';

// ---------- the video ----------
export async function config(caps) {
  CAPW = []; for (const c of caps) for (const w of c.words) CAPW.push({ n: norm(w.w), t: w.t });
  const CL = await (await fetch('timing/space_sounds_clips.json')).json();
  const clip = (n) => CL.filter((c) => c.cue === n);
  const S = (n) => clip(n)[clip(n).length - 1].start, Se = (n) => clip(n)[clip(n).length - 1].end;
  const T = at; const shots = []; const add = (t0, build, extra = {}) => shots.push({ t0, build, ...extra });
  const END = caps[caps.length - 1].t1 + 1.5;

  // anchors
  const a = {
    believe: T('and believe it or not'), whistle: T("there's a whistling noise"), oneplace: T("there's one place in space"), bottom: T('and at the very bottom'),
    today: T("so today we're going"), scream: T("now you've probably heard"), twoways: T('so how do we have any'), tags: T("i'll tell you which"), tip: T("let's start at the tip"),
    persev: T("when nasa's perseverance"), clack: T('that sharp clacking'), twospeeds: T("but here's what surprised"), band: T('so if a band'), fade: T('and sounds die out'), luck: T('and that dust devil from'),
    calm: T('if you listen closely'), topice: T("so that's the top of"), easy: T('but mars is the easy'), audible: T('really quick though'), deeper: T("alright let's go deeper"),
    venus: T("here's something most people"), venera: T('in march 1982'), think: T('now think about where'), designed: T('venera 13 was only'), hear: T('so what did it hear'), love: T("i'd love to play"),
    titan: T("titan saturn's"), huy: T('on january 14'), catch: T("there's a catch though"), rush: T('that rushing is'), radar: T('and huygens sent back'), alien: T("that's the sound of an alien"),
    creep: T('but the creepiest'), may: T('may 1969'), started: T("and that's when they"), whistling: T('a whistling sound in'), what: T('so what was it'), answer: T("here's the answer"),
    weknow: T('we know that because'), aliens: T("so it wasn't aliens"), sofar: T("so far everything we've"), insight: T('in 2018 nasa'), over: T('over its mission'), sped: T('scientists sped up'),
    stranger: T('but insight caught something'), bloops: T('three bloops'), why: T('why a bloop'), scary: T("and here's the scary part"), leave: T('now we leave planets'),
    trick: T('so how do you hear anything'), first: T('and the first one is coming'), earthch: T("that's earth"), hobby: T('radio hobbyists'), saturn: T("now let's go to saturn"), rising: T('rising tones'),
    gany: T("and then there's ganymede"), june: T('on june 7'), jump: T('listen for the sudden'), allth: T('all of these sounds come'), voy: T('voyager 1 launched'), sign: T("but here's the thing there's no sign"),
    sunthrows: T('the sun throws off'), special: T('and this one is special'), led: T('the scientist who led that'), everything: T("but everything we've heard"), remember: T('remember how sound needs'),
    perseus: T('about 240 million'), in2003: T('in 2003 astronomers'), problem: T('the problem is the pitch'), in2022: T('so in 2022'), bh: T('this is what a black hole'), nexttime: T('so the next time someone'),
    onemore: T("but there's one more layer"), sep14: T('on september 14 2015'), signal: T('that signal came from'), math: T('now do the math'), energy: T('it was turned into pure'), crash: T('that crash happened'),
    incred: T("and here's the incredible"), colliding: T('this is two black holes'), chirp: T('that little chirp'), keeps: T('and ligo keeps'), noair: T('no air no gas'), outro: T("so that's the iceberg"),
    want: T('now i want to know'), subs: T('if you enjoyed this'), dont: T("and don't forget"), thanks: T('thanks for listening'),
  };

  // ============ HOOK ============
  add(0, async () => { // Mars: dust devil sweeps over Perseverance
    const scene = await marsGround({ seed: 4 }); const c = cam(42);
    const rover = await model('assets/perseverance.glb', 3.0); plant(scene, rover, 0, 0); rover.rotation.y = -0.6; scene.add(rover);
    const dd = dustDevil({ height: 90, radius: 7 }); scene.add(dd);
    return { scene, camera: c, bloom: [0.25, 0.4, 0.9], exposure: 1.05,
      update(lt) { dd.userData.update(lt); const k = clamp((lt - 1) / 25); const dx = lerp(-38, 1, k), dz = lerp(-70, 1, k); dd.position.set(dx, groundY(scene, dx, dz), dz); const cx = 10 - lt * 0.05, cz = 13 - lt * 0.05; const ry = rover.position.y; c.position.set(cx, Math.max(groundY(scene, cx, cz) + 2.2, ry + 3.0), cz); c.lookAt(-5, ry + 3.5, -14); },
      overlay(ctx, lt, dur, t) { txt(ctx, 'Mars · September 2021', W / 2, 220, { size: 34, a: win(t, 2.8, 8), color: '#ffe9cc' }); } };
  });
  add(a.believe - 0.2, async () => { const scene = new THREE.Scene(); await space(scene, 0.4); const c = cam(); c.position.set(0, 0, 5);
    return { scene, camera: c, overlay(ctx, lt, dur, t) { iceberg(ctx, 0, ease(lt / 0.6)); txt(ctx, 'the most normal sound', W / 2 - 420, 190, { size: 34, color: YEL, a: fadeIn(lt, 0.8) }); } }; }, { cut: true });
  add(a.whistle - 0.2, async () => { // Apollo behind the Moon
    const scene = new THREE.Scene(); await space(scene); const c = cam(38);
    const moon = await globe('tex/moon.jpg', 6, { bump: 'tex/moon.jpg', bumpScale: 0.05 }); moon.position.set(0, -7.4, -2); scene.add(moon);
    const lm = await model('assets/lm.glb', 0.5); lm.position.set(0.6, 0.1, 1); scene.add(lm);
    const csm = await model('assets/apollo_soyuz.glb', 0.9); csm.position.set(-0.9, 0.3, 0.4); scene.add(csm);
    sunLight(scene, [-6, 4, 3], 3.0, 0.08);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.85], update(lt) { c.position.set(0.3 - lt * 0.05, 0.35, 4.2 - lt * 0.08); c.lookAt(0, -0.2, 0); lm.rotation.y = lt * 0.1; csm.rotation.y = -0.4 + lt * 0.05; moon.rotation.y = lt * 0.01; },
      overlay(ctx, lt, dur, t) { txt(ctx, 'Apollo 10 · far side of the Moon', W / 2, 200, { size: 34, a: win(lt, 0.4, dur) }); } };
  });
  add(a.oneplace - 0.2, async () => { // Perseus cluster tease
    const scene = new THREE.Scene(); await space(scene, 0.3); const c = cam(45); const r = E.rng(5);
    const core = glowSprite(4, 0xffc8ff); scene.add(core); const halo = glowSprite(14, 0x7a4cff); halo.material.opacity = 0.5; scene.add(halo);
    for (let i = 0; i < 60; i++) { const s = glowSprite(0.15 + r() * 0.5, r() > 0.5 ? 0xfff0d0 : 0xc0d4ff); s.position.set((r() - 0.5) * 16, (r() - 0.5) * 9, (r() - 0.5) * 8); scene.add(s); }
    const rings = Array.from({ length: 5 }, () => { const m = waveRing(0xff9ef0); scene.add(m); return m; });
    return { scene, camera: c, bloom: [0.9, 0.6, 0.2], update(lt) { c.position.set(0, 0, 12 - lt * 0.3); c.lookAt(0, 0, 0); rings.forEach((m, i) => { const k = ((lt * 0.35 + i / 5) % 1); m.scale.setScalar(0.5 + k * 8); m.material.opacity = (1 - k) * 0.5; }); } };
  });
  add(a.bottom - 0.2, spacetimeShot({ caption: null }));

  // ============ INTRO ============
  add(a.today - 0.2, async () => { const scene = new THREE.Scene(); await space(scene, 0.4); const c = cam(); c.position.set(0, 0, 5);
    return { scene, camera: c, overlay(ctx, lt) { iceberg(ctx, -1, ease(lt / 0.6)); txt(ctx, 'THE REAL SOUNDS OF SPACE', W / 2, 68, { size: 52, font: 'Anton', weight: 400, a: fadeIn(lt, 0.3), color: YEL }); } }; }, { cut: true });
  add(a.scream - 0.2, async () => { // astronaut drifting in silence
    const scene = new THREE.Scene(); await space(scene); const c = cam(36);
    const astro = await model('assets/astronaut.glb', 1.8); scene.add(astro);
    const earth = await E.earth({ radius: 6, hi: true }); earth.position.set(4, -7, -14); scene.add(earth); sunLight(scene, [5, 3, 6], 3.0, 0.15);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.85], update(lt) { astro.rotation.set(0.2 + lt * 0.02, lt * 0.08, 0.1); c.position.set(0, 0.2, 4.4 - lt * 0.05); c.lookAt(0, 0, 0); earth.rotation.y = lt * 0.01; },
      overlay(ctx, lt, dur, t) { panel(ctx, W - 640, 330, 560, 330, win(t, a.scream + 4.5, a.twoways)); const k = (t - a.scream - 4.5); if (k > 0) { // air molecules bumping
          for (let i = 0; i < 9; i++) { const x = W - 580 + i * 56 + Math.sin(k * 6 - i * 0.7) * 14; ctx.save(); ctx.globalAlpha = win(t, a.scream + 4.7, a.twoways); ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.arc(x, 470, 16, 0, 7); ctx.fill(); ctx.restore(); }
          txt(ctx, 'Sound = stuff bumping into stuff', W - 360, 380, { size: 28, a: win(t, a.scream + 4.7, a.twoways) }); txt(ctx, 'No air → nothing to carry it', W - 360, 580, { size: 28, color: YEL, a: win(t, a.scream + 7.5, a.twoways) }); } } };
  });
  add(a.twoways - 0.2, async () => { const scene = new THREE.Scene(); await space(scene, 0.35); const c = cam(); c.position.set(0, 0, 5);
    return { scene, camera: c, overlay(ctx, lt, dur, t) {
      const l = fadeIn(t, a.twoways + 2.5), r = fadeIn(t, a.twoways + 5.0);
      panel(ctx, 260, 250, 620, 420, l); panel(ctx, 1040, 250, 620, 420, r);
      mic(ctx, 570, 420, l); antenna(ctx, 1350, 420, r, t);
      txt(ctx, 'Worlds with air', 570, 590, { size: 36, a: l }); txt(ctx, 'microphones', 570, 632, { size: 26, color: YEL, a: l, weight: 600 });
      txt(ctx, 'Everywhere else', 1350, 590, { size: 36, a: r }); txt(ctx, 'antennas & sensors', 1350, 632, { size: 26, color: YEL, a: r, weight: 600 });
      badge(ctx, 'REAL RECORDING', 'a microphone actually heard it', fadeIn(t, a.tags + 1.0) * (1 - ramp(t, a.tags + 4.5, a.tags + 4.8)), '#5AFFA0');
      badge(ctx, 'CONVERTED DATA', 'a real signal turned into sound', fadeIn(t, a.tags + 4.8), '#5AC8FF');
    } }; });
  add(a.tip - 0.2, layerShot(0), { cut: true });

  // ============ LAYER 1: MARS ============
  add(a.persev - 0.2, async () => { // Perseverance in Jezero, microphone callout + laser + Ingenuity
    const scene = await marsGround({ seed: 8 }); const c = cam(40);
    const rover = await model('assets/perseverance.glb', 3.0); plant(scene, rover, 0, 0); rover.rotation.y = 0.5; scene.add(rover);
    const heli = await model('assets/ingenuity.glb', 1.2); heli.position.set(-9, 5, -18); scene.add(heli);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 2), new THREE.MeshStandardMaterial({ color: 0x7a4a30, roughness: 0.9 })); rock.position.set(3.6, groundY(scene, 3.6, -1.2) + 0.25, -1.2); scene.add(rock);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, blending: THREE.AdditiveBlending })); scene.add(beam);
    const spark = glowSprite(1.4, 0xff8a6a); spark.position.copy(rock.position).add(new THREE.Vector3(-0.3, 0.4, -0.2)); scene.add(spark);
    const mast = new THREE.Vector3(0.7, 2.2, 0.5);
    return { scene, camera: c, bloom: [0.5, 0.4, 0.8], exposure: 1.05,
      update(lt, dur, t) {
        const zap = t > a.clack - 6 && t < a.twospeeds && (Math.floor(t * 3) % 2 === 0);
        beam.visible = spark.visible = zap; if (zap) { const p0 = rover.localToWorld(mast.clone().divideScalar(rover.scale.x)); const p1 = spark.position; beam.position.copy(p0).lerp(p1, 0.5); beam.scale.y = p0.distanceTo(p1); beam.lookAt(p1); beam.rotateX(Math.PI / 2); }
        heli.position.y = rover.position.y + 4 + Math.sin(lt * 2) * 0.3; heli.rotation.y = lt * 0.3; heli.children[0].traverse?.(() => {});
        const k = ease(clamp((t - a.persev) / 10)); const cx = lerp(8, 6.5, k), cz = lerp(8.5, 6.5, k), ry = rover.position.y; c.position.set(cx, Math.max(groundY(scene, cx, cz) + 1.6, ry + lerp(2.4, 1.6, k)), cz); c.lookAt(lerp(0.5, 0, k), ry + 0.4, lerp(-1, -2, k));
      },
      overlay(ctx, lt, dur, t) { txt(ctx, 'Perseverance · Jezero Crater', W / 2, 200, { size: 34, a: win(t, a.persev + 0.5, a.persev + 7) }); label(ctx, '2 microphones', W / 2, 290, { size: 34, alpha: win(t, a.persev + 2.5, a.persev + 9) });
        label(ctx, '≈ 5 hours of Martian audio by Oct 2021', W / 2, 290, { size: 30, alpha: win(t, a.persev + 9.2, S(2) - 0.5) });
        label(ctx, 'laser zaps → how hard the rock is', 1400, 720, { size: 28, alpha: win(t, a.clack + 0.3, a.clack + 6) }); label(ctx, 'Ingenuity · ~80 m away', 560, 300, { size: 28, alpha: win(t, a.clack + 5, a.twospeeds) }); } };
  });
  add(a.twospeeds - 0.2, async () => { const scene = new THREE.Scene(); await space(scene, 0.3); const c = cam(); c.position.set(0, 0, 5);
    return { scene, camera: c, overlay(ctx, lt, dur, t) {
      const ap = fadeIn(t, a.twospeeds + 2.5); panel(ctx, 240, 220, 1440, 560, ap);
      txt(ctx, 'Speed of sound', W / 2, 280, { size: 40, a: ap });
      const bars = [['Earth · every pitch', 343, '#5AC8FF', a.twospeeds + 4], ['Mars · low pitch', 240, '#FF8A5A', a.twospeeds + 11], ['Mars · high pitch', 250, YEL, a.twospeeds + 14]];
      bars.forEach(([n, v, col, tt], i) => { const k = ease((t - tt) / 1.0); const y = 380 + i * 120; txt(ctx, n, 300, y, { size: 30, align: 'left', a: ap * fadeIn(t, tt - 0.3) }); ctx.save(); ctx.globalAlpha = ap; ctx.fillStyle = col; ctx.fillRect(720, y - 24, 2.4 * v * k, 48); ctx.restore(); txt(ctx, `${Math.round(v * k)} m/s`, 740 + 2.4 * v * k, y, { size: 30, align: 'left', a: ap * fadeIn(t, tt) }); });
      if (t > a.band) { const k = (t - a.band); const x = 360 + ((k * 300) % 1100); txt(ctx, '🎵 high notes arrive a hair before the bass', W / 2, 735, { size: 30, color: YEL, a: win(t, a.band + 0.3, a.fade) }); }
      if (t > a.fade) { txt(ctx, 'Sound fades in about ⅛ of the distance it carries on Earth', W / 2, 735, { size: 30, color: YEL, a: fadeIn(t, a.fade + 1.5) }); }
    } }; });
  add(a.luck - 0.2, async () => { // the lucky dust devil again, wide
    const scene = await marsGround({ seed: 14 }); const c = cam(46);
    const dd = dustDevil({ height: 110, radius: 7 }); scene.add(dd);
    const rover = await model('assets/perseverance.glb', 3.0); plant(scene, rover, 4, 6); rover.rotation.y = -0.9; scene.add(rover);
    return { scene, camera: c, bloom: [0.25, 0.4, 0.9], update(lt, dur, t) { dd.userData.update(lt); const k = clamp((t - a.luck) / (a.topice - a.luck)); const dx = lerp(-50, 4, k), dz = lerp(-80, 6, k); dd.position.set(dx, groundY(scene, dx, dz), dz); c.position.set(14, Math.max(groundY(scene, 14, 22) + 2, rover.position.y + 2.5), 22); c.lookAt(-6, rover.position.y + 6, -20); },
      overlay(ctx, lt, dur, t) { bigText(ctx, '1 in 200', W / 2, 260, { size: 120, color: YEL, alpha: win(t, a.luck + 7, a.calm), glow: 'rgba(255,200,60,0.6)' }); label(ctx, 'calm center of the whirlwind', W / 2, 260, { size: 32, alpha: win(t, a.calm + 2.5, a.topice) }); } };
  });
  add(a.topice - 0.2, layerShot(0, { note: 'sounds you could hear yourself', next: true, nextAt: a.easy }), { cut: true });

  // ============ AUDIBLE ============
  add(a.audible - 0.2, async () => { const scene = new THREE.Scene(); await space(scene, 0.35); const c = cam(); c.position.set(0, 0, 5);
    return { scene, camera: c, overlay(ctx, lt, dur, t) { const ap = ease(lt / 0.5); panel(ctx, 460, 230, 1000, 520, ap);
      headphones(ctx, W / 2, 360, ap); txt(ctx, 'Audible', W / 2, 470, { size: 54, a: ap }); txt(ctx, '3 months for $0.99/month', W / 2, 545, { size: 38, color: YEL, a: fadeIn(lt, 0.6) }); txt(ctx, '+ a $20 Audible bonus', W / 2, 600, { size: 34, a: fadeIn(lt, 1.0) });
      txt(ctx, 'Link in the description · affiliate link, not sponsored', W / 2, 690, { size: 24, weight: 600, color: 'rgba(220,228,255,0.9)', a: fadeIn(t, a.audible + 9) }); } }; }, { cut: true });

  // ============ LAYER 2 ============
  add(a.deeper - 0.2, layerShot(1), { cut: true });
  add(a.venus, async () => { // Venus globe, Venera descending
    const scene = new THREE.Scene(); await space(scene); const c = cam(36);
    const v = await globe('tex/venus_clouds.jpg', 3, { rough: 0.95, atmColor: 0xffd38a, atmK: 1.0 }); scene.add(v); sunLight(scene, [6, 2, 4], 3.4, 0.1);
    const lander = venera(); lander.scale.setScalar(0.25); scene.add(lander);
    return { scene, camera: c, bloom: [0.45, 0.4, 0.8], update(lt, dur, t) { v.rotation.y = lt * 0.02; const k = clamp((t - a.venera) / 14); lander.position.set(lerp(2.2, 1.2, k), lerp(2.6, 1.6, k), lerp(3.2, 2.1, k)); lander.rotation.set(0.3, lt * 0.2, 0); lander.visible = t > a.venera - 0.5; c.position.set(0, 0.6, 9.5 - lt * 0.05); c.lookAt(0.4, 0.4, 0); },
      overlay(ctx, lt, dur, t) { txt(ctx, 'Venus · 1982', W / 2, 200, { size: 34, a: win(t, a.venera + 0.5, a.think) }); label(ctx, 'Venera 13 & 14 · Soviet landers with microphones', W / 2, 280, { size: 30, alpha: win(t, a.venera + 2, a.think) }); } };
  });
  add(a.think - 0.2, async () => { // Venus surface heat
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xb46a2c); scene.fog = new THREE.FogExp2(0xb8692a, 0.03); const c = cam(44);
    const ground = new THREE.Mesh(E.terrain({ size: 260, seg: 240, height: 5, seed: 12, craters: 8 }), new THREE.MeshStandardMaterial({ map: await E.tex('tex/venus_surface.jpg', { repeat: [5, 5] }), color: 0xc47b48, roughness: 0.95, bumpMap: await E.tex('tex/venus_surface.jpg', { repeat: [5, 5], srgb: false }), bumpScale: 1.5 }));
    scene.add(ground); scene.userData.ground = ground; const lander = venera(); lander.position.set(1.5, groundY(scene, 1.5, -6), -6); scene.add(lander);
    scene.add(new THREE.HemisphereLight(0xffc27a, 0x5a2410, 1.8)); const d = new THREE.DirectionalLight(0xffb060, 1.6); d.position.set(10, 20, 5); scene.add(d);
    return { scene, camera: c, bloom: [0.4, 0.4, 0.8], update(lt) { c.position.set(-3 + lt * 0.08, 3.4, 5 - lt * 0.1); c.lookAt(1.5, 0.2, -6); },
      overlay(ctx, lt, dur, t) { ctx.save(); ctx.globalAlpha = 0.12 + 0.04 * Math.sin(t * 5); ctx.fillStyle = '#ff7a20'; ctx.fillRect(0, 0, W, H); ctx.restore();
        const t465 = a.think + 4; bigText(ctx, '465°C', W / 2, 250, { size: 130, color: YEL, alpha: win(t, t465, t465 + 5.5), glow: 'rgba(255,140,40,0.8)' }); label(ctx, 'hot enough to melt lead', W / 2, 360, { size: 32, alpha: win(t, t465 + 1.5, t465 + 5.5) });
        bigText(ctx, '90×', W / 2, 250, { size: 140, color: YEL, alpha: win(t, t465 + 5.6, a.designed - 3), glow: 'rgba(255,140,40,0.8)' }); label(ctx, "Earth's air pressure · like ~900 m underwater", W / 2, 360, { size: 32, alpha: win(t, t465 + 6, a.designed - 3) });
        label(ctx, 'Microphone built for ~800 K and 100× pressure', W / 2, 250, { size: 34, alpha: win(t, a.designed - 3, a.designed) });
        // survival timer
        if (t > a.designed) { const k = clamp((t - a.designed - 1.5) / 4); const mins = Math.round(lerp(0, 127, ease(k))); panel(ctx, 560, 160, 800, 230, win(t, a.designed, a.hear)); txt(ctx, 'Designed for: 32 min', W / 2, 220, { size: 34, a: win(t, a.designed + 0.3, a.hear) }); bigText(ctx, `Lasted: ${mins} min`, W / 2, 310, { size: 70, color: mins > 32 ? YEL : '#fff', alpha: win(t, a.designed + 1.2, a.hear) }); }
      } };
  });
  add(a.hear - 0.2, async () => { const scene = new THREE.Scene(); scene.background = gradientBg([[0, '#f0d79a'], [0.5, '#c27a38'], [1, '#5a2410']]); const c = cam(); c.position.set(0, 0, 5);
    return { scene, camera: c, overlay(ctx, lt, dur, t) {
      const top = fadeIn(t, a.hear + 9), bot = fadeIn(t, a.hear + 4);
      txt(ctx, 'Cloud tops: hundreds of km/h', W / 2, 200, { size: 40, a: top }); for (let i = 0; i < 8; i++) { const x = ((t * 900 + i * 260) % (W + 200)) - 100; ctx.save(); ctx.globalAlpha = top; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, 270); ctx.lineTo(x + 140, 270); ctx.stroke(); ctx.restore(); }
      txt(ctx, 'Surface wind: ~0.5 m/s', W / 2, 640, { size: 46, color: YEL, a: bot }); txt(ctx, 'slower than you walk (~1.4 m/s)', W / 2, 700, { size: 32, a: bot });
      for (let i = 0; i < 4; i++) { const x = ((t * 40 + i * 480) % (W + 200)) - 100; ctx.save(); ctx.globalAlpha = bot; ctx.strokeStyle = YEL; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, 780); ctx.lineTo(x + 60, 780); ctx.stroke(); ctx.restore(); }
      if (t > a.love) { panel(ctx, 660, 380, 600, 150, fadeIn(t, a.love)); txt(ctx, '🔇 no clean official recording', W / 2, 455, { size: 32, a: fadeIn(t, a.love) }); }
    } }; }, { cut: true });
  add(a.titan - 0.2, async () => { // Titan + Huygens
    const scene = new THREE.Scene(); await space(scene); const c = cam(34);
    const ti = await globe('tex/titan.jpg', 2.5, { rough: 1, atmColor: 0xffa040, atmK: 1.6 }); scene.add(ti);
    const haze = E.atmosphere(2.5 * 1.002, 0xffb060, 1.6, 0.9, true); ti.add(haze);
    const sat = await saturn(9); sat.position.set(-30, 6, -60); scene.add(sat);
    const probe = await model('assets/huygens.glb', 0.35); scene.add(probe); sunLight(scene, [6, 2, 5], 3.2, 0.1);
    return { scene, camera: c, bloom: [0.4, 0.4, 0.8], update(lt, dur, t) { ti.rotation.y = lt * 0.02; const k = clamp((t - a.huy) / 12); probe.position.set(lerp(1.2, 0.9, k), lerp(2.6, 2.0, k), lerp(2.2, 1.6, k)); probe.rotation.set(lt * 0.3, lt * 0.2, 0); probe.visible = t > a.huy - 0.5; c.position.set(0, 0.8, 8.5 - lt * 0.06); c.lookAt(0.4, 0.6, 0); },
      overlay(ctx, lt, dur, t) { txt(ctx, "Titan · Saturn's biggest moon", W / 2, 200, { size: 34, a: win(t, a.titan + 0.3, a.huy) }); label(ctx, 'Huygens · Jan 14, 2005', W / 2, 200, { size: 32, alpha: win(t, a.huy + 1.5, a.catch) }); label(ctx, 'Farthest landing ever made', W / 2, 290, { size: 30, alpha: win(t, a.huy + 5, a.catch), border: 'rgba(255,215,80,0.8)' }); } };
  });
  add(a.catch - 0.2, async () => { // inside Titan's haze, parachute descent
    const scene = new THREE.Scene(); scene.background = gradientBg([[0, '#d99a4a'], [0.6, '#b8742e'], [1, '#6e3e16']]); scene.fog = new THREE.FogExp2(0xc0803a, 0.05); const c = cam(40);
    const probe = await model('assets/huygens.glb', 1.1); scene.add(probe);
    const chute = new THREE.Mesh(new THREE.SphereGeometry(1.6, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2.4), new THREE.MeshStandardMaterial({ color: 0xffe2b0, side: THREE.DoubleSide, roughness: 0.8 })); chute.position.y = 4.2; scene.add(chute);
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([0, 1, 2, 3, 4, 5].flatMap((i) => [new THREE.Vector3(0, 0.5, 0), new THREE.Vector3(Math.cos(i) * 1.3, 3.6, Math.sin(i) * 1.3)])), new THREE.LineBasicMaterial({ color: 0xfff0d0 })); scene.add(lines);
    const r = E.rng(3); const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 3000 }, () => (r() - 0.5) * 40)), 3)), new THREE.PointsMaterial({ color: 0xffe0b0, size: 0.06, transparent: true, opacity: 0.6 })); scene.add(motes);
    scene.add(new THREE.HemisphereLight(0xffd29a, 0x6a3a10, 2.0));
    return { scene, camera: c, bloom: [0.3, 0.4, 0.85], update(lt) { const sw = Math.sin(lt * 0.8) * 0.06; [probe, chute, lines].forEach((o) => { o.rotation.z = sw; o.rotation.y = lt * 0.15; }); motes.position.y = (lt * 2.5) % 20; c.position.set(Math.sin(lt * 0.05) * 7, 1.5, Math.cos(lt * 0.05) * 7); c.lookAt(0, 1.4, 0); },
      overlay(ctx, lt, dur, t) { // sampling every 2 s graphic
        const ap = win(t, a.catch + 3, S(3) - 0.3); panel(ctx, 520, 760, 880, 150, ap); for (let i = 0; i < 14; i++) { const on = Math.floor((t - a.catch) / 0.6) % 14 >= i; ctx.save(); ctx.globalAlpha = ap; ctx.fillStyle = on ? YEL : 'rgba(255,255,255,0.25)'; const hh = 20 + 40 * Math.abs(Math.sin(i * 1.7)); ctx.fillRect(570 + i * 56, 835 - hh / 2, 30, hh); ctx.restore(); }
        txt(ctx, 'one loudness reading every 2 seconds', W / 2, 785, { size: 26, a: ap, weight: 600 }); } };
  });
  add(a.radar - 0.2, async () => { // radar echoes: ground rushing up
    const scene = new THREE.Scene(); scene.background = gradientBg([[0, '#c88a40'], [1, '#6a3a14']]); scene.fog = new THREE.FogExp2(0xa86a30, 0.012); const c = cam(55);
    const g = new THREE.Mesh(E.terrain({ size: 600, seg: 220, height: 10, seed: 21, craters: 5 }), new THREE.MeshStandardMaterial({ map: await E.tex('tex/titan.jpg', { repeat: [4, 4] }), color: 0xb07040, roughness: 1 })); scene.add(g);
    const probe = await model('assets/huygens.glb', 2); scene.add(probe); scene.add(new THREE.HemisphereLight(0xffd29a, 0x6a3a10, 2.2));
    const pulses = Array.from({ length: 4 }, () => { const m = waveRing(0x9fffd0); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });
    return { scene, camera: c, bloom: [0.6, 0.4, 0.6], update(lt, dur, t) { const k = clamp((t - a.radar) / (a.alien - a.radar)); const alt = lerp(160, 6, ease(k)); probe.position.set(0, alt, 0); c.position.set(10, alt + 6, 18); c.lookAt(0, alt * 0.4, 0); pulses.forEach((m, i) => { const q = ((lt * 0.8 + i / 4) % 1); m.position.set(0, lerp(alt, 1, q), 0); m.scale.setScalar(2 + q * 20); m.material.opacity = (1 - q) * 0.8; }); },
      overlay(ctx, lt, dur, t) { const k = clamp((t - a.radar) / (a.alien - a.radar)); txt(ctx, `altitude ≈ ${Math.round(lerp(160, 6, ease(k)) / 10) * 10 || 0} m (illustrative)`, W - 360, 200, { size: 26, weight: 600, a: win(t, a.radar + 1, a.alien) }); label(ctx, 'radar echoes → sound', W / 2, 200, { size: 32, alpha: win(t, a.radar + 3, S(4)) }); } };
  }, { cut: true });
  add(a.creep - 0.2, async () => { // Apollo 10 far side, Earth hidden
    const scene = new THREE.Scene(); await space(scene); const c = cam(40);
    const moon = await globe('tex/moon.jpg', 5, { bump: 'tex/moon.jpg', bumpScale: 0.05 }); scene.add(moon);
    const earth = await E.earth({ radius: 1.3 }); earth.position.set(0, 0, -60); scene.add(earth);
    const lm = await model('assets/lm.glb', 0.5); scene.add(lm); const csm = await model('assets/apollo_soyuz.glb', 0.9); scene.add(csm);
    sunLight(scene, [8, 3, 2], 3.0, 0.06);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.85], update(lt, dur, t) { const ang = 1.2 - lt * 0.03; csm.position.set(Math.sin(ang) * 6.0, 0.6, Math.cos(ang) * 6.0); lm.position.set(Math.sin(ang + 0.15) * 5.6, 0.2, Math.cos(ang + 0.15) * 5.6); csm.rotation.y = ang + 1.5; lm.rotation.y = lt * 0.1;
        c.position.set(Math.sin(ang + 0.02) * 8.5, 1.2, Math.cos(ang + 0.02) * 8.5); c.lookAt(Math.sin(ang + 0.08) * 5.8, 0.4, Math.cos(ang + 0.08) * 5.8); moon.rotation.y = lt * 0.004; },
      overlay(ctx, lt, dur, t) { txt(ctx, 'May 1969 · Apollo 10', W / 2, 200, { size: 34, a: win(t, a.may + 0.5, a.started) }); label(ctx, 'Snoopy (lunar module) · Stafford & Cernan', W / 2 - 360, 290, { size: 26, alpha: win(t, a.may + 4, a.started - 5) }); label(ctx, 'Charlie Brown (command module) · Young', W / 2 + 360, 290, { size: 26, alpha: win(t, a.may + 6, a.started - 5) });
        label(ctx, 'No contact with Earth', W / 2, 290, { size: 32, alpha: win(t, a.started - 5, S(5) + 0.4), border: 'rgba(255,120,120,0.8)' });
        const q = win(t, S(5) + 0.5, Se(5)); panel(ctx, 460, 300, 1000, 210, q); txt(ctx, '“That music even sounds outer-spacey,', W / 2, 375, { size: 34, a: q, weight: 600 }); txt(ctx, 'doesn\'t it? ... That whistling sound?”', W / 2, 425, { size: 34, a: q, weight: 600 }); txt(ctx, '— Gene Cernan, 102:13 mission time', W / 2, 475, { size: 24, color: YEL, a: q, weight: 600 }); } };
  });
  add(a.what - 0.2, async () => { // two radios interfering
    const scene = new THREE.Scene(); await space(scene, 0.35); const c = cam(); c.position.set(0, 0, 5);
    return { scene, camera: c, overlay(ctx, lt, dur, t) { const ap = fadeIn(t, a.answer + 3); panel(ctx, 260, 260, 1400, 440, ap);
      radio(ctx, 560, 480, 'Snoopy radio', ap); radio(ctx, 1360, 480, 'Charlie Brown radio', ap);
      for (let i = 0; i < 6; i++) { const q = ((t * 0.6 + i / 6) % 1); ctx.save(); ctx.globalAlpha = ap * (1 - q); ctx.strokeStyle = '#5AC8FF'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(560, 480, 40 + q * 380, -0.6, 0.6); ctx.stroke(); ctx.strokeStyle = '#FF8A5A'; ctx.beginPath(); ctx.arc(1360, 480, 40 + q * 380, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke(); ctx.restore(); }
      txt(ctx, 'interference → whistle', W / 2, 630, { size: 36, color: YEL, a: fadeIn(t, a.answer + 9) });
      if (t > a.weknow) { panel(ctx, 460, 300, 1000, 300, fadeIn(t, a.weknow)); txt(ctx, 'Apollo 11 heard it too', W / 2, 370, { size: 40, a: fadeIn(t, a.weknow) }); txt(ctx, 'Armstrong: like “wind whipping around trees”', W / 2, 450, { size: 30, a: fadeIn(t, a.weknow + 6), weight: 600 }); txt(ctx, 'It stopped once the lunar module landed', W / 2, 520, { size: 28, color: YEL, a: fadeIn(t, a.weknow + 9), weight: 600 }); }
    } }; }, { cut: true });

  // ============ LAYER 3 ============
  add(a.sofar - 0.2, layerShot(2, { prev: 1, at: a.sofar + 3 }), { cut: true });
  add(a.insight - 0.2, async () => { // InSight on Mars
    const scene = await marsGround({ seed: 30, height: 2 }); const c = cam(40);
    const lander = await model('assets/insight.glb', 6); plant(scene, lander, 0, 0, 0.1); lander.rotation.y = 0.4; scene.add(lander);
    return { scene, camera: c, bloom: [0.3, 0.4, 0.9], update(lt) { c.position.set(9 - lt * 0.1, 3.4, 9); c.lookAt(0, 1, 0); },
      overlay(ctx, lt, dur, t) { txt(ctx, 'InSight · 2018', W / 2, 200, { size: 34, a: win(t, a.insight + 0.4, a.over) }); label(ctx, 'seismometer: feels the planet shake', W / 2, 290, { size: 30, alpha: win(t, a.insight + 3, a.over) });
        if (t > a.over) { const k = ease((t - a.over) / 2.5); bigText(ctx, `${Math.round(lerp(0, 1300, k)).toLocaleString()}+ marsquakes`, W / 2, 250, { size: 80, color: YEL, alpha: win(t, a.over + 0.2, a.over + 5) }); bigText(ctx, 'Magnitude 5', W / 2, 250, { size: 100, color: YEL, alpha: win(t, a.over + 5.2, a.sped), glow: 'rgba(255,180,60,0.6)' }); label(ctx, 'May 4, 2022 · largest quake detected on another planet (old record 4.2)', W / 2, 350, { size: 26, alpha: win(t, a.over + 6, a.sped) }); } } };
  });
  add(a.sped - 0.2, async () => { // Mars cross-section with seismic waves
    const scene = new THREE.Scene(); await space(scene); const c = cam(36);
    const m = await globe('tex/mars8k.jpg', 3, { bump: 'tex/mars8k.jpg', bumpScale: 0.6, rough: 1, atmColor: 0xffa070, atmK: 0.5 }); scene.add(m); sunLight(scene, [6, 3, 5], 3.2, 0.12);
    const rings = Array.from({ length: 6 }, () => { const r = waveRing(0xffd080); scene.add(r); return r; });
    return { scene, camera: c, bloom: [0.6, 0.4, 0.5], update(lt, dur, t) { m.rotation.y = 0.8 + lt * 0.02; c.position.set(0, 1, 10); c.lookAt(0, 0, 0); const on = t > S(6) - 0.5 && t < Se(6) + 1; rings.forEach((r, i) => { r.visible = on; const q = ((lt * 0.5 + i / 6) % 1); r.position.set(-1.2, 1.1, 2.6); r.lookAt(c.position); r.scale.setScalar(0.1 + q * 3.2); r.material.opacity = (1 - q) * 0.8; }); } };
  });
  add(a.stranger - 0.2, async () => { // meteoroid impact
    const scene = await marsGround({ seed: 41, height: 3 }); const c = cam(50);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xff5a20, emissiveIntensity: 1.5 })); scene.add(rock);
    const trail = glowSprite(10, 0xff9a40); scene.add(trail);
    const flashes = [0, 1, 2].map(() => { const s = glowSprite(14, 0xffd080); scene.add(s); return s; });
    const craters = [[-6, -30], [3, -38], [10, -26]].map(([x, z]) => { const m = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.4, 48), new THREE.MeshStandardMaterial({ color: 0x3a2014, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.set(x, groundY(scene, x, z) + 0.15, z); scene.add(m); return m; });
    const tImp = a.stranger + 6;
    return { scene, camera: c, bloom: [0.9, 0.5, 0.6], update(lt, dur, t) { c.position.set(0, 8, 20); c.lookAt(2, 3, -30);
        const k = clamp((t - (tImp - 3)) / 3); rock.position.set(lerp(-60, 2, k), lerp(70, 6, k), lerp(-120, -32, k)); rock.visible = k < 1; trail.position.copy(rock.position); trail.visible = k > 0 && k < 1;
        flashes.forEach((f, i) => { const tt = t - tImp - i * 0.15; f.position.set(craters[i].position.x, 2, craters[i].position.z); f.visible = tt > 0 && tt < 1.2; f.material.opacity = 1 - tt / 1.2; f.scale.setScalar(6 + tt * 20); }); craters.forEach((m) => { m.visible = t > tImp; }); },
      overlay(ctx, lt, dur, t) { label(ctx, 'Sept 5, 2021 · space rock hits Mars', W / 2, 200, { size: 32, alpha: win(t, a.stranger + 1, S(7)) }); label(ctx, '3 pieces · 3 craters', W / 2, 290, { size: 30, alpha: win(t, tImp + 1, S(7)) });
        if (t > a.bloops) { ['enters the air', 'blows apart', 'hits the ground'].forEach((s, i) => label(ctx, `${i + 1}. ${s}`, 420 + i * 540, 260, { size: 30, alpha: win(t, a.bloops + 1 + i * 1.6, a.why) })); }
        if (t > a.why) { panel(ctx, 460, 220, 1000, 200, win(t, a.why, a.scary)); txt(ctx, 'warm air after sunset: low sounds arrive first', W / 2, 290, { size: 32, a: win(t, a.why + 0.5, a.scary) }); txt(ctx, 'bang → bloop', W / 2, 360, { size: 40, color: YEL, a: win(t, a.why + 4, a.scary) }); }
        if (t > a.scary) { bigText(ctx, '~1%', W / 2, 260, { size: 130, color: YEL, alpha: fadeIn(t, a.scary + 1.5), glow: 'rgba(255,180,60,0.6)' }); label(ctx, "Mars's air vs Earth's · more rocks reach the ground", W / 2, 370, { size: 30, alpha: fadeIn(t, a.scary + 2) }); } } };
  }, { cut: true });

  // ============ LAYER 4 ============
  add(a.leave - 0.2, layerShot(3, { prev: 2, at: a.leave + 2 }), { cut: true });
  add(a.trick - 0.2, async () => { // plasma explainer
    const scene = new THREE.Scene(); await space(scene, 0.3); const c = cam(); c.position.set(0, 0, 5); const r = E.rng(9); const P = Array.from({ length: 70 }, () => [r() * W, 200 + r() * 600, r() * 6]);
    return { scene, camera: c, overlay(ctx, lt, dur, t) { const ap = fadeIn(t, a.trick + 1.5); panel(ctx, 300, 180, 1320, 640, ap);
      P.forEach(([x, y, p]) => { if (x < 340 || x > 1580) return; ctx.save(); ctx.globalAlpha = ap; ctx.fillStyle = '#7fd0ff'; ctx.beginPath(); ctx.arc(x + Math.sin(t * 4 + x * 0.02) * 18, y, 6, 0, 7); ctx.fill(); ctx.restore(); });
      txt(ctx, 'Plasma: gas with its electrons knocked loose', W / 2, 240, { size: 36, a: ap }); txt(ctx, 'electrons ripple in waves → some at audio frequencies', W / 2, 760, { size: 30, color: YEL, a: fadeIn(t, a.trick + 9) }); } };
  });
  add(a.first - 0.2, async () => { // Earth, radiation belts, Van Allen Probes
    const scene = new THREE.Scene(); await space(scene); const c = cam(36);
    const e = await E.earth({ radius: 1, hi: true }); scene.add(e);
    const belts = [1.6, 2.6].map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.45 + i * 0.35, 48, 160), new THREE.MeshBasicMaterial({ color: i ? 0x7a6bff : 0x4adfff, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI / 2; m.scale.z = 1.5; scene.add(m); return m; });
    const probes = [await model('assets/vanallen.glb', 0.25), await model('assets/vanallen.glb', 0.25)]; probes.forEach((p) => scene.add(p)); sunLight(scene, [5, 2, 4], 3.0, 0.1);
    return { scene, camera: c, bloom: [0.6, 0.6, 0.6], update(lt) { e.rotation.y = lt * 0.03; probes.forEach((p, i) => { const ang = lt * 0.12 + i * 0.5; p.position.set(Math.cos(ang) * 2.3, Math.sin(ang * 0.5) * 0.3, Math.sin(ang) * 2.3); p.rotation.y = lt; }); c.position.set(0, 1.6, 7.6 - lt * 0.02); c.lookAt(0, 0, 0); },
      overlay(ctx, lt, dur, t) { label(ctx, "NASA's Van Allen Probes · Earth's radiation belts", W / 2, 200, { size: 30, alpha: win(t, a.first + 0.5, S(8)) }); label(ctx, '“chorus” · “alien birds”', W / 2, 200, { size: 34, alpha: win(t, a.earthch + 4, a.hobby) });
        label(ctx, 'may help push electrons to dangerous energies', W / 2, 200, { size: 30, alpha: win(t, a.hobby + 4, a.saturn), border: 'rgba(255,120,120,0.8)' }); } };
  });
  add(a.saturn - 0.2, async () => { // Saturn with auroras + Cassini
    const scene = new THREE.Scene(); await space(scene); const c = cam(34);
    const s = await saturn(2); scene.add(s); sunLight(scene, [6, 2, 3], 3.4, 0.08);
    const aur = E.atmosphere(2.06, 0x6affc8, 6, 1.4); aur.scale.set(0.55, 1.0, 0.55); aur.position.y = 1.85; s.add(aur);
    const cas = await model('assets/cassini.glb', 0.6); scene.add(cas);
    return { scene, camera: c, bloom: [0.55, 0.5, 0.6], update(lt) { s.rotation.y = lt * 0.02; cas.position.set(2.6 - lt * 0.02, 0.9, 4.5); cas.rotation.set(0.2, lt * 0.08, 0); c.position.set(1.0, 3.2, 9.6 - lt * 0.04); c.lookAt(0, 0.1, 0); },
      overlay(ctx, lt, dur, t) { label(ctx, "Cassini · heard Saturn's aurora radio from 374 million km", W / 2, 200, { size: 28, alpha: win(t, a.saturn + 5, S(9)) }); label(ctx, 'pitched down 44× · 27 min squeezed into ~1 min', W / 2, 290, { size: 26, alpha: win(t, a.saturn + 11, S(9)) }); } };
  });
  add(a.gany - 0.2, async () => { // Jupiter, Ganymede, Juno flyby
    const scene = new THREE.Scene(); await space(scene); const c = cam(36);
    const jup = await globe('tex/jupiter.jpg', 30, { rough: 1 }); jup.position.set(-55, 4, -90); scene.add(jup);
    const g = await globe('tex/ganymede.jpg', 2, { bump: 'tex/ganymede.jpg', bumpScale: 0.3, rough: 1 }); g.userData.mesh.material.color.set(0xe0d2bc); scene.add(g);
    const juno = await model('assets/juno.glb', 0.9); scene.add(juno); sunLight(scene, [6, 2, 5], 3.2, 0.08);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.8], update(lt, dur, t) { g.rotation.y = lt * 0.03; const k = clamp((t - a.june) / 18); juno.position.set(lerp(5, -5, ease(k)), 1.0, lerp(3.5, 2.8, k)); juno.rotation.set(0.3, lt * 0.5, 0); c.position.set(0, 1.2, 9); c.lookAt(0, 0.3, 0); },
      overlay(ctx, lt, dur, t) { label(ctx, 'Ganymede · bigger than Mercury · has its own magnetic field', W / 2, 200, { size: 28, alpha: win(t, a.gany + 1, a.june) }); label(ctx, 'Juno · June 7, 2021 · 645 miles up · ~41,600 mph', W / 2, 200, { size: 28, alpha: win(t, a.june + 0.5, S(10)) });
        label(ctx, 'pitch jump → new region of its magnetic bubble', W / 2, 200, { size: 28, alpha: win(t, a.jump + 0.5, a.allth) }); } };
  });

  // ============ LAYER 5 ============
  add(a.allth - 0.2, layerShot(4, { prev: 3, at: a.allth + 4 }), { cut: true });
  add(a.voy - 0.2, async () => { // Voyager at the edge of the heliosphere
    const scene = new THREE.Scene(); await space(scene, 0.7); const c = cam(40);
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(30, 96, 64), new THREE.MeshBasicMaterial({ color: 0x3a7aff, transparent: true, opacity: 0.08, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); bubble.scale.set(1, 1, 1.6); bubble.position.set(0, 0, 16); scene.add(bubble);
    const edge = E.atmosphere(30, 0x6aa8ff, 3, 0.7); edge.scale.copy(bubble.scale); edge.position.copy(bubble.position); scene.add(edge);
    const sunS = glowSprite(3, 0xfff2d0); sunS.position.set(0, 0, 16); scene.add(sunS);
    const v = await model('assets/voyager.glb', 0.9); v.position.set(0, 0.4, -32.5); scene.add(v); sunLight(scene, [0, 0, 20], 2.6, 0.12);
    const rings = Array.from({ length: 4 }, () => { const m = waveRing(0x8fe0ff); scene.add(m); return m; });
    return { scene, camera: c, bloom: [0.6, 0.5, 0.6], update(lt, dur, t) { v.rotation.y = lt * 0.05; const k = ease(clamp((t - a.voy) / 8)); c.position.set(lerp(30, 3, k), lerp(25, 1.2, k), lerp(40, -28.5, k)); c.lookAt(lerp(0, 0, k), lerp(0, 0.4, k), lerp(0, -32.5, k));
        const on = t > a.sunthrows + 3; rings.forEach((m, i) => { m.visible = on; const q = ((lt * 0.4 + i / 4) % 1); m.position.copy(v.position); m.lookAt(c.position); m.scale.setScalar(0.4 + q * 4); m.material.opacity = (1 - q) * 0.7; }); },
      overlay(ctx, lt, dur, t) { label(ctx, 'Voyager 1 · launched 1977', W / 2, 200, { size: 32, alpha: win(t, a.voy + 0.4, a.voy + 5) }); label(ctx, 'Aug 2012 · first spacecraft in interstellar space', W / 2, 200, { size: 30, alpha: win(t, a.voy + 5, a.sign) });
        label(ctx, 'solar bursts made the gas ring · Oct–Nov 2012 & Apr–May 2013', W / 2, 200, { size: 26, alpha: win(t, a.sunthrows + 4, S(11)) }); label(ctx, 'higher pitch = denser gas', W / 2, 290, { size: 28, alpha: win(t, a.sunthrows + 9, S(11)) });
        label(ctx, 'played straight from the data · no pitch shift', W / 2, 200, { size: 28, alpha: win(t, a.special + 0.5, a.led) }); label(ctx, 'now about 1 light-day from Earth', W / 2, 200, { size: 32, alpha: win(t, a.led + 5, a.everything), border: 'rgba(255,215,80,0.8)' }); } };
  });

  // ============ LAYER 6 ============
  add(a.everything - 0.2, layerShot(5, { prev: 4, at: a.everything + 5 }), { cut: true });
  add(a.perseus - 0.2, async () => { // Perseus cluster, ripples in hot gas
    const scene = new THREE.Scene(); await space(scene, 0.25); const c = cam(45); const r = E.rng(17);
    const gas = glowSprite(30, 0x4a3cc0); gas.material.opacity = 0.35; scene.add(gas); const gas2 = glowSprite(12, 0x8a5ad0); gas2.material.opacity = 0.5; scene.add(gas2); const core = glowSprite(2.0, 0xffe0ff); scene.add(core);
    for (let i = 0; i < 120; i++) { const s = glowSprite(0.12 + r() * 0.5, r() > 0.6 ? 0xffe8c8 : 0xcbd8ff); s.position.set((r() - 0.5) * 26, (r() - 0.5) * 15, (r() - 0.5) * 10); scene.add(s); }
    const rings = Array.from({ length: 7 }, () => { const m = waveRing(0xc07ae0); scene.add(m); return m; });
    return { scene, camera: c, bloom: [0.55, 0.5, 0.45], update(lt, dur, t) { c.position.set(0, 0, lerp(22, 12, ease(clamp(lt / 20)))); c.lookAt(0, 0, 0); const on = t > a.in2003 + 3; rings.forEach((m, i) => { m.visible = on; const q = ((lt * 0.12 + i / 7) % 1); m.scale.setScalar(0.6 + q * 11); m.material.opacity = (1 - q) * 0.3; }); },
      overlay(ctx, lt, dur, t) { label(ctx, 'Perseus galaxy cluster · ~240 million light-years', W / 2, 200, { size: 30, alpha: win(t, a.perseus + 0.4, a.in2003) }); label(ctx, 'Chandra X-ray, 2003: pressure waves = real sound', W / 2, 200, { size: 30, alpha: win(t, a.in2003 + 1, a.problem) });
        bigText(ctx, '57 octaves', W / 2, 250, { size: 100, color: YEL, alpha: win(t, a.problem + 2, a.in2022), glow: 'rgba(255,160,255,0.6)' }); label(ctx, 'below middle C · one wave takes millions of years', W / 2, 350, { size: 28, alpha: win(t, a.problem + 3, a.in2022) });
        label(ctx, 'raised 57–58 octaves · 144–288 quadrillion × higher', W / 2, 200, { size: 30, alpha: win(t, a.in2022 + 1, S(12)) }); } };
  });

  // ============ LAYER 7 ============
  add(a.onemore - 0.2, layerShot(6, { prev: 5, at: a.onemore + 3 }), { cut: true });
  add(a.sep14 - 0.2, async () => { // Earth with LIGO sites
    const scene = new THREE.Scene(); await space(scene); const c = cam(30);
    const e = await E.earth({ radius: 2, hi: true }); e.userData.uni.sunDir.value.set(0.4, 0.5, 1).normalize(); scene.add(e); e.rotation.y = 0.15;
    const pin = (lat, lon, col) => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: col })); const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180; p.position.set(-2.02 * Math.sin(phi) * Math.cos(th), 2.02 * Math.cos(phi), 2.02 * Math.sin(phi) * Math.sin(th)); e.add(p); const g = glowSprite(0.5, col); g.position.copy(p.position); e.add(g); };
    pin(30.56, -90.77, 0xffd84d); pin(46.45, -119.41, 0x5ac8ff);
    const rings = Array.from({ length: 5 }, () => { const m = waveRing(0xffffff); scene.add(m); return m; });
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], update(lt) { c.position.set(0, 1.2, 9); c.lookAt(0, 0.5, 0); rings.forEach((m, i) => { const q = ((lt * 0.3 + i / 5) % 1); m.position.set(0, 0, -6 + q * 14); m.scale.setScalar(4 - q * 0.5); m.material.opacity = (1 - q) * 0.07 * (lt > 2 ? 1 : 0); }); },
      overlay(ctx, lt, dur, t) { label(ctx, 'LIGO · Livingston, Louisiana', 520, 380, { size: 26, alpha: win(t, a.sep14 + 2, a.signal) }); label(ctx, 'LIGO · Hanford, Washington', 520, 300, { size: 26, alpha: win(t, a.sep14 + 2.5, a.signal) }); label(ctx, 'Sept 14, 2015', W / 2, 200, { size: 32, alpha: win(t, a.sep14 + 0.3, a.signal) }); } };
  });
  add(a.signal - 0.2, spacetimeShot({ merge: true, a }));
  add(a.outro - 0.2, async () => { const scene = new THREE.Scene(); await space(scene, 0.4); const c = cam(); c.position.set(0, 0, 5);
    return { scene, camera: c, overlay(ctx, lt, dur, t) { const k = clamp((t - a.outro) / (a.want - a.outro)); iceberg(ctx, Math.min(6, Math.floor(k * 7.5)), 1);
      if (t > a.want) { panel(ctx, 1320, 380, 540, 260, fadeIn(t, a.want)); txt(ctx, 'Which one creeped you out', 1590, 450, { size: 30, a: fadeIn(t, a.want) }); txt(ctx, 'the most? 👇', 1590, 500, { size: 30, a: fadeIn(t, a.want) }); txt(ctx, 'Tell me in the comments', 1590, 570, { size: 24, color: YEL, a: fadeIn(t, a.want + 1), weight: 600 }); }
      if (t > a.dont) { panel(ctx, 60, 380, 520, 220, fadeIn(t, a.dont)); txt(ctx, 'Audible · 3 months $0.99/mo', 320, 450, { size: 28, a: fadeIn(t, a.dont) }); txt(ctx, '+ $20 bonus · link below', 320, 510, { size: 26, color: YEL, a: fadeIn(t, a.dont + 0.4), weight: 600 }); } } }; }, { cut: true });

  // ---------- global overlay: clip tags + waveform ----------
  const SRC = { 1: 'NASA/JPL-Caltech/LANL/CNES', 2: 'NASA/JPL-Caltech/ASU/MSSS/LANL/CNES/IRAP', 3: 'ESA · reconstructed from Huygens data', 4: 'ESA/NASA/JPL/Univ. of Arizona', 5: 'NASA · Apollo 10 onboard tape', 6: 'NASA/JPL-Caltech/CNES', 7: 'NASA/JPL-Caltech/CNES/IPGP', 8: 'NASA/Univ. of Iowa', 9: 'NASA/JPL/Univ. of Iowa', 10: 'NASA/JPL-Caltech/SwRI/Univ. of Iowa', 11: 'NASA/JPL-Caltech/Univ. of Iowa', 12: 'NASA/CXC/SAO/K.Arcand, SYSTEM Sounds', 13: 'LIGO Open Science Center data' };
  const COL = { 'REAL RECORDING': '#5AFFA0', 'CONVERTED DATA': '#5AC8FF', 'REAL DATA, RECONSTRUCTED': '#FFD84D', 'REAL SOUND WAVES, PITCHED UP': '#FF9EF0' };
  function overlay(ctx, t) {
    for (const c of CL) {
      if (t < c.start - 0.2 || t > c.end + 0.3) continue;
      const ap = win(t, c.start - 0.2, c.end + 0.3, 0.25); const col = COL[c.tag] || '#fff';
      badge(ctx, c.tag, SRC[c.cue], ap, col);
      if (!(c.cue === 1 && c.start > 5)) waveform(ctx, c.env, clamp((t - c.start) / (c.end - c.start)), ap * (c.cue === 1 ? 0.0 : 1), col);
    }
  }
  return { duration: END, captions: caps, shots, overlay, xfade: 0.5, renderScale: 0.8 };
}

// ---------- shared shot factories ----------
function layerShot(i, { prev = i - 1, at: tat = null, note = null, next = false, nextAt = 0 } = {}) {
  return async () => { const scene = new THREE.Scene(); await space(scene, 0.4); const c = cam(); c.position.set(0, 0, 5);
    return { scene, camera: c, overlay(ctx, lt, dur, t) { const act = next && t > nextAt ? i + 1 : (tat && t < tat ? prev : i); iceberg(ctx, act, ease(lt / 0.5), { reveal: Math.max(act + 1, i + 1) });
      if (note) txt(ctx, note, W / 2 - 420, 190, { size: 30, color: YEL, a: fadeIn(lt, 0.6) * (next && t > nextAt ? 0 : 1) });
      txt(ctx, `LAYER ${act + 1}`, W / 2, 60, { size: 44, font: 'Anton', weight: 400, color: YEL, a: fadeIn(lt, 0.3) }); } }; };
}
function spacetimeShot({ merge = false, a = null } = {}) {
  return async () => {
    const scene = new THREE.Scene(); await space(scene, 0.35); const c = cam(42);
    const N = 140, S = 60; const geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
    const base = geo.attributes.position.array.slice();
    const grid = new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: 0x5aa8ff, transparent: true, opacity: 0.35 }));
    scene.add(grid);
    const bh = [0, 1].map(() => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000 }))); const ring = glowSprite(3.2, 0xffb070); g.add(ring); scene.add(g); return g; });
    const wf = grid.geometry; let wbase = null;
    return { scene, camera: c, bloom: [0.8, 0.5, 0.3], update(lt, dur, t) {
      const tm = merge ? (a.colliding + 0.5) : 1e9; const pre = merge ? Math.max(0.15, (tm - t) / (tm - a.signal)) : 0.6;
      const sep = merge ? (t < tm ? 4 * pre ** 0.5 : 0) : 3; const om = merge ? 0.6 / Math.max(0.12, pre) ** 1.5 : 1.4;
      bh.forEach((g, i) => { const ang = t * om + i * Math.PI; g.position.set(Math.cos(ang) * sep, 2.2, Math.sin(ang) * sep); g.visible = !(merge && t >= tm && i === 1); g.scale.setScalar(merge && t >= tm ? 1.35 : 1); });
      if (!wbase) wbase = wf.attributes.position.array.slice();
      const p = wf.attributes.position.array; const kAmp = merge ? (t < tm ? 0.4 + (1 - pre) * 1.2 : 1.6 * Math.exp(-(t - tm) * 0.5)) : 0.6;
      for (let j = 0; j < p.length; j += 3) { const x = wbase[j], z = wbase[j + 2]; const r = Math.hypot(x, z) + 0.001; const th = Math.atan2(z, x);
        p[j + 1] = -3.2 / (1 + r * 0.6) + Math.sin(r * 0.9 - t * om * 2 * 1.6 + 2 * th) * kAmp * Math.exp(-r * 0.04) * 0.5; }
      wf.attributes.position.needsUpdate = true;
      c.position.set(Math.sin(lt * 0.05) * 22, 13, Math.cos(lt * 0.05) * 22); c.lookAt(0, 0, 0);
    },
    overlay(ctx, lt, dur, t) { if (!merge) { txt(ctx, 'space itself shaking', W / 2, 200, { size: 36, color: '#FFD84D', a: fadeIn(lt, 0.8) }); return; }
      label(ctx, 'two black holes · ~36 and ~29 Suns', W / 2, 200, { size: 32, alpha: win(t, a.signal + 1, a.math) });
      if (t > a.math) { panel(ctx, 560, 160, 800, 260, win(t, a.math, a.crash)); txt(ctx, '36 + 29 = 65', W / 2, 225, { size: 52, a: win(t, a.math + 1, a.crash) }); txt(ctx, 'final black hole: 62', W / 2, 295, { size: 44, a: win(t, a.math + 3, a.crash) }); txt(ctx, '3 Suns → gravitational waves', W / 2, 365, { size: 40, color: '#FFD84D', a: win(t, a.energy, a.crash) }); }
      label(ctx, '1.3 billion light-years · stretched LIGO by ~1/1000 of a proton', W / 2, 200, { size: 28, alpha: win(t, a.crash + 1, a.incred) });
      label(ctx, 'the wave falls right in human hearing range', W / 2, 200, { size: 30, alpha: win(t, a.incred + 2, a.colliding) });
      label(ctx, 'Jan 2025 · GW250114 · the clearest chirp yet', W / 2, 200, { size: 30, alpha: win(t, a.keeps + 0.5, a.noair) });
    } };
  };
}
function venera() {
  const g = new THREE.Group(); const metal = new THREE.MeshStandardMaterial({ color: 0xc9c2b4, metalness: 0.7, roughness: 0.35 }); const dark = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.5, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), metal); body.scale.set(1, 0.85, 1); body.position.y = 1.0; g.add(body);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.18, 16, 64), dark); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; g.add(ring);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 48), metal); disc.position.y = 2.0; g.add(disc);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 12), dark); mast.position.y = 2.8; g.add(mast);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), dark); s.position.set(Math.cos(a) * 1.25, 0.6, Math.sin(a) * 1.25); g.add(s); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function mic(ctx, x, y, a) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#dfe6ff'; E.roundRect(ctx, x - 40, y - 110, 80, 140, 40); ctx.fill(); ctx.strokeStyle = '#dfe6ff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, y - 30, 70, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y + 40); ctx.lineTo(x, y + 80); ctx.stroke(); ctx.restore(); }
function antenna(ctx, x, y, a, t) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#dfe6ff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, y - 20, 90, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x, y + 80); ctx.stroke(); for (let i = 0; i < 3; i++) { const q = ((t * 0.8 + i / 3) % 1); ctx.globalAlpha = a * (1 - q); ctx.beginPath(); ctx.arc(x, y - 60, 30 + q * 120, -Math.PI * 0.8, -Math.PI * 0.2); ctx.stroke(); } ctx.restore(); }
function radio(ctx, x, y, name, a) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#cfd8ff'; E.roundRect(ctx, x - 70, y - 50, 140, 100, 16); ctx.fill(); ctx.fillStyle = '#0b1630'; ctx.beginPath(); ctx.arc(x - 25, y, 22, 0, 7); ctx.fill(); ctx.fillRect(x + 10, y - 20, 40, 10); ctx.fillRect(x + 10, y, 40, 10); ctx.strokeStyle = '#cfd8ff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 40, y - 50); ctx.lineTo(x + 70, y - 120); ctx.stroke(); ctx.restore(); txt(ctx, name, x, y + 100, { size: 28, a }); }
function headphones(ctx, x, y, a) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#FFD84D'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(x, y + 20, 70, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#FFD84D'; E.roundRect(ctx, x - 92, y + 10, 40, 70, 14); ctx.fill(); E.roundRect(ctx, x + 52, y + 10, 40, 70, 14); ctx.fill(); ctx.restore(); }
