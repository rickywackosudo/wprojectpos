// Glass style (preview for slides 1 and 2): a frosted panel over the mat, wide rounded lettering, colour strips passing behind the glass.
import { clamp, lerp, map, E, seg, rgba } from './util.js';
import { W, H, TAU, A, layer, dual, text, matLines, ground, vignette, dots, strip, frame } from './core.js';
import { TH, maskOf, ghost } from './pages.js';
const D = Math.PI / 180; const G = { H: {}, T: {} };
export async function loadGlass(base = '/assets/') { const j = await (await fetch(base + 'text_glass.json')).json(); for (const s of ['H', 'T']) for (const k in j[s]) G[s][k] = { ...j[s][k], g: j[s][k].g.map(q => ({ x: q.x, p: new Path2D(q.d) })) }; }
const rr = (x, X, Y, w, h, r) => { x.beginPath(); x.roundRect(X, Y, w, h, r); };

/* ---------- the glass: everything drawn so far is blurred behind it ---------- */
const K = .2; let B = null, B2 = null;
export function glass(x, { X, Y, w, h, r = 58, blur = 40, tint = 'rgba(8,11,20,.5)', sheen = 1, a = 1, sweep = -1, border = 1, shadow = .5 }) {
  if (a <= 0) return; const m = blur * 2, bw = Math.ceil((w + m * 2) * K), bh = Math.ceil((h + m * 2) * K); B ??= layer(Math.ceil(W * K) + 80, Math.ceil(H * K) + 80); B2 ??= layer(Math.ceil(W * K) + 80, Math.ceil(H * K) + 80);
  B2.clearRect(0, 0, bw, bh); B2.drawImage(x.canvas, X - m, Y - m, w + m * 2, h + m * 2, 0, 0, bw, bh);
  B.clearRect(0, 0, bw, bh); B.drawImage(B2.canvas, 0, 0, bw, bh, 0, 0, bw, bh); B.filter = `blur(${(blur * K).toFixed(2)}px) saturate(1.35) brightness(1.06)`; B.drawImage(B2.canvas, 0, 0, bw, bh, 0, 0, bw, bh); B.filter = 'none';
  x.save(); x.globalAlpha *= a;
  if (shadow) { x.save(); x.shadowColor = `rgba(0,0,0,${shadow})`; x.shadowBlur = 110; x.shadowOffsetY = 46; x.fillStyle = '#0B0E16'; rr(x, X + 6, Y + 6, w - 12, h - 12, r - 6); x.fill(); x.restore(); }
  x.save(); rr(x, X, Y, w, h, r); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(B.canvas, 0, 0, bw, bh, X - m, Y - m, w + m * 2, h + m * 2);
  x.fillStyle = tint; x.fillRect(X, Y, w, h);
  let g = x.createLinearGradient(X, Y, X + w * .82, Y + h); g.addColorStop(0, `rgba(255,255,255,${.3 * sheen})`); g.addColorStop(.26, `rgba(255,255,255,${.1 * sheen})`); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(.8, `rgba(255,255,255,${.03 * sheen})`); g.addColorStop(1, `rgba(255,255,255,${.16 * sheen})`); x.fillStyle = g; x.fillRect(X, Y, w, h);
  if (A.grainP) { x.save(); x.globalAlpha *= .16; x.globalCompositeOperation = 'soft-light'; x.fillStyle = A.grainP; x.fillRect(X, Y, w, h); x.restore(); }
  if (sweep > 0 && sweep < 1) { const s = lerp(X - w * .5, X + w * 1.3, sweep); x.save(); x.globalCompositeOperation = 'screen'; g = x.createLinearGradient(s - 260, Y, s + 260, Y + 190); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.38, 'rgba(255,255,255,.08)'); g.addColorStop(.5, 'rgba(255,255,255,.3)'); g.addColorStop(.56, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X, Y, w, h); x.restore(); }
  /* thickness: the rim bends the picture behind it and catches light */
  x.save(); x.beginPath(); x.roundRect(X, Y, w, h, r); x.roundRect(X + 15, Y + 15, w - 30, h - 30, r - 15); x.clip('evenodd'); x.globalAlpha *= .75; const z = 1.05; x.drawImage(B2.canvas, 0, 0, bw, bh, X - m - (w + m * 2) * (z - 1) / 2, Y - m - (h + m * 2) * (z - 1) / 2, (w + m * 2) * z, (h + m * 2) * z); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(X, Y, w, h); x.restore();
  for (const [lw, al] of [[34, .035], [20, .05], [9, .07]]) { x.strokeStyle = `rgba(255,255,255,${al * sheen})`; x.lineWidth = lw; rr(x, X, Y, w, h, r); x.stroke(); }
  x.restore();
  if (border > 0) { g = x.createLinearGradient(X, Y, X + w, Y + h); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.62)'); g.addColorStop(.62, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,.95)'); x.strokeStyle = g; x.lineWidth = 3.4; x.lineJoin = 'round'; if (border < 1) { const P = 2 * (w + h) - 8 * r + TAU * r; x.setLineDash([P * border, P]); } rr(x, X + 1.5, Y + 1.5, w - 3, h - 3, r - 1.5); x.stroke(); x.setLineDash([]); }
  x.restore();
}
/* a colour strip that runs behind the glass, with halftone travelling along it */
function band(x, cx, cy, ang, w, cols, p, t, a = 1, seed = 0) {
  if (p <= 0) return; const L = 3400; x.save(); x.globalAlpha *= a; x.translate(cx, cy); x.rotate(ang * D); x.fillStyle = 'rgba(0,0,0,.26)'; x.fillRect(-L / 2, -w / 2 + 12, L * p, w); x.beginPath(); x.rect(-L / 2, -w / 2, L * p, w); x.clip(); const g = x.createLinearGradient(-L / 2, 0, L / 2, 0); cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c)); x.fillStyle = g; x.fillRect(-L / 2, -w / 2, L, w);
  x.fillStyle = 'rgba(10,10,18,.2)'; const o = (t * 70 + seed) % 22; dots(x, -L / 2 + o - 22, -w / 2 - 8, L + 44, w + 16, 22, (X, y) => clamp(.1 + (y + w / 2) / w * .62)); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(-L / 2, -w / 2, L, 3); x.restore();
}
/* ---------- lettering ---------- */
let TL = null, SL = null; const RD = 46, CAP1 = 161, CAP2 = 197;      // RD: extra stroke with round joins, it rounds the corners like the reference
export function lettering(x, lines, st, t) {
  TL ??= layer(); const l = TL; l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.clearRect(0, 0, W, H); let k0 = 0, x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, any = false;
  lines.forEach(ln => { const q = G.H[ln.id], k = ln.cap / q.cap, w = q.w * k; x0 = Math.min(x0, ln.x); y0 = Math.min(y0, ln.y - ln.cap); x1 = Math.max(x1, ln.x + w); y1 = Math.max(y1, ln.y);
    l.save(); l.beginPath(); l.rect(ln.x - 40, ln.y - ln.cap - 24, w + 90, ln.cap + 24 + (st.drop ?? 58)); l.clip(); q.g.forEach((c, i) => { const p = seg(t, st.tIn + k0 + i * (st.stag ?? .035), st.tIn + k0 + i * (st.stag ?? .035) + (st.dur ?? .62), E.expo); if (p <= 0) return; any = true; l.save(); l.globalAlpha = clamp(p * 1.6); l.translate(ln.x + c.x * k, ln.y + (1 - p) * (ln.cap + 70)); l.scale(k, k); l.fillStyle = l.strokeStyle = '#fff'; l.lineWidth = RD; l.lineJoin = 'round'; l.fill(c.p); l.stroke(c.p); l.restore(); }); l.restore(); k0 += st.lag ?? .13; });
  if (!any) { l.restore(); return; }
  const bw = x1 - x0, bh = y1 - y0; l.globalCompositeOperation = 'source-atop'; l.fillStyle = dual(l, x0, y0 + bh, x0 + bw, y0 + bh * .15, st.cols, st.phase, st.freq ?? .6); l.fillRect(x0 - 60, y0 - 60, bw + 120, bh + 160);
  if (st.ht) { l.fillStyle = st.ht; dots(l, x0 - 40, y0 - 40, bw + 80, bh + 120, st.dot ?? 15, st.htf); }
  if (st.light != null) { const s = lerp(x0 - bw * .3, x1 + bw * .3, st.light), g = l.createLinearGradient(s - 190, y0, s + 190, y0 + 140); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); l.fillStyle = g; l.fillRect(x0 - 60, y0 - 60, bw + 120, bh + 160); }
  l.restore();
  /* the soft coloured copy behind the letters */
  SL ??= layer(W / 2, H / 2); const s = SL; s.save(); s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, W / 2, H / 2); s.filter = `blur(${st.sblur ?? 3}px)`; s.drawImage(l.canvas, 0, 0, W / 2, H / 2); s.filter = 'none'; s.globalCompositeOperation = 'source-in'; s.fillStyle = st.scol; s.fillRect(0, 0, W / 2, H / 2); s.restore();
  x.save(); x.globalAlpha *= st.sa ?? .5; x.drawImage(s.canvas, st.sx ?? 15, st.sy ?? 15, W, H); x.restore(); x.drawImage(l.canvas, 0, 0);
}
const line = (x, id, X, Y, size, fill, align = 'left') => { const q = G.T[id], k = size / 1000; x.save(); x.translate(X - (align === 'right' ? q.w * k : align === 'center' ? q.w * k / 2 : 0), Y); x.scale(k, k); x.fillStyle = fill; for (const c of q.g) { x.save(); x.translate(c.x, 0); x.fill(c.p); x.restore(); } x.restore(); return q.w * k; };

