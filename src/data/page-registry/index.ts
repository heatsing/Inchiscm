import {
  allInchValues,
  centimeterValues,
  cmSlug,
  heights,
  heightSlug,
  inchSlug,
} from "@/lib/conversions";
import {
  getCmPageData,
  getHeightPageData,
  getInchPageData,
  guideDirectAnswers,
  guideFaqs,
  guides,
  isGuideSlug,
} from "./content";
import { centimeterExamples } from "@/lib/measurement-examples";
import { REFERENCE_PATHS, REFERENCE_UPDATE, MEASUREMENT_REVIEWED_AT, CONVERSION_DATA_UPDATED_AT, DIMENSION_CONTENT_UPDATED_AT, routeUpdatedAt } from "./constants";
import { getCmRelatedLinks, getFractionCmRelatedLinks, getGuideRelatedLinks, getHeightRelatedLinks, getInchRelatedLinks } from "@/lib/internal-links";
import { getCmNumericModules, getInchNumericModules } from "@/lib/numeric-page-modules";
import { FRACTION_CM_PAGES, getFractionCmPageData, type FractionCmSpec } from "@/lib/fraction-cm";
import { staticRouteDefinitions } from "./static";
import { dimensionAndScreenExpansionSlugs, focusedGuideSpecs } from "./focused-guides";
import { unitValuePageBySlug } from "./unit-value-pages";
import { dimensionFaq, dimensionHub, dimensionPageSummary, dimensionReverseHref, nearbyDimensionEntries, publishedDimensionEntries, referencesForDimensionGuide } from "./dimension-catalog";
import { hubSeoTitle } from "./hub-seo-titles";
import type { RouteDefinition, RouteLinkSection, SeoScore } from "./types";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

function baselineScore(contentItems: number, relatedLinks: RouteLinkSection[]): SeoScore {
  const internalLinkCount = relatedLinks.reduce((total, section) => total + section.links.length, 0);
  const content = Math.min(40, 20 + contentItems * 2);
  const internalLinks = internalLinkCount >= 2 ? 20 : internalLinkCount * 10;
  // A template can establish structure, but intent and demand require a human review.
  const score = content + internalLinks;
  return {
    score,
    grade: score >= 85 ? "A" : score >= 70 ? "B" : "C",
    releaseDecision: "observe",
    content,
    searchIntent: 0,
    internalLinks,
    demandEvidence: 0,
  };
}

// Published numeric pages with new measurement examples, December 23.
const revisedInches = new Set([1, 1.5, 2, 3.5, 4.5, 5, 7, 7.5, 8.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.3, 14, 15, 16, 17.3, 18, 20, 22, 23, 24, 26, 27, 28, 32, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 50, 55, 60, 65, 75, 80, 89, 90, 91, 92, 93, 94, 95, 96, 97]);
const revisedCentimeters = new Set([1, 2.54, 3, 6, 7, 8, 10, 13, 15, 18, 19, 21, 22, 23, 24, 25.4, 26, 30, 35, 36, 40, 41, 42, 45, 68, 70, 80, 82, 100]);

function inchDefinition(value: number): RouteDefinition {
  const data = getInchPageData(value);
  const path = inchSlug(value);
  const relatedLinks = getInchRelatedLinks(value);
  const modules = getInchNumericModules(value);
  return {
    path,
    slug: path.slice(1),
    type: "inch",
    title: data.title,
    description: data.description,
    h1: data.h1,
    canonical: absoluteUrl(path),
    directAnswer: data.directAnswer,
    formula: data.formula,
    conversionValue: { kind: "inch", value, resultCm: value * 2.54 },
    category: "inch",
    searchIntent: data.keywords[0],
    examples: data.examples.map((item) => item.text),
    useCases: [data.useCase],
    tips: data.tips,
    faq: modules.faq,
    relatedLinks,
    breadcrumbLabel: data.breadcrumbLabel,
    updatedAt: revisedInches.has(value) ? REFERENCE_UPDATE : DIMENSION_CONTENT_UPDATED_AT,
    seoScore: baselineScore(data.examples.length + data.tips.length + modules.faq.length + 4, relatedLinks),
  };
}

