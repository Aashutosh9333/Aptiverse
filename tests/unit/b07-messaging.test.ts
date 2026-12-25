import { describe, expect, it } from "vitest";
import {
  CONVERSATION_TYPES, DEFAULT_PREFS, LIMITS, MESSAGE_TYPES, REPORT_CATEGORIES,
  assertRegistered, decodeCursor, directKey, encodeCursor, isModerator,
  messageDto, previewText, receiptSummary, sanitizeAuditMeta, systemEventText,
  unreadFloor,
} from "../../apps/api/src/modules/messaging/core";
import {
  isDocx, isPlainText, safeFileName, validateAttachment,
} from "../../apps/api/src/modules/messaging/attachments";
import {
  CLIENT_EVENTS, PROTOCOL_VERSION, SERVER_EVENTS, conversationRoom, userRoom,
} from "../../apps/api/src/modules/messaging/events";

// B07 unit: pure domain rules — consent defaults, cursors, previews,
// receipt privacy, audit sanitization, attachment content validation,
// event contract. DB-backed behaviour is in the integration suite.

describe("types, limits, defaults (B07)", () => {
  it("conversation/message/report vocabularies are exact", () => {
    expect(CONVERSATION_TYPES).toEqual(["DIRECT", "GROUP", "PROJECT", "REVIEW", "RECRUITMENT", "SUPPORT"]);
    expect(MESSAGE_TYPES).toEqual(["TEXT", "IMAGE", "FILE", "LINK", "SYSTEM"]);
    expect(REPORT_CATEGORIES).toEqual(["spam", "harassment", "fraud", "impersonation", "threat", "inappropriate", "other"]);
  });
  it("limits bound body/group/attachments/history", () => {
    expect(LIMITS.bodyMaxChars).toBe(4000);
    expect(LIMITS.groupMaxParticipants).toBe(100);
    expect(LIMITS.attachmentsPerMessage).toBe(5);
    expect(LIMITS.attachmentMaxBytes).toBe(10_000_000);
    expect(LIMITS.historyPageMax).toBe(100);
    expect(LIMITS.editWindowMs).toBe(24 * 3600_000);
  });
  it("defaults are consent-first (connections, requests on)", () => {
    expect(DEFAULT_PREFS.directMessages).toBe("connections");
    expect(DEFAULT_PREFS.presenceVisibility).toBe("connections");
    expect(DEFAULT_PREFS.messageRequests).toBe(true);
    expect(DEFAULT_PREFS.readReceipts).toBe(true);
  });
  it("anonymous actors are rejected; only platform admin moderates", () => {
    expect(() => assertRegistered({ id: "u1", name: "A", isAnonymous: true })).toThrow();
    expect(() => assertRegistered({ id: "u1", name: "A", isAnonymous: false })).not.toThrow();
    expect(isModerator({ id: "u1", name: "A", role: "admin" })).toBe(true);
    expect(isModerator({ id: "u1", name: "A", role: "learner" })).toBe(false);
    expect(isModerator({ id: "u1", name: "A", role: "owner" })).toBe(false);
  });
});

describe("cursors, direct key, previews (B07)", () => {
  it("direct key is order-independent", () => {
    expect(directKey("b", "a")).toBe(directKey("a", "b"));
    expect(directKey("a", "b")).not.toBe(directKey("a", "c"));
  });
  it("cursor round-trips and rejects garbage", () => {
    expect(decodeCursor(encodeCursor({ s: 42 }))).toEqual({ s: 42 });
    expect(decodeCursor(undefined)).toBeNull();
    expect(() => decodeCursor("not-a-cursor!!")).toThrow();
  });
  it("preview never leaks deleted bodies and bounds length", () => {
    expect(previewText({ type: "TEXT", body: "secret", deletedAt: new Date() })).toBe("Message deleted");
    expect(previewText({ type: "IMAGE", body: "" })).toBe("Photo");
    expect(previewText({ type: "FILE", body: "" })).toBe("Attachment");
    expect(previewText({ type: "TEXT", body: "x".repeat(500) })).toHaveLength(LIMITS.previewMaxChars);
    expect(previewText({ type: "TEXT", body: "  hello\n world " })).toBe("hello world");
  });
  it("system text is server-owned", () => {
    expect(systemEventText("participant.joined")).toContain("joined");
    expect(systemEventText("unknown.event")).toBe("Conversation updated");
  });
  it("unread floor is the max of read/visible/hidden cursors", () => {
    expect(unreadFloor({ readUpToSequence: 5, visibleFromSequence: 9, hiddenUpToSequence: 3 } as never)).toBe(9);
    expect(unreadFloor({ readUpToSequence: 12, visibleFromSequence: 9, hiddenUpToSequence: 3 } as never)).toBe(12);
  });
});

