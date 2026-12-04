import * as E from '../engine.js';
const { THREE } = E;
export const ll = (lat, lon, r = 1) => {
  const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};
// start time of the first caption chunk containing `phrase` (after `after` seconds)
export function at(caps, phrase, after = -1) {
  const p = phrase.toLowerCase();
  for (const c of caps) {
    if (c.t0 < after) continue;
    const txt = c.words.map((w) => w.w.toLowerCase()).join(' ');
    const i = txt.indexOf(p);
    if (i >= 0) { const k = txt.slice(0, i).split(' ').filter(Boolean).length; return c.words[Math.min(k, c.words.length - 1)].t; }
  }
  throw new Error('phrase not found: ' + phrase);
}
export function waterBall(radius) {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: 0x1d6fe0, roughness: 0.28, metalness: 0.0, clearcoat: 0.5, clearcoatRoughness: 0.25, emissive: 0x0a2c6a, emissiveIntensity: 0.45, specularIntensity: 0.5 });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 128, 96), m));
  g.add(E.atmosphere(radius * 1.002, 0x9fd8ff, 2.2, 0.9, true));
  g.add(E.atmosphere(radius * 1.06, 0x4aa8ff, 5, 0.5));
  return g;
}
