import { registryMetadata } from "@/data/page-registry";
import { ChartPage } from "@/components/ChartPage";
import { centimeterValues, wholeCentimeterValues } from "@/lib/conversions";

export const metadata = registryMetadata("/cm-to-inch-chart");

export default function CmChartPage() {
  return (
    <ChartPage
      title="CM to Inch Chart"
      intro={`Look up whole centimeters from 1 to ${wholeCentimeterValues.length}, or choose “Whole inches” for exact matches like 86.36 cm = 34 in. Other results are rounded to four decimal places.`}
      path="/cm-to-inch-chart"
      direction="cm-to-in"
      values={centimeterValues}
    />
  );
}
