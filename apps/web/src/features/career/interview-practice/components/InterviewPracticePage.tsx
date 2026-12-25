"use client";
import { useEffect, useRef } from "react";
import { useInterviewStore } from "../store/interview-ui.store";
import { usePracticeHydration } from "../hooks/useInterview";
import { EmptyState, ErrorState, Skeleton } from "./interview-ui";
import { InterviewPracticeHeader } from "./InterviewPracticeHeader";
import { InterviewNavigationTabs } from "./InterviewNavigationTabs";
import { InterviewActionMenu } from "./InterviewActionMenu";
import { FormatPanel, MockPanel } from "./FormatPanels";
import { PrivacySettingsDialog } from "./PrivacySettingsDialog";
import { InterviewOverview } from "../overview/InterviewOverview";
import { InterviewSetupWizard } from "../configuration/InterviewSetupWizard";
import { TechnicalInterview } from "../technical/TechnicalInterview";
import { CodingInterview } from "../coding/CodingInterview";
import { SystemDesignInterview } from "../system-design/SystemDesignInterview";
import { BehavioralInterview } from "../behavioral/BehavioralInterview";
import { VoiceInterview } from "../voice/VoiceInterview";
import { ProjectInterview } from "../contextual/ProjectInterview";
import { ResumeInterview } from "../contextual/ResumeInterview";
import { JobSpecificInterview } from "../contextual/JobSpecificInterview";
import { FullMockInterview } from "../mock-interview/FullMockInterview";
import { PeerInterview } from "../peer/PeerInterview";
import { InterviewInvitation, InvitationBanner } from "../peer/InterviewInvitation";
import { InterviewFeedbackReport } from "../feedback/InterviewFeedbackReport";
import { FeedbackExportDialog } from "../feedback/FeedbackExportDialog";
import { ScheduleInterviewDialog } from "../scheduling/ScheduleInterviewDialog";
import { InterviewCalendar } from "../scheduling/InterviewCalendar";
import { InterviewSessionHistory } from "../history/InterviewSessionHistory";
import { SessionDetailDrawer } from "../history/SessionDetailDrawer";
import { InterviewQuestionBank } from "../question-bank/InterviewQuestionBank";
import { QuestionDetailDrawer } from "../question-bank/QuestionDetailDrawer";
import { InterviewAnalytics } from "../analytics/InterviewAnalytics";
import { PauseSessionDialog } from "../session/PauseSessionDialog";
import { EndSessionDialog } from "../session/EndSessionDialog";

const DEMO_ROUTES = ["loading", "error", "empty", "rest-api", "paused"];

export function InterviewPracticePage({ sessionId }: { sessionId: string }) {
  const { tab, workspace, demoState, setDemoState, toast, viewFeedback, resumePaused, setTab, mode, busy } = useInterviewStore();
  const { signedIn, meLoading, isLoading, error, refetch } = usePracticeHydration();
  const handledRoute = useRef<string | null>(null);

  useEffect(() => {
    if (meLoading || !sessionId || sessionId === "overview") return;
    const key = `${signedIn ? "live" : "demo"}:${sessionId}`;
    if (handledRoute.current === key) return;
    handledRoute.current = key;
    if (sessionId === "question-bank") { setTab("question-bank"); return; }
    if (sessionId === "analytics") { setTab("analytics"); return; }
    if (!signedIn) {
      if (sessionId === "loading") setDemoState("loading");
      else if (sessionId === "error") setDemoState("error");
      else if (sessionId === "empty") setDemoState("empty");
      else if (sessionId === "rest-api" || sessionId === "paused") resumePaused();
      else if (sessionId.startsWith("INT-")) viewFeedback(sessionId);
      return;
    }
    // Signed in: a non-demo route id is a real session id — open it
    // (resumes when active/paused, shows evaluation when submitted).
    if (!DEMO_ROUTES.includes(sessionId) && !sessionId.startsWith("INT-")) viewFeedback(sessionId);
  }, [sessionId, signedIn, meLoading, setDemoState, resumePaused, viewFeedback, setTab]);

  const workspaceView = (() => {
    switch (workspace) {
      case "technical": return <TechnicalInterview />;
      case "coding": return <CodingInterview />;
      case "system-design": return <SystemDesignInterview />;
      case "behavioral": return <BehavioralInterview />;
      case "voice": return <VoiceInterview />;
      case "project": return <ProjectInterview />;
      case "resume": return <ResumeInterview />;
      case "job-specific": return <JobSpecificInterview />;
      case "full-mock": return <FullMockInterview />;
      case "peer": return <PeerInterview />;
      case "feedback": return <InterviewFeedbackReport />;
      default: return null;
    }
  })();

  const live = mode === "live";
  const showLiveLoading = live && isLoading && !workspaceView;
  const showLiveError = live && Boolean(error) && !workspaceView;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1"><InterviewPracticeHeader /></div>
        <InterviewActionMenu />
      </div>
      {!signedIn && !meLoading ? (
        <p role="note" className="mb-4 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning-strong">
          Demo preview — you are viewing labelled sample data. Sign in to start real
          practice sessions; your sessions, answers, evaluation and analytics will
          be saved to your account.
        </p>
      ) : null}
      {live ? <InvitationBanner /> : null}
      <InterviewNavigationTabs />

      {showLiveLoading ? <Skeleton /> : null}
      {showLiveError ? (
        <ErrorState
          message={`Your practice data could not be loaded: ${error instanceof Error ? error.message : "unknown error"}`}
          onRetry={refetch}
        />
      ) : null}

      {!live && demoState === "loading" ? <Skeleton /> : null}
      {!live && demoState === "error" ? <ErrorState onRetry={() => setDemoState("none")} /> : null}
      {!live && demoState === "empty" ? (
        <EmptyState title="No interview practice yet" desc="Start your first mock interview to see sessions, feedback and analytics here (simulated empty state)."
          action={<button className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white" onClick={() => setDemoState("none")}>Show Sample Overview</button>} />
      ) : null}

      {(live ? !showLiveLoading && !showLiveError : demoState === "none") ? (
        workspaceView ?? (
          <>
            {tab === "overview" ? <InterviewOverview /> : null}
            {tab === "mock" ? <MockPanel /> : null}
            {tab === "coding" ? <FormatPanel type="coding" /> : null}
            {tab === "system-design" ? <FormatPanel type="system-design" /> : null}
            {tab === "behavioral" ? <FormatPanel type="behavioral" /> : null}
            {tab === "question-bank" ? <InterviewQuestionBank /> : null}
            {tab === "sessions" ? <InterviewSessionHistory /> : null}
            {tab === "analytics" ? <InterviewAnalytics /> : null}
          </>
        )
      ) : null}

      <InterviewSetupWizard />
      <ScheduleInterviewDialog />
      <InterviewCalendar />
      <InterviewInvitation />
      <PrivacySettingsDialog />
      <FeedbackExportDialog />
      <PauseSessionDialog />
      <EndSessionDialog />
      <QuestionDetailDrawer />
      <SessionDetailDrawer />

      {busy ? (
        <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-canvas shadow-lg">{busy}</div>
      ) : toast ? (
        <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-canvas shadow-lg">{toast}</div>
      ) : null}
    </div>
  );
}
