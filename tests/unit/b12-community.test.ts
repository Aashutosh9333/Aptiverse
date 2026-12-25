import { describe, expect, it } from "vitest";
import {
  PERMISSIONS,
  ROLE_PERMISSIONS,
} from "../../apps/api/src/modules/authorization/core";
import {
  FEED_TABS,
  REPUTATION_POINTS,
  THREAD_TYPES,
  canPostToThread,
  canReadThread,
  decodeCursor,
  encodeCursor,
  isPollClosed,
  isPubliclyListable,
  normalizePostKind,
  normalizeSubscriptionLevel,
  parseMentions,
  pollPercents,
  reputationTotal,
  slugifyTitle,
  summarize,
  voteTransitionPoints,
} from "../../apps/api/src/modules/community/core";
import { TARGET_TYPES } from "../../apps/api/src/modules/moderation/taxonomy";

// B12 unit: six modes, exact reputation rules, mentions, cursor, poll
// maths, visibility predicates, community.* permission matrix.

describe("six actual modes (poll/announcement are not modes)", () => {
  it("exactly the P34 six", () => {
    expect([...THREAD_TYPES]).toEqual([
      "question",
      "discussion",
      "article",
      "showcase",
      "code-feedback",
      "resource",
    ]);
    expect(THREAD_TYPES).not.toContain("poll" as never);
    expect(THREAD_TYPES).not.toContain("announcement" as never);
  });
  it("feed tabs match the contract", () => {
    expect([...FEED_TABS]).toEqual([
      "latest",
      "trending",
      "popular",
      "following",
      "unanswered",
      "recommended",
      "saved",
    ]);
  });
});

describe("community reputation (user-confirmed exact rules)", () => {
  it("points table is exact", () => {
    expect(REPUTATION_POINTS).toEqual({
      upvoteReceived: 2,
      downvoteReceived: -1,
      acceptedAnswer: 10,
      upvoteRemoved: -2,
      downvoteRemoved: 1,
      acceptedRemoved: -10,
      createDiscussion: 0,
      submitAnswer: 0,
    });
  });
  it("worked example: 25 upvotes, 3 downvotes, 5 accepted = 97", () => {
    expect(
      reputationTotal({ upvotes: 25, downvotes: 3, acceptedAnswers: 5 }),
    ).toBe(97);
  });
  it("vote transitions reverse exactly", () => {
    expect(voteTransitionPoints(0, 1)).toBe(2); // upvote received
    expect(voteTransitionPoints(0, -1)).toBe(-1); // downvote received
    expect(voteTransitionPoints(1, 0)).toBe(-2); // upvote removed
    expect(voteTransitionPoints(-1, 0)).toBe(1); // downvote removed
    expect(voteTransitionPoints(1, -1)).toBe(-3); // flip up -> down
    expect(voteTransitionPoints(-1, 1)).toBe(3); // flip down -> up
    expect(voteTransitionPoints(1, 1)).toBe(0);
    expect(voteTransitionPoints(0, 0)).toBe(0);
  });
});

describe("mentions", () => {
  it("parses @handles, dedupes, bounds, ignores emails", () => {
    expect(parseMentions("Hi @Priya-Sharma and @daniel_kim, see @priya-sharma")).toEqual([
      "priya-sharma",
      "daniel_kim",
    ]);
    expect(parseMentions("mail me at dev@example.com please")).toEqual([]);
    expect(parseMentions("no mentions here")).toEqual([]);
    const many = Array.from({ length: 15 }, (_, i) => `@user-${i}`).join(" ");
    expect(parseMentions(many)).toHaveLength(10);
  });
});

describe("cursor + poll maths + text", () => {
  it("cursor round-trips and rejects garbage", () => {
    expect(decodeCursor(encodeCursor(40))).toBe(40);
    expect(decodeCursor(undefined)).toBe(0);
    expect(decodeCursor("not-a-cursor!!")).toBeNull();
    expect(decodeCursor(encodeCursor(-1))).toBeNull();
  });
  it("poll percents sum sensibly and handle zero votes", () => {
    expect(pollPercents([0, 0])).toEqual([0, 0]);
    expect(pollPercents([3, 1])).toEqual([75, 25]);
    expect(pollPercents([1, 1, 1])).toEqual([33.3, 33.3, 33.3]);
  });
  it("poll closed by flag or deadline", () => {
    expect(isPollClosed({ closedAt: new Date(), closesAt: null })).toBe(true);
    expect(
      isPollClosed({ closedAt: null, closesAt: new Date(Date.now() - 1000) }),
    ).toBe(true);
    expect(
      isPollClosed({ closedAt: null, closesAt: new Date(Date.now() + 60_000) }),
    ).toBe(false);
  });
  it("slug + summary", () => {
    expect(slugifyTitle("How should I structure Express.js?")).toBe(
      "how-should-i-structure-express-js",
    );
    expect(summarize("short")).toBe("short");
    expect(summarize("word ".repeat(100)).length).toBeLessThanOrEqual(221);
  });
});

