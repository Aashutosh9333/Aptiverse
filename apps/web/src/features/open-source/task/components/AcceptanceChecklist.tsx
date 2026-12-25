import { acceptanceCriteria } from "../data/task.mock";

interface AcceptanceChecklistProps {
  checks: boolean[];
  done: number;
  onToggle: (index: number) => void;
}

/** P09 acceptance criteria contributor self-check with the live counter. */
export function AcceptanceChecklist({ checks, done, onToggle }: AcceptanceChecklistProps) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Acceptance Criteria</h2>
        <span className="text-sm font-semibold text-primary">{done} of {acceptanceCriteria.length} self-checked</span>
      </div>
      <ul className="mt-4 space-y-2.5">
        {acceptanceCriteria.map((c, i) => (
          <li key={c}>
            <label className={`flex cursor-pointer items-start gap-2.5 text-sm ${checks[i] ? "text-muted line-through" : ""}`}>
              <input type="checkbox" checked={checks[i]}
                onChange={() => onToggle(i)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#4A58E8]" />
              {c}
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Contributor self-check only — reviewer acceptance is separate; you cannot approve your own work.</p>
    </section>
  );
}
