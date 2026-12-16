// Long-form "Voyager: How Much Longer Can Humanity's Farthest Machine Survive?" (16:9).
// Blender: voyager_lf.glb, golden_record.glb, dsn70.glb. Real NASA/JPL images where the script shows real things.
import * as E from '../engine16.js';
import * as K from './solstice_kit.js';
import { heliosphere } from './dec9b_kit.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, smooth, label, bigText, project } = E;
const { W, H, GOLD, V, tag, pop, fadeIn, win, cam, note, credit, big, card, memo, cover } = K;
export const ENGINE = './engine16.js';
export const CAPS = 'voyager';
const ILL = 'Illustration';
const CYAN = '#7fd8ff';

function finder(caps) {
  const norm = (s) => s.toLowerCase().replace(/[’]/g, "'").replace(/[.,?!"]/g, '');
  const ws = []; for (const c of caps) for (const w of c.words) ws.push({ w: norm(w.w), t: w.t });
  return (phrase, after = -1) => { const q = phrase.split(/\s+/).map(norm);
    for (let i = 0; i < ws.length; i++) { if (ws[i].t < after) continue; let ok = true; for (let j = 0; j < q.length; j++) if (!ws[i + j] || ws[i + j].w !== q[j]) { ok = false; break; } if (ok) return ws[i].t; }
    throw new Error('phrase not found: ' + phrase); };
}
async function signalBg(far = 'Voyager 1') { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(await E.starfield(4000, 0.5));
  const sunDir = V(-0.3, 0.4, 1).normalize(); const e = new THREE.Mesh(new THREE.SphereGeometry(2.6, 96, 64), new THREE.MeshStandardMaterial({ map: await E.tex('tex/earth_day8k.jpg'), roughness: 0.75 })); e.add(E.atmosphere(2.6 * 1.03, 0x6fb0ff, 3.5, 0.6)); e.position.set(-19.4, 1.46, 0); e.rotation.y = 2.2; scene.add(e);
  const g = await E.gltf('assets/voyager_lf.glb'); g.scale.setScalar(0.5); g.rotation.set(-Math.PI / 2, 0, 0.6); g.position.set(19.4, 1.46, 0); scene.add(g);
  scene.environment = spaceEnv(sunDir, { fill: 0.4, renderer: E.renderer }); scene.environmentIntensity = 0.9; const L = new THREE.DirectionalLight(0xfff3e4, 2.6); L.position.copy(sunDir).multiplyScalar(60); scene.add(L); scene.add(new THREE.AmbientLight(0x202838, 0.4));
  const c = new THREE.PerspectiveCamera(40, W / H, 0.1, 10000); c.position.set(0, 0, 40); c.lookAt(0, 0, 0);
  return { scene, camera: c, update(lt) { e.rotation.y = 2.2 + lt * 0.05; g.rotation.z = 0.6 + lt * 0.03; } }; }
async function stars() { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(await E.starfield(4000, 0.55)); return scene; }

// Voyager in deep space (a far, small Sun behind)
async function deepSpace({ sunDir = V(-0.6, 0.15, -0.78).normalize(), dimSun = 1.0 } = {}) {
  const scene = await stars();
  const g = await E.gltf('assets/voyager_lf.glb'); const vg = new THREE.Group(); vg.add(g); g.rotation.x = -Math.PI / 2; scene.add(vg);   // dish (+Z Blender = +Y gl) -> point toward -Z (Earth)
  g.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const n = o.material.name || ''; if (/gold|alu/.test(n)) o.material.envMapIntensity = 1.5; if (/mli/.test(n)) { o.material.envMapIntensity = 0.8; } });
  scene.environment = spaceEnv(sunDir, { fill: 0.25, renderer: E.renderer }); scene.environmentIntensity = 0.7;
  const L = new THREE.DirectionalLight(0xfff3e4, 2.6 * dimSun); L.position.copy(sunDir).multiplyScalar(60); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); Object.assign(L.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 200 }); scene.add(L);
  scene.add(new THREE.AmbientLight(0x1a2030, 0.35));
  const sun = glowSprite(30, 'rgba(255,252,240,1)', 'rgba(255,220,160,0.35)'); sun.position.copy(sunDir).multiplyScalar(2500); scene.add(sun);
  // radio waves (rings) heading home
  const waves = []; for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.02, 8, 96), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(r); waves.push(r); }
  return { scene, vg, g, L, sun, waves,
    signal(t, k = 1) { waves.forEach((w, i) => { const ph = ((t * 0.5 + i / waves.length) % 1); w.position.set(0, 0, -2 - ph * 30); w.scale.setScalar(1 + ph * 6); w.material.opacity = k * 0.6 * (1 - ph); }); } };
}
function signalLine(ctx, t, x0, x1, y, prog, { label: lb = null, col = CYAN } = {}) {
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 3; ctx.setLineDash([10, 12]); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
  const x = lerp(x0, x1, clamp(prog)); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 22; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); ctx.restore();
}

