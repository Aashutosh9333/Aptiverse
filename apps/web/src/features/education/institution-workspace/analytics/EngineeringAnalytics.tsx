"use client";
import { Card } from "../../shared/components/education-ui";
import { useInstitution } from "../hooks/useInstitution";
import { useInstitutionStore } from "../store/institution-ui.store";
export function EngineeringAnalytics() {
  const { kpis } = useInstitution();
  const reviews = useInstitutionStore((s) => s.reviews);
  const accepted = reviews.filter((r) => r.status === "Accepted").length;
  const stats: [string, string][] = [
    ["Engineering projects", String(kpis.projects)], ["Implementations completed", String(kpis.projectsCompleted)],
    ["Valid evidence records", String(kpis.evidence)], ["Reviews accepted", String(accepted)],
  ];
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Engineering Analytics</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, v]) => <div key={label} className="rounded-xl bg-surface-subtle p-3"><p className="font-display text-2xl font-bold text-ink">{v}</p><p className="text-xs text-muted">{label}</p></div>)}
      </div>
    </Card>
  );
}
