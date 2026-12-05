import * as E from '../engine.js';
const { THREE, clamp, lerp, smooth } = E;
// Titan surface kit: hazy sky dome, dune terrain (analytic height so props plant exactly), methane lake, icy pebbles,
// rain, Dragonfly loader (Blender GLB) with spinning coaxial rotors and blur discs.

// ---------- noise ----------
function hash2(x, z) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), u), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), v); }
export function fbm(x, z, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 17.3, z * f - i * 9.1); a *= 0.5; f *= 2.03; } return s / (1 - Math.pow(0.5, o)); }

// ---------- Titan dunes: long linear dunes running east-west (along x) ----------
export function dunes({ seed = 1, spacing = 70, height = 11, lake = null, pad = null } = {}) {
  const f = (x, z) => {
    const warp = fbm(x * 0.0025 - seed, z * 0.006 + 3, 4) * 2.4;
    const ph = z / spacing + warp + fbm(x * 0.01 + seed, z * 0.01, 3) * 0.5;
    const tri = 1 - Math.abs(2 * (ph - Math.floor(ph)) - 1);
    let r = tri * tri * (3 - 2 * tri); r = Math.pow(r, 2.2);
    const amp = height * (0.25 + 0.95 * fbm(x * 0.004 + 7, z * 0.003 + seed, 3));
    let h = r * amp + (fbm(x * 0.02, z * 0.02, 4) - 0.5) * 1.8 + (fbm(x * 0.18, z * 0.18, 3) - 0.5) * 0.22;
    let wet = 0;
    if (pad) { const d = Math.hypot(x - pad[0], z - pad[1]); const k = smooth((d - pad[2]) / (pad[2] * 2.5)); h = lerp((fbm(x * 0.18, z * 0.18, 3) - 0.5) * 0.12 + (pad[3] ?? 0), h, k); r *= k; }
    if (lake) { const [cx, cz, R] = lake; const d = Math.hypot((x - cx) * 0.8, z - cz) + (fbm(x * 0.01, z * 0.01, 3) - 0.5) * R * 0.6; const k = smooth((R - d) / (R * 0.35)); h = lerp(h, -2.5, k); r *= 1 - k; wet = smooth((R * 1.15 - d) / (R * 0.25)); }
    return { h, r, wet };
  };
  f.h = (x, z) => f(x, z).h;
  return f;
}

let rippleTex = null, quiltTex = null, noiseTex = null;
function canvasNormal(size, hfn, strength = 2) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); const img = x.createImageData(size, size);
  const H = new Float32Array(size * size); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) H[j * size + i] = hfn(i / size, j / size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const hx = H[j * size + (i + 1) % size] - H[j * size + (i - 1 + size) % size], hz = H[((j + 1) % size) * size + i] - H[((j - 1 + size) % size) * size + i];
    const n = new THREE.Vector3(-hx * strength, -hz * strength, 1).normalize(); const k = (j * size + i) * 4;
    img.data[k] = (n.x * 0.5 + 0.5) * 255; img.data[k + 1] = (n.y * 0.5 + 0.5) * 255; img.data[k + 2] = (n.z * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// tileable noise using periodic lattice
function pnoise(u, v, P) { const x = u * P, z = v * P; const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const w = (a, b) => hash2(((a % P) + P) % P, ((b % P) + P) % P); const s = xf * xf * (3 - 2 * xf), t = zf * zf * (3 - 2 * zf); return lerp(lerp(w(xi, zi), w(xi + 1, zi), s), lerp(w(xi, zi + 1), w(xi + 1, zi + 1), s), t); }
export function ripples() {
  if (!rippleTex) rippleTex = canvasNormal(512, (u, v) => { const n = pnoise(u, v, 8) * 0.8 + pnoise(u, v, 32) * 0.25 + pnoise(u, v, 128) * 0.08; return Math.sin((v * 24 + n * 2.2) * Math.PI * 2) * 0.18 + n * 0.9; }, 6);
  return rippleTex;
}
export function quilt() {
  if (!quiltTex) quiltTex = canvasNormal(512, (u, v) => { const qu = Math.sin(u * Math.PI * 8), qv = Math.sin(v * Math.PI * 8); return (Math.abs(qu * qv)) ** 0.4 * 0.5 + pnoise(u, v, 64) * 0.18 + pnoise(u, v, 16) * 0.12; }, 5);
  return quiltTex;
}
export function grainNormal() {
  if (!noiseTex) noiseTex = canvasNormal(256, (u, v) => pnoise(u, v, 32) * 0.6 + pnoise(u, v, 128) * 0.3, 3);
  return noiseTex;
}

export function terrainMesh(f, { size = 600, seg = 260, cx = 0, cz = 0, rep = 90 } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const p = g.attributes.position; const col = new Float32Array(p.count * 3);
  const sand = [0.075, 0.048, 0.03], inter = [0.30, 0.19, 0.10], damp = [0.05, 0.032, 0.02];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); const { h, r, wet } = f(x, z); p.setY(i, h);
    const k = smooth((r - 0.08) / 0.4); const v = 0.8 + 0.4 * fbm(x * 0.05, z * 0.05, 3);
    let c = [0, 1, 2].map((j) => lerp(inter[j], sand[j], k) * v);
    if (wet > 0) c = c.map((q, j) => lerp(q, damp[j], wet));
    col.set(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / size * rep, p.getZ(i) / size * rep);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, normalMap: ripples(), normalScale: new THREE.Vector2(0.9, 0.9) });
  const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}

