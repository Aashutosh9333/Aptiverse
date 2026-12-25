import type { WorkspacePane } from "../types/notes.types";
export function PaneSwitcher({ pane, onPane }: { pane: WorkspacePane; onPane: (p: WorkspacePane) => void }) {
  return (
    <div className="mb-4 grid grid-cols-3 gap-2 xl:hidden" role="tablist" aria-label="Workspace panes">
            {(["notebooks", "notes", "editor"] as const).map((p) => (
              <button key={p} role="tab" aria-selected={pane === p} onClick={() => onPane(p)} className={`rounded-[10px] border px-3 py-2.5 text-sm font-semibold capitalize ${pane === p ? "border-primary bg-pill/60" : "border-border bg-surface"}`}>{p}</button>
            ))}
          </div>
  );
}
