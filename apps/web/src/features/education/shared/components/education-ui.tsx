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
export function StatusBadge({ status }: { status: string }) {
  const tone = /Active|Published|Confirmed|Completed|Accepted|Open/i.test(status) ? "bg-success-soft text-success-strong"
    : /Scheduled|Invited|Awaiting|Reviewing|Processing|Queued|Reported|Starting/i.test(status) ? "bg-warning-soft text-warning-strong"
    : /Paused|Draft|Closed|Changes/i.test(status) ? "bg-surface-subtle text-muted" : "bg-pill text-primary-strong";
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tone}`}>{status}</span>;
}
export function ProgressBar({ value, label }: { value: number; label?: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-subtle" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? `${value}%`}>
        <span className="block h-full rounded-full bg-primary-filled" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </span>
      <span className="text-xs font-medium text-muted">{value}%</span>
    </span>
  );
}
export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const initials = name.replace(/^(Prof\.|Dr\.)\s+/, "").split(" ").map((p) => p[0]).slice(0, 2).join("");
  return <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full bg-pill font-semibold text-primary-strong ${size === "sm" ? "h-7 w-7 text-[11px]" : "h-9 w-9 text-xs"}`}>{initials}</span>;
}
export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="rounded-2xl border border-dashed border-border p-8 text-center"><p className="font-display font-semibold text-ink">{title}</p><p className="mt-1 text-sm text-muted">{detail}</p></div>;
}
export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">{children}</table></div>;
}
export const thCls = "border-b border-border bg-surface-subtle px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted";
export const tdCls = "border-b border-border px-3 py-3 text-ink align-middle";
