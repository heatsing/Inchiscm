"""Static area tools. A numeric URL exists only for an explicitly listed example."""
from decimal import Decimal, localcontext, ROUND_HALF_UP
from fractions import Fraction
from functools import lru_cache
from itertools import permutations

from area_units import UNITS, SOURCES
from area_examples import VALUES, ADVICE
from area_scenarios import worked_example, numeric_example

ROOT = '/area-converter'
DEFAULT = ('ft2','m2')
# These complement the directions with dedicated numeric answers.
POPULAR = [*VALUES, ('cm2','mm2'), ('mm2','cm2'), ('mi2','ft2'), ('ft2','mi2'), ('ha','ft2'), ('ft2','ha'),
           ('yd2','ac'), ('ac','yd2'), ('km2','m2'), ('m2','km2'), ('ac','km2'), ('km2','ac')]
TOPIC_LINKS=[(x,'m2') for x in UNITS if x not in {a for a,b in POPULAR}]
FAVORITES=[('ft2','m2','100'),('ft2','m2','1000'),('m2','ft2','100'),('ac','ft2','1'),('ft2','ac','43560'),
           ('ac','ft2','0.25'),('ac','ft2','0.5'),('ha','ac','1'),('mi2','ac','1'),('ha','m2','1'),
           ('yd2','ft2','1'),('in2','cm2','1'),('in2','ft2','144'),('cm2','m2','10000'),('km2','mi2','1')]
STANDARD = ('0.01','0.1','0.5','1','2','5','10','20','50','100','500','1000')


def label(a,b):
    name=UNITS[a].plural
    return f'{name[0].upper()}{name[1:]} to {UNITS[b].plural}'


def route(a,b,value=None):
    src=UNITS[a].slug
    if value is not None:
        if value=='1':
            src=UNITS[a].singular.lower().replace(' ','-')
        src=value.replace('.','-')+'-'+src
    return f'/{src}-to-{UNITS[b].slug}'


def decimal(x):
    return Decimal(x.numerator)/x.denominator


def show(x, digits=10):
    # Use consistent significant digits from subatomic to geographic areas.
    with localcontext() as ctx:
        ctx.prec=digits
        ctx.rounding=ROUND_HALF_UP
        val=+(decimal(x) if isinstance(x,Fraction) else Decimal(x))
    if not val:
        return '0'
    if -6<=val.adjusted()<=11:
        return format(val.normalize(),'f')
    return format(val.normalize(),'e')


def reading(x):
    s=show(x)
    return ('=' if Fraction(s)==x else '≈',s)


def equation(v,a,b):
    sign,result=reading(Fraction(v)*UNITS[a].sqm/UNITS[b].sqm)
    return f'{v} {UNITS[a].symbol} {sign} {result} {UNITS[b].symbol}'


@lru_cache(maxsize=None)
def other_units(a):
    return [(route(a,b),label(a,b)) for b in UNITS if b!=a]


def square_check(sqm):
    """Compare equal-area rectangles without inventing a fixed length for an area."""
    unit,step=('m',1) if sqm>=1 else ('cm',100)
    side=decimal(sqm).sqrt()*step
    long=side*Decimal(2).sqrt()
    return dict(unit=unit,side=show(side,7),perimeter=show(4*side,7),
                width=show(long/2,7),length=show(long,7),around=show(3*long,7))


@lru_cache(maxsize=None)
def direction(a,b):
    pair=(a,b)
    ratio=UNITS[a].sqm/UNITS[b].sqm
    samples=VALUES.get(pair,STANDARD)
    rows=[]
    for v in samples:
        sign,y=reading(Fraction(v)*ratio)
        rows.append((v,sign,y,route(a,b,v) if pair in VALUES else None))
    return dict(src=a,dst=b,name=label(a,b),parent=route(a,b),reverse=route(b,a),
                forward=equation('1',a,b),backward=equation('1',b,a),
                ratio=ratio,rows=rows,advice=ADVICE.get(pair) or worked_example(a,b,show),others=other_units(a),
                sources=list(dict.fromkeys([SOURCES[a],SOURCES[b]])))


