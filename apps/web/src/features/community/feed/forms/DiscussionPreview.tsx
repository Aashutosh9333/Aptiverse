"use client";
import { useMe } from "../../hooks/useCommunity";
import type { NewDiscussionDraft } from "../hooks/useNewDiscussion";
import { DiscussionCard } from "../feed/DiscussionCard";
export function DiscussionPreview({ draft }: { draft: NewDiscussionDraft }) {
  const { user } = useMe();
  const name = user?.name ?? "You";
  return (
    <div>
      <p className="mb-3 text-sm text-muted">This is how your post will appear in the feed.</p>
      <DiscussionCard d={{
        id: "preview", slug: "preview",
        authorId: user?.id ?? "me",
        author: {
          id: user?.id ?? "me", name, role: "Community member",
          initials: name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase(),
          discussions: 0, replies: 0, acceptedAnswers: 0, upvotes: 0,
        },
        type: draft.type, rawStatus: "draft",
        status: draft.type === "question" ? "unanswered" : "open",
        title: draft.title || "Untitled", excerpt: draft.body.slice(0, 220), body: draft.body,
        code: draft.code || undefined, codeLanguage: draft.codeLanguage,
        tags: draft.tags, tagSlugs: draft.tags,
        categorySlug: draft.categorySlug, categoryName: draft.categorySlug,
        topicIds: draft.tags, upvotes: 0, myVote: 0, bookmarked: false,
        replies: 0, answerCount: 0, views: 0,
        createdMinutesAgo: 0, createdAt: new Date().toISOString(),
        acceptedPostId: null, pinned: false, locked: false, mine: true,
      }} />
      {draft.pollEnabled && draft.pollQuestion.trim() ? (
        <p className="mt-3 rounded-xl bg-pill px-4 py-3 text-sm text-primary-strong">
          Poll attached: “{draft.pollQuestion.trim()}” ({draft.pollOptions.filter((o) => o.trim()).length} options)
        </p>
      ) : null}
    </div>
  );
}
