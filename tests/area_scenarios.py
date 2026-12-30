"""Exercise each area scenario as rendered on canonical and paired AMP pages."""
from fractions import Fraction
import math
from pathlib import Path
import sys
from lxml import html

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from area_examples import ADVICE
from area_scenarios import EXAMPLES
from area_pages import area_pages, show, UNITS
from build import output, amp_alternates
from catalog import make

pages=make()[0]
alternates=amp_alternates(pages)
cases={'direction':set(),'number':set()}
assert EXAMPLES.keys()==UNITS.keys()
for page in area_pages():
    area=page['area']
    kind=area['kind']
    if kind=='main':
        continue
    a,b=area['src'],area['dst']
    path=page['path']
    title,text=area['scenario'] or area['advice']
    assert text not in cases[kind] and title and text,path
    cases[kind].add(text)
    for target in [path]+([alternates[path]] if kind=='number' else []):
        doc=html.fromstring(output(target).read_text())
        assert doc.xpath('//p[@class="area-scenario"]/text()')==[text],target
        assert title in doc.xpath('//h3/text()'),target
    if kind=='direction' and (a,b) not in ADVICE:
        expected=Fraction(EXAMPLES[a][1])*UNITS[a].sqm/UNITS[b].sqm
        assert text.endswith(f'{show(expected)} {UNITS[b].symbol}.'),path
    if kind=='number':
        assert text!=area['advice'][1],path
        if a=='ft2' and b=='m2' and int(area['value'])>=11:
            sqm=Fraction(area['value'])*Fraction('0.09290304')
            assert f'requires {math.ceil(sqm/2)} carton' in text,path
        if a=='ac' and b=='ft2' and area['value']=='1':
            assert 165*264==132*330==43560
            p,q=2*(165+264),2*(132+330)
            assert all(f'{x} ft' in text for x in [p,q,q-p])
        if a=='km2' and b=='ha' and area['value']=='1':
            assert '100 cm² on paper' in text
assert len(cases['direction'])==756 and len(cases['number'])==416
print('Area scenarios verified for 756 directions and 416 numeric results with their AMP counterparts.')
