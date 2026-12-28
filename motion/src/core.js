// Drawing toolbox: assets, text outlines, the cutting mat, dualchrome paint, halftone, banner strip, frame lines.
import { clamp, lerp, inv, E, seg, rng, hex, rgba, f1 } from './util.js';
import { matParts } from './mat.js';
import { piecePath } from './type.js';
// film.html?portrait turns the canvas upright (1440 x 2560) for single pictures
const UP = new URLSearchParams(location.search).has('portrait');
export const W = UP ? 1440 : 2560, H = UP ? 2560 : 1440, TAU = Math.PI * 2;
export const A = { T: {}, G: {}, img: {} };

export function layer(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return x; }
export async function image(src) { const i = new Image(); i.src = src; await i.decode(); return i; }
export async function load(base = '/assets/') {
  const j = await (await fetch(base + 'text.json')).json();
  for (const k in j.T) A.T[k] = { ...j.T[k], p: new Path2D(j.T[k].d) };
  for (const f in j.G) { A.G[f] = {}; for (const c in j.G[f]) A.G[f][c] = { ...j.G[f][c], p: new Path2D(j.G[f][c].d) }; }
  await Promise.all(['mask', 'airbrush', 'tw_hand', 'tw_ribbon', 'tw_tape', 'tw_knife', 'grunge', 'grain', 'logo'].map(async n => { A.img[n] = await image(base + n + (n === 'logo' ? '.svg' : '.png')).catch(() => null); }));
  A.cbl = await (await fetch(base + 'cbl.json')).json().catch(() => []); for (const l of A.cbl) l.p = new Path2D(l.d);
  buildMat();
}

/* ---------- colour ---------- */
const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }, gam = c => 255 * (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055);
const cache = new Map();
export function ok(h) { if (cache.has(h)) return cache.get(h); const [r, g, b] = hex(h).map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); const v = [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; cache.set(h, v); return v; }
export function rgbOf([L, a, b]) { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => Math.round(clamp(gam(clamp(v)), 0, 255))); }
export function mixOK(a, b, t) { const x = ok(a), y = ok(b); return `rgb(${rgbOf(x.map((v, i) => lerp(v, y[i], t))).join(',')})`; }
// Dualchrome: the colour depends on the "viewing angle", here a phase that moves along the shape and with time.
export function dual(x, x0, y0, x1, y1, cols, phase = 0, freq = 1, n = 28) {
  const g = x.createLinearGradient(x0, y0, x1, y1), m = cols.length;
  for (let i = 0; i <= n; i++) { const u = i / n; let v = ((u * freq + phase) % 1 + 1) % 1 * m; const a = Math.floor(v) % m, f = v - Math.floor(v); g.addColorStop(u, mixOK(cols[a], cols[(a + 1) % m], f * f * (3 - 2 * f))); }
  return g;
}

/* ---------- text outlines ---------- */
export function text(x, id, px, py, size, { align = 'left', fill = null, stroke = null, lw = 2, alpha = 1 } = {}) {
  const t = A.T[id], k = size / 1000, w = t.w * k; x.save(); x.globalAlpha *= alpha; x.translate(px - (align === 'right' ? w : align === 'center' ? w / 2 : 0), py); x.scale(k, k);
  if (fill) { x.fillStyle = fill; x.fill(t.p); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw / k; x.lineJoin = 'round'; x.stroke(t.p); } x.restore(); return w;
}
export function digits(x, font, str, px, py, size, fill, align = 'left', ls = 0) {
  const G = A.G[font], k = size / 1000; let w = 0; for (const c of str) w += G[c].w + ls * 1000; w -= ls * 1000; x.save(); x.translate(px - (align === 'right' ? w * k : align === 'center' ? w * k / 2 : 0), py); x.scale(k, k); x.fillStyle = fill;
  for (const c of str) { x.fill(G[c].p); x.translate(G[c].w + ls * 1000, 0); } x.restore(); return w * k;
}

