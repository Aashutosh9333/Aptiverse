"use client";
import { VoteButton } from "../../shared/components/VoteButton";
import { useContributionVote } from "../../hooks/useContributionVote";
import { useMe, useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
import { countReplies } from "../../utils/flattenReplyTree";
import { ContributionModerationMenu } from "../../moderation/ContributionModerationMenu";
import { AcceptAnswerButton } from "./AcceptAnswerButton";
import type { Answer } from "../../types/answer.types";
export function AnswerActions({ answer, canReply, canAccept }: { answer: Answer; canReply: boolean; canAccept: boolean }) {
  const { voted, downvoted, vote, downvote } = useContributionVote(answer.id, "post", { myVote: answer.myVote });
  const set = useCommunityStore((s) => s.set);
  const { user } = useMe();
  const { discussion } = useThreadData();
  const own = user?.id === answer.author.id;
  const replyCount = countReplies(answer.replies);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      <VoteButton count={answer.upvotes} active={voted} onToggle={vote} label="Upvote answer"
        downActive={downvoted} onDownvote={downvote} disabled={own} />
      {canReply ? <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-subtle"
        onClick={() => set({ replyingTo: `${answer.id}:root`, expandedReplies: { ...useCommunityStore.getState().expandedReplies, [answer.id]: true } })}>
        Reply{replyCount ? ` (${replyCount})` : ""}</button> : null}
      {canAccept ? <AcceptAnswerButton answerId={answer.id} /> : null}
      {own && canReply ? <>
        <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-subtle"
          onClick={() => set({ editingAnswerId: answer.id })}>Edit</button>
        <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-error-strong hover:bg-error-soft"
          onClick={() => set({ dialog: "delete", activeAnswerId: answer.id })}>Delete</button>
      </> : null}
      <span className="ml-auto flex items-center gap-1">
        <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-subtle"
          onClick={() => set({ dialog: "share", shareAnchor: answer.id })}>Share</button>
        <button className="rounded-[10px] px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-subtle"
          onClick={() => set({ dialog: "report", reportTarget: { kind: "post", id: answer.id, label: `Answer by ${answer.author.name}` } })}>Report</button>
        {discussion?.permissions.canModerate && !answer.removed ? (
          <ContributionModerationMenu postId={answer.id} targetLabel={`Answer by ${answer.author.name}`} />
        ) : null}
      </span>
    </div>
  );
}
