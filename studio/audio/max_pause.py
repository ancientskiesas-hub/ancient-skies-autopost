"""Shorten every pause/breath gap in a cleaned voiceover to at most MAX seconds (Matthew: max ~0.3 s).
Usage: max_pause.py in.wav out.wav map.json [--max 0.3] [--db -34]
map.json: list of [orig_start, orig_end, new_start] kept segments, to remap word timings.
Breaths quieter than --db count as pause. Word endings are protected by 60 ms of padding."""
import sys, json, argparse, numpy as np, soundfile as sf
ap = argparse.ArgumentParser(); ap.add_argument('inp'); ap.add_argument('out'); ap.add_argument('map')
ap.add_argument('--max', type=float, default=0.3); ap.add_argument('--db', type=float, default=-34)
a = ap.parse_args()
x, sr = sf.read(a.inp)
mono = x if x.ndim == 1 else x.mean(1)
hop = int(0.01 * sr); n = len(mono) // hop
rms = np.array([np.sqrt(np.mean(mono[i*hop:(i+1)*hop]**2) + 1e-12) for i in range(n)])
db = 20 * np.log10(rms); quiet = db < a.db
# find quiet runs
runs = []; i = 0
while i < n:
    if quiet[i]:
        j = i
        while j < n and quiet[j]: j += 1
        runs.append((i * 0.01, j * 0.01)); i = j
    else: i += 1
dur = len(mono) / sr; PAD = 0.06
cuts = []
for s, e in runs:
    if s <= 0.001: cuts.append((0, max(0, e - 0.12))); continue          # lead-in
    if e >= dur - 0.02: cuts.append((s + 0.25, dur)); continue           # tail
    if e - s > a.max:
        keep_l = PAD + (a.max - 2 * PAD) / 2; keep_r = a.max - keep_l
        cuts.append((s + keep_l, e - keep_r))
segs = []; p = 0.0
for s, e in cuts:
    if s > p: segs.append((p, s))
    p = max(p, e)
if p < dur: segs.append((p, dur))
out = []; m = []; pos = 0.0; f = int(0.008 * sr)
for s, e in segs:
    seg = x[int(s*sr):int(e*sr)].copy()
    if len(seg) > 2*f: seg[:f] *= np.linspace(0, 1, f)[:, None] if seg.ndim > 1 else np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)[:, None] if seg.ndim > 1 else np.linspace(1, 0, f)
    out.append(seg); m.append([round(s, 3), round(e, 3), round(pos, 3)]); pos += e - s
sf.write(a.out, np.concatenate(out), sr); json.dump(m, open(a.map, 'w'))
print(f'{a.inp}: {dur:.1f}s -> {pos:.1f}s, {len(cuts)} gaps shortened')
