"""English measurement references. The tables and their links work without scripts."""
from decimal import Decimal as D, ROUND_HALF_UP
from fractions import Fraction
from html import escape
from math import gcd, hypot
import re

INCH, FOOT, INCH_MM = D('2.54'), D('0.3048'), D('25.4')
NIST = '<a href="https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9">NIST conversion factors</a>'


def _fmt(x, dp=None):
    val = D(str(x))
    if dp is not None:
        val = val.quantize(D(1).scaleb(-dp), rounding=ROUND_HALF_UP)
    return format(val, 'f').rstrip('0').rstrip('.') if val % 1 else str(int(val))


def _mixed(x, den=16):
    n = int((D(x) * den).quantize(D(1), rounding=ROUND_HALF_UP))
    whole, num = divmod(n, den)
    return ' '.join([str(whole)] * bool(whole) + [str(Fraction(num, den))] * bool(num)) or '0'


def _height(x):
    feet, inches = divmod(int(D(x).quantize(D(1), rounding=ROUND_HALF_UP)), 12)
    return f'{feet}′ {inches}″'


def _table(title, heads, rows, *, fraction_marks=False):
    # Rows consist exclusively of generated measurements, vetted text and route links.
    out = [f'<div class="table-wrap"><table aria-label="{escape(title)}"><thead><tr>']
    out.extend(f'<th scope="col">{escape(h)}</th>' for h in heads)
    out.append('</tr></thead><tbody>')
    for row in rows:
        if len(row) != len(heads):
            raise ValueError(f'Malformed table row in {title}')
        mark = ''
        if fraction_marks:
            reduced = Fraction(re.sub('<[^>]+>', '', row[0]))
            mark = f' id="frac-{reduced.numerator}-{reduced.denominator}"'
        out.append(f'<tr{mark}><th scope="row">{row[0]}</th>')
        out.extend(f'<td>{c}</td>' for c in row[1:])
        out.append('</tr>')
    out.append('</tbody></table></div>')
    return ''.join(out)


def _page(slug, title, section, kind, summary, body, related):
    return dict(path='/'+slug, title=title, section=section, kind=kind,
                summary=summary, body=body, related=['/'+s for s in related.split()])


def _lookup(active, pattern):
    out = {}
    for path in sorted(active):
        match = re.fullmatch(pattern, path)
        if match:
            out[D(match[1].replace('-', '.'))] = path
    return out


