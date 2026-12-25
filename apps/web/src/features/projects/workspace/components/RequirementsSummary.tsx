export interface RequirementsSummaryProps {
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  onViewAllRequirements: () => void;
}

export function RequirementsSummary({
  functionalRequirements, nonFunctionalRequirements, onViewAllRequirements,
}: RequirementsSummaryProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">Project Requirements</h2>
      <button onClick={onViewAllRequirements} className="text-sm font-semibold text-primary">View All Requirements</button></div>
      <div className="mt-3 grid gap-4 md:grid-cols-2 text-sm">
        <div><h3 className="font-semibold">Functional requirements</h3>
          <ul className="mt-2 space-y-1.5 text-muted">{functionalRequirements.map((r) => <li key={r}>• {r}</li>)}</ul></div>
        <div><h3 className="font-semibold">Non-functional requirements</h3>
          <ul className="mt-2 space-y-1.5 text-muted">{nonFunctionalRequirements.map((r) => <li key={r}>• {r}</li>)}</ul></div>
      </div>
    </article>
  );
}