// ---------- Titan sky dome (hazy orange, soft sun smudge, faint cloud streaks) ----------
export function skyDome({ zen = [0.30, 0.12, 0.03], hor = [0.86, 0.46, 0.17], low = [0.5, 0.25, 0.09], sun = new THREE.Vector3(0.3, 0.5, -0.8), sunK = 0.35, clouds = 0.0 } = {}) {
  const uni = { zen: { value: new THREE.Vector3(...zen) }, hor: { value: new THREE.Vector3(...hor) }, low: { value: new THREE.Vector3(...low) }, sun: { value: sun.clone().normalize() }, sunK: { value: sunK }, clouds: { value: clouds }, t: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 zen, hor, low, sun; uniform float sunK, clouds, t; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fb(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
      void main(){ vec3 d = normalize(vW - cameraPosition); float y = d.y;
        vec3 c = y > 0. ? mix(hor, zen, pow(clamp(y,0.,1.), 0.55)) : mix(hor, low, clamp(-y*6.,0.,1.));
        float s = max(dot(d, normalize(sun)), 0.);
        c += vec3(1.0,0.78,0.5) * (pow(s, 6.) * 0.25 + pow(s, 40.) * 0.35 + pow(s, 400.) * 0.25) * sunK;
        if (clouds > 0. && y > 0.02) { vec2 p = d.xz / (y + 0.08) * 1.6; p.x += t*0.02; float cl = fb(p * vec2(0.5, 1.4)); cl = smoothstep(0.42, 0.72, cl) * smoothstep(0.02, 0.2, y); float sh = fb(p * vec2(0.5,1.4) + vec2(0.07, 0.05));
          vec3 cc = mix(vec3(1.0,0.72,0.42), vec3(0.45,0.25,0.12), smoothstep(0.45, 0.75, sh)); c = mix(c, cc, cl * clouds * 0.75);
        }
        gl_FragColor = vec4(c, 1.); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), m); mesh.renderOrder = -20; mesh.userData.uni = uni; mesh.frustumCulled = false; return mesh;
}

export function titanEnv(sky) {
  const pm = new THREE.PMREMGenerator(E.renderer);
  const es = new THREE.Scene(); const s2 = new THREE.Mesh(sky.geometry, sky.material); es.add(s2);
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 32), new THREE.MeshBasicMaterial({ color: 0x2a1a0e })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -5; es.add(gnd);
  const t = pm.fromScene(es, 0.02, 0.1, 2000).texture; pm.dispose(); return t;
}

