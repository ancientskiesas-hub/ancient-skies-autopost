// The Longest Night (long-form, 16:9) kit: grassy dusk/dawn land, Newgrange (outside + inside with the solstice beam),
// Stonehenge, Maeshowe, Durrington Walls feast, globe call-outs, 2D chart helpers. Blender props: blender_solstice.py.
import * as E from '../engine16.js';
import { glowSprite, spaceEnv } from './bh_kit.js';
import * as WK from './winter_kit.js';
const { THREE, clamp, lerp, ease, easeOut, ramp, smooth, label, bigText, project } = E;
export const W = E.W, H = E.H, GOLD = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const deg = Math.PI / 180;
export const tag = (ctx, s, x, y, a, opt = {}) => label(ctx, s, x, y, { size: 38, alpha: a, ...opt });
export const pop = (t, t0, d = 0.3) => 0.88 + 0.12 * easeOut((t - t0) / d);
export const fadeIn = (t, t0, d = 0.3) => ramp(t, t0, t0 + d);
export const win = (t, a, b, d = 0.3) => ramp(t, a, a + d) * (1 - ramp(t, b - d, b));
export const cam = (fov = 40, near = 0.1, far = 20000) => new THREE.PerspectiveCamera(fov, W / H, near, far);
export function note(ctx, s, a = 1) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.8; ctx.font = '600 20px Inter'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, 36, H - 26); ctx.restore(); }
export function credit(ctx, s, a = 1) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a * 0.85; ctx.font = '600 20px Inter'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8; ctx.fillText(s, W - 36, H - 26); ctx.restore(); }
export const big = (ctx, s, t, t0, { y = 300, size = 110, color = GOLD, until = 1e9, x = W / 2 } = {}) => bigText(ctx, s, x, y, { size, color, alpha: ramp(t, t0, t0 + 0.2) * (1 - ramp(t, until - 0.25, until)), pop: pop(t, t0), glow: color === GOLD ? GLOW : null });
export function cover(ctx, im, k, { z0 = 1.0, z1 = 1.12, fx = 0.5, fy = 0.5, x0 = 0.5, y0 = 0.5 } = {}) {
  const z = lerp(z0, z1, k); const s = Math.max(W / im.width, H / im.height) * z; const dw = im.width * s, dh = im.height * s;
  const cx = lerp(x0, fx, k), cy = lerp(y0, fy, k); let x = W / 2 - cx * dw, y = H / 2 - cy * dh; x = clamp(x, W - dw, 0); y = clamp(y, H - dh, 0); ctx.drawImage(im, x, y, dw, dh);
}
export function card(ctx, x, y, w, h, a = 1) { if (a <= 0.01) return; ctx.save(); ctx.globalAlpha = a; E.roundRect(ctx, x, y, w, h, 22); ctx.fillStyle = 'rgba(8,10,28,0.8)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.stroke(); ctx.restore(); }
export const memo = (fn) => { let p = null; return () => (p ||= fn()); };

// ---------- grassy land under a dawn / dusk sky ----------
const GRASS = `
  float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x), mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x), f.y); }`;
export function grassMat({ base = 0x4f6b2a, frost = 0.0, dry = 0.35 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: base, roughness: 0.95 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWp = (modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = GRASS + 'varying vec3 vWp;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 q = vWp.xz; float a = gn(q*0.02), b = gn(q*0.25), c = gn(q*3.0), d = gn(q*17.0);
          diffuseColor.rgb *= 0.7 + 0.35*a + 0.18*b + 0.12*c + 0.1*d;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42,0.38,0.2)*(0.8+0.4*b), smoothstep(0.5,0.85,gn(q*0.05+4.0))*${dry.toFixed(2)});
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82,0.86,0.9), ${frost.toFixed(2)} * smoothstep(0.3,0.9,gn(q*0.6)+0.3*d)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 q1 = vWp.xz * 5.0; float hh = gn(q1)*0.5 + gn(q1*2.7)*0.3 + gn(q1*9.0)*0.2;
          vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh);
          vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2);
          normal = normalize(abs(det) * normal - grad * 0.35); }`);
  };
  return m;
}
export function hills(size = 3000, seg = 300, { height = 6, far = 60, seed = 3 } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  const r = E.rng(seed); const ph = [r() * 9, r() * 9, r() * 9, r() * 9];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const d = Math.hypot(x, z);
    const y = Math.sin(x * 0.004 + ph[0]) * Math.cos(z * 0.005 + ph[1]) * height + Math.sin(x * 0.013 + ph[2]) * Math.sin(z * 0.011 + ph[3]) * height * 0.35 + smooth((d - 300) / 900) * far * (0.5 + 0.5 * Math.sin(x * 0.002 + z * 0.0013));
    p.setY(i, y * smooth((d - 40) / 160)); }
  g.computeVertexNormals(); return g;
}
// sun direction from elevation/azimuth in degrees (az 0 = -Z, 90 = +X)
export const sunDirOf = (elev, az) => V(Math.sin(az * deg) * Math.cos(elev * deg), Math.sin(elev * deg), -Math.cos(az * deg) * Math.cos(elev * deg));
export async function land({ elev = 2, az = 0, frost = 0.06, exposure = 0.95, fog = 0.0016, night = 0, hor = [0.98, 0.55, 0.28], zen = [0.08, 0.13, 0.32], stars = 0 } = {}) {
  const scene = new THREE.Scene(); const sunD = sunDirOf(elev, az);
  const sky = WK.duskSky({ sunDir: sunD, zen: zen.map((v) => v * (1 - night * 0.8)), hor: hor.map((v) => v * (1 - night * 0.85)), away: [0.36 * (1 - night * 0.8), 0.32 * (1 - night * 0.8), 0.46 * (1 - night * 0.7)], clouds: 0.5, stars }); scene.add(sky);
  const ground = new THREE.Mesh(hills(), grassMat({ frost })); ground.receiveShadow = true; scene.add(ground);
  const sun = new THREE.DirectionalLight(0xffb070, 4.2 * (1 - night)); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -80; sc.right = sc.top = 80; sc.near = 1; sc.far = 1200; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  sun.position.copy(sunD).multiplyScalar(500); scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0x8fa0d8, 0x4a3a28, 0.9 * (1 - night * 0.7) + 0.08));
  const disk = E.sunSprite(70, 0xffd8a0); disk.material.fog = false; disk.position.copy(sunD).multiplyScalar(3800); disk.visible = night < 0.5; scene.add(disk);
  scene.fog = new THREE.FogExp2(0x9a7f78, fog);
  scene.environment = spaceEnv(sunD, { fill: 0.5, renderer: E.renderer }); scene.environmentIntensity = 0.5;
  const ray = new THREE.Raycaster(); const hy = (x, z) => { ray.set(V(x, 500, z), V(0, -1, 0)); const h = ray.intersectObject(ground, false)[0]; return h ? h.point.y : 0; };
  return { scene, sky, ground, sun, sunD, disk, hy, exposure, follow(c) { sky.position.copy(c.position); } };
}
const STONE = `
  float sh3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float sn3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(sh3(i),sh3(i+vec3(1,0,0)),f.x), mix(sh3(i+vec3(0,1,0)),sh3(i+vec3(1,1,0)),f.x), f.y), mix(mix(sh3(i+vec3(0,0,1)),sh3(i+vec3(1,0,1)),f.x), mix(sh3(i+vec3(0,1,1)),sh3(i+vec3(1,1,1)),f.x), f.y), f.z); }`;
export function stoneify(m, { scale = 1.0, bumpK = 0.5, lichen = 0.25, quartz = false } = {}) {
  m.roughness = quartz ? 0.6 : 0.9; m.metalness = 0;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vSP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vSP = (modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = STONE + 'varying vec3 vSP;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 q = vSP * ${(1.2 * scale).toFixed(3)}; float a = sn3(q*0.6), b = sn3(q*2.3), c = sn3(q*8.0), d = sn3(q*25.0);
          diffuseColor.rgb *= 0.62 + 0.3*a + 0.18*b + 0.12*c + 0.08*d;
          ${quartz ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16,0.16,0.17), smoothstep(0.72,0.8,sn3(q*3.1+7.0))*0.9);' : ''}
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5,0.52,0.32)*(0.7+0.5*b), smoothstep(0.6,0.85,sn3(q*1.4+3.0))*${lichen.toFixed(2)});
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85,0.82,0.62), smoothstep(0.8,0.9,sn3(q*4.0+11.0))*${(lichen * 0.8).toFixed(2)}); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q1 = vSP * ${(3.0 * scale).toFixed(3)}; float hh = sn3(q1)*0.45 + sn3(q1*2.3+1.7)*0.28 + sn3(q1*6.1+4.1)*0.17 + sn3(q1*17.0)*0.1;
          vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh);
          vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx); float det = dot(dpdx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2);
          normal = normalize(abs(det) * normal - grad * ${bumpK.toFixed(3)}); }`);
  };
  return m;
}
export async function glbIn(path, { shadows = true } = {}) { const g = await E.gltf(path); const done = new Set();
  g.traverse((o) => { if (!o.isMesh) return; o.castShadow = shadows; o.receiveShadow = true; const m = o.material, n = m.name || ''; if (done.has(m)) return; done.add(m);
    if (/quartz/.test(n)) { m.color.setRGB(0.66, 0.66, 0.64); stoneify(m, { quartz: true, lichen: 0.05, bumpK: 0.25 }); }
    else if (/granite/.test(n)) stoneify(m, { lichen: 0.0 });
    else if (/ngp_/.test(n)) stoneify(m, { lichen: 0.04, bumpK: 0.12, scale: 0.8 });
    else if (/stone|kerb|sarsen|blue|carved/.test(n)) stoneify(m, { lichen: /sarsen|kerb/.test(n) ? 0.35 : 0.1 });
    else if (/wood/.test(n)) stoneify(m, { lichen: 0.0, bumpK: 0.3, scale: 2.0 }); });
  return g; }

