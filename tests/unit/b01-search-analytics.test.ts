import { describe, expect, it } from "vitest";
import {
  looksSensitive,
  normalizeQuery,
  TRENDING_MIN_COUNT,
} from "../../apps/api/src/modules/search/service";
import {
  dateKeyInTz,
  parseRange,
} from "../../apps/api/src/modules/analytics/service";
import { ACHIEVEMENT_DEFS } from "../../apps/api/src/modules/activity/service";
import {
  analyticsRangeSchema,
  globalSearchQuerySchema,
  goalCreateSchema,
  parseWith,
} from "../../packages/validation/src/index";

// B01 unit coverage: pure helpers + shared validation contracts.

describe("search query normalization + privacy guard", () => {
  it("normalizes case and whitespace", () => {
    expect(normalizeQuery("  React   Hooks ")).toBe("react hooks");
    expect(normalizeQuery("")).toBe("");
  });

  it("keeps emails and phone-like queries out of trending", () => {
    expect(looksSensitive("someone@example.com")).toBe(true);
    expect(looksSensitive("+91 98765 43210")).toBe(true);
    expect(looksSensitive("react hooks")).toBe(false);
    expect(looksSensitive("apt-104")).toBe(false);
  });

  it("trending requires a minimum aggregate count", () => {
    expect(TRENDING_MIN_COUNT).toBeGreaterThanOrEqual(3);
  });
});

describe("analytics range + timezone", () => {
  it("defaults to 30 days UTC and bounds days", () => {
    expect(parseRange({}).days).toBe(30);
    expect(parseRange({ days: "366" }).days).toBe(366);
    expect(() => parseRange({ days: "367" })).toThrow();
    expect(() => parseRange({ days: "0" })).toThrow();
    expect(() => parseRange({ days: "abc" })).toThrow();
  });

  it("rejects unknown timezones, accepts IANA names", () => {
    expect(parseRange({ tz: "Asia/Kolkata" }).tz).toBe("Asia/Kolkata");
    expect(() => parseRange({ tz: "Mars/Olympus" })).toThrow();
  });

  it("buckets instants by local calendar date", () => {
    // 2026-12-24T20:00Z is already 2026-12-25 in Kolkata (+05:30).
    const instant = new Date("2026-12-24T20:00:00.000Z");
    expect(dateKeyInTz(instant, "UTC")).toBe("2026-12-24");
    expect(dateKeyInTz(instant, "Asia/Kolkata")).toBe("2026-12-25");
  });
});

describe("achievement definitions", () => {
  it("are deterministic, unique and threshold-based", () => {
    const codes = ACHIEVEMENT_DEFS.map((d) => d.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const def of ACHIEVEMENT_DEFS) {
      expect(def.threshold).toBeGreaterThan(0);
      expect(def.title.length).toBeGreaterThan(0);
    }
  });
});

describe("shared B01 validation schemas", () => {
  it("bounds search pagination and query length", () => {
    expect(parseWith(globalSearchQuerySchema, { q: "react" }).ok).toBe(true);
    expect(parseWith(globalSearchQuerySchema, { q: "x".repeat(101) }).ok).toBe(false);
    expect(parseWith(globalSearchQuerySchema, { limit: "51" }).ok).toBe(false);
    expect(parseWith(globalSearchQuerySchema, { type: "job" }).ok).toBe(false);
  });

  it("bounds analytics range", () => {
    expect(parseWith(analyticsRangeSchema, { days: "90" }).ok).toBe(true);
    expect(parseWith(analyticsRangeSchema, { days: "400" }).ok).toBe(false);
  });

  it("validates goal creation", () => {
    expect(
      parseWith(goalCreateSchema, { title: "Learn JS", targetValue: 5 }).ok,
    ).toBe(true);
    expect(
      parseWith(goalCreateSchema, { title: "x", targetValue: 5 }).ok,
    ).toBe(false);
    expect(
      parseWith(goalCreateSchema, { title: "Learn JS", targetValue: -1 }).ok,
    ).toBe(false);
    expect(
      parseWith(goalCreateSchema, {
        title: "Learn JS",
        targetValue: 5,
        metricType: "points",
      }).ok,
    ).toBe(false);
  });
});
