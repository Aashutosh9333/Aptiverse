"use client";
const fields = ["all", "Artificial Intelligence", "Distributed Systems", "Database Engineering", "Software Architecture"];
export function ResearchGraphFilters({ field, onChange }: { field: string; onChange: (f: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter graph by field">
      {fields.map((f) => (
        <button key={f} type="button" aria-pressed={field === f} onClick={() => onChange(f)}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${field === f
            ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted hover:text-ink"}`}>
          {f === "all" ? "All fields" : f}
        </button>
      ))}
    </div>
  );
}
