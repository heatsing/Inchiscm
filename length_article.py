"""Reference copy and decimal arithmetic for the dedicated length directions."""
from decimal import Decimal as D, localcontext
from fractions import Fraction
from urllib.parse import urlsplit

NIST = ('https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-'
        'conversion-factors/nist-guide-si-appendix-b9')
SYMBOLS = {
    'decimeter':'dm', 'micrometer':'μm', 'micron':'μm', 'nanometer':'nm',
    'exameter':'Em', 'petameter':'Pm', 'terameter':'Tm', 'gigameter':'Gm',
    'megameter':'Mm', 'hectometer':'hm', 'dekameter':'dam', 'picometer':'pm',
    'femtometer':'fm', 'fermi':'fm', 'attometer':'am', 'angstrom':'Å',
    'light-year':'ly', 'megaparsec':'Mpc', 'kiloparsec':'kpc', 'parsec':'pc',
    'astronomical-unit':'au', 'microinch':'μin', 'point':'pt', 'pica':'pc',
}
UNIT_FORMS = {
    'atomic-unit-of-length': ('atomic unit of length', 'atomic units of length'),
    'bohr-radius': ('Bohr radius', 'Bohr radii'),
    'electron-radius-classical': ('classical electron radius', 'classical electron radii'),
    'planck-length': ('Planck length', 'Planck lengths'),
    'earth-s-equatorial-radius': ('Earth equatorial radius', 'Earth equatorial radii'),
    'earth-s-polar-radius': ('Earth polar radius', 'Earth polar radii'),
    'earth-s-distance-from-sun': ('Earth–Sun distance', 'Earth–Sun distances'),
    'sun-s-radius': ('solar radius', 'solar radii'),
    'x-unit': ('X-unit', 'X-units'),
    'russian-archin': ('Russian archin', 'Russian archins'),
    'roman-actus': ('Roman actus', 'Roman actus'),
    'vara-de-tarea': ('vara de tarea', 'varas de tarea'),
    'vara-conuquera': ('vara conuquera', 'varas conuqueras'),
    'vara-castellana': ('vara castellana', 'varas castellanas'),
}
# Scientific values with measured inputs stay approximate even if their final
# decimal expansion happens to fit the display. The same applies to reference
# tables without an independent definition.
APPROXIMATE = {
    'planck-length', 'atomic-unit-of-length', 'bohr-radius', 'electron-radius-classical',
    'parsec', 'kiloparsec', 'megaparsec',
}
NOMINAL = {'sun-s-radius', 'earth-s-equatorial-radius', 'earth-s-polar-radius',
           'earth-s-distance-from-sun'}
# Source tables round these ratios. Restore exact whole or fractional inch
# denominators for arithmetic when they are part of the supplied definition.
INCHES_PER_UNIT = {
    'league':190080, 'nautical-league-uk':218880, 'nautical-mile-uk':72960,
    'kiloyard':36000, 'furlong':7920, 'chain':792,
    'rope':240, 'rod':198, 'perch':198, 'pole':198, 'fathom':72, 'ell':45,
    'link':'7.92', 'cubit-uk':18, 'span-cloth':9, 'finger-cloth':'4.5',
    'nail-cloth':'2.25', 'arpent':2304, 'russian-archin':28,
    'vara-de-tarea':'98.64', 'long-reed':126, 'reed':108,
    'long-cubit':21, 'handbreadth':3, 'fingerbreadth':'0.75',
}
# The two Roman measures share one reconstructed foot. Both Swedish
# estimates use the same rounded historical mile so the 3:1 ratio survives.
ROMAN_FOOT = Fraction('0.296')
METERS_PER_UNIT = {
    'mile-roman':5000 * ROMAN_FOOT, 'roman-actus':120 * ROMAN_FOOT,
    'aln':Fraction(10688, 18000), 'famn':Fraction(10688, 6000),
    'ken':Fraction(60, 33), 'cubit-greek':Fraction('0.308') * Fraction(3, 2),
    'vara-castellana':Fraction('0.835905'), 'vara-conuquera':Fraction('2.5077'),
    'x-unit':Fraction('1.00207697e-13'),
    'nautical-league-international':5556, 'nautical-mile-international':1852,
    'light-year':9460730472580800, 'astronomical-unit':149597870700,
    'earth-s-distance-from-sun':149597870700, 'earth-s-equatorial-radius':6378100,
    'earth-s-polar-radius':6356800, 'sun-s-radius':695700000,
}

