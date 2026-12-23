import { LengthReading } from "@/components/LengthReading";
import Link from "next/link";
import { RoundingReference } from "@/components/MeasurementReferences";
import { Breadcrumbs } from "./Breadcrumbs";
import { Converter } from "./Converter";
import { JsonLd } from "./JsonLd";
import { RelatedLinks } from "./RelatedLinks";
import { Faq } from "./Faq";
import { cmSlug, cmToInches, formatNumber, inchSlug, inchesToCm } from "@/lib/conversions";
import { getCmToInchesHubSections, getInchesToCmHubSections } from "@/lib/url-clusters";
import { toolSeoContent, type ToolSEOKey } from "@/data/tools";
import { faqSchema, graphSchema, breadcrumbSchema, webApplicationSchema, webPageSchema } from "@/lib/seo";

export function CoreConverterPage({
  title,
  intro,
  mode,
  formula,
  path,
  toolKey,
  initialValue = 10,
}: {
  title: string;
  intro: string;
  mode: "in-to-cm" | "cm-to-in";
  formula: string;
  path: string;
  toolKey: ToolSEOKey;
  initialValue?: number;
}) {
  const examples = mode === "in-to-cm" ? [1, 5, 10, 12, 24] : [1, 10, 25.4, 30, 50, 100];
  const instantResult = mode === "in-to-cm"
    ? `${formatNumber(initialValue)} ${initialValue === 1 ? "inch" : "inches"} = ${formatNumber(inchesToCm(initialValue))} cm`
    : `${formatNumber(initialValue)} cm = ${formatNumber(cmToInches(initialValue))} inches`;
  const isFocusedInchesToCm = path === "/inches-to-cm";
  const hubSections = mode === "in-to-cm" ? getInchesToCmHubSections() : getCmToInchesHubSections();
  return (
    <>
      <JsonLd data={graphSchema([
        webPageSchema({ name: title, description: intro, path }),
        webApplicationSchema({ name: title, description: intro, path }),
        faqSchema(toolSeoContent[toolKey].faq),
        breadcrumbSchema([{ name: "Home", path: "/" }, { name: title, path }]),
      ])} />
      <Breadcrumbs current={title} />
      <article className="narrow content-page">
        <div className="eyebrow">Length converter</div>
        <h1>{title}</h1>
        <p className="lead">{intro}</p>
        <div className="answer-box">
          <div className="answer">{instantResult}</div>
        </div>
        <Converter initialMode={mode} initialValue={initialValue} showVisualRuler={isFocusedInchesToCm} />
        <div className="core-converter-content">
          <section>
            <h2>{mode === "in-to-cm" ? "Browse inch conversions" : "Browse centimeter conversions"}</h2>
            <p>{isFocusedInchesToCm
              ? <>Starting with centimeters? <Link href="/cm-to-inches">Convert cm to inches</Link>.</>
              : <>Starting with inches? <Link href="/inches-to-cm">Convert inches to cm</Link>.</>}</p>
            <p>Working from a ruler? Use the <Link href="/fraction-converters">fraction converters</Link> to find the nearest mark. For other units, see <Link href="/length-converters">all length converters</Link>.</p>
            <RelatedLinks sections={hubSections} />
          </section>
          <section>
            <h2>The conversion formula</h2>
            <p>{mode === "in-to-cm" ? "One inch is exactly 2.54 centimeters." : "One centimeter is approximately 0.3937008 inches."} Use this formula:</p>
            <div className="formula">{formula}</div>
          </section>
          <section>
            <h2>Conversion table</h2>
            <div className="data-table-wrap">
              <table>
                <caption>{mode === "in-to-cm" ? "Common inches converted to centimeters" : "Common centimeters converted to inches"}</caption>
                <thead><tr><th>Input</th><th>Result</th><th>Detailed page</th></tr></thead>
                <tbody>
                  {examples.map((value) => (
                    <tr key={value}>
                      <td>{value} {mode === "in-to-cm" ? (value === 1 ? "inch" : "inches") : "cm"}</td>
                      <td>{mode === "in-to-cm" ? `${formatNumber(inchesToCm(value))} cm` : `${formatNumber(cmToInches(value))} inches`}</td>
                      <td>
                        <Link href={mode === "in-to-cm" ? inchSlug(value) : cmSlug(value)}>
                          View calculation
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="methodology-link">Review the <Link href="/conversion-methodology">conversion factors, rounding, and authoritative sources</Link>.</p>
          </section>
        </div>
        {isFocusedInchesToCm ? (
          <p>
            Reading a ruler? A 3/8-inch mark equals 0.9525 cm. Look up
            the <Link href="/how-to-convert-inches-to-cm#fractional-marks">centimeter and millimeter values for other fractional marks</Link>.
          </p>
        ) : <RoundingReference />}
        <LengthReading path={path} />
        <Faq items={toolSeoContent[toolKey].faq} />
      </article>
    </>
  );
}
