import { describe, expect, it } from "vitest";
import {
  PERMISSIONS, PRIVILEGED_PERMISSIONS, ROLE_PERMISSIONS,
} from "../../apps/api/src/modules/authorization/core";
import {
  COOKIE_INVENTORY, POLICY_KEYS, STATUS_SERVICES, TICKET_CATEGORIES,
  blocksToText, canTransitionTicket, compareBlocks,
  guestTokenMatches, newGuestToken, readingMinutes, slugifyTitle, validateAttachment,
} from "../../apps/api/src/modules/help/core";
import { blocksSchema } from "../../apps/api/src/modules/help/core";

// B11 unit: authorization matrix (Limited/Authorized), ticket lifecycle,
// safe structured content, attachment sniffing, guest tokens, cookies.

describe("B11 authorization matrix", () => {
  it("catalogue grew 52 -> 65 with B11, 68 with B12 community; publish is privileged", () => {
    expect(PERMISSIONS).toHaveLength(68);
    expect(new Set(PERMISSIONS).size).toBe(68);
    for (const p of [
      "admin.support.read_limited", "admin.support.write_limited",
      "admin.support.assign", "admin.support.analytics_limited",
      "admin.help.read", "admin.help.write", "admin.help.publish",
      "admin.help.analytics", "admin.policies.read", "admin.policies.write",
      "admin.policies.publish", "admin.status.read", "admin.status.write",
    ]) expect(PERMISSIONS).toContain(p);
    expect(PRIVILEGED_PERMISSIONS).toContain("admin.help.publish");
    expect(PRIVILEGED_PERMISSIONS).toContain("admin.policies.publish");
  });

  it("Authorized = explicit permission, not role title", () => {
    // Support manages articles only when granted admin.help.write.
    expect(ROLE_PERMISSIONS.SUPPORT_AGENT).not.toContain("admin.help.write");
    expect(ROLE_PERMISSIONS.SUPPORT_AGENT).not.toContain("admin.help.publish");
    // Admin publishes articles/policies only when explicitly granted.
    expect(ROLE_PERMISSIONS.PLATFORM_ADMIN).toContain("admin.help.write");
    expect(ROLE_PERMISSIONS.PLATFORM_ADMIN).not.toContain("admin.help.publish");
    expect(ROLE_PERMISSIONS.PLATFORM_ADMIN).not.toContain("admin.policies.publish");
    // Super admin holds them explicitly in its seeded set.
    expect(ROLE_PERMISSIONS.SUPER_ADMIN).toContain("admin.help.publish");
    expect(ROLE_PERMISSIONS.SUPER_ADMIN).toContain("admin.policies.publish");
  });

  it("Limited definitions: moderator assigned-only, support claim-only", () => {
    expect(ROLE_PERMISSIONS.MODERATOR).toContain("admin.support.read_limited");
    expect(ROLE_PERMISSIONS.MODERATOR).toContain("admin.support.write_limited");
    expect(ROLE_PERMISSIONS.MODERATOR).not.toContain("admin.support.read");
    expect(ROLE_PERMISSIONS.MODERATOR).not.toContain("admin.support.assign");
    expect(ROLE_PERMISSIONS.MODERATOR).not.toContain("admin.help.analytics");
    expect(ROLE_PERMISSIONS.SUPPORT_AGENT).toContain("admin.support.read");
    expect(ROLE_PERMISSIONS.SUPPORT_AGENT).toContain("admin.support.analytics_limited");
    expect(ROLE_PERMISSIONS.SUPPORT_AGENT).not.toContain("admin.support.assign");
    expect(ROLE_PERMISSIONS.SUPPORT_AGENT).not.toContain("admin.help.analytics");
    // Auditor: read-only help/policies/status, no ticket bodies.
    expect(ROLE_PERMISSIONS.AUDITOR).toContain("admin.help.read");
    expect(ROLE_PERMISSIONS.AUDITOR).toContain("admin.policies.read");
    expect(ROLE_PERMISSIONS.AUDITOR).not.toContain("admin.support.read");
    expect(ROLE_PERMISSIONS.AUDITOR.every(
      (p) => p.endsWith(".read") || p.endsWith(".read_limited"))).toBe(true);
  });
});

