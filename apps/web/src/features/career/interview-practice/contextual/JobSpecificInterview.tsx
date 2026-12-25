"use client";
import { InterviewSessionLayout } from "../session/InterviewSessionLayout";
import { ActiveQuestion } from "../session/ActiveQuestion";
import { AnswerEditor } from "../session/AnswerEditor";
import { FollowUpQuestion } from "../session/FollowUpQuestion";
import { InterviewControls } from "../session/InterviewControls";
import { JobRequirementsPanel } from "./JobRequirementsPanel";

export function JobSpecificInterview() {
  return (
    <InterviewSessionLayout>
      <JobRequirementsPanel />
      <ActiveQuestion />
      <AnswerEditor />
      <FollowUpQuestion />
      <InterviewControls />
    </InterviewSessionLayout>
  );
}
