"""Selected legacy size and display pages. Static answers share the tool's input order."""
from decimal import Decimal as D
from math import gcd, hypot, prod
from html import escape
from art import size_figure


SIZES = {
    (40, 60): (
        'How much space is left in a 16 × 24 frame?',
        'A recess measuring 16 × 24 inches is 40.64 × 60.96 cm. Centering the print leaves '
        '3.2 mm on each side and 4.8 mm at the top and bottom. Check the visible opening '
        'separately to see whether the frame lip will cover that gap.',
        ['/dimensions/70x100-cm-to-inches', '/dimensions/30x40-cm-to-inches',
         '/frame-opening-vs-photo-size']),
    (70, 100): (
        'Will a mat with a 27 × 39 inch opening crop the image?',
        'The opening measures 68.58 × 99.06 cm. With the poster centered, the mat hides '
        '7.1 mm on each side and 4.7 mm at the top and bottom. Check the position of any '
        'signature or border before cutting the mat.',
        ['/dimensions/50x70-cm-to-inches', '/dimensions/40x60-cm-to-inches',
         '/frame-opening-vs-photo-size']),
    (40, 30, 15): (
        'How much space is left for padding?',
        'If these are inside measurements, a 1 cm lining on all six faces leaves a '
        '38 × 28 × 13 cm space. Starting with the outside measurements would also require '
        'subtracting the wall thickness. A 40 × 30 × 20 cm carton adds 6 L at the same base size.',
        ['/dimensions/40x30x20-cm-to-inches', '/box-interior-vs-exterior-dimensions',
         '/how-to-measure-a-box-for-shipping']),
    (55, 40, 23): (
        'Does a depth of 23 cm fit a 9-inch limit?',
        'Nine inches is 22.86 cm, so a 23 cm bag exceeds that depth by 1.4 mm. '
        'Measure the packed bag at its widest points, including handles, pockets and wheels. '
        'Compared with 55 × 40 × 20 cm, the extra 3 cm of depth adds 6.6 L to the outer box.',
        ['/dimensions/55x40x20-cm-to-inches', '/dimensions/55x35x25-cm-to-inches',
         '/21x14x9-luggage-size-in-cm']),
}
MONITORS = {(24, 27): '/27-inch-monitor-dimensions', (27, 32): '/32-inch-monitor-dimensions'}
RESOLUTION_PATH = '/3440x1440-aspect-ratio-explained'


def _dim_path(sides):
    return '/dimensions/' + 'x'.join(map(str, sides)) + '-cm-to-inches'


def _monitor_path(a, b):
    return f'/{a}-vs-{b}-inch-monitor-dimensions'


SPECIAL_PATHS = frozenset([_dim_path(s) for s in SIZES] +
                          [_monitor_path(*s) for s in MONITORS] + [RESOLUTION_PATH])


def _table(label, headings, rows):
    header = ''.join(f'<th scope="col">{x}</th>' for x in headings)
    cells = ''.join(f'<tr><th scope="row">{row[0]}</th>' +
                    ''.join(f'<td>{x}</td>' for x in row[1:]) + '</tr>' for row in rows)
    return (f'<div class="table-wrap"><table aria-label="{escape(label)}">'
            f'<thead><tr>{header}</tr></thead><tbody>{cells}</tbody></table></div>')


def _dimension(sides):
    question, note, links = SIZES[sides]
    cm = ' × '.join(map(str, sides))
    inches = [D(x) / D('2.54') for x in sides]
    answer = ' × '.join(f'{x:.4f}' for x in inches)
    title = f'{cm} cm to inches'
    url = '/cm-to-inches-dimensions'
    prefill = url + '#size=' + 'x'.join(map(str, sides)) + '-cm'
    body = (f'<p><a href="{prefill}">Edit these measurements in the dimensions calculator</a></p>'
            + size_figure(sides) + '<h2>Convert each side to inches</h2>'
            + _table(title, ['Side', 'Centimeters', 'Inches'],
                     [(str(i + 1), x, f'{inches[i]:.5f}') for i, x in enumerate(sides)])
            + f'<p>One inch is exactly 2.54 cm. Divide each side by 2.54 in the original order. '
              f'The first side is {sides[0]} ÷ 2.54 ≈ {inches[0]:.5f} inches.</p>')
    if len(sides) == 2:
        g = gcd(*sides)
        extra = (f'The print has a {sides[0] // g}:{sides[1] // g} aspect ratio. '
                 f'Its area is {prod(sides):,} cm², about {prod(inches):,.2f} in².')
    else:
        liters = D(prod(sides)) / 1000
        extra = (f'These sides form a rectangular volume of {liters} L '
                 f'({prod(inches):,.2f} in³).')
    body += f'<h2>{question}</h2><p>{note}</p>'
    return dict(path=_dim_path(sides), title=title, seo=f'{title} ≈ {answer} in',
                summary=f'{cm} cm is about {answer} inches. {extra}',
                description=f'Convert {cm} cm to {answer} inches, side by side. {question}',
                section='dimensions', kind='size', body=body, related=[url, *links])


