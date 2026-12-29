# PROTOTYPE: py -3 sheet2.py <variant> out.jpg screen-size ... ; two columns, one variant.
import sys
from PIL import Image
v,out,*n=sys.argv[1:]
s=Image.new('RGB',(1810,570*((len(n)+1)//2)),'#888')
for i,x in enumerate(n):
    im=Image.open(f'shots/{v}/{x}.png').convert('RGB');im.thumbnail((900,565));s.paste(im,(i%2*910,i//2*570))
s.save(out,quality=88)
