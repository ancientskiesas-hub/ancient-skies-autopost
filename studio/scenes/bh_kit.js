import * as E from '../engine.js';
const { THREE, clamp, lerp } = E;
// Black-hole kit (heaviest_black_hole + distant_quasar Shorts):
//  bhSky(): background sphere that ray-maps every pixel through a black hole: lensed procedural stars, shadow + photon ring,
//           a thin accretion disk imaged with Beloborodov's light-bending approximation (far side lensed over the top,
//           Doppler beaming, Keplerian shear), optional relativistic jets, and a lensed background star (the red giant).
//  redGiant(): convection-cell shader star with limb darkening and a glow.
//  galaxyPoints(): spiral (Milky Way) or clumpy (early-universe host) point-cloud galaxy with dust lanes.
//  spaceEnv(): PMREM environment so gold / aluminium / MLI reflect a sun and a soft sky.

const NOISE = `
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
  float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x), mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x), mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x), f.y), f.z); }
  float fbm(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
`;

export async function bhSky() {
  const sky = await E.tex('tex/night_sky.png');
  const uni = {
    sky: { value: sky }, bh: { value: new THREE.Vector3(0, 0, -1) }, nrm: { value: new THREE.Vector3(0, 1, 0.2).normalize() },
    sc: { value: 0.01 }, lensK: { value: 4.5 }, lens: { value: 1 }, gain: { value: 1 }, starGain: { value: 1 }, milky: { value: 0.9 },
    diskAmt: { value: 0 }, diskGain: { value: 1 }, rIn: { value: 3 }, rOut: { value: 14 }, spin: { value: 1 }, t: { value: 0 },
    jetAmt: { value: 0 }, jetLen: { value: 25 }, glow: { value: 0 }, hot: { value: 1 },
    gDir: { value: new THREE.Vector3(1, 0, 0) }, gRad: { value: 0 }, gOn: { value: 0 }, dense: { value: 0 },
    band: { value: 0 }, bandN: { value: new THREE.Vector3(0, 1, 0.25).normalize() }, bandC: { value: new THREE.Vector3(0, 0, -1) },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: uni, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform sampler2D sky; uniform vec3 bh, nrm, gDir; uniform vec3 bandN, bandC; uniform float band;
      uniform float sc, lensK, lens, gain, starGain, milky, diskAmt, diskGain, rIn, rOut, spin, t, jetAmt, jetLen, glow, hot, gRad, gOn, dense;
      varying vec3 vW;
      ${NOISE}
      vec3 stars(vec3 d){
        vec3 c = vec3(0.0);
        for(int L=0; L<2; L++){
          float scl = L==0 ? 140.0 : 360.0;
          vec3 p = d*scl; vec3 cell = floor(p);
          for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) for(int k=-1;k<=1;k++){
            vec3 cc = cell+vec3(i,j,k); float h = h3(cc);
            float th = (L==0 ? 0.975 : 0.955) - dense*(L==0 ? 0.03 : 0.06);
            if(h>th){
              vec3 sp = cc+vec3(h3(cc+1.3),h3(cc+2.7),h3(cc+5.1));
              vec3 sd = normalize(sp); float a = acos(clamp(dot(sd,d),-1.,1.))*scl;
              float b = (h-th)/(1.0-th); float sz = L==0 ? 0.05 : 0.035;
              vec3 tint = mix(vec3(0.75,0.85,1.0), vec3(1.0,0.8,0.55), h3(cc+9.0)*(0.6+dense*0.4));
              c += tint * (exp(-a*a/(sz*sz)) * (L==0 ? 4.0 : 1.4) + exp(-a/(sz*3.))*0.10) * b;
            }
          }
        }
        return c*starGain;
      }
      vec3 giant(vec3 s){
        float a = acos(clamp(dot(s, normalize(gDir)),-1.,1.));
        if(gOn < 0.5 || a > gRad*1.6) return vec3(0.0);
        float x = a/gRad; float mu = sqrt(max(0.0, 1.0-x*x));
        float n = fbm(s*900.0/max(gRad*60.0,1.0) + vec3(t*0.05));
        vec3 c = mix(vec3(0.7,0.12,0.02), vec3(1.0,0.52,0.2), mu)*(0.55+0.9*n)*(0.25+0.75*pow(mu,0.7))*1.1;
        return c*smoothstep(1.0,0.97,x) + vec3(1.0,0.35,0.1)*exp(-pow(max(x-1.0,0.0)*6.0,1.5))*0.3*step(1.0,x);
      }
      vec3 skyAt(vec3 s){
        vec2 uv = vec2(atan(s.z, s.x)/6.2831853+0.5, asin(clamp(s.y,-1.,1.))/3.14159265+0.5);
        vec3 col = pow(texture2D(sky, uv).rgb, vec3(2.2))*milky;
        if(band > 0.0){
          vec3 bn = normalize(bandN); float lat = asin(clamp(dot(s,bn),-1.,1.));
          vec3 sp = s - bn*dot(s,bn); float lon = acos(clamp(dot(normalize(sp), normalize(bandC)),-1.,1.));
          float d = fbm(s*7.0)*0.55 + fbm(s*19.0+5.0)*0.3 + fbm(s*47.0+2.0)*0.15;
          float l1 = smoothstep(0.40, 0.62, fbm(s*4.0 + vec3(3.0)) + 0.35*(fbm(s*16.0)-0.5));
          float l2 = smoothstep(0.45, 0.65, fbm(s*11.0 + vec3(7.0)));
          float lane = clamp(l1*exp(-pow((lat+0.012)/0.06,2.0)) + 0.7*l2*exp(-pow(lat/0.11,2.0)), 0.0, 1.0);
          float disk = exp(-pow(lat/(0.085+0.05*d),2.0)) * (0.25 + 0.75*exp(-lon/0.8));
          float bulge = exp(-(lat*lat/0.02 + lon*lon/0.07));
          vec3 bcol = mix(vec3(0.45,0.52,0.8), vec3(1.0,0.74,0.45), clamp(bulge*2.0 + exp(-lon*1.5)*0.6, 0.0, 1.0));
          float cl = pow(clamp(d,0.0,1.0), 1.6)*2.2;
          col += bcol*(disk*0.16 + bulge*0.42)*cl*(1.0-0.92*lane)*band;
          return col + stars(s)*(1.0 + band*(disk+bulge)*2.0)*(1.0-0.8*lane*min(band,1.0)) + giant(s);
        }
        return col + stars(s) + giant(s);
      }
      float bOf(float r, float cp){ float k = 1.0-1.0/r; float ca = 1.0-(1.0-cp)*k; float sa = sqrt(max(0.0,1.0-ca*ca)); return r*sa/sqrt(k); }
      vec3 bbody(float x){
        vec3 c = mix(vec3(0.45,0.06,0.01), vec3(1.0,0.38,0.08), smoothstep(0.15,0.55,x));
        c = mix(c, vec3(1.0,0.78,0.48), smoothstep(0.5,0.95,x));
        c = mix(c, vec3(0.92,0.95,1.0), smoothstep(0.95,1.6,x)*hot);
        return c;
      }
      vec4 disk(float r, vec3 d, vec3 n, vec3 z){
        vec3 u = normalize(cross(n, abs(n.y)<0.9 ? vec3(0,1,0) : vec3(1,0,0))); vec3 w = cross(n,u);
        float ph = atan(dot(d,w), dot(d,u));
        float om = spin*2.6*pow(r,-1.5);
        float a2 = ph - om*t;
        vec2 q = vec2(cos(a2), sin(a2));
        float lr = log(r);
        float tx = fbm(vec3(q*1.6, lr*7.0));
        float tx2 = fbm(vec3(q*4.5, lr*18.0+3.0));
        float tex = clamp(0.35 + 1.1*tx + 0.6*(tx2-0.5), 0.0, 1.6);
        float x = r/rIn;
        float T = pow(x,-0.75)*pow(max(0.0,1.0-sqrt(1.0/x)),0.25)*2.05;
        vec3 vdir = normalize(cross(n, d))*spin;
        float beta = clamp(sqrt(0.5/max(r-1.0,0.2)),0.0,0.62);
        float g = sqrt(1.0-1.0/r)*sqrt(1.0-beta*beta)/(1.0-beta*dot(vdir,z));
        float tc = T*g;
        float I = pow(T,2.2)*pow(g,3.0);
        float edge = smoothstep(rIn*0.98, rIn*1.12, r) * (1.0 - smoothstep(rOut*0.45, rOut, r*(0.8+0.4*tx)));
        vec3 em = bbody(tc)*I*tex*diskGain*4.0;
        float a = edge*clamp(0.25+I*1.2,0.0,1.0)*clamp(tex*1.2,0.0,1.0);
        return vec4(em*edge, a);
      }
      void main(){
        vec3 v = normalize(vW - cameraPosition);
        vec3 c = normalize(bh); vec3 z = -c;
        float th = acos(clamp(dot(v,c),-1.,1.));
        float b = th/sc;
        vec3 e = v - c*dot(v,c); float el = length(e); e = el > 1e-7 ? e/el : vec3(0,1,0);
        vec3 col;
        float thE = sc*lensK;
        if(lens < 0.5 || th > thE*14.0){ col = skyAt(v); }
        else {
          float beta = th - thE*thE/max(th,1e-5);
          vec3 s = normalize(c*cos(beta) + e*sin(beta));
          float mag = clamp(abs(th*th*th*th/(th*th*th*th - thE*thE*thE*thE+1e-9)), 1.0, 6.0);
          col = skyAt(s) * mix(1.0, mag, 0.35);
          float ring = exp(-pow((th-thE)/(thE*0.10),2.0));
          col += vec3(0.55,0.65,1.0)*ring*0.06*starGain;
          float pr = exp(-pow((b-2.62)/0.09,2.0));
          col += vec3(1.0,0.9,0.75)*pr*0.45*starGain;
          col *= smoothstep(2.55, 2.66, b);
        }
        if(diskAmt > 0.001 && b < rOut*1.6){
          vec3 n = normalize(nrm); float sg = 1.0;
          if(dot(n,z) < 0.0){ n = -n; }
          float nz = dot(n,z), ne = dot(n,e);
          float psi = atan(nz, -ne); if(psi < 0.0) psi += 3.14159265;
          float cp = cos(psi);
          vec3 d = cp*z + sin(psi)*e;
          // secondary (photon-ring) image of the far side
          if(b > 2.6 && b < 3.05){
            float r2 = rIn + (b-2.6)/0.45*(rOut-rIn)*0.5;
            vec4 d2 = disk(r2, -d, n, z);
            col = col*(1.0-d2.a*0.85*diskAmt) + d2.rgb*0.7*diskAmt;
          }
          // primary image: bisection for r with b(r,psi) = b
          float lo = 1.02, hi = rOut*1.05;
          if(bOf(hi,cp) > b && bOf(lo,cp) < b){
            for(int i=0;i<16;i++){ float mid = 0.5*(lo+hi); if(bOf(mid,cp) < b) lo = mid; else hi = mid; }
            float r = 0.5*(lo+hi);
            if(r > rIn*0.95){ vec4 d1 = disk(r, d, n, z); col = col*(1.0-d1.a*diskAmt) + d1.rgb*diskAmt; }
          }
        }
        if(jetAmt > 0.001){
          vec3 n = normalize(nrm); if(dot(n,z) < 0.0) n = -n;
          vec3 nj = n - z*dot(n,z); float njl = length(nj);
          if(njl > 1e-3){
            nj /= njl; vec3 qv = e*b; float al = dot(qv, nj); float ac = length(qv - nj*al); float L = abs(al);
            float wd = 0.22 + 0.05*L;
            float kn = fbm(vec3(L*0.22 - t*1.6*sign(al), ac*0.6, al > 0.0 ? 3.0 : 11.0));
            float core = exp(-ac*ac/(wd*wd)) * smoothstep(0.8, 3.5, L) * exp(-L/jetLen) * (0.35+1.3*kn);
            float sheath = exp(-ac*ac/(wd*wd*7.0)) * smoothstep(0.8, 3.5, L) * exp(-L/(jetLen*0.7)) * 0.22;
            float side = al > 0.0 ? 1.0 : 0.6;
            if(al < 0.0 && b < 2.62) side = 0.0;
            col += mix(vec3(0.45,0.6,1.0), vec3(0.85,0.85,1.0), kn) * (core*1.2 + sheath) * jetAmt * side;
          }
        }
        if(glow > 0.0){ col += vec3(1.0,0.86,0.66)*glow*(exp(-b/5.0)*0.6 + exp(-b/22.0)*0.25) * smoothstep(2.3, 3.2, b); }
        gl_FragColor = vec4(col*gain, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 128, 64), m);
  mesh.renderOrder = -20; mesh.frustumCulled = false;
  return { mesh, uni };
}

