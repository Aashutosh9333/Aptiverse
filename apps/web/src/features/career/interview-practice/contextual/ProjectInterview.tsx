"use client";
import { InterviewSessionLayout } from "../session/InterviewSessionLayout";
import { ActiveQuestion } from "../session/ActiveQuestion";
import { AnswerEditor } from "../session/AnswerEditor";
import { FollowUpQuestion } from "../session/FollowUpQuestion";
import { InterviewControls } from "../session/InterviewControls";
import { ProjectContextPanel } from "./ProjectContextPanel";

export function ProjectInterview() {
  return (
    <InterviewSessionLayout>
      <ProjectContextPanel />
      <ActiveQuestion />
      <AnswerEditor placeholder="Explain decisions with evidence: schema, APIs, trade-offs, testing…" />
      <FollowUpQuestion />
      <InterviewControls />
    </InterviewSessionLayout>
  );
}
