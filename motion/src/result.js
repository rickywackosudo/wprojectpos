// Page 6: three straight lanes of photos roll through while the running total of painted bodies is drawn as a small graph.
import { clamp, lerp, E, seg, rgba } from './util.js';
import { W, H, TAU, layer, dual, text, matLines, ground, vignette, strip, frame } from './core.js';
import { block } from './type.js';
import { TH } from './pages.js';
const D = Math.PI / 180, INK = '#14161C', PINK = '#E8175A';
export const LANE = 770, GAP = 28, PITCH = LANE + GAP, X0 = 96, TOP = 136, BOT = 1218, T0 = 1.8, T1 = 27.25, START = [850, 926, 1002], LAG = [0, .07, .14], DONE = 25.2;      // DONE: the count is complete here and rests before the next page covers it
export const R = { photos: [], tiles: [], order: [], cum: [], end: [], n: 0, total: 0, preview: false, exit: [27, 27.4] };

// photos.json: { preview, items: [{ src, w, h, pcs }] }   w and h give the shape of the card; all cards are LANE wide
export async function loadPhotos(base = '/photos/', slots = 177) {
  const j = await (await fetch(base + 'photos.json')).json(); R.photos = j.items; R.preview = !!j.preview; R.base = base;
  const N = R.preview ? slots : j.items.length, end = [...START]; R.tiles = []; R.n = N;
  for (let id = 0; id < N; id++) { const row = Math.floor(id / 3), i = R.preview ? id % 3 : end.indexOf(Math.min(...end)), ph = R.preview ? (row + i * 4) % j.items.length : id, q = R.photos[ph], h = Math.round(LANE * (q.h ?? 1) / (q.w ?? 1)); R.tiles.push({ id, i, photo: ph, y: end[i], h }); end[i] += h + GAP; }
  R.end = end; profile();
  // the graph adds up the bodies of every photo at the moment the photo is half visible
  for (const q of R.tiles) q.t = when((q.y + q.h * .5 - BOT) / end[q.i]) + LAG[q.i];
  R.order = [...R.tiles].sort((a, b) => a.t - b.t); R.cum = []; let c = 0; for (const q of R.order) { c += R.photos[q.photo].pcs; R.cum.push(c); }
  // photos.json may name the real total of works; the count then runs faster and ends exactly there
  R.total = j.total ?? c; R.cum = R.cum.map(v => Math.round(v * R.total / c)); const a0 = R.order[0].t, a1 = R.order[N - 1].t; for (const q of R.order) q.c = a0 + (q.t - a0) * (DONE - a0) / (a1 - a0);
  R.exit = [Math.min(...end.map((e, i) => when((e - H) / e) + LAG[i])), T1 + Math.max(...LAG)];
}
/* the roll, 0..1: speed ramps up, breathes a little and comes to rest at T1, when the next page has followed the last photos in */
let prof = []; const DT = 1 / 240;
function profile() { const a = [0], n = Math.ceil((T1 - T0) / DT); for (let i = 1; i <= n; i++) { const t = i * DT, u = (T1 - T0 - t) / .75, v = E.sine(clamp(t / 1.15)) * (1 + .13 * Math.sin(t * TAU / 3.4 - 1.2)) * (u < 1 ? Math.sin(clamp(u) * Math.PI / 2) : 1); a.push(a[i - 1] + v); } prof = a.map(v => v / a[n]); }
const at = t => { const q = clamp((t - T0) / DT, 0, prof.length - 1), i = Math.floor(q); return lerp(prof[i], prof[Math.min(i + 1, prof.length - 1)], q - i); };
const when = r => { let a = 0, b = prof.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (prof[m] < r) a = m; else b = m; } return T0 + b * DT; };
export const roll = (i, t) => R.end[i] * at(t - LAG[i]);
const laneTop = (i, t) => START[i] - roll(i, t);
export const tail = (i, t) => R.end[i] - roll(i, t);                 // where the next page starts, right below the last photo of lane i

/* cards are prepared once at the exact size they are drawn, so nothing is resampled while rolling */
const cards = new Map(); const C = 34;
function card(ph) { if (cards.has(ph)) { const c = cards.get(ph); return c.ready ? c : null; } const o = { ready: false }; cards.set(ph, o); return null; }
export async function prepare(t, span = 0) {        // make sure every photo visible around time t is decoded
  const need = new Set(); for (const u of [t, t + span]) { const r = [0, 1, 2].map(i => roll(i, u)); for (const q of R.tiles) { const y = q.y - r[q.i]; if (y < H + 400 && y > -q.h - 400) need.add(q.photo); } }
  for (const k of [...cards.keys()]) if (!need.has(k) && cards.size > 40) cards.delete(k);
  await Promise.all([...need].map(async k => { if (cards.get(k)?.ready) return; const im = new Image(); im.src = R.base + R.photos[k].src; await im.decode(); const q = R.photos[k], K = Math.round(LANE * (q.h ?? 1) / (q.w ?? 1)), l = layer(LANE, K), s = Math.max(LANE / im.width, K / im.height), w = im.width * s, h = im.height * s; l.imageSmoothingQuality = 'high'; l.beginPath(); l.moveTo(C, 0); l.lineTo(LANE, 0); l.lineTo(LANE, K - C); l.lineTo(LANE - C, K); l.lineTo(0, K); l.lineTo(0, C); l.closePath(); l.clip(); l.drawImage(im, (LANE - w) / 2, (K - h) / 2, w, h); cards.set(k, { ready: true, c: l.canvas }); }));
}
const seen = t => { let a = 0, b = R.order.length; while (a < b) { const m = (a + b) >> 1; if (R.order[m].c <= t) a = m + 1; else b = m; } return a; };

