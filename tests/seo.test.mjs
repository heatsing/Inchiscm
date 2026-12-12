import assert from "node:assert/strict";
import test from "node:test";
import {
  absoluteUrl,
  breadcrumbSchema,
  faqSchema,
  graphSchema,
  isThinNumericConversionPath,
  webApplicationSchema,
} from "../src/lib/seo.ts";

test("absoluteUrl uses the trailing-slash homepage canonical", () => {
  assert.equal(absoluteUrl("/"), "https://inchiscm.com/");
  assert.equal(absoluteUrl(""), "https://inchiscm.com/");
  assert.equal(absoluteUrl("/6-11-in-cm"), "https://inchiscm.com/6-11-in-cm");
});

test("free converter WebApplication schema does not include Offer", () => {
  const schema = webApplicationSchema({
    name: "Inches to CM Converter",
    description: "Convert inches to centimeters.",
    path: "/inches-to-cm",
  });
  assert.equal(schema["@type"], "WebApplication");
  assert.equal("offers" in schema, false);
});

test("graphSchema keeps a single top-level @context", () => {
  const graph = graphSchema([
    breadcrumbSchema([{ name: "Home", path: "/" }]),
    faqSchema([{ question: "How many cm is 1 inch?", answer: "1 inch equals 2.54 cm." }]),
    { "@context": "https://schema.org", "@type": "Dataset", name: "Test dataset" },
  ]);
  assert.equal(graph["@context"], "https://schema.org");
  for (const node of graph["@graph"]) {
    assert.equal(Object.hasOwn(node, "@context"), false);
  }
  assert.equal(graph["@graph"][0]["@type"], "BreadcrumbList");
  assert.equal(graph["@graph"][1]["@type"], "FAQPage");
  assert.equal(graph["@graph"][2]["@type"], "Dataset");
});

test("thin numeric conversion paths omit FAQPage schema", () => {
  assert.equal(isThinNumericConversionPath("/1-inch-in-cm"), true);
  assert.equal(isThinNumericConversionPath("/2-inches-in-cm"), true);
  assert.equal(isThinNumericConversionPath("/1-5-inches-in-cm"), true);
  assert.equal(isThinNumericConversionPath("/30-cm-in-inches"), true);
  assert.equal(isThinNumericConversionPath("/5-5-in-cm"), true);
  assert.equal(isThinNumericConversionPath("/6-feet-in-cm"), true);
  assert.equal(isThinNumericConversionPath("/inches-to-cm"), false);
  assert.equal(isThinNumericConversionPath("/how-to-convert-inches-to-cm"), false);
});
