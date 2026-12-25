import { CheckCircle2 } from "lucide-react";
import { EVIDENCE_CRITERIA } from "../data/record.mock";

/** P12 Acceptance Criteria table: 10 of 10 passed in Revision 2. */
export function CriteriaTableSection() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Acceptance Criteria</h2>
        <span className="text-sm font-semibold text-success-strong">10 of 10 Passed</span>
      </div>
      <p className="mt-1 text-sm text-muted">All required engineering criteria verified in Revision 2.</p>
      <div className="mt-4 overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead><tr className="border-b border-border bg-surface-subtle">
            <th className="px-4 py-2.5 font-display">Criterion</th>
            <th className="px-4 py-2.5 font-display">Requirement</th>
            <th className="px-4 py-2.5 font-display">Review Result</th>
            <th className="px-4 py-2.5 font-display">Evidence Reference</th>
          </tr></thead>
          <tbody className="divide-y divide-border">
            {EVIDENCE_CRITERIA.map(({ id, requirement }) => (
              <tr key={id}>
                <td className="px-4 py-2.5 font-mono font-semibold text-primary">{id}</td>
                <td className="px-4 py-2.5 text-muted">{requirement}</td>
                <td className="px-4 py-2.5"><span className="flex items-center gap-1 font-semibold text-success-strong"><CheckCircle2 size={15} />Passed</span></td>
                <td className="px-4 py-2.5"><button className="font-semibold text-primary">View Details</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
