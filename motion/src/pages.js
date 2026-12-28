import { clamp, lerp, inv, map, E, seg, rng, noise1, rgba, mix } from './util.js';
import { W, H, TAU, A, layer, mixOK, dual, text, digits, matLines, ground, vignette, dots, paintType, strip, frame, crops } from './core.js';
import { block, letters, loadLetters } from './type.js';
import { warp } from './warp.js';
const D = Math.PI / 180, INK = '#0A0A12';

/* ---------- mats: one tone per page ---------- */
export const TH = {
  open:  { g0: '#959BA8', g1: '#5A5F6C', l0: '#FFFFFF', l1: '#E2EAF7', a: .82, tex: .3 },
  craft: { g0: '#0F49C6', g1: '#06206F', l0: '#38F0FF', l1: '#7FA8FF', a: .74, tex: .28 },
  art:   { g0: '#2E155C', g1: '#130727', l0: '#A56BFF', l1: '#5B7BFF', a: .74, tex: .3 },
  prec:  { g0: '#7A2FD6', g1: '#3D1191', l0: '#F0B8FF', l1: '#9FB4FF', a: .72, tex: .28 },
  proc:  { g0: '#363A45', g1: '#15171D', l0: '#8F9BB0', l1: '#6F7C93', a: .58, tex: .34 },
  res:   { g0: '#E4E7EC', g1: '#CFD4DC', l0: '#AAB3C1', l1: '#BAC1CC', a: .85, tex: .26 },
  end:   { g0: '#959BA8', g1: '#5A5F6C', l0: '#FFFFFF', l1: '#E2EAF7', a: .82, tex: .3 },
};
const LX = 120, CW = 1430;   // left edge and measure of every caption

/* ---------- shared bits ---------- */
const SH = new Map();
function shadowOf(img, blur = 22, col = '#000') { const k = img.src + blur + col; if (SH.has(k)) return SH.get(k); const s = .5, p = 80, l = layer(Math.round(img.width * s) + p * 2, Math.round(img.height * s) + p * 2); l.filter = `blur(${blur * s}px)`; l.drawImage(img, p, p, img.width * s, img.height * s); l.filter = 'none'; l.globalCompositeOperation = 'source-in'; l.fillStyle = col; l.fillRect(0, 0, l.canvas.width, l.canvas.height); const o = { c: l.canvas, s, p }; SH.set(k, o); return o; }
function putShadow(x, img, m, dx, dy, a, blur, col) { const s = shadowOf(img, blur, col); x.save(); x.globalAlpha *= a; x.translate(m.px + dx, m.py + dy); x.rotate(m.a); x.scale(m.s / s.s, m.s / s.s); x.translate(-m.ax * s.s - s.p, -m.ay * s.s - s.p); x.drawImage(s.c, 0, 0); x.restore(); }
const place = m => { const c = Math.cos(m.a) * m.s, s = Math.sin(m.a) * m.s; return (u, v) => { const X = u - m.ax, Y = v - m.ay; return [m.px + X * c - Y * s, m.py + X * s + Y * c]; }; };
function hud(x, pts, col, p, lw = 2.6, cap = 0) { if (p <= 0) return; let L = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; } let q = L * p; x.save(); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(...pts[0]); let e = pts[0]; for (let i = 0; i < seg.length && q > 0; i++) { const f = Math.min(1, q / seg[i]); e = [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; x.lineTo(...e); q -= seg[i]; } x.stroke(); if (cap && p >= 1) x.fillRect(e[0], e[1] - 6, cap, 12); x.restore(); }
function plus(x, X, Y, r, col, lw = 2.6) { x.save(); x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(X - r, Y); x.lineTo(X + r, Y); x.moveTo(X, Y - r); x.lineTo(X, Y + r); x.stroke(); x.restore(); }
// very large Japanese line behind the object, printed in halftone like a worn screen print
let GL2 = null;
export function ghost(x, id, X, Y, size, col, a, t, dot = 18) { GL2 ??= layer(900, H); const l = GL2; l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, 900, H); l.translate(450, Y); l.scale(size / 1000, size / 1000); l.fillStyle = col; l.fill(A.T[id].p); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'destination-in'; l.fillStyle = '#000'; dots(l, 0, 0, 900, H, dot, (px, py) => clamp(1.12 - py / 1500 + .2 * Math.sin(py / 210 + t * .9))); l.restore(); x.save(); x.globalAlpha *= a; x.drawImage(l.canvas, X - 450, 0); x.restore(); }
const jpRow = (x, id, col, t, y = 214) => { const p = seg(t, .3, .75); if (p <= 0) return; x.save(); x.beginPath(); x.rect(LX - 4, y - 50, 1500 * p, 70); x.clip(); text(x, id + 'd', LX, y, 42, { fill: col }); x.restore(); };
const tag = (x, id, t, y = 1032, col = '#fff') => { const p = seg(t, .55, 1.05, E.expo); if (p <= 0) return; x.save(); x.beginPath(); x.rect(LX - 10, y - 82, 1700, 108); x.clip(); text(x, id, LX, y + (1 - p) * 96, 82, { fill: col }); x.restore(); };

