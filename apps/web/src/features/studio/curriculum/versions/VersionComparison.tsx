"use client";
import { useCurriculumVersions } from "../hooks/useCurriculumVersions";
import { compareVersions } from "../utils/compareCurriculumVersions";
export function VersionComparison() {
  const { versions, current, compared, compareWith, setCompareWith } = useCurriculumVersions();
  if (!current || !compared) return null;
  const diff = compareVersions(compared, current);
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-bold text-ink">Compare</span>
        <select aria-label="Compare version" value={compareWith} onChange={(e) => setCompareWith(e.target.value)}
          className="rounded-lg border border-border bg-surface px-2 py-1.5 text-sm text-ink">
          {versions.slice(1).map((v) => <option key={v.version} value={v.version}>{v.version}</option>)}
        </select>
        <span className="text-muted">→ {current.version}</span>
      </div>
      <table className="mt-3 w-full text-left text-sm">
        <tbody>
          {diff.map((d) => (
            <tr key={d.label} className="border-t border-border">
              <td className="py-2 font-medium text-muted">{d.label}</td>
              <td className="py-2 text-muted">{d.from}</td>
              <td className={`py-2 ${d.changed ? "font-bold text-primary-strong" : "text-muted"}`}>{d.to}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
