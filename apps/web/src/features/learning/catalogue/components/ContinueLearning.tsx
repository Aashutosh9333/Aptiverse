import Link from "next/link";
import { continueItems } from "../data/catalogue.mock";
export function ContinueLearning({ onMyLearning }: { onMyLearning: () => void }) {
  return (
    <section className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">Continue Learning</h2>
              <button onClick={onMyLearning} className="text-sm font-semibold text-primary">View My Learning</button>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {continueItems.map((c) => (
                <article key={c.title} className="rounded-2xl border border-border bg-surface p-5">
                  <div className="flex items-start gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-pill font-display font-bold text-primary-strong">{c.code}</span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display font-bold">{c.title}</h3>
                      <p className="text-sm text-muted">{c.sub}</p>
                    </div>
                    <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-bold text-primary-strong">{c.pct}%</span>
                  </div>
                  <div className="mt-4 h-2 rounded-full bg-border"><div style={{ width: `${c.pct}%` }} className="h-2 rounded-full bg-primary-filled" /></div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-xs text-muted">{c.meta}</p>
                    <Link href={c.href} className="rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white hover:bg-primary-strong">{c.cta}</Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
  );
}
