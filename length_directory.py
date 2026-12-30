"""Shared popular pairs and source-specific directories of real conversion pages."""
from functools import lru_cache
from decimal import Decimal
import re

from catalog import read, names
from unit_reference import url, SINGULAR, DIRECTORY_PAIRS

SYMBOLS = {
    'cm': 'cm', 'mm': 'mm', 'm': 'm', 'meters': 'm', 'km': 'km',
    'inches': 'in', 'feet': 'ft', 'yards': 'yd', 'miles': 'mi',
}
# The first nine positions mix common and SI units. The next 82 use the
# same order for all sources. Preserve the original homepage spelling.
FIRST = {
    'in': ('m','decimeter','cm','mm','micrometer','nanometer','mi','yd','ft'),
    'km': ('m','decimeter','cm','mm','micrometer','nanometer','yd','ft','in'),
    'm':  ('km','decimeter','mm','micrometer','nanometer','mi','yd','ft','in'),
    'cm': ('m','decimeter','mm','micrometer','nanometer','mi','yd','ft','in'),
    'mm': ('m','km','decimeter','cm','micrometer','nanometer','mi','yd','ft'),
    'ft': ('m','km','decimeter','cm','mm','micrometer','nanometer','yd','in'),
    'yd': ('m','km','decimeter','cm','mm','micrometer','nanometer','ft','in'),
    'mi': ('m','decimeter','cm','mm','micrometer','nanometer','yd','ft','in'),
}

def source_for_page(p):
    if p.get('pair') or p.get('units'):
        return (p.get('pair') or p['units'])[0]
    if p.get('calc'):
        return p['calc'].get('start','ft')
    path=p['path']
    if '-cm-to-inches' in path or path.startswith(('/cm-to-', '/how-to-convert-cm-to-')):
        return 'cm'
    if path.startswith('/mm-to-'):
        return 'mm'
    if path.startswith('/meter-to-'):
        return 'm'
    if p['section']=='height' or path.startswith(('/feet-to-', '/how-to-convert-feet-')):
        return 'ft'
    return 'in'


@lru_cache(maxsize=1)
def _catalog():
    data=read('length_directory')
    popular={}
    for label in data['popular']:
        a,b=label.split(' to ')
        popular[url(SYMBOLS[a], SYMBOLS[b])]=label
    extended={}
    for label,spec in data['inch'].items():
        if spec is None:
            continue
        target=label.split(' to ',1)[1]
        key=re.sub('[^a-z0-9]+','-',target.lower()).strip('-')
        factor=Decimal(spec['factor'])
        if not key or not factor.is_finite() or factor<=0 or not spec['source'].startswith('https://'):
            raise ValueError('Invalid length conversion: '+label)
        extended[key]=(target,dict(key=key,**spec))
    assert len(extended)==85 and len(popular)==38
    return popular,extended


@lru_cache(maxsize=8)
def directory_links(source='in'):
    popular,extended=_catalog()
    unit=SINGULAR[source]
    other=[]
    for k in (*FIRST[source],*(k for k in extended if k not in FIRST[source])):
        if k in names:
            path=url(source,k)
            label=popular.get(path,f'{unit} to {SINGULAR[k]}')
            if source=='km' and k not in ('m','cm'):
                label='Kilometer to '+SINGULAR[k]
            other.append((path,label,None))
        else:
            target,spec=extended[k]
            if source!='in' and k=='nautical-league-international':
                target='Nautical League (int.)'
            other.append((f'/{unit.lower()}-to-{k}',f'{unit} to {target}',spec))
    assert len(other)==len({href for href,_,_ in other})==91
    return list(popular.items()),other


def live_directories():
    # Only the first nine positions and one variant spelling differ. The
    # remaining target paths and names are already in the rendered links.
    return {a:[SINGULAR[a],names[a],[[href,label,spec and spec["key"]] for href,label,spec in directory_links(a)[1][:9]]]
            for a in names}


def direction_pages():
    from length_article import article
    examples=read('length_examples')
    popular,other=directory_links()
    labels=dict(popular)
    labels.update({path:label for path,label,_ in other})
    for (a,b),path in DIRECTORY_PAIRS.items():
        label=labels.get(path,f'{a} to {b}')
        yield path,a,b,article(label,a,b,None,examples[label])
    for a in names:
        for path,label,spec in directory_links(a)[1]:
            if spec:
                yield path,a,'ext',article(label,a,'ext',spec,examples[label] if a=='in' else None)
