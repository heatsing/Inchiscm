"""Generate other length and fractional results only for the reviewed URLs."""
from collections import defaultdict
from decimal import Decimal as D, ROUND_HALF_UP
from fractions import Fraction
import re
from result_math import ruler_section, tape_precision

# Direction, existing calculator, and existing chart. A fraction can have a
# different public spelling from the decimal entered in the calculation field.
PARENTS = {
    ('mm','in'): ('/mm-to-inches','/mm-to-inch-chart'),
    ('in','mm'): ('/inches-to-mm','/inch-to-mm-chart'),
    ('in','cm'): ('/inches-to-cm','/inch-to-cm-chart'),
    ('ft','cm'): ('/feet-to-cm','/feet-to-meter-chart'),
    ('m','ft'): ('/meters-to-feet','/meter-to-feet-chart'),
}
UNITS = {'inch':'in','inches':'in','mm':'mm','meter':'m','meters':'m','feet':'ft','foot':'ft',
         'cm':'cm'}
SYMBOL_NAME = {'mm':'millimeters','in':'inches','ft':'feet','cm':'centimeters','m':'meters'}


def parse_result(path):
    frac = re.fullmatch(r'/fraction-(\d+)-(\d+)-inch-to-(cm|mm)',path)
    if frac:
        num, den = int(frac[1]), int(frac[2])
        return 'in',frac[3],D(num)/den, Fraction(num,den)
    item = re.fullmatch(r'/(\d+(?:-\d+)?)-(mm|inch|inches|foot|feet|meters?)-(?:in|to)-(inches|mm|cm|feet)',path)
    if item:
        return UNITS[item[2]],UNITS[item[3]],D(item[1].replace('-','.')), None
    raise ValueError('Unrecognized measurement '+path)