// Red giant: convection cells (Worley) + fBm granulation, strong limb darkening, chromospheric glow.
export function redGiant(radius = 1, { gain = 1.0 } = {}) {
  const uni = { t: { value: 0 }, gain: { value: gain } };
  const m = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `
      uniform float t, gain; varying vec3 vN; varying vec3 vP; varying vec3 vW;
      ${NOISE}
      vec2 worley(vec3 p){ vec3 i = floor(p); float d1 = 9.0, d2 = 9.0;
        for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
          vec3 c = i+vec3(x,y,z); vec3 o = vec3(h3(c), h3(c+4.1), h3(c+8.3));
          o = 0.5+0.42*sin(t*0.12 + 6.2831*o);
          float d = length(c+o-p); if(d<d1){ d2=d1; d1=d; } else if(d<d2){ d2=d; } }
        return vec2(d1, d2-d1); }
      void main(){
        vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
        float mu = clamp(dot(N,V),0.0,1.0);
        vec3 p = normalize(vP);
        vec3 wp = p*2.4 + 0.55*vec3(fbm(p*3.0+t*0.02), fbm(p*3.0+7.0), fbm(p*3.0+13.0));
        vec2 w1 = worley(wp);
        float big = 1.0 - smoothstep(0.05, 0.95, w1.x);          // giant convection cells: bright centres, soft dark edges
        float lane = smoothstep(0.0, 0.22, w1.y);
        vec2 w2 = worley(p*9.0 + 0.4*vec3(fbm(p*8.0)));
        float fine = 1.0 - 0.45*smoothstep(0.1, 0.8, w2.x);
        float n = fbm(p*6.0 + vec3(t*0.03));
        float I = (0.45 + 0.55*big) * (0.78 + 0.22*lane) * fine * (0.7 + 0.6*n);
        float ld = 0.18 + 0.82*pow(mu, 0.7);                    // strong limb darkening
        vec3 hotc = vec3(1.0, 0.58, 0.24), coolc = vec3(0.6, 0.1, 0.02);
        vec3 c = mix(coolc, hotc, clamp(I*ld*1.05, 0.0, 1.0)) * I * ld;
        c = mix(c, c*vec3(1.0,0.5,0.3), pow(1.0-mu, 2.0));      // limb reddening
        gl_FragColor = vec4(c*gain*1.35, 1.0);
      }`,
  });
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 160, 96), m); g.add(mesh);
  g.add(E.atmosphere(radius * 1.012, 0xff6a2a, 2.2, 1.4, true));
  g.add(E.atmosphere(radius * 1.18, 0xff4a14, 5.0, 0.55));
  const halo = glowSprite(radius * 5.0, 'rgba(255,150,80,0.22)', 'rgba(255,70,20,0.08)'); halo.renderOrder = -5; g.add(halo);
  g.userData = { uni, mesh, halo };
  return g;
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