/* ---------- 1. opening ---------- */
export function openingGlass(x, t) {
  const cam = { x: 208 + t * .9, y: 139 + t * .5, z: 6.55 + t * .05, r: (-1.6 + t * .16) * D }, th = TH.open, dr = t * 9;
  ground(x, th); matLines(x, th, cam, seg(t, -.1, 1.25, E.lin)); vignette(x, .88, '#0A0C12', .25, .74);
  const yl = ['#F4FF5A', '#E6FF00', '#D7F500'];
  band(x, 1980 + dr, 210 + dr * .44, 24, 150, yl, seg(t, 0, .8, E.io3), t); band(x, 2240 + dr, 118 + dr * .44, 24, 34, ['#FFFFFF', '#FFFFFF'], seg(t, .1, .9, E.io3), t, .9); band(x, 420 - dr, 1130 - dr * .44, 24, 150, yl, seg(t, .1, .95, E.io3), t, 1, 9);
  const f = seg(t, .15, 1.1, E.io3), c0 = seg(t, .12, .85, E.expo), fl = Math.sin(t * 1.1) * 5, up = (1 - c0) * 70;
  x.save(); x.beginPath(); x.rect(0, 0, W * Math.max(.001, f) * 1.02, H); x.clip(); { let q = 96; q += line(x, 'top1', q, 103.5, 32, '#fff') + 22; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(q, 109); x.lineTo(q + 16, 75); x.stroke(); q += 38; q += line(x, 'top2', q, 103.5, 32, '#fff') + 34; frame(x, { col: '#fff', right: 2464, start: q }); x.restore(); }
  glass(x, { X: 96, Y: 232 + up + fl, w: 2150, h: 946, a: seg(t, .1, .55, E.sine), blur: lerp(4, 27, c0), tint: 'rgba(8,11,20,.37)', sweep: seg(t, 1.3, 2.7, E.sine), border: seg(t, .2, 1.15, E.io3) });
  const c1 = seg(t, .3, 1.0, E.expo); glass(x, { X: 2286, Y: 232 + (1 - c1) * 70 - fl, w: 178, h: 946, r: 58, a: seg(t, .28, .7, E.sine), blur: lerp(4, 27, c1), tint: 'rgba(8,11,20,.37)', border: seg(t, .4, 1.25, E.io3), sweep: seg(t, 1.9, 2.9, E.sine), shadow: .35 });
  const v = seg(t, .6, 1.5, E.io3); if (v > 0) { x.save(); x.beginPath(); x.rect(2286, 250 - fl, 178, 910 * v); x.clip(); x.translate(2375, 274 - fl); x.scale(.0434, .0434); x.fillStyle = '#fff'; x.fill(A.T.jpv.p); x.restore(); }
  const cap = CAP1, X = 200, Y = 232 + fl, gp = 84, y0 = Y + (946 - cap * 3 - gp * 2) / 2 + cap; lettering(x, [{ id: 'one', x: X, y: y0, cap }, { id: 'two', x: X, y: y0 + cap + gp, cap }, { id: 'three', x: X, y: y0 + (cap + gp) * 2, cap }], { cols: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#F1FF1F', '#E4FF00'], phase: t * .03, freq: .52, ht: '#E9FF12', htf: (a, b) => clamp((b - 420) / 1100 + (a - 900) / 2100 + .14 * Math.sin(a / 430 + 1.3 + t * .5)), dot: 15, tIn: .42, light: map(t, 1.5, 2.8, 0, 1), scol: '#D9F200', sa: .42, sblur: 2.6 }, t);
}

/* ---------- 2. the craft ---------- */
export function craftGlass(x, t) {
  const cam = { x: 128 + t * 1.1, y: 118 + t * .4, z: 8.1 + t * .05, r: (2.4 - t * .14) * D }, th = TH.craft, acc = '#38F0FF', dr = t * 10;
  ground(x, th, .42, .46); matLines(x, th, cam); vignette(x, .62, '#020824', .34, .8); ghost(x, 'jp1v', 2312, 168 - t * 14, 286, '#38F0FF', .3, t);
  band(x, 1500 + dr, 330 + dr * .44, 24, 170, ['#FF2A62', '#FF3E78', '#FF6432'], seg(t, -.1, .55, E.io3), t); band(x, 1760 + dr, 230 + dr * .44, 24, 36, ['#FF6FB4', '#FF6FB4'], seg(t, 0, .65, E.io3), t, .95); band(x, 210 - dr, 880 - dr * .44, 24, 120, ['#FF6432', '#FF3E78'], seg(t, 0, .6, E.io3), t, 1, 7);
  frame(x, { col: '#BFEFFF', acc, no: 'n2', jp: 'jp2' });
  strip(x, { y: 1204, size: 104, bg: dual(x, -1600, 0, 1600, 0, ['#FF3E78', '#FF3E78', '#FF6FB4'], t * .1, 1.2), roll: t * 230 });
  const c0 = seg(t, .02, .62, E.expo), fl = Math.sin(t * 1.2 + 1) * 5, X = 96, Y = 168 + (1 - c0) * 60 + fl, w = 1604, h = 890;
  glass(x, { X, Y, w, h, a: seg(t, 0, .34, E.sine), blur: lerp(4, 27, c0), tint: 'rgba(3,8,38,.4)', border: seg(t, .08, .85, E.io3), sweep: seg(t, 1.0, 2.3, E.sine) });
  /* label in an outlined pill */
  const pl = seg(t, .45, .95, E.expo); if (pl > 0) { const pw = 268, ph = 82, px = X + w - 64 - pw, py = Y + 60; x.save(); x.globalAlpha *= pl; x.translate((1 - pl) * 60, 0); rr(x, px, py, pw, ph, 24); x.fillStyle = 'rgba(255,255,255,.1)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.stroke(); text(x, 'jp1', px + pw / 2 - 3, py + 54, 36, { fill: acc, align: 'center' }); x.restore(); }
  const cap = CAP2, LX = X + 100, a = Y - (1 - c0) * 60, b1 = a + 196 + cap, b2 = b1 + cap + 66; lettering(x, [{ id: 'the', x: LX, y: b1, cap }, { id: 'craft', x: LX, y: b2, cap }], { cols: ['#FF2A62', '#FF3A6A', '#FF6432', '#FF3FA8'], phase: .06 + t * .05, freq: .62, ht: '#8A1FF0', htf: (u, v) => clamp((u - 1150) / 1900 + (v - 760) / 700 + .1 * Math.sin(t * .8), 0, .5), dot: 15, tIn: .16, light: map(t, 1.1, 2.4, 0, 1), scol: acc, sa: .42, sblur: 2.6 }, t);
  /* caption: the last word sits in a filled pill */
  const q = seg(t, .55, 1.1, E.expo); if (q > 0) { const s = 68, by = a + h - 92; x.save(); x.beginPath(); x.rect(LX - 12, by - 86, 1500, 122); x.clip(); x.translate(0, (1 - q) * 112); const cw = line(x, 'cap2a', LX, by, s, '#fff'), pw = G.T.cap2b.w * s / 1000 + 68, px = LX + cw + 30; rr(x, px, by - 74, pw, 104, 26); x.fillStyle = dual(x, px, 0, px + pw, 0, ['#FF2A62', '#FF6432', '#FF3FA8'], t * .12, .8); x.fill(); line(x, 'cap2b', px + 34, by, s, '#fff'); x.restore(); }
  maskOf(x, t);
}
