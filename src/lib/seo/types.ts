import type { CellState } from "../dashboard/types";
import type { Tier, Trend } from "./compute";

// One month's worth of Search-Console-derived numbers for one client.
// CellState so a real absence (never synced this month, or search_console
// itself returned no_data for every day in it) stays distinct from a real
// zero — same discipline as the main dashboard.
export interface SeoMonthCell {
  month: string; // "YYYY-MM"
  clicks: CellState<number>;
  impressions: CellState<number>;
  avgPosition: CellState<number>;
}

// Where a row's traffic numbers come from — the Sheet's "Source" column.
// "gsc" = real Search Console clicks; "ahrefs" = no Search Console data in
// the window, so the tier uses Ahrefs' organic-traffic estimate instead;
// "none" = neither.
export type SeoSource = "gsc" | "ahrefs" | "none";

export interface SeoClientRow {
  clientId: string;
  clientName: string;
  // Bare domain from the client's Ahrefs or Search Console mapping.
  domain: string | null;
  source: SeoSource;
  // Ahrefs' monthly organic-traffic estimate — shown in place of clicks
  // (marked as an estimate) when source is "ahrefs".
  ahrefsTrafficEstimate: number | null;
  months: SeoMonthCell[]; // oldest -> newest, length MONTHS_SHOWN
  tier: Tier;
  trend: Trend;
  momPct: number | null;
  avg3: number | null;
  // Ahrefs-derived, latest available snapshot in the window.
  organicKeywords: CellState<number>;
  organicKeywordsTop3: CellState<number>;
  keywordsGained: CellState<number>;
  keywordsLost: CellState<number>;
  // Keywords at positions 11-20 ("page two" quick wins).
  keywordsPos11To20: CellState<number>;
  referringDomains: CellState<number>;
  newReferringDomains: number | null;
  // Editorial fields — current month, human-entered.
  seoOwner: string | null;
  // True when seoOwner wasn't set this month and was carried over from the
  // most recent earlier month that had one.
  seoOwnerCarried: boolean;
  status: string | null;
  hoursSpent: number | null;
  notes: string | null;
  prevMonthSummary: string | null; // last month's `notes`, read directly
}

export interface SeoPortfolioAggregates {
  tierCounts: Record<Tier, number>;
  portfolioMomPct: number | null;
  portfolio3moPct: number | null;
  newReferringDomainsSum: number;
}

export interface SeoDashboardData {
  generatedAt: Date;
  months: string[]; // the 3 "YYYY-MM" keys shown, oldest -> newest
  rows: SeoClientRow[];
  aggregates: SeoPortfolioAggregates;
}
