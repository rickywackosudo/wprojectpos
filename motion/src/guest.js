// The mascot as a small sticker on the photo page. Its moves and emoticons come from the client's own clip (tools/clip.py turns the
// green screen into frames with a white border). It is slapped on at second 25, plays once and leaves on the last column.
import { clamp, lerp, mix, E, seg } from './util.js';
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
// a folded paper strip after the client's sketch: the panel, a shaded fold behind it, and a point that folds forward to the mascot.
// Corners are measured on the sketch, in panel heights from the lower right corner of the panel.
const U = 103.5, TILT = -8.2 * Math.PI / 180, TIP = [2190, 1092], FA = [-1.26, 0], FB = [-1.09, .77], FC = [.06, .93], FD = [-.42, .29];
const poly = q => { const p = new Path2D(); q.forEach(([a, b], i) => i ? p.lineTo(a, b) : p.moveTo(a, b)); p.closePath(); return p; }, mixp = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)], sc = q => [q[0] * U, q[1] * U];
// 'warna': coloured paper with dark shading (the client's choice); 'putih': white paper with dots in the colour of the phrase
let STYLE = 'warna'; export const bubbleStyle = n => { STYLE = n; };
function bubble(x, t) {
  const n = SAY.findIndex(([, a, b]) => t >= START + a && t < START + b); if (n < 0) return;
  const [id, a, b, tint] = SAY[n], q = A.T[id], z = (q.b ? 51.8 : 52.7) / 1000, k = clamp((t - START - a) / .42), s = E.back(clamp(k / .72), 1.8) * E.out3(clamp((START + b - t) / .15)); if (s <= .01) return;
  const w = q.w * z + 76, f1 = E.out3(clamp((k - .36) / .34)), f2 = E.out3(clamp((k - .62) / .38)), O = [0, 0], fa = sc(FA), fb = mixp(mixp(fa, O, .5), sc(FB), f1), fc = mixp(fb, sc(FC), f2), fd = mixp(fb, sc(FD), f2);
  const TR = [.17 * U, -.99 * U], TL = [-w - .11 * U, -1.05 * U], BL = [-w, 0], panel = poly([TL, TR, O, BL]), fold = poly([fa, O, fb]), nose = poly([fd, fc, fb]), co = Math.cos(TILT), si = Math.sin(TILT), [cx, cy] = sc(FC);
  x.save(); x.translate(TIP[0] - (cx * co - cy * si), TIP[1] - (cx * si + cy * co) + Math.sin(t * 2.2) * 4); x.rotate(TILT + lerp(.14, 0, E.out3(k))); x.scale(s, s);
  const all = f1 > 0 ? (f2 > 0 ? [fold, panel, nose] : [fold, panel]) : [panel]; x.lineJoin = 'round';
  x.save(); x.shadowColor = 'rgba(12,16,26,.36)'; x.shadowBlur = 15; x.shadowOffsetX = 4; x.shadowOffsetY = 8; x.strokeStyle = '#FFFFFF'; x.lineWidth = 19; const one = new Path2D(); all.forEach(p => one.addPath(p)); x.stroke(one); x.restore();
  const C = STYLE === 'warna' ? { paper: tint, dot: mix(tint, INK, .68), back: mix(tint, INK, .34), edge: mix(tint, '#FFFFFF', .62), key: mix(tint, '#FFFFFF', .72), deep: .85 } : { paper: '#FFFFFF', dot: tint, back: '#FFFFFF', edge: '#FFFFFF', key: tint, deep: .5 };
  const face = (p, f, g, base = C.paper) => { x.fillStyle = base; x.fill(p); x.save(); x.clip(p); x.fillStyle = C.dot; dots(x, -w - 40, -U * 1.2, w + 90, U * 2.3, 12, f); if (g) g(); x.restore(); x.lineJoin = 'miter'; x.miterLimit = 5; x.strokeStyle = INK; x.lineWidth = 6.4; x.stroke(p); };
  if (f1 > 0) face(fold, X => clamp(1.18 - (X - fa[0]) / (1.05 * U)), () => { x.save(); x.fillStyle = INK; x.globalAlpha *= C.deep; dots(x, -w - 40, -20, w + 90, U * 1.2, 12, X => clamp((STYLE === 'warna' ? .95 : .62) - (X - fa[0]) / ((STYLE === 'warna' ? .8 : .62) * U))); x.restore(); x.strokeStyle = C.edge; x.lineWidth = 20; x.beginPath(); x.moveTo(...O); x.lineTo(...fb); x.stroke(); }, C.back);
  face(panel, X => clamp((X + .74 * U) / (.86 * U)) * .98, () => { x.strokeStyle = C.key; x.lineWidth = 3; x.beginPath(); x.moveTo(-w + 12, -11); x.lineTo(TL[0] + 13, TL[1] + 13); x.lineTo(-.62 * U, -1.02 * U + 13); x.stroke(); });
  if (f2 > 0) face(nose, X => clamp(.62 - (X - fb[0]) / (.85 * U)));
  if (STYLE === 'warna') text(x, id, -w + 28 + q.w * z / 2, q.b ? -.5 * U - (q.b[0] + q.b[1]) / 2 * z : -.5 * U + q.cap * z / 2, z * 1000, { stroke: INK, lw: 12, align: 'center' });
  text(x, id, -w + 28 + q.w * z / 2, q.b ? -.5 * U - (q.b[0] + q.b[1]) / 2 * z : -.5 * U + q.cap * z / 2, z * 1000, { fill: STYLE === 'warna' ? '#FFFFFF' : INK, align: 'center' }); x.restore();
}
export function guest(x, t, ground = GROUND) {
  if (!C || t < IN) return; if (ground === GROUND) bubble(x, t); const p = clamp((t - IN) / .42), s = lerp(1.5, 1, E.out4(p)) * (1 + .035 * Math.sin(clamp((t - IN - .16) / .34) * Math.PI * 2) * (1 - p)), a = clamp(p * 5), rot = lerp(-.16, 0, E.out4(p)), k = s / C.z, mid = C.tall * .5;
  x.save(); x.imageSmoothingQuality = 'high'; x.translate(X, ground - mid); x.rotate(rot); x.scale(k, k); x.shadowColor = 'rgba(12,16,26,.34)'; x.shadowBlur = lerp(60, 13, p); x.shadowOffsetX = lerp(30, 3, p); x.shadowOffsetY = lerp(50, 6, p);
  for (const [i, w] of at(t)) { const m = cache.get(i); if (!m) continue; x.globalAlpha = a * w; x.drawImage(m, -C.foot[0], -C.foot[1] + mid * C.z); } x.restore();
}
