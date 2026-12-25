import Link from "next/link";
import { ArrowRight, Bookmark } from "lucide-react";
import type { LearningPath } from "../types/catalogue.types";
export function LearningPathCard({ p }: { p: LearningPath }) {
  return (
    <article className="flex flex-col rounded-2xl border border-border bg-surface p-5">
                  <div className="flex items-center gap-1.5">
                    {p.badges.map((b) => <span key={b} className="grid h-7 w-7 place-items-center rounded-md bg-pill text-[11px] font-bold text-primary-strong">{b}</span>)}
                    <span className="ml-1 text-xs font-medium text-muted">Learning Path</span>
                    <Bookmark size={17} className="ml-auto text-muted" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold">{p.title}</h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{p.desc}</p>
                  <span className="mt-3 w-fit rounded-full bg-pill px-2.5 py-1 text-[11px] font-bold text-primary-strong">{p.level}</span>
                  <p className="mt-3 text-xs text-muted">{p.meta}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                    <span className="text-sm font-bold text-success-strong">Free</span>
                    <Link href="/learn/javascript" className="flex items-center gap-1 text-sm font-semibold text-primary">Explore Path <ArrowRight size={15} /></Link>
                  </div>
                </article>
  );
}
