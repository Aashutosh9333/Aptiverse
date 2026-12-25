"use client";
import { X } from "lucide-react";
import type { ReactNode } from "react";

export const card = "rounded-2xl border border-border bg-surface p-5";
export const btnPrimary = "inline-flex items-center justify-center gap-2 rounded-[10px] bg-primary-filled px-4 py-2 text-sm font-semibold text-white hover:bg-primary-strong disabled:opacity-50";
export const btnGhost = "inline-flex items-center justify-center gap-2 rounded-[10px] border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-50";
export const input = "w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary";
export const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted";

export function SampleBadge({ text = "Sample data" }: { text?: string }) {
  return <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning-strong">{text}</span>;
}
export function Badge({ children, tone = "pill" }: { children: ReactNode; tone?: "pill" | "success" | "warning" | "error" }) {
  const tones = { pill: "bg-pill text-primary-strong", success: "bg-success-soft text-success-strong", warning: "bg-warning-soft text-warning-strong", error: "bg-error-soft text-error-strong" };
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>;
}
export function ProgressBar({ value }: { value: number }) {
  return <div className="h-2 overflow-hidden rounded-full bg-surface-subtle"><div className="h-full rounded-full bg-primary-filled transition-all" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>;
}
export function Drawer({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" role="dialog" aria-label={title}>
      <div className={`h-full w-full overflow-y-auto bg-surface p-6 shadow-xl ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-label={title}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function EmptyState({ title, desc, action }: { title: string; desc: string; action?: ReactNode }) {
  return <div className={`${card} text-center`}><p className="font-display font-bold text-ink">{title}</p><p className="mt-1 text-sm text-muted">{desc}</p>{action ? <div className="mt-4">{action}</div> : null}</div>;
}
export function Skeleton() {
  return <div className="space-y-4" aria-label="Loading">{[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface-subtle" />)}</div>;
}
export function ErrorState({ onRetry, message }: { onRetry: () => void; message?: string }) {
  return <EmptyState title="Something went wrong" desc={message ?? "The interview practice data could not be loaded (simulated error state)."} action={<button className={btnPrimary} onClick={onRetry}>Retry</button>} />;
}
