import { ShieldCheck } from "lucide-react";
import { contextPages, functionalRequirements, techStackRows } from "../data/task.mock";

/** P09 main-column brief sections: context, problem, functional + technical requirements. */
export function OverviewSections() {
  return (
    <>
      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-bold">Project Context: Aptiverse Learning Platform</h2>
        <p className="mt-2 leading-relaxed text-muted">
          The CourseProgress component is a core UI primitive shared across the Aptiverse Learning Platform.
          It provides learners with immediate, consistent visual feedback on module and course completion.
        </p>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {contextPages.map((p) => (
            <span key={p} className="rounded-xl bg-canvas px-4 py-3 text-sm font-medium">{p}</span>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-bold">Problem Statement</h2>
        <p className="mt-2 leading-relaxed text-muted">
          Currently, course completion indicators are implemented ad-hoc across different views, leading to
          inconsistent spacing, missing ARIA attributes, and unhandled clamping logic for edge-case values
          (e.g. negative numbers or values exceeding 100%). We need a single, well-tested, reusable
          component in <code className="font-mono text-sm text-ink">packages/ui</code>.
        </p>
        <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-primary">
          <ShieldCheck size={16} />Focus on reusability, accessibility and predictable component behaviour.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-bold">Functional Requirements</h2>
        <ul className="mt-3 space-y-2.5 text-sm leading-relaxed">
          {functionalRequirements.map(([id, text]) => (
            <li key={id}><b className="font-mono text-primary">{id}</b> <span className="text-muted">{text}</span></li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-bold">Technical Requirements</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
          <li>Exported from <code className="font-mono text-ink">packages/ui/src/index.ts</code> with full TypeScript type definitions.</li>
          <li>Zero external animation or charting dependencies; use Tailwind CSS transitions for width updates.</li>
          <li>Strict adherence to ESLint and Prettier rules configured in the monorepo.</li>
        </ul>
        <div className="mt-4 overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-border bg-surface-subtle">
              <th className="px-4 py-2.5 font-display">Stack Area</th><th className="px-4 py-2.5 font-display">Specification</th>
            </tr></thead>
            <tbody className="divide-y divide-border">
              {techStackRows.map(([a, b]) => (
                <tr key={a}><td className="px-4 py-2.5 font-semibold">{a}</td><td className="px-4 py-2.5 text-muted">{b}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
