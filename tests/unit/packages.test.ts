import { describe, expect, it } from "vitest";
import {
  assertTestDatabase,
  isLocalDatabase,
  isTestDatabase,
  maskDatabaseUrl,
  parseDatabaseUrl,
} from "../../packages/database/src/index";
import {
  decisionSchema,
  noteUpdateSchema,
  paginationSchema,
  parseWith,
  revisionCreateSchema,
  signUpSchema,
} from "../../packages/validation/src/index";
import { canReview, isRole } from "../../packages/config/src/index";

// Unit coverage for the shared packages (B00 slice C made them real).
// These guard the contracts the API and the integration suite rely on —
// especially assertTestDatabase, which protects non-test databases.

describe("@aptiverse/database", () => {
  it("parses postgres URLs and rejects others", () => {
    const parsed = parseDatabaseUrl(
      "postgresql://aptiverse:secret@127.0.0.1:5433/aptiverse_test?schema=public",
    );
    expect(parsed).toMatchObject({
      protocol: "postgresql",
      host: "127.0.0.1",
      port: 5433,
      database: "aptiverse_test",
      username: "aptiverse",
      hasPassword: true,
    });
    expect(parsed?.paramNames).toContain("schema");
    expect(parseDatabaseUrl("mysql://u:p@h/db")).toBeNull();
    expect(parseDatabaseUrl("not a url")).toBeNull();
  });

  it("masks passwords and never echoes unparseable input", () => {
    const masked = maskDatabaseUrl(
      "postgresql://aptiverse:supersecret@127.0.0.1:5433/aptiverse",
    );
    expect(masked).not.toContain("supersecret");
    expect(maskDatabaseUrl("garbage-with-secret")).toBe(
      "***invalid-database-url***",
    );
  });

  it("recognises test databases by segment, not substring", () => {
    expect(isTestDatabase("postgresql://u:p@h/aptiverse_test")).toBe(true);
    expect(isTestDatabase("postgresql://u:p@h/test_aptiverse")).toBe(true);
    expect(isTestDatabase("aptiverse-test")).toBe(true);
    expect(isTestDatabase("postgresql://u:p@h/aptiverse")).toBe(false);
    // "latest"/"contest" contain "test" but are not test databases.
    expect(isTestDatabase("postgresql://u:p@h/latest")).toBe(false);
    expect(isTestDatabase("postgresql://u:p@h/contest")).toBe(false);
  });

  it("assertTestDatabase throws for non-test targets", () => {
    expect(() =>
      assertTestDatabase("postgresql://u:p@h/aptiverse", "truncate"),
    ).toThrow(/not a test database/);
    expect(() =>
      assertTestDatabase("postgresql://u:p@h/aptiverse_test", "truncate"),
    ).not.toThrow();
  });

  it("detects local databases", () => {
    expect(isLocalDatabase("postgresql://u:p@127.0.0.1:5433/db")).toBe(true);
    expect(isLocalDatabase("postgresql://u:p@db.example.com/db")).toBe(false);
  });
});

describe("@aptiverse/validation", () => {
  it("pagination defaults and bounds", () => {
    expect(paginationSchema.parse({})).toEqual({ limit: 20, offset: 0 });
    expect(paginationSchema.parse({ limit: "5", offset: "10" })).toEqual({
      limit: 5,
      offset: 10,
    });
    expect(paginationSchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(paginationSchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(paginationSchema.safeParse({ offset: -1 }).success).toBe(false);
  });

  it("sign-up requires a valid email and 8+ char password", () => {
    expect(
      signUpSchema.safeParse({
        name: "A",
        email: "a@example.com",
        password: "12345678",
      }).success,
    ).toBe(true);
    expect(
      signUpSchema.safeParse({
        name: "A",
        email: "not-an-email",
        password: "12345678",
      }).success,
    ).toBe(false);
    expect(
      signUpSchema.safeParse({
        name: "A",
        email: "a@example.com",
        password: "short",
      }).success,
    ).toBe(false);
  });

  it("note update requires the optimistic-lock revision", () => {
    expect(noteUpdateSchema.safeParse({ title: "x" }).success).toBe(false);
    expect(
      noteUpdateSchema.safeParse({ title: "x", revision: 2 }).success,
    ).toBe(true);
  });

  it("revision requires a GitHub PR URL", () => {
    const base = { summary: "Implemented the thing.", acSelf: 8 };
    expect(
      revisionCreateSchema.safeParse({
        ...base,
        prUrl: "https://github.com/org/repo/pull/12",
      }).success,
    ).toBe(true);
    expect(
      revisionCreateSchema.safeParse({
        ...base,
        prUrl: "https://example.com/pull/12",
      }).success,
    ).toBe(false);
  });

  it("decision requires exactly 10 criteria", () => {
    expect(
      decisionSchema.safeParse({
        decision: "accepted",
        criteria: Array(10).fill(true),
      }).success,
    ).toBe(true);
    expect(
      decisionSchema.safeParse({
        decision: "accepted",
        criteria: Array(9).fill(true),
      }).success,
    ).toBe(false);
  });

  it("parseWith returns a discriminated result", () => {
    const ok = parseWith(paginationSchema, { limit: 3 });
    expect(ok.ok).toBe(true);
    const bad = parseWith(paginationSchema, { limit: 0 });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.issues.length).toBeGreaterThan(0);
  });
});

describe("@aptiverse/config", () => {
  it("role helpers", () => {
    expect(isRole("learner")).toBe(true);
    expect(isRole("superuser")).toBe(false);
    expect(canReview("reviewer")).toBe(true);
    expect(canReview("admin")).toBe(true);
    expect(canReview("learner")).toBe(false);
    expect(canReview(null)).toBe(false);
    expect(canReview(undefined)).toBe(false);
  });
});