# Pick a scale in the destination unit, then round the input to a convenient
# measurement in the reader's unit. These are illustrative lengths, not claims
# about the dimensions of particular products, objects or historical sites.
SCENARIOS = {
    'decimeter': ('6', 'For a shelf {x} deep, each half is {half} deep. A decimeter scale has ten centimeter divisions between whole numbers.'),
    'micrometer': ('80', 'Measure a stack of ten sheets together. If the stack is {ten} thick, the mean thickness per sheet is {x}.'),
    'micron': ('25', 'A coating {x} thick on each face adds {twice} to a flat panel. Check whether the specified micron value covers one face or both.'),
    'nanometer': ('550', 'For a wave with a wavelength of {x}, two complete cycles span {twice}. Measure from crest to crest when comparing the wavelength with a spectrum in nanometers.'),
    'angstrom': ('3', 'If ten lattice spacings cover {ten}, use {x} for the distance between adjacent planes. One angstrom equals a tenth of a nanometer.'),
    'picometer': ('150', 'For a model with a bond length of {x}, measure between the two atomic centers before comparing with a table in picometers.'),
    'femtometer': ('6', 'A nuclear model with a diameter of {x} has a radius of {half}. Match the dimension to the label on the diagram.'),
    'fermi': ('2', 'For a separation of {x}, the number in fermi is also the number in femtometers. Both names describe the same length.'),
    'attometer': ('500', 'A scale bar spanning {x} can be divided into ten intervals of {tenth}. Divide the attometer count by 1,000 to express the same bar in femtometers.'),
    'dekameter': ('4', 'For a row of ten equal planting beds covering {x}, allow {tenth} per bed before making space for paths.'),
    'hectometer': ('4', 'For a lap of {x}, a halfway marker sits {half} from the start. A track plan marked in hectometers uses one division per 100 meters.'),
    'megameter': ('2', 'A route of {x} splits into two legs of {half}. A megameter is 1,000 kilometers, and its symbol starts with an uppercase M.'),
    'gigameter': ('1.5', 'A spacecraft traveling {x} one way covers {twice} if it retraces the path. Each gigameter is a million kilometers.'),
    'terameter': ('4.5', 'For a solar system diagram with a radius of {x}, the full width is {twice}. Use the radius to place a marker relative to the center.'),
    'petameter': ('9.46', 'A span of {x} is close to the distance light travels in vacuum in a Julian year. The petameter scale expresses that span as a length.'),
    'exameter': ('3', 'On a star map spanning {x}, ten equal grid intervals represent {tenth} each. Keep the uppercase E in Em when labeling the scale.'),
    'light-year': ('4', 'For a star at a distance of {x}, the light-year count also gives the travel time in Julian years for light moving through vacuum.'),
    'parsec': ('10', 'For a nearby star at {x}, divide one by its distance in parsecs to estimate the annual parallax in arcseconds.'),
    'kiloparsec': ('8', 'A galactic map with a center-to-edge distance of {x} spans {twice} across. Multiply the kiloparsec value by 1,000 for a scale in parsecs.'),
    'megaparsec': ('2.5', 'For a galaxy map spanning {x}, each of ten equal divisions represents {tenth}. A megaparsec contains 1,000 kiloparsecs.'),
    'astronomical-unit': ('1.5', 'On an orbit diagram, use {x} as the one-way distance from the origin. A round trip along that line would cover {twice}.'),
    'earth-s-distance-from-sun': ('2', 'For a model orbit {x} across, compare its radius of {half} with one astronomical unit. Actual orbital distances vary with time.'),
    'earth-s-equatorial-radius': ('2', 'A globe scaled to represent {x} across its equator represents {half} from the center to the equator. Use the equatorial reference for that radius.'),
    'earth-s-polar-radius': ('2', 'On a diagram spanning {x} from pole to pole, the center-to-pole length is {half}. Use that distance to check the polar radius.'),
    'sun-s-radius': ('5', 'If an illustration shows a star {x} across, compare its radius of {half} with the nominal solar radius to label its size.'),
    'league': ('3', 'For a journey of {x}, divide the distance in international miles by three to check the league count under this convention.'),
    'league-statute': ('4', 'For a route of {x} on a historical US map, check whether the legend groups three survey miles into each league.'),
    'nautical-league-uk': ('2', 'A passage of {x} can be checked against a chart using three 6,080-foot miles per British nautical league.'),
    'nautical-league-international': ('3', 'For an offshore leg of {x}, multiply the league count by three to read the distance on an international nautical mile scale.'),
    'nautical-mile-uk': ('5', 'For an old chart showing a passage of {x}, check for a 6,080-foot scale before using this British nautical mile equivalent.'),
    'nautical-mile-international': ('12', 'A boat covering {x} in two hours travels an average of {half} per hour. Divide the international nautical mile result by two for speed in knots.'),
    'mile-statute': ('3', 'When comparing an older route of {x} with a modern map, verify whether the record uses survey feet. This entry follows the historical US convention.'),
    'mile-roman': ('5', 'For a reconstructed road segment of {x}, compare the assumed spacing of milestones with the cited Roman mile before estimating a count.'),
    'kiloyard': ('2.5', 'For a line of sight of {x}, multiply the kiloyard reading by 1,000 to match a range scale in yards.'),
    'furlong': ('8', 'A course of {x} has a midpoint at {half}. Eight international furlongs make one international mile.'),
    'chain': ('10', 'If ten chain intervals cover about {x}, each should be near {tenth}. Compare this spacing with a 66-foot chain.'),
    'rod': ('4', 'For a fence line of {x}, compare the rod count with a chain measurement by grouping four international rods per chain.'),
    'perch': ('12', 'For a boundary of {x}, read the result in linear perches. A plot area in square perches also requires a second dimension.'),
    'pole': ('8', 'For a survey line of {x}, the same numerical result applies to rods under this convention. Four poles span a chain.'),
    'fathom': ('6', 'For a sounding of {x}, compare the depth with a chart that uses six international feet per fathom. Check that both readings share a depth datum.'),
    'link': ('25', 'When plotting a line of {x}, divide its link count by 100 to place it on a scale in international chains.'),
    'rope': ('3', 'For a line of {x}, compare the result with the record’s own rope length. The table assumes 20 feet per rope.'),
    'ell': ('3', 'For cloth measuring {x}, a fold at the midpoint leaves {half} on either side. Check the regional ell before laying out a historical pattern.'),
    'cubit-uk': ('6', 'A board of {x} cut into two equal lengths gives {half} each before cutting loss. This cubit uses the 18-inch scale.'),
    'hand': ('15.5', 'For a horse measuring {x} at the withers, multiply the fractional part of the decimal hand count by four to find the remaining inches.'),
    'span-cloth': ('8', 'For fabric {x} wide, a center fold gives a width of {half}. The cloth span here is one quarter of a yard.'),
    'finger-cloth': ('4', 'A strip of cloth {x} wide can also be measured in spans. Two cloth fingers equal one cloth span here.'),
    'nail-cloth': ('8', 'For trim of length {x}, group the cloth nails in pairs to compare the same length with a pattern in cloth fingers.'),
    'barleycorn': ('30', 'A foot length of {x} gives a count of barleycorn intervals. Shoe size labels also depend on the sizing system and its starting offset.'),
    'mil': ('5', 'If ten layers of film measure {ten} together, the mean layer thickness is {x}. A mil on a film specification is one thousandth of an inch.'),
    'microinch': ('32', 'For a surface profile reading of {x}, match the roughness statistic on both drawings before comparing microinch values.'),
    'atomic-unit-of-length': ('4', 'For two atomic centers separated by {x}, the midpoint lies {half} from each center. The atomic length unit is the Bohr radius.'),
    'x-unit': ('1500', 'For an X-ray wavelength of {x}, check which reference line the original table used. Historical X-unit scales can differ slightly.'),
    'arpent': ('3', 'If the frontage of a historical parcel is {x}, verify the local linear arpent before combining this width with the parcel depth.'),
    'pica': ('24', 'For a text column {x} wide, multiply the pica count by 12 to check a page layout specified in points.'),
    'point': ('18', 'A line spacing of {x} gives {ten} across ten baseline intervals. Use eleven baselines to measure those ten intervals.'),
    'twip': ('720', 'If a document uses margins of {x} on both sides, they consume {twice} of page width. Round each margin to a whole twip when storing an integer value.'),
    'aln': ('4', 'For fabric measuring {x}, compare the local aln with the approximate reference before estimating how many lengths can be cut.'),
    'famn': ('5', 'For a recorded depth of {x}, check the regional meaning of famn before transferring the result to a historical chart.'),
    'caliber': ('20', 'For a measured diameter of {x}, this result counts hundredths of an inch. Check the source’s unit convention before interpreting a nominal label.'),
    'centiinch': ('50', 'For a displacement of {x}, each of ten equal steps covers {tenth}. A gauge marked in hundredths of an inch counts one centiinch per step on its scale.'),
    'ken': ('3', 'For a traditional floor plan spanning {x}, compare the spacing of post centerlines with the ken specified on the drawing.'),
    'russian-archin': ('4', 'For cloth of length {x}, a double fold into four equal sections leaves {quarter} per section. Check the 28-inch archin against the textile record.'),
    'roman-actus': ('2', 'For a reconstructed field {x} long, use the linear actus for this edge. The area calculation needs a width in the same unit.'),
    'vara-de-tarea': ('10', 'If ten intervals cover about {x}, each is close to {tenth}. Compare the interval with the local vara de tarea used in the survey.'),
    'vara-conuquera': ('6', 'For a plot {x} across, compare the scale in the deed with this reference. The Dominican table lists the vara conuquera and linear tarea separately.'),
    'vara-castellana': ('12', 'For a parcel edge of {x}, multiply the vara castellana count by 0.835905 to check the distance in meters under the Spanish convention.'),
    'cubit-greek': ('4', 'For a reconstructed object {x} tall, use the full height before comparing the number of Greek cubits with the original description.'),
    'long-reed': ('2', 'A wall of length {x} can also be labeled in long cubits. Each long reed represents six long cubits here.'),
    'reed': ('3', 'For a distance of {x}, multiply the reed count by six to compare it with a description in 18-inch cubits.'),
    'long-cubit': ('5', 'For a panel {x} wide, compare the long cubit count with the 21-inch reference. An ordinary 18-inch cubit gives a different count.'),
    'handbreadth': ('4', 'For a carving {x} wide, multiply the handbreadth count by four to express the width in fingerbreadths using this table.'),
    'fingerbreadth': ('6', 'For a border of width {x}, a stripe half as wide measures {half}. Check the fingerbreadth convention against the drawing scale.'),
    'planck-length': ('1e32', 'For a reference line of {x}, the result compares its length with the Planck length. Retain the power of ten when recording this ratio.'),
    'electron-radius-classical': ('10', 'A span of {x} can be expressed as a multiple of the classical electron radius. This comparison uses a physical constant as a length scale.'),
    'bohr-radius': ('3', 'If a model orbital radius is {x}, its diameter is {twice}. Compare the radius with the Bohr scale before doubling the result.'),
    'break': ('1e-31', 'For a test length of {x}, use the result only to check the cited “break” table. Confirm the definition before using it elsewhere.'),
}