export async function config(caps) {
  const A = finder(caps); const shots = [];
  const add = (t0, build, cut = false) => shots.push({ t0, t1: 0, build, cut });
  const IM = {}; for (const [k, f] of [['pbd', 'pale_blue_dot_2020'], ['l1', 'voyager1_launch'], ['l2', 'voyager2_launch'], ['jup', 'jupiter_grs_voyager'], ['helio', 'voyager2_heliosphere'], ['dsn', 'dsn_dish_inside']]) IM[k] = await E.img(`tex/real/${f}.jpg`);
  const DS = memo(() => deepSpace());
  const DSdim = memo(() => deepSpace({ dimSun: 0.6 }));
  const photo = (t0, im, { cr, lab = null, lt = null, z = {} } = {}) => add(t0, async () => ({ scene: new THREE.Scene(), camera: cam(), bloom: [0, 0.1, 1], exposure: 1,
    overlay(ctx, lt2, dur, t) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); cover(ctx, im, ease(lt2 / dur), { z0: 1.0, z1: 1.12, ...z }); if (lab) tag(ctx, lab, W / 2, 110, fadeIn(t, (lt ?? t0) + 0.3), { size: 38 }); credit(ctx, cr); } }), true);
  const vgShot = (t0, { setFn = DS, path, overlay, sig = 0 }) => add(t0, async () => { const S = await setFn(); const c = cam(36, 0.05, 20000);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.5, 0.8], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); path(c, k, lt, t); S.signal(t, typeof sig === 'function' ? sig(t) : sig); },
      overlay(ctx, lt, dur, t) { overlay?.(ctx, lt, dur, t, c, S); note(ctx, ILL); } }; }, true);
  const orbitCam = (r0, r1, a0, a1, y0 = 1, y1 = 1, look = V(0, 0, 0)) => (c, k) => { const a = lerp(a0, a1, k), r = lerp(r0, r1, k); c.position.set(Math.sin(a) * r, lerp(y0, y1, k), Math.cos(a) * r); c.lookAt(look); };

  const a = { now: A('right now'), last: A('and last month'), talk: A("today we're talking"), comp: A('its computer'), runs: A('it runs on'), every: A('and every time'), three: A("so today i've"),
    diving: A("so today we're diving"), aud: A('real quick'), back: A('okay back'), nov14: A('on november 14th'), notDead: A("it wasn't dead"), fds: A('and the problem'), think: A('now think about'), did: A('but they did'),
    crazier: A('and it gets even'), means: A('that means light'), want: A('i want you'), ifIt: A('and if it'), tells: A('which tells you'), how: A('so how in'), started: A('well it started'), meant: A('that meant'),
    v2l: A('voyager 2 launched'), v1f: A('voyager 1 flew'), wild: A('but you want'), famous: A('but the most famous'), sagan: A('it was carl'), everyone: A("everyone you've"), blows: A('the sun blows'),
    aug: A('and then in august'), first: A('became the first'), v2f: A('voyager 2 followed'), these: A("so these aren't"), speed: A('and voyager 1 is'), power: A('but there is kind'), instead: A('instead each'),
    watts: A('at launch'), fades: A('but unfortunately'), four: A('so each voyager'), choices: A('so nasa has'), march: A('in march'), v1now: A('voyager 1 now'), clever: A('and this is where'),
    compAgain: A("now let's talk"), late: A('in late'), sol: A('and their solution'), crazy: A("and what's crazy"), radio: A("here's something"), dsn: A("and that's all"), howLong: A('how long do we have'),
    v2by: A('and voyager 2 by'), point: A('at some point'), lose: A('when we lose'), drift: A('voyager 1 is drifting'), rec: A('and in case'), saganR: A('carl sagan actually'), whale: A("there's whale"), coverA: A('and on the cover'),
    long: A('so long after'), q: A('let me know'), dont: A("and don't forget"), thanks: A('thanks for hanging') };

  // ===== HOOK =====
  vgShot(0, { path: orbitCam(14, 9, 0.6, 1.3, 2, 1), overlay: (ctx, lt, dur, t) => { big(ctx, '16 BILLION MILES', t, A('sixteen billion') - 0.1, { y: 640, size: 100, until: a.last }); tag(ctx, 'Voyager 1 · built in the 1970s', W / 2, 330, fadeIn(t, 1.0) * (1 - ramp(t, a.last - 0.3, a.last)), { size: 36 }); } });
  vgShot(a.last - 0.1, { path: orbitCam(7, 8, 2.4, 2.0, 0.5, 1.5), sig: (t) => (t < A('then last week') ? 0 : 1), overlay: (ctx, lt, dur, t) => {
    big(ctx, '24 DAYS OF SILENCE', t, A('twenty-four days') - 0.1, { y: 200, size: 96, color: '#ff9a8a', until: A('then last week') }); big(ctx, 'TALKING AGAIN', t, A('then last week'), { y: 200, size: 100 }); } });
  vgShot(a.talk - 0.1, { path: orbitCam(18, 11, -0.4, 0.4, 3, 1), overlay: (ctx, lt, dur, t) => { big(ctx, 'VOYAGER 1', t, a.talk + 0.6, { y: 190, size: 120 }); tag(ctx, 'still alive: kind of a miracle', W / 2, 320, fadeIn(t, A('kind of a miracle') - 0.2), { size: 38 }); } });
  vgShot(a.comp - 0.1, { path: orbitCam(4, 3.2, 0.3, 0.6, 0.8, 0.6, V(0, 0, 0)), overlay: (ctx, lt, dur, t) => { tag(ctx, 'computer memory: less than one phone photo', W / 2, 140, fadeIn(t, a.comp + 0.3), { size: 40 }); } });
  vgShot(a.runs - 0.1, { path: orbitCam(4.5, 3.6, -1.9, -1.5, 0.6, 0.4, V(-2.7, 0, 0.3)), overlay: (ctx, lt, dur, t) => { tag(ctx, 'power that fades every single year', W / 2, 140, fadeIn(t, a.runs + 0.3), { size: 40 }); } });
  add(a.every - 0.1, async () => ({ ...(await signalBg()), bloom: [0.4, 0.5, 0.85], exposure: 1,
    overlay(ctx, lt, dur, t) { const y = H * 0.45; signalLine(ctx, t, 330, W - 330, y, (t - a.every - 0.5) / 4.5); 
      tag(ctx, 'Earth', 240, y + 110, 1, { size: 32 }); tag(ctx, 'Voyager 1', W - 240, y + 110, 1, { size: 32 }); big(ctx, 'A FULL DAY', t, A('a full day') - 0.1, { y: 260, size: 100 }); tag(ctx, 'for every command to arrive', W / 2, 380, fadeIn(t, A('a full day')), { size: 36 }); } }), true);
  add(a.three - 0.1, async () => { const S = await DS(); const c = cam(36, 0.05, 20000);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.5, 0.8], exposure: 1, update(lt, dur, t) { orbitCam(16, 12, 1.0, 1.6, 2, 3)(c, ease(lt / dur)); S.signal(t, 0.5); },
      overlay(ctx, lt, dur, t) { [[A('how engineers'), '1 · fixing a computer a light-day away'], [A('why a voyager'), '2 · why it\'s switching itself off'], [A('and what happens'), '3 · what happens after we lose contact']].forEach(([tt, s], i) => tag(ctx, s, W / 2, 140 + i * 110, fadeIn(t, tt - 0.2), { size: 40, pop: pop(t, tt - 0.2), color: i === 2 ? GOLD : '#fff' })); note(ctx, ILL); } }; }, true);
  // ===== INTRO: launch photo =====
  photo(a.diving - 0.1, IM.l1, { cr: 'Image: NASA/JPL (PIA17464)', lab: 'Voyager 1 launch · Sept 5, 1977', lt: a.diving });
  vgShot(A('crossed into') - 0.3, { path: orbitCam(30, 18, 2.6, 3.4, 6, 2), overlay: (ctx, lt, dur, t) => { tag(ctx, 'two spacecraft · launched 1977', W / 2, 140, fadeIn(t, A('crossed into')), { size: 38 }); tag(ctx, 'still talking ~50 years later', W / 2, 250, fadeIn(t, A('still sending')), { size: 38, color: GOLD }); } });
  // ===== AUDIBLE =====
  vgShot(a.aud - 0.1, { setFn: DSdim, path: orbitCam(26, 20, -2.2, -1.6, -3, 2), overlay: (ctx, lt, dur, t) => { const aa = fadeIn(t, a.aud + 0.4) * (1 - ramp(t, a.back - 0.4, a.back)); const bw = 1160, bh = 200, by = 92; card(ctx, W / 2 - bw / 2, by, bw, bh, aa);
    if (aa > 0.01) { ctx.save(); ctx.globalAlpha = aa; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '56px Anton'; ctx.fillStyle = '#fff'; ctx.fillText('Audible', W / 2, by + 56); ctx.font = '800 34px Inter'; ctx.fillStyle = GOLD; ctx.fillText('3 months for $0.99/mo + $20 bonus credit · ends Dec 28 · link below', W / 2, by + 132); ctx.restore(); }
    tag(ctx, 'affiliate link · not sponsored', W / 2, 360, fadeIn(t, A("i'm not sponsored")) * aa, { size: 30 }); } });
  // ===== THE SILENCE =====
  vgShot(a.back - 0.1, { path: orbitCam(8, 6, 0.9, 0.5, 1, 0.5), sig: (t) => (t < A('it wasn\'t dead') ? 0 : 0.35), overlay: (ctx, lt, dur, t) => {
    tag(ctx, 'Nov 14: data stops', W / 2, 140, fadeIn(t, a.nov14 - 0.1), { size: 42, color: '#ff9a8a', pop: pop(t, a.nov14 - 0.1) });
    tag(ctx, 'no science · no engineering data · nothing', W / 2, 250, fadeIn(t, A('no science') - 0.1) * (1 - ramp(t, a.notDead - 0.3, a.notDead)), { size: 36 });
    tag(ctx, 'but its carrier signal: "I\'m still here"', W / 2, 250, fadeIn(t, A('carrier signal') - 0.3), { size: 36, color: CYAN }); } });
  add(a.fds - 0.1, async () => { const S = await DS(); const c = cam(30, 0.05, 20000);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.5, 0.8], exposure: 1, update(lt, dur, t) { orbitCam(3.0, 2.4, 0.2, 0.5, 0.4, 0.2)(c, ease(lt / dur)); S.signal(t, 0.3); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'flight data subsystem', W / 2, 140, fadeIn(t, A('flight data') - 0.2), { size: 42, sub: 'packages Voyager\'s data before it\'s sent home' });
        const ga = fadeIn(t, A('state vectors') - 0.2); if (ga > 0.01) { const r = E.rng(Math.floor(t * 12)); ctx.save(); ctx.globalAlpha = ga * 0.9; ctx.font = '700 30px monospace'; for (let i = 0; i < 9; i++) { let s = ''; for (let j = 0; j < 26; j++) s += '01#%&?@*<>'[Math.floor(r() * 10)]; ctx.fillStyle = i % 3 ? 'rgba(127,216,255,0.8)' : 'rgba(255,120,120,0.9)'; ctx.fillText(s, 120 + (i % 2) * 40, 330 + i * 40); } ctx.restore(); tag(ctx, '"state vectors" scrambled', W / 2, 250, ga, { size: 38, color: '#ff9a8a' }); }
        note(ctx, ILL); } }; }, true);
  add(a.think - 0.1, async () => ({ ...(await signalBg()), bloom: [0.4, 0.5, 0.85], exposure: 1,
    overlay(ctx, lt, dur, t) { const y = H * 0.45; const t1 = A('then you have to'); const pr = t < t1 ? (t - a.think - 0.6) / 3 : 1 - (t - t1) / 3; signalLine(ctx, t, 240, W - 240, y, pr, { col: t < t1 ? CYAN : GOLD });
       tag(ctx, 'Earth', 240, y + 110, 1, { size: 32 }); tag(ctx, 'Voyager 1', W - 240, y + 110, 1, { size: 32 });
      tag(ctx, 'command: ~1 day there', W / 2, 160, fadeIn(t, a.think + 1), { size: 38 }); tag(ctx, 'reply: ~1 day back', W / 2, 260, fadeIn(t, t1), { size: 38, color: GOLD }); big(ctx, '2 DAYS PER QUESTION', t, A('one question') - 0.1, { y: 760, size: 80, until: a.did }); } }), true);
  vgShot(a.did - 0.1, { path: orbitCam(10, 7, 2.0, 2.6, 2, 1), sig: (t) => (t > A('on december 8th') ? 1 : 0.3), overlay: (ctx, lt, dur, t) => { tag(ctx, 'computer reset · state vectors restored', W / 2, 140, fadeIn(t, A('the team reset') - 0.2), { size: 38 }); big(ctx, 'DEC 8: DATA IS BACK', t, A('on december 8th') - 0.1, { y: 270, size: 90 }); } });
  // ===== ONE LIGHT-DAY =====
  add(a.crazier - 0.1, async () => ({ ...(await signalBg()), bloom: [0.4, 0.5, 0.85], exposure: 1,
    overlay(ctx, lt, dur, t) { const y = H * 0.45; signalLine(ctx, t, 330, W - 330, y, (lt % 6) / 6);  tag(ctx, 'Earth', 240, y + 110, 1, { size: 32 }); tag(ctx, 'Voyager 1', W - 240, y + 110, 1, { size: 32 });
      big(ctx, 'ONE LIGHT-DAY AWAY', t, A('one light-day') - 0.2, { y: 220, size: 96 }); tag(ctx, 'Nov 18, while it was silent', W / 2, 340, fadeIn(t, A('on november 18th') - 0.2), { size: 36 }); tag(ctx, 'light takes 24 hours to reach it', W / 2, 340, fadeIn(t, a.means + 1) * 1, { size: 36, color: GOLD }); } }), true);
  add(a.want - 0.1, async () => ({ ...(await signalBg()), bloom: [0.3, 0.4, 0.9], exposure: 1,
    overlay(ctx, lt, dur, t) { const bub = (x, y, s, al, col) => { if (al < 0.01) return; ctx.save(); ctx.globalAlpha = al; E.roundRect(ctx, x, y, 620, 96, 40); ctx.fillStyle = col; ctx.fill(); ctx.font = '700 36px Inter'; ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(s, x + 34, y + 48); ctx.restore(); };
      bub(W / 2 - 40, 200, 'Hey Voyager 👋 (sent today)', fadeIn(t, A('a text message') - 0.2), '#2f7cf6'); tag(ctx, 'delivered tomorrow', W / 2 + 260, 340, fadeIn(t, A('it would get there')), { size: 30, color: GOLD });
      bub(W / 2 - 600, 430, '📡 reply (day after)', fadeIn(t, a.ifIt + 0.5), '#3a3f55'); tag(ctx, 'not the first silence: 1981 · 2023', W / 2, 640, fadeIn(t, A("wasn't even the first") - 0.1), { size: 36 }); } }), true);
  vgShot(a.tells - 0.1, { path: orbitCam(12, 9, -1.0, -0.4, 1, 2), overlay: (ctx, lt, dur, t) => { tag(ctx, '~50 years running: things break', W / 2, 140, fadeIn(t, a.tells + 0.4), { size: 40 }); tag(ctx, 'the real question: can you keep fixing them?', W / 2, 250, fadeIn(t, A('the real question')), { size: 38, color: GOLD }); } });
  // ===== GRAND TOUR =====
  add(a.how - 0.1, async () => { const scene = await stars(); const sun = E.sunSprite(2.2); scene.add(sun); const c = cam(40, 0.1, 5000);
    const P = [[5.2, 0xd8b58c, 2.4, 'Jupiter', 2.2], [9.5, 0xe7d49a, 2.0, 'Saturn', 1.6], [19.2, 0x9fe6ff, 1.5, 'Uranus', 1.1], [30, 0x6f8cff, 1.45, 'Neptune', 0.7]];
    const TX = { Jupiter: await E.tex('tex/jupiter.jpg'), Saturn: await E.tex('tex/saturn.jpg') }; const pl = P.map(([r, col, s, n, ang]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 64, 40), new THREE.MeshStandardMaterial({ color: TX[n] ? 0xffffff : col, map: TX[n] || null, roughness: 0.8 })); scene.add(m); return { m, r, ang, n }; });
    scene.add(new THREE.PointLight(0xfff4e0, 2.2, 0, 0)); scene.add(new THREE.AmbientLight(0x303040, 0.5));
    return { scene, camera: c, bloom: [0.15, 0.3, 0.95], exposure: 1,
      update(lt, dur, t) { const al = ease((t - a.started) / 4); pl.forEach((p, i) => { const ang = lerp(p.ang + i * 1.3, 0.35 + i * 0.08, al); p.m.position.set(Math.cos(ang) * p.r, 0, -Math.sin(ang) * p.r); }); c.position.set(8, 30, 30); c.lookAt(14, 0, -8); },
      overlay(ctx, lt, dur, t) { pl.forEach((p) => { const pp = project(p.m.position, c); tag(ctx, p.n, pp.x, pp.y + 44, 0.9, { size: 26, bg: null, border: null }); });
        tag(ctx, 'a lineup that happens ~once every 175 years', W / 2, 120, fadeIn(t, A('seventy-five years') - 0.6), { size: 38, color: GOLD });
        const sa = fadeIn(t, a.meant); if (sa > 0.01) { ctx.save(); ctx.globalAlpha = sa; ctx.strokeStyle = CYAN; ctx.lineWidth = 5; ctx.shadowColor = CYAN; ctx.shadowBlur = 14; ctx.setLineDash([16, 10]); ctx.beginPath(); const pts = [V(1, 0, 0), ...pl.map((p) => p.m.position)]; const pr = ease((t - a.meant) / 3) * (pts.length - 1);
          for (let i = 0; i <= Math.floor(pr) && i < pts.length; i++) { const pp = project(pts[i], c); i ? ctx.lineTo(pp.x, pp.y) : ctx.moveTo(pp.x, pp.y); } ctx.stroke(); ctx.restore(); tag(ctx, 'gravity assist: swing past one, fling to the next', W / 2, 230, sa, { size: 34 }); }
        note(ctx, 'Illustration · not to scale'); } }; }, true);
  photo(a.v2l - 0.1, IM.l2, { cr: 'Image: NASA (PIA01480)', lab: 'Voyager 2: Aug 20, 1977 · Voyager 1: Sept 5, 1977', lt: a.v2l });
  photo(a.v1f - 0.1, IM.jup, { cr: 'Image: NASA/JPL (PIA00022)', lab: 'Jupiter, by Voyager · 1979', lt: a.v1f, z: { x0: 0.5, fx: 0.45 } });
  vgShot(a.wild - 0.1, { path: orbitCam(9, 6, 3.6, 4.2, 1, 0), overlay: (ctx, lt, dur, t) => { tag(ctx, 'Voyager 2: the only visitor to Uranus and Neptune', W / 2, 140, fadeIn(t, A('the only spacecraft') - 0.3), { size: 40, color: GOLD }); tag(ctx, 'Uranus 1986 · Neptune 1989', W / 2, 250, fadeIn(t, a.wild - 0.1), { size: 36 }); } });
  photo(a.famous - 0.1, IM.pbd, { cr: 'Image: NASA/JPL-Caltech (Pale Blue Dot Revisited, PIA23645)', lab: 'The Pale Blue Dot · Feb 14, 1990 · ~3.7 billion miles', lt: a.famous, z: { z1: 1.35, x0: 0.5, y0: 0.5, fx: 0.6, fy: 0.47 } });
  photo(a.everyone - 0.1, IM.pbd, { cr: 'Image: NASA/JPL-Caltech (PIA23645)', lab: 'everyone you\'ve ever known', lt: a.everyone, z: { z0: 1.4, z1: 2.6, x0: 0.6, y0: 0.47, fx: 0.6, fy: 0.47 } });
  // ===== HELIOSPHERE =====
  add(a.blows - 0.1, async () => { const scene = await stars(); const hs = heliosphere(7); hs.rotation.y = Math.PI; scene.add(hs); const sun = E.sunSprite(1.4); scene.add(sun); const c = cam(40, 0.1, 5000);
    const v1 = glowSprite(0.8, 'rgba(255,255,255,1)', 'rgba(127,216,255,0.6)'); scene.add(v1); const v2 = glowSprite(0.8, 'rgba(255,255,255,1)', 'rgba(255,216,77,0.6)'); scene.add(v2);
    return { scene, camera: c, bloom: [0.6, 0.5, 0.7], exposure: 1,
      update(lt, dur, t) { hs.userData.uni.t.value = t; hs.userData.uni.wavy.value = 0.4; const k = ease(lt / dur); c.position.set(lerp(-6, -2, k), lerp(14, 10, k), lerp(34, 28, k)); c.lookAt(-2, 0, 0);
        const p1 = clamp((t - a.blows) / (a.first - a.blows + 2)); v1.position.set(-lerp(0, 11.5, p1), lerp(0, 3, p1), lerp(0, 2, p1)); const p2 = clamp((t - a.blows) / (a.v2f - a.blows + 2)); v2.position.set(-lerp(0, 11.2, p2), -lerp(0, 3.4, p2), lerp(0, -1, p2)); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'the heliosphere: the Sun\'s bubble', W / 2, 120, fadeIn(t, A('astronomers call it') - 0.2), { size: 40 }); tag(ctx, 'Voyager 1 · Aug 2012', W / 2 - 380, 240, fadeIn(t, a.aug), { size: 34, color: CYAN });
        tag(ctx, 'first in interstellar space', W / 2 - 380, 330, fadeIn(t, a.first), { size: 32, color: GOLD }); tag(ctx, 'Voyager 2 · Nov 2018', W / 2 + 380, 240, fadeIn(t, a.v2f), { size: 34, color: GOLD }); note(ctx, 'Illustration'); } }; }, true);
  photo(a.these - 0.1, IM.helio, { cr: 'Image: NASA/JPL-Caltech (PIA22924)', lab: 'our only instruments touching the space between stars', lt: a.these });
  vgShot(a.speed - 0.1, { path: orbitCam(16, 10, 4.5, 5.2, 0, 2), overlay: (ctx, lt, dur, t) => { const n = Math.round(38000 * ease((t - a.speed - 0.4) / 1.4)); big(ctx, `${n.toLocaleString('en-US')} MPH`, t, a.speed + 0.3, { y: 200, size: 100, until: a.power }); tag(ctx, 'but… running out of power', W / 2, 200, fadeIn(t, a.power + 0.3), { size: 44, color: '#ff9a8a' }); } });
  // ===== POWER =====
  vgShot(A("voyager doesn't use") - 0.1, { setFn: DSdim, path: orbitCam(5, 3.8, -2.0, -1.5, 0.4, 0.2, V(-2.6, 0, 0.4)), overlay: (ctx, lt, dur, t) => {
    tag(ctx, 'no solar panels: out there the Sun is just a bright star', W / 2, 140, fadeIn(t, A("voyager doesn't use")), { size: 36 }); tag(ctx, 'plutonium heat → electricity (RTGs)', W / 2, 250, fadeIn(t, a.instead), { size: 38, color: GOLD });
    big(ctx, '470 W AT LAUNCH', t, A('four hundred and seventy') - 0.3, { y: 400, size: 84, until: a.fades }); } });
  add(a.fades - 0.1, async () => ({ ...(await signalBg()), bloom: [0.3, 0.4, 0.9], exposure: 1,
    overlay(ctx, lt, dur, t) { const x0 = 360, x1 = W - 360, yb = 700, yt = 220; card(ctx, x0 - 80, yt - 110, x1 - x0 + 160, yb - yt + 200, 1); const pr = ease((t - a.four) / 4);
      ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 7; ctx.beginPath(); for (let y = 1977; y <= 1977 + 49 * pr; y += 0.5) { const w = 470 - 4.1 * (y - 1977); const x = lerp(x0, x1, (y - 1977) / 50), yy = lerp(yb, yt, w / 480); y === 1977 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); ctx.restore();
      tag(ctx, '1977', x0, yb + 50, 1, { size: 26, bg: null, border: null }); tag(ctx, '2026', x1, yb + 50, 1, { size: 26, bg: null, border: null }); tag(ctx, '~4 watts lost every year (both probes)', W / 2, 140, fadeIn(t, a.four), { size: 36, color: GOLD });
      tag(ctx, 'Mar 2025: an instrument off on Voyager 2', W / 2, 140, fadeIn(t, a.march) * (1 - ramp(t, A('an experiment') - 0.3, A('an experiment'))), { size: 34 }); tag(ctx, 'Apr 2026: one off on Voyager 1 (charged particles)', W / 2, 140, fadeIn(t, A('an experiment')) * (1 - ramp(t, a.v1now - 0.3, a.v1now)), { size: 34 });
      tag(ctx, 'Voyager 1: 2 instruments left · Voyager 2: 3', W / 2, 140, fadeIn(t, a.v1now), { size: 36, color: CYAN }); note(ctx, 'Approximate trend · illustration'); } }), true);
  vgShot(a.clever - 0.1, { path: orbitCam(7, 5, 1.6, 2.4, 1, 0.5), overlay: (ctx, lt, dur, t) => { big(ctx, '"THE BIG BANG"', t, A('the big bang') - 0.2, { y: 200, size: 100, until: A('it actually worked') + 3 }); tag(ctx, 'power-hungry parts off, lower-power ones on, all at once', W / 2, 320, fadeIn(t, A('they switched off') - 0.2), { size: 34 });
    tag(ctx, '+1 year for Voyager 2\'s instruments · next: Voyager 1', W / 2, 320, fadeIn(t, A('nasa says it gave') - 0.2), { size: 34, color: GOLD }); } });
  // ===== THE COMPUTER =====
  add(a.compAgain - 0.1, async () => ({ ...(await signalBg()), bloom: [0.3, 0.4, 0.9], exposure: 1,
    overlay(ctx, lt, dur, t) { big(ctx, '~69 KB', t, A('sixty-nine kilobytes') - 0.3, { y: 300, size: 150 }); tag(ctx, 'total memory', W / 2, 420, fadeIn(t, A('sixty-nine kilobytes')), { size: 40 }); tag(ctx, 'one phone photo: way bigger', W / 2, 520, fadeIn(t, A('a single photo')), { size: 38, color: GOLD });
      const ga = fadeIn(t, a.late); if (ga > 0.01) { const r = E.rng(Math.floor(t * 10)); ctx.save(); ctx.globalAlpha = ga; ctx.fillStyle = 'rgba(0,0,0,0.0)'; ctx.font = '700 34px monospace'; for (let i = 0; i < 6; i++) { let s = ''; for (let j = 0; j < 40; j++) s += '01#%&?@*<>'[Math.floor(r() * 10)]; ctx.fillStyle = 'rgba(255,120,120,0.85)'; ctx.fillText(s, 180, 640 + i * 46); } ctx.restore(); tag(ctx, 'late 2023: gibberish', W / 2, 140, ga, { size: 40, color: '#ff9a8a' }); } } }), true);
  add(a.sol - 0.1, async () => ({ ...(await signalBg()), bloom: [0.3, 0.4, 0.9], exposure: 1,
    overlay(ctx, lt, dur, t) { const cols = 16, rows = 6, s = 70, x0 = W / 2 - cols * s / 2, y0 = 260; const bad = new Set([37, 38, 39, 53, 54, 55]); const free = [5, 22, 71, 86, 90, 12]; const mv = ease((t - a.sol - 1.5) / 3);
      for (let i = 0; i < cols * rows; i++) { const x = x0 + (i % cols) * s, y = y0 + Math.floor(i / cols) * s; ctx.save(); ctx.fillStyle = bad.has(i) ? 'rgba(255,90,90,0.75)' : 'rgba(120,150,220,0.35)'; ctx.fillRect(x + 4, y + 4, s - 8, s - 8); ctx.restore(); }
      [...bad].forEach((b, k) => { const fx = x0 + (b % cols) * s, fy = y0 + Math.floor(b / cols) * s, tx = x0 + (free[k] % cols) * s, ty = y0 + Math.floor(free[k] / cols) * s; ctx.save(); ctx.fillStyle = GOLD; ctx.fillRect(lerp(fx, tx, mv) + 10, lerp(fy, ty, mv) + 10, s - 20, s - 20); ctx.restore(); });
      tag(ctx, 'code from the broken chip, split and tucked into other spots', W / 2, 140, fadeIn(t, a.sol), { size: 36 }); tag(ctx, '2024: real science data again', W / 2, 760, fadeIn(t, A('was sending real science') - 0.4), { size: 40, color: GOLD }); } }), true);
  vgShot(a.crazy - 0.1, { path: orbitCam(11, 8, 5.4, 6.0, 2, 1), overlay: (ctx, lt, dur, t) => { tag(ctx, 'clogged thrusters · glitches · decades-old backups', W / 2, 140, fadeIn(t, a.crazy + 2), { size: 36 }); tag(ctx, 'one of the great engineering stories', W / 2, 250, fadeIn(t, A('one of the most impressive') - 0.2), { size: 38, color: GOLD }); } });
  vgShot(a.radio - 0.1, { path: orbitCam(4, 3.2, 0.0, 0.4, 1.6, 1.2, V(0, 0.5, 0)), sig: 1, overlay: (ctx, lt, dur, t) => { big(ctx, '~22 WATTS', t, A('twenty-two watts') - 0.2, { y: 200, size: 110, until: a.dsn }); tag(ctx, 'about a refrigerator light bulb', W / 2, 330, fadeIn(t, A('a refrigerator') - 0.2), { size: 38 }); } });
  // DSN dish at night (Blender) + real photo
  add(a.dsn - 0.1, async () => { const L = await K.land({ elev: -8, az: 120, frost: 0.0, night: 0.92, stars: 1.0, hor: [0.6, 0.45, 0.4] }); const g = await E.gltf('assets/dsn70.glb'); g.position.set(0, L.hy(0, 0) - 0.5, 0); g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); L.scene.add(g);
    const fl = new THREE.SpotLight(0xdfe8ff, 260, 400, 0.6, 0.7, 1.2); fl.position.set(60, 40, 80); fl.target.position.set(0, 30, 0); L.scene.add(fl, fl.target); const c = cam(36, 0.5, 9000);
    return { scene: L.scene, camera: c, bloom: [0.3, 0.45, 0.9], exposure: 1.0, update(lt, dur) { const k = ease(lt / dur); const az = lerp(3.6, 3.0, k); c.position.set(Math.sin(az) * 190, 10, Math.cos(az) * 190); c.lookAt(0, 30, 0); L.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'NASA Deep Space Network', W / 2, 120, fadeIn(t, a.dsn + 0.6), { size: 44, sub: 'California · Spain · Australia' }); tag(ctx, '~70 m (230 ft) dishes', W / 2, 250, fadeIn(t, A('seventy meters') - 0.3), { size: 38, color: GOLD }); note(ctx, 'Illustration'); } }; }, true);
  photo(A("they're listening") - 0.1, IM.dsn, { cr: 'Image: NASA/JPL-Caltech (PIA23795)', lab: 'a real 70 m DSN dish, from the inside', lt: A("they're listening") });
  // ===== HOW LONG =====
  vgShot(A("so here's the big") - 0.1, { setFn: DSdim, path: orbitCam(14, 10, 2.8, 3.3, 1, 2), overlay: (ctx, lt, dur, t) => { big(ctx, 'HOW LONG DO WE HAVE?', t, A('how long do') - 0.1, { y: 200, size: 96, until: A('until roughly') }); big(ctx, '~2036', t, A('until roughly') + 0.3, { y: 200, size: 130, until: a.v2by });
    tag(ctx, 'within reach of the Deep Space Network', W / 2, 320, fadeIn(t, A('until roughly')) * (1 - ramp(t, A('but the science') - 0.2, A('but the science'))), { size: 36 }); tag(ctx, 'the science winds down first, one instrument at a time', W / 2, 320, fadeIn(t, A('but the science')), { size: 34, color: GOLD }); } });
  add(a.v2by - 0.1, async () => ({ ...(await signalBg()), bloom: [0.4, 0.5, 0.85], exposure: 1,
    overlay(ctx, lt, dur, t) { const y = H * 0.45; signalLine(ctx, t, 330, W - 330, y, (lt % 6) / 6, { col: GOLD });  tag(ctx, 'Earth', 240, y + 110, 1, { size: 32 }); tag(ctx, 'Voyager 2', W - 240, y + 110, 1, { size: 32 });
      tag(ctx, 'Voyager 2 reaches one light-day: Nov 2035', W / 2, 200, fadeIn(t, a.v2by + 0.4), { size: 40, color: GOLD }); tag(ctx, 'someday, the last signal comes home', W / 2, 310, fadeIn(t, a.point), { size: 38 }); } }), true);
  // ===== AFTER WE LOSE CONTACT =====
  add(a.lose - 0.1, async () => { const S = await DSdim(); const c = cam(34, 0.05, 20000);
    return { scene: S.scene, camera: c, bloom: [0.5, 0.5, 0.8], exposure: 1, update(lt, dur, t) { const k = lt / dur; c.position.set(2 + k * 4, 1 + k, 8 + k * 30); c.lookAt(0, 0, 0); S.vg.position.set(0, 0, -k * 6); S.signal(t, 0); },
      overlay(ctx, lt, dur, t) { big(ctx, 'IT JUST KEEPS GOING', t, A('it just keeps') - 0.1, { y: 200, size: 96, until: a.drift - 0.5 }); tag(ctx, '"Even when we can no longer talk to Voyager, they\'re both going to keep going"', W / 2, 330, fadeIn(t, A('one of the voyager') + 1.5) * (1 - ramp(t, a.drift - 0.4, a.drift)), { size: 30 });
        tag(ctx, 'toward Gliese 445 (Camelopardalis)', W / 2, 140, fadeIn(t, A('gliese') - 0.2), { size: 40 }); tag(ctx, 'in ~40,000 years: within ~1.7 light-years', W / 2, 250, fadeIn(t, A('in about forty thousand') - 0.2), { size: 38, color: GOLD }); tag(ctx, 'a stranger passing in the dark', W / 2, 360, fadeIn(t, A('a stranger') - 0.2), { size: 34 }); note(ctx, ILL); } }; }, true);
  // ===== THE GOLDEN RECORD =====
  const REC = memo(async () => { const scene = await stars(); const g = await E.gltf('assets/golden_record.glb'); scene.add(g); g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (/gold/.test(o.material.name)) { o.material.envMapIntensity = 1.8; o.material.roughness = 0.18; } } });
    // cover etchings (drawn)
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'); x.fillStyle = '#b8bbc0'; x.fillRect(0, 0, 1024, 1024); { const r = E.rng(3); for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${150 + r() * 60},${150 + r() * 60},${155 + r() * 60},0.25)`; x.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 1 + r() * 3); } } x.strokeStyle = 'rgba(25,25,30,0.95)'; x.lineWidth = 7;
    x.beginPath(); x.arc(300, 300, 150, 0, 7); x.stroke(); x.beginPath(); x.arc(300, 300, 40, 0, 7); x.stroke(); x.beginPath(); x.moveTo(300, 120); x.lineTo(470, 300); x.stroke();
    for (let i = 0; i < 14; i++) { const an = i / 14 * 6.283; x.beginPath(); x.moveTo(300 + 760 * 0 + 512 - 300 + Math.cos(an) * 30, 700 + Math.sin(an) * 30); x.lineTo(512 + Math.cos(an) * (120 + (i % 3) * 60), 700 + Math.sin(an) * (120 + (i % 3) * 60)); x.stroke(); }
    x.beginPath(); x.arc(760, 300, 60, 0, 7); x.stroke(); x.beginPath(); x.arc(870, 300, 60, 0, 7); x.stroke(); x.beginPath(); x.arc(780, 860, 70, 0, 7); x.stroke(); x.beginPath(); x.arc(780, 860, 18, 0, 7); x.stroke();
    for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(40,40,45,0.8)'; x.fillRect(650 + i * 40, 520 + (i % 2) * 20, 28, 6); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const cn = g.getObjectByName('cover'); cn.traverse((o) => { if (o.isMesh) { const gp = o.geometry.attributes.position; const uv = new Float32Array(gp.count * 2); for (let i = 0; i < gp.count; i++) { uv[i * 2] = gp.getX(i) / 0.33 + 0.5; uv[i * 2 + 1] = gp.getZ(i) / 0.33 + 0.5; } o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.material = new THREE.MeshStandardMaterial({ map: tx, metalness: 0.6, roughness: 0.45, bumpMap: tx, bumpScale: 1.5 }); } });
    const sunDir = V(0.6, 0.6, 0.5).normalize(); scene.environment = spaceEnv(sunDir, { fill: 0.5, renderer: E.renderer }); scene.environmentIntensity = 1.2; const L = new THREE.DirectionalLight(0xfff1de, 3.2); L.position.copy(sunDir).multiplyScalar(10); scene.add(L); scene.add(new THREE.AmbientLight(0x303040, 0.4));
    return { scene, g }; });
  const recShot = (t0, path, ov) => add(t0, async () => { const S = await REC(); const c = cam(32, 0.01, 1000); return { scene: S.scene, camera: c, bloom: [0.5, 0.5, 0.8], exposure: 1.05, update(lt, dur, t) { path(c, ease(lt / dur), t, S); }, overlay(ctx, lt, dur, t) { ov(ctx, t); note(ctx, 'Illustration · the Golden Record'); } }; }, true);
  recShot(a.rec - 0.1, (c, k, t, S) => { S.g.rotation.set(Math.PI / 2 - 0.5, 0, 0.2); c.position.set(lerp(0.9, 0.5, k), lerp(0.3, 0.6, k), lerp(0.9, 0.7, k)); c.lookAt(0.18, 0, 0); },
    (ctx, t) => { tag(ctx, 'the Golden Record', W / 2, 120, fadeIn(t, A('the golden record') - 0.2), { size: 46, pop: pop(t, A('the golden record') - 0.2) }); tag(ctx, 'sounds of Earth · music · greetings in 55 languages', W / 2, 240, fadeIn(t, A('sounds of earth') - 0.2), { size: 36, color: GOLD }); });
  recShot(a.saganR - 0.1, (c, k, t, S) => { S.g.rotation.set(Math.PI / 2 - 0.3, t * 0.05, 0.1); c.position.set(0.36 + lerp(-0.2, 0.2, k), 0.45, 0.5); c.lookAt(0.36, 0, 0); },
    (ctx, t) => { tag(ctx, 'team led by Carl Sagan', W / 2, 120, fadeIn(t, a.saganR + 0.2), { size: 40 }); [['whale songs', A('whale')], ['thunder', A('thunder')], ['footsteps', A('footsteps')], ['a kiss', A('a kiss')], ['Bach → Chuck Berry', A('music from bach') ]].forEach(([s, tt], i) => tag(ctx, s, 300 + i * 330, 240, fadeIn(t, tt - 0.2), { size: 32, color: GOLD })); });
  recShot(a.coverA - 0.1, (c, k, t, S) => { S.g.rotation.set(Math.PI / 2 - 0.15, 0, 0); c.position.set(lerp(0.15, 0, k), 0.42, lerp(0.25, 0.12, k)); c.lookAt(0, 0, 0); },
    (ctx, t) => { tag(ctx, 'how-to-play instructions, in a "science picture language"', W / 2, 120, fadeIn(t, a.coverA + 0.3), { size: 36 }); tag(ctx, 'no air, no water, no weather to wear it down', W / 2, 240, fadeIn(t, A("there's no air") - 0.2), { size: 36, color: GOLD }); });
  vgShot(a.long - 0.1, { setFn: DSdim, path: (c, k) => { c.position.set(4 + k * 10, 2, 12 + k * 40); c.lookAt(0, 0, 0); }, overlay: (ctx, lt, dur, t) => { tag(ctx, 'a mixtape from Earth, into the stars', W / 2, 140, fadeIn(t, A('carrying a mixtape') - 0.3), { size: 40, color: GOLD }); } });
  // ===== OUTRO =====
  recShot(A("so here's my question") - 0.1, (c, k, t, S) => { S.g.rotation.set(Math.PI / 2 - 0.4, t * 0.08, 0.1); c.position.set(0.7, 0.5, 0.7); c.lookAt(0.18, 0, 0); },
    (ctx, t) => { tag(ctx, 'one song or sound for a new Golden Record?', W / 2, 120, fadeIn(t, A("so here's my question") + 0.5) * (1 - ramp(t, a.dont - 0.3, a.dont)), { size: 40 }); tag(ctx, 'tell me in the comments', W / 2, 240, fadeIn(t, a.q) * (1 - ramp(t, a.dont - 0.3, a.dont)), { size: 36, color: GOLD });
      const aa = ramp(t, a.dont - 0.2, a.dont + 0.2) * (1 - ramp(t, a.thanks - 0.4, a.thanks)); if (aa > 0.01) { const bw = 1160, bh = 200, by = 92; card(ctx, W / 2 - bw / 2, by, bw, bh, aa); ctx.save(); ctx.globalAlpha = aa; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '56px Anton'; ctx.fillStyle = '#fff'; ctx.fillText('Audible', W / 2, by + 56); ctx.font = '800 34px Inter'; ctx.fillStyle = GOLD; ctx.fillText('3 months for $0.99/mo + $20 bonus credit · ends Dec 28 · link below', W / 2, by + 132); ctx.restore(); } });

  shots.sort((p, q) => p.t0 - q.t0);
  for (let i = 0; i < shots.length; i++) shots[i].t1 = i + 1 < shots.length ? shots[i + 1].t0 : 0;
  const duration = Math.round((caps[caps.length - 1].t1 + 0.8) * 100) / 100; shots[shots.length - 1].t1 = duration;
  return { duration, shots, captions: caps, hook: 'How much longer can\n*Voyager* survive?', xfade: 0.4 };
}
