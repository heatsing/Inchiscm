import Link from "next/link";
import type { ReactNode } from "react";
import { cmSlug, inchSlug } from "@/lib/conversions";
import { dimensionText, getDimensionEntry } from "@/data/page-registry/dimension-catalog";

function guide(href: string, label: string) {
  return <Link href={href} prefetch={false}>{label}</Link>;
}

function size(slug: string) {
  const entry = getDimensionEntry(slug);
  if (!entry) throw new Error(`Missing size example: ${slug}`);
  return guide(entry.href, `${dimensionText(entry.values)} ${entry.from}`);
}

// Each comparison belongs on both measurements involved in the decision.
type Comparison = { paths: [string, string]; heading: string; body: ReactNode };

const comparisons: Comparison[] = [
  {
    paths: [inchSlug(10), inchSlug(10.5)],
    heading: "How much taller is a 10.5-inch tablet?",
    body: <>
      At {guide("/4-3-screen-size-calculator", "4:3")}, a 10-inch landscape display measures 8 × 6 inches.
      The 10.5-inch version is 8.4 × 6.3 inches. For a different {guide("/tablet-screen-size-calculator", "tablet size")},
      calculate the {guide("/screen-width-calculator", "visible width")} and {guide("/screen-height-calculator", "visible height")}.
      If you already have both sides, {guide("/diagonal-screen-calculator", "find the diagonal")} instead.
    </>,
  },
  {
    paths: [inchSlug(11), inchSlug(11.5)],
    heading: "Comparing the usable display area",
    body: <>
      {guide("/how-to-measure-screen-size", "Measure across the lit screen")} and leave the {guide("/screen-panel-vs-bezel-size", "bezel")} out.
      At the same aspect ratio, an 11.5-inch screen has about 9.3% more area than an 11-inch one.
      Check the {guide("/screen-dimensions-calculator", "panel dimensions")} or calculate the area
      from {guide("/screen-area-from-diagonal", "the diagonal")} or {guide("/screen-area-from-width-and-height", "the two sides")}.
    </>,
  },
  {
    paths: [inchSlug(13.3), inchSlug(14)],
    heading: "Will a 14-inch laptop fit a 13.3-inch sleeve?",
    body: <>
      The diagonal increases by 1.778 cm. The width change depends on the {guide("/16-9-vs-16-10-screen-size", "display ratio")}.
      Compare the {guide("/14-inch-laptop-screen-dimensions", "14-inch panel")} with the smaller screen
      in the {guide("/laptop-screen-size-calculator", "laptop calculator")}. For the sleeve, measure
      the {guide("/laptop-screen-vs-laptop-body-size", "outside of the closed laptop")}.
    </>,
  },
  {
    paths: [inchSlug(16), inchSlug(17.3)],
    heading: "Which laptop has the taller screen?",
    body: <>
      A 16-inch {guide("/2560x1600-aspect-ratio-explained", "2560 × 1600 display")} measures about 8.48 inches tall.
      A 17.3-inch 16:9 screen measures about 8.48 inches tall too.
      Compare {guide("/16-inch-laptop-screen-dimensions", "16-inch laptops")} using the {guide("/16-10-screen-size-calculator", "16:10 calculator")}.
      For another resolution, {guide("/screen-aspect-ratio-calculator", "find its aspect ratio")} or
      use the {guide("/screen-resolution-aspect-ratio-chart", "resolution chart")}.
    </>,
  },
  {
    paths: [inchSlug(23), inchSlug(26)],
    heading: "How screen size affects pixel density",
    body: <>
      At 1920 × 1080, a 23-inch {guide("/16-9-screen-size-calculator", "16:9 screen")} has about 96 pixels per inch,
      compared with 85 on a 26-inch screen. Use the {guide("/ppi-calculator", "PPI calculator")} to change
      the diagonal or {guide("/resolution-to-ppi-calculator", "compare resolutions")} at one size.
    </>,
  },
  {
    paths: [inchSlug(24), inchSlug(27)],
    heading: "Moving from a 24-inch to a 27-inch monitor",
    body: <>
      At 16:9, the {guide("/27-inch-monitor-dimensions", "27-inch panel")} needs about 6.64 cm more horizontal space.
      {guide("/24-vs-27-inch-monitor-dimensions", "Compare the two monitors")} or look up
      the {guide("/monitor-width-by-screen-size", "screen width")} and {guide("/monitor-height-by-screen-size", "screen height")}
      for each diagonal in the {guide("/monitor-size-comparison-chart", "monitor chart")}.
    </>,
  },
  {
    paths: [inchSlug(32), cmSlug(68)],
    heading: "Will a 32-inch panel fit a 68 cm opening?",
    body: <>
      A {guide("/32-inch-monitor-dimensions", "32-inch 16:9 screen")} is about 70.84 cm wide before the frame.
      {guide("/27-vs-32-inch-monitor-dimensions", "A 27-inch alternative")} gives more room.
      Check the {guide("/monitor-dimensions-calculator", "panel measurements")} again if you plan
      to {guide("/portrait-monitor-dimensions", "rotate it vertically")} or {guide("/dual-monitor-desk-space", "add a second display")}.
    </>,
  },
  {
    paths: [inchSlug(34), inchSlug(35)],
    heading: "Checking an ultrawide monitor against a shelf",
    body: <>
      A nominal {guide("/21-9-screen-size-calculator", "21:9 screen")} at 34 inches is about 31.25 inches wide.
      At 35 inches it grows to about 32.17 inches. For a {guide("/3440x1440-aspect-ratio-explained", "3440 × 1440 panel")},
      use its precise pixel ratio in the {guide("/ultrawide-screen-dimensions-calculator", "ultrawide calculator")}.
      Compare {guide("/16-9-vs-21-9-screen-size", "standard and wide panels")} using a {guide("/32-vs-34-inch-ultrawide-dimensions", "32-inch vs. 34-inch example")}.
    </>,
  },
  {
    paths: [inchSlug(55), inchSlug(65)],
    heading: "Replacing a 55-inch TV with a 65-inch TV",
    body: <>
      A {guide("/65-inch-tv-dimensions", "65-inch 16:9 TV")} adds about 22.14 cm of panel width and 12.45 cm of height.
      Use the {guide("/tv-dimensions-calculator", "TV calculator")} or compare the {guide("/tv-width-by-screen-size", "width chart")}
      and {guide("/tv-height-by-screen-size", "height chart")}. Add room for the housing and stand.
    </>,
  },
  {
    paths: [inchSlug(90), inchSlug(95)],
    heading: "Choosing a screen for a 90–95 inch wall",
    body: <>
      The image on a {guide("/100-inch-projector-screen-dimensions", "100-inch 16:9 screen")} spans about 87.16 inches.
      A {guide("/120-inch-projector-screen-dimensions", "120-inch version")} needs about 104.59 inches.
      Check the {guide("/projector-screen-width-and-height", "image width and height")} with
      the {guide("/projector-screen-size-calculator", "projector calculator")} and allow for the frame.
    </>,
  },
  {
    paths: [inchSlug(8.5), cmSlug(21)],
    heading: "US Letter and A4 paper widths",
    body: <>
      US Letter paper is 8.5 inches wide. An {guide("/a4-paper-size-in-inches-and-cm", "A4 sheet")} is 21 cm wide,
      a difference of 5.9 mm. A4 is taller, so check both sides against the {guide("/envelope-sizes-in-cm-and-inches", "envelope dimensions")}.
    </>,
  },
  {
    paths: [cmSlug(25.4), cmSlug(26)],
    heading: "Centering an 8 × 10 print",
    body: <>
      The long side of an {size("8x10-inches-to-cm")} print measures 25.4 cm. A 26 cm opening leaves 3 mm at each end.
      Compare {guide("/photo-print-sizes-in-cm", "photo sizes")} and {guide("/photo-aspect-ratio-and-print-size", "cropping ratios")}
      before choosing a {guide("/picture-mat-border-size", "mat border")}.
    </>,
  },
  {
    paths: [cmSlug(13), cmSlug(18)],
    heading: "Fitting a metric photo in a frame",
    body: <>
      A {size("13x18-cm-to-inches")} photo exceeds 5 × 7 inches by 3 mm in width and 2.2 mm in height.
      {guide("/how-to-measure-a-picture-frame", "Measure the recess")} before comparing {guide("/picture-frame-sizes-in-cm", "frame sizes")}.
    </>,
  },
  {
    paths: [inchSlug(12), inchSlug(18)],
    heading: "Matching a poster to a metric frame",
    body: <>
      A {size("12x18-inches-to-cm")} poster measures 30.48 × 45.72 cm.
      That is 4.8 mm wider than a {size("30x40-cm-to-inches")} insert and 57.2 mm taller.
      Check {guide("/poster-sizes-in-cm", "other poster sizes")} before trimming the edges.
    </>,
  },
  {
    paths: [cmSlug(30), cmSlug(40)],
    heading: "Scaling a print without changing the crop",
    body: <>
      Doubling the sides of a {size("20x30-cm-to-inches")} print gives {size("40x60-cm-to-inches")}.
      The aspect ratio stays at 2:3 and the area quadruples. For a wrapped print, allow extra material
      around the {guide("/canvas-print-sizes-in-cm", "canvas face")}.
    </>,
  },
  {
    paths: [cmSlug(70), cmSlug(100)],
    heading: "Hanging a print in a 100 cm space",
    body: <>
      A {size("50x70-cm-to-inches")} poster hung vertically leaves 15 cm above and below when centered.
      A {size("70x100-cm-to-inches")} poster uses the entire height before framing.
    </>,
  },
  {
    paths: [cmSlug(80), cmSlug(82)],
    heading: "Can an 80 cm panel pass through an 82 cm doorway?",
    body: <>
      A bare {size("80x120-cm-to-inches")} panel carried upright and centered leaves just 1 cm on each side.
      {guide("/measuring-furniture-for-a-doorway", "Measure the clear opening")} with the door open and include the packaging.
    </>,
  },
  {
    paths: [cmSlug(24), cmSlug(22)],
    heading: "Will an 8-inch carton clear the shelf?",
    body: <>
      Both the {size("16x12x8-inches-to-cm")} and {size("18x14x8-inches-to-cm")} cartons are 20.32 cm tall if the last side is the outside height.
      A 24 cm gap leaves 3.68 cm and a 22 cm gap leaves 1.68 cm of {guide("/shelf-clearance-and-product-fit", "shelf clearance")}.
    </>,
  },
  {
    paths: [inchSlug(22), inchSlug(28)],
    heading: "Comparing the outside dimensions of travel cases",
    body: <>
      A {size("22x14x9-inches-to-cm")} case and a {size("22x18x10-inches-to-cm")} case have the same longest side.
      On a {size("28x22x14-inches-to-cm")} case, 22 inches is the middle dimension.
      {guide("/luggage-exterior-dimensions-guide", "Include wheels and handles")} in each measurement.
    </>,
  },
  {
    paths: [cmSlug(41), cmSlug(42)],
    heading: "How much space does a 16-inch box need?",
    body: <>
      The middle side of a {size("24x16x10-inches-to-cm")} carton measures 40.64 cm.
      It leaves 3.6 mm across a 41 cm opening or 13.6 mm across a 42 cm opening.
      Check {guide("/how-to-read-box-dimensions", "the side labels")} and {guide("/box-interior-vs-exterior-dimensions", "which edges were measured")}
      when reading the {guide("/shipping-box-size-chart", "box chart")}.
    </>,
  },
  {
    paths: [cmSlug(15), cmSlug(19)],
    heading: "Packing a 15 cm item with padding",
    body: <>
      Adding 2 cm of padding at each end brings the depth to 19 cm.
      A {size("40x30x15-cm-to-inches")} carton is too shallow. For a {size("40x30x20-cm-to-inches")} carton,
      {guide("/how-to-measure-a-box-for-shipping", "measure inside the box")} to confirm the {guide("/packing-clearance-for-a-box", "packing clearance")}.
    </>,
  },
  {
    paths: [cmSlug(36), cmSlug(45)],
    heading: "Matching the width of a travel bag",
    body: <>
      The {size("45x36x20-cm-to-inches")} and {size("56x36x23-cm-to-inches")} bags both measure 36 cm across the middle side.
      The {size("56x45x25-cm-to-inches")} bag needs another 9 cm in that direction.
    </>,
  },
  {
    paths: [cmSlug(35), cmSlug(23)],
    heading: "Comparing bags with the same 55 cm length",
    body: <>
      A {size("55x35x25-cm-to-inches")} case is 5 cm narrower than the {size("55x40x20-cm-to-inches")} and {size("55x40x23-cm-to-inches")} versions.
      Follow the {guide("/length-width-height-order", "order of the dimensions")} and {guide("/how-to-measure-product-dimensions", "measure each side")} separately.
    </>,
  },
  {
    paths: [inchSlug(48), inchSlug(60)],
    heading: "Planning desk space",
    body: <>
      Moving from a 48-inch desk to a 60-inch desk adds 30.48 cm of width.
      Compare the {guide("/desk-dimensions-in-cm-and-inches", "desk dimensions")} with the usable wall space after allowing for trim.
    </>,
  },
];

export function SizeReading({ path }: { path: string }) {
  const example = comparisons.find(({ paths }) => paths.includes(path));
  if (!example) return null;
  return (
    <section>
      <h2>{example.heading}</h2>
      <p>{example.body}</p>
    </section>
  );
}
