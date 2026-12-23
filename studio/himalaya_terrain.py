"""Himalayan valley with two rivers (Alaknanda and Mandakini) meeting: tex/him_h.png (16-bit), him_c.jpg, him_n.jpg, him_w.jpg (river mask + flow)."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates
N = 1536; rng = np.random.default_rng(21)
def fbm(beta, seed, n=N):
    r = np.random.default_rng(seed); f = np.fft.fftfreq(n); k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1; s = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) * k ** (-beta / 2)).real; return (s - s.mean()) / s.std()
yy, xx = np.mgrid[0:N, 0:N] / N - .5    # x right, y toward the viewer (+)
def ridged(freq, oct_, seed):
    # gradient-weighted ridged multifractal: sharp crests, smooth flanks, detail that fades in the valleys
    r = np.random.default_rng(seed); out = 0; amp = 1.; w = 1.; tot = 0
    for o in range(oct_):
        n = int(freq * 2 ** o) + 3; g = r.standard_normal((n, n)); c = np.linspace(1, n - 2, N); v = map_coordinates(g, np.meshgrid(c, c, indexing='ij'), order=3, mode='reflect') * .62
        v = (1 - np.abs(np.clip(v, -1, 1))) ** 2; out = out + v * amp * w; w = np.clip(v * 1.5, 0, 1); tot += amp; amp *= .47
    return out / tot
wx, wy = fbm(4, 41) * 26, fbm(4, 42) * 26; h = ridged(4.2, 8, 6); I = np.mgrid[0:N, 0:N]; h = map_coordinates(h, [np.clip(I[0] + wy, 0, N - 1), np.clip(I[1] + wx, 0, N - 1)], order=1)
h = (h - h.min()) / (h.max() - h.min()); h = .08 + h * (.24 + 1.15 * np.clip(.20 - yy, 0, 1))          # higher peaks toward the back
def path(P, n=1400):
    P = np.array(P); t = np.linspace(0, 1, len(P)); q = np.linspace(0, 1, n); from scipy.interpolate import CubicSpline; return np.stack([CubicSpline(t, P[:, 0])(q), CubicSpline(t, P[:, 1])(q)], 1)
A = path([(-.42, -.5), (-.33, -.36), (-.36, -.24), (-.22, -.13), (-.17, .0), (-.08, .075), (.0, .14)]); B = path([(.40, -.5), (.34, -.35), (.38, -.22), (.23, -.12), (.20, .0), (.09, .075), (.0, .14)]); C = path([(.0, .14), (-.05, .24), (.05, .34), (.0, .5)])
mask = np.zeros((N, N)); lev = np.full((N, N), np.nan); wid = np.zeros((N, N)); who = np.zeros((N, N)); prog = np.zeros((N, N))
for P, l0, l1, w, id_ in ((A, .20, .075, 5.6, 1), (B, .20, .075, 5.6, 2), (C, .075, .03, 8.5, 3)):
    for k, (x, y) in enumerate(P):
        i, j = int((y + .5) * N), int((x + .5) * N)
        if 0 <= i < N and 0 <= j < N: mask[i, j] = 1; lev[i, j] = l0 + (l1 - l0) * k / len(P); wid[i, j] = w; who[i, j] = id_; prog[i, j] = k / len(P)
d, idx = distance_transform_edt(mask == 0, return_indices=True); L = gaussian_filter(lev[idx[0], idx[1]], 6); Wd = wid[idx[0], idx[1]]; Wh = who[idx[0], idx[1]]
dd = np.maximum(0, d - Wd * 1.1) / N; valley = L + .85 * dd * (.9 + .15 * fbm(4, 47)) + .16 * h * np.clip(dd / .06, 0, 1); t = np.clip((dd - .015) / .20, 0, 1); t = t * t * (3 - 2 * t); H = np.minimum(valley, h + 9 * (1 - 0)) * (1 - t) + np.maximum(h, L) * t; H = np.where(d < Wd * 1.1, L - .004, H); H = np.maximum(H, L - .004); H = gaussian_filter(H, 1.1)
river = np.clip((Wd * 1.35 - d) / 2.2, 0, 1)
v = (np.clip(H / 1.3, 0, 1) * 65535).astype(np.uint16); Image.fromarray(np.stack([v >> 8, v & 255, v * 0], -1).astype(np.uint8)).save('tex/him_h.png'); np.save('/tmp/H.npy', H)
S = .27; gy, gx = np.gradient(H * S * N); sl = np.hypot(gx, gy); nz = 1 / np.sqrt(1 + sl ** 2); Image.fromarray(((np.stack([-gx * nz, -gy * nz, nz], -1) * .5 + .5) * 255).astype(np.uint8)).save('tex/him_n.jpg', quality=93, subsampling=0)
n1, n2 = fbm(2.0, 51), fbm(1.2, 52); rock = np.array([.36, .32, .29]) * (1 + .16 * n1 + .1 * n2)[..., None]; forest = np.array([.085, .15, .06]) * (1 + .25 * n2 + .15 * n1)[..., None]; grass = np.array([.27, .27, .13]) * (1 + .15 * n1)[..., None]; snow = np.array([.93, .95, 1.])[None, None]
c = rock; f = np.clip((.44 + .04 * n1 - H) / .10, 0, 1) * np.clip((1.25 - sl) / .5, 0, 1); c = c * (1 - f[..., None]) + forest * f[..., None]; g = np.clip((.17 - H + .02 * n1) / .06, 0, 1) * np.clip((.55 - sl) / .3, 0, 1); c = c * (1 - g[..., None]) + grass * g[..., None]
sn = np.clip((H - .36 - .04 * n1) / .08, 0, 1) * np.clip((2.6 - sl) / .9, 0, 1); c = c * (1 - sn[..., None]) + snow * sn[..., None]; bank = np.clip((Wd * 2.6 - d) / 5, 0, 1)[..., None] * (1 - river[..., None]); c = c * (1 - .7 * bank) + np.array([.50, .47, .42]) * .7 * bank
Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save('tex/him_c.jpg', quality=92)
Image.fromarray(np.stack([river * 255, np.where(Wh == 1, 255, np.where(Wh == 3, 128, 0)), prog[idx[0], idx[1]] * 255], -1).astype(np.uint8)).save('tex/him_w.png')
print(H.min(), H.max())
