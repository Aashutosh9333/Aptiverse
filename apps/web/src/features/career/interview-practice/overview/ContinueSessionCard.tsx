"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import { categoryLabel, isPausedStatus, isResumableStatus } from "../services/interview.adapters";
import { Badge, btnPrimary, card, ProgressBar } from "../components/interview-ui";

export function ContinueSessionCard() {
  const { resumePaused, mode, summaries, openWizard } = useInterviewStore();
  if (mode === "live") {
    const resumable = summaries.find((s) => isResumableStatus(s.status));
    if (!resumable) {
      return (
        <section className={card}>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Continue Your Preparation</p>
          <h3 className="mt-2 font-display font-bold text-ink">No session in progress</h3>
          <p className="mt-1 text-sm text-muted">Start a new mock interview and it will appear here if you pause it.</p>
          <button className={`${btnPrimary} mt-4 w-full`} onClick={() => openWizard()}>Start a Session</button>
        </section>
      );
    }
    const answered = resumable.answeredCount ?? 0;
    const total = resumable.questionCount ?? 0;
    const remainingMin = resumable.remainingSeconds != null
      ? Math.max(0, Math.round(resumable.remainingSeconds / 60)) : null;
    return (
      <section className={card}>
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Continue Your Preparation</p>
          <Badge tone="warning">{isPausedStatus(resumable.status) ? "Paused" : "In Progress"}</Badge>
        </div>
        <h3 className="mt-2 font-display font-bold text-ink">{resumable.title || `${categoryLabel(resumable.category)} Interview`}</h3>
        <p className="mt-1 text-sm text-muted">
          {total ? `${answered} of ${total} questions answered` : "Session started"}
          {remainingMin != null ? ` · ~${remainingMin} min remaining` : ""}
        </p>
        {total ? <div className="mt-3"><ProgressBar value={(answered / total) * 100} /></div> : null}
        <button className={`${btnPrimary} mt-4 w-full`} onClick={resumePaused}>Resume Session</button>
      </section>
    );
  }
  return (
    <section className={card}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Continue Your Preparation</p>
        <Badge tone="warning">Paused</Badge>
      </div>
      <h3 className="mt-2 font-display font-bold text-ink">REST API Interview Practice</h3>
      <p className="mt-1 text-sm text-muted">6 of 10 questions answered · ~12 min remaining</p>
      <div className="mt-3"><ProgressBar value={60} /></div>
      <button className={`${btnPrimary} mt-4 w-full`} onClick={resumePaused}>Resume Session</button>
    </section>
  );
}
