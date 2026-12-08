# /tmp/wqbake의 그림들을 잘라 한 장(atlas.webp)으로 묶고 위치·바닥점·크기 비율을 art.json에 적어요.
import json, os
from PIL import Image
import sys
SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/wqbake'; OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')
meta = json.load(open(f'{SRC}/meta.json')); items = []
for n, m in meta.items():
    im = Image.open(f'{SRC}/{n}.png').convert('RGBA'); bb = im.getbbox(); im = im.crop(bb)
    items.append((n, im, m, bb))
items.sort(key=lambda t: -t[1].size[1])
W = 1024; x = y = rowh = 0; pos = {}
for n, im, m, bb in items:
    w, h = im.size
    if x + w > W: x = 0; y += rowh + 2; rowh = 0
    pos[n] = (x, y); x += w + 2; rowh = max(rowh, h)
atlas = Image.new('RGBA', (W, y + rowh)); out = {}
for n, im, m, bb in items:
    px, py = pos[n]; atlas.paste(im, (px, py))
    out[n] = [px, py, im.size[0], im.size[1], round(m['gx'] - bb[0], 1), round(m['gy'] - bb[1], 1), round(m['ppu'], 2)]
os.makedirs(OUT, exist_ok=True)
atlas.save(f'{OUT}/atlas.webp', 'WEBP', quality=92, method=6, alpha_quality=100)
json.dump(out, open(f'{OUT}/art.json', 'w'), separators=(',', ':'))
print(atlas.size, os.path.getsize(f'{OUT}/atlas.webp'))
