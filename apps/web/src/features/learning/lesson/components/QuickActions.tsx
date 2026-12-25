import { Bookmark, Flag, NotebookPen, Sparkles } from "lucide-react";
export function QuickActions({ onAddNote, onToggleBookmark }: { onAddNote: () => void; onToggleBookmark: () => void }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Quick Actions</p>
              <ul className="mt-3 space-y-2.5 text-sm font-medium">
                <li><button onClick={onAddNote} className="flex items-center gap-2.5 hover:text-primary"><NotebookPen size={16} />Add Personal Note</button></li>
                <li><button onClick={onToggleBookmark} className="flex items-center gap-2.5 hover:text-primary"><Bookmark size={16} />Bookmark Lesson</button></li>
                <li><button className="flex items-center gap-2.5 text-accent-purple"><Sparkles size={16} />Ask AI Tutor</button></li>
                <li><button className="flex items-center gap-2.5 text-muted hover:text-ink"><Flag size={16} />Report an Issue</button></li>
              </ul>
            </section>
  );
}
