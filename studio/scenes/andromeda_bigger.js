import * as E from '../engine.js';
import * as K from './dec7_kit.js';
import { galaxyPoints, galaxyGlow, glowSprite, spaceEnv } from './bh_kit.js';
const { THREE, ramp, ease, easeOut, clamp, lerp, label, bigText, project } = E;
const { W, H, GOLD, GLOW, V, tag, pop, credit, blank, photo, ring } = K;
export const CAPS = 'andromeda_bigger';

// "Andromeda is bigger in your sky than the Moon" (Dec 9 Short). Backyard sky kit from the Dec 7 batch,
// real NASA photos of Andromeda and the full Moon, Blender coin for the 50/50 collision odds.
const CAS = { Schedar: [10.13, 56.54, 2.24, 0xffd9a8], Caph: [2.29, 59.15, 2.28], Navi: [14.18, 60.72, 2.15], Ruchbah: [21.45, 60.24, 2.66], Segin: [28.60, 63.67, 3.35],
  Alpheratz: [2.10, 29.09, 2.06], Mirach: [17.43, 35.62, 2.07, 0xffc48a], Almach: [30.97, 42.33, 2.1, 0xffd9a8], muAnd: [14.19, 38.50, 3.87], nuAnd: [12.45, 41.08, 4.5], Mirfak: [51.08, 49.86, 1.8] };
const M31 = [10.68, 41.27];
const BOXES = [0];   // times boxed info labels pop up (whoosh cues)

// Andromeda photo (NASA, 1920x1230): galaxy centre and long axis in image pixels (measured)
const AND = { cx: 940, cy: 655, ang: 0.64, len: 1000 };

