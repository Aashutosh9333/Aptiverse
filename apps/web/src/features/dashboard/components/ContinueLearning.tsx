import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { DashboardCard, viewAll } from "./DashboardCard";
export function ContinueLearning() {
  return (
    <DashboardCard title="Continue Learning" action={viewAll("/learn")}>
                <div className="rounded-xl border border-border bg-canvas p-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="grid h-12 w-12 place-items-center rounded-xl bg-pill font-display font-bold text-primary-strong">JS</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-primary">Full-Stack PERN Developer · 25 minutes</p>
                      <h3 className="font-display font-bold">Closures &amp; Lexical Environment</h3>
                      <p className="text-sm text-muted">JavaScript Fundamentals</p>
                    </div>
                    <Link href="/learn/javascript/closures" className="flex items-center gap-2 rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">
                      Resume Learning <ArrowRight size={16} />
                    </Link>
                  </div>
                  <div className="mt-4 h-2 rounded-full bg-border"><div className="h-2 w-[68%] rounded-full bg-primary-filled" /></div>
                  <p className="mt-2 text-xs text-muted">68% (34 of 50 lessons completed)</p>
                </div>
                <Link href="/learn" className="mt-3 flex items-center gap-3 rounded-xl border border-border p-4 hover:border-primary/50">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-pill text-accent-cyan"><BookOpen size={18} /></span>
                  <span className="flex-1 text-sm"><b>PostgreSQL Mastery</b> <span className="text-muted">· Database Fundamentals</span></span>
                  <span className="hidden h-2 w-32 rounded-full bg-border sm:block"><span className="block h-2 w-[42%] rounded-full bg-success" /></span>
                  <span className="text-sm font-semibold">42%</span>
                </Link>
              </DashboardCard>
  );
}
