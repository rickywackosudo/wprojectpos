# Two sets of headline letters drawn for the film, in the manner of the two references (own drawings, only the letters that are needed).
#   python letters.py <out.json>      cap height = 1, y down, 0 = top, 1 = baseline
#   slit : ultra heavy, counters are thin slits with round ends, a round O with a dot
#   blade: tall and narrow, thick sides, thin bars, thin diagonals and stems with a slanted cut
import sys, json, math
from shapely.geometry import Polygon, LineString, Point, box as B
from shapely.geometry.polygon import orient
from shapely.ops import unary_union as U
from shapely import affinity as AF
R = lambda x, y, w, h: B(x, y, x + w, y + h)
P = lambda *p: Polygon(p)
def rr(x, y, w, h, r):                                     # r = one radius or (tl, tr, br, bl)
    r = (r,) * 4 if not isinstance(r, tuple) else r; s = R(x, y, w, h)
    for (cx, cy, sx, sy), q in zip(((x, y, 1, 1), (x + w, y, -1, 1), (x + w, y + h, -1, -1), (x, y + h, 1, -1)), r):
        if q: s = s.difference(P((cx, cy), (cx + sx * q, cy), (cx + sx * q, cy + sy * q), (cx, cy + sy * q)).difference(Point(cx + sx * q, cy + sy * q).buffer(q, 48)))
    return s
def ell(cx, cy, a, b): return AF.scale(Point(cx, cy).buffer(1, 96), a, b)
def slit(p, g): return LineString(p).buffer(g / 2, 24)
soft = lambda s, r: s.buffer(-r, 24).buffer(2 * r, 24).buffer(-r, 24)      # tiny rounding, inside and outside
G = {}
def put(f, c, w, s, r=.006): G.setdefault(f, {})[c] = (w, soft(s, r) if r else s)

# ---------- slit ----------
s, g = .374, .06; f = 'slit'
put(f, 'O', .945, ell(.4725, .5, .4725, .508).difference(ell(.4725, .5, .066, .08)))
put(f, 'C', .86, ell(.4725, .5, .4725, .508).intersection(R(0, -.1, .86, 1.2)).difference(slit([(.47, .5), (1.2, .5)], .074)))
body = rr(0, -.6, .79, 1.608, (0, 0, .39, .39)); body = R(0, 0, .79, .62).union(ell(.395, .62, .395, .39).intersection(R(0, .6, .79, .5)))
put(f, 'U', .79, body.difference(slit([(.395, -.2), (.395, .64)], g)))
put(f, 'N', .79, R(0, 0, .79, 1).difference(U([slit([(.352 - .2 * .36, -.2), (.352 + .52 * .36, .52)], g), slit([(.79 - .352 + .2 * .36, 1.2), (.79 - .352 - .52 * .36, .48)], g)])))
put(f, 'T', .80, U([R(0, 0, .80, .30), R(.40 - s / 2, 0, s, 1)]))
put(f, 'F', .747, U([R(0, 0, .747, .30), R(0, 0, s, 1), R(0, .358, .69, .312)]).difference(slit([(s + g / 2, .329), (1, .329)], g)))
put(f, 'E', .76, R(0, 0, .76, 1).difference(U([slit([(s + g / 2, .33), (1, .33)], g), slit([(s + g / 2, .67), (1, .67)], g), R(.705, .33, .2, .34)])))
put(f, 'L', .70, U([R(0, 0, s, 1), R(0, .67, .70, .33)]))
put(f, 'H', .80, R(0, 0, .80, 1).difference(U([slit([(.40, -.2), (.40, .37)], g), slit([(.40, .63), (.40, 1.2)], g)])))
put(f, 'I', s, R(0, 0, s, 1))
up = rr(0, 0, .80, .55, (.25, 0, 0, .17)); lo = rr(0, .45, .80, .55, (0, .17, .25, 0)); S = U([up.difference(R(.43, .408, 1, 1)), lo.difference(R(-1, -1, 1.37, 1.592)), R(.25, .36, .30, .28)]).difference(U([slit([(.43, .408), (1, .408)], .088), slit([(-.3, .592), (.37, .592)], .088)]))
put(f, 'S', .80, S)
put(f, 'A', .94, P((.235, 0), (.705, 0), (.94, 1), (0, 1)).difference(U([slit([(.47, .33), (.47, .455)], g * 1.1), slit([(.47, .80), (.47, 1.3)], g)])))
bowl = rr(0, 0, .80, .63, (0, .30, .20, 0)); leg = P((.2, .5), (.62, .5), (.86, 1), (0, 1), (0, .5)); put(f, 'R', .86, U([bowl, leg]).difference(U([slit([(.405, .31), (.50, .31)], g * 1.05), slit([(.445, .80), (.505, 1.3)], g)])))
put(f, 'Y', .88, P((0, 0), (.88, 0), (.88, .12), (.44 + s / 2, .66), (.44 + s / 2, 1), (.44 - s / 2, 1), (.44 - s / 2, .66), (0, .12)).difference(P((.37, -.01), (.51, -.01), (.468, .34), (.412, .34)).union(Point(.44, .34).buffer(.0285, 24))))
put(f, ',', .34, P((0, .64), (.34, .64), (.34, .90), (.20, 1.095), (.045, 1.095), (.13, .93), (0, .93)))

