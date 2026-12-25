"use client";
import { InterviewHero } from "./InterviewHero";
import { InterviewKPICards } from "./InterviewKPICards";
import { InterviewTypeGrid } from "./InterviewTypeGrid";
import { RecommendedInterviews } from "./RecommendedInterviews";
import { RecentSessionsTable } from "./RecentSessionsTable";
import { ContinueSessionCard } from "./ContinueSessionCard";
import { UpcomingPractice } from "./UpcomingPractice";
import { ImprovementAreas } from "./ImprovementAreas";
import { SavedQuestionsPreview } from "./SavedQuestionsPreview";
import { PracticeRatingChart } from "../analytics/PracticeRatingChart";

export function InterviewOverview() {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <InterviewHero />
        <InterviewKPICards />
        <InterviewTypeGrid />
        <RecommendedInterviews />
        <RecentSessionsTable />
        <PracticeRatingChart compact />
      </div>
      <aside className="space-y-6">
        <ContinueSessionCard />
        <UpcomingPractice />
        <ImprovementAreas />
        <SavedQuestionsPreview />
      </aside>
    </div>
  );
}
