# Build clean RGBA layers from the supplied art: mask, airbrush hand (without the painted-in spray), tweezers art split in parts.
import sys, os
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi
ref, cut, out = sys.argv[1:4]
def load(p, mode='RGB'): return np.asarray(Image.open(p).convert(mode)).astype(np.float32)
def save(rgb, a, name):
    im = np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 255)]).astype(np.uint8)
    Image.fromarray(im, 'RGBA').save(os.path.join(out, name)); print(name, im.shape, 'cover %.3f' % (a > 128).mean())
def defringe(rgb, a, solid=250, reach=7):
    # colours at the soft edge come from the nearest solid pixel, so no old background shines through
    core = a >= solid
    idx = ndi.distance_transform_edt(~core, return_distances=False, return_indices=True)
    fill = rgb[idx[0], idx[1]]; d = ndi.distance_transform_edt(~core)
    k = np.where(core, 0, 1.)[..., None]
    return rgb * (1 - k) + fill * k
def tighten(a, lo=.12, hi=.88):
    x = np.clip((a / 255 - lo) / (hi - lo), 0, 1); return x * 255

# mask
rgb = load(f'{ref}/mask.jpg'); a = tighten(load(f'{cut}/mask_biref.png', 'L'))
save(defringe(rgb, a), a, 'mask.png')

# airbrush hand: the painted spray is removed, it is animated in the film instead
rgb = load(f'{ref}/airbrush.jpg'); a = tighten(load(f'{cut}/airbrush_biref.png', 'L'))
h, w = a.shape; xx = np.arange(w)[None, :].repeat(h, 0)
a[xx < 944] = 0
lab, n = ndi.label(a > 40); sizes = ndi.sum(a > 40, lab, range(1, n + 1)); keep = 1 + int(np.argmax(sizes)); print('airbrush parts', n, sorted(map(int, sizes))[-4:])
a[(lab != keep) & (lab > 0)] = 0
save(defringe(rgb, a), a, 'airbrush.png')

# tweezers art already has transparency: look at its connected parts
im = np.asarray(Image.open(f'{ref}/tweezers.webp').convert('RGBA')).astype(np.float32)
A = im[..., 3]; lab, n = ndi.label(A > 90)
sizes = ndi.sum(A > 90, lab, range(1, n + 1)); order = np.argsort(sizes)[::-1][:14]
for i in order:
    ys, xs = np.where(lab == i + 1); print('part', i + 1, int(sizes[i]), 'x', xs.min(), xs.max(), 'y', ys.min(), ys.max())
Image.fromarray(im.astype(np.uint8), 'RGBA').save(f'{out}/tweezers_full.png')
