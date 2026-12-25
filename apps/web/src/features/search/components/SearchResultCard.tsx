"use client";
import Link from "next/link";
import { BookOpen, Bookmark, Briefcase, FolderKanban, GitPullRequest, Library, LifeBuoy, NotebookPen, Route, UserRound } from "lucide-react";
import type { SearchKind, SearchResult } from "../types/search.types";
import { HighlightedText } from "./HighlightedText";
const ICONS: Record<SearchKind, typeof Route> = {
  "Learning Paths": Route, Lessons: BookOpen, Resources: Library,
  Contributions: GitPullRequest, "My Notes": NotebookPen, Projects: FolderKanban, Profiles: UserRound, Jobs: Briefcase, Help: LifeBuoy,
};
interface Props { result: SearchResult; query: string; saved: boolean; onToggleSaved: (r: SearchResult) => void; onPreview: (r: SearchResult) => void }
export function SearchResultCard({ result: r, query, saved, onToggleSaved, onPreview }: Props) {
  const Icon = ICONS[r.kind];
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-pill p-2.5 text-primary"><Icon size={20} /></span>
        <div className="min-w-0 flex-1">
          <button onClick={() => onPreview(r)} className="text-left font-display font-bold hover:text-primary">
            <HighlightedText text={r.title} query={query} />
          </button>
          <p className="mt-1 text-sm text-muted"><HighlightedText text={r.desc} query={query} /></p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {r.meta.map((m) => <span key={m} className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted">{m}</span>)}
          </div>
          {r.enrolled ? <p className="mt-2 text-xs font-semibold text-primary-strong">Enrolled</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button aria-label={saved ? "Saved" : "Save result"} aria-pressed={saved} onClick={() => onToggleSaved(r)}
            className={saved ? "text-primary" : "text-muted"}><Bookmark size={18} /></button>
          <Link href={r.href} className={`whitespace-nowrap rounded-[10px] px-4 py-2.5 text-sm font-semibold ${r.action === "Open Lesson" ? "bg-primary-filled text-white" : "border border-border"}`}>{r.action}</Link>
        </div>
      </div>
    </article>
  );
}
