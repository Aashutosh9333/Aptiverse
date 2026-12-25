"use client";
import { templates } from "../data/interview.mock";
import { useInterviewStore } from "../store/interview-ui.store";
import { categoryForType } from "../services/interview.adapters";
import type { InterviewType } from "../types/interview.types";

const extra: { type: InterviewType; title: string; topics: string }[] = [
  { type: "voice", title: "Voice Interview", topics: "Spoken answers · Transcript feedback" },
  { type: "resume", title: "Resume-Based Interview", topics: "Questions from your resume" },
  { type: "job-specific", title: "Job-Specific Interview", topics: "Based on a target job posting" },
  { type: "peer", title: "Peer Interview", topics: "Practice with another developer" },
];
export function InterviewTypeSelector({ value, onChange }: { value: InterviewType; onChange: (t: InterviewType) => void }) {
  const { mode, liveTemplates, practiceTypes } = useInterviewStore();
  const base = mode === "live" && liveTemplates.length
    ? liveTemplates.map((t) => ({ type: t.type, title: t.title, topics: t.topics }))
    : templates.map((t) => ({ type: t.type, title: t.title, topics: t.topics }));
  const seen = new Set<string>();
  const all = [...base, ...extra].filter((t) => {
    const key = `${t.type}:${t.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const unavailable = (type: InterviewType) =>
    mode === "live" &&
    practiceTypes.some((t) => t.category === categoryForType[type] && t.available === false);
  return (
    <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Interview type">
      {all.map((t) => (
        <button key={`${t.type}-${t.title}`} role="radio" aria-checked={value === t.type} disabled={unavailable(t.type)} onClick={() => onChange(t.type)}
          className={`rounded-xl border p-3 text-left ${value === t.type ? "border-primary bg-pill/60" : "border-border bg-surface hover:bg-surface-subtle"}`}>
          <span className="block text-sm font-semibold text-ink">{t.title}</span>
          <span className="block text-xs text-muted">{t.topics}{unavailable(t.type) ? " · unavailable" : ""}</span>
        </button>
      ))}
    </div>
  );
}
