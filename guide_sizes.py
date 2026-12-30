"""Worked examples and reader questions for the dimensions and screen guides."""

NOTES = {
    '/how-to-measure-product-dimensions': {
        'example': (
            'Will the storage bin slide into the cubby?',
            'A bin measures 31 cm across the base, but the lid sticks out 8 mm on each side. Add both lips to get 32.6 cm. The lid will catch on a 32 cm opening even though the base slides through.',
        ),
        'formats': [('Base width', '31 cm'), ('Width with lid', '32.6 cm'), ('Too wide by', '6 mm')],
        'faq': [
            ('How do I measure a tapered basket?', 'Check the rim, the base and the widest part between them. A curved side can bulge beyond both edges.'),
            ('Should I include folding handles?', 'Record the width with the handles folded for storage. Also measure the space you need to raise them if you lift the bin from the shelf.'),
        ],
    },
    '/length-width-height-order': {
        'example': (
            'Match a bookcase drawing to a furniture form',
            'A drawing labels a bookcase 180 × 75 × 32 cm in height, width and depth order. A form asking for W × D × H needs 75 × 32 × 180 cm. The 32 cm edge runs from the wall toward you.',
        ),
        'formats': [('Width', '75 cm'), ('Depth', '32 cm'), ('Height', '180 cm')],
        'faq': [
            ('Does the longest side always go first?', 'Follow the labels on the form. On a tall bookcase the longest side is the height, which comes last in W × D × H.'),
            ('How do I tell width from depth on a drawing?', 'Find the front of the item, such as the edge with the doors. Width runs across that face. Depth runs back from it.'),
        ],
    },
    '/desk-dimensions-in-cm-and-inches': {
        'example': (
            'Can a chair roll between the desk legs?',
            'A 42-inch desktop spans 106.68 cm. If each leg’s inner edge sits 16 cm in from its end, the opening is 74.68 cm wide. A chair measuring 70 cm across the arms leaves 2.34 cm on either side when centered.',
        ),
        'formats': [('Desktop width', '106.68 cm'), ('Between the legs', '74.68 cm'), ('Gap per side', '2.34 cm')],
        'faq': [
            ('Why does my chair fit between the legs but stop halfway?', 'Check the height of the armrests against the lowest drawer or crossbar. Wide wheels can also hit the feet of the desk.'),
            ('How much desk depth does a curved front remove?', 'Lay a straightedge across the front corners and measure back to the curve at your seat. Subtract that distance from the full depth.'),
        ],
    },
    '/frame-opening-vs-photo-size': {
        'example': (
            'Check the crop on a portrait',
            'A 5 × 7 inch print measures 127 × 177.8 mm. Center it behind a 120 × 170 mm window and the mat covers 3.5 mm on each side and 3.9 mm at the top and bottom. A date printed 3 mm above the bottom edge will be hidden.',
        ),
        'formats': [('Print size', '127 × 177.8 mm'), ('Each side covered', '3.5 mm'), ('Top and bottom each', '3.9 mm')],
        'faq': [
            ('How can I preview the crop before I buy a mat?', 'Cut a window in scrap paper to the listed opening size. Lay it over the print and check the edges of faces, text and signatures.'),
            ('What if the opening is off center?', 'Measure the overlap at each edge separately. Dividing the difference by two works only when the print is centered behind the window.'),
        ],
    },
    '/how-to-measure-a-box-for-shipping': {
        'example': (
            'Measure the high spot under the tape',
            'A carton stands 6½ inches tall at the corners. The sealed lid rises another ¼ inch in the middle. Rest a straightedge across that peak and measure from the table to its underside. The packed height is 6¾ inches, or 17.145 cm, before any rounding.',
        ),
        'formats': [('Corner height', '6½ in'), ('Packed height', '6¾ in'), ('Metric height', '17.145 cm')],
        'faq': [
            ('What if the two ends of the box have different widths?', 'Place a flat vertical surface against each outermost side. Measure the distance between those parallel surfaces to include any offset.'),
            ('Should I follow the curve of a bowed lid with a tape?', 'Measure straight up from the base to the highest point. A tape draped over the lid measures the length of the curve.'),
        ],
    },
    '/box-interior-vs-exterior-dimensions': {
        'example': (
            'Will two jars fit on either side of a divider?',
            'A box is 25 cm wide outside and 24 cm inside. A centered divider takes up 6 mm, leaving 23.4 cm for two equal compartments. Each is 11.7 cm wide, so a jar with a 12 cm lid misses by 3 mm.',
        ),
        'formats': [('Inside width', '24 cm'), ('Width per slot', '11.7 cm'), ('Shortfall per jar', '3 mm')],
        'faq': [
            ('Can I use the wall thickness to estimate the inside width?', 'For straight walls, subtract the thickness of both sides from the outside width. Check the result at folds and seams where the material doubles up.'),
            ('Why does the lid touch an item that sits below the rim?', 'An inset lid or folded flap can extend into the box. Measure how far it projects below the rim and subtract that from the open depth.'),
        ],
    },
    '/a4-paper-size-in-inches-and-cm': {
        'example': (
            'Lay out four cards on one A4 sheet',
            'Leave a 10 mm margin on every edge of a portrait A4 sheet. The usable rectangle is 190 × 277 mm. Reserve a 4 mm gap between columns and another between rows. Divide the remaining width and height by two for four cards measuring 93 × 136.5 mm each.',
        ),
        'formats': [('After margins', '190 × 277 mm'), ('Gap between cards', '4 mm'), ('Each card', '93 × 136.5 mm')],
        'faq': [
            ('How do the dimensions change in landscape?', 'The long side runs across the page. Set the width to 297 mm and the height to 210 mm.'),
            ('How can I tell if my printout was resized?', 'Include a 100 mm test line on the page. If it measures 97 mm on paper, the print came out at 97% of the intended length.'),
        ],
    },
    '/common-product-dimensions-in-cm': {
        'example': (
            'Fit a baking dish into a cabinet',
            'A dish measures 13 inches across the bowl, and each handle projects another 1¼ inches. The full span is 15½ inches, or 39.37 cm. A 40 cm cabinet opening leaves just 6.3 mm across both ends.',
        ),
        'formats': [('Bowl width', '33.02 cm'), ('With handles', '39.37 cm'), ('Total space left', '6.3 mm')],
        'faq': [
            ('How do I compare a round dish with a rectangular shelf?', 'Compare the outside diameter with both the shelf width and depth. Check the span across any handles in the direction you plan to store them.'),
            ('Can I use package dimensions to plan a drawer?', 'Look for the unpacked measurements. Packaging may add several layers or hold loose parts that extend farther once assembled.'),
        ],
    },
    '/how-to-measure-screen-size': {
        'example': (
            'Identify an unmarked monitor',
            'A tape across the lit corners reads 60.96 cm. Divide by 2.54 to get a 24-inch screen. Moving the tape out to the corners of the plastic case gives 63.5 cm on this monitor. That extra inch belongs to the frame.',
        ),
        'formats': [('Visible diagonal', '60.96 cm'), ('Screen size', '24 in'), ('Case diagonal', '25 in')],
        'faq': [
            ('Should I stop at the black bars on a movie?', 'Use a full-screen test image first. A movie can leave unused strips of working pixels above and below the picture.'),
            ('What if my tape starts at the 1-inch mark?', 'Place the 1-inch mark at the first corner and subtract one inch from the opposite reading. A reading of 25 inches gives a 24-inch diagonal.'),
        ],
    },
    '/dual-monitor-desk-space': {
        'example': (
            'Put a portrait display beside a wide screen',
            'The main monitor measures 61 cm across its case. The second measures 35 cm across after rotation. A 2 cm gap brings the pair to 98 cm. Center both together on a 110 cm desk and you have 6 cm left at each end.',
        ),
        'formats': [('Cases together', '96 cm'), ('With the gap', '98 cm'), ('Room at each end', '6 cm')],
        'faq': [
            ('Should I center the seam or the whole pair?', 'To leave equal space at the ends, center the combined span. With different screen widths, the seam will sit to one side of the desk center.'),
            ('What if both screens fit but the stands overlap?', 'Trace each base on paper and mark where its screen sits. Slide the templates into position to check the feet and the space left for your keyboard.'),
        ],
    },
    '/screen-size-vs-width-height': {
        'example': (
            'Work out the sides of a digital picture frame',
            'A 15-inch display with a 4∶3 picture has the proportions of a 3–4–5 triangle. Each part measures 15 ÷ 5, or 3 inches. The visible image spans 12 inches across and 9 inches vertically, a match for a landscape 12 × 9 inch photo.',
        ),
        'formats': [('Diagonal', '15 in'), ('Picture width', '12 in'), ('Picture height', '9 in')],
        'faq': [
            ('Will a 6 × 4 photo fill this screen?', 'At full width the photo would measure 12 × 8 inches. Centering it leaves half an inch above and below unless you crop the sides to fill the screen.'),
            ('Can I recover the height from the width and diagonal?', 'For a rectangular panel, subtract the squared width from the squared diagonal and take the square root. Here, √(225 − 144) gives 9 inches.'),
        ],
    },
    '/tv-size-in-cm': {
        'example': (
            'Mark a 42-inch picture on the wall',
            'A 42-inch diagonal equals 106.68 cm. For a flat 16∶9 picture, tape out a rectangle about 93 cm wide and 52.3 cm tall. If the center is 110 cm above the floor, the bottom of the picture sits about 84 cm high.',
        ),
        'formats': [('Diagonal', '106.68 cm'), ('Picture size', '≈ 93 × 52.3 cm'), ('Bottom edge', '≈ 84 cm high')],
        'faq': [
            ('How high would the top edge be in this example?', 'Add half the picture height to the center height. The top of the visible image lands about 136 cm above the floor.'),
            ('Can I use the picture center to locate the mounting holes?', 'Use the mounting diagram for your TV and bracket. The holes can sit above or below the center of the visible panel.'),
        ],
    },
    '/laptop-screen-size-in-cm': {
        'example': (
            'Choose a privacy filter for a 15-inch laptop',
            'A 15-inch screen with a 3∶2 ratio measures about 31.7 × 21.1 cm. A filter sized 33.2 × 18.7 cm would extend roughly 1.5 cm past the picture in width yet leave 2.4 cm of its height uncovered. Check both sides before ordering.',
        ),
        'formats': [('Visible panel', '≈ 31.7 × 21.1 cm'), ('Extra filter width', '≈ 1.5 cm'), ('Uncovered height', '≈ 2.4 cm')],
        'faq': [
            ('How can I recognize a 3∶2 screen from its resolution?', 'For square pixels, divide the native pixel width by the height. A 2256 × 1504 panel gives 1.5, the same ratio as 3 ÷ 2.'),
            ('Should a filter cover the bezel too?', 'Check the attachment design. An insert that sits inside a raised rim needs the clear opening. A filter that attaches to the surrounding glass may need different dimensions.'),
        ],
    },
}