def _ratio(spec):
    key = spec['key']
    given = Fraction(spec['factor'])
    if key in INCHES_PER_UNIT:
        ratio = 1 / Fraction(INCHES_PER_UNIT[key])
    elif key in METERS_PER_UNIT:
        ratio = Fraction('0.0254') / METERS_PER_UNIT[key]
    elif key.endswith('-us-survey') or key in ('mile-statute', 'league-statute'):
        # 1 international inch = 0.999998 US survey inches.
        unit = key.removesuffix('-us-survey').removesuffix('-statute')
        inches = {'inch':1, 'foot':12, 'mile':63360, **INCHES_PER_UNIT}[unit]
        ratio = Fraction('0.999998') / Fraction(inches)
    else:
        return given
    if abs(ratio - given) > given / 10**15:
        raise ValueError(f'Conflicting conversion factor for {key}')
    return ratio


def _number(ratio):
    with localcontext() as ctx:
        ctx.prec = 12
        d = (D(ratio.numerator) / D(ratio.denominator)).normalize()
        return format(d, 'e' if d.adjusted() < -6 or d.adjusted() >= 12 else 'f')


def _example(a, key, ratio, target):
    if key.endswith('-us-survey'):
        scale = {'mile':2, 'foot':500, 'inch':24, 'chain':10, 'link':50,
                 'fathom':5, 'furlong':8, 'rod':12}[key.removesuffix('-us-survey')]
        story = ('For a survey line of {x}, the count in US survey ' + target.split(' (')[0] +
                 ' uses a foot of exactly 1,200/3,937 meters. Check the units on the original plan before comparing it with a modern survey.')
    else:
        scale, story = SCENARIOS[key]
    desired = Fraction(scale) / ratio
    with localcontext() as ctx:
        ctx.prec = 3
        amount = Fraction(D(desired.numerator) / D(desired.denominator))
    values = dict(x=amount, twice=amount*2, half=amount/2, quarter=amount/4,
                  ten=amount*10, tenth=amount/10)
    tip = story.format(**{name: f'{_number(value)} {a}' for name,value in values.items()})
    return {'amount': amount, 'tip': tip}


