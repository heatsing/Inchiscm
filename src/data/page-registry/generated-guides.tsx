import { measurementLessons } from "./measurement-lessons";
import Link from "next/link";
import type { ReactNode } from "react";
import { conversionFactor, convertLength, formatLength, type LengthUnit } from "@/lib/length-units";
import { calculateScreenDimensions, getAspectRatio, getScreenDefaults, type AspectRatio, type ComparedScreen } from "@/lib/screen-dimensions";
import { UNIT_PAIR_SYNONYM_LOSER_SLUGS } from "./unit-pair-synonyms";
import { formatNumber, inchesToCm } from "@/lib/conversions";
import { FRACTION_CM_PAGES, fractionCmPageLabel, fractionCmPath, fractionInches, fractionLabel } from "@/lib/fraction-cm";
import { focusedGuideEntries } from "./focused-guides";
import { unitValueChartRows, unitValueGroups, unitValuePages, unitValueResult, type UnitValuePage } from "./unit-value-pages";

type FaqItem = { question: string; answer: string };
type GuideLike = {
  title: string;
  description: string;
  initialValue?: number;
  tool?: { defaultFrom: LengthUnit; defaultTo: LengthUnit; defaultValue: number; presets: number[] };
  screenTool?: "ppi" | "aspect-ratio" | "dimensions" | "diagonal" | "comparison" | "area-from-sides";
  dimensionTool?: { values: readonly number[] };
  screenDefaults?: { diagonal: number; ratio: AspectRatio | "custom"; customWidth?: number; customHeight?: number };
  comparisonDefaults?: readonly [ComparedScreen, ComparedScreen];
  resolutionDefaults?: { width: number; height: number };
  sections: { heading: string; body: ReactNode }[];
};

type UnitInfo = {
  symbol: LengthUnit;
  slug: string;
  singular: string;
  plural: string;
  example: number;
  useCase: string;
};

const units: UnitInfo[] = [
  { symbol: "in", slug: "inch", singular: "inch", plural: "inches", example: 12, useCase: "rulers, product dimensions, screens, and imperial specifications" },
  { symbol: "cm", slug: "centimeter", singular: "centimeter", plural: "centimeters", example: 30, useCase: "metric product dimensions, school measurements, and everyday sizes" },
  { symbol: "mm", slug: "millimeter", singular: "millimeter", plural: "millimeters", example: 25, useCase: "hardware, drawings, small parts, and precise fit checks" },
  { symbol: "ft", slug: "foot", singular: "foot", plural: "feet", example: 6, useCase: "height, room dimensions, boards, and construction references" },
  { symbol: "yd", slug: "yard", singular: "yard", plural: "yards", example: 10, useCase: "fabric, field distances, landscaping, and sports measurements" },
  { symbol: "m", slug: "meter", singular: "meter", plural: "meters", example: 2, useCase: "metric lengths, room planning, travel, and technical specifications" },
  { symbol: "km", slug: "kilometer", singular: "kilometer", plural: "kilometers", example: 5, useCase: "road distance, running routes, maps, and travel references" },
  { symbol: "mi", slug: "mile", singular: "mile", plural: "miles", example: 3, useCase: "road distance, race distances, maps, and travel estimates" },
];

function titleCase(value: string) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function unitLabel(unit: UnitInfo, value = 2) {
  return value === 1 ? unit.singular : unit.plural;
}

function unitPairSlug(from: UnitInfo, to: UnitInfo) {
  return `${from.slug}-to-${to.slug}`;
}

