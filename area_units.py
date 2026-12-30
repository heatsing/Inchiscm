"""Area units in selector order. Every scale is an exact number of square meters."""
from dataclasses import dataclass
from fractions import Fraction


@dataclass(frozen=True)
class AreaUnit:
    singular: str
    plural: str
    symbol: str
    slug: str
    sqm: Fraction
    definition: str
    use: str


_FOOT = Fraction('0.3048')
_INCH = _FOOT / 12
_SURVEY_FOOT = Fraction(1200, 3937)
_ACRE = 43560 * _FOOT**2

# Square each linear scale once. Named areas such as acres already include both axes.
UNITS = {
    'ft2': AreaUnit('square foot', 'square feet', 'ft²', 'square-feet', _FOOT**2,
        'A square foot covers a 12-inch by 12-inch square, or 144 square inches.',
        'A room measuring 10 feet by 12 feet has 120 square feet of floor space.'),
    'm2': AreaUnit('square meter', 'square meters', 'm²', 'square-meters', Fraction(1),
        'The square meter is the SI unit of area. Each side of a one-meter square contains 100 centimeters, giving 10,000 square centimeters in all.',
        'For a wall 4 m wide and 2.5 m high, start with 10 m² and subtract any openings before estimating paint coverage.'),
    'ac': AreaUnit('acre', 'acres', 'ac', 'acres', _ACRE,
        'One acre equals 43,560 square feet using the international foot. It also equals ten square chains.',
        'A quarter-acre lot contains 10,890 square feet, whatever its outline.'),
    'ha': AreaUnit('hectare', 'hectares', 'ha', 'hectares', Fraction(10000),
        'A hectare covers 10,000 square meters, the area inside a square 100 meters on each side.',
        'A field 250 m long and 80 m wide covers 2 hectares.'),
    'km2': AreaUnit('square kilometer', 'square kilometers', 'km²', 'square-kilometers', Fraction(1000)**2,
        'One square kilometer contains a million square meters, or 100 hectares.',
        'A map grid with 2 km between lines in both directions has 4 km² in each cell.'),
    'mi2': AreaUnit('square mile', 'square miles', 'mi²', 'square-miles', (5280 * _FOOT)**2,
        'A square mile is the area of a square with sides of 5,280 international feet. It contains 640 acres.',
        'A rectangular district extending 3 miles east and 2 miles north covers 6 square miles.'),
    'yd2': AreaUnit('square yard', 'square yards', 'yd²', 'square-yards', (3 * _FOOT)**2,
        'A square yard holds three rows of three square feet, making 9 square feet altogether.',
        'A 9-foot by 12-foot rug covers 12 square yards. This is useful when comparing carpet prices by area.'),
    'in2': AreaUnit('square inch', 'square inches', 'in²', 'square-inches', _INCH**2,
        'A square inch has sides of 25.4 millimeters and covers 645.16 square millimeters.',
        'An 8-by-10-inch print has 80 square inches of paper before trimming.'),
    'cm2': AreaUnit('square centimeter', 'square centimeters', 'cm²', 'square-centimeters', Fraction(1, 100)**2,
        'A square centimeter spans 10 millimeters along each edge, giving 100 square millimeters of surface.',
        'A label 6 cm across and 4 cm high covers 24 cm².'),
    'mm2': AreaUnit('square millimeter', 'square millimeters', 'mm²', 'square-millimeters', Fraction(1, 1000)**2,
        'One square millimeter is a millionth of a square meter.',
        'A rectangular metal strip 8 mm wide and 0.5 mm thick has a cross section of 4 mm².'),
    'dm2': AreaUnit('square decimeter', 'square decimeters', 'dm²', 'square-decimeters', Fraction(1, 10)**2,
        'A square decimeter is the area of a square 10 cm on each side. One hundred such squares cover a square meter.',
        'A 20 cm by 30 cm sample panel has 6 dm² on one face.'),
    'a': AreaUnit('are', 'ares', 'a', 'ares', Fraction(100),
        'An are is a metric land unit equal to 100 square meters. A hectare contains 100 ares.',
        'A garden measuring 15 m by 20 m occupies 3 ares.'),
    'daa': AreaUnit('decare', 'decares', 'daa', 'decares', Fraction(1000),
        'A decare contains ten ares, or 1,000 square meters. Ten decares make one hectare.',
        'Norwegian farm tables use the symbol daa. A holding listed as 35 daa covers 3.5 hectares.'),
    'rood': AreaUnit('rood', 'roods', 'rood', 'roods', _ACRE / 4,
        'The land measure called a rood is a quarter of an acre, or 1,210 square yards.',
        'In a property record listing 2 acres and 3 roods, the roods contribute 0.75 acre for a total of 2.75 acres.'),
    'rod2': AreaUnit('square rod', 'square rods', 'rd²', 'square-rods', (Fraction(33, 2) * _FOOT)**2,
        'A square rod has sides of 16.5 feet and covers 272.25 square feet. It is also called a square perch.',
        'A deed describing an area of 40 square rods identifies one quarter of an acre.'),
    'ch2': AreaUnit('square chain', 'square chains', 'ch²', 'square-chains', (66 * _FOOT)**2,
        'A survey chain measures 66 feet. A square chain therefore contains 4,356 square feet.',
        'A parcel 3 chains wide and 5 chains deep covers 15 square chains, or 1.5 acres.'),
    'link2': AreaUnit('square link', 'square links', 'li²', 'square-links', (Fraction(66, 100) * _FOOT)**2,
        'A link measures one hundredth of a survey chain. Each square chain holds 10,000 square links.',
        'A strip 25 links wide and 100 links long covers 2,500 square links, or a quarter of a square chain.'),
    'fur2': AreaUnit('square furlong', 'square furlongs', 'fur²', 'square-furlongs', (660 * _FOOT)**2,
        'A furlong is ten chains long. A square furlong contains 100 square chains, equivalent to 10 acres.',
        'A field one furlong long and half a furlong wide covers 5 acres.'),
    'mil2': AreaUnit('square mil', 'square mils', 'mil²', 'square-mils', (_INCH / 1000)**2,
        'A mil is one thousandth of an inch, so a square mil is one millionth of a square inch.',
        'A rectangular circuit board pad measuring 20 mil by 30 mil covers 600 mil². A circular mil uses a disk of one mil diameter.'),
    'um2': AreaUnit('square micrometer', 'square micrometers', 'µm²', 'square-micrometers', Fraction(1, 10**6)**2,
        'A square micrometer, also called a square micron, is one trillionth of a square meter.',
        'A microscope image spanning 200 µm by 150 µm shows 30,000 µm² of the sample.'),
    'nm2': AreaUnit('square nanometer', 'square nanometers', 'nm²', 'square-nanometers', Fraction(1, 10**9)**2,
        'One square nanometer covers a millionth of a square micrometer.',
        'A nanoscale surface patch 25 nm long and 8 nm wide has a footprint of 200 nm².'),
    'nmi2': AreaUnit('square nautical mile', 'square nautical miles', 'nmi²', 'square-nautical-miles', Fraction(1852)**2,
        'An international nautical mile is exactly 1,852 meters. Its square covers 3,429,904 square meters.',
        'A rectangular chart area 4 nautical miles by 3 nautical miles covers 12 square nautical miles.'),
    'usft2': AreaUnit('US survey square foot', 'US survey square feet', 'ft² (US)', 'us-survey-square-feet', _SURVEY_FOOT**2,
        'A US survey square foot uses the legacy foot of exactly 1,200/3,937 meter on each side.',
        'Use this scale for archival data labeled US survey feet. A 100-by-100 survey-foot plot covers about 929.034 m².'),
    'usac': AreaUnit('US survey acre', 'US survey acres', 'ac (US)', 'us-survey-acres', 43560 * _SURVEY_FOOT**2,
        'A US survey acre contains 43,560 US survey square feet. It covers about 4,046.87261 m².',
        'For a legacy parcel of 100 survey acres, using international acres instead would reduce the computed area by about 1.62 m².'),
    'usmi2': AreaUnit('US survey square mile', 'US survey square miles', 'mi² (US)', 'us-survey-square-miles', (5280 * _SURVEY_FOOT)**2,
        'A US survey square mile is a legacy land unit measuring 5,280 US survey feet along each edge of a square.',
        'When matching an older map, one survey square mile exceeds an international square mile by about 10.36 m².'),
    'barn': AreaUnit('barn', 'barns', 'b', 'barns', Fraction(1, 10**28),
        'A barn is a unit of area equal to 10⁻²⁸ square meter, or 100 square femtometers.',
        'Nuclear physics uses barns for interaction cross sections. A cross section of 0.5 barn equals 50 square femtometers.'),
    'pt2': AreaUnit('square point', 'square points', 'pt²', 'square-points', (_INCH / 72)**2,
        'In desktop publishing, one point is 1/72 inch. A square point therefore covers 1/5,184 square inch.',
        'A 72-point by 36-point image box occupies 2,592 square points, or half a square inch.'),
    'pc2': AreaUnit('square pica', 'square picas', 'pc²', 'square-picas', (_INCH / 6)**2,
        'A desktop publishing pica measures 12 points, so a square pica contains 144 square points.',
        'A page layout with a 12-pica by 18-pica text frame reserves 216 square picas, or 6 square inches.'),
}