/* ---------- 1. opening ---------- */
const L1 = ['ONE YEAR,', 'COUNTLESS', 'CREATIONS'].map((s, i) => block(s, { x: 190, y: 262 + i * 310, w: 1990, h: 274, seed: i + 1, stem: .36 }));
// headline letters of slides 1 and 2; film.letters(name) swaps them for one of the drawn sets
export const HEAD = { one: L1, craft: null, art: null, prec: null, proc: null, steps: null, jp: null, wear: .7 };
// the same letters without stretching: one proportion (width .8 of the height) for every word, only the size changes
export function useEven() {
  const Q = .8, ln = (s, x, y, h, seed) => block(s, { x, y, W: h * Q, h, seed, stem: .36 }), two = (word, h, seed, end = 938, g = 40, x = LX) => [ln('THE', x, end - h * 2 - g, h, seed), ln(word, x, end - h, h, seed + 1)];
  HEAD.one = ['ONE YEAR,', 'COUNTLESS', 'CREATIONS'].map((s, i) => ln(s, 190, 270 + i * 305, 261, i + 1)); HEAD.craft = two('CRAFT', 300, 4); HEAD.art = two('ART', 300, 6); HEAD.prec = two('PRECISION', 206, 8, 938, 32); HEAD.proc = two('PROCESS', 156, 11, 812, 26);
  HEAD.jp = { craft: 254, art: 254, prec: 450, proc: 430 }; HEAD.steps = STEPS.map((q, i) => ({ no: [ln(q.no, PX + 70, PY + 165, 322, 20 + i)], tt: [ln(q.word, PX + 70, PY + PHH - 212, 118, 30 + i)] }));
}
export async function useLetters(name) {
  HEAD.wear = .42; await loadLetters(); const wide = name === 'slit', g = 40; let y = 262; HEAD.one = ['ONE YEAR,', 'COUNTLESS', 'CREATIONS'].map((s, i) => { const l = letters(name, s, { x: 190, y, w: wide ? 1990 : 1745, seed: i + 1 }); y += l.h + g; return l; });
  const over = y - g - 1156; if (over > 0) HEAD.one = HEAD.one.map((l, i) => letters(name, ['ONE YEAR,', 'COUNTLESS', 'CREATIONS'][i], { x: 190, y: l.y - over / 2, w: l.w, seed: i + 1 }));
  HEAD.craft = [letters(name, 'THE', { x: LX, y: 258, w: 1430, h: 306, seed: 4 }), letters(name, 'CRAFT', { x: LX, y: 602, w: CW, h: 336, seed: 5 })];
}
export function opening(x, t) {
  const cam = { x: 208 + t * .9, y: 139 + t * .5, z: 6.55 + t * .05, r: (-1.6 + t * .16) * D }, th = TH.open;
  ground(x, th); matLines(x, th, cam, seg(t, -.1, 1.25, E.lin)); vignette(x, .88, '#0A0C12', .25, .74);
  x.save(); const push = 1 + t * .006; x.translate(W / 2, H / 2); x.scale(push, push); x.translate(-W / 2, -H / 2);
  // white that turns into neon yellow; the halftone only mixes these two, so the letters stay bright from edge to edge
  paintType(x, HEAD.one, { cols: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#F1FF1F', '#E4FF00'], phase: .0 + t * .03, freq: .52, ht: '#E9FF12', htf: (X, y) => clamp((y - 420) / 1100 + (X - 900) / 2100 + .16 * Math.sin(X / 430 + 1.3 + t * .5)), dot: 17, tIn: .3, stag: .03, lineLag: .13, showCuts: true, cutCol: '#fff', light: map(t, 1.35, 2.75, 0, 1), shadow: 'rgba(8,8,16,.62)', sdx: 10, sdy: 13, lineInk: '#3A4150', lineA: .2, wear: HEAD.wear }, t, { th, cam });
  x.restore();
  const p = seg(t, .15, 1.1, E.io3), col = '#fff'; x.save(); x.beginPath(); x.rect(0, 0, W * Math.max(.001, p) * 1.02, H); x.clip(); frame(x, { col, left: ['studio', 'studio2'], p: 1, right: 2336 }); x.restore();
  const v = seg(t, .55, 1.5, E.io3); x.save(); x.beginPath(); x.rect(2350, 70, 160, 1180 * v); x.clip(); x.save(); x.translate(2428, 78); x.scale(.05, .05); x.fillStyle = col; x.fill(A.T.jpv.p); x.restore(); x.restore();
}

/* ---------- 2. the craft ---------- */
const cap = (word, seed) => [block('THE', { x: LX, y: 258, W: 296, h: 306, seed, stem: .36 }), block(word, { x: LX, y: 602, w: CW, h: 336, seed: seed + 1, stem: .36 })];
const L2 = cap('CRAFT', 4), L3 = cap('ART', 6), L4 = cap('PRECISION', 8);
export function craft(x, t) {
  const cam = { x: 128 + t * 1.1, y: 118 + t * .4, z: 8.1 + t * .05, r: (2.4 - t * .14) * D }, th = TH.craft, acc = '#38F0FF';
  ground(x, th, .42, .46); matLines(x, th, cam); vignette(x, .62, '#020824', .34, .8); ghost(x, 'jp1v', 2312, 168 - t * 14, 286, '#38F0FF', .3, t);
  frame(x, { col: '#BFEFFF', acc, no: 'n2', jp: 'jp2' }); jpRow(x, 'jp1', acc, t, HEAD.jp?.craft);
  paintType(x, HEAD.craft ?? L2, { cols: ['#FF2A62', '#FF2A62', '#FF6432', '#FF3FA8'], phase: .06 + t * .05, freq: .62, ht: '#7A12E8', htf: (X, y) => clamp((X - 1150) / 1900 + (y - 700) / 560 + .12 * Math.sin(t * .8), 0, .56), tIn: .12, showCuts: true, cutCol: acc, light: map(t, 1.0, 2.4, 0, 1), shadow: 'rgba(2,8,40,.5)', lineInk: '#0A0F4A', lineA: .42 }, t, { th, cam });
  tag(x, 't_craft', t);
  strip(x, { y: 1192, size: 104, bg: dual(x, -1600, 0, 1600, 0, ['#FF3E78', '#FF3E78', '#FF6FB4'], t * .1, 1.2), roll: t * 230 });
  maskOf(x, t, true);
}
// where the mask hangs at time t; still = true gives its resting place
export const maskPose = (t, still = false) => { const q = still ? 1 : seg(t, .1, .95, E.expo), w = still ? 0 : 1; return { ax: 1150, ay: 560, s: .83 * lerp(1.12, 1, q), a: (47 + (1 - q) * 14 + w * Math.sin(t * 1.15) * 1.7) * D, px: 2092 + (1 - q) * 620, py: 652 + w * Math.sin(t * 1.35) * 11 }; };
export function maskOf(x, t, marks = false) {
  const acc = '#38F0FF', m = maskPose(t);
  putShadow(x, A.img.mask, m, 34, 58, .62, 30, '#010512');
  if (marks) { hud(x, [[1604, 404], [1604, 300], [1668, 236], [1900, 236]], acc, seg(t, .7, 1.2), 3, 54); hud(x, [[2480, 1010], [2480, 900], [2440, 860]], '#FF3E78', seg(t, .9, 1.3), 3); plus(x, 1640, 960, 13, acc); }
  const f = place(m), n = t * 1.7; warp(x, 1340, -120, [{ img: A.img.mask, ph: t * 2.3, amt: 1, fn: (u, v) => { const st = clamp((880 - u) / 420) , lo = clamp((u - 1300) / 500) * clamp((v - 720) / 260); return f(u + Math.sin(n + v / 150) * 7 * st + Math.sin(n * 1.2 + v / 90) * 9 * lo, v + Math.cos(n + u / 170) * 9 * st); } }]);
  const gl = clamp(Math.sin((t - .6) * 1.6)) ** 3; if (gl > .01) { const [gx, gy] = f(1700, 400); glint(x, gx, gy, 300 * gl, '#FF7ACB', gl); }
}
function glint(x, X, Y, r, col, a) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha *= a; const g = x.createRadialGradient(X, Y, 0, X, Y, r * .5); g.addColorStop(0, rgba('#ffffff', .9)); g.addColorStop(.12, rgba(col, .6)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); for (const an of [-.52, 1.05]) { x.save(); x.translate(X, Y); x.rotate(an); const h = x.createLinearGradient(-r, 0, r, 0); h.addColorStop(0, rgba(col, 0)); h.addColorStop(.5, rgba('#ffffff', .95)); h.addColorStop(1, rgba(col, 0)); x.fillStyle = h; const w = an < 0 ? 5 : 2.5, k = an < 0 ? 1 : .5; x.beginPath(); x.ellipse(0, 0, r * k, w, 0, 0, TAU); x.fill(); x.restore(); } x.restore(); }

/* ---------- 3. the art ---------- */
const SP = (() => { const r = rng(77), g = () => { let a = 0; for (let i = 0; i < 4; i++) a += r(); return (a - 2) / 1.05; }; return Array.from({ length: 1500 }, () => ({ o: r(), l: .32 + r() * .5, g: g(), s: r(), d: .45 + r() * .75, k: r() })); })(), PF = (() => { const r = rng(5); return Array.from({ length: 26 }, () => ({ o: r(), g: r() * 2 - 1, s: r(), l: .7 + r() * .5 })); })();
let PUFF = null; function puff(col) { if (PUFF) return PUFF; const l = layer(256, 256), g = l.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, rgba(col, .55)); g.addColorStop(.4, rgba(col, .24)); g.addColorStop(1, rgba(col, 0)); l.fillStyle = g; l.fillRect(0, 0, 256, 256); return PUFF = l.canvas; }
function spray(x, X, Y, ang, t, on, len, col, hi) {
  if (on <= 0) return; const c = Math.cos(ang), s = Math.sin(ang), P = puff(col); x.save();
  for (const p of PF) { const u = ((t / p.l + p.o) % 1 + 1) % 1, d = len * (.06 + .98 * u), w = d * .25 * p.g, R = 50 + d * .46; x.globalAlpha = on * .5 * (1 - u) ** 1.2 * Math.min(1, u * 8); x.drawImage(P, X + c * d - s * w - R, Y + s * d + c * w - R, R * 2, R * 2); }
  const jet = x.createLinearGradient(X, Y, X + c * len * .42, Y + s * len * .42); jet.addColorStop(0, rgba(hi, .95 * on)); jet.addColorStop(.25, rgba(col, .6 * on)); jet.addColorStop(1, rgba(col, 0)); x.globalAlpha = 1; x.fillStyle = jet; x.beginPath(); const L = len * .42, k = .17; x.moveTo(X - s * 5, Y + c * 5); x.lineTo(X + c * L - s * L * k, Y + s * L + c * L * k); x.lineTo(X + c * L + s * L * k, Y + s * L - c * L * k); x.lineTo(X + s * 5, Y - c * 5); x.fill();
  for (const pass of [0, 1]) { x.fillStyle = pass ? hi : col; x.globalAlpha = on * (pass ? .95 : .85); x.beginPath(); for (const p of SP) { if ((p.k > .8) !== !!pass) continue; const u = ((t / p.l + p.o) % 1 + 1) % 1, d = len * p.d * (1 - (1 - u) ** 1.7), w = d * .27 * p.g + Math.sin(t * 3 + p.o * 20) * u * 8, r = (1.1 + p.s * p.s * 4.4) * (.55 + u * .8) * Math.min(1, (1 - u) * 3.2); if (r < .3) continue; const a = X + c * d - s * w, b = Y + s * d + c * w + u * u * 16; x.moveTo(a + r, b); x.arc(a, b, r, 0, TAU); } x.fill(); }
  x.restore();
}
export function art(x, t) {
  const cam = { x: 232 + t * 1.1, y: 176 - t * .5, z: 7.9 + t * .05, r: (-2.6 + t * .14) * D }, th = TH.art, acc = '#D8FF2A';
  ground(x, th, .42, .46); matLines(x, th, cam); vignette(x, .66, '#05010F', .32, .8); ghost(x, 'jp3v', 2300, 168 - t * 14, 300, '#A56BFF', .42, t + 2);
  frame(x, { col: '#DCC8FF', acc, no: 'n3', jp: 'jp3' }); jpRow(x, 'jp2', acc, t, HEAD.jp?.art);
  // "every body is a blank canvas": the letters start unpainted, the spray colours them from the right
  const fr = lerp(1900, -500, seg(t, .75, 2.35, E.sine)), lime = dual(x, LX, 940, LX + CW, 300, ['#E6FF2E', '#C9FF1F', '#3DF5B0'], t * .06, .7);
  paintType(x, HEAD.art ?? L3, { cols: ['#F2ECFF', '#D9C9FF'], phase: .1, freq: .6, ht: lime, htf: (X, y) => clamp((X - fr - (y - 600) * .25) / 420, 0, 1) * 1.02, dot: 16, tIn: .12, showCuts: true, cutCol: '#A56BFF', light: map(t, 2.3, 3.5, 0, 1), shadow: 'rgba(4,0,18,.55)', lineInk: '#2A0F5C', lineA: .42, wear: .8 }, t, { th, cam });
  tag(x, 't_art', t);
  strip(x, { y: 1192, size: 104, bg: dual(x, -1600, 0, 1600, 0, ['#FFE50A', '#FFE50A', '#FFF87A'], t * .1, 1.2), roll: t * 230 });
  const q = seg(t, .08, .85, E.expo), N1 = noise1(3), N2 = noise1(9), on = seg(t, .62, .8) * (1 - seg(t, 3.55, 3.75)), m = { ax: 1960, ay: 1080, s: .9, a: (8 + (1 - q) * -10 + N1(t * 1.1) * 1.1 + Math.sin(t * 1.5) * .7) * D, px: 2572 + (1 - q) * 900 + N2(t * 1.3) * 8 + on * Math.sin(t * 90) * .7, py: 1482 + N1(t * 1.2 + 40) * 9 }, f = place(m);
  putShadow(x, A.img.airbrush, m, -46, 74, .6, 34, '#04000E');
  const pr = on; const nz = f(946, 489), dir = f(846, 489 - 2);
  const ang = Math.atan2(dir[1] - nz[1], dir[0] - nz[0]); spray(x, nz[0], nz[1], ang, t, on, 980, '#CFFF1F', '#F6FFB0');
  warp(x, 1340, -60, [{ img: A.img.airbrush, ph: t * 2.1, amt: .8, fn: (u, v) => { const d = Math.hypot((u - 1400) / 170, (v - 395) / 80), k = Math.exp(-d * d) * 13 * pr; return f(u, v + k); } }]);
  hud(x, [[1650, 420], [1650, 300], [1714, 236], [1930, 236]], acc, seg(t, .7, 1.2), 3, 54); plus(x, 1700, 1000, 13, acc);
}

