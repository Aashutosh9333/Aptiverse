"use client";
import { AnswerSection } from "../answers/AnswerSection";
import { DiscussionAuthor } from "../components/DiscussionAuthor";
import { DiscussionContent } from "../components/DiscussionContent";
import { DiscussionEngagement } from "../components/DiscussionEngagement";
export function GeneralDiscussionThread() {
  return (<>
    <DiscussionAuthor /><DiscussionContent /><DiscussionEngagement />
    <p className="rounded-xl bg-pill px-4 py-3 text-sm text-primary-strong">Engineering discussion mode — collaborative conversation, no accepted-answer resolution.</p>
    <AnswerSection />
  </>);
}