/* ---------- cutting mat ---------- */
let MAT = null;
function buildMat() {
  const { parts, text: tx } = matParts(), by = new Map();
  for (const p of parts) { const k = p.g + '|' + p.w; if (!by.has(k)) by.set(k, { g: p.g, w: p.w, p: new Path2D() }); by.get(k).p.addPath(new Path2D(p.d)); }
  const G = A.G.n6, lab = {};
  for (const t of tx) { const s = String(t.s); if (![...s].every(c => G[c])) continue; let w = 0; for (const c of s) w += G[c].w; const k = t.size / 1000; let ox = -w / 2; const P = lab[t.g] ??= new Path2D();
    for (const c of s) { P.addPath(G[c].p, new DOMMatrix().translate(t.x, t.y).rotate(t.rot).scale(k).translate(ox, 0)); ox += G[c].w; } }
  MAT = { lines: [...by.values()], lab };
}
const ORDER = { grid: 0, tick: .12, diag: .2, arc: .16, prot: .3, hex: .34, circ: .4, tri: .44, ell: .44 };
export function camera(x, c) { x.translate(W / 2, H / 2); x.rotate(c.r); x.scale(c.z, c.z); x.translate(-c.x, -(280 - c.y)); }
// theme: g0 centre, g1 edge, l0/l1 two-tone lines, a line opacity
export function matLines(x, th, c, reveal = 1, alpha = 1) {
  x.save(); camera(x, c); x.lineCap = 'butt';
  const g = x.createLinearGradient(c.x - 170, 280 - c.y + 90, c.x + 170, 280 - c.y - 90); g.addColorStop(0, th.l0); g.addColorStop(.5, mixOK(th.l0, th.l1, .5)); g.addColorStop(1, th.l1);
  x.strokeStyle = g; x.fillStyle = g;
  for (const { g: grp, w, p } of MAT.lines) {
    const q = reveal >= 1 ? 1 : clamp((reveal - ORDER[grp] * .6) / .62); if (q <= 0) continue;
    x.globalAlpha = alpha * th.a * (w === 1 ? 1 : w === .5 ? .82 : grp === 'tick' ? .7 : .6);
    x.lineWidth = w === 1 ? .56 : w === .5 ? .4 : grp === 'tick' ? .27 : .3;
    if (q < 1) x.setLineDash([E.io3(q) * 640, 4000]); else x.setLineDash([]);
    x.stroke(p);
  }
  x.globalAlpha = alpha * th.a * clamp((reveal - .55) / .4); if (x.globalAlpha > 0) for (const k in MAT.lab) x.fill(MAT.lab[k]);
  x.restore();
}
export function ground(x, th, cx = .5, cy = .5) {
  const g = x.createRadialGradient(W * cx, H * cy, 0, W * cx, H * cy, W * .72); g.addColorStop(0, th.g0); g.addColorStop(.55, mixOK(th.g0, th.g1, .5)); g.addColorStop(1, th.g1); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (A.img.grain) { x.save(); x.globalAlpha = th.tex ?? .5; x.globalCompositeOperation = 'soft-light'; if (!A.grainP) A.grainP = x.createPattern(A.img.grain, 'repeat'); x.fillStyle = A.grainP; x.fillRect(0, 0, W, H); x.restore(); }
}
export function vignette(x, k = .7, col = '#05060A', r0 = .34, r1 = .78, cx = .5, cy = .5) {
  x.save(); x.translate(W * cx, H * cy); x.scale(1, .74); const g = x.createRadialGradient(0, 0, W * r0 * .8, 0, 0, W * r1 * .86); for (let i = 0; i <= 10; i++) { const u = i / 10; g.addColorStop(u, rgba(col, k * u * u * (3 - 2 * u))); }
  x.fillStyle = g; x.fillRect(-W, -H * 1.4, W * 2, H * 2.8); x.restore();
}

/* ---------- halftone ---------- */
export function dots(x, bx, by, bw, bh, sp, f) {
  x.beginPath(); let row = 0; const x1 = bx + bw + sp, y1 = by + bh + sp;
  for (let y = by; y < y1; y += sp / 2, row++) for (let X = bx + (row & 1 ? sp / 2 : 0); X < x1; X += sp) { const r = f(X, y) * sp * .54; if (r > .5) { x.moveTo(X + r, y); x.arc(X, y, r, 0, TAU); } }
  x.fill();
}

