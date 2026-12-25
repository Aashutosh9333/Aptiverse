"use client";

interface Props {
  cat: string;
  categories: string[];
  onCatChange: (cat: string) => void;
}

export function ProjectCategoryChips({ cat, categories, onCatChange }: Props) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {["All", ...categories].map((c) => (
        <button key={c} onClick={() => onCatChange(c)} aria-pressed={cat === c}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${cat === c ? "bg-pill text-primary-strong" : "border border-border bg-surface text-muted"}`}>{c}</button>
      ))}
    </div>
  );
}
