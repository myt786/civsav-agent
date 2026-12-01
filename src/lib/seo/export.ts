import type { CellState } from "../dashboard/types";
import type { Tier, Trend } from "./compute";
import type { SeoClientRow, SeoSource } from "./types";

// CSV export of the /seo portfolio, laid out like the team's Google Sheet
// (seo-ai-tool's build_dashboard.py): the same columns in the same order,
// so it can be pasted into or compared against the Sheet. No server
// imports, so the table can build the file in the browser.

const TIER_LABEL: Record<Tier, string> = {
  strong: "Strong",
  moderate: "Moderate",
  small: "Small",
  minimal: "Minimal",
  no_data: "No Data",
};

const TREND_LABEL: Record<Trend, string> = {
  growing_fast: "Growing fast",
  growing: "Growing",
  stable: "Stable",
  declining: "Declining",
  falling_fast: "Falling fast",
  low_vol: "Low Vol",
  unknown: "",
};

const SOURCE_LABEL: Record<SeoSource, string> = { gsc: "GSC", ahrefs: "Ahrefs", none: "None" };

function monthShort(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleString("en-US", { month: "short" });
}

function num(cell: CellState<number> | undefined): number | null {
  return cell && (cell.kind === "ok" || cell.kind === "unverified") ? cell.value : null;
}

function csvField(value: string | number | null): string {
  if (value === null) return "";
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildSeoCsv(rows: SeoClientRow[], months: string[], aiRecs: Record<string, string> = {}): string {
  const header = [
    "Client",
    "Domain",
    "Source",
    "Tier",
    ...months.map(monthShort),
    "3-mo Avg",
    "Trend",
    "MoM %",
    "Impressions",
    "Avg Position",
    "Keywords",
    "Top 3",
    "Kw 11-20",
    "New Refdom.",
    "Kw Gained",
    "Kw Lost",
    "SEO Owner",
    "Hours Spent",
    "Status",
    "Notes / Action Items",
    "Prev. Month Summary",
    "AI Recommendations",
  ];

  const lines = rows.map((r) => {
    const newest = r.months[r.months.length - 1];
    // Ahrefs-sourced rows carry their estimate in the newest month only,
    // same as the Sheet.
    const monthValues = r.months.map((m, i) =>
      r.source === "ahrefs" && i === r.months.length - 1 ? r.ahrefsTrafficEstimate : num(m.clicks),
    );
    const position = num(newest?.avgPosition);
    return [
      r.clientName,
      r.domain,
      SOURCE_LABEL[r.source],
      TIER_LABEL[r.tier],
      ...monthValues,
      r.avg3 === null ? null : Math.round(r.avg3),
      TREND_LABEL[r.trend],
      r.momPct === null ? null : `${(r.momPct * 100).toFixed(1)}%`,
      num(newest?.impressions),
      position === null ? null : Number(position.toFixed(1)),
      num(r.organicKeywords),
      num(r.organicKeywordsTop3),
      num(r.keywordsPos11To20),
      r.newReferringDomains,
      num(r.keywordsGained),
      num(r.keywordsLost),
      r.seoOwner,
      r.hoursSpent,
      r.status,
      r.notes,
      r.prevMonthSummary,
      aiRecs[r.clientId] ?? null,
    ]
      .map(csvField)
      .join(",");
  });

  return [header.map(csvField).join(","), ...lines].join("\r\n");
}
