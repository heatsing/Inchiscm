"""Build a local-first, non-indexable preview by default. No upload or deployment."""
import argparse, base64, csv, json, shutil, re, hashlib
from collections import defaultdict
from jinja2 import Environment, FileSystemLoader, select_autoescape
from catalog import (ROOT, make, read, number, legacy, preserve, names, factors, nav, hubs, listlinks,
                     chart_for, home_tools, cats, nav_paths, pending, D)
from art import art,icon,logo
from tools import tool_markup, amp_size_controls
from unit_reference import reference,live_reference
from measurement_routes import SITEMAP_INDEX, SITEMAP_FILES, sitemap_bucket
from common_measurements import recommendations_for, related_tools
from context_links import add_context_links
from area_pages import UNITS as AREA_UNITS, POPULAR as AREA_POPULAR, TOPIC_LINKS, directory as area_directory
from length_directory import directory_links, source_for_page, live_directories
from unit_reference import SINGULAR, url as length_url
ORIGIN='https://inchiscm.com'
OUT=ROOT/'out'
def amp_alternates(pages):
    return {u:'/amp'+u.rstrip('/') for u,p in pages.items()
            if p['kind'] in ('home','area-result') or 'calc' in p or 'preset' in p or 'amp_calc' in p}


STATIC=ROOT/'static'
env=Environment(loader=FileSystemLoader(ROOT/'templates'),autoescape=select_autoescape(['html']))
env.globals.update(area_units=AREA_UNITS,area_popular=area_directory(AREA_POPULAR),area_special=area_directory(TOPIC_LINKS))
# Header order is independent of chart categories and the XML inventory.
header_order=('length','area','height','screens','dimensions','fractions','guides')
header_nav=sorted(nav, key=lambda entry: header_order.index(entry[0]))
env.globals.update(directory_links=directory_links,live_reference=live_reference,nav=header_nav,icon=icon,logo=logo,art=art,listlinks=listlinks,names=names,origin=ORIGIN,cats=cats,home_tools=home_tools)
def put(path,txt):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(txt,encoding='utf-8')
def dump(value):
    return json.dumps(value,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
def xml(body,kind):
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<{kind} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+body+f'</{kind}>\n'
def output(p):
    return OUT/('index.html' if p=='/' else p[1:]+'.html')
def schema(p,crumbs):
    kind=p['kind'];url=ORIGIN+p['path']
    node={'@type':{'home':'WebSite','hub':'CollectionPage','tool':'WebApplication','area-result':'WebApplication','guide':'BlogPosting','index':'CollectionPage'}.get(kind,'WebPage'),
          'name':p['title'],'url':url,'description':p.get('description') or p['summary'],'inLanguage':'en'}
    if kind in ('tool','area-result'):node.update(applicationCategory='UtilitiesApplication',operatingSystem='Any')
    if p['kind']=='guide':
        node.update(headline=p['title'],articleSection=p['topic'],mainEntityOfPage=url,
                    author={'@type':'Organization','name':'Inch is CM','url':ORIGIN+'/about-us'})
    if p.get('blog'):
        node['@type']='Blog'
        node['blogPost']=[{'@type':'BlogPosting','headline':post['title'],'url':ORIGIN+post['path']}
                          for post in [p['blog']['lead'],*(r for _,_,group in p['blog']['groups'] for r in group)]]
    graph=[node]
    if p['path']!='/':
        items=[('/','Home')]+crumbs+[(p['path'],p.get('short') or p['title'])]
        graph.append({'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i,'name':name,'item':ORIGIN+path} for i,(path,name) in enumerate(items,1)]})
    return {'@context':'https://schema.org','@graph':graph}

def context(p,amp):
    if amp and 'amp_calc' in p:
        p={**p,'calc':p['amp_calc']}
    key=p['section'];selected={'guide':'guides','chart':'charts'}.get(p['kind'],key)
    crumbs=[]
    if selected in hubs and hubs[selected][0]!=p['path']:
        hub,label=hubs[selected]
        if selected=='fractions':
            label='Fraction tools'
        elif selected!='length' and nav_paths[selected]!=hub:
            label+=' tools'
        crumbs.append((hub,label))
    if p['kind']=='area-result':
        crumbs.append((p['area']['parent'],p['area']['name']))
    if p['kind']=='detail':
        if key=='height':crumbs.append(('/height-converter','Height converter'))
        elif p.get('origin'):
            route=p['origin']
            crumbs.append((route, 'Feet to cm' if route=='/feet-to-cm' else route[1:].replace('-',' ').replace('inches to','Inches to').replace('meters to','Meters to')))
        elif p['path'].endswith('cm-in-inches'):crumbs.append(('/cm-to-inches','CM to inches'))
        else:crumbs.append(('/inches-to-cm','Inches to cm'))
    featured=not amp and 'calc' in p
    source=source_for_page(p)
    data=dict(p=p,source=source,source_title=SINGULAR[source],guide=reference(p),amp=amp,selected=selected,crumbs=crumbs,related=p['related'],
              featured=featured)
    data['other_tools']=related_tools(p, crumbs, home_tools)
    if p.get('units') and p['units'][1]!='ext':
        a,b=p['units']
        data['reverse_url']=length_url(b,a)
    if featured:
        c=p['calc']
        if key=='fractions':
            data['extra']=tool_markup('fraction',p['path'],preset=c)
        elif 'feet' in c:
            data['extra']=tool_markup('height',p['path'],preset=c)
        else:
            data['converter']=env.get_template('converter.html').render(
                n=c['value'],u=c['start'],v=c['unit'],live=True,res=c['out'],
                equal='=' if D(c['value'])*factors[c['start']]==D(c['out'])*factors[c['unit']] else '≈')
    if 'preset' in p and amp:
        data['size_calc']=amp_size_controls(p['path'],p['preset'])
    if 'preset' in p and not amp:
        data['extra']=tool_markup('screen' if key=='screens' else 'dimensions',
                                  p['path'],preset=p['preset'])
    if 'extra' in p and not amp:data['extra']=tool_markup(p['extra'],p['path'])
    if p.get('direction'):
        a,b=p['units']
        d=p['direction']
        data['converter']=env.get_template('converter.html').render(
            n='1',u=a,v=b,res=d['result'],equal=d['sign'],live=False,precise=True,
            extension=d if b=='ext' else None)
    if 'pair' in p:
        u,v=p['pair'];f=factors[u]/factors[v]
        n={'/inches-to-cm':'12.375','/cm-to-inches':'40','/length-converter':'2.5','/mm-to-inches':'35','/inches-to-mm':'0.375','/meters-to-feet':'3.6','/feet-to-meters':'16','/inches-to-feet':'78','/feet-to-inches':'8','/mm-to-cm':'210','/cm-to-mm':'1.25','/meters-to-cm':'2.4','/cm-to-meters':'145'}.get(p['path'],'10')
        data.update(converter=env.get_template('converter.html').render(n=n,u=u,v=v,live=p['path'] in ('/','/cm-to-inches','/inches-to-cm'),res=number(D(n)*f),equal='=' if D(number(D(n)*f))==D(n)*f else '≈'),u=u,v=v,charturl='/'+chart_for.get(u+'-'+v,'length-conversion')+'-chart')
    return data
def offline_body(body):
    return re.sub(r'href="(/[^"]*)"',r'href="#\1"',body)
def build(production=False):
    analytics = 'G-M2SG4928RK' if production else ''
    if production and not (STATIC / 'analytics.js').is_file():
        raise RuntimeError('Missing analytics script')
    pages,merged=make()
    add_context_links(pages)
    alternates=amp_alternates(pages)
    common=recommendations_for(pages)
    if OUT.exists():shutil.rmtree(OUT)
    shutil.copytree(STATIC,OUT/'assets',ignore=shutil.ignore_patterns('alpine.min.js','converters.css','directory.css','directory.js'))
    put(OUT/'assets/mark.svg',logo)
    if production:
        shutil.copytree(ROOT/'public',OUT,dirs_exist_ok=True)
    else:
        (OUT/'assets/analytics.js').unlink(missing_ok=True)
    aliases=read('legacy_aliases')
    redirects=[dict(**r,to2=merged.get(r['to'],r['to'])) for r in aliases]
    # Pending numeric results (and spelling aliases) retain temporary destinations only.
    redirects=[{'from':r['from'],'to':r['to2'],'status':302 if r['to'] in pending else 301} for r in redirects]+[{'from':a,'to':b,'status':302 if a in pending else 301} for a,b in sorted(merged.items())]
    put(ROOT/'cloudflare/.generated/redirects.json',dump(redirects))
    path=ROOT/'review';path.mkdir(exist_ok=True)
    with (path/'url-map.csv').open('w',encoding='utf-8-sig',newline='') as stream:
        writer=csv.writer(stream);writer.writerow(['Original URL','Preview status','Destination','Existing search entry'])
        for p in legacy:writer.writerow([p,200 if p in pages else 302 if p in pending else 301,merged.get(p,p),'yes' if p in preserve else ''])
    with (path/'measurement-map.csv').open('w',encoding='utf-8-sig',newline='') as stream:
        writer=csv.writer(stream)
        writer.writerow(['Path','Source','Input','Featured','Protected','Sitemap','SEO title'])
        for url,p in pages.items():
            if p['kind'] not in ('detail','area-result'):continue
            c=p.get('area') or p['calc']
            writer.writerow([url,c['src'],c['value'],bool(p.get('featured')),url in preserve,sitemap_bucket(p) or '',p['seo']])
    # AMP results use just the shared styles. The interactive build still needs one stylesheet.
    css=(STATIC/'site.css').read_text()
    css+=(STATIC/'directory.css').read_text()
    blog_css=(STATIC/'guides.css').read_text()
    area_css=(STATIC/'area.css').read_text()
    interactive=css+(STATIC/'converters.css').read_text()
    directory_js=(STATIC/'directory.js').read_text().replace('/*DIRECTORIES*/{}',dump(live_directories()))
    directory_js=directory_js.replace('/*POPULAR*/{}',dump(dict(length=directory_links()[0],area=area_directory(AREA_POPULAR))))
    put(OUT/'assets/app.js',directory_js+'\n;'+(STATIC/'app.js').read_text())
    put(OUT/'assets/site.css',interactive)
    template=env.get_template('base.html');content=env.get_template('body.html')
    feeds=defaultdict(list);portable_pages={};amp_urls=[]
    missing={'path':'/404','title':'Page not found','section':'site','summary':'This measurement does not have a separate page.','kind':'error','body':'<p><a href="/">Open the converter</a> or <a href="/sitemap">browse all measurements</a>.</p>','related':[]}
    for url,p in [*pages.items(),('/404',missing)]:
        amp=url not in alternates and p['kind'] in ('detail','chart','guide','hub','size','index','policy')
        if amp:amp_urls.append(url)
        original=p
        if production and url in ('/privacy-policy','/terms-of-service'):
            summary=('Read how Inch is CM handles converter inputs, technical logs, cookies, and external links.'
                     if url=='/privacy-policy' else 'These terms apply when you use Inch is CM and its measurement conversion tools.')
            p={**p, 'summary':summary, 'body':(ROOT/'templates'/(url[1:]+'.html')).read_text()}
        ctx=context(p,amp)
        ctx.update(amp_path=alternates.get(url),common_links=common.get(url,[]))
        localbody=content.render(**ctx)
        args=dict(content=localbody,preview=not production,portable=False,css=css+blog_css if p['kind']=='guide' or p.get('blog') else css,analytics=analytics if url!='/404' else '',schema=schema(p,ctx['crumbs']),**ctx)
        html=template.render(**args)
        put(output(url),html)
        if url in alternates:
            alt=context(p,True)
            alt.update(common_links=common[url])
            alt_path=alternates[url]
            amp_urls.append(alt_path)
            put(output(alt_path),template.render(**{**args,**alt,'content':content.render(**alt),
                                                  'css':interactive if url=='/' or p.get('area') else args['css']}))
        bucket=sitemap_bucket(p)
        if bucket:
            feeds[bucket].append(url)
        if url=='/':home_args=args
        if p is not original:
            p=original
            ctx=context(p,amp)
            ctx.update(common_links=common[url])
            args['schema']=schema(p,ctx['crumbs'])
        selected=nav_paths.get(ctx['selected'],'/')
        portable_pages[url]=[p.get('seo') or p['title'],offline_body(content.render(**{**ctx,'amp':False})),selected,p.get('description') or p['summary'],args['schema']]
    # Keep the root index stable. A tool may appear in several visible lists.
    # Its only XML entry is at its first position in the navigation or directories.
    if set(feeds)!=set(SITEMAP_FILES):
        raise ValueError(f'Unexpected sitemap groups: {set(feeds)^set(SITEMAP_FILES)}')
    priority=['/',*[url for _,url,_ in nav if url in feeds['tools']],*home_tools]
    priority.extend(url for url,_ in directory_links()[0])
    for source in names:
        priority.extend(url for url,_,_ in directory_links(source)[1])
    if not set(priority)<=set(feeds['tools']):
        raise ValueError('A tool directory linked to a non-tool URL')
    for group,filename in SITEMAP_FILES.items():
        urls=sorted(feeds[group])
        if group=='site':
            # Keep only page URLs in loc. The full crawler index lists all nine XML files.
            topics=[path for key,path in SITEMAP_FILES.items() if key!=group]
            put(OUT/filename,env.get_template('sitemap.xml').render(topics=topics,pages=urls))
            continue
        if group=='tools':
            urls=list(dict.fromkeys([*priority,*urls]))
        put(OUT/filename,xml(''.join(f'  <url><loc>{ORIGIN}{u}</loc></url>\n' for u in urls),'urlset'))
    put(OUT/SITEMAP_INDEX,xml(''.join(f'  <sitemap><loc>{ORIGIN}/{filename}</loc></sitemap>\n' for filename in SITEMAP_FILES.values()),'sitemapindex'))
    if production:
        put(OUT/'robots.txt', f'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {ORIGIN}/{SITEMAP_INDEX}\n')
    else:
        put(OUT/'robots.txt','User-agent: *\nDisallow: /\n')
        put(OUT/'_headers','/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Content-Type-Options: nosniff\n')
    icons=[{'src':'/assets/mark.svg','sizes':'any','type':'image/svg+xml'}]
    if production:
        icons.extend([
            {'src':'/icon-192.png','sizes':'192x192','type':'image/png'},
            {'src':'/icon.png','sizes':'512x512','type':'image/png'},
        ])
    put(OUT/'manifest.webmanifest',dump({
        'id':'/','name':'Inch is CM','short_name':'Inch is CM','lang':'en',
        'start_url':'/','scope':'/','display':'standalone','theme_color':'#086949',
        'background_color':'#f8faf8','icons':icons,
    }))
    core=['/','/assets/site.css','/assets/dmsans.woff2','/assets/app.js','/assets/ruler.js','/manifest.webmanifest']
    core.extend(icon['src'] for icon in icons)
    more=['/assets/tools.css','/assets/tools.js']+[p for p,r in pages.items() if r['kind'] in ('tool','detail','size','area-result') or r.get('extra')]
    more+=['/assets/area.css','/assets/area.js']
    version=hashlib.sha256(b''.join(x.read_bytes() for x in sorted(OUT.rglob('*')) if x.is_file())).hexdigest()[:12]
    put(OUT/'sw.js',"const files="+dump(core)+",onDemand="+dump(more)+",cacheName='inch-v4-"+version+"';\n"+(ROOT/'service-worker.js').read_text())
    # Standalone file reuses the same rendered content, with a local router and equivalent JS for AMP state.
    font=base64.b64encode((STATIC/'dmsans.woff2').read_bytes()).decode('ascii')
    styles=interactive.replace('/assets/dmsans.woff2','data:font/woff2;base64,'+font)+(STATIC/'tools.css').read_text()+blog_css+area_css
    bundle=dump({'pages':portable_pages,'redirects':{r['from']:r['to'] for r in redirects}})
    scripts='<script>window.INCH_PREVIEW='+bundle+';</script>'
    attribution='\n'.join(f.name+'\n'+f.read_text() for f in sorted(STATIC.glob('*-LICENSE.txt')))
    scripts+='<!--\n'+attribution.replace('--','- -')+'\n-->\n'
    for script in ['ruler.js','tools.js','area.js','app.js','directory.js']:
        code=directory_js if script=='directory.js' else (STATIC/script).read_text()
        scripts+='<script>'+code.replace('</script','<\\/script')+'</script>\n'
    skeleton=template.render(**{**home_args,'preview':True,'analytics':'','portable':True,'css':styles,'scripts':'<!--scripts-->'})
    skeleton=offline_body(skeleton)
    portable=skeleton.replace('<!--scripts-->',scripts)
    put(path/'Inchiscm-V4-Preview.html',portable)
    put(path/'amp-pages.json',dump(amp_urls))
    print(f'Built {len(pages)} canonical pages, {len(amp_urls)} AMP including {len(alternates)} alternates, {len(merged)} consolidated, {len(redirects)} total redirects. Mode: {"production" if production else "preview"}.')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--production',action='store_true')
    build(parser.parse_args().production)
