"use client";
import { useParams } from "next/navigation";
import { ApiError } from "@/lib/api";
import { OpenConversationButton } from "@/features/communication/inbox/components/OpenConversationButton";
import { ProjectNotesCard } from "./components/ProjectNotesCard";
import { ProjectProgressMetrics } from "./components/ProjectProgressMetrics";
import { ProjectResourcesCard } from "./components/ProjectResourcesCard";
import { ProjectWorkspaceHeader } from "./components/ProjectWorkspaceHeader";
import { ProjectWorkspaceTabs } from "./components/ProjectWorkspaceTabs";
import { RepositoryCard } from "./components/RepositoryCard";
import { SubmissionReadinessCard } from "./components/SubmissionReadinessCard";
import { AddDeliverableDialog } from "./dialogs/AddDeliverableDialog";
import { ArchitectureDecisionDialog } from "./dialogs/ArchitectureDecisionDialog";
import { ArchiveProjectDialog } from "./dialogs/ArchiveProjectDialog";
import { ConnectRepositoryDialog } from "./dialogs/ConnectRepositoryDialog";
import { CreateTaskDialog } from "./dialogs/CreateTaskDialog";
import { CreateTestCaseDialog } from "./dialogs/CreateTestCaseDialog";
import { SubmitProjectDialog } from "./dialogs/SubmitProjectDialog";
import { MilestoneDetailDrawer } from "./drawers/MilestoneDetailDrawer";
import { ProjectSettingsDrawer } from "./drawers/ProjectSettingsDrawer";
import { ReviewFeedbackDrawer } from "./drawers/ReviewFeedbackDrawer";
import { useProjectDeliverables } from "./hooks/useProjectDeliverables";
import { useProjectMilestones } from "./hooks/useProjectMilestones";
import { useProjectRepository } from "./hooks/useProjectRepository";
import { useProjectRequirements } from "./hooks/useProjectRequirements";
import { useProjectSubmission } from "./hooks/useProjectSubmission";
import { useProjectTesting } from "./hooks/useProjectTesting";
import { useProjectWorkspace } from "./hooks/useProjectWorkspace";
import { ArchitectureTab } from "./tabs/ArchitectureTab";
import { DeliverablesTab } from "./tabs/DeliverablesTab";
import { MilestonesTab } from "./tabs/MilestonesTab";
import { NotesTab } from "./tabs/NotesTab";
import { OverviewTab } from "./tabs/OverviewTab";
import { RepositoryTab } from "./tabs/RepositoryTab";
import { RequirementsTab } from "./tabs/RequirementsTab";
import { ReviewsTab } from "./tabs/ReviewsTab";
import { TestingTab } from "./tabs/TestingTab";

