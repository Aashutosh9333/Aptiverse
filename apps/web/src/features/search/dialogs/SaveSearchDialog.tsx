"use client";
import { X } from "lucide-react";
interface Props { open: boolean; query: string; alerts: string[]; onClose: () => void; onSave: (q: string) => void }
export function SaveSearchDialog({ open, query, alerts, onClose, onSave }: Props) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Save search alert">
      <div className="w-full max-w-md rounded-2xl bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Save Search Alert</h2>
          <button onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <p className="mt-2 text-sm text-muted">Get notified about new results for “{query || "your search"}”. Alerts are saved on this device only — alert notifications arrive with a later module.</p>
        {alerts.length ? (
          <ul className="mt-3 space-y-1.5 text-sm">{alerts.map((a) => <li key={a} className="rounded-lg bg-surface-subtle px-3 py-2">{a}</li>)}</ul>
        ) : null}
        <button disabled={!query.trim()} onClick={() => onSave(query)}
          className="mt-5 w-full rounded-[10px] bg-primary-filled py-3 font-semibold text-white disabled:opacity-50">Save Alert</button>
      </div>
    </div>
  );
}
