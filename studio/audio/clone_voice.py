"""Read a Short script in Matthew's cloned voice (Shorts only; long-form is his real voice).

Setup (CPU is fine, ~7x slower than real time, needs ~5 GB free memory, run nothing else heavy):
  uv venv --python 3.11 v && uv pip install --python v/bin/python chatterbox-tts "setuptools<80" soundfile faster-whisper
  ref.wav: ~13 s of clean Matthew speech, mono 24 kHz, music removed with demucs (htdemucs vocals).
  The Dec 28, 2026 sample used 29.3-42.3 s of "Hubble Is Falling". Do NOT commit ref.wav: this repo is public.

Usage: python clone_voice.py script.txt ref.wav out.wav
Then: max_pause.py -> transcribe and compare with the script word for word -> add_music.py.
Write numbers and dates as words in script.txt (a copy is fine) so they are read correctly.
"""
import sys, re, os, numpy as np, soundfile as sf, torch, librosa
from chatterbox.tts import ChatterboxTTS
script, ref, out = sys.argv[1:4]
m = ChatterboxTTS.from_pretrained(device="cpu"); sr = m.sr
chunks = []
for p in filter(None, (q.strip() for q in open(script).read().split("\n\n"))):
    c = ""
    for s in re.split(r"(?<=[.?!])\s+", p):
        if c and len(c) + len(s) > 220: chunks.append(c); c = s
        else: c = (c + " " + s).strip()
    chunks.append(c)
os.makedirs(out + ".parts", exist_ok=True); o = []
for i, c in enumerate(chunks):
    f = f"{out}.parts/c{i:02d}.wav"          # delete one part and re-run to redo just that line
    if not os.path.exists(f):
        torch.manual_seed(int(os.environ.get("SEED", 11)) + i)
        sf.write(f, m.generate(c, audio_prompt_path=ref, exaggeration=0.5, cfg_weight=0.4, temperature=0.7).squeeze().numpy(), sr)
        print(i + 1, "/", len(chunks), c, flush=True)
    x, _ = sf.read(f); _, (a, b) = librosa.effects.trim(x, top_db=38, frame_length=1024, hop_length=256)
    x = x[max(0, a - int(.04 * sr)): b + int(.1 * sr)]; n = int(.02 * sr)
    x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    o += [x * (0.08 / np.sqrt((x ** 2).mean())), np.zeros(int(.16 * sr))]
sf.write(out, np.clip(np.concatenate(o), -1, 1), sr)
