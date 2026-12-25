"use client";
import Link from "next/link";
import { Btn, Card, ProgressBar, StatusBadge } from "../../shared/components/education-ui";
import { useCohorts } from "../hooks/useCohorts";
import { useDepartments } from "../hooks/useDepartments";
import { useInstitutionStore } from "../store/institution-ui.store";
import type { Cohort } from "../types/institution.types";
export function CohortOverviewCard({ cohort }: { cohort: Cohort }) {
  const { byId } = useDepartments();
  const { cohortHref } = useCohorts();
  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-3"><h3 className="font-display font-bold text-ink">{cohort.name}</h3><StatusBadge status={cohort.status} /></div>
      <p className="mt-1 text-xs font-medium text-muted">{cohort.code}</p>
      <p className="mt-2 text-sm text-muted">{byId(cohort.departmentId)?.name} · {cohort.instructor}</p>
      <div className="mt-4 flex items-center justify-between text-sm"><span className="text-muted">{cohort.students} Students</span><ProgressBar value={cohort.completion} /></div>
      <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs text-muted"><span>{cohort.program}</span><span>{cohort.activeProjects} active projects</span></div>
      <Link href={cohortHref(cohort.id)} className="mt-4"><Btn className="w-full">Open Cohort</Btn></Link>
    </Card>
  );
}
export function ActiveCohorts() {
  const { active } = useCohorts();
  const setView = useInstitutionStore((s) => s.setView);
  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div><h2 className="font-display text-lg font-bold text-ink">Active Cohorts</h2><p className="text-sm text-muted">Monitor academic groups and assigned learning programs.</p></div>
        <button onClick={() => setView("cohorts")} className="text-sm font-medium text-primary hover:underline">View All Cohorts</button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{active.slice(0, 3).map((c) => <CohortOverviewCard key={c.id} cohort={c} />)}</div>
    </section>
  );
}
