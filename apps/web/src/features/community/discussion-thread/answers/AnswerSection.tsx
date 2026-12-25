"use client";
import { Btn, Card } from "../../shared/components/community-ui";
import { useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
import { countReplies } from "../../utils/flattenReplyTree";
import { LockedDiscussionState } from "../states/LockedDiscussionState";
import { AnswerComposer } from "./AnswerComposer";
import { AnswerFilters } from "./AnswerFilters";
import { AnswerList } from "./AnswerList";
import { AnswerSort } from "./AnswerSort";
export function AnswerSection() {
  const { discussion, answers, signedIn, meLoading } = useThreadData();
  const set = useCommunityStore((s) => s.set);
  if (!discussion) return null;
  const contributions = answers.length + answers.reduce((n, a) => n + countReplies(a.replies), 0);
  return (
    <section aria-label="Answers and discussion" className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-ink">{discussion.mode === "question" ? "Answers & Discussion" : "Discussion"}</h2>
          <p className="text-sm text-muted">{contributions} contributions · {answers.length} answers · nested replies combined</p>
        </div>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <AnswerSort /><AnswerFilters />
          <Btn variant="primary" onClick={() => document.getElementById("answer-composer")?.scrollIntoView({ behavior: "smooth" })}>Write an Answer</Btn>
        </span>
      </div>
      <AnswerList />
      {discussion.locked ? <LockedDiscussionState />
        : !signedIn && !meLoading ? (
          <Card className="text-center" >
            <p className="text-sm text-muted">Sign in to answer or reply. Reading stays open to everyone.</p>
            <Btn variant="primary" className="mt-3" onClick={() => set({ signInPrompt: true })}>Sign in to participate</Btn>
          </Card>
        ) : <div id="answer-composer"><AnswerComposer /></div>}
    </section>
  );
}
