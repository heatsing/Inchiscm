import Link from "next/link";
import {
  cmSlug, formatNumber, heightSlug, heights, inchSlug, inchesToCm,
  isIndexedInchValue, wholeCentimeterValues,
} from "@/lib/conversions";

// Compare whole centimeter marks on either side of a measurement. At four feet
// the height guides take over from the shorter inch measurements.
const metricWindows = new Map<string, number>();
for (let inches = 41; inches < 48; inches++) metricWindows.set(inchSlug(inches), inches);
for (const { feet, inches } of heights) {
  const total = feet * 12 + inches;
  if (total >= 48 && total <= 78) metricWindows.set(heightSlug(feet, inches), total);
}

function MetricWindow({ total }: { total: number }) {
  const exact = inchesToCm(total);
  const lower = inchesToCm(total - 1);
  const upper = inchesToCm(total + 1);
  const marks = wholeCentimeterValues.filter((cm) => cm > lower && cm < upper);
  return (
    <section>
      <h2>Whole centimeter marks near {total} inches</h2>
      <p>The closest whole mark to {formatNumber(exact)} cm is {Math.round(exact)} cm.
        Check how far each mark falls above or below the exact measurement.</p>
      <div className="data-table-wrap">
        <table>
          <caption>Centimeter readings within one inch of {formatNumber(exact)} cm</caption>
          <thead><tr><th scope="col">Mark</th><th scope="col">Difference</th></tr></thead>
          <tbody>
            {marks.map((cm) => (
              <tr key={cm}>
                <td><Link href={cmSlug(cm)} prefetch={false}>{cm} cm</Link></td>
                <td>{cm === exact ? "Exact match" : `${formatNumber(Math.abs(cm - exact) * 10, 1)} mm ${cm > exact ? "above" : "below"}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// A one-inch adjustment at the short and tall ends of the feet-and-inches chart.
const adjacentHeights = new Map<string, number>();
for (let total = 35; total <= 97; total++) {
  if (total <= 43 || total >= 89) adjacentHeights.set(inchSlug(total), total);
}

function HeightMark({ total }: { total: number }) {
  const feet = Math.floor(total / 12);
  const inches = total % 12;
  if (!heights.some((height) => height.feet === feet && height.inches === inches)) {
    return <>{feet} ft {inches} in ({formatNumber(inchesToCm(total))} cm)</>;
  }
  return (
    <Link href={heightSlug(feet, inches)} prefetch={false}>
      {feet} ft{inches ? ` ${inches} in` : ""} ({formatNumber(inchesToCm(total))} cm)
    </Link>
  );
}

// Piece length and count, measured edge to edge before adding any gaps.
const repeats = new Map([
  [22, 5], [55, 2], [24, 5], [40, 3], [12.5, 10], [5, 25], [65, 2], [13, 10],
  [35, 4], [28, 5], [75, 2], [15, 10], [90, 2], [18, 10], [50, 4], [20, 10],
  [80, 3], [48, 5], [60, 5], [12, 25],
].map(([width, count]) => [inchSlug(width), { width, count }] as const));

export function NearbyMeasurements({ path }: { path: string }) {
  const metric = metricWindows.get(path);
  const imperial = adjacentHeights.get(path);
  const repeat = repeats.get(path);
  const strip = path === inchSlug(7) || path === inchSlug(7.5);
  if (!metric && !imperial && !repeat && !strip) return null;
  return (
    <>
      {metric && <MetricWindow total={metric} />}
      {imperial && (
        <p>
          Adjusting a {imperial}-inch length by one inch? The shorter mark is <HeightMark total={imperial - 1} />.
          The longer mark is <HeightMark total={imperial + 1} />.
        </p>
      )}
      {repeat && isIndexedInchValue(repeat.width * repeat.count) && (
        <p>
          Place {repeat.count} pieces measuring {repeat.width} inches each end to end with no gaps.
          Together they span <Link href={inchSlug(repeat.width * repeat.count)} prefetch={false}>
            {repeat.width * repeat.count} inches ({formatNumber(inchesToCm(repeat.width * repeat.count))} cm)
          </Link>.
        </p>
      )}
      {strip && (
        <p>
          A <Link href={inchSlug(6.125)} prefetch={false}>6 1/8-inch strip</Link> leaves
          {" "}{path === inchSlug(7) ? "7/8 inch in a 7-inch opening" : "1 3/8 inches in a 7 1/2-inch opening"}.
        </p>
      )}
    </>
  );
}
