import Link from "next/link";
import { unitValuePages } from "@/data/page-registry/unit-value-pages";
import { cmSlug, formatNumber, inchSlug } from "@/lib/conversions";
import { FRACTION_CM_PAGES, fractionCmPath, fractionLabel } from "@/lib/fraction-cm";
import { expansionFractionSlugs } from "@/lib/url-clusters";
import styles from "./measurement-references.module.css";

const marks = expansionFractionSlugs.map((slug) => {
  const [, numerator, denominator] = slug.split("-");
  const inches = Number(numerator) / Number(denominator);
  return { slug, label: `${numerator}/${denominator}`, inches, mm: inches * 25.4 };
});

function change(mm: number) {
  const value = formatNumber(Math.abs(mm), 6);
  return value === "0" ? "Exact" : `${mm < 0 ? "−" : "+"}${value} mm`;
}

function RulerMarks({ rounding }: { rounding: boolean }) {
  const title = rounding ? "How much does rounding to a whole millimeter change a cut?" : "Where does each mark fall within one inch?";
  return (
    <section>
      <h2>{title}</h2>
      {rounding ? (
        <p>Rounding 1/8 inch to 3 mm shortens a cut by 0.175 mm. A plus sign means the rounded cut is longer.</p>
      ) : (
        <p>Count from zero on a ruler with 64 divisions per inch. Mark 8 is one eighth of an inch.
          A coarser ruler may only show <Link href="/ruler-eighth-inch-markings">eighths</Link>,{" "}
          <Link href="/ruler-sixteenth-inch-markings">sixteenths</Link> or <Link href="/ruler-thirty-second-inch-markings">thirty-seconds</Link>.</p>
      )}
      <div className={`data-table-wrap ${styles.scroll}`} tabIndex={0} role="region" aria-label={title}>
        <table>
          <caption>{rounding ? "Whole millimeters compared with the exact length" : "Selected ticks on a 64-division scale"}</caption>
          <thead><tr>
            <th scope="col">{rounding ? "Inches" : "Tick"}</th>
            <th scope="col">{rounding ? "Exact" : "Inches"}</th>
            <th scope="col">{rounding ? "Rounded" : "Decimal inches"}</th>
            <th scope="col">{rounding ? "Change" : "Metric length"}</th>
          </tr></thead>
          <tbody>
            {marks.map(({ slug, label, inches, mm }) => {
              const metric = <Link prefetch={false} href={`/${slug}`} aria-label={`${label} inch in millimeters`}>{formatNumber(mm, 6)} mm</Link>;
              return rounding ? (
                <tr key={slug}><td>{label}</td><td>{metric}</td><td>{Math.round(mm)} mm</td><td>{change(Math.round(mm) - mm)}</td></tr>
              ) : (
                <tr key={slug}><td>{inches * 64}</td><td>{label}</td><td>{inches}</td><td>{metric}</td></tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const metricParts = unitValuePages.filter(({ group }) => group.hub === "/mm-to-inches");
const inchParts = unitValuePages.filter(({ group }) => group.hub === "/inches-to-mm");

// Compare each part with the next opening on the same scale.
function clearanceRows(path: string) {
  for (const metric of [true, false]) {
    const openings = metric ? [1, 2.54, 3, 6, 7, 8, 10] : [2, 3.5, 5, 7, 10, 18, 48];
    const index = openings.findIndex((n) => (metric ? cmSlug(n) : inchSlug(n)) === path);
    if (index < 0) continue;
    const width = openings[index];
    const scale = metric ? 10 : 1;
    const lower = (openings[index - 1] ?? 0) * scale;
    const rows = (metric ? metricParts : inchParts).filter(({ value }) => value > lower && value <= width * scale);
    return { rows, metric, opening: `${width} ${metric ? "cm" : "in"}`, widthMm: width * (metric ? 10 : 25.4) };
  }
}

function Parts({ path }: { path: string }) {
  const comparison = clearanceRows(path);
  const metric = comparison?.metric ?? path === "/cm-to-inch-chart";
  const rows = comparison?.rows ?? (metric ? metricParts : inchParts);
  const heading = comparison ? `Clearance in a ${comparison.opening} opening`
    : metric ? "When the drawing uses millimeters" : "Transferring inch marks to a metric cut list";
  return (
    <section>
      <h2>{heading}</h2>
      {comparison ? (
        <p>With flat, straight sides, a {comparison.opening} opening gives you {formatNumber(comparison.widthMm)} mm of space.
          Divide the gap by two for a centered part. Zero leaves no room for movement.</p>
      ) : metric ? (
        <p>Divide millimeters by 10 before looking up centimeters. For a 25 mm strap, the width is 2.5 cm,
          which is 0.4 mm short of one inch. See the <Link href="/mm-to-inch-chart">millimeter to inch chart</Link> for other sizes.</p>
      ) : (
        <p>A 1.25-inch strip measures 31.75 mm. If a cut list calls for the <Link href="/inches-to-nearest-millimeter-chart">nearest whole millimeter</Link>,
          record 32 mm. For longer cuts, use the <Link href="/inch-to-mm-chart">inch to millimeter chart</Link>.</p>
      )}
      <div className={`data-table-wrap ${styles.scroll}`} role="region" aria-label={heading} tabIndex={0}>
        <table>
          <caption>{comparison ? "Total space left after fitting one part" : "Equivalent lengths for common parts"}</caption>
          <thead><tr>
            <th scope="col">Part width</th><th scope="col">{metric ? "Inches (approx.)" : "Millimeters"}</th>
            <th scope="col">{comparison ? "Gap" : "Centimeters"}</th>
          </tr></thead>
          <tbody>
            {rows.map(({ value, slug }) => {
              const mm = metric ? value : value * 25.4;
              return (
                <tr key={slug}>
                  <td><Link href={`/${slug}`} prefetch={false}>{value} {metric ? "mm" : "in"}</Link></td>
                  <td>{formatNumber(metric ? mm / 25.4 : mm)}</td>
                  <td>{comparison ? `${formatNumber(comparison.widthMm - mm)} mm` : formatNumber(mm / 10)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Eighths({ remaining }: { remaining: boolean }) {
  return (
    <section>
      <h2>{remaining ? "Trimming a one-inch strip" : "Read eighths of an inch in centimeters"}</h2>
      <p>{remaining ? "Start with a strip 2.54 cm wide. Subtract the trimmed edge to find the width left before allowing for blade thickness."
        : "Each step of one eighth adds 0.3175 cm. Count three steps to reach 0.9525 cm."}</p>
      <div className="data-table-wrap">
        <table>
          <caption>{remaining ? "Width after a straight trim along one edge" : "Seven marks between zero and one inch"}</caption>
          <thead><tr>
            <th scope="col">{remaining ? "Trim" : "Mark"}</th><th scope="col">Centimeters</th>
            <th scope="col">{remaining ? "Width left" : "Decimal inches"}</th>
          </tr></thead>
          <tbody>
            {FRACTION_CM_PAGES.map((spec) => {
              const inches = spec.numerator / spec.denominator;
              const href = fractionCmPath(spec.numerator, spec.denominator);
              return <tr key={href}>
                <td><Link href={href} prefetch={false}>{fractionLabel(spec)} in</Link></td>
                <td>{formatNumber(inches * 2.54)}</td>
                <td>{remaining ? `${formatNumber((1 - inches) * 2.54)} cm` : inches}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function PrecisionReading({ path }: { path: string }) {
  switch (path) {
    case "/1-inch-in-cm":
      return <RulerMarks rounding={false} />;
    case "/inches-to-mm":
      return <RulerMarks rounding />;
    case "/inch-to-cm-chart":
    case "/cm-to-inch-chart":
      return <Parts path={path} />;
    case "/inch-vs-cm":
      return (
        <>
          <Eighths remaining={false} />
          <p>On a ruler, compare the spacing of <Link href="/ruler-eighth-inch-markings">eighths</Link>,{" "}
            <Link href="/ruler-sixteenth-inch-markings">sixteenths</Link> and <Link href="/ruler-thirty-second-inch-markings">thirty-seconds</Link>.
            To write a tick mark as a number, <Link href="/fractions-to-decimal-inches">divide the numerator by the denominator</Link>.</p>
        </>
      );
    case "/2-54-cm-in-inches":
      return <><Parts path={path} /><Eighths remaining /></>;
    case "/how-to-measure-inches-without-a-ruler":
      return (
        <p>Once you have a measuring tool, <Link href="/how-to-read-a-ruler">align its zero mark</Link> with the edge and check the next full inch.
          Use the <Link href="/tape-measure-fractions-guide">tape measure fraction guide</Link> to identify the last tick and{" "}
          <Link href="/fractions-to-decimal-inches">write the fraction as a decimal</Link> before comparing it with your estimate.</p>
      );
    case "/1-5-inches-in-cm":
      return (
        <p>To mark 1.5 inches, find 1 inch and advance eight sixteenths.
          The <Link href="/tape-measure-fractions-guide">half-inch line on a tape</Link> is midway between 1 and 2.
          See <Link href="/how-to-convert-decimal-inches-to-fractions">how decimal places become ruler marks</Link> or{" "}
          <Link href="/decimal-inches-to-fractions">convert another decimal to a fraction</Link>.</p>
      );
    case "/4-5-inches-in-cm":
      return (
        <p>Two strips measuring 2.25 inches each span 4.5 inches.
          When <Link href="/adding-fractional-inches">adding the two quarter inches</Link>, keep the half inch in the result.
          To <Link href="/subtracting-fractional-inches">subtract a 1/8-inch trim</Link>, write the half as 4/8.
          The result is 4 3/8 inches, or 4.375 in the <Link href="/decimal-inches-to-fractions">decimal-to-fraction calculator</Link>.</p>
      );
    case "/common-product-dimensions-in-cm":
      return (
        <p>For <Link href="/inch-fractions-for-product-dimensions">a product listed in fractional inches</Link>, a pair of 3/8-inch panels adds 3/4 inch.{" "}
          <Link href="/adding-fractional-inches">Add the panel thicknesses</Link> first, then{" "}
          <Link href="/subtracting-fractional-inches">subtract them from the outside width</Link> for the usable opening.
          Check <Link href="/how-to-read-a-tape-measure">where the tape starts</Link> before measuring inside the opening.</p>
      );
    case "/how-big-is-10-inches":
      return (
        <p>A 10-inch edge measures 254 mm. Use the <Link href="/inch-to-mm-chart">inch to mm chart</Link> to compare shorter edges.
          For <Link href="/inch-fractions-for-product-dimensions">a fractional product size</Link>, check{" "}
          <Link href="/how-to-convert-decimal-inches-to-fractions">which fraction matches the decimal</Link> before{" "}
          <Link href="/measuring-to-nearest-sixteenth-inch">measuring to the nearest sixteenth</Link>.</p>
      );
    case "/how-big-is-15-inches":
      return (
        <p>To check 15 inches with a 12-inch ruler, mark the first 12 inches and <Link href="/how-to-read-a-ruler">line up zero</Link> at that mark for the last 3.
          For a single reading, <Link href="/how-to-read-a-tape-measure">use a tape measure</Link> and{" "}
          <Link href="/measuring-to-nearest-sixteenth-inch">read the nearest sixteenth</Link> at the far edge.</p>
      );
    case "/1-cm-in-inches":
      return (
        <>
          <Parts path={path} />
          <p>One centimeter is 10 mm. Either <Link href="/centimeters-to-nearest-sixteenth-inch">round the cm value to a ruler mark</Link> or{" "}
            <Link href="/millimeters-to-nearest-sixteenth-inch">start from 10 mm</Link>. Both give 3/8 inch to the nearest sixteenth.</p>
        </>
      );
    case "/3-cm-in-inches":
      return (
        <>
          <Parts path={path} />
          <p>The <Link href="/mm-to-inch-chart">millimeter chart</Link> puts 30 mm at about 1.1811 inches.
            On a tape, <Link href="/millimeters-to-nearest-sixteenth-inch">30 mm</Link> and{" "}
            <Link href="/centimeters-to-nearest-sixteenth-inch">3 cm</Link> both round to 1 3/16 inches.
            The <Link href="/inches-to-nearest-millimeter-chart">nearest whole millimeter</Link> for that tick is 30 mm.</p>
        </>
      );
    default:
      return clearanceRows(path) ? <Parts path={path} /> : null;
  }
}