# ---------- blade ----------
W, v, t, q, i = .69, .228, .088, .11, .036; f = 'blade'; k = math.tan(math.radians(32)); d = .088       # sides, bars, outer and inner radius, slant of the cuts
stem = lambda x, y0=0., y1=1., cut=True, up=1: P((x, y0 + (v * k if cut and up > 0 else 0)), (x + v, y0 + (v * k if cut and up < 0 else 0)), (x + v, y1), (x, y1))     # stem with a slanted top
ring = rr(0, 0, W, 1, q).difference(rr(v, t, W - 2 * v, 1 - 2 * t, i)); put(f, 'O', W, ring, 0)
def drop(x, y0, y1): return P((x, y0), (x + v, y0), (x + v, y1 - v * k), (x, y1))                      # terminal cut on the slant
C = ring.difference(R(W - v - .001, .30, v + .1, .40)); C = U([C.difference(R(W - v - .001, .2, v + .1, .6)), rr(W - v, 0, v, .4, (0, q, 0, 0)).intersection(P((0, 0), (W, 0), (W, .30), (W - v, .30 + v * k * .8), (0, .9))), rr(W - v, .6, v, .4, (0, 0, q, 0)).intersection(P((0, 1), (W, 1), (W, .70 - v * k * .8), (W - v, .70), (0, .1)))]); put(f, 'C', W, C, .004)
E0 = lambda bot: U([rr(0, 0, v, 1, (q, 0, 0, q if bot else 0)), rr(0, 0, .64, .135, (q, 0, 0, 0)).difference(P((.64, .135), (.64, .135 - .07), (.57, .135))), R(0, .435, .55, .13).difference(P((.55, .565), (.55, .495), (.48, .565)))] + ([rr(0, .865, .64, .135, (0, 0, 0, q)).difference(P((.64, .865), (.64, .935), (.57, .865)))] if bot else []))
put(f, 'E', .64, E0(True), .004); put(f, 'F', .62, AF.scale(E0(False), .97, 1, origin=(0, 0)), .004)
diag = lambda x0, y0, x1, y1: LineString([(x0, y0), (x1, y1)]).buffer(d / 2, cap_style=2)
def n():                                                    # like the b of the reference: slanted stem, thin diagonal up to a round shoulder
    right = rr(W - v, 0, v, 1, (.105, q, 0, 0)); arm = P((v - .01, .30), (W - .15, .0), (W - .02, .0), (W - .1, .12), (v - .01, .30 + d / math.cos(math.radians(38)) + .03)); return U([stem(0), right, arm.intersection(R(0, 0, W - .02, 1))])
