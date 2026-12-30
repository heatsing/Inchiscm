"""Verify the input-first DOM for desktop grid and stacked phone layout."""
from collections import Counter
import re
from pathlib import Path
import sys
from lxml import html

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from build import amp_alternates, ORIGIN, output
from catalog import home_measurements, make

def panels(element, first, second):
    assert [child.get('class') for child in element][:2] == [first, second]
    assert element[0].xpath('.//input')
    assert element[1].xpath('.//strong|.//output')

def shared_lists(doc, path):
    assert not doc.xpath('//*[@id="inch-unit"]|//a[@data-factor]'),path
    if path in ('/sitemap','/privacy-policy','/terms-of-service','/guides') or pages[path]['kind']=='guide':
        assert not doc.xpath('//*[@class="common-measurements" or @data-popular or @data-others]'),path
        return
    if pages[path].get('area'):
        assert len(doc.xpath('//*[@data-area-others]/*[self::a or self::span[@aria-current="page"]]'))==27,path
        assert len(doc.xpath('//div[@class="common-measurements"]/a'))==len(pages[path]['area']['common']),path
        return
    links=doc.xpath('//div[@class="common-measurements"]/a/@href')
    assert len(links)<=15 and path not in links,path
    assert bool(links)==bool(doc.xpath('//div[@class="common-measurements"]')),path
    if path=='/':assert links==home_measurements
    if pages[path]['section'] not in ('home','length') or path=='/game' or pages[path]['kind']=='guide':
        assert not doc.xpath('//*[@data-popular or @data-others]'),path
        return
    assert 30<=len(doc.xpath('//*[@data-popular]/a'))<=38,path
    assert len(doc.xpath('//*[@data-others]/*[self::a or self::span[@aria-current="page"]]'))==91,path