def fraction_drawing(f):
    """A one-inch ruler at the smallest useful graduation, with a highlighted tick."""
    steps=max(16,f.denominator)
    pos=24+int(512*f)
    lines=[]
    for i in range(steps+1):
        x=24+i*512//steps
        h=38 if i%(steps//2)==0 else 28 if i%(steps//4)==0 else 21 if i%(steps//8)==0 else 15 if i%(steps//16)==0 else 9
        lines.append(f'M{x} 51v{h}')
    tx=max(52,min(508,pos))
    return (f'<svg class="diagram" role="img" aria-label="One inch divided into {steps} parts, with {f} inch marked" viewBox="0 0 560 134">'
            '<rect x="8" y="51" width="544" height="76" rx="6" fill="#edf7f1"/>'
            f'<path d="{"".join(lines)}" stroke="#406457" stroke-width="1.6"/>'
            f'<path d="M{pos} 45v48" stroke="#b64d14" stroke-width="4"/><path d="M{pos-7} 35h14l-7 10z" fill="#b64d14"/>'
            f'<text x="{tx}" y="27" text-anchor="middle" font-size="23" font-weight="700" fill="#974012">{f}″</text>'
            '<g font-size="20" fill="#114934" text-anchor="middle"><text x="24" y="115">0</text>'
            '<text x="152" y="115">¼</text><text x="280" y="115">½</text>'
            '<text x="408" y="115">¾</text><text x="536" y="115">1″</text></g></svg>')


def _fraction_position(frac):
    """Locate a reduced ruler fraction relative to marks on the next coarser scale."""
    if frac == Fraction(1, 2):
        return 'The long middle line splits the inch into two equal spans. It is four sixteenths past the 1/4″ line.'
    step = Fraction(1, frac.denominator)
    low, high = frac - step, frac + step
    if low == 0:
        return f'Find the {high}″ line first. The {frac}″ mark is halfway from zero to that line.'
    if high == 1:
        return f'Work back from the 1″ line by {step}″. The mark is halfway between {low}″ and 1″.'
    if frac.denominator == 64:
        return (f'Find the {low}″ line and move one 1/64″ division to its right. '
                f'On a 1/32″ ruler, this point falls between {low}″ and {high}″, exactly halfway.')
    if frac.denominator > 16:
        return (f'On a ruler marked in {step * 2}″ steps, find {low}″ and {high}″. '
                f'The midpoint is {frac}″. A ruler with {step}″ divisions shows it directly.')
    if frac > Fraction(1, 2):
        return (f'Start at the {high}″ line and step back {step}″ toward zero. '
                f'That puts {frac}″ halfway between {low}″ and {high}″.')
    return f'Find the two longer lines at {low}″ and {high}″. The shorter line halfway between them marks {frac}″.'


def _metric_reading(mm, unit, num):
    """Compare the physically marked millimeter and the requested input precision."""
    mark = mm.to_integral_value(rounding=ROUND_HALF_UP)
    offset = mark - mm
    if not offset:
        return f'The fraction lines up exactly with the {mark} mm mark.'
    side = 'past' if offset > 0 else 'short of'
    rule = f'The nearest line on a metric ruler is {mark} mm, {num(abs(offset))} mm {side} the target.'
    scale = D(10) if unit == 'cm' else D(1)
    entry = (mm / scale).quantize(D("0.01"), rounding=ROUND_HALF_UP)
    delta = entry * scale - mm
    if not delta:
        return f'{rule} A two-decimal field can record {entry} {unit} exactly.'
    if abs(delta) == D("0.005") * scale:
        return (f'{rule} The exact reading lies halfway between {entry - D("0.01")} and {entry} {unit}. '
                f'Rounding half up to two places adds {num(delta)} mm.')
    return (f'{rule} At two decimal places, {entry} {unit} is '
            f'{num(abs(delta))} mm {"over" if delta > 0 else "under"} the exact length.')


def extra_pages(paths, factors, number):
    groups=defaultdict(dict)
    for path in paths:
        a,b,n,frac=parse_result(path)
        group=groups[a,b]
        if n in group:raise ValueError('Duplicate value '+path)
        group[n]=(path,frac)

    def num(x):return number(x,9)
    for (a,b), group in groups.items():
        origin,default_chart=PARENTS[a,b]
        ordered=sorted(group)
        for i,n in enumerate(ordered):
            path,frac=group[n]
            chart=f'/fraction-inch-to-{b}-chart' if frac else default_chart
            mm=n*factors[a]
            result=mm/factors[b]
            factor=factors[a]/factors[b]
            raw=num(n)
            val=number(result)
            op='=' if D(val)==result else '≈'
            label=str(frac) if frac else raw
            source={'in':('inch' if frac or n==1 else 'inches'),'m':('meter' if n==1 else 'meters'),
                    'ft':'foot' if n==1 else 'feet','mm':'mm'}[a]
            title=f'{label} {source} to '+{'in':'inches','cm':'cm','mm':'mm','ft':'feet'}[b]
            summary=f'{label} {source} {op} {val} {b}.'
            rel=[origin,chart]
            if frac:
                steps=max(16,frac.denominator)
                ticks=int(n*steps)
                summary+=f' The decimal input is {raw} in.'
                body=(f'<h2>Where is {frac} inch on a ruler?</h2>'+fraction_drawing(frac)+
                      f'<p class="fraction-position">{_fraction_position(frac)}</p>'
                      f'<h2>How to convert {frac} inch to {b}</h2>'
                      f'<p class="feature">{frac.numerator} × {num(factor)} ÷ {frac.denominator} = {val} {b}</p>'
                      f'<p class="metric-reading">{_metric_reading(mm,b,num)}</p>')
                body+=ruler_section(mm,f'{frac} in')
                other='cm' if b=='mm' else 'mm'
                alt=groups['in',other].get(n)
                if alt:rel.append(alt[0])
                rel+=['/fraction-converters','/how-to-read-a-ruler','/fractions-to-decimal-inches']
                detail=f'Find mark {ticks} on a 1/{steps}-inch ruler and compare the closest reading on four scales.'
            elif a=='mm':
                exact=Fraction(n)/Fraction('25.4')
                explanation=(f'The length lines up with the {exact}″ mark.' if exact.denominator==1 else
                             f'The exact length is {exact} of an inch.' if exact<1 else
                             f'The exact ratio is {exact} inches.')
                body=(f'<h2>How to convert {raw} mm to inches</h2>'
                      f'<p class="feature">{raw} ÷ 25.4 {op} {val} in</p>'
                      f'<p>One inch spans 25.4 mm. Dividing {raw} mm by that length gives the inch reading. '
                      f'{explanation} In centimeters, this is {num(n/10)} cm.</p>')
                body+=ruler_section(mm,f'{raw} mm')+tape_precision('cm',mm/10,result)
                detail='Check the closest ruler fraction and how far the mark falls from the target in millimeters.'
                rel+=['/fraction-inch-to-mm-chart','/inches-to-mm','/decimal-inches-to-fractions']
            elif a=='in':
                whole,part=divmod(n,1)
                explanation=(f'The whole inches account for {num(whole*factor)} mm. The remaining {Fraction(part)} inch adds '
                             f'{num(part*factor)} mm.' if part else
                             f'Calculate {raw} × 25 first to get {num(n*25)} mm. Then add {num(n*D("0.4"))} mm for the remaining 0.4 mm per inch.')
                body=(f'<h2>How to convert {raw} {source} to millimeters</h2>'
                      f'<p class="feature">{raw} × 25.4 = {val} mm</p>'
                      f'<p>{explanation} The same length is {num(mm/10)} cm.</p>')
                body+=tape_precision('in',mm/10,n)+ruler_section(mm,f'{raw} in')
                detail=f'Locate {num(mm/10)} cm on a metric tape and check for rounding at the nearest millimeter.'
                rel+=['/inches-to-nearest-millimeter-chart','/mm-to-inches','/how-to-read-a-tape-measure']
            elif a=='ft':
                summary+=f' That is {num(n*12)} inches or {num(mm/1000)} m.'
                body=(f'<h2>How to convert {raw} {source} to centimeters</h2>'
                      f'<p class="feature">{raw} × 30.48 = {val} cm</p>'
                      f'<p>Each foot is 12 inches. A span of {raw} ft contains {num(n*12)} inches, '
                      f'so multiplying {num(n*12)} by 2.54 also gives {val} cm.</p>'
                      f'<h2>Reading a metric tape</h2><p>Start at zero and measure {int(mm//1000)} m plus {num(mm%1000)} mm. '
                      f'Rounding each foot to 30 cm would leave the total {num(n*D("4.8"))} mm short.</p>'
                      f'<p><a href="/feet-to-cm#height={raw}ft0in">Add inches to {raw} ft</a></p>')
                detail='Check the length in meters and millimeters and see the error from rounding each foot.'
                rel+=['/height-converter','/feet-to-meters','/length-conversion-chart']
            else:
                feet,rest=divmod(mm,D('304.8'))
                inches=rest/D('25.4')
                rounded=(mm/D('25.4')).quantize(D(1),rounding=ROUND_HALF_UP)
                f,r=divmod(int(rounded),12)
                diff=rounded*D('25.4')-mm
                relation=(f'{num(abs(diff))} mm {"longer" if diff>0 else "shorter"} than the original length' if diff else 'exactly the original length')
                summary+=f' To the nearest inch, use {f} ft {r} in.'
                body=(f'<h2>How to convert {raw} {source} to feet</h2>'
                      f'<p class="feature">{raw} ÷ 0.3048 {op} {val} ft</p>'
                      f'<h2>Where to stop on a tape measure</h2>'
                      f'<p>There are {int(feet)} complete feet in {raw} m. The remaining {num(rest)} mm '
                      f'{"equals" if D(number(inches,4))*D("25.4")==rest else "is about"} {number(inches,4)} in. '
                      f'The nearest whole-inch mark, {f} ft {r} in, is {relation}.</p>'
                      f'<p><a href="/cm-to-feet-and-inches#cm={num(mm/10)}">Check {num(mm/10)} cm in feet and inches</a></p>')
                detail='See the remaining inches after the last full foot and the error when rounding to a whole inch.'
                rel+=['/feet-to-meters','/height-converter','/length-conversion-chart']
            reverse=groups.get((b,a),{}).get(result)
            if reverse:
                body+=f'<p><a href="{reverse[0]}">Convert {val} {b} back to {raw} {a}</a></p>'
            others=[]
            for x in ordered[max(0,i-4):i+5]:
                if x==n:continue
                dest,fraction=group[x]
                others.append(f'<a href="{dest}">{fraction or num(x)} {a} to {b}</a>')
            if others:
                body+=('<section class="nearby"><h2>Related measurements</h2>'
                       '<div class="measure-links">'+' '.join(others)+'</div></section>')
            yield dict(path=path,title=title,summary=summary,section='fractions' if frac else 'length',
                       kind='detail',body=body,related=rel,seo=f'{title} {op} {val} {b}',
                       description=summary+' '+detail,origin=origin,
                       calc=dict(src=SYMBOL_NAME[a],value=raw,start=a,unit=b,out=val,
                                 factor=number(factor,15),target=SYMBOL_NAME[b].capitalize()))
