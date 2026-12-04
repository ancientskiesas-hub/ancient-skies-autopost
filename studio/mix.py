"""Make an original ambient music bed and mix VO + music + sound effects onto a rendered video.
Usage: mix.py <video.mp4> <vo.mp3> <out.mp4> <mood> [sfx_json]
sfx_json: [[time_s, "file", gain_db], ...]
"""
import sys, json, subprocess, numpy as np, wave

SR = 48000


def music(dur, mood, seed=1):
    rng = np.random.default_rng(seed)
    t = np.arange(int(dur * SR)) / SR
    keys = {
        "warm": [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 60], [55, 59, 62, 67]],   # Am F C G
        "space": [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 60]],  # Dm Bb C Am
        "tense": [[45, 52, 55, 60], [44, 51, 55, 60], [41, 48, 53, 57], [43, 50, 55, 59]],
    }[mood]
    bar = 4.0
    out = np.zeros_like(t)
    f = lambda m: 440 * 2 ** ((m - 69) / 12)
    for i in range(int(dur / bar) + 2):
        ch = keys[i % 4]
        s0 = i * bar
        idx = (t >= s0 - 0.5) & (t < s0 + bar + 1.5)
        tt = t[idx] - s0
        env = np.clip(tt / 1.2, 0, 1) * np.clip((bar + 1.5 - tt) / 1.5, 0, 1)
        sig = np.zeros_like(tt)
        for n in ch:
            fr = f(n)
            for det in (-0.12, 0.12):
                sig += 0.5 * np.sin(2 * np.pi * fr * (1 + det / 100) * tt + rng.random() * 6)
            sig += 0.12 * np.sin(2 * np.pi * fr * 2 * tt)
        bass = 0.6 * np.sin(2 * np.pi * f(ch[0] - 12) * tt)
        out[idx] += (sig * 0.09 + bass * 0.12) * env
        # soft bell arpeggio
        for k, n in enumerate(ch + [ch[1] + 12]):
            st = s0 + k * 0.8
            bi = (t >= st) & (t < st + 2.5)
            bt = t[bi] - st
            out[bi] += 0.05 * np.sin(2 * np.pi * f(n + 12) * bt) * np.exp(-bt * 2.2)
    # simple feedback delay for space
    d = int(0.37 * SR)
    for _ in range(3):
        out[d:] += out[:-d] * 0.35
    out /= np.max(np.abs(out)) + 1e-9
    fade = np.clip(t / 1.5, 0, 1) * np.clip((dur - t) / 2.0, 0, 1)
    return (out * fade * 0.8).astype(np.float32)


def write_wav(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    video, vo, out, mood = sys.argv[1:5]
    sfx = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else []
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video], capture_output=True, text=True).stdout)
    write_wav("/tmp/music.wav", music(dur, mood))
    inputs = ["-i", video, "-i", vo, "-i", "/tmp/music.wav"]
    filt = ["[1:a]aresample=48000,volume=1.0[vo]", "[2:a]volume=0.16[mus]"]
    labels = ["[vo]", "[mus]"]
    for k, (ts, f, gain) in enumerate(sfx):
        inputs += ["-i", f]
        filt.append(f"[{3+k}:a]aresample=48000,aformat=channel_layouts=mono,volume={gain}dB,adelay={int(ts*1000)}:all=1[s{k}]")
        labels.append(f"[s{k}]")
    filt.append("".join(labels) + f"amix=inputs={len(labels)}:normalize=0:duration=longest,alimiter=limit=0.93,aformat=channel_layouts=stereo[a]")
    cmd = ["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", out]
    subprocess.run(cmd, check=True)
    print("mixed", out)