def reference_pages(active_paths=()):
    """Only link to numeric details that the caller has actually chosen to publish."""
    active = frozenset(active_paths)
    pages = []

    def link(path, value):
        return f'<a href="{escape(path, quote=True)}">{value}</a>' if path in active else str(value)

    def chart(slug, title, section, summary, columns, rows, heading, note, related):
        is_ruler = slug in ('fraction-inch-to-mm-chart', 'fraction-inch-to-cm-chart')
        body = _table(title, columns, rows, fraction_marks=is_ruler)
        body += f'<h2>{heading}</h2><p>{note}</p>'
        pages.append(_page(slug, title, section, 'chart', summary, body, related))

    inch_routes = _lookup(active, r'/(\d+(?:-\d+)?)-inch(?:es)?-in-cm')
    cm_routes = _lookup(active, r'/(\d+(?:-\d+)?)-cm-in-inches')

    def numeric_rows():
        for i in sorted({D(n) for n in range(1, 101)} | set(inch_routes)):
            yield link(inch_routes.get(i), _fmt(i)), _fmt(i * INCH), _fmt(i * INCH_MM)

    chart('inch-to-cm-chart', 'Inches to centimeters chart', 'length',
          'Find each whole inch from 1 to 100, plus selected sizes. Both metric columns are exact.',
          ('Inches', 'Centimeters', 'Millimeters'), numeric_rows(),
          'Checking a size between rows',
          'Multiply only the extra fraction by 2.54, then add it to the preceding whole-inch row. '
          'For 18¼ inches, start at 45.72 cm for 18 inches and add 0.635 cm to get 46.355 cm.',
          'inches-to-cm cm-to-inch-chart fraction-inch-to-cm-chart how-to-convert-inches-to-cm')

    def cm_rows():
        for cm in sorted({D(n) for n in range(1, 201)} | set(cm_routes)):
            yield link(cm_routes.get(cm), _fmt(cm)), _fmt(cm / INCH, 4), _mixed(cm / INCH)

    chart('cm-to-inch-chart', 'Centimeters to inches chart', 'length',
          'Look up 1 to 200 cm and selected extra values. The last column shows the closest mark on a ruler divided into sixteenths.',
          ('Centimeters', 'Inches (decimal)', 'Nearest 1/16 in'), cm_rows(),
          'Reading the two inch columns',
          'The decimal column shows up to four decimal places. The fraction column rounds the unrounded measurement directly. '
          'For example, 10 cm is about 3.937 inches, just short of 3 15/16 inches.',
          'cm-to-inches inch-to-cm-chart how-to-read-a-ruler how-to-convert-cm-to-inches')

    def heights():
        for i in range(36, 97):
            ft, rem = divmod(i, 12)
            path = f'/{ft}-{rem}-in-cm' if rem else f'/{ft}-feet-in-cm'
            yield link(path, _height(i)), i, _fmt(i * INCH), _fmt(i * INCH / 100)

    chart('height-chart', 'Feet and inches to cm height chart', 'height',
          'Look up heights from 3 feet to 8 feet in one-inch steps. Each row shows the exact height in centimeters and meters.',
          ('Height', 'Total inches', 'cm', 'm'), heights(),
          'How to read a height',
          'A height of 5′ 7″ contains 60 inches in the five feet plus another seven inches. '
          'That gives 67 × 2.54 = 170.18 cm. Decimal feet use a different scale, so 5.7 ft would be 173.736 cm.',
          'height-converter cm-to-feet-and-inches-chart how-to-convert-feet-and-inches-to-cm feet-to-cm height-conversion-guide')

    def reverse_heights():
        for cm in range(90, 246):
            inches = cm / INCH
            yield link(cm_routes.get(cm), cm), _fmt(inches, 2), _height(inches)

    chart('cm-to-feet-and-inches-chart', 'Height in cm to feet and inches', 'height',
          'Start with your height in centimeters, from 90 to 245 cm. Read across for total inches and the closest whole-inch height.',
          ('Height (cm)', 'Total inches', 'Nearest height'), reverse_heights(),
          'Why two heights can look identical',
          'Both 169 cm and 170 cm round to 5′ 7″. If you need to preserve that 1 cm difference, '
          'keep the original centimeter value or use decimal inches.',
          'cm-to-feet-and-inches height-chart how-to-convert-cm-to-feet-and-inches height-converter')

    def values(route, seeds):
        options = _lookup(active, rf'/(\d+(?:-\d+)?)-{route}')
        for x in sorted({D(v) for v in seeds.split()} | set(options)):
            yield x, link(options.get(x), _fmt(x))

    chart('inch-to-mm-chart', 'Inches to millimeters chart', 'length',
          'Convert decimal inches to exact millimeters. A change of 0.01 inch moves the result by 0.254 mm.',
          ('Inches', 'Millimeters', 'Centimeters'),
          ((s, _fmt(x * INCH_MM), _fmt(x * INCH)) for x,s in values('inch(?:es)?-in-mm','0.001 0.01 0.05 0.1 0.125 0.2 0.25 0.375 0.5 0.625 0.75 0.875 1 1.25 1.5 1.75 2 2.5 3 4 5 6 8 10 12 18 24 36 48')),
          'Choosing a measurement for a drawing',
          'A 0.5-inch opening is 12.7 mm. Rounding to 13 mm adds 0.3 mm to the drawing. '
          'Use the exact value first, then apply the tolerance on the drawing.',
          'inches-to-mm mm-to-inch-chart inches-to-nearest-millimeter-chart fraction-inch-to-mm-chart')
    chart('mm-to-inch-chart', 'Millimeters to inches chart', 'length',
          'Compare millimeters with decimal inches and the nearest 1/32-inch ruler mark. Decimals are rounded to five places.',
          ('Millimeters', 'Inches', 'Nearest 1/32 in'),
          ((s, _fmt(x/INCH_MM, 5), _mixed(x/INCH_MM, 32)) for x,s in values('mm-in-inch(?:es)?','0.5 1 1.5 2 2.5 3 3.5 4 5 6 6.35 7 8 9 10 11 12 12.7 13 14 15 16 18 19 20 22 24 25 25.4 30 35 40 45 50 60 70 80 90 100 150 200 250 300')),
          'When a fraction is an approximation',
          'A 6 mm mark sits close to 1/4 inch. The exact quarter-inch mark is 6.35 mm, a difference of 0.35 mm. '
          'For close fits, compare both parts in the same unit before rounding.',
          'mm-to-inches inch-to-mm-chart how-to-convert-decimal-inches-to-fractions how-to-round-measurements')

    chart('feet-to-meter-chart', 'Feet to meters chart', 'length',
          'Use the international foot, exactly 0.3048 meters. Half-foot rows help with room plans and furniture lengths.',
          ('Feet', 'Meters', 'Centimeters'),
          ((s, _fmt(x*FOOT), _fmt(x*FOOT*100)) for x,s in values('(?:foot|feet)-in-meters?','0.5 1 1.5 2 2.5 3 3.5 4 4.5 5 5.5 6 6.5 7 7.5 8 9 10 11 12 13 14 15 16 18 20 25 30 40 50 100')),
          'Converting a room plan',
          'A room labeled 12 × 15 ft measures 3.6576 × 4.572 m. Convert the two sides separately. '
          'A label of 12.5 ft means 12 ft 6 in.',
          'feet-to-meters meter-to-feet-chart length-conversion-chart length-width-height-order')

    chart('meter-to-feet-chart', 'Meters to feet chart', 'length',
          'The second column is decimal feet. The third shows the closest whole inch in feet-and-inches notation.',
          ('Meters', 'Decimal feet', 'Feet and inches'),
          ((s, _fmt(x/FOOT, 4), _height(x*100/INCH)) for x,s in values('meters?-in-feet','0.1 0.25 0.5 0.75 1 1.2 1.25 1.5 1.6 1.7 1.75 1.8 1.9 2 2.1 2.4 2.5 3 3.5 4 4.5 5 6 7 8 9 10 15 20 25 30 50 100')),
          'Taking a metric plan to an inch tape',
          'For 2.4 m, the tape mark is about 7′ 10″. Decimal feet give you about 7.874 ft. '
          'Multiply the part after the decimal point by 12 to find the remaining inches.',
          'meters-to-feet feet-to-meter-chart how-to-read-a-tape-measure height-converter')

    def fraction_rows(den, unit):
        for n in range(1,den + 1):
            f, x = Fraction(n, den), D(n)/den
            path = f'/fraction-{f.numerator}-{f.denominator}-inch-to-{unit}'
            if f==Fraction(1,2) and unit=='cm' and '/0-5-inch-in-cm' in active:
                path='/0-5-inch-in-cm'
            factor = INCH_MM if unit == 'mm' else INCH
            yield link(path, str(f)), _fmt(x), _fmt(x*factor)

    chart('fraction-inch-to-mm-chart', 'Fractional inches to millimeters', 'fractions',
          'Every 1/64-inch mark up to one inch, with reduced fractions, decimal inches and exact millimeters.',
          ('Inch fraction', 'Decimal inches', 'Millimeters'), fraction_rows(64, 'mm'),
          'Using a tape with fewer marks',
          'On a tape divided into sixteenths, each mark spans four of these rows. '
          'Five sixteenths is the twentieth row, or 7.9375 mm.',
          'fraction-converters fraction-inch-to-cm-chart inches-to-mm how-to-read-a-tape-measure')
    chart('fraction-inch-to-cm-chart', 'Fractional inches to centimeters', 'fractions',
          'Find the exact centimeter equivalent of each 1/32-inch step, then add any whole inches.',
          ('Inch fraction', 'Decimal inches', 'Centimeters'), fraction_rows(32, 'cm'),
          'Converting a mixed measurement',
          'For 2 3/8 inches, the whole inches contribute 5.08 cm. The 3/8 row adds 0.9525 cm. '
          'Together they make 6.0325 cm.',
          'fractions-to-decimal-inches inches-to-cm fraction-inch-to-mm-chart how-to-read-a-ruler')

    chart('length-conversion-chart', 'Length conversion chart', 'length',
          'Compare the size of one unit in meters and millimeters, from a millimeter to an international mile.',
          ('Unit', 'Meters', 'Millimeters'),
          [(unit, _fmt(D(m)), _fmt(D(m)*1000)) for unit,m in
           [('1 mm','0.001'),('1 cm','0.01'),('1 in','0.0254'),('1 ft','0.3048'),
            ('1 yd','0.9144'),('1 m','1'),('1 km','1000'),('1 mi','1609.344')]],
          'Using two rows to convert',
          'Divide the first unit’s meter value by the target unit’s meter value. One yard contains '
          '0.9144 ÷ 0.0254 = 36 inches. The factors follow the '+ NIST +'.',
          'length-converters common-length-conversion-formulas metric-vs-imperial-length inch-to-cm-chart')

    def box_rows():
        examples = [(6,4,4),(8,6,4),(9,6,3),(10,8,6),(12,9,6),(12,12,12),(14,10,6),
                    (16,12,8),(18,14,12),(20,14,10),(24,18,12),(24,18,18)]
        for a,b,c in examples:
            slug = f'/dimensions/{a}x{b}x{c}-inches-to-cm'
            if slug not in active:
                slug = f'/{a}x{b}x{c}-box-size-in-cm'
            yield (link(slug, f'{a} × {b} × {c}'), ' × '.join(_fmt(x*INCH) for x in (a,b,c)),
                   _fmt(a*b*c*INCH**3 / 1000, 2))

    chart('shipping-box-size-chart', 'Shipping box sizes in cm and inches', 'dimensions',
          'These example box dimensions use length × width × height. Volume is the product of the three sides, rounded to 0.01 L.',
          ('Inches', 'Centimeters', 'Volume (L)'), box_rows(),
          'Will the contents fit?',
          'Check usable inside dimensions and packing space on every axis. A long 13-inch item can exceed the side of a 12-inch cube '
          'even if it occupies very little volume. Use the sealed box’s outside dimensions for shipping.',
          'how-to-measure-a-box-for-shipping box-interior-vs-exterior-dimensions inches-to-cm-dimensions length-width-height-order')

    def monitor_rows():
        for d, w, h in [(21.5,16,9),(23.8,16,9),(24,16,9),(24,16,10),(27,16,9),(28,16,9),
                         (32,16,9),(34,21,9),(38,21,9),(40,16,9),(43,16,9),(49,32,9)]:
            k = d*2.54/hypot(w,h)
            yield (link(f'/{d}-inch-monitor-dimensions',f'{d}″') if (w,h)==(16,9) else f'{d}″',
                   f'{w}:{h}', _fmt(w*k, 2), _fmt(h*k, 2))

    chart('monitor-size-comparison-chart', 'Monitor size comparison chart', 'screens',
          'Compare estimated panel widths and heights in centimeters for flat screens. The dimensions exclude the bezel, base and stand.',
          ('Diagonal', 'Ratio', 'Width (cm)', 'Height (cm)'), monitor_rows(),
          'Why two 24-inch displays differ',
          'At the same diagonal, a 16∶10 panel is taller and narrower than a 16∶9 panel. '
          'These rows use the exact ratios shown. Some ultrawides sold as 21∶9 have a slightly different pixel ratio. '
          'Check the manufacturer’s overall width before planning a tight fit.',
          'screen-size-converter dual-monitor-desk-space how-to-measure-screen-size screen-resolution-aspect-ratio-chart')

    def aspect_rows():
        for w,h in [(1024,768),(1280,720),(1280,800),(1366,768),(1920,1080),(1920,1200),(2560,1080),
                    (2560,1440),(2560,1600),(3440,1440),(3840,1600),(3840,2160),(5120,1440),(5120,2880)]:
            div = gcd(w,h)
            yield f'{w} × {h}', f'{w//div}:{h//div}', _fmt(D(w*h)/1000000, 2)

    chart('screen-resolution-aspect-ratio-chart', 'Screen resolution and aspect ratio chart', 'screens',
          'Look up the exact width-to-height pixel ratio and approximate megapixel count for common display resolutions.',
          ('Pixels', 'Reduced ratio', 'Megapixels'), aspect_rows(),
          'The 3440 × 1440 example',
          'Dividing both dimensions by 80 gives 43∶18. The 21∶9 label describes a family of ultrawide screens. '
          'Use 43∶18 to calculate this panel’s dimensions if its pixels are square.',
          'screen-aspect-ratio-calculator ppi-calculator monitor-size-comparison-chart how-to-measure-screen-size')

    def rounded_rows():
        for i in list(range(1,17)) + [20,24,28,32,40,48,64,80,96,128,160,192,384]:
            x = D(i) / 16
            mm = x*INCH_MM
            rounded = mm.quantize(D(1), rounding=ROUND_HALF_UP)
            yield _mixed(x), _fmt(mm), _fmt(rounded), ('+' if rounded>mm else '') + _fmt(rounded-mm)

    chart('inches-to-nearest-millimeter-chart', 'Inches to the nearest millimeter', 'fractions',
          'Compare exact millimeters with whole-millimeter marks. A plus sign means rounding made the measurement longer.',
          ('Inches', 'Exact mm', 'Whole mm', 'Change (mm)'), rounded_rows(),
          'Rounding once for a run of pieces',
          'Ten 1/4-inch spaces total 63.5 mm, which rounds up to 64 mm. '
          'Rounding each space down to 6 mm gives only 60 mm across the same run.',
          'how-to-round-measurements inches-to-mm fraction-inch-to-mm-chart measurement-accuracy-vs-precision')

    pages.extend(_guides())
    return pages


