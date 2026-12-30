"""Audit the published shape of static converter copy, with scripts disabled."""
import csv, json, sys, re
from collections import defaultdict
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
from itertools import combinations
from lxml import html

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from build import ROOT, ORIGIN, output
from catalog import make, NOTES, factors

def norm(text):
    return ' '.join(text.split()).casefold()

def shingles(text):
    words=re.findall(r"[a-z0-9]+",norm(text))
    return {tuple(words[i:i+5]) for i in range(len(words)-4)}

pages,_=make()
paths=[path for path,r in pages.items() if r['kind'] in ('home','tool')]
assert len(paths)==25 and set(paths)==set(NOTES)
paragraphs=defaultdict(list)
parts={}
rows=[]
checks=0
for path in paths:
    doc=html.fromstring(output(path).read_text(encoding='utf-8'))
    note=NOTES[path]
    def only(xpath):
        found=doc.xpath(xpath)
        assert len(found)==1,(path,xpath)
        return found[0]
    title=only('//title/text()')
    desc=only('//meta[@name="description"]/@content')
    h1=only('//main//h1').text_content().strip()
    assert only('//meta[@property="og:title"]/@content')==title==note['seo']+' | Inch is CM'
    assert only('//meta[@property="og:description"]/@content')==desc==note['description']
    assert only('//meta[@property="og:url"]/@content')==only('//link[@rel="canonical"]/@href')==ORIGIN+path
    graph=json.loads(only('//script[@type="application/ld+json"]/text()'))['@graph']
    assert graph[0]['description']==desc and graph[0]['name']==h1 and graph[0]['url']==ORIGIN+path
    assert bool(doc.xpath('//meta[@name="robots" and contains(@content,"noindex")]'))==('--production' not in sys.argv)
    ref=only('//main//section[@class="notes"]')
    assert ref.xpath('preceding::*[@class="convert" or @data-tool]'),path
    assert len(ref.xpath('.//h3'))>=2
    if path!='/game':
        sections=ref.xpath('./section/@class')
        assert sections[:4]==['unit-profile','unit-profile','lookup','explain'],path
        assert len(ref.xpath('./section[@class="unit-profile"]/p/span[text()]'))==6
        assert len(ref.xpath('.//*[@data-popular]/a'))==38
        assert len(ref.xpath('.//*[@data-others]/a'))==91
        assert len(set(ref.xpath('.//*[@data-popular or @data-others]/a/@href')))==124
    if 'pair' in pages[path]:
        a,b=pages[path]['pair']
        refrows=ref.xpath('.//tbody[@id="refbody"]/tr')
        assert len(refrows)==12
        for row in refrows:
            expected=Decimal(row.attrib['data-pick'])*factors[a]/factors[b]
            val,unit=row.xpath('./td')[0].text_content().replace('≈ ','').split()
            assert unit==b and abs(Decimal(val)-expected)<=Decimal('0.00000000005')
            checks+=1
    paragraphs_on_page=ref.xpath('.//p[not(@class="method-link") and normalize-space()]')
    for p in paragraphs_on_page + doc.xpath('//p[@class="tb-hint"] | //div[@class="top-title"]/p | //div[@class="content"]//p'):
        paragraphs[norm(p.text_content())].append(path)
    for key in ('heading','formula','method','example_title','example','question','answer'):
        assert norm(note[key]) in norm(ref.text_content()),(path,key)
    parts[path]=shingles(' '.join(p.text_content() for p in paragraphs_on_page))
    tab=only('//main//section[@class="notes"]//table[not(@aria-labelledby="ref-heading")]')
    assert note['table_title'] in doc.text_content()
    body=tab.xpath('.//tbody/tr')
    assert body and tab.xpath('.//th'),path
    if 'values' in note:
        a,b=pages[path]['pair']
        assert len(body)==len(note['values'])
        for tr,x in zip(body,note['values']):
            items=[col.text_content() for col in tr.xpath('./th | ./td')]
            answer=items[2 if a=='in' and b in ('mm','cm') else 1]
            expected=Decimal(str(x))*factors[a]/factors[b]
            displayed=Decimal(answer.replace('≈ ',''))
            assert abs(displayed-expected)<=Decimal('0.0000005'),(path,x,items)
            assert (displayed!=expected)==answer.startswith('≈ '),(path,x,items)
            if b=='in' and a in ('cm','mm'):
                mark=sum(Fraction(i) for i in items[-1].replace('″','').split())
                assert abs(Decimal(mark.numerator)/mark.denominator-expected)<=Decimal(1)/32
            checks+=1
    rows.append([path,title,desc,h1,note['heading'],note['formula'],note['example_title'],note['question'],note['table_title'],len(body),', '.join(pages[path]['related'])])
dup={k:v for k,v in paragraphs.items() if len(v)>1}
assert not dup,dup
scores=[(len(parts[a]&parts[b])/len(parts[a]|parts[b]),a,b) for a,b in combinations(paths,2)]
peak,a,b=max(scores)
with (ROOT/'review/tool-seo-audit.csv').open('w',encoding='utf-8-sig',newline='') as f:
    wr=csv.writer(f)
    wr.writerow(['路径','Title','Meta description','H1','说明标题','换算或计分规则','例题','常见问题','对照表','数据行数','相关链接'])
    wr.writerows(rows)
print(f'{len(paths)} pages, {len(paragraphs)} distinct paragraphs including intros and hints, {checks} pair table rows verified.')
print(f'Maximum reference paragraph similarity (5-word Jaccard) {peak:.1%} between {a} and {b}.')
