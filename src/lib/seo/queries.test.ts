import { describe, expect, it } from "vitest";
import { domainFromMappings, nowForNewestMonth, ownerFor, trailingCompleteMonths, type SeoMonthlyRecord } from "./queries";

const record = (seoOwner: string | null): SeoMonthlyRecord => ({ seoOwner, status: null, notes: null, hoursSpent: null });

describe("ownerFor", () => {
  it("uses this month's owner when set", () => {
    const byMonth = new Map([
      ["2026-09", record("Ali")],
      ["2026-10", record("Sam")],
    ]);
    expect(ownerFor(byMonth, "2026-10")).toEqual({ owner: "Sam", carried: false });
  });

  it("carries the latest earlier owner forward, like the Sheet does", () => {
    const byMonth = new Map([
      ["2026-07", record("Ali")],
      ["2026-08", record("Sam")],
      ["2026-09", record(null)],
    ]);
    expect(ownerFor(byMonth, "2026-10")).toEqual({ owner: "Sam", carried: true });
  });

  it("never takes an owner from a later month", () => {
    const byMonth = new Map([["2026-11", record("Future")]]);
    expect(ownerFor(byMonth, "2026-10")).toEqual({ owner: null, carried: false });
  });
});

describe("domainFromMappings", () => {
  it("prefers the Ahrefs domain", () => {
    expect(
      domainFromMappings([
        { platform: "search_console", externalId: "sc-domain:other.com" },
        { platform: "ahrefs", externalId: "acme.com" },
      ]),
    ).toBe("acme.com");
  });

  it("strips Search Console property prefixes", () => {
    expect(domainFromMappings([{ platform: "search_console", externalId: "sc-domain:acme.com" }])).toBe("acme.com");
    expect(domainFromMappings([{ platform: "search_console", externalId: "https://www.acme.com/" }])).toBe("acme.com");
  });

  it("returns null with no SEO mapping", () => {
    expect(domainFromMappings([{ platform: "meta", externalId: "123" }])).toBeNull();
  });
});

describe("nowForNewestMonth", () => {
  it("makes the chosen month the newest complete month", () => {
    expect(trailingCompleteMonths(nowForNewestMonth("2026-08"), 3)).toEqual(["2026-06", "2026-07", "2026-08"]);
    expect(trailingCompleteMonths(nowForNewestMonth("2026-12"), 3)).toEqual(["2026-10", "2026-11", "2026-12"]);
  });
});
