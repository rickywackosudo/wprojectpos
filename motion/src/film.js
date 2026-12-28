// The film: 55 seconds, seven pages. draw(T) paints the frame at time T (seconds); every frame can be drawn on its own.
import { clamp, lerp, inv, E, seg, rng, rgba } from './util.js';
import { W, H, TAU, A, layer, load, dual, dots, crops, strip } from './core.js';
import * as P from './pages.js';
import { block } from './type.js';
import { result, loadPhotos, prepare, tail, R, X0, PITCH, GAP } from './result.js';
import { closing, closingPortrait } from './closing.js';
import { loadMascot, figure, sticker } from './mascot.js';
import { guest, loadGuest, prepareGuest, bubbleStyle } from './guest.js';
import { openingGlass, craftGlass, loadGlass } from './glass.js';
import { openingClean, craftClean, loadClean, poolWipe } from './contour.js';
export const DUR = 55, FPS = 60;
// name, start, length (process and result overlap by half a second, so the film is exactly 55 s)
export const PAGES = [['opening', 0, 4], ['craft', 4, 4], ['art', 8, 4], ['precision', 12, 4], ['process', 16, 7.5], ['result', 23, 27], ['closing', 50, 5]];      // the end of the photo roll sets the last transition
const DRAW = { opening: P.opening, craft: P.craft, art: P.art, precision: P.precision, process: P.process, result, closing };
const c = layer(); document.body.appendChild(c.canvas); let la = null, lb = null, lm = null;
const CROP = { opening: '#FFFFFF', craft: '#BFEFFF', art: '#DCC8FF', precision: '#F3D9FF', process: '#C9D0DC', result: '#3C4352', closing: '#FFFFFF' };
function page(x, i, T) { const [n, s] = PAGES[i]; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; DRAW[n](x, T - s); if (CROP[n]) crops(x, CROP[n]); x.restore(); }
const put = (x, l) => x.drawImage(l.canvas, 0, 0);

