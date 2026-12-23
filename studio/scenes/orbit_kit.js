import * as E from '../engine.js';
const { THREE } = E;
// The Moon's surface seen from low orbit: a displaced, curved 1,600 km patch (moon_terrain.py) with baked long shadows.
// S = scene units per km; the point under the origin is `alt` km below it. Sun comes from +X, 16 deg up (turn the group to aim it).
let HM = null;
async function heights() {
  if (HM) return HM; const im = await E.img('tex/lunar_orbit_h.png'); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, im.width, im.height).data, n = im.width, a = new Float32Array(n * n); for (let i = 0; i < n * n; i++) a[i] = ((d[i * 4] << 8 | d[i * 4 + 1]) / 65535 * 24000 - 12000) / 1000; HM = { a, n }; return HM;
}
export const SUN = new THREE.Vector3(Math.cos(16 * Math.PI / 180), Math.sin(16 * Math.PI / 180), 0);
export async function lunarSurface({ S = 10, alt = 110, seg = 900, relief = 1.0, gain = 1.0 } = {}) {
  const { a, n } = await heights(), KM = 1600, R = 1737.4; const g = new THREE.PlaneGeometry(KM * S, KM * S, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / S, z = p.getZ(i) / S; const u = Math.min(n - 1, Math.max(0, Math.round((x / KM + .5) * (n - 1)))), v = Math.min(n - 1, Math.max(0, Math.round((z / KM + .5) * (n - 1)))); const d2 = x * x + z * z; p.setY(i, (a[v * n + u] * relief - d2 / (2 * R) - alt) * S); }
  const T = (f, rep) => E.tex('tex/' + f, { srgb: false, ...(rep ? { repeat: [1, 1] } : {}) });
  const [N, C, Sh, DN, DC] = await Promise.all([T('lunar_orbit_n.jpg'), T('lunar_orbit_c.jpg'), T('lunar_orbit_s.jpg'), T('lunar_detail_n.jpg', 1), T('lunar_detail_c.jpg', 1)]);
  for (const t of [N, C, Sh, DN, DC]) t.anisotropy = 16;
  const uni = { N: { value: N }, C: { value: C }, Sh: { value: Sh }, DN: { value: DN }, DC: { value: DC }, sun: { value: SUN.clone() }, gain: { value: gain }, S: { value: S }, inv: { value: new THREE.Matrix4() } };
  const m = new THREE.ShaderMaterial({ uniforms: uni,
    vertexShader: `varying vec2 vU; varying vec3 vP; void main(){ vU = vec2(uv.x, uv.y); vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D N, C, Sh, DN, DC; uniform vec3 sun; uniform float gain, S; uniform mat4 inv; varying vec2 vU; varying vec3 vP;
      vec3 nm(sampler2D t, vec2 u){ return texture2D(t, u).xyz*2.-1.; }
      void main(){ vec3 a = nm(N, vU); vec2 q = vP.xz/S; vec2 q2 = mat2(.8,.6,-.6,.8)*q;
        vec3 cam = (inv*vec4(cameraPosition,1.)).xyz; float dist = length(cam-vP)/S;
        vec3 d1 = nm(DN, q/90.), d2 = nm(DN, q2/31.); d1.y = -d1.y; d2.xy = vec2(d2.x, -d2.y)*mat2(.8,.6,-.6,.8); float k1 = .75*exp(-dist/700.), k2 = .5*exp(-dist/220.);
        vec2 nxz = a.xy/max(a.z,.2)*1.0 + d1.xy*k1 + d2.xy*k2; vec3 n = normalize(vec3(nxz.x, 1., nxz.y));
        n = normalize(n + vec3(vP.x, 0., vP.z)/S/1737.4);
        vec3 v = normalize(cam - vP); float m0 = max(dot(n, sun), 0.), m = max(dot(n, v), .05);
        float ls = m0/(m0 + m) * 1.25 + m0*.55; float al = texture2D(C, vU).r * mix(1., texture2D(DC, q/90.).r*2., .55) * mix(1., texture2D(DC, q2/31.).r*2., .35*exp(-dist/300.));
        float sh = mix(.035, 1., texture2D(Sh, vU).r); float I = ls*sh*pow(al*1.05, 1.7)*.62 + .003;
        gl_FragColor = vec4(vec3(1.0,.93,.84)*I*gain, 1.); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; const grp = new THREE.Group(); grp.add(mesh); mesh.onBeforeRender = () => { uni.inv.value.copy(mesh.matrixWorld).invert(); };
  grp.userData = { uni, mesh }; return grp;
}

// Earth with a separate cloud deck (Solar System Scope clouds, CC BY 4.0) that casts soft shade; drawn like the Apollo photos: blue, white and half lit
export async function cloudyEarth({ radius = 1, sun = new THREE.Vector3(1, .3, .5), cloud = 1.0, night = 0.25 } = {}) {
  const e = await E.earth({ radius, hi: true }), u = e.userData.uni; u.sunDir.value.copy(sun).normalize(); u.nightBoost.value = night;
  const fs = e.userData.mesh.material; fs.fragmentShader = fs.fragmentShader.replace('*sp*0.18', '*sp*0.03').replace('pow(max(dot(N,Hh),0.0), 200.0)', 'pow(max(dot(N,Hh),0.0), 60.0)').replace('col = pow(col, vec3(2.2));', 'col = pow(col, vec3(2.2)); col = mix(col, vec3(dot(col, vec3(.3,.6,.1)))*vec3(.75,1.,1.45), .38);'); fs.needsUpdate = true;
  const t = await E.tex('tex/earth_clouds.jpg', { srgb: false }); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: t }, sunDir: u.sunDir, k: { value: cloud } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D t; uniform vec3 sunDir; uniform float k; varying vec2 vUv; varying vec3 vN; void main(){ float c = texture2D(t, vUv).r; vec3 s = normalize(sunDir); float d = dot(normalize(vN), s); float e = texture2D(t, vUv+vec2(.0016,.0012)).r; float rel = 1. + (c-e)*1.2;
      float a = smoothstep(.06, .75, c)*k; vec3 col = vec3(1.,.99,.97)*pow(max(d,0.),.75)*rel; float w = smoothstep(-.1,.1,d); col = mix(vec3(.006,.008,.014), col, w); gl_FragColor = vec4(col, a*mix(.55,1.,w)); }` });
  const c = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.004, 192, 128), m); e.add(c); e.userData.clouds = c; return e;
}
