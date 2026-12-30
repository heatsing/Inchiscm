"""Verify the input-first DOM for desktop grid and stacked phone layout."""
from collections import Counter
from pathlib import Path
import sys
from lxml import html

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from build import output
from catalog import make

def panels(element, first, second):
    assert [child.get('class') for child in element][:2] == [first, second]
    assert element[0].xpath('.//input')
    assert element[1].xpath('.//strong|.//output')

counts=Counter()
for url, page in make()[0].items():
    doc=html.fromstring(output(url).read_text())
    if page['kind']=='detail':
        calc, = doc.xpath('//section[@data-factor]')
        panels(calc, 'answer-entry', 'answer-value')
        counts['results']+=1
        assert bool(calc.xpath('.//input[@id="amp-rem"]')) == (page['calc'].get('feet') is not None)
        assert calc[1].xpath('.//strong[@id="amp-answer"]/text()')
    elif page['kind'] in ('home','tool') and url != '/game':
        dialog,=doc.xpath('//dialog[@id="inch-unit"]//div[@class="inch-fields"]')
        assert len(dialog.xpath('./label/input'))==2 and dialog.xpath('./button[@data-swap]')
        assert len(doc.xpath('//a[@data-factor]'))==85
        if page.get('pair') or url=='/':
            calc,=doc.xpath('//div[@class="convert"]')
            panels(calc,'length-entry','length-result')
            assert calc[0].xpath('.//button[@class="copy"]') and calc[1].xpath('.//*[@id="ruler"]')
            counts['length']+=1
        else:
            calc,=doc.xpath('//section[@data-toolpath]')
            panels(calc,'tb-control','tb-panel')
            assert calc[0].xpath('.//button[@data-copy]') and calc[1].xpath('.//*[@class="tb-figure"]')
            counts['special']+=1
    else:
        assert not doc.xpath('//*[@data-toolpath or @class="length-result" or @class="answer-value"]')
assert counts=={'results':518,'length':14,'special':10},counts
print('Layout and controls:', dict(counts))

# The DOM remains input-first on mobile. Desktop panels must keep the same reading order.
site=(output('/').parent/'assets/site.css').read_text()
special=(output('/').parent/'assets/tools.css').read_text()
for pair in ('inputs answers','input result','input swap result'):
    assert f'grid-template-areas:"{pair}"' in site,pair
assert 'grid-template-areas:"controls result"' in special
assert 'grid-template-areas:"input" "result"' in site
assert 'grid-template-areas:"input result"' in output('/170-cm-in-inches').read_text()
