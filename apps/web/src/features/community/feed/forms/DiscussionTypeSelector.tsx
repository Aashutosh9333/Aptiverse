"use client";
import type { DiscussionType } from "../types/discussion.types";
const TYPES: { id: DiscussionType; label: string; hint: string }[] = [
  { id: "question", label: "❓ Question", hint: "Get answers; mark one accepted" },
  { id: "discussion", label: "💬 Discussion", hint: "Open-ended engineering conversation" },
  { id: "article", label: "📄 Article", hint: "Teach something in long form (## headings build a table of contents)" },
  { id: "showcase", label: "🚀 Project Showcase", hint: "Share what you built and get feedback" },
  { id: "code-feedback", label: "🧑‍💻 Code Feedback", hint: "Informal review of a code snippet, line by line" },
  { id: "resource", label: "🔗 Resource Sharing", hint: "Curate useful links with notes on why they help" },
];
export function DiscussionTypeSelector({ value, onChange }: { value: DiscussionType; onChange: (t: DiscussionType) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Discussion type">
      {TYPES.map((t) => (
        <button key={t.id} role="radio" aria-checked={value === t.id} onClick={() => onChange(t.id)}
          className={`rounded-xl border p-4 text-left ${value === t.id ? "border-primary bg-pill" : "border-border hover:bg-surface-subtle"}`}>
          <span className="block font-semibold text-ink">{t.label}</span>
          <span className="mt-1 block text-sm text-muted">{t.hint}</span>
        </button>
      ))}
    </div>
  );
}
