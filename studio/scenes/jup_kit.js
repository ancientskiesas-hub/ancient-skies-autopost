import * as E from '../engine.js';
import * as K from './dec7_kit.js';
const { THREE, clamp, lerp } = E;
const { V } = K;
// Shared helpers for the Dec 16 Jupiter / Saturn Shorts: a Jupiter whose moons cast real (ray-tested) shadows on the cloud tops,
// lit moons, and a ringed Saturn.

// Jupiter: texture + Lambert/limb darkening + analytic moon umbra/penumbra (ray from cloud top toward the Sun hits a moon sphere)
export async function jupiter(radius = 10, { L = V(0.6, 0.15, 0.8).normalize(), shift = 0.0 } = {}) {
  const map = await E.tex('tex/jupiter.jpg'); map.anisotropy = 8;
  const uni = { map: { value: map }, L: { value: L.clone() }, rot: { value: 0 }, m1: { value: new THREE.Vector4(0, 0, 0, 0) }, m2: { value: new THREE.Vector4(0, 0, 0, 0) },
    amb: { value: 0.02 }, gain: { value: 1.25 }, pen: { value: 0.18 } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 L; uniform float rot, amb, gain, pen; uniform vec4 m1, m2; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      float umbra(vec4 m, vec3 P, vec3 Ld){ if(m.w <= 0.0) return 1.0; vec3 toM = m.xyz - P; float a = dot(toM, Ld); if(a <= 0.0) return 1.0;
        float d = length(toM - Ld*a); float r = m.w; float pw = r*pen + a*0.004; return mix(0.03, 1.0, smoothstep(r - pw, r + pw, d)); }
      void main(){
        vec2 uv = vUv; uv.x = fract(uv.x + rot + ${shift.toFixed(3)});
        vec3 c = pow(texture2D(map, uv).rgb, vec3(2.2));
        vec3 N = normalize(vN); vec3 Ld = normalize(L); vec3 Vd = normalize(cameraPosition - vW);
        float d = dot(N, Ld); float mu = max(dot(N, Vd), 0.0);
        float lit = smoothstep(-0.05, 0.35, d) * max(d + 0.04, 0.0);
        float s = umbra(m1, vW, Ld) * umbra(m2, vW, Ld);
        vec3 col = c * (lit * gain * s + amb);
        col *= 0.62 + 0.38 * pow(mu, 0.45);
        float rim = pow(1.0 - mu, 3.0);
        col += vec3(1.0, 0.82, 0.62) * rim * max(d + 0.25, 0.0) * 0.18;
        gl_FragColor = vec4(col, 1.0);
      }` });
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 192, 128), mat); g.add(mesh);
  g.add(E.atmosphere(radius * 1.02, 0xffc890, 6.0, 0.35));
  g.userData = { uni, mesh, R: radius };
  // world-space moon spheres -> shadow uniforms
  g.userData.setMoons = (a, b) => { const set = (u, m) => { if (!m) { u.value.set(0, 0, 0, 0); return; } const p = m.getWorldPosition(V(0, 0, 0)); u.value.set(p.x, p.y, p.z, m.userData.r); }; set(uni.m1, a); set(uni.m2, b); };
  return g;
}

// a lit moon sphere (map, optional tint) with its radius in userData.r
export async function moon(r, map, { tint = 0xffffff, rough = 1.0, bump = 0.015 } = {}) {
  const t = await E.tex(map); t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: rough, metalness: 0, bumpMap: t, bumpScale: bump }));
  m.userData.r = r; return m;
}

// Io: real moon-surface detail recoloured in a shader into Io's sulphur yellows, oranges and dark volcanic spots
export async function io(r) {
  const t = await E.tex('tex/moon.jpg'); t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, metalness: 0, bumpMap: t, bumpScale: 0.01 });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      vec4 tc = texture2D(map, vMapUv); float l = dot(tc.rgb, vec3(0.3,0.59,0.11));
      float n = fract(sin(dot(floor(vMapUv*vec2(38.0,19.0)), vec2(12.9898,78.233)))*43758.5453);
      vec3 base = mix(vec3(0.55,0.42,0.12), vec3(0.98,0.92,0.55), smoothstep(0.15,0.75,l));
      base = mix(base, vec3(0.85,0.45,0.15), smoothstep(0.55,0.95,n)*0.55);
      base = mix(base, vec3(0.12,0.08,0.05), smoothstep(0.93,0.99,n));
      diffuseColor.rgb *= pow(base, vec3(2.2)) * 1.6;`);
  };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), m); mesh.userData.r = r; return mesh;
}

export function sunLight(scene, L, k = 3.4) {
  const s = new THREE.DirectionalLight(0xfff4e6, k); s.position.copy(L).multiplyScalar(500); scene.add(s); scene.add(s.target);
  scene.add(new THREE.AmbientLight(0x1a1c26, 0.35)); return s;
}

// eyepiece mask: everything black except a soft-edged circle
export function eyepiece(ctx, cx, cy, r, a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(cx, cy, r * 0.94, cx, cy, r * 1.02); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.rect(0, 0, E.W, E.H); ctx.arc(cx, cy, r * 1.02, 0, 7, true); ctx.fill('evenodd');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * 1.02, 0, 7); ctx.fill();
  ctx.lineWidth = 14; ctx.strokeStyle = '#11131c'; ctx.beginPath(); ctx.arc(cx, cy, r * 1.03, 0, 7); ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(190,205,255,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, r * 1.06, 0, 7); ctx.stroke();
  ctx.restore();
}
