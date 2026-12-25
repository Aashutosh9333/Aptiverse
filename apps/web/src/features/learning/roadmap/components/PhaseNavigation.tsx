import { CheckCircle2, Circle, PlayCircle } from "lucide-react";
export function PhaseNavigation() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="font-display font-bold">Learning Roadmap</h2>
                <ul className="mt-3 space-y-3 text-sm">
                  {[
                    ["Phase 01 — Web Foundations", "4 of 4 modules · Completed", "done"],
                    ["Phase 02 — Frontend Engineering", "1 of 5 modules · In progress", "current"],
                    ["Phase 03 — Backend & Database", "0 of 5 modules · Not started", "todo"],
                    ["Phase 04 — Production Engineering", "0 of 4 modules · Not started", "todo"],
                  ].map(([t, s, state]) => (
                    <li key={t} className="flex gap-2.5">
                      {state === "done" ? <CheckCircle2 size={18} className="shrink-0 text-success" />
                        : state === "current" ? <PlayCircle size={18} className="shrink-0 text-primary" />
                        : <Circle size={18} className="shrink-0 text-muted" />}
                      <span><span className="font-semibold">{t}</span><br /><span className="text-xs text-muted">{s}</span></span>
                    </li>
                  ))}
                </ul>
              </section>
  );
}
