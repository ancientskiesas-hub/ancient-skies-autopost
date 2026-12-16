// Long-form "The Longest Night: Why Ancient People Feared the Winter Solstice" (16:9). Blender props (blender_solstice.py),
// three.js lighting/skies, real NASA solstice imagery where it exists; illustrations clearly labelled. No dark strips behind big text.
import * as E from '../engine16.js';
import * as K from './solstice_kit.js';
import { lensSky } from './space_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, smooth, label, bigText, project } = E;
const { W, H, GOLD, V, tag, pop, fadeIn, win, cam, note, credit, big, card, memo, deg } = K;
export const ENGINE = './engine16.js';
export const CAPS = 'longest_night';
const ILL = 'Illustration';

function finder(caps) {
  const norm = (s) => s.toLowerCase().replace(/[’]/g, "'").replace(/[.,?!]/g, '');
  const ws = []; for (const c of caps) for (const w of c.words) ws.push({ w: norm(w.w), t: w.t });
  return (phrase, after = -1) => { const q = phrase.split(/\s+/).map(norm);
    for (let i = 0; i < ws.length; i++) { if (ws[i].t < after) continue; let ok = true; for (let j = 0; j < q.length; j++) if (!ws[i + j] || ws[i + j].w !== q[j]) { ok = false; break; } if (ok) return ws[i].t; }
    throw new Error('phrase not found: ' + phrase); };
}
async function space2() { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.add(await E.starfield(3000, 0.5)); return scene; }
async function space(gain = 0.8) { const scene = new THREE.Scene(); const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = gain; scene.add(L.mesh); return scene; }

