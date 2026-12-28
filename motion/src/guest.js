// The mascot as a small sticker on the photo page. Its moves and emoticons come from the client's own clip (tools/clip.py turns the
// green screen into frames with a white border). It is slapped on at second 25, plays once and leaves on the last column.
import { clamp, lerp, E, seg } from './util.js';
import { H, A, text, dots } from './core.js';
const IN = 1.74, START = 2.9, X = 2302, GROUND = H - 92; let C = null; const cache = new Map();
export async function loadGuest(base = '/clip/') { try { const r = await fetch(base + 'clip.json'); if (!r.ok) return; C = await r.json(); C.base = base; C.end = START + C.n / C.fps; } catch { C = null; } }
// there and back over the first frames, where the figure only breathes and blinks
const calm = (k, n) => { const m = Math.floor(k) % (2 * n); return m < n ? m : 2 * n - m; };
// frames to show at time t (seconds on the photo page) with their weight
function at(t) {
  if (t < START) return [[calm((START - t) * C.fps, 22), 1]]; if (t < C.end) return [[Math.min(C.n - 1, Math.floor((t - START) * C.fps + 1e-4)), 1]];
  const k = (t - C.end) * C.fps, w = clamp(k / 9); return w < 1 ? [[C.n - 1, 1], [calm(k, 22), w]] : [[calm(k, 22), 1]];
}
export async function prepareGuest(t, span = 0) {
  if (!C) return; const need = new Set(); for (let u = Math.max(t, IN); u <= t + span + 1e-6 || need.size === 0; u += .5 / C.fps) { at(u).forEach(([i]) => need.add(i)); if (u > t + span) break; }
  for (const k of [...cache.keys()]) if (!need.has(k) && cache.size > 24) cache.delete(k);
  await Promise.all([...need].map(async i => { if (cache.has(i)) return; const m = new Image(); m.src = C.base + String(i).padStart(4, '0') + '.webp'; await m.decode(); cache.set(i, m); }));
}
/* ---------- speech bubbles: thank you in seven languages, each one on a gesture of the clip (seconds of the clip) ---------- */
const SAY = [['c1', 7.3, 9.95, '#FF3E78'], ['c2', 10.1, 12.15, '#FFC400'], ['c3', 12.3, 14.55, '#2FD9FF'], ['c4', 14.7, 16.75, '#A6E800'], ['c5', 16.9, 18.95, '#C43BFF'], ['c6', 19.1, 21.25, '#FF7A3C'], ['c7', 21.4, 23.45, '#22DDA8']], INK = '#14101E';
function bubble(x, t) {
  const n = SAY.findIndex(([, a, b]) => t >= START + a && t < START + b); if (n < 0) return;
  const [id, a, b, tint] = SAY[n], q = A.T[id], z = (q.b ? 64 : 65) / 1000, k = clamp((t - START - a) / .34), s = E.back(k, 2) * E.out3(clamp((START + b - t) / .15)); if (s <= .01) return;
  const w = q.w * z + 92, h = 128, xr = 2108, xl = xr - w, yc = 996 + Math.sin(t * 2.2) * 4, yt = yc - h / 2, yb = yc + h / 2, r = 48, tx = 2194, ty = 1090, p = new Path2D();
  p.moveTo(xl + r, yt); p.lineTo(xr - r, yt); p.arcTo(xr, yt, xr, yt + r, r); p.quadraticCurveTo(xr + 4, yc + 34, tx, ty); p.quadraticCurveTo(xr - 4, ty - 2, xr - 62, yb); p.lineTo(xl + r, yb); p.arcTo(xl, yb, xl, yb - r, r); p.arcTo(xl, yt, xl + r, yt, r); p.closePath();
  x.save(); x.translate(tx, ty); x.rotate(lerp(.16, -.04, E.out3(k))); x.scale(s, s); x.translate(-tx, -ty); x.lineJoin = 'round';
  x.save(); x.shadowColor = 'rgba(12,16,26,.36)'; x.shadowBlur = 16; x.shadowOffsetX = 4; x.shadowOffsetY = 8; x.strokeStyle = '#FFFFFF'; x.lineWidth = 21; x.stroke(p); x.restore();
  x.fillStyle = '#FFFFFF'; x.fill(p); x.save(); x.clip(p); x.fillStyle = tint; dots(x, xl - 20, yt, w + 140, h + 70, 15, (X, y) => clamp((y - yc - 14) / 78) * .95); x.restore(); x.strokeStyle = INK; x.lineWidth = 7; x.stroke(p);
  text(x, id, xl + w / 2, q.b ? yc - (q.b[0] + q.b[1]) / 2 * z : yc + q.cap * z / 2, z * 1000, { fill: INK, align: 'center' }); x.restore();
}
export function guest(x, t, ground = GROUND) {
  if (!C || t < IN) return; if (ground === GROUND) bubble(x, t); const p = clamp((t - IN) / .42), s = lerp(1.5, 1, E.out4(p)) * (1 + .035 * Math.sin(clamp((t - IN - .16) / .34) * Math.PI * 2) * (1 - p)), a = clamp(p * 5), rot = lerp(-.16, 0, E.out4(p)), k = s / C.z, mid = C.tall * .5;
  x.save(); x.imageSmoothingQuality = 'high'; x.translate(X, ground - mid); x.rotate(rot); x.scale(k, k); x.shadowColor = 'rgba(12,16,26,.34)'; x.shadowBlur = lerp(60, 13, p); x.shadowOffsetX = lerp(30, 3, p); x.shadowOffsetY = lerp(50, 6, p);
  for (const [i, w] of at(t)) { const m = cache.get(i); if (!m) continue; x.globalAlpha = a * w; x.drawImage(m, -C.foot[0], -C.foot[1] + mid * C.z); } x.restore();
}
