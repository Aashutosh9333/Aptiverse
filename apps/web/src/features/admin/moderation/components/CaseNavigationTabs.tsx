"use client";
import { useModerationStore, type CaseTab } from "../store/moderation-ui.store";
export function CaseNavigationTabs() {
  const tab = useModerationStore((s) => s.tab);
  const setTab = useModerationStore((s) => s.setTab);
  const reports = useModerationStore((s) => s.reports.length);
  const evidence = useModerationStore((s) => s.evidence.length);
  const notes = useModerationStore((s) => s.notes.length);
  const tabs: { name: CaseTab; count?: number }[] = [
    { name: "Overview" }, { name: "Reports", count: reports }, { name: "Evidence", count: evidence },
    { name: "Timeline" }, { name: "Internal Notes", count: notes }, { name: "Decision" },
    { name: "Appeals" }, { name: "Audit" },
  ];
  return (
    <nav className="flex flex-wrap gap-1 border-b border-border" aria-label="Case sections">
      {tabs.map((t) => (
        <button key={t.name} onClick={() => setTab(t.name)}
          className={`rounded-t-lg px-3.5 py-2 text-sm font-semibold ${tab === t.name ? "border-b-2 border-primary text-primary-strong" : "text-muted hover:text-ink"}`}>
          {t.name}{t.count !== undefined ? <span className="ml-1.5 text-xs text-muted">{t.count}</span> : null}
        </button>
      ))}
    </nav>
  );
}
