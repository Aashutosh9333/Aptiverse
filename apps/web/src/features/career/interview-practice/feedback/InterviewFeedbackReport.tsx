"use client";
import { FeedbackReportHeader } from "./FeedbackReportHeader";
import { PracticeRatingCard } from "./PracticeRatingCard";
import { EvaluationRubric } from "./EvaluationRubric";
import { StrengthsPanel } from "./StrengthsPanel";
import { ImprovementPanel } from "./ImprovementPanel";
import { QuestionFeedbackList } from "./QuestionFeedbackList";
import { RecommendedNextSteps } from "./RecommendedNextSteps";

export function InterviewFeedbackReport() {
  return (
    <section aria-label="Interview feedback report">
      <FeedbackReportHeader />
      <div className="grid items-start gap-6 lg:grid-cols-[300px_1fr]">
        <div className="space-y-6"><PracticeRatingCard /><StrengthsPanel /><ImprovementPanel /></div>
        <div className="space-y-6"><EvaluationRubric /><QuestionFeedbackList /><RecommendedNextSteps /></div>
      </div>
    </section>
  );
}
