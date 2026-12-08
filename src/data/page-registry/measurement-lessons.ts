import type { LengthUnit } from "@/lib/length-units";

type Lesson = {
  slug: string;
  title: string;
  description: string;
  answer: string;
  converter?: [from: LengthUnit, to: LengthUnit, value: number, presets: number[]];
  sections: [heading: string, text: string][];
  faq: { question: string; answer: string };
};

export const measurementLessons: Lesson[] = [
  {
    slug: "how-to-read-a-ruler",
    title: "How to Read a Ruler",
    description: "Learn how inch marks, fractions, centimeters, and millimeters appear on common rulers.",
    answer: "Count the spaces between two inch marks. On a ruler divided into sixteenths, the third mark past 2 inches reads 2 3/16 inches.",
    converter: ["in", "cm", 2.1875, [0.0625, 0.125, 0.5, 2.1875]],
    sections: [
      ["Find the starting line", "Line up one end of the object with the printed zero. Some rulers have a margin before zero. Look straight down so the edge appears directly above the scale."],
      ["Read the last whole inch and the fraction", "The long line at 2 gives the whole inches. There are 16 equal spaces to the 3. Count three spaces from the 2, then add 3 ÷ 16 to get 2.1875 inches. The same length is 5.55625 cm."],
      ["Check the other scale", "On a metric ruler, ten small millimeter spaces make a centimeter. The same endpoint lies between 55 and 56 mm. A ruler marked only in millimeters cannot resolve all those converted decimal places."],
    ],
    faq: {
      question: "What if my ruler has only eight divisions per inch?",
      answer: "Each space is 1/8 inch. Three spaces past 2 would read 2 3/8 inches on that ruler. Count the divisions before using a fraction.",
    },
  },
  {
    slug: "how-to-read-a-tape-measure",
    title: "How to Read a Tape Measure",
    description: "Read tape-measure inch fractions, foot marks, and metric markings with practical examples.",
    answer: "A tape reading of 1 ft 3 1/2 in is 15.5 inches, or 39.37 cm. Read either the continuous inch scale or the foot marks plus the remaining inches.",
    converter: ["in", "cm", 15.5, [12, 15.5, 24, 36]],
    sections: [
      ["Place the hook and straighten the tape", "Hook the end over the starting edge for an outside measurement. Pull the tape straight across the face. A diagonal reading makes a shelf look wider than it is."],
      ["Read past the first foot mark", "The 1 ft label shares a line with 12 inches. Three more inches bring you to 15. The long line halfway to 16 adds 1/2 inch. Adding the foot to 15 again would count the first 12 inches twice."],
      ["Measure inside an opening", "If you cannot read a bent tape in a corner, mark a point partway across. Measure from each side to the mark and add the two distances. Measure at more than one height when the sides may taper."],
    ],
    faq: {
      question: "Why does the hook on my tape move slightly?",
      answer: "Many hooks slide by their own thickness so they can sit against an inside edge or catch an outside edge. Check both readings against a ruler if the hook looks bent.",
    },
  },
  {
    slug: "how-to-measure-screen-size",
    title: "How to Measure Screen Size",
    description: "Measure screen diagonal size correctly and understand why width and height are different.",
    answer: "Measure across the lit panel from one corner to the opposite corner. A display 40 cm wide and 30 cm tall has a 50 cm diagonal, about 19.69 inches.",
    sections: [
      ["Find the active corners", "Display a bright full-screen image so you can see where the pixels stop. Hold a soft tape across the diagonal without pressing on the display. Leave the surrounding frame out of the measurement."],
      ["Calculate the diagonal from two edges", "Measure the horizontal and vertical sides in the same unit. For a 40 × 30 cm panel, √(40² + 30²) = √2500 = 50 cm. Divide by 2.54 for the inch size."],
      ["Check the casing separately", "A cabinet fit depends on the outside width, the stand and the space needed for cables. Two panels with the same diagonal can have different widths because the aspect ratios differ."],
    ],
    faq: {
      question: "Can I use the pixel resolution to find the diagonal?",
      answer: "Resolution alone cannot tell you the physical size. A laptop screen and a desktop monitor can both contain 1920 × 1080 pixels. Measure a side or find the diagonal in the model specifications.",
    },
  },
  {
    slug: "how-to-convert-feet-and-inches-to-cm",
    title: "How to Convert Feet and Inches to CM",
    description: "Convert feet-and-inches height or length values to centimeters with total inches first.",
    answer: "Multiply feet by 12, add the remaining inches, then multiply the total by 2.54. For 5 ft 8 in, the result is 172.72 cm.",
    sections: [
      ["Write both parts in inches", "Five feet contain 5 × 12 = 60 inches. The extra 8 inches make 68 inches in total. Each inch is exactly 2.54 cm, so 68 × 2.54 = 172.72 cm."],
      ["Keep a half inch in the inches field", "For 5 ft 8 1/2 in, enter 5 and 8.5. The extra half inch adds 1.27 cm, bringing the result to 173.99 cm. Round only if the destination form requires it."],
    ],
    faq: {
      question: "Why does 5.8 feet give a different answer from 5 ft 8 in?",
      answer: "The decimal part is eight tenths of a foot. Multiply 0.8 by 12 to get 9.6 inches. That makes 5.8 feet equal to 176.784 cm, a difference of 4.064 cm.",
    },
  },
  {
    slug: "how-to-convert-cm-to-feet-and-inches",
    title: "How to Convert CM to Feet and Inches",
    description: "Convert centimeters to feet and inches with decimal inches, whole feet, and remaining inches.",
    answer: "Divide centimeters by 2.54 for total inches. Take out groups of 12 to find whole feet. At 170 cm, the result is about 5 ft 6.93 in.",
    sections: [
      ["Separate groups of twelve", "170 ÷ 2.54 is about 66.9291 inches. Five complete groups of 12 account for 60 inches. Subtract 60 to leave about 6.9291 inches. Keep the full value until the final step."],
      ["Choose the form of the answer", "For a whole-inch height field, 6.9291 rounds to 7, so enter 5 feet and 7 inches. Converting that rounded height back gives 170.18 cm. Use the original 170 cm where possible."],
    ],
    faq: {
      question: "What if the remaining inches round up to 12?",
      answer: "Carry one foot and enter zero inches. For example, 182.8 cm is about 5 ft 11.97 in, which rounds to 6 ft 0 in to the nearest whole inch.",
    },
  },
  {
    slug: "how-to-convert-decimal-inches-to-fractions",
    title: "How to Convert Decimal Inches to Fractions",
    description: "Turn decimal inches into nearby ruler fractions without mixing exact and rounded values.",
    answer: "For the nearest sixteenth, multiply the fractional part by 16, round to a whole mark and simplify the fraction. Exactly 0.625 inch equals 5/8 inch.",
    converter: ["in", "mm", 0.625, [0.125, 0.375, 0.625, 0.63]],
    sections: [
      ["Find an exact mark", "Multiply 0.625 by 16 to get 10. The tenth mark is 10/16 inch. Divide both numbers by 2 to read it as 5/8 inch. For 2.625 inches, keep the whole 2 and write 2 5/8 inches."],
      ["Check how far a rounded mark moves", "For 0.63 inch, the calculation gives 10.08 marks. The closest sixteenth is still 10/16, but the mark is 0.005 inch short. Multiplying that difference by 25.4 gives 0.127 mm."],
    ],
    faq: {
      question: "How do I choose between eighths and sixteenths?",
      answer: "Use the smallest division you can actually read on your tool. For 0.2 inch, the nearest eighth is 1/4 inch and the nearest sixteenth is 3/16 inch. Compare the error with the tolerance of the job.",
    },
  },
  {
    slug: "metric-vs-imperial-length",
    title: "Metric vs Imperial Length",
    description: "Compare metric and imperial length units, formulas, and common measurement contexts.",
    answer: "A yard measures 0.9144 meter, so a one-meter piece of fabric is 8.56 cm longer than a one-yard piece.",
    converter: ["yd", "m", 1, [1, 2, 3, 5]],
    sections: [
      ["Compare the scales on a tape", "Metric markings group 10 millimeters into 1 centimeter and 100 centimeters into 1 meter. An inch scale groups 12 inches into 1 foot and 3 feet into 1 yard. Smaller inch marks usually divide by halves, quarters, eighths or sixteenths."],
      ["Buy enough fabric", "A pattern calling for 2 yards needs 1.8288 m before any extra allowance. If the shop sells fabric in 10 cm increments, 1.8 m leaves you 2.88 cm short. The next available cut is 1.9 m."],
    ],
    faq: {
      question: "Is a US inch different from a British inch?",
      answer: "For ordinary lengths, both systems use the international inch of exactly 25.4 mm. That shared definition also gives 30.48 cm per foot and 91.44 cm per yard.",
    },
  },
  {
    slug: "how-to-round-measurements",
    title: "How to Round Measurements",
    description: "Round length measurements safely after conversion while preserving exact values when needed.",
    answer: "Convert at full precision and round once at the end. A 3/8-inch strip is 9.525 mm. Ten strips add up to 95.25 mm.",
    converter: ["in", "mm", 0.375, [0.375, 3.75, 7.5]],
    sections: [
      ["Compare one strip with ten", "Rounding each strip to 9.5 mm first gives 95 mm for ten. Multiplying 0.375 inch by ten before conversion gives 3.75 inches, or 95.25 mm. The early rounding loses a quarter of a millimeter."],
      ["Decide whether a part fits", "A part measuring 95.25 mm and an opening measuring 95.1 mm both display as 95 mm when rounded to whole millimeters. The part is still 0.15 mm too wide. Compare the original values before rounding the label."],
    ],
    faq: {
      question: "Should I always show two decimal places?",
      answer: "Match the display to the task. Whole centimeters may be adequate for a profile, while a small clearance needs a finer reading. Extra digits from a conversion do not improve the original measurement.",
    },
  },
  {
    slug: "measurement-accuracy-vs-precision",
    title: "Measurement Accuracy vs Precision",
    description: "Understand accuracy, precision, rounding, and tool limits for length measurements.",
    answer: "Accuracy describes closeness to a reference. Precision describes how closely repeated readings agree. A tool can repeat the same error every time.",
    converter: ["mm", "in", 100, [100, 102, 102.1]],
    sections: [
      ["Test against a known length", "Suppose a reference measures 100.0 mm. Three readings of 102.0, 102.1 and 102.0 mm span just 0.1 mm, yet all are about 2 mm high. Check where the zero mark sits before trusting another reading."],
      ["Change one thing and measure again", "Start at the 10 mm line and subtract 10 mm from the final reading. If the error disappears, inspect the starting edge. If repeated readings still vary, check the angle, contact pressure and position of the object."],
    ],
    faq: {
      question: "Does a display with more decimal places make a ruler more accurate?",
      answer: "No. Resolution is the smallest change the tool displays. A fine display can still show a consistently offset value. Check both the spread of readings and their distance from a known reference.",
    },
  },
  {
    slug: "common-length-conversion-formulas",
    title: "Common Length Conversion Formulas",
    description: "Review the most useful length conversion formulas for inches, cm, mm, feet, meters, yards, miles, and kilometers.",
    answer: "Multiply inches by 2.54 for centimeters or by 25.4 for millimeters. To convert back to inches, divide by the same factor.",
    converter: ["in", "cm", 18, [1, 12, 18, 36]],
    sections: [
      ["Choose a factor for the starting unit", "1 inch = 2.54 cm = 25.4 mm. One foot is 12 inches or 0.3048 m. One yard is 3 feet or 0.9144 m. One international mile is 1.609344 km. These length factors are exact."],
      ["Check the direction with an 18-inch shelf", "Starting in inches, multiply 18 by 2.54 to get 45.72 cm. Starting in centimeters, divide 45.72 by 2.54 to recover 18 inches. A conversion to a smaller unit should produce a larger count for a positive length."],
      ["Combine units before converting", "For 2 ft 3 in, use (2 × 12 + 3) × 2.54 = 68.58 cm. For a 2.5-mile route, multiply 2.5 by 1.609344 to get 4.02336 km."],
    ],
    faq: {
      question: "Can I use the same factor for area or volume?",
      answer: "Square the length factor for area and cube it for volume. A square inch is 6.4516 cm², and a cubic inch is 16.387064 cm³.",
    },
  },
];
