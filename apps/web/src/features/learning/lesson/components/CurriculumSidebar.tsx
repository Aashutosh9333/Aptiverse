import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronRight, Circle, Code2, Lock, Play, Sparkles, Target } from "lucide-react";
import { groups } from "../data/lesson.mock";
export function CurriculumSidebar({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <aside className="rounded-2xl border border-border bg-surface p-4 xl:sticky xl:top-24">
            <button onClick={onToggle} aria-expanded={open} className="flex w-full items-center justify-between text-left xl:pointer-events-none">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Course Curriculum</span>
              <span className="text-xs font-semibold text-primary xl:hidden">{open ? "Hide" : "Show"}</span>
            </button>
            <div className={`${open ? "block" : "hidden"} xl:block`}>
            <h2 className="mt-2 font-display font-bold">JavaScript Mastery</h2>
            <div className="mt-2 flex justify-between text-xs text-muted"><span>8 of 16 lessons completed</span><span className="font-bold text-ink">50%</span></div>
            <div className="mt-1.5 h-2 rounded-full bg-border"><div className="h-2 w-1/2 rounded-full bg-primary-filled" /></div>
            <div className="mt-4 space-y-1">
              {groups.map((g) => (
                <div key={g.title}>
                  <p className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm ${g.state === "current" ? "font-bold" : "font-medium text-muted"}`}>
                    {g.state === "done" ? <CheckCircle2 size={17} className="shrink-0 text-success" />
                      : g.state === "locked" ? <Lock size={16} className="shrink-0" />
                      : <Play size={16} className="shrink-0 text-primary" />}
                    <span className="flex-1 truncate">{g.title}</span>
                    <ChevronRight size={15} className={g.state === "current" ? "rotate-90" : ""} />
                  </p>
                  {g.topics.map((t, i) => (
                    <Link key={t} href="/learn/javascript/closures"
                      className={`ml-4 flex items-center gap-2 rounded-lg border-l-2 px-3 py-2 text-sm ${i === 0 ? "border-primary bg-pill/70 font-semibold text-primary-strong" : "border-transparent text-muted hover:bg-surface-subtle hover:text-ink"}`}>
                      <Circle size={13} className="shrink-0" /><span className="truncate">{t}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Module Activities</p>
            <ul className="mt-2 space-y-2 text-sm text-muted">
              <li className="flex gap-2"><Code2 size={16} className="text-primary" />JavaScript Practice Problems</li>
              <li className="flex gap-2"><Target size={16} className="text-accent-purple" />JavaScript Fundamentals Quiz</li>
              <li className="flex gap-2"><Sparkles size={16} className="text-success" />Interactive Task Manager Project</li>
            </ul>
            <Link href="/learn/javascript" className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm font-semibold text-primary">
              View Full Roadmap <ArrowRight size={16} />
            </Link>
          </div>
          </aside>
  );
}
