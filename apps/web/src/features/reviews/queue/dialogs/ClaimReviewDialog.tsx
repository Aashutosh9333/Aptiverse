"use client";
import { X } from "lucide-react";
import type { ReviewRow } from "../types/reviewQueue.types";

interface Props {
  row: ReviewRow | null;
  myActive: number;
  capacity: number;
  onConfirm: () => void;
  onClose: () => void;
}

/** State J — Claim dialog. Claiming is atomic; workload shown upfront. */
export function ClaimReviewDialog({ row, myActive, capacity, onConfirm, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Claim Review">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Claim Review</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <p className="mt-2 text-sm text-muted">
          Claim {row?.id} — {row?.title}? Claiming is atomic; workload becomes {myActive + 1}/{capacity}.
        </p>
        <button
          onClick={onConfirm}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
        >
          Claim Review
        </button>
      </div>
    </div>
  );
}