def _comparison_figure(a, b):
    # Both rectangles share the bottom left corner. Their sides scale with diagonal.
    w, h = 352 * a / b, 198 * a / b
    return f'''<svg class="diagram" role="img" aria-label="{a} and {b} inch 16:9 panels at the same scale, aligned bottom left"
      viewBox="0 0 400 242" fill="#0d6044" font-size="17" text-anchor="middle">
      <rect x="24" y="12" width="352" height="198" fill="#b6e7ca" stroke="#0d6044" stroke-width="2"/>
      <rect x="24" y="{210-h:.3f}" width="{w:.3f}" height="{h:.3f}" fill="#f2fcf5" stroke="#0d6044" stroke-width="2"/>
      <path d="M24 210 L376 12" stroke="#0d6044" stroke-dasharray="5 5"/>
      <text x="110" y="95">{a} in</text><text x="200" y="30">{b} in</text>
      <text x="200" y="234" font-size="15">Extra visible area in darker green</text></svg>'''


def _monitor(a, b):
    w, h = 16 / hypot(16, 9), 9 / hypot(16, 9)
    dw, dh = (b-a)*w, (b-a)*h
    area_gain = ((b/a)**2 - 1)*100
    title = f'{a} vs {b} inch monitor dimensions'
    tool = f'/screen-size-converter#compare={a},16:9;{b},16:9'
    body = (f'<p><a href="{tool}">Compare these two monitors in the screen calculator</a></p>'
            + _comparison_figure(a, b)
            + '<h2>Visible size of each 16:9 display</h2>'
            + _table(title, ['Panel', f'{a} inches', f'{b} inches'],
                     [(name, *[f'{x * factor:.2f} {unit}' for x in (a, b)])
                      for name, factor, unit in [('Width', w, 'in'), ('Height', h, 'in'),
                                                 ('Width', w*2.54, 'cm'), ('Height', h*2.54, 'cm')]]
                     + [('Area', *[f'{x*x*w*h*2.54**2:,.2f} cm²' for x in (a, b)])])
            + f'<h2>How much more screen do you get?</h2>'
              f'<p>At the same aspect ratio, width and height each increase by {(b/a-1)*100:.2f}%. '
              f'For example, the {b}-inch screen is {b} × 16 ÷ √(16² + 9²) ≈ {w*b:.2f} inches wide. '
              f'Area scales with both sides, so the increase is (({b} ÷ {a})² − 1) × 100 ≈ {area_gain:.2f}%.</p>')
    if a == 24:
        body += (f'<h2>Will two monitors fit on the desk?</h2>'
                 f'<p>Two flat {b}-inch displays side by side need at least {2*w*b*2.54:.2f} cm of width '
                 f'for the screens alone. That is {2*dw*2.54:.2f} cm more than two {a}-inch screens. '
                 f'Add space for the bezels and check where the stand feet sit.</p>')
        other = _monitor_path(27, 32)
    else:
        pixel_diagonal = hypot(2560, 1440)
        body += (f'<h2>At 2560 × 1440, how does text change?</h2>'
                 f'<p>The {a}-inch display has {pixel_diagonal/a:.1f} pixels per inch. '
                 f'The {b}-inch display has {pixel_diagonal/b:.1f}. At the same scaling setting, '
                 f'the same pixel count covers a larger physical area, so a line of text looks larger. '
                 f'Check the monitor’s outside width including its frame before buying.</p>')
        other = _monitor_path(24, 27)
    return dict(path=_monitor_path(a, b), title=title,
                seo=f'{a} vs {b} inch monitor dimensions | {area_gain:.2f}% more area',
                summary=f'At 16:9, the {b}-inch monitor is {dw:.2f} in ({dw*2.54:.2f} cm) wider '
                        f'and {dh:.2f} in ({dh*2.54:.2f} cm) taller. Its visible area is {area_gain:.2f}% larger.',
                section='screens', kind='size', body=body,
                related=[MONITORS[a, b], other, '/monitor-size-comparison-chart',
                         '/dual-monitor-desk-space', '/ppi-calculator'])


