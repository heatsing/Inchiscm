// Measurements where rounding the result to a whole inch changes the available clearance.
export const roundedCmExamples = [112, 139, 165, 168, 172, 182, 184, 189];

// Keep each example specific to the measured object and its tolerance.
export const centimeterExamples = new Map<number, string>([
  [5.08, "A 2-inch strap is 50.8 mm wide. A 50 mm slot is 0.8 mm too narrow, even before allowing room for the strap to slide."],
  [10.16, "A 4-inch photo edge measures 101.6 mm. Trimming it to 10 cm removes 1.6 mm across that edge."],
  [15.24, "Two 6-inch tiles span 30.48 cm before grout. Allow extra space for the joint between them."],
  [40.64, "For holes spaced 16 inches on center, measure 40.64 cm from the center of one hole to the next. Four intervals span 162.56 cm."],
  [58.42, "A 23-inch shelf in a 60 cm opening leaves 1.58 cm in total, or 7.9 mm on each side when centered."],
  [68.58, "A 27-inch display measures 68.58 cm diagonally. At 16:9, the visible panel is about 59.77 cm wide before the bezel."],
  [73.66, "A 29-inch tabletop is 73.66 cm above the floor. With a 3 cm top, the underside sits at 70.66 cm before accounting for any frame."],
  [86.36, "A 34-inch panel is 3.6 mm wider than an 86 cm opening. Rounding the width down to 86 cm would hide that difference."],
  [99.06, "A 39-inch carton in a 1 meter space leaves 9.4 mm in total. Measure the packed carton at its widest point."],
  [106.68, "A 42-inch rail is 106.68 cm long. Center it on a 120 cm wall and each end sits 6.66 cm from the edge."],
  [111.76, "A 44-inch shelf measures 111.76 cm. In a 112 cm recess, that leaves only 1.2 mm at each end if centered."],
  [112, "A 112 cm shelf exceeds a 44-inch opening by 2.4 mm. Compare the measured opening with the full width before ordering."],
  [129.54, "A 51-inch blind leaves 4.6 mm of total space inside a 130 cm opening. Include the mounting brackets in your width check."],
  [139, "A 139 cm cabinet is 7 mm narrower than 55 inches. Measure any trim or handles that extend beyond that width."],
  [154.94, "For a height field in whole centimeters, 5 feet 1 inch rounds to 155 cm. The exact value is 0.6 mm below that mark."],
  [165, "On a height chart, 165 cm falls 1 mm below 5 feet 5 inches. Use 65 total inches if the form asks for the nearest whole inch."],
  [167.64, "At exactly 5 feet 6 inches, a whole-centimeter entry rounds to 168 cm. That entry adds 3.6 mm to the original height."],
  [168, "A 168 cm height is 3.6 mm above 5 feet 6 inches. Record 66 inches on a form that accepts only whole inches."],
  [172, "At 172 cm, the nearest whole-inch height is 5 feet 8 inches. That mark is 7.2 mm higher than the original measurement."],
  [175.26, "A height of 5 feet 9 inches is 1.7526 meters. A form that takes whole centimeters would record 175 cm, 2.6 mm less."],
  [182, "The 6-foot mark is 182.88 cm, so 182 cm falls 8.8 mm short. Rounding to the nearest inch gives 72 inches."],
  [184, "A 184 cm height is 1.12 cm above 6 feet. It is closer to 6 feet than to 6 feet 1 inch, which is 185.42 cm."],
  [189, "At 189 cm, the nearest whole-inch height is 6 feet 2 inches. The 6-foot-3 mark is 190.5 cm, another 1.5 cm higher."],
  [195.58, "A length of 6 feet 5 inches measures 195.58 cm. Rounding to 196 cm adds 4.2 mm, enough to affect a close fit."],
]);
