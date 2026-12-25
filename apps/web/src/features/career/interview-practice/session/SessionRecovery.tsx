"use client";
import { RotateCcw } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { categoryLabel, isResumableStatus } from "../services/interview.adapters";
import { btnPrimary, card } from "../components/interview-ui";

export function SessionRecovery() {
  const { resumePaused, mode, summaries } = useInterviewStore();
  if (mode === "live") {
    const resumable = summaries.find((s) => isResumableStatus(s.status));
    if (!resumable) {
      return (
        <section className={card}>
          <h3 className="flex items-center gap-2 font-display font-bold text-ink"><RotateCcw size={17} />Session recovery</h3>
          <p className="mt-1 text-sm text-muted">No paused or interrupted session to recover. Paused sessions are saved on the server and appear here.</p>
        </section>
      );
    }
    const answered = resumable.answeredCount ?? 0;
    const total = resumable.questionCount ?? 0;
    const remainingMin = resumable.remainingSeconds != null
      ? Math.max(0, Math.round(resumable.remainingSeconds / 60)) : null;
    return (
      <section className={`${card} border-warning`}>
        <h3 className="flex items-center gap-2 font-display font-bold text-ink"><RotateCcw size={17} />Recovered session</h3>
        <p className="mt-1 text-sm text-muted">
          {resumable.title || `${categoryLabel(resumable.category)} Interview`}
          {total ? ` — ${answered} of ${total} questions answered` : ""}
          {remainingMin != null ? ` with ~${remainingMin} minutes remaining` : ""}.
          Answers are restored exactly as saved on the server.
        </p>
        <button className={`${btnPrimary} mt-3`} onClick={resumePaused}>Resume Recovered Session</button>
      </section>
    );
  }
  return (
    <section className={`${card} border-warning`}>
      <h3 className="flex items-center gap-2 font-display font-bold text-ink"><RotateCcw size={17} />Recovered paused session</h3>
      <p className="mt-1 text-sm text-muted">REST API Interview Practice was paused at question 7 of 10 with ~12 minutes remaining. Answers are restored exactly as left (demo).</p>
      <button className={`${btnPrimary} mt-3`} onClick={resumePaused}>Resume Recovered Session</button>
    </section>
  );
}
