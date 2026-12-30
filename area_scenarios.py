"""Worked area checks. All dimensions are hypothetical and use the catalog's exact scales."""
from fractions import Fraction
from math import ceil, isqrt

from area_units import UNITS


# The dimensions describe the source alone: a change to a tiny or historical
# destination is a scale comparison, not a suggested use of that unit.
EXAMPLES = {
    'ft2': ('Subtract an opening', 104, 'A 12 ft by 10 ft wall has a 4 ft by 4 ft window. Subtract 16 ft² from 120 ft² before converting the paintable area.'),
    'm2': ('Measure an L-shaped floor', 26, 'Start with a 6 m by 5 m rectangle and leave out a 2 m by 2 m corner. The floor occupies 30 − 4 = 26 m².'),
    'ac': ('Read a split parcel', '2.75', 'A farm plan lists 3 acres, including a quarter-acre pond. The remaining land covers 3 − 0.25 = 2.75 acres.'),
    'ha': ('Measure a headland', '0.12', 'A 6 m strip running along one 200 m edge of a field covers 1,200 m². Divide by 10,000 to get 0.12 ha.'),
    'km2': ('Combine grid cells', '1.75', 'Seven grid cells each measure 500 m on a side. Each covers 0.25 km², so together they cover 1.75 km².'),
    'mi2': ('Read a map strip', '0.375', 'A strip 1½ miles long and ¼ mile wide covers 3/8 of a square mile. Enter the fraction directly or use 0.375.'),
    'yd2': ('Measure a carpet remnant', '7.5', 'A roll 3 yards wide has 2½ yards left. Multiplying the two dimensions gives 7.5 square yards of carpet.'),
    'in2': ('Find a frame border', 32, 'An 8 × 10 inch mat with a 6 × 8 inch opening has 80 − 48 = 32 square inches of visible border.'),
    'cm2': ('Allow for a margin', 104, 'Leaving a 1 cm margin on all four edges of a 10 × 15 cm card gives an 8 × 13 cm print area.'),
    'mm2': ('Check the metal in a tube', 96, 'A rectangular tube has a 20 × 8 mm outside profile and a 16 × 4 mm opening. Its metal cross section is 160 − 64 = 96 mm².'),
    'dm2': ('Measure a tray base', 12, 'The base measures 4 dm by 3 dm. Include only the flat bottom when sizing a liner, giving 12 dm².'),
    'a': ('Compare two garden plots', '4.5', 'Two adjacent plots of 200 m² and 250 m² total 450 m². At 100 m² per are, the combined area is 4.5 ares.'),
    'daa': ('Read a field register', '7.5', 'A rectangular field 150 m long and 50 m across covers 7,500 m². Each decare accounts for 1,000 m².'),
    'rood': ('Interpret a deed', 7, 'A deed lists one acre and three roods. The acre contributes four roods, bringing the total to seven.'),
    'rod2': ('Check a boundary sketch', 24, 'A six-rod by four-rod enclosure has an area of 24 square rods. Adding the four sides would give its perimeter in rods.'),
    'ch2': ('Read a chain survey', 18, 'A plot 6 chains long and 3 chains wide covers 18 square chains. Use the dimensions from the same survey.'),
    'link2': ('Account for a right of way', 1800, 'A rectangular strip 15 links wide runs for 120 links. Its area is 1,800 square links.'),
    'fur2': ('Combine old field dimensions', '1.5', 'An old plan shows a field 3 furlongs by 5 chains. Ten chains equal one furlong, so the width is half a furlong and the field covers 1.5 square furlongs.'),
    'mil2': ('Compute pad area', 384, 'A rectangular copper pad measures 16 mil by 24 mil. Its bounding area is 384 square mils. A circular mil would require a different factor.'),
    'um2': ('Calibrate a microscope image', 1200, 'At 0.5 µm per pixel, a 120 × 40 pixel selection spans 60 × 20 µm. Multiply those calibrated lengths for the sample area.'),
    'nm2': ('Scale an image crop', 768, 'A 48 nm by 16 nm region spans 768 nm². Doubling the magnification changes the image size while the region stays the same.'),
    'nmi2': ('Measure a chart grid', '2.5', 'In a local flat grid, a strip 5 nautical miles long and half a nautical mile wide covers 2.5 square nautical miles.'),
    'usft2': ('Read an archival survey', 9600, 'A parcel on a US survey foot grid measures 80 by 120 survey feet. Keep both axes on that scale when multiplying.'),
    'usac': ('Combine archival parcels', '2.25', 'An older register lists 1½ and ¾ US survey acres on the same basis. Add them before changing to another unit.'),
    'usmi2': ('Interpret an older map grid', '0.25', 'On a US survey foot grid, 2,640 survey feet span half a survey mile. Squaring that distance gives a quarter of a survey square mile.'),
    'barn': ('Scale a cross section', '0.75', 'A hypothetical cross section of 750 millibarns equals 0.75 barn. This is an effective interaction area, not a measured outline.'),
    'pt2': ('Measure a text frame', 3888, 'A 108 pt by 36 pt text frame occupies 3,888 square points. Use the frame dimensions when measuring the space reserved for text.'),
    'pc2': ('Check a page layout', 120, 'A column 10 picas wide and 12 picas high occupies 120 square picas before any inset.'),
}


