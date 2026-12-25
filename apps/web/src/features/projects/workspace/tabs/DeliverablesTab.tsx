import { CheckCircle2 } from "lucide-react";
import type { WorkspaceItemView } from "../types/workspace.types";

export interface DeliverablesTabProps {
  deliverables: WorkspaceItemView[];
  onAddDeliverable: () => void;
}

export function DeliverablesTab({ deliverables, onAddDeliverable }: DeliverablesTabProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">Deliverables</h2>
      <button onClick={onAddDeliverable} className="text-sm font-semibold text-primary">+ Add Deliverable</button></div>
      {deliverables.length === 0 ? <p className="mt-3 text-sm text-muted">No deliverables yet — add your repository, deployment or documents.</p> : null}
      <ul className="mt-3 space-y-2">{deliverables.map((d) => (
        <li key={d.id} className="flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-sm">
          <CheckCircle2 size={16} className="text-success" />
          {d.url ? <a href={d.url} target="_blank" rel="noreferrer" className="underline">{d.title}</a> : d.title}
        </li>
      ))}</ul>
    </article>
  );
}
