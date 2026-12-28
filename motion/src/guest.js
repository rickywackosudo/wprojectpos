// The mascot as a small sticker on the photo page. Its moves and emoticons come from the client's own clip (tools/clip.py turns the
// green screen into frames with a white border). It is slapped on at second 25, plays once and leaves on the last column.
import { clamp, lerp, E, seg } from './util.js';
import { H } from './core.js';
const IN = 1.74, START = 2.9, X = 2302, GROUND = H - 92; let C = null; const cache = new Map();
export async function loadGuest(base = '/clip/') { try { const r = await fetch(base + 'clip.json'); if (!r.ok) return; C = await r.json(); C.base = base; C.end = START + C.n / C.fps; } catch { C = null; } }
// there and back over the first frames, where the figure only breathes and blinks
const calm = (k, n) => { const m = Math.floor(k) % (2 * n); return m < n ? m : 2 * n - m; };
// frames to show at time t (seconds on the photo page) with their weight
function at(t) {
  if (t < START) return [[calm((START - t) * C.fps, 22), 1]]; if (t < C.end) return [[Math.min(C.n - 1, Math.floor((t - START) * C.fps + 1e-4)), 1]];
  const k = (t - C.end) * C.fps, w = clamp(k / 9); return w < 1 ? [[C.n - 1, 1], [calm(k, 36), w]] : [[calm(k, 36), 1]];
}
export async function prepareGuest(t, span = 0) {
  if (!C) return; const need = new Set(); for (let u = Math.max(t, IN); u <= t + span + 1e-6 || need.size === 0; u += .5 / C.fps) { at(u).forEach(([i]) => need.add(i)); if (u > t + span) break; }
  for (const k of [...cache.keys()]) if (!need.has(k) && cache.size > 24) cache.delete(k);
  await Promise.all([...need].map(async i => { if (cache.has(i)) return; const m = new Image(); m.src = C.base + String(i).padStart(4, '0') + '.webp'; await m.decode(); cache.set(i, m); }));
}
export function guest(x, t, ground = GROUND) {
  if (!C || t < IN) return; const p = clamp((t - IN) / .42), s = lerp(1.5, 1, E.out4(p)) * (1 + .035 * Math.sin(clamp((t - IN - .16) / .34) * Math.PI * 2) * (1 - p)), a = clamp(p * 5), rot = lerp(-.16, 0, E.out4(p)), k = s / C.z, mid = C.tall * .5;
  x.save(); x.imageSmoothingQuality = 'high'; x.translate(X, ground - mid); x.rotate(rot); x.scale(k, k); x.shadowColor = 'rgba(12,16,26,.34)'; x.shadowBlur = lerp(60, 13, p); x.shadowOffsetX = lerp(30, 3, p); x.shadowOffsetY = lerp(50, 6, p);
  for (const [i, w] of at(t)) { const m = cache.get(i); if (!m) continue; x.globalAlpha = a * w; x.drawImage(m, -C.foot[0], -C.foot[1] + mid * C.z); } x.restore();
}
