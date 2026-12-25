import { submissionTabs } from "../data/submission.mock";

interface SubmissionTabsProps {
  tab: string;
  onSelect: (tab: string) => void;
}

/** P10 section tab bar (selection state lives in useSubmissionTimeline). */
export function SubmissionTabs({ tab, onSelect }: SubmissionTabsProps) {
  return (
    <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
      {submissionTabs.map((t) => (
        <button key={t} onClick={() => onSelect(t)}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>{t}</button>
      ))}
    </div>
  );
}
