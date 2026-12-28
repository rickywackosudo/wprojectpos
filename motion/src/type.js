// Block lettering for the film. Every letter is built from a few cut pieces, like masking film cut on the mat, so
// it can be set at any width and height with the same stroke weight, and every piece can move on its own.
import { rng } from './util.js';

// p: w width, h height, s stem, b bar, g gap between pieces, k corner cut
const L = {
  A: ({ w, h, s, b, g, k }) => { const c = Math.min(w * .34, h * .3), m = h * .56; return [
    [[0, c + b * .35], [s, c + b * .35 + s * .1], [s, h], [0, h]], [[c * .9 + g, 0], [w, 0], [w, h - k], [w - k, h], [w - s, h], [w - s, b], [s + c * .32 + g, b], [g * .9, c + b * .35 - g * 1.2]],
    [[s + g, m], [w - s + 1, m], [w - s + 1, m + b * .86], [s + g, m + b * .86]]]; },
  B: ({ w, h, s, b, g, k }) => { const m = h / 2; return [
    [[0, 0], [s, 0], [s, h], [0, h]], [[s + g, 0], [w - k * 1.3, 0], [w - k * .3, k], [w - k * .3, m - g * 1.6], [w - k * 1.2, m - g / 2], [s + g, m - g / 2], [s + g, m - b * .62], [w - s - k * .3, m - b * .62], [w - s - k * .3, b], [s + g, b]],
    [[s + g, m + g / 2], [w - k, m + g / 2], [w, m + g / 2 + k], [w, h - k], [w - k, h], [s + g, h], [s + g, h - b], [w - s, h - b], [w - s, m + b * .62], [s + g, m + b * .62]]]; },
  C: ({ w, h, s, b, g, k }) => { const t = Math.min(b * .5, (h - 2 * b) * .28), q = w - s * .92; return [
    [[k, 0], [w, 0], [w, b + t], [q, b + t], [q, b], [s, b], [s, h * .56 - g], [0, h * .56 - g], [0, k]],
    [[0, h * .56], [s, h * .56], [s, h - b], [q, h - b], [q, h - b - t], [w, h - b - t], [w, h - k], [w - k, h], [0, h]]]; },
  D: ({ w, h, s, b, g, k }) => [
    [[0, 0], [s, 0], [s, h], [0, h]], [[s + g, 0], [w - k * 1.6, 0], [w, k * 1.6], [w, h - k * 1.6], [w - k * 1.6, h], [s + g, h], [s + g, h - b], [w - s, h - b], [w - s, b], [s + g, b]]],
  E: ({ w, h, s, b, g, k }) => { const m = (h - b * .92) / 2; return [
    [[0, 0], [w, 0], [w, b], [s, b], [s, h * .62 - g], [0, h * .62 - g]], [[0, h * .62], [s, h * .62], [s, h - b], [w, h - b], [w, h - k], [w - k, h], [0, h]],
    [[s + g, m], [w - k * .8, m], [w - k * .8, m + b * .92], [s + g, m + b * .92]]]; },
  F: ({ w, h, s, b, g, k }) => { const m = h * .44; return [
    [[0, 0], [w, 0], [w, b], [s, b], [s, h * .62 - g], [0, h * .62 - g]], [[0, h * .62], [s, h * .62], [s, h - k], [s - k, h], [0, h]],
    [[s + g, m], [w - k * 1.1, m], [w - k * 1.1, m + b], [s + g, m + b]]]; },
  G: ({ w, h, s, b, g, k }) => { const t = Math.min(b * .5, (h - 2 * b) * .28), q = w - s * .92, m = h * .47; return [
    [[k, 0], [w, 0], [w, b + t], [q, b + t], [q, b], [s, b], [s, h * .56 - g], [0, h * .56 - g], [0, k]],
    [[0, h * .56], [s, h * .56], [s, h - b], [w - s, h - b], [w - s, m + b * .86], [w * .5, m + b * .86], [w * .5, m], [w, m], [w, h - k], [w - k, h], [0, h]]]; },
  H: ({ w, h, s, b, g, k }) => { const m = (h - b) / 2; return [
    [[k, 0], [s, 0], [s, h], [0, h], [0, k]], [[s - 1, m], [w - s - g, m], [w - s - g, m + b], [s - 1, m + b]], [[w - s, 0], [w, 0], [w, h - k], [w - k, h], [w - s, h]]]; },
  I: ({ s, h, b, g, k }) => [[[0, 0], [s, 0], [s, b], [0, b * 1.18]], [[0, b * 1.18 + g], [s, b + g], [s, h - k], [s - k, h], [0, h]]],
  K: ({ w, h, s, g, k }) => { const m = h * .5; return [
    [[0, 0], [s, 0], [s, h], [0, h]], [[s + g, m - s * .62], [w - s * 1.18, 0], [w, 0], [w, h * .05], [w - s * .52, m - g / 2], [s + g, m - g / 2]],
    [[s + g, m + g / 2], [w - s * .52, m + g / 2], [w, h * .95], [w, h], [w - s * 1.18, h], [s + g, m + s * .62]]]; },
  L: ({ w, h, s, b, g, k }) => [[[0, 0], [s, 0], [s, h - b - g], [0, h - b - g]], [[0, h - b], [w, h - b], [w, h - k], [w - k, h], [0, h]]],
  N: ({ w, h, s, g, k }) => [
    [[0, 0], [s, 0], [s, h], [0, h]], [[s + g, 0], [s + g + (w - 2 * s) * .1, 0], [w - s - g, h * .5], [w - s - g, h], [w - s - g - (w - 2 * s) * .1, h], [s + g, h * .5]], [[w - s, 0], [w, 0], [w, h - k], [w - k, h], [w - s, h]]],
  O: ({ w, h, s, b, g, k }) => { const d = b * .3, c = w * .56, e = w * .44; return [
    [[0, k], [k, 0], [c + d - g / 2, 0], [c - d - g / 2, b], [s, b], [s, h - b], [e + d - g / 2, h - b], [e - d - g / 2, h], [0, h]],
    [[c + d + g / 2, 0], [w, 0], [w, h - k], [w - k, h], [e - d + g / 2, h], [e + d + g / 2, h - b], [w - s, h - b], [w - s, b], [c - d + g / 2, b]]]; },
  P: ({ w, h, s, b, g, k }) => { const m = h * .62; return [
    [[0, 0], [s, 0], [s, m - g], [0, m - g]], [[0, m], [s, m], [s, h - k], [s - k, h], [0, h]],
    [[s + g, 0], [w - k, 0], [w, k], [w, m - k], [w - k, m], [s + g, m], [s + g, m - b], [w - s, m - b], [w - s, b], [s + g, b]]]; },
  R: ({ w, h, s, b, g, k }) => { const m = h * .6; return [
    [[0, 0], [s, 0], [s, h], [0, h]], [[s + g, 0], [w - k, 0], [w, k], [w, m - k], [w - k, m], [s + g, m], [s + g, m - b * .92], [w - s, m - b * .92], [w - s, b], [s + g, b]],
    [[s + g, m + g], [Math.max(s + g + s * .5, w - s * 1.02), m + g], [w, h], [w - s * 1.04, h]]]; },
  S: ({ w, h, s, b, g, k }) => { const u = (h - b) / 2, v = (h + b) / 2, d = b * .3, c = w / 2, t = Math.min(b * .42, (h - 3 * b) * .25); return [
    [[0, k], [k, 0], [w, 0], [w, b + t], [w - s * .92, b + t], [w - s * .92, b], [s, b], [s, u], [c + d - g / 2, u], [c - d - g / 2, v], [0, v]],
    [[c + d + g / 2, u], [w, u], [w, h - k], [w - k, h], [0, h], [0, h - b - t], [s * .92, h - b - t], [s * .92, h - b], [w - s, h - b], [w - s, v], [c - d + g / 2, v]]]; },
  T: ({ w, h, s, b, g, k }) => { const x = (w - s) / 2; return [
    [[0, 0], [w, 0], [w, b], [s * .4, b], [s * .4, b * 1.42], [0, b * 1.42]], [[x, b + g], [x + s, b + g], [x + s, h - k], [x + s - k, h], [x, h]]]; },
  U: ({ w, h, s, b, g, k }) => [[[0, 0], [s, 0], [s, h - b], [w - s - g, h - b], [w - s - g, h], [k, h], [0, h - k]], [[w - s, 0], [w, 0], [w, h - k], [w - k, h], [w - s, h]]],
  V: ({ w, h, s, g }) => { const c = w / 2, a = h * .5, d = h * .74, e = h * .6; return [
    [[0, 0], [s, 0], [s, a], [c - g / 2, d], [c - g / 2, h], [c - s * .52, h], [0, e]], [[w - s, 0], [w, 0], [w, e], [c + s * .52, h], [c + g / 2, h], [c + g / 2, d], [w - s, a]]]; },
  Y: ({ w, h, s, b, g, k }) => { const x = (w - s) / 2, m = h * .36; return [
    [[0, 0], [s, 0], [s, m], [w - s - g, m], [w - s - g, m + b], [k, m + b], [0, m + b - k]], [[w - s, 0], [w, 0], [w, m + b - k], [w - k, m + b], [w - s, m + b]], [[x, m + b + g], [x + s, m + b + g], [x + s, h - k], [x + s - k, h], [x, h]]]; },
  ',': ({ s, h, b }) => [[[0, h - b], [s * .72, h - b], [s * .72, h + b * .02], [s * .3, h + b * .5], [0, h + b * .5]]],
  '-': ({ w, h, b }) => [[[0, (h - b) / 2], [w, (h - b) / 2], [w - b * .3, (h + b) / 2], [0, (h + b) / 2]]],
  '0': p => L.O(p),
  '1': ({ w, h, s, b, g, k }) => { const x = (w - s) * .62, r = x + s, f = b * 1.02; return [[[x, 0], [r, 0], [r, h - f - g], [x, h - f - g], [x, b * 1.5], [0, b * 2.05], [0, b * 1.02]], [[0, h - f], [w, h - f], [w, h - k * .6], [w - k * .6, h], [0, h]]]; },
  '2': ({ w, h, s, b, g, k }) => { const u = (h - b) / 2, v = (h + b) / 2; return [[[0, 0], [w - k, 0], [w, k], [w, v - g], [w - s, v - g], [w - s, b], [0, b]], [[0, u], [w - s - g, u], [w - s - g, v], [s, v], [s, h - b], [w, h - b], [w, h], [k, h], [0, h - k]]]; },
  '3': ({ w, h, s, b, g, k }) => { const u = (h - b) / 2, v = (h + b) / 2; return [[[0, 0], [w - k, 0], [w, k], [w, h / 2 - g / 2], [w - s, h / 2 - g / 2], [w - s, b], [0, b]], [[w * .18, u], [w - s - g, u], [w - s - g, v], [w * .18, v]], [[w - s, h / 2 + g / 2], [w, h / 2 + g / 2], [w, h - k], [w - k, h], [0, h], [0, h - b], [w - s, h - b]]]; },
  '4': ({ w, h, s, b, g, k }) => { const m = h * .56; return [[[0, 0], [s, 0], [s, m], [w - s - g, m], [w - s - g, m + b], [k, m + b], [0, m + b - k]], [[w - s, 0], [w, 0], [w, h - k], [w - k, h], [w - s, h]]]; },
  '5': ({ w, h, s, b, g, k }) => { const u = (h - b) / 2, v = (h + b) / 2; return [[[0, 0], [w, 0], [w, b], [s, b], [s, v], [0, v]], [[s + g, u], [w - k, u], [w, u + k], [w, h - k], [w - k, h], [0, h], [0, h - b], [w - s, h - b], [w - s, v], [s + g, v]]]; },
  '7': ({ w, h, s, b, g }) => { const m = h * .42; return [[[0, 0], [w, 0], [w, m - g], [w - s, m - g], [w - s, b], [0, b]], [[w - s, m], [w, m], [w * .84, h], [w * .84 - s, h]]]; },
  '8': ({ w, h, s, b, g, k }) => { const u = (h - b) / 2, v = (h + b) / 2, a = h / 2 - g / 2, c = h / 2 + g / 2; return [
    [[0, a], [0, k], [k, 0], [w - k, 0], [w, k], [w, a], [s + g, a], [s + g, u], [w - s, u], [w - s, b], [s, b], [s, a]],
    [[0, c], [w - s - g, c], [w - s - g, v], [s, v], [s, h - b], [w - s, h - b], [w - s, c], [w, c], [w, h - k], [w - k, h], [k, h], [0, h - k]]]; },
  '9': ({ w, h, s, b, g, k }) => { const u = (h - b) / 2, v = (h + b) / 2; return [[[s + g, 0], [w - k, 0], [w, k], [w, h - k], [w - k, h], [0, h], [0, h - b], [w - s, h - b], [w - s, b], [s + g, b]], [[0, k], [k, 0], [s, 0], [s, u], [w - s - g, u], [w - s - g, v], [k, v], [0, v - k]]]; },
  // the closed half is larger than the open one, so a small 6 is never taken for a G
  '6': ({ w, h, s, b, g, k }) => { const m = h * .36, c = b * .82, e = h - b * .9; return [[[k, 0], [w * .9, 0], [w * .9, b * .92], [s, b * .92], [s, e], [w - s - g, e], [w - s - g, h], [k, h], [0, h - k], [0, k]], [[s - 1, m], [w - k, m], [w, m + k], [w, h - k], [w - k, h], [w - s, h], [w - s, m + c], [s - 1, m + c]]]; },
};
const REL = { A: 1.04, R: 1.02, N: 1.04, O: 1.02, E: .92, F: .9, L: .88, T: .98, K: 1.02, '1': .84, '-': .6, D: 1.02 };