def _forms(key, name):
    if key in UNIT_FORMS:
        return UNIT_FORMS[key]
    stem, _, parenthesis = name.partition(' (')
    qualifier = ' (' + parenthesis if parenthesis else ''
    stem = stem.lower()
    plural = {'foot':'feet', 'inch':'inches', 'centiinch':'centiinches',
              'perch':'perches', 'famn':'famn', 'ken':'ken'}.get(stem, stem + 's')
    return stem + qualifier, plural + qualifier


def _reference(url):
    domain = urlsplit(url).hostname
    if domain == 'support.microsoft.com':
        return 'Microsoft documentation on twips'
    if domain == 'physics.nist.gov':
        return 'NIST reference for physical constants'
    if domain == 'www.nist.gov':
        if 'surveyfoot' in url:
            return 'NIST conversion factors for US survey and international units'
        return 'NIST metric prefixes' if 'prefixes' in url else 'NIST Guide to the SI, Appendix B'
    if domain in ('www.astronomy.ohio-state.edu', 'www.pas.rochester.edu', 'iauarchive.eso.org'):
        return 'International Astronomical Union reference'
    return domain


def _basis(spec):
    key = spec['key']
    if 'basis' in spec:
        return spec['basis']
    if key in NOMINAL:
        return 'Reference distance'
    if key in APPROXIMATE:
        return 'Scientific value'
    if key.endswith('-us-survey') or key == 'mile-statute':
        return 'Historical definition'
    if spec['note'].startswith('Reference convention'):
        return 'Reference convention'
    return 'Definition'


