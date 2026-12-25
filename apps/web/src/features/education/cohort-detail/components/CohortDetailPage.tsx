"use client";
import {useEffect} from "react";
import {Btn,Card,EmptyState} from "./cohort-ui";
import {CohortPageHeader} from "./CohortPageHeader";
import {CohortNavigationTabs} from "./CohortNavigationTabs";
import {TeachingTeamDialog} from "./TeachingTeamDialog";
import {ReportExportDialog} from "./ReportExportDialog";
import {EditCohortDialog} from "./EditCohortDialog";
import {CohortOverview} from "../overview/CohortOverview";
import {CohortStudents} from "../students/CohortStudents";
import {StudentDetailDrawer} from "../students/StudentDetailDrawer";
import {AddStudentsDialog} from "../students/AddStudentsDialog";
import {CohortCurriculum} from "../curriculum/CohortCurriculum";
import {AssignCurriculumDrawer} from "../curriculum/AssignCurriculumDrawer";
import {CohortAssignments} from "../assignments/CohortAssignments";
import {CreateAssignmentDrawer} from "../assignments/CreateAssignmentDrawer";
import {AssignmentDetailDrawer} from "../assignments/AssignmentDetailDrawer";
import {AssignmentSubmissions} from "../assignments/AssignmentSubmissions";
import {CohortProjects} from "../projects/CohortProjects";
import {CreateTeamDialog} from "../projects/CreateTeamDialog";
import {CohortAssessments} from "../assessments/CohortAssessments";
import {AssessmentEditor} from "../assessments/AssessmentEditor";
import {AssessmentDetailDrawer} from "../assessments/AssessmentDetailDrawer";
import {CohortReviewQueue} from "../reviews/CohortReviewQueue";
import {ReviewAssignmentDialog} from "../reviews/ReviewAssignmentDialog";
import {CohortResearch} from "../research/CohortResearch";
import {AssignResearchDrawer} from "../research/AssignResearchDrawer";
import {CohortDiscussions} from "../discussions/CohortDiscussions";
import {CohortCalendar} from "../calendar/CohortCalendar";
import {CohortAnalytics} from "../analytics/CohortAnalytics";
import {SupportPlanDrawer} from "../support/SupportPlanDrawer";
import {CohortAnnouncements} from "../announcements/CohortAnnouncements";
import {CohortSettings} from "../settings/CohortSettings";
import {StudentCohortOverview} from "../student-view/StudentCohortOverview";
import {useCohortStore} from "../store/cohort-ui.store";
import {useCohortPermissions} from "../hooks/useCohortPermissions";
import {useCohortSync} from "../../shared/hooks/useInstitutions";
import {DemoPreviewBanner,EducationSignInPrompt,PermissionDeniedState} from "../../shared/components/education-states";
import {useQueryClient} from "@tanstack/react-query";
export function CohortDetailPage({orgId,cohortId}:{orgId:string;cohortId:string}){
  const tab=useCohortStore(s=>s.tab);const {isStaff}=useCohortPermissions();const roleView=isStaff?"staff":"student";const viewState=useCohortStore(s=>s.viewState);
  const mode=useCohortStore(s=>s.mode);const error=useCohortStore(s=>s.error);const signInPrompt=useCohortStore(s=>s.signInPrompt);
  const qc=useQueryClient();useCohortSync(orgId,cohortId);
  const toast=useCohortStore(s=>s.toast);const set=useCohortStore(s=>s.set);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>set({toast:null}),3500);return ()=>clearTimeout(t);},[toast,set]);
  return <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6" data-cohort={cohortId}>
    {mode==="demo"?<div className="mb-5"><DemoPreviewBanner/></div>:null}
    <CohortPageHeader orgId={orgId}/>
    {mode==="denied"?<div className="mt-6"><PermissionDeniedState what="this cohort"/></div>
    :mode==="loading"?<Card aria-busy="true" className="mt-6"><div className="animate-pulse space-y-3"><div className="h-6 w-1/3 rounded bg-surface-subtle"/><div className="h-40 rounded-2xl bg-surface-subtle"/></div><p className="mt-3 text-sm text-muted">Loading cohort…</p></Card>
    :mode==="error"?<Card className="mt-6"><p className="font-display font-bold text-ink">Could not load cohort</p><p className="mt-1 text-sm text-muted">{error??"The education service did not respond."}</p><Btn variant="primary" className="mt-4" onClick={()=>{set({mode:"loading",viewState:"loading",error:null});void qc.invalidateQueries({queryKey:["cohort",cohortId]});}}>Retry</Btn></Card>
    :<>
    {roleView==="student"?<div className="mt-6"><StudentCohortOverview/></div>:<>
    <CohortNavigationTabs/>
    <div className="mt-6">
      {viewState==="loading"?<Card aria-busy="true"><div className="animate-pulse space-y-3"><div className="h-6 w-1/3 rounded bg-surface-subtle"/><div className="h-40 rounded-2xl bg-surface-subtle"/><div className="h-40 rounded-2xl bg-surface-subtle"/></div><p className="mt-3 text-sm text-muted">Loading cohort…</p></Card>
      :viewState==="empty"?<EmptyState title="No cohort data yet" detail="This cohort has no students or assignments yet."/>
      :viewState==="error"?<Card><p className="font-display font-bold text-ink">Could not load cohort</p><p className="mt-1 text-sm text-muted">The education service did not respond.</p><Btn variant="primary" className="mt-4" onClick={()=>set({viewState:"ready"})}>Retry</Btn></Card>
      :<>
        {tab==="overview"?<CohortOverview/>:null}
        {tab==="students"?<CohortStudents/>:null}
        {tab==="curriculum"?<CohortCurriculum/>:null}
        {tab==="assignments"?<CohortAssignments/>:null}
        {tab==="projects"?<CohortProjects/>:null}
        {tab==="assessments"?<CohortAssessments/>:null}
        {tab==="reviews"?<CohortReviewQueue/>:null}
        {tab==="research"?<CohortResearch/>:null}
        {tab==="discussions"?<CohortDiscussions/>:null}
        {tab==="calendar"?<CohortCalendar/>:null}
        {tab==="analytics"?<CohortAnalytics/>:null}
        {tab==="settings"?<CohortSettings/>:null}
      </>}
    </div></>}</>}
    <EducationSignInPrompt open={signInPrompt} onClose={()=>set({signInPrompt:false})}/>
    <StudentDetailDrawer/><AddStudentsDialog/><AssignCurriculumDrawer/><CreateAssignmentDrawer/>
    <AssignmentDetailDrawer/><AssignmentSubmissions/><CreateTeamDialog/><AssessmentEditor/>
    <AssessmentDetailDrawer/><ReviewAssignmentDialog/><AssignResearchDrawer/><SupportPlanDrawer/>
    <CohortAnnouncements/><TeachingTeamDialog/><ReportExportDialog/><EditCohortDialog/>
    {toast?<div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-canvas shadow-xl">{toast}</div>:null}
  </div>;
}
