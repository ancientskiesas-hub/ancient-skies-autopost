"""Add the Ancient Skies music bed under a finished voiceover.

This is the same soft ambient bed used in "The Real Sounds of Space" (warm pad chords, a slow
bell arpeggio and a light echo), generated fresh to the exact length of the voiceover.

Usage:
  python add_music.py voice.wav out.wav [--clips clips.json] [--level 0.10]

  voice.wav   the cleaned voiceover (any sample rate, mono or stereo)
  out.wav     voice + music, loudness-normalised to -15 LUFS (YouTube-friendly)
  --clips     optional JSON list of {"start": s, "end": s}: the music fades out around these
              (use it for real NASA sound clips so nothing talks over them)
  --level     music level under the voice (default 0.10, the level Matthew approved)
  --seed      change it for a different chord voicing per video (default 3)
"""
import argparse, json, subprocess, tempfile, os
import numpy as np, soundfile as sf

ap = argparse.ArgumentParser()
ap.add_argument("voice"); ap.add_argument("out")
ap.add_argument("--clips"); ap.add_argument("--level", type=float, default=0.10)
ap.add_argument("--seed", type=int, default=3)
a = ap.parse_args()

SR = 24000
info = sf.info(a.voice)
dur = info.frames / info.samplerate + 2
N = int(dur * SR)
rng = np.random.default_rng(a.seed)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
keys = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 60]]
out = np.zeros(N, np.float32); bar = 4.0
for i in range(int(dur / bar) + 1):
    ch = keys[i % 4]; s0 = i * bar
    lo = max(0, int((s0 - 0.5) * SR)); hi = min(N, int((s0 + bar + 1.5) * SR))
    if lo >= hi: continue
    tt = np.arange(lo, hi) / SR - s0
    env = np.clip((tt + 0.5) / 1.2, 0, 1) * np.clip((bar + 1.5 - tt) / 1.5, 0, 1)
    sig = np.zeros_like(tt)
    for n in ch:
        for det in (-0.12, 0.12): sig += 0.5 * np.sin(2 * np.pi * f(n) * (1 + det / 100) * tt + rng.random() * 6)
        sig += 0.12 * np.sin(2 * np.pi * f(n) * 2 * tt)
    out[lo:hi] += (sig * 0.09 + 0.6 * np.sin(2 * np.pi * f(ch[0] - 12) * tt) * 0.12) * env
    for k, n in enumerate(ch + [ch[1] + 12]):
        st = s0 + k * 0.8; a2 = int(st * SR); b2 = min(N, int((st + 2.5) * SR))
        if a2 >= b2: continue
        bt = np.arange(a2, b2) / SR - st
        out[a2:b2] += 0.05 * np.sin(2 * np.pi * f(n + 12) * bt) * np.exp(-bt * 2.2)
d = int(0.37 * SR)
for _ in range(3): out[d:] += out[:-d] * 0.35
out /= np.max(np.abs(out))

gain = np.full(N, a.level, np.float32)
if a.clips:
    for c in json.load(open(a.clips)):
        lo = max(0, int((c["start"] - 0.6) * SR)); hi = min(N, int((c["end"] + 0.6) * SR))
        L = hi - lo; r = min(int(0.5 * SR), L // 2)
        env = np.zeros(L, np.float32); env[:r] = np.linspace(1, 0, r); env[L - r:] = np.linspace(0, 1, r)
        gain[lo:hi] = np.minimum(gain[lo:hi], a.level * env)
r = int(2 * SR); gain[:r] *= np.linspace(0, 1, r, dtype=np.float32)
r = int(3 * SR); gain[-r:] *= np.linspace(1, 0, r, dtype=np.float32)

with tempfile.TemporaryDirectory() as td:
    bed = os.path.join(td, "bed.wav")
    sf.write(bed, (out * gain).astype(np.float32), SR, subtype="PCM_16")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", a.voice, "-i", bed, "-filter_complex",
                    "[0:a]aresample=48000,aformat=channel_layouts=stereo[v];[1:a]aresample=48000,aformat=channel_layouts=stereo[m];"
                    "[v][m]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11[o]",
                    "-map", "[o]", "-ar", "48000", a.out], check=True)
print(f"music added: {a.out} ({dur - 2:.1f}s)")