NN = n(); put(f, 'N', W, NN, .005); put(f, 'U', W, AF.rotate(NN, 180, origin=(W / 2, .5)), .005)
put(f, 'H', W, U([stem(0), stem(W - v, up=-1), R(0, .44, W, .115)]), .004)
put(f, 'I', v, stem(0), .004); put(f, 'L', .58, U([stem(0), rr(0, .865, .58, .135, (0, 0, 0, 0)).difference(P((.58, .865), (.58, .935), (.51, .865)))]), .004)
put(f, 'T', W, U([rr(0, 0, W, .135, (0, 0, 0, 0)).difference(U([P((0, .135), (0, .065), (.07, .135)), P((W, .135), (W, .065), (W - .07, .135))])), R(W / 2 - v / 2, 0, v, 1)]), .004)
put(f, 'A', W, rr(0, 0, W, 1.2, (q, q, 0, 0)).intersection(R(0, 0, W, 1)).difference(U([rr(v, t, W - 2 * v, .50, i), rr(v, .60 + t, W - 2 * v, 1, i)])), .004)
RB = rr(0, 0, W, .60, (0, q, .10, 0)).difference(rr(v, t, W - 2 * v, .37, i)); RL = P((v - .05, .50), (.36, .50), (W, .72), (W, 1), (W - v, 1), (W - v, .80), (v - .05, .585)); put(f, 'R', W, U([RB.difference(P((-.01, -.01), (v, -.01), (-.01, v * k))), R(0, .4, v, .6), RL]), .005)
SU = rr(0, 0, W, .60, (q, q, 0, .10)).difference(rr(v, t, W, .60, i)); SL = rr(0, .40, W, .60, (0, .10, q, q)).difference(rr(-.1, .4 - .1, W - v + .1, .60 + .1 - t, i)); sp = P((.06, .50), (v, .40), (W - .06, .50), (W - v, .60)); sp = P((v - .01, .40), (W - .02, .475), (W - .10, .56), (W - v + .01, .60), (.02, .525), (.10, .44)); tr = rr(W - v, 0, v, .35, (0, q, 0, 0)).intersection(P((0, 0), (W, 0), (W, .24), (W - v, .24 + v * k * .8))); bl = AF.rotate(tr, 180, origin=(W / 2, .5))
put(f, 'S', W, U([SU.intersection(R(0, 0, v, .6)), rr(0, 0, W, t, (0, 0, 0, 0)).intersection(rr(0, 0, W, 1, q)), SL.intersection(R(W - v, .4, v, .6)), rr(0, 1 - t, W, t, 0).intersection(rr(0, 0, W, 1, q)), sp, tr, bl]), .005)
put(f, 'Y', W, U([stem(0, 0, .50), stem(W - v, 0, .50, up=-1), rr(0, .30, W, .27, (0, 0, .11, .11)).difference(rr(v, 0, W - 2 * v, .57 - t, i)), R(W / 2 - v / 2, .5, v, .5)]), .005)
put(f, ',', v, P((0, .76), (v, .76), (v, .93), (.075, 1.095), (0, 1.095)), .004)

out = {}
for f, gl in G.items():
    out[f] = {}
    for c, (w, sh) in gl.items():
        rings = []
        for p in (sh.geoms if sh.geom_type == 'MultiPolygon' else [sh]):
            if p.area < 1e-4: continue
            p = orient(p.simplify(.0004), 1.0); rings.append([[round(a, 4), round(b, 4)] for a, b in p.exterior.coords[:-1]]); rings += [[[round(a, 4), round(b, 4)] for a, b in h.coords[:-1]] for h in p.interiors if Polygon(h).area > 1e-5]
        out[f][c] = dict(w=w, r=rings)
json.dump(dict(gap=dict(slit=.055, blade=.1), space=dict(slit=.27, blade=.30), g=out), open(sys.argv[1], 'w'), separators=(',', ':')); print({f: len(v) for f, v in out.items()})
