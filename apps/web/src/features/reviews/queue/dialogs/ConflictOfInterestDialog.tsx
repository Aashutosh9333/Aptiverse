"use client";
import { useState } from "react";
import { X } from "lucide-react";

interface Props {
  onSubmit: (reason: string) => void;
  onClose: () => void;
}

/** State N — Report Conflict of Interest; reason of 5+ characters required. */
export function ConflictOfInterestDialog({ onSubmit, onClose }: Props) {
  const [reason, setReason] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Report Conflict of Interest">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Report Conflict of Interest</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <label className="mt-4 block text-sm font-medium">
          Reason
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder="Explain briefly…"
            className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary"
          />
        </label>
        <button
          disabled={reason.trim().length < 5}
          onClick={() => onSubmit(reason)}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50"
        >
          Submit
        </button>
      </div>
    </div>
  );
}
