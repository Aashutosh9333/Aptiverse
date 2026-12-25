"use client";
import { useState } from "react";
import { X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
}

export function CreatePersonalProjectDialog({ open, onClose, onCreate }: Props) {
  const [newTitle, setNewTitle] = useState("");
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Create Personal Project</h2>
          <button onClick={onClose} aria-label="Close dialog"><X size={20} /></button>
        </div>
        <label className="mt-4 block text-sm font-medium">Project title
          <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. FarmWork Dashboard"
            className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5 outline-none focus:border-primary" /></label>
        <button
          disabled={newTitle.trim().length < 3}
          onClick={() => { onCreate(newTitle); setNewTitle(""); }}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50">
          Create Project
        </button>
      </div>
    </div>
  );
}
