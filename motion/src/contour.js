// Clean style (preview for slides 1 and 2): a contour map. The lines are real level lines of a distance field that starts at the
// words, at the mask and at the ART IN MOTION line, so they always wrap around what matters.
import { clamp, lerp, E, seg, rgba } from './util.js';
import { W, H, TAU, A, layer, text } from './core.js';
import { maskOf, maskPose } from './pages.js';
const D = Math.PI / 180, T = {}; let maskSD = null;
export async function loadClean(base = '/assets/') { const j = await (await fetch(base + 'text_clean.json')).json(); for (const k in j) T[k] = { ...j[k], g: j[k].g.map(q => ({ x: q.x, a: q.a, p: new Path2D(q.d) })) }; maskSD = silhouette(); }

/* ---------- field and level lines ---------- */
const NX = 208, NY = 120, PX = 330, PY = 200, SX = (W + PX * 2) / (NX - 1), SY = (H + PY * 2) / (NY - 1), N = NX * NY, F = new Float32Array(N), LK = new Int32Array(N * 4);
function sample(fn, out = F) { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) out[j * NX + i] = i === 0 || j === 0 || i === NX - 1 || j === NY - 1 ? 1e5 : fn(i * SX - PX, j * SY - PY); return out; }
function trace(f, lv) {
  LK.fill(-1); const used = [], add = (a, b) => { if (LK[a * 2] < 0) { LK[a * 2] = b; used.push(a); } else LK[a * 2 + 1] = b; if (LK[b * 2] < 0) { LK[b * 2] = a; used.push(b); } else LK[b * 2 + 1] = a; };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const q = j * NX + i, c = (f[q] < lv) | (f[q + 1] < lv) << 1 | (f[q + NX + 1] < lv) << 2 | (f[q + NX] < lv) << 3; if (!c || c === 15) continue; const t = q, b = q + NX, l = N + q, r = l + 1;
    switch (c) { case 1: case 14: add(l, t); break; case 2: case 13: add(t, r); break; case 3: case 12: add(l, r); break; case 4: case 11: add(r, b); break; case 6: case 9: add(t, b); break; case 7: case 8: add(l, b); break; case 5: add(l, t); add(r, b); break; case 10: add(t, r); add(l, b); } }
  const seen = new Set(), loops = [], pt = e => { const v = e >= N, q = v ? e - N : e, i = q % NX, j = (q / NX) | 0, a = f[q], b = f[v ? q + NX : q + 1], u = clamp((lv - a) / (b - a || 1)); return [(i + (v ? 0 : u)) * SX - PX, (j + (v ? u : 0)) * SY - PY]; };
  for (const s of used) { if (seen.has(s)) continue; const P = []; let e = s, prev = -1; for (;;) { seen.add(e); P.push(pt(e)); const n = LK[e * 2] !== prev && !(LK[e * 2] === s && P.length < 3 && LK[e * 2 + 1] !== s) ? LK[e * 2] : LK[e * 2 + 1]; prev = e; if (n < 0 || seen.has(n)) break; e = n; } if (P.length > 5) loops.push(P); }
  return loops;
}
function path(loops) { const p = new Path2D(); for (const P of loops) { const n = P.length, m = i => { const a = P[i % n], b = P[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; p.moveTo(...m(0)); for (let i = 1; i <= n; i++) p.quadraticCurveTo(...P[i % n], ...m(i)); p.closePath(); } return p; }
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
const box = (x, y, cx, cy, hx, hy, r) => { const dx = Math.abs(x - cx) - hx + r, dy = Math.abs(y - cy) - hy + r; return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r; };
const wave = (x, y, t, s = 0) => .55 * Math.sin(x * .0031 + 1.3 + s + t * .34 + 1.5 * Math.sin(y * .0024 + s)) + .45 * Math.sin(y * .0043 - .8 + s - t * .27 + 1.2 * Math.sin(x * .0019 + 2.1)) + .25 * Math.sin((x + y) * .0052 + t * .2 + s);
/* distance to the silhouette of the mask, softened with the distance so that far lines are calm */
function silhouette() {
  const c = layer(NX, NY), m = maskPose(1e3, true); c.save(); c.scale(1 / SX, 1 / SY); c.translate(PX, PY); c.translate(m.px, m.py); c.rotate(m.a); c.scale(m.s, m.s); c.drawImage(A.img.mask, -m.ax, -m.ay); c.restore(); const d = c.getImageData(0, 0, NX, NY).data; let s = new Float32Array(N);
  for (let i = 0; i < N; i++) s[i] = d[i * 4 + 3] / 255; s = blur(s, 2); const inn = new Uint8Array(N); for (let i = 0; i < N; i++) inn[i] = s[i] > .3 ? 1 : 0;
  const far = v => { const o = new Float32Array(N); const pts = []; for (let i = 0; i < N; i++) if (inn[i] === v) { const x = i % NX; if (x > 0 && inn[i - 1] !== v || x < NX - 1 && inn[i + 1] !== v || i >= NX && inn[i - NX] !== v || i < N - NX && inn[i + NX] !== v) pts.push([x, (i / NX) | 0]); } for (let i = 0; i < N; i++) { if (inn[i] === v) continue; const x = i % NX, y = (i / NX) | 0; let b = 1e9; for (const [a, c] of pts) { const q = ((a - x) * SX) ** 2 + ((c - y) * SY) ** 2; if (q < b) b = q; } o[i] = Math.sqrt(b); } return o; };
  const a = far(1), b = far(0); let f = new Float32Array(N); for (let i = 0; i < N; i++) f[i] = a[i] - b[i]; const f1 = blur(f, 1), f2 = blur(blur(f, 5), 5); for (let i = 0; i < N; i++) f[i] = lerp(f1[i], f2[i], clamp((f1[i] - 20) / 260)); return f;
}
function blur(a, r) { let s = a, o; for (const [dx, dy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) { o = new Float32Array(N); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let v = 0; for (let k = -r; k <= r; k++) v += s[clamp(j + dy * k, 0, NY - 1) * NX + clamp(i + dx * k, 0, NX - 1)]; o[j * NX + i] = v / (r * 2 + 1); } s = o; } return s; }
const grid = (f, x, y) => { const u = clamp((x + PX) / SX, 0, NX - 1.001), v = clamp((y + PY) / SY, 0, NY - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * NX + i; return lerp(lerp(f[q], f[q + 1], a), lerp(f[q + NX], f[q + NX + 1], a), b); };

/* ---------- lines ---------- */
let LL = null;
function lines(x, f, t, { gap = 66, speed = 17, thin, thick, aThin = .42, reveal, labels = [], ink, from = 0, clear = [] }) {
  LL ??= layer(); const l = LL; l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, W, H); l.lineJoin = 'round'; const go = t * speed, sh = Math.floor(go / gap), off = go - sh * gap, todo = [];
  for (let k = 0; k < 30; k++) { const lv = from + off + k * gap; if (lv > reveal + 10) break; const a = clamp((reveal - lv) / 240), main = ((k - sh) % 4 + 4) % 4 === 2, L = trace(f, lv); if (!L.length) break; l.globalAlpha = a * (main ? 1 : aThin) * (k === 0 ? clamp(off / 26) : 1); l.strokeStyle = main ? thick : thin; l.lineWidth = main ? 4.4 : 2.5; l.stroke(path(L)); if (main) todo.push({ L, a, id: (k - sh - 2) / 4 }); }
  l.restore();
  /* small measures sit in a gap of the thick lines, like heights on a map */
  const put = []; for (const { L, a, id } of todo) for (const b of labels) { let best = null; for (const P of L) for (const p of P) { const d = Math.abs(p[0] - b.x); if (d < 16 && (b.up ? p[1] < b.y : p[1] > b.y) && (!best || d < best.d)) best = { d, p }; } if (!best || best.p[1] < 40 || best.p[1] > H - 40) continue; const n = b.names[((id % b.names.length) + b.names.length) % b.names.length], w = T[n].w * .034; l.save(); l.globalCompositeOperation = 'destination-out'; const g = l.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(.72, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.translate(b.x, best.p[1]); l.scale(w * .92, 44); l.fillStyle = g; l.fillRect(-1, -1, 2, 2); l.restore(); put.push([n, b.x - w / 2, best.p[1] + 12, a]); }
  for (const [X, Y, w, h, a] of clear) hush(l, X, Y, w, h, a);
  x.drawImage(l.canvas, 0, 0); for (const [n, X, Y, a] of put) { x.save(); x.globalAlpha *= a; word(x, n, X, Y, 34, ink); x.restore(); }
}
// wipe a soft-edged box out of the line layer
function hush(l, X, Y, w, h, a = 1) { if (a <= 0) return; l.save(); l.globalCompositeOperation = 'destination-out'; l.globalAlpha = a; l.filter = 'blur(16px)'; l.fillStyle = '#000'; l.fillRect(X, Y, w, h); l.fillRect(X, Y, w, h); l.filter = 'none'; l.restore(); }
function word(x, id, X, Y, size, fill, align = 'left') { const q = T[id], k = size / 1000; x.save(); x.translate(X - (align === 'right' ? q.w * k : align === 'center' ? q.w * k / 2 : 0), Y); x.scale(k, k); x.fillStyle = fill; for (const c of q.g) { x.save(); x.translate(c.x, 0); x.fill(c.p); x.restore(); } x.restore(); return q.w * k; }
/* a line of the headline: letters rise one after another out of an invisible edge */
function rise(x, id, X, Y, cap, fill, t0, t, stag = .028) { const q = T[id], k = cap / q.cap; x.save(); x.beginPath(); x.rect(X - 30, Y - cap - 26, q.w * k + 90, cap + 26 + cap * .3); x.clip(); const P = new Path2D(); q.g.forEach((c, i) => { const p = seg(t, t0 + i * stag, t0 + i * stag + .7, E.expo); if (p > 0) P.addPath(c.p, new DOMMatrix([k, 0, 0, k, X + c.x * k, Y + (1 - p) * cap * 1.45])); }); x.fillStyle = fill; x.fill(P); x.restore(); return X + q.w * k; }
const pop = (x, X, Y, r, col, p) => { if (p <= 0) return; x.save(); x.fillStyle = col; x.beginPath(); x.arc(X, Y, r * p, 0, TAU); x.fill(); x.restore(); };
function flat(x, a, b, cx, cy) { const g = x.createRadialGradient(W * cx, H * cy, 0, W * cx, H * cy, W * .72); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H); if (A.img.grain) { if (!A.grainP) A.grainP = x.createPattern(A.img.grain, 'repeat'); x.save(); x.globalAlpha = .1; x.globalCompositeOperation = 'soft-light'; x.fillStyle = A.grainP; x.fillRect(0, 0, W, H); x.restore(); } }
const corner = (x, a, b, t, col, draw) => { const p = seg(t, .25, .9, E.expo); if (p <= 0) return; x.save(); x.globalAlpha *= p; x.translate(-(1 - p) * 40, 0); word(x, a, 96, 118, 46, col); draw(x); x.restore(); };

/* ---------- 1. opening ---------- */
const YEL = '#E9FF12', f1 = (x, y, t) => { const n = wave(x, y, t), a = box(x, y, 1246, 728, 850, 452, 390) + n * 62, b = Math.hypot(x - 2800, (y - 1720) * 1.1) - 200 + n * 60; return smin(a, b + 230, 320); };
export function openingClean(x, t) {
  flat(x, '#767C89', '#565B67', .5, .5); const f = sample((X, Y) => f1(X, Y, t)), R = lerp(-60, 2500, seg(t, .02, 1.7, E.io3)), blob = path(trace(f, 0)), bp = seg(t, 0, .7, E.sine);
  x.save(); x.globalAlpha *= bp; x.fillStyle = 'rgba(24,27,36,.5)'; x.fill(blob); x.strokeStyle = YEL; x.lineWidth = 5; x.lineJoin = 'round'; x.stroke(blob); x.restore();
  lines(x, f, t, { thin: '#FFFFFF', thick: YEL, aThin: .36, reveal: R, ink: '#FFFFFF', labels: [{ x: 1246, y: 728, up: true, names: ['R60', 'R120', 'R200', 'R300'] }, { x: 1246, y: 728, up: false, names: ['R60', 'R120', 'R200', 'R300'] }], clear: [[78, 62, 452, 124, seg(t, .1, .6)], [2392, 50, 100, 880, seg(t, .5, 1.3)]] });
  const cap = 164, g = 78, X = 1246 - T.two.w * cap / T.two.cap / 2, y = 728 - (cap * 3 + g * 2) / 2 + cap; rise(x, 'one', X, y, cap, YEL, .3, t); rise(x, 'two', X, y + cap + g, cap, '#fff', .42, t); const e = rise(x, 'three', X, y + (cap + g) * 2, cap, '#fff', .54, t); pop(x, e + 36, y + (cap + g) * 2 - cap + 20, 20, YEL, seg(t, 1.15, 1.6, E.back));
  corner(x, 'top1', null, t, '#fff', c => { c.globalAlpha *= .78; word(c, 'top2', 98, 170, 36, '#fff'); });
  const v = seg(t, .6, 1.5, E.io3); if (v > 0) { x.save(); x.beginPath(); x.rect(2340, 60, 170, 1200 * v); x.clip(); x.translate(2442, 74); x.scale(.043, .043); x.fillStyle = '#fff'; x.fill(A.T.jpv.p); x.restore(); }
}
// outline of the word field, open where the small Japanese label sits
let RL = null; function rim(x, p, loops, col, a, X, lab) { RL ??= layer(); const l = RL; l.clearRect(0, 0, W, H); l.lineWidth = 5; l.lineJoin = 'round'; l.strokeStyle = col; l.stroke(p); let b = null; for (const P of loops) for (const q of P) if (Math.abs(q[0] - X) < 18 && (!b || q[1] < b[1])) b = q; if (b && lab > 0) { const w = A.T.b_jp.w * .036; hush(l, X - w / 2 - 12, b[1] - 30, w + 24, 60, lab); x.save(); x.globalAlpha *= a; x.drawImage(l.canvas, 0, 0); x.restore(); text(x, 'b_jp', X, b[1] + 13, 36, { fill: CY, align: 'center', alpha: lab }); } else { x.save(); x.globalAlpha *= a; x.drawImage(l.canvas, 0, 0); x.restore(); } }
/* ---------- 2. the craft ---------- */
const CY = '#38F0FF', PINK = '#FF3E78', road = (x, t) => 1236 - 40 * Math.sin(x / W * 4.6 + .5 + t * .16) - (x / W) * 34;
let ARC = null; function along(t) { const s = []; let L = 0, px = -400, py = road(px, t); for (let x = -400; x <= W + 400; x += 10) { const y = road(x, t); L += Math.hypot(x - px, y - py); s.push([L, x, y]); px = x; py = y; } return ARC = s; }
export function craftClean(x, t) {
  flat(x, '#1550D6', '#0B3199', .42, .46); const tm = t + .32, m = maskPose(tm), m0 = maskPose(1e3, true), da = m.a - m0.a, co = Math.cos(-da), si = Math.sin(-da);
  const ftx = (X, Y) => box(X, Y, 724, 668, 610, 372, 320) + wave(X, Y, t, 2.4) * 46;
  const f = sample((X, Y) => { const dx = X - m.px, dy = Y - m.py, b = grid(maskSD, m0.px + dx * co - dy * si, m0.py + dx * si + dy * co) - 34 + wave(X, Y, t, 5) * 12, c = Math.abs(Y - road(X, t)) - 52; return smin(smin(ftx(X, Y), b, 190), c, 150); }), fs = blur(f, 1);
  const tb = sample(ftx, new Float32Array(N)), blob = path(trace(tb, 0)), bp = seg(t, -.32, .12, E.sine);
  lines(x, fs, t, { gap: 47, speed: 12, thin: '#BFEFFF', thick: CY, aThin: .42, reveal: lerp(0, 2300, seg(t, -.5, .85, E.io3)), ink: '#BFEFFF', labels: [{ x: 1900, y: 300, up: true, names: ['R60', 'R120', 'R200'] }, { x: 724, y: 1300, up: false, names: ['R60', 'R120'] }], from: 6, clear: [[78, 62, 500, 124, seg(t, .1, .6)]] });
  x.save(); x.globalAlpha *= bp; x.fillStyle = '#0A1C6B'; x.fill(blob); x.restore(); rim(x, blob, trace(tb, 0), PINK, bp, 470, seg(t, .5, 1, E.sine));
  /* ART IN MOTION runs along a contour line */
  const S = along(t), bw = seg(t, -.35, .5, E.io3); x.save(); x.beginPath(); S.forEach(([, a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.strokeStyle = PINK; x.lineWidth = 96; const len = S[S.length - 1][0]; if (bw < 1) x.setLineDash([len * bw, len * 2]); x.stroke(); x.setLineDash([]); if (bw < 1) { x.beginPath(); x.rect(-400, 0, (W + 800) * bw, H); x.clip(); }
  const q = T.art, k = 58 / q.cap, star = 96, per = q.w * k + star, roll = ((t * 190) % per + per) % per; x.fillStyle = '#0A0A12'; let i = 0; const at = s => { while (i > 0 && S[i][0] > s) i--; while (i < S.length - 2 && S[i + 1][0] < s) i++; const a = S[i], b = S[i + 1], u = clamp((s - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), Math.atan2(b[2] - a[2], b[1] - a[1])]; };
  for (let s0 = roll - per; s0 < len; s0 += per) { for (const c of q.g) { const mid = s0 + (c.x + c.a / 2) * k; if (mid < 0 || mid > len) continue; const [X, Y, r] = at(mid); x.save(); x.translate(X, Y); x.rotate(r); x.scale(k, k); x.translate(-c.a / 2, q.cap / 2); x.fill(c.p); x.restore(); } const z = s0 + q.w * k + star / 2; if (z > 0 && z < len) { const [X, Y] = at(z); x.beginPath(); x.arc(X, Y, 11, 0, TAU); x.fill(); } } x.restore();
  const cap = 206, X = 262, y = 594, col = x.createLinearGradient(X - 60 + t * 26, 0, X + 960 + t * 26, 160); col.addColorStop(0, '#FF2F66'); col.addColorStop(.52, '#FF6A3A'); col.addColorStop(1, '#FF46A6'); rise(x, 'the', X, y, cap, col, -.06, t); const e = rise(x, 'craft', X, y + cap + 56, cap, col, .04, t); pop(x, e + 40, y + 56 + 24, 23, CY, seg(t, .65, 1.1, E.back));
  const p = seg(t, .3, .9, E.expo); if (p > 0) { x.save(); x.beginPath(); x.rect(X - 10, 886, 1300, 100); x.clip(); word(x, 'cap2', X + 3, 954 + (1 - p) * 90, 64, '#fff'); x.restore(); }
  corner(x, 'n2', null, t, '#fff', c => text(c, 'jp2', 98, 170, 32, { fill: CY }));
  maskOf(x, tm);
}
/* ---------- from 1 to 2: the shape of the first slide opens like a pool ---------- */
export function poolWipe(x, a, b, p, T) {
  const e = E.io3(p), R = lerp(0, 1980, e), f = sample((X, Y) => Math.hypot((X - 1246) / 1.36, Y - 728) + wave(X, Y, T, 3) * lerp(18, 74, clamp(R / 500))), hole = path(trace(f, R));
  x.drawImage(a.canvas, 0, 0); if (R > 6) { x.save(); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 70; x.fillStyle = '#0B3199'; x.fill(hole); x.restore(); x.save(); x.clip(hole); x.drawImage(b.canvas, 0, 0); x.restore(); }
  x.save(); x.lineJoin = 'round'; for (const [o, c, w] of [[0, YEL, 8], [46, '#FFFFFF', 4], [92, CY, 4], [138, CY, 2.5]]) { if (R - o < 4) continue; const L = trace(f, R - o); if (!L.length) continue; x.globalAlpha = clamp((R - o) / 60); x.strokeStyle = c; x.lineWidth = w; x.stroke(path(L)); } x.restore();
}
