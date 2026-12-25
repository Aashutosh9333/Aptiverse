"use client";
import { InterviewSessionLayout } from "../session/InterviewSessionLayout";
import { ActiveQuestion } from "../session/ActiveQuestion";
import { AnswerEditor } from "../session/AnswerEditor";
import { FollowUpQuestion } from "../session/FollowUpQuestion";
import { InterviewControls } from "../session/InterviewControls";
import { ResumeContextSelector } from "./ResumeContextSelector";

export function ResumeInterview() {
  return (
    <InterviewSessionLayout>
      <ResumeContextSelector />
      <ActiveQuestion />
      <AnswerEditor placeholder="Answer from your real experience — specific, honest, measurable…" />
      <FollowUpQuestion />
      <InterviewControls />
    </InterviewSessionLayout>
  );
}
