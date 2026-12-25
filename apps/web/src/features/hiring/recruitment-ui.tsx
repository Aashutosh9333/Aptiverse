"use client";
import Link from "next/link";
import { ApiError } from "@/lib/api";

// Shared B06 hiring UI primitives (existing tokens/classes only).
export const inputCls =
  "w-full rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm text-ink outline-none focus:border-primary";
export const btnPrimary =
  "rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50";
export const btnGhost =
  "rounded-[10px] border border-border px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50";
export const cardCls = "rounded-2xl border border-border bg-surface p-5";

export function ErrorState({ error, title }: { error: unknown; title: string }) {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 401)
    return (
      <section className={`${cardCls} text-center`}>
        <h1 className="font-display text-xl font-bold">{title}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          Sign in to access the hiring workspace. No sample organizations,
          candidates or offers are shown to guests.
        </p>
        <Link href="/home" className={`${btnPrimary} mt-5 inline-block`}>Sign in</Link>
      </section>
    );
  return (
    <section className={`${cardCls} text-center`} role="alert">
      <h1 className="font-display text-xl font-bold">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">
        {error instanceof Error ? error.message : "Something went wrong."}
      </p>
    </section>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <section className={`${cardCls} text-center`} aria-busy="true">
      <p className="text-sm text-muted">Loading {label}…</p>
    </section>
  );
}

export function MetricCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <article className={cardCls}>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </article>
  );
}

export function StageBadge({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-pill px-2.5 py-1 text-xs font-semibold text-primary-strong">
      {label}
    </span>
  );
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}
export function formatDateTime(value: string, timezone?: string) {
  try {
    return new Date(value).toLocaleString("en-IN", {
      day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
      ...(timezone ? { timeZone: timezone } : {}),
    }) + (timezone ? ` (${timezone})` : "");
  } catch {
    return new Date(value).toLocaleString("en-IN");
  }
}
