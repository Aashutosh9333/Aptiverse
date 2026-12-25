"use client";
import { ReplyList } from "./ReplyList";
import { ReplyComposer } from "./ReplyComposer";
import { useCommunityStore } from "../../store/community-ui.store";
import type { Answer } from "../../types/answer.types";
export function ReplyThread({ answer, canReply, questionAuthorId }: { answer: Answer; canReply: boolean; questionAuthorId: string }) {
  const replyingTo = useCommunityStore((s) => s.replyingTo);
  return (
    <div>
      <ReplyList answer={answer} canReply={canReply} questionAuthorId={questionAuthorId} />
      {replyingTo === `${answer.id}:root` ? <ReplyComposer answerId={answer.id} parentReplyId={null} /> : null}
    </div>
  );
}
