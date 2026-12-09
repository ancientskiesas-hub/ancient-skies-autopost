// Long-form "The Space Station's Final Chapter" (16:9). Blender ISS model + real NASA photos, illustrations clearly labelled.
// No dark strips behind big text (Matthew, Dec 9 2026).
import * as E from '../engine16.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const ENGINE = './engine16.js';
export const CAPS = 'iss_final_chapter';
const W = E.W, H = E.H, GOLD = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)', RED = 'rgba(255,120,100,0.85)';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tag = (ctx, text, x, y, a, opt = {}) => label(ctx, text, x, y, { size: 34, alpha: a, ...opt });
const pop = (t, t0) => 0.88 + 0.12 * easeOut((t - t0) / 0.3);
const credit = (ctx, s, a = 1) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.9; ctx.font = '600 20px Inter'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, W - 36, H - 26); ctx.restore(); };
const ILL = 'Illustration';
const cam = (fov = 40, near = 0.3, far = 40000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
const blank = () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); return { scene, camera: cam() }; };
const big = (ctx, s, t, t0, { y = 700, size = 110, color = GOLD, until = 1e9 } = {}) => bigText(ctx, s, W / 2, y, { size, color, alpha: ramp(t, t0, t0 + 0.2) * (1 - ramp(t, until - 0.25, until)), pop: pop(t, t0), glow: color === GOLD ? GLOW : null });
const win = (t, a, b) => ramp(t, a, a + 0.3) * (1 - ramp(t, b - 0.3, b));
function photo(im, ctx, k, { fx = null, fy = null, z0 = 1.0, z1 = 1.12, pan = 0.7 } = {}) {
  fx = fx ?? im.width / 2; fy = fy ?? im.height / 2;
  const cover = Math.max(W / im.width, H / im.height); const s = cover * lerp(z0, z1, k);
  const cx = lerp(im.width / 2, fx, k * pan), cy = lerp(im.height / 2, fy, k * pan);
  let x0 = W / 2 - cx * s, y0 = H / 2 - cy * s; x0 = clamp(x0, W - im.width * s, 0); y0 = clamp(y0, H - im.height * s, 0);
  ctx.drawImage(im, x0, y0, im.width * s, im.height * s);
}
const card = (ctx, x, y, w, h, a) => { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, 24); ctx.fillStyle = 'rgba(8,10,28,0.8)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.stroke(); ctx.restore(); };
const rows = (ctx, t, items, { y0 = 230, dy = 120, size = 36 } = {}) => items.forEach(([tt, s, border], i) => tag(ctx, s, W / 2, y0 + i * dy, ramp(t, tt, tt + 0.3), { size, border }));

function finder(caps) {
  const norm = (s) => s.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9',.\-/]/g, '').replace(/[.,?!]+$/, '');
  const ws = []; for (const c of caps) for (const w of c.words) ws.push({ w: norm(w.w), t: w.t });
  return (phrase, after = -1) => { const q = phrase.split(/\s+/).map(norm);
    for (let i = 0; i < ws.length; i++) { if (ws[i].t < after) continue; let ok = true; for (let j = 0; j < q.length; j++) if (!ws[i + j] || ws[i + j].w !== q[j]) { ok = false; break; } if (ok) return ws[i].t; }
    throw new Error('phrase not found: ' + phrase); };
}

// ---------- 3D ----------
async function orbit({ sunDir = V(0.6, 0.45, 0.65).normalize(), earthR = 3000, earthY = -3330, fov = 34, model = 'assets/iss.glb', night = false } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = cam(fov, 0.3, 40000);
  scene.add(await E.starfield(20000, 0.5));
  const e = await E.earth({ radius: earthR, hi: true }); e.position.set(0, earthY, 0); e.userData.uni.sunDir.value.copy(night ? V(-0.9, 0.1, 0.4).normalize() : sunDir); e.rotation.set(0.0, 0.0, 1.3); scene.add(e);
  let g = null; if (model) { g = await E.gltf(model); scene.add(g); }
  scene.environment = spaceEnv(sunDir, { fill: 0.4, renderer: E.renderer }); scene.environmentIntensity = 1.0;
  if (g) g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const n = o.material.name || ''; if (/solar_cell/.test(n)) { o.material.envMapIntensity = 1.6; o.material.roughness = 0.14; } if (/mli/.test(n)) o.material.envMapIntensity = 1.4; } });
  const sun = new THREE.DirectionalLight(0xfff1dc, 4.0); sun.position.copy(sunDir).multiplyScalar(200); scene.add(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.near = 1; sc.far = 500; sun.shadow.bias = -0.0005;
  const es = new THREE.DirectionalLight(0x6f90c8, 0.9); es.position.set(0, -100, 0); scene.add(es); scene.add(new THREE.HemisphereLight(0x8090b0, 0x203050, 0.25));
  const sunS = E.sunSprite(600); sunS.position.copy(sunDir).multiplyScalar(18000); scene.add(sunS);
  return { scene, c, g, e };
}
const circ = (c, { a0, a1, d0, d1, y0, y1, ly0 = -20, ly1 = -20 }, k) => { const a = lerp(a0, a1, k), d = lerp(d0, d1, k); c.position.set(Math.sin(a) * d, lerp(y0, y1, k), Math.cos(a) * d); c.lookAt(0, lerp(ly0, ly1, k), 0); };
const issShot = (opt, path, ov, extra = {}) => async () => { const o = await orbit(opt); if (extra.init) extra.init(o);
  return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.85], exposure: extra.exposure ?? 1.0, update(lt, dur, t) { circ(o.c, path, ease(lt / dur)); if (extra.update) extra.update(o, lt, dur, t); }, overlay(ctx, lt, dur, t) { ov(ctx, lt, dur, t, o); credit(ctx, ILL); } }; };
async function globe({ R = 10, sunDir = V(0.6, 0.3, 0.75).normalize(), rotY = 0 } = {}) {
  sunDir = V(0.75, 0.3, 0.6).normalize();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = cam(36, 0.1, 5000); scene.add(await E.starfield(3000, 0.45));
  const e = await E.earth({ radius: R, hi: true }); e.userData.uni.sunDir.value.copy(sunDir); e.rotation.y = rotY; scene.add(e);
  return { scene, c, e };
}

