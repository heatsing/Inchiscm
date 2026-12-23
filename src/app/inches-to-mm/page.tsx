import { PrecisionReading } from "@/components/PrecisionReading";
import { LengthReading } from "@/components/LengthReading";
import { registryMetadata } from "@/data/page-registry";
import Link from "next/link";
import { MillimeterReference } from "@/components/MeasurementReferences";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { LengthConverter } from "@/components/LengthConverter";
import { RelatedLinks } from "@/components/RelatedLinks";
import { ToolSEOContent } from "@/components/ToolSEOContent";
import { toolSeoContent } from "@/data/tools";
import { breadcrumbSchema, graphSchema, webApplicationSchema, webPageSchema } from "@/lib/seo";
import { unitValueLinks } from "@/lib/url-clusters";

export const metadata = registryMetadata("/inches-to-mm");

export default function InchesToMmPage() {
  return (
    <>
      <JsonLd data={graphSchema([
        webPageSchema({ name: "Inches to MM Converter", description: "Convert inches to millimeters for hardware, product dimensions, technical drawings, and small measurements.", path: "/inches-to-mm" }),
        webApplicationSchema({ name: "Inches to MM Converter", description: "Convert inches to millimeters for hardware, product dimensions, technical drawings, and small measurements.", path: "/inches-to-mm" }),
        breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Inches to MM", path: "/inches-to-mm" }]),
      ])} />
      <Breadcrumbs current="Inches to MM Converter" />
      <article className="narrow content-page">
        <div className="eyebrow">Inch to millimeter conversion</div>
        <h1>Inches to MM Converter</h1>
        <p className="lead">Convert inches to millimeters for hardware, product dimensions, technical drawings, and small measurements.</p>
        <LengthConverter defaultFrom="in" defaultTo="mm" defaultValue={10} compact />
        <div className="answer-box"><div className="answer">1 inch = 25.4 mm</div><div className="formula">inches × 25.4 = millimeters</div></div>
        <h2>Common examples</h2>
        <p>A half inch is 12.7 mm, 2 inches is 50.8 mm, and 10 inches is exactly 254 mm. Millimeters are useful where centimeter precision is not detailed enough.</p>
        <RelatedLinks sections={[{ title: "Common inch values", links: unitValueLinks("/inches-to-mm") }]} />
        <MillimeterReference />
        <h2>Related conversions</h2>
        <p>For a cut list, use the <Link href="/inch-to-mm-chart">inch to mm chart</Link> for decimal sizes or
          the <Link href="/fraction-inch-to-mm-chart">fraction to mm chart</Link> for tape measurements.</p>
        <p>Use the <Link href="/inches-to-cm">inches-to-centimeters converter</Link>, compare values in the <Link href="/inch-to-cm-chart">inch-to-cm chart</Link>, or open <Link href="/10-inches-in-cm">10 inches in centimeters</Link>.</p>
        <AdSlot />
        <LengthReading path="/inches-to-mm" />
        <PrecisionReading path="/inches-to-mm" />
        <ToolSEOContent config={toolSeoContent.inchesToMm} />
      </article>
    </>
  );
}
