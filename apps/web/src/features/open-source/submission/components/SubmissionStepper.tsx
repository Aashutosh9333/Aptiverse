import { submissionSteps } from "../data/submission.mock";

/** P10 contribution journey stepper card; technical review is the current step. */
export function SubmissionStepper() {
  return (
    <section className="mt-7 rounded-2xl border border-border bg-surface px-6 py-5">
      <ol className="flex flex-wrap items-start gap-y-4">
        {submissionSteps.map((step, i) => {
          const state = i < 3 ? "done" : i === 3 ? "current" : "todo";
          return (
            <li key={step} className="flex items-start">
              <span className="flex flex-col items-center text-center">
                <span className={`grid h-9 w-9 place-items-center rounded-full text-sm font-bold ${
                  state === "done" ? "bg-success text-white" : state === "current" ? "bg-primary-filled text-white ring-4 ring-pill" : "border border-border bg-surface text-muted"}`}>
                  {state === "done" ? "✓" : i + 1}
                </span>
                <span className={`mt-2 max-w-28 text-xs ${state === "todo" ? "text-muted" : "font-semibold"}`}>{step}</span>
                {i === 3 ? <span className="text-[11px] text-muted">Revision 2 under review</span> : null}
              </span>
              {i < submissionSteps.length - 1 ? <span className={`mx-2 mt-4 h-0.5 w-10 sm:w-20 ${i < 3 ? "bg-success" : "bg-border"}`} /> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
