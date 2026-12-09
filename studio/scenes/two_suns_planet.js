import * as E from '../engine.js';
import { at } from './common.js';
import { lensSky } from './space_kit.js';
import { glowSprite, galaxyPoints, galaxyGlow, spaceEnv } from './bh_kit.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
export const CAPS = 'two_suns_planet';

// "Gaia found a planet with two suns" (HD 224810, Gaia DR4). Same look as the closest/heaviest black hole Shorts.
const GOLD = '#FFD84D', GLOW = 'rgba(255,200,80,0.5)';
const tag = (ctx, text, x, y, a, opt = {}) => label(ctx, text, x, y, { size: 40, alpha: a, ...opt });
const pop = (t, t0, d = 0.3) => 0.88 + 0.12 * easeOut((t - t0) / d);
function baseScene(fov = 38) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const cam = new THREE.PerspectiveCamera(fov, E.W / E.H, 0.02, 3000);
  return { scene, cam };
}
function scr(cam, sx, sy, d) { cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const v = new THREE.Vector3(sx / E.W * 2 - 1, -(sy / E.H * 2 - 1), 0.5).unproject(cam).sub(cam.position).normalize(); return cam.position.clone().add(v.multiplyScalar(d)); }
const px2w = (cam, px, d) => px * d / (E.H / 2 / Math.tan(cam.fov * Math.PI / 360));
const sdir = (azDeg, elDeg) => { const a = azDeg * Math.PI / 180, e = elDeg * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
async function starSky(gain = 0.9) { const L = await lensSky(); L.uni.lens.value = 0; L.uni.gain.value = gain; return L; }

const NOISE = `
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
  float fbm(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
`;

// ---------- the golden hero: double sunset over the giant's banded cloud tops ----------
// A background sphere that ray-marches a banded, billowy cloud deck on a curved planet, lit by two low suns,
// with a sunset sky, Mie glow around both suns, aerial haze and stars fading in overhead.
function sunsetSky() {
  const uni = {
    camP: { value: new THREE.Vector3(0, 1.0, 0) }, s1: { value: sdir(-6, -2.2) }, s2: { value: sdir(9, 0.6) },
    t: { value: 0 }, Rp: { value: 420 }, amp: { value: 0.6 }, gain: { value: 1 }, warm: { value: 1 },
    mD: { value: sdir(6, 6.8) }, mR: { value: 0.0 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: uni, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform vec3 camP, s1, s2, mD; uniform float t, Rp, amp, gain, warm, mR; varying vec3 vW;
      float h2(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
        return mix(mix(h2(i),h2(i+vec2(1,0)),u.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),u.x), u.y); }
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      // band coordinate across the bands (bands run along z, toward the suns)
      float bandC(vec2 p){ return p.x*0.55 + 0.9*(n2(vec2(p.x*0.08, p.y*0.015)+3.1)-0.5) + 0.45*(n2(vec2(p.x*0.4, p.y*0.05))-0.5); }
      float zone(float b){ return 0.5+0.5*sin(b*6.2831); }
      // cloud height in [0,1]: smooth swells + billowy puffs, stretched along the bands, LOD by pixel footprint
      float wor(vec2 p){ vec2 i=floor(p), f=fract(p); float d=9.0;
        float acc = 0.0;
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); vec2 o=vec2(h2(i+g), h2(i+g+17.31))*0.8+0.1; vec2 r=g+o-f; acc += exp(-16.0*dot(r,r)); }
        return -log(acc)/16.0; }
      float cloudH(vec2 p, float fp){
        vec2 q = vec2(p.x, p.y*0.3);
        vec2 w = vec2(n2(q*0.23+vec2(0.0,t*0.01)), n2(q*0.23+vec2(5.2,1.3)));
        q += (w-0.5)*3.0;
        float s = 0.45*n2(q*0.3) + 0.22*n2(q*0.75+4.0);          // broad swells
        float a = 0.55, f = 1.1;
        for(int i=0;i<5;i++){
          if(f*fp > 0.8) break;
          float fade = 1.0 - smoothstep(0.35, 0.8, f*fp);
          vec2 qq = q*f + float(i)*3.7; qq += (vec2(n2(qq*0.7), n2(qq*0.7+9.1))-0.5)*0.7;
          float dome = sqrt(max(0.0, 1.0 - max(wor(qq),0.0)*1.6));   // rounded cauliflower heaps
          s += a*mix(0.45, dome, fade);
          f *= 2.15; a *= 0.48;
          q = mat2(0.8,-0.6,0.6,0.8)*q + vec2(1.7,3.1);
        }
        float h = s/1.6;
        float z = zone(bandC(p));
        return max(h*0.8 + 0.26*z - 0.1, 0.0);
      }
      float detH(vec2 p){ vec2 q = p*vec2(1.0,0.6) + (vec2(n2(p*1.3), n2(p*1.3+5.0))-0.5)*0.8; return sqrt(max(0.0,1.0-max(wor(q*7.0),0.0)*1.6))*0.6 + sqrt(max(0.0,1.0-max(wor(q*15.0+3.0),0.0)*1.6))*0.4; }
      vec3 bandCol(vec2 p, float h){
        float b = bandC(p);
        float z = zone(b);
        float z2 = 0.5+0.5*sin(b*15.7+1.3);
        vec3 cream = vec3(0.98,0.86,0.66), ochre = vec3(0.78,0.42,0.16), rust = vec3(0.36,0.11,0.05), pale = vec3(0.95,0.93,0.90), umber = vec3(0.28,0.13,0.08);
        vec3 c = mix(mix(rust, ochre, z2), mix(cream, pale, z2), smoothstep(0.35,0.75,z));
        c = mix(c, umber, smoothstep(0.75,1.0,1.0-z)*0.55);
        c *= 0.82 + 0.3*h;
        return c;
      }
      vec3 stars(vec3 d){
        vec3 c = vec3(0.0);
        for(int L=0; L<2; L++){
          float sc = L==0 ? 140.0 : 360.0;
          vec3 p = d*sc; vec3 cell = floor(p);
          for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) for(int k=-1;k<=1;k++){
            vec3 cc = cell+vec3(i,j,k); float h = h3(cc);
            float th = L==0 ? 0.975 : 0.955;
            if(h>th){
              vec3 sp = cc+vec3(h3(cc+1.3),h3(cc+2.7),h3(cc+5.1));
              vec3 sd = normalize(sp); float a = acos(clamp(dot(sd,d),-1.,1.))*sc;
              float b = (h-th)/(1.0-th); float sz = L==0 ? 0.05 : 0.035;
              vec3 tint = mix(vec3(0.75,0.85,1.0), vec3(1.0,0.85,0.65), h3(cc+9.0));
              c += tint * (exp(-a*a/(sz*sz)) * (L==0 ? 4.0 : 1.4)) * b;
            }
          }
        }
        return c;
      }
      vec3 S1C(){ return vec3(1.0,0.74,0.46); }   // the Sun-like star, reddened by the haze
      vec3 S2C(){ return vec3(1.0,0.26,0.07); }   // the red dwarf
      vec3 skyCol(vec3 v){
        float e = v.y + 0.07;  // elevation above the (dipped) horizon
        vec2 vh = normalize(v.xz+1e-5);
        float w1 = pow(max(dot(vh, normalize(s1.xz)),0.0), 5.0), w2 = pow(max(dot(vh, normalize(s2.xz)),0.0), 7.0);
        float w = clamp(w1 + 0.6*w2, 0.0, 1.0);
        vec3 zen = vec3(0.008,0.01,0.035), mid = vec3(0.13,0.06,0.2), horA = vec3(0.36,0.16,0.24), horW = vec3(0.85,0.36,0.12);
        vec3 hor = mix(horA, horW, w*warm);
        float he = max(e, 0.0);
        vec3 c = mix(mid, zen, smoothstep(0.05, 0.75, he));
        c = mix(c, hor, exp(-he*9.0));
        c += vec3(0.8,0.32,0.1)*exp(-he*30.0)*(0.15+0.7*w)*warm;            // glowing horizon band
        float d1 = max(dot(v,s1),0.0), d2 = max(dot(v,s2),0.0);
        c += S1C()*(pow(d1, 30.0)*0.12 + pow(d1, 300.0)*0.3 + pow(d1, 2500.0)*0.9);   // Mie glow
        c += S2C()*(pow(d2, 40.0)*0.08 + pow(d2, 500.0)*0.3 + pow(d2, 3000.0)*0.55);
        float inM = mR > 0.0 ? smoothstep(cos(mR*0.97), cos(mR*0.9), dot(v, normalize(mD))) : 0.0;   // the moon hides the stars behind it
        c += stars(v)*smoothstep(0.12, 0.6, he)*0.75*(1.0 - inM);
        return c;
      }
      vec3 discs(vec3 v, float vis){
        vec3 c = vec3(0.0);
        float a1 = acos(clamp(dot(v,s1),-1.,1.)), a2 = acos(clamp(dot(v,s2),-1.,1.));
        float r1 = 0.030, r2 = 0.021;
        if(a1 < r1*1.05){ float x = a1/r1; float mu = sqrt(max(0.0,1.0-x*x)); c += mix(vec3(1.0,0.45,0.12), vec3(1.0,0.86,0.6), pow(mu,0.5))*(0.5+0.5*mu)*5.0*smoothstep(1.03,0.97,x); }
        return c*vis;
      }
      void main(){
        vec3 v = normalize(vW - cameraPosition);
        float h0 = camP.y;
        float hz = 1.0 - v.y*v.y;
        float A = 0.5*hz/Rp, B = v.y;
        vec3 col;
        float discT = B*B - 4.0*A*(h0 - amp*1.2);
        bool hit = false; float th = 0.0; vec2 hp;
        if(discT >= 0.0 && B < 0.02){
          float tA = max((-B - sqrt(discT))/(2.0*A), 0.0);
          float d0 = B*B - 4.0*A*h0;
          float tB = d0 >= 0.0 ? (-B - sqrt(d0))/(2.0*A) : -B/(2.0*A);
          tB = min(tB, 140.0);
          float tt = tA, tp = tA;
          for(int i=0;i<110;i++){
            if(tt > tB) break;
            vec2 p = camP.xz + v.xz*tt;
            float y = h0 + v.y*tt + A*tt*tt;   // ray height relative to the curved deck
            float s = cloudH(p, tt*0.006)*amp;
            if(y < s){
              float lo = tp, hi = tt;
              for(int k=0;k<6;k++){ float mid = 0.5*(lo+hi); vec2 pm = camP.xz + v.xz*mid; float ym = h0 + v.y*mid + A*mid*mid; if(ym < cloudH(pm, mid*0.006)*amp) hi = mid; else lo = mid; }
              th = 0.5*(lo+hi); hit = true; break;
            }
            tp = tt; tt += max(0.025, tt*0.022);
          }
          if(!hit && d0 >= 0.0){ th = tB; hit = true; }
        }
        if(hit){
          vec2 p = camP.xz + v.xz*th;
          float fp = th*0.0012 + 0.03;
          float e = max(0.05, th*0.004);
          float dA = 0.05*(1.0 - smoothstep(3.0, 10.0, th));
          float hc = cloudH(p, fp) + dA*detH(p);
          float hx = cloudH(p+vec2(e,0.0), fp) + dA*detH(p+vec2(e,0.0)), hzz = cloudH(p+vec2(0.0,e), fp) + dA*detH(p+vec2(0.0,e));
          vec3 n = normalize(vec3(-(hx-hc)*amp/e, 1.0, -(hzz-hc)*amp/e));
          vec3 L1 = normalize(vec3(s1.x, max(s1.y, 0.0)+0.07, s1.z)), L2 = normalize(vec3(s2.x, max(s2.y,0.0)+0.08, s2.z));
          // soft shadows from the neighbouring puffs, toward each sun
          float sh1 = 1.0, sh2 = 1.0; float y0 = hc*amp;
          for(int k=1;k<=6;k++){
            float d = 0.06*pow(1.75, float(k));
            float o1 = cloudH(p + L1.xz/length(L1.xz)*d, fp*2.0)*amp - (y0 + L1.y/length(L1.xz)*d);
            float o2 = cloudH(p + L2.xz/length(L2.xz)*d, fp*2.0)*amp - (y0 + L2.y/length(L2.xz)*d);
            sh1 = min(sh1, clamp(1.0 - o1*9.0/float(k), 0.0, 1.0));
            sh2 = min(sh2, clamp(1.0 - o2*9.0/float(k), 0.0, 1.0));
          }
          vec3 alb = bandCol(p, hc);
          float d1 = dot(n, L1), d2 = dot(n, L2);
          float wrap1 = clamp((d1+0.06)/1.06, 0.0, 1.0), wrap2 = clamp((d2+0.06)/1.06, 0.0, 1.0);
          vec3 lit = S1C()*1.5*wrap1*sh1 + S2C()*0.7*wrap2*sh2;
          vec3 amb = mix(vec3(0.04,0.03,0.09), vec3(0.14,0.09,0.24), n.y*0.5+0.5)*0.6;
          float ao = mix(0.3, 1.0, smoothstep(0.05, 0.95, hc));
          col = alb*(lit + amb)*ao;
          col = mix(col, vec3(0.17,0.09,0.13)*(0.6+0.8*sh1), (1.0-smoothstep(0.0,0.7,hc))*0.3);   // haze pooled in the valleys
          // silver lining: thin edges toward the suns glow
          float fw1 = pow(max(dot(v,s1),0.0), 8.0), fw2 = pow(max(dot(v,s2),0.0), 10.0);
          float edge = pow(1.0 - clamp(n.y, 0.0, 1.0), 1.5);
          float back1 = pow(max(dot(-normalize(vec3(n.x,0.0,n.z)+1e-4), normalize(vec3(L1.x,0.0,L1.z))),0.0), 2.0)*edge;
          col += (S1C()*fw1*0.7 + S2C()*fw2*0.35)*(0.3 + edge*2.0)*mix(0.4, 1.0, sh1) + S1C()*fw1*back1*1.2;
          // aerial haze toward the horizon
          vec3 vH = normalize(vec3(v.x, -0.05, v.z));
          vec3 haze = skyCol(vH);
          float f = 1.0 - exp(-pow(th/42.0, 1.5));
          col = mix(col, haze, clamp(f, 0.0, 1.0));
          col += discs(v, 0.0);
        } else {
          col = skyCol(v) + discs(v, 1.0);
          float a2 = acos(clamp(dot(v,s2),-1.,1.)), r2 = 0.021;
          if(a2 < r2*1.05){ float x = a2/r2; float mu = sqrt(max(0.0,1.0-x*x));   // the red dwarf: a deep orange-red disc with darker limb
            vec3 rd = mix(vec3(0.85,0.1,0.01), vec3(2.0,0.42,0.05), pow(mu,0.7));
            col = mix(col, rd, smoothstep(1.04,0.93,x)*0.95); }
        }
        gl_FragColor = vec4(col*gain, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 96, 64), m);
  mesh.renderOrder = -20; mesh.frustumCulled = false;
  return { mesh, uni };
}


