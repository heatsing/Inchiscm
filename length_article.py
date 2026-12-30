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
    'parsec', 'kiloparsec', 'megaparsec', 'x-unit', 'aln', 'famn', 'break',
}
NOMINAL = {'sun-s-radius', 'earth-s-equatorial-radius', 'earth-s-polar-radius',
           'earth-s-distance-from-sun'}
HISTORICAL = {'league', 'league-statute', 'nautical-league-uk', 'nautical-mile-uk',
              'mile-statute', 'cubit-uk', 'span-cloth', 'finger-cloth', 'nail-cloth'}
# Source tables round these ratios. Restore exact whole or fractional inch
# denominators for arithmetic when they are part of the supplied definition.
INCHES_PER_UNIT = {
    'league':190080, 'nautical-league-uk':218880, 'nautical-mile-uk':72960,
    'mile-roman':58260, 'kiloyard':36000, 'furlong':7920, 'chain':792,
    'rope':240, 'rod':198, 'perch':198, 'pole':198, 'fathom':72, 'ell':45,
    'link':'7.92', 'cubit-uk':18, 'span-cloth':9, 'finger-cloth':'4.5',
    'nail-cloth':'2.25', 'arpent':2304, 'ken':'83.4', 'russian-archin':28,
    'roman-actus':'1396.8', 'vara-de-tarea':'98.64', 'vara-conuquera':'98.64',
    'vara-castellana':'32.88', 'cubit-greek':'18.22', 'long-reed':126, 'reed':108,
    'long-cubit':21, 'handbreadth':3, 'fingerbreadth':'0.75',
}
METERS_PER_UNIT = {
    'nautical-league-international':5556, 'nautical-mile-international':1852,
    'light-year':9460730472580800, 'astronomical-unit':149597870700,
    'earth-s-distance-from-sun':149597870700, 'earth-s-equatorial-radius':6378100,
    'earth-s-polar-radius':6356800, 'sun-s-radius':695700000,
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
    if domain == 'www.unitconverters.net':
        return 'UnitConverters reference table'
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
    if key in NOMINAL:
        return 'Reference distance'
    if key in APPROXIMATE:
        return 'Reference convention' if key in ('break', 'x-unit', 'aln', 'famn') else 'Scientific value'
    if key.endswith('-us-survey') or key in HISTORICAL:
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
    ratio = _ratio(spec) if spec else Fraction(factors[a]) / Fraction(factors[b])
    source = spec['source'] if spec else NIST
    title = (label if spec else f'{source_name} to {target}') + ' Converter'
    heading = title.removesuffix(' Converter')
    result = _number(ratio)
    inverse = _number(1 / ratio)

    def sign(value):
        return '≈' if key in APPROXIMATE or Fraction(_number(value)) != value else '='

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
        'definition': spec['note'].removeprefix('Reference convention. ').replace(
            'This table uses one hundredth of an inch per caliber in this table.',
            'This table uses one hundredth of an inch per caliber.'),
    }
    if key in ('aln','famn'):
        target_profile['definition'] = (
            f'The reference table gives about {float(1 / ratio):.5f} inches per {singular}. '
            'The historical length varied by region and period.')
    description = f'{heading}. {forward}. {example_value}.'
    if len(description) > 135:
        description = f'{heading}. {forward}.'
    description += (' See the table and worked example.' if len(description) < 125 else ' See the table.')
    return dict(
        title=title, heading=heading, summary=forward+'.',
        description=description,
        target=target, result=result, sign=sign(ratio), approximate=key in APPROXIMATE, factor=spec['factor'] if spec else str(factors[a]/factors[b]),
        profiles=[profiles[a],target_profile], source=source, source_label=_reference(source),
        source_name=source_name, a=a, symbol=symbol, unit=unit_name(answer), forward=forward, reverse=reverse, rows=rows,
        operator=operator, operand=operand, divide=divide, tip=example['tip'],
        sample=_number(amount), answer=_number(answer),
        answer_sign='≈' if sign(answer)=='≈' or (not divide and sign(ratio)=='≈') else '=',
        rounded=any(symbol=='≈' for _,symbol,_ in rows) or sign(1 / ratio)=='≈',
    )
