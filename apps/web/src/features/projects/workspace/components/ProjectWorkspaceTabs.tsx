import { WORKSPACE_TABS } from "../data/workspace.constants";
import type { WorkspaceTab } from "../types/workspace.types";

export interface ProjectWorkspaceTabsProps {
  tab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
}

export function ProjectWorkspaceTabs({ tab, onTabChange }: ProjectWorkspaceTabsProps) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-border" role="tablist" aria-label="Project workspace sections">
      {WORKSPACE_TABS.map((t) => (
        <button key={t} role="tab" aria-selected={tab === t} onClick={() => onTabChange(t)}
          className={`whitespace-nowrap px-3 py-2.5 text-sm font-semibold ${tab === t ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}>{t}</button>
      ))}
    </div>
  );
}
