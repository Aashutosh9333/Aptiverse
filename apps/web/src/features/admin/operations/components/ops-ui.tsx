"use client";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { X } from "lucide-react";

export function Card({ title, desc, action, children, className = "" }: {
  title?: string; desc?: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>
      {title ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-ink">{title}</h3>
            {desc ? <p className="mt-0.5 text-sm text-muted">{desc}</p> : null}
          </div>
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

export type BadgeTone = "pill" | "success" | "warning" | "error" | "muted" | "purple";
export function Badge({ tone = "pill", children }: { tone?: BadgeTone; children: ReactNode }) {
  const styles: Record<BadgeTone, string> = {
    pill: "bg-pill text-primary-strong",
    success: "bg-success-soft text-success-strong",
    warning: "bg-warning-soft text-warning-strong",
    error: "bg-error-soft text-error-strong",
    muted: "bg-surface-subtle text-muted",
    purple: "bg-pill text-accent-purple",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[tone]}`}>{children}</span>;
}

export function statusTone(status: string): BadgeTone {
  const s = status.toLowerCase();
  if (/(active|verified|published|valid|completed|operational|resolved|healthy|approved|overturned|accepted)/.test(s)) return "success";
  if (/(high|failed|flagged|suspended|revoked|critical|outage|denied)/.test(s)) return "error";
  if (/(pending|review|medium|queued|running|changes|restricted|degraded|open|awaiting|investigation|monitoring)/.test(s)) return "warning";
  return "muted";
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-40 ${checked ? "bg-primary-filled" : "border border-border bg-surface-subtle"}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

export function DialogShell({ title, desc, onClose, children, wide }: {
  title: string; desc?: string; onClose: () => void; children: ReactNode; wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-surface p-5 shadow-xl sm:rounded-2xl ${wide ? "sm:max-w-xl" : "sm:max-w-md"}`}>
        <div className="mb-1 flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
          <button onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1 text-muted hover:bg-surface-subtle"><X size={18} /></button>
        </div>
        {desc ? <p className="mb-4 text-sm text-muted">{desc}</p> : null}
        {children}
      </div>
    </div>
  );
}

export function DrawerShell({ title, desc, onClose, children }: {
  title: string; desc?: string; onClose: () => void; children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" role="dialog" aria-modal="true" aria-label={title}>
      <div className="h-full w-full max-w-md overflow-y-auto bg-surface p-5 shadow-xl">
        <div className="mb-1 flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
          <button onClick={onClose} aria-label="Close drawer" className="rounded-lg p-1 text-muted hover:bg-surface-subtle"><X size={18} /></button>
        </div>
        {desc ? <p className="mb-4 text-sm text-muted">{desc}</p> : null}
        {children}
      </div>
    </div>
  );
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-pill font-display font-bold text-primary-strong"
      style={{ width: size, height: size, fontSize: size * 0.36 }}>{initials}</span>
  );
}

export function DataTable({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
            {head.map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export function Row({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return <tr onClick={onClick} className={`border-b border-border/60 last:border-0 ${onClick ? "cursor-pointer hover:bg-surface-subtle/60" : ""}`}>{children}</tr>;
}
export function Cell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-3 py-2.5 align-top text-ink ${className}`}>{children}</td>;
}

export function EmptyState({ title, desc, action }: { title: string; desc: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface-subtle/50 px-4 py-10 text-center">
      <p className="font-display font-bold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{desc}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Simple SVG line chart. */
export function LineChart({ points, labels, height = 180 }: { points: number[]; labels: string[]; height?: number }) {
  const w = 640, h = height, pad = 24;
  const max = Math.max(...points) * 1.15, min = Math.min(...points) * 0.8;
  const xy = points.map((p, i) => [
    pad + (i * (w - pad * 2)) / Math.max(1, points.length - 1),
    h - pad - ((p - min) / (max - min)) * (h - pad * 2),
  ] as const);
  const path = xy.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Activity line chart">
        <path d={`${path} L${xy[xy.length - 1][0]},${h - pad} L${xy[0][0]},${h - pad} Z`} className="fill-pill" opacity={0.55} />
        <path d={path} fill="none" strokeWidth={2.5} className="stroke-primary" strokeLinejoin="round" />
        {xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3.5} className="fill-primary" />)}
      </svg>
      <div className="flex justify-between text-xs text-muted">
        {labels.map((l, i) => <span key={l}>{l} ({points[i].toLocaleString("en-IN")})</span>)}
      </div>
    </div>
  );
}

/** Horizontal bar list. */
export function BarList({ items }: { items: { label: string; value: number; display?: string }[] }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="space-y-3">
      {items.map((i) => (
        <div key={i.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-ink">{i.label}</span>
            <span className="font-semibold text-ink">{i.display ?? i.value.toLocaleString("en-IN")}</span>
          </div>
          <div className="h-2.5 rounded-full bg-surface-subtle">
            <div className="h-2.5 rounded-full bg-primary" style={{ width: `${Math.round((i.value / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SampleNote({ children }: { children?: ReactNode }) {
  return (
    <p className="rounded-[10px] bg-warning-soft px-3 py-2 text-xs text-warning-strong">
      {children ?? "Live server data. Actions are permission-checked, reasoned and written to the append-only audit log."}
    </p>
  );
}