// Titan surface scene: sky, fog, lights, terrain, env reflections.
export function titanScene(f, { fog = 0.0085, size = 700, seg = 280, cx = 0, cz = 0, sun = new THREE.Vector3(0.35, 0.55, -0.75), sunK = 0.35, clouds = 0, hazeCol = 0xc0702e, key = 1.5, hemi = 1.1, shadowBox = 12, shadowAt = new THREE.Vector3() } = {}) {
  const scene = new THREE.Scene();
  const sky = skyDome({ sun, sunK, clouds }); scene.add(sky);
  scene.fog = new THREE.FogExp2(hazeCol, fog);
  scene.environment = titanEnv(sky); scene.environmentIntensity = 0.85;
  const ground = terrainMesh(f, { size, seg, cx, cz }); scene.add(ground);
  const dl = new THREE.DirectionalLight(0xffb070, key); dl.position.copy(sun).normalize().multiplyScalar(60).add(shadowAt); dl.target.position.copy(shadowAt);
  dl.castShadow = true; dl.shadow.mapSize.set(2048, 2048); Object.assign(dl.shadow.camera, { left: -shadowBox, right: shadowBox, top: shadowBox, bottom: -shadowBox, near: 1, far: 200 }); dl.shadow.bias = -0.0004; dl.shadow.radius = 6;
  scene.add(dl, dl.target);
  scene.add(new THREE.HemisphereLight(0xff9c50, 0x2a160a, hemi));
  return { scene, sky, ground, dl };
}

// icy pebbles (rounded water-ice cobbles, like Huygens saw)
export function pebbles(f, { n = 260, cx = 0, cz = 0, R = 9, seed = 5, skip = null } = {}) {
  const r = E.rng(seed); const geo = new THREE.IcosahedronGeometry(1, 3);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const k = 1 + (vnoise(v.x * 2 + 9, v.y * 2 + v.z * 3) - 0.5) * 0.25; p.setXYZ(i, v.x * k, v.y * k, v.z * k); } geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xc9b496, roughness: 0.45, metalness: 0, normalMap: grainNormal(), normalScale: new THREE.Vector2(0.4, 0.4) });
  const im = new THREE.InstancedMesh(geo, m, n); const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3();
  const c = new THREE.Color(); let k = 0;
  for (let i = 0; i < n * 3 && k < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R; const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (skip && Math.abs(x - skip[0]) < skip[2] && Math.abs(z - skip[1]) < skip[3]) continue;
    const sz = 0.025 + Math.pow(r(), 3) * 0.13; s.set(sz * (0.9 + r() * 0.4), sz * (0.55 + r() * 0.3), sz * (0.9 + r() * 0.4));
    q.setFromEuler(new THREE.Euler(r() * 0.4, r() * 6, r() * 0.4)); pos.set(x, f.h(x, z) + s.y * 0.45, z);
    M4.compose(pos, q, s); im.setMatrixAt(k, M4); const g = 0.75 + r() * 0.35; im.setColorAt(k, c.setRGB(g, g * 0.95, g * 0.86)); k++;
  }
  im.count = k; im.castShadow = true; im.receiveShadow = true; return im;
}

// methane lake surface (dark, glassy, reflects the haze)
export function lake(y = -0.35, size = 2000) {
  const n = canvasNormal(512, (u, v) => pnoise(u, v, 16) * 0.5 + pnoise(u, v, 64) * 0.25 + pnoise(u, v, 4) * 0.6, 1.5);
  n.repeat.set(160, 160);
  const m = new THREE.MeshPhysicalMaterial({ color: 0x0a0503, roughness: 0.08, metalness: 0.0, normalMap: n, normalScale: new THREE.Vector2(0.2, 0.2), envMapIntensity: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.08 });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); w.rotation.x = -Math.PI / 2; w.position.y = y; w.receiveShadow = true; return w;
}

