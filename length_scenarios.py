"""A practical decision for each existing length result, shared by HTML and AMP."""
from decimal import Decimal as D, ROUND_CEILING, ROUND_HALF_UP
from html import escape

CM = D('2.54')
MM = D('25.4')


def num(x):
    return format(D(x).normalize(), 'f')


# Measurements that already have a dedicated fit note get a follow-up to that
# specific example. Match the input unit, since reverse queries can use different
# examples even if they describe the same length.
FIT = {
    'cm': {
        D('86.36'): 'If both edges slide into 4 mm deep side channels, the available space increases to 86.8 cm. A centered panel extends 1.8 mm into each channel and leaves 2.2 mm to the back of each groove.',
        112: 'If you also want ⅛ inch of clearance at each end, subtract ¼ inch from the opening. That gives 43¾ inches, or 111.125 cm of usable width.',
        139: 'Splitting that 7 mm gap equally leaves 3.5 mm per side. A 4 mm trim strip on each side would use 8 mm and put the cabinet 1 mm over the available width.',
    },
    'in': {
        2: 'With a 52 mm slot, the same strap leaves 1.2 mm across its width. A centered strap has 0.6 mm of room on each edge.',
        4: 'For an even crop, remove 0.8 mm from each side. Trimming all 1.6 mm from one edge shifts the image center.',
        6: 'For a row of four tiles with 3 mm joints, count three gaps. The finished span is 4 × 152.4 + 3 × 3 = 618.6 mm before any edge clearance.',
        16: 'Five hole centers make four intervals. To position the first and last centers equally far from the ends of a 170 cm rail, leave (170 − 162.56) ÷ 2 = 3.72 cm at each end.',
        23: 'Two 8 mm side panels inside the recess reduce the clear width to 58.4 cm. That puts the shelf 0.2 mm over the new limit.',
        27: 'A 60 cm opening leaves only about 2.3 mm across the entire width for the frame and any gap. Compare the full outside width with the opening.',
        29: 'A support rail extending another 5 cm below the top reduces that clearance to 65.66 cm. Check at the front edge where the chair slides under.',
        34: 'To leave 2 mm on either side of the opening, the finished width must be 85.6 cm. That means removing 7.6 mm in total.',
        39: 'If packing adds 5 mm at each end, the total length becomes 100.06 cm. The wrapped carton now exceeds the available space by 0.6 mm.',
        42: 'If the mounting holes are 2 cm in from each end of that rail, mark the wall at 8.66 cm and 111.34 cm from the same edge.',
        44: 'A lining 2 mm thick on each side reduces the opening to 111.6 cm. The shelf would then be 1.6 mm too wide.',
        51: 'If each bracket adds 3 mm beyond the blind, the assembled width is 130.14 cm. Check whether the supplier already includes the brackets in the width.',
        61: 'As a fabric length, 61 inches is 7 inches longer than 1½ yards. That leaves 17.78 cm for ties or hems after setting aside the first 54 inches.',
        66: 'A 66-inch curtain starts 15.24 cm above the floor if the hanging point is 6 feet above it. Measure from the actual attachment point to allow for rings or tabs.',
        69: 'For a 69-inch-wide opening, two panels measuring 90 cm each span 180 cm together. With both outside edges flush, the panels overlap by 4.74 cm at the center.',
        77: 'If a 77-inch object must fit in a 196 cm recess, the nominal gap is only 2.1 mm at each end when centered. Include any protective end caps.',
    },
}


def _print(cm):
    """Ceil for a minimum density, never round a pixel requirement down."""
    dots = cm * 300 / CM
    pixels = int(dots.to_integral_value(rounding=ROUND_CEILING))
    if pixels == dots:
        tip = 'The image lands on a whole pixel count at exactly 300 PPI.'
    else:
        tip = (f'At {pixels-1} pixels the image falls just below 300 PPI. '
               f'Round the pixel count up if the printer specifies a minimum.')
    return ('How wide should the image be at 300 PPI?',
            f'For a {num(cm)} cm print, divide the width by 2.54 and multiply by 300. '
            f'The image needs at least {pixels:,} pixels across the printed edge. {tip}')


