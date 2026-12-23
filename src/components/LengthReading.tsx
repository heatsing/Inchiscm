import Link from "next/link";
import { unitValuePages, unitValueResult } from "@/data/page-registry/unit-value-pages";
import { convertLength, lengthUnits, type LengthUnit } from "@/lib/length-units";
import { converterPath } from "@/components/MeasurementReferences";
import styles from "./measurement-references.module.css";

// A different worked example in each direction, using the unit of the current lesson.
const lessons: Record<string, [LengthUnit, number, string]> = {
  "/inches-to-cm": ["in", 12, "A 12-inch ruler spans one foot. For a scale drawing, keep the same units on both sides of the scale."],
  "/cm-to-inches": ["cm", 100, "Use a meter stick as a reference. Its 100 cm scale is a little longer than a yard."],
  "/inches-to-mm": ["mm", 25.4, "A 25.4 mm calibration mark on a drawing should measure one inch when printed at full size."],
  "/feet-to-cm": ["ft", 10, "A 10-foot room is 3.048 meters across. Rounding that down to 3 meters loses 48 mm."],
  "/height-converter": ["m", 1.8, "A height of 1.8 meters equals 180 cm. For decimal feet, multiply the fractional part by 12 to find the remaining inches."],
  "/how-to-convert-inches-to-cm": ["yd", 2, "A two-yard cut of fabric measures 72 inches. Multiplying by 2.54 gives 182.88 cm before trimming."],
  "/inch-vs-cm": ["km", 1, "At a scale of 1 to 100,000, one centimeter on a map represents one kilometer on the ground. An inch on that map represents 2.54 kilometers."],
  "/how-to-measure-inches-without-a-ruler": ["mi", 1, "To estimate inches per step, divide the length of a measured route in inches by your step count. For a one-mile route and 2,000 steps, that gives 31.68 inches per step."],
};
const display = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 7 });

function UnitLesson({ path }: { path: string }) {
  const lesson = lessons[path];
  if (!lesson) return null;
  const [unit, amount, example] = lesson;
  const base = lengthUnits.find((u) => u.symbol === unit)!;
  return (
    <section>
      <h2>How long is {amount} {unit} in other units?</h2>
      <p>{example}</p>
      <div className={`data-table-wrap ${styles.matrix}`}>
        <table>
          <caption>Choose a result to change the input. Values are shown to seven significant digits or fewer.</caption>
          <thead><tr><th scope="col">Unit</th><th scope="col">From {amount} {unit}</th><th scope="col">Reverse calculation</th></tr></thead>
          <tbody>
            {lengthUnits.filter((other) => other !== base).map((other) => (
              <tr key={other.symbol}>
                <th scope="row">{other.name}</th>
                <td><Link prefetch={false} href={converterPath(base.name, other.name)}>{amount} {unit} → {display.format(convertLength(amount, unit, other.symbol))} {other.symbol}</Link></td>
                <td><Link prefetch={false} href={converterPath(other.name, base.name)}>1 {other.symbol} → {display.format(convertLength(1, other.symbol, unit))} {unit}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function LongerLengths({ path }: { path: string }) {
  const inches = path === "/inch-to-cm-chart";
  const cm = path === "/cm-to-inch-chart";
  const room = path === "/common-product-dimensions-in-cm";
  const distance = path === "/how-to-measure-inches-without-a-ruler";
  if (!(inches || cm || room || distance)) return null;
  const rows = unitValuePages.filter(({ group, value }) => {
    if (group.from !== "ft" && group.from !== "m") return false;
    if (inches || cm) return inches ? group.from === "ft" : group.from === "m";
    return room === (group.from === "ft" ? value <= 20 : value <= 6);
  });
  const title = inches ? "From inches to longer spans in feet" : cm ? "From centimeters to meters on a floor plan"
    : room ? "Will it fit across the room?" : "Calibrating a walk over a known distance";
  return (
    <section>
      <h2>{title}</h2>
      <p>{inches ? "For a run longer than the chart, divide the total inches by 12. A 144-inch wall spans 12 feet."
        : cm ? "Divide a floor-plan dimension by 100 to read it in meters. A 250 cm wall is 2.5 m long."
          : room ? "Measure between the baseboards. Subtract the full width of the furniture before allowing for handles or doors."
            : "Walk between two measured points several times. Divide the known distance by your average step count to estimate one step."}</p>
      <div className={`data-table-wrap ${styles.scroll}`} role="region" aria-label={title} tabIndex={0}>
        <table>
          <caption>{room || distance ? "Known spans and their equivalents" : "Longer measurements in the same units as the chart"}</caption>
          <thead><tr><th scope="col">Span</th><th scope="col">{distance ? "Per 10 equal parts" : "Inches"}</th><th scope="col">Conversion</th></tr></thead>
          <tbody>
            {rows.map(({ slug, value, group }) => {
              const result = unitValueResult(group, value);
              return (
                <tr key={slug}>
                  <td>{value} {group.from}</td>
                  <td>{distance ? `${display.format(value / 10)} ${group.from}` : `${display.format(convertLength(value, group.from, "in"))} in`}</td>
                  <td><Link prefetch={false} href={`/${slug}`}>{value} {group.from} {result.exact ? "=" : "≈"} {result.text} {group.to}</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function LengthReading({ path }: { path: string }) {
  return (
    <>
      <UnitLesson path={path} />
      <LongerLengths path={path} />
      {["/height-conversion-guide", "/feet-to-cm", "/height-converter"].includes(path) && (
        <section>
          <h2>Checking a height entered in two fields</h2>
          <p>5.5 feet means 5 feet 6 inches. Use the <Link href="/height-conversion-chart">height chart</Link> to check the nearest whole inch.</p>
          <p>For a metric form, <Link href="/how-to-convert-feet-and-inches-to-cm">combine feet and inches first</Link> or look up the
            result in the <Link href="/feet-and-inches-to-cm-chart">feet and inches to cm table</Link>.</p>
          <p>Going the other way, <Link href="/how-to-convert-cm-to-feet-and-inches">split the total inches into feet and a remainder</Link> and
            compare with the <Link href="/cm-to-feet-and-inches-chart">centimeter to height chart</Link>.</p>
        </section>
      )}
      {["/inch-vs-cm", "/how-to-convert-inches-to-cm"].includes(path) && (
        <p>To check a 10-foot length, find 10 ft on the <Link href="/feet-to-meter-chart">feet to meters chart</Link>.
          Compare it with 3 m on the <Link href="/meter-to-feet-chart">meters to feet chart</Link>. The difference is 4.8 cm.
          For other units, see the <Link href="/length-conversion-chart">length conversion chart</Link> or
          try the <Link href="/game">10-question measurement quiz</Link>.</p>
      )}
      {["/cm-to-inches", "/inches-to-cm"].includes(path) && (
        <p>When switching between <Link href="/metric-vs-imperial-length">metric and imperial units</Link>, check the
          <Link href="/common-length-conversion-formulas"> conversion formula</Link> before you <Link href="/how-to-round-measurements">round the result</Link>.
          Extra decimal places cannot improve the <Link href="/measurement-accuracy-vs-precision">accuracy of a ruler reading</Link>.</p>
      )}
    </>
  );
}
