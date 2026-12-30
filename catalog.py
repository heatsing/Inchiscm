"""Select pages by task and evidence. Never enumerate arbitrary numeric ranges."""
from pathlib import Path
from result_math import result_sections
from extended_results import extra_pages, fraction_drawing
from fractions import Fraction
from special_results import add_special_results, SPECIAL_PATHS
from height_result import height_body
from measurement_routes import index_legacy,select,destination,neighbors,DIRECTION,TARGET
from decimal import Decimal as D, ROUND_HALF_UP
from math import gcd, hypot, prod
from html import escape as esc
import json,re
from art import icon, size_figure
from guide_blog import prepare as prepare_guides
from references import reference_pages
from tool_notes import copy_for, NOTES

ROOT=Path(__file__).resolve().parent
def read(key):
    return json.loads((ROOT/'data'/(key+'.json')).read_text(encoding='utf-8'))
legacy=read('legacy')
policy=read('policy')
protected=read('protected')
preserve=set(protected['retain'])
routes=index_legacy(legacy)
review=read('restore')
restored=set(review['restore'])
pending=set(review['pending'])
equivalents=review['equivalent']
anchors,chosen,link_only=select(routes,preserve,set(policy['additionalNumeric'])|restored)
extras=restored-chosen-SPECIAL_PATHS
assert len(restored)==250 and SPECIAL_PATHS<=restored and len(extras)==99
examples=read('examples')
dimensions=read('dimensions')
records=read('library')
pages,merged={},{}
names=dict(in_='Inches',cm='Centimeters',mm='Millimeters',ft='Feet',m='Meters',yd='Yards',km='Kilometers',mi='Miles')
names={'in' if k=='in_' else k:v for k,v in names.items()}
factors={k:D(v) for k,v in zip(names,['25.4','10','1','304.8','1000','914.4','1000000','1609344'])}
slugs=dict(inch='in',inches='in',centimeter='cm',cm='cm',millimeter='mm',mm='mm',meter='m',meters='m',foot='ft',feet='ft',yard='yd',yards='yd',mile='mi',miles='mi',kilometer='km',km='km')
sections=[
 ('length','/length-converters','Length'),('height','/height-tools','Height'),
 ('screens','/screen-tools','Screen'),('dimensions','/inches-to-cm-dimensions','Dimensions'),
 ('fractions','/fraction-converters','Fractions'),('area','/area-converter','Area'),('charts','/conversion-charts','Charts'),
 ('guides','/guides','Guides')]
hubs={k:(path,label) for k,path,label in sections}
topics={
'length':('/inches-to-cm','/cm-to-inches','/inch-to-cm-chart','/cm-to-inch-chart','/length-converter','/how-to-convert-inches-to-cm'),
'height':('/height-converter','/cm-to-feet-and-inches','/height-chart','/cm-to-feet-and-inches-chart','/feet-to-cm','/height-conversion-guide'),
'screens':('/screen-size-converter','/monitor-size-comparison-chart','/ppi-calculator','/screen-aspect-ratio-calculator','/how-to-measure-screen-size','/55-inch-tv-dimensions'),
'dimensions':('/inches-to-cm-dimensions','/cm-to-inches-dimensions','/common-product-dimensions-in-cm','/length-width-height-order','/how-to-measure-product-dimensions','/shipping-box-size-chart'),
'fractions':('/decimal-inches-to-fractions','/fractions-to-decimal-inches','/fraction-inch-to-mm-chart','/fraction-inch-to-cm-chart','/how-to-read-a-ruler','/how-to-read-a-tape-measure')}
home_tools=['/height-converter','/screen-size-converter','/inches-to-cm-dimensions',
            '/decimal-inches-to-fractions','/area-converter','/length-converter','/length-converters']