function cmDefinition(value: number): RouteDefinition {
  const data = getCmPageData(value);
  const path = cmSlug(value);
  const relatedLinks = getCmRelatedLinks(value);
  const modules = getCmNumericModules(value);
  return {
    path,
    slug: path.slice(1),
    type: "cm",
    title: data.title,
    description: data.description,
    h1: data.h1,
    canonical: absoluteUrl(path),
    directAnswer: data.directAnswer,
    formula: data.formula,
    conversionValue: { kind: "cm", value, resultInches: value / 2.54 },
    category: "cm",
    searchIntent: data.keywords[0],
    examples: data.examples.map((item) => item.text),
    useCases: [data.useCase],
    tips: data.tips,
    faq: modules.faq,
    relatedLinks,
    breadcrumbLabel: data.breadcrumbLabel,
    updatedAt: centimeterExamples.has(value) || revisedCentimeters.has(value) ? REFERENCE_UPDATE : DIMENSION_CONTENT_UPDATED_AT,
    seoScore: baselineScore(data.examples.length + data.tips.length + modules.faq.length + 4, relatedLinks),
  };
}

function heightDefinition(feet: number, inches: number): RouteDefinition {
  const data = getHeightPageData(feet, inches);
  const path = heightSlug(feet, inches);
  const totalInches = feet * 12 + inches;
  const relatedLinks = getHeightRelatedLinks(feet, inches);
  return {
    path,
    slug: path.slice(1),
    type: "height",
    title: data.title,
    description: data.description,
    h1: data.h1,
    canonical: absoluteUrl(path),
    directAnswer: data.directAnswer,
    formula: data.formula,
    conversionValue: { kind: "height", feet, inches, totalInches, resultCm: totalInches * 2.54 },
    category: "height",
    searchIntent: data.keywords[0],
    examples: data.examples.map((item) => item.text),
    useCases: [data.useCase],
    tips: data.tips,
    faq: data.faq,
    relatedLinks,
    breadcrumbLabel: data.breadcrumbLabel,
    updatedAt: totalInches >= 48 && totalInches <= 78 ? REFERENCE_UPDATE : MEASUREMENT_REVIEWED_AT,
    seoScore: baselineScore(data.faq.length + 2, relatedLinks),
  };
}

function fractionCmDefinition(spec: FractionCmSpec): RouteDefinition {
  const data = getFractionCmPageData(spec);
  const relatedLinks = getFractionCmRelatedLinks(spec);
  return {
    path: data.path,
    slug: data.slug,
    type: "guide",
    title: data.title,
    description: data.description,
    h1: data.h1,
    canonical: absoluteUrl(data.path),
    directAnswer: data.directAnswer,
    formula: data.formula,
    conversionValue: {
      kind: "fraction-cm",
      numerator: spec.numerator,
      denominator: spec.denominator,
      inches: data.inches,
      resultCm: data.cm,
    },
    category: "fraction",
    searchIntent: data.searchIntent,
    examples: [],
    useCases: [],
    tips: [],
    faq: [],
    relatedLinks,
    breadcrumbLabel: data.breadcrumbLabel,
    updatedAt: routeUpdatedAt(data.path),
    seoScore: baselineScore(4, relatedLinks),
  };
}