// Spiral galaxy (Milky Way-like, radius ~46 units ≈ 50,000 ly) or a compact clumpy early-universe galaxy.
export function galaxyPoints({ N = 110000, seed = 11, kind = 'spiral', R = 46, size = 0.5 } = {}) {
  const r = E.rng(seed); const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const armA = (rad, arm) => arm * Math.PI / 2 + Math.log(rad) * 2.3;
  const clumps = Array.from({ length: 14 }, () => { const a = r() * Math.PI * 2, d = Math.pow(r(), 0.7) * R * 0.55; return [Math.cos(a) * d, (r() - 0.5) * R * 0.15, Math.sin(a) * d * 0.8, 0.6 + r() * 2.2]; });
  for (let i = 0; i < N; i++) {
    let x, y, z, cr, cg, cb;
    if (kind === 'spiral') {
      const u = r();
      if (u < 0.2) { const rad = Math.pow(r(), 1.7) * R * 0.16; const a = r() * Math.PI * 2; const bar = 1 + 0.6 * Math.exp(-rad / 4);
        x = Math.cos(a) * rad * bar; z = Math.sin(a) * rad * 0.62; y = (r() - 0.5) * 2.4 * Math.exp(-rad / 5); const w = 0.2 + r() * 0.35; cr = w; cg = w * 0.8; cb = w * 0.55; }
      else {
        const arm = Math.floor(r() * 4); const rad = R * 0.09 + Math.pow(r(), 0.85) * R; const spread = (r() - 0.5) * (1.0 - rad / (R * 2.6)) * (u < 0.75 ? 0.55 : 1.6);
        const a = armA(rad, arm) + spread; x = Math.cos(a) * rad; z = Math.sin(a) * rad; y = (r() - 0.5) * 0.8 * (1 - rad / (R * 1.4));
        const lane = Math.abs(spread + 0.16) < 0.06 ? 0.25 : 1.0; // dark dust lane on the inner edge of each arm
        const w = (0.3 + r() * 0.6) * lane; const young = Math.abs(spread) < 0.12 && r() < 0.25;
        if (young) { const pink = r() < 0.25; cr = pink ? w * 1.3 : w * 0.62; cg = pink ? w * 0.42 : w * 0.78; cb = pink ? w * 0.7 : w * 1.25; }
        else { const warm = clamp(1 - rad / (R * 0.45)); cr = w * (0.78 + 0.22 * warm); cg = w * (0.78 + 0.05 * warm); cb = w * (1.0 - 0.4 * warm); }
      }
    } else {
      const c = clumps[Math.floor(r() * clumps.length)]; const s = c[3]; const g = () => (r() + r() + r() - 1.5) * s;
      if (r() < 0.35) { const rad = Math.pow(r(), 1.5) * R * 0.6; const a = r() * Math.PI * 2, b2 = Math.acos(2 * r() - 1); x = rad * Math.sin(b2) * Math.cos(a); y = rad * Math.cos(b2) * 0.5; z = rad * Math.sin(b2) * Math.sin(a); }
      else { x = c[0] + g(); y = c[1] + g() * 0.6; z = c[2] + g(); }
      const w = 0.3 + r() * 0.6; const blue = r() < 0.55; cr = blue ? w * 0.6 : w * 1.0; cg = blue ? w * 0.75 : w * 0.6; cb = blue ? w * 1.25 : w * 0.75;
      if (r() < 0.12) { cr = w * 1.3; cg = w * 0.4; cb = w * 0.65; }
    }
    pos.set([x, y, z], i * 3); col.set([cr, cg, cb], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sprite = glowSprite(64).material.map;
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size, map: sprite, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  return pts;
}

// Soft painted glow disk under the spiral points (gives the arms body and the dust lanes contrast).
export function galaxyGlow(R = 46) {
  const S = 1024; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const cx = S / 2; const k = S / 2 / (R * 1.15);
  x.globalCompositeOperation = 'lighter';
  const core = x.createRadialGradient(cx, cx, 0, cx, cx, R * 0.35 * k); core.addColorStop(0, 'rgba(255,225,170,0.9)'); core.addColorStop(0.4, 'rgba(255,190,120,0.35)'); core.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = core; x.beginPath(); x.ellipse(cx, cx, R * 0.35 * k * 1.4, R * 0.35 * k * 0.9, 0, 0, Math.PI * 2); x.fill();
  for (let arm = 0; arm < 4; arm++) {
    for (let rad = R * 0.09; rad < R; rad += 0.35) {
      const a = arm * Math.PI / 2 + Math.log(rad) * 2.3; const px = cx + Math.cos(a) * rad * k, py = cx + Math.sin(a) * rad * k;
      const s = (2.2 + rad * 0.09) * k; const gg = x.createRadialGradient(px, py, 0, px, py, s);
      const al = 0.05 * (1 - rad / R);
      gg.addColorStop(0, `rgba(150,170,255,${al})`); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(px - s, py - s, s * 2, s * 2);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.3, R * 2.3), new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; return m;
}

// Environment for metals: black space, a hot sun, a faint blue-grey sky dome and a couple of soft fill cards.
export function spaceEnv(sunDir = new THREE.Vector3(-1, -0.5, 0.6), { fill = 0, renderer = null } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x040508);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(6, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 27, 22) }));
  sun.position.copy(sunDir.clone().normalize().multiplyScalar(80)); s.add(sun);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vP; void main(){ float h = vP.y*0.5+0.5; vec3 c = mix(vec3(0.02,0.022,0.03), vec3(0.10,0.12,0.18), h); gl_FragColor = vec4(c,1.); }` }));
  s.add(dome);
  const card = (pos, w, h, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.copy(pos); m.lookAt(0, 0, 0); s.add(m); };
  card(new THREE.Vector3(60, 40, 40), 40, 25, new THREE.Color(0.9, 0.95, 1.1));
  card(new THREE.Vector3(-50, 30, -60), 50, 18, new THREE.Color(0.35, 0.4, 0.55));
  card(new THREE.Vector3(0, -70, 30), 70, 30, new THREE.Color(0.25, 0.2, 0.16));
  if (fill) { // a broad warm-white soft box arc (lets gold mirrors read as gold, like agency renders)
    for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; card(new THREE.Vector3(Math.cos(a) * 70, 10 + i * 6, Math.sin(a) * 70), 34, 60, new THREE.Color(1.0 * fill, 0.92 * fill, 0.8 * fill)); }
    card(new THREE.Vector3(30, 70, 0), 80, 40, new THREE.Color(0.7 * fill, 0.75 * fill, 0.85 * fill));
  }
  const pm = new THREE.PMREMGenerator(renderer || E.renderer);
  const env = pm.fromScene(s, 0.02).texture; pm.dispose();
  return env;
}