/* ---------- block type, painted ---------- */
let TL = null;
// lines: array of block() results.  st: { cols, ht (halftone colour), ink, phase, light, tIn, tOut, cutCol, shadow }
export function paintType(x, lines, st, t, mat = null) {
  TL ??= layer(); const l = TL; l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.clearRect(0, 0, W, H);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const all = new Path2D(), cuts = new Path2D(); let any = false, k0 = 0;
  lines.forEach((ln, i) => { x0 = Math.min(x0, ln.x); y0 = Math.min(y0, ln.y); x1 = Math.max(x1, ln.x + ln.w); y1 = Math.max(y1, ln.y + ln.h);
    for (const p of ln.pieces) {
      const d = st.tIn + k0 + p.li * (st.stag ?? .035) + p.pi * .03 + p.r * .05, a = seg(t, d, d + (st.dur ?? .42), E.expo);
      const c = seg(t, d - .22, d + .06, E.out3); if (c > 0 && c < 1 || (st.cutHold && c > 0)) st.showCuts && cutLines(cuts, p.pts, c, 16);
      if (a <= 0) continue; any = true; const far = (1 - a) * (st.throw ?? 150), ang = Math.floor(p.r2 * 4) * Math.PI / 2; for (const q of p.rings ?? [p.pts]) piecePath(all, q, Math.cos(ang) * far, Math.sin(ang) * far * .6, 1, p.cx, p.cy);
    } k0 += st.lineLag ?? .09; });
  if (st.showCuts) { x.save(); x.strokeStyle = st.cutCol; x.lineWidth = 1.6; x.globalAlpha *= st.cutA ?? .7; x.stroke(cuts); x.restore(); }
  if (!any) { l.restore(); return { x0, y0, x1, y1 }; }
  if (st.shadow) { x.save(); x.translate(st.sdx ?? 9, st.sdy ?? 12); x.fillStyle = st.shadow; x.fill(all); x.restore(); }
  const bw = x1 - x0, bh = y1 - y0;
  l.fillStyle = dual(l, x0, y0 + bh, x0 + bw, y0 + bh * .15, st.cols, st.phase, st.freq ?? .7); l.fill(all);
  l.globalCompositeOperation = 'source-atop';
  if (st.ht) { l.fillStyle = st.ht; dots(l, x0 - 200, y0 - 60, bw + 400, bh + 160, st.dot ?? 15, st.htf); }
  if (mat) { l.save(); matLines(l, { ...mat.th, l0: st.lineInk ?? '#14041E', l1: st.lineInk ?? '#14041E', a: st.lineA ?? .3 }, mat.cam, 1); l.restore(); }
  if (st.light != null) { const s = lerp(x0 - bw * .35, x1 + bw * .35, st.light), g = l.createLinearGradient(s - 210, y0, s + 210, y0 + 150); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.42, 'rgba(255,255,255,.1)'); g.addColorStop(.5, 'rgba(255,255,255,.72)'); g.addColorStop(.54, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); l.fillStyle = g; l.fillRect(x0 - 200, y0 - 60, bw + 400, bh + 160); }
  if (A.img.grunge && st.wear !== 0) { l.globalCompositeOperation = 'destination-out'; l.globalAlpha = st.wear ?? .9; l.drawImage(A.img.grunge, 0, 0, W, H); }
  l.restore(); x.save(); if (st.alpha != null) x.globalAlpha = st.alpha; x.drawImage(l.canvas, 0, 0); x.restore();
  return { x0, y0, x1, y1 };
}
// knife lines that run a little past each corner
function cutLines(path, pts, q, over) { const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; const s = -over, e = (L + over * 2) * q - over; path.moveTo(a[0] + ux * s, a[1] + uy * s); path.lineTo(a[0] + ux * e, a[1] + uy * e); } }

/* ---------- the ART IN MOTION strip: same lettering and details as the site ---------- */
const SPARK = new Path2D('M20 0C21.6 12.4 27.6 18.4 40 20C27.6 21.6 21.6 27.6 20 40C18.4 27.6 12.4 21.6 0 20C12.4 18.4 18.4 12.4 20 0Z');
const SUB = .3;      // the small line is always this share of the big one
export function strip(x, { word = 'art', sub: under = ['b_art', 'b_jp'], size = 118, y = 1200, cx = W / 2, rot = -4.5, bg, ink = '#0A0A12', roll = 0, roll2 = null, shadow = 'rgba(0,0,0,.35)', wipe = 1 }) {
  const k = size / 1000, T = A.T[word], gap = .28 * size, item = T.w * k + gap + .62 * size + gap, sub = size * SUB, pad = size * .13, hA = size * .82, rule = pad * .9, hh = pad * 1.15 + hA + rule + rule * .9 + sub + pad * .9, L = W * 1.24;
  x.save(); x.translate(cx, y); x.rotate(rot * Math.PI / 180); const x0 = -L / 2;
  if (wipe < 1) { x.beginPath(); x.rect(x0, -hh, L * wipe, hh * 2); x.clip(); }
  if (shadow) { x.fillStyle = shadow; x.fillRect(x0, -hh / 2 + 12, L, hh + 4); }
  x.fillStyle = bg; x.fillRect(x0, -hh / 2, L, hh); x.save(); x.beginPath(); x.rect(x0, -hh / 2, L, hh); x.clip();
  const base = -hh / 2 + pad * 1.15 + hA * .5 + T.cap * k / 2; const per = item * 2; let s = ((roll % per) + per) % per - per; let n = 0;
  for (let px = x0 + s; px < L / 2; px += item, n++) { if (px + item < x0) continue; const o = n % 2 === 1; x.save(); x.translate(px, base); x.scale(k, k);
    if (o) { x.strokeStyle = ink; x.lineWidth = 24; x.lineJoin = 'round'; x.stroke(T.p); } else { x.fillStyle = ink; x.fill(T.p); } x.restore();
    x.save(); x.translate(px + T.w * k + gap, base - T.cap * k / 2 - .31 * size); x.scale(.62 * size / 40, .62 * size / 40); x.fillStyle = ink; x.fill(SPARK); x.restore(); }
  const ry = -hh / 2 + pad * 1.15 + hA + rule; x.fillStyle = ink; x.fillRect(x0, ry, L, 2.6);
  const by = ry + rule * .9 + sub * .86, seq = under, g2 = sub * 1.1, wd = seq.map(i => A.T[i].w * sub / 1000 + g2 * 2 + sub * .5), p2 = wd.reduce((a, b) => a + b, 0); let r2 = (((roll2 ?? roll * .55) % p2) + p2) % p2 - p2;
  for (let px = x0 + r2; px < L / 2;) for (let i = 0; i < seq.length; i++) { text(x, seq[i], px, by, sub, { fill: ink }); const e = px + A.T[seq[i]].w * sub / 1000 + g2; x.beginPath(); x.arc(e + sub * .25, by - sub * .36, sub * .2, 0, TAU); x.fill(); px += wd[i]; }
  x.restore(); x.restore(); return hh;
}

