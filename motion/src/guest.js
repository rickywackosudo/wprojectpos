// The mascot as a small guest on the photo page: runs in from the right, waves, and jumps when the count passes another fifty.
import { clamp, lerp, E, seg } from './util.js';
import { H } from './core.js';
import { figure, sticker, SZ } from './mascot.js';
import { R } from './result.js';
const IN = 1.32, STOP = 2.1, X = 2302, TALL = 404, GROUND = H - 92, PX = 600, K = TALL / (1.29 * PX), JUMP = 2.2;
let marks = null; const beats = () => { if (marks) return marks; marks = []; let next = 50, last = -9; R.order.forEach((q, i) => { if (R.cum[i] >= next) { next = (Math.floor(R.cum[i] / 50) + 1) * 50; if (q.t - .45 > STOP + 3.3 && q.t - last > JUMP + .4 && q.t < 25.6) { marks.push(q.t - .45); last = q.t; } } }); return marks; };
// t: time on the photo page; ground: where the feet stand
export function guest(x, t, ground = GROUND) {
  if (t < IN) return; const run = seg(t, IN, STOP, E.lin), px = lerp(2760, X, 1 - (1 - run) ** 1.5), turn = seg(t, STOP - .1, STOP + .32, E.io3), wave = seg(t, STOP - .06, STOP + .22) * (1 - seg(t, STOP + 3.1, STOP + 3.4));
  const pose = [['Diam', t, 1]]; if (turn < 1) pose.push(['Lari', t - IN, 1 - seg(t, STOP - .12, STOP + .14)]); if (wave > 0) pose.push(['Lambai', t - STOP + .06, wave]);
  const j = beats().find(b => t >= b && t < b + JUMP); if (j != null) pose.push(['Loncat', t - j, seg(t, j, j + .14) * (1 - seg(t, j + JUMP - .18, j + JUMP))]);
  const S = SZ * K, yaw = lerp(-1.2, -.34 + Math.sin(t * .9) * .05, turn);
  x.save(); x.fillStyle = 'rgba(20,24,36,.24)'; x.beginPath(); x.ellipse(px + 6, ground + 3, 112, 15, 0, 0, Math.PI * 2); x.fill(); x.imageSmoothingQuality = 'high'; x.drawImage(sticker(figure(pose, { yaw, px: PX, time: t }), 14), px - S / 2, ground - S * .93, S, S); x.restore();
}
