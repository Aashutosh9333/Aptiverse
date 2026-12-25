import { describe, expect, it } from "vitest";
import {
  MATRIX, MATRIX_ROWS, PERMISSIONS, PRIVILEGED_PERMISSIONS,
  ROLE_PERMISSIONS, SYSTEM_ROLES,
} from "../../apps/api/src/modules/authorization/core";
import { maskIp, redact } from "../../apps/api/src/modules/audit/core";
import { csvCell, publicId, toCsv } from "../../apps/api/src/modules/admin/shared";
import {
  canTransitionCase, DECISION_TYPES, ENFORCEMENT_KINDS, isPolicyCode,
  POLICIES, REPORT_CATEGORIES, TARGET_TYPES,
} from "../../apps/api/src/modules/moderation/taxonomy";
import { CONFIG_DEFS, validateConfigValue } from "../../apps/api/src/modules/platform-config/core";
import { evaluateFlag, FLAG_DEFS, rolloutBucket } from "../../apps/api/src/modules/feature-flags/core";

// B10 unit: authoritative 5x13 matrix, permission catalogue, taxonomy,
// audit redaction, CSV injection, flag rollout, typed config, public ids.

describe("permission matrix (B10)", () => {
  it("is exactly 5 roles x 13 capabilities with authoritative levels", () => {
    expect(SYSTEM_ROLES).toEqual([
      "SUPER_ADMIN", "PLATFORM_ADMIN", "MODERATOR", "SUPPORT_AGENT", "AUDITOR",
    ]);
    expect(MATRIX_ROWS).toHaveLength(13);
    const expected: Record<string, string[]> = {
      Dashboard: ["Full", "Full", "Limited", "Limited", "Full"],
      Users: ["Full", "Full", "Limited", "Limited", "Read"],
      "Privileged roles": ["Full", "None", "None", "None", "Read"],
      Permissions: ["Full", "None", "None", "None", "Read"],
      Organizations: ["Full", "Full", "Limited", "None", "Read"],
      Reports: ["Full", "Full", "Full", "Limited", "Read"],
      Investigation: ["Full", "Full", "Full", "None", "Limited"],
      "Content removal": ["Full", "Full", "Full", "None", "None"],
      "Temporary suspension": ["Full", "Full", "Limited", "None", "None"],
      "Permanent suspension": ["Approval", "Approval", "None", "None", "None"],
      Appeals: ["Full", "Full", "Authorized", "None", "Read"],
      Configuration: ["Full", "Limited", "None", "None", "Read"],
      Audit: ["Full", "Limited", "Limited", "None", "Full"],
    };
    for (const row of MATRIX_ROWS) {
      expect(SYSTEM_ROLES.map((r) => MATRIX[row][r]), row).toEqual(expected[row]);
    }
  });

  it("auditor is read-only; support has no enforcement; moderator appeals are assigned-only", () => {
    const auditor = ROLE_PERMISSIONS.AUDITOR;
    expect(auditor.every((p) => p.endsWith(".read") || p.endsWith(".read_limited"))).toBe(true);
    const support = ROLE_PERMISSIONS.SUPPORT_AGENT;
    expect(support.some((p) => p.includes("enforce") || p.includes("suspend") || p.includes("remove"))).toBe(false);
    expect(ROLE_PERMISSIONS.MODERATOR).toContain("admin.appeals.decide_assigned");
    expect(ROLE_PERMISSIONS.MODERATOR).not.toContain("admin.appeals.decide");
    expect(ROLE_PERMISSIONS.MODERATOR).not.toContain("admin.users.suspend_permanent");
    expect(ROLE_PERMISSIONS.PLATFORM_ADMIN).not.toContain("admin.roles.manage");
    expect(ROLE_PERMISSIONS.SUPER_ADMIN).toContain("admin.roles.manage");
  });

  it("catalogue is admin.*/community.* deny-by-default with privileged subset", () => {
    expect(PERMISSIONS).toHaveLength(68); // B11 catalogue + B12 community.*
    expect(PERMISSIONS.every((p) => p.startsWith("admin.") || p.startsWith("community."))).toBe(true);
    expect(new Set(PERMISSIONS).size).toBe(68);
    for (const p of PRIVILEGED_PERMISSIONS) {
      expect(PERMISSIONS).toContain(p);
      // Moderator/support/auditor never hold privileged permissions.
      expect(ROLE_PERMISSIONS.MODERATOR).not.toContain(p);
      expect(ROLE_PERMISSIONS.SUPPORT_AGENT).not.toContain(p);
      expect(ROLE_PERMISSIONS.AUDITOR).not.toContain(p);
    }
    // Role/permission management itself is super-admin only.
    expect(ROLE_PERMISSIONS.PLATFORM_ADMIN).not.toContain("admin.roles.manage");
    expect(ROLE_PERMISSIONS.PLATFORM_ADMIN).not.toContain("admin.permissions.manage");
    for (const role of SYSTEM_ROLES) {
      for (const p of ROLE_PERMISSIONS[role]) expect(PERMISSIONS).toContain(p);
    }
  });
});

