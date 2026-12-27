# Remove the 3M marks from the mask artwork: the panel shading and its grain are rebuilt, the paint splash is closed.
import sys, numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
src, dst = sys.argv[1:3]; im = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32); rgb, al = im[..., :3].copy(), im[..., 3]; H, W = al.shape
def poly(pts, o, s, ss=4, soft=.0):
    m = Image.new('L', (W * ss, H * ss), 0); ImageDraw.Draw(m).polygon([((o[0] + x / s) * ss, (o[1] + y / s) * ss) for x, y in pts], fill=255); a = np.asarray(m.resize((W, H), Image.BOX)).astype(np.float32) / 255
    return cv2.GaussianBlur(a, (0, 0), soft) if soft else a
def smooth(rgb, known, hole, sig):                    # colour of the surroundings carried into the hole, near pixels count most
    out = np.zeros_like(rgb); w = np.zeros(known.shape, np.float32); k = known.astype(np.float32)
    for s in sig:
        n = cv2.GaussianBlur(k, (0, 0), s); v = cv2.GaussianBlur(rgb * k[..., None], (0, 0), s) / np.maximum(n, 1e-6)[..., None]; c = np.clip(n / .02, 0, 1) * (1 - w); out += v * c[..., None]; w += c
    return out / np.maximum(w, 1e-6)[..., None]
lum = rgb @ np.array([.2126, .7152, .0722], np.float32); sat = rgb.max(2) - rgb.min(2)
O1, S1 = (1190, 540), 3.3
letters = poly([(322, 445), (345, 385), (398, 336), (470, 318), (515, 318), (510, 290), (622, 228), (642, 232), (708, 278), (688, 188), (798, 128), (815, 136), (1020, 352), (1012, 368), (942, 408), (922, 398), (900, 442), (848, 468), (832, 462), (806, 470), (812, 492), (790, 520), (776, 540), (738, 548), (706, 540), (694, 474), (640, 446), (590, 440), (540, 452), (512, 484), (500, 512), (470, 534), (440, 520), (400, 520), (352, 516), (330, 492)], O1, S1) > .5
splash = poly([(405, 580), (428, 548), (470, 536), (508, 510), (524, 474), (552, 452), (600, 438), (655, 446), (694, 478), (712, 512), (706, 545), (672, 582), (640, 600), (600, 622), (556, 640), (498, 640), (450, 615)], O1, S1, soft=.7)
# 1. panel under the letters
box = poly([(120, 40), (690, 40), (1210, 380), (1010, 620), (700, 520), (300, 760), (150, 420)], O1, S1) > .5; pink = (rgb[..., 0] > rgb[..., 1] + 45); dark = lum < 52
both = letters | (splash > .05); clean = box & ~cv2.dilate(both.astype(np.uint8), np.ones((11, 11))).astype(bool) & ~cv2.dilate((pink | dark).astype(np.uint8), np.ones((7, 7))).astype(bool) & (al > 250)
fill = smooth(rgb, clean, letters, (7, 13, 24, 44)); fill = np.dstack([cv2.GaussianBlur(fill[..., c], (0, 0), 3) for c in range(3)])
y0, y1, x0, x1 = 566, 628, 1246, 1330; pat = rgb[y0:y1, x0:x1]; hp = pat - np.dstack([cv2.GaussianBlur(pat[..., c], (0, 0), 4) for c in range(3)]); hp = np.clip(hp, -26, 26); win = np.outer(np.hanning(hp.shape[0]), np.hanning(hp.shape[1])); g1 = (hp @ np.array([.2126, .7152, .0722])) ; sp = np.abs(np.fft.fft2(g1 * win, (H, W))); ph = np.fft.fft2(np.random.default_rng(5).normal(0, 1, (H, W))); g1 = np.real(np.fft.ifft2(sp * ph / np.abs(ph))); g1 = g1 / g1.std() * (hp @ np.array([.2126, .7152, .0722])).std(); hp = (g1[..., None] * np.array([1.0, 1.02, .96])).astype(np.float32)
m = cv2.GaussianBlur(letters.astype(np.float32), (0, 0), .9)[..., None]; rgb = rgb * (1 - m) + np.clip(fill + hp * np.clip((fill @ np.array([.2126, .7152, .0722], np.float32) - 80) / 95, .42, 1)[..., None] * .92, 0, 255) * m
# 2. the splash: the lower bow of the 3 becomes paint, with the soft sheen the splash has next to it
yy, xx = np.mgrid[:H, :W].astype(np.float32); u = ((xx - (O1[0] + 610 / S1)) * .55 + (yy - (O1[1] + 500 / S1)) * .85) / 14; sheen = np.exp(-u * u) * np.clip((xx - (O1[0] + 520 / S1)) / 40, 0, 1); ink = np.dstack([6 + 26 * sheen, 7 + 30 * sheen, 14 + 44 * sheen]) + hp * .28 * (sheen[..., None] + .15)
rgb = rgb * (1 - splash[..., None]) + np.clip(ink, 0, 255) * splash[..., None]
# 3. the small marks on the red labels
def label(pts, o, s, thr, grow, sig):
    global rgb
    a = poly(pts, o, s) > .5; l = rgb @ np.array([.2126, .7152, .0722], np.float32); red = (rgb[..., 0] > 95) & (rgb[..., 0] > rgb[..., 1] * 1.75); hole = a & cv2.dilate((a & (l < thr) | (a & ~red)).astype(np.uint8), np.ones((grow, grow))).astype(bool); near = cv2.dilate(a.astype(np.uint8), np.ones((15, 15))).astype(bool)
    known = near & red & ~hole; f = smooth(rgb, known, hole, sig); g = np.random.default_rng(3).normal(0, 3.2, (H, W, 1)); mm = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), .7)[..., None] * a[..., None]; rgb = rgb * (1 - mm) + np.clip(f + g, 0, 255) * mm
label([(252, 236), (290, 216), (322, 226), (392, 300), (434, 350), (428, 372), (384, 380), (346, 380), (300, 338), (258, 300)], (1530, 400), 3.6, 62, 3, (2.5, 5, 9))
label([(133, 166), (152, 172), (190, 236), (246, 300), (246, 330), (232, 326), (196, 284), (160, 236)], (1080, 820), 4.2, 78, 5, (2.5, 5, 9))
edge = Image.new('L', (W * 4, H * 4), 0); ImageDraw.Draw(edge).line([((1080 + x / 4.2) * 4, (820 + y / 4.2) * 4) for x, y in [(96, 128), (128, 180), (158, 232), (196, 288), (234, 334), (262, 372)]], fill=255, width=10, joint='curve'); e = np.asarray(edge.resize((W, H), Image.BOX)).astype(np.float32)[..., None] / 255; rgb = rgb * (1 - e) + np.array([14, 8, 16], np.float32) * e
Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al]).astype(np.uint8), 'RGBA').save(dst); print('ok')