def _resolution():
    divisor = gcd(3440, 1440)
    ratios = [('43:18', 43, 18), ('21:9', 21, 9)]
    rows = []
    for name, a, b in ratios:
        k = 34 * 2.54 / hypot(a, b)
        rows.append((name, f'{a*k:.2f} cm', f'{b*k:.2f} cm'))
    body = f'''<p><a href="/screen-aspect-ratio-calculator#ratio=3440x1440">Check 3440 × 1440 in the aspect ratio calculator</a></p>
    <svg class="diagram" role="img" aria-label="A 3360 by 1440 picture centered on a 3440 by 1440 screen leaves 40 pixels on each side"
      viewBox="0 0 400 205" fill="#0d6044" font-size="16" text-anchor="middle">
      <rect x="28" y="31" width="344" height="144" fill="#0d6044"/>
      <rect x="32" y="31" width="336" height="144" fill="#e5f8ec" stroke="#0d6044"/>
      <text x="200" y="21">3440 × 1440 panel</text>
      <text x="200" y="95">3360 × 1440 picture</text>
      <text x="200" y="118">Exact 21:9</text>
      <text x="200" y="197">40 unused pixels on each side</text></svg>
    <h2>How to reduce 3440 × 1440</h2>
    <p>The greatest common divisor is {divisor}. Divide both pixel counts by {divisor} to get
    3440 ÷ {divisor} = 43 and 1440 ÷ {divisor} = 18. The exact width-to-height ratio is 43:18, or about 2.389 to 1.</p>
    <h2>Why a 21:9 picture can have side bars</h2>
    <p>At 1440 pixels high, a 21:9 picture spans 1440 × 21 ÷ 9 = 3360 pixels.
    Centering it at full height leaves (3440 − 3360) ÷ 2 = 40 unused pixels on each side.
    For a wallpaper that fills this display pixel for pixel, use 3440 × 1440.</p>
    <h2>What if the diagonal is 34 inches?</h2>
    <p>Assuming square pixels and a flat active area, a 34-inch diagonal gives these approximate dimensions.
    The resolution alone does not specify a physical size.</p>'''
    body += _table('Estimated 34-inch panels by shape', ['Ratio', 'Width', 'Height'], rows)
    return dict(path=RESOLUTION_PATH, title='3440 × 1440 aspect ratio',
                seo='3440 × 1440 aspect ratio is 43:18 | Ultrawide dimensions',
                summary='3440 × 1440 reduces to exactly 43:18. The familiar 21:9 ultrawide label is an approximation.',
                section='screens', kind='size', body=body,
                related=['/screen-resolution-aspect-ratio-chart', '/screen-aspect-ratio-calculator',
                         '/monitor-size-comparison-chart', '/ppi-calculator'])


def add_special_results(pages, merged):
    """Restore original URLs before building links in the tool tables and topic indexes."""
    for spec in [_dimension(s) for s in SIZES] + [_monitor(*pair) for pair in MONITORS] + [_resolution()]:
        path = spec['path']
        if path in pages:
            raise ValueError('Duplicate size page ' + path)
        merged.pop(path, None)
        pages[path] = spec
        if spec['section'] == 'screens':
            # Existing bookmarks to the grouped section still lead to the full answer.
            parent = pages[spec['related'][0]]
            opening = f'<section id="{path[1:]}">'
            cta = 'See the pixel calculation' if path == RESOLUTION_PATH else 'Compare both screen sizes'
            lead = spec['summary'].split('. ', 1)[0].rstrip('.')
            link = f'{opening}<h2>{spec["title"]}</h2><p>{lead}. <a href="{path}">{cta}</a>.</p></section>'
            before, found, rest = parent['body'].partition(opening)
            parent['body'] = before + link + (rest.split('</section>', 1)[1] if found else '')
