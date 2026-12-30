"""Only explicitly selected measurements get files. The step grid drives links, never generation."""
from bisect import bisect_left, bisect_right
from decimal import Decimal as D
from pathlib import Path
import json
import re

RULES=json.loads((Path(__file__).parent/'data/measurement_routes.json').read_text(),parse_float=D,parse_int=D)
DIRECTION={'cm':'/cm-to-inches','in':'/inches-to-cm'}
TARGET={'cm':'in','in':'cm'}

def fmt(n):
    return format(n,'f').rstrip('0').rstrip('.') if n%1 else str(int(n))

def index_legacy(paths):
    routes={'cm':{},'in':{}}
    for path in paths:
        m=re.fullmatch(r'/(\d+(?:-\d+)?)-(cm-in-inches|inch(?:es)?-in-cm)',path)
        if m:
            src='cm' if m[2].startswith('cm') else 'in'
            value=D(m[1].replace('-','.'))
            if value in routes[src]:
                raise ValueError(f'Conflicting result paths for {value} {src}')
            routes[src][value]=path
    return routes

def select(routes,protected,other=()):
    anchors={}; extras=set()
    for src,spec in RULES.items():
        anchors[src]={n:routes[src][n] for n in spec['featured']}
        extras.update(routes[src][n] for n in spec['extraResults'])
    baseline=set(protected)|set(other)|{p for d in anchors.values() for p in d.values()}
    chosen={v for group in routes.values() for v in group.values() if v in baseline|extras}
    return anchors,chosen,extras-baseline

def grid(src):
    values=[]
    for start,stop,step in RULES[src]['ranges']:
        if step<=0 or start>stop or (stop-start)%step:
            raise ValueError('Inconsistent step range')
        values.extend(start+step*i for i in range(int((stop-start)/step)+1))
    if sorted(set(values))!=values:
        raise ValueError('Overlapping step ranges')
    return values

GRIDS={src:grid(src) for src in RULES}

def neighbors(src,n):
    values=GRIDS[src];k=int(RULES[src]['perSide'])
    if not values[0]<=n<=values[-1]:
        return [],[]
    left=bisect_left(values,n); right=bisect_right(values,n)
    return values[max(0,left-k):left],values[right:right+k]

def destination(routes,chosen,src,x):
    path=routes[src].get(x)
    return path if path in chosen else f'{DIRECTION[src]}#value={fmt(x)}'

SITEMAP_INDEX='sitemap-index.xml'
SITEMAP_FILES={key:f'sitemap-{key}.xml' for key in
               ('tools','length','height','screen','dimensions','fractions','area','guides','charts')}
SITEMAP_FILES['site']='sitemap.xml'

def sitemap_bucket(r):
    """Group calculators together and file result pages under their navigation topic."""
    kind=r['kind']
    if r.get('sitemap') is False or kind=='error':
        return None
    if kind=='area-result':return 'area'
    if kind in ('detail','size'):
        return 'screen' if r['section']=='screens' else r['section']
    if kind=='hub':
        return r['section'] if r['section'] in ('guides','charts') else 'tools'
    if r.get('extra')=='game' or r['path']=='/game':
        return 'site'
    return {'home':'tools','tool':'tools','chart':'charts','guide':'guides',
            'policy':'site','index':'site'}[kind]