// slow, fat methane rain streaks
export function rain({ n = 3000, R = 40, top = 30, color = 0xffe6c8, opacity = 0.35 } = {}) {
  const r = E.rng(3); const seeds = Array.from({ length: n }, () => [r(), r(), r()]);
  const pos = new Float32Array(n * 6); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const ls = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); ls.frustumCulled = false;
  ls.userData.update = (t, c) => {
    for (let i = 0; i < n; i++) { const [a, b, d] = seeds[i]; const x = c.x + (a - 0.5) * R * 2, z = c.z + (b - 0.5) * R * 2; const y = top - ((d * top + t * 2.2 * (0.8 + a * 0.4)) % top); const L = 0.9;
      pos.set([x, y, z, x + 0.06, y + L, z], i * 6); }
    g.attributes.position.needsUpdate = true;
  };
  return ls;
}

// ---------- Dragonfly ----------
const gl = {};
export async function getGltf(p) { if (!gl[p]) gl[p] = await E.gltf(p); return gl[p].clone(true); }
function blurTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128);
  for (let i = 0; i < 2; i++) { x.rotate(Math.PI); const g = x.createConicGradient(0, 0, 0); g.addColorStop(0, 'rgba(40,40,44,0.9)'); g.addColorStop(0.18, 'rgba(40,40,44,0.0)'); g.addColorStop(1, 'rgba(40,40,44,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 128, 0, Math.PI * 2); x.fill(); }
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(0, 0, 14, 0, Math.PI * 2); x.fill();
  const rg = x.createRadialGradient(0, 0, 100, 0, 0, 128); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.6)'); x.fillStyle = rg; x.beginPath(); x.arc(0, 0, 128, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export async function dragonfly() {
  const g = await getGltf('assets/dragonfly.glb');
  const rotors = []; const bt = blurTex();
  g.traverse((o) => {
    if (/^rotor_[UL]\d$/.test(o.name)) rotors.push(o);
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true; const m = o.material; m.envMapIntensity = 1.0;
      if (/mli|gold/.test(m.name) && !m.normalMap) { m.normalMap = quilt(); m.normalScale = new THREE.Vector2(0.35, 0.35); }
      if (/panel|titanium|hub|mmrtg|carbon|blade/.test(m.name) && !m.normalMap) { m.normalMap = grainNormal(); m.normalScale = new THREE.Vector2(0.12, 0.12); }
    }
  });
  const discs = rotors.map((r) => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.675, 64), new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); d.rotation.x = -Math.PI / 2; r.parent.add(d); d.position.copy(r.position); return d; });
  const grp = new THREE.Group(); grp.add(g);
  grp.userData.spin = (t, speed = 1) => {
    rotors.forEach((r, i) => { const up = r.name[6] === 'U'; const ph = i * 0.7; r.rotation.y = (up ? 1 : -1) * (speed > 0.5 ? (t * 47.3 + ph) : (t * speed * 30 + ph)); });
    discs.forEach((d) => { d.material.opacity = clamp((speed - 0.4) / 0.6) * 0.55; d.rotation.z = t * 13; });
  };
  return grp;
}

// tan dust kicked up by the rotor downwash
export function dust({ n = 900, color = 0xb88a5a } = {}) {
  const r = E.rng(9); const seeds = Array.from({ length: n }, () => [r(), r(), r()]);
  const pos = new Float32Array(n * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const m = new THREE.PointsMaterial({ color, map: new THREE.CanvasTexture(c), size: 0.9, transparent: true, opacity: 0, depthWrite: false });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  pts.userData.update = (t, center, groundY, k) => {
    m.opacity = 0.32 * k;
    for (let i = 0; i < n; i++) { const [a, b, d] = seeds[i]; const life = (b + t * 0.35) % 1; const ang = a * Math.PI * 2 + life * 0.6; const rad = 1.2 + life * 9 * (0.6 + d * 0.6);
      pos.set([center.x + Math.cos(ang) * rad, groundY(center.x + Math.cos(ang) * rad, center.z + Math.sin(ang) * rad) + 0.1 + Math.sin(life * Math.PI) * (0.6 + d * 1.6), center.z + Math.sin(ang) * rad], i * 3); }
    g.attributes.position.needsUpdate = true;
  };
  return pts;
}
