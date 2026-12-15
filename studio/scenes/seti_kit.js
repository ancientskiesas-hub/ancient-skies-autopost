import * as E from '../engine.js';
import { fbm } from './titan_kit.js';
import { spaceEnv } from './bh_kit.js';
const { THREE, clamp, lerp, smooth } = E;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// SETI Short kit: Karoo night (Milky Way sky, dry plain with scrub + koppies), MeerKAT dish array.

export const SKY_R = 1800;
// Southern-winter evening sky: the Milky Way core high overhead (galactic centre near the zenith).
export function karooSky({ gN = V(0.707, 0.0, 0.707).normalize(), gc = null, mw = 1.0, glow = 1.0, gcv = V(0.6, 0.42, -0.6) } = {}) {
  if (!gc) { const v = gcv.clone(); gc = v.addScaledVector(gN, -v.dot(gN)).normalize(); }
  const uni = { gN: { value: gN }, gc: { value: gc }, mw: { value: mw }, glow: { value: glow }, dim: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: uni, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 gN, gc; uniform float mw, glow, dim; varying vec3 vW;
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y), mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
      float fb(vec3 p){ float s=0., a=.5; for(int i=0;i<6;i++){ s+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
      vec3 stars(vec3 d, float band){
        vec3 c = vec3(0.0);
        for(int L=0; L<3; L++){
          float sc = L==0 ? 110.0 : (L==1 ? 260.0 : 560.0);
          vec3 p = d*sc; vec3 cell = floor(p);
          for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) for(int k=-1;k<=1;k++){
            vec3 cc = cell+vec3(i,j,k); float h = h3(cc);
            float th = (L==0 ? 0.988 : (L==1 ? 0.975 : 0.968)) - band*(L==2 ? 0.025 : 0.01);
            if(h>th){
              vec3 sp = cc+vec3(h3(cc+1.3),h3(cc+2.7),h3(cc+5.1));
              vec3 sd = normalize(sp); float a = acos(clamp(dot(sd,d),-1.,1.))*sc;
              float b = (h-th)/(1.0-th); float sz = L==0 ? 0.06 : (L==1 ? 0.045 : 0.04);
              vec3 tint = mix(vec3(0.72,0.82,1.0), vec3(1.0,0.82,0.6), h3(cc+9.0));
              c += tint * (exp(-a*a/(sz*sz)) * (L==0 ? 4.5 : (L==1 ? 1.5 : 0.7)) + exp(-a*a/(sz*sz*9.))*0.06) * b;
            }
          }
        }
        return c;
      }
      void main(){
        vec3 d = normalize(vW - cameraPosition); float y = d.y; float alt = max(y, 0.0);
        vec3 zen = vec3(0.004,0.006,0.018), hor = vec3(0.03,0.036,0.06);
        vec3 col = mix(hor, zen, pow(alt, 0.45));
        col += vec3(0.05,0.035,0.03) * exp(-alt*9.0) * glow;      // faint horizon glow
        col += vec3(0.015,0.03,0.022) * exp(-alt*14.0);          // airglow
        float gb = dot(d, gN);
        float band = exp(-gb*gb/(0.105*0.105));
        float core = exp(-pow(acos(clamp(dot(d, gc), -1., 1.))/0.26, 2.0)) * exp(-gb*gb/(0.09*0.09));
        float n = fb(d*4.5), n2 = fb(d*13.0 + 3.0), n3v = fb(d*28.0 + 7.0);
        float lane = smoothstep(0.38, 0.62, fb(d*6.0+11.0)) * exp(-pow((gb+0.012)/0.045, 2.0));
        float lane2 = smoothstep(0.5, 0.75, fb(d*16.0+2.0)) * exp(-pow((gb-0.01)/0.09, 2.0));
        float cloud = band * pow(0.2 + 1.2*n*n2, 1.6) * (0.6 + 0.8*n3v);
        vec3 mwc = mix(vec3(0.5,0.58,0.85), vec3(1.0,0.78,0.52), clamp(core*1.2 + 0.25*n, 0.0, 1.0)) * (cloud + core*1.6*(0.5+n2)) * (1.0 - 0.85*lane) * (1.0 - 0.5*lane2);
        mwc += vec3(0.9,0.35,0.45) * band * smoothstep(0.62, 0.8, fb(d*9.0+5.0)) * 0.25;   // faint pink nebulae
        col += mwc * 0.34 * mw * smoothstep(0.0, 0.25, alt);
        col += stars(d, band*mw) * smoothstep(-0.02, 0.12, alt) * (1.0 + band*0.5*mw);
        if (y < 0.0) col = hor * 0.4;
        gl_FragColor = vec4(col*(1.0-dim), 1.0);
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(SKY_R, 128, 96), m); mesh.renderOrder = -20; mesh.frustumCulled = false; mesh.userData.uni = uni; return mesh;
}

// height field: flat Karoo plain, flat-topped koppies on the horizon
export function karooHF(x, z) {
  const d = Math.hypot(x, z); const far = smooth((d - 500) / 700);
  const kv = Math.max(0, fbm(x * 0.0022 + 4, z * 0.0022 - 2, 3) - 0.45) * 300; const kop = 70 * smooth(kv / 70);
  return (fbm(x * 0.006, z * 0.006, 4) - 0.5) * 3.0 + (fbm(x * 0.05, z * 0.05, 3) - 0.5) * 0.5 + far * kop + far * 6;
}

export async function karooGround(scene, { size = 4200, seg = 320 } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  // denser near the centre: warp grid radially
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const r = Math.hypot(x, z) / (size / 2); const k = r < 1e-6 ? 1 : Math.pow(r, 1.6) / r; p.setX(i, x * k); p.setZ(i, z * k); p.setY(i, karooHF(x * k, z * k)); }
  g.computeVertexNormals();
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 14, p.getZ(i) / 14);
  const t = await E.tex('tex/lunar_terrain.jpg', { repeat: [1, 1] }); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ color: 0x8a6a52, map: t, roughness: 1, bumpMap: t, bumpScale: 1.2 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float nn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x), mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float fd = smoothstep(40.0, 260.0, length(vWp - cameraPosition));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.21,0.16,0.13)*(0.8+0.5*nn(vWp.xz*0.02)), fd*0.8);
      float m1 = nn(vWp.xz*0.03), m2 = nn(vWp.xz*0.4), m3 = nn(vWp.xz*3.1);
      diffuseColor.rgb *= mix(vec3(0.85,0.62,0.48), vec3(1.05,0.95,0.82), m1) * (0.78 + 0.35*m2) * (0.85 + 0.25*m3);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36,0.34,0.24)*diffuseColor.r*2.2, smoothstep(0.55,0.8,nn(vWp.xz*0.09+5.0))*0.45);`);
  };
  const ground = new THREE.Mesh(g, m); ground.receiveShadow = true; scene.add(ground);
  return ground;
}

// instanced scrub + stones over an annulus, skipping dish pads
export async function karooScrub(scene, { n = 2600, rMax = 900, seed = 7, skip = null, cx = 0, cz = 0 } = {}) {
  const src = await E.gltf('assets/seti_scrub.glb'); src.updateMatrixWorld(true);
  const kinds = [0, 1, 2].map((k) => { const node = src.getObjectByName(`scrub${k}`); const ms = []; node.traverse((o) => { if (o.isMesh) ms.push(o); }); return ms; });
  const r = E.rng(seed); const mats = [[], [], []];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), 0.8) * rMax; const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (skip && skip(x, z)) continue;
    const s = (0.6 + Math.pow(r(), 2) * 1.5) * (d > 300 ? 1.4 : 1); dummy.position.set(x, karooHF(x, z) - 0.05, z); dummy.rotation.set(0, r() * 6.28, 0); dummy.scale.set(s, s * (0.7 + r() * 0.6), s); dummy.updateMatrix();
    mats[Math.floor(r() * 3)].push(dummy.matrix.clone());
  }
  for (let k = 0; k < 3; k++) for (const m of kinds[k]) {
    const im = new THREE.InstancedMesh(m.geometry, m.material, mats[k].length); mats[k].forEach((M, i) => im.setMatrixAt(i, M));
    im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }
  // stones
  const sg = new THREE.DodecahedronGeometry(0.25, 1); const sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const v = V(sp.getX(i), sp.getY(i), sp.getZ(i)); v.multiplyScalar(0.8 + 0.4 * Math.sin(v.x * 9 + v.z * 7)); sp.setXYZ(i, v.x, v.y * 0.6, v.z); } sg.computeVertexNormals();
  const st = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0x5a4a3e, roughness: 0.95 }), 2400);
  for (let i = 0; i < 2400; i++) { const a = r() * 6.28, d = Math.pow(r(), 0.7) * 260; const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; const s = 0.25 + Math.pow(r(), 3) * 1.1; dummy.position.set(x, karooHF(x, z), z); dummy.rotation.set(r(), r() * 6, r()); dummy.scale.setScalar(s); dummy.updateMatrix(); st.setMatrixAt(i, dummy.matrix); }
  st.receiveShadow = true; scene.add(st);
}

// MeerKAT-ish layout: dense core + scattered outer dishes
export function dishLayout(seed = 21, n = 64) {
  const r = E.rng(seed); const pts = [];
  let guard = 0;
  while (pts.length < n && guard++ < 20000) {
    const core = pts.length < 44; const d = core ? Math.pow(r(), 0.75) * 330 : 330 + Math.pow(r(), 0.8) * 900; const a = r() * Math.PI * 2;
    const x = Math.cos(a) * d + 40, z = Math.sin(a) * d - 260;
    if (pts.some((p) => Math.hypot(p.x - x, p.z - z) < 48)) continue;
    pts.push({ x, z });
  }
  return pts;
}

let dishSrc = null;
export async function dishArray(scene, pts, { el = 0.62, az = 0.0, keepNear = null } = {}) {
  if (!dishSrc) dishSrc = await E.gltf('assets/seti_meerkat_dish.glb');
  const dishes = [];
  for (const p of pts) {
    const d = dishSrc.clone(true); d.position.set(p.x, karooHF(p.x, p.z) - 0.25, p.z); d.rotation.y = az;
    const head = d.getObjectByName('head'); head.rotation.x = el;
    d.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(d); dishes.push({ obj: d, head, p });
  }
  return dishes;
}

// full Karoo night set: sky, ground, scrub, dishes, moonlight
export async function karooNight({ el = 0.62, az = 0.0, moonDir = V(-0.55, 0.42, 0.55).normalize(), mw = 1.0, gN = undefined, gcv = undefined, scrubN = 6000, shadowC = V(0, 0, -120), shadowR = 260 } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0); scene.fog = new THREE.FogExp2(0x0e1220, 0.00055);
  const sky = karooSky({ mw, ...(gN ? { gN } : {}), ...(gcv ? { gcv } : {}) }); scene.add(sky);
  await karooGround(scene);
  const pts = dishLayout();
  const dishes = await dishArray(scene, pts, { el, az });
  await karooScrub(scene, { n: scrubN, skip: (x, z) => pts.some((p) => Math.hypot(p.x - x, p.z - z) < 7) });
  scene.environment = spaceEnv(moonDir, { fill: 0.35 }); scene.environmentIntensity = 0.32;
  const moon = new THREE.DirectionalLight(0xc4d0ff, 2.3); moon.position.copy(shadowC).addScaledVector(moonDir, 600); moon.target.position.copy(shadowC); scene.add(moon, moon.target);
  moon.castShadow = true; moon.shadow.mapSize.set(4096, 4096); const sc = moon.shadow.camera; sc.left = sc.bottom = -shadowR; sc.right = sc.top = shadowR; sc.near = 10; sc.far = 1600; moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.05;
  scene.add(new THREE.HemisphereLight(0x33406a, 0x1a1410, 0.32));
  return { scene, sky, dishes, pts, moon, follow(c) { sky.position.copy(c.position); } };
}
