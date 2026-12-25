
export function LearningPlanCard() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="font-display font-bold">My Learning Plan</h2>
                <dl className="mt-3 space-y-2.5 text-sm">
                  {[["Daily study target", "2 hours"], ["Study days", "Monday–Saturday"], ["Estimated completion", "120 days"], ["Current schedule", "On track"]].map(([k, v]) => (
                    <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>
                  ))}
                </dl>
                <div className="mt-4 flex gap-1.5">
                  {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                    <span key={i} className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${i < 6 ? "bg-primary-filled text-white" : "bg-surface-subtle text-muted"}`}>{d}</span>
                  ))}
                </div>
                <button className="mt-4 w-full rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">Edit Learning Plan</button>
              </section>
  );
}