// P16 Project Workspace — real workspace from PostgreSQL (B02). Guests and
// not-enrolled users get the public preview (zero progress, labelled);
// enrolled users get persisted progress, items, repository and submission.
export function ProjectWorkspace() {
  const params = useParams();
  const projectId = String(params.projectId ?? "");
  const workspace = useProjectWorkspace(projectId);
  const milestones = useProjectMilestones(workspace);
  const requirements = useProjectRequirements(workspace);
  const repo = useProjectRepository(workspace);
  const testing = useProjectTesting(workspace);
  const deliverables = useProjectDeliverables(workspace);
  const submission = useProjectSubmission(workspace);
  const { tab, drawer, dialog, ws } = workspace;

  if (workspace.isLoading) {
    return (
      <div className="mx-auto max-w-[1280px] space-y-4">
        <p role="status" className="text-sm text-muted">Loading project workspace…</p>
      </div>
    );
  }
  if (workspace.error || !ws || !workspace.project || !milestones.currentMilestone) {
    const notFound = workspace.error instanceof ApiError && workspace.error.status === 404;
    return (
      <div className="mx-auto max-w-[1280px] space-y-4">
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="font-display text-lg font-bold">{notFound ? "Project not found" : "Could not load this workspace"}</p>
          <p className="mt-1 text-sm text-muted">
            {workspace.error instanceof ApiError
              ? workspace.error.message
              : "Check your connection and retry."}
          </p>
          <button onClick={() => void workspace.refetch()} className="mt-4 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white">Retry</button>
        </div>
      </div>
    );
  }

  const enrolled = ws.viewer.enrolled;
  const signedIn = ws.viewer.signedIn;
  const selectedMilestone = milestones.findMilestone(drawer);

  const run = async (action: () => Promise<unknown>, success: string) => {
    workspace.setErrorMsg("");
    try {
      await action();
      workspace.setMsg(success);
      workspace.closeDialog();
    } catch (err) {
      workspace.setErrorMsg(
        err instanceof ApiError ? err.message : "Something went wrong. Please retry.",
      );
    }
  };
  const guardEnrolled = (action: () => void) => {
    if (!signedIn) {
      workspace.setMsg("Sign in to start this project and save your progress.");
      return;
    }
    if (!enrolled) {
      void run(() => workspace.enroll(), "Project started — your workspace is ready.");
      return;
    }
    action();
  };

  const currentMilestoneProps = {
    milestone: milestones.currentMilestone,
    totalMilestones: milestones.milestones.length,
    tasks: milestones.tasks,
    coachSuggestion: ws.coach.suggestions[0],
    locked: milestones.locked,
    onToggleTask: (index: number) => {
      void run(() => milestones.toggleTask(index), "Progress saved.");
    },
    onViewMilestone: () => workspace.setDrawer(milestones.currentMilestone.title),
    onOpenRequirements: () => workspace.setTab("Requirements"),
    onMarkComplete: () => {
      void run(
        () => milestones.completeMilestone(),
        "Milestone marked complete.",
      );
    },
    onAddTask: () => guardEnrolled(() => workspace.openDialog("task")),
  };
  const requirementsProps = { ...requirements, onViewAllRequirements: () => workspace.setTab("Requirements") };
  const architectureProps = {
    layers: workspace.architecture?.layers ?? [],
    facts: workspace.architecture?.facts ?? [],
    onViewArchitecture: () => workspace.setTab("Architecture"),
    onEditArchitecture: () => guardEnrolled(() => workspace.openDialog("adr")),
  };
  const primaryLabel = !signedIn
    ? "Sign In to Start"
    : !enrolled
      ? "Start Project"
      : ws.progress.verified
        ? "Verified"
        : "Submit for Review";

  return (
    <div className="mx-auto max-w-[1280px] space-y-4">
      <ProjectWorkspaceHeader project={workspace.project}
        primaryLabel={primaryLabel}
        onViewRepository={() => guardEnrolled(() => workspace.openDialog("repo"))}
        onOpenSettings={() => workspace.setDrawer("settings")}
        onSubmit={() => guardEnrolled(() => workspace.openDialog("submit"))} />
      {signedIn && enrolled ? (
        <div><OpenConversationButton kind="project" id={workspace.project.id} label="Message project team" /></div>
      ) : null}
      {!enrolled ? (
        <p role="status" className="rounded-xl bg-pill/60 p-3 text-sm">
          {signedIn
            ? "Preview — start the project to create your workspace with milestones, tasks and submission tracking."
            : "Guest preview — sign in to start this project. Progress shown is zero until you enroll; nothing here is sample data."}
        </p>
      ) : null}
      {workspace.msg ? <p role="status" className="text-sm font-medium text-primary-strong">{workspace.msg}</p> : null}
      {workspace.errorMsg ? <p role="alert" className="text-sm font-medium text-error">{workspace.errorMsg}</p> : null}
      <ProjectWorkspaceTabs tab={tab} onTabChange={workspace.setTab} />
      <ProjectProgressMetrics milestones={milestones.milestones} project={workspace.project}
        checksPassed={submission.checksPassed} checksTotal={submission.readiness.total}
        progressPct={ws.progress.pct}
        completedRequired={ws.progress.completedRequiredTasks}
        totalRequired={ws.progress.totalRequiredTasks} />
      <div className="grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          {tab === "Overview" ? (
            <OverviewTab {...currentMilestoneProps} milestones={milestones.milestones}
              onSelectMilestone={workspace.setDrawer} {...requirementsProps}
              architectureLayers={architectureProps.layers} architectureFacts={architectureProps.facts}
              onViewArchitecture={architectureProps.onViewArchitecture}
              onEditArchitecture={architectureProps.onEditArchitecture} activity={workspace.activity ?? []} />
          ) : tab === "Milestones" ? (
            <MilestonesTab {...currentMilestoneProps} milestones={milestones.milestones}
              onSelectMilestone={workspace.setDrawer} />
          ) : tab === "Requirements" ? <RequirementsTab {...requirementsProps} />
          : tab === "Architecture" ? <ArchitectureTab {...architectureProps} />
          : tab === "Repository" && repo.repository ? (
            <RepositoryTab repository={repo.repository}
              onSyncRepository={() => workspace.setMsg(repo.syncRepository())}
              onManageConnection={() => guardEnrolled(() => workspace.openDialog("repo"))} />
          ) : tab === "Notes" ? (
            <NotesTab notes={workspace.notes ?? []} onAddNote={() => guardEnrolled(() => workspace.openDialog("note"))} />
          ) : tab === "Testing" ? (
            <TestingTab testCases={testing.testCases}
              onCreateTestCase={() => guardEnrolled(() => workspace.openDialog("testcase"))}
              onToggleTestCase={(id, status) => void run(() => testing.toggleTestCase(id, status), "Test case updated.")} />
          ) : tab === "Deliverables" ? (
            <DeliverablesTab deliverables={deliverables.deliverables} onAddDeliverable={() => guardEnrolled(() => workspace.openDialog("deliverable"))} />
          ) : (
            <ReviewsTab submission={submission.submission} verified={submission.verified}
              onSubmit={() => guardEnrolled(() => workspace.openDialog("submit"))}
              onViewFeedback={() => workspace.setDrawer("review-feedback")} />
          )}
        </div>
        <aside className="space-y-4">
          {repo.repository ? (
            <RepositoryCard repository={repo.repository}
              onOpenRepository={() => guardEnrolled(() => workspace.openDialog("repo"))}
              onSyncRepository={() => workspace.setMsg(repo.syncRepository())}
              onManageConnection={() => guardEnrolled(() => workspace.openDialog("repo"))} />
          ) : null}
          <SubmissionReadinessCard checks={submission.checks}
            onViewRequirements={() => guardEnrolled(() => workspace.openDialog("submit"))} />
          <ProjectNotesCard notes={workspace.notes ?? []}
            onAddNote={() => guardEnrolled(() => workspace.openDialog("note"))}
            onOpenNotes={() => workspace.setTab("Notes")} />
          <ProjectResourcesCard resources={workspace.resources ?? []} />
        </aside>
      </div>

      {drawer === "settings" ? (
        <ProjectSettingsDrawer onClose={() => workspace.setDrawer(null)}
          statusLine={`${workspace.project.kind} · ${workspace.project.level}${ws.enrollment ? ` · Started ${new Date(ws.enrollment.startedAt).toLocaleDateString()}` : " · Not started yet"}`}
          archived={ws.enrollment?.status === "archived"}
          onRepositoryConnection={() => { workspace.setDrawer(null); guardEnrolled(() => workspace.openDialog("repo")); }}
          onArchiveProject={() => { workspace.setDrawer(null); guardEnrolled(() => workspace.openDialog("archive")); }}
          onRestoreProject={() => {
            workspace.setDrawer(null);
            void run(() => submission.restoreProject(), "Project restored to active.");
          }} />
      ) : drawer === "review-feedback" ? (
        <ReviewFeedbackDrawer checks={submission.checks} submission={submission.submission} onClose={() => workspace.setDrawer(null)}
          onSubmit={() => { workspace.setDrawer(null); guardEnrolled(() => workspace.openDialog("submit")); }} />
      ) : selectedMilestone ? (
        <MilestoneDetailDrawer milestone={selectedMilestone}
          totalMilestones={milestones.milestones.length} onClose={() => workspace.setDrawer(null)} />
      ) : null}

      {dialog === "repo" ? (
        <ConnectRepositoryDialog onClose={workspace.closeDialog}
          onSave={(value) => void run(() => repo.connectRepository(value), "Repository connection saved.")} />
      ) : dialog === "adr" ? (
        <ArchitectureDecisionDialog onClose={workspace.closeDialog}
          onSave={(value) => void run(
            () => workspace.createItem({ kind: "architecture_decision", title: value, status: "done" }),
            "Architecture decision recorded.",
          )} />
      ) : dialog === "testcase" ? (
        <CreateTestCaseDialog onClose={workspace.closeDialog}
          onSave={(value) => void run(() => testing.addTestCase(value), "Test case saved.")} />
      ) : dialog === "deliverable" ? (
        <AddDeliverableDialog onClose={workspace.closeDialog}
          onSave={(value) => void run(() => deliverables.addDeliverable(value), "Deliverable saved.")} />
      ) : dialog === "note" ? (
        <CreateTaskDialog variant="note" onClose={workspace.closeDialog}
          onSave={(value) => void run(
            () => workspace.createItem({ kind: "note", title: value }),
            "Note saved.",
          )} />
      ) : dialog === "task" ? (
        <CreateTaskDialog onClose={workspace.closeDialog}
          onSave={(value) => void run(
            () => workspace.createItem({ kind: "custom_task", title: value }),
            "Personal task saved (excluded from required progress).",
          )} />
      ) : dialog === "submit" ? (
        <SubmitProjectDialog checks={submission.checks}
          initialRepositoryUrl={ws.repository.repositoryUrl ?? ""}
          onClose={workspace.closeDialog}
          onConfirm={(values) => void run(
            () => workspace.submitRevision({
              repositoryUrl: values.repositoryUrl,
              deploymentUrl: values.deploymentUrl || null,
              readmeUrl: values.readmeUrl || null,
              summary: values.summary,
            }),
            "Submitted for review. A reviewer decision will appear in the Reviews tab.",
          )} />
      ) : dialog === "archive" ? (
        <ArchiveProjectDialog onClose={workspace.closeDialog}
          onConfirm={() => void run(() => submission.archiveProject(), "Project archived. Progress and notes are kept.")} />
      ) : null}
    </div>
  );
}
