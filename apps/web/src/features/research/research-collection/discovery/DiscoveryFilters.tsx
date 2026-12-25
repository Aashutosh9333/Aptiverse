"use client";
const fields = ["all", "Artificial Intelligence", "Distributed Systems", "Database Engineering", "Software Architecture"];
export function DiscoveryFilters({ field, onChange }: { field: string; onChange: (f: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      Field
      <select value={field} onChange={(e) => onChange(e.target.value)} aria-label="Filter discovery by field"
        className="rounded-[10px] border border-border bg-surface px-2.5 py-2.5 text-sm text-ink outline-none focus:border-primary">
        {fields.map((f) => <option key={f} value={f}>{f === "all" ? "All fields" : f}</option>)}
      </select>
    </label>
  );
}