export async function config(caps) {
  const T = finder(caps);
  const IM = {}; for (const k of ['full', 'full2', 'early', 'early2', 'crew', 'zvezda', 'dragon', 'mir', 'water', 'veggie', 'coldatom', 'twins', 'night', 'night2', 'sunrise', 'shuttle', 'skylab', 'skylab2', 'menon']) IM[k] = await E.img(`tex/real/il_${k}.jpg`);
  IM.kut = await E.img('tex/real/iss_kutryk_irosa.jpg'); IM.rolled = await E.img('tex/real/iss_irosa_rolled.jpg');
  const shots = []; const add = (t0, build) => shots.push({ t0, build });
  const ph = (key, cr, fn, opt = {}) => async () => ({ ...blank(), bloom: [0, 0, 1], overlay(ctx, lt, dur, t) { photo(IM[key], ctx, ease(lt / dur), opt); fn(ctx, lt, dur, t); credit(ctx, cr); } });

  // ===== HOOK
  const tCrash = T('and crash it'), tPurpose = T('on purpose'), tISS = T('the international space station'), t925 = T('about 925,000'), tAlmost = T('almost the length'), t150 = T('an estimated 150'), tNov = T('since november 2000'),
    tUnder = T("if you're under 26"), tPlan = T('and the plan is'), tBurn = T('let it burn'), tWhy = T("so why can't we"), tStudied = T('nasa actually studied all'), tLeak = T("there's also a slow"), tStrange = T('and there\'s the strange'),
    tLitter = T('for littering'), tToday = T("so today we're diving"), tTwistH = T("because there's a twist");
  add(0, issShot({ sunDir: V(0.6, 0.45, 0.65).normalize() }, { a0: 0.5, a1: 0.85, d0: 380, d1: 290, y0: 100, y1: 60, ly0: -40, ly1: -20 }, (ctx, lt, dur, t) => {
    big(ctx, 'CRASHED INTO THE OCEAN', t, tCrash, { size: 96, until: tPurpose }); big(ctx, 'ON PURPOSE', t, tPurpose, { size: 130 }); }));
  add(tISS - 0.1, ph('full', 'Real photo · 2021 · Image: NASA', (ctx, lt, dur, t) => {
    tag(ctx, 'The International Space Station', W / 2, 110, ramp(t, tISS, tISS + 0.3), { size: 42 });
    rows(ctx, t, [[t925, '~925,000 pounds'], [tAlmost, 'Almost a football field long'], [t150, '~$150 billion'], [tNov - 0.4, 'People aboard every day since Nov 2000']], { y0: 230, dy: 105, size: 34 });
    big(ctx, 'UNDER 26? NEVER A DAY WITHOUT PEOPLE IN SPACE', t, tUnder, { size: 64, y: 760 }); }, { z0: 1.0, z1: 1.1 }));
  add(tPlan - 0.1, async () => { const o = await globe({ R: 10, rotY: 1.7 });
    const fire = glowSprite(1, 'rgba(255,240,200,1)', 'rgba(255,120,40,0.7)'); o.scene.add(fire); const trail = []; for (let i = 0; i < 26; i++) { const s = glowSprite(1, 'rgba(255,200,120,0.8)', 'rgba(255,90,30,0.25)'); o.scene.add(s); trail.push(s); }
    return { scene: o.scene, camera: o.c, bloom: [0.9, 0.55, 0.6], update(lt, dur, t) { o.c.position.set(0, 4, 34 - lt * 0.4); o.c.lookAt(0, 0, 0); o.e.rotation.y = 1.7 + lt * 0.01;
        const k = clamp((t - tPlan) / 6); const p = (u) => V(lerp(-9, 4, u), lerp(7.5, 2.0, u), lerp(6.5, 10.4, u)).normalize().multiplyScalar(lerp(11.2, 10.15, u));
        fire.position.copy(p(k)); fire.scale.setScalar(lerp(0.4, 1.6, ramp(t, tBurn - 1, tBurn + 0.5))); trail.forEach((s, i) => { const u = Math.max(0, k - i * 0.012); s.position.copy(p(u)); s.scale.setScalar(lerp(0.9, 0.15, i / 26) * ramp(t, tPlan + 0.4, tPlan + 1.2)); }); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Steered to the most remote spot on the planet', W / 2, 110, ramp(t, tPlan + 0.5, tPlan + 0.8), { size: 38 }); big(ctx, 'LET IT BURN', t, tBurn, { size: 130 }); credit(ctx, 'Illustration · not to scale'); } }; });
  add(tWhy - 0.1, issShot({ sunDir: V(0.7, 0.4, 0.55).normalize() }, { a0: -0.6, a1: -0.3, d0: 300, d1: 250, y0: 140, y1: 110, ly0: 30, ly1: 20 }, (ctx, lt, dur, t) => {
    big(ctx, 'WHY NOT SAVE IT?', t, tWhy + 0.3, { size: 120, color: '#fff', until: tStudied }); big(ctx, 'NASA STUDIED IT', t, tStudied, { size: 110 }); }));
  add(tLeak - 0.1, ph('zvezda', 'Real photo · inside the Zvezda module, 2008 · Image: NASA', (ctx, lt, dur, t) => {
    tag(ctx, 'A slow air leak · Russian side of the station', W / 2, 110, ramp(t, tLeak + 0.3, tLeak + 0.6), { size: 38, border: RED }); }));
  add(tStrange - 0.1, ph('skylab', 'Real photo · Skylab, 1974 · Image: NASA', (ctx, lt, dur, t) => {
    tag(ctx, 'Skylab · the last American station to fall', W / 2, 110, ramp(t, tStrange + 0.6, tStrange + 0.9), { size: 38 }); big(ctx, 'A TICKET FOR LITTERING', t, tLitter - 0.3, { size: 100 }); }, { fy: 1200, z0: 1.0, z1: 1.15 }));
  add(tToday - 0.1, issShot({ sunDir: V(0.55, 0.5, 0.65).normalize() }, { a0: 1.1, a1: 1.5, d0: 170, d1: 140, y0: 40, y1: 30, ly0: 0, ly1: 0 }, (ctx, lt, dur, t) => {
    big(ctx, 'THE FINAL CHAPTER', t, tToday + 0.6, { size: 130, color: '#fff', until: tTwistH }); big(ctx, 'AND A TWIST', t, tTwistH, { size: 110 }); }));

  // ===== PICTURE IT
  const tPicture = T("first, let's picture"), t250 = T('about 250 miles'), tFive = T('five miles every'), tHour = T('an hour and a half'), t16 = T('16 sunrises'),
    tPiece = T("and it wasn't launched"), tFirstMod = T('the first module'), t27 = T('it took 27'), t161 = T('161 spacewalks'), t13 = T('about 13 years'), tHouse = T('like building a house'),
    t290 = T('about 290 people'), tSeen = T("and you've probably seen"), tBlink = T('no blinking'), tStill = T("so if it's still"), tEnd = T('why end it');
  add(tPicture - 0.1, async () => { const o = await globe({ R: 10, rotY: 3.6 });
    const dot = glowSprite(0.7, 'rgba(255,255,255,1)', 'rgba(255,216,77,0.6)'); o.scene.add(dot); const ring = new THREE.Mesh(new THREE.TorusGeometry(10.4, 0.025, 8, 256), new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.7 })); ring.rotation.x = 1.15; ring.rotation.y = 0.3; o.scene.add(ring);
    return { scene: o.scene, camera: o.c, bloom: [0.7, 0.5, 0.6], update(lt, dur, t) { o.c.position.set(0, 6, 36); o.c.lookAt(0, 0, 0); o.e.rotation.y = 3.6 + lt * 0.02;
        const a = lt * 0.35; const p = V(Math.cos(a) * 10.4, Math.sin(a) * 10.4, 0); p.applyEuler(ring.rotation); dot.position.copy(p); },
      overlay(ctx, lt, dur, t) { rows(ctx, t, [[t250, '~250 miles up'], [tFive, '~5 miles every second'], [tHour, 'Once around Earth every ~90 minutes']], { y0: 120, dy: 95, size: 34 });
        big(ctx, '16 SUNRISES A DAY', t, t16, { size: 110, y: 760 }); credit(ctx, 'Illustration · not to scale'); } }; });
  add(tPiece - 0.1, ph('early', 'Real photo · the young station, Feb 2001 · Image: NASA', (ctx, lt, dur, t) => {
    tag(ctx, 'First module launched · November 1998', W / 2, 110, ramp(t, tFirstMod, tFirstMod + 0.3), { size: 38 });
    rows(ctx, t, [[t27, '27 Space Shuttle flights + many Russian launches'], [t161, '161 spacewalks'], [t13, '~13 years to put together']], { y0: 230, dy: 100, size: 34 });
    big(ctx, 'EVERY WALL RODE ON A ROCKET', t, tHouse, { size: 84 }); }, { z0: 1.0, z1: 1.12 }));
  add(t290 - 0.1, ph('crew', 'Real photo · Expedition 74 crew, Jan 2026 · Image: NASA', (ctx, lt, dur, t) => {
    big(ctx, '~290 PEOPLE · 26 COUNTRIES', t, t290 + 0.3, { size: 96 }); }, { fy: 500, z0: 1.0, z1: 1.1 }));
  add(tSeen - 0.1, ph('night', 'Real photo · from the station, 2011 · Image: NASA/Mike Fossum', (ctx, lt, dur, t) => {
    tag(ctx, 'Often the 3rd-brightest thing in the night sky', W / 2, 110, ramp(t, tSeen + 1.5, tSeen + 1.8), { size: 38, sub: 'after the Moon and Venus' });
    tag(ctx, 'No blinking · crosses the sky in a few minutes', W / 2, 220, ramp(t, tBlink, tBlink + 0.3), { size: 34 }); }));
  add(tStill - 0.1, issShot({ sunDir: V(0.65, 0.4, 0.6).normalize() }, { a0: 2.2, a1: 2.5, d0: 300, d1: 260, y0: 60, y1: 50, ly0: -30, ly1: -20 }, (ctx, lt, dur, t) => {
    big(ctx, 'WHY END IT?', t, tEnd, { size: 130, color: '#fff' }); }));

  // ===== AUDIBLE
  const tQuick = T('quick break before'), tDeal = T('really good deal'), tBack = T('okay. back to the question');
  add(tQuick - 0.1, issShot({ sunDir: V(0.6, 0.5, 0.6).normalize() }, { a0: 0.2, a1: 1.0, d0: 340, d1: 300, y0: 50, y1: 70, ly0: -30, ly1: -30 }, (ctx, lt, dur, t) => {
    const aa = ramp(t, tDeal - 0.3, tDeal + 0.2) * (1 - ramp(t, tBack - 0.8, tBack - 0.3)); if (aa > 0.01) { const bw = 1000, bh = 236, bx = W / 2 - bw / 2, by = 92; card(ctx, bx, by, bw, bh, aa);
      ctx.save(); ctx.globalAlpha = aa; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '62px Anton'; ctx.fillStyle = '#fff'; ctx.fillText('Audible', W / 2, by + 56);
      ctx.font = '800 36px Inter'; ctx.fillStyle = GOLD; ctx.fillText('3 months for $0.99/mo + $20 bonus credit', W / 2, by + 122); ctx.font = '600 27px Inter'; ctx.fillStyle = 'rgba(225,232,255,0.92)'; ctx.fillText('Link in description · deal ends Dec 28, 2026', W / 2, by + 180); ctx.restore(); } }));

  // ===== WHY IT HAS TO END
  const tOld = T("it's getting old"), t28 = T('28 years now'), tOrbit = T('every orbit, the station'), tPumps = T('pumps fail'), tSeals = T('seals age'), tPanels = T('solar panels slowly'),
    tTheLeak = T("and then there's the leak"), t2019 = T('back in 2019'), tPrK = T("it's called prk"), tMar = T('in march of 2026'), tJune = T('then, in early june'), tRisky = T('during one risky'),
    tEven = T('and even now'), tDoesnt = T("that doesn't mean"), tSmall = T('a lot of small problems');
  add(tBack - 0.1, ph('full2', 'Real photo · 2021 · Image: NASA', (ctx, lt, dur, t) => {
    big(ctx, "IT'S GETTING OLD", t, tOld, { size: 120, color: '#fff' }); tag(ctx, 'First pieces: ~28 years in space', W / 2, 960, ramp(t, t28 - 0.5, t28 - 0.2), { size: 34 }); }, { fx: 960, fy: 500, z0: 1.0, z1: 1.15 }));
  add(tOrbit - 0.1, async () => { const o = await orbit({ sunDir: V(0.9, 0.2, 0.3).normalize() });
    return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.85], update(lt, dur, t) { circ(o.c, { a0: 0.9, a1: 1.1, d0: 200, d1: 180, y0: 30, y1: 25, ly0: 0, ly1: 0 }, ease(lt / dur));
        const s = 0.5 + 0.5 * Math.cos(lt * 1.2); o.scene.traverse((x) => { if (x.isDirectionalLight && x.castShadow) x.intensity = 0.25 + 3.75 * s; }); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Blazing sunlight ↔ freezing shadow · 16 times a day', W / 2, 110, ramp(t, tOrbit + 0.6, tOrbit + 0.9), { size: 36 });
        rows(ctx, t, [[tPumps, 'Pumps fail'], [tSeals, 'Seals age'], [tPanels, 'Solar panels slowly lose power']], { y0: 230, dy: 95, size: 34 }); credit(ctx, ILL); } }; });
  add(tTheLeak - 0.1, ph('zvezda', 'Real photo · inside the Zvezda module, 2008 · Image: NASA', (ctx, lt, dur, t) => {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, H);
    tag(ctx, 'PrK · a small tunnel on the Russian side', W / 2, 110, ramp(t, tPrK, tPrK + 0.3), { size: 38 });
    rows(ctx, t, [[t2019, '2019 · crews notice air slowly escaping'], [tMar, 'March 2026 · NASA tells Congress the leak is fixed'], [tJune, 'June 2026 · leak jumps to ~2 lb of air a day', RED]], { y0: 240, dy: 110, size: 36 });
    big(ctx, 'PATCHED · SEALED · ARGUED ABOUT', t, tPrK + 1.0, { size: 84, until: tMar - 0.2 }); }, { z0: 1.0, z1: 1.1 }));
  add(tRisky - 0.1, ph('dragon', 'Real photo · a Dragon docked to the station, 2024 · Image: NASA', (ctx, lt, dur, t) => {
    tag(ctx, '5 of 7 crew waited inside their Dragon during one repair', W / 2, 110, ramp(t, tRisky + 0.5, tRisky + 0.8), { size: 36 });
    tag(ctx, 'NASA & Russia still disagree on the cause, and how serious it is', W / 2, 950, ramp(t, tEven + 0.5, tEven + 0.8), { size: 32, border: RED }); }));
  add(tDoesnt - 0.1, issShot({ sunDir: V(0.5, 0.5, 0.7).normalize() }, { a0: 0.4, a1: 0.6, d0: 150, d1: 130, y0: 30, y1: 25, ly0: 5, ly1: 5 }, (ctx, lt, dur, t) => {
    big(ctx, 'NOT ONE BIG FAILURE', t, tDoesnt + 2.6, { size: 100, color: '#fff', until: tSmall - 0.2 }); big(ctx, 'LOTS OF SMALL PROBLEMS', t, tSmall, { size: 100 }); }));

  // ===== UPGRADE
  const tStrange2 = T("but here's what's strange"), tUpg = T('a major upgrade'), tNov5 = T('on november 5th'), tSeven = T('almost seven hours'), tEighth = T('the eighth and final'), tYoga = T('these things go up'), tUnroll = T('then they unroll'),
    tAll8 = T('with all eight'), t215 = T('to about 215'), tLimp = T("so nasa isn't letting"), tHealthy = T('they want it healthy');
  add(tStrange2 - 0.1, ph('kut', 'Real photo · Image: CSA/Joshua Kutryk', (ctx, lt, dur, t) => {
    big(ctx, 'A MAJOR UPGRADE', t, tUpg, { size: 110, until: tNov5 }); tag(ctx, 'November 5, 2026 spacewalk', W / 2, 110, ramp(t, tNov5, tNov5 + 0.3), { size: 40, sub: 'Anil Menon (NASA) & Joshua Kutryk (CSA)' });
    big(ctx, '~7 HOURS OUTSIDE', t, tSeven, { size: 100, until: tEighth - 0.2 }); big(ctx, '8TH & FINAL NEW ARRAY', t, tEighth, { size: 96 }); }, { fx: 1000, fy: 640, z0: 1.0, z1: 1.15 }));
  add(tYoga - 0.1, ph('rolled', 'Real photo · a rolled-up array on the robot arm · Image: NASA', (ctx, lt, dur, t) => {
    big(ctx, 'ROLLED UP LIKE A YOGA MAT', t, tYoga + 0.8, { size: 96, until: tUnroll }); big(ctx, 'UNROLLED RIGHT ON TOP', t, tUnroll, { size: 96 }); }, { fx: 1000, fy: 520, z0: 1.0, z1: 1.2 }));
  add(tAll8 - 0.1, issShot({ sunDir: V(0.7, 0.4, 0.55).normalize() }, { a0: -0.6, a1: -0.35, d0: 330, d1: 300, y0: 140, y1: 120, ly0: 40, ly1: 40 }, (ctx, lt, dur, t) => {
    const a = ramp(t, tAll8, tAll8 + 0.3) * (1 - ramp(t, tLimp - 0.3, tLimp)); if (a > 0.01) { const v = lerp(160, 215, ease((t - t215 + 0.3) / 0.9)); const x0 = 360, x1 = W - 360, y = 860, w = x1 - x0, f = v / 240;
      ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x0 - 40, y - 150, w + 80, 230, 26); ctx.fillStyle = 'rgba(6,8,24,0.78)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.font = '800 38px Inter'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('Station power', x0, y - 95); ctx.textAlign = 'right'; ctx.fillStyle = GOLD; ctx.font = '900 60px Inter'; ctx.fillText(`${Math.round(v)} kW`, x1, y - 95);
      E.roundRect(ctx, x0, y - 30, w, 44, 22); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); const gr = ctx.createLinearGradient(x0, 0, x0 + w * f, 0); gr.addColorStop(0, '#ff8a3d'); gr.addColorStop(1, GOLD); E.roundRect(ctx, x0, y - 30, w * f, 44, 22); ctx.fillStyle = gr; ctx.shadowColor = GOLD; ctx.shadowBlur = 20; ctx.fill(); ctx.shadowBlur = 0;
      ctx.font = '700 26px Inter'; ctx.fillStyle = 'rgba(220,228,255,0.9)'; ctx.textAlign = 'left'; ctx.fillText('before: ~160 kW', x0, y + 50); ctx.textAlign = 'right'; ctx.fillText('after: ~215 kW', x1, y + 50); ctx.restore(); }
    big(ctx, 'HEALTHY RIGHT UP TO THE END', t, tHealthy, { size: 92 }); }));

  // ===== WHY NOT KEEP IT
  const tObvious = T('which brings up the obvious'), tMuseum = T('like a museum'), tStudied24 = T('nasa actually studied this'), tBrutal = T('the numbers are brutal'), t57 = T('about 57 meters'), tTwice = T('more than twice that'), t760 = T('around 760 meters'),
    tThirteen = T('more than thirteen times'), tNothing = T('and nothing that exists'), tIfYou = T('even if you could do it'), tJunk = T("there's a lot more space junk"), t50 = T('once every 50 years'), t800 = T('around 800 kilometers'), tFew = T('once every few years'), tCloud = T('giant future debris cloud');
  add(tObvious - 0.1, issShot({ sunDir: V(0.3, 0.5, -0.8).normalize() }, { a0: 2.6, a1: 2.9, d0: 220, d1: 320, y0: 20, y1: -20, ly0: -10, ly1: 25 }, (ctx, lt, dur, t) => {
    big(ctx, 'WHY NOT JUST KEEP IT?', t, tObvious + 1.2, { size: 100, color: '#fff', until: tMuseum - 0.2 }); big(ctx, 'A MUSEUM IN THE SKY?', t, tMuseum, { size: 110 }); }));
  add(tStudied24 - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(40); scene.add(await E.starfield(3000, 0.35));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], update(lt) { c.position.set(0, 0, 0); c.lookAt(Math.sin(lt * 0.01), 0, -1); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'NASA study, 2024 · speed change needed', W / 2, 110, ramp(t, tStudied24, tStudied24 + 0.3), { size: 38 });
        const bars = [[t57 - 0.3, 57, 'Bring it down safely', '#6fd0ff'], [tTwice - 0.3, 114, 'Last ~100 years', '#b5a3ff'], [t760 - 0.3, 760, 'Last ~10,000 years', GOLD]]; const x0 = 520, x1 = W - 260, maxV = 760;
        bars.forEach(([tt, v, name, col], i) => { const a = ramp(t, tt, tt + 0.3); if (a < 0.01) return; const y = 300 + i * 150, k = ease((t - tt) / 0.9); ctx.save(); ctx.globalAlpha = a;
          ctx.font = '800 34px Inter'; ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(name, x0 - 30, y);
          E.roundRect(ctx, x0, y - 30, Math.max(12, (x1 - x0) * v / maxV * k), 60, 14); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.fill(); ctx.shadowBlur = 0;
          ctx.textAlign = 'left'; ctx.font = '900 34px Inter'; ctx.fillStyle = '#fff'; ctx.fillText(i === 1 ? '>2× that' : `${v} m/s`, x0 + Math.max(12, (x1 - x0) * v / maxV * k) + 18, y); ctx.restore(); });
        big(ctx, '13× MORE THAN BRINGING IT DOWN', t, tThirteen, { size: 76, y: 760 }); credit(ctx, 'Chart · NASA ISS deorbit analysis, 2024'); } }; });
  add(tNothing - 0.1, issShot({ sunDir: V(0.5, 0.45, 0.75).normalize() }, { a0: 1.7, a1: 2.0, d0: 260, d1: 230, y0: 40, y1: 30, ly0: -10, ly1: -10 }, (ctx, lt, dur, t) => {
    big(ctx, 'NOTHING CAN PUSH ~1 MILLION LB THAT HIGH', t, tNothing + 0.8, { size: 70, color: '#fff' }); }));
  add(tIfYou - 0.1, async () => { const o = await globe({ R: 10, sunDir: V(0.5, 0.4, 0.75).normalize(), rotY: 0.5 });
    const N = 2600, pos = new Float32Array(N * 3), r = E.rng(7); for (let i = 0; i < N; i++) { const u = r() * 2 - 1, th = r() * 6.283, rr = 10.25 + Math.pow(r(), 1.6) * 3.2, s = Math.sqrt(1 - u * u); pos.set([Math.cos(th) * s * rr, u * rr, Math.sin(th) * s * rr], i * 3); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts = new THREE.Points(gg, new THREE.PointsMaterial({ color: 0xffc070, size: 0.06, transparent: true, opacity: 0 })); o.scene.add(pts);
    return { scene: o.scene, camera: o.c, bloom: [0.7, 0.5, 0.6], update(lt, dur, t) { o.c.position.set(0, 5, lerp(40, 32, ease(lt / dur))); o.c.lookAt(0, 0, 0); o.e.rotation.y = 0.5 + lt * 0.015; pts.rotation.y = lt * 0.03; pts.material.opacity = 0.85 * ramp(t, tJunk, tJunk + 1); },
      overlay(ctx, lt, dur, t) { big(ctx, 'HIGHER = MORE DANGEROUS', t, tIfYou + 1.6, { size: 96, until: t50 - 0.4 });
        rows(ctx, t, [[t50 - 0.4, 'Where it flies now: a serious debris strike ~once every 50 years'], [tFew - 0.4, 'At ~800 km: about once every few years', RED]], { y0: 110, dy: 100, size: 32 });
        big(ctx, 'A GIANT FUTURE DEBRIS CLOUD', t, tCloud, { size: 92 }); credit(ctx, 'Illustration · debris not to scale'); } }; });

  // ===== TAKE IT APART / LET IT FALL
  const tApart = T('so why not take it apart'), tShuttleHad = T('the shuttle had a huge'), tRetired = T('the shuttle retired'), tNothingFly = T('and nothing flying today'), tFall = T('what about just letting'),
    tScariest = T("that's actually the scariest"), tAnywhere = T('almost anywhere under'), tRule = T('safety rule'), tOne10k = T('one in ten thousand'), tLanded = T('so nasa landed on'), tRightSpot = T('in exactly the right');
  add(tApart - 0.1, ph('shuttle', 'Real photo · a station module loaded for a Shuttle flight, 2005 · Image: NASA', (ctx, lt, dur, t) => {
    tag(ctx, "The Shuttle's cargo bay could carry modules back down", W / 2, 110, ramp(t, tShuttleHad, tShuttleHad + 0.3), { size: 36 }); tag(ctx, 'Shuttle retired · 2011', W / 2, 210, ramp(t, tRetired, tRetired + 0.3), { size: 36, border: RED });
    big(ctx, 'NOTHING CAN BRING IT HOME', t, tNothingFly + 0.3, { size: 96 }); }, { fx: 1300, fy: 500, z0: 1.0, z1: 1.15 }));
  add(tFall - 0.1, async () => { const o = await globe({ R: 10, sunDir: V(0.5, 0.4, 0.75).normalize(), rotY: 3.4 });
    const hits = []; const r = E.rng(11); for (let i = 0; i < 40; i++) { const s = glowSprite(0.35, 'rgba(255,230,190,1)', 'rgba(255,90,40,0.6)'); const lon = r() * 6.283, lat = Math.sin(lon * 1 + 0.4) * 0.9 + (r() - 0.5) * 0.15; s.userData.p = V(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).multiplyScalar(10.05); s.userData.t = r(); o.scene.add(s); hits.push(s); }
    return { scene: o.scene, camera: o.c, bloom: [0.8, 0.5, 0.6], update(lt, dur, t) { o.c.position.set(0, 7, 34); o.c.lookAt(0, 0, 0); o.e.rotation.y = 3.4 + lt * 0.03; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 3.4 + lt * 0.03, 0));
        hits.forEach((s) => { s.position.copy(s.userData.p).applyQuaternion(q); const k = ramp(t, tAnywhere - 1.2 + s.userData.t * 2, tAnywhere - 0.9 + s.userData.t * 2); s.scale.setScalar(0.01 + 0.5 * k); }); },
      overlay(ctx, lt, dur, t) { big(ctx, 'THE SCARIEST OPTION', t, tScariest, { size: 110, until: tRule - 0.3 }); tag(ctx, 'Uncontrolled: big chunks could land almost anywhere under its path', W / 2, 110, ramp(t, tAnywhere, tAnywhere + 0.3), { size: 32, border: RED });
        tag(ctx, "NASA's rule: risk to people on the ground must stay below 1 in 10,000", W / 2, 210, ramp(t, tOne10k - 0.6, tOne10k - 0.3), { size: 32 });
        big(ctx, 'BRING IT DOWN ON PURPOSE', t, tLanded + 1.2, { size: 96 }); credit(ctx, 'Illustration · impact spots are made up'); } }; });

  // ===== THE DEORBIT
  const tHow = T('so how do you crash'), tHired = T('nasa hired spacex'), tTug = T('space tugboat'), tUSDV = T("it's called the u.s."), t843 = T('up to 843 million'), tBillion = T("that's almost a billion"), tSteroids = T('but on steroids'), t16D = T('a normal dragon has'), t46 = T('this one has 46'), tFuel = T('six times as much'),
    tYear = T('about a year and a half'), tSix = T('around six months'), tSinks = T('then the station slowly'), t220 = T("once it's down to"), tBurns = T('series of big burns'), tNemo = T('point nemo'), t1700 = T('about 1,700 miles'), tCem = T('spacecraft cemetery'),
    tMost = T('most of the station will'), tMicro = T('size of a microwave');
  add(tHow - 0.1, async () => { const o = await orbit({ sunDir: V(0.6, 0.45, 0.65).normalize() });
    const tugM = new THREE.MeshStandardMaterial({ color: 0xe9e9ea, roughness: 0.45, metalness: 0.1 }); const trunk = new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.5, metalness: 0.4 });
    const tug = new THREE.Group(); const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.0, 3.0, 48), tugM); cap.rotation.x = -Math.PI / 2; cap.position.z = 1.5; tug.add(cap);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 4.6, 48), trunk); tr.rotation.x = Math.PI / 2; tr.position.z = 5.3; tug.add(tr); for (let i = 0; i < 8; i++) { const n = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 12), trunk); const a = i * Math.PI / 4; n.position.set(Math.cos(a) * 2.05, Math.sin(a) * 2.05, 7.4); n.rotation.x = -Math.PI / 2; tug.add(n); }
    tug.position.set(0, -6, 21.5); tug.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); o.scene.add(tug);
    return { scene: o.scene, camera: o.c, bloom: [0.45, 0.45, 0.85], update(lt, dur, t) { const k = ease(lt / dur); o.c.position.set(lerp(70, 55, k), lerp(25, 18, k), lerp(90, 70, k)); o.c.lookAt(0, -6, lerp(10, 18, k)); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'U.S. Deorbit Vehicle · built by SpaceX', W / 2, 110, ramp(t, tUSDV, tUSDV + 0.3), { size: 40, sub: 'docked at the front of the station' });
        big(ctx, 'UP TO $843 MILLION', t, t843, { size: 110, until: tSteroids - 0.2 });
        rows(ctx, t, [[t16D, 'Normal Dragon: 16 Draco thrusters'], [t46, 'Deorbit Vehicle: 46 thrusters'], [tFuel, '~6× the usable fuel']], { y0: 230, dy: 100, size: 34 }); credit(ctx, 'Illustration · simplified tug, not the real design'); } }; });
  add(tYear - 0.1, issShot({ sunDir: V(0.6, 0.45, 0.65).normalize() }, { a0: 0.3, a1: 0.7, d0: 320, d1: 380, y0: 60, y1: 30, ly0: -20, ly1: -40 }, (ctx, lt, dur, t) => {
    rows(ctx, t, [[tYear, '~18 months before: the tug docks'], [tSix, '~6 months before: the last crew comes home'], [tSinks, 'Thin air slowly drags it lower']], { y0: 110, dy: 100, size: 34 }); }, { update(o, lt) { o.g.position.y = -lt * 0.25; } }));
  add(t220 - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(40); scene.add(await E.starfield(3000, 0.3));
    return { scene, camera: c, bloom: [0.4, 0.4, 0.85], update(lt) { c.position.set(0, 0, 0); c.lookAt(Math.sin(lt * 0.01), 0, -1); },
      overlay(ctx, lt, dur, t) { const a = ramp(t, tNemo - 1.2, tNemo - 0.8); const cx = W / 2, cy = 520, R = 330;
        ctx.save(); ctx.globalAlpha = a; const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, R * 1.6); g.addColorStop(0, '#0d3d6e'); g.addColorStop(1, '#05172e'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.setLineDash([12, 10]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(cx, cy, R * ease((t - tNemo + 0.8) / 1.2), 0, 7); ctx.stroke(); ctx.setLineDash([]);
        [[-1.9, 'Ducie Island'], [-0.25, 'Motu Nui (near Easter Island)'], [2.2, 'Maher Island (Antarctica)']].forEach(([ang, nm]) => { const x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R; ctx.fillStyle = '#e9d6a0'; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); ctx.font = '700 24px Inter'; ctx.fillStyle = '#fff'; ctx.textAlign = ang > 1 ? 'right' : 'left'; ctx.fillText(nm, x + (ang > 1 ? -20 : 20), y + 6); });
        ctx.restore(); if (a > 0.01) E.dot(ctx, { x: cx, y: cy }, { r: 16, color: GOLD, alpha: a });
        tag(ctx, "Down to ~220 km (~135 miles), then a series of big burns", W / 2, 110, ramp(t, t220, t220 + 0.3) * (1 - ramp(t, tNemo - 1.4, tNemo - 1.1)), { size: 36 });
        tag(ctx, 'Point Nemo · South Pacific', cx, cy + 60, a, { size: 32 }); tag(ctx, '~1,700 miles from the nearest land', W / 2, 110, ramp(t, t1700, t1700 + 0.3), { size: 36 });
        big(ctx, 'THE SPACECRAFT CEMETERY', t, tCem, { size: 96, y: 960 }); credit(ctx, 'Illustration · not to scale'); } }; });
  add(tMost - 0.1, async () => { const o = await globe({ R: 10, sunDir: V(0.2, 0.5, 0.85).normalize(), rotY: 3.0 });
    const parts = []; const r = E.rng(5); for (let i = 0; i < 18; i++) { const s = glowSprite(1, 'rgba(255,240,200,1)', 'rgba(255,110,40,0.6)'); s.userData.o = V((r() - 0.5) * 1.2, (r() - 0.5) * 0.4, (r() - 0.5) * 0.6); s.userData.s = 0.2 + r() * 0.6; o.scene.add(s); parts.push(s); }
    return { scene: o.scene, camera: o.c, bloom: [0.9, 0.55, 0.6], update(lt, dur, t) { o.c.position.set(-3, 9, 22); o.c.lookAt(0, 8, 0); const k = lt / dur; const base = V(lerp(-4, 3, k), lerp(11.4, 10.6, k), lerp(2, 3.5, k));
        parts.forEach((s, i) => { s.position.copy(base).add(s.userData.o.clone().multiplyScalar(1 + k * 3)); s.scale.setScalar(s.userData.s * (1 - 0.5 * k) * (i % 4 ? 1 : 1.8)); }); },
      overlay(ctx, lt, dur, t) { big(ctx, 'MOST OF IT BURNS UP', t, tMost + 0.2, { size: 100, color: '#fff', until: tMicro - 0.5 });
        tag(ctx, 'Surviving pieces: from microwave-size to car-size', W / 2, 110, ramp(t, tMicro - 0.4, tMicro - 0.1), { size: 36 }); credit(ctx, 'Illustration · reentry'); } }; });

  // ===== SKYLAB
  const tEffort = T('and if all that sounds'), t1979 = T('back in 1979'), tSteer = T('nobody could steer it'), tJuly = T('on july 11th'), tEsp = T('a small town called'), tHurt = T('nobody was hurt'), tFined = T('they fined nasa'),
    tNever = T('and nasa never paid'), t30 = T('sat there for 30'), t2009 = T('then in 2009'), tFunny = T("it's a funny story"), t2001 = T('in 2001'), tToo = T("that's the plan for the iss");
  add(tEffort - 0.1, ph('skylab2', 'Real photo · Skylab in orbit, 1974 · Image: NASA', (ctx, lt, dur, t) => {
    tag(ctx, "Skylab · America's first space station", W / 2, 110, ramp(t, t1979 + 0.5, t1979 + 0.8), { size: 40 }); big(ctx, 'NOBODY COULD STEER IT', t, tSteer, { size: 100 }); }, { fy: 900, z0: 1.0, z1: 1.15 }));
  add(tJuly - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(40); scene.add(await E.starfield(3000, 0.3));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], update(lt) { c.position.set(0, 0, 0); c.lookAt(Math.sin(lt * 0.01 + 2), 0, -1); },
      overlay(ctx, lt, dur, t) { rows(ctx, t, [[tJuly, 'July 11, 1979 · breaks apart over the Indian Ocean & Western Australia'], [tEsp, 'Pieces land around Esperance, a small town'], [tHurt, 'Nobody was hurt']], { y0: 150, dy: 110, size: 34 });
        const a = ramp(t, tFined, tFined + 0.3); if (a > 0.01) { card(ctx, W / 2 - 420, 500, 840, 300, a); ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 30px Inter'; ctx.fillStyle = 'rgba(225,232,255,0.92)'; ctx.fillText('FINE · Shire of Esperance', W / 2, 560);
          ctx.font = '96px Anton'; ctx.fillStyle = GOLD; ctx.fillText('$400', W / 2, 650); ctx.font = '800 40px Inter'; ctx.fillStyle = '#fff'; ctx.fillText('For littering', W / 2, 740); ctx.restore(); }
        big(ctx, 'NASA NEVER PAID', t, tNever, { size: 84, y: 960, until: t2009 - 0.2 }); tag(ctx, '2009 · a California radio host raised the money and paid it', W / 2, 960, ramp(t, t2009, t2009 + 0.3), { size: 32 }); credit(ctx, 'Illustration · fine notice recreated'); } }; });
  add(tFunny - 0.1, ph('mir', 'Real photo · Mir, 1995 · Image: NASA', (ctx, lt, dur, t) => {
    tag(ctx, "Russia's Mir · steered into the South Pacific in 2001", W / 2, 110, ramp(t, t2001, t2001 + 0.3), { size: 38, sub: 'after 15 years in orbit' }); big(ctx, 'SAME PLAN · MUCH BIGGER', t, tToo, { size: 96 }); }, { z0: 1.05, z1: 1.2 }));

  // ===== WORTH IT
  const tWorth = T('so was it all worth'), t4000 = T('more than four thousand'), tWater = T('take water'), t98 = T('98 percent'), tPurer = T('purer than tap water'), tMars = T('trip to mars'), t2015 = T('in 2015, astronauts'), tRomaine = T('red romaine'),
    t2018 = T('and in 2018'), tWeird = T("that's a weird state"), tTwins = T('but maybe the most human'), t340 = T('340 days'), tMark = T('his identical twin'), tBack2 = T('went back to normal'), tLesson = T('honestly, the biggest lesson'), tQuarter = T('a quarter century');
  add(tWorth - 0.1, issShot({ sunDir: V(0.6, 0.5, 0.6).normalize() }, { a0: 1.4, a1: 1.7, d0: 280, d1: 240, y0: 70, y1: 50, ly0: -20, ly1: -20 }, (ctx, lt, dur, t) => {
    big(ctx, 'WAS IT WORTH IT?', t, tWorth, { size: 110, color: '#fff', until: t4000 - 0.2 }); big(ctx, '4,000+ EXPERIMENTS', t, t4000, { size: 110 }); }));
  add(tWater - 0.1, ph('water', 'Real photo · water system work aboard the station, 2021 · Image: ESA/Thomas Pesquet', (ctx, lt, dur, t) => {
    big(ctx, '98% OF WATER RECOVERED', t, t98, { size: 100, until: tPurer }); tag(ctx, 'breath, sweat… and urine', W / 2, 110, ramp(t, t98 + 1.2, t98 + 1.5), { size: 36 });
    big(ctx, 'OFTEN PURER THAN TAP WATER', t, tPurer, { size: 90, until: tMars - 0.6 }); big(ctx, 'NEEDED FOR MARS', t, tMars - 0.4, { size: 110 }); }, { z0: 1.0, z1: 1.12 }));
  add(t2015 - 0.1, ph('veggie', 'Real photo · Veggie plant chamber on the station · Image: NASA', (ctx, lt, dur, t) => {
    tag(ctx, '2015 · NASA astronauts eat a crop grown in space', W / 2, 110, ramp(t, t2015 + 0.3, t2015 + 0.6), { size: 38 }); big(ctx, 'RED ROMAINE LETTUCE', t, tRomaine, { size: 100 }); }, { z0: 1.0, z1: 1.15 }));
  add(t2018 - 0.1, ph('coldatom', 'Real photo · Cold Atom Lab aboard the station, 2018 · Image: NASA/ESA/Alexander Gerst', (ctx, lt, dur, t) => {
    tag(ctx, '2018 · a Bose-Einstein condensate made in orbit', W / 2, 110, ramp(t, t2018 + 0.6, t2018 + 0.9), { size: 38, sub: 'a first in space' });
    big(ctx, 'A HAIR ABOVE ABSOLUTE ZERO', t, tWeird + 1.5, { size: 90 }); }, { z0: 1.0, z1: 1.15 }));
  add(tTwins - 0.1, ph('twins', 'Real photo · Mark and Scott Kelly, 2015 · Image: NASA/Robert Markowitz', (ctx, lt, dur, t) => {
    tag(ctx, 'The Twins Study', W / 2, 110, ramp(t, tTwins + 1.0, tTwins + 1.3), { size: 42, sub: 'Scott in space · his identical twin Mark on Earth' });
    big(ctx, '340 DAYS IN SPACE', t, t340, { size: 110, until: tBack2 - 0.3 }); tag(ctx, 'Most changes went back to normal · not all', W / 2, 960, ramp(t, tBack2, tBack2 + 0.3), { size: 32 }); }, { fy: 560, z0: 1.0, z1: 1.1 }));
  add(tLesson - 0.1, ph('full', 'Real photo · 2021 · Image: NASA', (ctx, lt, dur, t) => {
    big(ctx, 'MANY COUNTRIES · ONE HOME IN SPACE', t, tLesson + 2.0, { size: 84, until: tQuarter - 0.3 }); big(ctx, '25+ YEARS', t, tQuarter, { size: 130 }); }, { fx: 900, fy: 500, z0: 1.1, z1: 1.25 }));

  // ===== WHAT COMES NEXT
  const tAfter = T('so what happens after'), tRent = T('rent space on private'), tContend = T('there are a few contenders'), tVast = T('a company called vast'), tAxiom = T('axiom space is building'), tStarlab = T('starlab, from a team'), tBlue = T('and blue origin'),
    tLowered = T('nasa has also lowered'), tWinners = T('winners should be picked'), tChina = T("meanwhile, china's"), tYearStay = T('one of its astronauts'), tVisitor = T('its first visitor');
  add(tAfter - 0.1, issShot({ sunDir: V(-0.2, 0.35, 0.9).normalize(), night: true }, { a0: 2.4, a1: 2.75, d0: 300, d1: 420, y0: 40, y1: 70, ly0: -20, ly1: -60 }, (ctx, lt, dur, t) => {
    big(ctx, 'WHAT COMES NEXT?', t, tAfter, { size: 110, color: '#fff', until: tRent - 0.3 }); tag(ctx, 'NASA plans to rent space on private stations', W / 2, 110, ramp(t, tRent, tRent + 0.3), { size: 38, sub: 'like it already buys rides to orbit' }); }, { exposure: 0.95 }));
  add(tContend - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(40); scene.add(await E.starfield(3000, 0.35));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], update(lt) { c.position.set(0, 0, 0); c.lookAt(Math.sin(lt * 0.01 + 3), 0.05, -1); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'The contenders', W / 2, 110, ramp(t, tContend, tContend + 0.3), { size: 44 });
        rows(ctx, t, [[tVast, 'Vast · Haven-1 · now aiming for early 2027'], [tAxiom, 'Axiom Space · first module ~early 2028'], [tStarlab, 'Starlab (Voyager, Airbus & partners) · 2028 on Starship'], [tBlue, 'Blue Origin · stepped back in Nov 2026 to focus on the Moon', RED]], { y0: 240, dy: 115, size: 34 });
        tag(ctx, 'New minimum: 4 people, month-long stays', W / 2, 760, ramp(t, tLowered, tLowered + 0.3), { size: 34 }); tag(ctx, 'Winners picked in spring 2027', W / 2, 960, ramp(t, tWinners, tWinners + 0.3), { size: 32 }); credit(ctx, ILL); } }; });
  add(tChina - 0.1, async () => { const o = await globe({ R: 10, sunDir: V(0.5, 0.4, 0.75).normalize(), rotY: 4.4 }); const dot = glowSprite(0.6, 'rgba(255,255,255,1)', 'rgba(255,90,90,0.6)'); o.scene.add(dot);
    return { scene: o.scene, camera: o.c, bloom: [0.7, 0.5, 0.6], update(lt) { o.c.position.set(0, 6, 34); o.c.lookAt(0, 0, 0); o.e.rotation.y = 4.4 + lt * 0.02; const a = lt * 0.3; dot.position.set(Math.cos(a) * 10.5, Math.sin(a * 0.7) * 3, Math.sin(a) * 10.5 + 1); },
      overlay(ctx, lt, dur, t) { tag(ctx, "China's Tiangong station · already up and running", W / 2, 110, ramp(t, tChina, tChina + 0.3), { size: 38 });
        rows(ctx, t, [[tYearStay, '2026 · one of its astronauts starts a year-long stay'], [tVisitor - 0.4, 'Preparing to host its first visitor from another country']], { y0: 220, dy: 100, size: 32 }); credit(ctx, 'Illustration · not to scale'); } }; });

  // ===== TWIST
  const tBigQ = T("so here's the big question"), tNowhere = T('nowhere of their own'), tTwist = T("and that's where the twist"), tOfficial = T('the official plan is'), tSenate = T('a bill in the u.s. senate'), tNotLaw = T("that bill isn't law"), tWatch = T('a government watchdog'), tRussia = T('and in july, russia'),
    tWritten = T('is still being written'), tOrdered = T('the tugboat is ordered'), tPicked = T('the crash site is picked'), tWay = T('the new stations are on'), tLights = T('the exact day');
  add(tBigQ - 0.1, issShot({ sunDir: V(-0.2, 0.35, 0.9).normalize(), night: true }, { a0: 3.0, a1: 3.3, d0: 260, d1: 230, y0: 30, y1: 20, ly0: -10, ly1: -10 }, (ctx, lt, dur, t) => {
    big(ctx, "WHAT IF THEY'RE NOT READY?", t, tBigQ + 0.8, { size: 96, color: '#fff', until: tNowhere - 1.2 }); big(ctx, 'NOWHERE OF THEIR OWN IN ORBIT', t, tNowhere - 1.0, { size: 84 }); tag(ctx, 'For the first time since 2000', W / 2, 860, ramp(t, tNowhere - 2.6, tNowhere - 2.3), { size: 34 }); }, { exposure: 0.95 }));
  add(tTwist - 0.1, async () => { const scene = new THREE.Scene(); const c = cam(40); scene.add(await E.starfield(3000, 0.35));
    return { scene, camera: c, bloom: [0.5, 0.5, 0.7], update(lt) { c.position.set(0, 0, 0); c.lookAt(Math.sin(lt * 0.01 + 4), -0.05, -1); },
      overlay(ctx, lt, dur, t) { big(ctx, 'THE END DATE ISN’T LOCKED IN', t, tTwist + 0.8, { size: 96, until: tOfficial - 0.2 });
        rows(ctx, t, [[tOfficial, 'Official plan: keep flying through 2030'], [tSenate, 'March 2026 · Senate bill: keep it going until 2032'], [tNotLaw, 'Not law · cleared only one committee so far', RED], [tWatch, 'June 2026 · watchdog: NASA decides in 2027 on going past 2030'], [tRussia, 'July 2026 · Russia agrees to run its side through 2030']], { y0: 170, dy: 112, size: 32 }); credit(ctx, ILL); } }; });
  add(tWritten - 1.2, issShot({ sunDir: V(0.6, 0.45, 0.65).normalize() }, { a0: 0.9, a1: 1.3, d0: 220, d1: 180, y0: 40, y1: 30, ly0: -10, ly1: -10 }, (ctx, lt, dur, t) => {
    rows(ctx, t, [[tOrdered, '✓ Tugboat ordered'], [tPicked, '✓ Crash site picked'], [tWay, '✓ New stations on the way'], [tLights, '? The last day', RED]], { y0: 130, dy: 100, size: 36 }); }));

  // ===== OUTRO
  const t25 = T('but for over 25'), tLook = T("look up nasa's"), tCatch = T('while you still can'), tTracker = T('my iss tracker'), tQ = T("and here's my question"), tSmith = T('the smithsonian'), tSub = T('hit subscribe'), tAud = T('if you wanna check out'), tThanks = T('thanks so much');
  add(t25 - 0.1, ph('night2', 'Real photo · city lights from the station, 2024 · Image: NASA', (ctx, lt, dur, t) => {
    big(ctx, 'ONE DAY: ITS LAST PASS', t, t25 + 4.0, { size: 100, color: '#fff', until: tLook - 0.2 }); tag(ctx, "NASA's free Spot the Station tool", W / 2, 110, ramp(t, tLook, tLook + 0.3), { size: 40, sub: 'spotthestation.nasa.gov' });
    big(ctx, 'CATCH IT WHILE YOU STILL CAN', t, tCatch, { size: 92 }); }, { z0: 1.0, z1: 1.15 }));
  add(tQ - 0.1, issShot({ sunDir: V(0.75, 0.35, 0.55).normalize() }, { a0: 1.9, a1: 2.6, d0: 260, d1: 420, y0: 40, y1: 90, ly0: -10, ly1: -40 }, (ctx, lt, dur, t) => {
    const a = ramp(t, tQ + 0.4, tQ + 0.7) * (1 - ramp(t, tSub - 0.6, tSub - 0.3)); card(ctx, W / 2 - 660, 90, 1320, 200, a);
    if (a > 0.01) { ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 44px Inter'; ctx.fillStyle = '#fff'; ctx.fillText('Save ONE piece for a museum. What would you pick?', W / 2, 150); ctx.font = '700 30px Inter'; ctx.fillStyle = GOLD; ctx.fillText('NASA is working with the Smithsonian to save some smaller items', W / 2, 225); ctx.restore(); }
    const aa = ramp(t, tAud - 0.2, tAud + 0.2) * (1 - ramp(t, tThanks - 0.4, tThanks)); if (aa > 0.01) { const bw = 1160, bh = 200, by = 92; card(ctx, W / 2 - bw / 2, by, bw, bh, aa); ctx.save(); ctx.globalAlpha = aa; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '56px Anton'; ctx.fillStyle = '#fff'; ctx.fillText('Audible', W / 2, by + 56); ctx.font = '800 34px Inter'; ctx.fillStyle = GOLD; ctx.fillText('3 months for $0.99/mo + $20 bonus credit · link below', W / 2, by + 132); ctx.restore(); } }));

  shots.sort((a, b) => a.t0 - b.t0);
  for (let i = 0; i < shots.length - 1; i++) shots[i].t1 = shots[i + 1].t0;
  const duration = Math.round((caps[caps.length - 1].t1 + 0.6) * 100) / 100; shots[shots.length - 1].t1 = duration;
  return { duration, shots, captions: caps, hook: 'NASA is going to crash\n*the space station*', xfade: 0.4 };
}