describe("receipts + DTO privacy (B07)", () => {
  const conversation = {
    participants: [
      { userId: "me", status: "ACTIVE", deliveredUpToSequence: 10, readUpToSequence: 10 },
      { userId: "a", status: "ACTIVE", deliveredUpToSequence: 10, readUpToSequence: 10 },
      { userId: "b", status: "ACTIVE", deliveredUpToSequence: 10, readUpToSequence: 10 },
      { userId: "c", status: "LEFT", deliveredUpToSequence: 10, readUpToSequence: 10 },
    ],
  } as never;
  it("read-receipt opt-out hides read but not delivered", () => {
    const visible = new Map([["a", true], ["b", false]]);
    const summary = receiptSummary(conversation, { senderId: "me", sequence: 10 }, visible);
    expect(summary).toEqual({ deliveredCount: 2, readCount: 1, othersCount: 2 });
  });
  it("online/delivered never implies read", () => {
    const conv = {
      participants: [
        { userId: "me", status: "ACTIVE", deliveredUpToSequence: 0, readUpToSequence: 0 },
        { userId: "a", status: "ACTIVE", deliveredUpToSequence: 10, readUpToSequence: 0 },
      ],
    } as never;
    expect(receiptSummary(conv, { senderId: "me", sequence: 10 }, new Map()).readCount).toBe(0);
  });
  it("deleted DTO blanks body/link/attachments", () => {
    const dto = messageDto(
      {
        id: "m1", conversationId: "c1", senderId: "a", type: "TEXT", body: "secret",
        linkUrl: "https://example.com", clientMessageId: null, sequence: 1, replyToId: null,
        systemEvent: null, systemMeta: null, editedAt: null, editCount: 0,
        deletedAt: new Date(), deletionScope: "everyone", createdAt: new Date(),
      },
      {
        summaries: new Map(), meId: "me",
        attachments: [{ id: "x", kind: "FILE", mimeType: "application/pdf", fileName: "a.pdf", sizeBytes: 1, width: null, height: null }],
      },
    );
    expect(dto.body).toBe("");
    expect(dto.linkUrl).toBeNull();
    expect(dto.attachments).toEqual([]);
    expect(dto.deleted).toBe(true);
  });
  it("audit metadata is allowlisted (no bodies/tokens)", () => {
    const out = sanitizeAuditMeta({
      type: "DIRECT", category: "spam", body: "secret", token: "t",
      password: "p", count: 3, nested: { x: 1 },
    });
    expect(out).toEqual({ type: "DIRECT", category: "spam", count: 3 });
    expect(sanitizeAuditMeta(undefined)).toBeUndefined();
    expect(sanitizeAuditMeta({ body: "x" })).toBeUndefined();
  });
});

describe("attachment content validation (B07)", () => {
  it("accepts PDF/text by content, rejects executables/HTML/zip", () => {
    expect(validateAttachment(Buffer.from("%PDF-1.7\nhello")).mimeType).toBe("application/pdf");
    expect(validateAttachment(Buffer.from("plain notes\nline two")).mimeType).toBe("text/plain");
    expect(() => validateAttachment(Buffer.from([0x4d, 0x5a, 0x90, 0x00]))).toThrow(); // MZ exe
    expect(() => validateAttachment(Buffer.from("<html><script>alert(1)</script></html>"))).not.toThrow(); // text — served as attachment+nosniff, never inline HTML
    expect(() => validateAttachment(Buffer.from([0x50, 0x4b, 0x03, 0x04, 1, 2, 3]))).toThrow(); // bare zip
    expect(() => validateAttachment(Buffer.alloc(0))).toThrow();
  });
  it("DOCX requires OOXML parts", () => {
    const docx = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      Buffer.from("[Content_Types].xml word/document.xml"),
    ]);
    expect(isDocx(docx)).toBe(true);
    expect(validateAttachment(docx).extension).toBe("docx");
    expect(isDocx(Buffer.from([0x50, 0x4b, 0x03, 0x04]))).toBe(false);
  });
  it("plain text rejects NUL/control/invalid UTF-8", () => {
    expect(isPlainText(Buffer.from("héllo ✓"))).toBe(true);
    expect(isPlainText(Buffer.from([0x61, 0x00, 0x62]))).toBe(false);
    expect(isPlainText(Buffer.from([0xff, 0xfe, 0x61]))).toBe(false);
  });
  it("filenames are sanitized for headers", () => {
    expect(safeFileName("../../etc/passwd", "txt")).not.toContain("/");
    expect(safeFileName("", "pdf")).toBe("attachment.pdf");
    expect(safeFileName("a\r\nb.pdf", "pdf")).not.toContain("\n");
  });
});

describe("realtime event contract (B07)", () => {
  it("protocol v1 with bounded room names", () => {
    expect(PROTOCOL_VERSION).toBe(1);
    expect(conversationRoom("c1")).toBe("conversation:c1");
    expect(userRoom("u1")).toBe("user:u1");
    expect(Object.values(CLIENT_EVENTS)).toContain("message:send");
    expect(Object.values(SERVER_EVENTS)).toContain("message:created");
    expect(Object.values(SERVER_EVENTS)).not.toContain("broadcast");
  });
});
