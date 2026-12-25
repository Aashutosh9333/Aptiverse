"use client";
import { VoteButton } from "../../shared/components/VoteButton";
import { useContributionVote } from "../../hooks/useContributionVote";
import { useMe, useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
import { ContributionModerationMenu } from "../../moderation/ContributionModerationMenu";
import type { Reply } from "../../types/reply.types";
export function ReplyActions({ answerId, reply, canReply }: { answerId: string; reply: Reply; canReply: boolean }) {
  const { voted, downvoted, vote, downvote } = useContributionVote(reply.id, "post", { myVote: reply.myVote });
  const set = useCommunityStore((s) => s.set);
  const { user } = useMe();
  const { discussion } = useThreadData();
  const own = user?.id === reply.author.id;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1">
      <VoteButton count={reply.upvotes} active={voted} onToggle={vote} label="Upvote reply"
        downActive={downvoted} onDownvote={downvote} disabled={own} />
      {canReply ? <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-subtle"
        onClick={() => set({ replyingTo: `${answerId}:${reply.id}` })}>Reply</button> : null}
      {own && canReply ? <>
        <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-subtle"
          onClick={() => set({ editingReplyId: `${answerId}:${reply.id}` })}>Edit</button>
        <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-error-strong hover:bg-error-soft"
          onClick={() => set({ dialog: "delete", activeAnswerId: reply.id })}>Delete</button>
      </> : null}
      <span className="ml-auto flex items-center gap-1">
        <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-subtle"
          onClick={() => set({ dialog: "share", shareAnchor: reply.id })}>Share</button>
        <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-subtle"
          onClick={() => set({ dialog: "report", reportTarget: { kind: "post", id: reply.id, label: `Reply by ${reply.author.name}` } })}>Report</button>
        {discussion?.permissions.canModerate && !reply.removed ? (
          <ContributionModerationMenu postId={reply.id} targetLabel={`Reply by ${reply.author.name}`} />
        ) : null}
      </span>
    </div>
  );
}
