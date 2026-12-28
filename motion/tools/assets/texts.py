# Shape every line of text in the film with HarfBuzz and store it as outlines (1 em = 1000 units, y down).
import sys, json, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
fd, out = sys.argv[1:3]
class F:
    def __init__(s, file):
        s.tt = TTFont(f'{fd}/{file}'); s.gs = s.tt.getGlyphSet(); s.upm = s.tt['head'].unitsPerEm; s.k = 1000 / s.upm
        s.hb = hb.Font(hb.Face(open(f'{fd}/{file}', 'rb').read())); s.order = s.tt.getGlyphOrder(); s.cmap = s.tt.getBestCmap()
        s.cap = getattr(s.tt['OS/2'], 'sCapHeight', 700) * s.k
    def line(s, text, ls=0, ws=0):                       # ls: letter spacing, ws: extra word space (em)
        buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(s.hb, buf, {'kern': True, 'liga': ls == 0})
        x = 0; d = []
        for i, p in zip(buf.glyph_infos, buf.glyph_positions):
            pen = SVGPathPen(s.gs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); s.gs[s.order[i.codepoint]].draw(TransformPen(pen, (s.k, 0, 0, -s.k, x + p.x_offset * s.k, -p.y_offset * s.k)))
            d.append(pen.getCommands()); x += p.x_advance * s.k + ls * 1000 + (ws * 1000 if text[i.cluster] == ' ' else 0)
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
fonts = {k: F(v) for k, v in dict(banner='ArchivoBanner.ttf', x8='ArchivoX800.ttf', x6='ArchivoX600.ttf', n6='ArchivoN600.ttf', m5='JBMono500.ttf', m7='JBMono700.ttf', j7='NotoJP700.ttf', j9='NotoJP900.ttf', dela='DelaJP.ttf', a8='ArchivoN800.ttf', k9='NotoJP900k.ttf', s9='NotoSC900.ttf', r9='NotoKR900.ttf').items()}
T = {}
def add(id, f, text, ls=0, ws=0): T[id] = fonts[f].line(text, ls, ws)
for k, v in dict(art='ART IN MOTION', journey='THE JOURNEY', final='THE FINAL TOUCH', create='CREATE BEYOND LIMITS').items(): add(k, 'banner', v, -.03)
for k, v in dict(b_art='BEYOND IMAGINATION, BROUGHT TO LIFE.', b_journey='FROM CONCEPT TO CREATION, FROM VISION TO REALITY', b_final='EVERY DETAIL COMES TOGETHER', b_thanks='THANKS 2026').items(): add(k, 'm7', v, .1)
add('b_jp', 'j7', 'ミニ四駆', .3)
add('studio', 'x8', 'CUSTOM PAINT STUDIO', .04); add('studio2', 'x8', 'TAMIYA MINI 4WD', .04)
for k, v in dict(t_craft='Where precision meets perfection', t_art='Turning every surface into a canvas', t_prec='Nothing overlooked.', t_prec2='Nothing without purpose.', q1='From pre-order', q2='to planning,', q3='from the paint booth', q4='to the final reveal').items(): add(k, 'x8', v, -.01)
for i, s in enumerate(['PRE-ORDER TICKET', 'BODY TYPE', 'QTY', 'PAINT SPEC', 'DEADLINE', 'DUE SOON', 'THIS WEEK', 'NEXT WEEK', 'LATER', 'PREP', 'COLOR', 'DETAIL', 'FINISH', 'DONE · ON THE DATE', 'THE PROCESS', 'STEP']): add('g_' + s.lower().replace(' ', '_').replace('-', '_').replace('·_', ''), 'm7', s, .1)
add('pcs', 'x8', 'PCS', .02); add('total', 'm7', 'TOTAL', .14); add('photos', 'm7', 'PCS PER PHOTO', .1)
add('thanks', 'x8', 'THANKS 2026', .34)
add('prev', 'm7', 'PREVIEW · 12 PHOTOS', .1)
# speech bubbles of the mascot; b = top and bottom of the ink, to centre scripts that have no cap height
def ink(f, text):
    F_ = fonts[f]; ys = []
    for ch in text:
        if ch == ' ': continue
        p = BoundsPen(F_.gs); F_.gs[F_.cmap[ord(ch)]].draw(p); ys += [-p.bounds[3] * F_.k, -p.bounds[1] * F_.k]
    return [round(min(ys), 1), round(max(ys), 1)]
for k, (f, v, ls) in dict(c1=('k9', 'ありがとう', 0), c2=('s9', '谢谢', .02), c3=('r9', '감사합니다', 0), c4=('a8', 'Terima kasih', .008), c5=('a8', 'Hatur nuhun', .008), c6=('a8', 'Thank you', .008), c7=('a8', 'Suwun', .008)).items():
    add(k, f, v, ls, .1)                              # the letters carry an ink outline, which eats into the word space
    if f != 'a8': T[k]['b'] = ink(f, v)
for i in range(1, 8): add(f'n{i}', 'm7', f'{i:02d}', .06)
for id, s in dict(jp1='ミニ四駆', jp2='グレードアップパーツ', jp3='タミヤ', jp4='カスタムペイント').items():
    add(id, 'j9', s, .42); add(id + 'd', 'dela', s, .5); T[id + 'v'] = fonts['dela'].vertical(s, .06)
T['jpv'] = fonts['j7'].vertical('ミニ四駆 — カスタムペイント', .42)
G = {}
for f, chars in dict(n6='0123456789RXm', m7='0123456789', x8='0123456789').items():
    G[f] = {c: fonts[f].line(c) for c in chars}
json.dump(dict(T=T, G=G), open(out, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(T), 'lines', len(open(out).read()) // 1024, 'KB'); print({k: (v['w'], v.get('h')) for k, v in T.items() if k in ('art', 'journey', 'final', 'create', 't_art', 't_prec2', 'b_art', 'b_journey')})
