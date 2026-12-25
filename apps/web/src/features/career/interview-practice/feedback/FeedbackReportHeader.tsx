"use client";
import { ArrowLeft, Download } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { Badge, btnGhost, btnPrimary } from "../components/interview-ui";

export function FeedbackReportHeader() {
  const { feedback, closeWorkspace, setFlag, mode } = useInterviewStore();
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <button className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-primary" onClick={closeWorkspace}><ArrowLeft size={15} />Back to Interview Practice</button>
        <h2 className="font-display text-2xl font-bold text-ink">{feedback.title}</h2>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
          <span className="font-mono">{feedback.sessionId}</span>· {feedback.durationMin} minutes · {feedback.questionCount} questions
          <Badge tone="success">Completed</Badge>
          {mode === "live" && feedback.evaluationStatus ? <Badge>Evaluation: {feedback.evaluationStatus}</Badge> : null}
          {mode === "live" && feedback.overallScore != null ? <Badge tone="success">{feedback.overallScore}/100</Badge> : null}
        </p>
      </div>
      <div className="flex gap-2">
        <button className={btnGhost} onClick={() => setFlag("exportOpen", true)}><Download size={15} />Export Report</button>
        <button className={btnPrimary} onClick={closeWorkspace}>Practice Again</button>
      </div>
    </div>
  );
}
