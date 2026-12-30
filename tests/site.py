"""Scan the built files. Never request the production site."""
import json
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
from lxml import html, etree
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build import OUT, ORIGIN, ROOT, output, amp_alternates
from catalog import legacy, preserve, make, link_only, anchors, home_measurements
from length_directory import source_for_page, directory_links
from area_pages import POPULAR, directory
from unit_reference import url as length_url
from measurement_routes import sitemap_bucket
from unit_reference import SINGULAR

pages, redirects = make()
AMP_ALTERNATES=amp_alternates(pages)
assert len(preserve)==234 and preserve <= pages.keys()
assert len(legacy)==len(set(legacy))==872
assert not redirects.keys() & pages.keys()
area={u for u,p in pages.items() if p['section']=='area'}
assert len(area)==1173 and len(pages)==2526
new_paths=set(pages)-area-set(legacy)-{'/length-converter','/about-us','/sitemap','/guides'}
assert len(new_paths)==680
assert Counter(pages[p]['units'] for p in new_paths)=={(u,'ext'):85 for u in SINGULAR}
assert set(legacy) == (set(pages) - area - new_paths - {'/length-converter','/about-us','/sitemap','/guides'}) | set(redirects)
assert len(set(legacy) & pages.keys())==669 and len(redirects)==203
assert redirects['/measurement-guides']=='/guides'
assert redirects['/site-map']=='/sitemap'
assert set(OUT.rglob('*.html')) == {output(p) for p in pages} | {output('/404')} | {output(p) for p in AMP_ALTERNATES.values()}
amp=set(json.loads((ROOT/'review/amp-pages.json').read_text()))
assert len(amp)==1023 and len(AMP_ALTERNATES)==998
assert len(amp & pages.keys())==25 and set(AMP_ALTERNATES.values())==amp-pages.keys()
production='--production' in sys.argv
robots=(OUT/'robots.txt').read_text().splitlines()
assert ('Disallow: /' in robots)==(not production)
if production:
    assert 'Allow: /' in robots and 'Sitemap: https://inchiscm.com/sitemap-index.xml' in robots
assert ('noindex' in (OUT/'_headers').read_text())==(not production)

def expected_source(page):
    for key in ('pair','units'):
        if page.get(key): return page[key][0]
    if page.get('calc'):
        return 'ft' if 'feet' in page['calc'] else page['calc']['start']
    return source_for_page(page)

sources={path:expected_source(page) for path,page in pages.items()}

def check_directory(doc,path):
    if path in area:
        c=pages[path]['area']
        assert not doc.xpath('//*[@data-popular or @data-others or @id="popular-length" or @id="inch-units"]'),path
        assert doc.xpath('//*[@data-directory-jump]/@data-directory-jump')==['popular-area','area-units'],path
        popular=doc.xpath('//*[@data-area-popular]/a/@href')
        full=[u for u,_ in c['others']]
        assert popular==[u for u,_ in directory(POPULAR) if u not in full and (c['kind']=='main' or u!=c['reverse'])],path
        assert all(u in area and pages[u]['area']['kind']=='direction' for u in popular),path
        assert doc.xpath('//section[@id="area-units"]/@data-source')==[c['src']],path
        links=doc.xpath('//*[@data-area-others]/a/@href')
        assert links==[u for u in full if u!=path] and len(set(full))==27,path
        assert len(doc.xpath('//*[@data-area-others]/span[@aria-current="page"]'))==int(path in full),path
        for dest in links:
            assert dest in area and pages[dest]['area']['kind']=='direction' and pages[dest]['area']['src']==c['src'],(path,dest)
        return
    if pages[path]['section'] not in ('home','length') or path=='/game' or pages[path]['kind']=='guide':
        assert not doc.xpath('//*[@data-popular or @data-others or @data-directory-jump or @id="popular-length" or @id="inch-units"]'),path
        return
    source=sources[path]
    heading=f'Convert {SINGULAR[source]} to Other Length Units'
    assert doc.xpath('//section[@id="inch-units"]/@data-source')==[source],(path,source)
    assert doc.xpath('//section[@id="inch-units"]/h2/text()')==[heading],(path,heading)
    popular,other=directory_links(source)
    full=[u for u,_,_ in other]
    pair=pages[path].get('units')
    reverse=length_url(*reversed(pair)) if pair and pair[1]!='ext' else None
    expected=[u for u,_ in popular if u not in (path,reverse) and (path=='/' or u not in full)]
    assert doc.xpath('//*[@data-popular]/a/@href')==expected,path
    if reverse:assert reverse in doc.xpath('//main//a/@href'),path
    links=doc.xpath('//section[@id="inch-units"]//*[@data-others]/a/@href')
    assert links==[u for u in full if u!=path] and len(set(full))==91,path
    assert len(doc.xpath('//*[@data-others]/span[@aria-current="page"]'))==int(path in full),path
    for href in links:
        assert sources.get(href)==source and pages[href]['kind']=='tool',(path,source,href)