describe("ticket lifecycle", () => {
  it("reply alone never resolves; resolved/closed reopen only", () => {
    expect(canTransitionTicket("OPEN", "RESOLVED")).toBe(true);
    expect(canTransitionTicket("WAITING_USER", "IN_PROGRESS")).toBe(true);
    expect(canTransitionTicket("RESOLVED", "OPEN")).toBe(true);
    expect(canTransitionTicket("RESOLVED", "IN_PROGRESS")).toBe(false);
    expect(canTransitionTicket("CLOSED", "OPEN")).toBe(true);
    expect(canTransitionTicket("CLOSED", "RESOLVED")).toBe(false);
    expect(canTransitionTicket("OPEN", "OPEN")).toBe(false);
  });
  it("categories cover the task list", () => {
    expect([...TICKET_CATEGORIES]).toEqual([
      "account", "security", "learning", "project", "review", "portfolio",
      "recruitment", "technical", "privacy", "bug", "feature", "other",
    ]);
  });
});

describe("structured content safety", () => {
  it("rejects executable markup blocks", () => {
    expect(blocksSchema.safeParse([
      { id: "a", type: "paragraph", text: "<script>alert(1)</script>" },
    ]).success).toBe(false);
    expect(blocksSchema.safeParse([
      { id: "a", type: "paragraph", text: "Safe guidance." },
      { id: "b", type: "heading", level: 2, title: "Steps" },
      { id: "c", type: "list", items: ["One", "Two"] },
      { id: "d", type: "code", code: "npm test" },
    ]).success).toBe(true);
  });
  it("extracts text, reading time, slugs, diffs", () => {
    const blocks = [
      { id: "a", type: "heading", title: "Hello World" },
      { id: "b", type: "paragraph", text: "Body text here." },
    ] as never[];
    expect(blocksToText(blocks)).toContain("Hello World");
    expect(readingMinutes(blocksToText(blocks))).toBeGreaterThanOrEqual(1);
    expect(slugifyTitle("Hello, World! 2026")).toBe("hello-world-2026");
    const changes = compareBlocks(blocks, [
      { id: "a", type: "heading", title: "Hello World" },
      { id: "b", type: "paragraph", text: "Changed." },
      { id: "c", type: "paragraph", text: "Added." },
    ] as never[]);
    expect(changes.changed).toContain("b");
    expect(changes.added).toContain("c");
  });
});

describe("attachments", () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  it("accepts sniffed images/logs with safe names; content wins over name", () => {
    expect(validateAttachment("shot.png", png).fileName).toBe("shot.png");
    expect(validateAttachment("a.log", Buffer.from("plain log line\n")).mimeType).toBe("text/plain");
    const renamed = validateAttachment("../../evil.sh", png);
    expect(renamed.fileName).toBe("evil.png");
    // Spoofed extension is corrected to the sniffed type, never executed.
    expect(validateAttachment("x.png", Buffer.from("plain text")).fileName).toBe("x.txt");
    expect(validateAttachment("x.html", Buffer.from("<html>hi</html>")).fileName).toBe("x.txt");
  });
  it("rejects executables, scripts and oversize", () => {
    expect(() => validateAttachment("x.png", Buffer.from([0x4d, 0x5a, 1, 2]))).toThrow();
    expect(() => validateAttachment("x.txt", Buffer.from("#!/bin/sh\necho hi"))).toThrow();
    expect(() => validateAttachment("big.txt", Buffer.alloc(5_000_001))).toThrow();
    expect(() => validateAttachment("empty.txt", Buffer.alloc(0))).toThrow();
  });
});

describe("guest recovery tokens", () => {
  it("hash-only storage, constant-time match", () => {
    const { token, hash } = newGuestToken();
    expect(hash).not.toContain(token);
    expect(guestTokenMatches(token, hash)).toBe(true);
    expect(guestTokenMatches("wrong", hash)).toBe(false);
    expect(guestTokenMatches(token, null)).toBe(false);
  });
});

describe("cookies, policies, status catalogues", () => {
  it("only necessary cookie is implemented; optional default off", () => {
    const implemented = COOKIE_INVENTORY.filter((c) => c.implemented);
    expect(implemented.map((c) => c.category)).toEqual(["necessary"]);
    expect(COOKIE_INVENTORY.map((c) => c.category)).toEqual([
      "necessary", "functional", "analytics", "marketing",
    ]);
  });
  it("nine policy keys and six public services", () => {
    expect(POLICY_KEYS).toHaveLength(9);
    expect(STATUS_SERVICES.map((s) => s.id)).toEqual([
      "web", "learning", "auth", "projects", "recruitment", "messaging",
    ]);
  });
});
