# Photo pipeline for the RESULT page. The originals are only read.
#   python run.py <originals: folder or zip> <photo work folder> <film work folder> --counts counts.json [--skip IMG_1,IMG_2] [--isnet isnet-general-use.onnx]
# 1. unpack    originals of any format, turned upright, 1200 px
# 2. light     even light for every photo, the cutting mat is the grey card (light.py)
# 3. bodies    mask of the painted bodies (isnet-general-use), then the light once more with the whole mat known
# 4. cards     one mat colour for all photos, never touching the bodies; empty mat is trimmed, no body is cut
# 5. order     mats alternate, look-alikes stay apart; photos.json with the number of works in every photo
import sys, os, io, json, shutil, zipfile, argparse, numpy as np, cv2
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageOps
try:
    import pillow_heif; pillow_heif.register_heif_opener()
except ImportError: pass
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import light
from light import lin, gam, lab, M, WP, REF
CARD = 770; EXT = ('.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif')
A = argparse.ArgumentParser(); A.add_argument('src'); A.add_argument('work'); A.add_argument('film'); A.add_argument('--counts', required=True); A.add_argument('--skip', default=''); A.add_argument('--isnet', default=''); A = A.parse_args()
P = lambda *a: os.path.join(A.work, *a); C = json.load(open(A.counts)); SKIP = set(filter(None, A.skip.split(','))) | set(C.get('skip', []))
stem = lambda f: os.path.splitext(os.path.basename(f))[0]; full = lambda n: C.get('full', {}).get(n)

def unpack():
    os.makedirs(P('in'), exist_ok=True)
    src = (lambda z: [(i.filename, z.read(i)) for i in z.infolist()])(zipfile.ZipFile(A.src)) if A.src.lower().endswith('.zip') else [(f, open(os.path.join(A.src, f), 'rb').read()) for f in sorted(os.listdir(A.src))]
    for f, b in src:
        n = stem(f)
        if not f.lower().endswith(EXT) or n in SKIP or n.startswith('.'): continue
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert('RGB'); im.thumbnail((1200, 1200), Image.LANCZOS); im.save(P('in', n + '.png'), compress_level=1)
def lit(n):
    a = np.asarray(Image.open(P('in', n + '.png'))); f = P('body', n + '.png'); b = np.asarray(Image.open(f)).astype(np.float32) / 255 if os.path.exists(f) else None
    o, i = light.edit(a, body=b); Image.fromarray(o).save(P('lit', n + '.png'), compress_level=1); return dict(n=n, mat=i['mat'], L=i['L'])
def bodies(names):
    import onnxruntime as ort
    s = ort.InferenceSession(A.isnet or os.path.expanduser('~/.u2net/isnet-general-use.onnx'), providers=['CPUExecutionProvider']); k = s.get_inputs()[0].name
    for n in names:
        im = Image.open(P('lit', n + '.png')).convert('RGB'); x = np.asarray(im.resize((1024, 1024), Image.BILINEAR)).astype(np.float32) / 255; p = s.run(None, {k: (x - .5)[None].transpose(0, 3, 1, 2)})[0][0, 0]; p = (p - p.min()) / (p.max() - p.min() + 1e-6)
        Image.fromarray((p * 255).astype(np.uint8)).resize(im.size, Image.BILINEAR).save(P('body', n + '.png'))
def unlab(T):
    fy = (T[..., 0] + 16) / 116; f = np.stack([fy + T[..., 1] / 500, fy, fy - T[..., 2] / 200], -1); x = np.where(f ** 3 > .008856, f ** 3, (f - 16 / 116) / 7.787) * WP; return x @ np.linalg.inv(M).T
