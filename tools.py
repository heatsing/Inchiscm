"""Server-rendered controls. Every calculator has a readable default value."""
from decimal import Decimal
from html import escape
from math import hypot


def _field(key, name, value, unit="", mode="decimal"):
    label = f"{name} {unit}".strip()
    return (f'<label class="tb-field"><span>{name}</span><span class="tb-value">'
            f'<input type="text" autocomplete="off" name="{key}" value="{value}" inputmode="{mode}"'
            f' spellcheck="false" aria-label="{label}"><i>{unit}</i></span></label>')


def _select(key, title, entries, initial, hidden=False):
    options = "".join(f'<option value="{k}"{" selected" if k == initial else ""}>{v}</option>' for k, v in entries)
    attr = " hidden" if hidden else ""
    return f'<label class="tb-field"{attr}><span>{title}</span><select name="{key}">{options}</select></label>'


def _modes(entries, initial):
    buttons = "".join(f'<button type="button" data-mode="{k}" aria-pressed="{str(initial == k).lower()}">{v}</button>'
                      for k, v in entries)
    return f'<div class="tb-switch" role="group" aria-label="Calculation mode">{buttons}</div>'


def _group(fields, modes="", active=""):
    attr = f' data-modes="{modes}"' if modes else ""
    hidden = ' hidden' if modes and active not in modes.split() else ""
    return f'<div class="tb-group"{attr}{hidden}>{fields}</div>'


def _height(slug, preset=None):
    mode = 'cm' if slug.startswith('/cm-') else 'ft'
    decimal = slug == '/feet-to-cm'
    if preset is not None:
        feet, inches, cm = int(preset['feet']), Decimal(str(preset['inches'])), Decimal(str(preset['out']))
    else:
        feet, inches, cm = ('5.7','0','173.736') if decimal else ('5','8','172.72')
    inputs = _modes([('ft','Feet & inches'),('cm','Centimeters')], mode)
    inputs += _group(_field('feet','Feet',feet,'ft') + _field('inches','Inches',inches,'in','text'), 'ft', mode)
    inputs += _group(_field('cm','Centimeters',cm,'cm'), 'cm', mode)
    hint = ('5.7 feet means 5 feet and 8.4 inches. For 5 feet 7 inches, enter 5 and 7 separately.' if decimal
            else 'For 1.75 meters, enter 175 in the centimeters field.' if mode == 'cm'
            else 'Half inches work too. Type 6 1/2 or 6.5 in the inches field.')
    inputs += f'<p class="tb-hint">{hint}</p>'
    if preset is not None:
        imperial, metric = f'{feet} ft {inches} in', f'{cm} cm'
        answer, alternate = (metric, imperial) if mode == 'ft' else (imperial, metric)
        return inputs, answer, f'{alternate}  ·  {cm / 100} m  ·  {feet * 12 + inches} in'
    if decimal:
        return inputs, '173.736 cm', '5 ft 8.4 in  ·  1.73736 m  ·  68.4 in'
    return inputs, ('5 ft 8 in' if mode == 'cm' else '172.72 cm'), '68 in  ·  1.7272 m'


def _dimensions(slug):
    unit = 'cm' if slug.startswith('/cm-') else 'in'
    values = ['55.88','35.56','22.86'] if unit == 'cm' else ['22','14','9']
    inputs = _modes([('2','2D · Flat'),('3','3D · Box')], '3')
    inputs += _group(_select('direction','Convert from',[('in','Inches to centimeters'),('cm','Centimeters to inches')],unit))
    inputs += _group("".join(_field(f'side{i}', name, v, unit) for i, (name, v) in enumerate(zip(('Length','Width','Height'),values))))
    inputs += ('<label class="tb-field"><span>Or paste a full size</span><input type="text" autocomplete="off" '
               'name="pasted" placeholder="e.g. 8 × 10 or 22 × 14 × 9" spellcheck="false"></label>')
    hint = ('For a box, paste all three sides in centimeters, such as 40 × 30 × 25.' if unit == 'cm'
            else 'For a flat print, paste two sides in inches, such as 8 × 10.')
    inputs += f'<p class="tb-hint">{hint}</p>'
    return inputs, ('22 × 14 × 9 in' if unit == 'cm' else '55.88 × 35.56 × 22.86 cm'), '2,772 in³ · 45.42 L'


def _ratio(key, label, ratio, hidden=False):
    return _select(key, label, [(v,v) for v in ('16:9','16:10','21:9','3:2','4:3')], ratio, hidden)


