"use client";
import { InterviewSessionLayout } from "../session/InterviewSessionLayout";
import { FollowUpQuestion } from "../session/FollowUpQuestion";
import { InterviewControls } from "../session/InterviewControls";
import { BehavioralQuestion } from "./BehavioralQuestion";
import { STARAnswerEditor } from "./STARAnswerEditor";
import { BehavioralFeedback } from "./BehavioralFeedback";

export function BehavioralInterview() {
  return (
    <InterviewSessionLayout>
      <BehavioralQuestion />
      <STARAnswerEditor />
      <BehavioralFeedback />
      <FollowUpQuestion />
      <InterviewControls />
    </InterviewSessionLayout>
  );
}