def article(label, a, b, spec, example):
    # Imported here because the catalog itself builds these articles.
    from catalog import factors, names
    from unit_reference import live_reference

    profiles = live_reference()['profiles']
    source_name = names[a]
    target = label.split(' to ', 1)[1] if spec else names[b]
    key = spec['key'] if spec else None
    singular,plural = _forms(key,target) if spec else (b,b)
    symbol = SYMBOLS.get(key) if spec else b
    def unit_name(value):
        return symbol or (singular if value == 1 else plural)
    if spec:
        ratio = _ratio(spec) * Fraction(factors[a]) / Fraction(factors['in'])
        factor = spec['factor'] if a == 'in' else str(D(ratio.numerator) / D(ratio.denominator))
        if example is None:
            example = _example(a, key, ratio, plural)
    else:
        ratio = Fraction(factors[a]) / Fraction(factors[b])
        factor = str(factors[a]/factors[b])
    source = spec['source'] if spec else NIST
    title = (label if spec else f'{source_name} to {target}') + ' Converter'
    heading = title.removesuffix(' Converter')
    result = _number(ratio)
    inverse = _number(1 / ratio)

    approximate = key in APPROXIMATE or bool(spec and spec.get('approximate'))

    def sign(value):
        return '≈' if approximate or Fraction(_number(value)) != value else '='

    # Choose an exact divisor over a rounded multiplier, e.g. divide feet by
    # 5,280 to get miles. Never feed a displayed rounded value back into a sum.
    divide = sign(ratio) == '≈' and sign(1 / ratio) == '='
    operator, operand = ('÷', inverse) if divide else ('×', result)
    amount = Fraction(example['amount'])
    answer = amount * ratio
    amounts = sorted({Fraction(x) for x in ('0.01','0.1','1','2','3','5','10','20','50','100','1000')} | {amount})
    rows = [(_number(x), sign(x * ratio), _number(x * ratio)) for x in amounts]
    forward = f'1 {a} {sign(ratio)} {result} {unit_name(ratio)}'
    reverse = f'1 {unit_name(1)} {sign(1 / ratio)} {inverse} {a}'
    example_value = f'{_number(amount)} {a} {sign(answer)} {_number(answer)} {unit_name(answer)}'
    target_profile = profiles[b] if not spec else {
        'name': target, 'basis': _basis(spec),
        'definition': spec['note'].removeprefix('Reference convention. '),
    }
    if spec and a != 'in':
        target_profile['definition'] = target_profile['definition'].replace(
            ' An inch spans exactly 0.0254 meters.', '').replace(' The reciprocal is rounded.', '')
    summary = forward + '.'
    if key == 'break':
        summary += ' This third-party table has no independently verified standard.'
    elif key == 'vara-de-tarea':
        summary += ' This comparison uses the third-party 98.64-inch scale.'
    elif key == 'x-unit':
        summary += ' This estimate uses the copper X-unit.'
    description = f'{heading}. {forward}. {example_value}.'
    if len(description) > 135:
        description = f'{heading}. {forward}.'
    description += (' See the table and worked example.' if len(description) < 125 else ' See the table.')
    if key in ('break', 'vara-de-tarea', 'x-unit'):
        description = f'{heading}. {summary}'
    return dict(
        title=title, heading=heading, summary=summary,
        description=description,
        target=target, result=result, sign=sign(ratio), approximate=approximate, factor=factor,
        per_inch=spec['factor'] if spec else None,
        profiles=[profiles[a],target_profile], source=source,
        source_label=(spec and spec.get('source_label')) or _reference(source),
        source_name=source_name, a=a, symbol=symbol, unit=unit_name(answer), forward=forward, reverse=reverse, rows=rows,
        operator=operator, operand=operand, divide=divide, tip=example['tip'],
        sample=_number(amount), answer=_number(answer),
        answer_sign='≈' if sign(answer)=='≈' or (not divide and sign(ratio)=='≈') else '=',
        rounded=any(symbol=='≈' for _,symbol,_ in rows) or sign(1 / ratio)=='≈',
    )
