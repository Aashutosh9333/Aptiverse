"use client";
import { useCatalogueFilters } from "./hooks/useCatalogueFilters";
import { CatalogueHeader } from "./components/CatalogueHeader";
import { LearningOverview } from "./components/LearningOverview";
import { ContinueLearning } from "./components/ContinueLearning";
import { CatalogueTabs } from "./components/CatalogueTabs";
import { CourseFilters } from "./components/CourseFilters";
import { CategoryChips } from "./components/CategoryChips";
import { LearningPathGrid } from "./components/LearningPathGrid";
import { CourseGrid } from "./components/CourseGrid";
import { LearningPlanBanner } from "./components/LearningPlanBanner";
import { PublishedPaths } from "../published/PublishedCurriculum";

// P03 Course Catalogue — composition only; state in useCatalogueFilters.
export function CourseCatalogue() {
  const f = useCatalogueFilters();
  return (
    <div>
      <CatalogueHeader onMyLearning={() => f.setTab("My Learning")} />
      <PublishedPaths />
      <LearningOverview />
      <ContinueLearning onMyLearning={() => f.setTab("My Learning")} />
      <CatalogueTabs tab={f.tab} savedCount={f.saved.size} onTab={f.setTab} />
      <CourseFilters query={f.query} onQuery={f.setQuery} grid={f.grid} onGrid={f.setGrid} />
      <CategoryChips chip={f.chip} onChip={f.setChip} />
      <LearningPathGrid />
      <CourseGrid filtered={f.filtered} grid={f.grid} saved={f.saved} onToggleSave={f.toggleSave} onClearFilters={f.clearFilters} />
      <LearningPlanBanner />
    </div>
  );
}
