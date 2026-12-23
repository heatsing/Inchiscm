import { LengthReading } from "@/components/LengthReading";
import { registryMetadata } from "@/data/page-registry";
import Link from "next/link";
import { MeterReference } from "@/components/MeasurementReferences";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { FeetToCmConverter } from "@/components/SpecializedConverters";
import { RelatedLinks } from "@/components/RelatedLinks";
import { ToolSEOContent } from "@/components/ToolSEOContent";
import { toolSeoContent } from "@/data/tools";
import { breadcrumbSchema, graphSchema, webApplicationSchema, webPageSchema } from "@/lib/seo";
import { heights } from "@/lib/conversions";
import { formatLength } from "@/lib/length-units";
import { unitValueLinks } from "@/lib/url-clusters";

export const metadata = registryMetadata("/feet-to-cm");

// The existing decimal aliases include equivalent spellings such as 5.1 and 5.10.
const decimalFeet = [...new Set(heights.filter(({ inches }) => inches > 0)
  .map(({ feet, inches }) => Number(`${feet}.${inches}`)))].sort((a, b) => a - b);

export default function FeetToCmPage() {
  return (
    <>
      <JsonLd data={graphSchema([
        webPageSchema({ name: "Feet to CM Converter", description: "Convert feet and inches to centimeters with the exact international conversion factor.", path: "/feet-to-cm" }),
        webApplicationSchema({ name: "Feet to CM Converter", description: "Convert feet and inches to centimeters with the exact international conversion factor.", path: "/feet-to-cm" }),
        breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Feet to CM", path: "/feet-to-cm" }]),
      ])} />
      <Breadcrumbs current="Feet to CM Converter" />
      <article className="narrow content-page">
        <div className="eyebrow">Height and length conversion</div>
        <h1>Feet to CM Converter</h1>
        <p className="lead">Convert feet and optional inches to centimeters with the exact international conversion factor.</p>
        <FeetToCmConverter decimalLinks defaultInches={0} />
        <p>For 5.8 feet, enter 5.8 in Feet and 0 in Inches. For 5′8″, enter 5 and 8 separately. The first reading is 176.784 cm and the second is 172.72 cm.</p>
        <div className="answer-box"><div className="answer">1 foot = 30.48 cm</div><div className="formula">feet × 30.48 = centimeters</div></div>
        <h2>Common examples</h2>
        <div className="data-table-wrap"><table><caption>Common feet and inches measurements in centimeters</caption><thead><tr><th>Height</th><th>Centimeters</th></tr></thead><tbody>
          <tr><td><Link href="/3-2-in-cm">3 feet 2 inches</Link></td><td>96.52 cm</td></tr>
          <tr><td>5 feet</td><td>152.4 cm</td></tr><tr><td>5 feet 8 inches</td><td>172.72 cm</td></tr><tr><td>6 feet</td><td>182.88 cm</td></tr>
        </tbody></table></div>
        <h2>Decimal feet in centimeters</h2>
        <p>Multiply the decimal part by 12 to find the extra inches. For example, 0.8 ft is 9.6 in. A trailing zero changes nothing, so 5.10 ft and 5.1 ft both equal 155.448 cm.</p>
        <div className="data-table-wrap decimal-feet-table">
          <table>
            <caption>Decimal feet, feet and inches, and exact centimeters</caption>
            <thead><tr><th scope="col">Decimal feet</th><th scope="col">Feet + inches</th><th scope="col">Centimeters</th></tr></thead>
            <tbody>{decimalFeet.map((value) => (
              <tr id={`ft-${String(value).replace(".", "-")}`} key={value}>
                <th scope="row">{`${value} ft`}</th>
                <td>{`${Math.floor(value)} ft ${formatLength((value % 1) * 12, 2)} in`}</td>
                <td>{`${formatLength(value * 30.48, 4)} cm`}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        <RelatedLinks sections={[{ title: "Room and material lengths", links: unitValueLinks("/feet-to-cm") }]} />
        <MeterReference />
        <h2>Related conversions</h2>
        <p><Link href="/height-converter">Use the height converter</Link>, browse the <Link href="/height-chart">feet-and-inches height chart</Link>, or learn <Link href="/how-to-convert-inches-to-cm">how inch conversion works</Link>.</p>
        <AdSlot />
        <LengthReading path="/feet-to-cm" />
        <ToolSEOContent config={toolSeoContent.feetToCm} />
      </article>
    </>
  );
}