home_measurements=[
    '/1-inch-in-cm','/6-inches-in-cm','/12-inches-in-cm','/24-inches-in-cm','/70-inches-in-cm',
    '/10-cm-in-inches','/14-cm-in-inches','/30-cm-in-inches','/100-cm-in-inches','/170-cm-in-inches',
    '/5-4-in-cm','/5-7-in-cm','/5-9-in-cm','/5-10-in-cm','/6-feet-in-cm',
]
cats=[dict(key=k,title=title,sub=description,path=path) for k,title,description,path in [
 ('height','Height converter','Feet, inches and centimeters','/height-converter'),
 ('screens','Screen size','Width, height and pixel density','/screen-size-converter'),
 ('dimensions','Dimensions','Flat sizes and 3D objects','/inches-to-cm-dimensions'),
 ('fractions','Inch fractions','Ruler marks and decimals','/decimal-inches-to-fractions')]]
# The primary menu opens the same working calculators as the home cards.
# Category directories remain available through breadcrumbs and related links.
primary={'length':'/length-converter',**{item['key']:item['path'] for item in cats}}
nav_paths={key:primary.get(key,path) for key,path,_ in sections}
nav=[(key,nav_paths[key],label) for key,_,label in sections if key!='charts']
def number(x,n=6):
    d=D(str(x)).quantize(D(1).scaleb(-n), rounding=ROUND_HALF_UP)
    return format(d,'f').rstrip('0').rstrip('.') if d%1 else str(int(d))
def link(path,label):
    return f'<a href="{esc(path)}">{esc(label)}</a>'
def listlinks(paths):
    return '<ul class="links">'+''.join(f'<li><a href="{esc(u)}">{esc(pages[u].get("short") or pages[u]["title"])}{icon("ChevronRight",15)}</a></li>' for u in dict.fromkeys(paths))+'</ul>'
def table(head,rows):
    return '<div class="table-wrap"><table><thead><tr>'+''.join(f'<th scope="col">{esc(k)}</th>' for k in head)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{v}</td>' for v in row)+'</tr>' for row in rows)+'</tbody></table></div>'
def add(path,title,summary,section,kind,body='',related=None,**kw):
    if path in pages or path in merged: raise ValueError('Duplicate page '+path)
    pages[path]=dict(path=path,title=title,summary=summary,kind=kind,section=section,body=body,related=related or [],**kw)
def move(path,target):
    if path in pages or path in merged:raise ValueError('Duplicate mapping '+path)
    merged[path]=target

pairs={'/inches-to-cm':('in','cm'),'/cm-to-inches':('cm','in'),'/inches-to-mm':('in','mm'),'/mm-to-inches':('mm','in'),
 '/meters-to-feet':('m','ft'),'/feet-to-meters':('ft','m'),'/inches-to-feet':('in','ft'),'/feet-to-inches':('ft','in'),
 '/mm-to-cm':('mm','cm'),'/cm-to-mm':('cm','mm'),'/meters-to-cm':('m','cm'),'/cm-to-meters':('cm','m')}
chart_for={'in-cm':'inch-to-cm','cm-in':'cm-to-inch','in-mm':'inch-to-mm','mm-in':'mm-to-inch','m-ft':'meter-to-feet','ft-m':'feet-to-meter'}
def panel_url(a,b,n):
    target=next((path for path,pair in pairs.items() if pair==(a,b)),'/length-converter')
    if target=='/length-converter':return f'{target}#from={a}&to={b}&value={n}'
    return f'{target}#value={n}'

