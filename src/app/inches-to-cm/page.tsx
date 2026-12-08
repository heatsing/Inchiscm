import { registryMetadata } from "@/data/page-registry";
import { CoreConverterPage } from "@/components/CoreConverterPage";

export const metadata = registryMetadata("/inches-to-cm");

export default function InchesToCmPage() {
  return <CoreConverterPage title="Inches to CM Converter" intro="Enter inches as a decimal, fraction, or mixed number. For example, 1 1/2 inches equals 3.81 cm." mode="in-to-cm" formula="inches × 2.54 = centimeters" path="/inches-to-cm" toolKey="inchesToCm" initialValue={12} />;
}
