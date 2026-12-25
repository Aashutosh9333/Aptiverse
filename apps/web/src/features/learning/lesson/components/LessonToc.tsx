import { toc } from "../data/lesson.mock";
export function LessonToc() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">On this page</p>
              <ul className="mt-3 space-y-2 text-sm">
                {toc.map((t, i) => (
                  <li key={t} className={i === 1 ? "border-l-2 border-primary pl-3 font-semibold text-primary" : "pl-3 text-muted"}>{t}</li>
                ))}
              </ul>
            </section>
  );
}