def add_tools():
    def tool(path,title,section,**kw):
        info=copy_for(path,kw.get('pair'),names,factors,number,pages)
        note=info['note']
        body=''
        if path in DIRECTION.values():
            body=recommendations(kw['pair'][0])
        if path in ('/mm-to-inches','/inches-to-mm','/feet-to-cm','/meters-to-feet','/fractions-to-decimal-inches'):
            if path=='/fractions-to-decimal-inches':
                members=[u for u,d in pages.items() if d['kind']=='detail' and d['section']=='fractions']
            else:
                members=[u for u,d in pages.items() if d.get('origin')==path and d['section']=='length']
            if members:
                heading='Feet to centimeters examples' if path=='/feet-to-cm' else 'Common measurements'
                body+=f'<section><h2>{heading}</h2><div class="measure-links">'+ ' '.join(link(p,pages[p]['title']) for p in members)+'</div></section>'
        if kw.get('extra')=='dimensions':
            metric=path.startswith('/cm-')
            rows=[]
            for p,d in dimensions.items():
                if ('-cm-to-inches' in p)!=metric:continue
                start,end,vals,result=dim_data(p)
                target=p if p in pages else merged[p]
                rows.append((link(target,vals+' '+start),result+' '+end,esc(d['type'])))
            kw['dimension_table']=table(['Original size','Converted size','Common use'],rows)
        if note.get('more'):
            heading={'height':'Common heights','dimensions':'Print and package sizes','screens':'TV and monitor dimensions'}[section]
            body+='<h2>'+heading+'</h2>'+listlinks(note['more'])
        add(path,title,section=section,kind='home' if path=='/' else 'tool',body=body,**kw,**info)
    tool('/','Inch & CM Converter','home',pair=('in','cm'),
         measurements=[(url,pages[url]['title']) for url in home_measurements])
    tool('/length-converter','Length converter','length',pair=('cm','in'))
    for path,(a,b) in pairs.items():
        title=names[a]+' to '+names[b].lower()
        tool(path,title+' converter','length',pair=(a,b),short=title)
    for slug,title,section,extra in [
      ('height-converter','Height converter','height','height'),
      ('cm-to-feet-and-inches','Centimeters to feet and inches','height','height'),
      ('feet-to-cm','Feet to centimeters','height','height'),
      ('inches-to-cm-dimensions','Dimensions in inches to cm','dimensions','dimensions'),
      ('cm-to-inches-dimensions','Dimensions in cm to inches','dimensions','dimensions'),
      ('screen-size-converter','Screen size converter','screens','screen'),
      ('ppi-calculator','PPI calculator','screens','screen'),
      ('screen-aspect-ratio-calculator','Screen aspect ratio calculator','screens','screen'),
      ('decimal-inches-to-fractions','Decimal inches to fractions','fractions','fraction'),
      ('fractions-to-decimal-inches','Fractions to decimal inches','fractions','fraction'),
      ('game','Inch & CM Challenge','length','game')]:
        tool('/'+slug,title,section,extra=extra)
    assert set(NOTES)=={p for p,r in pages.items() if r['kind'] in ('home','tool')}

def dim_data(path):
    metric='-cm-to-inches' in path
    a,b=('cm','in') if metric else ('in','cm')
    v=dimensions[path]['values']
    return a,b,' × '.join(map(str,v)),' × '.join(number(D(x)*factors[a]/factors[b],4) for x in v)
def add_dimensions():
    for p,d in dimensions.items():
        if p in SPECIAL_PATHS:continue
        a,b,vals,result=dim_data(p)
        url=hubs['dimensions'][0] if a=='in' else '/cm-to-inches-dimensions'
        prefill=url+'#size='+vals.replace(' × ','x')+'-'+a
        if p.split('/')[-1] not in policy['featuredDimensions']:
            move(p,prefill);continue
        v=d['values'];cm=[float(D(x)*factors[a]/10) for x in v]
        preset=dict(values=v,unit=a,figure=size_figure(cm))
        body='<h2>Each side, in order</h2>'
        body+=table(['Side','Inches','Centimeters'],[(str(i+1),number(x/2.54,4),number(x,4)) for i,x in enumerate(cm)])
        luggage=d['type']=='Luggage'
        if len(v)==2:
            metric=f'The print covers {number(prod(cm),3)} cm².'
            related=['/frame-opening-vs-photo-size','/4x6-photo-size-in-cm','/11x14-frame-size-in-cm']
        else:
            metric=f'A rectangular box of this size encloses {number(prod(cm)/1000,3)} L before allowing for walls or rounded corners.'
            related=['/21x14x9-luggage-size-in-cm','/dimensions/22x14x9-inches-to-cm','/dimensions/55x35x25-cm-to-inches'] if luggage else ['/box-interior-vs-exterior-dimensions','/18x14x12-box-size-in-cm','/shipping-box-size-chart']
        body+=f'<h2>{esc(d["question"])}</h2><p>{esc(d["fit"])}</p><p>{metric}</p>'
        add(p,vals+' '+a+' to '+b,vals+' '+a+(' is about ' if a=='cm' else ' equals ')+result+' '+b+'. '+d['tip'],'dimensions','size',body,[url]+related,preset=preset,short=vals+' '+a+' to '+b)

