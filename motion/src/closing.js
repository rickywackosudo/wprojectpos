// Page 7: the logo with CREATE BEYOND LIMITS, both fade out while the mat stays, then THANKS 2026.
import { clamp, lerp, E, seg } from './util.js';
import { W, H, A, layer, text, matLines, ground, vignette, frame } from './core.js';
import { TH } from './pages.js';
const D = Math.PI / 180; let LL = null;
export const OUT = [2.75, 3.25], THANKS = 3.3;
export function closing(x, t) {
  const cam = { x: 208 + t * .7, y: 139 + t * .3, z: 6.6 + t * .04, r: (-1.2 + t * .1) * D }, th = TH.end;
  ground(x, th); matLines(x, th, cam); vignette(x, .9, '#0A0C12', .22, .72); frame(x, { col: '#FFFFFF', no: null, jp: 'jp1' });
  const a = seg(t, .22, .8, E.out3), mv = seg(t, .85, 1.6, E.io5), LH = 660, LW = LH * 479.9 / 423.9, CWI = 1075, CH = CWI * 320.2 / 599.9, gap = 102, full = LW + gap + CWI, cy = 706, lx = lerp((W - LW) / 2, (W - full) / 2, mv), k = lerp(.94, 1, a), off = seg(t, OUT[0], OUT[1], E.sine);
  if (off < 1) {
    x.save(); x.globalAlpha *= 1 - off;
    /* lettering slides out from behind the logo */
    if (mv > 0) { const cx = (W - full) / 2 + LW + gap, cyy = cy - CH / 2 + 8; x.save(); x.beginPath(); x.rect(lx + LW * .72, 0, W, H); x.clip();
      A.cbl.forEach((l, i) => { const p = seg(t, .95 + i * .024, 1.5 + i * .024, E.expo); if (p <= 0) return; const w = l.width / 100 * CWI, h = l.height / 100 * CH, X = cx + l.left / 100 * CWI - (1 - p) * 420, Y = cyy + l.top / 100 * CH; x.save(); x.globalAlpha *= clamp(p * 1.4); x.translate(X, Y); x.scale(w / l.vb[2], h / l.vb[3]); x.translate(-l.vb[0], -l.vb[1]); x.fillStyle = l.line === 'l1' ? '#EF3C6B' : '#FFFFFF'; x.fill(l.p); x.restore(); }); x.restore(); }
    if (a > 0) { LL ??= layer(1500, 1000); const l = LL; l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.clearRect(0, 0, 1500, 1000); l.drawImage(A.img.logo, 200, 150, LW, LH); const s = lerp(-500, 1700, seg(t, .7, 1.6, E.sine)), g = l.createLinearGradient(s - 170, 0, s + 170, 110); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); l.globalCompositeOperation = 'source-atop'; l.fillStyle = g; l.fillRect(0, 0, 1500, 1000);
      x.save(); x.globalAlpha *= a; x.translate(lx + LW / 2, cy); x.scale(k, k); x.drawImage(l.canvas, -LW / 2 - 200, -LH / 2 - 150); x.restore(); }
    x.restore();
  }
  /* thanks: alone in the middle of the mat */
  const q = seg(t, THANKS, THANKS + .75, E.expo); if (q > 0) { const sz = 150, y = 706 + A.T.thanks.cap * sz / 2000, w = A.T.thanks.w * sz / 1000; x.save(); x.fillStyle = '#FFFFFF'; const gapL = w / 2 + 84, ln = (W / 2 - 96 - gapL) * q; if (ln > 0) { x.fillRect(W / 2 - gapL - ln, 704, ln, 4); x.fillRect(W / 2 + gapL, 704, ln, 4); } x.beginPath(); x.rect(0, y - sz * .92, W, sz * 1.12); x.clip(); text(x, 'thanks', W / 2, y + (1 - q) * 170, sz, { fill: '#FFFFFF', align: 'center' }); x.restore(); }
}
