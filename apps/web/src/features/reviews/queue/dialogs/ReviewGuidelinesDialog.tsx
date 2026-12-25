"use client";
import { X } from "lucide-react";
import { REVIEW_GUIDELINES } from "../data/reviewQueue.constants";

interface Props {
  onDismiss: () => void;
  onClose: () => void;
}

/** State K — Review Guidelines dialog. */
export function ReviewGuidelinesDialog({ onDismiss, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Review Guidelines">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Review Guidelines</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted">
          {REVIEW_GUIDELINES.map((g) => <li key={g}>{g}</li>)}
        </ul>
        <button
          onClick={onDismiss}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
