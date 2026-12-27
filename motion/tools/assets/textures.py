# Wear mask for the lettering (alpha = paint that is missing) and a mat surface grain tile.
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
out = sys.argv[1]; r = np.random.default_rng(7); W, H = 2560, 1440
def fbm(w, h, s, seed, o=4):
    g = np.random.default_rng(seed); a = np.zeros((h, w)); amp = 1
    for i in range(o):
        k = max(1, s / 2 ** i); n = g.normal(0, 1, (int(h / k) + 3, int(w / k) + 3)); a += amp * ndi.zoom(n, (h / (n.shape[0] - 2), w / (n.shape[1] - 2)), order=3)[:h, :w]; amp *= .55
    return (a - a.mean()) / a.std()
big, mid, fine = fbm(W, H, 420, 1), fbm(W, H, 60, 2), ndi.gaussian_filter(r.normal(0, 1, (H, W)), .9); fine /= fine.std()
patch = np.clip((big - .55) / 1.1, 0, 1)                      # only some areas are worn
speck = np.clip((mid * .55 + fine * .9 + patch * 2.2 - 2.55) * 1.8, 0, 1)
im = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(im)
for _ in range(150):                                           # knife scratches
    x, y = r.uniform(0, W * 2), r.uniform(0, H * 2); a = r.normal(-.45, .3); l = r.gamma(2, 90); d.line([(x, y), (x + np.cos(a) * l, y + np.sin(a) * l)], fill=int(r.uniform(120, 255)), width=int(r.choice([2, 2, 3, 4])))
scr = np.asarray(im.resize((W, H), Image.LANCZOS)).astype(float) / 255 * np.clip(.35 + mid * .4 + patch, 0, 1)
a = np.clip(speck + scr * .8, 0, 1)
Image.fromarray(np.dstack([np.zeros((H, W, 3), np.uint8), (a * 255).astype(np.uint8)]), 'RGBA').save(f'{out}/grunge.png'); print('worn %.3f' % a.mean())
n = 512; g = np.tile(np.random.default_rng(3).normal(0, 1, (n, n)), (3, 3)); e = ndi.gaussian_filter(g, 1.1)[n:2 * n, n:2 * n]; f = ndi.gaussian_filter(g, 3.2)[n:2 * n, n:2 * n]; v = e / e.std() * .7 + f / f.std() * .5
v = np.clip(128 + v * 26, 0, 255).astype(np.uint8); Image.fromarray(v).convert('RGB').save(f'{out}/grain.png')
