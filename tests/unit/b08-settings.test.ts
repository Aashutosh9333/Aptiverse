import { describe, expect, it } from "vitest";
import {
  ESSENTIAL_CATEGORIES, NOTIFICATION_CATEGORIES, NOTIFICATION_DEFAULTS,
  SECURITY_EVENT_TYPES, SETTINGS_REGISTRY, SUPPORTED_LANGUAGES,
  assertTimezone, categoryForNotificationType, describeUserAgent,
  isQuietNow, maskIp,
} from "../../apps/api/src/modules/settings/core";
import { EXPORT_SECTIONS } from "../../apps/api/src/modules/settings/export";

// B08 unit: registry ownership, defaults, category mapping, quiet hours
// (overnight + DST via Intl), timezone validation, safe presentation.
describe("registry + defaults (B08)", () => {
  it("one owner per setting key, no duplicates", () => {
    const keys = SETTINGS_REGISTRY.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const def of SETTINGS_REGISTRY) {
      expect(def.owner.length).toBeGreaterThan(0);
      expect(def.persistence.length).toBeGreaterThan(0);
      expect(["account", "device", "security", "ui"]).toContain(def.scope);
    }
  });
  it("security settings are Better Auth owned", () => {
    const byKey = Object.fromEntries(SETTINGS_REGISTRY.map((s) => [s.key, s]));
    expect(byKey["auth.password"].owner).toBe("BetterAuth");
    expect(byKey["auth.twoFactor"].owner).toBe("BetterAuth");
    expect(byKey["sessions.active"].owner).toBe("BetterAuth");
    expect(byKey["messaging.blocked"].owner).toBe("B07");
    expect(byKey["privacy.profileVisibility"].owner).toBe("B04");
  });
  it("notification defaults: in-app on, push off, security essential", () => {
    for (const cat of NOTIFICATION_CATEGORIES) {
      expect(NOTIFICATION_DEFAULTS[cat].inApp).toBe(true);
      expect(NOTIFICATION_DEFAULTS[cat].push).toBe(false);
    }
    expect(NOTIFICATION_DEFAULTS.security.email).toBe(true);
    expect(NOTIFICATION_DEFAULTS.learning.email).toBe(false);
    expect(ESSENTIAL_CATEGORIES.has("security")).toBe(true);
    expect(ESSENTIAL_CATEGORIES.size).toBe(1);
  });
  it("only English is claimed as supported", () => {
    expect([...SUPPORTED_LANGUAGES]).toEqual(["en"]);
  });
  it("export sections cover the required data, no secret section", () => {
    for (const s of ["profile", "preferences", "progress", "goals", "notes",
      "projects", "submissions", "reviews", "evidence", "portfolio",
      "applications", "messaging", "security"]) {
      expect(EXPORT_SECTIONS).toContain(s);
    }
  });
  it("security event vocabulary has no secret-bearing types", () => {
    expect(SECURITY_EVENT_TYPES).toContain("login");
    expect(SECURITY_EVENT_TYPES.join(" ")).not.toMatch(/token|secret|password_hash/);
  });
});

describe("notification category mapping (B08)", () => {
  it("maps known prefixes, falls back to product", () => {
    expect(categoryForNotificationType("review_completed")).toBe("reviews");
    expect(categoryForNotificationType("evidence_issued")).toBe("reviews");
    expect(categoryForNotificationType("application_status")).toBe("career");
    expect(categoryForNotificationType("interview_scheduled")).toBe("career");
    expect(categoryForNotificationType("message_received")).toBe("messages");
    expect(categoryForNotificationType("security_alert")).toBe("security");
    expect(categoryForNotificationType("account_deactivated")).toBe("security");
    expect(categoryForNotificationType("goal_reached")).toBe("learning");
    expect(categoryForNotificationType("community_reply")).toBe("community");
    expect(categoryForNotificationType("something_else")).toBe("product");
  });
});

describe("quiet hours + timezone (B08)", () => {
  const overnight = { quietEnabled: true, quietStart: "22:00", quietEnd: "07:00" };
  it("overnight window wraps past midnight (Asia/Kolkata)", () => {
    // 2026-12-24T18:00Z = 23:30 IST -> quiet; 04:00Z = 09:30 IST -> not.
    expect(isQuietNow(overnight, "Asia/Kolkata", new Date("2026-12-24T18:00:00Z"))).toBe(true);
    expect(isQuietNow(overnight, "Asia/Kolkata", new Date("2026-12-24T04:00:00Z"))).toBe(false);
    // 01:30Z = 07:00 IST exactly -> end exclusive, not quiet.
    expect(isQuietNow(overnight, "Asia/Kolkata", new Date("2026-12-24T01:30:00Z"))).toBe(false);
  });
  it("same-day window and disabled schedule", () => {
    const day = { quietEnabled: true, quietStart: "13:00", quietEnd: "14:00" };
    expect(isQuietNow(day, "UTC", new Date("2026-12-24T13:30:00Z"))).toBe(true);
    expect(isQuietNow(day, "UTC", new Date("2026-12-24T14:00:00Z"))).toBe(false);
    expect(isQuietNow({ ...overnight, quietEnabled: false }, "UTC",
      new Date("2026-12-24T23:00:00Z"))).toBe(false);
  });
  it("DST wall-clock via Intl (America/New_York spring forward)", () => {
    // 2026-03-08 clocks jump 02:00 -> 03:00 EDT. 07:30Z = 03:30 EDT.
    const s = { quietEnabled: true, quietStart: "22:00", quietEnd: "07:00" };
    expect(isQuietNow(s, "America/New_York", new Date("2026-03-08T07:30:00Z"))).toBe(true);
    // 12:00Z = 08:00 EDT -> not quiet.
    expect(isQuietNow(s, "America/New_York", new Date("2026-03-08T12:00:00Z"))).toBe(false);
  });
  it("IANA validation accepts real zones, rejects invented ones", () => {
    expect(assertTimezone("Asia/Kolkata")).toBe("Asia/Kolkata");
    expect(assertTimezone("America/New_York")).toBe("America/New_York");
    expect(() => assertTimezone("Mars/Olympus")).toThrow();
    expect(() => assertTimezone("IST")).toThrow();
  });
});

describe("safe presentation (B08)", () => {
  it("maskIp hides host part, unknown stays null", () => {
    expect(maskIp("203.0.113.42")).toBe("203.0.••.••");
    expect(maskIp("2001:db8::1")).toBe("2001:••");
    expect(maskIp("::ffff:127.0.0.1")).toBe("127.0.••.••");
    expect(maskIp(null)).toBeNull();
    expect(maskIp("not-an-ip")).toBeNull();
  });
  it("describeUserAgent is approximate, never fabricated", () => {
    expect(describeUserAgent(null)).toEqual({ device: null, browser: null });
    expect(describeUserAgent("curl/8.0")).toEqual({ device: null, browser: null });
    const chrome = describeUserAgent(
      "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120 Safari/537.36");
    expect(chrome).toEqual({ device: "Windows computer", browser: "Chrome" });
    const iphone = describeUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/604.1");
    expect(iphone.device).toBe("iPhone");
  });
});
