"use client";
import { btnPrimary, card } from "../components/career-ui";
import { usePrep } from "../store/preparation-ui.store";
import { useCareerHydration } from "../hooks/useCareer";
import { CareerPreparationHeader } from "./CareerPreparationHeader";
import { CareerNavigationTabs } from "./CareerNavigationTabs";
import { ReminderSettingsDialog } from "./ReminderSettingsDialog";
import { PreparationOverview } from "../overview/PreparationOverview";
import { CareerRoadmap } from "../roadmap/CareerRoadmap";
import { SkillGapAnalysis } from "../skills/SkillGapAnalysis";
import { ResumeBuilder } from "../resume/ResumeBuilder";
import { PortfolioReadiness } from "../portfolio/PortfolioReadiness";
import { TechnicalPractice } from "../practice/TechnicalPractice";
import { CareerResources } from "../resources/CareerResources";
import { PreparationAnalytics } from "../analytics/PreparationAnalytics";
import { CareerGoalDrawer } from "../goals/CareerGoalDrawer";
import { CareerRoleSelector } from "../goals/CareerRoleSelector";
import { PreparationPlanWizard } from "../roadmap/PreparationPlanWizard";
import { PreparationTaskEditor } from "../roadmap/PreparationTaskEditor";
import { ResumeTemplateSelector } from "../resume/ResumeTemplateSelector";
import { ResumeAnalysisDrawer } from "../resume/ResumeAnalysisDrawer";
import { ResumeVersionHistory } from "../resume/ResumeVersionHistory";
import { ResumeExportDialog } from "../resume/ResumeExportDialog";
import { CareerCoachDrawer } from "../coaching/CareerCoachDrawer";

// Tabs with no B15 backend yet: content stays, clearly labelled demo.
const DEMO_ONLY_TABS = new Set(["portfolio", "practice", "resources"]);

export function CareerPreparationPage() {
  const { tab, overlay, toast, set } = usePrep();
  const { signedIn, meLoading, isLoading, error, isEmpty, refetch } =
    useCareerHydration();
  const showLoading = meLoading || isLoading;
  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 p-4 sm:p-6">
      <CareerPreparationHeader />
      <CareerNavigationTabs />
      {!signedIn && !meLoading && (
        <div role="note" className="rounded-xl border border-warning bg-warning-soft px-4 py-2 text-sm text-warning-strong">
          <b>Demo data.</b> You are browsing as a guest — everything below is
          sample preparation data, not your account. Sign in to load your
          real career goal, tasks, skill gaps and resume.
        </div>
      )}
      {signedIn && DEMO_ONLY_TABS.has(tab) && (
        <div role="note" className="rounded-xl border border-warning bg-warning-soft px-4 py-2 text-sm text-warning-strong">
          <b>Demo module.</b> This tab is not connected to your account yet;
          the content below is sample data.
        </div>
      )}
      {toast && (
        <div className="flex justify-between rounded-xl bg-success-soft px-4 py-2 text-sm text-success-strong">
          {toast}
          <button aria-label="Dismiss" onClick={() => set({ toast: "" })}>✕</button>
        </div>
      )}
      {showLoading && (
        <div className={card} aria-busy="true" aria-label="Loading career preparation">
          {[1, 2, 3].map((i) => (
            <div key={i} className="mb-3 h-16 animate-pulse rounded-xl bg-surface-subtle" />
          ))}
        </div>
      )}
      {!showLoading && signedIn && error && (
        <section className={card + " text-center"}>
          <h3 className="font-display text-lg font-bold text-error-strong">
            Could not load your career preparation
          </h3>
          <p className="text-sm text-muted">
            {error instanceof Error ? error.message : "Something went wrong."}
          </p>
          <button className={btnPrimary + " mt-3"} onClick={refetch}>Retry</button>
        </section>
      )}
      {!showLoading && !error && (
        <>
          {isEmpty && (
            <section className={card + " text-center"}>
              <h3 className="font-display text-lg font-bold text-ink">
                No career goal yet
              </h3>
              <p className="text-sm text-muted">
                Choose a target role to start tracking your Career
                Preparation Readiness, skill gaps and roadmap.
              </p>
              <button
                className={btnPrimary + " mt-3"}
                onClick={() => set({ overlay: "plan" })}
              >
                Create Preparation Plan
              </button>
            </section>
          )}
          {tab === "overview" && <PreparationOverview />}
          {tab === "roadmap" && <CareerRoadmap />}
          {tab === "skills" && <SkillGapAnalysis />}
          {tab === "resume" && <ResumeBuilder />}
          {tab === "portfolio" && <PortfolioReadiness />}
          {tab === "practice" && <TechnicalPractice />}
          {tab === "resources" && <CareerResources />}
          {tab === "analytics" && <PreparationAnalytics />}
        </>
      )}
      {overlay === "goal" && <CareerGoalDrawer />}
      {overlay === "role" && <CareerRoleSelector />}
      {overlay === "plan" && <PreparationPlanWizard />}
      {overlay === "task" && <PreparationTaskEditor />}
      {overlay === "templates" && <ResumeTemplateSelector />}
      {overlay === "analysis" && <ResumeAnalysisDrawer />}
      {overlay === "versions" && <ResumeVersionHistory />}
      {overlay === "export" && <ResumeExportDialog />}
      {overlay === "coach" && <CareerCoachDrawer />}
      {overlay === "reminders" && <ReminderSettingsDialog />}
    </div>
  );
}