def measure(x, symbol, show):
    value=show(x)
    prefix='about ' if Fraction(value)!=x else ''
    space='' if symbol=='%' else ' '
    return f'{prefix}{value}{space}{symbol}'


def quantity(x, key, show):
    return measure(x,UNITS[key].symbol,show)


def worked_example(a,b,show):
    title,value,text=EXAMPLES[a]
    amount=Fraction(value)
    sqm=amount*UNITS[a].sqm
    # Show the intermediate unit when neither end is in square meters.
    result=quantity(sqm/UNITS[b].sqm,b,show)
    source=quantity(amount,a,show)
    if a!='m2' and b!='m2':
        metric=quantity(sqm,'m2',show)
        return title, f'{text} The same area is {metric}, or {result}.'
    return title, f'{text} Converting {source} gives {result}.'


def lots(sqft,show):
    # Scale each frontage to the parcel rather than keeping a fixed lot width.
    if sqft==43560:
        return ('How much fencing does one acre need?',
                'A 165 × 264 ft lot and a 132 × 330 ft lot both cover 43,560 ft². Their perimeters are 858 ft and 924 ft. The narrower lot needs 66 ft more fencing before allowing for gates.')
    root=isqrt(sqft//1)
    x,y=max(1,root*4//5),max(1,root*3//5)
    p1,p2=2*(x+sqft/x),2*(y+sqft/y)
    return ('How much fencing would each lot need?',
            f'Both rectangular lots cover {quantity(sqft,"ft2",show)}. With {x} ft of frontage and a depth of {measure(sqft/x,"ft",show)}, the first lot needs {measure(p1,"ft",show)} of fencing. '
            f'The second lot, {y} ft wide and {measure(sqft/y,"ft",show)} deep, needs {measure(p2,"ft",show)}, '
            f'adding {measure(p2-p1,"ft",show)} around the boundary before allowing for gates.')


def drawing(sqm,a,b,show):
    # Choose a scale where the drawing covers roughly a page or less.
    scale=next(n for exp in range(1,9) for n in (10**exp,2*10**exp,5*10**exp) if sqm*10000<=225*n*n)
    area=sqm*10000/(scale*scale)
    return (f'What fits on a 1:{scale:,} plan?',
            f'At this scale, 1 cm on paper stands for {show(Fraction(scale,100))} m on the ground. '
            f'A 1 cm × 1 cm grid square represents {quantity(Fraction(scale**2,10000)/UNITS[b].sqm,b,show)}. '
            f'The outline of {quantity(sqm/UNITS[a].sqm,a,show)} would cover {quantity(area,"cm2",show)} on paper. Use the scale twice, once for each axis.')


def numeric_example(a,b,value,show):
    sqm=Fraction(value)*UNITS[a].sqm
    pair={a,b}
    if (a,b)==('ft2','ac'):
        quarter=Fraction(10890)
        n,rest=divmod(Fraction(value),quarter)
        if n==0:
            return ('Is this a quarter acre?',
                    f'A quarter acre is 10,890 ft². This area falls short by {int(quarter-rest):,} ft². '
                    f'It covers {measure(rest*100/quarter,"%",show)} of a quarter-acre lot.')
        extra=(f'The balance is {int(rest):,} ft², which is {quantity(rest/43560,"ac",show)}.' if rest
               else 'That uses the whole area, leaving nothing for a shared road or other common space.')
        return ('Compare with quarter-acre lots',
                f'Divide {int(Fraction(value)):,} ft² by 10,890 ft² per quarter acre. The area is enough for {n} '
                f'{"lot" if n==1 else "lots"} of that size before setbacks. {extra}')
    if a=='ac' and b=='ft2':
        return lots(sqm/UNITS['ft2'].sqm,show)
    if pair.intersection({'km2','mi2'}) or sqm>=100000:
        return drawing(sqm,a,b,show)
    if pair.intersection({'ac','ha'}) and sqm>=100:
        # A path occupies one tenth of the area in this example.
        usable=sqm*9/10
        n,rest=divmod(usable,100)
        check=(f'That leaves room by area for {n:,} full 100 m² plots' if n else 'That is less than one 100 m² plot')
        if n and rest:
            check+=f' with {show(rest)} m² left over'
        if not n:
            check+=f' by {show(100-usable)} m²'
        return ('From total land to usable space',
                f'If access paths take up 10% of {value} {UNITS[a].symbol}, the remaining 90% covers {quantity(usable/UNITS[b].sqm,b,show)}. '
                f'{check}. Plot shapes and access can reduce the count.')
    if b in ('ac','ha') and sqm<100:
        return ('Compare a one-meter square',
                f'This {value} m² patch is {quantity(sqm/UNITS[b].sqm,b,show)}. A 1 m × 1 m square would round to zero at two decimal places in {UNITS[b].plural}. '
                'Keep the area in square meters when adding several patches, then convert their total.')
    if (a,b) in (('cm2','m2'),('in2','ft2')):
        count=UNITS[b].sqm/sqm
        ratio=quantity(sqm/UNITS[b].sqm,b,show)
        if count>1:
            extra=ceil(count)*sqm-UNITS[b].sqm
            margin=(f'The last piece leaves {quantity(extra/UNITS[a].sqm,a,show)} of excess material.' if extra else
                    'There is no excess by area, so even a narrow trim may require an extra piece.')
            return (f'How many pieces cover 1 {UNITS[b].symbol}?',
                    f'One piece covers {ratio}. To cover 1 {UNITS[b].symbol} takes at least {ceil(count):,} pieces of {value} {UNITS[a].symbol} by area. {margin}')
        return ('Compare single and double-sided printing',
                f'One face of this {value} {UNITS[a].symbol} panel covers {ratio}. Printing both faces requires '
                f'{quantity(2*sqm/UNITS[b].sqm,b,show)} of artwork, without increasing the panel area.')
    if a=='yd2':
        step=UNITS['ft2'].sqm if b=='ft2' else Fraction(1,2)
        area=quantity(sqm/UNITS[b].sqm,b,show)
        n=ceil(sqm/step)
        if b=='ft2':
            return ('Count one-foot paving squares',
                    f'For {value} yd² of paving, the finished surface is {area}. Each 12 in × 12 in paver covers 1 ft². '
                    f'Plan for {n:,} pavers before allowing for joints, cuts or spares.')
        return ('Cover the surface with turf',
                f'For {value} yd², allow {area} of turf. A 1 m × 0.5 m strip covers half a square meter. '
                f'Rounding up to {n:,} strips leaves {quantity(n*step-sqm,b,show)} before trimming.')
    if pair.intersection({'cm2','in2'}) or (sqm<1 and 'yd2' not in pair):
        unit='in2' if b=='in2' or pair=={'in2','ft2'} else 'cm2'
        amount=sqm/UNITS[unit].sqm
        # Compare like-sized labels for small areas and panels for larger ones.
        side=next(x for x in (30,10,5,2,1,Fraction('0.5'),Fraction('0.1')) if x*x<=amount)
        count,rest=divmod(amount,side**2)
        linear='in' if unit=='in2' else 'cm'
        sample=f'{show(side)} × {show(side)} {linear}'
        ending=(f'The unused area of {quantity(rest,unit,show)} falls short of another piece.' if rest else
                'The areas divide evenly. A narrow sheet can still be too short across one edge.')
        return ('How many square pieces could fit?',
                f'For {value} {UNITS[a].symbol}, dividing the area by {quantity(side**2,unit,show)} per {sample} piece gives an upper limit of {count:,} '
                f'{"piece" if count==1 else "pieces"} before cuts. {ending}')
    if b=='yd2':
        yards=sqm/UNITS['yd2'].sqm
        run=yards/4
        return ('What if the roll is four yards wide?',
                f'The surface covers {quantity(yards,"yd2",show)}. A 4 yd wide roll would need {measure(run,"yd",show)} '
                f'of length for that much material. If sold by the whole linear yard, the area alone requires at least {ceil(run):,} '
                f'{"yard" if ceil(run)==1 else "yards"}. Check the seam layout before ordering.')
    coverage=Fraction(2)
    count=ceil(sqm/coverage)
    extra=count*coverage-sqm
    allowance=ceil(sqm*Fraction(11,10)/coverage)
    decision=(f'Allowing 10% for offcuts raises the order to {allowance} cartons.' if allowance>count
              else 'The same order also covers a 10% cutting allowance.')
    return ('Rounding up to full cartons',
            f'If one carton covers 2 m², {quantity(sqm,"m2",show)} requires {count} {"carton" if count==1 else "cartons"}. '
            f'{"That leaves "+quantity(extra,"m2",show)+" beyond the measured area." if extra else "That covers the measured surface exactly."} {decision}')
