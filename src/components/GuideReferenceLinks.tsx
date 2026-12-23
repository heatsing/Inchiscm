import Link from "next/link";
import { RulerReference } from "@/components/MeasurementReferences";
import { dimensionText, getDimensionEntry } from "@/data/page-registry/dimension-catalog";
import { dimensionMeasures } from "@/lib/product-dimensions";

const metricExamples = [
  "30x40", "40x60", "50x70", "70x100", "80x120",
  "45x36x20", "55x35x25", "55x40x20", "55x40x23", "56x36x23", "56x45x25",
];

function MetricProductSizes() {
  return (
    <section>
      <h2>Checking a metric listing with an inch tape</h2>
      <p>
        A 55 × 40 × 23 cm case needs about 1.18 inches more depth than a 55 × 40 × 20 cm case.
        Include the wheels and handles when you <Link prefetch={false} href="/luggage-exterior-dimensions-guide">measure the outside of a bag</Link>.
        For a larger case listed in inches, see <Link prefetch={false} href="/dimensions/28x22x14-inches-to-cm">28 × 22 × 14 in converted to cm</Link>.
      </p>
      <div className="data-table-wrap">
        <table>
          <caption>Example listings with each side rounded to the nearest hundredth of an inch</caption>
          <thead><tr><th scope="col">Item</th><th scope="col">Centimeters</th><th scope="col">Inches</th></tr></thead>
          <tbody>
            {metricExamples.map((size) => {
              const row = getDimensionEntry(`${size}-cm-to-inches`);
              if (!row) throw new Error(`Missing metric product reference for ${size}`);
              const measures = dimensionMeasures(row.values, row.direction)!;
              return (
                <tr key={row.slug}>
                  <td>{row.kind}</td>
                  <td><Link href={row.href} prefetch={false}>{dimensionText(row.values)} cm</Link></td>
                  <td>{dimensionText(measures.converted, 2)} in</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p>
        For a large panel, check the <Link prefetch={false} href="/measuring-furniture-for-a-doorway">clear width of the doorway</Link> before delivery.
        If it will slide into a cabinet, leave enough <Link prefetch={false} href="/shelf-clearance-and-product-fit">shelf clearance</Link> to lift it back out.
      </p>
    </section>
  );
}

export function GuideReferenceLinks({ slug }: { slug: string }) {
  switch (slug) {
    case "how-to-convert-inches-to-cm":
      return (
        <>
          <section>
            <h2>Converting a cut list or a package label</h2>
            <p>
              For a 3/8-inch strip, <Link prefetch={false} href="/fractions-to-decimal-inches">convert the fraction to 0.375 inches</Link> first.
              Each strip is 0.9525 cm wide. For ten strips, the total is 9.525 cm.
              To avoid adding up tiny errors, <Link prefetch={false} href="/how-to-round-measurements">round only the final measurement</Link>.
            </p>
            <p>
              For a case or carton, match each side to its label. Compare the worked conversions for
              a <Link prefetch={false} href="/dimensions/22x14x9-inches-to-cm">22 × 14 × 9 in case</Link> and
              a <Link prefetch={false} href="/dimensions/24x16x10-inches-to-cm">24 × 16 × 10 in carton</Link>.
            </p>
          </section>
          <RulerReference />
        </>
      );
    case "inch-vs-cm":
      return (
        <section>
          <h2>Will an inch-size frame hold a metric print?</h2>
          <p>
            A 5 × 7 inch print measures 12.7 × 17.78 cm. A <Link prefetch={false} href="/dimensions/13x18-cm-to-inches">13 × 18 cm print</Link> is
            3 mm wider and 2.2 mm taller. A <Link prefetch={false} href="/dimensions/20x30-cm-to-inches">20 × 30 cm print</Link> is slightly smaller than 8 × 12 inches on both sides.
          </p>
          <p>
            When <Link prefetch={false} href="/metric-vs-imperial-length">comparing metric and US sizes</Link>, use the frame’s actual recess.
            You can <Link prefetch={false} href="/mm-to-cm">convert the recess from mm to cm</Link> or <Link prefetch={false} href="/cm-to-mm">convert the print size from cm to mm</Link> before subtracting.
          </p>
        </section>
      );
    case "how-to-measure-inches-without-a-ruler":
      return (
        <section>
          <h2>Check your estimate before making a cut</h2>
          <p>
            If a package confirms the <Link prefetch={false} href="/envelope-sizes-in-cm-and-inches">envelope size</Link> is 9 × 12 inches,
            use its long edge to mark one foot. A gap at each step can make repeated readings <Link prefetch={false} href="/measurement-accuracy-vs-precision">consistent but inaccurate</Link>.
          </p>
          <p>
            Before cutting, <Link prefetch={false} href="/how-to-read-a-tape-measure">check the span with a tape measure</Link>.
            If the tape has 16 divisions per inch, use the closest tick to <Link prefetch={false} href="/measuring-to-nearest-sixteenth-inch">read to the nearest 1/16 inch</Link>.
          </p>
        </section>
      );
    case "how-big-is-10-inches":
      return (
        <section>
          <h2>Which edge measures 10 inches?</h2>
          <p>
            On an <Link prefetch={false} href="/dimensions/8x10-inches-to-cm">8 × 10 inch photo</Link>, it’s the long edge.
            On a <Link prefetch={false} href="/dimensions/22x18x10-inches-to-cm">22 × 18 × 10 inch case</Link>, it’s the shortest side.
          </p>
          <p>
            For a 10-inch tablet, measure corner to corner across the lit display.
            Use the <Link prefetch={false} href="/tablet-screen-size-calculator">tablet screen calculator</Link> for its width and height.
            To buy a sleeve, check <Link prefetch={false} href="/screen-panel-vs-bezel-size">how much width the bezel adds</Link> too.
          </p>
        </section>
      );
    case "how-big-is-15-inches":
      return (
        <section>
          <h2>Will a 15-inch laptop fit in a 40 cm box?</h2>
          <p>
            A <Link prefetch={false} href="/laptop-screen-size-calculator">15-inch display</Link> can have different widths depending on
            whether the panel is <Link prefetch={false} href="/16-9-vs-16-10-screen-size">16:9 or 16:10</Link>.
            Measure the closed laptop across its outer edges.
          </p>
          <p>
            A <Link prefetch={false} href="/dimensions/40x30x15-cm-to-inches">40 × 30 × 15 cm box</Link> and
            a <Link prefetch={false} href="/dimensions/40x30x20-cm-to-inches">40 × 30 × 20 cm box</Link> have the same footprint.
            The deeper box adds 5 cm of height and leaves the length unchanged.
            Use the inside dimensions to <Link prefetch={false} href="/packing-clearance-for-a-box">check the space left for padding</Link>.
          </p>
        </section>
      );
    case "common-product-dimensions-in-cm":
      return <MetricProductSizes />;
    case "screen-size-vs-width-height":
      return (
        <section>
          <h2>Which screen measurements do you have?</h2>
          <ul>
            <li>
              <strong>Two sides.</strong> <Link prefetch={false} href="/how-to-measure-screen-size">Measure the visible panel</Link>.
              A 40 × 30 cm screen has a <Link prefetch={false} href="/diagonal-screen-calculator">50 cm diagonal</Link> and <Link prefetch={false} href="/screen-area-from-width-and-height">1,200 cm² of display area</Link>.
            </li>
            <li>
              <strong>Diagonal and aspect ratio.</strong> For a 27-inch 16:9 display, the <Link prefetch={false} href="/screen-width-calculator">width is about 59.77 cm</Link> and the <Link prefetch={false} href="/screen-height-calculator">height is about 33.62 cm</Link>.
              Changing the ratio also changes the <Link prefetch={false} href="/screen-area-from-diagonal">area at the same diagonal</Link>.
            </li>
          </ul>
        </section>
      );
    case "height-conversion-guide":
      return (
        <section>
          <h2>Entering height on a form</h2>
          <p>
            If the form asks for total inches, <Link prefetch={false} href="/feet-to-inches">convert 5 feet to 60 inches</Link> and add 8.
            If it asks for meters, first <Link prefetch={false} href="/how-to-convert-feet-and-inches-to-cm">convert 5 ft 8 in to 172.72 cm</Link>,
            then <Link prefetch={false} href="/cm-to-meters">divide by 100</Link> to get 1.7272 m.
          </p>
          <p>
            For a list of heights, use the <Link prefetch={false} href="/feet-and-inches-to-cm-chart">feet and inches to cm chart</Link> or
            the <Link prefetch={false} href="/cm-to-feet-and-inches-chart">cm to feet and inches chart</Link>.
            When <Link prefetch={false} href="/how-to-convert-cm-to-feet-and-inches">converting back to feet and inches</Link>, round the remaining inches last.
          </p>
        </section>
      );
    default:
      return null;
  }
}
