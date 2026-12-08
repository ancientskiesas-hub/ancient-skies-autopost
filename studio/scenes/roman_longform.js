// Long-form "Roman: The Telescope That Will Map a Billion Galaxies" (16:9). Blender-built props (Roman, Starlink-style kit not used),
// real NASA/STScI/Caltech-IPAC first images, illustrations clearly labelled.
import * as E from '../engine16.js';
import { bhSky, glowSprite, spaceEnv, galaxyPoints } from './bh_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const ENGINE = './engine16.js';
export const CAPS = 'roman_longform';
const W = E.W, H = E.H, GOLD = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tag = (ctx, text, x, y, a, opt = {}) => label(ctx, text, x, y, { size: 34, alpha: a, ...opt });
const pop = (t, t0) => 0.88 + 0.12 * easeOut((t - t0) / 0.3);
const credit = (ctx, s, a = 1) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.9; ctx.font = '600 20px Inter'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, W - 36, H - 26); ctx.restore(); };
const RC = 'Real image · NASA, STScI, Caltech/IPAC', ILL = 'Illustration';
const cam = (fov = 40, near = 0.05, far = 20000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
const blank = () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); return { scene, camera: cam() }; };
const big = (ctx, s, t, t0, { y = 700, size = 110, color = GOLD, until = 1e9 } = {}) => bigText(ctx, s, W / 2, y, { size, color, alpha: ramp(t, t0, t0 + 0.2) * (1 - ramp(t, until - 0.25, until)), pop: pop(t, t0), glow: color === GOLD ? GLOW : null });
function photo(im, ctx, k, { fx = null, fy = null, z0 = 1.0, z1 = 1.12, cx0 = null, cy0 = null, pan = 0.7 } = {}) {
  fx = fx ?? im.width / 2; fy = fy ?? im.height / 2;
  const cover = Math.max(W / im.width, H / im.height); const s = cover * lerp(z0, z1, k);
  const cx = lerp(cx0 ?? im.width / 2, fx, k * pan), cy = lerp(cy0 ?? im.height / 2, fy, k * pan);
  let x0 = W / 2 - cx * s, y0 = H / 2 - cy * s; x0 = clamp(x0, W - im.width * s, 0); y0 = clamp(y0, H - im.height * s, 0);
  ctx.drawImage(im, x0, y0, im.width * s, im.height * s); return (px, py) => ({ x: x0 + px * s, y: y0 + py * s, s });
}
const shade = (ctx, y0, y1, a = 0.55) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0); };
const card = (ctx, x, y, w, h, a) => { ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, 24); ctx.fillStyle = 'rgba(8,10,28,0.8)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.stroke(); ctx.restore(); };

function finder(caps) {
  const norm = (s) => s.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9',.\-/]/g, '').replace(/[.,]+$/, '');
  const ws = []; for (const c of caps) for (const w of c.words) ws.push({ w: norm(w.w), t: w.t });
  return (phrase, after = -1) => { const q = phrase.split(/\s+/).map(norm);
    for (let i = 0; i < ws.length; i++) { if (ws[i].t < after) continue; let ok = true; for (let j = 0; j < q.length; j++) if (!ws[i + j] || ws[i + j].w !== q[j]) { ok = false; break; } if (ok) return ws[i].t; }
    throw new Error('phrase not found: ' + phrase); };
}

// ---------- 3D builders ----------
async function romanShot({ fov = 30, sunDir = V(0.75, 0.35, -0.8).normalize(), earth = false } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = cam(fov, 0.05, 6000);
  const S = await bhSky(); S.uni.lens.value = 0; S.uni.gain.value = 0.8; S.uni.milky.value = 0.7; scene.add(S.mesh);
  const g = await E.gltf('assets/roman.glb'); scene.add(g);
  scene.environment = spaceEnv(sunDir, { fill: 0.45, renderer: E.renderer }); scene.environmentIntensity = 1.0;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const n = o.material.name || '';
    if (/silver_mli/.test(n)) o.material.envMapIntensity = 1.4; if (/solar_cell/.test(n)) { o.material.envMapIntensity = 1.6; o.material.roughness = 0.12; } if (/gold_mirror/.test(n)) o.material.envMapIntensity = 2.0; } });
  const sun = new THREE.DirectionalLight(0xfff1dc, 4.2); sun.position.copy(sunDir).multiplyScalar(40); scene.add(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -12; sc.right = sc.top = 12; sc.near = 1; sc.far = 100; sun.shadow.bias = -0.0004;
  const rim = new THREE.DirectionalLight(0xbfd2ff, 1.4); rim.position.set(-25, 14, 22); scene.add(rim); scene.add(new THREE.HemisphereLight(0x8090b0, 0x151010, 0.25));
  const sunS = E.sunSprite(16); sunS.position.copy(sunDir).multiplyScalar(300); scene.add(sunS);
  let e = null; if (earth) { e = await E.earth({ radius: 1.6 }); e.position.set(-18, 5, -70); scene.add(e); }
  return { scene, c, g, S, e };
}
const orbitCam = (c, { a0, a1, d0, d1, y0, y1, ly = 5 }, k) => { const a = lerp(a0, a1, k), d = lerp(d0, d1, k); c.position.set(Math.sin(a) * d, lerp(y0, y1, k), Math.cos(a) * d); c.lookAt(0, ly, 0); };
async function bhShot() { const scene = new THREE.Scene(); const c = cam(38, 0.02, 3000); const S = await bhSky(); scene.add(S.mesh); S.uni.diskAmt.value = 1; S.uni.diskGain.value = 0.32; S.uni.glow.value = 0.15; S.uni.dense.value = 1; S.uni.milky.value = 1.2; S.uni.nrm.value.set(0.1, 1, 0.3).normalize(); return { scene, c, S }; }
function galaxyCards(n, seed, spread, depth) {
  const grp = new THREE.Group(); const r = E.rng(seed);
  for (let i = 0; i < n; i++) { const g = glowSprite(1, 'rgba(255,245,230,1)', r() < 0.5 ? 'rgba(170,190,255,0.45)' : 'rgba(255,190,150,0.45)'); g.scale.set(0.8 + r() * 2.6, 0.4 + r() * 1.4, 1); g.material.rotation = r() * 3; g.position.set((r() - 0.5) * spread, (r() - 0.5) * spread * 0.6, -r() * depth); grp.add(g); }
  return grp;
}

