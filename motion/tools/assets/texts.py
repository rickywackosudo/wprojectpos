# Shape every line of text in the film with HarfBuzz and store it as outlines (1 em = 1000 units, y down).
import sys, json, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
fd, out = sys.argv[1:3]
class F:
    def __init__(s, file):
        s.tt = TTFont(f'{fd}/{file}'); s.gs = s.tt.getGlyphSet(); s.upm = s.tt['head'].unitsPerEm; s.k = 1000 / s.upm
        s.hb = hb.Font(hb.Face(open(f'{fd}/{file}', 'rb').read())); s.order = s.tt.getGlyphOrder(); s.cmap = s.tt.getBestCmap()
        s.cap = getattr(s.tt['OS/2'], 'sCapHeight', 700) * s.k
    def line(s, text, ls=0):
        buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(s.hb, buf, {'kern': True, 'liga': ls == 0})
        x = 0; d = []
        for i, p in zip(buf.glyph_infos, buf.glyph_positions):
            pen = SVGPathPen(s.gs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); s.gs[s.order[i.codepoint]].draw(TransformPen(pen, (s.k, 0, 0, -s.k, x + p.x_offset * s.k, -p.y_offset * s.k)))
            d.append(pen.getCommands()); x += p.x_advance * s.k + ls * 1000
        return dict(d=''.join(d), w=round(x - ls * 1000, 1), cap=round(s.cap, 1))
    def vertical(s, text, ls=0):
        # upright glyphs stacked downwards; the long dash turns into a vertical bar
        y = 0; d = []
        for ch in text:
            g = s.cmap[ord(ch)]; adv = s.tt['hmtx'][g][0] * s.k; pen = SVGPathPen(s.gs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
            if ch in '—ー－': T = (0, s.k, s.k, 0, -380 * 0 - 380 + 0, y)        # rotate 90 degrees around the cell
            else: T = (s.k, 0, 0, -s.k, -adv / 2, y + 880)
            if ch in '—ー－': T = (0, s.k, s.k, 0, -380, y)
            s.gs[g].draw(TransformPen(pen, T)); d.append(pen.getCommands()); y += (1000 if ch != ' ' else 500) + ls * 1000
        return dict(d=''.join(d), h=round(y - ls * 1000, 1), w=1000)
fonts = {k: F(v) for k, v in dict(banner='ArchivoBanner.ttf', x8='ArchivoX800.ttf', x6='ArchivoX600.ttf', n6='ArchivoN600.ttf', m5='JBMono500.ttf', m7='JBMono700.ttf', j7='NotoJP700.ttf', j9='NotoJP900.ttf', dela='DelaJP.ttf').items()}
T = {}
def add(id, f, text, ls=0): T[id] = fonts[f].line(text, ls)
add('art', 'banner', 'ART IN MOTION', -.03); add('result', 'banner', 'THE RESULT', -.03)
add('b_cp', 'm5', 'CUSTOM PAINT', .14); add('b_po', 'm5', 'PRE-ORDER', .14); add('b_jp', 'j7', 'ミニ四駆', .3)
add('studio', 'x8', 'CUSTOM PAINT STUDIO', .04); add('studio2', 'x8', 'TAMIYA MINI 4WD', .04)
add('t_craft', 'x8', 'Neatness comes first', -.01); add('t_art', 'x8', 'Every body is a blank canvas', -.01); add('t_prec', 'x8', 'Every detail has a purpose', -.01)
add('p1', 'x6', 'From an idea to a finished body.', 0); add('p2', 'x6', 'Every order goes through', 0); add('p3', 'x6', 'the same four steps.', 0)
for i, s in enumerate(['PRE-ORDER TICKET', 'BODY TYPE', 'QTY', 'PAINT SPEC', 'DEADLINE', 'DUE SOON', 'THIS WEEK', 'NEXT WEEK', 'LATER', 'PREP', 'COLOR', 'DETAIL', 'FINISH', 'DONE · ON THE DATE', 'THE PROCESS', 'STEP']): add('g_' + s.lower().replace(' ', '_').replace('-', '_').replace('·_', ''), 'm7', s, .1)
add('pcs', 'x8', 'PCS', .02); add('total', 'm7', 'TOTAL', .14); add('photos', 'm7', 'PCS PER PHOTO', .1)
add('thanks', 'x8', 'THANKS 2026', .34)
add('prev', 'm7', 'PREVIEW · 12 PHOTOS', .1)
for i in range(1, 8): add(f'n{i}', 'm7', f'{i:02d}', .06)
for id, s in dict(jp1='ミニ四駆', jp2='グレードアップパーツ', jp3='タミヤ', jp4='カスタムペイント').items():
    add(id, 'j9', s, .42); add(id + 'd', 'dela', s, .5); T[id + 'v'] = fonts['dela'].vertical(s, .06)
T['jpv'] = fonts['j7'].vertical('ミニ四駆 — カスタムペイント', .42)
G = {}
for f, chars in dict(n6='0123456789RXm', m7='0123456789', x8='0123456789').items():
    G[f] = {c: fonts[f].line(c) for c in chars}
json.dump(dict(T=T, G=G), open(out, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(T), 'lines', len(open(out).read()) // 1024, 'KB'); print({k: (v['w'], v.get('h')) for k, v in T.items() if k in ('art', 'result', 'jpv', 'jp1v', 't_art', 'thanks')})
