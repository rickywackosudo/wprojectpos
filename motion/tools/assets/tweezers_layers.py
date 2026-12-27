# Split the tweezers art into: tape (stays on the mat), ribbon (flutters), hand + tweezers (moves), knife.
import sys, os, numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
src, out = sys.argv[1:3]
im = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32); H, W = im.shape[:2]
def poly(pts, ss=4):
    m = Image.new('L', (W * ss, H * ss), 0); ImageDraw.Draw(m).polygon([(x * ss, y * ss) for x, y in pts], fill=255)
    return np.asarray(m.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
upper = [(969, 700), (997, 688), (1030, 676.5), (1053, 671.5), (1063, 675), (1097, 691.5), (1130, 705.5), (1163, 718), (1197, 728), (1230, 736.5), (1263, 744), (1277, 746)]
thumbtop = [(1281, 743), (1295, 735), (1304, 732), (1306, 726), (1312, 719.5), (1327, 710), (1350, 699.5), (1380, 682), (1415, 664.5)]
outer = [(1424, 640), (1600, 590), (1720, 600), (2000, 690), (2000, 1125)]
thumbleft = [(1352, 1125), (1346, 1100), (1337, 1066), (1326, 1030), (1314, 992), (1302, 957), (1291, 921), (1280, 888), (1270, 856), (1262, 830), (1257, 812), (1256, 803)]
lower = [(1230, 792), (1197, 780.5), (1163, 765.5), (1130, 750.5), (1103, 737), (1080, 724), (1063, 715.5), (1043, 707.5), (1017, 709), (991, 711.5), (991, 700.5)]
hand = poly(upper + thumbtop + outer + thumbleft + lower)
ribbon = poly([(812, 556), (840, 560), (880, 580), (905, 625), (925, 662), (962, 660), (985, 672), (992, 690), (992, 716), (984, 735), (975, 756), (990, 768), (1004, 780), (1002, 800), (990, 832), (968, 852), (952, 846), (960, 820), (966, 795), (944, 778), (942, 752), (952, 728), (966, 708), (968, 696), (940, 694), (900, 696), (872, 680), (862, 640), (842, 600)])
knife = poly([(890, 100), (1760, 100), (1760, 215), (1000, 445), (890, 445)])
A = im[..., 3]; rgb = im[..., :3]
def save(rgb, a, name):
    ys, xs = np.where(a > 2); print(name, 'x', xs.min(), xs.max(), 'y', ys.min(), ys.max())
    Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 255)]).astype(np.uint8), 'RGBA').save(f'{out}/{name}')
save(rgb, A * hand, 'tw_hand.png'); 
lum = rgb @ np.array([.2126, .7152, .0722]); sat = rgb.max(2) - rgb.min(2)
grip = poly([(970, 698), (992, 698), (992, 720), (968, 720)])
isrib = np.maximum(np.clip((sat - 40) / 40, 0, 1), np.clip((lum - 70) / 40, 0, 1)); isrib = np.maximum(isrib, grip); isrib = ndi.gaussian_filter(ndi.grey_dilation(isrib, 3), .6)
save(rgb, A * ribbon * (1 - hand) * np.clip(isrib, 0, 1), 'tw_ribbon.png')
save(rgb, A * knife, 'tw_knife.png')
# tape: everything else; the band under the tweezers is filled in from the surrounding tape
rest = A * (1 - np.clip(hand, 0, 1)) * (1 - knife); ribm = ribbon * np.clip(isrib, 0, 1); rest = rest * (1 - ribm)
# the source for the fill is tape only (saturated warm pixels), and the fill is used only inside the tape's own outline
tape_shape = np.maximum(poly([(1000, 640), (1062, 716), (1108, 776), (1140, 818), (1236, 818), (1234, 806), (1222, 798), (1212, 793), (1207, 776), (1207, 760), (1236, 742), (1245, 720), (1240, 705), (1200, 690), (1100, 640)]), poly([(1324, 684), (1332, 716), (1346, 738), (1452, 690), (1420, 658), (1380, 640)]))
hr = rgb[..., 0] - rgb[..., 2]; warm = (A > 200) & (hand < .02) & (hr > 60) & (lum > 60)
need = (tape_shape > .5) & ndi.binary_dilation(hand > .02, iterations=4)
idx = ndi.distance_transform_edt(~warm, return_distances=False, return_indices=True)
R = rgb.copy(); Al = rest.copy()
near = rgb[idx[0], idx[1]]; soft = np.dstack([ndi.gaussian_filter(near[..., c], 5) for c in range(3)])
grain = ndi.gaussian_filter(np.random.default_rng(4).normal(0, 1, (H, W)), .8)[..., None] * 26
R[need] = np.clip(soft + grain, 0, 255)[need]; Al[need] = 255 * tape_shape[need]
clean = ndi.binary_dilation(hand > .02, iterations=4) & ~need & (rgb.max(2) > 60); Al[clean] = 0
yy = np.arange(H)[:, None].repeat(W, 1); Al[ndi.binary_dilation(hand > .02, iterations=4) & ~need & (yy < 803)] = 0
Al[:, 1445:] = 0; Al[(ribbon > .3) & (lum > 45)] = 0
save(R, Al, 'tw_tape.png')
# check sheet: hand shifted by a visible amount over tape + ribbon
def comp(parts):
    b = Image.new('RGBA', (W + 80, H + 80), (76, 29, 149, 255))
    for n, dx, dy in parts: b.alpha_composite(Image.open(f'{out}/{n}'), (40 + dx, 40 + dy))
    return b.convert('RGB').crop((820, 420, 1720, 1000))
a = comp([('tw_tape.png', 0, 0), ('tw_ribbon.png', 0, 0), ('tw_hand.png', 0, 0)]); b = comp([('tw_tape.png', 0, 0), ('tw_ribbon.png', 18, -16), ('tw_hand.png', 18, -16)]); c = comp([('tw_tape.png', 0, 0)])
s = Image.new('RGB', (900, 1760)); [s.paste(i, (0, k * 588)) for k, i in enumerate([a, b, c])]; s.save(f'{out}/../../cut/_tw_layers.png')
