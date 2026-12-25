import Link from "next/link";
import { PlayCircle } from "lucide-react";
export function ContinueLearningCard() {
  return (
    <section className="rounded-2xl border border-primary/50 bg-surface p-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Current Lesson</p>
                <h2 className="mt-2 font-display text-lg font-bold leading-snug">Closures &amp; Lexical Environment</h2>
                <p className="text-sm text-muted">JavaScript Mastery</p>
                <p className="mt-3 text-sm text-muted">25 minutes · Interactive lesson · 3 exercises</p>
                <p className="mt-2 text-sm">Understand how JavaScript functions retain access to their lexical environment.</p>
                <Link href="/learn/javascript/closures" className="mt-4 flex items-center justify-center gap-2 rounded-[10px] bg-primary-filled py-3 text-sm font-semibold text-white hover:bg-primary-strong">
                  <PlayCircle size={17} />Continue Learning
                </Link>
                <div className="mt-4 flex justify-between text-xs text-muted"><span>Lesson 9 of 16</span><span className="font-bold text-ink">56%</span></div>
                <div className="mt-1.5 h-2 rounded-full bg-border"><div className="h-2 w-[56%] rounded-full bg-primary-filled" /></div>
              </section>
  );
}