// a cratered moon of the giant (textured sphere) for the sunset sky: backlit by the two suns, warm planetshine from below
async function skyMoon(dir, angR, s1, s2) {
  const D = 300, r = D * Math.tan(angR);
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.MeshStandardMaterial({ map: await E.tex('tex/moon.jpg'), bumpMap: await E.tex('tex/moon.jpg', { srgb: false }), bumpScale: 2.5, roughness: 0.95, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.copy(dir.clone().normalize().multiplyScalar(D)); m.rotation.set(0.3, 2.2, 0.1);
  const g = new THREE.Group(); g.add(m);
  const l1 = new THREE.DirectionalLight(0xffd8a8, 3.2); l1.position.copy(m.position).add(s1.clone().multiplyScalar(100)); l1.target = m; g.add(l1);
  const l2 = new THREE.DirectionalLight(0xff6a30, 1.2); l2.position.copy(m.position).add(s2.clone().multiplyScalar(100)); l2.target = m; g.add(l2);
  const l3 = new THREE.DirectionalLight(0xd8a070, 1.1); l3.position.copy(m.position).add(new THREE.Vector3(0, -100, 0).add(dir.clone().multiplyScalar(-40))); l3.target = m; g.add(l3);
  g.add(new THREE.AmbientLight(0x2a2440, 0.15));
  return g;
}

// ---------- stars: convection cells + limb darkening (from the bh_kit red giant), any colour ----------
function starBall(radius, { hot = [1.0, 0.95, 0.82], cool = [0.95, 0.5, 0.15], gain = 1.6, cells = 3.0, glow = [255, 220, 160], atm = 0xffc070 } = {}) {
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
const sunLike = (r) => starBall(r, { hot: [1.0, 0.9, 0.66], cool: [0.9, 0.42, 0.1], gain: 1.25, cells: 3.2, glow: [255, 232, 180], atm: 0xffd890 });
const redDwarf = (r) => starBall(r, { hot: [1.0, 0.5, 0.2], cool: [0.55, 0.08, 0.02], gain: 1.3, cells: 2.4, glow: [255, 120, 60], atm: 0xff5a20 });

// ---------- banded giant planet lit by up to two suns ----------
async function gasGiant(radius, { grade = 1, flip = true, shift = 0.37, atm = 0xffb070 } = {}) {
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

// galaxy helpers ------------------------------------------------------------
function cloudPoints({ N, seed, scale = 1, kind = 'lmc' }) {
  const r = E.rng(seed); const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const gss = () => (r() + r() + r() + r() - 2) / 2;
  const clumps = Array.from({ length: 9 }, () => [gss() * 2.2, gss() * 0.6, gss() * 1.6, 0.3 + r() * 0.6]);
  for (let i = 0; i < N; i++) {
    let x, y, z; const u = r();
    if (kind === 'lmc') {
      if (u < 0.45) { x = gss() * 2.4; y = gss() * 0.35; z = gss() * 0.55; }               // the bar
      else if (u < 0.75) { const a = r() * Math.PI * 2, rad = Math.pow(r(), 0.6) * 4.2; x = Math.cos(a) * rad; z = Math.sin(a) * rad * 0.85; y = gss() * 0.5; }
      else if (u < 0.88) { const a = -0.4 + r() * 2.4, rad = 3.0 + gss() * 0.5; x = Math.cos(a) * rad; z = Math.sin(a) * rad; y = gss() * 0.3; } // one stubby arm
      else { const c = clumps[Math.floor(r() * clumps.length)]; x = c[0] + gss() * c[3]; y = c[1] + gss() * c[3] * 0.5; z = c[2] + gss() * c[3]; }
    } else {
      x = gss() * 2.8; y = gss() * 0.9; z = gss() * 1.1; if (u > 0.8) { const c = clumps[Math.floor(r() * 5)]; x = c[0] + gss() * 0.5; z = c[2] * 0.6 + gss() * 0.4; }
    }
    pos.set([x * scale, y * scale, z * scale], i * 3);
    const w = 0.35 + r() * 0.65; const pink = r() < 0.06; const blue = r() < 0.55;
    col.set(pink ? [w * 1.3, w * 0.45, w * 0.7] : blue ? [w * 0.62, w * 0.75, w * 1.2] : [w, w * 0.88, w * 0.72], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sprite = glowSprite(64).material.map;
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.42 * scale, map: sprite, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
}
function ring2d(ctx, p, r, a, color = GOLD, popK = 1) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(5,6,10,0.55)'; ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.shadowColor = color; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * popK, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
}
const fmt = (n) => n.toLocaleString('en-US');

export async function config(caps) {
  const T = (p, a) => at(caps, p, a);
  const tSuns = T('suns in'), tGaiaF = T('and gaia'), tGaia = T('gaia is'), tESA = T("esa's"), tMeasures = T('it measures'), tPrecise = T('precisely'),
    tTiny = T('a tiny'), tWobble = T('wobble', tTiny - 0.1), tTug = T('the tug'), tNew = T('in its new'), tHD = T('hd'), tExtra = T('extra'),
    tSunlike = T('sun-like'), tRed = T('small red'), tCircling = T('circling'), t345 = T('every 34'), tSwing = T('and swinging'), t37 = T('3.7'),
    tGiant = T('is a giant'), t20 = T('about 20'), tClose = T("that's close"), tLine = T('the line'), tBrown = T('brown dwarf'), tESAcalls = T('but esa'),
    tNotWild = T("but that's not"), tSame = T('the same release'), t9600 = T('9,600'), t550 = T('around 550'), tConf = T('confirmed'),
    tWeird = T('and it gets'), tTen = T('ten candidates'), tMag = T('magellanic'), tDiff = T('entirely'), tAnother = T('another orbits'),
    tLikely = T('likely'), tSmall = T('small galaxy'), tSwallow = T('swallowed'), tSo = T('so two suns'), tLeast = T('least strange'),
    tEnd = caps[caps.length - 1].t1 + 0.3;
  const shots = [];

  // A. Hook: double sunset over the giant's banded cloud tops
  shots.push({ t0: 0, t1: tGaia - 0.1, build: async () => {
    const { scene, cam } = baseScene(52);
    const S = sunsetSky(); scene.add(S.mesh);
    scene.add(await skyMoon(sdir(6, 6.8), 0.034, S.uni.s1.value, S.uni.s2.value)); S.uni.mD.value.copy(sdir(6, 6.8)); S.uni.mR.value = 0.034;
    return { scene, camera: cam, bloom: [0.55, 0.45, 0.9],
      update(lt, dur) { const k = ease(lt / dur);
        cam.position.set(0, 0, 0); cam.lookAt(sdir(lerp(1.5, 0.5, k), lerp(-5.6, -5.2, k)));
        S.uni.camP.value.set(lerp(0.0, 0.3, k), lerp(1.5, 1.35, k), -lt * 0.55); S.uni.t.value = lt; },
      overlay(ctx, lt, dur, t) {
        bigText(ctx, 'TWO SUNS', E.W / 2, 1110, { size: 120, color: GOLD, alpha: ramp(t, tSuns - 0.05, tSuns + 0.2), pop: pop(t, tSuns), glow: GLOW });
        tag(ctx, 'one giant world · found by Gaia', E.W / 2, 1225, ramp(t, tGaiaF, tGaiaF + 0.3), { size: 36 });
      } };
  } });

  // B. ESA's Gaia spacecraft (Blender model, same setup as the black hole Shorts)
  shots.push({ t0: tGaia - 0.1, t1: tTiny - 0.3, build: async () => {
    const { scene, cam } = baseScene(34);
    const L = await starSky(0.85); scene.add(L.mesh);
    const g = await E.gltf('assets/gaia.glb'); scene.add(g);
    const sunDir = new THREE.Vector3(-0.35, -1, 0.25).normalize();
    scene.environment = spaceEnv(sunDir, { fill: 0.55 }); scene.environmentIntensity = 1.0;
    g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = 1.3; } });
    const sun = new THREE.DirectionalLight(0xfff1dc, 3.6); sun.position.copy(sunDir).multiplyScalar(40); scene.add(sun);
    const key = new THREE.DirectionalLight(0xffe6c0, 1.8); key.position.set(-20, 18, 22); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    const kc = key.shadow.camera; kc.left = kc.bottom = -8; kc.right = kc.top = 8; kc.far = 80; key.shadow.bias = -0.0006; scene.add(key);
    const rim = new THREE.DirectionalLight(0xbfd2ff, 2.0); rim.position.set(22, 10, -18); scene.add(rim);
    scene.add(new THREE.HemisphereLight(0x8090b0, 0x151010, 0.25));
    const sunS = E.sunSprite(16); sunS.position.copy(sunDir).multiplyScalar(300); scene.add(sunS);
    // a few target stars Gaia is measuring
    const targets = [[250, 560], [820, 640], [700, 470], [160, 830]].map(([x, y], i) => { const s = glowSprite(4 + i, 'rgba(255,250,235,1)', 'rgba(170,200,255,0.45)'); scene.add(s); return { s, x, y }; });
    return { scene, camera: cam, bloom: [0.5, 0.45, 0.8], exposure: 1.0,
      update(lt, dur) { const a = 0.75 + lt * 0.045; cam.position.set(Math.cos(a) * 27, lerp(9.0, 7.0, ease(lt / dur)), Math.sin(a) * 27); cam.lookAt(0, lerp(-0.3, 0.4, ease(lt / dur)), 0); L.mesh.position.copy(cam.position);
        targets.forEach((o) => o.s.position.copy(scr(cam, o.x, o.y, 220))); },
      overlay(ctx, lt, dur, t) {
        tag(ctx, "ESA's Gaia spacecraft", E.W / 2, 1110, ramp(t, tGaia + 0.1, tGaia + 0.4), { size: 44, sub: 'a star-mapping telescope in deep space' });
        const am = ramp(t, tMeasures, tMeasures + 0.3);
        tag(ctx, 'measures star positions with extreme precision', E.W / 2, 1230, am, { size: 30 });
        // measuring crosshairs on the target stars
        targets.forEach((o, i) => { const ti = tMeasures + 0.15 + i * 0.25; const a = ramp(t, ti, ti + 0.25); if (a <= 0) return;
          const p = project(o.s.position, cam); const rr = 34 + 14 * (1 - easeOut((t - ti) / 0.4));
          ctx.save(); ctx.globalAlpha = a * 0.9; ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.shadowColor = GOLD; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
          for (let q = 0; q < 4; q++) { const ang = q * Math.PI / 2; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(ang) * (rr + 6), p.y + Math.sin(ang) * (rr + 6)); ctx.lineTo(p.x + Math.cos(ang) * (rr + 22), p.y + Math.sin(ang) * (rr + 22)); ctx.stroke(); }
          ctx.restore(); });
      } };
  } });

  // C. The wobble: a star tugged around by something orbiting it
  shots.push({ t0: tTiny - 0.3, t1: tNew - 0.1, build: async () => {
    const { scene, cam } = baseScene(30);
    const L = await starSky(0.8); scene.add(L.mesh);
    const star = sunLike(0.16); scene.add(star);
    const sg = glowSprite(1.3, 'rgba(255,250,235,1)', 'rgba(255,220,160,0.45)'); scene.add(sg);
    const pl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 48, 24), new THREE.MeshBasicMaterial({ color: 0xc89a70 })); scene.add(pl);
    const plg = glowSprite(0.5, 'rgba(255,210,160,0.8)', 'rgba(255,160,100,0.25)'); scene.add(plg);
    const D = -12, wob = 0.2, orb = 1.25;
    const bary = (s) => new THREE.Vector3(lerp(-1.1, 1.0, s), lerp(0.35, 1.55, s), D);
    const ang = (lt) => 0.6 + lt * 1.9;
    const starAt = (lt, dur) => { const a = ang(lt); return bary(clamp(lt / dur)).add(new THREE.Vector3(Math.cos(a) * wob, Math.sin(a) * wob * 0.8, 0)); };
    return { scene, camera: cam, bloom: [0.6, 0.5, 0.6],
      update(lt, dur) { cam.position.set(0, 0, 0); cam.lookAt(0, 0.1, -10); L.mesh.position.copy(cam.position);
        const ps = starAt(lt, dur); star.position.copy(ps); sg.position.copy(ps); star.userData.uni.t.value = lt;
        const a = ang(lt) + Math.PI; const pp = bary(clamp(lt / dur)).add(new THREE.Vector3(Math.cos(a) * orb, Math.sin(a) * orb * 0.8, 0.0)); pl.position.copy(pp); plg.position.copy(pp);
        const ap = ramp(lt + tTiny - 0.3, tTug, tTug + 0.4); pl.visible = plg.visible = ap > 0.02; plg.material.opacity = ap; },
      overlay(ctx, lt, dur, t) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,216,77,0.9)'; ctx.lineWidth = 5; ctx.setLineDash([2, 12]); ctx.lineCap = 'round'; ctx.beginPath();
        const n = 160; for (let i = 0; i <= n; i++) { const l = lt * i / n; const p = project(starAt(l, dur), cam); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
        ctx.stroke(); ctx.restore();
        const ap = ramp(t, tTug, tTug + 0.4);
        if (ap > 0) { const b = project(bary(clamp(lt / dur)), cam); const r = px2w(cam, 1, 12); void r;
          ctx.save(); ctx.globalAlpha = ap * 0.55; ctx.strokeStyle = 'rgba(160,190,255,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([10, 12]); ctx.beginPath();
          const rx = project(bary(clamp(lt / dur)).add(new THREE.Vector3(orb, 0, 0)), cam).x - b.x, ry = b.y - project(bary(clamp(lt / dur)).add(new THREE.Vector3(0, orb * 0.8, 0)), cam).y;
          ctx.ellipse(b.x, b.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          const pp = project(pl.position, cam); tag(ctx, 'unseen companion', pp.x, pp.y - 70, ap, { size: 30, border: 'rgba(160,190,255,0.7)' }); }
        bigText(ctx, 'A TINY WOBBLE', E.W / 2, 1110, { size: 104, color: GOLD, alpha: ramp(t, tWobble - 0.15, tWobble + 0.1), pop: pop(t, tWobble), glow: GLOW });
        tag(ctx, 'the tug of something orbiting the star', E.W / 2, 1225, ramp(t, tTug, tTug + 0.3), { size: 34 });
      } };
  } });

  // D. HD 224810: the two suns seen past the giant's crescent
  shots.push({ t0: tNew - 0.1, t1: tSunlike - 0.1, build: async () => {
    const { scene, cam } = baseScene(36);
    const L = await starSky(0.9); scene.add(L.mesh);
    cam.position.set(0, 0, 0); cam.lookAt(0, 0, -1);
    const C = scr(cam, 330, 560, 12);
    const A = sunLike(0.2), B = redDwarf(0.096); scene.add(A, B);
    const aG = glowSprite(1.8, 'rgba(255,240,205,0.55)', 'rgba(255,200,120,0.07)'); const bG = glowSprite(0.8, 'rgba(255,150,90,0.5)', 'rgba(255,90,40,0.07)'); scene.add(aG, bG);
    const G = await gasGiant(1, { atm: 0xffa860 }); scene.add(G);
    const gp = scr(cam, 760, 1500, 9); G.position.copy(gp); G.scale.setScalar(px2w(cam, 780, 9)); G.rotation.z = 0.35;
    const uG = G.userData.uni; uG.C1.value.set(1.0, 0.95, 0.85).multiplyScalar(1.2); uG.C2.value.set(1.0, 0.42, 0.2).multiplyScalar(0.45);
    let pa = new THREE.Vector3(), pb = new THREE.Vector3();
    return { scene, camera: cam, bloom: [0.7, 0.55, 0.72],
      update(lt, dur) { const k = ease(lt / dur);
        cam.position.set(lerp(0, -0.5, k), lerp(0, 0.6, k), lerp(0, -1.2, k)); cam.lookAt(cam.position.x * 0.4, cam.position.y * 0.4, -20); L.mesh.position.copy(cam.position);
        const a = 1.2 + lt * 0.35; const off = new THREE.Vector3(Math.cos(a) * 0.68, Math.sin(a) * 0.2, Math.sin(a) * 0.68);
        pa = C.clone().add(off.clone().multiplyScalar(-0.25)); pb = C.clone().add(off.clone().multiplyScalar(0.75));
        A.position.copy(pa); B.position.copy(pb); aG.position.copy(pa); bG.position.copy(pb);
        A.userData.uni.t.value = B.userData.uni.t.value = lt;
        uG.L1.value.copy(pa).sub(G.position).normalize(); uG.L2.value.copy(pb).sub(G.position).normalize(); uG.rot.value = lt * 0.004; },
      overlay(ctx, lt, dur, t) {
        const p1 = project(pa, cam), p2 = project(pb, cam);
        const aw = ramp(t, tExtra - 0.2, tExtra + 0.2);
        if (aw > 0) { // the extra wobble trace around the pair
          ctx.save(); ctx.globalAlpha = aw; ctx.strokeStyle = 'rgba(255,216,77,0.9)'; ctx.lineWidth = 4; ctx.setLineDash([2, 11]); ctx.lineCap = 'round'; ctx.beginPath();
          const cx = (p1.x * 3 + p2.x) / 4, cy = (p1.y * 3 + p2.y) / 4; const pr = ease((t - tExtra + 0.2) / 1.0);
          for (let i = 0; i <= 160 * pr; i++) { const s = i / 160 * Math.PI * 4; const r = 120 + 28 * Math.sin(s * 5.5); const x = cx + Math.cos(s) * r, y = cy + Math.sin(s) * r * 0.62; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke(); ctx.restore(); }
        bigText(ctx, 'HD 224810', E.W / 2, 1110, { size: 110, color: GOLD, alpha: ramp(t, tHD - 0.05, tHD + 0.2), pop: pop(t, tHD), glow: GLOW });
        tag(ctx, "found in Gaia's new data release (DR4)", E.W / 2, 1222, ramp(t, tNew + 0.2, tNew + 0.5) * (1 - ramp(t, tExtra - 0.3, tExtra - 0.05)), { size: 32 });
        tag(ctx, 'an EXTRA wobble', E.W / 2, 1222, ramp(t, tExtra, tExtra + 0.25), { size: 40, color: '#fff', pop: pop(t, tExtra) });
      } };
  } });

  // E. The orbit diagram: inner binary (34.5 days) + the giant's circumbinary orbit (3.7 years)
  shots.push({ t0: tSunlike - 0.1, t1: tClose - 0.25, build: async () => {
    const { scene, cam } = baseScene(38);
    const L = await starSky(0.75); scene.add(L.mesh);
    const A = sunLike(0.24), B = redDwarf(0.13); scene.add(A, B);
    const aG = glowSprite(2.2, 'rgba(255,240,205,0.5)', 'rgba(255,200,120,0.06)'), bG = glowSprite(1.0, 'rgba(255,150,90,0.5)', 'rgba(255,90,40,0.06)'); scene.add(aG, bG);
    const G = await gasGiant(0.2, { atm: 0xffa860 }); scene.add(G); const uG = G.userData.uni; uG.C2.value.set(1.0, 0.42, 0.2).multiplyScalar(0.5); uG.amb.value = 0.04;
    const qA = 0.28, qB = 0.36 / 0.28 * 0.28; // binary: Sun-like closer to the barycentre than the red dwarf
    const rA = 0.22, rB = 0.62, rG = 3.3;
    const tilt = new THREE.Euler(0, 0, 0);
    const mkRing = (r, color, op, dash, gap) => { const pts = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color, dashSize: dash, gapSize: gap, transparent: true, opacity: op, depthWrite: false })); l.computeLineDistances(); scene.add(l); return l; };
    const ringA = mkRing(rA, 0xffe6a0, 0.7, 0.03, 0.025), ringB = mkRing(rB, 0xff9a6a, 0.7, 0.05, 0.04), ringG = mkRing(rG, 0x9fc0ff, 0.75, 0.12, 0.09);
    // faint orbit plane disk for depth
    const plane = new THREE.Mesh(new THREE.RingGeometry(0.05, rG * 1.25, 128, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float a; varying vec2 vP; void main(){ float r = length(vP); float g = exp(-r/1.6)*0.10 + 0.04*exp(-pow((r-${rG.toFixed(2)})/0.25,2.0)); gl_FragColor = vec4(vec3(0.45,0.55,1.0)*g*a, 1.0); }` }));
    plane.rotation.x = -Math.PI / 2; scene.add(plane);
    let pA = new THREE.Vector3(), pB = new THREE.Vector3(), pG = new THREE.Vector3();
    const T0 = tSunlike - 0.1;
    return { scene, camera: cam, bloom: [0.65, 0.5, 0.72],
      update(lt, dur) { const t = lt + T0;
        const zo = ease((t - tSwing + 0.3) / 2.6); // zoom out from the pair to the whole system
        const az = 0.35 + lt * 0.025;
        const dist = lerp(4.2, 14.5, zo), el = lerp(0.6, 0.86, zo);
        cam.position.set(Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
        cam.lookAt(0, lerp(-0.18, -0.9, zo), 0); L.mesh.position.copy(cam.position);
        const ab = 0.4 + lt * 1.6; pA.set(Math.cos(ab) * rA, 0, Math.sin(ab) * rA); pB.set(-Math.cos(ab) * rB, 0, -Math.sin(ab) * rB);
        A.position.copy(pA); B.position.copy(pB); aG.position.copy(pA); bG.position.copy(pB); A.userData.uni.t.value = B.userData.uni.t.value = lt;
        const ag = -2.75 + lt * 0.05; pG.set(Math.cos(ag) * rG, 0, Math.sin(ag) * rG); G.position.copy(pG);
        uG.L1.value.copy(pA).sub(pG).normalize(); uG.L2.value.copy(pB).sub(pG).normalize(); uG.rot.value = lt * 0.01;
        const aIn = ramp(t, tCircling - 0.2, tCircling + 0.4); ringA.material.opacity = ringB.material.opacity = 0.7 * aIn;
        const aOut = ramp(t, tSwing, tSwing + 0.8); ringG.material.opacity = 0.75 * aOut; plane.material.uniforms.a.value = 0.4 + aOut;
        ringG.geometry.setDrawRange(0, Math.floor(257 * clamp((t - tSwing) / 1.6)));
        G.visible = t > tGiant - 0.6; G.scale.setScalar(easeOut((t - tGiant + 0.6) / 0.5));
        B.visible = bG.visible = t > tRed - 0.4; const sb = easeOut((t - tRed + 0.4) / 0.5); B.scale.setScalar(Math.max(sb, 0.001)); bG.scale.setScalar(1.0 * Math.max(sb, 0.001));
      },
      overlay(ctx, lt, dur, t) {
        const a1 = project(pA, cam), b1 = project(pB, cam), g1 = project(pG, cam);
        const inner = 1 - ramp(t, tSwing - 0.2, tSwing + 0.3);
        tag(ctx, 'Sun-like star', a1.x, a1.y - 150, ramp(t, tSunlike, tSunlike + 0.3) * inner, { size: 34 });
        tag(ctx, 'red dwarf', b1.x, b1.y + 110, ramp(t, tRed, tRed + 0.3) * inner, { size: 34, border: 'rgba(255,140,90,0.75)' });
        const a34 = ramp(t, t345 - 0.1, t345 + 0.2);
        bigText(ctx, '34.5 DAYS', E.W / 2, 1110, { size: 116, color: GOLD, alpha: a34 * (1 - ramp(t, t37 - 0.35, t37 - 0.1)), pop: pop(t, t345), glow: GLOW });
        tag(ctx, 'to circle each other once', E.W / 2, 1225, ramp(t, t345 + 0.3, t345 + 0.6) * (1 - ramp(t, tSwing - 0.2, tSwing + 0.1)), { size: 34 });
        tag(ctx, 'the giant swings around BOTH stars', E.W / 2, 1225, ramp(t, tSwing + 0.1, tSwing + 0.4) * (1 - ramp(t, t20 - 0.3, t20)), { size: 34, border: 'rgba(160,190,255,0.7)' });
        bigText(ctx, '3.7 YEARS', E.W / 2, 1110, { size: 116, color: '#BFD4FF', alpha: ramp(t, t37 - 0.1, t37 + 0.2) * (1 - ramp(t, t20 - 0.3, t20 - 0.05)), pop: pop(t, t37), glow: 'rgba(140,180,255,0.5)' });
        const ag = ramp(t, tGiant, tGiant + 0.3);
        tag(ctx, 'giant world', g1.x, g1.y - 80, ag * (1 - ramp(t, t20 - 0.3, t20)), { size: 32 });
        tag(ctx, "~20× Jupiter's mass", g1.x, g1.y - 90, ramp(t, t20, t20 + 0.3), { size: 32, border: 'rgba(255,216,77,0.8)' });
        bigText(ctx, "~20X JUPITER'S MASS", E.W / 2, 1110, { size: 92, color: GOLD, alpha: ramp(t, t20 - 0.05, t20 + 0.2), pop: pop(t, t20), glow: GLOW });
        if (t > t20) { ctx.save(); ctx.globalAlpha = ramp(t, t20, t20 + 0.3); ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.shadowColor = GOLD; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(g1.x, g1.y, 46 + 10 * Math.sin(t * 4), 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      } };
  } });

  // F. Mass, not size: Jupiter vs the giant, then the planet / brown dwarf line
  shots.push({ t0: tClose - 0.25, t1: tNotWild - 0.1, build: async () => {
    const { scene, cam } = baseScene(34);
    const L = await starSky(0.8); scene.add(L.mesh);
    cam.position.set(0, 0, 0); cam.lookAt(0, 0, -1);
    const J = await gasGiant(1, { grade: 0, flip: false, shift: 0.1, atm: 0xffd8a8 }); const G = await gasGiant(1, { atm: 0xffa860 });
    const d = 16; const pj = scr(cam, 285, 560, d), pg = scr(cam, 795, 560, d); const R = px2w(cam, 205, d);
    J.position.copy(pj); G.position.copy(pg); J.scale.setScalar(R); G.scale.setScalar(R * 0.97); scene.add(J, G);
    const sunD = new THREE.Vector3(-0.85, 0.35, 0.55).normalize();
    for (const P of [J, G]) { P.userData.uni.L1.value.copy(sunD); P.userData.uni.C1.value.set(1.0, 0.96, 0.88); P.userData.uni.amb.value = 0.02; }
    G.userData.uni.L2.value.set(0.9, -0.2, 0.4).normalize(); G.userData.uni.C2.value.set(1.0, 0.42, 0.2).multiplyScalar(0.35);
    return { scene, camera: cam, bloom: [0.5, 0.45, 0.85],
      update(lt, dur) { const k = ease(lt / dur); cam.position.set(0, 0, lerp(0, -0.8, k)); cam.lookAt(0, 0, -20); L.mesh.position.copy(cam.position);
        J.userData.uni.rot.value = lt * 0.01; G.userData.uni.rot.value = lt * 0.012; },
      overlay(ctx, lt, dur, t) {
        const T0 = tClose - 0.25;
        const qj = project(pj, cam), qg = project(pg, cam);
        const a0 = ramp(t, T0 + 0.1, T0 + 0.4);
        tag(ctx, 'Jupiter', qj.x, qj.y - 285, a0, { size: 38, sub: '1 Jupiter mass' });
        tag(ctx, 'The giant', qg.x, qg.y - 285, a0, { size: 38, sub: '~20 Jupiter masses' });
        // mass tokens: 1 vs 20
        const tok = (x, y, a) => { ctx.save(); ctx.globalAlpha = a; const gr = ctx.createRadialGradient(x - 5, y - 5, 2, x, y, 16); gr.addColorStop(0, '#f6e2c4'); gr.addColorStop(0.6, '#c99a6a'); gr.addColorStop(1, '#6a4428');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); };
        tok(qj.x, qj.y + 265, a0);
        for (let i = 0; i < 20; i++) { const ti = T0 + 0.35 + i * 0.05; const cx = qg.x - 2 * 38 + (i % 5) * 38, cy = qg.y + 265 + Math.floor(i / 5) * 36; tok(cx, cy, ramp(t, ti, ti + 0.12)); }
        // the planet / brown dwarf scale card
        const ac = ramp(t, tLine - 0.4, tLine);
        if (ac > 0.01) {
          const x0 = 110, x1 = E.W - 110, y = 1112, m2x = (m) => lerp(x0, x1, m / 40);
          ctx.save(); ctx.globalAlpha = ac;
          E.roundRect(ctx, 60, 990, E.W - 120, 270, 26); ctx.fillStyle = 'rgba(6,8,24,0.72)'; ctx.fill(); ctx.strokeStyle = 'rgba(150,170,255,0.5)'; ctx.lineWidth = 3; ctx.stroke();
          const gr = ctx.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#4f8dff'); gr.addColorStop(0.3, '#7fb0ff'); gr.addColorStop(0.34, '#c07a4a'); gr.addColorStop(1, '#7a2e1c');
          E.roundRect(ctx, x0, y - 14, x1 - x0, 28, 14); ctx.fillStyle = gr; ctx.fill();
          ctx.font = '800 34px Inter'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#9cc2ff'; ctx.fillText('PLANETS', x0, 1040);
          ctx.textAlign = 'right'; ctx.fillStyle = '#e8a37a'; ctx.fillText('BROWN DWARFS', x1, 1040);
          // the line at ~13 Jupiter masses
          const xl = m2x(13); const al = ramp(t, tLine, tLine + 0.3);
          ctx.globalAlpha = ac * al; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.moveTo(xl, y - 42); ctx.lineTo(xl, y + 42); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = '700 25px Inter'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('~13 Jupiter masses', xl, y + 48);
          // the giant's marker at ~20
          const xg = m2x(20); const ag = ramp(t, tLine + 0.4, tLine + 0.7);
          ctx.globalAlpha = ac * ag; ctx.fillStyle = GOLD; ctx.shadowColor = GOLD; ctx.shadowBlur = 16; ctx.beginPath(); ctx.moveTo(xg, y - 20); ctx.lineTo(xg - 16, y - 46); ctx.lineTo(xg + 16, y - 46); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
          ctx.beginPath(); ctx.arc(xg, y, 13, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1a1200'; ctx.lineWidth = 3; ctx.stroke();
          ctx.font = '800 27px Inter'; ctx.fillStyle = GOLD; ctx.fillText('this giant (~20)', xg + 10, y - 66);
          // ESA: a planet
          const ae = ramp(t, tESAcalls + 0.15, tESAcalls + 0.4);
          ctx.restore();
          label(ctx, 'ESA calls it a PLANET', E.W / 2, 1222, { size: 38, alpha: ac * ae, color: '#7CFF8A', border: 'rgba(124,255,138,0.7)', pop: pop(t, tESAcalls + 0.15) });
        }
        const aq = ramp(t, T0 + 0.1, T0 + 0.4) * (1 - ramp(t, tLine - 0.4, tLine));
        tag(ctx, 'about the same SIZE', E.W / 2, 1100, aq, { size: 44, sub: 'but ~20× the MASS' });
      } };
  } });

  // Milky Way (shared by G, H, I)
  const R = 46, sunP = new THREE.Vector3(24, 0, 0);
  async function milkyWay({ gain = 0.7 } = {}) {
    const { scene, cam } = baseScene(40);
    const L = await starSky(gain); scene.add(L.mesh);
    const gal = galaxyPoints({ N: 120000, R, size: 0.45, seed: 11 }); scene.add(gal); gal.material.opacity = 0.75;
    scene.add(galaxyGlow(R));
    const core = glowSprite(22, 'rgba(255,230,190,0.5)', 'rgba(255,190,120,0.14)'); scene.add(core);
    const sun = glowSprite(1.4, 'rgba(255,255,255,1)', 'rgba(120,200,255,0.6)'); sun.position.copy(sunP); scene.add(sun);
    return { scene, cam, L, gal };
  }

  // G. 9,600 new planet candidates around us, ~550 as good as confirmed
  shots.push({ t0: tNotWild - 0.1, t1: tWeird - 0.1, build: async () => {
    const { scene, cam, L } = await milkyWay();
    const N = 9600, NC = 550; const r = E.rng(96);
    const pos = new Float32Array(N * 3); const cpos = new Float32Array(NC * 3);
    for (let i = 0; i < N; i++) { const a = r() * Math.PI * 2, d = Math.pow(r(), 0.62) * 6.5; const p = [sunP.x + Math.cos(a) * d, (r() - 0.5) * 0.8 * (1 - d / 9), sunP.z + Math.sin(a) * d]; pos.set(p, i * 3); if (i < NC) cpos.set(p, i * 3); }
    // shuffle order so the draw-range fill looks scattered (already random) ------------------------------------------------
    const mk = (arr, size, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      return new THREE.Points(g, new THREE.PointsMaterial({ size, color: c, map: glowSprite(64).material.map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); };
    const cand = mk(pos, 0.36, new THREE.Color(1.0, 0.78, 0.3)); const conf = mk(cpos, 0.55, new THREE.Color(0.55, 1.0, 0.6)); scene.add(cand, conf);
    const T0 = tNotWild - 0.1; let nShown = 0;
    return { scene, camera: cam, bloom: [0.75, 0.55, 0.38],
      update(lt, dur) { const t = lt + T0; const k = ease(lt / dur);
        cam.position.set(lerp(52, 34, k), lerp(40, 20, k), lerp(34, 16, k)); cam.lookAt(lerp(14, 22, k), lerp(-8, -4.5, k), lerp(4, 1.5, k)); L.mesh.position.copy(cam.position);
        nShown = Math.round(N * ease((t - tSame) / (t9600 + 0.5 - tSame))); cand.geometry.setDrawRange(0, nShown); cand.material.opacity = 0.9 * (1 - 0.55 * ramp(t, t550, t550 + 0.5));
        const ac = ramp(t, t550 - 0.1, t550 + 0.4); conf.material.opacity = 0.85 * ac; conf.geometry.setDrawRange(0, Math.round(NC * ease((t - t550 + 0.1) / 0.8))); },
      overlay(ctx, lt, dur, t) {
        const ps = project(sunP, cam);
        tag(ctx, 'Sun', ps.x, ps.y + 70, ramp(t, tNotWild, tNotWild + 0.3) * (1 - ramp(t, tSame + 0.5, tSame + 0.9)), { size: 30 });
        label(ctx, 'NOT THE WILDEST PART', E.W / 2, 1110, { size: 50, alpha: ramp(t, tNotWild + 0.6, tNotWild + 0.9) * (1 - ramp(t, tSame - 0.2, tSame + 0.1)), color: '#fff', pop: pop(t, tNotWild + 0.6) });
        const ac = ramp(t, tSame, tSame + 0.2) * (1 - ramp(t, t550 - 0.3, t550 - 0.05));
        if (ac > 0) { bigText(ctx, fmt(Math.round(9600 * ease((t - tSame) / (t9600 + 0.5 - tSame)) / 10) * 10), E.W / 2, 1090, { size: 132, color: GOLD, alpha: ac, glow: GLOW });
          tag(ctx, 'new planet candidates', E.W / 2, 1215, ac * ramp(t, t9600, t9600 + 0.3), { size: 38, sub: 'in the same Gaia data release' }); }
        const a5 = ramp(t, t550 - 0.05, t550 + 0.2);
        bigText(ctx, '~550', E.W / 2, 1090, { size: 132, color: '#7CFF8A', alpha: a5, pop: pop(t, t550), glow: 'rgba(124,255,138,0.45)' });
        tag(ctx, 'basically as good as confirmed', E.W / 2, 1215, ramp(t, tConf - 0.6, tConf - 0.3), { size: 38, border: 'rgba(124,255,138,0.7)' });
      } };
  } });

  // H. Ten candidates in the Magellanic Clouds: entirely different galaxies
  shots.push({ t0: tWeird - 0.1, t1: tAnother - 0.1, build: async () => {
    const { scene, cam, L } = await milkyWay({ gain: 0.75 });
    cam.position.set(110, 75, 135); cam.lookAt(10, -35, 10);
    const dC = cam.position.length(); const lmcP = scr(cam, 330, 760, dC * 0.95), smcP = scr(cam, 780, 860, dC * 1.05);
    const lmc = cloudPoints({ N: 26000, seed: 5, scale: 2.0, kind: 'lmc' }); lmc.position.copy(lmcP); lmc.rotation.set(0.9, 0.4, 0.3); scene.add(lmc);
    const smc = cloudPoints({ N: 11000, seed: 9, scale: 1.25, kind: 'smc' }); smc.position.copy(smcP); smc.rotation.set(0.6, -0.5, 0.2); scene.add(smc);
    const lg = glowSprite(26, 'rgba(200,215,255,0.32)', 'rgba(150,170,255,0.1)'); lg.position.copy(lmcP); scene.add(lg);
    const sg = glowSprite(14, 'rgba(200,215,255,0.28)', 'rgba(150,170,255,0.08)'); sg.position.copy(smcP); scene.add(sg);
    const tar = glowSprite(3.2, 'rgba(255,170,220,0.9)', 'rgba(255,90,160,0.3)'); tar.position.copy(lmcP).add(new THREE.Vector3(2.4, 0.8, -1.2)); scene.add(tar); // Tarantula Nebula
    const mr = E.rng(10); const marks = [];
    for (let i = 0; i < 10; i++) { const inL = i < 7; const c = inL ? lmcP : smcP; const s = inL ? 13 : 6; marks.push(c.clone().add(new THREE.Vector3((mr() - 0.5) * s, (mr() - 0.5) * s * 1.2, (mr() - 0.5) * s))); }
    const T0 = tWeird - 0.1;
    return { scene, camera: cam, bloom: [0.75, 0.55, 0.38],
      update(lt, dur) { const k = ease(lt / dur);
        cam.position.set(lerp(110, 98, k), lerp(75, 66, k), lerp(135, 122, k)); cam.lookAt(10, lerp(-35, -38, k), 10); L.mesh.position.copy(cam.position); },
      overlay(ctx, lt, dur, t) {
        const pl = project(lmcP, cam), psm = project(smcP, cam), pm = project(new THREE.Vector3(0, 0, 0), cam), ps = project(sunP, cam);
        const a0 = ramp(t, T0 + 0.3, T0 + 0.6);
        tag(ctx, 'Milky Way', pm.x, pm.y - 230, a0, { size: 34 });
        tag(ctx, 'You are here', ps.x, ps.y + 60, a0 * (1 - ramp(t, tTen - 0.3, tTen)), { size: 28 });
        tag(ctx, 'Large Magellanic Cloud', pl.x, pl.y - 150, ramp(t, tMag, tMag + 0.3), { size: 30 });
        tag(ctx, 'Small Magellanic Cloud', psm.x, psm.y + 120, ramp(t, tMag + 0.3, tMag + 0.6), { size: 30 });
        marks.forEach((m, i) => { const ti = tTen + i * 0.08; const a = ramp(t, ti, ti + 0.15); const p = project(m, cam); ring2d(ctx, p, 12, a, GOLD, 1 + 0.6 * (1 - easeOut((t - ti) / 0.25))); });
        label(ctx, 'IT GETS WEIRDER', E.W / 2, 1110, { size: 50, alpha: ramp(t, tWeird + 0.1, tWeird + 0.35) * (1 - ramp(t, tTen - 0.2, tTen)), color: '#fff', pop: pop(t, tWeird + 0.1) });
        tag(ctx, '10 candidates · Magellanic Clouds', E.W / 2, 1100, ramp(t, tTen + 0.2, tTen + 0.5), { size: 44, pop: pop(t, tTen + 0.2) });
        tag(ctx, 'entirely different galaxies', E.W / 2, 1210, ramp(t, tDiff, tDiff + 0.3), { size: 36, color: GOLD, border: 'rgba(255,216,77,0.7)' });
      } };
  } });

  // I. A star from a swallowed galaxy: a stellar stream wrapping the Milky Way
  shots.push({ t0: tAnother - 0.1, t1: tSo - 0.1, build: async () => {
    const { scene, cam, L } = await milkyWay({ gain: 0.7 });
    // stream on a tilted loop that passes close to the Sun
    const u = sunP.clone().normalize(), w = new THREE.Vector3(0, 1, 0).applyAxisAngle(u, 0.35).normalize(); // plane spanned by u and w
    const Rs = 25;
    const loop = (phi, rad = Rs) => u.clone().multiplyScalar(Math.cos(phi) * rad).add(w.clone().multiplyScalar(Math.sin(phi) * rad));
    const NS = 26000; const r = E.rng(77); const pos = new Float32Array(NS * 3), col = new Float32Array(NS * 3), phis = new Float32Array(NS), offs = [];
    const remPhi = 0.78;
    for (let i = 0; i < NS; i++) { let phi = remPhi - Math.pow(r(), 0.8) * 5.6; if (r() < 0.22) phi = remPhi + (r() + r() + r() - 1.5) * 0.25;
      const spread = 0.6 + 1.8 * Math.abs(phi - remPhi) / 6; offs.push([(r() + r() + r() - 1.5) * spread, (r() + r() + r() - 1.5) * spread, (r() - 0.5) * 3]); phis[i] = phi;
      const ww = 0.5 + r() * 0.5; col.set([ww * 1.0, ww * 0.72, ww * 0.42], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const stream = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.5, map: glowSprite(64).material.map, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(stream);
    const rem = glowSprite(10, 'rgba(255,200,140,0.5)', 'rgba(255,150,80,0.15)'); rem.position.copy(loop(remPhi)); scene.add(rem);
    const setPos = (lt) => { const nrm = u.clone().cross(w); for (let i = 0; i < NS; i++) { const phi = phis[i] - lt * 0.01; const o = offs[i]; const p = loop(phi, Rs + o[0]).add(nrm.clone().multiplyScalar(o[1])); pos.set([p.x, p.y, p.z], i * 3); } g.attributes.position.needsUpdate = true; };
    let kS = 0, best = 1e9; for (let i = 0; i < NS; i++) { const sc = Math.abs(phis[i] - 0.2) * 3 + Math.abs(offs[i][0]) + Math.abs(offs[i][1]); if (sc < best) { best = sc; kS = i; } }
    const starP = new THREE.Vector3();
    const hs = glowSprite(2.2, 'rgba(255,240,210,1)', 'rgba(255,180,90,0.6)'); hs.position.copy(starP); scene.add(hs);
    const T0 = tAnother - 0.1;
    return { scene, camera: cam, bloom: [0.75, 0.55, 0.38],
      update(lt, dur) { const t = lt + T0; const k = ease(lt / dur);
        cam.position.set(lerp(15, 14, k), lerp(22, 17, k), lerp(-84, -74, k)); cam.lookAt(lerp(12, 13, k), -3, 0); L.mesh.position.copy(cam.position);
        setPos(lt); starP.fromArray(pos, kS * 3); hs.position.copy(starP); stream.material.opacity = 0.85 * ramp(t, T0, T0 + 0.8); rem.material.opacity = ramp(t, tSmall - 0.3, tSmall + 0.3); },
      overlay(ctx, lt, dur, t) {
        const p = project(starP, cam), pr = project(loop(remPhi), cam);
        ring2d(ctx, p, 22, ramp(t, tAnother + 0.2, tAnother + 0.5), GOLD, 1 + 0.5 * (1 - easeOut((t - tAnother - 0.2) / 0.3)));
        tag(ctx, 'a star with a planet candidate', p.x, p.y - 80, ramp(t, tAnother + 0.3, tAnother + 0.6) * (1 - ramp(t, tSwallow - 0.3, tSwallow)), { size: 30 });
        tag(ctx, 'leftovers of a small galaxy', pr.x, pr.y - 90, ramp(t, tSmall, tSmall + 0.3), { size: 30, border: 'rgba(255,170,110,0.75)' });
        label(ctx, 'a star from a swallowed galaxy', E.W / 2, 1110, { size: 46, alpha: ramp(t, tLikely, tLikely + 0.3), color: '#fff', pop: pop(t, tLikely) });
        tag(ctx, 'eaten by the Milky Way billions of years ago', E.W / 2, 1222, ramp(t, tSwallow, tSwallow + 0.3), { size: 32 });
      } };
  } });

  // J. Ending: back to the double sunset, slow push
  shots.push({ t0: tSo - 0.1, t1: tEnd, build: async () => {
    const { scene, cam } = baseScene(50);
    const S = sunsetSky(); scene.add(S.mesh);
    S.uni.s1.value.copy(sdir(-4, -2.8)); S.uni.s2.value.copy(sdir(7, -0.2));
    scene.add(await skyMoon(sdir(-9, 9), 0.04, S.uni.s1.value, S.uni.s2.value)); S.uni.mD.value.copy(sdir(-9, 9)); S.uni.mR.value = 0.04;
    return { scene, camera: cam, bloom: [0.55, 0.45, 0.9],
      update(lt, dur) { const k = ease(lt / dur);
        cam.position.set(0, 0, 0); cam.lookAt(sdir(lerp(2.5, 1.0, k), lerp(-5.2, -5.6, k)));
        S.uni.camP.value.set(0.2, lerp(1.45, 1.2, k), -40 - lt * 0.7); S.uni.t.value = lt + 30; },
      overlay(ctx, lt, dur, t) {
        tag(ctx, 'HD 224810 · two suns, one giant', E.W / 2, 1060, ramp(t, tSo + 0.3, tSo + 0.6), { size: 38 });
        bigText(ctx, 'THE LEAST STRANGE', E.W / 2, 1180, { size: 100, color: GOLD, alpha: ramp(t, tLeast - 0.05, tLeast + 0.2), pop: pop(t, tLeast), glow: GLOW });
      } };
  } });

  return { duration: tEnd, shots, captions: caps, hook: 'Gaia found a planet\nwith *two suns*', xfade: 0.3 };
}
