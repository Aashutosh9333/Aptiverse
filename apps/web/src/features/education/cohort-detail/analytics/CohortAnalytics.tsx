"use client";
import {SectionTitle} from "../components/cohort-ui";
import {LearningActivityChart} from "../overview/LearningActivityChart";
import {LearningProgressDistribution} from "./LearningProgressDistribution";
import {AssignmentCompletionChart} from "./AssignmentCompletionChart";
import {AssessmentPerformanceChart} from "./AssessmentPerformanceChart";
import {ReviewOutcomeChart} from "./ReviewOutcomeChart";
import {TechnologyCoverageTable} from "./TechnologyCoverageTable";
import {ParticipationHeatmap} from "./ParticipationHeatmap";
export function CohortAnalytics(){
  return <div className="space-y-5"><SectionTitle title="Cohort Analytics" detail="Learning participation, academic outcomes and progress"/>
  <div className="grid gap-5 lg:grid-cols-2"><LearningActivityChart/><LearningProgressDistribution/><AssignmentCompletionChart/><AssessmentPerformanceChart/><ReviewOutcomeChart/><ParticipationHeatmap/></div>
  <TechnologyCoverageTable/></div>;
}
