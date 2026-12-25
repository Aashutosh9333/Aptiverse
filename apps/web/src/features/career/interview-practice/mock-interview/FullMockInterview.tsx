"use client";
import { InterviewSessionLayout } from "../session/InterviewSessionLayout";
import { ActiveQuestion } from "../session/ActiveQuestion";
import { AnswerEditor } from "../session/AnswerEditor";
import { FollowUpQuestion } from "../session/FollowUpQuestion";
import { InterviewControls } from "../session/InterviewControls";
import { InterviewRoundNavigator } from "./InterviewRoundNavigator";
import { RoundTransition } from "./RoundTransition";
import { MockInterviewSummary } from "./MockInterviewSummary";

export function FullMockInterview() {
  return (
    <InterviewSessionLayout>
      <InterviewRoundNavigator />
      <ActiveQuestion />
      <AnswerEditor />
      <FollowUpQuestion />
      <RoundTransition />
      <MockInterviewSummary />
      <InterviewControls />
    </InterviewSessionLayout>
  );
}
