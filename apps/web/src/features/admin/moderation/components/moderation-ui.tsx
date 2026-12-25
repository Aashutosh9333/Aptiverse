"use client";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { X } from "lucide-react";

export function Card({ title, desc, action, children }: { title?: string; desc?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      {title ? (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><h3 className="font-display text-base font-bold text-ink">{title}</h3>
          {desc ? <p className="mt-0.5 text-sm text-muted">{desc}</p> : null}</div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "soft" };
export function Btn({ variant = "ghost", className = "", ...props }: BtnProps) {
  const styles = {
    primary: "bg-primary-filled text-white hover:bg-primary-strong",
    ghost: "border border-border bg-surface text-ink hover:bg-surface-subtle",
    danger: "bg-error-filled text-white hover:opacity-90",
    soft: "bg-pill text-primary-strong hover:opacity-90",
  }[variant];
  return <button {...props} className={`inline-flex items-center justify-center gap-2 rounded-[10px] px-3.5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`} />;
}
export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-error-strong">{error}</span> : null}
    </label>
  );
}
const inputCls = "w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary";
export function Input(props: InputHTMLAttributes<HTMLInputElement>) { return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />; }
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea {...props} className={`${inputCls} ${props.className ?? ""}`} />; }
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} className={`${inputCls} ${props.className ?? ""}`} />; }
export function Badge({ tone = "pill", children }: { tone?: "pill" | "success" | "warning" | "error" | "muted"; children: ReactNode }) {
  const styles = {
    pill: "bg-pill text-primary-strong", success: "bg-success-soft text-success-strong",
    warning: "bg-warning-soft text-warning-strong", error: "bg-error-soft text-error-strong",
    muted: "bg-surface-subtle text-muted",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles}`}>{children}</span>;
}
export function Drawer({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className={`h-full w-full ${wide ? "max-w-2xl" : "max-w-md"} overflow-y-auto bg-surface p-5 shadow-xl`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-surface p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