function guideDefinition(slug: string): RouteDefinition {
  if (!isGuideSlug(slug)) throw new Error(`Unknown guide slug: ${slug}`);
  const guide = guides[slug];
  const path = `/${slug}`;
  const relatedLinks = getGuideRelatedLinks(slug);
  const faq = guideFaqs[slug] ?? [];
  const isNew = dimensionAndScreenExpansionSlugs.has(slug) || unitValuePageBySlug.has(slug) || /^fraction-(?:9|11|13|15)-16-inch-to-mm$/.test(slug);
  return {
    path,
    slug,
    type: "guide",
    title: hubSeoTitle(slug) ?? guide.title,
    description: guide.description,
    h1: guide.title,
    canonical: absoluteUrl(path),
    directAnswer: guideDirectAnswers[slug],
    formula: "",
    category: slug.includes("height") ? "height" : slug.includes("screen") ? "screen" : "guide",
    searchIntent: guide.title,
    examples: [],
    useCases: [],
    tips: [],
    faq,
    relatedLinks,
    breadcrumbLabel: guide.title,
    updatedAt: REFERENCE_PATHS.has(path) ? REFERENCE_UPDATE
      : routeUpdatedAt(path) === MEASUREMENT_REVIEWED_AT ? MEASUREMENT_REVIEWED_AT
      : referencesForDimensionGuide(path).length ? DIMENSION_CONTENT_UPDATED_AT
      : isNew ? CONVERSION_DATA_UPDATED_AT
        : focusedGuideSpecs.some((page) => page.slug === slug) ? "2026-11-15" : routeUpdatedAt(path),
    seoScore: baselineScore(faq.length + guide.sections.length, relatedLinks),
  };
}

export const dynamicRouteDefinitions: RouteDefinition[] = [
  ...allInchValues.map(inchDefinition),
  ...centimeterValues.map(cmDefinition),
  ...heights.map(({ feet, inches }) => heightDefinition(feet, inches)),
  ...FRACTION_CM_PAGES.map(fractionCmDefinition),
  ...Object.keys(guides).map(guideDefinition),
];

export const dimensionRouteDefinitions: RouteDefinition[] = publishedDimensionEntries.map((entry) => {
  const summary = dimensionPageSummary(entry);
  const { href, slug, direction, example } = entry;
  const relatedLinks = [
    { title: "Conversion tools", links: [
      { href: dimensionHub(direction), label: `${summary.mode}D dimension chart` },
      { href: dimensionReverseHref(entry, summary.converted), label: "Reverse conversion" },
    ] },
    { title: "Nearby dimensions", links: nearbyDimensionEntries(entry).map((row) => ({ href: row.href, label: dimensionPageSummary(row).h1 })) },
  ];
  return {
    path: href, slug, type: "dimension",
    title: summary.title, description: summary.description, h1: summary.h1,
    canonical: absoluteUrl(href), directAnswer: summary.answer,
    formula: direction === "in-to-cm" ? "Multiply each side by 2.54" : "Divide each side by 2.54",
    category: "dimensions", searchIntent: summary.h1, examples: [example],
    useCases: [entry.kind], tips: [], faq: dimensionFaq(entry, summary), relatedLinks,
    breadcrumbLabel: summary.h1, updatedAt: DIMENSION_CONTENT_UPDATED_AT, seoScore: baselineScore(10, relatedLinks),
  };
});

export const pageRegistry: RouteDefinition[] = [
  ...staticRouteDefinitions,
  ...dynamicRouteDefinitions,
  ...dimensionRouteDefinitions,
];

const pageRegistryByPath = new Map(pageRegistry.map((page) => [page.path, page]));

if (pageRegistryByPath.size !== pageRegistry.length) {
  throw new Error("Page registry contains duplicate paths");
}

export function getPageDefinition(path: string) {
  const normalized = path === "" ? "/" : path;
  return pageRegistryByPath.get(normalized);
}

export function requirePageDefinition(path: string) {
  const page = getPageDefinition(path);
  if (!page) throw new Error(`Page registry is missing ${path}`);
  return page;
}

export function registryMetadata(path: string) {
  const page = requirePageDefinition(path);
  return pageMetadata(page.title, page.description, page.path);
}

export function dynamicSlugParams() {
  return dynamicRouteDefinitions.map(({ slug }) => ({ slug }));
}

export function allIndexablePaths() {
  return pageRegistry.map(({ path }) => path);
}

export type { RouteDefinition, SeoScore } from "./types";