export async function config(caps) {
  const T = finder(caps);
  const IM = {}; for (const [k, p] of Object.entries({ gc: 'roman_galactic-center-crop', all: 'roman_roman-first-7', carina: 'roman_carina-crop', fornax: 'roman_fornax-a-crop', abell: 'roman_abell3128-crop', orion: 'roman_orion-crop', lmc: 'roman_lmc-crop', launch: 'roman_launch' })) IM[k] = await E.img(`tex/real/${p}.jpg`);
  const extra = (k, p) => new Promise((res) => { const i = new Image(); i.onload = () => { IM[k] = i; res(); }; i.onerror = () => { IM[k] = null; res(); }; i.src = `tex/real/${p}`; });
  await extra('nancy', 'rl_nancy.jpg'); await extra('hubble', 'rl_hubble.jpg'); await extra('clean', 'rl_cleanroom.jpg'); await extra('sn', 'rl_supernova.jpg'); await extra('cgi', 'rl_coronagraph.jpg');
  const shots = []; const add = (t0, build, opt = {}) => shots.push({ t0, build, ...opt });

  // ===== HOOK
  const tPic = T('nasa just showed'), t10b = T('ten billion pixels'), tScreen = T("there isn't a screen"), tCame = T('it came from'), tStrange = T("here's the strange part"), tSpy = T('spy satellite project');
  add(0, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.gc, ctx, ease(lt / dur), { fx: 1500, fy: 760, z0: 1.0, z1: 1.35 }); shade(ctx, 560, 980, 0.55);
    big(ctx, '10 BILLION PIXELS', t, t10b - 0.1); tag(ctx, 'no screen on Earth can show it all at full resolution', W / 2, 915, ramp(t, tScreen, tScreen + 0.3), { size: 30 }); credit(ctx, RC); } }));
  add(tCame - 0.1, async () => { const o = await romanShot();
    return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.86], exposure: 0.95, update(lt, dur) { orbitCam(o.c, { a0: 1.05, a1: 1.5, d0: 30, d1: 24, y0: 6, y1: 4.5, ly: 5.5 }, ease(lt / dur)); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Nancy Grace Roman Space Telescope', W / 2, 120, ramp(t, tCame + 0.6, tCame + 0.9), { size: 38, sub: 'NASA · launched Aug 30, 2026' }); credit(ctx, ILL); } }; });
  add(tStrange - 0.1, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { const im = IM.clean || IM.launch; photo(im, ctx, ease(lt / dur), { z0: 1.0, z1: 1.12 }); shade(ctx, 560, 980, 0.6);
    big(ctx, 'STARTED AS A SPY SATELLITE PROJECT', t, tSpy - 0.3, { size: 84 }); credit(ctx, IM.clean ? 'Real photo · Roman at Kennedy, June 2026 · Image: NASA/Sydney Rohde' : 'Real photo · Image: NASA/Joel Kowsky'); } }));
  // teasers
  const tMap = T('roman is about to map'), tEin = T('a trick einstein'), tDrift = T('just drifting'), tJob = T('and its biggest job'), tPush = T('pushing our universe apart'), tHints = T('hints that it might be changing');
  add(tMap - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(50, 0.1, 5000); scene.add(await E.starfield(3000, 0.4)); const gc = galaxyCards(900, 4, 220, 600); scene.add(gc);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], update(lt) { c.position.set(0, 0, -lt * 22); c.lookAt(0, 0, -lt * 22 - 50); },
      overlay(ctx, lt, dur, t) { big(ctx, 'FASTER THAN ANYTHING WE’VE BUILT', t, tMap + 0.4, { size: 80, until: tEin }); credit(ctx, ILL); } }; });
  add(tEin - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(40, 0.1, 5000); scene.add(await E.starfield(3000, 0.35));
    const pl = await E.planet('tex/moon.jpg', { radius: 6, rough: 1 }); pl.userData.mesh.material.color.setRGB(0.5, 0.55, 0.65); scene.add(pl); const key = new THREE.DirectionalLight(0x9fb2ff, 2.2); key.position.set(-30, 10, 20); scene.add(key); scene.add(new THREE.AmbientLight(0x202030, 0.2));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], update(lt) { c.position.set(lerp(-6, 6, lt / 12), 1.5, 26); c.lookAt(0, 0, 0); pl.rotation.y = lt * 0.05; },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Planets with no star at all', W / 2, 120, ramp(t, tDrift - 1.2, tDrift - 0.9), { size: 40, sub: 'drifting through the dark' }); credit(ctx, 'Illustration · a rogue planet'); } }; });
  add(tJob - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(55, 0.1, 5000); scene.add(await E.starfield(3000, 0.3)); const gc = galaxyCards(700, 9, 140, 300); scene.add(gc);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], update(lt) { const s = 1 + lt * 0.05; gc.scale.setScalar(s); c.position.set(0, 0, 60); c.lookAt(0, 0, -100); },
      overlay(ctx, lt, dur, t) { big(ctx, 'WHAT IS PUSHING THE UNIVERSE APART?', t, tPush - 0.6, { size: 74, until: tHints }); big(ctx, 'AND IS IT CHANGING?', t, tHints, { size: 96 }); credit(ctx, 'Illustration · galaxies spreading apart'); } }; });

  // ===== INTRO / WHERE IT IS
  const tDiving = T("today we're diving into"), tStart = T("let's start with where"), tLaunched = T('roman launched on'), tThree = T('three months traveling'), tWebb = T('james webb'),
    tSince = T('since then'), tDec7 = T('on december 7th'), tThroat = T('clearing its throat'), tTrust = T('and trust me'), tNamed = T('who this telescope is named after');
  add(tDiving - 0.1, async () => { const o = await romanShot({ sunDir: V(0.75, 0.45, -0.7).normalize() });
    return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.86], exposure: 0.95, update(lt, dur) { orbitCam(o.c, { a0: 0.85, a1: 1.2, d0: 15, d1: 13, y0: 11.5, y1: 10.2, ly: 7 }, ease(lt / dur)); },
      overlay(ctx, lt, dur, t) { big(ctx, 'ROMAN', t, tDiving + 0.6, { size: 150, color: '#fff' }); credit(ctx, ILL); } }; });
  add(tLaunched - 0.2, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.launch, ctx, ease(lt / dur), { z0: 1.0, z1: 1.15 });
    tag(ctx, 'Launch · Aug 30, 2026 · Falcon Heavy', W / 2, 110, ramp(t, tLaunched, tLaunched + 0.3), { size: 38 }); credit(ctx, 'Real photo · Image: NASA/Joel Kowsky'); } }));
  add(tThree - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(40, 0.1, 5000); scene.add(await E.starfield(3000, 0.4));
    const sunS = E.sunSprite(14); sunS.position.set(-70, 0, 0); scene.add(sunS); const e = await E.earth({ radius: 2.2 }); e.position.set(0, 0, 0); e.userData.uni.sunDir.value.set(-1, 0, 0); scene.add(e);
    const l2 = new THREE.Vector3(26, 0, 0); const mk = glowSprite(2.4, 'rgba(255,255,255,1)', 'rgba(255,216,77,0.6)'); mk.position.copy(l2); scene.add(mk);
    const path = new THREE.Mesh(new THREE.TorusGeometry(26, 0.04, 8, 200, Math.PI * 0.02), new THREE.MeshBasicMaterial({ color: 0xffd84d })); scene.add(path);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(6, 12, k), 22, 44); c.lookAt(lerp(6, 14, k), 0, 0); e.rotation.y = lt * 0.1; },
      overlay(ctx, lt, dur, t) { const pe = project(V(0, 0, 0), c), pl = project(l2, c), ps = project(V(-70, 0, 0), c);
        E.line(ctx, { x: pe.x + 40, y: pe.y }, { x: pl.x - 20, y: pl.y }, { color: 'rgba(255,255,255,0.6)', width: 3, dash: [10, 8], alpha: ramp(t, tThree, tThree + 0.4) });
        tag(ctx, 'Earth', pe.x, pe.y + 70, 1, { size: 28 }); tag(ctx, 'Roman · L2', pl.x, pl.y - 70, ramp(t, tThree + 0.4, tThree + 0.7), { size: 30, sub: '~1 million miles from Earth' });
        tag(ctx, 'Webb’s neighborhood too', pl.x, pl.y + 80, ramp(t, tWebb, tWebb + 0.3), { size: 26 }); tag(ctx, '← toward the Sun', 200, H / 2 - 160, 0.8, { size: 24 }); credit(ctx, 'Illustration · not to scale'); } }; });
  add(tDec7 - 0.3, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.all, ctx, ease(lt / dur), { z0: 1.0, z1: 1.08 });
    tag(ctx, "Roman's first 7 images · Dec 7, 2026", W / 2, 110, ramp(t, tDec7, tDec7 + 0.3), { size: 40 });
    tag(ctx, 'Real science starts at the beginning of 2027', W / 2, 950, ramp(t, tThroat - 2.2, tThroat - 1.9), { size: 32 }); credit(ctx, RC); } }));

  // ===== AUDIBLE
  const tQuick = T('quick break first'), tDeal = T('really good deal'), tBack = T('okay. so who was');
  add(tQuick - 0.1, async () => { const o = await romanShot({ sunDir: V(0.6, 0.5, -0.7).normalize(), earth: true });
    return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.86], exposure: 0.95, update(lt, dur) { orbitCam(o.c, { a0: 1.6, a1: 2.6, d0: 40, d1: 34, y0: 5, y1: 7, ly: 4 }, lt / dur); },
      overlay(ctx, lt, dur, t) { const aa = ramp(t, tDeal - 0.3, tDeal + 0.2) * (1 - ramp(t, tBack - 0.8, tBack - 0.3)); if (aa > 0.01) { const bw = 920, bh = 236, bx = W / 2 - bw / 2, by = 92; card(ctx, bx, by, bw, bh, aa);
        ctx.save(); ctx.globalAlpha = aa; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '62px Anton'; ctx.fillStyle = '#fff'; ctx.fillText('Audible', W / 2, by + 56);
        ctx.font = '800 36px Inter'; ctx.fillStyle = GOLD; ctx.fillText('3 months for $0.99/mo + $20 bonus credit', W / 2, by + 122); ctx.font = '600 27px Inter'; ctx.fillStyle = 'rgba(225,232,255,0.92)'; ctx.fillText('Link in description · deal ends Dec 28, 2026', W / 2, by + 180); ctx.restore(); }
        credit(ctx, ILL); } }; });

  // ===== NANCY GRACE ROMAN
  const tWho = T('okay. so who was'), tBorn = T('born in nashville'), tClub = T('astronomy club'), tCounsel = T('guidance counselor'), tLady = T('what lady would'), tTook = T('she took the math'), tPhd = T('her phd'),
    tWoman = T('because she was a woman'), t1959 = T('in 1959'), tChief = T('chief of astronomy'), tPart = T("here's the part most people"), tMother = T('mother of hubble'), tPassed = T('she passed away');
  const nancyBg = async (fx) => ({ ...blank(), bloom: [0, 0, 1], overlay: null });
  add(tWho - 0.1, async () => { const o = await romanShot({ sunDir: V(0.4, 0.6, -0.7).normalize() });
    return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.86], exposure: 0.9, update(lt, dur) { orbitCam(o.c, { a0: 2.2, a1: 2.0, d0: 36, d1: 30, y0: 2, y1: 4, ly: 6 }, lt / dur); },
      overlay(ctx, lt, dur, t) { ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, 0, W, H);
        if (IM.nancy) { const k = ease(lt / dur); const h = 640 * lerp(1, 1.04, k), w = h * IM.nancy.width / IM.nancy.height; const x = W / 2 - w / 2, y = 130; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 30; ctx.drawImage(IM.nancy, x, y, w, h); ctx.restore(); tag(ctx, 'Nancy Grace Roman · 1925–2018', W / 2, 800, ramp(t, tWho + 0.4, tWho + 0.7) * (1 - ramp(t, tBorn - 0.3, tBorn)), { size: 32 }); credit(ctx, 'Real photo · Nancy Grace Roman, 2017 · Image: NASA/GSFC/Bill Hrybyk'); }
        else { big(ctx, 'NANCY GRACE ROMAN', t, tWho + 0.3, { y: 360, size: 110, color: '#fff' }); tag(ctx, '1925 – 2018', W / 2, 470, ramp(t, tWho + 0.6, tWho + 0.9), { size: 36 }); }
        tag(ctx, 'Born in Nashville, 1925', W / 2, 960, ramp(t, tBorn, tBorn + 0.3) * (1 - ramp(t, tClub - 0.3, tClub)), { size: 34 });
        tag(ctx, 'Started an astronomy club in 5th grade', W / 2, 960, ramp(t, tClub, tClub + 0.3) * (1 - ramp(t, tCounsel - 0.3, tCounsel)), { size: 34 });
        if (!IM.nancy) credit(ctx, ILL); } }; });
  add(tCounsel - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(40); scene.add(await E.starfield(3000, 0.3));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], update(lt) { c.position.set(0, 0, 0); c.lookAt(Math.sin(lt * 0.01), 0, -1); },
      overlay(ctx, lt, dur, t) { const a = ramp(t, tLady - 0.2, tLady + 0.1); card(ctx, W / 2 - 700, 300, 1400, 260, a);
        ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'italic 800 58px Inter'; ctx.fillStyle = '#fff'; ctx.fillText('“What lady would take mathematics', W / 2, 385); ctx.fillText('instead of Latin?”', W / 2, 465); ctx.restore();
        tag(ctx, 'her high-school guidance counselor', W / 2, 610, a, { size: 28 });
        tag(ctx, 'Algebra… or another year of Latin?', W / 2, 430, ramp(t, tCounsel, tCounsel + 0.3) * (1 - ramp(t, tLady - 0.4, tLady - 0.1)), { size: 40 });
        big(ctx, 'SHE TOOK THE MATH ANYWAY', t, tTook, { y: 760, size: 90 }); credit(ctx, 'Quote: Nancy Grace Roman, NPR interview'); } }; });
  add(tPhd - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(40); scene.add(await E.starfield(3000, 0.35));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], update(lt) { c.position.set(0, 0, 0); c.lookAt(Math.sin(lt * 0.01 + 1), 0.1, -1); },
      overlay(ctx, lt, dur, t) { const items = [[tPhd, '1949 · PhD in astronomy, University of Chicago'], [tWoman - 0.3, 'Unlikely to get a permanent job there, because she was a woman'], [t1959, '1959 · joins a brand-new agency: NASA'], [tChief, "NASA's first Chief of Astronomy"]];
        items.forEach(([tt, s], i) => tag(ctx, s, W / 2, 260 + i * 140, ramp(t, tt, tt + 0.3), { size: 36, border: i === 1 ? 'rgba(255,120,100,0.8)' : undefined })); credit(ctx, ILL); } }; });
  add(tPart - 0.1, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { if (IM.hubble) photo(IM.hubble, ctx, ease(lt / dur), { z0: 1.0, z1: 1.12 }); else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
    shade(ctx, 560, 980, 0.55); big(ctx, '"MOTHER OF HUBBLE"', t, tMother - 0.2, { size: 100 });
    tag(ctx, 'She pushed for a big telescope in space for years', W / 2, 110, ramp(t, tPart + 1.0, tPart + 1.3), { size: 32 }); tag(ctx, 'Nancy Grace Roman · 1925–2018', W / 2, 950, ramp(t, tPassed, tPassed + 0.3), { size: 30 });
    credit(ctx, IM.hubble ? 'Real photo · Nancy Grace Roman at Goddard, 2017 · Image: NASA/GSFC/Bill Hrybyk' : ILL); } }));

  // ===== SPY MIRROR
  const tTurn = T("here's where the story takes a turn"), t2012 = T('in 2012'), tGave = T('they gave both'), tMirror = T('2.4 meters across'), tStubby = T('stubby hubbles'), tWider = T('much wider patch'), tSuper = T("that's roman's superpower"),
    tHundred = T('100 times more sky'), tThousand = T('more than a thousand times faster'), tThink = T('think of it like this'), tScanner = T('giant scanner');
  add(tTurn - 0.1, async () => { const o = await romanShot({ fov: 40, sunDir: V(-0.4, 0.6, -1).normalize() });
    return { scene: o.scene, camera: o.c, bloom: [0.5, 0.45, 0.85], exposure: 1.0, update(lt, dur) { const k = ease(lt / dur); o.c.position.set(lerp(9, 6.5, k), lerp(2, 3, k), lerp(9, 6.5, k)); o.c.lookAt(0, lerp(6.5, 7.8, k), -1); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Given to NASA in 2012', W / 2, 110, ramp(t, t2012, t2012 + 0.3), { size: 40, sub: 'by the National Reconnaissance Office (NRO)' });
        big(ctx, '2.4 M MIRROR', t, tMirror - 0.2, { size: 120 }); tag(ctx, 'exactly the same size as Hubble’s', W / 2, 930, ramp(t, tMirror + 0.5, tMirror + 0.8), { size: 32 }); credit(ctx, ILL); } }; });
  add(tStubby - 0.8, async () => { const scene = new THREE.Scene(); const c = cam(40); scene.add(await E.starfield(3000, 0.35));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], update(lt) { c.position.set(0, 0, 0); c.lookAt(0, 0, -1); },
      overlay(ctx, lt, dur, t) { const a = ramp(t, tStubby - 0.6, tStubby - 0.2);
        const scope = (x, len, col, name, fovDeg, a2) => { ctx.save(); ctx.globalAlpha = a2; ctx.fillStyle = col; E.roundRect(ctx, x - 50, 640 - len, 100, len, 14); ctx.fill(); ctx.fillStyle = '#ddd'; ctx.fillRect(x - 55, 640, 110, 26);
          const half = Math.tan(fovDeg * Math.PI / 360) * 600; const gg = ctx.createLinearGradient(0, 640 - len, 0, 640 - len - 380); gg.addColorStop(0, 'rgba(255,230,140,0.55)'); gg.addColorStop(1, 'rgba(255,230,140,0.05)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(x - 30, 640 - len); ctx.lineTo(x - half - 30, 640 - len - 380); ctx.lineTo(x + half + 30, 640 - len - 380); ctx.lineTo(x + 30, 640 - len); ctx.fill(); ctx.restore();
          tag(ctx, name, x, 710, a2, { size: 30 }); };
        scope(W / 2 - 420, 300, '#8fa1b8', 'Hubble · long and narrow view', 6, a); scope(W / 2 + 420, 120, '#c9cfd8', 'Roman · "stubby" · much wider view', 34, ramp(t, tWider - 0.4, tWider));
        credit(ctx, 'Illustration · simplified'); } }; });
  add(tSuper - 0.1, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.gc, ctx, ease(lt / dur) * 0.4, { fx: 1256, fy: 706, z0: 1.0, z1: 1.04 }); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = 480, bigS = 620 * easeOut((t - tHundred + 0.8) / 0.8), sm = 62; const box = (s, col, a) => { if (a <= 0.01 || s < 2) return; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.strokeRect(cx - s / 2, cy - s / 2, s, s); ctx.restore(); };
    box(sm, '#7CC8FF', ramp(t, tSuper + 0.5, tSuper + 0.8)); box(bigS, GOLD, ramp(t, tHundred - 0.8, tHundred - 0.5)); tag(ctx, 'Hubble · one shot', cx, cy + 75, ramp(t, tSuper + 0.5, tSuper + 0.8), { size: 26 });
    big(ctx, '~100× MORE SKY PER SHOT', t, tHundred, { y: 700, size: 84, until: tThousand }); big(ctx, '100–1,000×+ FASTER SURVEYS', t, tThousand, { y: 700, size: 84 }); credit(ctx, RC + ' · boxes to scale (approx.)'); } }));
  add(tThink - 0.1, async () => { const o = await romanShot({ sunDir: V(0.75, 0.4, -0.7).normalize() });
    return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.86], exposure: 0.95, update(lt, dur) { orbitCam(o.c, { a0: 0.6, a1: 1.0, d0: 26, d1: 22, y0: 9, y1: 7, ly: 5 }, ease(lt / dur)); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Hubble: a magnifying glass', W / 2 - 330, 110, ramp(t, tThink + 0.8, tThink + 1.1), { size: 34 }); tag(ctx, 'Roman: the same glass in a giant scanner', W / 2 + 300, 110, ramp(t, tScanner - 1.2, tScanner - 0.9), { size: 34 }); credit(ctx, ILL); } }; });

  // ===== BUDGET / SCHEDULE
  const tLaunchPad = T('getting it to the launch pad'), tCongress = T('congress kept it going'), t4b = T('4 billion dollars'), tAhead = T('ahead of schedule'), tMay = T('may 2027');
  add(tLaunchPad - 0.1, async () => { const o = await romanShot({ sunDir: V(0.6, 0.3, -0.75).normalize() });
    return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.86], exposure: 0.85, update(lt, dur) { orbitCam(o.c, { a0: 1.9, a1: 2.3, d0: 34, d1: 30, y0: 3, y1: 5, ly: 5 }, lt / dur); },
      overlay(ctx, lt, dur, t) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(0, 0, W, H);
        const rows = [[tLaunchPad + 2, 'Proposed for cancellation in several budget requests'], [tCongress, 'Congress kept it going each time'], [t4b - 0.6, '~2 decades · ~$4 billion to develop'], [tAhead, 'Launched ahead of schedule: deadline May 2027 → launched Aug 2026']];
        rows.forEach(([tt, s], i) => tag(ctx, s, W / 2, 230 + i * 130, ramp(t, tt, tt + 0.3), { size: 36, border: i === 0 ? 'rgba(255,120,100,0.8)' : undefined })); credit(ctx, ILL); } }; });

  // ===== FIRST IMAGES
  const tSee = T('so, what did it actually see'), tBigOne = T("let's start with the big one"), t28 = T('stitched together 28'), t300 = T('300 million stars'), tSgr = T('sagittarius a star'), tFav = T('my favorite'),
    tCarina = T('the carina nebula'), t25 = T('two and a half million'), tFarther = T('way farther out'), tFornax = T('fornax a'), tScars = T('basically the scars'), tDeeper = T('then it went deeper'), tAbell = T('abell 3128'),
    tSecond = T('a second cluster'), tOrionShot = T('a shot of the orion'), tDisks = T('those disks are where'), tLMC = T('large magellanic cloud'), t4600 = T('4,600'), tWeird = T('the weirdest image');
  add(tSee - 0.1, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.all, ctx, ease(lt / dur), { z0: 1.05, z1: 1.15 }); shade(ctx, 560, 980, 0.5); big(ctx, 'WHAT DID IT SEE?', t, tSee + 0.2, { size: 110, color: '#fff' }); credit(ctx, RC); } }));
  add(tBigOne - 0.1, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.gc, ctx, ease(lt / dur), { fx: 1300, fy: 700, z0: 1.0, z1: 1.5 });
    tag(ctx, 'The center of our Milky Way', W / 2, 110, ramp(t, tBigOne + 0.6, tBigOne + 0.9), { size: 40, sub: 'Roman · 28 shots stitched together' }); shade(ctx, 560, 980, 0.55);
    big(ctx, '~10 BILLION PIXELS', t, t28 + 1.2, { until: t300 - 0.2 }); big(ctx, '~300 MILLION STARS', t, t300 - 0.1); credit(ctx, RC); } }));
  add(tSgr - 0.3, async () => { const o = await bhShot(); return { scene: o.scene, camera: o.c, bloom: [0.7, 0.55, 0.78], update(lt, dur) { const k = ease(lt / dur); o.c.position.set(0, 0, 0); o.c.lookAt(0, lerp(0.02, 0, k), -1); o.S.uni.sc.value = lerp(0.006, 0.012, k); o.S.uni.t.value = lt; },
    overlay(ctx, lt, dur, t) { tag(ctx, 'Sagittarius A*', W / 2, 110, ramp(t, tSgr, tSgr + 0.3), { size: 42, sub: 'the black hole at the center of our galaxy' }); big(ctx, '~4 MILLION SUNS', t, tSgr + 2.4, { size: 110 }); credit(ctx, ILL); } }; });
  add(tCarina - 0.2, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.carina, ctx, ease(lt / dur), { fx: 1200, fy: 650, z0: 1.0, z1: 1.3 });
    tag(ctx, 'The Carina Nebula', W / 2, 110, ramp(t, tCarina, tCarina + 0.3), { size: 42, sub: 'a cloud where giant stars are born' }); shade(ctx, 560, 980, 0.55); big(ctx, '~2.5 MILLION STARS', t, t25 - 0.1); tag(ctx, '1.3 billion pixels', W / 2, 930, ramp(t, t25 + 1.2, t25 + 1.5), { size: 30 }); credit(ctx, RC); } }));
  add(tFarther - 0.1, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.fornax, ctx, ease(lt / dur), { fx: 1400, fy: 700, z0: 1.0, z1: 1.3 });
    tag(ctx, 'Fornax A & NGC 1317', W / 2, 110, ramp(t, tFornax, tFornax + 0.3), { size: 42, sub: '~65 million light-years away' }); tag(ctx, 'faint streams & shells = scars of swallowed galaxies', W / 2, 950, ramp(t, tScars - 0.8, tScars - 0.5), { size: 30 }); credit(ctx, RC); } }));
  add(tDeeper - 0.1, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.abell, ctx, ease(lt / dur), { fx: 1300, fy: 700, z0: 1.0, z1: 1.35 });
    tag(ctx, 'Galaxy cluster Abell 3128', W / 2, 110, ramp(t, tAbell, tAbell + 0.3), { size: 42, sub: '800+ million light-years away' }); tag(ctx, '…and a second cluster behind it, ~5 billion light-years away', W / 2, 950, ramp(t, tSecond, tSecond + 0.3), { size: 30 }); credit(ctx, RC); } }));
  add(tOrionShot - 0.1, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.orion, ctx, ease(lt / dur), { fx: 1250, fy: 760, z0: 1.0, z1: 1.5 });
    tag(ctx, 'The Orion Nebula', W / 2, 110, ramp(t, tOrionShot + 0.3, tOrionShot + 0.6), { size: 42, sub: 'young stars wrapped in disks of gas and dust' }); tag(ctx, 'Those disks are where planets come from', W / 2, 950, ramp(t, tDisks, tDisks + 0.3), { size: 32 }); credit(ctx, RC); } }));
  add(tLMC - 0.8, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.lmc, ctx, ease(lt / dur), { fx: 1300, fy: 700, z0: 1.0, z1: 1.3 });
    tag(ctx, 'The Large Magellanic Cloud', W / 2, 110, ramp(t, tLMC, tLMC + 0.3), { size: 42, sub: 'a small galaxy orbiting ours · ~163,000 light-years away' }); tag(ctx, 'Millions of stars across ~4,600 light-years', W / 2, 950, ramp(t, t4600 - 1.5, t4600 - 1.2), { size: 30 }); credit(ctx, RC); } }));

  // ===== CORONAGRAPH
  const tTest = T('that image is a test'), tFirefly = T('a firefly'), tBlocks = T("blocks the star's light"), tActive = T('active coronagraph'), tPistons = T('tiny pistons'), tNever = T("that's never been done"),
    tBeta = T('beta carinae'), tPractice = T('it was just practice'), t100m = T('100 million times fainter'), tDemo = T("it's officially a tech demo");
  add(tWeird - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(34, 0.05, 2000); const S = await bhSky(); S.uni.lens.value = 0; S.uni.gain.value = 0.5; scene.add(S.mesh);
    const star = glowSprite(9, 'rgba(255,255,255,1)', 'rgba(170,200,255,0.55)'); scene.add(star); const sp1 = glowSprite(1, 'rgba(255,255,255,0.9)', 'rgba(200,220,255,0.2)'); sp1.scale.set(26, 0.35, 1); scene.add(sp1); const sp2 = sp1.clone(); sp2.material = sp1.material.clone(); sp2.material.rotation = Math.PI / 2; scene.add(sp2);
    const light = new THREE.PointLight(0xfff0dd, 60, 0, 1.2); scene.add(light);
    const pls = [[2.6, 0.9, 0.18, 0xd8a070], [-3.0, -1.2, 0.24, 0x88aadd], [1.4, -2.1, 0.14, 0xc8c0b0]].map(([x, y, r, col]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 })); m.position.set(x, y, 0); scene.add(m); const gl = glowSprite(r * 5, 'rgba(255,240,220,0.9)', 'rgba(255,200,150,0.2)'); gl.position.copy(m.position); scene.add(gl); return { m, gl }; });
    return { scene, camera: c, bloom: [0.9, 0.6, 0.6], update(lt, dur, t) { c.position.set(0, 0, lerp(17, 13, ease(lt / dur))); c.lookAt(0, -0.3, 0); const b = ramp(t, tBlocks - 0.2, tBlocks + 0.6); star.material.opacity = 1 - 0.97 * b; sp1.material.opacity = sp2.material.opacity = 1 - b; star.scale.setScalar(lerp(9, 2.5, b));
        const show = ramp(t, tBlocks + 0.4, tBlocks + 1.2); pls.forEach((p) => { p.gl.material.opacity = 0.05 + 0.75 * show; }); },
      overlay(ctx, lt, dur, t) { const p = project(V(0, 0, 0), c); const b = ramp(t, tBlocks - 0.2, tBlocks + 0.6); if (b > 0.01) { ctx.save(); ctx.globalAlpha = b; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 110); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,0.98)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, 110, 0, 7); ctx.fill(); ctx.restore(); }
        tag(ctx, 'Coronagraph', W / 2, 110, ramp(t, tTest + 0.6, tTest + 0.9), { size: 42, sub: 'blocks a star’s glare to reveal what’s next to it' });
        big(ctx, 'A FIREFLY NEXT TO A STADIUM LIGHT', t, tFirefly - 0.3, { size: 70, until: tBlocks - 0.2 }); credit(ctx, ILL); } }; });
  add(tActive - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(36, 0.05, 500); scene.background = new THREE.Color(0x05060a);
    const N = 24, grp = new THREE.Group(); const pist = []; const mm = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 1, roughness: 0.22 }); const cm = new THREE.MeshStandardMaterial({ color: 0x404650, metalness: 0.8, roughness: 0.4 });
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (i - N / 2 + 0.5) * 0.42, z = (j - N / 2 + 0.5) * 0.42; if (Math.hypot(x, z) > 4.9) continue; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 10), cm); p.position.set(x, -0.6, z); grp.add(p); pist.push({ p, x, z }); }
    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.1, 0.08, 96, 1), mm); grp.add(mirror); scene.add(grp);
    scene.environment = spaceEnv(V(0.4, 1, 0.3).normalize(), { fill: 0.8, renderer: E.renderer }); const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 10, 6); scene.add(key); scene.add(new THREE.HemisphereLight(0x8090b0, 0x101010, 0.4));
    return { scene, camera: c, bloom: [0.4, 0.4, 0.85], update(lt, dur, t) { c.position.set(Math.sin(lt * 0.06) * 13, lerp(4, 2.2, ease(lt / dur)), Math.cos(lt * 0.06) * 13); c.lookAt(0, -0.6, 0);
        pist.forEach((q) => { const h = 0.12 * Math.sin(q.x * 1.3 + t * 2.1) * Math.cos(q.z * 1.1 - t * 1.7); q.p.position.y = -0.6 + h; }); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'An ACTIVE coronagraph', W / 2, 110, ramp(t, tActive, tActive + 0.3), { size: 42, sub: 'mirrors that change shape, pushed by tiny pistons' }); big(ctx, 'A FIRST IN SPACE', t, tNever, { size: 110 }); credit(ctx, 'Illustration · deformable mirror, simplified'); } }; });
  add(tBeta - 0.6, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); { const k = ease(lt / dur), r = 250 * lerp(1, 1.06, k), cx = W / 2, cy = 410; ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip(); ctx.drawImage(IM.all, 1920 - 440, 568 - 440, 880, 880, cx - r * 1.02, cy - r * 1.02, r * 2.04, r * 2.04); ctx.restore(); ctx.save(); ctx.strokeStyle = 'rgba(200,220,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.restore(); } tag(ctx, 'First test: Beta Carinae · ~113 light-years away', W / 2, 110, ramp(t, tBeta, tBeta + 0.3), { size: 40, sub: 'no known planets · just practice' }); 
    big(ctx, '~100 MILLION× FAINTER', t, t100m - 0.4, { y: 760, size: 96 }); tag(ctx, 'the goal for spotting planets', W / 2, 930, ramp(t, t100m + 0.3, t100m + 0.6), { size: 30 });
    tag(ctx, 'Officially a tech demo… but a big deal', W / 2, 930, ramp(t, tDemo, tDemo + 0.3), { size: 32 }); credit(ctx, RC + ' · Coronagraph test frame'); } }));

  // ===== MICROLENSING
  const tStranger = T("but roman's main way"), tTrick = T("so here's the trick"), t1936 = T('in 1936'), tLens = T('acts like a lens'), tMicro = T("that's called microlensing"), tPayoff = T("and here's the payoff"),
    tBlip = T('its own little blip'), tRare = T('these alignments are rare'), tBulge = T('the bulge at the center'), t12 = T('about every 12 minutes'), t200 = T('about 200 planets'), tThousandP = T('more than a thousand', 500);
  const lensShot = async () => { const scene = new THREE.Scene(); const c = cam(40, 0.1, 3000); scene.add(await E.starfield(2000, 0.4));
    const bg = glowSprite(5, 'rgba(255,240,220,1)', 'rgba(255,200,150,0.5)'); bg.position.set(0, 3, -60); scene.add(bg);
    const fg = glowSprite(3.2, 'rgba(255,255,255,1)', 'rgba(170,200,255,0.55)'); scene.add(fg); const pl = new THREE.Mesh(new THREE.SphereGeometry(0.35, 32, 16), new THREE.MeshStandardMaterial({ color: 0x88aadd, roughness: 0.8 })); scene.add(pl); scene.add(new THREE.PointLight(0xffffff, 30, 0, 1.2));
    return { scene, c, bg, fg, pl }; };
  add(tStranger - 0.1, async () => { const o = await lensShot();
    return { scene: o.scene, camera: o.c, bloom: [0.8, 0.5, 0.55], update(lt, dur, t) { o.c.position.set(0, 3, 30); o.c.lookAt(0, 3, -60); const k = clamp((t - tTrick) / (tPayoff - tTrick)); const x = lerp(-14, 14, k); o.fg.position.set(x, 3.2, -10); o.pl.position.set(x + 1.6, 3.6, -10);
        const d = Math.abs(x) + 0.3; const amp = 1 + 2.2 / d; o.bg.scale.setScalar(5 * Math.min(amp, 4)); o.bg.material.opacity = 1; o.pl.visible = t > tPayoff - 2; },
      overlay(ctx, lt, dur, t) { tag(ctx, "Einstein's trick (1936): gravity bends light", W / 2, 110, ramp(t, tTrick, tTrick + 0.3), { size: 40 });
        // light curve
        const a = ramp(t, tLens, tLens + 0.4); if (a > 0.01) { const x0 = 360, x1 = W - 360, y0 = 960, hh = 220, k = clamp((t - tTrick) / (tPayoff - tTrick)); ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.shadowColor = GOLD; ctx.shadowBlur = 12; ctx.beginPath();
          for (let i = 0; i <= 200 * k; i++) { const u = i / 200; const x = lerp(-14, 14, u); const d = Math.abs(x) + 0.3; const amp = Math.min(1 + 2.2 / d, 4); const px = lerp(x0, x1, u), py = y0 - (amp - 1) / 3 * hh; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore();
          ctx.save(); ctx.globalAlpha = a * 0.8; ctx.font = '700 24px Inter'; ctx.fillStyle = '#cfd9ff'; ctx.textAlign = 'left'; ctx.fillText('brightness of the background star', x0, y0 + 36); ctx.restore(); }
        big(ctx, 'MICROLENSING', t, tMicro, { y: 560, size: 110 }); credit(ctx, 'Illustration · simplified'); } }; });
  add(tPayoff - 0.1, async () => { const o = await lensShot();
    return { scene: o.scene, camera: o.c, bloom: [0.8, 0.5, 0.55], update(lt, dur, t) { o.c.position.set(0, 3, 30); o.c.lookAt(0, 3, -60); const k = clamp(lt / 7); const x = lerp(-8, 8, k); o.fg.position.set(x, 3.2, -10); o.pl.position.set(x + 1.8, 3.4, -10); const d = Math.abs(x) + 0.3; const dp = Math.abs(x + 1.8) + 0.15; o.bg.scale.setScalar(5 * Math.min(1 + 2.2 / d + 0.8 / dp * 0.4, 4.5)); },
      overlay(ctx, lt, dur, t) { const x0 = 360, x1 = W - 360, y0 = 960, hh = 220, k = clamp(lt / 7); ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.shadowColor = GOLD; ctx.shadowBlur = 12; ctx.beginPath();
        for (let i = 0; i <= 200 * k; i++) { const u = i / 200; const x = lerp(-8, 8, u); const d = Math.abs(x) + 0.3; const dp = Math.abs(x + 1.8) + 0.15; const amp = Math.min(1 + 2.2 / d + (dp < 0.6 ? 1.2 * (0.6 - dp) / 0.6 : 0), 4.2); const px = lerp(x0, x1, u), py = y0 - (amp - 1) / 3.2 * hh; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); ctx.restore();
        tag(ctx, 'a planet adds its own little blip', W / 2, 110, ramp(t, tBlip, tBlip + 0.3), { size: 40 }); tag(ctx, 'but these alignments are rare', W / 2, 560, ramp(t, tRare, tRare + 0.3), { size: 34 }); credit(ctx, 'Illustration · simplified'); } }; });
  add(tBulge - 1.2, async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM.gc, ctx, ease(lt / dur), { fx: 900, fy: 600, z0: 1.2, z1: 1.6 });
    tag(ctx, 'The galactic bulge · the most crowded part of the sky', W / 2, 110, ramp(t, tBulge, tBulge + 0.3), { size: 38 }); shade(ctx, 560, 980, 0.55);
    big(ctx, 'EVERY STAR, EVERY ~12 MINUTES', t, t12 - 0.6, { size: 84, until: t200 - 0.2 }); big(ctx, '~200 → 1,000+ PLANETS', t, t200 - 0.1, { size: 100 }); tag(ctx, 'found this way so far → expected from Roman', W / 2, 930, ramp(t, tThousandP, tThousandP + 0.3), { size: 30 }); credit(ctx, RC); } }));

  // ===== ROGUE PLANETS
  const tWilder = T('but it gets wilder'), tRogue = T('these are called rogue planets'), tSunrise = T('no sunrise'), t400 = T('around 400 rogue'), tCount = T('start counting them');
  add(tWilder - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(36, 0.1, 5000); scene.add(await E.starfield(3000, 0.5));
    const pl = await E.planet('tex/moon.jpg', { radius: 6, rough: 1 }); pl.userData.mesh.material.color.setRGB(0.5, 0.55, 0.65); scene.add(pl); const rim = new THREE.DirectionalLight(0x9fb2ff, 2.2); rim.position.set(-40, 15, -20); scene.add(rim); scene.add(new THREE.AmbientLight(0x101018, 0.3));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], update(lt) { c.position.set(lerp(10, -10, lt / 25), 2, 28 - lt * 0.2); c.lookAt(0, 0, 0); pl.rotation.y = lt * 0.04; },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Rogue planets', W / 2, 110, ramp(t, tRogue, tRogue + 0.3), { size: 44, sub: 'kicked out of their home systems' }); big(ctx, 'NO SUN. NO SUNRISE. EVER.', t, tSunrise - 0.4, { size: 90, until: t400 - 0.2 });
        big(ctx, '~400 EARTH-SIZE ROGUES', t, t400, { size: 96 }); tag(ctx, 'that Roman could find (NASA study)', W / 2, 930, ramp(t, t400 + 0.6, t400 + 0.9), { size: 30 }); credit(ctx, 'Illustration · a rogue planet'); } }; });

  // ===== DARK ENERGY
  const tStill = T("is still not roman's biggest job"), tKeeps = T('keeps cosmologists up'), tExpand = T('the universe is expanding'), tBrakes = T('put the brakes'), t1998 = T('then in 1998'), tIa = T('type ia supernova'),
    tShock = T('shocked everyone'), tSpeed = T("it's speeding up"), tNobel = T('nobel prize'), tDark = T('dark energy.'), t68 = T('68 percent'), tNoIdea = T('no idea what it is'), tConst = T('dark energy is constant'),
    tDesi = T('desi'), tWeaker = T('getting weaker'), tNotConf = T("that's not confirmed"), tEnds = T('how our universe ends'), tBest = T('one of the best tools'), tMapG = T("it's going to map"), tTens = T('tens of thousands'),
    t11 = T('11 billion years'), tTen = T('ten times more precisely'), tFate = T('controlling the fate');
  add(tStill - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(55, 0.1, 5000); scene.add(await E.starfield(3000, 0.3)); const gc = galaxyCards(900, 21, 160, 300); scene.add(gc);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], update(lt, dur, t) { const s = 1 + Math.max(0, t - tExpand) * (t > tSpeed ? 0.05 + (t - tSpeed) * 0.006 : 0.03); gc.scale.setScalar(s); c.position.set(0, 0, 70); c.lookAt(0, 0, -100); },
      overlay(ctx, lt, dur, t) { big(ctx, 'THE BIGGEST JOB', t, tStill + 0.2, { size: 110, color: '#fff', until: tExpand - 0.2 }); tag(ctx, 'The universe is expanding…', W / 2, 110, ramp(t, tExpand, tExpand + 0.3), { size: 40 });
        tag(ctx, '…so gravity should slow it down?', W / 2, 200, ramp(t, tBrakes, tBrakes + 0.3) * (1 - ramp(t, t1998 - 0.3, t1998)), { size: 36 }); credit(ctx, 'Illustration · galaxies spreading apart'); } }; });
  add(t1998 - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(40, 0.1, 5000); scene.add(await E.starfield(3000, 0.35)); const gal = galaxyPoints({ kind: 'spiral', N: 50000, R: 22, size: 0.4, seed: 8 }); gal.rotation.x = 1.0; scene.add(gal);
    const sn = glowSprite(1, 'rgba(255,255,255,1)', 'rgba(170,200,255,0.6)'); sn.position.set(9, 3, 4); scene.add(sn);
    return { scene, camera: c, bloom: [0.9, 0.55, 0.55], update(lt, dur, t) { c.position.set(0, 18, 60 - lt * 0.6); c.lookAt(0, 0, 0); gal.rotation.z = lt * 0.01; const f = ramp(t, tIa - 0.2, tIa + 0.3); sn.scale.setScalar(0.2 + 7 * f * (1 - 0.35 * ramp(t, tIa + 1, tIa + 6))); },
      overlay(ctx, lt, dur, t) {
    tag(ctx, '1998 · Type Ia supernovae: exploding stars used to measure distance', W / 2, 110, ramp(t, tIa - 0.4, tIa - 0.1), { size: 34 }); shade(ctx, 560, 980, 0.55);
    big(ctx, "IT'S SPEEDING UP", t, tSpeed - 0.2, { size: 120, until: tNobel - 0.2 }); big(ctx, 'NOBEL PRIZE · 2011', t, tNobel, { size: 100 }); credit(ctx, 'Illustration · a supernova in a distant galaxy'); } }; });
  add(tDark - 0.3, async () => { const scene = new THREE.Scene(); const c = cam(40); scene.add(await E.starfield(3000, 0.35));
    return { scene, camera: c, bloom: [0.6, 0.5, 0.7], update(lt) { c.position.set(0, 0, 0); c.lookAt(Math.sin(lt * 0.01), 0, -1); },
      overlay(ctx, lt, dur, t) { const a = ramp(t, t68 - 0.3, t68); if (a > 0.01) { const cx = W / 2 - 380, cy = 520, r = 230; const segs = [[0.68, '#6f5cff', 'Dark energy ~68%'], [0.27, '#3aa0ff', 'Dark matter ~27%'], [0.05, GOLD, 'Normal matter ~5%']]; let s0 = -Math.PI / 2;
        ctx.save(); ctx.globalAlpha = a; segs.forEach(([f, col], i) => { const s1 = s0 + f * Math.PI * 2 * ease((t - t68 + 0.3) / 1.2); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, s0, s1); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); s0 = s1; }); ctx.restore();
        segs.forEach(([f, col, s], i) => tag(ctx, s, W / 2 + 300, 380 + i * 110, a, { size: 34, border: col })); }
        big(ctx, 'DARK ENERGY', t, tDark - 0.2, { y: 180, size: 110, color: '#fff', until: t68 - 0.3 }); big(ctx, 'NO IDEA WHAT IT IS', t, tNoIdea - 0.2, { y: 700, size: 84, until: tConst }); credit(ctx, ILL); } }; });
  add(tConst - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(55, 0.1, 5000); scene.add(await E.starfield(3000, 0.3)); const gc = galaxyCards(800, 33, 150, 300); scene.add(gc);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], update(lt, dur, t) { gc.scale.setScalar(1 + lt * 0.03); c.position.set(0, 0, 70); c.lookAt(0, 0, -100); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Simplest idea: the same strength everywhere, forever', W / 2, 110, ramp(t, tConst, tConst + 0.3) * (1 - ramp(t, tDesi - 0.6, tDesi - 0.3)), { size: 36 });
        tag(ctx, '2025 · DESI + other data: hints dark energy may be weakening', W / 2, 110, ramp(t, tDesi - 0.3, tDesi), { size: 36 }); label(ctx, 'NOT CONFIRMED YET', W / 2, 220, { size: 40, alpha: ramp(t, tNotConf, tNotConf + 0.3), border: 'rgba(255,120,100,0.8)', bg: 'rgba(30,8,10,0.8)' });
        big(ctx, 'HOW THE UNIVERSE ENDS', t, tEnds - 0.6, { size: 96 }); credit(ctx, ILL); } }; });
  add(tBest - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(42, 0.1, 5000); scene.add(await E.starfield(3000, 0.35)); const gal = galaxyPoints({ kind: 'spiral', N: 60000, R: 30, size: 0.45, seed: 5 }); scene.add(gal); const gc = galaxyCards(1200, 44, 400, 800); scene.add(gc);
    return { scene, camera: c, bloom: [0.7, 0.5, 0.6], update(lt) { c.position.set(0, 20, 80 - lt * 6); c.lookAt(0, 0, -100 - lt * 6); gal.rotation.y = lt * 0.02; },
      overlay(ctx, lt, dur, t) { big(ctx, 'HUNDREDS OF MILLIONS OF GALAXIES', t, tMapG, { size: 80, until: tTens - 0.2 }); tag(ctx, 'maybe more than a billion', W / 2, 930, ramp(t, tMapG + 1.5, tMapG + 1.8) * (1 - ramp(t, tTens - 0.4, tTens - 0.2)), { size: 32 });
        big(ctx, 'TENS OF THOUSANDS OF SUPERNOVAE', t, tTens, { size: 78, until: tTen - 0.2 }); tag(ctx, 'reaching back ~11 billion years', W / 2, 930, ramp(t, t11 - 0.5, t11 - 0.2) * (1 - ramp(t, tTen - 0.4, tTen - 0.2)), { size: 32 });
        big(ctx, '~10× MORE PRECISE', t, tTen - 0.3, { size: 110 }); tag(ctx, 'constant… or changing?', W / 2, 930, ramp(t, tFate + 1.5, tFate + 1.8), { size: 34 }); credit(ctx, ILL); } }; });

  // ===== OPEN DATA + OUTRO
  const tOneMore = T("here's one more thing"), t14 = T('1.4 terabytes'), t20p = T('20 petabytes', 700), tPublic = T('all of it goes public'), tFuel = T('enough fuel'), tBegin = T("they're just the beginning", 700),
    tQ = T("here's my question for you"), tSub = T('hit subscribe'), tAud = T('if you want to check out audible'), tThanks = T('thanks for watching');
  add(tOneMore - 0.1, async () => { const o = await romanShot({ sunDir: V(0.7, 0.4, -0.7).normalize(), earth: true });
    return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.86], exposure: 0.95, update(lt, dur) { orbitCam(o.c, { a0: 1.3, a1: 1.9, d0: 32, d1: 26, y0: 6, y1: 4, ly: 5 }, lt / dur); },
      overlay(ctx, lt, dur, t) { big(ctx, '~1.4 TB OF DATA A DAY', t, t14 - 0.3, { size: 96, until: tPublic - 0.2 }); tag(ctx, '~20 petabytes over five years', W / 2, 930, ramp(t, t20p - 0.3, t20p) * (1 - ramp(t, tPublic - 0.4, tPublic - 0.2)), { size: 32 });
        big(ctx, 'ALL OF IT GOES PUBLIC', t, tPublic, { size: 104, until: tFuel - 0.2 }); big(ctx, 'FUEL FOR 20+ YEARS', t, tFuel - 0.2, { size: 104, until: tQ - 0.3 }); credit(ctx, ILL); } }; });
  add(tQ - 0.1, async () => { const o = await romanShot({ sunDir: V(0.75, 0.35, -0.8).normalize(), earth: true });
    return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.86], exposure: 0.95, update(lt, dur) { orbitCam(o.c, { a0: 1.9, a1: 2.6, d0: 30, d1: 44, y0: 4, y1: 9, ly: 5 }, lt / dur); },
      overlay(ctx, lt, dur, t) { const a = ramp(t, tQ + 0.4, tQ + 0.7) * (1 - ramp(t, tSub - 0.6, tSub - 0.3)); card(ctx, W / 2 - 640, 90, 1280, 200, a);
        ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 44px Inter'; ctx.fillStyle = '#fff'; ctx.fillText('If Roman could answer ONE question…', W / 2, 150); ctx.font = '700 32px Inter'; ctx.fillStyle = GOLD; ctx.fillText('Is dark energy changing? · How many rogue planets? · Something else?', W / 2, 225); ctx.restore();
        const aa = ramp(t, tAud - 0.2, tAud + 0.2) * (1 - ramp(t, tThanks - 0.4, tThanks)); if (aa > 0.01) { const bw = 1160, bh = 200, bx = W / 2 - bw / 2, by = 92; card(ctx, bx, by, bw, bh, aa); ctx.save(); ctx.globalAlpha = aa; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '56px Anton'; ctx.fillStyle = '#fff'; ctx.fillText('Audible', W / 2, by + 56); ctx.font = '800 34px Inter'; ctx.fillStyle = GOLD; ctx.fillText('3 months for $0.99/mo + $20 bonus credit · link below', W / 2, by + 132); ctx.restore(); }
        credit(ctx, ILL); } }; });

  shots.sort((a, b) => a.t0 - b.t0);
  for (let i = 0; i < shots.length - 1; i++) shots[i].t1 = shots[i + 1].t0;
  const duration = Math.round((caps[caps.length - 1].t1 + 0.6) * 100) / 100; shots[shots.length - 1].t1 = duration;
  return { duration, shots, captions: caps, hook: 'NASA just showed us\n*10 billion pixels*', xfade: 0.4 };
}
