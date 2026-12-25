"use client";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import type { ContentStatus } from "../types/curriculum.types";

export const inputCls = "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary";
export const labelCls = "mb-1 block text-xs font-semibold text-muted";
export function Btn({ children, onClick, variant = "ghost", type }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "ghost" | "purple" | "danger"; type?: "submit" | "button" }) {
  const styles = {
    primary: "bg-primary-filled text-white hover:bg-primary-strong",
    purple: "bg-pill text-accent-purple hover:opacity-80",
    danger: "bg-error-soft text-error-strong hover:opacity-80",
    ghost: "border border-border bg-surface text-ink hover:bg-surface-subtle",
  }[variant];
  return <button type={type ?? "button"} onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${styles}`}>{children}</button>;
}
export function StatusBadge({ status, version }: { status: ContentStatus; version?: string }) {
  const tone = {
    Published: "bg-success-soft text-success-strong", Ready: "bg-success-soft text-success-strong",
    "In Review": "bg-pill text-accent-purple", Draft: "bg-surface-subtle text-muted",
    "Changes Requested": "bg-error-soft text-error-strong", Archived: "bg-surface-subtle text-muted",
  }[status];
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{status}{version && status === "Published" ? ` (${version})` : ""}</span>;
}
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" role="dialog" aria-label={title}>
      <div className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-surface p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Close drawer" className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-label={title}>
      <div className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-surface p-5 shadow-xl ${wide ? "max-w-2xl" : "max-w-lg"}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs font-medium text-error-strong">{message}</p> : null;
}
