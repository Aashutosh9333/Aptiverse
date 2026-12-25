"use client";
const suggestions = [
  "Explain the Transformer architecture simply",
  "How does Dynamo handle conflicting writes?",
  "What should I read after MapReduce?",
  "Compare consensus approaches in my library",
];
export function ResearchPromptSuggestions({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {suggestions.map((s) => (
        <button key={s} type="button" onClick={() => onPick(s)}
          className="rounded-full border border-border bg-surface px-3 py-1.5 text-left text-xs text-ink hover:border-primary">{s}</button>
      ))}
    </div>
  );
}
