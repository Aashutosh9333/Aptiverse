"use client";
import type { ReactNode } from "react";
import { card } from "../components/interview-ui";
import { SessionHeader } from "./SessionHeader";
import { QuestionNavigator } from "./QuestionNavigator";
import { InterviewRoundTracker } from "./InterviewRoundTracker";
import { InterviewConversation } from "./InterviewConversation";

export function InterviewSessionLayout({ children }: { children: ReactNode }) {
  return (
    <section aria-label="Active interview session">
      <SessionHeader />
      <InterviewRoundTracker />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-4">{children}</div>
        <aside className="space-y-4">
          <div className={card}><h3 className="mb-3 font-display font-bold text-ink">Questions</h3><QuestionNavigator /></div>
          <div className={card}><h3 className="mb-3 font-display font-bold text-ink">Conversation</h3><InterviewConversation /></div>
        </aside>
      </div>
    </section>
  );
}