describe("visibility predicates", () => {
  const row = (status: string, restricted = false) => ({
    status,
    restricted,
    authorId: "author-1",
  });
  it("only published/archived unrestricted are publicly listable", () => {
    expect(isPubliclyListable(row("published"))).toBe(true);
    expect(isPubliclyListable(row("archived"))).toBe(true);
    expect(isPubliclyListable(row("draft"))).toBe(false);
    expect(isPubliclyListable(row("removed"))).toBe(false);
    expect(isPubliclyListable(row("published", true))).toBe(false);
  });
  it("drafts author-only; removed/restricted author+moderator", () => {
    expect(canReadThread(row("draft"), "author-1", false)).toBe(true);
    expect(canReadThread(row("draft"), "someone-else", false)).toBe(false);
    expect(canReadThread(row("draft"), null, false)).toBe(false);
    expect(canReadThread(row("removed"), "someone-else", true)).toBe(true);
    expect(canReadThread(row("published", true), "someone-else", false)).toBe(false);
    expect(canReadThread(row("published"), null, false)).toBe(true);
  });
  it("posting needs published + unlocked + unrestricted", () => {
    expect(canPostToThread({ status: "published", locked: false, restricted: false })).toBe(true);
    expect(canPostToThread({ status: "published", locked: true, restricted: false })).toBe(false);
    expect(canPostToThread({ status: "archived", locked: false, restricted: false })).toBe(false);
    expect(canPostToThread({ status: "draft", locked: false, restricted: false })).toBe(false);
  });
});

describe("frontend contract vocabulary", () => {
  it("subscription levels all|answers|mentions + aliases map to stored enum", () => {
    expect(normalizeSubscriptionLevel("all")).toBe("all");
    expect(normalizeSubscriptionLevel("answers")).toBe("answers");
    expect(normalizeSubscriptionLevel("mentions")).toBe("mentions");
    expect(normalizeSubscriptionLevel("ALL_ACTIVITY")).toBe("all");
    expect(normalizeSubscriptionLevel("answers-only")).toBe("answers");
    expect(normalizeSubscriptionLevel("none")).toBe("none");
    expect(normalizeSubscriptionLevel("bogus")).toBeNull();
  });
  it("post kind is case-insensitive; reply is a comment", () => {
    expect(normalizePostKind("answer")).toBe("ANSWER");
    expect(normalizePostKind("ANSWER")).toBe("ANSWER");
    expect(normalizePostKind("comment")).toBe("COMMENT");
    expect(normalizePostKind("reply")).toBe("COMMENT");
    expect(normalizePostKind("poll")).toBeNull();
  });
});

describe("community.* permissions + report targets", () => {
  it("catalogue grew to 68 with three community permissions", () => {
    expect(PERMISSIONS).toHaveLength(68);
    for (const p of [
      "community.moderate",
      "community.announce",
      "community.analytics.read",
    ]) {
      expect(PERMISSIONS).toContain(p);
    }
  });
  it("moderator moderates+announces; support none; auditor analytics read only", () => {
    expect(ROLE_PERMISSIONS.MODERATOR).toContain("community.moderate");
    expect(ROLE_PERMISSIONS.MODERATOR).toContain("community.announce");
    expect(ROLE_PERMISSIONS.PLATFORM_ADMIN).toContain("community.moderate");
    expect(ROLE_PERMISSIONS.SUPPORT_AGENT.some((p) => p.startsWith("community."))).toBe(false);
    expect(ROLE_PERMISSIONS.AUDITOR).toContain("community.analytics.read");
    expect(ROLE_PERMISSIONS.AUDITOR).not.toContain("community.moderate");
    expect(
      ROLE_PERMISSIONS.AUDITOR.every(
        (p) => p.endsWith(".read") || p.endsWith(".read_limited"),
      ),
    ).toBe(true);
  });
  it("B10 report targets include community content", () => {
    expect(TARGET_TYPES).toContain("discussion_thread");
    expect(TARGET_TYPES).toContain("discussion_post");
    expect(TARGET_TYPES).toHaveLength(12);
  });
});
