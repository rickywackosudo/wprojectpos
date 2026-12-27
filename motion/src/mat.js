// The A3 cutting mat, redrawn as vector from the reference photo (420 x 280 mm grid).
// Units are millimetres; y is flipped so 0,0 is the mat's bottom-left corner, like the printed scale.
import { f1 } from './util.js';
const X = x => f1(x), Y = y => f1(280 - y);
const P = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];

// Every stroke is returned with a group name, so a page can draw groups on one after another.
export function matParts() {
  const parts = [], text = [];
  const line = (g, x1, y1, x2, y2, w = 0) => parts.push({ g, w, d: `M${X(x1)} ${Y(y1)}L${X(x2)} ${Y(y2)}` });
  const label = (s, x, y, size, rot = 0, anchor = 'middle', g = 'num') => text.push({ g, s, x: X(x), y: Y(y), size, rot, anchor });

  // grid: thin every 10 mm, strong every 50 mm; the hexagon area stays empty, as on the real mat
  const hexHalf = y => { const d = Math.abs(y - 75); return d >= 50 ? 0 : d <= 25 ? 43.3 : 43.3 * (50 - d) / 25; };
  const hexSpan = x => { const d = Math.abs(x - 250); return d >= 43.3 ? 0 : 50 - d / 43.3 * 25; };
  for (let x = 0; x <= 420; x += 10) {
    const w = x % 50 === 0 || x === 420 ? 1 : 0, s = hexSpan(x);
    if (s > 0) { line('grid', x, 0, x, 75 - s, w); line('grid', x, 75 + s, x, 280, w); } else line('grid', x, 0, x, 280, w);
  }
  for (let y = 0; y <= 280; y += 10) {
    const w = y % 50 === 0 || y === 280 ? 1 : 0, s = hexHalf(y);
    if (s > 0) { line('grid', 0, y, 250 - s, y, w); line('grid', 250 + s, y, 420, y, w); } else line('grid', 0, y, 420, y, w);
  }
  // rulers on all four sides
  for (let x = 0; x <= 420; x++) { const l = x % 10 === 0 ? 3.4 : x % 5 === 0 ? 2.4 : 1.4; line('tick', x, 0, x, -l); line('tick', x, 280, x, 280 + l); }
  for (let y = 0; y <= 280; y++) { const l = y % 10 === 0 ? 3.4 : y % 5 === 0 ? 2.4 : 1.4; line('tick', 0, y, -l, y); line('tick', 420, y, 420 + l, y); }
  for (let x = 0; x <= 420; x += 10) { const s = x % 50 === 0 ? 5 : 3.1; label(x, x, -8.2, s); label(x, x, 284.6, s); }
  for (let y = 0; y <= 280; y += 10) { const s = y % 50 === 0 ? 5 : 3.1; label(y, -4.6, y - .2, s, -90); label(y, 424.8, y - .2, s, -90); }

  // construction lines through the protractor's centre: 30, 45 and 60 degrees both ways
  const c = [100, 50];
  [30, 45, 60, 120, 135, 150].forEach(a => {
    const t = Math.tan(a * Math.PI / 180), pts = [];
    const add = (x, y) => { if (x >= -.01 && x <= 420.01 && y >= -.01 && y <= 280.01) pts.push([x, y]); };
    add(0, c[1] + (0 - c[0]) * t); add(420, c[1] + (420 - c[0]) * t); add(c[0] + (0 - c[1]) / t, 0); add(c[0] + (280 - c[1]) / t, 280);
    line('diag', ...pts[0], ...pts[1], .5);
  });
  // radius arcs, all with their crown on x = 200
  [60, 80, 100, 120, 150, 200, 300, 500, 1000].forEach((R, i) => {
    const top = 164 + i * 10.2, yc = top - R, dx = Math.sqrt(R * R - (150 - yc) ** 2);
    let x1 = 200 - dx, x2 = 200 + dx, y1 = 150, y2 = 150;
    if (x1 < 0) { x1 = 0; y1 = yc + Math.sqrt(R * R - 200 * 200); }
    if (x2 > 420) { x2 = 420; y2 = yc + Math.sqrt(R * R - 220 * 220); }
    parts.push({ g: 'arc', w: .5, d: `M${X(x1)} ${Y(y1)}A${R} ${R} 0 0 1 ${X(x2)} ${Y(y2)}` });
    label('R' + R, 185, top - .6, 4.2, 0, 'middle', 'arc');
  });
  for (let x = 0; x <= 420; x += 5) line('tick', x, 150, x, x % 10 === 0 ? 147.4 : 148.4);

  // protractor
  const arcD = (cx, cy, r, a0, a1) => { const p = P(cx, cy, r, a0), q = P(cx, cy, r, a1); return `M${X(p[0])} ${Y(p[1])}A${r} ${r} 0 0 0 ${X(q[0])} ${Y(q[1])}`; };
  parts.push({ g: 'prot', w: 1, d: arcD(100, 50, 90, 0, 180) }, { g: 'prot', w: .5, d: arcD(100, 50, 40, 0, 180) });
  for (let a = 0; a <= 180; a += 2) { const l = a % 10 === 0 ? 5 : 2.6, p = P(100, 50, 90, a), q = P(100, 50, 90 - l, a); line('prot', ...p, ...q); }
  for (let a = 0; a <= 180; a += 5) { const p = P(100, 50, 40, a), q = P(100, 50, 40 - (a % 10 === 0 ? 3.4 : 2), a); line('prot', ...p, ...q); }
  for (let a = 10; a <= 180; a += 10) { const p = P(100, 50, 93.4, a); label(a, p[0], p[1], 4.6, 90 - a, 'middle', 'prot'); }

  // hexagons
  [50, 40, 30, 20, 10, 5].forEach((r, i) => {
    const d = [90, 150, 210, 270, 330, 30].map((a, k) => { const p = P(250, 75, r, a); return `${k ? 'L' : 'M'}${X(p[0])} ${Y(p[1])}`; }).join('') + 'Z';
    parts.push({ g: 'hex', w: i ? .5 : 1, d }); label([100, 80, 60, 40, 20, 10][i], 250, i === 5 ? 73.6 : 75 - r * .92 + (i === 4 ? .4 : 0), 3.6, 0, 'middle', 'hex');
  });
  // circle templates
  const circle = (g, x, y, r, w = .5) => parts.push({ g, w, d: `M${X(x - r)} ${Y(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0` });
  [10, 9, 8, 7, 6].forEach((n, i) => { const x = 310 + i * 20; circle('circ', x, 131, n); circle('circ', x, 131, n / 2); label(n, x - 5.6, 137.4, 3, 0, 'middle', 'circ'); label(20 - i, x + 7.6, 121.6, 3, 0, 'middle', 'circ'); line('circ', x - n - 2, 131, x + n + 2, 131); line('circ', x, 131 - n - 2, x, 131 + n + 2); });
  [1, 2, 3, 4, 5].forEach((n, i) => { const x = 310 + i * 20; circle('circ', x, 110.6, 5 + n * .5); circle('circ', x, 110.6, n * .55); label(n, x + 3.4, 106.4, 3, 0, 'middle', 'circ'); label(10 + n, x + 7.6, 102.4, 3, 0, 'middle', 'circ'); });
  [2.5, 7.5, 12.5, 17.5, 22.5].forEach(r => { circle('circ', 325, 75, r); label(r * 2, 325, 75 - r + 1.1, 3, 0, 'middle', 'circ'); });
  [5, 10, 15, 20, 25].forEach(r => { circle('circ', 375, 75, r); label(r * 2, 375, 75 - r + 1.1, 3, 0, 'middle', 'circ'); });
  // triangles
  [[325, [5, 15, 25, 35, 45]], [375, [10, 20, 30, 40, 50]]].forEach(([cx, list]) => list.forEach(s => {
    const h = s * .866; parts.push({ g: 'tri', w: .5, d: `M${X(cx - s / 2)} ${Y(4)}L${X(cx)} ${Y(4 + h)}L${X(cx + s / 2)} ${Y(4)}Z` }); label(s, cx, 4 + h - 6.4, 2.8, 0, 'middle', 'tri');
  }));
  // ellipse templates
  [[73.5, 15, 9], [94.5, 16, 10], [117, 17, 11], [139.7, 18, 12], [163.2, 19, 13], [188, 20, 14], [212.5, 21, 15], [239, 22, 16], [267, 23, 17], [297, 26, 18], [329, 27, 19], [363, 29, 20], [398, 31, 21]].forEach(([x, a, b]) => {
    parts.push({ g: 'ell', w: .5, d: `M${X(x - a / 2)} ${Y(266)}a${a / 2} ${b / 2} 0 1 0 ${a} 0a${a / 2} ${b / 2} 0 1 0 ${-a} 0` }); label(`${a}X${b}mm`, x, 265, a * .17, 0, 'middle', 'ell');
  });
  return { parts, text };
}

// theme: { line, strong, text }  view: [x, y, w, h] in mm of the sheet (y down, 0 = top edge of the grid)
export function matSVG(theme, view = [-14, -12, 448, 304], { lw = .34, LW = .72, groups = null } = {}) {
  const { parts, text } = matParts(), use = g => !groups || groups.includes(g);
  const w = p => (p.w === 1 ? LW : p.w === .5 ? lw * 1.25 : p.g === 'tick' ? lw * .8 : lw);
  return `<svg class="mat" xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(' ')}" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linecap="round">`
    + parts.filter(p => use(p.g)).map(p => `<path class="m-${p.g}" d="${p.d}" stroke="${p.w === 1 ? theme.strong : theme.line}" stroke-width="${f1(w(p) * 1)}"/>`).join('')
    + `<g fill="${theme.text}" stroke="none" font-family="Archivo,Arial,sans-serif" font-weight="600">`
    + text.filter(t => use(t.g)).map(t => `<text class="t-${t.g}" x="${t.x}" y="${t.y}" font-size="${f1(t.size)}" text-anchor="${t.anchor}"${t.rot ? ` transform="rotate(${t.rot} ${t.x} ${t.y})"` : ''}>${t.s}</text>`).join('')
    + '</g></svg>';
}
