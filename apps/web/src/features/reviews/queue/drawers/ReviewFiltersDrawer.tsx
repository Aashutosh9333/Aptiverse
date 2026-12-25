"use client";
import { X } from "lucide-react";
import { TYPE_CHIPS } from "../data/reviewQueue.constants";

interface Props {
  chip: string;
  onChipChange: (chip: string) => void;
  onReset: () => void;
  onClose: () => void;
}

/** State H — Advanced Filters drawer. */
export function ReviewFiltersDrawer({ chip, onChipChange, onReset, onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="filters"
      onClick={onClose}
    >
      <aside
        className="absolute right-0 top-0 h-full w-full max-w-sm overflow-y-auto bg-surface p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Advanced Filters</h2>
          <button onClick={onClose} aria-label="Close drawer"><X size={20} /></button>
        </div>
        <div className="mt-4 space-y-3">
          <label className="block text-sm font-medium">
            Submission type
            <select
              value={chip}
              onChange={(e) => onChipChange(e.target.value)}
              className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5"
            >
              {TYPE_CHIPS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <button onClick={onReset} className="w-full rounded-[10px] border border-border py-3 font-semibold">
            Reset Filters
          </button>
          <button onClick={onClose} className="w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white">
            Apply Filters
          </button>
        </div>
      </aside>
    </div>
  );
}
