"use client";
import { useQueryClient } from "@tanstack/react-query";
import { DemoPreviewBanner, EducationSignInPrompt, PermissionDeniedState } from "../../shared/components/education-states";
import { useInstitutionSync } from "../../shared/hooks/useInstitutions";
import { AcademicAnalytics } from "../analytics/AcademicAnalytics";
import { AnnouncementEditor } from "../announcements/AnnouncementEditor";
import { AnnouncementList } from "../announcements/AnnouncementList";
import { AssessmentAssignmentDrawer } from "../assessments/AssessmentAssignmentDrawer";
import { AssessmentEditor } from "../assessments/AssessmentEditor";
import { AssessmentManagement } from "../assessments/AssessmentManagement";
import { AcademicCalendar } from "../calendar/AcademicCalendar";
import { AcademicEventDrawer } from "../calendar/AcademicEventDrawer";
import { CareerReadiness } from "../career/CareerReadiness";
import { PlacementOutcomes } from "../career/PlacementOutcomes";
import { SkillDevelopment } from "../career/SkillDevelopment";
import { CohortManagement } from "../cohorts/CohortManagement";
import { CreateCohortDrawer } from "../cohorts/CreateCohortDrawer";
import { AcademicCommunity } from "../community/AcademicCommunity";
import { AssignLearningPathDrawer } from "../curriculum/AssignLearningPathDrawer";
import { InstitutionCurriculum } from "../curriculum/InstitutionCurriculum";
import { CreateDepartmentDialog } from "../departments/CreateDepartmentDialog";
import { DepartmentDetailDrawer } from "../departments/DepartmentDetailDrawer";
import { DepartmentManagement } from "../departments/DepartmentManagement";
import { InstructorDetailDrawer } from "../instructors/InstructorDetailDrawer";
import { InstructorManagement } from "../instructors/InstructorManagement";
import { InviteInstructorDialog } from "../instructors/InviteInstructorDialog";
import { InstitutionOverview } from "../overview/InstitutionOverview";
import { InstitutionMembers, InviteMembersDialog } from "../permissions/InstitutionMembers";
import { MembershipDetailDrawer } from "../permissions/MembershipDetailDrawer";
import { AssignProjectDrawer } from "../projects/AssignProjectDrawer";
import { InstitutionProjects } from "../projects/InstitutionProjects";
import { ReportExportDialog } from "../reports/ReportExportDialog";
import { InstitutionReports } from "../reports/InstitutionReports";
import { AssignResearchDrawer } from "../research/AssignResearchDrawer";
import { InstitutionResearch } from "../research/InstitutionResearch";
import { InstitutionReviewQueue } from "../reviews/InstitutionReviewQueue";
import { InstitutionSettings } from "../settings/InstitutionSettings";
import { InstitutionErrorState, InstitutionSkeleton } from "../states/InstitutionStates";
import { useInstitutionStore } from "../store/institution-ui.store";
import { InviteStudentDialog } from "../students/InviteStudentDialog";
import { StudentDetailDrawer } from "../students/StudentDetailDrawer";
import { StudentImportWizard } from "../students/StudentImportWizard";
import { StudentManagement } from "../students/StudentManagement";
import { InstitutionLayout } from "./InstitutionLayout";

export function InstitutionWorkspacePage({ orgId }: { orgId: string }) {
  const view = useInstitutionStore((s) => s.view);
  const drawer = useInstitutionStore((s) => s.drawer);
  const dialog = useInstitutionStore((s) => s.dialog);
  const mode = useInstitutionStore((s) => s.mode);
  const error = useInstitutionStore((s) => s.error);
  const toast = useInstitutionStore((s) => s.toast);
  const signInPrompt = useInstitutionStore((s) => s.signInPrompt);
  const hydrate = useInstitutionStore((s) => s.hydrate);
  const qc = useQueryClient();
  useInstitutionSync(orgId);
  const retry = () => { hydrate({ mode: "loading", loading: true, error: null }); void qc.invalidateQueries({ queryKey: ["institution", orgId] }); };

  const main =
    view === "analytics" ? <AcademicAnalytics /> :
    view === "students" ? <StudentManagement /> :
    view === "instructors" ? <InstructorManagement /> :
    view === "departments" ? <DepartmentManagement /> :
    view === "cohorts" ? <CohortManagement /> :
    view === "curriculum" ? <InstitutionCurriculum /> :
    view === "projects" ? <InstitutionProjects /> :
    view === "assessments" ? <AssessmentManagement /> :
    view === "reviews" ? <InstitutionReviewQueue /> :
    view === "research" ? <InstitutionResearch /> :
    view === "community" ? <AcademicCommunity /> :
    view === "skills" ? <SkillDevelopment /> :
    view === "career-readiness" ? <CareerReadiness /> :
    view === "placements" ? <PlacementOutcomes /> :
    view === "reports" ? <InstitutionReports /> :
    view === "members" ? <InstitutionMembers /> :
    view === "settings" ? <InstitutionSettings /> :
    view === "announcements" ? <AnnouncementList /> :
    view === "calendar" ? <AcademicCalendar /> :
    <InstitutionOverview />;

  return (
    <InstitutionLayout>
      {mode === "demo" ? <DemoPreviewBanner /> : null}
      {mode === "loading" ? <InstitutionSkeleton />
        : mode === "denied" ? <PermissionDeniedState />
        : mode === "error" ? <InstitutionErrorState message={error ?? "The institution service did not respond."} onRetry={retry} />
        : main}
      <EducationSignInPrompt open={signInPrompt} onClose={() => hydrate({ signInPrompt: false })} />
      {drawer === "create-cohort" && <CreateCohortDrawer />}
      {drawer === "student-detail" && <StudentDetailDrawer />}
      {drawer === "instructor-detail" && <InstructorDetailDrawer />}
      {drawer === "department-detail" && <DepartmentDetailDrawer />}
      {drawer === "assign-path" && <AssignLearningPathDrawer />}
      {drawer === "assign-project" && <AssignProjectDrawer />}
      {drawer === "assign-research" && <AssignResearchDrawer />}
      {drawer === "assessment-editor" && <AssessmentEditor />}
      {drawer === "assessment-assign" && <AssessmentAssignmentDrawer />}
      {drawer === "announcement-editor" && <AnnouncementEditor />}
      {drawer === "event" && <AcademicEventDrawer />}
      {drawer === "member-detail" && <MembershipDetailDrawer />}
      {drawer === "report-export" && <ReportExportDialog />}
      {dialog === "invite-students" && <InviteStudentDialog />}
      {dialog === "invite-instructor" && <InviteInstructorDialog />}
      {dialog === "bulk-import" && <StudentImportWizard />}
      {dialog === "create-department" && <CreateDepartmentDialog />}
      {dialog === "invite-members" && <InviteMembersDialog />}
      {toast && <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-canvas shadow-xl">{toast}</div>}
    </InstitutionLayout>
  );
}