_SI = ('NIST · SI units of area', 'https://www.nist.gov/pml/owm/metric-si/si-units-area')
_LAND = ('NIST · Land measurement factors', 'https://www.nist.gov/pml/us-surveyfoot/revised-unit-conversion-factors')
_NIST = ('NIST · Conversion factors by quantity',
         'https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9')
_PREFIX = ('NIST · SI prefixes', 'https://www.nist.gov/pml/owm/metric-si-prefixes')
_TYPE = ('W3C · Absolute length units', 'https://www.w3.org/TR/css-values-4/#absolute-lengths')
SOURCES = {
    **dict.fromkeys(('ft2','ac','mi2','rod2','ch2','link2','fur2','usac','usmi2'), _LAND),
    **dict.fromkeys(('m2','ha','km2','cm2','mm2','dm2','a'), _SI),
    **dict.fromkeys(('yd2','in2','barn'), _NIST),
    **dict.fromkeys(('um2','nm2'), _PREFIX),
    **dict.fromkeys(('pt2','pc2'), _TYPE),
    'daa': ('Statistics Norway · Area measures', 'https://www.ssb.no/en/diverse/standardtegn-i-tabeller'),
    'rood': ('UK Weights and Measures Act · Schedule 1', 'https://www.legislation.gov.uk/ukpga/1985/72/schedule/1'),
    'nmi2': ('NIST · International nautical mile',
             'https://www.nist.gov/system/files/documents/2024/01/14/NIST%20HB%2044%202024%20Appendix%20C%20General%20Tables%20of%20Units%20of%20Measurement.pdf#page=25'),
    'mil2': ('NIST Handbook 44 · Appendix C', 'https://nvlpubs.nist.gov/nistpubs/hb/2026/NIST.HB.44-2026.pdf#page=533'),
    'usft2': ('NIST · US survey foot', 'https://www.nist.gov/pml/us-surveyfoot'),
}
