"use client";
import type { ButtonHTMLAttributes, ReactNode } from "react";
export function Btn({ variant = "default", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "primary" | "soft" | "ghost" | "danger" }) {
  const styles = {
    default: "border border-border bg-surface text-ink hover:bg-surface-subtle",
    primary: "bg-primary-filled text-white hover:bg-primary-strong",
    soft: "bg-pill text-primary-strong hover:opacity-90",
    ghost: "text-primary hover:bg-pill",
    danger: "bg-error-soft text-error-strong hover:opacity-90",
  } as const;
  return <button {...props} className={`inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${styles[variant]} ${className}`} />;
}
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>{children}</section>;
}
export const inputCls = "w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary";
export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>
      {children}
      {error ? <span className="block text-xs text-error-strong">{error}</span> : null}
    </label>
  );
}
export function DrawerShell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" role="dialog" aria-modal="true" aria-label={title}>
      <div className="h-full w-full max-w-xl overflow-y-auto bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 py-1 text-muted hover:bg-surface-subtle">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function DialogShell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 py-1 text-muted hover:bg-surface-subtle">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function SampleBadge({ children = "Sample data" }: { children?: string }) {
  return <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-[11px] font-semibold text-warning-strong">{children}</span>;
}
