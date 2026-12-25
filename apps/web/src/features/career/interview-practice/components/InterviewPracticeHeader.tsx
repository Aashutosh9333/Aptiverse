"use client";
import { CalendarPlus, History, Play } from "lucide-react";
import { useInterviewStore } from "../store/interview-ui.store";
import { btnGhost, btnPrimary, SampleBadge } from "./interview-ui";

export function InterviewPracticeHeader() {
  const { openWizard, setFlag, setTab, mode } = useInterviewStore();
  return (
    <header className="mb-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Interview Practice</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">Practice real-world engineering interviews, strengthen your technical skills and improve with structured feedback.</p>
        </div>
        {mode === "demo" ? <SampleBadge /> : null}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className={btnGhost} onClick={() => setTab("sessions")}><History size={15} />View Practice History</button>
        <button className={btnGhost} onClick={() => setFlag("scheduleOpen", true)}><CalendarPlus size={15} />Schedule Practice</button>
        <button className={btnPrimary} onClick={() => openWizard("full-mock")}><Play size={15} />Start Mock Interview</button>
      </div>
    </header>
  );
}
