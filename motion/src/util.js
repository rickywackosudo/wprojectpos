// Small helpers shared by every page of the film. Everything is a pure function of time, so any frame can be
// rendered on its own, in any order.
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, v) => clamp((v - a) / (b - a));
export const map = (v, a, b, c, d) => lerp(c, d, inv(a, b, v));
export const E = {
  lin: t => t,
  in2: t => t * t, out2: t => 1 - (1 - t) ** 2,
  in3: t => t ** 3, out3: t => 1 - (1 - t) ** 3,
  io3: t => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  in4: t => t ** 4, out4: t => 1 - (1 - t) ** 4,
  out5: t => 1 - (1 - t) ** 5, in5: t => t ** 5,
  io5: t => (t < .5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2),
  expo: t => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
  inExpo: t => (t <= 0 ? 0 : 2 ** (10 * t - 10)),
  sine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  back: (t, s = 1.5) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2,
};
// eased progress of t between a and b
export const seg = (t, a, b, e = E.out3) => e(inv(a, b, t));
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// smooth 1D value noise, for hand sway and light flicker
export function noise1(seed) {
  const r = rng(seed), v = Array.from({ length: 256 }, () => r() * 2 - 1);
  return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(v[i & 255], v[(i + 1) & 255], u); };
}
export const hex = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgba = (h, a) => { const c = hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((c, i) => Math.round(lerp(c, y[i], t)).toString(16).padStart(2, '0')).join(''); };
export const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
export const f1 = n => +n.toFixed(2);