const num = new Map(); function digitsBlock(s, h) { const k = s + h; if (!num.has(k)) num.set(k, block(s, { x: 0, y: 0, W: h * .8, h, seed: 3, stem: .36, sp: .1 })); return num.get(k); }
function drawBlock(x, b, X, Y, s, fill) { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = fill; for (const p of b.pieces) { x.beginPath(); p.pts.forEach(([a, c], i) => i ? x.lineTo(a, c) : x.moveTo(a, c)); x.closePath(); x.fill(); } x.restore(); return b.w * s; }

export function result(x, t) {
  const cam = { x: 214 + t * .16, y: 142, z: 6.9, r: (1.2 - t * .01) * D }, th = TH.res;
  ground(x, th, .5, .42); matLines(x, th, cam); vignette(x, .2, '#59606E', .4, .9);
  const n = seen(t), tot = n ? R.cum[n - 1] : 0, band = seg(t, T0 + .05, T0 + .6, E.expo);
  frame(x, { col: '#3C4352', acc: PINK, no: 'n6', jp: 'jp3', rulerA: 1 });
  /* graph: running total of works, one step per photo, on the ruler as baseline */
  const gx0 = 470, gx1 = 2110, by = H - 92, hh = 100;
  if (band > 0 && R.n) {
    x.save(); x.globalAlpha *= band; const sx = i => lerp(gx0, gx1, i / R.n), sy = v => by - v / R.total * hh, ex = sx(n), ey = sy(tot);
    const line = () => { x.beginPath(); x.moveTo(sx(0), by); for (let i = 0; i < n; i++) { x.lineTo(sx(i), sy(R.cum[i])); x.lineTo(sx(i + 1), sy(R.cum[i])); } };
    line(); x.lineTo(ex, by); x.closePath(); x.fillStyle = rgba(PINK, .13); x.fill(); line(); x.strokeStyle = PINK; x.lineWidth = 5; x.lineJoin = 'miter'; x.stroke();
    x.fillStyle = '#EEF0F4'; x.beginPath(); x.arc(ex, ey, 15, 0, TAU); x.fill(); x.fillStyle = PINK; x.beginPath(); x.arc(ex, ey, 10, 0, TAU); x.fill(); x.restore();
  }
  /* photo lanes */
  const inX = [0, 1, 2].map(i => seg(t, .95 + i * .2, 1.85 + i * .2, E.out4));
  x.save(); x.beginPath(); x.rect(0, TOP, W, BOT - TOP); x.clip();
  if (t > .9) { const r = [0, 1, 2].map(i => roll(i, t)); for (const q of R.tiles) { const y = Math.round(q.y - r[q.i]); if (y > BOT || y < TOP - q.h) continue; const X = Math.round(X0 + q.i * PITCH + (1 - inX[q.i]) * (W - q.i * 300)), c = card(q.photo); if (X > W) continue; if (c) x.drawImage(c.c, X, y); else { x.fillStyle = '#9AA2B0'; x.fillRect(X, y, LANE, q.h); } } }
  x.restore();
  /* the number of works so far, small */
  if (band > 0) { const b = digitsBlock(String(tot), 200); x.save(); x.globalAlpha *= band; const w = drawBlock(x, b, 96, by - 74, .3, INK); text(x, 'pcs', 96 + w + 14, by - 14, 34, { fill: INK }); if (R.preview) text(x, 'prev', 2464, by + 62, 24, { fill: INK, align: 'right' }); x.restore(); }
  /* THE FINAL TOUCH strip: rolls like ART IN MOTION, then the left lane pushes it up and out */
  const size = 124, sh = strip.h(size), y0 = 500, x1 = X0 + LANE / 2 - W / 2, contact = y0 + (W / 2 - X0) * Math.tan(4.5 * D) + sh / 2 + 4, lt = laneTop(0, t); let rot = -4.5, y = y0;
  if (lt < contact) { const hit = clamp((contact - lt) / 330); rot = lerp(-4.5, 3, E.sine(hit)); y = lt + (W / 2 - X0 - LANE / 2) * Math.tan(rot * D) - sh / 2 / Math.cos(rot * D) - 2; y = Math.min(y, y0 + 0); }
  if (y > -sh * 1.3) strip(x, { word: 'final', sub: ['b_final', 'b_jp'], size, y, rot, bg: dual(x, -1600, 0, 1600, 0, ['#FF3E78', '#FF3E78', '#FF6FB4', '#C43BFF'], t * .12, 1), roll: t * 260, wipe: seg(t, .1, .72, E.io3), shadow: 'rgba(30,34,46,.28)' });
}