describe("taxonomy (B10)", () => {
  it("categories, targets, policies, decisions, enforcement kinds", () => {
    expect(REPORT_CATEGORIES).toHaveLength(13);
    expect(TARGET_TYPES).toHaveLength(12); // + B12 discussion_thread/discussion_post
    expect(POLICIES).toHaveLength(8);
    expect(isPolicyCode("POL-SPAM")).toBe(true);
    expect(isPolicyCode("POL-NOPE")).toBe(false);
    expect(DECISION_TYPES).toContain("PERMANENT_SUSPENSION");
    expect(ENFORCEMENT_KINDS).toContain("CONTENT_REMOVAL");
    // Every category maps to at least one policy.
    for (const c of REPORT_CATEGORIES) {
      expect(POLICIES.some((p) => (p.categories as string[]).includes(c)), c).toBe(true);
    }
  });

  it("case transitions reject illegal jumps", () => {
    expect(canTransitionCase("OPEN", "ASSIGNED")).toBe(true);
    expect(canTransitionCase("RESOLVED", "INVESTIGATING")).toBe(true); // reopen
    expect(canTransitionCase("CLOSED", "OPEN")).toBe(false);
    expect(canTransitionCase("ESCALATED", "OPEN")).toBe(false);
  });
});

describe("audit redaction + IP masking (B10)", () => {
  it("strips secret-shaped keys and truncates", () => {
    const out = redact({
      password: "x", token: "y", totpSecret: "z", nested: { apiKey: "k", ok: 1 },
      long: "a".repeat(5000),
    }) as Record<string, unknown>;
    expect(JSON.stringify(out)).not.toContain('"x"');
    expect((out.nested as Record<string, unknown>).ok).toBe(1);
    expect(String(out.long).length).toBeLessThan(2100);
  });
  it("masks IPs", () => {
    expect(maskIp("203.0.113.42")).toBe("203.0.113.0");
    expect(maskIp(null)).toBeNull();
  });
});

describe("CSV injection + public ids (B10)", () => {
  it("escapes formula-leading cells", () => {
    expect(csvCell("=2+2")).toBe("\"'=2+2\"");
    expect(csvCell("+cmd")).toBe("\"'+cmd\"");
    expect(csvCell("@sum")).toBe("\"'@sum\"");
    expect(csvCell('a"b')).toBe('"a""b"');
    expect(toCsv(["h"], [["a", "=b"]])).toContain("'=b");
  });
  it("public ids are prefixed and unique-ish", () => {
    const ids = new Set(Array.from({ length: 200 }, () => publicId("MOD")));
    expect([...ids][0]).toMatch(/^MOD-\d{4}-[A-Z0-9]{6}$/);
    expect(ids.size).toBeGreaterThan(190);
  });
});

describe("feature flags (B10)", () => {
  it("registry defaults: unfinished features off", () => {
    expect(FLAG_DEFS).toHaveLength(12);
    const byKey = new Map(FLAG_DEFS.map((f) => [f.key, f.defaultEnabled]));
    expect(byKey.get("ai_tutor")).toBe(false);
    expect(byKey.get("community_threads")).toBe(false);
    expect(byKey.get("messaging")).toBe(true);
    expect(byKey.get("registration")).toBe(true);
  });
  it("rollout is deterministic; audience overrides; disabled wins", () => {
    expect(rolloutBucket("ai_tutor", "user-1")).toBe(rolloutBucket("ai_tutor", "user-1"));
    const flag = { key: "x", enabled: true, rolloutPercent: 0, audience: { userIds: ["u1"] } };
    expect(evaluateFlag(flag, { userId: "u1" })).toBe(true);
    expect(evaluateFlag(flag, { userId: "u2" })).toBe(false);
    expect(evaluateFlag({ ...flag, enabled: false }, { userId: "u1" })).toBe(false);
    expect(evaluateFlag(
      { key: "x", enabled: true, rolloutPercent: 0, audience: { roles: ["MODERATOR"] } },
      { userId: "u2", roles: ["MODERATOR"] },
    )).toBe(true);
    expect(evaluateFlag(
      { key: "x", enabled: true, rolloutPercent: 100, audience: {} }, {},
    )).toBe(true);
  });
});

describe("typed config (B10)", () => {
  it("21 keys; secret/unknown keys rejected; types enforced", () => {
    expect(CONFIG_DEFS).toHaveLength(21);
    expect(() => validateConfigValue("database.url", "postgres://x")).toThrow();
    expect(() => validateConfigValue("jwt.secret", "x")).toThrow();
    expect(() => validateConfigValue("registration.open", "yes")).toThrow();
    expect(validateConfigValue("registration.open", false)).toBe(false);
    expect(() => validateConfigValue("platform.defaultPageSize", 10_000)).toThrow();
  });
});
