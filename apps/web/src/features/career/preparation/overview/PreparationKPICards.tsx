"use client";
import { card } from "../components/career-ui";
import { usePrep } from "../store/preparation-ui.store";
export function PreparationKPICards() {
  const kpis = usePrep((s) => s.kpis);
  if (!kpis.length) return null;
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {kpis.map((k) => (
        <div key={k.label} className={card}>
          <p className="text-sm text-muted">{k.label}</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">{k.value}</p>
          <p className="text-xs text-muted">{k.sub}</p>
        </div>
      ))}
    </section>
  );
}
