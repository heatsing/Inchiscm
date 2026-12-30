"""Check the legacy inventory against all reviewed results, using exact rational units."""
from collections import Counter
from fractions import Fraction as F
from lxml import html
from pathlib import Path
import sys, csv, json, re
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from build import amp_alternates,output,ROOT
from catalog import make, restored, pending, equivalents

pages,redirects=make()
AMP_ALTERNATES=amp_alternates(pages)
counts=Counter()
mm={'mm':F(1),'inch':F('25.4'),'inches':F('25.4'),'cm':F(10),'foot':F('304.8'),
    'feet':F('304.8'),'meter':F(1000),'meters':F(1000)}
amp=set(json.loads((ROOT/'review/amp-pages.json').read_text()))
assert len(restored)==250
assert {AMP_ALTERNATES.get(p,p) for p in restored}<=amp
states={p:(s,t) for p,s,t,_ in list(csv.reader((ROOT/'review/url-map.csv').open(encoding='utf-8-sig')))[1:]}
assert (len(states),Counter(s for s,t in states.values()))==(872,{'200':670,'301':191,'302':11})
assert pending=={p for p,(s,_) in states.items() if s=='302'}
for p in restored:
    assert states[p]==('200',p) and p not in redirects
    doc=html.fromstring(output(p).read_text())
    if pages[p]['kind']=='size':
        cat='dimensions' if p.startswith('/dimensions/') else 'screen'
        counts[cat]+=1
        assert doc.xpath('//main//table//tr') and doc.xpath('//main//svg[@role="img"]'),p
        assert doc.xpath('//main//section[@data-tool=$cat and @data-toolpath=$p]',cat=cat,p=p),p
        assert 'amp' in html.fromstring(output(AMP_ALTERNATES[p]).read_text()).attrib,p
        continue
    slug=p[1:].split('-')
    if slug[0]=='fraction':
        counts['fraction']+=1
        n=F(int(slug[1]),int(slug[2]))
        assert doc.xpath('//main//svg[@role="img"]'),p
    else:
        counts['scalar']+=1
        n=F('.'.join(slug[:-3]))
    expect=n*mm[slug[-3]]/mm[slug[-1]]
    result=doc
    if p in AMP_ALTERNATES:
        result=html.fromstring(output(AMP_ALTERNATES[p]).read_text())
        if slug[0]=='fraction':
            assert F(doc.xpath('//input[@name="fraction"]/@value')[0])==n,p
            assert abs(F(doc.xpath('//*[@class="tb-output"]/strong/text()')[0].split()[0])-expect)<=F(1,2000000),p
        else:
            assert F(doc.get_element_by_id('fromVal').get('value'))==n,p
            assert abs(F(doc.get_element_by_id('toVal').get('value'))-expect)<=F(1,2000000),p
    assert 'amp' in result.attrib,p
    actual,unit=result.get_element_by_id('amp-answer').text_content().split()
    assert F(result.get_element_by_id('amp-num').get('value'))==n,p
    assert unit=={'feet':'ft','inches':'in'}.get(slug[-1],slug[-1]),p
    assert abs(F(actual)-expect)<=F(1,2000000),(p,actual,expect)
    assert actual in doc.xpath('//main//p[@class="answer-lead"]')[0].text_content(),p
    assert doc.xpath('//main//table[contains(@aria-label,"Half, full and double")]//tr[@class="current"]'),p
assert counts=={'scalar':220,'fraction':23,'dimensions':4,'screen':3}
for src,dest in equivalents.items():assert states[src]==('301',dest) and dest in pages
home=html.fromstring(output('/').read_text())
assert home.xpath('//main//div[@class="convert"]//input[@id="fromVal" and @value="10"]')
assert home.xpath('//main//div[@class="convert"]//input[@id="toVal" and @value="25.4"]')
assert home.xpath('//main//div[@class="convert"]/following::div[contains(@class,"primary-tools")]/following::section[@id="popular-length"]')
print('Reviewed original paths and answers',dict(counts))
