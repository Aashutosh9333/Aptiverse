"use client";
import type { ReactNode } from "react";
import { X } from "lucide-react";
export const btn = "inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-50";
export const btnPrimary = "inline-flex items-center gap-1.5 rounded-[10px] bg-primary-filled px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-strong disabled:opacity-50";
export const btnDanger = "inline-flex items-center gap-1.5 rounded-[10px] bg-error px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-50";
export const iconBtn = "inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-50";
export const input = "w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary";
export const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted";
export const card = "rounded-2xl border border-border bg-surface";
export function Overlay({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-xl ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
          <button className={iconBtn} onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function DrawerShell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 bg-ink/40" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto border-l border-border bg-surface p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
          <button className={iconBtn} onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
