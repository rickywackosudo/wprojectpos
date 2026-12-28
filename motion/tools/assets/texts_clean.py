# Lettering of the clean contour style, letter by letter. 1 em = 1000 units, y down.
#   python texts_clean.py <folder with InterTight 600/700/800 as IT6 IT7 IT8 and DMMono 400/500 as DMM4 DMM5> <out.json>
import sys, json, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
class F:
    def __init__(s, file, ls):
        s.tt = TTFont(file); s.gs = s.tt.getGlyphSet(); s.k = 1000 / s.tt['head'].unitsPerEm; s.ls = ls; s.hb = hb.Font(hb.Face(open(file, 'rb').read())); s.order = s.tt.getGlyphOrder(); s.cap = s.tt['OS/2'].sCapHeight * s.k
    def line(s, text):
        b = hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(s.hb, b, {'kern': True, 'liga': False}); x = 0; out = []
        for i, p in zip(b.glyph_infos, b.glyph_positions):
            pen = SVGPathPen(s.gs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); s.gs[s.order[i.codepoint]].draw(TransformPen(pen, (s.k, 0, 0, -s.k, 0, 0))); a = p.x_advance * s.k
            if pen.getCommands(): out.append(dict(d=pen.getCommands(), x=round(x, 1), a=round(a, 1)))
            x += a + s.ls * 1000
        return dict(w=round(x - s.ls * 1000, 1), cap=round(s.cap, 1), g=out)
D = sys.argv[1] + '/'; f8, f7, f6, m4, m5 = F(D + 'IT8.ttf', -.042), F(D + 'IT7.ttf', -.02), F(D + 'IT6.ttf', -.022), F(D + 'DMM4.ttf', 0), F(D + 'DMM5.ttf', 0); T = {}
for k, (f, v) in dict(one=(f8, 'ONE YEAR,'), two=(f8, 'COUNTLESS'), three=(f8, 'CREATIONS'), the=(f8, 'THE'), craft=(f8, 'CRAFT'), art=(F(D + 'IT8.ttf', -.012), 'ART IN MOTION'), cap2=(f6, 'Neatness comes first'), top1=(f7, 'Custom paint studio'), top2=(m4, 'Tamiya Mini 4WD'), n2=(f7, '02')).items(): T[k] = f.line(v)
for v in (60, 80, 100, 120, 150, 200, 300, 500): T[f'R{v}'] = m5.line(f'R{v}')
json.dump(T, open(sys.argv[2], 'w'), separators=(',', ':')); print({k: round(v['w'] / v['cap'], 2) for k, v in T.items()})
