"use client";
import { InterviewSessionLayout } from "../session/InterviewSessionLayout";
import { AnswerEditor } from "../session/AnswerEditor";
import { FollowUpQuestion } from "../session/FollowUpQuestion";
import { InterviewControls } from "../session/InterviewControls";
import { TechnicalQuestion } from "./TechnicalQuestion";
import { CodeExampleEditor } from "./CodeExampleEditor";
import { TechnicalAnswerReview } from "./TechnicalAnswerReview";

export function TechnicalInterview() {
  return (
    <InterviewSessionLayout>
      <TechnicalQuestion />
      <AnswerEditor />
      <CodeExampleEditor />
      <FollowUpQuestion />
      <TechnicalAnswerReview />
      <InterviewControls />
    </InterviewSessionLayout>
  );
}