def standard_units(n,rev):
    inch=n/D('2.54') if rev else n
    cm=n if rev else n*D('2.54')
    return inch,cm
def measurement_link(src,n):
    return equivalents.get(routes[src].get(n), destination(routes,chosen,src,n))

def measured_links(src,values):
    return ' '.join(link(measurement_link(src,n),f'{number(n)} {src}') for n in values)

def recommendations(src):
    target='inches' if src=='cm' else 'centimeters'
    label='centimeter' if src=='cm' else 'inch'
    return (f'<section class="picks"><h2>Common {label} measurements in {target}</h2>'
            f'<div class="measure-links">{measured_links(src,anchors[src])}</div></section>')

def nearby(src,n):
    left,right=neighbors(src,n)
    if not left and not right:return ''
    return (f'<section class="nearby"><h2>Measurements near {number(n)} {src}</h2>'
            +''.join(f'<div class="measure-links">{measured_links(src,vals)}</div>'
                     for vals in (left,right) if vals)+'</section>')

def height_path(total):
    feet,ins=divmod(total,12)
    return f'/{feet}-{ins}-in-cm' if ins else f'/{feet}-feet-in-cm'

def other_measures(src,n,inch,cm):
    raw=number(n)
    ft,rem=divmod(inch.quantize(D('0.0001'),rounding=ROUND_HALF_UP),D(12))
    feet=f'{int(ft)} ft {number(rem,4)} in'
    metric=number(cm)
    height=f'/cm-to-feet-and-inches#cm={metric}'
    matching='/'+raw.replace('.','-')+('-inch-in-mm' if n==1 else '-inches-in-mm')
    mm=matching if src=='in' and matching in extras else panel_url(src,'mm',raw)
    meters=panel_url(src,'m',raw)
    rows=[(link(mm,'Millimeters'),number(cm*10)+' mm'),
          (link(meters,'Meters'),number(cm/100)+' m'),
          (link(height,'Feet and inches'),('≈ ' if ft*12+rem!=inch else '')+feet)]
    opposite=TARGET[src]
    result=inch if src=='cm' else cm
    # Reverse an exact known value. Otherwise seed the output side with the
    # original value, so the calculator never consumes a rounded decimal.
    rev=routes[opposite].get(result)
    if rev not in chosen:
        rev=DIRECTION[opposite]+'#result='+raw
    value=number(result)
    source='cm' if src=='cm' else ('inch' if n==1 else 'inches')
    reverse_text=(f'Convert {value} {opposite} back to {raw} {source}' if D(value)==result
                  else f'Check the reverse conversion from inches to {raw} cm')
    return (f'<h2>{raw} {source} in other units</h2>'+table(['Unit','Length'],rows)
            +'<p>'+link(rev,reverse_text)+'</p>')

def use_case(src,inch,cm):
    body=''
    total=int(inch.to_integral_value(rounding=ROUND_HALF_UP))
    if src=='cm' and 140<=cm<=200:
        feet,rem=divmod(total,12)
        diff=(total*D('2.54')-cm)*10
        nearest=f'{feet} ft {rem} in'
        relation=('exactly the same height' if not diff else
                  f'{number(abs(diff))} mm '+('taller' if diff>0 else 'shorter'))
        body+=(f'<h2>How tall is {number(cm)} cm in feet and inches?</h2>'
               f'<p>For a form that takes whole inches, enter {link(height_path(total),nearest)}. '
               f'That height measures {number(total*D("2.54"))} cm, {relation}. '
               f'If the form accepts meters, enter {number(cm/100)} m.</p>')
    elif number(cm) in examples:
        body+='<h2>Checking the fit</h2><p>'+esc(examples[number(cm)])+'</p>'
    if src=='in' and inch in (14,16,27,32,55,65,100,120):
        device='tv' if inch in (55,65) else 'monitor' if inch in (27,32) else 'laptop-screen' if inch in (14,16) else 'projector-screen'
        page=f'/{int(inch)}-inch-{device}-dimensions'
        body+=(f'<h2>What if this is a screen?</h2><p>On a 16:9 display, a {number(inch)}-inch diagonal '
               f'gives a visible width of about {number(float(cm)*16/hypot(16,9),2)} cm and a height of '
               f'{number(float(cm)*9/hypot(16,9),2)} cm. {link(page,"Compare the display dimensions")}.</p>')
    return body

