// Page 6: three straight lanes of photos roll through while the running total of painted bodies is drawn as a graph.
import { clamp, lerp, inv, E, seg, rgba } from './util.js';
import { W, H, TAU, A, layer, dual, text, matLines, ground, vignette, dots, paintType, strip, frame } from './core.js';
import { block } from './type.js';
import { TH } from './pages.js';
const D = Math.PI / 180, INK = '#14161C', PINK = '#E8175A';
export const LANE = 770, GAP = 28, PITCH = LANE + GAP, X0 = 96, TOP = 136, BOT = 1186, T0 = 1.8, T1 = 24.55, START = [850, 926, 1002];
export const R = { photos: [], tiles: [], order: [], len: 0, n: 0, total: 0, preview: false, cum: [] };

// photos.json: { preview, items: [{ src, w, h, pcs }] }   w and h give the shape of the card; all cards are LANE wide
export async function loadPhotos(base = '/photos/', slots = 177) {
  const j = await (await fetch(base + 'photos.json')).json(); R.photos = j.items; R.preview = !!j.preview; R.n = j.items.length;
  const N = R.preview ? slots : R.n, end = [...START]; R.tiles = [];
  for (let id = 0; id < N; id++) { const row = Math.floor(id / 3), i = R.preview ? id % 3 : end.indexOf(Math.min(...end)), ph = R.preview ? (row + i * 4) % R.n : id, q = R.photos[ph], h = Math.round(LANE * (q.h ?? 1) / (q.w ?? 1)); R.tiles.push({ id, i, photo: ph, y: end[i], h }); end[i] += h + GAP; }
  R.len = Math.max(...end); R.base = base; R.count = N;
  // the graph: photos in the order in which they appear
  R.order = [...R.tiles].sort((a, b) => a.y + a.h * .5 - b.y - b.h * .5); R.cum = []; let c = 0; (R.preview ? R.photos : R.order.map(q => R.photos[q.photo])).forEach(p => { c += p.pcs; R.cum.push(c); }); R.total = c; prof = null;
}
/* the roll: speed ramps up, breathes a little, and every lane has left the window at T1 */
let prof = null; const DT = 1 / 240;
function profile() { const a = [0]; const n = Math.ceil((T1 - T0) / DT); for (let i = 1; i <= n; i++) { const t = i * DT, v = E.sine(clamp(t / 1.15)) * (1 + .16 * Math.sin(t * TAU / 3.4 - 1.2)); a.push(a[i - 1] + v); } const D = R.len - TOP; return prof = { a, k: D / a[n] }; }
export function roll(t) { const p = prof ?? profile(), q = clamp((t - T0) / DT, 0, p.a.length - 1), i = Math.floor(q); return lerp(p.a[i], p.a[Math.min(i + 1, p.a.length - 1)], q - i) * p.k; }
const laneTop = (i, t) => START[i] - roll(t);

/* cards are prepared once at the exact size they are drawn, so nothing is resampled while rolling */
const cards = new Map(); const C = 34;
function card(ph) { if (cards.has(ph)) { const c = cards.get(ph); return c.ready ? c : null; } const o = { ready: false }; cards.set(ph, o); return null; }
export async function prepare(t, span = 0) {        // make sure every photo visible around time t is decoded
  const need = new Set(); for (const u of [t, t + span]) { const r = roll(u); for (const q of R.tiles) { const y = q.y - r; if (y < H + 400 && y > -q.h - 400) need.add(q.photo); } }
  for (const k of [...cards.keys()]) if (!need.has(k) && cards.size > 40) cards.delete(k);
  await Promise.all([...need].map(async k => { if (cards.get(k)?.ready) return; const im = new Image(); im.src = R.base + R.photos[k].src; await im.decode(); const q = R.photos[k], K = Math.round(LANE * (q.h ?? 1) / (q.w ?? 1)), l = layer(LANE, K), s = Math.max(LANE / im.width, K / im.height), w = im.width * s, h = im.height * s; l.imageSmoothingQuality = 'high'; l.beginPath(); l.moveTo(C, 0); l.lineTo(LANE, 0); l.lineTo(LANE, K - C); l.lineTo(LANE - C, K); l.lineTo(0, K); l.lineTo(0, C); l.closePath(); l.clip(); l.drawImage(im, (LANE - w) / 2, (K - h) / 2, w, h); cards.set(k, { ready: true, c: l.canvas }); }));
}
/* share of the photos that are at least half visible or have passed */
export function progress(t) { const r = roll(t); let n = 0; for (const q of R.order) { if (q.y - r + q.h * .5 <= BOT) n++; else break; } return n / R.count; }
export function totalAt(f) { const u = f * R.n, i = Math.floor(u + 1e-6); return i <= 0 ? 0 : R.cum[Math.min(i, R.n) - 1]; }

const num = new Map(); function digitsBlock(s, h) { const k = s + h; if (!num.has(k)) num.set(k, block(s, { x: 0, y: 0, W: h * .72, h, seed: 3, stem: .35, bar: .2, sp: .1 })); return num.get(k); }
function drawBlock(x, b, X, Y, s, fill) { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = fill; for (const p of b.pieces) { x.beginPath(); p.pts.forEach(([a, c], i) => i ? x.lineTo(a, c) : x.moveTo(a, c)); x.closePath(); x.fill(); } x.restore(); return b.w * s; }

