# Lettering of the glass style: headlines letter by letter (so they can move), captions as whole lines. 1 em = 1000 units, y down.
#   python texts_glass.py <headline.ttf> <caption.ttf> <out.json>
# Stand-ins until the licensed fonts are supplied: Hubot Sans Expanded for Mudclaw, Archivo Expanded for Monument Extended.
import sys, json, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import RecordingPen
class F:
    def __init__(s, file, sx, ls, plain=False):
        s.tt = TTFont(file); s.gs = s.tt.getGlyphSet(); s.k = 1000 / s.tt['head'].unitsPerEm; s.sx, s.ls = sx, ls; s.hb = hb.Font(hb.Face(open(file, 'rb').read())); s.order = s.tt.getGlyphOrder(); s.cap = s.tt['OS/2'].sCapHeight * s.k
        r = RecordingPen(); cm = s.tt.getBestCmap(); s.gs[cm[ord('L')]].draw(r); xs = sorted({round(q[0]) for _, a in r.value for q in a}); s.stem = (xs[1] - xs[0]) * s.k; s.plain = cm[ord('I')] if plain else None
    def shape(s, text):
        b = hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(s.hb, b, {'kern': True, 'liga': False}); x = 0; out = []
        for i, p in zip(b.glyph_infos, b.glyph_positions):
            if s.order[i.codepoint] == s.plain:                    # Hubot's I has bars, the reference has a plain stem
                st = s.stem * s.sx; c = s.cap; out.append((f'M0 0H{st:.1f}V{-c:.1f}H0Z', round(x + 62, 1))); x += st + 124 + s.ls * 1000 * s.sx; continue
            pen = SVGPathPen(s.gs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); s.gs[s.order[i.codepoint]].draw(TransformPen(pen, (s.k * s.sx, 0, 0, -s.k, 0, 0))); out.append((pen.getCommands(), round(x, 1))); x += (p.x_advance * s.k + s.ls * 1000) * s.sx
        return out, round(x - s.ls * 1000 * s.sx, 1)
# stretch and spacing are measured on the references: stems .26 and .25 of the cap height, letters almost touching
head, capt = F(sys.argv[1], 1.155, -.012, True), F(sys.argv[2], 1.075, -.018); J = dict(H={}, T={})
for k, v in dict(one='ONE YEAR,', two='COUNTLESS', three='CREATIONS', the='THE', craft='CRAFT').items():
    g, w = head.shape(v); J['H'][k] = dict(w=w, cap=round(head.cap, 1), g=[dict(d=d, x=x) for d, x in g if d])
def line(k, v, f=capt):
    g, w = f.shape(v); pen = []
    for (d, x) in g:
        if d: pen.append((d, x))
    J['T'][k] = dict(w=w, cap=round(f.cap, 1), g=[dict(d=d, x=x) for d, x in pen])
for k, v in dict(cap2a='Neatness comes', cap2b='first', top1='CUSTOM PAINT STUDIO', top2='TAMIYA MINI 4WD').items(): line(k, v)
json.dump(J, open(sys.argv[3], 'w'), separators=(',', ':')); print({k: round(v['w'] / v['cap'], 2) for k, v in J['H'].items()}, {k: v['w'] for k, v in J['T'].items()})