def add_numbers():
    for src,catalog in routes.items():
        target=TARGET[src]
        for n,path in catalog.items():
            raw=number(n)
            if path not in chosen:
                move(path,equivalents.get(path,panel_url(src,target,raw)));continue
            inch,cm=standard_units(n,src=='cm')
            result=inch if src=='cm' else cm
            source='cm' if src=='cm' else ('inch' if n==1 else 'inches')
            unit=('inch' if inch==1 else 'inches') if src=='cm' else 'cm'
            title=f'{raw} {source} to '+('inches' if src=='cm' else 'cm')
            exact=result==D(number(result))
            summary=f'{raw} {source} '+('is exactly' if exact else 'is approximately')+f' {number(result)} {unit}.'
            op='=' if result==D(number(result,4)) else '≈'
            seo=f'{title} {op} {number(result,4)} {unit}'
            rel=[DIRECTION[src],'/cm-to-inch-chart' if src=='cm' else '/inch-to-cm-chart',
                 '/how-to-read-a-ruler','/decimal-inches-to-fractions']
            if src=='in' and inch==int(inch) and 36<=inch<=96:rel.insert(2,height_path(int(inch)))
            if src=='cm' and 140<=cm<=200:rel.insert(2,'/cm-to-feet-and-inches')
            body=(result_sections(n,src)+use_case(src,inch,cm)
                  +other_measures(src,n,inch,cm)+nearby(src,n))
            if path=='/0-5-inch-in-cm':
                seo='1/2 inch to cm = 1.27 cm (0.5 inch)'
                body='<h2>The 1/2 inch mark</h2>'+fraction_drawing(Fraction(1,2))+'<p>Half an inch is the eighth line on a ruler divided into sixteenths. It measures exactly 12.7 mm.</p>'+body
            if src=='cm' and 140<=cm<=200:
                rounded=int(inch.to_integral_value(rounding=ROUND_HALF_UP))
                desc=summary+f' For a height rounded to the nearest inch, use {rounded//12} ft {rounded%12} in. Check the difference and your tape reading.'
            elif src=='in':
                desc=summary+f' Find {number(cm*10)} mm on a tape, see the multiplication by 2.54 and check the closest marks on four inch scales.'
            else:
                desc=summary+f' Compare the nearest ruler marks for {raw} cm, their errors in millimeters and the conversion in feet and inches.'
            calc=dict(value=raw,src=names[src].lower(),start=src,factor=number(factors[src]/factors[target],15),
                      target=names[target],unit=target,out=number(result))
            add(path,title,summary,'length','detail',body,rel,calc=calc,seo=seo,description=desc,
                sitemap=path not in link_only,featured=path in anchors[src].values())

    for total in range(36,97):
        path=height_path(total)
        assert path in legacy
        ft,ins=divmod(total,12)
        cm=total*D('2.54')
        label=f'{ft}′{ins}″'
        h=f'{ft} feet'+(f' {ins} inch'+('es' if ins!=1 else '') if ins else '')
        rel=['/height-converter','/height-chart','/cm-to-feet-and-inches','/height-conversion-guide']
        exact=routes['in'].get(D(total))
        if exact in chosen:rel.insert(0,exact)
        calc=dict(value=total,src='total inches',factor='2.54',target='Centimeters',unit='cm',out=number(cm),
                  feet=ft,inches=ins)
        add(path,f'{label} in cm',f'{h} is exactly {number(cm)} cm, or {total} inches.',
            'height','detail',height_body(total),rel,seo=f'{h} in cm = {number(cm)} cm',calc=calc)

