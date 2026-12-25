"use client";
import { AnswerSection } from "../answers/AnswerSection";
import { DiscussionAuthor } from "../components/DiscussionAuthor";
import { DiscussionContent } from "../components/DiscussionContent";
import { DiscussionEngagement } from "../components/DiscussionEngagement";
export function CodeFeedbackThread() {
  return (<>
    <DiscussionAuthor /><DiscussionContent />
    <p className="rounded-xl bg-pill px-4 py-3 text-sm text-primary-strong">Code feedback mode — reference line numbers in replies (e.g. “line 6”). Informal suggestions, separate from formal engineering review.</p>
    <DiscussionEngagement /><AnswerSection />
  </>);
}
