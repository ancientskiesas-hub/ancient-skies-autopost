"""Cratered lunar surface as seen from orbit (110 km up), for terrain meshes in the Shorts engine.
Writes tex/lunar_orbit_h.png (16-bit height in R=high,G=low; metres = v/65535*RANGE-OFFSET), tex/lunar_orbit_n.jpg (normals),
tex/lunar_orbit_c.jpg (albedo) and a seamless close-up detail tile tex/lunar_detail_n.jpg / _c.jpg."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
rng = np.random.default_rng(8)

def noise(n, beta, seed):
    r = np.random.default_rng(seed); f = np.fft.fftfreq(n); k = np.hypot(*np.meshgrid(f, f)); k[0, 0] = 1
    s = np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) * k ** (-beta / 2)).real; return (s - s.mean()) / s.std()

def craters(h, alb, km, count, dmin, dmax, wrap=False, slope=1.9, fresh=0.05):
    n = h.shape[0]; px = n / km; u = rng.random(count)
    D = (dmin ** -slope + u * (dmax ** -slope - dmin ** -slope)) ** (-1 / slope); D = np.sort(D)[::-1]
    for d in D:
        r = d / 2 * px; R = int(np.ceil(r * 2.6)) + 1; cx, cy = rng.random(2) * n
        ix, iy = int(cx), int(cy); yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
        q = np.hypot(xx - (cx - ix), yy - (cy - iy)); th = np.arctan2(yy, xx)
        wob = 1 + 0.04 * np.sin(3 * th + rng.random() * 6) + 0.03 * np.sin(7 * th + rng.random() * 6) + 0.02 * np.sin(13 * th + rng.random() * 6)
        q = q / (r * wob)
        age = rng.random() ** 0.6                       # 1 = worn, shallow and soft
        depth = (0.2 * d if d < 15 else 1.05 * d ** 0.33) * 1000 * (1 - 0.75 * age); rim = 0.2 * depth * (1 - 0.4 * age)
        flat = 0.0 if d < 15 else min(0.6, 0.25 + d / 200)
        t = np.clip((q - flat) / (1 - flat), 0, 1); bowl = -depth + (depth + rim) * t ** (2.0 + 0.8 * (1 - age))
        eject = rim * np.clip(q, 1, None) ** -3.2 * np.clip((2.6 - q) / 1.0, 0, 1)
        z = np.where(q < 1, bowl, eject)
        if d > 15:                                        # terraced walls + central peak
            z += np.where(q < 1, 0.045 * depth * np.sin(t * 16 + wob * 9) * t * (1 - t) * 4 * (1 - age), 0)
            if rng.random() < 0.75: z += 0.4 * depth * np.exp(-(q / 0.12) ** 2) * (1 - 0.6 * age)
        X = ix + xx; Y = iy + yy
        if wrap: X %= n; Y %= n; m = np.ones_like(X, bool)
        else: m = (X >= 0) & (X < n) & (Y >= 0) & (Y < n)
        if d > 15: h[Y[m], X[m]] = h[Y[m], X[m]] * np.where(q[m] < 1, 0.35 + 0.65 * t[m] ** 3, 1) + z[m]
        else: np.add.at(h, (Y[m], X[m]), z[m])
        if rng.random() < fresh:
            ray = np.exp(-q * 0.9) * (0.55 + 0.45 * np.sin(th * int(rng.integers(9, 17)) + rng.random() * 6) ** 2); np.add.at(alb, (Y[m], X[m]), 0.33 * ray[m])

def normals(h, m_per_px, k=1.0, wrap=False):
    if wrap: gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
    else: gy, gx = np.gradient(h)
    nx, ny = -gx / m_per_px * k, -gy / m_per_px * k; l = np.sqrt(nx * nx + ny * ny + 1); return np.stack([nx / l, ny / l, 1 / l], -1)
def save_n(n, p): Image.fromarray(np.clip((n * .5 + .5) * 255, 0, 255).astype(np.uint8)).save(p, quality=93, subsampling=0)

N, KM = 4096, 1600
h = noise(N, 3.0, 1) * 900; alb = np.zeros((N, N))
craters(h, alb, KM, 420, 28, 190, slope=1.7, fresh=0.03); craters(h, alb, KM, 9000, 7, 28); craters(h, alb, KM, 52000, 2.4, 7, slope=2.2, fresh=0.02)
h += noise(N, 2.2, 2) * 60
RANGE = 24000; OFF = 12000; v = np.clip((h + OFF) / RANGE, 0, 1)
lo = (np.clip((zoom(gaussian_filter(h, 1), 0.5, order=1) + OFF) / RANGE, 0, 1) * 65535).astype(np.uint16)
Image.fromarray(np.stack([lo >> 8, lo & 255, lo * 0], -1).astype(np.uint8)).save('tex/lunar_orbit_h.png')
save_n(normals(h, KM * 1000 / N), 'tex/lunar_orbit_n.jpg')
c = 0.5 + 0.05 * noise(N, 2.6, 3) + 0.03 * noise(N, 1.4, 4) + alb; c = np.clip(c, 0.2, 1)
Image.fromarray((np.stack([c * 1.0, c * 0.975, c * 0.94], -1) * 255).clip(0, 255).astype(np.uint8)).save('tex/lunar_orbit_c.jpg', quality=92)
print('main', h.min(), h.max())
M, TK = 2048, 90
d = noise(M, 2.6, 5) * 25; a2 = np.zeros((M, M)); craters(d, a2, TK, 26000, 0.28, 3.2, wrap=True, slope=2.3, fresh=0.02); d += noise(M, 1.8, 6) * 5
save_n(normals(d, TK * 1000 / M, wrap=True), 'tex/lunar_detail_n.jpg')
c = np.clip(0.5 + 0.06 * noise(M, 1.6, 7) + a2 * 0.7, 0.2, 0.95); Image.fromarray((c * 255).astype(np.uint8)).save('tex/lunar_detail_c.jpg', quality=92)
# baked long shadows for a Sun 16 degrees up in the +X direction (u = 0.5 + x/KM)
hs = zoom(gaussian_filter(h, .7), 0.5, order=1); px = KM * 1000 / hs.shape[0]; sh = np.zeros_like(hs); tn = np.tan(np.radians(16))
for k in range(1, 60):
    s = np.full_like(hs, -1e9); s[:, :-k] = hs[:, k:]; sh = np.maximum(sh, s - hs - k * px * tn)
lit = 1 - np.clip(sh / 220, 0, 1); Image.fromarray((gaussian_filter(lit, .7) * 255).astype(np.uint8)).save('tex/lunar_orbit_s.jpg', quality=92)
