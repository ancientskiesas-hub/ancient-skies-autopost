import * as E from '../engine.js';
import { glowSprite } from './bh_kit.js';
const { THREE } = E;
// Dec 9 Shorts kit: star and gas-giant shaders shared with the two-suns Short (copied so that scene stays untouched).
export const NOISE = `
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
  float fbm(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
`;
// ---------- stars: convection cells + limb darkening (from the bh_kit red giant), any colour ----------
export function starBall(radius, { hot = [1.0, 0.95, 0.82], cool = [0.95, 0.5, 0.15], gain = 1.6, cells = 3.0, glow = [255, 220, 160], atm = 0xffc070 } = {}) {
  const uni = { t: { value: 0 }, gain: { value: gain }, hotc: { value: new THREE.Vector3(...hot) }, coolc: { value: new THREE.Vector3(...cool) }, cells: { value: cells } };
  const m = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform float t, gain, cells; uniform vec3 hotc, coolc; varying vec3 vN; varying vec3 vP; varying vec3 vW;
      ${NOISE}
      vec2 worley(vec3 p){ vec3 i = floor(p); float d1 = 9.0, d2 = 9.0;
        for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
          vec3 c = i+vec3(x,y,z); vec3 o = vec3(h3(c), h3(c+4.1), h3(c+8.3));
          o = 0.5+0.42*sin(t*0.2 + 6.2831*o);
          float d = length(c+o-p); if(d<d1){ d2=d1; d1=d; } else if(d<d2){ d2=d; } }
        return vec2(d1, d2-d1); }
      void main(){
        vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
        float mu = clamp(dot(N,V),0.0,1.0);
        vec3 p = normalize(vP);
        vec3 wp = p*cells + 0.5*vec3(fbm(p*3.0+t*0.03), fbm(p*3.0+7.0), fbm(p*3.0+13.0));
        vec2 w1 = worley(wp);
        float big = 1.0 - smoothstep(0.05, 0.95, w1.x);
        float lane = smoothstep(0.0, 0.2, w1.y);
        vec2 w2 = worley(p*cells*4.0 + 0.4*vec3(fbm(p*8.0)));
        float fine = 1.0 - 0.4*smoothstep(0.1, 0.8, w2.x);
        float n = fbm(p*6.0 + vec3(t*0.04));
        float I = (0.55 + 0.45*big) * (0.8 + 0.2*lane) * fine * (0.75 + 0.5*n);
        float ld = 0.25 + 0.75*pow(mu, 0.6);
        vec3 c = mix(coolc, hotc, clamp(I*ld*1.1, 0.0, 1.0)) * I * ld;
        c = mix(c, c*vec3(1.0,0.6,0.4), pow(1.0-mu, 2.5));
        gl_FragColor = vec4(c*gain, 1.0);
      }`,
  });
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 128, 80), m); g.add(mesh);
  g.add(E.atmosphere(radius * 1.01, atm, 2.2, 1.2, true));
  g.add(E.atmosphere(radius * 1.15, atm, 6.0, 0.3));
  const [r, gg, b] = glow;
  const halo = glowSprite(radius * 4.0, `rgba(${r},${gg},${b},0.16)`, `rgba(${r},${Math.round(gg * 0.7)},${Math.round(b * 0.5)},0.05)`); halo.renderOrder = -5; g.add(halo);
  g.userData = { uni, mesh, halo };
  return g;
}
// ---------- banded giant planet lit by up to two suns ----------
export async function gasGiant(radius, { grade = 1, flip = true, shift = 0.37, atm = 0xffb070 } = {}) {
  const map = await E.tex('tex/jupiter.jpg');
  const uni = { map: { value: map }, L1: { value: new THREE.Vector3(1, 0, 0) }, L2: { value: new THREE.Vector3(1, 0, 0) },
    C1: { value: new THREE.Vector3(1.0, 0.95, 0.85) }, C2: { value: new THREE.Vector3(0, 0, 0) }, rot: { value: 0 }, grade: { value: grade }, amb: { value: 0.025 } };
  const m = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 L1, L2, C1, C2; uniform float rot, grade, amb; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){
        vec2 uv = vUv; uv.x = fract(uv.x + rot + ${shift.toFixed(3)});
        ${flip ? 'uv.y = 1.0 - uv.y;' : ''}
        uv.y = mix(uv.y, 0.5 + (uv.y-0.5)*0.92 + 0.012*sin(uv.y*41.0), grade);
        vec3 c = pow(texture2D(map, uv).rgb, vec3(2.2));
        float l = dot(c, vec3(0.3,0.59,0.11));
        float k = clamp(pow(l*1.25, 0.8), 0.0, 1.0);
        vec3 g = mix(vec3(0.30,0.11,0.05), vec3(0.80,0.50,0.27), smoothstep(0.0,0.55,k));
        g = mix(g, vec3(0.98,0.90,0.76), smoothstep(0.5,1.0,k));
        g *= 0.9 + 0.25*sin(uv.y*55.0 + 1.0)*grade;
        c = mix(c, g*0.9, grade*0.8);
        vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
        float mu = max(dot(N,V), 0.0);
        float d1 = dot(N, normalize(L1)), d2 = dot(N, normalize(L2));
        vec3 lit = C1*smoothstep(-0.06, 0.5, d1)*max(d1+0.05, 0.0) + C2*smoothstep(-0.06, 0.5, d2)*max(d2+0.05, 0.0);
        vec3 term = (C1*exp(-pow(d1/0.12,2.0)) + C2*exp(-pow(d2/0.12,2.0)))*vec3(1.0,0.45,0.2)*0.12;
        vec3 col = c*(lit*1.5 + amb) + term*c*2.0;
        col *= 0.55 + 0.45*pow(mu, 0.35);
        float rim = pow(1.0-mu, 3.0);
        col += (C1*max(d1+0.3,0.0) + C2*max(d2+0.3,0.0))*vec3(1.0,0.75,0.5)*rim*0.35;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 160, 100), m); g.add(mesh);
  const halo = E.atmosphere(radius * 1.035, atm, 5.0, 0.6); g.add(halo);
  g.userData = { uni, mesh, halo };
  return g;
}
