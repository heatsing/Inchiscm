import { registryMetadata } from "@/data/page-registry";
import { ChartPage } from "@/components/ChartPage";
import { integerInches } from "@/lib/conversions";
import { getDecimalInchChartLinks } from "@/lib/url-clusters";

export const metadata = registryMetadata("/inch-to-cm-chart");

export default function InchChartPage() {
  return (
    <ChartPage
      title="Inch to CM Chart"
      intro="Use this searchable chart to convert 1 through 100 inches to centimeters. Each result uses the exact factor of 2.54."
      path="/inch-to-cm-chart"
      direction="in-to-cm"
      values={integerInches}
      extraLinkSections={[
        { title: "More charts", links: [
          { href: "/fraction-inch-to-cm-chart", label: "Fractional inches to cm" },
          { href: "/conversion-charts", label: "All conversion charts" },
        ] },
        { title: "Decimal inches", links: getDecimalInchChartLinks() },
        { title: "Reading and combining fractions", links: [
          { href: "/decimal-inches-to-fractions", label: "Decimal to fraction calculator" },
          { href: "/how-to-convert-decimal-inches-to-fractions", label: "Find the closest ruler mark" },
          { href: "/adding-fractional-inches", label: "Add two lengths" },
          { href: "/subtracting-fractional-inches", label: "Subtract a gap or margin" },
          { href: "/inch-fractions-for-product-dimensions", label: "Read fractional product sizes" },
        ] },
      ]}
    />
  );
}
