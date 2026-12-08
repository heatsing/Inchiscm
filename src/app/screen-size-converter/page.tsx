import { registryMetadata } from "@/data/page-registry";
import { focusedGuideGroups } from "@/data/page-registry/focused-guides";
import Link from "next/link";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { RelatedLinks } from "@/components/RelatedLinks";
import { ChartActions } from "@/components/ChartActions";
import { ScreenComparison } from "@/components/ScreenComparison";
import { ScreenDimensionsCalculator } from "@/components/ScreenDimensionsCalculator";
import { ToolSEOContent } from "@/components/ToolSEOContent";
import { toolSeoContent } from "@/data/tools";
import { inchSlug, screenInches } from "@/lib/conversions";
import { getScreenRelatedLinks } from "@/lib/internal-links";
import { formatLength } from "@/lib/length-units";
import { calculateScreenDimensions } from "@/lib/screen-dimensions";
import { breadcrumbSchema, graphSchema, webApplicationSchema, webPageSchema } from "@/lib/seo";

export const metadata = registryMetadata("/screen-size-converter");

const commonDisplaySizes = [13.3, 15.6, 24, 27, 32, 55].map((diagonal) => ({
  diagonal,
  ...calculateScreenDimensions(diagonal, 16, 9)!,
}));

const screenCsv = [
  "Diagonal (in),Aspect ratio,Width (cm),Height (cm),Diagonal (cm)",
  ...commonDisplaySizes.map((screen) => [screen.diagonal, "16:9", screen.widthCm.toFixed(2), screen.heightCm.toFixed(2), screen.diagonalCm.toFixed(2)].join(",")),
].join("\r\n");

export default function ScreenSizeConverterPage() {
  return (
    <>
      <JsonLd data={graphSchema([
        webPageSchema({ name: "Screen Size Converter", description: "Convert a screen diagonal from inches to centimeters and estimate display width and height for common aspect ratios.", path: "/screen-size-converter" }),
        webApplicationSchema({ name: "Screen Size Converter", description: "Convert a screen diagonal from inches to centimeters and estimate display width and height for common aspect ratios.", path: "/screen-size-converter" }),
        breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Screen Size Converter", path: "/screen-size-converter" }]),
      ])} />
      <Breadcrumbs current="Screen Size Converter" />
      <article className="narrow content-page">
        <div className="eyebrow">Laptop, monitor, tablet, and TV sizes</div>
        <h1>Screen Size Converter</h1>
        <p className="lead">A 15.6-inch screen has a 39.624 cm diagonal. Enter any diagonal and aspect ratio to estimate the visible display width and height.</p>
        <ScreenDimensionsCalculator defaultDiagonal={15.6} defaultAspectRatio="16:9" />
        <div className="answer-box"><strong>Important:</strong> Two screens with the same diagonal can have different width and height dimensions when their aspect ratios differ. Bezels also add to the overall device size.</div>
        <p>Know the resolution? Check the <Link href="/screen-aspect-ratio-calculator">aspect ratio</Link> or calculate <Link href="/ppi-calculator">pixels per inch</Link>. Browse <Link href="/screen-tools">all screen tools</Link> for TV and monitor sizes.</p>
        <ScreenComparison />
        <h2>How screen width and height are calculated</h2>
        <p>The diagonal and aspect ratio form a right triangle. For an aspect ratio of width <em>w</em> to height <em>h</em>, use:</p>
        <div className="formula">
          width = diagonal × w ÷ √(w² + h²)<br />
          height = diagonal × h ÷ √(w² + h²)
        </div>
        <h2>Common screen sizes</h2>
        <ul className="link-list">
          {screenInches.map((value) => <li key={value}><Link href={inchSlug(value)}>{value}-inch screen in cm</Link></li>)}
        </ul>
        <h2>Approximate 16:9 display dimensions</h2>
        <p>These measurements describe the visible display area. The full device will be larger because of its bezel, stand, and casing.</p>
        <div className="data-table-wrap">
          <table>
            <caption>Approximate visible dimensions for common 16:9 displays</caption>
            <thead><tr><th>Diagonal</th><th>Width</th><th>Height</th></tr></thead>
            <tbody>
              {commonDisplaySizes.map((screen) => (
                <tr key={screen.diagonal}>
                  <td>{screen.diagonal} in ({formatLength(screen.diagonalCm, 2)} cm)</td>
                  <td>{formatLength(screen.widthInches, 2)} in ({formatLength(screen.widthCm, 2)} cm)</td>
                  <td>{formatLength(screen.heightInches, 2)} in ({formatLength(screen.heightCm, 2)} cm)</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ChartActions csv={screenCsv} filename="16-9-screen-dimensions.csv" />
        <h2>Choosing a screen by physical size</h2>
        <p>Use the converted diagonal to compare display panels, but check the manufacturer&apos;s full width, height, and depth specifications when fitting a laptop sleeve, monitor arm, cabinet, or TV wall.</p>
        <p><Link href="/screen-size-vs-width-height">Read the screen diagonal, width, and height guide →</Link></p>
        <h2>Related screen and length conversions</h2>
        <RelatedLinks sections={getScreenRelatedLinks(15.6)} />
        <RelatedLinks sections={[{
          title: "Screen comparison and resolution guides",
          links: focusedGuideGroups.screens.slice(10).map((page) => ({ href: "/" + page.slug, label: page.title })),
        }]} />
        <AdSlot />
        <ToolSEOContent config={toolSeoContent.screenSize} />
      </article>
    </>
  );
}