/* ---------- 4. the precision ---------- */
export function precision(x, t) {
  const cam = { x: 292 - t * 1.0, y: 108 + t * .4, z: 8.3 + t * .05, r: (2.2 + t * .12) * D }, th = TH.prec, acc = '#5CFFE7';
  ground(x, th, .42, .46); matLines(x, th, cam); vignette(x, .6, '#12033A', .34, .8); ghost(x, 'jp1v', 2312, 168 - t * 14, 286, '#F0B8FF', .3, t + 4);
  frame(x, { col: '#F3D9FF', acc, no: 'n4', jp: 'jp1' }); jpRow(x, 'jp3', acc, t, HEAD.jp?.prec);
  paintType(x, HEAD.prec ?? L4, { cols: ['#4DFFE4', '#4DFFE4', '#A8FFD0', '#6FD6FF'], phase: .05 + t * .06, freq: .7, ht: '#1B7BFF', htf: (X, y) => clamp((X - 1150) / 1300 + (y - 650) / 560 + .14 * Math.sin(t * .9), 0, .66), tIn: .12, stag: .022, showCuts: true, cutCol: '#fff', light: map(t, 1.0, 2.4, 0, 1), shadow: 'rgba(24,4,74,.55)', lineInk: '#1B0A5C', lineA: .42 }, t, { th, cam });
  tag(x, 't_prec', t);
  strip(x, { y: 1192, size: 104, bg: dual(x, -1600, 0, 1600, 0, ['#FFD60A', '#FFD60A', '#FFF06A'], t * .1, 1.2), roll: t * 230 });
  const q = seg(t, .1, .9, E.expo), b = { ax: 1900, ay: 1100, s: .95, a: 7 * D, px: 2574, py: 1504 }, tp = { ...b, px: b.px + (1 - seg(t, .05, .75, E.expo)) * 900 }, g = place(tp);
  const N = noise1(21), pull = Math.sin(Math.max(0, t - .9) * 2.1), h = { ...b, a: b.a + ((1 - q) * 9 + pull * 1.15 + N(t * 1.4) * .4) * D, px: b.px + (1 - q) * 950 + pull * 9, py: b.py - Math.max(0, pull) * 9 + N(t * 1.2 + 9) * 4 }, f = place(h);
  putShadow(x, A.img.tw_knife, tp, 16, 30, .5, 20, '#12033A'); putShadow(x, A.img.tw_hand, h, 26, 60, .5, 36, '#12033A');
  warp(x, 1300, 120, [{ img: A.img.tw_tape, ph: t * 1.8, amt: .5, fn: g }, { img: A.img.tw_knife, ph: t * 2.2, amt: 1, fn: g },
    { img: A.img.tw_ribbon, ph: t * 2, amt: .5, fn: (u, v) => { const up = clamp((985 - u) / 170) * (v < 706 ? 1 : 0), lo = clamp((v - 712) / 135), w = t * 4.4; return f(u + Math.sin(w + v / 34) * 11 * lo + Math.sin(w * .8 + 1) * 5 * up, v + Math.sin(w - u / 38) * 15 * up + Math.cos(w * .9) * 4 * lo); } },
    { img: A.img.tw_hand, ph: t * 2, amt: .8, fn: (u, v) => { const tip = clamp((1240 - u) / 270); return f(u, v + pull * -2.4 * tip); } }]);
  const [kx, ky] = g(935, 405), gl = clamp(Math.sin((t - 1.1) * 1.5)) ** 4; if (gl > .01) glint(x, kx, ky, 240 * gl, '#9FE8FF', gl);
  hud(x, [[1640, 400], [1640, 300], [1704, 236], [1930, 236]], acc, seg(t, .7, 1.2), 3, 54); plus(x, 1640, 1010, 13, acc);
}

