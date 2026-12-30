"""Server-rendered controls. Every calculator has a readable default value."""
from decimal import Decimal
from fractions import Fraction
from html import escape
from math import gcd, hypot, prod


def _field(key, name, value, unit="", mode="decimal", hidden=False):
    label = f"{name} {unit}".strip()
    attr = " hidden" if hidden else ""
    return (f'<label class="tb-field"{attr}><span>{name}</span><span class="tb-value">'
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
    mode = (preset or {}).get('mode', 'cm' if slug.startswith('/cm-') else 'ft')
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


def _num(value, digits=4):
    """Use the same precision and unpadded decimals as static/tools.js."""
    return f'{value:.{digits}f}'.rstrip('0').rstrip('.')


def _ratio_text(width, height):
    a, b = round(width * 1e6), round(height * 1e6)
    divisor = gcd(a, b)
    return f'{a // divisor}:{b // divisor}'


def _dimensions(slug, preset=None):
    unit = preset['unit'] if preset else ('cm' if slug.startswith('/cm-') else 'in')
    defaults = [55.88, 35.56, 22.86] if unit == 'cm' else [22, 14, 9]
    values = list(map(float, preset['values'])) if preset else defaults
    if unit not in ('cm', 'in') or len(values) not in (2, 3) or not all(x > 0 for x in values):
        raise ValueError(f'Invalid dimensions for {slug}')
    flat = len(values) == 2
    labels = ('Width', 'Height', 'Depth') if flat else ('Length', 'Width', 'Height')
    inputs = _modes([('2','2D · Flat'),('3','3D · Box')], str(len(values)))
    inputs += _group(_select('direction','Convert from',[('in','Inches to centimeters'),('cm','Centimeters to inches')],unit))
    fields = values + defaults[len(values):]
    inputs += _group(''.join(_field(f'side{i}', label, _num(fields[i], 9), unit, hidden=i >= len(values))
                             for i, label in enumerate(labels)))
    inputs += ('<label class="tb-field"><span>Or paste a full size</span><input type="text" autocomplete="off" '
               'name="pasted" placeholder="e.g. 8 × 10 or 22 × 14 × 9" spellcheck="false"></label>')
    hint = ('For a flat print, paste two sides in centimeters, such as 20 × 30.' if unit == 'cm' and flat
            else 'For a box, paste all three sides in centimeters, such as 40 × 30 × 25.' if unit == 'cm'
            else 'For a box, paste all three sides in inches, such as 22 × 14 × 9.' if preset and not flat
            else 'For a flat print, paste two sides in inches, such as 8 × 10.')
    inputs += f'<p class="tb-hint">{hint}</p>'
    target = 'in' if unit == 'cm' else 'cm'
    converted = [v / 2.54 if unit == 'cm' else v * 2.54 for v in values]
    answer = ' × '.join(_num(v, 5) for v in converted) + ' ' + target
    if flat:
        details = f'Area {_num(prod(converted))} {target}²  ·  Ratio {_ratio_text(*values)}'
    else:
        liters = prod(values if unit == 'cm' else converted) / 1000
        details = f'Volume {_num(prod(converted))} {target}³  ·  {_num(liters)} L'
    return inputs, answer, details, 'Width × height' if flat else 'Length × width × height'


def _ratio(key, label, ratio, hidden=False):
    return _select(key, label, [(v,v) for v in ('16:9','16:10','21:9','3:2','4:3')], ratio, hidden)


def _screen_size(diag, ratio):
    x, y = map(int, ratio.split(':'))
    scale = diag / hypot(x, y)
    return scale * x, scale * y


def _screen(slug, preset=None):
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
    preset = preset or {}
    mode = preset.get('mode', mode)
    ratio, diag = preset.get('ratio', ratio), float(preset.get('diag', diag))
    ratio2, diag2 = preset.get('ratio2', '16:9'), float(preset.get('diag2', 32))
    pxw, pxh = int(preset.get('pxw', 1920)), int(preset.get('pxh', 1080))
    inputs = _modes([('size','Size'),('compare','Compare'),('diagonal','Diagonal'),('ppi','PPI'),('ratio','Ratio')], mode)
    inputs += _group(_field('diag','Diagonal',_num(diag, 9),'in') + _ratio('ratio','Aspect ratio',ratio,mode=='ppi'), 'size compare ppi', mode)
    inputs += _group(_field('diag2','Second diagonal',_num(diag2, 9),'in') + _ratio('ratio2','Second ratio',ratio2), 'compare', mode)
    inputs += _group(_field('width','Width',40) + _field('height','Height',30)
                     + _select('unit','Unit',[('cm','cm'),('in','in')],'cm'), 'diagonal', mode)
    inputs += _group(_field('pxw','Pixel width',pxw,'px','numeric') + _field('pxh','Pixel height',pxh,'px','numeric'), 'ppi ratio', mode)
    hint = {'ppi':'Use the physical diagonal and native resolution, even if the desktop is scaled.',
            'ratio':'For a portrait image, enter the shorter pixel count as its width.',
            'compare':'Enter each visible diagonal and aspect ratio to compare screen areas.',
            'size':'Measure the visible panel. Allow extra space for the frame and stand when checking fit.',
            'diagonal':'Measure the lit area with the same unit for both sides.'}[mode]
    inputs += f'<p class="tb-hint">{hint}</p>'
    if mode == 'ratio':
        return inputs, _ratio_text(pxw, pxh), f'{pxw} × {pxh} px  ·  {_num(pxw / pxh)} to 1', 'Aspect ratio'
    if mode == 'ppi':
        density = hypot(pxw, pxh) / diag
        return (inputs, f'{_num(density, 2)} PPI',
                f'{_ratio_text(pxw, pxh)}  ·  {_num(25.4 / density)} mm pixel pitch', 'Pixel density')
    if mode == 'diagonal':
        return inputs, '50 cm', '19.69 in  ·  1200 cm²', 'Screen diagonal'

    def pair(sides, scale):
        return ' × '.join(_num(v * scale, 2) for v in sides)

    first = _screen_size(diag, ratio)
    metric = pair(first, 2.54) + ' cm'
    if mode == 'compare':
        second = _screen_size(diag2, ratio2)
        diff = prod(second) / prod(first) * 100 - 100
        trend = 'larger' if diff > 0 else 'smaller'
        answer = 'Same area' if abs(diff) < 1e-9 else f'{_num(abs(diff), 2)}% {trend}'
        return inputs, answer, f'A   {metric}\nB   {pair(second, 2.54)} cm', 'B compared with A by area'
    details = f'{pair(first, 1)} in  ·  {_num(prod(first) * 2.54**2, 2)} cm²'
    return inputs, metric, details, 'Visible width × height'


def _fraction(slug, preset=None):
    read = slug.startswith('/fractions-to-')
    value = '1 3/8' if read else '1.375'
    divisions = (2, 4, 8, 16, 32, 64)
    denominator = 16
    if preset:
        fraction = Fraction(preset['value'])
        unit = preset['unit']
        if unit not in ('mm', 'cm') or fraction.denominator not in divisions:
            raise ValueError(f'Unsupported fractional conversion for {slug}')
        denominator = max(16, fraction.denominator)
        whole,rest = divmod(fraction,1)
        value = f'{whole} {rest}' if whole and rest else str(fraction)
    inputs = _group(_field('fraction','Inches',value,'in','text'))
    inputs += _group(_select('denominator','Ruler divisions',[(str(d), f'Nearest 1/{d} inch') for d in divisions],str(denominator)))
    hint = ('Leave a space after the whole inches, as in 2 11/16.' if read or preset else
            'Try 0.6 inches with sixteenths, then switch to thirty-seconds to compare the rounding error.')
    inputs += f'<p class="tb-hint">{hint}</p>'
    if preset:
        inches = Decimal(preset['value'])
        other = (f"{_num(inches * Decimal('2.54'), 7)} cm" if unit == 'mm' else
                 f"{_num(inches * Decimal('25.4'), 6)} mm")
        details = f'Ruler {value} in  ·  {_num(inches, 7)} in  ·  {other}'
        caption = 'Millimeters' if unit == 'mm' else 'Centimeters'
        return inputs, f"{preset['out']} {unit}", details, caption
    return inputs, ('1.375 in' if read else '1 3/8 in'), '34.925 mm · 3.4925 cm', 'Converted value'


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
    caption = 'Converted value'
    attrs = ''
    if kind == 'height':
        inputs, value, units = _height(slug, preset)
    elif kind in ('dimensions', 'screen'):
        render = _dimensions if kind == 'dimensions' else _screen
        inputs, value, units, caption = render(slug, preset)
    elif kind == 'fraction':
        inputs, value, units, caption = _fraction(slug, preset)
        if preset:
            attrs = f' data-fraction-unit="{preset["unit"]}"'
    else:
        raise ValueError(f'Unknown tool: {kind}')
    # The preset SVG comes from the site's build-time drawing functions.
    figure = (preset or {}).get('figure', '')
    return f"""<section class="toolbox" data-tool="{kind}" data-toolpath="{escape(slug,quote=True)}"{attrs} aria-label="Interactive converter">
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
      <span class="tb-caption">{caption}</span><strong>{value}</strong><div class="tb-equation">{units}</div>
    </div>
    <div class="tb-figure">{figure}</div>
  </div>
</section>"""


def amp_size_controls(slug, preset):
    """Bind the result page's specific calculation in its AMP companion."""
    mode = preset.get('mode')
    if not mode:
        _, initial, _, caption = _dimensions(slug, preset)
        unit = preset['unit']
        values = preset['values']
        labels = ['Width','Height'] if len(values)==2 else ['Length','Width','Height']
        labels = [f'{name} ({unit})' for name in labels]
        operation, target = ('* 2.54','cm') if unit=='in' else ('/ 2.54','in')
        parts = [f"round(dims.v{i} {operation} * 100000) / 100000" for i in range(len(values))]
        formula = " + ' × ' + ".join(parts) + f" + ' {target}'"
    else:
        _, initial, _, caption = _screen(slug, preset)
        if mode=='size':
            ratio = preset['ratio']
            values = [preset['diag']]
            labels = [f'Diagonal in inches ({ratio})']
            scales = _screen_size(1, ratio)
            formula = " + ' × ' + ".join(f'round(dims.v0 * {x * 254}) / 100' for x in scales) + " + ' cm'"
        elif mode=='compare':
            values = [preset['diag'],preset['diag2']]
            labels = ['A · 16:9 diagonal (in)','B · 16:9 diagonal (in)']
            formula = ("dims.v1 * 1 == dims.v0 * 1 ? 'Same area' : "
                       "round(abs(dims.v1 * dims.v1 / (dims.v0 * dims.v0) - 1) * 10000) / 100 + "
                       "(dims.v1 * 1 > dims.v0 * 1 ? '% larger' : '% smaller')")
        else:
            values = [preset['pxw'],preset['pxh']]
            labels = ['Pixel width','Pixel height']
            formula = ("dims.v0 % 1 != 0 || dims.v1 % 1 != 0 ? 'Enter whole pixels' : "
                       "dims.v0 * 18 == dims.v1 * 43 ? '43:18' : round(dims.v0 / dims.v1 * 10000) / 10000 + ' to 1'")
    state = {f'v{i}':v for i,v in enumerate(values)}
    valid = ' && '.join(f'dims.{key} > 0' for key in state)
    return dict(state=state, fields=list(zip(state,labels,values)),caption=caption,
                initial=initial, expression=f"{valid} ? ({formula}) : '—'")
