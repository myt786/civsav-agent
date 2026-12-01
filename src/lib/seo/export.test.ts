import { describe, expect, it } from "vitest";
import { buildSeoCsv } from "./export";
import type { SeoClientRow } from "./types";

const months = ["2026-08", "2026-09", "2026-10"];

function row(overrides: Partial<SeoClientRow>): SeoClientRow {
  return {
    clientId: "c1",
    clientName: "Acme",
    domain: "acme.com",
    source: "gsc",
    ahrefsTrafficEstimate: null,
    months: months.map((month, i) => ({
      month,
      clicks: { kind: "ok", value: [100, 200, 300][i] },
      impressions: { kind: "ok", value: 5000 },
      avgPosition: { kind: "ok", value: 12.345 },
    })),
    tier: "small",
    trend: "growing_fast",
    momPct: 0.5,
    avg3: 200,
    organicKeywords: { kind: "ok", value: 120 },
    organicKeywordsTop3: { kind: "ok", value: 8 },
    keywordsGained: { kind: "ok", value: 10 },
    keywordsLost: { kind: "unverified", value: 4 },
    keywordsPos11To20: { kind: "ok", value: 22 },
    referringDomains: { kind: "ok", value: 50 },
    newReferringDomains: 3,
    seoOwner: "Sam",
    seoOwnerCarried: false,
    status: "Done",
    hoursSpent: 2.5,
    notes: 'Fixed titles, "home" page',
    prevMonthSummary: null,
    ...overrides,
  };
}

describe("buildSeoCsv", () => {
  it("uses the Sheet's column order with month names as headers", () => {
    const [header] = buildSeoCsv([], months).split("\r\n");
    expect(header).toBe(
      "Client,Domain,Source,Tier,Aug,Sep,Oct,3-mo Avg,Trend,MoM %,Impressions,Avg Position,Keywords,Top 3,Kw 11-20,New Refdom.,Kw Gained,Kw Lost,SEO Owner,Hours Spent,Status,Notes / Action Items,Prev. Month Summary,AI Recommendations",
    );
  });

  it("writes one row per client, quoting text with commas or quotes", () => {
    const [, line] = buildSeoCsv([row({})], months, { c1: "Do more, faster" }).split("\r\n");
    expect(line).toBe(
      'Acme,acme.com,GSC,Small,100,200,300,200,Growing fast,50.0%,5000,12.3,120,8,22,3,10,4,Sam,2.5,Done,"Fixed titles, ""home"" page",,"Do more, faster"',
    );
  });

  it("puts the Ahrefs estimate in the newest month for Ahrefs-sourced rows", () => {
    const noClicks = months.map((month) => ({
      month,
      clicks: { kind: "no_data" as const },
      impressions: { kind: "no_data" as const },
      avgPosition: { kind: "no_data" as const },
    }));
    const [, line] = buildSeoCsv(
      [row({ source: "ahrefs", ahrefsTrafficEstimate: 420, months: noClicks, trend: "unknown", momPct: null, avg3: null })],
      months,
    ).split("\r\n");
    expect(line.startsWith("Acme,acme.com,Ahrefs,Small,,,420,,,,,")).toBe(true);
  });
});
