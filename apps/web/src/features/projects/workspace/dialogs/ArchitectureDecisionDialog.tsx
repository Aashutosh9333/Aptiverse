import { useState } from "react";
import { X } from "lucide-react";
import type { InputDialogProps } from "../types/workspace.types";

export function ArchitectureDecisionDialog({ onClose, onSave }: InputDialogProps) {
  const [input, setInput] = useState("");
  const valid = input.trim().length >= 3;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Architecture Decision">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Architecture Decision</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <label className="mt-4 block text-sm font-medium">
          Decision title
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type here…"
            className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary" />
        </label>
        <button disabled={!valid} onClick={() => onSave(input.trim())}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50">
          Save
        </button>
      </div>
    </div>
  );
}