// One line of block type. Give the width it has to fill and the height; the letters do the rest.
export function block(str, { x = 0, y = 0, w = null, h = 300, W = null, stem = .385, bar = .225, gap = .024, sp = .085, space = .5, cut = .06, seed = 1 } = {}) {
  const ch = [...str], n = ch.length, isI = c => c === 'I', isS = c => c === ' ', isC = c => c === ',';
  const solve = U => { const s = Math.min(U * stem, h * .46), gp = Math.max(h * .5, U) * sp; let t = 0; ch.forEach((c, i) => { t += isS(c) ? U * space : isI(c) ? s : isC(c) ? s * .72 : U * (REL[c] ?? 1); if (i < n - 1 && !isS(c) && !isS(ch[i + 1])) t += gp; }); return t; };
  let U = W;
  if (U == null) { let a = 5, b = 4000; for (let i = 0; i < 50; i++) { U = (a + b) / 2; if (solve(U) > w) b = U; else a = U; } }
  const s = Math.min(U * stem, h * .46), gp = Math.max(h * .5, U) * sp, g = Math.max(3, h * gap), k = h * cut, r = rng(seed * 977 + n), pieces = []; let cx = x, li = 0;
  ch.forEach((c, i) => {
    if (isS(c)) { cx += U * space; return; }
    const lw = isI(c) ? s : isC(c) ? s * .72 : U * (REL[c] ?? 1), polys = L[c]({ w: lw, h, s, b: h * bar, g, k });
    polys.forEach((p, pi) => { const pts = p.map(([a, b]) => [cx + a, y + b]); let mx = 0, my = 0; pts.forEach(q => { mx += q[0]; my += q[1]; }); pieces.push({ pts, cx: mx / pts.length, cy: my / pts.length, li, pi, r: r(), r2: r(), r3: r() }); });
    cx += lw + (i < n - 1 && !isS(ch[i + 1]) ? gp : 0); li++;
  });
  return { pieces, x, y, w: cx - x, h, U, s, letters: li };
}
export function piecePath(path, pts, dx = 0, dy = 0, k = 1, cx = 0, cy = 0) {
  pts.forEach(([a, b], i) => { const X = cx + (a - cx) * k + dx, Y = cy + (b - cy) * k + dy; i ? path.lineTo(X, Y) : path.moveTo(X, Y); }); path.closePath();
}