function unitPairGuide(from: UnitInfo, to: UnitInfo): [string, GuideLike, string, FaqItem[]] {
  const slug = unitPairSlug(from, to);
  const factor = conversionFactor(from.symbol, to.symbol);
  const example = from.example;
  const result = convertLength(example, from.symbol, to.symbol);
  const oneResult = convertLength(1, from.symbol, to.symbol);
  const fromTitle = titleCase(from.plural);
  const toTitle = titleCase(to.plural);
  const singularFromTitle = titleCase(from.singular);
  const singularToTitle = titleCase(to.singular);
  const formula = `${from.plural} × ${formatLength(factor, 10)} = ${to.plural}`;
  const rows = [1, 2, 5, 10, example]
    .filter((value, index, array) => array.indexOf(value) === index)
    .map((value) => ({ value, result: convertLength(value, from.symbol, to.symbol) }));

  return [
    slug,
    {
      title: `${singularFromTitle} to ${singularToTitle} Formula Converter`,
      description: `Convert ${from.singular} values to ${to.singular} values with a real tool, exact factor, examples, table values, and rounding guidance.`,
      initialValue: example,
      tool: { defaultFrom: from.symbol, defaultTo: to.symbol, defaultValue: example, presets: rows.map((row) => row.value) },
      sections: [
        {
          heading: `${fromTitle} to ${toTitle} formula`,
          body: <p>Use the conversion factor from the shared length-unit model: <strong>{formula}</strong>. For example, {formatLength(example)} {unitLabel(from, example)} = {formatLength(result)} {unitLabel(to, result)}.</p>,
        },
        {
          heading: "Verified examples",
          body: (
            <div className="data-table-wrap">
              <table>
                <caption>{fromTitle} converted to {toTitle}</caption>
                <thead><tr><th>{fromTitle}</th><th>{toTitle}</th><th>Calculation note</th></tr></thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.value}>
                      <td>{formatLength(row.value)} {unitLabel(from, row.value)}</td>
                      <td>{formatLength(row.result)} {unitLabel(to, row.result)}</td>
                      <td>{formatLength(row.value)} × {formatLength(factor, 8)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
        {
          heading: "When this conversion is useful",
          body: <p>This converter helps when a measurement written in {from.plural} needs to be used in {to.plural}. It is especially useful for {from.useCase}; the result can be copied into forms, drawings, product listings, or planning notes.</p>,
        },
        {
          heading: "Precision and rounding",
          body: <p>The calculator keeps the factor internally and rounds only the displayed result. Use more decimal places for technical specifications, and round to a practical value for everyday measuring.</p>,
        },
        {
          heading: "Related measurement pages",
          body: <p>For nearby length work, use the <Link href="/length-converters">length converters hub</Link>, the <Link href="/inch-to-cm-chart">inch to cm chart</Link>, or the <Link href="/conversion-methodology">conversion methodology</Link>.</p>,
        },
      ],
    },
    `1 ${from.singular} equals ${formatLength(oneResult)} ${unitLabel(to, oneResult)}. Use the converter to calculate any ${from.singular}-to-${to.singular} value.`,
    [
      { question: `How do you convert ${from.plural} to ${to.plural}?`, answer: `Multiply ${from.plural} by ${formatLength(factor, 10)} to get ${to.plural}.` },
      { question: `How many ${to.plural} are in 1 ${from.singular}?`, answer: `1 ${from.singular} equals ${formatLength(oneResult)} ${unitLabel(to, oneResult)}.` },
      { question: "Should I round the result?", answer: "Round only after converting. Keep more decimals for specifications and fewer decimals for everyday measurements." },
    ],
  ];
}

const unitPairEntries = units
  .flatMap((from) => units.filter((to) => to.symbol !== from.symbol).map((to) => [from, to] as const))
  .filter(([from, to]) => !(from.symbol === "in" && to.symbol === "cm") && !(from.symbol === "cm" && to.symbol === "in"))
  .slice(0, 53)
  .filter(([from, to]) => !UNIT_PAIR_SYNONYM_LOSER_SLUGS.has(unitPairSlug(from, to)))
  .map(([from, to]) => unitPairGuide(from, to));

function unitValueGuide(page: UnitValuePage): [string, GuideLike, string, FaqItem[]] {
  const { slug, label, value, use, group } = page;
  const result = unitValueResult(group, value);
  const answer = `${formatNumber(value)} ${group.from} ${result.exact ? "=" : "≈"} ${result.text} ${group.to}`;
  const precision = result.exact ? "This conversion is exact for the stated input." : "The displayed result is rounded to up to six decimal places.";
  const heading = titleCase(label).replace(/\b(?:Cm|Mm)\b/g, (unit) => unit.toUpperCase());

  return [
    slug,
    {
      title: heading.replace(" In ", " in "),
      description: `${answer}. ${use}`,
      tool: { defaultFrom: group.from, defaultTo: group.to, defaultValue: value, presets: [] },
      sections: [
        { heading: "Conversion formula", body: <p><strong>{group.formula}</strong>. For this measurement, {answer}. {precision}</p> },
        { heading: "When to use this measurement", body: <p>{use}</p> },
      ],
    },
    `${answer}. ${precision}`,
    [{ question: `How do you convert ${label}?`, answer: `${group.formula}. ${answer}. ${precision}` }],
  ];
}

const fractions = [
  [1, 64], [1, 32], [3, 64], [1, 16], [5, 64], [3, 32], [7, 64], [1, 8],
  [9, 64], [5, 32], [11, 64], [3, 16], [13, 64], [7, 32], [15, 64], [1, 4],
  [17, 64], [9, 32], [19, 64], [5, 16], [21, 64], [11, 32], [23, 64], [3, 8],
  [25, 64], [13, 32], [27, 64], [7, 16], [29, 64], [15, 32], [31, 64], [1, 2],
  [9, 16], [11, 16], [13, 16], [15, 16],
] as const;

function fractionGuide(numerator: number, denominator: number): [string, GuideLike, string, FaqItem[]] {
  const decimal = numerator / denominator;
  const cm = decimal * 2.54;
  const mm = decimal * 25.4;
  const slug = `fraction-${numerator}-${denominator}-inch-to-mm`;
  const nearby = [Math.max(1, numerator - 1), numerator, Math.min(denominator - 1, numerator + 1)]
    .filter((value, index, array) => array.indexOf(value) === index)
    .map((value) => ({ numerator: value, decimal: value / denominator }));

  return [
    slug,
    {
      title: `${numerator}/${denominator} Inch to MM and CM`,
      description: `Convert ${numerator}/${denominator} inch to decimal inches, centimeters, and millimeters with ruler-position and rounding guidance.`,
      initialValue: decimal,
      tool: { defaultFrom: "in", defaultTo: "mm", defaultValue: decimal, presets: [decimal, 0.25, 0.5, 1] },
      sections: [
        { heading: "Fraction inch result", body: <p>{numerator}/{denominator} inch equals <strong>{formatLength(decimal, 8)} inches</strong>, <strong>{formatLength(cm, 6)} cm</strong>, and <strong>{formatLength(mm, 6)} mm</strong>.</p> },
        { heading: "Calculation method", body: <p>First divide {numerator} by {denominator} to get decimal inches. Then multiply decimal inches by 25.4 for millimeters or by 2.54 for centimeters.</p> },
        {
          heading: "Nearby ruler fractions",
          body: (
            <div className="data-table-wrap">
              <table>
                <caption>Nearby {denominator}ths of an inch</caption>
                <thead><tr><th>Fraction</th><th>Decimal inches</th><th>Millimeters</th></tr></thead>
                <tbody>
                  {nearby.map((row) => (
                    <tr key={row.numerator}>
                      <td>{row.numerator}/{denominator} in</td>
                      <td>{formatLength(row.decimal, 8)}</td>
                      <td>{formatLength(row.decimal * 25.4, 6)} mm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
        { heading: "Precision note", body: <p>This page keeps the fraction exact and rounds the metric result only for display. Use 64ths when the tool or ruler supports fine increments; otherwise round to 32nds, 16ths, or 8ths.</p> },
        { heading: "Related fraction tools", body: <p>Use the <Link href="/fraction-converters">fraction converters hub</Link>, <Link href="/decimal-inches-to-fractions">decimal inches to fractions</Link>, or <Link href="/fraction-inch-to-mm-chart">fraction inch to mm chart</Link>.</p> },
      ],
    },
    `${numerator}/${denominator} inch equals ${formatLength(decimal, 8)} decimal inches, ${formatLength(cm, 6)} cm, and ${formatLength(mm, 6)} mm.`,
    [
      { question: `What is ${numerator}/${denominator} inch as a decimal?`, answer: `${numerator}/${denominator} inch is ${formatLength(decimal, 8)} decimal inches.` },
      { question: `How many mm is ${numerator}/${denominator} inch?`, answer: `${numerator}/${denominator} inch equals ${formatLength(mm, 6)} millimeters.` },
      { question: "Is the fraction simplified?", answer: "Yes. The numerator and denominator have no common factor greater than one." },
    ],
  ];
}

const fractionEntries = fractions.map(([numerator, denominator]) => fractionGuide(numerator, denominator));

const screenQuestions: Record<string, FaqItem> = {
  "tv-dimensions-calculator": {
    question: "Will a 55-inch TV fit a 48-inch opening?",
    answer: "A 55-inch 16:9 panel alone is about 47.94 inches wide. The frame leaves almost no margin. Check the full set width and required ventilation clearance before choosing a cabinet.",
  },
  "monitor-dimensions-calculator": {
    question: "How much desk width do two 27-inch monitors need?",
    answer: "Two 16:9 panels side by side span about 47.07 inches before frames and gaps. For an angled setup, measure the desk depth and check where the bases will sit.",
  },
  "laptop-screen-size-calculator": {
    question: "Will every 14-inch laptop fit a 14-inch sleeve?",
    answer: "Compare the closed laptop’s outside width, depth and thickness with the sleeve’s internal dimensions. The diagonal describes only the screen, and the keyboard deck can extend beyond it.",
  },
  "screen-width-calculator": {
    question: "How can I estimate the largest 16:9 diagonal for a given width?",
    answer: "Multiply the available panel width by √337 ÷ 16. A 100 cm active width corresponds to a diagonal of about 114.73 cm, or 45.17 inches. Leave room for the frame first.",
  },
  "screen-height-calculator": {
    question: "How do I check whether a monitor clears a shelf?",
    answer: "Measure from the desktop to the shelf. Compare that clearance with the assembled monitor height at your preferred stand position. The panel height alone omits the gap under the screen.",
  },
  "diagonal-screen-calculator": {
    question: "Can I combine a width in inches with a height in centimeters?",
    answer: "Convert both sides to the same unit first. For example, 10 inches is 25.4 cm. With a height of 19.05 cm, the diagonal is 31.75 cm, or 12.5 inches.",
  },
  "resolution-to-ppi-calculator": {
    question: "Does changing display scaling change the PPI?",
    answer: "The physical pixel count and panel diagonal stay the same. Use the native resolution for PPI. Scaling changes how large the interface appears.",
  },
  "16-9-screen-size-calculator": {
    question: "Do 1920 × 1080 and 3840 × 2160 have the same shape?",
    answer: "Both reduce to 16:9. At the same diagonal their physical width and height match, while the second panel has twice as many pixels along each edge.",
  },
  "16-10-screen-size-calculator": {
    question: "How much taller is a 16:10 screen than a 16:9 screen of the same width?",
    answer: "At 32 cm wide, a 16:10 screen is 20 cm high and a 16:9 screen is 18 cm high. The 2 cm difference applies when the widths match.",
  },
  "21-9-screen-size-calculator": {
    question: "Why does my 3440 × 1440 display differ from a 21:9 estimate?",
    answer: "The pixel ratio simplifies to 43:18. The 21:9 label simplifies to 42:18. For square pixels, use Custom ratio with 3440 and 1440 for a closer estimate.",
  },
  "4-3-screen-size-calculator": {
    question: "How much space does 16:9 video use on a 4:3 screen?",
    answer: "On a 40 × 30 cm screen, a full-width 16:9 video is 22.5 cm tall. With no cropping, the bars above and below are 3.75 cm each.",
  },
  "tablet-screen-size-calculator": {
    question: "Does rotating a tablet change the diagonal?",
    answer: "The width and height swap in portrait view. The diagonal and display area stay the same. Use the shorter side as the portrait width.",
  },
  "projector-screen-size-calculator": {
    question: "Is the projection surface as wide as the entire screen housing?",
    answer: "A 100-inch 16:9 image spans about 87.16 inches. The border and roller housing add width. Use the specified housing size for the wall and the image size for projection.",
  },
  "ultrawide-screen-dimensions-calculator": {
    question: "How do I compare an ultrawide with my current monitor?",
    answer: "Compare the visible heights first if you want the same vertical workspace. Then compare the widths. For a curved display, use the manufacturer’s outside dimensions for desk clearance.",
  },
};

const screenEntries: [string, GuideLike, string, FaqItem[]][] = [
  ["tv-dimensions-calculator", "TV Dimensions Calculator", "Estimate TV screen width and height from diagonal size and aspect ratio, excluding bezels, stands, and casing.", "dimensions"],
  ["monitor-dimensions-calculator", "Monitor Dimensions Calculator", "Estimate monitor width, height, and diagonal centimeters from diagonal inches and aspect ratio.", "dimensions"],
  ["laptop-screen-size-calculator", "Laptop Screen Size Calculator", "Convert laptop screen diagonal size into centimeters and estimate visible width and height.", "dimensions"],
  ["screen-width-calculator", "Screen Width Calculator", "Calculate screen width from diagonal size and aspect ratio for displays and fit checks.", "dimensions"],
  ["screen-height-calculator", "Screen Height Calculator", "Calculate visible screen height from diagonal inches and aspect ratio.", "dimensions"],
  ["diagonal-screen-calculator", "Diagonal Screen Calculator", "Calculate screen diagonal from visible width and height in centimeters or inches using the Pythagorean theorem.", "diagonal"],
  ["resolution-to-ppi-calculator", "Resolution to PPI Calculator", "Calculate pixels per inch from screen resolution and diagonal size.", "ppi"],
  ["16-9-screen-size-calculator", "16:9 Screen Size Calculator", "Estimate width and height for a 16:9 display from its diagonal size.", "dimensions"],
  ["16-10-screen-size-calculator", "16:10 Screen Size Calculator", "Estimate width and height for a 16:10 display from its diagonal size.", "dimensions"],
  ["21-9-screen-size-calculator", "21:9 Screen Size Calculator", "Estimate ultrawide 21:9 display width and height from diagonal size.", "dimensions"],
  ["4-3-screen-size-calculator", "4:3 Screen Size Calculator", "Estimate width and height for a 4:3 display from its diagonal size.", "dimensions"],
  ["tablet-screen-size-calculator", "Tablet Screen Size Calculator", "Convert tablet screen diagonal inches to centimeters and estimated panel dimensions.", "dimensions"],
  ["projector-screen-size-calculator", "Projector Screen Size Calculator", "Estimate projection screen width and height from diagonal size and aspect ratio.", "dimensions"],
  ["ultrawide-screen-dimensions-calculator", "Ultrawide Screen Dimensions Calculator", "Estimate ultrawide display dimensions from diagonal size and aspect ratio.", "dimensions"],
].map(([slug, title, description, tool]) => {
  if (!screenQuestions[slug]) throw new Error(`Missing screen question for ${slug}`);
  const defaults = getScreenDefaults(slug);
  const defaultDiagonal = defaults.diagonal;
  const ratio = getAspectRatio(defaults.aspectRatio);
  const dimensions = calculateScreenDimensions(defaultDiagonal, ratio.width, ratio.height)!;
  const isDiagonal = tool === "diagonal";
  const isPpi = tool === "ppi";
  const isWidth = slug === "screen-width-calculator";
  const isHeight = slug === "screen-height-calculator";
  return [
    slug,
    {
      title,
      description,
      initialValue: defaultDiagonal,
      screenTool: tool as "ppi" | "dimensions" | "diagonal",
      sections: [
        { heading: "What this screen calculator does", body: <p>{isDiagonal ? "Enter the visible screen width and height in the same unit to calculate its diagonal. Do not include the bezel or stand." : isPpi ? "Enter horizontal and vertical pixel counts plus the diagonal in inches to calculate pixel density." : isWidth ? `Use the diagonal and aspect ratio to find the visible panel width. The ${defaultDiagonal}-inch ${defaults.aspectRatio} example starts below; check the manufacturer’s exterior width separately if you are fitting a desk or cabinet.` : isHeight ? `Use the diagonal and aspect ratio to find the visible panel height. The ${defaultDiagonal}-inch ${defaults.aspectRatio} example starts below; a stand and bezel can increase the actual device height.` : `Enter a diagonal and choose an aspect ratio to calculate visible panel width and height. This page starts at ${defaultDiagonal} inches and ${defaults.aspectRatio}.`}</p> },
        { heading: "Example result", body: isDiagonal ? <p>A screen measuring 40 cm wide and 30 cm high has a 50 cm diagonal, or approximately 19.69 inches.</p> : isPpi ? <p>A 24-inch screen at 1920 × 1080 pixels has approximately 91.79 pixels per inch.</p> : <p>A {defaultDiagonal}-inch {defaults.aspectRatio} display is approximately {formatLength(dimensions.widthInches, 2)} inches wide and {formatLength(dimensions.heightInches, 2)} inches tall ({formatLength(dimensions.widthCm, 2)} × {formatLength(dimensions.heightCm, 2)} cm), before bezels or casing.</p> },
        { heading: "Screen measurement formula", body: <p>{isDiagonal ? "Diagonal = √(width² + height²). Convert the result between inches and centimeters using 1 inch = 2.54 cm." : isPpi ? "PPI = √(horizontal pixels² + vertical pixels²) ÷ diagonal inches." : "For a ratio w:h, width = diagonal × w ÷ √(w² + h²), and height = diagonal × h ÷ √(w² + h²)."}</p> },
        { heading: "Related screen tools", body: <p>Use the <Link href="/screen-tools">screen tools</Link>, <Link href="/screen-size-converter">screen size converter</Link>, or <Link href="/ppi-calculator">PPI calculator</Link>.</p> },
      ],
    },
    isDiagonal ? "Screen diagonal = √(width² + height²). A 40 × 30 cm panel has a 50 cm diagonal (about 19.69 inches)." : isPpi ? "Divide the diagonal pixel count by diagonal inches to calculate pixels per inch." : isWidth ? `A ${defaultDiagonal}-inch ${defaults.aspectRatio} panel is about ${formatLength(dimensions.widthCm, 2)} cm wide; this is visible screen width, not outside device width.` : isHeight ? `A ${defaultDiagonal}-inch ${defaults.aspectRatio} panel is about ${formatLength(dimensions.heightCm, 2)} cm high; this is visible screen height, not height including a stand.` : `At ${defaults.aspectRatio}, a ${defaultDiagonal}-inch screen is approximately ${formatLength(dimensions.widthCm, 2)} cm wide and ${formatLength(dimensions.heightCm, 2)} cm tall, excluding the frame.`,
    [screenQuestions[slug]],
  ] as [string, GuideLike, string, FaqItem[]];
});

const chartEntries: [string, GuideLike, string, FaqItem[]][] = [
  ["height-conversion-chart", "Height Conversion Chart", "Compare common feet-and-inches heights with centimeters and meters in an accessible reference chart."],
  ["feet-and-inches-to-cm-chart", "Feet and Inches to CM Chart", "Look up feet-and-inches heights in centimeters with total inches and formula notes."],
  ["cm-to-feet-and-inches-chart", "CM to Feet and Inches Chart", "Compare centimeter heights with approximate feet-and-inches values and rounding guidance."],
  ["inch-to-mm-chart", "Inch to MM Chart", "Find common inch values converted to millimeters using the exact 25.4 factor."],
  ["mm-to-inch-chart", "MM to Inch Chart", "Look up common millimeter values in decimal inches and nearby ruler-friendly values."],
  ["feet-to-meter-chart", "Feet to Meter Chart", "Compare common foot values with exact meter equivalents."],
  ["meter-to-feet-chart", "Meter to Feet Chart", "Convert common meter values to feet with decimal results and rounding notes."],
  ["fraction-inch-to-mm-chart", "Fraction Inch to MM Chart", "Compare common ruler fractions with decimal inches, millimeters, and centimeters."],
  ["length-conversion-chart", "Length Conversion Chart", "Compare inches, centimeters, millimeters, feet, yards, meters, kilometers, and miles in one reference chart."],
].map(([slug, title, description]): [string, GuideLike, string, FaqItem[]] => {
  const group = unitValueGroups.find((candidate) => candidate.chart === `/${slug}`);
  const rows = group ? unitValueChartRows(group) : [];
  const reference = group && (
    <div className="data-table-wrap"><table>
      <caption>{title} reference rows</caption>
      <thead><tr><th>Input ({group.from})</th><th>Result ({group.to})</th><th>Precision</th></tr></thead>
      <tbody>{rows.map(({ value, slug: valueSlug, text, exact }) => (
        <tr key={value}>
          <td>{valueSlug ? <Link href={`/${valueSlug}`}>{formatNumber(value)} {group.from}</Link> : formatNumber(value)}</td>
          <td>{text}</td><td>{exact ? "Exact" : "Rounded"}</td>
        </tr>
      ))}</tbody>
    </table></div>
  );
  return [
  slug,
  {
    title,
    description,
    initialValue: 10,
    tool: { defaultFrom: group?.from ?? "in", defaultTo: group?.to ?? "cm", defaultValue: 10, presets: [1, 5, 10, 25] },
    sections: [
      { heading: "How to use this chart", body: <p>Use the table for quick lookup, then use the converter when you need a custom value or more decimal precision.</p> },
      { heading: "Reference rows", body: reference ?? <div className="data-table-wrap"><table><caption>{title} reference rows</caption><thead><tr><th>Input</th><th>Output</th><th>Note</th></tr></thead><tbody><tr><td>1 inch</td><td>25.4 mm</td><td>Exact inch definition</td></tr><tr><td>1 foot</td><td>0.3048 m</td><td>Exact foot definition</td></tr><tr><td>1 meter</td><td>100 cm</td><td>Metric scaling</td></tr></tbody></table></div> },
      { heading: "Choosing the right precision", body: <p>Keep the full value while calculating and round only the final result. For close fit checks, compare the manufacturer’s stated dimensions and measurement tolerance.</p> },
      { heading: "Related charts and tools", body: <p>Browse the <Link href="/conversion-charts">conversion charts hub</Link>, <Link href="/length-converters">length converters</Link>, or <Link href="/measurement-guides">measurement guides</Link>.</p> },
    ],
  },
  `${title} provides reference values and calculators for custom measurements.`,
  [
    { question: "Are chart values exact?", answer: group ? "The precision column identifies exact values and values rounded to six decimal places." : "Metric-to-metric values are exact; imperial-to-metric values use the official length definitions and may be rounded for display." },
    { question: "Should I use a chart or calculator?", answer: "Use the chart for common values and the calculator for custom measurements." },
    { question: "When should I round the result?", answer: "Keep all digits during calculation and round the final result to the precision needed for your measurement." },
  ],
  ];
});

const fractionInchToCmChart: [string, GuideLike, string, FaqItem[]] = [
  "fraction-inch-to-cm-chart",
  {
    title: "Fraction Inch to CM Chart",
    description: "Compare common inch fractions with centimeter equivalents and rounding notes.",
    initialValue: 0.5,
    tool: { defaultFrom: "in", defaultTo: "cm", defaultValue: 0.5, presets: [0.125, 0.25, 0.5, 0.75] },
    sections: [
      {
        heading: "How to convert fraction inches to cm",
        body: <p>Divide the numerator by the denominator to get decimal inches, then multiply by 2.54. For example, 1/2 inch is 0.5 × 2.54 = {formatNumber(inchesToCm(0.5))} cm.</p>,
      },
      {
        heading: "Common eighths in centimeters",
        body: (
          <div className="data-table-wrap">
            <table>
              <caption>Published 1/8 inch increments converted to centimeters</caption>
              <thead>
                <tr>
                  <th>Fraction</th>
                  <th>Decimal inches</th>
                  <th>Centimeters</th>
                  <th>Millimeters</th>
                </tr>
              </thead>
              <tbody>
                {FRACTION_CM_PAGES.map((page) => {
                  const inches = fractionInches(page);
                  const cm = inchesToCm(inches);
                  return (
                    <tr key={fractionLabel(page)}>
                      <td><Link href={fractionCmPath(page.numerator, page.denominator)}>{fractionCmPageLabel(page)}</Link></td>
                      <td>{formatNumber(inches)} in</td>
                      <td>{formatNumber(cm)} cm</td>
                      <td>{formatNumber(cm * 10)} mm</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ),
      },
      {
        heading: "Related fraction tools",
        body: <p>Use the <Link href="/fraction-converters">fraction converters hub</Link>, the <Link href="/inches-to-cm">inches to cm converter</Link>, or the <Link href="/fraction-inch-to-mm-chart">fraction inch to mm chart</Link>.</p>,
      },
    ],
  },
  "Common ruler eighths convert to centimeters by multiplying decimal inches by 2.54. 1/2 inch is exactly 1.27 cm.",
  [
    { question: "How do you convert a fraction of an inch to cm?", answer: "Divide the numerator by the denominator, then multiply by 2.54." },
    { question: "What is 1/2 inch in cm?", answer: "1/2 inch is exactly 1.27 centimeters." },
    { question: "Does this chart replace dedicated fraction pages?", answer: "No. Use the chart to scan common eighths, then open the dedicated page for that fraction." },
  ],
];

const guideEntries: [string, GuideLike, string, FaqItem[]][] = measurementLessons.map((lesson) => {
  const { slug, title, description, converter, sections, answer, faq } = lesson;
  const guide: GuideLike = {
    title,
    description,
    sections: sections.map(([heading, text]) => ({ heading, body: <p>{text}</p> })),
  };
  if (converter) {
    const [defaultFrom, defaultTo, defaultValue, presets] = converter;
    guide.tool = { defaultFrom, defaultTo, defaultValue, presets };
  }
  return [slug, guide, answer, [faq]];
});

const conversionChartsHub: [string, GuideLike, string, FaqItem[]] = [
  "conversion-charts",
  {
    title: "Conversion Charts",
    description: "Browse accessible length, height, fraction, screen, and metric-imperial conversion charts for common reference values.",
    initialValue: 10,
    tool: { defaultFrom: "in", defaultTo: "cm", defaultValue: 10, presets: [1, 10, 25, 100] },
    sections: [
      { heading: "Featured chart groups", body: <p>Use this hub to find height charts, inch-to-mm charts, fraction charts, and broad length conversion tables for everyday measurements.</p> },
      { heading: "Popular chart links", body: <ul>{[...chartEntries.slice(0, 9), fractionInchToCmChart].map(([slug, guide]) => <li key={slug}><Link href={`/${slug}`}>{guide.title}</Link></li>)}</ul> },
      { heading: "Related hubs", body: <p>See also <Link href="/length-converters">length converters</Link>, <Link href="/fraction-converters">fraction converters</Link>, and <Link href="/measurement-guides">measurement guides</Link>.</p> },
    ],
  },
  "Conversion charts collect common length, height, and fraction reference values while custom values stay in calculators.",
  [
    { question: "Are chart pages calculators?", answer: "Charts provide common reference rows and link to calculators for custom values." },
    { question: "Can I convert a value missing from the chart?", answer: "Yes. Open the linked calculator and enter your own measurement." },
  ],
];

const allEntries = [
  ...unitPairEntries,
  ...unitValuePages.map(unitValueGuide),
  ...fractionEntries,
  ...screenEntries,
  ...chartEntries,
  fractionInchToCmChart,
  ...guideEntries,
  conversionChartsHub,
  ...focusedGuideEntries,
] as const;

export const generatedGuides = Object.fromEntries(allEntries.map(([slug, guide]) => [slug, guide])) as Record<string, GuideLike>;
export const generatedGuideDirectAnswers = Object.fromEntries(allEntries.map(([slug, , answer]) => [slug, answer])) as Record<string, string>;
export const generatedGuideFaqs = Object.fromEntries(allEntries.map(([slug, , , faq]) => [slug, faq])) as Record<string, FaqItem[]>;
export const generatedGuideSlugs = allEntries.map(([slug]) => slug);

export function isGeneratedGuideSlug(slug: string) {
  return (generatedGuideSlugs as readonly string[]).includes(slug);
}

if (new Set(generatedGuideSlugs).size !== generatedGuideSlugs.length) {
  throw new Error("Generated guides contain duplicate slugs");
}
