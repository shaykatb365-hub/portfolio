"""Writes tools/image-sizes.json (width/height of every case-study image) so the
generated pages can set width/height and not jump while loading.
Run before tools/build-work-pages.mjs when slides change:  python3 tools/image-sizes.py"""
import glob, json, os
from PIL import Image
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
pats = ['assets/*-slides/*', 'assets/*-compare/*', 'assets/vixii-popup/*.png', 'thumbs/*.jpg', 'thumbs/og/*']
sizes = {}
for p in pats:
    for f in sorted(glob.glob(p)):
        try: sizes[f] = list(Image.open(f).size)
        except Exception: pass
json.dump(sizes, open('tools/image-sizes.json', 'w'), separators=(',', ':'))
print(len(sizes), 'images')
