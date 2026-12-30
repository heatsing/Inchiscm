"""Static conversion articles, plus compact data for the eight-unit selector."""
from decimal import Decimal as D
from catalog import factors, names, number, pairs, read

SINGULAR = dict(zip(names, ('Inch','Centimeter','Millimeter','Foot','Meter','Yard','Kilometer','Mile')))
PROFILES = read('unit_profiles')
CONTEXT = read('context_profiles')
# Reuse the original dedicated routes for pairs in the two curated lists.
DIRECTORY_PAIRS={
    ('km','mi'):'/km-to-miles',('mi','km'):'/miles-to-km',
    ('m','yd'):'/meters-to-yards',('yd','m'):'/yards-to-meters',
}
for a,b in [('cm','km'),('mm','ft'),('m','mi'),('ft','mi'),('yd','ft'),
            ('in','m'),('mm','m'),('km','m'),('in','yd'),('yd','mi')]:
    for x,y in ((a,b),(b,a)):
        DIRECTORY_PAIRS[x,y]=f'/{SINGULAR[x].lower()}-to-{SINGULAR[y].lower()}'
DIRECTORY_PAIRS['in','mi']='/inch-to-mile'
# Fill out the remaining 17 legacy directions without changing established slugs.
for a in names:
    for b in names:
        if a==b or (a,b) in pairs.values() or {a,b}=={'cm','ft'}:
            continue
        DIRECTORY_PAIRS.setdefault((a,b),f'/{SINGULAR[a].lower()}-to-{SINGULAR[b].lower()}')
POPULAR = [('cm','in'),('in','cm'),('mm','in'),('in','mm'),('m','ft'),('ft','m'),
           ('km','mi'),('mi','km'),('cm','ft'),('ft','cm'),('in','ft'),('ft','in'),
           ('m','yd'),('yd','m'),('mm','cm'),('cm','mm'),('m','cm'),('cm','m')]
VALUES = ['0.01','0.1','1','2','3','5','10','20','24','50','100','1000']

def url(a,b):
    if (a,b) in DIRECTORY_PAIRS: return DIRECTORY_PAIRS[a,b]
    if (a,b)==('ft','cm'): return '/feet-to-cm'
    if (a,b)==('cm','ft'): return '/cm-to-feet-and-inches'
    if (a,b) in pairs.values(): return next(k for k,pair in pairs.items() if pair==(a,b))
    raise ValueError(f'Unknown conversion: {a} to {b}')

def choice(a,b):
    label='centimeters to feet and inches' if (a,b)==('cm','ft') else f'{names[a].lower()} to {names[b].lower()}'
    return [url(a,b), label]

def group(a,b):
    popular=[choice(x,y) for x,y in POPULAR if x!=a]
    others=[choice(a,y) for y in names if y not in (a,b)]
    return dict(popular=popular,others=others,more_title=f'Convert {names[a]} to Other Length Units')

def reading(x,a,b):
    true=D(x)*factors[a]/factors[b]
    # Preserve small exact metric equivalents, and flag repeating values.
    val=number(true,10)
    return ('≈ ' if D(val)!=true else '')+val

def reference(p):
    path=p['path']
    if 'pair' in p:
        a,b=p['pair']
        profiles=[dict(name=SINGULAR[u],**PROFILES[path][u]) for u in (a,b)]
        return dict(profiles=profiles,heading=f'{SINGULAR[a]} to {SINGULAR[b]} Conversion Table',
                    how=f'How to Convert {names[a]} to {names[b]}',
                    headings=[SINGULAR[u]+' ['+u+']' for u in (a,b)],
                    values=[[x,reading(x,a,b)] for x in VALUES],
                    forward=reading(1,a,b),reverse=reading(1,b,a),**group(a,b))
    if 'calc' in p:
        if p['section']=='height':
            return dict(profiles=[],**group('ft','cm'))
        b=p['calc']['unit']
        a=p['calc']['start']
        val=D(p['calc']['value'])
        # A half-step can require an extra digit (5/128 inch = 0.0390625).
        samples=[(format(x.normalize(),'f'),reading(x,a,b)) for x in (val/2,val,val*2)]
        return dict(profiles=[],samples=samples,start=a,end=b,origin=url(a,b),
                    labels=[SINGULAR[a],SINGULAR[b]],**group(a,b))
    if path in CONTEXT:
        a,b={
            '/height-converter':('ft','cm'),'/feet-to-cm':('ft','cm'),
            '/cm-to-feet-and-inches':('cm','ft'),'/cm-to-inches-dimensions':('cm','in'),
            '/inches-to-cm-dimensions':('in','cm')
        }.get(path,('in','cm'))
        return dict(profiles=CONTEXT[path],**group(a,b))
    return None

def live_reference():
    # Default page content is rendered directly in HTML. Only manual unit
    # changes need these reusable descriptions.
    profiles={a:dict(name=SINGULAR[a],**next(rec[a] for rec in PROFILES.values() if a in rec))
              for a in names if a!='mi'}
    profiles['mi']=dict(name='Mile',
        definition='A mile (mi) is 5,280 feet, or exactly 1,609.344 meters.',
        history='The name comes from the Roman measure of a thousand paces. The English statute mile grew to eight furlongs of 660 feet each.',
        use='Road signs in the United States show distances in miles. A quarter mile on a route covers 440 yards.')
    return dict(profiles=profiles,inchKm=PROFILES['/inches-to-kilometers'],
                values=VALUES)
