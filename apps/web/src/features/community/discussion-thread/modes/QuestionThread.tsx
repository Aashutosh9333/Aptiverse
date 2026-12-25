"use client";
import { AnswerSection } from "../answers/AnswerSection";
import { DiscussionAuthor } from "../components/DiscussionAuthor";
import { DiscussionContent } from "../components/DiscussionContent";
import { DiscussionEngagement } from "../components/DiscussionEngagement";
export function QuestionThread() {
  return (<>
    <DiscussionAuthor /><DiscussionContent /><DiscussionEngagement /><AnswerSection />
  </>);
}