// ---------- Newgrange (outside) at the solstice dawn: sun rising to the south-east, mound facing it ----------
export async function newgrangeOut({ elev = 1.2, night = 0 } = {}) {
  const L = await land({ elev, az: 180, frost: 0.08, night, hor: [1.0, 0.6, 0.3] });
  const g = await glbIn('assets/ng_mound.glb'); g.position.set(0, L.hy(0, 0) - 0.3, 0); L.scene.add(g);   // entrance faces +Z after export (Blender -Y)
  g.traverse((o) => { if (o.isMesh && /grass/.test(o.material.name)) { const gm = grassMat({ frost: 0.08, base: 0x46612a }); o.material = gm; } });
  L.sun.target.position.set(0, 0, 30);
  return { ...L, g };
}
// ---------- Newgrange inside: passage + chamber, the solstice beam ----------
export async function newgrangeIn() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const g = await glbIn('assets/ng_passage.glb'); scene.add(g);   // passage from z=0 (entrance) to z=+19 after export? (Blender -Y -> three +Z)
  scene.add(new THREE.AmbientLight(0x2a2018, 0.35)); const fillL = new THREE.PointLight(0xffb070, 1.5, 14, 2); fillL.position.set(0, 2.6, 20.5); scene.add(fillL);
  // the beam: a warm spot light from the roof box + visible shaft
  const spot = new THREE.SpotLight(0xffc27a, 0, 40, 0.09, 0.4, 1.2); spot.position.set(0, 3.2, -1.5); spot.target.position.set(0, 1.9, 21.5); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); scene.add(spot, spot.target);
  const shaftM = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, len: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float k, len; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); } void main(){ float l = 1.0 - vU.y; float a = smoothstep(len, len - 0.08, l) * (0.55 + 0.45*(1.0-l)) * (0.85 + 0.15*h(floor(vU*vec2(60.,200.)))); gl_FragColor = vec4(vec3(1.0,0.74,0.42)*a*k*0.35, a*k*0.35); }' });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.45, 23, 24, 1, true), shaftM); shaft.position.set(0, 2.6, 9.8); shaft.rotation.x = Math.PI / 2 + 0.06; scene.add(shaft);
  const pool = new THREE.PointLight(0xffb060, 0, 6, 2); pool.position.set(0, 2.3, 21); scene.add(pool);
  const dust = (() => { const N = 900, pos = new Float32Array(N * 3), r = E.rng(4); for (let i = 0; i < N; i++) { const z = r() * 22; const rr = 0.1 + z * 0.015; const a = r() * 6.28; pos[i * 3] = Math.cos(a) * rr * r(); pos[i * 3 + 1] = 3.1 - z * 0.06 + Math.sin(a) * rr * r(); pos[i * 3 + 2] = z - 1; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.02, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); })();
  scene.add(dust);
  const torch = new THREE.PointLight(0xffd0a0, 0, 10, 2); scene.add(torch);
  return { scene, g, spot, shaftM, pool, dust, torch,
    beam(k, len = 1) { spot.intensity = 90 * k; shaftM.uniforms.k.value = k; shaftM.uniforms.len.value = len; pool.intensity = 4 * k * len; dust.material.opacity = 0.7 * k; } };
}
// ---------- Stonehenge at the winter-solstice sunset ----------
export async function stonehengeSet({ elev = 1.5, az = 233 - 180, night = 0 } = {}) {
  const L = await land({ elev, az, frost: 0.02, night });
  const g = await glbIn('assets/stonehenge.glb'); g.position.set(0, L.hy(0, 0) - 0.2, 0); g.rotation.y = Math.PI; L.scene.add(g);
  return { ...L, g };
}
export async function maeshoweSet({ elev = 1.0, az = 40 } = {}) {
  const L = await land({ elev, az, frost: 0.05, hor: [0.95, 0.5, 0.3] });
  const g = await glbIn('assets/maeshowe.glb'); g.position.set(0, L.hy(0, 0) - 0.4, 0); L.scene.add(g);
  g.traverse((o) => { if (o.isMesh && /grass/.test(o.material.name)) o.material = grassMat({ frost: 0.05, base: 0x4c6630, dry: 0.6 }); });
  return { ...L, g };
}
// Durrington Walls: timber circle + a crowd of pigs + fires at winter dusk
export async function durrington({ pigs = 46 } = {}) {
  const L = await land({ elev: 0.8, az: 50, frost: 0.03, night: 0.25 });
  const tb = await glbIn('assets/timber.glb'); tb.position.set(0, L.hy(0, 0) - 0.3, 0); L.scene.add(tb);
  const src = await E.gltf('assets/pig.glb'); const r = E.rng(6); const pg = [];
  for (let i = 0; i < pigs; i++) { const p = src.clone(true); const a = r() * 6.28, d = 24 + r() * 22; const x = Math.cos(a) * d, z = Math.sin(a) * d; p.position.set(x, L.hy(x, z), z); p.rotation.y = r() * 6.28; p.scale.setScalar(0.9 + r() * 0.3); p.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); L.scene.add(p); pg.push(p); }
  const fires = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + 0.3, d = 30 + (i % 2) * 8; const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const f = new THREE.PointLight(0xff8a3a, 40, 30, 2); f.position.set(x, L.hy(x, z) + 1.2, z); L.scene.add(f); const s = glowSprite(3.2, 'rgba(255,230,160,1)', 'rgba(255,110,30,0.5)'); s.position.copy(f.position); L.scene.add(s); fires.push({ f, s }); }
  return { ...L, tb, pg, fires, flicker(t) { fires.forEach((o, i) => { const k = 0.8 + 0.2 * Math.sin(t * 13 + i * 2) * Math.sin(t * 7.3 + i); o.f.intensity = 40 * k; o.s.scale.setScalar(3.2 * (0.9 + 0.15 * k)); }); } };
}
// globe call-out (lat, lon in degrees)
export function llv(lat, lon, r = 1) { const la = lat * deg, lo = lon * deg; return V(Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, -Math.cos(la) * Math.sin(lo) * r); }
