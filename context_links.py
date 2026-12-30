"""Short, task-specific follow-ups in the article, without a generic link block."""

GUIDES = {
    '/how-to-read-a-ruler':
        'For a digital form, <a href="/fractions-to-decimal-inches">turn the ruler fraction into a decimal</a>. '
        'A movable hook changes <a href="/how-to-read-a-tape-measure">where to start on a tape measure</a>.',
    '/how-to-read-a-tape-measure':
        'If a plan gives a decimal, <a href="/decimal-inches-to-fractions">find the matching tape mark</a> '
        'or <a href="/how-to-convert-decimal-inches-to-fractions">work out which division is closest</a>.',
    '/how-to-convert-decimal-inches-to-fractions':
        '<a href="/how-to-read-a-ruler">Count the divisions on your ruler</a> before you '
        '<a href="/decimal-inches-to-fractions">choose a fraction for the cut</a>.',
    '/how-to-convert-feet-and-inches-to-cm':
        'Check the notation in the <a href="/height-conversion-guide">height guide</a> before entering '
        'feet and inches in the <a href="/height-converter">height converter</a>.',
    '/height-conversion-guide':
        'For a metric record, <a href="/cm-to-feet-and-inches">split centimeters into feet and inches</a>. '
        'You can also <a href="/how-to-convert-cm-to-feet-and-inches">check the remainder by hand</a>.',
    '/how-to-convert-cm-to-feet-and-inches':
        'To check the effect of rounding, <a href="/height-converter">enter the rounded feet and inches</a> '
        'or <a href="/how-to-convert-feet-and-inches-to-cm">multiply them back to centimeters</a>.',
    '/how-to-measure-screen-size':
        'Once you know the diagonal, <a href="/screen-size-converter">estimate the panel dimensions</a>. '
        'See <a href="/screen-size-vs-width-height">how the aspect ratio affects each side</a> before comparing models.',
    '/screen-size-vs-width-height':
        'If the label lists pixels, <a href="/screen-aspect-ratio-calculator">find the aspect ratio from the resolution</a>. '
        'Then compare <a href="/tv-size-in-cm">TV widths in centimeters</a> for a wall opening.',
    '/tv-size-in-cm':
        'For a used TV without a label, <a href="/how-to-measure-screen-size">measure the visible diagonal</a> '
        'and <a href="/screen-size-converter">calculate its picture width</a>. Measure the frame separately.',
    '/laptop-screen-size-in-cm':
        'Two laptops with the same diagonal can have <a href="/screen-size-vs-width-height">different panel heights</a>. '
        'With the native resolution you can also <a href="/ppi-calculator">compare pixel density</a>.',
    '/dual-monitor-desk-space':
        'Use the <a href="/screen-size-converter">screen size converter</a> for each panel, then '
        '<a href="/desk-dimensions-in-cm-and-inches">measure the usable desk width and depth</a> for the stands.',
    '/desk-dimensions-in-cm-and-inches':
        'If the furniture listing uses inches, <a href="/inches-to-cm-dimensions">convert the desktop measurements together</a> '
        'before you <a href="/dual-monitor-desk-space">allow room for two monitors</a>.',
    '/how-to-measure-product-dimensions':
        '<a href="/inches-to-cm-dimensions">Convert all three product measurements</a> in label order, then '
        'compare them with <a href="/common-product-dimensions-in-cm">examples of everyday products in centimeters</a>.',
    '/common-product-dimensions-in-cm':
        'Check <a href="/length-width-height-order">which side each number describes</a> before you '
        '<a href="/cm-to-inches-dimensions">compare the dimensions in inches</a>.',
    '/length-width-height-order':
        'When a listing leaves out the labels, <a href="/how-to-measure-product-dimensions">identify the front, side and top</a> '
        'and <a href="/inches-to-cm-dimensions">convert the dimensions in that order</a>.',
    '/frame-opening-vs-photo-size':
        'For a document frame, start with the <a href="/a4-paper-size-in-inches-and-cm">actual A4 paper edges</a>. '
        '<a href="/cm-to-inches-dimensions">Convert both sides to inches</a> to compare them with the recess.',
    '/a4-paper-size-in-inches-and-cm':
        'For a trimmed sheet, <a href="/cm-to-inches-dimensions">convert its measured width and height</a> '
        'and <a href="/frame-opening-vs-photo-size">check how much a frame will cover</a>.',
    '/how-to-measure-a-box-for-shipping':
        'Compare the sealed carton with the <a href="/shipping-box-size-chart">shipping box size chart</a>. '
        'For packing clearance, <a href="/box-interior-vs-exterior-dimensions">measure the inside separately</a> '
        'and <a href="/inches-to-cm-dimensions">convert the three inside lengths</a>.',
    '/box-interior-vs-exterior-dimensions':
        'After packing, <a href="/how-to-measure-a-box-for-shipping">measure the sealed carton</a>. '
        'If the shipping form uses inches, <a href="/cm-to-inches-dimensions">convert its outside dimensions</a>.',
    '/metric-vs-imperial-length':
        'Choose a pair in the <a href="/length-converter">length converter</a> or use the '
        '<a href="/common-length-conversion-formulas">forward and reverse factors</a> to check a label by hand.',
    '/common-length-conversion-formulas':
        'For a drawing that mixes <a href="/metric-vs-imperial-length">metric and imperial units</a>, '
        '<a href="/length-converter">convert the lengths to one unit</a> before adding them.',
    '/how-to-round-measurements':
        'To mark a cut, <a href="/decimal-inches-to-fractions">round to a division on your ruler</a>. '
        'Extra decimal places alone cannot improve <a href="/measurement-accuracy-vs-precision">measurement accuracy</a>.',
    '/measurement-accuracy-vs-precision':
        '<a href="/inches-to-mm">Convert each reading to millimeters</a> before comparing the spread. '
        'Decide <a href="/how-to-round-measurements">how to round the result</a> after that comparison.',
    '/inch-vs-cm':
        '<a href="/inches-to-cm">Check several inch lengths in centimeters</a> to see how the gap grows, '
        'or read <a href="/why-is-one-inch-2-54-cm">why the factor is exactly 2.54</a>.',
    '/why-is-one-inch-2-54-cm':
        'On a dual-scale ruler, <a href="/inch-vs-cm">compare the spacing of the two scales</a>. '
        '<a href="/inches-to-mm">Switch to millimeters</a> for the smaller divisions.',
    '/how-to-convert-inches-to-cm':
        'For a mixed number, <a href="/inches-to-cm">enter the whole inches and fraction together</a>. '
        'Keep the unrounded result to <a href="/how-to-convert-cm-to-inches">check the conversion in reverse</a>.',
    '/how-to-convert-cm-to-inches':
        'For a different length, <a href="/cm-to-inches">enter the centimeter measurement</a>. '
        'To check a ruler mark, <a href="/how-to-convert-inches-to-cm">convert the marked inches back to centimeters</a>.',
    '/how-big-is-10-inches':
        'If you only have paper, <a href="/how-to-measure-inches-without-a-ruler">make a reference from a known sheet size</a>. '
        '<a href="/inches-to-cm">Convert the remaining gap to centimeters</a> to check your estimate.',
    '/how-to-measure-inches-without-a-ruler':
        'For a quick check, <a href="/how-big-is-10-inches">compare 10 inches with US Letter paper</a> '
        'or <a href="/cm-to-inches">convert a known metric edge to inches</a>.',
    '/how-big-is-12-inches':
        'Adding three inches gives <a href="/how-big-is-15-inches">15 inches</a>. Doubling the span gives '
        '<a href="/how-big-is-24-inches">24 inches</a>. For longer runs, <a href="/feet-to-inches">convert feet to inches</a>.',
    '/how-big-is-15-inches':
        'For a <a href="/laptop-screen-size-in-cm">15-inch laptop screen</a>, the label gives the diagonal. '
        '<a href="/screen-size-converter">Calculate the actual screen width</a> for your display shape.',
    '/how-big-is-24-inches':
        'Lay a <a href="/how-big-is-12-inches">12-inch reference</a> end to end twice. '
        'For longer spans, <a href="/inches-to-feet">convert the total inches to feet</a>.',
}

