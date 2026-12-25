"use client";
import { X } from "lucide-react";

interface Props {
  available: boolean;
  onAvailableChange: (available: boolean) => void;
  capacity: number;
  onCapacityChange: (capacity: number) => void;
  expertise: string[];
  onSave: () => void;
  onClose: () => void;
}

/** State I — Reviewer Preferences drawer. */
export function ReviewerPreferencesDrawer({
  available, onAvailableChange, capacity, onCapacityChange, expertise, onSave, onClose,
}: Props) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="preferences"
      onClick={onClose}
    >
      <aside
        className="absolute right-0 top-0 h-full w-full max-w-sm overflow-y-auto bg-surface p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Reviewer Preferences</h2>
          <button onClick={onClose} aria-label="Close drawer"><X size={20} /></button>
        </div>
        <div className="mt-4 space-y-4 text-sm">
          <label className="flex items-center justify-between font-medium">
            Available for reviews
            <input
              type="checkbox"
              checked={available}
              onChange={(e) => onAvailableChange(e.target.checked)}
              className="h-4 w-4 accent-[#4A58E8]"
            />
          </label>
          <label className="block font-medium">
            Max active reviews
            <select
              value={capacity}
              onChange={(e) => onCapacityChange(Number(e.target.value))}
              className="mt-1 w-full rounded-[10px] border border-border bg-canvas px-3 py-2.5"
            >
              {[3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <p className="text-muted">Expertise: {expertise.join(", ")}.</p>
          <button onClick={onSave} className="w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white">
            Save Preferences
          </button>
        </div>
      </aside>
    </div>
  );
}
