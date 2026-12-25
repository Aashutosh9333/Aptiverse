"use client";
import { X } from "lucide-react";
import { DIFFICULTY_OPTIONS } from "../data/catalogue.constants";

interface Props {
  open: boolean;
  level: string;
  cat: string;
  categories: string[];
  onLevelChange: (level: string) => void;
  onCatChange: (cat: string) => void;
  onReset: () => void;
  onClose: () => void;
}

export function ProjectFiltersDrawer({ open, level, cat, categories, onLevelChange, onCatChange, onReset, onClose }: Props) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label="Advanced filters" onClick={onClose}>
      <aside className="absolute right-0 top-0 h-full w-full max-w-sm overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">Advanced Filters</h2>
        <button onClick={onClose} aria-label="Close filters"><X size={20} /></button></div>
        <label className="mt-4 block text-sm font-medium">Difficulty
          <select value={level} onChange={(e) => onLevelChange(e.target.value)} className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5">
            {DIFFICULTY_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select></label>
        <label className="mt-3 block text-sm font-medium">Category
          <select value={cat} onChange={(e) => onCatChange(e.target.value)} className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5">
            {["All", ...categories].map((o) => <option key={o}>{o}</option>)}
          </select></label>
        <button onClick={onReset} className="mt-5 w-full rounded-[10px] border border-border py-3 font-semibold">Reset Filters</button>
        <button onClick={onClose} className="mt-2 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white">Apply Filters</button>
      </aside>
    </div>
  );
}
