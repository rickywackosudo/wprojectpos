# Green screen clip -> transparent sticker frames for the photo page. The colours of the figure are not touched.
#   python clip.py <video.mp4> <work>/clip [--tall 420] [--edge 7]
# --tall: height of the figure in the film (px at 2560 wide), --edge: width of the white border. Frames are stored 1.5 times larger.
import sys, os, json, subprocess, argparse, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from scipy import ndimage as ndi
A = argparse.ArgumentParser(); A.add_argument('video'); A.add_argument('out'); A.add_argument('--tall', type=float, default=420); A.add_argument('--edge', type=float, default=7); A.add_argument('--jobs', type=int, default=4); A = A.parse_args(); Z = 1.5
q = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,nb_frames,r_frame_rate', '-of', 'json', A.video], capture_output=True, text=True).stdout; q = json.loads(q)['streams'][0]; W, H, N = q['width'], q['height'], int(q['nb_frames']); FPS = eval(q['r_frame_rate'])
def frames(a, n):
    r = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{a / FPS:.5f}', '-i', A.video, '-frames:v', str(n), '-vf', 'scale=in_color_matrix=bt709:in_range=tv:out_range=pc:flags=accurate_rnd+full_chroma_int+lanczos,format=rgb24', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    for i in range(n):
        b = r.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        yield a + i, np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32) / 255
def key(c, bg):                                  # how much green shines through, taken out again; the inside stays exactly as it is
    d = c[..., 1] - np.maximum(c[..., 0], c[..., 2]); D = bg[1] - max(bg[0], bg[2]); a = 1 - np.clip((d - .06) / (D - .06), 0, 1); a = np.clip((a - .04) / .92, 0, 1)
    f = np.where(a[..., None] < .995, (c - (1 - a[..., None]) * bg) / np.maximum(a[..., None], .06), c); f = np.clip(f, 0, 1); f[..., 1] = np.minimum(f[..., 1], np.maximum(f[..., 0], f[..., 2]) + .05); return a, f
def small(a, f, k):
    w, h = round(W * k), round(H * k); g = lambda x: np.asarray(Image.fromarray(x.astype(np.float32), 'F').resize((w, h), Image.LANCZOS)); al = np.clip(g(a), 0, 1); return al, np.stack([np.clip(g(f[..., i] * a) / np.maximum(al, 1e-3), 0, 1) for i in range(3)], -1)
def run(job):
    a0, n, bg, k = job; e = A.edge * Z
    for i, c in frames(a0, n):
        a, f = small(*key(c, np.array(bg, np.float32)), k); P = int(e + 4); ap = np.pad(a, P); dist = ndi.distance_transform_edt(ap < .5); white = np.clip(e + .5 - dist, 0, 1); a2 = np.pad(a, P)[..., None]; col = np.pad(f, ((P, P), (P, P), (0, 0))) * a2 + (1 - a2); al = np.maximum(white, ap)
        Image.fromarray((np.dstack([col, al]) * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(A.out, f'{i:04d}.webp'), lossless=True, method=1, exact=False)
    return n
if __name__ == '__main__':
    os.makedirs(A.out, exist_ok=True); _, c = next(frames(0, 1)); bg = np.median(c[:60].reshape(-1, 3), 0); a, _ = key(c, bg); m = a > .5; ys = np.flatnonzero(m.any(1)); top, foot = int(ys[0]), int(ys[-1]) + 1; cx = float(np.flatnonzero(m[foot - 140:foot - 60].any(0)).mean()); k = A.tall / (foot - top) * Z; P = int(A.edge * Z + 4)
    n = -(-N // (A.jobs * 4)); jobs = [(s, min(n, N - s), bg.tolist(), k) for s in range(0, N, n)]
    with ProcessPoolExecutor(A.jobs) as ex: print(sum(ex.map(run, jobs)), 'frames')
    w, h = Image.open(os.path.join(A.out, '0000.webp')).size; json.dump(dict(n=N, fps=FPS, z=Z, w=w, h=h, foot=[round(cx * k + P, 1), round(foot * k + P, 1)], tall=A.tall), open(os.path.join(A.out, 'clip.json'), 'w')); print(open(os.path.join(A.out, 'clip.json')).read())
