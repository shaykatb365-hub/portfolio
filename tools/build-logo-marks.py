"""Builds logo-marks.js: animated SVG logo marks for the brand case studies.

Traces each logo out of the case-study slides already in the repo (no new uploads
needed) and splits it into named parts that style.css animates (.lm-* rules).
Dev-only tool: needs `pip install potracer scipy pillow numpy`.
Run:  python3 tools/build-logo-marks.py && node tools/build-work-pages.mjs
"""
import json, os
import numpy as np, potrace
from PIL import Image, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def load(rel, box, up):
    im = Image.open(os.path.join(ROOT, rel)).convert('RGB').crop(box)
    return np.asarray(im.resize((im.width * up, im.height * up), Image.LANCZOS)).astype(int)

def soft(mask, r):
    m = Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))
    return np.asarray(m) > 127

def d(mask, k, turd=12):
    """Trace a boolean mask into SVG path data, scaled by k."""
    if not mask.any(): return ''
    pl = potrace.Bitmap(~mask).trace(turdsize=turd, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=1.0, opticurve=True, opttolerance=0.2)
    f = lambda p: f"{p.x*k:.1f} {p.y*k:.1f}"
    out = []
    for c in pl:
        out.append('M' + f(c.start_point))
        for s in c.segments:
            out.append(('L' + f(s.c) + 'L' + f(s.end_point)) if s.is_corner else ('C' + f(s.c1) + ' ' + f(s.c2) + ' ' + f(s.end_point)))
        out.append('Z')
    return ''.join(out).replace('.0 ', ' ').replace('.0L', 'L').replace('.0C', 'C').replace('.0Z', 'Z')

def comps(mask, min_px=40):
    lab, n = nd.label(mask)
    out = []
    for i, sl in enumerate(nd.find_objects(lab), 1):
        m = lab == i
        px = int(m.sum())
        if px < min_px: continue
        ys, xs = sl
        out.append(dict(m=m, px=px, x0=xs.start, x1=xs.stop, y0=ys.start, y1=ys.stop, cx=(xs.start + xs.stop) / 2, cy=(ys.start + ys.stop) / 2))
    return out

def union(cs, shape):
    m = np.zeros(shape, bool)
    for c in cs: m |= c['m']
    return m

def merge_x(cs, shape, gap=-10**9):
    """Merge a component into its left neighbour when it sits mostly inside its x-range
    (a letter split in two pieces) or closer than `gap` pixels."""
    out = []
    for c in sorted(cs, key=lambda c: c['x0']):
        if out:
            o = out[-1]; w = c['x1'] - c['x0']
            inside = (min(o['x1'], c['x1']) - c['x0']) / max(w, 1) > .7
            if inside or c['x0'] - o['x1'] < gap:
                o['m'] = o['m'] | c['m']; o['x1'] = max(o['x1'], c['x1']); o['px'] += c['px']; o['cx'] = (o['x0'] + o['x1']) / 2
                continue
        out.append(dict(c))
    return out

def path(cls, data, extra=''):
    return f'<path class="{cls}" d="{data}"{extra}/>' if data else ''

marks = {}

# ── Upsilon: gold lotus-star mark (slide 03) + Montserrat logotype as live text ──
up, k = 3, 1 / 3
a = load('assets/upsilon-slides/slide-03.jpg', (600, 890, 1000, 1290), up)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
gold = soft((r > 180) & (g > 110) & (b < 140) & (r - b > 90), 2.2)
pd = d(gold, k)
W = gold.shape[1] * k
marks['upsilon'] = (
    f'<svg class="lm lm-upsilon" viewBox="0 0 {W:.0f} {W*1.62:.0f}" role="img" aria-label="Upsilon Estate Bali logo">'
    f'<g class="lm-u-mark">{path("lm-u-fill", pd)}{path("lm-u-line", pd, " pathLength=\"1\"")}</g>'
    f'<text class="lm-u-word" x="{W/2:.0f}" y="{W*1.33:.0f}" text-anchor="middle">UPSILON</text>'
    f'<text class="lm-u-sub" x="{W/2:.0f}" y="{W*1.53:.0f}" text-anchor="middle">ESTATE BALI</text></svg>')

# ── Forus: colour logo (slide 03, white panel) split into letters, O, LOGISTICS, stripes, bar ──
up, k = 3, 1 / 3
a = load('assets/forus-slides/slide-03.jpg', (750, 370, 1270, 580), up)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
black = soft((r < 90) & (g < 90) & (b < 90), 2)
orange = soft((r > 180) & (g < 170) & (b < 110) & (r - b > 120), 2)
H = a.shape[0]
bl = merge_x([c for c in comps(black, 400) if c['cy'] < H * .6], black.shape)
orc = comps(orange, 200)
top_or = [c for c in orc if c['cy'] < H * .55]
O = max(top_or, key=lambda c: c['px'])
low = [c for c in orc if c['cy'] >= H * .55]
bar = max(low, key=lambda c: c['x1'] - c['x0'])
rest = [c for c in low if c is not bar]
stripes = [c for c in rest if (c['x1'] - c['x0']) < (c['y1'] - c['y0']) * .45 and c['x0'] > O['x1']]
word = [c for c in rest if not any(c is s for s in stripes)]
letters = sorted(bl + [O], key=lambda c: c['x0'])
parts = []
for i, c in enumerate(letters):
    parts.append(path(f'lm-f-l{" lm-f-o" if c is O else ""}', d(c['m'], k), f' style="--i:{i}"'))