/* ---------- transitions: a is the page that leaves, b the page that arrives, p runs 0..1 ---------- */
const TR = [
  // 1 > 2  a knife cuts the mat in two and the halves slide apart
  { t: [3.62, 4.26], f(x, a, b, p) { const cut = seg(p, 0, .3, E.io3), o = seg(p, .26, 1, E.in3), ax = -80, ay = 1180, bx = 2640, by = 250, L = Math.hypot(bx - ax, by - ay), nx = (by - ay) / L, ny = -(bx - ax) / L;
    put(x, b); for (const s of [1, -1]) { const d = o * 1500; x.save(); x.translate(nx * d * s + (bx - ax) / L * d * .22 * s, ny * d * s + (by - ay) / L * d * .22 * s); if (o > 0) { x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 46; x.fillStyle = '#000'; half(x, ax, ay, bx, by, s); x.fill(); x.restore(); } half(x, ax, ay, bx, by, s); x.clip(); put(x, a); x.restore(); }
    const e = 1 - o; if (e > 0) { const X = lerp(ax, bx, cut), Y = lerp(ay, by, cut); x.save(); x.lineCap = 'round'; for (const [w, col] of [[26, 'rgba(56,240,255,.28)'], [10, 'rgba(255,255,255,.8)'], [4, '#FFFFFF']]) { x.globalAlpha = e; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(ax, ay); x.lineTo(X, Y); x.stroke(); } if (cut < 1) { const g = x.createRadialGradient(X, Y, 0, X, Y, 190); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, 'rgba(120,240,255,.7)'); g.addColorStop(1, 'rgba(56,240,255,0)'); x.fillStyle = g; x.fillRect(X - 200, Y - 200, 400, 400); } x.restore(); } } },
  // 2 > 3  halftone dots grow from the right, like paint covering the page
  { t: [7.7, 8.24], f(x, a, b, p) { put(x, a); lm ??= layer(); const e = E.sine(p); for (const [off, col] of [[.16, '#D8FF2A'], [0, null]]) { const q = clamp((e * 1.5 - (off ? 0 : .22))); lm.save(); lm.globalCompositeOperation = 'source-over'; lm.clearRect(0, 0, W, H); lm.fillStyle = '#000'; const fr = lerp(W + 700, -700, clamp(q)); dots(lm, 0, 0, W, H, 34, (X, y) => clamp((X - fr + 130 * Math.sin(y / 260)) / 620) * 1.04); lm.globalCompositeOperation = 'source-in'; if (col) { lm.fillStyle = col; lm.fillRect(0, 0, W, H); } else put(lm, b); lm.restore(); put(x, lm); } } },
  // 3 > 4  strips of masking tape cover the page and are pulled away
  { t: [11.68, 12.28], f(x, a, b, p) { put(x, p < .5 ? a : b); const n = 7, h = H * 1.32 / n, col = ['#FFE50A', '#FFD60A', '#FF3E78', '#FFE50A', '#5CFFE7', '#FFD60A', '#FFE50A']; x.save(); x.translate(W / 2, H / 2); x.rotate(lerp(-5.4, -3.4, p) * Math.PI / 180); for (let i = 0; i < n; i++) { const L = W * 1.24, d = i % 2 ? 1 : -1, inn = seg(p, i * .02, .34 + i * .025, E.io3), out = seg(p, .52 + i * .02, .84 + i * .025, E.io3), x0 = -L / 2, y = -h * n / 2 + i * h; const l = d > 0 ? x0 + out * L : x0 + (1 - inn) * L, r = d > 0 ? x0 + inn * L : x0 + (1 - out) * L; if (r - l < 1) continue; x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(l - 8, y + 10, r - l + 16, h + 6); x.fillStyle = col[i]; x.fillRect(l, y - 1, r - l, h + 2); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(l, y - 1, r - l, 5); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(l, y + h - 6, r - l, 6); } x.restore(); } },
  // 4 > 5  signal glitch
  { t: [15.72, 16.22], f(x, a, b, p, T) { const r = rng(Math.floor(T * 15) + 7), s = p < .46 ? a : b, k = Math.sin(clamp(p) * Math.PI) ** 1.3; put(x, s); let y = 0; while (y < H) { const h = 14 + r() * 150, on = r() < .82 * k, d = (r() - .5) * 1100 * k; if (on) { x.drawImage((r() < clamp((p - .25) * 2) ? b : a).canvas, 0, y, W, h, d, y, W, h); if (r() < .4) { x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = .75 * k; x.fillStyle = ['#FF2A62', '#2FD9FF', '#C8FF2A', '#8A3DFF'][Math.floor(r() * 4)]; x.fillRect(r() * W * .7, y, 200 + r() * 1500, h * (.2 + r() * .5)); x.restore(); } } y += h; } if (k > .3) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .34 * k; x.drawImage(s.canvas, 26 * k, 0); x.restore(); } } },
  // 5 > 6  the light page is pushed in from the right
  { t: [23, 23.5], f(x, a, b, p) { const e = E.io5(p), X = Math.round((1 - e) * W); x.save(); x.translate(-Math.round(e * W * .34), 0); put(x, a); x.restore(); x.fillStyle = `rgba(0,0,0,${.45 * e})`; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(X - 130, 0, X, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = g; x.fillRect(X - 130, 0, 130, H); x.drawImage(b.canvas, X, 0); x.fillStyle = '#FF3E78'; if (X > 0) x.fillRect(X, 0, 12, H); } },
  // 6 > 7  the last page follows the photos: three columns, each right below the last photo of its lane
  { t: [49.66, 50.4], f(x, a, b, p, T) { put(x, a); const cx = [0, X0 + PITCH - GAP / 2, X0 + 2 * PITCH - GAP / 2, W]; for (let i = 0; i < 3; i++) { const Y = Math.max(0, Math.round(tail(i, T - 23))), l = cx[i], w = cx[i + 1] - l; if (Y >= H) continue; if (Y > 0) { const g = x.createLinearGradient(0, Y - 60, 0, Y); g.addColorStop(0, 'rgba(20,24,34,0)'); g.addColorStop(1, 'rgba(20,24,34,.35)'); x.fillStyle = g; x.fillRect(l, Y - 60, w, 60); } x.drawImage(b.canvas, l, 0, w, H - Y, l, Y, w, H - Y); } guest(x, T - 23, Math.min(H - 92, tail(2, T - 23) + 4)); } },      // the mascot is lifted out by the last column
];
function half(x, ax, ay, bx, by, s) { x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); const Y = s > 0 ? -900 : H + 900; x.lineTo(bx, Y); x.lineTo(ax, Y); x.closePath(); }

