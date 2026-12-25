import { Download, Eye } from "lucide-react";
import { EVIDENCE_ARTIFACTS } from "../data/record.mock";

/** P12 Implementation Artifacts: linked PR, tests, screenshot, notes. */
export function ArtifactsSection() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Implementation Artifacts</h2>
        <span className="text-xs font-semibold text-muted">4 linked artifacts</span>
      </div>
      <ul className="mt-4 divide-y divide-border">
        {EVIDENCE_ARTIFACTS.map(({ title, subtitle }) => (
          <li key={title} className="flex flex-wrap items-center gap-3 py-3.5">
            <div className="min-w-0 flex-1">
              <b className="block truncate text-sm">{title}</b>
              <span className="text-xs text-muted">{subtitle}</span>
            </div>
            <button className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:border-primary"><Eye size={15} />Preview</button>
            <button className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:border-primary"><Download size={15} />Download</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
