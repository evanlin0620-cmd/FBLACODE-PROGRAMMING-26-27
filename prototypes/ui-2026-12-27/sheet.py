# PROTOTYPE: py -3 sheet.py out.jpg screen[-size] ... ; one row per screen, columns A C E F G.
import sys
from PIL import Image, ImageDraw
rows = sys.argv[2:]
W, H = 640, 400
s = Image.new('RGB', (W*5+40, (H+22)*len(rows)), '#888')
d = ImageDraw.Draw(s)
for y, r in enumerate(rows):
    name = r if r.rsplit('-',1)[-1] in ('1280','960','dark') else r+'-1280'
    for x, v in enumerate('acefg'):
        im = Image.open(f'shots/{v}/{name}.png').convert('RGB'); im.thumbnail((W, H))
        s.paste(im, (x*(W+10), y*(H+22)+22))
        d.text((x*(W+10)+4, y*(H+22)+6), f'{v.upper()}  {name}', fill='white')
s.save(sys.argv[1], quality=88)
