interface Props {
  passed: number;
  evaluated: number;
  requiredTotal: number;
  totalScore: number;
  previousResolved: number;
  previousTotal: number;
  draftFeedbackCount: number;
  draftSaved: boolean;
  editable: boolean;
  onSaveDraft: () => void;
  onToggleSubmit: () => void;
}

/** P11 right rail: review summary counts + draft/continue actions. */
export function ReviewSummaryPanel({
  passed, evaluated, requiredTotal, totalScore, previousResolved, previousTotal,
  draftFeedbackCount, draftSaved, editable, onSaveDraft, onToggleSubmit,
}: Props) {
  const rows: [string, string][] = [
    ["Criteria passed", `${passed}/${requiredTotal}`],
    ["Evaluated", String(evaluated)],
    ["Not evaluated", String(requiredTotal - evaluated)],
    ["Required score", `${totalScore}/100`],
    ["Previous feedback resolved", `${previousResolved}/${previousTotal}`],
    ["Draft feedback", String(draftFeedbackCount)],
  ];
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Review Summary</h2>
      <dl className="mt-3 space-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>
        ))}
      </dl>
      {editable ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={onSaveDraft} className="rounded-[10px] border border-border py-2.5 text-sm font-semibold">
            {draftSaved ? "Save Draft" : "Saving…"}
          </button>
          <button onClick={onToggleSubmit} className="rounded-[10px] bg-primary-filled py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">
            Continue Review
          </button>
        </div>
      ) : null}
    </section>
  );
}