def card(a):
    n, k = a; rgb = np.asarray(Image.open(P('lit', n + '.png')).convert('RGB')); H, W = rgb.shape[:2]; b = np.asarray(Image.open(P('body', n + '.png'))).astype(np.float32) / 255; T = lab(lin(rgb.astype(np.float32) / 255)).astype(np.float32); L = REF[k]
    hard = cv2.dilate((b > .35).astype(np.uint8), np.ones((9, 9))); out = 1 - cv2.GaussianBlur(hard.astype(np.float32), (0, 0), 4)
    m = (hard == 0) & (np.abs(T[..., 0] - L['L']) < 12); c = np.median(T[..., 1:][m], 0) if m.sum() > 2000 else np.array(L['ab']); d = np.hypot(T[..., 1] - c[0], T[..., 2] - c[1])
    near = np.clip(1.6 - d / 9, 0, 1) * np.clip((T[..., 0] - 6) / 18, 0, 1) * np.clip((L['L'] + 26 - T[..., 0]) / 14, 0, 1); w = (cv2.GaussianBlur(near.astype(np.float32), (0, 0), 1.6) * out)[..., None]
    T2 = T.copy(); T2[..., 1:] += (np.array(L['ab']) - c) * .85 * np.clip(T[..., :1] / L['L'], .25, 1.15) * w; o = (np.clip(gam(np.clip(unlab(T2), 0, 1)), 0, 1) * 255 + .5).astype(np.uint8)
    s = cv2.morphologyEx((cv2.resize(b, (W // 4, H // 4), interpolation=cv2.INTER_AREA) > .45).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5))); N, _, st, _ = cv2.connectedComponentsWithStats(s); big = [i for i in range(1, N) if st[i, 4] > .004 * s.size]
    x0, y0, x1, y1 = [int(v) * 4 for v in (min(st[i, 0] for i in big), min(st[i, 1] for i in big), max(st[i, 0] + st[i, 2] for i in big), max(st[i, 1] + st[i, 3] for i in big))] if big else (0, 0, W, H)
    pad = int(.055 * max(W, H)); bx = [max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)]; w, h = bx[2] - bx[0], bx[3] - bx[1]; lo, hi = (.74 if W > H else 1.), 1.3334; r = min(max(h / w, lo), hi); w2, h2 = (w, w * r) if h <= w * r else (h / r, h)
    if w2 > W: w2 = W; h2 = min(H, max(min(h2, W * hi), W * lo))
    if h2 > H: h2 = H; w2 = min(W, max(w2, h / hi))
    cx, cy = (bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2; X = int(round(min(max(cx - w2 / 2, 0), W - w2))); Y = int(round(min(max(cy - h2 / 2, 0), H - h2))); w2, h2 = int(round(w2)), int(round(h2))
    if full(n): X, Y, w2, h2 = full(n)
    hh = int(round(CARD * h2 / w2)); im = Image.fromarray(o).crop((X, Y, X + w2, Y + h2)).resize((CARD, hh), Image.LANCZOS); im.save(P('cards', n + '.jpg'), quality=95, subsampling=0)
    a = np.asarray(im.resize((40, 48))).astype(float); q = a.max(2) - a.min(2) > 90; return dict(n=n, mat=k, w=CARD, h=hh, pcs=C['pcs'].get(n, 1), c=(a[q].mean(0) if q.sum() > 20 else a.mean((0, 1))).tolist())
def order(K):
    K = [dict(q, id=i) for i, q in enumerate(sorted(K, key=lambda q: q['n']), 1)]; by = {q['n']: q for q in K}; first, last = [[by[n] for n in C.get(k, []) if n in by] for k in ('first', 'last')]; seq = list(first); pool = [q for q in K if q not in first + last]; rng = np.random.default_rng(26)
    while pool:
        share = sum(q['mat'] == 'abu' for q in pool) / len(pool); best = None
        for q in pool:
            s = 0
            for k, p in enumerate(reversed(seq[-9:])): near = 1 / (1 + k * .45); d = abs(q['id'] - p['id']); s += near * (1.6 * (d < 6) + .7 * (6 <= d < 14) + 1.5 * max(0, 1 - np.linalg.norm(np.subtract(q['c'], p['c'])) / 95) + (.9 if q['pcs'] >= 3 and p['pcs'] >= 3 and k < 4 else 0))
            g = [p['mat'] == 'abu' for p in seq[-3:]]; s += 0 if (q['mat'] == 'abu') == ((sum(g) == 0) if share < .5 else (sum(g) < 2)) else 1.35; s += rng.random() * .25
            if best is None or s < best[0]: best = (s, q)
        seq.append(best[1]); pool.remove(best[1])
    return seq + last
if __name__ == '__main__':
    for d in ('lit', 'body', 'cards'): os.makedirs(P(d), exist_ok=True)
    unpack(); names = sorted(stem(f) for f in os.listdir(P('in')) if stem(f) not in SKIP); new = [n for n in names if not os.path.exists(P('body', n + '.png'))]
    with ProcessPoolExecutor() as ex:
        if new: list(ex.map(lit, new)); bodies(new)
        info = list(ex.map(lit, names)); K = list(ex.map(card, [(i['n'], i['mat']) for i in info]))
    seq = order(K); D = os.path.join(A.film, 'photos'); shutil.rmtree(D, ignore_errors=True); os.makedirs(D)
    for i, q in enumerate(seq, 1): shutil.copy(P('cards', q['n'] + '.jpg'), os.path.join(D, f'{i:03d}.jpg'))
    json.dump(dict(preview=False, **({'total': C['total']} if 'total' in C else {}), items=[dict(src=f'{i:03d}.jpg', file=q['n'], w=q['w'], h=q['h'], pcs=q['pcs']) for i, q in enumerate(seq, 1)]), open(os.path.join(D, 'photos.json'), 'w'), indent=0)
    miss = [q['n'] for q in seq if q['n'] not in C['pcs'] and q['n'] not in C.get('checked', [])]; print(len(seq), 'photos', sum(q['pcs'] for q in seq), 'works', f'({len(miss)} photos counted as 1 without a look)' if miss else '')