graph={}
content={}
ids={}
check=[]
titles=set()
descriptions=set()
headings=set()
for path,record in pages.items():
    text=output(path).read_text(encoding='utf8')
    doc=html.fromstring(text)
    assert len(doc.xpath('//main'))==1
    assert not doc.xpath('//*[@id="find" or @id="finder"]|//input[@type="search"]'),path
    assert doc.xpath('//footer//nav/a/text()')==['about us','terms of use','privacy policy','sitemap'],path
    assert doc.xpath('//footer//nav/a/@href')==['/about-us','/terms-of-service','/privacy-policy','/sitemap'],path
    assert doc.xpath('//footer//small/text()')==['©2026 inchiscm.com'],path
    for menu in ('Main','Mobile'):
        links=doc.xpath('//nav[@aria-label=$menu]/a/@href',menu=menu)
        assert '/conversion-charts' not in links,(path,menu)
        assert links[:7]==['/length-converter','/area-converter','/height-converter','/screen-size-converter',
                           '/inches-to-cm-dimensions','/decimal-inches-to-fractions','/guides'],(path,menu)
        assert all(pages[u]['kind']=='tool' for u in links[:6])
    for selector,seen in [('//head/title/text()',titles),('//meta[@name="description"]/@content',descriptions),('//main//h1/text()',headings)]:
        values=doc.xpath(selector)
        assert len(values)==1 and values[0].strip() and values[0] not in seen,(path,selector,values)
        seen.add(values[0])
    assert doc.xpath('//link[@rel="canonical"]/@href')==[ORIGIN+path],path
    assert ('noindex' in ' '.join(doc.xpath('//meta[@name="robots"]/@content')))==(not production)
    assert ('G-M2SG4928RK' in text)==production
    assert ('amp' in doc.attrib)==(path in amp)
    assert not any(t in text.lower() for t in ['/_next/', '__next_data__', 'turbopack','react-dom','&lt;ul class=','&lt;svg ']),path
    if production:
        assert doc.xpath('//link[starts-with(@href,"https://fonts.googleapis.com/css2?") and @rel="stylesheet"]'),path
    assert doc.xpath('//link[@rel="manifest"]/@href')==['/manifest.webmanifest']
    expected_alt=[ORIGIN+AMP_ALTERNATES[path]] if path in AMP_ALTERNATES else []
    assert doc.xpath('//link[@rel="amphtml"]/@href')==expected_alt,path
    if record.get('pair'):
        assert doc.xpath('//details[@data-original and @open]/summary/following-sibling::div//table'),path
    if expected_alt:
        other=html.fromstring(output(AMP_ALTERNATES[path]).read_text())
        if path=='/':
            assert other.xpath('//details[@open]/summary[text()="Try a measurement"]')
        assert 'amp' in other.attrib and other.xpath('//link[@rel="canonical"]/@href')==[ORIGIN+path]
        assert other.xpath('//h1/text()')==doc.xpath('//h1/text()')
        assert other.xpath('//amp-install-serviceworker')
        assert other.xpath('//main//h2/text()')==doc.xpath('//main//h2/text()'),path
        check_directory(other,path)
    if path in amp:
        assert doc.xpath('//amp-install-serviceworker')
        assert all(u.startswith('https://cdn.ampproject.org/') for u in doc.xpath('//script/@src'))
    if path=='/':
        assert doc.xpath('//div[contains(@class,"home-links")]//h2/text()')==['More measurement tools']
        assert len(doc.xpath('//div[contains(@class,"home-links")]//a'))==7
    assert not doc.xpath('//section[@class="related"]')
    if path in ('/sitemap','/privacy-policy','/terms-of-service','/guides') or pages[path]['kind']=='guide':
        assert not doc.xpath('//div[@class="common-measurements"]'),path
        if path=='/sitemap':
            entries=doc.xpath('//div[@class="content"]//ul[@class="links"]//a/@href')
            assert len(entries)==len(set(entries))==len(pages)-1
            assert set(entries)==pages.keys()-{path}
        else:
            assert not doc.xpath('//*[contains(@class,"shared-notes")] | //h2[text()="More measurement tools"]'),path
    elif path in area and not record['area']['common']:
        assert not doc.xpath('//div[@class="common-measurements"]')
    else:
        common=doc.xpath('//div[@class="common-measurements"]/a/@href')
        assert len(common)<=15 and len(set(common))==len(common) and path not in common,path
        assert bool(common)==bool(doc.xpath('//div[@class="common-measurements"]')),path
        if record.get('units',(None,))[0] in ('km','mi','yd'):assert not common,path
        if record['kind'] in ('detail','size','area-result') and not common:assert doc.xpath('//main//table//a | //section[@class="nearby"]//a'),path
        if path=='/':assert common==home_measurements
        if record['section'] in ('length','height','screens','dimensions','fractions','area'):
            assert all(pages[dest]['section']==record['section'] for dest in common),path
        if path=='/5-9-in-cm':
            for dest in ['/5-8-in-cm','/5-10-in-cm']:
                assert dest not in common and dest in doc.xpath('//main//table//a/@href')
        if expected_alt:assert common==other.xpath('//div[@class="common-measurements"]/a/@href'),path
    for variant in ([doc,other] if expected_alt else [doc]):
        hrefs=Counter(variant.xpath('//main//a/@href'))
        assert not hrefs[path],path
        assert len(variant.xpath('//main//h2[normalize-space(.)="Common measurements"]'))<=1,path
        for dest in variant.xpath('//div[@class="common-measurements"]/a/@href'):
            assert hrefs[dest]==1,(path,dest)
    check_directory(doc,path)
    if path=='/length-converter':
        assert doc.xpath('//nav[@class="crumb"]/a/text()')==['Home','Length']
        assert doc.xpath('//select/option[@selected]/@value')==['cm','in']
        assert doc.xpath('//*[@id="answer"]/text()')==['2.5 cm ≈ 0.984252 in']
        assert doc.xpath('//*[@id="refbody"]/@data-pair')==['cm-in']
    pageids=doc.xpath('//@id')
    assert len(set(pageids))==len(pageids),path
    ids[path]=set(pageids)
    schema=json.loads(doc.xpath('//script[@type="application/ld+json"]/text()')[0])['@graph']
    assert schema[0]['url']==ORIGIN+path
    if path=='/guides':
        posts={u for u,r in pages.items() if r['kind']=='guide'}
        entries=doc.xpath('//main//article/a/@href')
        assert len(entries)==32 and set(entries)==posts
        assert schema[0]['@type']=='Blog' and {v['url'] for v in schema[0]['blogPost']}=={ORIGIN+u for u in posts}
    if record['kind']=='guide':
        assert schema[0]['@type']=='BlogPosting' and schema[0]['headline']==record['title']
        assert schema[0]["mainEntityOfPage"]==ORIGIN+path
        assert doc.xpath('//nav[@class="crumb"]/a/@href')==['/','/guides']
        assert doc.xpath('//meta[@property="og:type"]/@content')==['article']
        assert len(doc.xpath('//button[@data-format-copy]'))==3
        for variant in [doc,other]:
            assert len(variant.xpath('//main//article//dl[@class="guide-formats"]/div'))==3
            assert len(variant.xpath('//section[@class="guide-faq"]/details/summary'))==2
            assert variant.xpath('//section[@class="guide-tool"]//input')
            assert variant.xpath('//article/div[@class="content"]/*[last()]/@class')==['guide-faq']
            assert not variant.xpath('//div[@class="common-measurements"]|//section[@class="context-links"]|//section[@class="guide-next"]')
            assert not {'More measurement tools','Common measurements','Related guides and tools'} & set(variant.xpath('//main//h2/text()'))
            assert variant.xpath('//nav[@aria-label="Main"]/a[@class="active"]/@href')==['/guides']
    if path=='/length-converter':
        assert [i['name'] for i in schema[1]['itemListElement']]==['Home','Length','Length converter']
    if path!='/':
        assert schema[1]['itemListElement'][-1]['item']==ORIGIN+path
        assert all(urlsplit(item['item']).path in pages for item in schema[1]['itemListElement'])
    for src in doc.xpath('//*[@src]/@src|//link/@href'):
        if src.startswith('/'):assert (OUT/src[1:]).is_file(),src
    for location,table in [('//a/@href',graph),('//main//a/@href',content)]:
        table[path]=set()
        for raw in doc.xpath(location):
            url=urlsplit(raw)
            if url.scheme:
                assert url.scheme=='https' and url.hostname!='inchiscm.com',(path,raw)
                continue
            dest=url.path or path
            assert dest in pages,(path,raw)
            if url.fragment:
                if '=' in url.fragment:
                    assert url.fragment.split('=')[0] in ('size','screen','height','value','from','in','cm','result','inch','ratio','compare')
                    assert pages[dest]['kind']=='tool'
                else:check.append((path,dest,url.fragment))
            table[path].add(dest)

