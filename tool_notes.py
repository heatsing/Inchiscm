"""Editorial content for converters, supplied at build time and visible without JS."""
from decimal import Decimal as D, ROUND_HALF_UP
from fractions import Fraction
import json
from pathlib import Path

DATA=Path(__file__).parent/'data'
NOTES={}
for group in ('core','pair','special'):
    records=json.loads((DATA/f'{group}_copy.json').read_text(encoding='utf-8'))
    if NOTES.keys() & records.keys():
        raise ValueError('Duplicate converter notes')
    NOTES.update(records)

def mixed(frac):
    whole, rest=divmod(frac,1)
    return ' '.join(([str(whole)] if whole else [])+([str(rest)] if rest else [])) or '0'

def reference_table(path, note, pair, names, factors, number, pages):
    if 'table' in note:
        table=note['table']
        return table['columns'], table['rows'], note.get('targets',[])
    if path=='/length-converter':
        return ['Unit','Symbol','Millimeters'],[[n,u,format(factors[u],',f')] for u,n in names.items()],[]
    a,b=pair
    heads=[names[a],names[b]]
    if a=='in' and b in ('cm','mm'):
        heads=['Fraction','Decimal in',b]
    if b=='in' and a in ('cm','mm'):
        heads=[a,'Inches','Nearest 1/16 in']
    if b=='ft':
        heads=[a,'Feet','Feet + inches']
    rows=[];links=[]
    for val in note['values']:
        x=D(str(val)); y=x*factors[a]/factors[b]
        display=number(y,6)
        if D(display)!=y:display='≈ '+display
        row=[number(x),display];link=None
        if a=='in' and b in ('cm','mm'):
            f=Fraction(x);row=[mixed(f),number(x),display]
            if x<=1:
                target=f'/fraction-{f.numerator}-{f.denominator}-inch-to-{b}'
                link=target if target in pages else f'/fraction-inch-to-{b}-chart#frac-{f.numerator}-{f.denominator}'
                if x==D('0.5') and b=='cm':link='/0-5-inch-in-cm'
        elif b=='in' and a in ('cm','mm'):
            mark=int((y*16).quantize(D(1),rounding=ROUND_HALF_UP))
            row.append(mixed(Fraction(mark,16))+'″')
            candidate='/'+number(x).replace('.','-')+'-cm-in-inches'
            if a=='cm' and candidate in pages:link=candidate
        elif b=='ft':
            total=(y*12).quantize(D('.01'),rounding=ROUND_HALF_UP)
            feet,inches=divmod(total,12)
            row.append(f'{feet}′ {number(inches,2)}″')
        rows.append(row);links.append(link)
    return heads,rows,links

def copy_for(path, pair, names, factors, number, pages):
    rec=NOTES[path]
    result={'seo':rec['seo'],'description':rec['description'],'summary':rec['intro'],
            'related':rec['related'][:], 'note':rec.copy()}
    if path.endswith('-dimensions'):
        return result
    heads,rows,targets=reference_table(path,rec,pair,names,factors,number,pages)
    assert len(heads)>=2 and all(len(r)==len(heads) for r in rows)
    assert not targets or len(targets)==len(rows)
    result['note'].update(columns=heads,rows=rows,targets=targets or [None]*len(rows))
    return result