parts.append(path('lm-f-word', d(union(word, black.shape), k)))
for i, c in enumerate(sorted(stripes, key=lambda c: c['x0'])):
    parts.append(path('lm-f-stripe', d(c['m'], k), f' style="--i:{i}"'))
parts.append(path('lm-f-bar', d(bar['m'], k)))
Wf, Hf = black.shape[1] * k, H * k
streaks = ''.join(f'<rect class="lm-f-streak" x="0" y="{y:.0f}" width="{Wf*.5:.0f}" height="{h:.1f}" rx="{h/2:.1f}" style="--i:{i}"/>' for i, (y, h) in enumerate([(Hf*.28, 2.2), (Hf*.42, 3.2), (Hf*.56, 1.6)]))
marks['forus'] = f'<svg class="lm lm-forus" viewBox="0 0 {Wf:.0f} {Hf:.0f}" role="img" aria-label="Forus Logistics logo">{streaks}{"".join(parts)}</svg>'

# ── Time For Salad: hourglass S + circular wordmark (slide 05, parent brand) ──
up, k = 3, 1 / 3
a = load('assets/tfs-slides/slide-05.jpg', (340, 300, 660, 630), up)
w = soft(a.mean(2) > 140, 1.6)
Ht, Wt = w.shape
cs = comps(w, 150)
cx, cy = Wt / 2, Ht * .53
glass = max([c for c in cs if abs(c['cx'] - cx) < Wt * .12 and abs(c['cy'] - cy) < Ht * .15], key=lambda c: c['px'])
others = [c for c in cs if c is not glass]
topt = [c for c in others if c['cy'] < glass['y0']]
bott = [c for c in others if c['cy'] > glass['y1']]
gd = d(glass['m'], k)
gx, gy = (glass['x0'] + glass['x1']) / 2 * k, (glass['y0'] + glass['y1']) / 2 * k
marks['tfs'] = (
    f'<svg class="lm lm-tfs" viewBox="0 0 {Wt*k:.0f} {Ht*k:.0f}" role="img" aria-label="Time For Salad logo" style="--ox:{gx:.0f}px;--oy:{gy:.0f}px">'
    f'<g class="lm-t-ring">{path("lm-t-top", d(union(topt, w.shape), k))}{path("lm-t-bot", d(union(bott, w.shape), k))}</g>'
    f'<g class="lm-t-glass">{path("lm-t-fill", gd)}{path("lm-t-line", gd, " pathLength=\"1\"")}</g></svg>')

# ── B.Y.F.N.: white letters, yellow pieces (book, stairs, block, ladder), dots, tagline ──
k = 1 / 2
a = load('assets/byfn-logo/primary.webp', (0, 0, 1400, 582), 1)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
yel = soft((r > 200) & (g > 150) & (b < 90), 1.2)
wh = soft((r > 200) & (g > 200) & (b > 200), 1.2)
H = a.shape[0]
wc = comps(wh, 80); yc = comps(yel, 80)
tag = [c for c in wc if c['cy'] > H * .72]
lets = merge_x([c for c in wc if c['cy'] <= H * .72], wh.shape, 45)
dots = sorted([c for c in yc if c['cy'] > H * .45 and abs((c['x1']-c['x0']) - (c['y1']-c['y0'])) < 12 and (c['x1']-c['x0']) < 90], key=lambda c: c['x0'])
pieces = sorted([c for c in yc if not any(c is x for x in dots) and c['cy'] <= H * .72], key=lambda c: c['x0'])
# Group pieces by the white letter they sit on (nearest letter by x).
def near(c): return min(range(len(lets)), key=lambda i: abs(lets[i]['cx'] - c['cx']))
groups = {}
for c in pieces: groups.setdefault(near(c), []).append(c)
names = ['book', 'stairs', 'block', 'ladder']
parts = []
for i, c in enumerate(lets):
    parts.append(path('lm-b-letter', d(c['m'], k), f' style="--i:{i}"'))
for gi, (li, cs) in enumerate(sorted(groups.items())):
    nm = names[min(gi, 3)]
    parts.append(path(f'lm-b-piece lm-b-{nm}', d(union(cs, yel.shape), k, 6), f' style="--i:{li}"'))
for i, c in enumerate(dots):
    parts.append(path('lm-b-dot', d(c['m'], k), f' style="--i:{i}"'))
parts.append(path('lm-b-tag', d(union(tag, wh.shape), k)))
print('byfn letters', len(lets), 'pieces', {k2: len(v) for k2, v in groups.items()}, 'dots', len(dots), 'tag comps', len(tag))
print('forus letters', len(letters), 'stripes', len(stripes), 'word comps', len(word))
print('tfs top', len(topt), 'bottom', len(bott))
marks['byfn'] = f'<svg class="lm lm-byfn" viewBox="0 0 {1400*k:.0f} {H*k:.0f}" role="img" aria-label="B.Y.F.N. Build Your Future Now logo">{"".join(parts)}</svg>'

js = ('// Generated by tools/build-logo-marks.py: animated logo marks for the brand case studies.\n'
      '// Traced from the case-study slides; style.css (.lm rules) animates the parts.\n'
      'const LOGO_MARKS=' + json.dumps(marks, ensure_ascii=False) + ';\n')
open(os.path.join(ROOT, 'logo-marks.js'), 'w').write(js)
print('logo-marks.js', len(js) // 1024, 'KB')