def screen_dims(diagonal,ratio):
    x,y=map(int,ratio.split(':'));s=diagonal*2.54/hypot(x,y)
    return x*s,y*s
def spec_table(s):
    if s['section']=='dimensions':
        return table(['Measurement','Inches','Centimeters'],[(esc(label),' × '.join(number(x) for x in row),' × '.join(number(D(str(x))*D('2.54')) for x in row)) for label,row in s['rows']])
    if s['section']=='fractions':
        return table(['Ruler mark','Decimal inches','Millimeters'],[(esc(l),number(v),number(v*25.4)) for l,v in s['rows']])
    if s.get('resolutionRows'):
        return table(['Display','Pixels','Exact ratio'],[(esc(l),f'{x} × {y}',f'{x//gcd(x,y)}:{y//gcd(x,y)}') for l,x,y in s['resolutionRows']])
    if s.get('sidesRows'):
        return table(['Display','Area','Diagonal'],[(esc(l),number(w*h)+' cm²',number(hypot(w,h),2)+' cm') for l,w,h in s['sidesRows']])
    rows=[]
    for label,diag,ratio in s['rows']:
        w,h=screen_dims(diag,ratio)
        if s.get('portrait'):w,h=h,w
        rows.append((esc(label),number(w,2)+' cm',number(h,2)+' cm',number(w*h,2)+' cm²'))
    return table(['Display','Width','Height','Area'],rows)

def add_library():
    for spec in reference_pages(pages):
        # A measurement guide can embed the same preset as its numeric result.
        if 'example' in spec:
            spec['calc'] = pages[spec['example']]['calc']
        if 'dimensions_cm' in spec:
            values = spec.pop('dimensions_cm')
            spec['preset'] = dict(unit='cm', values=values, figure=size_figure(values))
        add(**spec)
    for path,s in records.items():
        if path in pages or path[1:] in policy['groupedReferences']:continue
        value=s['rows'][0]
        if s['section']=='screens':
            _,d,r=value
            w,h=screen_dims(d,r);draw=size_figure([w,h],screen=True)
            preset=dict(mode='size',diag=d,ratio=r,figure=draw)
            related=['/monitor-size-comparison-chart','/screen-size-converter','/how-to-measure-screen-size']
            if 'tv-' in path:related=['/65-inch-tv-dimensions','/55-inch-tv-dimensions','/tv-size-in-cm']+related
        else:
            values=value[1]
            draw=size_figure([x*2.54 for x in values])
            preset=dict(unit='in',values=values,figure=draw)
            related=['/frame-opening-vs-photo-size','/4x6-photo-size-in-cm','/11x14-frame-size-in-cm'] if len(values)==2 else ['/box-interior-vs-exterior-dimensions','/dimensions/22x14x9-inches-to-cm','/shipping-box-size-chart']
        body=f'<h2>Size comparison</h2><p>{esc(s["purpose"])}</p>'+spec_table(s)
        body+=f'<h2>How to measure</h2><p>{esc(s["method"])}</p><p>{esc(s["limit"])}</p>'
        add(path,s['title'].split(': ')[0],s['answer'],s['section'],'size',body,related,preset=preset,description=s['description'])
    for source,target in policy['groupedReferences'].items():
        if '/'+source in SPECIAL_PATHS:continue
        s=records['/'+source]
        section=f'<section id="{source}"><h2>{esc(s["title"])}</h2><p>{esc(s["answer"])}</p><p>{esc(s["purpose"])}</p>'+spec_table(s)+f'<p>{esc(s["method"])}</p><p>{esc(s["limit"])}</p></section>'
        pages['/'+target]['body']+=section
        move('/'+source,'/'+target+'#'+source)
    for a,b in policy['merge'].items():
        move('/'+a,'/'+b)