def _guides():
    pages = []

    def guide(slug, title, section, summary, blocks, related, *, example=None, dimensions_cm=None):
        body = ''.join(f'<h2>{heading}</h2>' +
                       (copy if copy.startswith('<') else f'<p>{copy}</p>')
                       for heading, copy in blocks)
        page = _page(slug, title, section, 'guide', summary, body, related)
        if example:
            page['example'] = example
        if dimensions_cm:
            page['dimensions_cm'] = dimensions_cm
        pages.append(page)

    guide('how-to-read-a-ruler', 'How to read a ruler', 'fractions',
          'Start at the zero line. Count the spaces in one inch to find the value of the smallest step, then count from the last whole inch.',
          [('Find the scale', 'A ruler with 16 equal gaps between the 2 and 3 has sixteenths. '
            'The third mark past 2 is 2 3/16 inches. On a ruler with eight gaps it would be 2 3/8 inches.'),
           ('Marks after the 2-inch line', _table('Reading sixteenths', ('Mark', 'Reading', 'Decimal inches'),
             [(n, _mixed(D(2)+D(n)/16), _fmt(D(2)+D(n)/16)) for n in (1,2,3,4,6,8,12,15,16)])),
           ('When the end is worn', 'Start at a clear mark such as 1 inch and subtract it from the final reading. '
            'An end reading of 4 5/8 inches gives a length of 3 5/8 inches. On a metric edge, ten millimeter spaces make one centimeter.')],
          'fraction-inch-to-mm-chart how-to-read-a-tape-measure fractions-to-decimal-inches how-to-round-measurements')

    guide('how-to-read-a-tape-measure', 'How to read a tape measure', 'fractions',
          'Read the whole inches to the left of the endpoint. Add the fraction shown by the small marks, keeping the tape straight and level.',
          [('Start at the hook', 'Hook the end over the edge and pull the tape taut. On a sliding-hook tape, the hook can shift slightly '
            'to compensate for its thickness when you press it against an inside surface.'),
           ('Read a 16-part scale', 'If your endpoint lies six marks after 27, read 27 6/16 inches. Reduce the fraction to 3/8. '
            'The result is 27 3/8 inches, or 2 ft 3 3/8 in.'),
           ('Measure inside a recess', 'Look for the case length printed on the tape housing. If the back of the case rests against the far wall, '
            'add that length to the exposed tape reading. Without a case marking, measure in two sections to a pencil mark and add them.')],
          'how-to-read-a-ruler fraction-inch-to-mm-chart how-to-measure-product-dimensions fraction-converters')

    guide('how-to-measure-screen-size', 'How to measure screen size', 'screens',
          'Measure diagonally across the visible image, from one corner to the opposite corner. Exclude the frame and trim.',
          [('Locate the panel edges', 'Display a bright, full-screen image. Measure from the top left of the lit area to its bottom right. '
            'Divide a reading in centimeters by 2.54 to get diagonal inches.'),
           ('When only width and height are available', 'Square the two visible sides, add them, then take the square root. '
            'A panel 40 cm wide and 30 cm high has a 50 cm diagonal, about 19.69 inches.'),
           ('Check the space it must fit', 'For a shelf, measure the widest point of the housing and the total height with the stand installed. '
            'For a laptop bag, compare the closed laptop’s width, depth and thickness with the pocket dimensions.')],
          'screen-size-converter monitor-size-comparison-chart screen-resolution-aspect-ratio-chart dual-monitor-desk-space')

    guide('how-to-convert-feet-and-inches-to-cm', 'How to convert feet and inches to cm', 'height',
          'Multiply feet by 12, add the remaining inches, then multiply that total by 2.54.',
          [('Example with a half inch', _table('5 feet 6½ inches', ('Step', 'Calculation', 'Result'),
             [('Whole feet','5 × 12','60 in'),('Extra inches','60 + 6.5','66.5 in'),('Centimeters','66.5 × 2.54','168.91 cm')])),
           ('Entering decimal feet', 'A decimal point changes the meaning. A length of 5.6 feet contains 0.6 × 12 = 7.2 extra inches. '
            'It equals 170.688 cm. A height written 5′ 6″ equals 167.64 cm.'),
           ('Filling a whole-centimeter form', 'If the field asks for the nearest centimeter, round the final result only. '
            'Enter 169 for 168.91 cm. Keep the original reading in your notes.')],
          'height-converter height-chart feet-to-cm how-to-convert-cm-to-feet-and-inches')

    guide('how-to-convert-cm-to-feet-and-inches', 'How to convert cm to feet and inches', 'height',
          'Divide centimeters by 2.54 for total inches. Count full groups of 12 for feet and keep the remaining inches.',
          [('Example at 175 cm', '175 ÷ 2.54 gives about 68.8976 inches. Five groups of 12 use 60 inches, leaving about 8.8976 inches. '
            'The answer is about 5′ 8.90″, or 5′ 9″ to the nearest inch.'),
           ('When rounding changes the feet', '182 cm is approximately 71.65 inches. That rounds to 72 inches, exactly six feet. '
            'Rounding the total before splitting it into feet and inches prevents a stray 12 in the inches box.'),
           ('Keeping the original value', 'The nearest whole inch can differ from the starting height by up to 1.27 cm. '
            'Use decimal inches if the destination accepts them.')],
          'cm-to-feet-and-inches cm-to-feet-and-inches-chart height-converter how-to-convert-feet-and-inches-to-cm')

    guide('how-to-convert-decimal-inches-to-fractions', 'Convert decimal inches to ruler fractions', 'fractions',
          'Keep the whole inches. Multiply the decimal part by the number of divisions per inch, round to a whole mark and reduce the fraction.',
          [('Find 2.41 inches on a tape', 'For sixteenths, 0.41 × 16 = 6.56. The nearest mark is 7, so read 2 7/16 inches. '
            'On a tape marked in thirty-seconds, the calculation gives 13.12, putting the point at 2 13/32 inches.'),
           ('Compare the available marks', _table('Closest marks to 2.41 inches', ('Tape scale', 'Nearest mark', 'Offset (in)'),
             [('1/8','2 3/8','−0.035'),('1/16','2 7/16','+0.0275'),('1/32','2 13/32','−0.00375')])),
           ('Carry a full inch', 'At 2.99 inches, the nearest sixteenth gives 16/16. Add that whole inch to 2 and record 3 inches.')],
          'decimal-inches-to-fractions fractions-to-decimal-inches how-to-read-a-ruler fraction-inch-to-mm-chart')

    guide('metric-vs-imperial-length', 'Metric and imperial length units', 'length',
          'Metric length units scale by powers of ten. For common US and imperial lengths, 12 inches make a foot and three feet make a yard.',
          [('Choose a convenient unit', _table('Practical length units', ('Measurement', 'Metric', 'US or imperial'),
             [('Card thickness','Millimeters','Fractional inches'),('Table width','Centimeters','Inches'),
              ('Room length','Meters','Feet and inches'),('Route length','Kilometers','Miles')])),
           ('Keep decimals and fractions straight', 'A measurement of 1.75 m equals 175 cm. A length of 1.75 ft equals 1 foot 9 inches, '
            'because the fraction of a foot must be multiplied by 12.'),
           ('What the factors cover', 'For these everyday lengths the international inch, foot, yard and mile use fixed metric definitions. '
            'The same assumption can fail for volume units such as US and imperial gallons. See the '+ NIST +'.')],
          'length-conversion-chart common-length-conversion-formulas inch-vs-cm length-converters')

    guide('how-to-round-measurements', 'How to round a measurement', 'length',
          'Choose the smallest step you can use. Divide by that step, round the count, then multiply by the step again.',
          [('One size, three levels of precision', _table('Rounding 3 3/8 inches', ('Step', 'Result', 'Change'),
             [('Exact','85.725 mm','0 mm'),('0.1 mm','85.7 mm','−0.025 mm'),('1 mm','86 mm','+0.275 mm'),('1 cm','9 cm','+4.275 mm')])),
           ('Prevent rounding from accumulating', 'Four strips of 3 3/8 inches add up to 13 1/2 inches or 342.9 mm. '
            'Rounding each strip to 86 mm first gives 344 mm, a difference of 1.1 mm.'),
           ('Check which direction matters', 'Before buying an item for an opening, compare unrounded sizes. A 59.96 cm opening and a 60.04 cm box '
            'both round to 60 cm while the box is actually 0.8 mm too wide.')],
          'inches-to-nearest-millimeter-chart measurement-accuracy-vs-precision how-to-convert-decimal-inches-to-fractions')

    guide('measurement-accuracy-vs-precision', 'Accuracy and precision in measurement', 'length',
          'Accuracy describes agreement with a reference. Precision describes how closely the readings agree when you repeat a measurement.',
          [('Three ways to measure a 100 mm reference', _table('Repeated readings in millimeters', ('Readings (mm)', 'Mean', 'What they show'),
             [('99.9, 100.0, 100.1','100.0','Tight group near the reference'),
              ('101.9, 102.0, 102.1','102.0','Tight group with a 2 mm bias'),
              ('98.0, 100.0, 102.0','100.0','Wide spread despite a correct mean')])),
           ('Diagnose a mismatch', 'Check zero against the starting edge, then compare against a known length. If the offset stays constant, '
            'inspect the end stop. If readings vary, support the item, align the ruler and look straight down at the mark.'),
           ('Record the instrument resolution', 'A ruler marked in millimeters has 1 mm steps. Typing a reading into a converter may display '
            'six decimal places, but the original ruler still limits how precisely you can describe the object.')],
          'how-to-round-measurements how-to-read-a-ruler how-to-read-a-tape-measure')

    guide('common-length-conversion-formulas', 'Common length conversion formulas', 'length',
          'Read across each row to convert between two length units. The forward column starts with the first unit and the reverse column starts with the second.',
          [('Formulas for familiar units', _table('Reversible length formulas', ('Units', 'Forward', 'Reverse'),
             [('cm and mm','cm × 10','mm ÷ 10'),('in and cm','in × 2.54','cm ÷ 2.54'),('in and mm','in × 25.4','mm ÷ 25.4'),
              ('ft and in','ft × 12','in ÷ 12'),('ft and m','ft × 0.3048','m ÷ 0.3048'),('yd and m','yd × 0.9144','m ÷ 0.9144'),
              ('mi and km','mi × 1.609344','km ÷ 1.609344')])),
           ('Why area and volume differ', 'An inch square measures 2.54 cm along both sides. Its area is 2.54 × 2.54 = 6.4516 cm². '
            'For a cubic inch, multiply by 2.54 once more to get 16.387064 cm³.'),
           ('Check a calculation', 'For 36 inches, applying the forward factor gives 91.44 cm. Dividing by 2.54 returns the starting value. '
            'Verify unusual factors with the '+NIST+'.')],
          'length-conversion-chart length-converters inches-to-cm how-to-round-measurements')

    guide('inch-vs-cm', 'How big is an inch compared with a centimeter?', 'length',
          'One inch spans exactly 2.54 centimeters, or 25.4 millimeters. A centimeter is about 39.37% of an inch.',
          [('Compare the marks on a ruler', 'Line up the zero marks. One inch falls four tenths of a millimeter past the 25 mm line. '
            'The five-inch line lands at exactly 127 mm.'),
           ('Where a quick estimate drifts', _table('Using 2.5 cm as an estimate', ('Inches', 'Estimate (cm)', 'Exact (cm)', 'Short by'),
             [('1','2.5','2.54','0.4 mm'),('10','25','25.4','4 mm'),('50','125','127','2 cm')])),
           ('Why the conversion is exact', 'The international inch is defined as 0.0254 meter. Conversion introduces rounding only when you shorten '
            'the result for display. The definition appears in the '+NIST+'.')],
          'inches-to-cm cm-to-inches how-to-read-a-ruler inch-to-cm-chart')

    guide('how-to-convert-inches-to-cm', 'How to convert inches to cm', 'length',
          'Multiply the number of inches by 2.54. For a mixed fraction, divide its numerator by its denominator and add the whole inches first.',
          [('Convert 8 1/2 inches', 'The fraction 1/2 equals 0.5. Add that to 8 and multiply 8.5 by 2.54 for an exact result of 21.59 cm.'),
           ('A quick mental calculation', 'Split 2.54 into 2.5 and 0.04. For 20 inches, two and a half times 20 gives 50. '
            'Add 0.8 for the remaining part to reach 50.8 cm.'),
           ('When a size has two sides', 'For an 8 × 10 inch print, convert the width and height separately to 20.32 × 25.4 cm. '
            'Multiplying the two starting numbers together yields an area in square inches.')],
          'inches-to-cm inch-to-cm-chart fraction-inch-to-cm-chart inches-to-cm-dimensions')

    guide('how-to-convert-cm-to-inches', 'How to convert cm to inches', 'length',
          'Divide centimeters by 2.54 to get decimal inches. Keep the full result until you choose how to show it.',
          [('Convert 30 cm', '30 ÷ 2.54 gives 11.8110236… inches. For display, round to 11.81 inches. '
            'A 12-inch ruler extends 4.8 mm beyond a 30 cm edge.'),
           ('Read it on a tape', 'The fractional part of 11.8110236… multiplied by 16 gives about 12.98. '
            'Choose the thirteenth mark after 11, which gives 11 13/16 inches.'),
           ('Check a metric listing', 'A 60 cm shelf is about 23.62 inches wide. Ordering a 24-inch insert would add 0.96 cm beyond that width. '
            'Compare the unrounded measurements before choosing a part.')],
          'cm-to-inches cm-to-inch-chart how-to-convert-decimal-inches-to-fractions how-to-round-measurements')

    guide('how-to-measure-product-dimensions', 'How to measure product dimensions', 'dimensions',
          'Set the product in its normal position. Record width from left to right, depth from front to back and height from base to top.',
          [('Measure the outer limits', 'Place a straightedge against each side to capture the outermost points. Include fixed feet, handles, hinges and trim. '
            'For an irregular object, imagine the smallest rectangular box that could close around it.'),
           ('Label each side as you go', _table('Example appliance', ('Side', 'Inches', 'Centimeters'),
             [('Width','18','45.72'),('Depth with handle','14','35.56'),('Height with feet','12','30.48')])),
           ('Leave room to use the product', 'Measure any swing, sliding tray or plug separately. A drawer projecting 9 inches from a 14-inch housing '
            'requires at least 23 inches of front-to-back space when open, before any rear clearance.')],
          'length-width-height-order common-product-dimensions-in-cm inches-to-cm-dimensions how-to-read-a-tape-measure')

    guide('length-width-height-order', 'Length, width and height order', 'dimensions',
          'L × W × H lists length first, width second and height third. A listing labeled W × D × H starts at the front edge and uses depth for the side.',
          [('Check the letters before moving numbers', _table('Dimension labels by object', ('Item', 'Order', 'First number'),
             [('Shipping box','L × W × H','Often the longest side'),('Bookcase','W × D × H','Front width'),
              ('Photo print','W × H','Width in the stated orientation'),('Laptop','W × D × H','Closed case width')])),
           ('Relabel a desk without changing its size', 'A 48 × 24 × 30 inch desk labeled W × D × H is 48 inches across, 24 inches deep and 30 inches tall. '
            'A form requesting H × W × D needs the same readings in the order 30 × 48 × 24.'),
           ('When the order is missing', 'Look for a dimension drawing or ask which side each number represents. '
            'A sequence of three numbers alone cannot establish whether the first one means width or depth.')],
          'how-to-measure-product-dimensions desk-dimensions-in-cm-and-inches how-to-measure-a-box-for-shipping inches-to-cm-dimensions')

    guide('desk-dimensions-in-cm-and-inches', 'Desk dimensions in cm and inches', 'dimensions',
          'Measure the top across the front edge and from front to back. Record the floor-to-top height and the clearance under the desk separately.',
          [('Desktop examples', _table('Example desktops', ('Top (in)', 'Top (cm)', 'Area (m²)'),
             [(f'{w} × {d}',f'{_fmt(w*INCH)} × {_fmt(d*INCH)}',_fmt(w*d*INCH**2/10000,2))
              for w,d in [(36,20),(40,24),(48,24),(48,30),(55,28),(60,30),(72,30)]])),
           ('Plan the surface', 'A 48-inch desk measures 121.92 cm across. Two monitor cases that are 54 cm wide each, with a 2 cm gap, '
            'leave 11.92 cm of total width. That is 5.96 cm per side if the pair is centered.'),
           ('Check below and behind', 'Measure the gap between the legs, the underside of any drawer and the distance to the wall. '
            'A rear cable tray can reduce both chair clearance and the space for a monitor-arm clamp.')],
          'dual-monitor-desk-space monitor-size-comparison-chart length-width-height-order inches-to-cm-dimensions')

    guide('frame-opening-vs-photo-size', 'Frame opening vs. photo size', 'dimensions',
          'A frame has three useful sizes. The back recess holds the print, the front opening shows the picture and the outside edges determine wall space.',
          [('Measure the part that matters', _table('Frame measurements', ('Goal', 'Measurement'),
             [('Order a print','Inside of the back recess'),('Keep faces visible','Window in the mat or front lip'),
              ('Arrange frames on a wall','Outside width and height')])),
           ('Example with an 8 × 10 inch print', 'A centered opening of 7.5 × 9.5 inches hides 0.25 inch, or 6.35 mm, along each edge. '
            'If a signature sits 4 mm above the lower edge, part of it may disappear behind the mat.'),
           ('Compare a 4 × 6 print with 10 × 15 cm', 'Four by six inches equals 10.16 × 15.24 cm. '
            'The inch print is 1.6 mm wider and 2.4 mm taller than an exact 10 × 15 cm print. Measure the recess before trimming.')],
          '4x6-photo-size-in-cm 11x14-frame-size-in-cm inches-to-cm-dimensions how-to-measure-product-dimensions')

    guide('how-to-measure-a-box-for-shipping', 'How to measure a box for shipping', 'dimensions',
          'Pack and seal the box first. Measure its three outside dimensions, including any bulges, and label each reading before entering it on a shipping form.',
          [('Take three readings', '<ol><li>Rest the sealed box on a flat surface. Find its longest outside span.</li>'
            '<li>Measure the two remaining sides at right angles. Keep the tape straight instead of following a bulge.</li>'
            '<li>For an irregular parcel, hold two straightedges against the furthest points and measure the gap.</li></ol>'),
           ('Example in two units', 'An outside measurement of 18 × 14 × 12 inches equals 45.72 × 35.56 × 30.48 cm. '
            'Keep each side separate, even when the form also asks for package volume.'),
           ('Before creating the label', 'Apply the carrier’s ordering and rounding rules to the original readings. '
            'For a UPS shipment, consult the <a href="https://www.ups.com/us/en/support/shipping-support/shipping-dimensions-weight">'
            'UPS package measurement guide</a>. Store the unrounded numbers if you plan to compare services.')],
          'shipping-box-size-chart box-interior-vs-exterior-dimensions length-width-height-order inches-to-cm-dimensions')

    guide('box-interior-vs-exterior-dimensions', 'Inside and outside box dimensions', 'dimensions',
          'Measure the inside of the box to check a product fit. Use the sealed outside dimensions for shelf space, shipping and storage.',
          [('Allow room on both sides', 'An item 30 × 20 × 10 cm with 2 cm of packing material against each face needs at least '
            '34 × 24 × 14 cm of usable internal space. The padding adds 4 cm to every axis.'),
           ('Compare the box wall thickness', _table('Example box with 3 mm single walls', ('Axis','Interior','Exterior estimate'),
            [('Length','34 cm','34.6 cm'),('Width','24 cm','24.6 cm'),('Height','14 cm','14.6 cm')])),
           ('Verify after sealing', 'Folded flaps, overlapping seams and dividers change the usable space. '
            'Measure the smallest opening along the insertion path and recheck the widest outside points after closing the box.')],
          'shipping-box-size-chart how-to-measure-a-box-for-shipping how-to-measure-product-dimensions cm-to-inches-dimensions')

    guide('a4-paper-size-in-inches-and-cm', 'A4 paper size in inches and cm', 'dimensions',
          'A4 paper measures 210 × 297 mm, or 21 × 29.7 cm. In portrait orientation that is approximately 8.27 × 11.69 inches.',
          [('A4 compared with US Letter', _table('Paper in portrait orientation', ('Format','Millimeters','Inches'),
             [('A4','210 × 297','≈ 8.27 × 11.69'),('US Letter','215.9 × 279.4','8.5 × 11')])),
           ('Will a page print without scaling?', 'A4 is 5.9 mm narrower and 17.6 mm taller than Letter. Fitting the entire A4 page to the height '
            'of a Letter sheet allows about 94.1% scale before printer margins. A calibration sheet needs actual size and matching paper.'),
           ('Creating a 300 ppi image', 'Divide each millimeter dimension by 25.4, multiply by 300 and round to whole pixels. '
            'The result is 2480 × 3508 pixels, before any bleed. See <a href="https://www.adobe.com/uk/creativecloud/design/discover/a4-format.html">'
            'Adobe’s A4 size guide</a> for related paper formats.')],
          'cm-to-inches-dimensions frame-opening-vs-photo-size common-product-dimensions-in-cm how-to-round-measurements',
          dimensions_cm=[21, 29.7])

    guide('common-product-dimensions-in-cm', 'Common product dimensions in cm', 'dimensions',
          'Compare the widths, heights and depths of familiar items. Each example keeps the order of the original measurements.',
          [('Two-dimensional sizes', _table('Flat items', ('Example','Inches','Centimeters'),
            [('Photo','4 × 6','10.16 × 15.24'),('Print','8 × 10','20.32 × 25.4'),
             ('US Letter','8.5 × 11','21.59 × 27.94'),('Poster','24 × 36','60.96 × 91.44')])),
           ('Three-dimensional sizes', _table('Examples with depth', ('Example','Inches','Centimeters'),
            [('Box','18 × 14 × 12','45.72 × 35.56 × 30.48'),('Suitcase','21 × 14 × 9','53.34 × 35.56 × 22.86'),
             ('Desk','48 × 24 × 30','121.92 × 60.96 × 76.2')])),
           ('Check the actual product', 'A photo label usually gives the paper size, while a bag listing might give the body size without wheels. '
            'Check the full outside width, height and depth for a fixed opening. Check shipping and baggage allowances separately.')],
          'inches-to-cm-dimensions cm-to-inches-dimensions frame-opening-vs-photo-size shipping-box-size-chart desk-dimensions-in-cm-and-inches')

    guide('dual-monitor-desk-space', 'How much desk space do two monitors need?', 'screens',
          'Add the outside widths of both displays and the gap between them. Include extra room at each edge for adjustment.',
          [('Side-by-side estimates', _table('Two flat 16 by 9 panels with a 2 cm gap and no bezel', ('Pair','Panel widths (cm)','With 2 cm gap'),
             [(f'{a}″ + {b}″', f'{_fmt(a*2.54*16/hypot(16,9),1)} + {_fmt(b*2.54*16/hypot(16,9),1)}',
               _fmt((a+b)*2.54*16/hypot(16,9)+2,1)+' cm') for a,b in [(24,24),(24,27),(27,27),(27,32),(32,32)]])),
           ('Add the cases', 'The estimates use visible 16∶9 panels and round only after calculating the span. '
            'If casing adds 1 cm to each monitor’s width, allow 2 cm more for the pair. Check each stand’s footprint separately.'),
           ('When the screens turn inward', 'Angling each display can reduce the straight-line width and bring its outer edge forward. '
            'Lay two cardboard strips cut to the case widths on the desk and rotate them to test both width and depth.')],
          'monitor-size-comparison-chart desk-dimensions-in-cm-and-inches screen-size-converter how-to-measure-screen-size')

    guide('how-big-is-10-inches', 'How big is 10 inches?', 'length',
          'Ten inches equals 25.4 cm. It is 1 inch shorter than the long edge of a sheet of US Letter paper.',
          [('Visualize the length with paper', 'Lay a Letter sheet in portrait orientation. The distance along its long edge from the 1-inch mark to the far end '
            'is 10 inches. On an A4 sheet, the long side extends another 4.3 cm beyond 10 inches.'),
           ('Compare it with a tablet', 'A 10-inch tablet with a 4∶3 display has an 8 × 6 inch image area. '
            'The 10-inch line runs diagonally across the screen, while the case extends past the panel.'),
           ('Check the difference against a 25 cm item', 'A 10-inch piece overhangs a 25 cm surface by 4 mm. Centering the piece leaves 2 mm on either side.')],
          '10-inches-in-cm a4-paper-size-in-inches-and-cm screen-size-converter how-big-is-12-inches',
          example='/10-inches-in-cm')

    guide('how-big-is-12-inches', 'How big is 12 inches?', 'length',
          'Twelve inches is exactly one foot, or 30.48 cm. A 30 cm ruler is 4.8 mm short of a full foot.',
          [('Compare it with a sheet of paper', 'A 12-inch edge is 1 inch longer than US Letter paper and 7.8 mm longer than the long edge of A4 paper.'),
           ('A square and a diagonal', 'A 12-inch square tile measures one foot on each side. Its diagonal is about 16.97 inches. '
            'A square with a 12-inch diagonal has sides of only about 8.49 inches.'),
           ('Lay out a row accurately', 'Four 12-inch sides span 121.92 cm before any gaps. Planning with 30 cm per side would leave the estimate 1.92 cm short.')],
          '12-inches-in-cm feet-to-cm inch-to-cm-chart how-big-is-24-inches',
          example='/12-inches-in-cm')

    guide('how-big-is-15-inches', 'How big is 15 inches?', 'length',
          'Fifteen inches equals 38.1 cm, or one foot plus 3 inches. That is a quarter longer than a 12-inch ruler.',
          [('Use a ruler to compare', 'Place a mark at the end of a foot-long ruler. Move its zero to the mark and measure another 3 inches in the same direction.'),
           ('Check a 15-inch laptop', 'A 15-inch diagonal at 16∶9 gives a visible width of about 33.2 cm and a height of 18.7 cm. '
            'A sleeve needs to accommodate the outside case and the thickness of the closed device.'),
           ('Distinguish 15 and 15.6 inches', 'A 15.6-inch screen adds 1.524 cm to the diagonal. At the same ratio the screen area increases by about 8.2%.')],
          '15-inches-in-cm laptop-screen-size-in-cm screen-size-vs-width-height inches-to-cm',
          example='/15-inches-in-cm')

    guide('how-big-is-24-inches', 'How big is 24 inches?', 'length',
          'Twenty-four inches is 2 feet or 60.96 cm. It extends 9.6 mm past a 60 cm edge.',
          [('Measure a shelf opening', 'A clear opening of 61 cm leaves just 0.4 mm for an exactly 24-inch item. '
            'Check the narrowest point, including any projecting screws or hinge plates.'),
           ('Read a monitor label', 'A 24-inch 16∶9 panel spans about 53.1 cm horizontally and 29.9 cm vertically. '
            'Its diagonal is 60.96 cm. Measure the housing if the monitor needs to fit between shelves.'),
           ('Consider a square surface', 'A square with 24-inch sides covers four square feet. Each side is twice the length of a 12-inch ruler.')],
          '24-inches-in-cm monitor-size-comparison-chart screen-size-converter how-big-is-12-inches',
          example='/24-inches-in-cm')

    guide('how-to-measure-inches-without-a-ruler', 'How to measure inches without a ruler', 'length',
          'Use a sheet of paper with a known size. US Letter measures 8.5 × 11 inches, so a single fold can give you a repeatable reference.',
          [('Make a one-inch reference', '<ol><li>Use a clean sheet of US Letter paper. Fold one corner over to align a short edge with a long edge.</li>'
            '<li>The strip beyond the folded square measures 11 − 8.5 = 2.5 inches. Mark that length on a spare strip of paper.</li>'
            '<li>Step the 2.5-inch length four times along the 11-inch edge. The remaining space is approximately one inch.</li></ol>'),
           ('Check for accumulated error', 'Repeat your one-inch mark across another Letter sheet. If the last mark misses the 11-inch edge by 1/8 inch, '
            'the average error is roughly 0.011 inch per step. Use the full sheet for longer spans.'),
           ('When you have A4 paper instead', 'Its dimensions are 21 × 29.7 cm. A quarter of the long side is about 2.92 inches. '
            'For a close fit, confirm the measurement later with a marked ruler or tape.')],
          'a4-paper-size-in-inches-and-cm how-to-read-a-ruler measurement-accuracy-vs-precision inches-to-cm')

    guide('why-is-one-inch-2-54-cm', 'Why is one inch exactly 2.54 cm?', 'length',
          'The international inch is defined as 0.0254 meter. Multiplying by 100 centimeters per meter gives exactly 2.54 centimeters.',
          [('From a yard down to an inch', 'The international yard measures exactly 0.9144 m. '
            'There are 36 inches in a yard, so 91.44 cm divided by 36 is 2.54 cm per inch. See the '+NIST+'.'),
           ('Why the reverse often needs rounding', 'One centimeter equals 100/254 inch, which reduces to 50/127 inch. '
            'Its decimal expansion begins 0.393700787… . Retain the fraction or divide by 2.54 when making repeated conversions.'),
           ('What remains uncertain', 'The factor is exact. A pencil line that falls between two ruler marks still carries the uncertainty of the original reading.')],
          'inch-vs-cm common-length-conversion-formulas how-to-convert-inches-to-cm conversion-methodology',
          example='/1-inch-in-cm')

    def panels(sizes):
        return _table('Approximate visible panel sizes in landscape orientation',
                      ('Diagonal', 'Ratio', 'Diagonal (cm)', 'Width × height (cm)'),
                      [(f'{d}″', f'{w}:{h}', _fmt(D(str(d))*INCH),
                        ' × '.join(_fmt(d*2.54*i/hypot(w,h),1) for i in (w,h))) for d,w,h in sizes])

    guide('screen-size-vs-width-height', 'Screen size vs. width and height', 'screens',
          'Screen size measures the diagonal. To find the two sides you also need the shape of the screen, usually given as an aspect ratio.',
          [('One diagonal, four different shapes', panels([(27,4,3),(27,16,10),(27,16,9),(27,21,9)])),
           ('Use the ratio to scale the sides', 'For a 16∶9 screen, divide the diagonal by √(16² + 9²). '
            'Multiply the result by 16 for width and by 9 for height. Use the same unit throughout.'),
           ('Check the overall footprint', 'A wider ratio trades some height for width at the same diagonal. '
            'For a cabinet, compare the specified case width and the height with the stand installed.')],
          'monitor-size-comparison-chart how-to-measure-screen-size screen-size-converter tv-size-in-cm')

    guide('tv-size-in-cm', 'TV sizes in cm', 'screens',
          'A 55-inch TV has a diagonal of exactly 139.7 cm. A flat 16∶9 panel that size is about 121.8 cm wide and 68.5 cm tall.',
          [('Flat 16∶9 TVs by diagonal', panels([(d,16,9) for d in (32,40,43,48,50,55,58,60,65,70,75,77,83,85,98)])),
           ('Will a 55-inch TV fit a 125 cm space?', 'The visible picture leaves about 3.2 cm in total. '
            'Check the complete housing width and the manufacturer’s clearance requirements before relying on that margin.'),
           ('Compare two TV sizes', 'At a fixed aspect ratio, a 65-inch display adds about 22.1 cm of visible width over a 55-inch display. '
            'Its visible area grows by about 39.7%. Check the leg spacing and base depth separately.')],
          '55-inch-tv-dimensions 65-inch-tv-dimensions screen-size-converter screen-size-vs-width-height how-to-measure-screen-size')

    guide('laptop-screen-size-in-cm', 'Laptop screen sizes in cm', 'screens',
          'A 14-inch laptop screen measures 35.56 cm diagonally. Its width and height depend on the display ratio.',
          [('Laptop panel dimensions', panels([(13.3,16,9),(13.3,16,10),(13.5,3,2),(14,16,9),(14,16,10),
                                             (15,16,9),(15.6,16,9),(16,16,10),(17.3,16,9)])),
           ('Choose the right ratio', 'A 1920 × 1080 display uses 16∶9, while 1920 × 1200 uses 16∶10. At a 14-inch diagonal the taller ratio adds '
            'about 1.4 cm of visible height. The table assumes square pixels.'),
           ('Before ordering a sleeve', 'Close the laptop and measure the case edge to edge in both directions, then measure its thickest point. '
            'Compare all three numbers with the usable interior dimensions of the sleeve, including any narrow zipper opening.')],
          '14-inch-laptop-screen-dimensions 16-inch-laptop-screen-dimensions screen-size-converter screen-resolution-aspect-ratio-chart')

    guide('height-conversion-guide', 'Height conversion guide', 'height',
          'First identify the notation. A height written 5′ 8″ means 5 feet and 8 inches. A decimal value of 5.8 ft means 5 feet and 9.6 inches.',
          [('What the same digits can mean', _table('Different ways to record a height', ('Input', 'Interpretation', 'Centimeters'),
             [('5′ 8″','68 inches','172.72'),('5.8 ft','69.6 inches','176.784'),('1.58 m','158 centimeters','158')])),
           ('Read the form labels', 'For separate feet and inches boxes, put only the leftover inches in the second field. '
            'If a form requests decimal feet, divide total inches by 12. For 5′ 8″ this gives approximately 5.667 ft.'),
           ('Keep your best measurement', 'Record the original reading in its original unit. If a form rounds 172.72 cm to 173 cm, '
            'use the first reading when you need to convert again.')],
          'height-chart cm-to-feet-and-inches-chart height-converter how-to-convert-feet-and-inches-to-cm how-to-convert-cm-to-feet-and-inches')

    return pages