def _strip(width, unit, available, roll, allowance):
    """Plan repeats on a specified strip, with a gap only between pieces."""
    count = int((available + allowance) // (width + allowance))
    waste = available - count*width - (count-1)*allowance
    clean = int(available // width)
    if clean > count:
        tip = f'Without the gaps you could fit {clean}, so mark the gaps before you cut.'
    elif waste == 0:
        tip = 'This uses the entire strip. Even a small end trim would cost one piece.'
    else:
        tip = f'Another piece and its gap would need {num(width+allowance-waste)} mm more material.'
    return (f'How many {unit} pieces fit on {roll}?',
            f'Allow {num(allowance)} mm between pieces. On a {num(available)} mm strip, '
            f'{count} pieces use {num(count*width)} mm and the {count-1} gaps use {num((count-1)*allowance)} mm. '
            f'That leaves {num(waste)} mm at the end. {tip}')


def _frame(cm):
    """Compare a single print edge with the adjacent nominal frame sizes."""
    edges = [5, 6, 7, 8, 10, 12, 14, 16, 18, 20, 24, 30, 36]
    larger = next(x for x in edges if x*CM >= cm)
    smaller = edges[edges.index(larger)-1]
    gap = (larger*CM-cm)*5
    trim = (cm-smaller*CM)*5
    if not gap:
        note = 'This is an exact match along this edge. Measure the other side and the visible opening separately.'
    elif gap < trim:
        note = f'In a {larger}-inch recess the centered print leaves {num(gap)} mm at each end. Check that the frame lip covers the gap.'
    else:
        note = f'A {larger}-inch recess keeps the entire print but leaves {num(gap)} mm at each end. A mat can cover that space.'
    return (f'How would a {num(cm)} cm print fit in a {smaller}- or {larger}-inch frame?',
            f'A {smaller}-inch recess measures {num(smaller*CM)} cm. Fitting a {num(cm)} cm print along that edge '
            f'would mean trimming {num(trim)} mm from each end. {note}')


def _row(cm, item, size, gap):
    """Use an actual product width in inches. Solve for the gaps in centimeters."""
    width = size*CM
    n = int((cm+gap)//(width+gap))
    free = cm-n*width-(n-1)*gap
    equal = (cm-n*width)/(n-1)
    if free == 0:
        end = 'There is no extra room at the ends. Measure the full outside width of each item before relying on this fit.'
    elif free < 2:
        end = f'Leaving 1 cm clear at both ends would take {num(2-free)} cm more than the available width.'
    elif free < 2*gap:
        end = 'The end spaces are narrower than the inner gaps. Reduce the inner spacing for a balanced row.'
    elif free < width/2:
        end = f'One more {item.removesuffix("s")} would require {num(width+gap-free)} cm of extra width with the same gap.'
    elif n == 2:
        end = f'You can instead put the outside edges flush and leave one {num(equal)} cm gap in the middle.'
    else:
        end = f'If the outside edges sit flush, spread the remaining space over {n-1} gaps of about {equal:.2f} cm each.'
    return (f'How many {size}-inch {item} fit across {num(cm)} cm?',
            f'With {gap} cm between adjacent {item} measuring {size} inches across, {n} fit in one row. '
            f'They occupy {num(n*width)} cm plus {num((n-1)*gap)} cm for the gaps. '
            f'Center the row to leave {num(free/2)} cm at each end. {end}')


def _yardage(cm):
    """Model fabric sold by the quarter yard. No estimate of shrinkage or seam width."""
    quarter = 9*CM
    count = int((cm/quarter).to_integral_value(rounding=ROUND_CEILING))
    waste = quarter*count-cm
    yards = num(D(count)/4)
    if waste < 4:
        note = (f'If you need a 2 cm hem at each end, the cut would be {num(4-waste)} cm short. '
                f'Order {num(D(count+1)/4)} yards to cover both hems.')
    else:
        note = (f'After reserving 2 cm for a hem at each end, {num(waste-4)} cm remains. '
                'Allow extra length if you need to match a repeating print.')
    return ('How much fabric should you buy in quarter yards?',
            f'Each quarter yard adds 9 inches, or 22.86 cm. For {num(cm)} cm, the smallest order is '
            f'{yards} yards ({count*9} inches). This gives you {num(waste)} cm to spare. {note}')


def _two_sides(cm):
    stock = 36*CM
    gap = stock*2 - cm
    if gap < 0:
        detail = (f'The combined length falls short by {num(-gap)} cm even before any overlap. '
                  f'For equal halves, each strip must measure at least {num(cm/2)} cm.')
    elif not gap:
        detail = 'The pieces meet exactly in the middle. Any overlap will shorten the finished strip.'
    elif gap < 2:
        detail = (f'The maximum overlap is {num(gap)} cm. A 2 cm overlap would leave the finished '
                  f'strip {num(2-gap)} cm short.')
    else:
        detail = (f'If the ends overlap by 2 cm, trim {num((gap-2)/2)} cm from each outer end to '
                  'keep the join centered.')
    return ('Can you make this length from two yards of ribbon?',
            f'Two 36-inch lengths of ribbon span 182.88 cm before joining. For a finished '
            f'length of {num(cm)} cm, measure the overlap along the ribbon. {detail}')


def _centimeters(cm):
    if cm==170:
        return ('How much wall space do two 32-inch posters need?',
                'Two 32-inch-wide sheets cover 162.56 cm. In a 170 cm span, a 3 cm center gap '
                'leaves 4.44 cm for both outer margins, or 2.22 cm per side. If you use frames, '
                'repeat this check with the outside widths.')
    if cm <= 12:
        return _print(cm)
    if cm <= 20:
        return _strip(cm*10, f'{num(cm)} cm', D('914.4'), 'one yard of ribbon', D('2'))
    if cm <= 42:
        sheets = [('US Letter', D('27.94')), ('A4', D('29.7')), ('US Legal', D('35.56')), ('A3', D('42'))]
        paper, length = next(pair for pair in sheets if pair[1] >= cm)
        gap = (length-cm)*5
        if not gap:
            text = 'The line reaches both edges. Any nonprinting margin will shorten the available space.'
        elif gap < 5:
            text = f'Centering the line leaves just {num(gap)} mm at each end. A 5 mm print margin on both ends will clip the line.'
        else:
            text = f'Centered along that edge, the line leaves {num(gap)} mm at each end. After two 5 mm margins, {num(gap*2-10)} mm remains unused.'
        return (f'Can a {num(cm)} cm line print at full size on {paper} paper?',
                f'The long edge of {paper} paper measures {num(length)} cm. {text} Use 100% scale to preserve the length.')
    if cm <= 60:
        return _frame(cm)
    if cm <= 75:
        return _row(cm, 'cards', 5, 1)
    if cm <= 90:
        return _row(cm, 'prints', 8, 1)
    if cm <= 100:
        return _row(cm, 'folders', 11, 1)
    if cm <= 110:
        return _row(cm, 'storage bins', 12, 2)
    if cm <= 120:
        return _row(cm, 'tiles', 12, D('0.3'))
    if cm <= 139:
        return _row(cm, 'picture frames', 16, 3)
    if cm <= 154:
        # A textile width is useful even on pages that also explain body height.
        widths = (18, 20, 22, 24, 27, 30, 36)
        width = max(w for w in widths if w*CM*3 <= cm)
        spare = cm-3*width*CM
        larger = widths[widths.index(width)+1]
        missing = 3*larger*CM-cm
        return (f'Can you cut three {width}-inch panels across {num(cm)} cm of fabric?',
                f'With {num(cm)} cm of usable fabric, three panels at {width} inches each take '
                f'{num(3*width*CM)} cm, leaving {num(spare)} cm across the width. '
                f'Three {larger}-inch panels would need another {num(missing)} cm beyond the available width. '
                f'Include seam allowances in the cut width and exclude the selvages when measuring the fabric.')
    if 175 <= cm <= 188:
        return _two_sides(cm)
    if cm != 254:
        return _yardage(cm)
    return ('How many yards are in 254 cm?',
            'This length is exactly 100 inches. Two full yards use 72 inches, leaving 28 inches or 71.12 cm. '
            'If a shop sells only whole yards, three yards give you 20.32 cm extra.')


def _inches(inch):
    cm = inch * CM
    if inch <= 3:
        return _strip(inch*MM, f'{num(inch)} in', D(300), 'a 30 cm strip', D(1))
    if inch <= 6:
        return _print(cm)
    if inch <= 10:
        # Judge a centered label on the narrowest of these sample package faces.
        widths = [10, 15, 20, 25, 30]
        face = next(n for n in widths if n>=cm)
        side = (face-cm)*5
        if side >= 3:
            note = f'After reserving 3 mm at each edge, there is {num(side-3)} mm of extra margin on each side.'
        else:
            note = f'To keep 3 mm clear on both sides, reduce the label width by {num(6-2*side)} mm or use a wider face.'
        return (f'Can you center this label on a {face} cm package?',
                f'A {num(inch)}-inch label measures {num(cm*10)} mm across. On a flat {face} cm face it leaves '
                f'({face*10} − {num(cm*10)}) ÷ 2 = {num(side)} mm on each side. {note}')
    if inch in (D('13.3'),D('17.3')):
        width = cm*16/D(337).sqrt()
        return (f'Is a {num(inch)}-inch laptop that wide?',
                f'The {num(cm)} cm measurement runs between opposite corners of the screen. '
                f'At 16:9 the picture alone measures about {width:.2f} × {width*9/16:.2f} cm. '
                'Measure the closed laptop from edge to edge before choosing a sleeve.')
    if inch <= 25.5:
        # Compare one edge only, never imply a diagonal is a width.
        edge = int((cm/5).to_integral_value(rounding=ROUND_HALF_UP))*5
        diff = abs(cm-edge)*5
        decision = (f'A centered print would need {num(diff)} mm trimmed from each end. Check the image border first.'
                    if cm>edge else
                    f'Center the print to leave {num(diff)} mm at each end. Check whether the mat covers both gaps.')
        return (f'Will a {num(inch)}-inch print edge fit a {edge} cm frame recess?',
                f'The paper edge measures {num(cm)} cm, {num(diff*2)} mm {"longer" if cm>edge else "shorter"} '
                f'than the recess. {decision}')
    if inch <= 48:
        depth = 30 if inch <= 36 else 40
        area = cm*depth
        return (f'How much liner covers a {num(inch)}-inch shelf?',
                f'For a shelf {depth} cm deep, cut a sheet {num(cm)} × {depth} cm. The area is {num(area)} cm². '
                f'A one-meter roll {depth} cm wide {"leaves "+num(100-cm)+" cm unused" if cm < 100 else "falls short by "+num(cm-100)+" cm"} '
                'when the liner runs in one piece along the shelf.')
    if inch <= 64:
        # A width on a drawing may represent an opening, not the item that fills it.
        standard = (40, 45, 50, 60, 75, 80, 90, 100)
        width = max(w for w in standard if w*2 <= cm)
        free = cm - width*2
        if free >= 3:
            note = f'For equal space at the ends and in the middle, leave about {free/3:.2f} cm in each of the three gaps.'
        else:
            note = f'With a 1 cm gap at each end and one between the cabinets, the pair would need {num(3-free)} cm more width.'
        return (f'Can two {width} cm cabinets fit in a {num(inch)}-inch opening?',
                f'The opening is {num(cm)} cm wide. Two cabinets use {width*2} cm, leaving {num(free)} cm before trim. {note}')
    if inch <= 78:
        length = 180 if cm<=185 else 200
        gap = length-cm
        if gap<0:
            note = f'The cloth falls short by {num(-gap)} cm before any allowance for a hem.'
        else:
            note = (f'Centering it leaves a drop of {num(gap/2)} cm at each end. '
                    f'For a 10 cm drop on both ends, choose a cloth at least {num(cm+20)} cm long.')
        return (f'Will a {length} cm cloth cover this table length?',
                f'The {num(inch)}-inch tabletop measures {num(cm)} cm end to end. {note} Check the width separately.')
    if inch <= 96:
        excess = cm-200
        return ('How much room is left for a 2 m rail?',
                f'An opening {num(inch)} inches wide leaves {num(excess)} cm after subtracting a 200 cm rail. '
                f'Centering the rail leaves {num(excess/2)} cm on each side. '+
                (f'End fittings adding 2 cm at each end would put the assembly {num(4-excess)} cm over the limit.'
                 if excess<4 else f'With 2 cm fittings at both ends, the remaining clearance is {num(excess/2-2)} cm per side.'))
    return _strip(D(600), '60 cm', cm*10, f'a {num(inch)}-inch roll', D(5))


def _millimeters(mm):
    if mm <= 5:
        count = int(MM//mm)
        gap = MM-count*mm
        return ('How many layers make up one inch?',
                f'In a 25.4 mm gap, {count} layers at {num(mm)} mm each occupy {num(mm*count)} mm. '
                f'That leaves {num(gap)} mm. Another layer would exceed the gap by {num(mm-gap)} mm. '
                'This assumes the material does not compress and excludes adhesive.')
    # Convert a repeated pitch to a decimal-inch drawing and check cumulative drift.
    pitch = (mm/MM).quantize(D('0.001'), rounding=ROUND_HALF_UP)
    error = 10*(pitch*MM-mm)
    if not error:
        return ('Can a drawing use thousandths of an inch without rounding?',
                f'Yes. At {pitch} inches per interval, the distance between the first and eleventh centers '
                f'is exactly {num(pitch*10)} inches, or {num(mm*10)} mm. Count ten intervals for eleven centers.')
    direction = 'past' if error>0 else 'short of'
    return ('How far can rounding shift a row of holes?',
            f'For eleven holes spaced {num(mm)} mm apart, the first and last centers should be {num(mm*10)} mm apart. '
            f'Entering a repeated pitch of {pitch} in moves the last center {num(abs(error))} mm {direction} the target. '
            'Set the pitch in millimeters or calculate each position from the same starting center.')


def _inch_spacing(inch):
    mm = inch*MM
    center = mm/2
    leftover = center % 1
    if not leftover:
        tip = 'Both centers land on whole millimeters.'
    else:
        nearest = center.to_integral_value(rounding=ROUND_HALF_UP)
        delta = 2*nearest-mm
        tip = (f'Rounding both offsets to {num(nearest)} mm makes the spacing {num(abs(delta))} mm '
               f'{"too wide" if delta>0 else "too narrow"}. Set the full spacing first if that difference matters.')
    return ('Where should two holes sit around a centerline?',
            f'For a {num(inch)}-inch spacing, place each center {num(mm)} ÷ 2 = {num(center)} mm '
            f'from the centerline on opposite sides. {tip}')


def _meters(m):
    ft = D('0.3048')
    feet = int((m/ft).to_integral_value(rounding=ROUND_CEILING))
    yards = (feet+2)//3
    extra = (feet*ft-m)*100
    if feet == yards*3:
        detail = f'Buying {yards} whole yards gives exactly the same length.'
    else:
        unit = 'yard' if yards==1 else 'yards'
        detail = f'If the shop sells only whole yards, buy {yards} {unit}. This adds {num((3*yards-feet)*ft*100)} cm to the whole-foot order.'
    return ('How much cord should you order in whole feet?',
            f'For a continuous {num(m)} m length, order at least {feet} ft. That leaves {num(extra)} cm '
            f'beyond the measured run, before allowing for knots or loops. {detail}')


def _feet(ft):
    mm = ft*D('304.8')
    # A4, with 10 mm on both ends of its long edge.
    scale = next(s for s in (5, 10, 20, 25, 50, 100) if mm/s<=277)
    line = mm/scale
    return (f'Which drawing scale fits {num(ft)} ft on A4 paper?',
            f'Leaving 10 mm at each end of a 297 mm sheet gives 277 mm for the drawing. '
            f'At 1:{scale}, the line measures {num(mm)} ÷ {scale} = {num(line)} mm. '
            f'That leaves {num(277-line)} mm of drawing space for labels and extension lines.')


CASES = {
    ('cm','in'): _centimeters, ('in','cm'): _inches, ('mm','in'): _millimeters,
    ('in','mm'): _inch_spacing, ('m','ft'): _meters, ('ft','cm'): _feet,
}


def add_length_scenarios(pages):
    for page in pages.values():
        if page['section']!='length' or page['kind']!='detail':
            continue
        calc=page['calc']
        a,b,n=calc['start'],calc['unit'],D(calc['value'])
        body=page['body']
        fit='<h2>Checking the fit</h2>'
        if fit in body:
            first,rest=body.split(fit,1)
            note,tail=rest.split('</p>',1)
            case=FIT[a][n]
            page['body']=first+fit+note+'</p><p class="length-example">'+escape(case)+'</p>'+tail
            continue
        heading,case=CASES[a,b](n)
        section=f'<h2>{escape(heading)}</h2><p class="length-example">{escape(case)}</p>'
        # Keep the existing nearby links at the end and place the example with the calculation.
        before,marker,after=body.partition('<h2>Nearest ruler marks')
        if not marker:
            before,marker,after=body.partition('<section class="nearby">')
        page['body']=before+section+marker+after