/* ---------- drawn letter sets (tools/assets/letters.py): outlines with holes, one piece per letter ---------- */
let SET = null;
export async function loadLetters(base = '/assets/') { SET = await (await fetch(base + 'letters.json')).json(); }
// fit a line into w; the height follows from the letters, unless h limits it
export function letters(font, str, { x = 0, y = 0, w = 1000, h = 1e9, seed = 1 } = {}) {
  const L = SET.g[font], gap = SET.gap[font], sp = SET.space[font], ch = [...str]; let u = 0; ch.forEach((c, i) => { u += c === ' ' ? sp : L[c].w; if (i < ch.length - 1 && c !== ' ' && ch[i + 1] !== ' ') u += gap; });
  const k = Math.min(w / u, h), r = rng(seed * 977 + ch.length), pieces = []; let cx = x, li = 0;
  ch.forEach((c, i) => { if (c === ' ') { cx += sp * k; return; } const q = L[c], rings = q.r.map(a => a.map(([p, v]) => [cx + p * k, y + v * k])); pieces.push({ rings, pts: rings[0], cx: cx + q.w * k / 2, cy: y + k / 2, li: li++, pi: 0, r: r(), r2: r(), r3: r() }); cx += (q.w + (i < ch.length - 1 && ch[i + 1] !== ' ' ? gap : 0)) * k; });
  return { pieces, x, y, w: u * k, h: k, letters: li };
}