export function draw(T) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  const k = TR.findIndex(r => T >= r.t[0] && T < r.t[1]);
  if (k < 0) { let i = 0; while (i < PAGES.length - 1 && T >= TR[i].t[1]) i++; page(c, i, T); if (PAGES[i][0] === 'result') guest(c, T - 23); }
  else { la ??= layer(); lb ??= layer(); page(la, k, T); page(lb, k + 1, T); TR[k].f(c, la, lb, inv(TR[k].t[0], TR[k].t[1], T), T); }
}
// test page: every letter and digit the film can use
DRAW.specimen = x => { x.fillStyle = '#E4E7EC'; x.fillRect(0, 0, W, H); ['ABCDEFHIKL', 'NOPRSTUY-,', '0123456789', '987 312 508'].forEach((r, i) => { x.fillStyle = '#14161C'; for (const p of block(r, { x: 120, y: 80 + i * 330, w: 2300, h: 250, stem: .35, bar: .2 }).pieces) { x.beginPath(); p.pts.forEach(([a, b], n) => n ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); } }); };
// test page: the mascot in its original look (top) and in the look of the film (bottom)
DRAW.mascot = x => { x.fillStyle = '#D9DDE4'; x.fillRect(0, 0, W, H); const K = [['Diam', .5, -.3], ['Lambai', 1.2, -.35], ['Lari', .2, -1.1], ['Loncat', 1.0, -.3]]; K.forEach(([c, t, y], i) => { x.drawImage(figure([[c, t, 1]], { yaw: y, px: 600, raw: true }), i * 640 - 70, -46, 780, 780); x.drawImage(sticker(figure([[c, t, 1]], { yaw: y, px: 600 })), i * 640 - 70, 660, 780, 780); }); };
DRAW.portrait = closingPortrait;
DRAW.glass1 = openingGlass; DRAW.glass2 = craftGlass;
window.film = { W, H, DUR, FPS, PAGES, R, ready: false, async init() { await load(); await loadPhotos(); await loadGuest(); TR[5].t = R.exit.map(t => t + 23); this.ready = true; }, prepare: (T, s) => Promise.all([prepare(T - 23, s), prepareGuest(T - 23, s)]), draw,
  /* slides 1 and 2 in the original style with another set of headline letters: 'slit' or 'blade' */
  letters: n => P.useLetters(n),
  /* speech bubbles: 'putih' (white paper) or 'warna' (coloured paper, dark shading) */
  bubble: bubbleStyle,
  /* the glass style for slides 1 and 2: await film.glass() once, then draw as usual */
  async glass() { await loadGlass(); DRAW.opening = openingGlass; DRAW.craft = craftGlass; },
  /* the clean contour style for slides 1 and 2 */
  async clean() { await loadClean(); DRAW.opening = openingClean; DRAW.craft = craftClean; CROP.opening = CROP.craft = null; TR[0] = { t: [3.48, 4.32], f: poolWipe }; },
  /* the test page of the 3D model needs its file first */
  async page(n, t) { if (n === 'mascot') await loadMascot(); if (n === 'result') await prepare(t); c.setTransform(1, 0, 0, 1, 0, 0); DRAW[n](c, t); crops(c, CROP[n] ?? '#FFFFFF'); }, canvas: c.canvas };
film.init().catch(e => { document.title = 'ERR ' + e.stack; console.error(e); });
