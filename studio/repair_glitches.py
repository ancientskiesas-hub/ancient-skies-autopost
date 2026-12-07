"""Remove single-frame black-tile glitches and cut a frame interval. repair.py in.mp4 out_video.mp4 cut_from_s cut_to_s"""
import subprocess, numpy as np, sys
src, dst = sys.argv[1], sys.argv[2]; c0, c1 = float(sys.argv[3]), float(sys.argv[4])
W, H, F = 1920, 1080, 30
f0, f1 = round(c0 * F), round(c1 * F)
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=10**8)
enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(F), '-i', '-',
                        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', dst], stdin=subprocess.PIPE, bufsize=10**8)
def read():
    b = dec.stdout.read(W * H * 3)
    return None if len(b) < W * H * 3 else np.frombuffer(b, np.uint8).reshape(H, W, 3)
def lum(f): return f.reshape(H // 20, 20, W // 20, 20, 3).mean(axis=(1, 3, 4))
prev, cur, nxt = None, read(), read(); i = 0; fixed = []
while cur is not None:
    out = cur
    if prev is not None and nxt is not None:
        lc, lp, ln = lum(cur), lum(prev), lum(nxt)
        bad = (lc < 6) & (np.minimum(lp, ln) > lc + 22)
        if bad.sum() >= 6:   # a black tile at least ~6 blocks (120x120 px) big
            m = (cur.max(axis=2) < 12) & (np.minimum(prev.max(axis=2), nxt.max(axis=2)) > 30)
            out = cur.copy(); avg = ((prev.astype(np.uint16) + nxt) // 2).astype(np.uint8)
            out[m] = avg[m]; fixed.append(i)
    if not (f0 <= i < f1): enc.stdin.write(out.tobytes())
    prev, cur, nxt = cur, nxt, read(); i += 1
enc.stdin.close(); enc.wait()
print('frames', i, 'fixed', len(fixed), fixed[:60])