def add_hubs():
    move('/measurement-guides','/guides')
    blog=prepare_guides(pages,factors,names,number)
    for key,title,desc in [
        ('length','Length converters','Choose two units or look up a specific length in an inch and centimeter chart.'),
        ('height','Height tools','Find the centimeter equivalent of a height or turn a metric measurement into feet and inches.'),
        ('screens','Screen size tools','Start with a diagonal, a resolution or the space available on your desk.'),
        ('fractions','Fraction converters','Convert a ruler mark to a decimal, find the nearest fraction or check the metric equivalent.'),
        ('charts','Conversion charts','Look up exact measurements and rounded ruler marks side by side.'),
        ('guides','Measurement guides','Learn to read a ruler, convert units and check the fit of everyday objects.')]:
        body=''
        if key=='guides':
            add(hubs[key][0],title,desc,key,'hub',blog=blog)
            continue
        if key=='charts':
            for k,(_,label) in list(hubs.items())[:5]:
                urls=[p for p,r in pages.items() if r['section']==k and r['kind']=='chart']
                if urls:body+='<section><h2>'+label+'</h2>'+listlinks(urls)+'</section>'
        else:
            for group,label in [('tool','Calculators'),('size','Size comparisons'),('chart','Reference charts'),('guide','How to measure')]:
                urls=[p for p,r in pages.items() if r['section']==key and r['kind']==group and not r.get('extra')=='game']
                if key=='length' and group=='tool':
                    from length_directory import directory_links
                    popular,other=directory_links('in')
                    listed={u for u,_ in popular} | {u for u,_,_ in other}
                    urls=[u for u in urls if u not in listed]
                if urls:body+='<section><h2>'+label+'</h2>'+listlinks(urls)+'</section>'
            if key=='height':body+='<section><h2>Frequently used heights</h2>'+listlinks(['/5-3-in-cm','/5-7-in-cm','/5-8-in-cm','/6-feet-in-cm'])+'</section>'
        if key=='length':
            body+='<p>See <a href="/guides">measurement guides</a> for practical examples or check <a href="/conversion-methodology">how conversions are calculated and rounded</a>.</p>'
        if key=='height':
            tool=pages[nav_paths[key]]
            add(hubs[key][0],title,tool['summary'],key,'hub',body,description=desc,
                extra=tool['extra'],amp_calc=pages['/5-8-in-cm']['calc'])
        else:
            add(hubs[key][0],title,desc,key,'hub',body)
    add('/conversion-methodology','Conversion methodology','One international inch is exactly 2.54 centimeters. We keep the full value until the display step.','site','policy',
        '<h2>Reference units</h2><p>One foot equals 12 inches and one yard equals 3 feet. The standard foot is the international foot. Historical survey units are identified separately. For a local or historical measure, check the convention on the conversion page against the original record.</p>'+table(['Unit','Equivalent'],[('1 inch','25.4 mm'),('1 foot','0.3048 m'),('1 yard','0.9144 m'),('1 mile','1,609.344 m')])+'<p>Source: <a href="https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9">NIST Guide to the SI, conversion factors</a>.</p><h2>Area and scale</h2><p>The <a href="/area-converter">area converter</a> uses square meters as the common unit. To convert square feet, square the length factor once. One square foot equals 0.3048 × 0.3048 = 0.09290304 m². An acre is already an area, so multiply by 43,560 to get square feet. The area tables use the full ratio before displaying up to ten significant digits.</p><h2>Precision and diagrams</h2><p>The ≈ sign indicates an approximate reading. A <a href="/decimal-inches-to-fractions">fractional ruler mark</a> is the nearest division at the selected spacing. When a positive measurement falls exactly halfway, use the higher mark. For example, 3/32 inch lies halfway between 1/16 and 1/8 inch, so the nearest sixteenth shown is 1/8 inch. Diagrams illustrate proportions and do not measure physical lengths on the display.</p>',related=['/how-to-round-measurements','/measurement-accuracy-vs-precision'])
    add('/about-us','About us','Inch is CM helps you compare measurements in inches, centimeters and other length units.','site','policy',
        (ROOT/'templates/about-us.html').read_text(encoding='utf-8'))
    add('/privacy-policy','Privacy policy','The preview calculates measurements in your browser. It does not send entries to a calculator service.','site','policy',
        '<h2>Local data</h2><p>Offline mode can store site assets in your browser. Clearing site data removes cached files. Use the copy control only when you want a result on your clipboard.</p><h2>External services</h2><p>Analytics are off in this preview. Standalone AMP pages load components from the AMP CDN. The portable file embeds its local assets and performs calculations offline. External reference links open third-party websites with their own privacy terms.</p>')
    add('/terms-of-service','Terms of use','These tools provide length conversions and illustrative comparisons for general use.','site','policy',
        '<h2>Checking measurements</h2><p>Use the measured object and manufacturer specifications for fit. Printed sizes, screen housings, packed dimensions and tolerances can differ from a nominal measurement.</p><h2>Results</h2><p>Check the unit, rounding and input order before using any result. The service is provided as available, without a guarantee that a measurement fits a particular use.</p>')
    add('/sitemap','Site map','Browse tools, tables, practical guides and every published measurement.','site','index')
    body=''
    for k,heading in [('home','Home'),('hub','Topics'),('tool','Tools'),('chart','Charts'),('size','Size comparisons'),('guide','Measurement guides'),('detail','Measurements'),('area-result','Area measurements'),('policy','About this site')]:
        urls=[p for p,r in pages.items() if r['kind']==k]
        body+='<section><h2>'+heading+'</h2>'+listlinks(urls)+'</section>'
    pages['/sitemap']['body']=body
    move('/site-map','/sitemap')