def _screen(slug):
    mode = ('ppi' if 'ppi' in slug else 'diagonal' if 'diagonal' in slug else 'ratio' if 'aspect-ratio' in slug else 'size')
    ratio, diag = '16:9', 27
    if '21-9' in slug or 'ultrawide' in slug:
        ratio, diag = '21:9', 34
    elif '16-10' in slug:
        ratio, diag = '16:10', 16
    elif '4-3' in slug:
        ratio = '4:3'
    elif 'tv' in slug:
        diag = 55
    elif 'laptop' in slug or slug == '/screen-dimensions-calculator':
        diag = 15.6
    elif 'tablet' in slug:
        diag = 11
    elif 'projector' in slug:
        diag = 100
    elif mode == 'ppi':
        diag = 24
    inputs = _modes([('size','Size'),('compare','Compare'),('diagonal','Diagonal'),('ppi','PPI'),('ratio','Ratio')], mode)
    inputs += _group(_field('diag','Diagonal',diag,'in') + _ratio('ratio','Aspect ratio',ratio,mode=='ppi'), 'size compare ppi', mode)
    inputs += _group(_field('diag2','Second diagonal',32,'in') + _ratio('ratio2','Second ratio','16:9'), 'compare', mode)
    inputs += _group(_field('width','Width',40) + _field('height','Height',30)
                     + _select('unit','Unit',[('cm','cm'),('in','in')],'cm'), 'diagonal', mode)
    inputs += _group(_field('pxw','Pixel width',1920,'px','numeric') + _field('pxh','Pixel height',1080,'px','numeric'), 'ppi ratio', mode)
    hint = {'ppi':'Use the physical diagonal and native resolution, even if the desktop is scaled.',
            'ratio':'For a portrait image, enter the shorter pixel count as its width.',
            'size':'Measure the visible panel. Allow extra space for the frame and stand when checking fit.',
            'diagonal':'Measure the lit area with the same unit for both sides.'}[mode]
    inputs += f'<p class="tb-hint">{hint}</p>'
    x, y = map(int, ratio.split(':'))
    factor = diag * 2.54 / hypot(x,y)
    values = {
        'ppi': ('91.79 PPI','1,920 × 1,080 pixels at 24 inches'),
        'ratio': ('16:9','1,920 × 1,080 pixels'),
        'diagonal': ('50 cm','19.69 in diagonal'),
        'size': (f'{x * factor:.2f} × {y * factor:.2f} cm', 'Visible width × height')
    }
    return inputs, *values[mode]


def _fraction(slug):
    read = slug.startswith('/fractions-to-')
    inputs = _group(_field('fraction','Inches','1 3/8' if read else '1.375','in','text'))
    inputs += _group(_select('denominator','Ruler divisions',[(str(d), f'Nearest 1/{d} inch') for d in (2,4,8,16,32,64)],'16'))
    hint = ('Leave a space after the whole inches, as in 2 11/16.' if read else
            'Try 0.6 inches with sixteenths, then switch to thirty-seconds to compare the rounding error.')
    inputs += f'<p class="tb-hint">{hint}</p>'
    return inputs, ('1.375 in' if read else '1 3/8 in'), '34.925 mm · 3.4925 cm'


def _game():
    choices = ''.join(f'<label><input type="radio" name="level" value="{k}"{" checked" if k=="easy" else ""}>'
                      f'<span><b>{k.title()}</b><small>{info}</small></span></label>'
                      for k, info in [('easy','Whole inches and centimeters'), ('medium','Decimal inches and fractions'),
                                      ('hard','Mixed numbers, ruler marks and sizes')])
    return ('<section class="toolbox tb-game" data-tool="game" aria-label="Conversion quiz"><div data-round>'
            '<h2>Choose your challenge</h2><p>10 questions. Earn 100 points for each correct answer.</p>'
            f'<div class="tb-levels">{choices}</div><button type="button" class="tb-primary" data-start>Start game</button>'
            '</div></section>')


def tool_markup(kind, slug, preset=None):
    if kind == 'game':
        return _game()
    if kind == 'height':
        inputs, value, units = _height(slug, preset)
    else:
        inputs, value, units = {'dimensions': _dimensions, 'screen': _screen, 'fraction': _fraction}[kind](slug)
    return f"""<section class="toolbox" data-tool="{kind}" data-toolpath="{escape(slug,quote=True)}" aria-label="Interactive converter">
  <div class="tb-control" role="group" aria-label="Measurement controls">
    {inputs}
    <div class="tb-actions">
      <button type="button" class="tb-primary" data-copy>Copy result</button>
      <button type="button" data-link hidden>Copy link</button>
      <button type="button" data-reset>Reset</button>
    </div>
    <div class="tb-status" role="status"></div>
  </div>
  <div class="tb-panel" role="group" aria-label="Conversion result">
    <div class="tb-output" aria-live="polite" aria-atomic="true">
      <span class="tb-caption">Converted value</span><strong>{value}</strong><div class="tb-equation">{units}</div>
    </div>
    <div class="tb-figure"></div>
  </div>
</section>"""