EXAMPLES = {
    '/120-inches-in-cm':
        'Two 120-inch sections placed end to end span <a href="/240-inches-in-cm">240 inches (609.6 cm)</a>.',
    '/inches-to-cm-dimensions':
        'If a label omits the axis names, check <a href="/how-to-measure-product-dimensions">how to measure the product</a> before entering the sides.',
    '/dimensions/22x14x9-inches-to-cm':
        'Check the <a href="/length-width-height-order">length, width and height order</a> on both labels before comparing the case with an opening.',
    '/dimensions/8x10-inches-to-cm':
        'For a matted print, <a href="/frame-opening-vs-photo-size">compare the opening with the photo size</a> to see how much of the image will show.',
    '/shipping-box-size-chart':
        'If the carton bulges, <a href="/how-to-measure-a-box-for-shipping">measure the widest points after sealing it</a> before choosing a row.',
    '/cm-to-inches-dimensions':
        'For a document sleeve, compare the inside edges with <a href="/a4-paper-size-in-inches-and-cm">A4 paper in inches and centimeters</a>.',
    '/27-inch-monitor-dimensions':
        'To compare two 27-inch panels with different resolutions, <a href="/ppi-calculator">calculate pixels per inch</a> for each one.',
    '/screen-size-converter':
        'If you only know the pixel dimensions, <a href="/screen-aspect-ratio-calculator">find the aspect ratio from the resolution</a> first.',
}


def add_context_links(pages):
    """Keep the article and its AMP edition on the same static links."""
    for path, text in GUIDES.items():
        pages[path]['context_note'] = text
    for path, text in EXAMPLES.items():
        page = pages[path]
        page['body'] = page.get('body', '') + f'<p class="context-note">{text}</p>'
