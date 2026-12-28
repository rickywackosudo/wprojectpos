// Page 7: the logo and one last strip: CREATE BEYOND LIMITS, with THANKS 2026 on its small line.
import { clamp, lerp, E, seg, rgba } from './util.js';
import { W, H, A, layer, dual, text, matLines, ground, vignette, frame, strip } from './core.js';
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

/* ---------- the last page as an upright picture, 1440 x 2560: same parts, set anew for the tall format ---------- */
export function closingPortrait(x) {
  const th = TH.end, CY = 1096, LH = 1040, LW = LH * 479.9 / 423.9, size = 84, sy = CY + LH / 2 + 74;
  ground(x, th, .5, .42); matLines(x, th, { x: 205, y: 130.8, z: 10.6, r: -1.1 * D });
  x.save(); x.translate(W / 2, H * .46); x.scale(1, 1.62); const g = x.createRadialGradient(0, 0, 330, 0, 0, 1060); for (let i = 0; i <= 10; i++) { const u = i / 10; g.addColorStop(u, rgba('#0A0C12', .92 * u * u * (3 - 2 * u))); } x.fillStyle = g; x.fillRect(-W, -H, W * 2, H * 2); x.restore();
  /* line on top, ruler at the bottom */
  const M = 96, wj = A.T.jp1.w * .036; x.save(); x.fillStyle = x.strokeStyle = '#FFFFFF'; text(x, 'jp1', W - M, 105, 36, { fill: '#FFFFFF', align: 'right' }); x.globalAlpha = .85; x.fillRect(M, 90.5, W - M * 2 - wj - 34, 3); x.fillRect(W - M - wj - 37, 83, 3, 18);
  const y = H - 92, n = 96, st = (W - M * 2) / n; x.beginPath(); for (let i = 0; i <= n; i++) { const X = M + i * st, l = i % 48 === 0 ? 34 : i % 8 === 0 ? 24 : i % 4 === 0 ? 16 : 10; x.moveTo(X, y); x.lineTo(X, y + l); } x.lineWidth = 2.4; x.stroke(); x.fillRect(M, y - 1.5, W - M * 2, 3); x.restore();
  const c = strip.centre('create', SUBS, size); strip(x, { word: 'create', sub: SUBS, size, y: sy, bg: dual(x, -900, 0, 900, 0, ['#FF3E78', '#FF3E78', '#FF6FB4'], .3, 1.2), roll: c.roll, roll2: c.roll2, shadow: 'rgba(0,0,0,.4)' });
  x.save(); x.shadowColor = 'rgba(8,10,18,.5)'; x.shadowBlur = 80; x.shadowOffsetY = 34; x.drawImage(A.img.logo, W / 2 - LW / 2, CY - LH / 2, LW, LH); x.restore();
}
