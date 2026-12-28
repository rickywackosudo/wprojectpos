// Page 7: the logo and one last strip: CREATE BEYOND LIMITS, with THANKS 2026 on its small line.
import { clamp, lerp, E, seg } from './util.js';
import { W, H, A, layer, dual, matLines, ground, vignette, frame, strip } from './core.js';
import { TH } from './pages.js';
const D = Math.PI / 180, SUBS = ['b_thanks', 'b_jp'], SIZE = 124; let LL = null;
export function closing(x, t) {
  const cam = { x: 208 + t * .7, y: 139 + t * .3, z: 6.6 + t * .04, r: (-1.2 + t * .1) * D }, th = TH.end;
  ground(x, th); matLines(x, th, cam); vignette(x, .9, '#0A0C12', .22, .72); frame(x, { col: '#FFFFFF', no: null, jp: 'jp1' });
  /* the words roll in from the left and come to rest in the middle, so the last picture can be read */
  const c = strip.centre('create', SUBS, SIZE), go = 1 - E.out3(clamp((t - .7) / 3.5));
  strip(x, { word: 'create', sub: SUBS, size: SIZE, y: 1046, bg: dual(x, -1600, 0, 1600, 0, ['#FF3E78', '#FF3E78', '#FF6FB4'], t * .1, 1.2), roll: c.roll - go * 1150, roll2: c.roll2 - go * 640, wipe: seg(t, .62, 1.32, E.io3) });
  const a = seg(t, .22, .85, E.out3), k = lerp(.93, 1, a), LH = 740, LW = LH * 479.9 / 423.9, cy = 566 + Math.sin(t * 1.1) * 4;
  if (a > 0) { LL ??= layer(1500, 1100); const l = LL; l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.clearRect(0, 0, 1500, 1100); l.drawImage(A.img.logo, 200, 150, LW, LH); const s = lerp(-500, 1800, seg(t, 1.2, 2.4, E.sine)), g = l.createLinearGradient(s - 170, 0, s + 170, 110); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); l.globalCompositeOperation = 'source-atop'; l.fillStyle = g; l.fillRect(0, 0, 1500, 1100);
    x.save(); x.globalAlpha *= a; x.translate(W / 2, cy); x.scale(k, k); x.shadowColor = 'rgba(8,10,18,.45)'; x.shadowBlur = 60; x.shadowOffsetY = 26; x.drawImage(l.canvas, -LW / 2 - 200, -LH / 2 - 150); x.restore(); }
}
