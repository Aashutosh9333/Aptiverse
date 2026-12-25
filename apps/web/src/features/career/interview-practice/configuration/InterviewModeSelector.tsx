"use client";
import type { FeedbackMode, InterviewMode } from "../types/interview.types";
import { label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

export function InterviewModeSelector({ mode, feedback, onMode, onFeedback }: {
  mode: InterviewMode; feedback: FeedbackMode; onMode: (m: InterviewMode) => void; onFeedback: (f: FeedbackMode) => void;
}) {
  const { mode: appMode, aiStatus } = useInterviewStore();
  const aiUnavailable = appMode === "live" && !aiStatus?.available;
  const chip = (active: boolean) => `rounded-[10px] border px-3 py-2 text-sm font-medium ${active ? "border-primary bg-pill text-primary-strong" : "border-border text-muted"}`;
  return (
    <div className="space-y-4">
      <div>
        <span className={label}>Interview mode</span>
        <div className="flex flex-wrap gap-2">
          {(["Self-paced", "AI-assisted", "Peer practice"] as InterviewMode[]).map((m) => (
            <button key={m} className={chip(mode === m)} onClick={() => onMode(m)}>
              {m}{m === "AI-assisted" && aiUnavailable ? " (unavailable)" : ""}
            </button>
          ))}
        </div>
      </div>
      {aiUnavailable && mode === "AI-assisted" ? (
        <p className="text-xs text-muted">AI interviewer is unavailable{aiStatus?.label ? ` — ${aiStatus.label}` : ""}. The session will run self-paced with server evaluation after submit.</p>
      ) : null}
      <div>
        <span className={label}>Feedback mode</span>
        <div className="flex flex-wrap gap-2">
          {(["After each question", "After interview"] as FeedbackMode[]).map((f) => (
            <button key={f} className={chip(feedback === f)} onClick={() => onFeedback(f)}>{f}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