export async function config(caps) {
  const A = finder(caps); const shots = [];
  const add = (t0, build, cut = false) => shots.push({ t0, t1: 0, build, cut });
  // ---- reusable sets (built once, shared by several shots) ----
  const NGin = memo(() => K.newgrangeIn());
  const NGdawn = memo(() => K.newgrangeOut({ elev: 1.2 }));
  const SH = memo(() => K.stonehengeSet({ elev: 1.8, az: 233 }));
  const DW = memo(() => K.durrington());
  const MH = memo(() => K.maeshoweSet({ elev: 1.2, az: 222 }));
  const SNOW = memo(async () => { const L = await K.land({ elev: 0.5, az: 200, frost: 0.85, night: 0.55, stars: 0.6, zen: [0.03, 0.05, 0.15], hor: [0.55, 0.3, 0.2] });
    const r = E.rng(3); const m = new THREE.MeshStandardMaterial({ color: 0x3d3a36, roughness: 0.9 });
    for (let i = 0; i < 60; i++) { const g = new THREE.DodecahedronGeometry(0.4 + r() * 1.6, 1); g.scale(1, 0.6, 1); const s = new THREE.Mesh(g, m); const x = (r() - 0.5) * 300, z = -r() * 250; s.position.set(x, L.hy(x, z), z); s.castShadow = true; L.scene.add(s); }
    return L; });

  // ---- timeline anchors ----
  const a = {
    still: A("and here's the thing"), most: A('most archaeologists'), pyr: A('before the pyramids'), soToday: A('so today'), pile: A("there's a pile"), story: A("there's the story"), strange: A("and there's a strange"),
    lets: A("let's get right"), diving: A("today we're diving"), because: A('because the more'), aud: A('real quick'), back: A('okay back to'), place: A('the place is called'), outside: A('from the outside'),
    most2: A('and for most'), roof: A('but right'), part: A("now here's the part"), okelly: A('an archaeologist named'), y2025: A('in 2025'), twist: A("but that's not"), rebuilt: A('newgrange was heavily'),
    push: A('but most researchers'), nature: A('a study in'), outOf: A('and out of'), better: A('and it gets better'), ireland: A('so ireland had'), summer: A('most people think'), twoMiles: A('about two miles'),
    bones: A('archaeologists have dug'), teeth: A('researchers looked'), count: A('count forward'), feast: A('would be a midwinter'), wild: A("but you know what's"), came: A('the pigs came'), picture: A('so picture this'),
    notJust: A("and it's not just"), north: A('way up north'), vik: A('roughly three thousand'), runes: A('maeshowe now has'), three: A("so that's three"), heard: A("you've probably heard"), honest: A("and it's honestly"),
    ngc: A('newgrange catches'), fromWhat: A('from what these'), feel: A('now did they'), notBI: A("and that's not just"), rome: A('the romans had'), scand: A('in scandinavia'), iran: A('in iran'), china: A('in china'),
    inca: A("and here's a fun"), every: A('so everywhere you'), what: A("so what's really"), tilt: A('earth is tilted'), word: A('the word solstice'), forA: A('because for a'), pause: A('that pause'),
    remember: A('now you remember'), forty: A('around forty degrees'), latest: A('and the latest'), eqt: A("that's because of"), eveg: A('so your evenings'), oneMore: A("and then here's"), janClose: A('in early january'),
    rem: A('okay so remember'), tiltShift: A("it's because earth's"), aimed: A('the builders aimed'), another: A('and one astronomer'), thisYear: A('this year the'), morning: A('and on that morning'),
    question: A("so here's my question"), enjoyed: A('if you enjoyed'), dont: A("and don't forget"), thanks: A('thanks for hanging'),
  };
  const sunTag = (ctx, c, L, s, t, t0) => { const p = project(L.sunD.clone().multiplyScalar(3800).add(c.position), c); if (p.vis && p.x > 60 && p.x < W - 60 && p.y > 60 && p.y < H) tag(ctx, s, p.x, p.y - 70, fadeIn(t, t0), { size: 30, color: GOLD }); };

  // ===== 1. HOOK: inside Newgrange, the beam creeps down the passage =====
  add(0, async () => { const S = await NGin(); const c = cam(55, 0.05, 200);
    return { scene: S.scene, camera: c, bloom: [0.9, 0.6, 0.55], exposure: 1.1,
      update(lt, dur, t) { const k = ease(t / 14); S.beam(clamp(t / 2), lerp(0.05, 1, ease(t / 9))); c.position.set(0.15, lerp(2.4, 2.9, k), lerp(23.5, 21.8, k)); c.lookAt(0, lerp(2.6, 2.2, k), 0); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Newgrange, Ireland · winter solstice dawn', W / 2, 120, fadeIn(t, 1.0) * (1 - ramp(t, 13, 13.5)), { size: 34 });
        big(ctx, '~19 m', t, A('nineteen meters') - 0.2, { y: 300, size: 90, until: A('it lit up') });
        big(ctx, '17 minutes', t, A('seventeen minutes') - 0.2, { y: 300, size: 90, until: a.still });
        note(ctx, ILL); } }; });
  // still happens every December -> outside at dawn
  add(a.still - 0.1, async () => { const S = await NGdawn(); const c = cam(36, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-60, -30, k), lerp(10, 6, k), lerp(110, 80, k)); c.lookAt(0, 4, 0); S.follow(c); },
      overlay(ctx, lt, dur, t) { big(ctx, 'EVERY DECEMBER', t, A('every single december') - 0.1, { y: 210, size: 96 }); note(ctx, ILL); } }; }, true);
  // built on purpose: before the pyramids, before Stonehenge, no writing / metal / telescope
  add(a.most - 0.1, async () => { const S = await NGdawn(); const c = cam(30, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(25, 8, k), lerp(4, 3, k), lerp(70, 56, k)); c.lookAt(0, 2.5, 40); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'built that way on purpose', W / 2, 140, fadeIn(t, a.most + 0.4), { size: 40 });
        [[a.pyr, 'before the pyramids'], [A('before stonehenge'), 'before Stonehenge'], [A('without writing'), 'no writing'], [A('without metal tools'), 'no metal tools'], [A('without a single'), 'no telescope']].forEach(([tt, s], i) =>
          tag(ctx, s, 330 + (i % 3) * 630, 300 + Math.floor(i / 3) * 110, fadeIn(t, tt) * (1 - ramp(t, a.soToday - 0.3, a.soToday)), { size: 40, color: i < 2 ? GOLD : '#fff', pop: pop(t, tt) }));
        note(ctx, ILL); } }; }, true);
  // three things: pig bones / the story / the secret
  add(a.soToday - 0.1, async () => { const S = await DW(); const c = cam(38, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.7, 0.5, 0.7], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); const az = lerp(0.4, 1.4, k); c.position.set(Math.sin(az) * 70, 9, Math.cos(az) * 70); c.lookAt(0, 3, 0); S.follow(c); S.flicker(t); },
      overlay(ctx, lt, dur, t) { tag(ctx, '1 · a pile of pig bones', W / 2, 140, fadeIn(t, a.pile), { size: 42, pop: pop(t, a.pile) }); note(ctx, ILL); } }; }, true);
  add(a.story - 0.1, async () => { const S = await SNOW(); const c = cam(40, 0.5, 9000);
    const fire = new THREE.PointLight(0xff8a3a, 60, 40, 2); fire.position.set(0, S.hy(0, -30) + 1.2, -30); S.scene.add(fire);
    return { scene: S.scene, camera: c, bloom: [0.8, 0.5, 0.6], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-8, 4, k), S.hy(0, 0) + 2.5, lerp(10, 2, k)); c.lookAt(0, S.hy(0, -30) + 2, -30); S.follow(c); fire.intensity = 60 * (0.85 + 0.15 * Math.sin(t * 13)); },
      overlay(ctx, lt, dur, t) { tag(ctx, '2 · the story everybody tells', W / 2, 140, fadeIn(t, a.story), { size: 42, pop: pop(t, a.story) }); tag(ctx, 'might be backwards', W / 2, 250, fadeIn(t, A('might be backwards') - 0.2), { size: 40, color: GOLD, pop: pop(t, A('might be backwards') - 0.2) }); note(ctx, ILL); } }; }, true);
  add(a.strange - 0.1, async () => { const L = await K.land({ elev: 1.0, az: 222, frost: 0.2, hor: [1.0, 0.45, 0.18] }); const c = cam(34, 0.5, 9000);
    return { scene: L.scene, camera: c, bloom: [0.7, 0.5, 0.75], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, L.hy(0, 0) + 3, 0); c.lookAt(L.sunD.clone().multiplyScalar(100).add(V(0, lerp(4, 2, k), 0))); L.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, '3 · a secret in your own sunsets', W / 2, 140, fadeIn(t, a.strange), { size: 42, pop: pop(t, a.strange) }); note(ctx, ILL); } }; }, true);
  // into the topic: Stonehenge at the solstice sunset (wide)
  add(a.lets - 0.1, async () => { const S = await SH(); const c = cam(36, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); const az = lerp(0.2, -0.35, k); c.position.set(Math.sin(az) * lerp(80, 50, k), lerp(14, 4, k), Math.cos(az) * lerp(80, 50, k)); c.lookAt(0, 2.5, 0); S.follow(c); },
      overlay(ctx, lt, dur, t) { big(ctx, 'THE WINTER SOLSTICE', t, A('the winter solstice') - 0.1, { y: 170, size: 92, until: A('why ancient people') + 2 }); sunTag(ctx, c, S, 'winter-solstice sunset', t, A('catch the sun') - 0.2); note(ctx, 'Illustration · Stonehenge'); } }; }, true);
  add(a.because - 0.1, async () => { const S = await NGin(); const c = cam(50, 0.05, 200);
    return { scene: S.scene, camera: c, bloom: [0.9, 0.6, 0.55], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); S.beam(1, 1); c.position.set(lerp(0.4, -0.3, k), 2.2, lerp(6, 10, k)); c.lookAt(0, 2.8, 20); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'they were watching the sky', W / 2, 140, fadeIn(t, A('these people weren\'t')), { size: 40 }); note(ctx, ILL); } }; }, true);

  // ===== AUDIBLE: winter night sky over the land =====
  add(a.aud - 0.1, async () => { const L = await K.land({ elev: -6, az: 200, frost: 0.6, night: 0.9, stars: 1.0 }); const c = cam(50, 0.5, 9000);
    return { scene: L.scene, camera: c, bloom: [0.6, 0.5, 0.7], exposure: 1.0,
      update(lt, dur) { const k = lt / dur; c.position.set(0, L.hy(0, 0) + 1.8, 0); c.lookAt(Math.sin(0.4 + k * 0.4) * 100, 30 + k * 10, -Math.cos(0.4 + k * 0.4) * 100); L.follow(c); },
      overlay(ctx, lt, dur, t) { const aa = fadeIn(t, a.aud + 0.4) * (1 - ramp(t, a.back - 0.4, a.back)); const bw = 1160, bh = 200, by = 92; card(ctx, W / 2 - bw / 2, by, bw, bh, aa);
        if (aa > 0.01) { ctx.save(); ctx.globalAlpha = aa; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '56px Anton'; ctx.fillStyle = '#fff'; ctx.fillText('Audible', W / 2, by + 56); ctx.font = '800 34px Inter'; ctx.fillStyle = GOLD; ctx.fillText('3 months for $0.99/mo + $20 bonus credit · ends Dec 28 · link below', W / 2, by + 132); ctx.restore(); }
        tag(ctx, 'affiliate link · not sponsored', W / 2, 360, fadeIn(t, A("i'm not sponsored")) * (1 - ramp(t, a.back - 0.4, a.back)), { size: 30 }); note(ctx, ILL); } }; }, true);

  // ===== NEWGRANGE =====
  add(a.back - 0.1, async () => { const S = await NGdawn(); const c = cam(36, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); const az = lerp(0.9, 0.1, k); c.position.set(Math.sin(az) * 140, lerp(70, 30, k), Math.cos(az) * 140); c.lookAt(0, 4, 0); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Newgrange', W / 2, 130, fadeIn(t, a.place + 0.6), { size: 50, sub: 'Boyne Valley, Ireland', pop: pop(t, a.place + 0.6) });
        const tl = fadeIn(t, A('finished around') - 0.2) * (1 - ramp(t, a.outside - 0.3, a.outside));
        if (tl > 0.01) { const x0 = 360, x1 = W - 360, y = 300, yr = (y0) => lerp(x0, x1, (y0 + 3300) / 1000); ctx.save(); ctx.globalAlpha = tl; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore();
          [[-3200, 'Newgrange ~3200 BC', GOLD, A('finished around')], [-2600, 'Great Pyramid ~2600 BC', '#fff', A('the great pyramid')], [-2500, 'Stonehenge big stones ~2500 BC', '#fff', A('big stones')]].forEach(([yy, s, col, tt], i) => {
            const x = yr(yy); const al = tl * fadeIn(t, tt - 0.2); ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); ctx.restore(); tag(ctx, s, x, y + (i % 2 ? -80 : 80), al, { size: 30, color: col }); }); }
        note(ctx, ILL); } }; }, true);
  add(a.outside - 0.1, async () => { const S = await NGdawn(); const c = cam(34, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-30, -6, k), lerp(5, 2.2, k), lerp(70, 52, k)); c.lookAt(0, lerp(4, 1.6, k), 41); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, '~85 m across', W / 2, 130, fadeIn(t, a.outside + 0.6) * (1 - ramp(t, a.most2 - 0.3, a.most2)), { size: 40 }); tag(ctx, 'stone passage →', W / 2, 130, fadeIn(t, A('a stone passage')), { size: 40, color: GOLD }); note(ctx, ILL); } }; }, true);
  // passage slopes uphill: side section diagram over the passage view
  add(a.most2 - 0.1, async () => { const S = await NGin(); const c = cam(55, 0.05, 200);
    return { scene: S.scene, camera: c, bloom: [0.4, 0.5, 0.9], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); S.beam(0); S.torch.intensity = 5; S.torch.position.set(0, 2.4, lerp(2, 8, k) + 2.5); c.position.set(0.1, 1.7, lerp(1, 7, k)); c.lookAt(0, 2.4, 20); },
      overlay(ctx, lt, dur, t) { const da = fadeIn(t, A('slopes uphill') - 0.3); if (da > 0.01) { const x0 = 520, x1 = 1400, y0 = 360, y1 = 250; card(ctx, x0 - 60, 120, x1 - x0 + 120, 330, da);
          ctx.save(); ctx.globalAlpha = da; ctx.strokeStyle = '#c9b89a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.fillStyle = 'rgba(255,216,77,0.9)'; ctx.beginPath(); ctx.arc(x1 + 20, y1 - 30, 50, 0, 7); ctx.fill(); ctx.restore();
          tag(ctx, 'entrance', x0, y0 + 50, da, { size: 26, bg: null, border: null }); tag(ctx, 'chamber', x1, y1 + 60, da, { size: 26, bg: null, border: null }); tag(ctx, '~2 m higher', x1 - 200, 180, fadeIn(t, A('two meters higher') - 0.2), { size: 32, color: GOLD }); }
        note(ctx, ILL); } }; }, true);
  // the roof box at dawn
  add(a.roof - 0.1, async () => { const S = await NGdawn(); const c = cam(30, 0.2, 9000);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 1.0,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(3.5, 1.2, k), 2.4, lerp(52, 46.5, k)); c.lookAt(0, 2.5, 40.8); S.follow(c); },
      overlay(ctx, lt, dur, t) { const p = project(V(0, S.g.position.y + 2.6, 40.6), c); const ra = fadeIn(t, A('roof box') - 0.2);
        if (ra > 0.01) { ctx.save(); ctx.globalAlpha = ra; ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.shadowColor = GOLD; ctx.shadowBlur = 14; ctx.strokeRect(p.x - 120, p.y - 60, 240, 120); ctx.restore(); tag(ctx, 'the roof box', p.x, p.y - 120, ra, { size: 40, color: GOLD, pop: pop(t, A('roof box') - 0.2) }); }
        tag(ctx, 'Dec 19–23 · sunrise', W / 2, 120, fadeIn(t, A('roughly december')), { size: 38 }); note(ctx, ILL); } }; }, true);
  add(A('the rising sun') - 0.1, async () => { const S = await NGin(); const c = cam(55, 0.05, 200);
    return { scene: S.scene, camera: c, bloom: [0.9, 0.6, 0.55], exposure: 1.1,
      update(lt, dur, t) { const k = ease(lt / dur); S.torch.intensity = 0; S.beam(clamp(lt / 1.5), ease(lt / 5)); c.position.set(-0.3, 3.4, lerp(14, 22.5, k)); c.lookAt(0, 2.0, 21.5); },
      overlay(ctx, lt, dur, t) { note(ctx, ILL); } }; }, true);
  // 1967: O'Kelly sees it
  add(a.part - 0.1, async () => { const S = await NGin(); const c = cam(50, 0.05, 200);
    return { scene: S.scene, camera: c, bloom: [0.9, 0.6, 0.55], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); S.beam(fadeIn(t, A('watched the light') - 0.5, 2), 1); S.torch.intensity = 3; S.torch.position.set(1, 2.5, 22); c.position.set(lerp(1.0, 0.6, k), 2.8, lerp(23.0, 22.4, k)); c.lookAt(0, 2.6, 12); },
      overlay(ctx, lt, dur, t) { big(ctx, '1967', t, a.part + 1.6, { y: 200, size: 120, until: a.okelly + 1.5 }); tag(ctx, 'archaeologist Michael O\'Kelly', W / 2, 150, fadeIn(t, a.okelly + 0.3) * (1 - ramp(t, A('first people') - 0.3, A('first people'))), { size: 38 });
        tag(ctx, 'Dec 21, 1967', W / 2, 260, fadeIn(t, A('december 21st', a.okelly) - 0.2) * (1 - ramp(t, A('first people') - 0.3, A('first people'))), { size: 44, color: GOLD });
        tag(ctx, 'first people in thousands of years to see it', W / 2, 150, fadeIn(t, A('first people') - 0.1) * (1 - ramp(t, a.y2025 - 0.5, a.y2025 - 0.2)), { size: 38 }); note(ctx, ILL); } }; }, true);
  // lottery: 16,000 applied, 38 won
  add(a.y2025 - 0.4, async () => { const S = await NGdawn(); const c = cam(40, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(40, 20, k), 6, lerp(90, 75, k)); c.lookAt(0, 3, 35); S.follow(c); },
      overlay(ctx, lt, dur, t) { const n = Math.round(16000 * ease((t - A('sixteen thousand') + 0.2) / 1.2)); big(ctx, `${n.toLocaleString('en-US')} applied`, t, A('sixteen thousand') - 0.2, { y: 200, size: 88, color: '#fff', until: a.twist });
        big(ctx, '38 won', t, A('only thirty-eight') - 0.1, { y: 330, size: 110, until: a.twist }); tag(ctx, 'solstice lottery, 2025', W / 2, 90, fadeIn(t, a.y2025), { size: 32 }); note(ctx, ILL); } }; }, true);
  // controversy: rebuilt white wall
  add(a.twist - 0.1, async () => { const S = await NGdawn(); const c = cam(32, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-40, -22, k), 4, lerp(60, 54, k)); c.lookAt(lerp(-15, -6, k), 2.8, 38); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'is the roof box original?', W / 2, 130, fadeIn(t, A('agrees')) * (1 - ramp(t, a.rebuilt, a.rebuilt + 0.3)), { size: 42, color: GOLD });
        tag(ctx, 'white quartz wall: a modern reconstruction', W / 2, 130, fadeIn(t, A('that bright white') - 0.1) * (1 - ramp(t, A('some critics') - 0.2, A('some critics'))), { size: 38 });
        tag(ctx, 'some critics: roof box partly rebuilt in the restoration', W / 2, 130, fadeIn(t, A('some critics')), { size: 36 }); note(ctx, ILL); } }; }, true);
  // Nature 1989 + 136 tombs, 23 aligned
  add(a.push - 0.1, async () => ({ scene: await space(0.35), camera: cam(), bloom: [0.3, 0.4, 0.9], exposure: 1.0,
    overlay(ctx, lt, dur, t) { tag(ctx, 'Nature, 1989: the gap looks deliberate', W / 2, 130, fadeIn(t, a.nature) * (1 - ramp(t, a.outOf - 0.3, a.outOf)), { size: 42, color: GOLD, pop: pop(t, a.nature) });
      const ga = fadeIn(t, a.outOf); if (ga > 0.01) { const cols = 17, s = 58, x0 = W / 2 - (cols - 1) * s / 2, y0 = 240; const hi = new Set(); const r = E.rng(23); while (hi.size < 23) hi.add(Math.floor(r() * 136));
        for (let i = 0; i < 136; i++) { const x = x0 + (i % cols) * s, y = y0 + Math.floor(i / cols) * s; const on = hi.has(i) && t > A('only twenty-three') - 0.2; ctx.save(); ctx.globalAlpha = ga * (0.4 + 0.6 * clamp((t - a.outOf - i * 0.012) / 0.2)); ctx.fillStyle = on ? GOLD : 'rgba(170,180,210,0.55)'; if (on) { ctx.shadowColor = GOLD; ctx.shadowBlur = 14; } ctx.beginPath(); ctx.arc(x, y, on ? 20 : 15, 0, 7); ctx.fill(); ctx.restore(); }
        tag(ctx, '136 Irish passage tombs', W / 2, 120, ga * (1 - ramp(t, A('only twenty-three') - 0.2, A('only twenty-three'))), { size: 40 }); tag(ctx, 'only 23 aligned with the sky', W / 2, 120, fadeIn(t, A('only twenty-three') - 0.1), { size: 42, color: GOLD }); } } }), true);
  // beam then vs now
  add(a.better - 0.1, async () => { const S = await NGin(); const c = cam(55, 0.05, 200);
    return { scene: S.scene, camera: c, bloom: [0.9, 0.6, 0.55], exposure: 1.1,
      update(lt, dur, t) { const k = ease(lt / dur); const now = fadeIn(t, A('today it shows') - 0.3, 1.5); S.beam(1, lerp(1.0, 0.84, now)); c.position.set(0.6, 2.7, lerp(23.4, 22.6, k)); c.lookAt(0, 2.4, 12); },
      overlay(ctx, lt, dur, t) { tag(ctx, '~3200 BC: right at sunrise', W / 2, 130, fadeIn(t, A('when newgrange was built')) * (1 - ramp(t, A('today it shows') - 0.3, A('today it shows'))), { size: 40 });
        tag(ctx, 'today: minutes later, shorter beam', W / 2, 130, fadeIn(t, A('today it shows')), { size: 40, color: GOLD }); tag(ctx, 'why? saved for the end', W / 2, 240, fadeIn(t, A('and you might be')), { size: 34 }); note(ctx, ILL); } }; }, true);

  // ===== STONEHENGE + DURRINGTON =====
  add(a.ireland - 0.1, async () => { const S = await SH(); const c = cam(34, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); const az = lerp(-0.9, -0.1, k); c.position.set(Math.sin(az) * 46, lerp(3, 2, k), Math.cos(az) * 46); c.lookAt(0, 3, 0); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Stonehenge', W / 2, 120, fadeIn(t, a.ireland + 0.8), { size: 50, sub: 'Wiltshire, England' }); tag(ctx, 'summer: the famous sunrise', W / 2, 250, fadeIn(t, A('every june')) * (1 - ramp(t, A('but a lot of') - 0.2, A('but a lot of'))), { size: 36 });
        tag(ctx, 'winter: lined up with the midwinter sunset', W / 2, 250, fadeIn(t, A('the midwinter sunset') - 0.6), { size: 38, color: GOLD }); sunTag(ctx, c, S, 'midwinter sunset', t, A('the midwinter sunset') - 0.6); note(ctx, 'Illustration'); } }; }, true);
  add(a.twoMiles - 1.5, async () => { const S = await DW(); const c = cam(36, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.7, 0.5, 0.7], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); const az = lerp(2.2, 3.0, k); c.position.set(Math.sin(az) * lerp(90, 52, k), lerp(26, 6, k), Math.cos(az) * lerp(90, 52, k)); c.lookAt(0, 2.5, 0); S.follow(c); S.flicker(t); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Durrington Walls · ~2 miles from Stonehenge', W / 2, 120, fadeIn(t, a.twoMiles), { size: 40 }); tag(ctx, '~2500 BC', W / 2, 220, fadeIn(t, A('around 2,500 bc') - 0.1), { size: 38, color: GOLD });
        big(ctx, '38,000+ bones', t, A('more than thirty-eight') - 0.2, { y: 200, size: 90, color: '#fff', until: A('about ninety percent') - 0.1 }); big(ctx, '~90% PIG', t, A('about ninety percent') - 0.1, { y: 200, size: 110, until: a.teeth }); note(ctx, ILL); } }; }, true);
  // teeth -> 9 months -> midwinter: calendar wheel
  add(a.teeth - 0.1, async () => { const S = await DW(); const c = cam(30, 0.3, 9000);
    return { scene: S.scene, camera: c, bloom: [0.7, 0.5, 0.7], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); const p = S.pg[0].position; c.position.set(p.x + lerp(16, 12, k), p.y + 3.0, p.z + lerp(14, 10, k)); c.lookAt(p.x, p.y + 0.8, p.z); S.follow(c); S.flicker(t); },
      overlay(ctx, lt, dur, t) { const ca = fadeIn(t, a.count - 1.2); if (ca > 0.01) { const cx = W - 300, cy = 300, R = 190; card(ctx, cx - 240, cy - 240, 480, 480, ca); const M = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
          ctx.save(); ctx.globalAlpha = ca; ctx.font = '800 30px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; M.forEach((m, i) => { const an = -Math.PI / 2 + i / 12 * Math.PI * 2; ctx.fillStyle = i === 3 ? '#7CFF8A' : i === 11 || i === 0 ? GOLD : '#fff'; ctx.fillText(m, cx + Math.cos(an) * R, cy + Math.sin(an) * R); });
          const pr = ease((t - a.count) / 2.0); ctx.strokeStyle = GOLD; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, R - 50, -Math.PI / 2 + 3 / 12 * Math.PI * 2, -Math.PI / 2 + (3 + 9 * pr) / 12 * Math.PI * 2); ctx.stroke(); ctx.restore();
          tag(ctx, 'born in spring', cx, cy - 10, ca * (1 - ramp(t, a.count + 1.6, a.count + 2.0)), { size: 26, bg: null, border: null }); tag(ctx, '+9 months = midwinter', cx, cy - 10, fadeIn(t, a.count + 2.0), { size: 26, color: GOLD, bg: null, border: null }); }
        tag(ctx, 'killed at ~9 months old', W / 2 - 300, 130, fadeIn(t, A('nine months old') - 0.3), { size: 40 }); note(ctx, ILL); } }; }, true);
  add(a.feast - 0.1, async () => { const S = await DW(); const c = cam(40, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.75, 0.5, 0.65], exposure: 1.0,
      update(lt, dur, t) { const k = ease(lt / dur); const az = lerp(4.0, 4.6, k); c.position.set(Math.sin(az) * 45, 3.2, Math.cos(az) * 45); c.lookAt(0, 2, 0); S.follow(c); S.flicker(t); },
      overlay(ctx, lt, dur, t) { big(ctx, 'A MIDWINTER FEAST', t, a.feast + 0.1, { y: 180, size: 96, until: a.wild }); note(ctx, ILL); } }; }, true);
  // pigs from all over Britain: globe zoom with arrows
  add(a.wild - 0.1, async () => { const scene = await space2(); const e = await E.earth({ radius: 10, hi: true }); e.userData.sunFollow = true; e.userData.uni.dayAmt.value = 1; scene.add(e);
    e.rotation.y = 0; const c = cam(30, 0.1, 5000); const tgt = K.llv(54.5, -3, 10);
    const src = [[57.5, -4.5], [56.0, -3.2], [53.4, -2.2], [52.6, -1.2], [54.6, -3.5], [51.9, -3.5]].map(([la, lo]) => K.llv(la, lo, 10.02)), dst = K.llv(51.18, -1.83, 10.02);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / 3); c.position.copy(tgt.clone().normalize().multiplyScalar(lerp(40, 17.5, k))); c.lookAt(tgt.clone().multiplyScalar(0.96)); { const f = c.position.clone().normalize(); const rt = V(0, 1, 0).cross(f).normalize(); e.userData.uni.sunDir.value.copy(f).addScaledVector(rt, 1.4).add(V(0, 0.5, 0)).normalize(); } },
      overlay(ctx, lt, dur, t) { const pd = project(dst, c); const pa = fadeIn(t, a.came - 0.2);
        src.forEach((s, i) => { const ps = project(s, c); const pr = ease((t - a.came - i * 0.25) / 1.2); E.line(ctx, ps, pd, { color: GOLD, width: 5, prog: pr, alpha: pa }); E.dot(ctx, ps, { r: 9, color: '#fff', alpha: pa }); });
        E.dot(ctx, pd, { r: 14, color: GOLD, alpha: fadeIn(t, a.wild + 0.5) }); tag(ctx, 'Stonehenge', pd.x + 130, pd.y + 20, fadeIn(t, a.wild + 0.5), { size: 30 });
        tag(ctx, 'strontium in the bones = where the pigs grew up', W / 2, 120, fadeIn(t, A('things like strontium') - 0.2) * (1 - ramp(t, a.came - 0.3, a.came)), { size: 36 });
        tag(ctx, 'pigs from all over Britain', W / 2, 120, pa, { size: 40, color: GOLD }); const sc = project(K.llv(57.5, -4.5, 10.02), c); tag(ctx, 'maybe even Scotland', sc.x, sc.y - 60, fadeIn(t, A('as far away as')), { size: 30 }); note(ctx, 'Illustration · arrows illustrative'); } }; }, true);
  // picture this: pigs driven across the winter land
  add(a.picture - 0.1, async () => { const S = await SNOW(); const src = await E.gltf('assets/pig.glb'); const herd = []; const r = E.rng(9);
    for (let i = 0; i < 14; i++) { const p = src.clone(true); p.userData.o = [(r() - 0.5) * 10, -r() * 14]; p.traverse((o) => { if (o.isMesh) o.castShadow = true; }); S.scene.add(p); herd.push(p); }
    const c = cam(38, 0.3, 9000);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 1.1,
      update(lt, dur, t) { const zf = -lt * 1.4; herd.forEach((p, i) => { const x = p.userData.o[0], z = p.userData.o[1] + zf - 20; p.position.set(x, S.hy(x, z) + 0.04 * Math.abs(Math.sin(t * 6 + i)), z); p.rotation.y = Math.PI; });
        c.position.set(9, S.hy(9, zf - 6) + 2.4, zf - 6 + 10); c.lookAt(0, S.hy(0, zf - 26) + 0.8, zf - 26); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'some maybe hundreds of miles · on foot', W / 2, 120, fadeIn(t, A('hundreds of miles') - 0.3), { size: 38 }); note(ctx, ILL); } }; }, true);

  // ===== MAESHOWE =====
  add(a.notJust - 0.1, async () => { const scene = await space2(); const e = await E.earth({ radius: 10, hi: true }); e.userData.sunFollow = true; e.userData.uni.dayAmt.value = 1; scene.add(e);
    const c = cam(30, 0.1, 5000); const tgt = K.llv(59.0, -3.2, 10); const ng = K.llv(53.69, -6.48, 10.02), sh = K.llv(51.18, -1.83, 10.02), mh = K.llv(58.997, -3.188, 10.02);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); c.position.copy(K.llv(lerp(54, 58, k), lerp(-4, -3.2, k), 10).normalize().multiplyScalar(lerp(30, 17, k))); c.lookAt(K.llv(lerp(54, 58, k), lerp(-4, -3.2, k), 9.6)); { const f = c.position.clone().normalize(); const rt = V(0, 1, 0).cross(f).normalize(); e.userData.uni.sunDir.value.copy(f).addScaledVector(rt, 1.4).add(V(0, 0.5, 0)).normalize(); } },
      overlay(ctx, lt, dur, t) { [[ng, 'Newgrange'], [sh, 'Stonehenge'], [mh, 'Maeshowe, Orkney']].forEach(([p, s], i) => { const pp = project(p, c); E.dot(ctx, pp, { r: 11, color: i === 2 ? GOLD : '#fff', alpha: i === 2 ? fadeIn(t, a.north) : 1 }); tag(ctx, s, pp.x + 120, pp.y, i === 2 ? fadeIn(t, a.north) : 0.9, { size: 30, color: i === 2 ? GOLD : '#fff' }); }); } }; }, true);
  add(A("it's about five thousand") - 0.1, async () => { const S = await MH(); const c = cam(34, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); const az = lerp(-0.6, 0.15, k); c.position.set(Math.sin(az) * lerp(70, 42, k), lerp(9, 3, k), Math.cos(az) * lerp(70, 42, k)); c.lookAt(0, 2, 0); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Maeshowe · ~5,000 years old', W / 2, 120, fadeIn(t, A("it's about five thousand")), { size: 42 }); tag(ctx, '~3 weeks either side of the solstice', W / 2, 230, fadeIn(t, A('for about three weeks') - 0.2), { size: 36, color: GOLD });
        tag(ctx, 'setting Sun down a 10 m passage', W / 2, 330, fadeIn(t, A('ten-meter passage') - 0.6), { size: 36 }); sunTag(ctx, c, S, 'solstice sunset', t, A('the setting sun')); note(ctx, ILL); } }; }, true);
  // Viking runes on the chamber wall
  add(a.vik - 0.1, async () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const x = cv.getContext('2d');
    x.fillStyle = '#5a554d'; x.fillRect(0, 0, 2048, 1024); const r = E.rng(5); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${40 + r() * 70},${38 + r() * 60},${34 + r() * 50},${0.25 + r() * 0.3})`; x.fillRect(r() * 2048, r() * 1024, 2 + r() * 18, 2 + r() * 6); }
    x.strokeStyle = 'rgba(20,16,12,0.7)'; x.lineWidth = 3; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(0, 180 + k * 200 + r() * 30); x.lineTo(2048, 190 + k * 200 + r() * 30); x.stroke(); }
    const RUNES = 'ᚠᚢᚦᚬᚱᚴᚼᚾᛁᛅᛋᛏᛒᛘᛚᛦ'; x.font = '64px serif'; x.fillStyle = 'rgba(25,20,15,0.85)';
    for (let row = 0; row < 7; row++) { let s = ''; for (let i = 0; i < 30; i++) s += RUNES[Math.floor(r() * RUNES.length)] + (r() < 0.2 ? ' ' : ''); x.fillText(s, 120 + r() * 80, 160 + row * 120); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 4, 1, 1), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9, bumpMap: tx, bumpScale: 3 })); scene.add(wall);
    const L1 = new THREE.SpotLight(0xffc890, 60, 30, 0.5, 0.6, 1.5); L1.position.set(-4, 1.5, 3); L1.target.position.set(0, 0, 0); scene.add(L1, L1.target); scene.add(new THREE.AmbientLight(0x30281f, 0.5));
    const c = cam(40, 0.1, 100);
    return { scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-1.5, 1.5, k), 0.2, 3.6); c.lookAt(lerp(-0.8, 0.8, k), 0, 0); L1.position.x = lerp(-4, -2, k); },
      overlay(ctx, lt, dur, t) { tag(ctx, '~3,000 years later: Vikings broke in', W / 2, 120, fadeIn(t, a.vik + 0.3), { size: 40 }); tag(ctx, 'the largest collection of Viking runes outside Scandinavia', W / 2, 230, fadeIn(t, a.runes + 0.4), { size: 34, color: GOLD });
        tag(ctx, 'basically ancient tourists', W / 2, 330, fadeIn(t, A('basically ancient') - 0.1), { size: 36 }); note(ctx, 'Illustration · rune shapes illustrative'); } }; }, true);
  // three monuments
  add(a.three - 0.1, async () => { const S = await SH(); const c = cam(36, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 0.9,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(-12, 12, k), 2.4, 30); c.lookAt(0, 3, -10); S.follow(c); },
      overlay(ctx, lt, dur, t) { ['Newgrange', 'Stonehenge', 'Maeshowe'].forEach((s, i) => tag(ctx, s, 480 + i * 480, 140, fadeIn(t, a.three + 0.3 + i * 0.3), { size: 40 })); tag(ctx, 'all aimed at the darkest part of the year', W / 2, 250, fadeIn(t, A('all aimed at')), { size: 38, color: GOLD }); note(ctx, ILL); } }; }, true);

  // ===== WERE THEY SCARED? =====
  add(a.heard - 0.1, async () => { const S = await SNOW(); const fires = []; for (let i = 0; i < 4; i++) { const f = new THREE.PointLight(0xff8a3a, 50, 40, 2); const x = -12 + i * 8, z = -40 - i * 6; f.position.set(x, S.hy(x, z) + 1.2, z); S.scene.add(f); fires.push(f); }
    const c = cam(42, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.85, 0.5, 0.6], exposure: 1.05,
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-14, 6, k), S.hy(0, -10) + 3, -10); c.lookAt(0, S.hy(0, -45) + 2, -45); S.follow(c); fires.forEach((f, i) => { f.intensity = 50 * (0.8 + 0.2 * Math.sin(t * 11 + i * 3)); }); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'the usual story: they feared the Sun was gone', W / 2, 120, fadeIn(t, a.heard + 0.5), { size: 38 }); tag(ctx, 'fires and festivals to beg it back', W / 2, 230, fadeIn(t, A('so they lit') - 0.1), { size: 36 }); note(ctx, ILL); } }; }, true);
  // knowing exactly when the Sun turns around: sunrise points walking along the horizon over the year
  const horizonShot = (t0, until) => add(t0, async () => { const L = await K.land({ elev: 6, az: 135, frost: 0.2, hor: [1.0, 0.6, 0.3] }); const c = cam(60, 0.5, 9000);
    return { scene: L.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 0.9,
      update(lt) { c.position.set(0, L.hy(0, 0) + 2, 0); c.lookAt(sinA(100), 8, -cosA(100)); L.follow(c); },
      overlay(ctx, lt, dur, t) { const days = 365; const k = (lt / 9) % 1; const N = 40; ctx.save();
        for (let i = 0; i < N; i++) { const f = (i / N); const az = 90 + 37 * Math.cos(f * Math.PI * 2); const p = project(V(Math.sin(az * deg) * 1000, 0, -Math.cos(az * deg) * 1000).add(c.position), c); ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffd890'; ctx.beginPath(); ctx.arc(p.x, H * 0.58, 6, 0, 7); ctx.fill(); }
        const fz = k; const azNow = 90 + 37 * Math.cos(fz * Math.PI * 2); const pn = project(V(Math.sin(azNow * deg) * 1000, 0, -Math.cos(azNow * deg) * 1000).add(c.position), c); ctx.globalAlpha = 1; ctx.fillStyle = GOLD; ctx.shadowColor = GOLD; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(pn.x, H * 0.58 - 10, 26, 0, 7); ctx.fill(); ctx.restore();
        const ps = project(V(Math.sin(127 * deg) * 1000, 0, -Math.cos(127 * deg) * 1000).add(c.position), c); tag(ctx, 'winter solstice: the Sun "stands still" and turns back', clamp(ps.x, 400, W - 400), H * 0.58 + 90, fadeIn(t, t0 + 0.6), { size: 30, color: GOLD });
        tag(ctx, 'sunrise point over a year', W / 2, 120, fadeIn(t, t0 + 0.3), { size: 36 }); note(ctx, 'Illustration · mid-northern latitude'); } }; }, true);
  const sinA = (d) => Math.sin(d * deg) * 1000, cosA = (d) => Math.cos(d * deg) * 1000;
  horizonShot(a.honest - 0.1);
  add(a.fromWhat - 0.1, async () => { const S = await NGin(); const c = cam(50, 0.05, 200);
    return { scene: S.scene, camera: c, bloom: [0.9, 0.6, 0.55], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); S.beam(1, 1); c.position.set(lerp(-0.4, 0.4, k), 2.0, lerp(18, 23, k)); c.lookAt(0, 2.6, 0); },
      overlay(ctx, lt, dur, t) { big(ctx, 'NOT PANICKING.', t, A("weren't panicking") - 0.1, { y: 170, size: 90, color: '#fff', until: A('they were counting') }); big(ctx, 'COUNTING.', t, A('they were counting') - 0.05, { y: 170, size: 110 }); note(ctx, ILL); } }; }, true);
  add(a.feel - 0.1, async () => { const S = await SNOW(); const c = cam(40, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 1.1,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(20, 0, k), S.hy(0, 0) + 6, lerp(30, 10, k)); c.lookAt(0, S.hy(0, -60) + 4, -60); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'not the moment the Sun was gone…', W / 2, 120, fadeIn(t, a.feel + 6) * (1 - ramp(t, A('it was the moment') - 0.2, A('it was the moment'))), { size: 38 });
        tag(ctx, '…the moment they knew it was coming back', W / 2, 120, fadeIn(t, A('it was the moment')), { size: 40, color: GOLD }); note(ctx, ILL); } }; }, true);

  // ===== AROUND THE WORLD (globe call-outs) =====
  add(a.notBI - 0.1, async () => { const scene = await space2(); const e = await E.earth({ radius: 10, hi: true }); e.userData.sunFollow = true; e.userData.uni.dayAmt.value = 1; scene.add(e); const c = cam(30, 0.1, 5000);
    const P = [[a.rome, 41.9, 12.5, 'Rome: Saturnalia', 'Dec 17–24 · feasts, gifts, parties'], [a.scand, 62, 15, 'Scandinavia: Yule', 'Yule logs burning up to 12 days'], [a.iran, 32, 53, 'Iran: Yalda Night', 'pomegranates, nuts, poetry by Hafez'], [a.china, 35, 105, 'China: Dongzhi', '"winter arrives" · family meals'], [a.inca, -13.5, -72, 'Inca: Inti Raymi', 'in June: the southern longest night']];
    const look = (t) => { let k = 0; P.forEach((p, i) => { if (t >= p[0] - 0.6) k = i; }); const p = P[k], q = P[Math.max(0, k - 1)]; const f = ease((t - p[0] + 0.6) / 1.2); return [lerp(q[1], p[1], f), lerp(q[2], p[2], f), k]; };
    return { scene, camera: c, bloom: [0.4, 0.5, 0.85], exposure: 1.05,
      update(lt, dur, t) { const [la, lo] = look(Math.max(t, a.rome)); c.position.copy(K.llv(la, lo, 1).multiplyScalar(lerp(34, 26, ease((t - a.notBI) / 3)))); c.lookAt(K.llv(la, lo, 9)); { const f = c.position.clone().normalize(); const rt = V(0, 1, 0).cross(f).normalize(); e.userData.uni.sunDir.value.copy(f).addScaledVector(rt, 1.4).add(V(0, 0.5, 0)).normalize(); } },
      overlay(ctx, lt, dur, t) { const [, , k] = look(Math.max(t, a.rome)); P.forEach((p, i) => { const pp = project(K.llv(p[1], p[2], 10.02), c); const al = fadeIn(t, p[0] - 0.2) * (i === k ? 1 : 0.35); if (al < 0.02) return; E.dot(ctx, pp, { r: i === k ? 13 : 8, color: GOLD, alpha: al }); if (i === k) tag(ctx, p[3], W / 2, 120, fadeIn(t, p[0] - 0.2), { size: 44, sub: p[4], pop: pop(t, p[0] - 0.2) }); });
        tag(ctx, 'the darkest night = one of the biggest celebrations', W / 2, 120, fadeIn(t, a.every), { size: 38, color: GOLD }); } }; }, true);

  // ===== THE SKY =====
  add(a.what - 0.1, async () => { const scene = await space(0.6); const sun = E.sunSprite(14); sun.position.set(-40, 0, 0); scene.add(sun); const L = new THREE.DirectionalLight(0xfff1de, 3.0); L.position.set(-40, 0, 0); scene.add(L);
    const e = await E.earth({ radius: 4, hi: true }); e.userData.uni.sunDir.value.set(-1, 0, 0); const tiltG = new THREE.Group(); tiltG.add(e); tiltG.rotation.z = 23.44 * deg; scene.add(tiltG);   // north pole tipped away from the Sun (December)
    const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffd84d })); tiltG.add(axis);
    const c = cam(32, 0.1, 5000);
    return { scene, camera: c, bloom: [0.5, 0.5, 0.8], exposure: 1.05,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(lerp(6, 3, k), 2, lerp(24, 20, k)); c.lookAt(-3, 0, 0); e.rotation.y = lt * 0.3; },
      overlay(ctx, lt, dur, t) { big(ctx, '23.5°', t, A('twenty-three and a half') - 0.1, { y: 170, size: 110 }); tag(ctx, 'December: the north leans away from the Sun', W / 2, 280, fadeIn(t, a.tilt + 3), { size: 36 }); tag(ctx, '← Sun', 200, H / 2, 1, { size: 32, color: GOLD, bg: null, border: null }); note(ctx, 'Illustration · not to scale'); } }; }, true);
  add(a.word - 0.1, async () => { const L = await K.land({ elev: 1.5, az: 127, frost: 0.2, hor: [1.0, 0.62, 0.3] }); const c = cam(40, 0.5, 9000);
    return { scene: L.scene, camera: c, bloom: [0.7, 0.5, 0.75], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); c.position.set(0, L.hy(0, 0) + 2, 0); c.lookAt(L.sunD.clone().multiplyScalar(100).add(V(lerp(-10, 0, k), 4, 0))); L.follow(c); },
      overlay(ctx, lt, dur, t) { big(ctx, 'SOL + SISTERE', t, a.word + 0.6, { y: 170, size: 100, until: a.forA }); tag(ctx, '"Sun" + "to stand still"', W / 2, 290, fadeIn(t, a.word + 1.6) * (1 - ramp(t, a.forA - 0.3, a.forA)), { size: 40 }); note(ctx, ILL); } }; }, true);
  horizonShot(a.forA - 0.1);
  // the secret: earliest sunset / latest sunrise chart (approx. 40°N)
  add(a.remember - 0.1, async () => ({ scene: await space(0.3), camera: cam(), bloom: [0.3, 0.4, 0.9], exposure: 1.0,
    overlay(ctx, lt, dur, t) { const x0 = 260, x1 = W - 260, yT = 230, yB = 760; const days = [-20, 30]; const X = (d) => lerp(x0, x1, (d - days[0]) / (days[1] - days[0]));
      // approximate sunset/sunrise clock times at 40°N (minutes after 4 pm / 7 am)
      const sunset = (d) => 36 + 0.012 * (d + 13) * (d + 13) - 0.7; const sunrise = (d) => 20 - 0.012 * (d - 15) * (d - 15) + 2.7;
      const ga = fadeIn(t, a.remember + 1); card(ctx, x0 - 60, yT - 90, x1 - x0 + 120, yB - yT + 160, ga); if (ga < 0.02) return;
      const Ys = (m) => lerp(yB - 220, yT + 40, (m - 30) / 30), Yr = (m) => lerp(yB, yB - 160, (m - 2) / 20);
      ctx.save(); ctx.globalAlpha = ga; ctx.lineWidth = 6;
      const draw = (fn, Y, col, t0) => { const pr = ease((t - t0) / 1.6); ctx.strokeStyle = col; ctx.beginPath(); for (let d = days[0]; d <= days[0] + (days[1] - days[0]) * pr; d += 0.5) { const x = X(d), y = Y(fn(d)); d === days[0] ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); };
      draw(sunset, Ys, '#ff9a5a', a.forty); draw(sunrise, Yr, '#8fd0ff', a.latest);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(X(0), yT - 40); ctx.lineTo(X(0), yB + 20); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      tag(ctx, 'solstice Dec 21', X(0), yB + 60, ga, { size: 26 }); tag(ctx, 'earliest sunset ~Dec 8', X(-13), Ys(sunset(-13)) + 60, fadeIn(t, A('happens around december') - 0.2), { size: 28, color: '#ff9a5a' });
      tag(ctx, 'latest sunrise ~early Jan', X(15), Yr(sunrise(15)) - 60, fadeIn(t, a.latest + 0.5), { size: 28, color: '#8fd0ff' }); tag(ctx, 'around 40°N (New York, Denver)', W / 2, 60, fadeIn(t, a.forty), { size: 28 });
      tag(ctx, 'equation of time: solar noon drifts vs. our clocks', W / 2, 60, fadeIn(t, a.eqt) * (1 - ramp(t, a.eveg, a.eveg + 0.3)), { size: 30, color: GOLD }); tag(ctx, 'your evenings are already getting longer', W / 2, 60, fadeIn(t, a.eveg), { size: 32, color: GOLD });
      note(ctx, 'Approximate curves · illustration'); } }), true);
  add(a.oneMore - 0.1, async () => { const scene = await space(0.6); const sun = E.sunSprite(10); scene.add(sun); const Ls = new THREE.PointLight(0xfff1de, 4000, 0, 2); scene.add(Ls); scene.add(new THREE.AmbientLight(0x202430, 0.3));
    const e = await E.earth({ radius: 1.2, hi: true }); scene.add(e); const c = cam(36, 0.1, 5000); const ecc = 0.25;
    return { scene, camera: c, bloom: [0.6, 0.5, 0.7], exposure: 1.0,
      update(lt, dur) { const th = Math.PI + lt * 0.08; const r = 18 * (1 - ecc * ecc) / (1 + ecc * Math.cos(th)); e.position.set(Math.cos(th) * r, 0, Math.sin(th) * r); e.userData.uni.sunDir.value.copy(e.position.clone().negate().normalize()); c.position.set(0, 26, 24); c.lookAt(0, 0, 0); },
      overlay(ctx, lt, dur, t) { const pts = []; for (let i = 0; i <= 200; i++) { const th = i / 200 * 6.283; const r = 18 * (1 - ecc * ecc) / (1 + ecc * Math.cos(th)); pts.push(project(V(Math.cos(th) * r, 0, Math.sin(th) * r), c)); } ctx.save(); ctx.strokeStyle = 'rgba(160,190,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.restore();
        tag(ctx, 'early January: Earth\'s closest point to the Sun', W / 2, 120, fadeIn(t, a.janClose), { size: 38 }); tag(ctx, 'winter = tilt, not distance', W / 2, 230, fadeIn(t, A('so winter has')), { size: 42, color: GOLD }); note(ctx, 'Illustration · orbit shape exaggerated'); } }; }, true);
  // the sky is slowly moving: beam then vs now, tilt drifting
  add(a.rem - 0.1, async () => { const S = await NGin(); const c = cam(55, 0.05, 200);
    return { scene: S.scene, camera: c, bloom: [0.9, 0.6, 0.55], exposure: 1.1,
      update(lt, dur, t) { const k = ease(lt / dur); S.beam(1, lerp(1.0, 0.84, ease((t - a.tiltShift) / 3))); c.position.set(0.8, 2.8, lerp(23.4, 22.4, k)); c.lookAt(0, 2.4, 12); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'Earth\'s tilt slowly shifts over thousands of years', W / 2, 120, fadeIn(t, a.tiltShift), { size: 36 }); tag(ctx, 'aimed at a sky that doesn\'t exist anymore', W / 2, 230, fadeIn(t, a.aimed), { size: 38, color: GOLD });
        tag(ctx, '…and it still almost works', W / 2, 330, fadeIn(t, A('it still almost')), { size: 36 }); note(ctx, ILL); } }; }, true);
  add(a.another - 0.1, async () => { const S = await NGdawn(); const c = cam(36, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.55, 0.5, 0.8], exposure: 0.95,
      update(lt, dur) { const k = ease(lt / dur); const az = lerp(0.2, -0.5, k); c.position.set(Math.sin(az) * 120, 18, Math.cos(az) * 120); c.lookAt(0, 4, 0); S.follow(c); },
      overlay(ctx, lt, dur, t) { tag(ctx, 'in ~5,000–6,000 years: back closer to how it was built', W / 2, 120, fadeIn(t, A('in another five') - 0.1), { size: 36 }); tag(ctx, 'someday they\'ll meet again', W / 2, 230, fadeIn(t, A('someday') - 0.1), { size: 40, color: GOLD }); note(ctx, ILL); } }; }, true);
  add(a.thisYear - 0.1, async () => { const S = await NGin(); const c = cam(55, 0.05, 200);
    return { scene: S.scene, camera: c, bloom: [0.9, 0.6, 0.55], exposure: 1.1,
      update(lt, dur, t) { const k = ease(lt / dur); S.beam(fadeIn(t, a.morning, 2), ease((t - a.morning) / 6)); c.position.set(0.15, 2.6, lerp(23.2, 21.5, k)); c.lookAt(0, 2.5, 0); },
      overlay(ctx, lt, dur, t) { big(ctx, 'MON DEC 21 · 2:50 PM CT', t, A('this year the') + 1.2, { y: 160, size: 84, until: a.question }); tag(ctx, 'winter solstice 2026', W / 2, 270, fadeIn(t, a.thisYear + 1.4) * (1 - ramp(t, a.question - 0.3, a.question)), { size: 34 }); note(ctx, ILL); } }; }, true);
  // outro: which would you pick? subscribe, audible, thanks
  add(a.question - 0.1, async () => { const S = await SH(); const c = cam(36, 0.5, 9000);
    return { scene: S.scene, camera: c, bloom: [0.6, 0.5, 0.75], exposure: 0.95,
      update(lt, dur) { const k = lt / dur; const az = 0.3 + k * 1.2; c.position.set(Math.sin(az) * 60, 10 - k * 4, Math.cos(az) * 60); c.lookAt(0, 3, 0); S.follow(c); },
      overlay(ctx, lt, dur, t) { ['Newgrange', 'Stonehenge', 'Maeshowe'].forEach((s, i) => tag(ctx, s, 480 + i * 480, 140, fadeIn(t, A('newgrange', a.question) + i * 0.6) * (1 - ramp(t, a.enjoyed - 0.3, a.enjoyed)), { size: 40, color: i === 1 && t > A('i think i would') ? GOLD : '#fff' }));
        tag(ctx, 'which would you pick? comment below', W / 2, 250, fadeIn(t, A('let me know')) * (1 - ramp(t, a.enjoyed - 0.3, a.enjoyed)), { size: 36 });
        const aa = ramp(t, a.dont - 0.2, a.dont + 0.2) * (1 - ramp(t, a.thanks - 0.4, a.thanks)); if (aa > 0.01) { const bw = 1160, bh = 200, by = 92; card(ctx, W / 2 - bw / 2, by, bw, bh, aa); ctx.save(); ctx.globalAlpha = aa; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '56px Anton'; ctx.fillStyle = '#fff'; ctx.fillText('Audible', W / 2, by + 56); ctx.font = '800 34px Inter'; ctx.fillStyle = GOLD; ctx.fillText('3 months for $0.99/mo + $20 bonus credit · ends Dec 28 · link below', W / 2, by + 132); ctx.restore(); }
        note(ctx, ILL); } }; }, true);

  shots.sort((p, q) => p.t0 - q.t0);
  for (let i = 0; i < shots.length; i++) shots[i].t1 = i + 1 < shots.length ? shots[i + 1].t0 : 0;
  const duration = Math.round((caps[caps.length - 1].t1 + 0.8) * 100) / 100; shots[shots.length - 1].t1 = duration;
  return { duration, shots, captions: caps, hook: 'Why ancient people feared\n*the longest night*', xfade: 0.4 };
}
