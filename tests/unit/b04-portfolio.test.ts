import { describe, expect, it } from "vitest";
import {
  effectiveVisibility,
  handleProblem,
  normalizeHandle,
  RESERVED_HANDLES,
  VERIFICATION_LABELS,
} from "../../apps/api/src/modules/profiles/core";
import { snapshotSearchText } from "../../apps/api/src/modules/portfolio/snapshot";
import {
  imageDimensions,
  stripJpegMetadata,
  stripPngMetadata,
  validateMedia,
} from "../../apps/api/src/modules/portfolio/media";

describe("handle rules (B04)", () => {
  it("normalizes case, whitespace and leading @", () => {
    expect(normalizeHandle("  @Alex-Dev ")).toBe("alex-dev");
    expect(handleProblem("alex-dev")).toBeNull();
  });
  it("rejects invalid shapes with typed problems", () => {
    expect(handleProblem("ab")).toBe("too_short");
    expect(handleProblem("a".repeat(31))).toBe("too_long");
    expect(handleProblem("1abc")).toBe("must_start_with_letter");
    expect(handleProblem("-abc")).toBe("must_start_with_letter");
    expect(handleProblem("abc-")).toBe("must_start_with_letter");
    expect(handleProblem("ab--cd")).toBe("consecutive_hyphens");
    expect(handleProblem("ab_cd")).toBe("invalid_characters");
    expect(handleProblem("ab.cd")).toBe("invalid_characters");
  });
  it("rejects reserved and UI-state handles", () => {
    for (const h of [
      "admin", "api", "aptiverse", "support", "settings", "login",
      "search", "projects", "jobs", "hire", "reviews", "evidence",
      "private", "unpublished", "not-found", "demo",
    ]) {
      expect(RESERVED_HANDLES.has(h)).toBe(true);
      expect(handleProblem(h)).toBe("reserved");
    }
  });
});

describe("visibility precedence (B04)", () => {
  const eff = (profileVisibility: string, portfolioVisibility: string, restricted = false, banned = false) =>
    effectiveVisibility({ profileVisibility, portfolioVisibility, restricted, banned });
  it("most restrictive wins; restriction/ban override", () => {
    expect(eff("public", "public")).toBe("public");
    expect(eff("public", "unlisted")).toBe("unlisted");
    expect(eff("unlisted", "public")).toBe("unlisted");
    expect(eff("public", "private")).toBe("private");
    expect(eff("private", "public")).toBe("private");
    expect(eff("unlisted", "private")).toBe("private");
    expect(eff("public", "public", true)).toBe("private");
    expect(eff("public", "public", false, true)).toBe("private");
  });
});

describe("3-level verification labels (B04)", () => {
  it("names each level distinctly", () => {
    expect(VERIFICATION_LABELS[1]).toBe("Self-reported");
    expect(VERIFICATION_LABELS[2]).toBe("Learning-backed");
    expect(VERIFICATION_LABELS[3]).toBe("Verified evidence");
  });
});

describe("snapshot search text (B04)", () => {
  it("contains published fields only, bounded", () => {
    const text = snapshotSearchText({
      profile: {
        displayName: "Priya Dev",
        headline: "React developer",
        summary: "s",
        about: "a",
        location: "Pune",
        focusTags: ["React"],
      },
      skills: [{ name: "React" }],
      projects: [{ title: "Dashboard" }],
    } as never);
    expect(text).toContain("Priya Dev");
    expect(text).toContain("React");
    expect(text.length).toBeLessThanOrEqual(4000);
  });
});

// --- media fixtures ---
function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  return Buffer.concat([len, Buffer.from(type), data, Buffer.alloc(4)]);
}
function makePng(width: number, height: number, extra: Buffer[] = []): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    ...extra,
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

describe("media validation (B04)", () => {
  it("validates by magic bytes, not filename", () => {
    expect(validateMedia("avatar", makePng(100, 100)).mimeType).toBe("image/png");
    expect(validateMedia("resume", Buffer.from("%PDF-1.7 rest")).mimeType).toBe("application/pdf");
    expect(() => validateMedia("avatar", Buffer.from("<html>evil</html>"))).toThrow();
    expect(() => validateMedia("avatar", Buffer.from("plain text"))).toThrow();
    expect(() => validateMedia("resume", makePng(100, 100))).toThrow();
    expect(() => validateMedia("avatar", makePng(32, 32))).toThrow(/at least/);
    expect(() => validateMedia("cover", makePng(5000, 100))).toThrow(/at most/);
  });
  it("reads PNG dimensions", () => {
    expect(imageDimensions("image/png", makePng(320, 200))).toEqual({ width: 320, height: 200 });
  });
  it("strips PNG text/EXIF chunks but keeps IHDR/IEND", () => {
    const withText = makePng(100, 100, [
      pngChunk("tEXt", Buffer.from("GPS\0secret-location")),
      pngChunk("eXIf", Buffer.from("exif-bytes")),
    ]);
    const stripped = stripPngMetadata(withText);
    expect(stripped.includes(Buffer.from("secret-location"))).toBe(false);
    expect(stripped.includes(Buffer.from("exif-bytes"))).toBe(false);
    expect(stripped.includes(Buffer.from("IHDR"))).toBe(true);
    expect(imageDimensions("image/png", stripped)).toEqual({ width: 100, height: 100 });
  });
  it("strips JPEG APP1 EXIF segment", () => {
    const app1 = Buffer.concat([
      Buffer.from([0xff, 0xe1, 0x00, 0x10]),
      Buffer.from("Exif\0\0secret12"),
    ]);
    const jpeg = Buffer.concat([
      Buffer.from([0xff, 0xd8]),
      app1,
      Buffer.from([0xff, 0xda, 0x00, 0x02, 0x01, 0x02, 0xff, 0xd9]),
    ]);
    const stripped = stripJpegMetadata(jpeg);
    expect(stripped.includes(Buffer.from("secret12"))).toBe(false);
    expect(stripped[0]).toBe(0xff);
    expect(stripped[1]).toBe(0xd8);
  });
});
