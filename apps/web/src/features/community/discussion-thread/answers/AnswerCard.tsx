"use client";
import { Card } from "../../shared/components/community-ui";
import { ContributionEditor } from "../editor/ContributionEditor";
import { answerSchema } from "../../validation/answer.schema";
import { useThreadActions } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
import { ReplyThread } from "../replies/ReplyThread";
import { RemovedContentState } from "../states/RemovedContentState";
import { AcceptedAnswerBadge } from "./AcceptedAnswerBadge";
import { AnswerActions } from "./AnswerActions";
import { AnswerAuthor } from "./AnswerAuthor";
import { AnswerContent } from "./AnswerContent";
import type { Answer } from "../../types/answer.types";

export function AnswerCard({ answer, canReply, canAccept, questionAuthorId }: {
  answer: Answer; canReply: boolean; canAccept: boolean; questionAuthorId: string;
}) {
  const editingAnswerId = useCommunityStore((s) => s.editingAnswerId);
  const set = useCommunityStore((s) => s.set);
  const actions = useThreadActions();
  if (answer.removed) {
    return (
      <div className="space-y-2">
        <RemovedContentState label="This answer was removed by moderation." />
        <ReplyThread answer={answer} canReply={canReply} questionAuthorId={questionAuthorId} />
      </div>
    );
  }
  return (
    <Card className={answer.accepted ? "border-success" : ""}>
      <div id={answer.id} className="scroll-mt-24">
        <div className="flex items-start justify-between gap-3">
          <AnswerAuthor answer={answer} />
          {answer.accepted ? <AcceptedAnswerBadge /> : null}
        </div>
        {editingAnswerId === answer.id ? (
          <div className="mt-3">
            <ContributionEditor draftKey={`edit-${answer.id}`} initial={answer.rawBody} placeholder="Edit answer…" submitLabel="Save Answer"
              validate={(b) => answerSchema.safeParse({ body: b }).error?.issues[0]?.message}
              onCancel={() => set({ editingAnswerId: null })}
              onSubmit={async (body) => {
                const res = await actions.updatePost(answer.id, body);
                if (res !== null) set({ editingAnswerId: null });
                return res !== null;
              }} />
          </div>
        ) : <AnswerContent answer={answer} />}
        <AnswerActions answer={answer} canReply={canReply} canAccept={canAccept} />
        <ReplyThread answer={answer} canReply={canReply} questionAuthorId={questionAuthorId} />
      </div>
    </Card>
  );
}
