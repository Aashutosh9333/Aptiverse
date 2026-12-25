"use client";
export function ResearchScopeSelector({ scope, onChange, selectedTitle }: {
  scope: "library" | "selected"; onChange: (s: "library" | "selected") => void; selectedTitle?: string;
}) {
  const cls = (active: boolean) => `rounded-full px-3 py-1.5 text-xs font-semibold transition ${active
    ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted hover:text-ink"}`;
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Assistant scope">
      <button type="button" aria-pressed={scope === "library"} onClick={() => onChange("library")} className={cls(scope === "library")}>
        Whole library</button>
      <button type="button" aria-pressed={scope === "selected"} onClick={() => onChange("selected")} className={cls(scope === "selected")}>
        Selected paper{selectedTitle ? `: ${selectedTitle.slice(0, 28)}…` : ""}</button>
    </div>
  );
}
