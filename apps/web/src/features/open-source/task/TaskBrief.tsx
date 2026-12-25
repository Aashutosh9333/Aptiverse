"use client";
import { SubmitDrawer } from "@/components/mock/SubmitDrawer";
import { AcceptanceChecklist } from "./components/AcceptanceChecklist";
import { ComponentApiSection } from "./components/ComponentApiSection";
import { GuidelinesSections } from "./components/GuidelinesSections";
import { OverviewSections } from "./components/OverviewSections";
import { SubmitPanel } from "./components/SubmitPanel";
import { TaskHeader } from "./components/TaskHeader";
import { TaskSidebar } from "./components/TaskSidebar";
import { TaskStepper } from "./components/TaskStepper";
import { TaskTabs } from "./components/TaskTabs";
import { useTaskBrief } from "./hooks/useTaskBrief";

// P09 Task Brief — illustrative APT-104 task, local claim/checklist state.
export function TaskBrief() {
  const {
    taskId, tab, setTab, mySubmission, claimed, claimMsg, doClaim,
    submitOpen, setSubmitOpen, saved, setSaved, checks, done, toggleCheck,
  } = useTaskBrief();

  return (
    <div>
      <TaskHeader taskId={taskId} claimed={claimed} onClaim={doClaim} />
      <TaskStepper claimed={claimed} />
      <TaskTabs tab={tab} onSelect={setTab} />

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <OverviewSections />
          <ComponentApiSection />
          <AcceptanceChecklist checks={checks} done={done} onToggle={toggleCheck} />
          <GuidelinesSections taskId={taskId} />
          <SubmitPanel
            claimed={claimed}
            claimMsg={claimMsg}
            mySubmission={mySubmission}
            onSubmit={() => setSubmitOpen(true)}
          />
        </div>

        <TaskSidebar
          taskId={taskId}
          claimed={claimed}
          saved={saved}
          onClaim={doClaim}
          onToggleSaved={() => setSaved(!saved)}
        />
      </div>
      {submitOpen && mySubmission ? (
        <SubmitDrawer submissionId={mySubmission.id} onClose={() => setSubmitOpen(false)} />
      ) : null}
    </div>
  );
}