def page(a,b,v,kind):
    pair=(a,b)
    src,dst=UNITS[a],UNITS[b]
    info=direction(a,b)
    numeric=kind=='number'
    path=ROOT if kind=='main' else route(a,b,v if numeric else None)
    amount=Fraction(v)
    ratio=info['ratio']
    sign,result=reading(amount*ratio)
    answer=equation(v,a,b)
    if kind=='main':
        title='Area converter'
        seo='Area Converter – Square Feet, Square Meters, Acres and Hectares'
        summary='Select two area units and enter a value in either field.'
        description='Convert between square feet, square meters, acres, hectares and other area units. See both measurements and the side length of an equivalent square.'
    elif numeric:
        title=f'{v} {src.singular if amount==1 else src.plural} to {dst.plural}'
        seo=f'{title} {sign} {result} {dst.symbol}'
        summary=answer
        description=f'{answer}. Compare square and rectangular layouts for this area, check the calculation and convert nearby values.'
    else:
        title=info['name']
        seo=f'{title} converter ({src.symbol} to {dst.symbol})'
        summary=info['forward']
        description=f'{info["forward"]}. Convert {src.plural} to {dst.plural} or work backward. See a worked example and a conversion table.'
    choices=VALUES.get(pair,())
    if kind=='main':
        # Mix surface, lot and map measurements on the general converter only.
        picks=FAVORITES
    else:
        picks=[(a,b,x) for x in choices if not numeric or x!=v][:15]
    if numeric:
        # The closest rows flank this reading. At the ends keep the table full.
        pos=choices.index(v)
        start=max(0,min(pos-3,len(choices)-7))
        rows=info['rows'][start:start+7]
    else:
        rows=info['rows']
    shown={row[3] for row in rows}
    common=[(route(x,y,n),f'{n} {UNITS[x].symbol} to {UNITS[y].symbol}')
            for x,y,n in picks if route(x,y,n) not in shown]
    factor=show(ratio)
    # Use division when the reciprocal is a simpler exact factor.
    if Fraction(factor)!=ratio and Fraction(show(1/ratio))==1/ratio:
        operation='÷ '+show(1/ratio)
    elif Fraction(factor)==ratio:
        operation='× '+factor
    else:
        operation='× ('+str(ratio.numerator)+' ÷ '+str(ratio.denominator)+')'
        if len(operation)>33:
            operation='× '+factor
    extras=[]
    if numeric:
        for k in ('ft2','m2','ac','ha','yd2','cm2'):
            if k not in pair:
                href=route(a,k,v) if v in VALUES.get((a,k),()) else route(a,k)+'#value='+v
                extras.append((href,equation(v,a,k)))
    c={**info,'kind':kind,'value':v,'sign':sign,'result':result,'rows':rows,'common':common,
       'operation':operation, 'formula_sign':'≈' if (operation=='× '+factor and Fraction(factor)!=ratio) else sign,'extras':extras[:3],
       'scenario':numeric_example(a,b,v,show) if numeric else None,
       'shape':square_check(amount*src.sqm) if numeric else None}
    return dict(path=path,section='area',kind='area-result' if numeric else 'tool',title=title,
                summary=summary,description=description,seo=seo,area=c)


def directory(pairs):
    return [(route(a,b),label(a,b)) for a,b in pairs]


def area_pages():
    if set(VALUES)!=set(ADVICE):
        raise ValueError('An area example needs a matching conversion direction.')
    yield page(*DEFAULT,'100','main')
    for a,b in permutations(UNITS,2):
        yield page(a,b,'1','direction')
        for value in VALUES.get((a,b),()):
            yield page(a,b,value,'number')
