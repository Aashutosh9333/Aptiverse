"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import type { PracticeTab } from "../types/interview.types";

const tabs: { id: PracticeTab; label: string }[] = [
  { id: "overview", label: "Overview" }, { id: "mock", label: "Mock Interviews" },
  { id: "coding", label: "Coding Interviews" }, { id: "system-design", label: "System Design" },
  { id: "behavioral", label: "Behavioral" }, { id: "question-bank", label: "Question Bank" },
  { id: "sessions", label: "My Sessions" }, { id: "analytics", label: "Performance Analytics" },
];
export function InterviewNavigationTabs() {
  const { tab, setTab } = useInterviewStore();
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-border" aria-label="Interview practice sections">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => setTab(t.id)}
          className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium ${tab === t.id ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>
          {t.label}
        </button>
      ))}
    </nav>
  );
}
