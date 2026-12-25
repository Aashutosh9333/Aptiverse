"use client";
import { ContributionEditor } from "../editor/ContributionEditor";
import { answerSchema } from "../../validation/answer.schema";
import { useThreadActions, useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
export function AnswerComposer() {
  const { discussion } = useThreadData();
  const actions = useThreadActions();
  const mode = discussion?.mode ?? "question";
  const label = mode === "question" ? "Your Answer" : "Join the discussion";
  return (
    <section aria-label={label}>
      <h3 className="mb-2 font-display text-base font-bold text-ink">{label}</h3>
      <ContributionEditor draftKey={`new-answer-${discussion?.id ?? ""}`}
        placeholder="Write a detailed, constructive answer with code examples…"
        submitLabel={mode === "question" ? "Post Answer" : "Post Comment"}
        validate={(b) => answerSchema.safeParse({ body: b }).error?.issues[0]?.message}
        onSubmit={async (body) => {
          const res = await actions.createPost({
            body, kind: mode === "question" ? "answer" : "comment",
          });
          if (res !== null) {
            useCommunityStore.getState().notify(
              mode === "question" ? "Answer posted." : "Comment posted.");
          }
          return res !== null;
        }} />
      <p className="mt-2 text-xs text-muted">
        Answering earns no community reputation by itself; an accepted answer earns +10.
      </p>
    </section>
  );
}
