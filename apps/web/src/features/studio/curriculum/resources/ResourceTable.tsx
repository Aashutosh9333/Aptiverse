"use client";
import { ExternalLink, Pencil } from "lucide-react";
import { StatusBadge } from "../components/studio-ui";
import { useResources } from "../hooks/useResources";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { ResourceLinkStatus } from "./ResourceLinkStatus";
export function ResourceTable() {
  const { resources } = useResources();
  const s = useCurriculumStore();
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full sm:min-w-[680px] text-left">
        <thead><tr className="text-xs font-semibold text-muted">
          <th className="px-4 py-3">Resource</th><th className="px-4 py-3">Kind</th><th className="px-4 py-3">Used In</th>
          <th className="px-4 py-3">Link</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th>
        </tr></thead>
        <tbody>
          {resources.map((r) => (
            <tr key={r.id} className="border-t border-border">
              <td className="px-4 py-3"><p className="font-display text-sm font-bold text-ink">{r.title}</p>
                <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary-strong hover:underline">{r.url} <ExternalLink size={11} /></a></td>
              <td className="px-4 py-3 text-sm text-muted">{r.kind}</td>
              <td className="px-4 py-3 text-sm text-muted">{r.usedIn}</td>
              <td className="px-4 py-3"><ResourceLinkStatus status={r.linkStatus} /></td>
              <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
              <td className="px-4 py-3">
                <button onClick={() => s.set({ drawer: "resource-editor" })} className="inline-flex items-center gap-1 text-sm font-semibold text-primary-strong hover:underline"><Pencil size={14} /> Edit</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
