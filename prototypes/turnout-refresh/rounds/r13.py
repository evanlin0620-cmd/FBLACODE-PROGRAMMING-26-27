# Draws the three concepts as filled outlines. Run: uv run --with fonttools,brotli,shapely build.py <version>
import sys, math
from pathlib import Path
from shapely.geometry import LineString, Point, box
from shapely.affinity import rotate, translate, scale
from shapely.ops import unary_union
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
L = Path(__file__).parent; v = sys.argv[1]; out = L/v; out.mkdir(exist_ok=True)
INK, GREEN = '#1f1b16', '#1d6a42'
def d(g):
    gs = g.geoms if hasattr(g,'geoms') else [g]
    r=lambda ring:'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in list(ring.coords)[:-1])+'Z'
    return ''.join(r(p.exterior)+''.join(r(i) for i in p.interiors) for p in gs)
def path(g,c): return f'<path fill="{c}" fill-rule="evenodd" d="{d(g)}"/>'
def line(pts,w,cap='round'): return LineString(pts).buffer(w/2, quad_segs=24, cap_style=cap, join_style='round')
def quad(a,b,c,n=60): return [((1-t)**2*a[0]+2*t*(1-t)*b[0]+t*t*c[0],(1-t)**2*a[1]+2*t*(1-t)*b[1]+t*t*c[1]) for t in (i/n for i in range(n+1))]
def arc(cx,cy,r,a,b,n=60): return [(cx+r*math.cos(math.radians(a+(b-a)*i/n)),cy+r*math.sin(math.radians(a+(b-a)*i/n))) for i in range(n+1)]

def now():
    p=[(30,181),(226,75)]
    return unary_union([box(x,44,x+28,212).buffer(-3).buffer(3) for x in (45,91,137,183)]).difference(line(p,40)), line(p,24)
def tally():
    bars = unary_union([line([(x,t+15),(x,b-15)],30) for x,t,b in ((53,48,228),(103,28,228),(153,46,228),(203,20,228))])
    pts = quad((25,153),(128,141),(231,78))
    return bars.difference(LineString(pts).buffer(32,quad_segs=24)), line(pts,32)
def chair():
    from shapely.geometry import Polygon
    frame = line([(54,34),(162.5,222)],30)
    seat = line([(130,122),(206,122)],34).difference(frame.buffer(12))
    leg = line([(134,173),(70,222)],30)
    return frame.union(leg), seat

def small():
    bars = unary_union([box(x,t,x+32,224).buffer(-6).buffer(6) for x,t in ((32,48),(80,16),(128,48),(176,16))])
    pts=quad((24,152),(124,140),(224,96))
    return bars.difference(LineString(pts).buffer(32)), line(pts,32)
def sticker():
    rr = lambda x0,y0,x1,y1,r: box(x0+r,y0+r,x1-r,y1-r).buffer(r,quad_segs=24)
    tag = rr(28,28,228,228,38)
    T = unary_union([rr(48,64,208,110,10), rr(98,80,146,204,10)])
    t = lambda g: rotate(g,-8,origin=(128,128))
    from shapely.geometry import Polygon
    keep = Polygon([(0,0),(256,0),(256,132),(132,256),(0,256)])
    fold = Polygon([(228,168),(168,168),(168,228)]).buffer(-7).buffer(7,quad_segs=24)
    return t(fold), t(tag.intersection(keep).difference(fold.buffer(11)).buffer(-5).buffer(5,quad_segs=24).difference(T))
def svg(name,w,body,h=256): (out/name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h}">{body}</svg>',encoding='utf8')

f = TTFont(Path(__file__).resolve().parents[3]/'app/node_modules/@fontsource/allo/files/allo-latin-500-normal.woff')
gs, cm = f.getGlyphSet(), f.getBestCmap()
def word(text,x,base,size,flip=False,track=0):
    s=size/f['head'].unitsPerEm; o=''
    for i,ch in enumerate(text):
        g=cm[ord(ch)]; adv=f['hmtx'][g][0]*s; c=INK; t=(s,0,0,-s,x,base)
        if flip and ch=='n':  # the u, turned round about the middle of its x-height
            u=cm[ord('u')]; adv=f['hmtx'][u][0]*s; xh=f['OS/2'].sxHeight*s; t=(-s,0,0,s,x+adv,base-xh); g=u; c=GREEN
        p=SVGPathPen(gs, ntos=lambda n:f'{n:.1f}'); gs[g].draw(TransformPen(p,t)); o+=f'<path fill="{c}" d="{p.getCommands()}"/>'; x+=adv+track
    return o,x
for n,(ink,green) in dict(now=now(),a=tally(),b=chair(),c=sticker(),small=small()).items():
    body=(path(ink,INK) if not ink.is_empty else '')+path(green,GREEN); svg(f'{n}.svg',256,body)
    svg(f'{n}-mono.svg',256,(path(ink,'#000') if not ink.is_empty else '')+path(green,'#000'))
    if True: o,x=word('Turnout',290,190,190,track=-1); svg(f'{n}-lockup.svg',x+10,body+o)
    else: o,x=word('turnout',10,190,230,flip=True); svg('c-lockup.svg',x+10,o)
