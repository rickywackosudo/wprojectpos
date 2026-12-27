# Photo pipeline for the RESULT page. Originals are only read, never changed.
#   python photos.py <folder with originals> <out folder> [--counts counts.json] [--preview]
# 1. even brightness: white is brought back to white, then every photo gets its own tone curve so all land on the same level
# 2. square crop around the painted body, saved at the size the film draws it
# 3. photos.json with the number of bodies (pcs) in each photo, taken from counts.json (file name -> pcs)
import sys, os, json, re
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageOps
SIZE, TARGET, EXT = 770, 58.0, ('.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif')
try:
    from pillow_heif import register_heif_opener; register_heif_opener()
except Exception: pass
M = np.array([[.4124564, .3575761, .1804375], [.2126729, .7151522, .0721750], [.0193339, .1191920, .9503041]])
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
gam = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
Lstar = lambda Y: np.where(Y > .008856, 116 * np.cbrt(Y) - 16, 903.3 * Y)
Yof = lambda L: np.where(L > 8, ((L + 16) / 116) ** 3, L / 903.3)
def level(L):                       # what the eye reads as "how bright is this photo": middle of the tones, extremes ignored
    a, b = np.percentile(L, [12, 88]); m = L[(L >= a) & (L <= b)]; return float(m.mean())
def equalise(rgb, target=TARGET):
    f = lin(rgb.astype(np.float32) / 255); Y = f @ M[1]; before = level(Lstar(Y))
    gain = float(np.clip(.9 / max(np.percentile(Y, 99.5), 1e-3), 1, 2.6)); f = f * gain; Y = Y * gain; L = Lstar(Y)      # underexposed: bring white back to white first
    lo, hi = .35, 2.8                # tone curve L' = 100 (L/100)^g keeps black black and white white
    for _ in range(26):
        g = (lo + hi) / 2; v = level(100 * (np.clip(L, 0, 100) / 100) ** g)
        if v > target: lo = g
        else: hi = g
    g = float(np.clip((lo + hi) / 2, .45, 2.1)); L2 = 100 * (np.clip(L, 0, 100) / 100) ** g
    k = Yof(L2) / np.maximum(Y, 1e-4); k = np.clip(k, 0, 6)[..., None]; out = f * k
    over = np.clip(out.max(2, keepdims=True), 1, None); out = out / over          # keep hue where a channel would clip
    return (np.clip(gam(out), 0, 1) * 255 + .5).astype(np.uint8), before, level(L2), g
def focus(rgb):                     # centre of the body: what differs from the mat colour around the border
    s = np.asarray(Image.fromarray(rgb).resize((160, max(1, round(160 * rgb.shape[0] / rgb.shape[1]))))).astype(np.float32); h, w = s.shape[:2]; b = max(4, w // 14)
    edge = np.concatenate([s[:b].reshape(-1, 3), s[-b:].reshape(-1, 3), s[:, :b].reshape(-1, 3), s[:, -b:].reshape(-1, 3)]); med = np.median(edge, 0); d = np.abs(s - med).sum(2); d = np.where(d > np.percentile(d, 70), d, 0); y, x = np.mgrid[:h, :w]; t = d.sum() + 1e-6
    return (d * x).sum() / t / w, (d * y).sum() / t / h
def one(a):
    src, dst = a; im = ImageOps.exif_transpose(Image.open(src)).convert('RGB'); im.thumbnail((2200, 2200), Image.LANCZOS); rgb = np.asarray(im); fx, fy = focus(rgb); h, w = rgb.shape[:2]; n = min(w, h)
    x = int(np.clip(fx * w - n / 2, 0, w - n)); y = int(np.clip(fy * h - n / 2, 0, h - n)); c = Image.fromarray(rgb[y:y + n, x:x + n]).resize((SIZE, SIZE), Image.LANCZOS)
    out, b, e, g = equalise(np.asarray(c)); Image.fromarray(out).save(dst, quality=95, subsampling=0); return os.path.basename(src), round(b, 1), round(e, 1), round(g, 2)
if __name__ == '__main__':
    src, out = sys.argv[1:3]; counts = json.load(open(sys.argv[sys.argv.index('--counts') + 1])) if '--counts' in sys.argv else {}
    key = lambda s: [int(t) if t.isdigit() else t.lower() for t in re.split(r'(\d+)', s)]
    files = sorted((f for f in os.listdir(src) if f.lower().endswith(EXT)), key=key); os.makedirs(out, exist_ok=True)
    jobs = [(os.path.join(src, f), os.path.join(out, f'{i:03d}.jpg')) for i, f in enumerate(files, 1)]
    with ProcessPoolExecutor(4) as ex: res = list(ex.map(one, jobs))
    B = [r[1] for r in res]; A = [r[2] for r in res]; print(f'{len(res)} photos  brightness before {min(B):.0f}-{max(B):.0f} (spread {np.std(B):.1f})  after {min(A):.0f}-{max(A):.0f} (spread {np.std(A):.1f})')
    miss = [f for f in files if f not in counts]
    if miss: print('no pcs count yet for', len(miss), 'photos, e.g.', miss[:3])
    json.dump(dict(preview='--preview' in sys.argv, items=[dict(src=f'{i:03d}.jpg', file=f, pcs=int(counts.get(f, 1))) for i, f in enumerate(files, 1)]), open(os.path.join(out, 'photos.json'), 'w'), indent=0, ensure_ascii=False)
