"use client";
import { X } from "lucide-react";
import type { ReviewRow } from "../types/reviewQueue.types";

interface Props {
  row: ReviewRow | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** State L — Release confirmation. Draft feedback stays in audit history. */
export function ReleaseAssignmentDialog({ row, onConfirm, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Release Assignment?">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Release Assignment?</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <p className="mt-2 text-sm text-muted">
          Release {row?.id} back to the unassigned queue? Draft feedback stays in audit history.
        </p>
        <button
          onClick={onConfirm}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
        >
          Release Assignment
        </button>
      </div>
    </div>
  );
}
