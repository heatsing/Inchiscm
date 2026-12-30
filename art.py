"""Inline vector diagrams. Screen and box dimensions are scaled using the input data."""
from math import hypot
from markupsafe import Markup
import json
from pathlib import Path

icons=json.loads((Path(__file__).parent/'data/icons.json').read_text())
def icon(k,n=20):
    return Markup(f'<svg aria-hidden="true" width="{n}" height="{n}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round">{icons[k]}</svg>')
logo='''<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="39" height="39" viewBox="0 0 40 40">
<rect width="40" height="40" rx="11" fill="#086949"/><path d="M8 24h24m-6-6 6 6-6 6M14 18l-6 6 6 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
<path stroke="#b7f1c9" stroke-width="1.8" d="M8 7v6m6-6v4m6-4v6m6-6v4m6-4v6"/></svg>'''
def art(key):
    strokes=['#22634a','#1c5b73','#855622','#5e4d8f']
    pale=['#d4f1dd','#d5edf1','#f9e9cd','#e9e4fb']
    i=('height','screens','dimensions','fractions').index(key)
    c,p=strokes[i],pale[i]
    inner={
      'height': f'''<path d="M49 94H141M65 11H117"/><path stroke-dasharray="2 4" d="M65 15V89"/>
<path d="M61 19l4-6 4 6m-8 66 4 6 4-6"/><rect x="122" y="10" width="14" height="84" rx="2" fill="{p}"/>
{''.join(f'<path d="M122 {16+i*6}h{7 if i%2==0 else 4}"/>' for i in range(13))}
<circle cx="95" cy="23" r="8" fill="{p}"/><path fill="{p}" d="M81 62V43q0-8 8-8h12q8 0 8 8v19q0 5-5 1V46v44q0 6-8 3L95 62l-1 31q-8 3-8-3V46v17q-5 4-5-1Z"/>''',
      'screens':f'''<rect x="42" y="20" width="116" height="67" rx="5" fill="white"/><rect x="47" y="25" width="106" height="56" rx="1" fill="{p}"/>
<path d="M91 87l-3 10h24l-3-10M78 97h44M42 13h116M42 9v8m116-8v8m7 3v67m-4-67h8m-8 67h8"/>
<path stroke-dasharray="4 4" d="m54 75 92-44"/><path d="M54 68v7l8 1m76-46 8 1v8"/>''',
      'dimensions':f'''<path fill="{p}" d="M52 36l45-21 51 19v44l-45 19-51-20Z"/><path fill="white" d="M52 36l45-21 51 19-45 21Z"/><path d="M103 55v42M73 26l51 20v13l6-3V43L79 23Z" fill="{p}"/>
<path d="M45 36v41m-4-41h8m-8 41h8m106-43v44m-4-44h8m-8 44h8M51 28l44-21M50 25l3 6M93 4l3 6"/>
<path d="m62 66 15 6m-15-1 9 4"/>''',
      'fractions': f'''<g transform="rotate(-13 100 56)"><rect x="36" y="36" width="128" height="43" rx="4" fill="{p}"/>
{''.join(f'<path d="M{44+i*7} 36v{20 if i%4==0 else 14 if i%2==0 else 8}"/>' for i in range(17))}
<path d="M44 28v-7h84v7M86 25v-8"/><circle cx="151" cy="66" r="4" fill="white"/>
<path d="M45 67h81" stroke-dasharray="2 5"/></g>'''
    }[key]
    return Markup(f'<svg class="art" viewBox="0 0 200 110" aria-hidden="true"><ellipse fill="{p}" opacity=".48" cx="100" cy="58" rx="80" ry="45"/><g fill="none" stroke="{c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{inner}</g></svg>')

def size_figure(sides,unit='cm',screen=False):
    a,b=sides[:2]
    k=min(270/a,145/b)
    w,h=a*k,b*k
    x,y=(430-w)/2,(222-h)/2
    extra=''
    if len(sides)==3:
        dx=52
        x-=dx/2
        y+=15
        extra=f'<path fill="#afddc4" d="M{x} {y}l52-30h{w}l-52 30zm{w} 0 52-30v{h}l-52 30Z"/><text x="{x+w+33}" y="{y-26}">{sides[2]:g} {unit}</text>'
    if screen:
        extra+=f'<path d="M{x} {y+h}l{w} {-h}" stroke-dasharray="6 6"/><rect x="165" y="95" width="100" height="30" rx="5" fill="white"/><text x="215" y="116">{hypot(a,b)/2.54:.1f} in</text>'
    return f'''<svg class="diagram" role="img" aria-label="Dimensions in {unit}" viewBox="0 0 430 245" fill="#0d6044" text-anchor="middle" font-size="15">
<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" fill="#e5f8ec" stroke="#0d6044" stroke-width="1.5"/>
<g stroke="#0d6044" stroke-width=".9">{extra}<path d="M{x} {y+h+14}h{w}m0-4v8m{-w} 0v-8 M{x-12} {y}v{h}m-4 0h8m0 {-h}h-8"/></g>
<text x="{x+w*.5}" y="{y+h+35}">{a:.2f} {unit}</text><text x="{x-25}" y="{y+h*.5}" transform="rotate(-90 {x-25} {y+h*.5})">{b:.2f} {unit}</text></svg>'''