export async function config(caps) {
  const T = K.finder(caps);
  const tSix = T('six times'), tMoon = T('full moon'), tMost = T('you just'), tAnd = T("it's the andromeda"), tDark = T('on a dark'), tBare = T('bare eyes'),
    tFaint = T('a faint'), tHigh = T('high in'), tBut = T('but that smudge'), tCenter = T('bright center'), tRest = T('the rest'), tIf = T('if you could'), tWhole = T('the whole thing'),
    tSix2 = T('six full'), tSide = T('side by side'), tCraz = T('and it gets'), tMil = T('two and a'), tLight = T('so the light'), tLeft = T('left andromeda'), tModern = T('modern humans'),
    tPacked = T("and it's packed"), tHund = T('hundreds'), tTril = T('trillion'), tBest = T("but here's"), tWay = T('heading our way'), tYears = T('for years'), tCrash = T('a crash'),
    tGuar = T('guaranteed'), tNewer = T('newer research'), tCoin = T('coin flip'), t10 = T('10'), tSafe = T('i think'), tSo = T('so go find'), tBig = T('bigger'),
    tEnd = caps[caps.length - 1].t1 + 0.4;
  const IM = { and: await E.img('tex/real/andromeda_visible.jpg'), moon: await E.img('tex/real/moon_full_gsfc.jpg'), pano: await E.img('tex/real/andromeda_hubble_pano.jpg') };
  { // fade the photo's edges to black so no rectangle shows when it is rotated onto the sky
    const im = IM.and; const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d');
    x.drawImage(im, 0, 0); x.globalCompositeOperation = 'destination-in';
    x.save(); x.translate(AND.cx, AND.cy); x.rotate(AND.ang); x.scale(1, 0.62); const g = x.createRadialGradient(0, 0, AND.len * 0.32, 0, 0, AND.len * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-3000, -3000, 6000, 6000); x.restore();
    IM.andSoft = cv; }
  BOXES.push(...[tAnd, tBare - 0.2, tRest + 0.1, tWhole, tMil + 0.8, tModern + 0.4, tPacked + 0.2, tGuar - 0.4, tNewer, t10 - 0.2].map((x) => +x.toFixed(3)));
  const shots = [];

  // a real Andromeda photo rotated so the galaxy lies along `ang`, its long axis `lenPx` long on screen, centred at (x, y)
  function drawAnd(ctx, x, y, lenPx, ang, a = 1, mask = 0) {
    const s = lenPx / AND.len; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(ang - AND.ang); ctx.scale(s, s);
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(IM.andSoft, -AND.cx, -AND.cy); ctx.restore();
    if (mask > 0) { // hide the faint outskirts: leave only the bright core visible
      ctx.save(); const r0 = lenPx * 0.05, r1 = lenPx * lerp(0.9, 0.16, mask); const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(2,3,8,${0.97 * mask})`); ctx.fillStyle = g; ctx.translate(x, y); ctx.rotate(ang); ctx.scale(1, 0.42); ctx.translate(-x, -y);
      ctx.beginPath(); ctx.rect(x - W * 2, y - H * 3, W * 4, H * 6); ctx.fill(); ctx.restore(); }
  }
  // a real full-Moon photo as a disc of diameter d
  function drawMoon(ctx, x, y, d, a = 1) { if (a <= 0.01) return; const m = IM.moon; const k = d / (m.width * 0.78); ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, d / 2, 0, 7); ctx.clip(); ctx.drawImage(m, x - m.width / 2 * k, y - m.height / 2 * k, m.width * k, m.height * k); ctx.restore(); }
  // background star field (2D) for the photo-composite shots
  const r = E.rng(31); const BG = Array.from({ length: 900 }, () => [r() * W, r() * H, Math.pow(r(), 6) * 2.6 + 0.4, 0.3 + r() * 0.7]);
  const stars2d = (ctx, a = 1) => { ctx.save(); ctx.fillStyle = '#02030a'; ctx.fillRect(0, 0, W, H); for (const [x, y, s, b] of BG) { ctx.globalAlpha = a * b; ctx.fillStyle = '#e8eeff'; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); } ctx.restore(); };

  const yard = async (opt = {}) => {
    const Y = await K.backyard({ ra0: 14, dec0: 46, alt: 58, az: -0.1, roll: 0.25, glowDir: V(-0.5, 0, -0.85), mw: 0.85, ...opt });
    const S = K.namedStars(Y.C, CAS, { size: 11 }); Y.sky2.add(S);
    const and = K.fuzzSprite(Y.C, ...M31, { size: 17, stretch: 2.5, rot: 0.6, color: 'rgba(255,240,225,0.9)', mid: 'rgba(190,185,230,0.28)', op: 0.5, midAt: 0.4 }); Y.sky2.add(and);
    const andCore = K.fuzzSprite(Y.C, ...M31, { size: 5.5, stretch: 1.8, rot: 0.6, color: 'rgba(255,245,230,1)', mid: 'rgba(230,220,240,0.45)', op: 1.0, midAt: 0.3 }); Y.sky2.add(andCore);
    return { ...Y, S, and, andCore };
  };
  const scrP = (cam, sx, sy, d) => { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const v = new THREE.Vector3(sx / W * 2 - 1, -(sy / H * 2 - 1), 0.5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().add(v.multiplyScalar(d)); };
  const look = (c, Y, fov, target, y = 1.6) => { const p = V(0, Y.hf(0, 0) + y, 0); c.position.copy(p); c.fov = fov; c.updateProjectionMatrix(); c.lookAt(p.clone().add(target)); Y.follow(c); };

  // A. Hook: the real Andromeda photo with real full Moons to scale; then everything but the core fades away
  shots.push({ t0: 0, t1: tAnd - 0.15, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) {
      const k = ease(lt / dur); stars2d(ctx, 0.8);
      const cx = W / 2, cy = 760, L = lerp(820, 860, k), ang = -0.5;
      const mk = ramp(t, tMost + 0.3, tMost + 1.4);
      drawAnd(ctx, cx, cy, L, ang, 1, mk);
      const am = ramp(t, tSix - 0.2, tSix + 0.3) * (1 - mk);
      const d = L / 6, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux, off = 120;
      if (am > 0.01) { // the galaxy's length marked with six Moon-sized ticks, one real Moon to scale beside it
        const ax = cx - ux * L / 2 + nx * off, ay = cy - uy * L / 2 + ny * off, bx = cx + ux * L / 2 + nx * off, by = cy + uy * L / 2 + ny * off;
        ctx.save(); ctx.globalAlpha = am; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8;
        const pr = ease((t - tSix + 0.2) / 0.8); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, bx, pr), lerp(ay, by, pr)); ctx.stroke();
        for (let i = 0; i <= 6; i++) { if (i / 6 > pr + 1e-3) break; const px = lerp(ax, bx, i / 6), py = lerp(ay, by, i / 6); ctx.beginPath(); ctx.moveTo(px - nx * 16, py - ny * 16); ctx.lineTo(px + nx * 16, py + ny * 16); ctx.stroke(); }
        ctx.restore();
        const mx = lerp(ax, bx, 1 / 12) + nx * (d * 0.5 + 26), my = lerp(ay, by, 1 / 12) + ny * (d * 0.5 + 26);
        drawMoon(ctx, mx, my, d * (0.9 + 0.1 * easeOut((t - tMoon + 0.3) / 0.3)), am * ramp(t, tMoon - 0.3, tMoon));
        tag(ctx, 'full Moon (to scale)', mx + 210, my + 10, am * ramp(t, tMoon - 0.1, tMoon + 0.2), { size: 28 }); }
      bigText(ctx, '6X WIDER THAN THE MOON', W / 2, 1245, { size: 80, color: GOLD, alpha: ramp(t, tMoon - 0.1, tMoon + 0.15) * (1 - ramp(t, tMost + 0.2, tMost + 0.5)), pop: pop(t, tMoon - 0.1), glow: GLOW });
      bigText(ctx, 'YOU SEE THIS MUCH', W / 2, 1245, { size: 92, color: '#fff', alpha: ramp(t, tMost + 1.0, tMost + 1.3), pop: pop(t, tMost + 1.0) });
      credit(ctx, 'Real images · NASA · sizes to scale'); } }) });

  // B. The backyard: the smudge high in the evening sky
  shots.push({ t0: tAnd - 0.15, t1: tBut - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(60, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(64, 50, k), Y.C.dir(...M31).multiplyScalar(10).add(V(0, lerp(-3.0, -1.6, k), 0))); },
      overlay(ctx, lt, dur, t) {
        const p = K.projectSky(Y.C.dir(...M31), c);
        ring(ctx, p, 66 + 6 * Math.sin(t * 3), ramp(t, tFaint, tFaint + 0.3), GOLD, [10, 8]);
        tag(ctx, 'The Andromeda Galaxy', W / 2, 470, ramp(t, tAnd, tAnd + 0.3), { size: 44, pop: pop(t, tAnd) });
        tag(ctx, 'no telescope needed', W / 2, 590, ramp(t, tBare - 0.2, tBare + 0.1), { size: 32 });
        bigText(ctx, 'A FUZZY SMUDGE', W / 2, 1110, { size: 110, color: GOLD, alpha: ramp(t, tFaint, tFaint + 0.2), pop: pop(t, tFaint), glow: GLOW });
        if (t > tHigh) tag(ctx, 'high in the evening sky', p.x, p.y + 110, ramp(t, tHigh, tHigh + 0.3), { size: 30 });
        credit(ctx, 'Illustration'); } };
  } });

  // C. Zoom on the smudge: only the core is bright enough for our eyes; the rest is drawn as a faint dotted outline
  shots.push({ t0: tBut - 0.1, t1: tIf - 0.1, build: async () => {
    const Y = await yard(); const c = K.cam(12, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.8, 0.5, 0.4], exposure: 1.2,
      update(lt, dur) { look(c, Y, lerp(13, 9, ease(lt / dur)), Y.C.dir(...M31).multiplyScalar(10)); Y.and.material.opacity = 0.06; Y.andCore.material.opacity = 1; },
      overlay(ctx, lt, dur, t) {
        const pc = K.projectSky(Y.C.dir(...M31), c); const ppu = H / (2 * (K.SKY_R - 6) * Math.tan(c.fov * Math.PI / 360));
        const half = 3.1 / 2 * Math.PI / 180 * (K.SKY_R - 6) * ppu; const a = ramp(t, tRest, tRest + 0.5);
        ctx.save(); ctx.globalAlpha = a * 0.85; ctx.strokeStyle = 'rgba(190,205,255,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.ellipse(pc.x, pc.y, half, half * 0.32, -0.6, 0, 7); ctx.stroke(); ctx.restore();
        ring(ctx, pc, 70, ramp(t, tCenter - 0.2, tCenter + 0.2) * (1 - a * 0.6), GOLD);
        bigText(ctx, 'ONLY THE CORE', W / 2, 1110, { size: 112, color: GOLD, alpha: ramp(t, tCenter - 0.2, tCenter + 0.05), pop: pop(t, tCenter - 0.2), glow: GLOW });
        tag(ctx, 'the rest is too dim for our eyes', W / 2, 1225, ramp(t, tRest + 0.1, tRest + 0.4), { size: 34 });
        credit(ctx, 'Illustration'); } };
  } });

  // D. Reveal: the whole galaxy (real photo) fades in on the sky, then six real full Moons line up along it
  shots.push({ t0: tIf - 0.1, t1: tCraz - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) {
      const k = ease(lt / dur); stars2d(ctx, 0.85);
      const cx = W / 2, cy = 760, L = lerp(980, 1040, k), ang = -0.55;
      drawAnd(ctx, cx, cy, L, ang, 1, 1 - ramp(t, tWhole - 0.2, tWhole + 0.8));
      const ux = Math.cos(ang), uy = Math.sin(ang), d = L / 6, nx = -uy, ny = ux, off = d * 0.62 + 40;
      for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6 - 0.5; const ti = tSix2 + 0.1 + i * 0.16; drawMoon(ctx, cx + ux * f * L + nx * off, cy + uy * f * L + ny * off, d * 0.98 * (0.9 + 0.1 * easeOut((t - ti) / 0.3)), ramp(t, ti, ti + 0.2)); }
      tag(ctx, 'The whole Andromeda Galaxy', W / 2, 330, ramp(t, tWhole, tWhole + 0.3), { size: 42, sub: 'real image · NASA' });
      bigText(ctx, '~6 FULL MOONS', W / 2, 1200, { size: 112, color: GOLD, alpha: ramp(t, tSix2, tSix2 + 0.2), pop: pop(t, tSix2), glow: GLOW });
      credit(ctx, 'Real images · NASA · sizes to scale'); } }) });

  // E. 2.5 million light-years: a beam of light leaves Andromeda and crosses to the Milky Way
  shots.push({ t0: tCraz - 0.1, t1: tPacked - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(40, 0.1, 8000); scene.add(await E.starfield(5000, 0.3));
    const mw = galaxyPoints({ kind: 'spiral', N: 100000, R: 46, size: 0.5, seed: 11 }); mw.position.set(0, -150, 0); mw.rotation.set(0.9, 0, 0.2); scene.add(mw);
    const mg = galaxyGlow(46); mg.position.copy(mw.position); mg.rotation.copy(mw.rotation); scene.add(mg);
    const an = galaxyPoints({ kind: 'spiral', N: 120000, R: 58, size: 0.55, seed: 7 }); an.position.set(10, 160, -30); an.rotation.set(1.2, 0.3, -0.5); scene.add(an);
    const ag = galaxyGlow(58); ag.position.copy(an.position); ag.rotation.copy(an.rotation); scene.add(ag);
    const pulse = glowSprite(12, 'rgba(255,255,255,1)', 'rgba(255,230,160,0.6)'); scene.add(pulse);
    const trail = []; for (let i = 0; i < 24; i++) { const s = glowSprite(7 - i * 0.22, 'rgba(255,240,200,0.5)', 'rgba(255,200,120,0.1)'); scene.add(s); trail.push(s); }
    return { scene, camera: c, bloom: [0.8, 0.5, 0.5],
      update(lt, dur, t) { const k = ease(lt / dur); c.position.set(lerp(-50, 30, k), 0, lerp(570, 520, k)); c.lookAt(0, 5, 0); mw.rotation.y = 0.2 + lt * 0.02; an.rotation.y = lt * 0.015;
        const f = clamp((t - tLight) / (tModern - tLight + 0.6)); pulse.position.lerpVectors(an.position, mw.position, f); pulse.material.opacity = t > tLight ? 1 : 0;
        trail.forEach((s, i) => { s.position.lerpVectors(an.position, mw.position, Math.max(0, f - i * 0.006)); s.material.opacity = t > tLight ? 0.7 * (1 - i / 24) : 0; }); },
      overlay(ctx, lt, dur, t) {
        const pm = project(mw.position, c), pa = project(an.position, c);
        tag(ctx, 'Milky Way (us)', pm.x, pm.y + 120, ramp(t, tMil, tMil + 0.3), { size: 30 }); tag(ctx, 'Andromeda', pa.x, pa.y - 130, ramp(t, tMil, tMil + 0.3), { size: 30 });
        bigText(ctx, '2.5 MILLION', W / 2, 1090, { size: 120, color: GOLD, alpha: ramp(t, tMil + 0.3, tMil + 0.5) * (1 - ramp(t, tModern - 0.3, tModern)), pop: pop(t, tMil + 0.3), glow: GLOW });
        tag(ctx, 'light-years away', W / 2, 1210, ramp(t, tMil + 0.8, tMil + 1.1) * (1 - ramp(t, tModern - 0.3, tModern)), { size: 34 });
        bigText(ctx, 'BEFORE HUMANS', W / 2, 1090, { size: 116, color: GOLD, alpha: ramp(t, tModern, tModern + 0.2), pop: pop(t, tModern), glow: GLOW });
        tag(ctx, 'light left ~2.5 million years ago · our species: ~300,000 years', W / 2, 1210, ramp(t, tModern + 0.4, tModern + 0.7), { size: 26 });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // F. Packed: Hubble's panorama of Andromeda's disk, every dot a star
  shots.push({ t0: tPacked - 0.1, t1: tBest - 0.1, cut: true, build: async () => ({ ...blank(), bloom: [0, 0, 1],
    overlay(ctx, lt, dur, t) {
      const k = ease(lt / dur); const im = IM.pano;
      ctx.save(); ctx.filter = 'blur(30px) brightness(0.4)'; photo(im, ctx, 0.2, { z0: 1.1, z1: 1.1 }); ctx.restore();
      // the whole panorama as a sharp wide card with a slow push-in
      const z = lerp(1.0, 1.06, k), dw = 1040, dh = dw * im.height / im.width, x0 = (W - dw) / 2, y0 = 760 - dh / 2;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 40; E.roundRect(ctx, x0, y0, dw, dh, 22); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
      ctx.save(); ctx.filter = 'contrast(1.18) saturate(1.15)'; E.roundRect(ctx, x0, y0, dw, dh, 22); ctx.clip(); const sw = im.width / z, sh = im.height / z;
      ctx.drawImage(im, lerp(0, im.width - sw, 0.35), (im.height - sh) / 2, sw, sh, x0, y0, dw, dh); ctx.restore();
      ctx.save(); E.roundRect(ctx, x0, y0, dw, dh, 22); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
      tag(ctx, "Hubble's view of Andromeda's disk", W / 2, 400, ramp(t, tPacked + 0.2, tPacked + 0.5), { size: 38, sub: 'real image · NASA/ESA Hubble' });
      bigText(ctx, 'HUNDREDS OF BILLIONS', W / 2, 1120, { size: 84, color: GOLD, alpha: ramp(t, tHund, tHund + 0.2) * (1 - ramp(t, tTril - 0.2, tTril)), pop: pop(t, tHund), glow: GLOW });
      bigText(ctx, 'MAYBE A TRILLION', W / 2, 1120, { size: 104, color: GOLD, alpha: ramp(t, tTril - 0.1, tTril + 0.1), pop: pop(t, tTril - 0.1), glow: GLOW });
      credit(ctx, 'Real image · NASA, ESA, J. Dalcanton, B.F. Williams, L.C. Johnson (UW), PHAT team'); } }) });

  // G. Heading our way: the two galaxies drift toward each other; "crash?" then the 50/50 coin flip
  shots.push({ t0: tBest - 0.1, t1: tNewer - 0.1, build: async () => {
    const scene = new THREE.Scene(); const c = K.cam(42, 0.1, 8000); scene.add(await E.starfield(5000, 0.35));
    const mw = galaxyPoints({ kind: 'spiral', N: 110000, R: 46, size: 0.5, seed: 11 }); scene.add(mw); const mg = galaxyGlow(46); scene.add(mg);
    const an = galaxyPoints({ kind: 'spiral', N: 130000, R: 58, size: 0.55, seed: 7 }); scene.add(an); const ag = galaxyGlow(58); scene.add(ag);
    return { scene, camera: c, bloom: [0.8, 0.5, 0.5],
      update(lt, dur, t) { const k = ease(lt / dur);
        c.position.set(0, 0, 600); c.lookAt(0, 0, 0);
        const m0 = scrP(c, 250, 880, 600), a0 = scrP(c, 800, 420, 640), mid = m0.clone().lerp(a0, 0.5);
        mw.position.copy(m0.clone().lerp(mid, 0.28 * k)); an.position.copy(a0.clone().lerp(mid, 0.28 * k));
        mw.rotation.set(1.05, 0.2 + lt * 0.02, 0.3); an.rotation.set(1.25, lt * 0.015, -0.6);
        mg.position.copy(mw.position); mg.rotation.copy(mw.rotation); ag.position.copy(an.position); ag.rotation.copy(an.rotation); },
      overlay(ctx, lt, dur, t) {
        const pm = project(mw.position, c), pa = project(an.position, c);
        tag(ctx, 'Milky Way', pm.x, pm.y + 140, 1, { size: 30 }); tag(ctx, 'Andromeda', pa.x, pa.y - 150, 1, { size: 30 });
        const aw = ramp(t, tWay, tWay + 0.4); if (aw > 0) E.line(ctx, { x: pa.x - (pa.x - pm.x) * 0.22, y: pa.y - (pa.y - pm.y) * 0.22 }, { x: pa.x - (pa.x - pm.x) * 0.5, y: pa.y - (pa.y - pm.y) * 0.5 }, { color: GOLD, width: 7, alpha: aw, prog: ease((t - tWay) / 0.6) });
        bigText(ctx, 'HEADING OUR WAY', W / 2, 1110, { size: 104, color: GOLD, alpha: ramp(t, tWay, tWay + 0.2) * (1 - ramp(t, tCrash - 0.2, tCrash)), pop: pop(t, tWay), glow: GLOW });
        bigText(ctx, 'A CRASH?', W / 2, 1110, { size: 130, color: '#fff', alpha: ramp(t, tCrash, tCrash + 0.2), pop: pop(t, tCrash) });
        tag(ctx, 'for years: "basically guaranteed"', W / 2, 1230, ramp(t, tGuar - 0.4, tGuar - 0.1), { size: 32 });
        credit(ctx, 'Illustration · not to scale'); } };
  } });

  // H. The coin flip: a gold coin (Blender) spinning in the air with CRASH / MISS faces, galaxies glowing behind
  shots.push({ t0: tNewer - 0.1, t1: tSo - 0.1, build: async () => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0); const c = K.cam(34, 0.05, 8000);
    scene.add(await E.starfield(5000, 0.35));
    const mw = galaxyPoints({ kind: 'spiral', N: 90000, R: 46, size: 0.5, seed: 11 }); mw.position.set(-120, -70, -500); mw.rotation.set(1.05, 0.2, 0.3); scene.add(mw);
    const an = galaxyPoints({ kind: 'spiral', N: 100000, R: 58, size: 0.55, seed: 7 }); an.position.set(130, 110, -560); an.rotation.set(1.25, 0, -0.6); scene.add(an);
    const coin = await E.gltf('assets/coin_flip.glb'); const piv = new THREE.Group(); piv.add(coin); coin.rotation.x = Math.PI / 2; scene.add(piv);
    const keyDir = V(-0.5, 0.8, 0.6).normalize(); scene.environment = spaceEnv(keyDir, { fill: 0.6 }); scene.environmentIntensity = 1.3;
    coin.traverse((o) => { if (o.isMesh) { o.material.envMapIntensity = 1.6; } });
    const key = new THREE.DirectionalLight(0xfff0d8, 3.2); key.position.copy(keyDir).multiplyScalar(20); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fb8ff, 2.4); rim.position.set(6, -2, -8); scene.add(rim);
    scene.add(new THREE.HemisphereLight(0x8090c0, 0x1a1008, 0.35));
    const T0 = tNewer - 0.1;
    return { scene, camera: c, bloom: [0.55, 0.45, 0.82], exposure: 1.05,
      update(lt, dur, t) { c.position.set(0, 0, 9); c.lookAt(0, 0, 0);
        const base = scrP(c, W / 2, 760, 9); const up = clamp((t - tCoin + 0.4) / 2.2); const h = Math.sin(up * Math.PI) * 0.45;
        piv.position.copy(base).add(V(0, h, 0)); piv.rotation.set(lt * 4.2, 0.25 * Math.sin(lt * 0.7), 0.12); },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, '50/50', W / 2, 1110, { size: 170, color: GOLD, alpha: ramp(t, tCoin, tCoin + 0.2), pop: pop(t, tCoin), glow: GLOW });
        tag(ctx, 'newer research (Hubble + Gaia, 2025)', W / 2, 1230, ramp(t, tNewer, tNewer + 0.3) * (1 - ramp(t, t10 - 0.5, t10 - 0.25)), { size: 32 });
        tag(ctx, 'odds of a crash in the next 10 billion years', W / 2, 1230, ramp(t, t10 - 0.2, t10 + 0.1), { size: 30 });
        credit(ctx, 'Illustration'); } };
  } });

  // I. Ending: the backyard, the smudge ringed, way bigger than it looks
  shots.push({ t0: tSo - 0.1, t1: tEnd, build: async () => {
    const Y = await yard(); const c = K.cam(60, 0.1, 3000);
    return { scene: Y.scene, camera: c, bloom: [0.75, 0.45, 0.45], exposure: 1.15,
      update(lt, dur) { const k = ease(lt / dur); look(c, Y, lerp(50, 62, k), Y.C.dir(...M31).multiplyScalar(10).add(V(0, lerp(-1.8, -3.2, k), 0))); Y.and.material.opacity = 0.5; },
      overlay(ctx, lt, dur, t) { const p = K.projectSky(Y.C.dir(...M31), c); ring(ctx, p, 60, ramp(t, tSo + 0.2, tSo + 0.5), GOLD, [10, 8]);
        bigText(ctx, 'WAY BIGGER', W / 2, 1060, { size: 120, color: '#fff', alpha: ramp(t, tBig - 0.1, tBig + 0.1), pop: pop(t, tBig - 0.1) });
        bigText(ctx, 'THAN IT LOOKS', W / 2, 1180, { size: 110, color: GOLD, alpha: ramp(t, tBig + 0.4, tBig + 0.6), pop: pop(t, tBig + 0.4), glow: GLOW });
        credit(ctx, 'Illustration'); } };
  } });

  window.BOXES = BOXES;
  return { duration: tEnd, shots, captions: caps, hook: 'Andromeda is bigger\nthan the *full Moon*', xfade: 0.3 };
}
