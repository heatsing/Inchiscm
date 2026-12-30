"""Check the static result text, range edges and destination policy."""
import sys
from decimal import Decimal as D
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from lxml import html

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from build import amp_alternates,output
from catalog import make,chosen,anchors,link_only,number,routes,equivalents
from measurement_routes import DIRECTION,neighbors

pages,moved=make()
AMP_ALTERNATES=amp_alternates(pages)
assert len(chosen)==358 and len(link_only)==18
assert neighbors('cm',D('0.5'))[0]==[]
assert neighbors('cm',D('100'))[1][0]==101
assert neighbors('cm',D('101'))[0][-2:]==[D('99.5'),D(100)]
assert neighbors('cm',D('200'))[1]==[]
assert neighbors('cm',D('254'))==([],[])
assert neighbors('in',D('12'))[0][-1]==D('11.75')
assert neighbors('in',D('12'))[1][0]==D('12.5')
links=0
for src,items in routes.items():
    doc=html.fromstring(output(DIRECTION[src]).read_text())
    choices=doc.xpath('//section[@class="picks"]//a/@href')
    assert len(choices)==25 and choices==list(anchors[src].values())
    for n,url in items.items():
        if url not in chosen:
            assert moved[url]==equivalents.get(url,DIRECTION[src]+'#value='+number(n))
            continue
        doc=html.fromstring(output(url).read_text())
        answer=n/D('2.54') if src=='cm' else n*D('2.54')
        assert number(answer,4) in doc.findtext('.//title')
        assert number(answer) in doc.xpath('//p[@class="answer-lead"]')[0].text_content()
        result=doc
        if url in AMP_ALTERNATES:
            assert doc.get_element_by_id('fromVal').get('value')==number(n),url
            assert doc.get_element_by_id('toVal').get('value')==number(answer),url
            assert doc.get_element_by_id('answer').text_content().split()[-2]==number(answer),url
            result=html.fromstring(output(AMP_ALTERNATES[url]).read_text())
        assert number(answer)==result.get_element_by_id('amp-answer').text_content().split()[0]
        assert len(doc.xpath('//table[@aria-label="Inch ruler readings and signed errors"]/tbody/tr'))==4
        assert DIRECTION[src] in doc.xpath('//nav[@aria-label="Breadcrumb"]/a/@href')
        targets=doc.xpath('//section[@class="nearby"]//a/@href')
        assert len(targets)==len(set(targets)) and url not in targets
        if n==170 and src=='cm':
            assert targets==[f'/{i}-cm-in-inches' for i in range(160,181) if i!=170]
        for target in targets:
            parts=urlsplit(target)
            if parts.fragment:
                value=D(parse_qs(parts.fragment)['value'][0])
                assert parts.path==DIRECTION[src] and items.get(value) not in chosen
            else:
                assert (target in chosen or target in equivalents.values()) and target not in moved
            links+=1
assert '/16-94-cm-in-inches' not in pages
print('Verified',len(chosen),'inch and cm results and',links,'adjacent links.')