def complete_mapping():
    for p in legacy:
        if p in pages or p in merged:continue
        if p in equivalents:
            move(p,equivalents[p]);continue
        m=re.fullmatch(r'/fraction-(\d+)-(\d+)-inch-to-(mm|cm)',p)
        if m:
            move(p,f'/fraction-inch-to-{m[3]}-chart#frac-{m[1]}-{m[2]}');continue
        m=re.fullmatch(r'/(\d+(?:-\d+)?)-(mm|inch|inches|foot|feet|meter|meters)-(?:in|to)-(mm|inches|cm|feet)',p)
        if m:
            val=m[1].replace('-','.')
            move(p,'/feet-to-cm#ft-'+m[1] if m[2] in ('feet','foot') else panel_url(slugs[m[2]],slugs[m[3]],val));continue
        if '-to-' in p:
            a,b=p[1:].split('-to-')
            if a in slugs and b in slugs:
                move(p,panel_url(slugs[a],slugs[b],1));continue
        raise ValueError('Unmapped '+p)
    assert restored<=pages.keys() and pending<=merged.keys()
    assert all(merged[k]==v and v in pages for k,v in equivalents.items())
    assert preserve<=set(pages),preserve-set(pages)
    for path,t in merged.items():
        assert t.split('#')[0] in pages,(path,t)
    assert not set(merged)&pages.keys()
    for p,r in pages.items():
        key=r['section'];links=list(r['related'])
        if r['kind']=='tool':
            if key in hubs: links.append(hubs[key][0])
        elif key in topics:
            links+=[hubs[key][0],*topics[key]]
        if r['kind']=='guide':links.insert(0,'/guides')
        if r['kind']=='chart':links.insert(0,'/conversion-charts')
        if r['kind']=='hub':links=[]
        clean=[]
        for dest in links:
            dest=merged.get(dest,dest).split('#')[0]
            if dest!=p and dest in pages and dest not in clean:clean.append(dest)
        r['related']=clean[:6]
def make():
    from length_directory import direction_pages
    from area_pages import area_pages
    from length_scenarios import add_length_scenarios
    pages.clear();merged.clear()
    add_numbers()
    for spec in extra_pages(sorted(extras), factors, number):
        add(**spec)
    add_length_scenarios(pages)
    add_dimensions()
    add_library()
    add_special_results(pages,merged)
    add_tools()
    for path,a,b,d in direction_pages():
        add(path,d['title'],d['summary'],'length','tool',description=d['description'],
            direction=d,units=(a,b))
    for spec in area_pages():
        add(**spec)
    add_hubs()
    complete_mapping()
    return pages,merged

if __name__=='__main__':
    from collections import Counter
    make()
    print(len(pages),len(merged),Counter(r['kind'] for r in pages.values()))
