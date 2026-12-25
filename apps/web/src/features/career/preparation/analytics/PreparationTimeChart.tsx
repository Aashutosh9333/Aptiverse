"use client";
import { card, Bar } from "../components/career-ui";
import { usePrep } from "../store/preparation-ui.store";
import { toTasksByArea } from "../services/career.adapters";

export function PreparationTimeChart() {
  const mode = usePrep((s) => s.mode);
  const analytics = usePrep((s) => s.analytics);
  const demoRows: [string, number][] = [
    ["DSA Practice", 5], ["Frontend", 3.5], ["Backend", 2.5],
    ["Resume & Portfolio", 1.5],
  ];
  const liveRows = toTasksByArea(analytics).map(
    (r) => [r.area, r.count] as [string, number],
  );
  const rows = mode === "live" ? liveRows : demoRows;
  const max = Math.max(1, ...rows.map(([, v]) => v));
  return (
    <section className={card}>
      <h4 className="font-semibold text-ink">
        {mode === "live" ? "Tasks by Area" : "Preparation Time by Area"}
      </h4>
      <div className="mt-3 space-y-2">
        {rows.length === 0 && (
          <p className="text-sm text-muted">No task activity recorded yet.</p>
        )}
        {rows.map(([k, v]) => (
          <div key={k}>
            <p className="flex justify-between text-sm text-ink">
              {k}<span className="text-muted">{mode === "live" ? v : `${v}h`}</span>
            </p>
            <Bar value={(v / max) * 100} />
          </div>
        ))}
      </div>
    </section>
  );
}
