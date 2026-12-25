"use client";
import { allTopics } from "../data/interview.mock";
import { label } from "../components/interview-ui";
import { useInterviewStore } from "../store/interview-ui.store";

export function TopicSelector({ value, onChange }: { value: string[]; onChange: (t: string[]) => void }) {
  const { mode, bankQuestions } = useInterviewStore();
  const topics = mode === "live" && bankQuestions.length
    ? [...new Set(bankQuestions.map((q) => q.topic))].sort()
    : allTopics;
  const toggle = (t: string) => onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t]);
  return (
    <div>
      <span className={label}>Interview topics ({value.length} selected)</span>
      <div className="flex flex-wrap gap-2">
        {topics.map((t) => (
          <button key={t} aria-pressed={value.includes(t)} onClick={() => toggle(t)}
            className={`rounded-full border px-3 py-1.5 text-sm ${value.includes(t) ? "border-primary bg-pill font-semibold text-primary-strong" : "border-border text-muted"}`}>{t}</button>
        ))}
      </div>
    </div>
  );
}