/* ---------- 5. the process ---------- */
export const STEPS = [{ no: '01', word: 'PRE-ORDER', c: '#FF3E78', c2: '#FF8A5C' }, { no: '02', word: 'ON THE BOARD', c: '#2FD9FF', c2: '#7C8CFF' }, { no: '03', word: 'IN THE BOOTH', c: '#C8FF2A', c2: '#3DF5B0' }, { no: '04', word: 'DONE', c: '#FFD60A', c2: '#FF9A3D' }];
const PX = 1150, PY = 214, PW = 1290, PHH = 1036, STEP = 7.5 / 4;
const L5 = [block('THE', { x: LX, y: 330, W: 206, h: 216, seed: 11, stem: .36 }), block('PROCESS', { x: LX, y: 576, w: 900, h: 236, seed: 12, stem: .36 })];
const S5_ = STEPS.map((s, i) => ({ no: [block(s.no, { x: PX + 70, y: PY + 92, W: 262, h: 470, seed: 20 + i, stem: .34, bar: .19 })], tt: [block(s.word, { x: PX + 70, y: PY + PHH - 262, w: PW - 140, h: 190, seed: 30 + i, stem: .36 })] }));
function chamfer(x, X, Y, w, h, c) { x.beginPath(); x.moveTo(X + c, Y); x.lineTo(X + w, Y); x.lineTo(X + w, Y + h - c); x.lineTo(X + w - c, Y + h); x.lineTo(X, Y + h); x.lineTo(X, Y + c); x.closePath(); }
export function process(x, t) {
  const cam = { x: 196 + t * .7, y: 150 + t * .3, z: 7.1 + t * .03, r: (-1.4 + t * .07) * D }, th = TH.proc, i = clamp(Math.floor(t / STEP), 0, 3), k = t - i * STEP, s = STEPS[i], pv = STEPS[Math.max(0, i - 1)], mixT = i ? seg(k, 0, .3) : 1, c = mix(pv.c, s.c, mixT), c2 = mix(pv.c2, s.c2, mixT);
  ground(x, th, .5, .5); matLines(x, th, cam); vignette(x, .86, '#050608', .28, .76);
  frame(x, { col: '#C9D0DC', acc: c, no: 'n5', jp: 'jp2', prog: clamp((i + seg(k, 0, .5, E.io3)) / 4 + .0) });
  jpRow(x, 'jp1', c, t, HEAD.jp?.proc ?? 286);
  paintType(x, HEAD.proc ?? L5, { cols: ['#FFFFFF', '#DCE4F2'], phase: .1, freq: .5, ht: '#6B7484', htf: (X, y) => clamp((y - 700) / 260 + (X - 700) / 1400, 0, .5), dot: 13, tIn: .1, showCuts: true, cutCol: '#fff', shadow: 'rgba(0,0,0,.5)', lineInk: '#11131A', lineA: .34, light: map(t, .9, 2.1, 0, 1) }, t, { th, cam });
  ['p1', 'p2', 'p3'].forEach((id, n) => { const p = seg(t, .45 + n * .08, 1 + n * .08, E.expo), y = 916 + n * 62; x.save(); x.beginPath(); x.rect(LX - 8, y - 48, 1000, 66); x.clip(); text(x, id, LX, y + (1 - p) * 60, 46, { fill: '#E9EDF5', alpha: .94 }); x.restore(); });
  // right side: one fixed panel, only its content changes
  const pi = seg(t, .1, .7, E.expo); x.save(); x.translate((1 - pi) * 1400, 0); x.save(); chamfer(x, PX + 16, PY + 22, PW, PHH, 64); x.fillStyle = 'rgba(0,0,0,.38)'; x.fill(); x.restore();
  chamfer(x, PX, PY, PW, PHH, 64); x.fillStyle = 'rgba(16,18,25,.94)'; x.fill(); x.save(); x.clip(); x.globalAlpha = .5; matLines(x, { ...th, l0: c, l1: c2, a: .2 }, cam); x.restore();
  x.strokeStyle = dual(x, PX, PY + PHH, PX + PW, PY, [c, c2], t * .22, 1); x.lineWidth = 5; chamfer(x, PX, PY, PW, PHH, 64); x.stroke();
  x.save(); chamfer(x, PX, PY, PW, PHH, 64); x.clip();
  const draw = (n, k, out) => { const st = STEPS[n], L = (HEAD.steps ?? S5_)[n], dy = out > 0 ? -E.in3(out) * 1100 : 0, o = { cols: [st.c, st.c, st.c2], phase: .06 + t * .1, freq: .8, throw: 120, dur: .34, stag: .012, lineInk: '#0B0C12', lineA: .3, wear: .7, dot: 14 };
    x.save(); x.translate(0, dy); paintTypeT(x, L.no, { ...o, tIn: .1, ht: INK, htf: (X, y) => clamp(.42 - (y - PY - 80) / 420, 0, .6) }, k, dy); paintTypeT(x, L.tt, { ...o, cols: ['#fff', '#EAF0FA'], tIn: .14 }, k, dy);
    x.save(); x.translate(PX + 656, PY + 92); G5[n](x, k, st, t); x.restore(); x.restore(); };
  if (i > 0 && k < .26) draw(i - 1, STEP + k, k / .26); draw(i, i ? k - .06 : k - .3, 0);
  x.restore(); x.restore();
}
function paintTypeT(x, lines, st, t) { paintType(x, lines, st, t, null); }
// step graphics share one 580 x 560 box, one line weight and one label size
const LAB = { ink: '#C9D0DC', s: 25 }, rr = (x, X, Y, w, h) => { x.beginPath(); x.rect(X, Y, w, h); };
const G5 = [
  (x, k, st, t) => { const p = seg(k, .12, .6, E.expo); x.save(); x.translate(290, 270); x.rotate((-3.4 + (1 - p) * -8) * D); x.translate(-290, -270 + (1 - p) * 260); x.globalAlpha *= clamp(p * 2); x.beginPath(); const w = 560, h = 470, r = 26, hy = 118; x.moveTo(0, 30); x.lineTo(w, 30); x.lineTo(w, 30 + hy - r); x.arc(w, 30 + hy, r, -Math.PI / 2, Math.PI / 2, true); x.lineTo(w, 30 + h); x.lineTo(0, 30 + h); x.lineTo(0, 30 + hy + r); x.arc(0, 30 + hy, r, Math.PI / 2, -Math.PI / 2, true); x.closePath(); x.fillStyle = 'rgba(10,11,17,.9)'; x.fill(); x.strokeStyle = st.c; x.lineWidth = 5; x.stroke();
    text(x, 'g_pre_order_ticket', 36, 100, 30, { fill: st.c }); x.save(); x.setLineDash([12, 11]); x.lineWidth = 3; x.beginPath(); x.moveTo(r + 14, 30 + hy); x.lineTo(w - r - 14, 30 + hy); x.stroke(); x.restore();
    ['g_body_type', 'g_qty', 'g_paint_spec', 'g_deadline'].forEach((id, n) => { const y = 214 + n * 78, f = seg(k, .4 + n * .14, .78 + n * .14, E.io3); text(x, id, 36, y, LAB.s, { fill: LAB.ink }); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(262, y - 22, 262, 26); x.fillStyle = st.c; x.fillRect(262, y - 22, [230, 70, 250, 160][n] * f, 26); }); x.restore(); },
  (x, k, st) => { const rows = [['g_due_soon', .8], ['g_this_week', .58], ['g_next_week', .92], ['g_later', .44]], sl = seg(k, .45, .95, E.io5); text(x, 'g_this_week', 0, -999, 1, {}); rows.forEach(([id, w], n) => { const p = seg(k, .1 + n * .06, .5 + n * .06, E.expo), y = 30 + n * 122 , act = n === 1, off = act ? (1 - sl) * 300 : 0; x.save(); x.translate((1 - p) * 420, 0); x.globalAlpha *= clamp(p * 1.6); if (act) x.translate(off * .9, 0); x.fillStyle = act ? st.c : 'rgba(10,11,17,.9)'; rr(x, 0, y, 560, 98); x.fill(); x.strokeStyle = act ? st.c : rgba('#C9D0DC', .5); x.lineWidth = act ? 5 : 3; x.stroke(); x.fillStyle = act ? INK : rgba('#C9D0DC', .55); rr(x, 24, y + 27, 44, 44); x.fill(); x.fillStyle = act ? rgba(INK, .85) : rgba('#C9D0DC', .3); x.fillRect(96, y + 39, 220 * w, 20); text(x, id, 536, y + 58, LAB.s, { fill: act ? INK : LAB.ink, align: 'right' }); x.restore(); }); },
  (x, k, st, t) => { ['g_prep', 'g_color', 'g_detail', 'g_finish'].forEach((id, n) => { const p = seg(k, .1 + n * .17, .5 + n * .17, E.expo); if (p <= 0) return; const y = 440 - n * 104 - (1 - p) * 260, w = 390, d = 84; x.save(); x.globalAlpha *= clamp(p * 1.6); x.beginPath(); x.moveTo(d, y - 62); x.lineTo(w + d, y - 62); x.lineTo(w, y + 26); x.lineTo(0, y + 26); x.closePath(); x.fillStyle = n === 0 ? 'rgba(201,208,220,.9)' : n === 1 ? st.c : n === 2 ? 'rgba(10,11,17,.92)' : dual(x, 0, y, w, y - 60, [st.c, '#fff', st.c2], t * .5, 1); x.fill(); x.strokeStyle = n === 2 ? st.c : INK; x.lineWidth = n === 2 ? 5 : 4; x.stroke(); if (n === 2) { x.clip(); x.fillStyle = st.c; dots(x, 0, y - 70, w + d, 110, 17, (X) => clamp((X - 60) / 420, 0, .7)); } x.restore(); x.save(); x.globalAlpha *= p; text(x, id, 560, y - 8, LAB.s, { fill: LAB.ink, align: 'right' }); x.restore(); }); },
  (x, k, st, t) => { const p = seg(k, .12, .75, E.io3), q = seg(k, .55, .95, E.out3); x.save(); x.translate(290, 236); x.lineCap = 'butt'; x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 26; x.beginPath(); x.arc(0, 0, 196, 0, TAU); x.stroke(); x.strokeStyle = dual(x, -200, 200, 200, -200, [st.c, st.c2], t * .4, 1); x.beginPath(); x.arc(0, 0, 196, -Math.PI / 2, -Math.PI / 2 + TAU * p); x.stroke(); x.lineWidth = 44; x.lineJoin = 'miter'; if (q > 0) { x.setLineDash([330 * q, 2000]); x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(-94, 4); x.lineTo(-22, 76); x.lineTo(104, -70); x.stroke(); } x.restore(); x.save(); x.globalAlpha *= seg(k, .7, 1); text(x, 'g_done_on_the_date', 290, 520, 30, { fill: LAB.ink, align: 'center' }); x.restore(); },
];
