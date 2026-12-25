interface Props {
  tab: string;
  onTabChange: (tab: string) => void;
  criteriaCount: number;
  feedbackCount: number;
  revisionCount: number;
}
export function ReviewTabs({ tab, onTabChange, criteriaCount, feedbackCount, revisionCount }: Props) {
  const tabs = [
    "Overview",
    `Acceptance Criteria (${criteriaCount})`,
    `Review Feedback (${feedbackCount})`,
    `Revisions (${revisionCount})`,
    "Review History",
  ];
  return (
    <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((t) => (
        <button key={t} onClick={() => onTabChange(t)}
          className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-ink"}`}>{t}</button>
      ))}
    </div>
  );
}
