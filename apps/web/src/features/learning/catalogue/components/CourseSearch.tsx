import { Search } from "lucide-react";
export function CourseSearch({ query, onQuery }: { query: string; onQuery: (q: string) => void }) {
  return (
    <label className="flex min-w-0 flex-1 sm:min-w-64 items-center gap-2 rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm">
      <Search size={16} className="text-muted" />
      <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search courses, skills or technologies…" className="w-full bg-transparent outline-none placeholder:text-muted" />
    </label>
  );
}
