// Master scene for the long-form "The Star of Bethlehem: What Astronomers Think It Really Was".
// Each part module (sob_a … sob_d) returns its own shots in absolute time; we stitch them in order.
import * as A from './sob_a.js';
import * as B from './sob_b.js';
import * as C from './sob_c.js';
import * as D from './sob_d.js';
export const ENGINE = './engine16.js';
export const CAPS = 'star_of_bethlehem';

export async function config(caps) {
  const parts = [await A.partShots(caps), await B.partShots(caps), await C.partShots(caps), await D.partShots(caps)];
  const shots = parts.flat().sort((a, b) => a.t0 - b.t0);
  for (let i = 0; i < shots.length - 1; i++) shots[i].t1 = shots[i + 1].t0;
  const duration = Math.round((caps[caps.length - 1].t1 + 0.4) * 100) / 100;
  shots[shots.length - 1].t1 = duration;
  return { duration, shots, captions: caps, xfade: 0.4 };
}