for a,b,section in check:
    assert section in ids[b],(a,b,section)

def walk(table):
    # The HTML sitemap must not mask an orphan.
    stack=['/'];distance={'/':0}
    for key in stack:
        if key=='/sitemap':continue
        for dest in table[key]:
            if dest not in distance:
                distance[dest]=distance[key]+1
                stack.append(dest)
    return distance
dist=walk(graph)
assert dist.keys()==pages.keys(),pages.keys()-dist.keys()
assert max(dist.values())<=3,Counter(dist.values())
main=walk(content)
assert pages.keys()-main.keys() <= {'/about-us','/privacy-policy','/terms-of-service','/sitemap'},pages.keys()-main.keys()
assert max(main.values())<=3
def locs(path):
    return [loc.text.removeprefix(ORIGIN) for loc in etree.parse(path).findall('.//{*}loc')]
shards=locs(OUT/'sitemap-index.xml')
expected={'tools':1507,'length':416,'height':61,'screen':11,'dimensions':19,
          'fractions':23,'area':416,'guides':33,'charts':16,'site':6}
files={k:('/sitemap.xml' if k=='site' else f'/sitemap-{k}.xml') for k in expected}
assert shards==list(files.values()),shards
assert set(OUT.glob('sitemap*.xml'))=={OUT/'sitemap-index.xml',*(OUT/s[1:] for s in shards)}
ns='{http://www.sitemaps.org/schemas/sitemap/0.9}'
for name in ['sitemap-index.xml',*(s[1:] for s in shards)]:
    root=etree.parse(OUT/name).getroot()
    index=name=='sitemap-index.xml'
    assert root.tag==ns+('sitemapindex' if index else 'urlset'),name
    entries=list(root)
    if name=='sitemap.xml':
        assert b'xml-stylesheet' not in (OUT/name).read_bytes()
        assert not (OUT/'assets/sitemap.css').exists()
        maps=entries[:9]
        assert all(link.tag=='{http://www.w3.org/2005/Atom}link' and link.get('rel')=='related' for link in maps)
        assert [link.get('href') for link in maps]==[ORIGIN+s for s in shards if s!='/sitemap.xml']
        entries=entries[9:]
        assert len(entries)==6
    assert all(child.tag==ns+('sitemap' if index else 'url') and len(child)==1 and child[0].tag==ns+'loc' for child in entries),name
