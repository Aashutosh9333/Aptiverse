import { taskSteps } from "../data/task.mock";

/** P09 contribution journey stepper; the claim step completes once claimed. */
export function TaskStepper({ claimed }: { claimed: boolean }) {
  return (
    <ol className="mt-7 flex flex-wrap items-center gap-y-3">
      {taskSteps.map((step, i) => {
        const state = i === 0 || (claimed && i === 1) ? "done" : i === 1 ? "current" : "todo";
        return (
          <li key={step} className="flex items-center">
            <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${
              state === "done" ? "bg-success text-white" : state === "current" ? "bg-primary-filled text-white" : "border border-border bg-surface text-muted"}`}>
              {state === "done" ? "✓" : i + 1}
            </span>
            <span className={`ml-2 text-sm ${state === "todo" ? "text-muted" : "font-semibold"}`}>{step}</span>
            {i < taskSteps.length - 1 ? <span className="mx-3 h-px w-8 bg-border sm:w-14" /> : null}
          </li>
        );
      })}
    </ol>
  );
}
