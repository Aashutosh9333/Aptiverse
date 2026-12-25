"use client";
import { FUTURE_TYPE_CHIPS, TYPE_CHIPS } from "../data/reviewQueue.constants";

interface Props {
  chip: string;
  onChipChange: (chip: string) => void;
  showing: number;
}
export function SubmissionTypeChips({ chip, onChipChange, showing }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {TYPE_CHIPS.map((c) => {
        const future = FUTURE_TYPE_CHIPS.has(c);
        return (
          <button
            key={c}
            disabled={future}
            title={future ? "Future review domain — not yet available" : undefined}
            onClick={() => onChipChange(c)}
            aria-pressed={chip === c}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${chip === c ? "bg-pill text-primary-strong" : "border border-border bg-surface text-muted"}`}
          >
            {c}{future ? " · soon" : ""}
          </button>
        );
      })}
      <span className="ml-auto text-sm text-muted">Showing {showing} submissions</span>
    </div>
  );
}
