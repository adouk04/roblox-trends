import { describe, expect, it } from "vitest";
import { ccuDelta, ccuDeltaPct, compact, likePct, rankChange, visitsGrowthPerDay } from "./metrics";

describe("likePct", () => {
  it("computes up/(up+down)", () => expect(likePct(90, 10)).toBe(90));
  it("guards zero votes", () => expect(likePct(0, 0)).toBeNull());
  it("handles all-down", () => expect(likePct(0, 5)).toBe(0));
});

describe("ccu", () => {
  it("delta and pct", () => {
    expect(ccuDelta(150, 100)).toBe(50);
    expect(ccuDeltaPct(150, 100)).toBe(50);
    expect(ccuDelta(50, 100)).toBe(-50);
  });
  it("null when no earlier value or zero base", () => {
    expect(ccuDelta(5, null)).toBeNull();
    expect(ccuDeltaPct(5, 0)).toBeNull();
    expect(ccuDeltaPct(5, undefined)).toBeNull();
  });
});

describe("rankChange", () => {
  it("positive means moved up", () => expect(rankChange(5, 2)).toBe(3));
  it("negative means moved down", () => expect(rankChange(2, 5)).toBe(-3));
  it("null on unknown", () => expect(rankChange(null, 2)).toBeNull());
});

describe("visitsGrowthPerDay", () => {
  it("scales to per-day", () => {
    expect(visitsGrowthPerDay({ visits: 1000, at: "2026-01-01T00:00:00Z" }, { visits: 1500, at: "2026-01-01T12:00:00Z" })).toBe(1000);
  });
  it("null for non-positive interval or decreasing counter", () => {
    expect(visitsGrowthPerDay({ visits: 1, at: "2026-01-01T00:00:00Z" }, { visits: 2, at: "2026-01-01T00:00:00Z" })).toBeNull();
    expect(visitsGrowthPerDay({ visits: 9, at: "2026-01-01T00:00:00Z" }, { visits: 2, at: "2026-01-02T00:00:00Z" })).toBeNull();
  });
});

describe("compact", () => {
  it("formats", () => {
    expect(compact(1234567)).toBe("1.2M");
    expect(compact(null)).toBe("-");
  });
});
