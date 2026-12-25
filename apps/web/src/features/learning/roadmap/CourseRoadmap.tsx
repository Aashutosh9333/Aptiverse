"use client";
import { useRoadmap } from "./hooks/useRoadmap";
import { RoadmapHeader } from "./components/RoadmapHeader";
import { RoadmapTabs } from "./components/RoadmapTabs";
import { CurriculumToolbar } from "./components/CurriculumToolbar";
import { CurriculumTree } from "./components/CurriculumTree";
import { ProjectMilestones } from "./components/ProjectMilestones";
import { ContinueLearningCard } from "./components/ContinueLearningCard";
import { LearningPlanCard } from "./components/LearningPlanCard";
import { PhaseNavigation } from "./components/PhaseNavigation";
import { SkillsCovered } from "./components/SkillsCovered";
import { CourseResources } from "./components/CourseResources";
import { PublishedPathDetail } from "../published/PublishedCurriculum";

// P04 Course Roadmap — composition only; state in useRoadmap.
export function CourseRoadmap({ pathSlug = "javascript" }: { pathSlug?: string }) {
  const r = useRoadmap();
  return (
    <div>
      <RoadmapHeader store={r.store} />
      <PublishedPathDetail pathSlug={pathSlug} />
      <RoadmapTabs tab={r.tab} onTab={r.setTab} />
      <div className="mt-6 grid items-start gap-4 xl:grid-cols-[1fr_340px]">
        <div>
          <CurriculumToolbar open={r.open} query={r.query} onToggleAll={r.toggleAll} onQuery={r.setQuery} />
          <CurriculumTree query={r.query} open={r.open} onToggle={r.toggleModule} />
          <ProjectMilestones />
        </div>
        <aside className="space-y-4">
          <ContinueLearningCard />
          <LearningPlanCard />
          <PhaseNavigation />
          <SkillsCovered />
          <CourseResources />
        </aside>
      </div>
    </div>
  );
}
