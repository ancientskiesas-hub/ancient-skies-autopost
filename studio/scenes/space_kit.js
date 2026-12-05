import * as E from '../engine.js';
const { THREE, ramp, smooth, ease, easeOut, clamp, lerp, label, bigText, project } = E;
// Shared space-scene helpers (from 'The Closest Black Hole' Short): lensing sky + procedural stars, glow sprites, accretion disk, base scene, label tag.
// ---------- gravitational-lensing sky (dormant black hole: no disk, just bent starlight) ----------
export async function lensSky() {
  const sky = await E.tex('tex/night_sky.png');
  const uni = { sky: { value: sky }, bh: { value: new THREE.Vector3(0, 0, -1) }, thE: { value: 0.12 }, shadow: { value: 0.05 }, lens: { value: 1 }, gain: { value: 1.0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: uni, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform sampler2D sky; uniform vec3 bh; uniform float thE, shadow, lens, gain; varying vec3 vW;
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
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
              c += tint * (exp(-a*a/(sz*sz)) * (L==0 ? 4.0 : 1.4) + exp(-a/(sz*3.))*0.10) * b;
            }
          }
        }
        return c;
      }
      vec3 skyAt(vec3 s){
        vec2 uv = vec2(atan(s.z, s.x)/6.2831853+0.5, asin(clamp(s.y,-1.,1.))/3.14159265+0.5);
        vec3 col = pow(texture2D(sky, uv).rgb, vec3(2.2))*0.9;
        return col + stars(s);
      }
      void main(){
        vec3 v = normalize(vW - cameraPosition);
        vec3 c = normalize(bh);
        float th = acos(clamp(dot(v,c),-1.,1.));
        vec3 col;
        if(lens < 0.5 || th > thE*12.0){ col = skyAt(v); }
        else {
          vec3 ax = cross(c, v); float sl = length(ax);
          vec3 perp = sl > 1e-6 ? normalize(cross(ax/sl, c)) : vec3(0,1,0);
          float beta = th - thE*thE/max(th,1e-4);
          vec3 s = normalize(c*cos(beta) + perp*sin(beta));
          float mag = clamp(abs(th*th*th*th/(th*th*th*th - thE*thE*thE*thE+1e-6)), 1.0, 6.0);
          col = skyAt(s) * mix(1.0, mag, 0.35);
          // ring glow of piled-up starlight + photon ring and shadow
          float ring = exp(-pow((th-thE)/(thE*0.10),2.0));
          col += vec3(0.55,0.65,1.0)*ring*0.10;
          float pr = exp(-pow((th-shadow*1.04)/(shadow*0.05),2.0));
          col += vec3(1.0,0.92,0.8)*pr*0.55;
          col *= smoothstep(shadow*0.98, shadow*1.03, th);
        }
        gl_FragColor = vec4(col*gain, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 96, 64), m);
  mesh.renderOrder = -20;
  return { mesh, uni };
}

export function glowSprite(size, inner = 'rgba(255,255,255,1)', mid = 'rgba(170,200,255,0.5)') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, inner); g.addColorStop(0.08, inner); g.addColorStop(0.25, mid); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  s.scale.set(size, size, 1); return s;
}

// Accretion disk (only used as a "what it is NOT doing" ghost)
export function diskGhost(r0, r1) {
  const m = new THREE.ShaderMaterial({
    uniforms: { a: { value: 1 }, t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float a, t; varying vec2 vP;
      void main(){ float r = length(vP); float ang = atan(vP.y,vP.x);
        float k = smoothstep(${r0.toFixed(3)}, ${(r0 * 1.15).toFixed(3)}, r) * (1.0 - smoothstep(${(r1 * 0.6).toFixed(3)}, ${r1.toFixed(3)}, r));
        float sw = 0.6 + 0.4*sin(ang*3.0 - r*9.0 + t*2.0) * sin(ang*7.0 + r*4.0 - t);
        vec3 c = mix(vec3(1.0,0.55,0.18), vec3(1.0,0.9,0.7), smoothstep(${(r1 * 0.7).toFixed(3)}, ${r0.toFixed(3)}, r));
        gl_FragColor = vec4(c*k*sw*a*1.6, k*a); }`,
  });
  return new THREE.Mesh(new THREE.RingGeometry(r0, r1, 256, 8), m);
}

export function baseScene(fov = 40) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const cam = new THREE.PerspectiveCamera(fov, E.W / E.H, 0.01, 2000);
  return { scene, cam };
}

export function tag(ctx, text, x, y, a, opt = {}) { label(ctx, text, x, y, { size: 40, alpha: a, ...opt }); }

