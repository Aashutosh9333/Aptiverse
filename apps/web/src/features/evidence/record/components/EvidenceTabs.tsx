import { EVIDENCE_TABS } from "../data/record.mock";

interface EvidenceTabsProps {
  tab: string;
  onTabChange: (tab: string) => void;
}

/** P12 record tab strip (Overview is the active evidence surface). */
export function EvidenceTabs({ tab, onTabChange }: EvidenceTabsProps) {
  return (
    <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
      {EVIDENCE_TABS.map((t) => (
        <button key={t} onClick={() => onTabChange(t)}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>{t}</button>
      ))}
    </div>
  );
}