// roll values that put the solid words, and the first small line, exactly in the middle
strip.centre = (word, under, size) => { const L = W * 1.24, sub = size * SUB, w = A.T[word].w * size / 1000, m = v => A.T[v].w * sub / 1000; return { roll: (L - w) / 2, roll2: (L - m(under[0])) / 2, per: 2 * (w + 1.18 * size) }; };
strip.h = size => { const pad = size * .13, rule = pad * .9; return pad * 1.15 + size * .82 + rule + rule * .9 + size * SUB + pad * .9; };

/* ---------- frame: line on top, ruler at the bottom ---------- */
export function frame(x, { col, p = 1, no = null, jp = null, jpSize = 34, left = null, top = 92, rulerA = 1, right = 2464, acc = null, prog = null, start = null }) {
  if (p <= 0) return; x.save(); x.fillStyle = col; x.strokeStyle = col; const L = 96; let a = L, b = right;
  if (no) { text(x, no, L, top + 11, 30, { fill: acc ?? col }); a = L + 74; }
  if (left) { let q = L; q += text(x, left[0], q, top + 11.5, 32, { fill: col }); q += 22; x.save(); x.lineWidth = 3; x.beginPath(); x.moveTo(q, top + 17); x.lineTo(q + 16, top - 17); x.stroke(); x.restore(); q += 38; q += text(x, left[1], q, top + 11.5, 32, { fill: col }); a = q + 34; }
  if (start != null) a = start;
  if (jp) { const w = A.T[jp].w * jpSize / 1000; text(x, jp, right, top + jpSize * .37, jpSize, { fill: acc ?? col, align: 'right' }); b = right - w - 34; }
  x.globalAlpha *= .85; x.fillRect(a, top - 1.5, Math.max(0, (b - a) * p), 3); if (p > .98) { x.fillRect(b - 3, top - 9, 3, 18); }
  if (rulerA > 0) { x.globalAlpha *= rulerA; const y = H - 92, n = 192, st = (W - 192) / n; x.beginPath(); for (let i = 0; i <= n * p; i++) { const X = L + i * st, l = i % 48 === 0 ? 34 : i % 8 === 0 ? 24 : i % 4 === 0 ? 16 : 10; x.moveTo(X, y); x.lineTo(X, y + l); } x.lineWidth = 2.4; x.stroke(); x.fillRect(L, y - 1.5, (W - 192) * p, 3); if (prog != null) { x.globalAlpha = 1; x.fillStyle = acc ?? col; x.fillRect(L, y - 5, (W - 192) * prog, 7); } }
  x.restore();
}
export function crops(x, col, a = .8, m = 48, l = 30) { x.save(); x.globalAlpha *= a; x.strokeStyle = col; x.lineWidth = 2.6; x.beginPath(); for (const [X, Y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { x.moveTo(X + dx * l, Y); x.lineTo(X, Y); x.lineTo(X, Y + dy * l); } x.stroke(); x.restore(); }
