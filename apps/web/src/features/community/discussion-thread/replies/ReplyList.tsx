"use client";
import { ReplyCard } from "./ReplyCard";
import { ExpandRepliesButton } from "./ExpandRepliesButton";
import { LoadMoreReplies } from "./LoadMoreReplies";
import { useDiscussionReplies } from "../../hooks/useDiscussionReplies";
import type { Answer } from "../../types/answer.types";
export function ReplyList({ answer, canReply, questionAuthorId }: { answer: Answer; canReply: boolean; questionAuthorId: string }) {
  const { expanded, visible, total, toggle, loadMore } = useDiscussionReplies(answer);
  if (!answer.replies.length) return null;
  const shown = answer.replies.slice(0, visible);
  return (
    <div className="mt-3">
      <ExpandRepliesButton expanded={expanded} total={total} onToggle={toggle} />
      {expanded ? (
        <div className="mt-2 space-y-2">
          {shown.map((r) => <ReplyCard key={r.id} answerId={answer.id} reply={r} depth={0} canReply={canReply} questionAuthorId={questionAuthorId} />)}
          <LoadMoreReplies remaining={answer.replies.length - shown.length} onLoad={loadMore} />
        </div>
      ) : null}
    </div>
  );
}
