import { Bookmark, Clock, Code2, NotebookPen, Target } from "lucide-react";
import { tabs } from "../data/lesson.mock";
import type { LessonTab } from "../types/lesson.types";
export function LessonHeader({ tab, bookmarked, onTab, onToggleBookmark }: { tab: LessonTab; bookmarked: boolean; onTab: (t: LessonTab) => void; onToggleBookmark: () => void }) {
  return (
    <>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs text-muted">Module 05 / JavaScript Internals / Lesson 09</p>
                <div className="ml-auto flex gap-2">
                  <button onClick={onToggleBookmark} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold">
                    <Bookmark size={14} className={bookmarked ? "fill-primary text-primary" : ""} />{bookmarked ? "Bookmarked" : "Bookmark"}
                  </button>
                  <button onClick={() => onTab("My Notes")} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold">
                    <NotebookPen size={14} />Add Note
                  </button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-pill px-3 py-1 text-xs font-bold text-primary-strong">Interactive Lesson</span>
                <span className="rounded-full bg-pill px-3 py-1 text-xs font-bold text-accent-purple">Intermediate</span>
                <span className="rounded-full bg-surface-subtle px-3 py-1 text-xs font-bold text-muted">25 min read</span>
              </div>
              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">Closures &amp; Lexical Environment</h1>
              <p className="mt-3 text-lg leading-relaxed text-muted">
                Understand how JavaScript functions remember their surrounding scope even after the outer function has finished executing — powering data privacy, callbacks, and functional patterns.
              </p>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                <span className="flex items-center gap-1.5"><Clock size={15} />25 minutes</span>
                <span className="flex items-center gap-1.5"><Code2 size={15} />4 examples</span>
                <span className="flex items-center gap-1.5"><Target size={15} />3 exercises</span>
                <span className="flex items-center gap-1.5"><Bookmark size={15} />6 resources</span>
              </div>

              <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
                {tabs.map((t) => (
                  <button key={t} onClick={() => onTab(t)}
                    className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>
                    {t}{t === "Practice" ? " 3" : t === "Resources" ? " 6" : ""}
                  </button>
                ))}
              </div>
    </>
  );
}
