"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { cmSlug, cmToInches, formatNumber, inchSlug, inchesToCm, isIndexedCmValue, isRoundedCmToInches, round } from "@/lib/conversions";
import type { InchChartRow } from "@/lib/inch-chart-data";
import "./conversion-table.css";

type RangeKey = "1-25" | "26-50" | "51-75" | "76-100" | "other" | "whole-inches" | "all";

const standardRanges: { key: RangeKey; label: string; min: number; max: number }[] = [
  { key: "1-25", label: "1–25", min: 1, max: 25 },
  { key: "26-50", label: "26–50", min: 26, max: 50 },
  { key: "51-75", label: "51–75", min: 51, max: 75 },
  { key: "76-100", label: "76–100", min: 76, max: 100 },
];

export function ConversionTable({ direction, values, inchRows }: { direction: "in-to-cm" | "cm-to-in"; values: number[]; inchRows?: InchChartRow[] }) {
  const [filter, setFilter] = useState("");
  const [range, setRange] = useState<RangeKey>("all");
  const scrollArea = useRef<HTMLDivElement>(null);
  const isCmChart = direction === "cm-to-in";
  const rows = inchRows ? inchRows.map((row) => row.inches) : values;
  const rowByValue = new Map(inchRows?.map((row) => [row.inches, row]) ?? []);
  const hasOtherValues = values.some((value) => value > 100);
  const rangeOptions: { key: RangeKey; label: string }[] = [...standardRanges];
  if (hasOtherValues) rangeOptions.push({ key: "other", label: "Over 100" });
  if (isCmChart) rangeOptions.push({ key: "whole-inches", label: "Whole inches" });
  rangeOptions.push({ key: "all", label: "All" });
  const hasFilter = filter.trim() !== "";

  function isRowVisible(value: number) {
    if (hasFilter) return String(value).includes(filter.trim()) || (rowByValue.get(value)?.label.includes(filter.trim()) ?? false);
    if (range === "all") return true;
    if (range === "other") return value > 100;
    if (range === "whole-inches") {
      const inches = cmToInches(value);
      return Number.isInteger(inches) && !isRoundedCmToInches(value, inches);
    }
    const selectedRange = standardRanges.find((option) => option.key === range);
    const bucketValue = Math.floor(value);
    return selectedRange ? bucketValue >= selectedRange.min && bucketValue <= selectedRange.max : true;
  }

  const visibleRowCount = rows.filter(isRowVisible).length;

  function onFilter(value: string) {
    scrollArea.current?.scrollTo(0, 0);
    setFilter(value);
    trackAnalyticsEvent("chart_filter", { direction });
  }

  function onRangeChange(nextRange: RangeKey) {
    scrollArea.current?.scrollTo(0, 0);
    setRange(nextRange);
    setFilter("");
    trackAnalyticsEvent("chart_range", { direction, range: nextRange });
  }

  return (
    <>
      <input className="table-filter" type="search" value={filter} onChange={(event) => onFilter(event.target.value)} placeholder="Filter values…" aria-label="Filter conversion chart" />
      <fieldset className="chart-range-controls">
        <legend>Show values</legend>
        <div>
          {rangeOptions.map((option) => (
            <button
              key={option.key}
              type="button"
              className={!hasFilter && range === option.key ? "active" : ""}
              aria-pressed={!hasFilter && range === option.key}
              onClick={() => onRangeChange(option.key)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <span className="subtle" aria-live="polite">{visibleRowCount} {visibleRowCount === 1 ? "value" : "values"} shown</span>
      </fieldset>
      <div
        className={`data-table-wrap${isCmChart ? " cm-chart-scroll" : " inch-chart-print-table"}`}
        ref={isCmChart ? scrollArea : undefined}
        role={isCmChart ? "region" : undefined}
        aria-label={isCmChart ? "Centimeters to inches chart" : undefined}
        tabIndex={isCmChart ? 0 : undefined}
      >
        <table>
          <caption>{direction === "in-to-cm" ? "Inches to centimeters conversion chart" : "Centimeters to inches conversion chart"}</caption>
          <thead><tr><th scope="col">{direction === "in-to-cm" ? "Inches" : "Centimeters"}</th><th scope="col">{direction === "in-to-cm" ? "Centimeters" : "Inches"}</th>{inchRows && <th scope="col">Millimeters</th>}<th scope="col">Details</th></tr></thead>
          <tbody>
            {visibleRowCount === 0 && <tr className="no-print"><td colSpan={inchRows ? 4 : 3} role="status">No matching conversions.</td></tr>}
            {rows.map((value) => {
              const row = rowByValue.get(value);
              const result = row ? round(row.cm) : direction === "in-to-cm" ? inchesToCm(value) : cmToInches(value);
              const resultLabel = `${formatNumber(result)} ${isCmChart ? "in" : "cm"}`;
              const linkResult = !isCmChart && isIndexedCmValue(result) && !isRoundedCmToInches(result, value);
              const sourceUnit = direction === "in-to-cm" ? (value === 1 ? "inch" : "inches") : "cm";
              return (
                <tr key={value} hidden={!isRowVisible(value)}>
                  <td>{row?.label ?? `${formatNumber(value)} ${isCmChart ? "cm" : "in"}`}</td>
                  <td>
                    {linkResult ? (
                      <Link prefetch={false} href={cmSlug(result)} aria-label={`Convert ${resultLabel} to inches`}>
                        {resultLabel}
                      </Link>
                    ) : resultLabel}
                  </td>
                  {inchRows && <td>{formatNumber(row?.mm ?? value * 25.4)} mm</td>}
                  <td>
                    {row && !row.href ? "Reference" : (
                      <Link prefetch={false} href={row?.href ?? (isCmChart ? cmSlug(value) : inchSlug(value))}>
                        View {formatNumber(value)} {sourceUnit}
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
