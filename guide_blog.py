"""Build the editorial index and connect worked examples to the existing tools."""
from decimal import Decimal as D
from fractions import Fraction
from math import ceil, hypot
import re

from art import size_figure
from guide_length import NOTES as LENGTH
from guide_sizes import NOTES as SIZES

POSTS = {**LENGTH, **SIZES}
FEATURE = '/how-to-convert-cm-to-inches'
TOPICS = {
    'length': 'Length and units', 'fractions': 'Rulers and fractions',
    'height': 'Height', 'screens': 'Screens and monitors', 'dimensions': 'Product dimensions',
}
# Starting values correspond to the example or a table in that particular guide.
MEASURES = {
    '/how-to-convert-cm-to-inches': ('cm','in',50),
    '/how-to-convert-inches-to-cm': ('in','cm',22.75),
    '/metric-vs-imperial-length': ('yd','m',2.5),
    '/how-to-round-measurements': ('in','mm',8.37),
    '/measurement-accuracy-vs-precision': ('in','mm',2),
    '/common-length-conversion-formulas': ('ft','mm',6.5),
    '/inch-vs-cm': ('in','cm',4),
    '/how-to-measure-inches-without-a-ruler': ('in','cm',5.5),
    '/how-to-read-a-ruler': ('in','mm',3.6875),
    '/how-to-read-a-tape-measure': ('in','cm',41.25),
    '/how-to-convert-decimal-inches-to-fractions': ('in','mm',6.375),
}
HEIGHTS = {
    '/how-to-convert-feet-and-inches-to-cm': ('175.895','ft'),
    '/how-to-convert-cm-to-feet-and-inches': ('163','cm'),
    '/height-conversion-guide': ('163.83','ft'),
}
DIMENSIONS = {
    '/how-to-measure-product-dimensions': ('in',[18,14,12]),
    '/length-width-height-order': ('cm',[75,32,180]),
    '/desk-dimensions-in-cm-and-inches': ('in',[42,24,30]),
    '/frame-opening-vs-photo-size': ('in',[5,7]),
    '/how-to-measure-a-box-for-shipping': ('in',[12,9,6.75]),
    '/box-interior-vs-exterior-dimensions': ('cm',[24,16,12]),
    '/common-product-dimensions-in-cm': ('in',[15.5,9,3]),
}
SCREENS = {
    '/how-to-measure-screen-size': (24,'16:9'),
    '/dual-monitor-desk-space': (27,'16:9'),
    '/screen-size-vs-width-height': (15,'4:3'),
    '/tv-size-in-cm': (42,'16:9'),
    '/laptop-screen-size-in-cm': (15,'3:2'),
}

def cm_table(pages):
    # Round once from the exact rational length. Carry a full inch into the next foot.
    rows=[]
    for cm in range(45,56):
        path=f'/{cm}-cm-in-inches'
        inches=Fraction(cm*50,127)
        feet,rem=divmod(round(100*inches),1200)
        whole,ticks=divmod(round(16*inches),16)
        mark=str(whole)+(f' {Fraction(ticks,16)}' if ticks else '')
        rows.append((path if path in pages else '',cm,f'{float(inches):.2f}',f'{feet} ft {rem/100:.2f} in',mark))
    return rows

def prepare(pages, factors, names, number):
    posts={u:r for u,r in pages.items() if r['kind']=='guide'}
    if posts.keys()!=POSTS.keys():
        raise ValueError(f'Missing or stale article data: {posts.keys() ^ POSTS.keys()}')
    for path,post in posts.items():
        data=POSTS[path]
        text=' '.join([post['summary'],re.sub('<[^>]*>',' ',post['body']), *data['example'],
                       *(' '.join(item) for item in data['faq'])])
        post.update(story=data,topic=TOPICS[post['section']],minutes=ceil(len(text.split())/220))
        if path==FEATURE:
            post['nearby_cm']=cm_table(pages)
        if path in MEASURES:
            src,dst,v=MEASURES[path]
            factor=factors[src]/factors[dst]
            post['calc']=dict(value=str(v),start=src,src=names[src].lower(),factor=number(factor,15),
                              target=names[dst],unit=dst,out=number(D(str(v))*factor))
        elif path in HEIGHTS:
            cm,mode=HEIGHTS[path]
            ft,rem=divmod(D(cm)/D('2.54'),12)
            post['calc']=dict(feet=int(ft),inches=number(rem,5),out=cm,mode=mode,
                              value=number(D(cm)/D('2.54')),unit='cm',factor='2.54')
        elif path in DIMENSIONS:
            unit,values=DIMENSIONS[path]
            sides=[v*2.54 for v in values] if unit=='in' else [v/2.54 for v in values]
            post['preset']=dict(unit=unit,values=values,figure=size_figure(sides,'cm' if unit=='in' else 'in'))
        elif path in SCREENS:
            diag,ratio=SCREENS[path]
            a,b=map(int,ratio.split(':'))
            sides=[diag*2.54*x/hypot(a,b) for x in (a,b)]
            post['preset']=dict(mode='size',diag=diag,ratio=ratio,figure=size_figure(sides,screen=True))
        if ('calc' in post)==('preset' in post):
            raise ValueError(f'Expected one calculator for {path}')
    # Keep individual article URLs stable. Only the archive changes its address.
    groups=[]
    for key,label in TOPICS.items():
        cards=[p for u,p in posts.items() if p['section']==key and u!=FEATURE]
        groups.append((key,label,cards))
    return dict(lead=posts[FEATURE],groups=groups)
