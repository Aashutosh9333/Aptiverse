"use client";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { ActiveCohorts } from "./ActiveCohorts";
import { AnnouncementPreview } from "./AnnouncementPreview";
import { AttentionCenter } from "./AttentionCenter";
import { DepartmentPerformance } from "./DepartmentPerformance";
import { InstitutionKPICards } from "./InstitutionKPICards";
import { LearningActivityChart } from "./LearningActivityChart";
import { LearningOutcomesChart } from "./LearningOutcomesChart";
import { RecentActivity } from "./RecentActivity";
export function InstitutionOverview() {
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Institution Overview" subtitle="Manage academic programs, track student development and build industry-ready engineering talent." />
      <InstitutionKPICards />
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]"><LearningActivityChart /><LearningOutcomesChart /></div>
      <DepartmentPerformance />
      <ActiveCohorts />
      <div className="grid gap-4 lg:grid-cols-3"><AttentionCenter /><RecentActivity /><AnnouncementPreview /></div>
    </div>
  );
}
