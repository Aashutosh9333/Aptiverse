"use client";
import { Eye, MessageSquare } from "lucide-react";
import { BookmarkButton } from "../../shared/components/BookmarkButton";
import { FollowButton } from "../../shared/components/FollowButton";
import { VoteButton } from "../../shared/components/VoteButton";
import { useContributionVote } from "../../hooks/useContributionVote";
import { useDiscussionSubscription } from "../../hooks/useDiscussionSubscription";
import { useMe, useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
import { countReplies } from "../../utils/flattenReplyTree";
import { formatCount } from "../../shared/utils/format";
export function DiscussionEngagement() {
  const { discussion: d, answers } = useThreadData();
  const { user } = useMe();
  const set = useCommunityStore((s) => s.set);
  const { voted, downvoted, bookmarked, vote, downvote, bookmark } =
    useContributionVote(d?.id ?? "", "thread", d ? { myVote: d.myVote, bookmarked: d.bookmarked } : undefined);
  const { following, toggle } = useDiscussionSubscription();
  if (!d) return null;
  const contributions = answers.length + answers.reduce((n, a) => n + countReplies(a.replies), 0);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface px-4 py-3">
      <VoteButton count={d.upvotes} active={voted} onToggle={vote} label="Upvote discussion"
        downActive={downvoted} onDownvote={downvote} disabled={user?.id === d.author.id} />
      <span className="inline-flex items-center gap-1.5 text-sm text-muted"><MessageSquare size={16} aria-hidden />Answers &amp; Replies ({contributions})</span>
      <span className="inline-flex items-center gap-1.5 text-sm text-muted"><Eye size={16} aria-hidden />Views ({formatCount(d.views)})</span>
      <span className="ml-auto flex items-center gap-1">
        <BookmarkButton active={bookmarked} onToggle={bookmark} withLabel />
        <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-subtle"
          onClick={() => set({ dialog: "share", shareAnchor: "" })}>Share</button>
        <FollowButton following={following} onToggle={toggle} />
      </span>
    </div>
  );
}
