import Link from "next/link";
import { unitValuePages, unitValueResult } from "@/data/page-registry/unit-value-pages";
import { UNIT_PAIR_SYNONYM_REDIRECTS } from "@/data/page-registry/unit-pair-synonyms";
import { cmSlug, cmToInches, formatNumber, inchSlug, inchesToCm } from "@/lib/conversions";
import { conversionFactor, decimalInchesToFraction, formatLength, lengthUnits } from "@/lib/length-units";
import { expansionFractionSlugs } from "@/lib/url-clusters";
import { roundedCmExamples } from "@/lib/measurement-examples";
import styles from "./measurement-references.module.css";

// All reference tables are static. Keep their links in the first response, even without JavaScript.
const converters: Record<string, string> = {
  ...UNIT_PAIR_SYNONYM_REDIRECTS,
  "/inch-to-centimeter": "/inches-to-cm",
  "/centimeter-to-inch": "/cm-to-inches",
  "/mile-to-kilometer": "/miles-to-km",
};

export function converterPath(from: string, to: string) {
  const path = `/${from.toLowerCase()}-to-${to.toLowerCase()}`;
  return converters[path] ?? path;
}

export function ConversionFactors() {
  return (
    <section>
      <h2>Conversion factors by unit</h2>
      <p>Start with one unit in the left column. Read across to find its value in another unit.
        Select a factor to calculate a different amount. Figures show up to six significant digits.</p>
      <div className={`data-table-wrap ${styles.matrix}`} role="region" aria-label="Length conversion factors" tabIndex={0}>
        <table>
          <caption>Multiply your measurement by the factor in the destination column.</caption>
          <thead><tr><th scope="col">From</th>{lengthUnits.map(({ symbol }) => <th key={symbol} scope="col">To {symbol}</th>)}</tr></thead>
          <tbody>
            {lengthUnits.map((from) => (
              <tr key={from.symbol}>
                <th scope="row">1 {from.symbol}</th>
                {lengthUnits.map((to) => {
                  if (from === to) return <td key={to.symbol}>1</td>;
                  const path = converterPath(from.name, to.name);
                  const factor = conversionFactor(from.symbol, to.symbol);
                  const label = factor.toLocaleString("en-US", { maximumSignificantDigits: 6 });
                  return (
                    <td key={to.symbol}>
                      <Link prefetch={false} href={path} aria-label={`${from.name} to ${to.name}, factor ${label}`}>{label}</Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>For example, multiplying 3 yards by 0.9144 gives 2.7432 meters. See the{" "}
        <Link href="/common-length-conversion-formulas">formulas for common lengths</Link> or compare{" "}
        <Link href="/length-conversion-chart">lengths across multiple units</Link>.</p>
    </section>
  );
}

export function MillimeterReference() {
  return (
    <section>
      <h2>Match a metric part to an inch measurement</h2>
      <p>A 6 mm rod is 0.35 mm smaller than a quarter inch. For a close fit, compare the decimal measurements before rounding to a ruler mark.</p>
      <div className={`data-table-wrap ${styles.scroll}`} tabIndex={0} role="region" aria-label="Metric part sizes in inches">
        <table>
          <caption>Select a metric size to check the calculation. Decimal inches show up to six places.</caption>
          <thead><tr><th scope="col">Size</th><th scope="col">Decimal inches</th><th scope="col">Nearest 1/16 in</th></tr></thead>
          <tbody>
            {unitValuePages.filter(({ group }) => group.hub === "/mm-to-inches").map(({ slug, value, group }) => {
              const { text, exact } = unitValueResult(group, value);
              return (
                <tr key={slug}>
                  <td><Link prefetch={false} href={`/${slug}`}>{value} mm</Link></td>
                  <td>{exact ? "" : "≈ "}{text}</td>
                  <td>{decimalInchesToFraction(value / 25.4)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p>Use the <Link href="/mm-to-inches">mm to inches converter</Link> for another size. Check{" "}
        <Link href="/millimeters-to-nearest-sixteenth-inch">how to round to a sixteenth</Link> or{" "}
        <Link href="/inches-to-nearest-millimeter-chart">find the nearest whole millimeter</Link>.</p>
    </section>
  );
}

export function MeterReference() {
  return (
    <section>
      <h2>Reading a metric floor plan in feet</h2>
      <p>Divide centimeters by 100 to get meters. A wall marked 304.8 cm measures exactly 3.048 m, or 10 ft.
        For other lengths, compare the <Link href="/feet-to-meter-chart">feet to meters chart</Link> and the{" "}
        <Link href="/meter-to-feet-chart">meters to feet chart</Link>.</p>
      <div className={`data-table-wrap ${styles.scroll}`} role="region" aria-label="Floor plan dimensions" tabIndex={0}>
        <table>
          <caption>Room and material lengths in metric units and decimal feet</caption>
          <thead><tr><th scope="col">Centimeters</th><th scope="col">Meters</th><th scope="col">Decimal feet</th></tr></thead>
          <tbody>
            {unitValuePages.filter(({ group }) => group.hub === "/meters-to-feet").map(({ value, slug, group }) => {
              const { text, exact } = unitValueResult(group, value);
              return <tr key={slug}><td>{formatLength(value * 100, 1)} cm</td><td><Link prefetch={false} href={`/${slug}`}>{value} m</Link></td><td>{exact ? "" : "≈ "}{text} ft</td></tr>;
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function RulerReference() {
  return (
    <section id="fractional-marks">
      <h2>Fractional inch marks in cm and mm</h2>
      <p>On a ruler with 16 divisions per inch, the third mark is 3/16 inch.
        That equals 0.47625 cm or 4.7625 mm. Select a millimeter value to see the steps.</p>
      <div className={`data-table-wrap ${styles.scroll}`} role="region" tabIndex={0} aria-label="Fractional ruler marks">
        <table>
          <caption>Selected marks, measured from zero</caption>
          <thead><tr><th scope="col">Inch mark</th><th scope="col">Centimeters</th><th scope="col">Millimeters</th></tr></thead>
          <tbody>
            {expansionFractionSlugs.map((slug) => {
              const [, n, d] = slug.split("-");
              const fraction = Number(n) / Number(d);
              return (
                <tr key={slug}>
                  <td>{n}/{d} in</td>
                  <td>{formatLength(fraction * 2.54)} cm</td>
                  <td><Link prefetch={false} href={`/${slug}`}>{formatLength(fraction * 25.4)} mm</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p>Check your ruler for <Link href="/ruler-eighth-inch-markings">eighths</Link>,{" "}
        <Link href="/ruler-sixteenth-inch-markings">sixteenths</Link> or <Link href="/ruler-thirty-second-inch-markings">thirty-seconds</Link>.
        For mixed numbers, see <Link href="/tape-measure-fractions-guide">how to read a tape measure</Link>.</p>
    </section>
  );
}

export function RoundingReference() {
  return (
    <section>
      <h2>How much difference does a whole inch make?</h2>
      <p>At 112 cm, a shelf is about 44.09 inches wide. A 44-inch opening is 2.4 mm too narrow.
        Use the decimal result for clearance and the whole inch for a rough comparison.</p>
      <div className="data-table-wrap">
        <table>
          <caption>Difference between the rounded length and the original measurement</caption>
          <thead><tr><th scope="col">Length</th><th scope="col">Inches</th><th scope="col">Rounded</th><th scope="col">Change</th></tr></thead>
          <tbody>
            {roundedCmExamples.map((cm) => {
              const inches = cmToInches(cm);
              const nearest = Math.round(inches);
              const difference = inchesToCm(nearest) - cm;
              return (
                <tr key={cm}>
                  <td><Link prefetch={false} href={cmSlug(cm)}>{cm} cm</Link></td>
                  <td>≈ {formatNumber(inches, 2)}</td>
                  <td><Link prefetch={false} href={inchSlug(nearest)}>{nearest} in</Link></td>
                  <td>{difference > 0 ? "+" : "−"}{formatNumber(Math.abs(difference) * 10, 1)} mm</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p>For a finer reading, <Link href="/centimeters-to-nearest-sixteenth-inch">convert centimeters to the nearest 1/16 inch</Link>.</p>
    </section>
  );
}
