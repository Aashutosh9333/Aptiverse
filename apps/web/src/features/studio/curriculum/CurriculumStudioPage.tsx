"use client";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { curriculumApi } from "./services/curriculum.api";
import { registerCurriculumRefetch } from "./store/curriculum-ui.store";
import { CurriculumMetrics } from "./components/CurriculumMetrics";
import { CurriculumStudioHeader } from "./components/CurriculumStudioHeader";
import { CurriculumStudioLayout } from "./components/CurriculumStudioLayout";
import { CurriculumTabs } from "./components/CurriculumTabs";
import { CurriculumToolbar } from "./components/CurriculumToolbar";
import { CourseManagement } from "./courses/CourseManagement";
import { ArchiveCurriculumDialog } from "./dialogs/ArchiveCurriculumDialog";
import { AICurriculumGeneratorDialog } from "./dialogs/AICurriculumGeneratorDialog";
import { ContentGuidelinesDialog } from "./dialogs/ContentGuidelinesDialog";
import { CurriculumPreviewDialog } from "./dialogs/CurriculumPreviewDialog";
import { DuplicateCurriculumDialog } from "./dialogs/DuplicateCurriculumDialog";
import { EditingConflictDialog } from "./dialogs/EditingConflictDialog";
import { ImportCurriculumDialog } from "./dialogs/ImportCurriculumDialog";
import { PublishCurriculumDialog } from "./dialogs/PublishCurriculumDialog";
import { RemoveContentDialog } from "./dialogs/RemoveContentDialog";
import { CreateCourseDrawer } from "./drawers/CreateCourseDrawer";
import { CreateLearningPathDrawer } from "./drawers/CreateLearningPathDrawer";
import { CreateModuleDrawer } from "./drawers/CreateModuleDrawer";
import { CurriculumDetailsDrawer } from "./drawers/CurriculumDetailsDrawer";
import { EditLearningPathDrawer } from "./drawers/EditLearningPathDrawer";
import { ExerciseEditorDrawer } from "./drawers/ExerciseEditorDrawer";
import { ResourceEditorDrawer } from "./drawers/ResourceEditorDrawer";
import { ExerciseManagement } from "./exercises/ExerciseManagement";
import { LearningPathGrid } from "./learning-paths/LearningPathGrid";
import { LearningPathTable } from "./learning-paths/LearningPathTable";
import { SelectedLearningPathPanel } from "./learning-paths/SelectedLearningPathPanel";
import { LessonManagement } from "./lessons/LessonManagement";
import { ModuleManagement } from "./modules/ModuleManagement";
import { PublishingReviewPanel } from "./publishing/PublishingReviewPanel";
import { ResourceManagement } from "./resources/ResourceManagement";
import { useCurriculumStore } from "./store/curriculum-ui.store";

/** P28 Curriculum Studio — composition only. Server state via TanStack
 * Query (B09 curriculum API), UI state in Zustand. Backend enforces
 * permissions, versioning and transactional publishing. */
export function CurriculumStudioPage() {
  const tab = useCurriculumStore((s) => s.tab);
  const view = useCurriculumStore((s) => s.view);
  const hydrate = useCurriculumStore((s) => s.hydrate);
  const message = useCurriculumStore((s) => s.message);
  const query = useQuery({
    queryKey: ["curriculum-bootstrap"],
    queryFn: ({ signal }) => curriculumApi.bootstrap(signal),
    retry: false,
  });
  useEffect(() => { if (query.data) hydrate(query.data.item); }, [query.data, hydrate]);
  useEffect(() => {
    registerCurriculumRefetch(() => query.refetch());
    return () => registerCurriculumRefetch(null);
  }, [query.refetch]);
  return (
    <CurriculumStudioLayout>
      {query.isPending && <p className="mb-4 text-sm text-muted" role="status">Loading curriculum…</p>}
      {query.isError && (
        <div className="mb-4 rounded-2xl border border-border bg-surface p-4" role="alert">
          <p className="font-semibold text-ink">Curriculum Studio is not available for this account.</p>
          <p className="mt-1 text-sm text-muted">
            Sign in with a curriculum role (author, architect, reviewer, publisher or admin).
            Learner and reviewer-of-submissions roles do not grant curriculum access.
          </p>
        </div>
      )}
      {message && <p className="mb-4 text-sm font-medium text-ink" role="status">{message}</p>}
      <CurriculumStudioHeader />
      <CurriculumMetrics />
      <CurriculumTabs />
      {(tab === "paths" || tab === "archived") && (
        <>
          <CurriculumToolbar />
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_440px]">
            {view === "list" ? <LearningPathTable /> : <LearningPathGrid />}
            <SelectedLearningPathPanel />
          </div>
        </>
      )}
      {tab === "courses" && <CourseManagement />}
      {tab === "modules" && <ModuleManagement />}
      {tab === "lessons" && <LessonManagement />}
      {tab === "exercises" && <ExerciseManagement />}
      {tab === "resources" && <ResourceManagement />}
      {tab === "reviews" && <PublishingReviewPanel />}
      <CreateLearningPathDrawer />
      <EditLearningPathDrawer />
      <CreateCourseDrawer />
      <CreateModuleDrawer />
      <ExerciseEditorDrawer />
      <ResourceEditorDrawer />
      <CurriculumDetailsDrawer />
      <AICurriculumGeneratorDialog />
      <ImportCurriculumDialog />
      <DuplicateCurriculumDialog />
      <ArchiveCurriculumDialog />
      <RemoveContentDialog />
      <PublishCurriculumDialog />
      <EditingConflictDialog />
      <ContentGuidelinesDialog />
      <CurriculumPreviewDialog />
    </CurriculumStudioLayout>
  );
}
