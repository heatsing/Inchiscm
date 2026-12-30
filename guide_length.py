"""Worked examples and reader questions for length, height and ruler guides."""

NOTES = {
    '/how-to-convert-cm-to-inches': {
        'example': ('Mark a 50 cm cushion cover on an inch tape',
                    'For a 50 cm square, divide 50 by 2.54 to get 19.685039… inches per side. On a tape marked in sixteenths, 0.685039… × 16 gives 10.96. Mark 19 11/16 inches on each edge. Add any seam allowance separately.'),
        'formats': [('Decimal inches', '≈ 19.69 in'), ('Nearest 1/16 in', '19 11/16 in'), ('Feet and inches', '≈ 1 ft 7.69 in')],
        'faq': [
            ('Can I use 20 inches for a 50 cm pattern?', 'That would add 8 mm to the width. The 19 11/16 inch mark is only 0.0625 mm beyond 50 cm.'),
            ('Why does converting 19.69 inches back give slightly more than 50 cm?', 'The hundredths display rounds up. Multiplying 19.69 by 2.54 gives 50.0126 cm. Keep 50 cm as the original dimension.'),
        ],
    },
    '/how-to-convert-inches-to-cm': {
        'example': ('Check the width of a drawer tray',
                    'The tray label says 22 3/4 inches. Divide 3 by 4 and add 22, then multiply 22.75 by 2.54. The tray spans 57.785 cm. A drawer with 58 cm of clear width leaves 2.15 mm in total.'),
        'formats': [('Tray label', '22 3/4 in'), ('Decimal width', '22.75 in'), ('Metric width', '57.785 cm')],
        'faq': [
            ('Should I enter 22.34 for 22 3/4 inches?', 'Enter 22.75. The digits 34 after a decimal point mean 34 hundredths, while three quarters equals 75 hundredths.'),
            ('How much space is left on each side of the tray?', 'Centering the tray splits the 2.15 mm gap in half, leaving just 1.075 mm per side. Check the narrowest spot along the runners.'),
        ],
    },
    '/how-to-read-a-ruler': {
        'example': ('Measure the width of a name tag',
                    'Start the tag at zero. Its right edge sits one short tick before 3 3/4 inches on a ruler marked in sixteenths. Three quarters equals 12/16, so the tag is 3 11/16 inches wide.'),
        'formats': [('Ruler reading', '3 11/16 in'), ('Decimal inches', '3.6875 in'), ('Metric width', '≈ 93.66 mm')],
        'faq': [
            ('Do I count the line marked 3 as the first sixteenth?', 'The 3-inch line is the start. The first space ends at 3 1/16 inches.'),
            ('Where is 3 11/16 on a ruler marked in eighths?', 'It falls halfway between 3 5/8 and 3 3/4 inches. Use a finer ruler if you need a printed line at that point.'),
        ],
    },
    '/how-to-read-a-tape-measure': {
        'example': ('Center a picture rail',
                    'A rail runs to the fourth tick past 41 inches on a tape divided into sixteenths. That gives 41 4/16, or 41 1/4 inches. Halve the full length to place the center mark at 20 5/8 inches.'),
        'formats': [('Tape reading', '41 1/4 in'), ('Feet and inches', '3 ft 5 1/4 in'), ('Centimeters', '104.775 cm')],
        'faq': [
            ('My tape shows a small 5 beside 41. Which number do I use?', 'At 41 inches, the tape has passed three full feet and five more inches. Use 41 for a total-inch entry or 3 and 5 for separate feet and inches.'),
            ('How can I check a center mark without dividing a fraction?', 'Measure back from the opposite end. The distance to your pencil line should be the same from both ends.'),
        ],
    },
    '/how-to-convert-decimal-inches-to-fractions': {
        'example': ('Transfer a 6.375-inch hole spacing',
                    'A drawing places two hole centers 6.375 inches apart. Multiply the part after the decimal by 16. The result is exactly 6, so count six marks beyond 6 inches and reduce 6/16 to 3/8.'),
        'formats': [('Drawing', '6.375 in'), ('Sixteenths', '6 6/16 in'), ('Reduced fraction', '6 3/8 in')],
        'faq': [
            ('Can I mark 6.375 on a tape divided into quarters?', 'It lies exactly halfway between 6 1/4 and 6 1/2 inches. A tape with eighths has a mark at the requested spacing.'),
            ('What happens if I read .375 as 3/16?', 'Three sixteenths is 0.1875 inch. The second hole would be 3/16 inch too close to the first.'),
        ],
    },
    '/how-to-convert-feet-and-inches-to-cm': {
        'example': ('Record a quarter-inch height reading',
                    'A wall chart shows 5 ft 9 1/4 in. Count 60 inches for the five feet and add 9.25. Multiplying 69.25 by 2.54 gives 175.895 cm. A form that accepts one decimal place takes 175.9 cm.'),
        'formats': [('Wall chart', '5 ft 9 1/4 in'), ('Total inches', '69.25 in'), ('Centimeters', '175.895 cm')],
        'faq': [
            ('Where does the quarter inch go in a two-box form?', 'Enter 5 in the feet field and 9.25 in the inches field if it accepts decimals.'),
            ('How much would I lose by ignoring the quarter inch?', 'One quarter of 2.54 cm is 0.635 cm. Dropping the fraction changes the nearest whole centimeter here from 176 to 175.'),
        ],
    },
    '/how-to-convert-cm-to-feet-and-inches': {
        'example': ('Put 163 cm into a height field',
                    'Dividing 163 by 2.54 gives 64.1732… inches. Subtract the 60 inches in five feet. That leaves about 4.17 inches, so enter 5 and 4 if the form accepts only whole feet and inches.'),
        'formats': [('Original height', '163 cm'), ('Total inches', '≈ 64.17 in'), ('Feet and inches', '≈ 5 ft 4.17 in')],
        'faq': [
            ('How far is 5 ft 4 in from 163 cm?', 'It equals 162.56 cm, or 4.4 mm below the original height.'),
            ('What if the form accepts only half inches?', 'The remainder of 4.1732… is closer to 4 than to 4.5. Choose 5 ft 4 in.'),
        ],
    },
    '/height-conversion-guide': {
        'example': ('Decode a height written as 5.375 ft',
                    'A spreadsheet stores a height in decimal feet. Multiply the fractional part, 0.375, by 12 to get 4.5 inches. That makes the height 5 ft 4 1/2 in, or 163.83 cm.'),
        'formats': [('Decimal feet', '5.375 ft'), ('Feet and inches', '5 ft 4 1/2 in'), ('Metric height', '163.83 cm')],
        'faq': [
            ('How should I type five feet four and a half inches into an inches-only field?', 'Enter 64.5. Five feet contributes 60 inches and the remaining 4.5 inches completes the height.'),
            ('What if a height is written as 5.10 with no unit?', 'Check the source. As decimal feet, 5.10 means 5 ft 1.2 in. Someone using a dot to separate feet and inches may have meant 5 ft 10 in.'),
        ],
    },
    '/metric-vs-imperial-length': {
        'example': ('Buy fabric for a pattern in yards',
                    'A pattern calls for 2 1/2 yards of fabric. Multiplying 2.5 by 0.9144 gives 2.286 meters. If the shop cuts in 10 cm steps, a 2.3 m cut leaves 14 mm beyond the requested length.'),
        'formats': [('Pattern length', '2 1/2 yd'), ('Inches', '90 in'), ('Meters', '2.286 m')],
        'faq': [
            ('How much extra fabric would 2.5 meters give me?', 'Subtract 2.286 m from 2.5 m. The difference is 0.214 m, or 21.4 cm.'),
            ('Can I read the same length on a tape marked only in feet?', 'Yes. Multiply 2.5 yards by 3 to get 7.5 feet, which lands at 7 ft 6 in.'),
        ],
    },
    '/how-to-round-measurements': {
        'example': ('Round a trim length to a tape mark',
                    'A plan calls for 8.37 inches. On a tape marked in eighths, 0.37 × 8 gives 2.96 steps. The nearest tick is 8 3/8 inches, just 0.005 inch or 0.127 mm longer than the plan.'),
        'formats': [('Plan length', '8.37 in'), ('Nearest 1/8 in', '8 3/8 in'), ('Rounded tick in mm', '212.725 mm')],
        'faq': [
            ('Would sixteenths give a closer mark here?', 'No. Multiplying 0.37 by 16 gives 5.92, which rounds to 6. The sixth mark is still 3/8 inch.'),
            ('What if the trim must stay under 8.37 inches?', 'On an eighth-inch scale the last tick below that limit is 8 1/4 inches. Measure the remaining gap before deciding whether you need a finer scale.'),
        ],
    },
    '/measurement-accuracy-vs-precision': {
        'example': ('Check the scale on a printed template',
                    'A template includes a 2-inch test line. You measure the print three times and get 50.0 mm each time. Two inches should span 50.8 mm. The readings agree, yet the print measures 0.8 mm short. Check the print scale and ruler against a second reference.'),
        'formats': [('Intended line', '2 in'), ('Expected length', '50.8 mm'), ('Expected in cm', '5.08 cm')],
        'faq': [
            ('How far off is this print as a percentage?', 'Divide the 0.8 mm shortfall by the expected 50.8 mm and multiply by 100. The test line is about 1.57% short.'),
            ('Will averaging the three readings fix the discrepancy?', 'Their average is still 50.0 mm. Repeating a measurement can reveal variation, but a consistent scale error remains in the average.'),
        ],
    },
    '/common-length-conversion-formulas': {
        'example': ('Convert a cable run from feet to millimeters',
                    'A cable drawing gives a run of 6.5 ft. Multiply by 12 to get 78 inches, then by 25.4 for a run of 1,981.2 mm. The same path takes one step if you multiply feet by 304.8.'),
        'formats': [('Feet', '6.5 ft'), ('Inches', '78 in'), ('Millimeters', '1,981.2 mm')],
        'faq': [
            ('How do I know whether to divide or multiply by 304.8?', 'One foot contains 304.8 millimeters. Multiply a foot count by 304.8 to get millimeters. Divide a millimeter count by 304.8 to get feet.'),
            ('How can I check the answer using meters?', 'Multiply 6.5 by 0.3048 to get 1.9812 m. Moving the decimal point three places to the right gives 1,981.2 mm.'),
        ],
    },
    '/inch-vs-cm': {
        'example': ('Compare two strips marked 4',
                    'Cut one paper strip at 4 inches and a second at 4 centimeters. Align their left edges. The inch strip ends at 10.16 cm, so it projects 6.16 cm beyond the metric strip.'),
        'formats': [('Longer strip', '4 in'), ('Centimeters', '10.16 cm'), ('Millimeters', '101.6 mm')],
        'faq': [
            ('Why do I see more numbers on the centimeter edge of the same ruler?', 'Centimeter marks sit closer together. The space between two whole-inch lines covers two full centimeters and another 5.4 mm.'),
            ('Which is longer, 4 inches or 10 cm?', 'Four inches extends 1.6 mm past 10 cm. You can see the difference by lining up the zero marks.'),
        ],
    },
    '/how-big-is-10-inches': {
        'example': ('Center a 10-inch print on a backing board',
                    'A 10-inch print spans 254 mm. On a 300 mm board that leaves 46 mm uncovered. Mark 23 mm from each side to center the print horizontally.'),
        'formats': [('Print width', '10 in'), ('Centimeters', '25.4 cm'), ('Millimeters', '254 mm')],
        'faq': [
            ('How wide is a 10-inch circle from the center to the edge?', 'A 10-inch diameter gives a 5-inch radius, or 12.7 cm.'),
            ('How much of a foot does 10 inches cover?', 'It covers 10 of 12 inches, or five sixths of a foot. The remaining 2 inches measure 5.08 cm.'),
        ],
    },
    '/how-big-is-12-inches': {
        'example': ('Space three hooks across a 12-inch rail',
                    'Leave 1 inch at each end of the rail. The first and last hook centers are now 10 inches apart. Split that distance into two equal gaps and mark the hooks at 1, 6 and 11 inches.'),
        'formats': [('Rail length', '12 in'), ('Feet', '1 ft'), ('Centimeters', '30.48 cm')],
        'faq': [
            ('Where is the midpoint on a metric tape?', 'Half of 30.48 cm is 15.24 cm. That is the position of the middle hook.'),
            ('Can I measure 12 inches with an 8-inch ruler?', 'Mark the end of the first 8 inches. Slide the ruler so zero meets that mark and measure the remaining 4 inches along the same line.'),
        ],
    },
    '/how-big-is-15-inches': {
        'example': ('Check a 15-inch tray against a metric drawer',
                    'A 15-inch tray measures 381 mm across. A drawer with 390 mm of clear width leaves 9 mm in total, or 4.5 mm on each side when the tray is centered.'),
        'formats': [('Tray width', '15 in'), ('Feet and inches', '1 ft 3 in'), ('Millimeters', '381 mm')],
        'faq': [
            ('Is 38 cm wide enough for a 15-inch tray?', 'An opening of 38 cm measures 380 mm, so it falls 1 mm short even before allowing room to slide the tray.'),
            ('How do I split 15 inches into three equal sections?', 'Mark 5 inches and 10 inches from one end. Each section measures 12.7 cm.'),
        ],
    },
    '/how-big-is-24-inches': {
        'example': ('Hang a pair of prints 24 inches apart',
                    'For two hanging points centered on a wall, mark the midpoint first. Measure 12 inches to the left and 12 inches to the right. The two marks sit 60.96 cm apart.'),
        'formats': [('Center spacing', '24 in'), ('Feet', '2 ft'), ('Centimeters', '60.96 cm')],
        'faq': [
            ('How much space will show between two 18-inch prints?', 'With centered hangers, each print extends 9 inches toward the other. Subtract both halves from 24 inches to get a 6-inch gap.'),
            ('What if I need 24 inches of empty space between the frames?', 'For two 18-inch-wide frames, add 9 inches on each side of the gap. Place the centers 42 inches apart.'),
        ],
    },
    '/how-to-measure-inches-without-a-ruler': {
        'example': ('Make a 5 1/2-inch bookmark gauge',
                    'Bring the two short ends of a US Letter sheet together. The fold splits its 11-inch length into two 5 1/2-inch halves. Slip the folded sheet alongside a bookmark to see whether the bookmark will fit in a pocket that deep.'),
        'formats': [('Folded length', '5 1/2 in'), ('Decimal inches', '5.5 in'), ('Centimeters', '13.97 cm')],
        'faq': [
            ('How do I make a shorter gauge with the same sheet?', 'Fold the 5 1/2-inch length in half again. The new length is approximately 2 3/4 inches.'),
            ('Can I use a sheet torn from a notebook?', 'Only if you know the remaining page size. A torn binding edge can remove part of the width, so base your estimate on an intact edge of known length.'),
        ],
    },
    '/why-is-one-inch-2-54-cm': {
        'example': ('Check a grid drawn in tenths of an inch',
                    'Each tenth of an inch spans exactly 2.54 mm. A row of 25 such spaces measures 25 × 2.54 = 63.5 mm. Count the spaces carefully. The row has 26 boundary lines.'),
        'formats': [('Grid span', '2.5 in'), ('Centimeters', '6.35 cm'), ('Millimeters', '63.5 mm')],
        'faq': [
            ('Why does 2.54 appear in both centimeters and millimeters?', 'An inch measures 2.54 cm. Taking a tenth of the length and expressing it in a unit one tenth as large leaves the same number, 2.54 mm.'),
            ('Would a 2.5 mm grid give the same result?', 'Across 25 spaces it would span 62.5 mm. That is a full millimeter shorter than a grid with spacing of 0.1 inch.'),
        ],
    },
}
