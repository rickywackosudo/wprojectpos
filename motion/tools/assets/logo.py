# Brand logo and lettering from the studio page: keep the exact shapes, save as SVG for the film.
import re, sys, json
html = open(sys.argv[1], encoding='utf8').read(); css = open(sys.argv[2], encoding='utf8').read(); out = sys.argv[3]
m = re.search(r'<symbol id="wlogo" viewBox="([^"]+)">(.*?)</symbol>', html, re.S); inner = m.group(2)
print('fills', sorted(set(re.findall(r'fill="([^"]+)"', inner)))); print(re.findall(r'\.lg-back\{[^}]*\}', css), re.findall(r'<path class="lg-back"[^>]{0,60}', inner))
vb = m.group(1); inner = inner.replace('class="lg-back"', 'fill="#fff"') if 'fill=' not in re.search(r'<path class="lg-back"[^>]*>', inner).group(0).split(' d=')[0] else inner
# the circle closes a pinhole that the tracing left in the blue ring
open(f'{out}/logo.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="1919.6" height="1695.6">{inner}<circle cx="351" cy="458.9" r="1.6" fill="#074D96"/></svg>')
h1 = re.search(r'<h1 class="hero-type".*?</h1>', html, re.S).group(0); L = []
for ln, body in re.findall(r'<span class="cbl-line (l\d)">(.*?)</span>', h1, re.S):
    for vb, st, d in re.findall(r'<svg class="ch" viewBox="([^"]+)" style="([^"]+)"><path d="([^"]+)"', body):
        s = {k: float(v) for k, v in re.findall(r'(left|top|width|height):(-?[\d.]+)%', st)}; L.append(dict(line=ln, vb=[float(v) for v in vb.split()], d=d, **s))
json.dump(L, open(f'{out}/cbl.json', 'w')); print(len(L), 'letters', L[0]['line'], [round(L[0][k], 2) for k in ('left', 'top', 'width', 'height')])
