import Link from "next/link";
import { ArrowLeft, PlayCircle, Share2 } from "lucide-react";
import type { useMockStore } from "@/lib/mock/store";
export function RoadmapHeader({ store }: { store: ReturnType<typeof useMockStore.getState> }) {
  return (
    <>
      <p role="status" className="mb-5 rounded-2xl border border-primary/40 bg-surface px-5 py-4 text-sm">Live demo progress: enrolled {store.enrolled.length} path(s) · lessons completed {store.completedLessons.length}{store.completedLessons.includes("closures") ? " · Closures completed ✓" : " · Closures not completed yet"}</p>
          <Link href="/learn" className="flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} />Back to Course Catalogue</Link>

          <section className="mt-4 rounded-2xl border border-border bg-surface p-6">
            <div className="flex flex-wrap items-start gap-4">
              <div className="min-w-0 flex-1 sm:min-w-64">
                <div className="flex items-center gap-1.5">
                  {["PG", "Ex", "Re", "No"].map((b) => <span key={b} className="grid h-7 w-7 place-items-center rounded-md bg-pill text-[11px] font-bold text-primary-strong">{b}</span>)}
                  <span className="ml-2 text-xs font-bold uppercase tracking-[0.14em] text-primary">Career Learning Path</span>
                </div>
                <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">Full-Stack PERN Developer</h1>
                <p className="mt-2 max-w-2xl text-muted">Master modern full-stack development from programming fundamentals to building, testing and deploying production-grade web applications using PostgreSQL, Express.js, React, Node.js and TypeScript.</p>
                <p className="mt-3 text-sm text-muted">Beginner to Advanced · 18 modules · 120 lessons · 12 projects · 120 days estimated · Self-paced · Free learning path</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="flex gap-2">
                  <button className="rounded-[10px] border border-border px-4 py-2.5 text-sm font-semibold">View Learning Plan</button>
                  <Link href="/learn/javascript/closures" className="flex items-center gap-2 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong"><PlayCircle size={16} />Continue Learning</Link>
                  <button aria-label="Share" className="grid h-10 w-10 place-items-center rounded-[10px] border border-border text-muted"><Share2 size={17} /></button>
                </div>
                <p className="text-xs text-muted">Last studied: JavaScript Closures</p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ["Overall Progress", "28%", "Learning path completed · 34 of 120 lessons"],
                ["Modules Completed", "4 / 18", "Modules completed · 1 module in progress"],
                ["Learning Time", "48h 20m", "Total learning time · 12h this week"],
                ["Projects Completed", "3 / 12", "Practical projects · 1 project in progress"],
              ].map(([label, value, sub]) => (
                <div key={label}>
                  <p className="text-sm font-medium text-muted">{label}</p>
                  <p className="mt-1 font-display text-2xl font-bold">{value}</p>
                  <p className="mt-1 text-xs text-muted">{sub}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 h-2 rounded-full bg-border"><div className="h-2 w-[28%] rounded-full bg-primary-filled" /></div>
          </section>
    </>
  );
}
