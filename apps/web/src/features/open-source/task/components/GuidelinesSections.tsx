import {
  implementationGuidelines, qualityChecks, suggestedFileStructure, testingRows,
} from "../data/task.mock";

/** P09 implementation guidelines, expected deliverables and testing requirements. */
export function GuidelinesSections({ taskId }: { taskId: string }) {
  return (
    <>
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-bold">Implementation Guidelines</h2>
        <ol className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {implementationGuidelines.map((g, i) => (
            <li key={g} className="flex gap-2.5"><b className="font-mono text-primary">0{i + 1}.</b><span className="text-muted">{g}</span></li>
          ))}
        </ol>
        <p className="mt-5 text-sm font-semibold">Suggested File Structure</p>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-code p-4 font-mono text-sm leading-6 text-white">{suggestedFileStructure}</pre>
        <p className="mt-4 text-sm font-semibold">Development Quality Checks</p>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-code p-4 font-mono text-sm leading-6 text-white">{qualityChecks}</pre>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-bold">Expected Deliverables</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
          <li>Reusable CourseProgress component exported from <code className="font-mono text-ink">@aptiverse/ui</code>.</li>
          <li>Unit test suite covering all functional and accessibility requirements.</li>
          <li>Pull request linked to {taskId} with passing CI checks.</li>
        </ul>
        <h3 className="mt-5 font-display font-bold">Testing Requirements</h3>
        <div className="mt-3 overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-border bg-surface-subtle">
              <th className="px-4 py-2.5 font-display">Test Category</th><th className="px-4 py-2.5 font-display">Expected Coverage</th>
            </tr></thead>
            <tbody className="divide-y divide-border">
              {testingRows.map(([a, b]) => (
                <tr key={a}><td className="px-4 py-2.5 font-semibold">{a}</td><td className="px-4 py-2.5 text-muted">{b}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