export function result(x, t) {
  const cam = { x: 214 + t * .16, y: 142, z: 6.9, r: (1.2 - t * .01) * D }, th = TH.res;
  ground(x, th, .5, .42); matLines(x, th, cam); vignette(x, .2, '#59606E', .4, .9);
  const fin = seg(t, T1 - .35, T1 + .55, E.io3);                       // the graph takes over the page at the end
  const f = progress(t), tot = totalAt(f), band = seg(t, T0 + .15, T0 + .75, E.expo);
  frame(x, { col: '#3C4352', acc: PINK, no: 'n6', jp: 'jp3', rulerA: 1 });
  /* graph: running total of pcs, one step per photo, on the ruler as baseline */
  const gx0 = lerp(660, 96, fin), gx1 = 2464, by = H - 92, top = lerp(1212, 470, fin), hh = by - top;
  if (band > 0 && R.n) {
    x.save(); x.globalAlpha *= band; const sx = i => lerp(gx0, gx1, i / R.n), sy = v => by - v / R.total * hh, u = f * R.n, lim = Math.min(R.n, Math.floor(u + 1e-6));
    x.beginPath(); x.moveTo(sx(0), by); let v = 0; for (let i = 0; i < lim; i++) { v = R.cum[i]; x.lineTo(sx(i), sy(v)); x.lineTo(sx(i + 1), sy(v)); }
    const ex = lim >= R.n ? gx1 : sx(Math.max(lim, Math.min(u, lim + 1))), ey = sy(v); x.lineTo(ex, ey); x.save(); x.lineTo(ex, by); x.closePath(); x.fillStyle = rgba(PINK, .13); x.fill();
    if (fin > .02) { x.clip(); x.fillStyle = rgba(PINK, .2 * fin); dots(x, gx0, top - 20, gx1 - gx0, hh + 20, 20, (X, y) => clamp((y - top) / hh * 1.05 - .12)); } x.restore();
    x.beginPath(); x.moveTo(sx(0), by); v = 0; for (let i = 0; i < lim; i++) { x.lineTo(sx(i), sy(R.cum[i])); x.lineTo(sx(i + 1), sy(R.cum[i])); v = R.cum[i]; } x.lineTo(ex, ey); x.strokeStyle = PINK; x.lineWidth = lerp(5, 8, fin); x.lineJoin = 'miter'; x.stroke();
    x.fillStyle = '#EEF0F4'; x.beginPath(); x.arc(ex, ey, lerp(15, 22, fin), 0, TAU); x.fill(); x.fillStyle = PINK; x.beginPath(); x.arc(ex, ey, lerp(10, 15, fin), 0, TAU); x.fill(); x.restore();
  }
  /* photo lanes */
  const inX = [0, 1, 2].map(i => seg(t, .95 + i * .2, 1.85 + i * .2, E.out4));
  x.save(); x.beginPath(); x.rect(0, TOP, W, BOT - TOP); x.clip();
  if (t > .9 && t < T1 + .1) { const r = roll(t); for (const q of R.tiles) { const y = Math.round(q.y - r); if (y > BOT || y < TOP - q.h) continue; const X = Math.round(X0 + q.i * PITCH + (1 - inX[q.i]) * (W - q.i * 300)), c = card(q.photo); if (X > W) continue; if (c) x.drawImage(c.c, X, y); else { x.fillStyle = '#9AA2B0'; x.fillRect(X, y, LANE, q.h); } } }
  x.restore();
  /* the number */
  if (band > 0) {
    const s = String(tot), b = digitsBlock(s, 200), pop = 1 + .05 * Math.sin(clamp(inv(T1 - .1, T1 + .25, t)) * Math.PI), k = lerp(.65, 2.05, fin) * pop, nx = 96, ny = lerp(1218, 236, fin);
    x.save(); x.globalAlpha *= band; const w = drawBlock(x, b, nx, ny, k, INK); const ps = lerp(70, 176, fin); text(x, 'pcs', nx + w + lerp(20, 54, fin), ny + 200 * k, ps, { fill: INK }); x.restore();
    if (R.preview) { x.save(); x.globalAlpha *= band * .85; text(x, 'prev', gx1, by + 62, 24, { fill: INK, align: 'right' }); x.restore(); }
  }
  /* THE RESULT strip: rolls like ART IN MOTION, then the left lane pushes it up and out */
  const size = 212, sh = strip.h(size), y0 = 500, x1 = X0 + LANE / 2 - W / 2, contact = y0 + (W / 2 - X0) * Math.tan(4.5 * D) + sh / 2 + 4, lt = laneTop(0, t); let rot = -4.5, y = y0;
  if (lt < contact) { const hit = clamp((contact - lt) / 330); rot = lerp(-4.5, 3, E.sine(hit)); y = lt + (W / 2 - X0 - LANE / 2) * Math.tan(rot * D) - sh / 2 / Math.cos(rot * D) - 2; y = Math.min(y, y0 + 0); }
  if (y > -sh * 1.3) strip(x, { word: 'result', size, y, rot, bg: dual(x, -1600, 0, 1600, 0, ['#FF3E78', '#FF3E78', '#FF6FB4', '#C43BFF'], t * .12, 1), roll: t * 260, wipe: seg(t, .1, .72, E.io3), shadow: 'rgba(30,34,46,.28)' });
}