counts=Counter()
pages,_=make()
AMP_ALTERNATES=amp_alternates(pages)
numeric_guides={u for u,r in pages.items() if r['kind']=='guide' and re.search(r'\d',r['title'])}
assert len(numeric_guides)==6
assert len(pages)==2526 and set(AMP_ALTERNATES)=={'/','/height-tools',*(u for u,r in pages.items() if r['kind'] in ('detail','size','guide','area-result'))}
for url, page in pages.items():
    doc=html.fromstring(output(url).read_text())
    shared_lists(doc,url)
    if url in AMP_ALTERNATES:
        alt=AMP_ALTERNATES[url]
        paired=html.fromstring(output(alt).read_text())
        assert 'amp' in paired.attrib and 'amp' not in doc.attrib,url
        assert doc.xpath('//link[@rel="amphtml"]/@href')==[ORIGIN+alt],url
        assert paired.xpath('//link[@rel="canonical"]/@href')==[ORIGIN+url],url
        shared_lists(paired,url)
    if page.get('area'):
        calc,=doc.xpath('//div[@class="convert area-convert"]')
        panels(calc,'length-entry','length-result')
        assert calc.xpath('.//select/option[@selected]/@value')==[page['area']['src'],page['area']['dst']],url
        assert calc.xpath('.//input/@value')==[page['area']['value'],page['area']['result']],url
        if url in AMP_ALTERNATES:
            assert paired.get_element_by_id('amp-num').get('value')==page['area']['value']
            assert paired.get_element_by_id('amp-answer').text_content().split()[0]==page['area']['result']
        counts['area']+=1
    elif url=='/height-tools':
        main=html.fromstring(output('/height-converter').read_text())
        calc,=doc.xpath('//section[@data-tool="height"]')
        panels(calc,'tb-control','tb-panel')
        assert calc.get('data-toolpath')==url
        calc.set('data-toolpath','/height-converter')
        primary,=main.xpath('//section[@data-tool="height"]')
        assert html.tostring(calc,with_tail=False)==html.tostring(primary,with_tail=False)
        assert doc.xpath('//div[@class="top-title"]/p/text()')==main.xpath('//div[@class="top-title"]/p/text()')
        assert doc.xpath('//section[@data-tool]/following-sibling::div[@class="content"]//a[@href="/height-chart"]')
        assert paired.xpath('//input[@on]/@value')==['5','8']
        assert paired.get_element_by_id('amp-answer').text_content()=='172.72 cm'
        counts['height_hub']+=1
    elif url in numeric_guides:
        assert doc.xpath('//div[@class="content"]/h2'),url
        assert paired.xpath('//main//input[@on]'),url
        if page['section']=='dimensions':
            calc,=doc.xpath('//section[@data-tool="dimensions"]')
            panels(calc,'tb-control','tb-panel')
            assert calc.xpath('.//select[@name="direction"]/option[@selected]/@value')==['cm']
            assert calc.xpath('.//input/@value')[:2]==['21','29.7']
            assert calc.xpath('.//button[@aria-pressed="true"]/@data-mode')==['2']
        else:
            calc,=doc.xpath('//div[@class="convert"]')
            panels(calc,'length-entry','length-result')
            inches='1' if url.startswith('/why-') else url.split('-')[-2]
            assert calc.xpath('.//input[@id="fromVal"]/@value')==[inches],url
            assert calc.xpath('.//select/option[@selected]/@value')==['in','cm'],url
        counts['numeric_guides']+=1
    elif page['kind']=='guide':
        assert paired.xpath('//input[@on]'),url
        calc,=doc.xpath('//section[@class="guide-tool"]//*[@class="convert" or @data-tool]')
        if page['section']=='length':
            panels(calc,'length-entry','length-result')
            assert calc.xpath('.//*[@id="fromVal"]/@value')==[page['calc']['value']],url
        else:
            panels(calc,'tb-control','tb-panel')
            assert calc.xpath('.//button[@data-copy]') and calc.xpath('.//button[@data-reset]'),url
        counts['other_guides']+=1
    elif page['kind']=='size':
        spec=page['preset']
        tool='screen' if page['section']=='screens' else 'dimensions'
        calc,=doc.xpath('//section[@data-tool=$kind]',kind=tool)
        panels(calc,'tb-control','tb-panel')
        assert calc.xpath('.//button[@data-reset]') and calc.xpath('.//button[@data-copy]'),url
        assert calc.xpath('.//*[@class="tb-figure"]/svg[@role="img"]'),url
        assert doc.xpath('//section[@class="size-reference"]//table'),url
        assert paired.xpath('//amp-state[@id="dims"]') and paired.xpath('//main//input[@on]'),url
        assert paired.get_element_by_id('amp-answer').text_content()==calc[1].xpath('.//strong/text()')[0],url
        mode,=calc.xpath('.//button[@aria-pressed="true"]/@data-mode')
        if tool=='dimensions':
            assert mode==str(len(spec['values'])),url
            assert calc.xpath('.//select[@name="direction"]/option[@selected]/@value')==[spec['unit']],url
            for i,v in enumerate(spec['values']):
                assert calc.xpath('.//input[@name=$k]/@value',k='side'+str(i))==[str(v)],url
        else:
            assert mode==spec['mode'],url
            for k in ('diag','diag2','pxw','pxh'):
                if k in spec:assert calc.xpath('.//input[@name=$k]/@value',k=k)==[str(spec[k])],url
        counts[tool]+=1
    elif page['kind']=='detail':
        if url in AMP_ALTERNATES:
            assert not doc.xpath('//section[@data-factor]'),url
            c=page['calc']
            if page['section']=='fractions':
                calc,=doc.xpath('//section[@data-tool="fraction"]')
                panels(calc,'tb-control','tb-panel')
                assert calc[1].xpath('.//strong/text()')==[c['out']+' '+c['unit']],url
                counts['fraction_presets']+=1
            elif 'feet' in c:
                calc,=doc.xpath('//section[@data-tool="height"]')
                panels(calc,'tb-control','tb-panel')
                for key in ('feet','inches'):
                    assert calc.xpath('.//input[@name=$key]/@value',key=key)==[str(c[key])],url
                assert calc.xpath('.//input[@name="cm"]/@value')==[c['out']],url
                assert calc[1].xpath('.//strong/text()')==[c['out']+' cm'],url
                counts['height_presets']+=1
            else:
                calc,=doc.xpath('//div[@class="convert"]')
                panels(calc,'length-entry','length-result')
                assert calc.xpath('.//*[@id="fromVal"]/@value')==[c['value']],url
                assert calc.xpath('.//*[@id="toVal"]/@value')==[c['out']],url
                assert calc.xpath('.//select/option[@selected]/@value')==[c['start'],c['unit']],url
                assert calc.xpath('.//*[@id="ruler"]') and calc.xpath('.//button[@class="swap"]'),url
                counts['length_presets']+=1
            doc=paired
        calc, = doc.xpath('//section[@data-factor]')
        panels(calc, 'answer-entry', 'answer-value')
        counts['results']+=1
        assert bool(calc.xpath('.//input[@id="amp-rem"]')) == (page['calc'].get('feet') is not None)
        assert calc[1].xpath('.//strong[@id="amp-answer"]/text()')==[page['calc']['out']+' '+page['calc']['unit']],url
        if url in home_measurements:
            assert calc.xpath('.//input/@value')==([str(c['feet']),str(c['inches'])] if 'feet' in c else [c['value']]),url
    elif page['kind'] in ('home','tool') and url != '/game':
        if page.get('pair') or page.get('direction') or url=='/':
            calc,=doc.xpath('//div[@class="convert"]')
            panels(calc,'length-entry','length-result')
            assert calc[0].xpath('.//button[@class="copy"]') and calc[1].xpath('.//*[@id="ruler"]')
            counts['directions' if page.get('direction') else 'length']+=1
            if url=='/':
                amp_home,=paired.xpath('//div[@class="convert"]')
                panels(amp_home,'length-entry','length-result')
                assert amp_home.xpath('.//input/@value')==['10','25.4']
                for action in ('swap','reset'):
                    assert amp_home.xpath('.//button[@class=$action and contains(@on,"AMP.setState")]',action=action)
        else:
            calc,=doc.xpath('//section[@data-toolpath]')
            panels(calc,'tb-control','tb-panel')
            assert calc[0].xpath('.//button[@data-copy]') and calc[1].xpath('.//*[@class="tb-figure"]')
            counts['special']+=1
    else:
        assert not doc.xpath('//*[@data-toolpath or @class="length-result" or @class="answer-value"]')
assert counts=={'area':1173,'height_hub':1,'numeric_guides':6,'other_guides':26,'results':518,'length':14,'special':10,'directions':722,
               'height_presets':61,'length_presets':434,'fraction_presets':23,'dimensions':19,'screen':11},counts
print('Layout and controls:', dict(counts))

# The DOM remains input-first on mobile. Desktop panels must keep the same reading order.
site=(output('/').parent/'assets/site.css').read_text()
special=(output('/').parent/'assets/tools.css').read_text()
for pair in ('inputs answers','input result'):
    assert f'grid-template-areas:"{pair}"' in site,pair
assert 'grid-template-areas:"controls result"' in special
assert 'grid-template-areas:"input" "result"' in site
assert 'grid-template-areas:"input result"' in output(AMP_ALTERNATES['/170-cm-in-inches']).read_text()
