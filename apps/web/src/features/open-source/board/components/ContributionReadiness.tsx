import { CheckCircle2 } from "lucide-react";
import { readiness } from "../data/board.data";

export function ContributionReadiness() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Contribution Readiness</h2>
      <p className="mt-1 text-sm text-muted">Prepare for your next open-source contribution.</p>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="font-medium">3 of 5 steps completed</span><b className="text-primary">60%</b>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-subtle">
        <div className="h-full w-3/5 rounded-full bg-primary-filled" />
      </div>
      <ul className="mt-4 space-y-2.5 text-sm">
        {readiness.map(([label, done]) => (
          <li key={label} className={`flex items-center gap-2.5 ${done ? "text-muted" : "font-medium"}`}>
            {done
              ? <CheckCircle2 size={17} className="shrink-0 text-primary" />
              : <span className="h-[17px] w-[17px] shrink-0 rounded-full border-2 border-border" />}
            <span className={done ? "line-through" : ""}>{label}</span>
          </li>
        ))}
      </ul>
      <button className="mt-5 w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">View Contribution Guide</button>
    </section>
  );
}