buckets={k:set(locs(OUT/path[1:])) for k,path in files.items()}
assert {k:len(group) for k,group in buckets.items()}==expected
for page in pages.values():
    if page['kind'] in ('detail','size','area-result') and page['path'] not in link_only:
        topic=page['section']
        assert page['path'] in buckets['screen' if topic=='screens' else topic]
for sample in ['/', '/kilometer-to-centimeter','/meters-to-cm','/yards-to-meters',
               '/cm-to-inches','/mm-to-inches','/feet-to-meters','/miles-to-km']:
    doc=html.fromstring(output(sample).read_text())
    for href in doc.xpath('//*[@data-popular or @data-others]/a/@href | //nav[@aria-label="Main"]/a/@href | //h2[text()="More measurement tools"]/following-sibling::ul//a/@href'):
        assert href in buckets['guides' if href=='/guides' else 'tools'],(sample,href)
assert buckets['site']=={'/about-us','/conversion-methodology','/game','/privacy-policy','/sitemap','/terms-of-service'}
assert buckets['guides']=={'/guides',*(u for u,r in pages.items() if r['kind']=='guide')}
assert '/conversion-charts' in buckets['charts']
assert '/170-cm-in-inches' in buckets['length'] and '/5-7-in-cm' in buckets['height']
urls=[p for shard in shards for p in locs(OUT/shard[1:])]
assert len(urls)==len(set(urls))==2508
assert set(urls)==pages.keys()-link_only
assert len(link_only)==18 and not link_only & preserve and preserve<=set(urls)
for group in anchors.values(): assert set(group.values())<=set(urls)
for group,paths in buckets.items():
    assert all(group==sitemap_bucket(pages[p]) for p in paths)
print('Internal pages',len(graph),'distinct links',sum(map(len,graph.values())), 'max clicks excluding sitemap',max(dist.values()))
print('Depths',sorted(Counter(dist.values()).items()),'sitemaps',len(shards),'protected',len(preserve),'orphans', len(pages.keys()-dist.keys()))
