"use client";
import { Github, X } from "lucide-react";

export function GitHubConnectBanner({ onDismiss }: { onDismiss: () => void }) {
  return (
    <section className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-surface p-5">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-surface-subtle"><Github size={21} /></span>
      <div className="min-w-0 flex-1 sm:min-w-64">
        <h2 className="font-display font-bold">Connect your GitHub account</h2>
        <p className="text-sm text-muted">Link your GitHub profile to track supported contributions and simplify submission verification.</p>
      </div>
      <button className="text-sm font-semibold text-muted hover:text-ink">Learn More</button>
      <button className="rounded-[10px] bg-primary-filled px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-strong">Connect GitHub</button>
      <button aria-label="Dismiss" onClick={onDismiss} className="rounded-lg p-1.5 text-muted hover:bg-surface-subtle"><X size={17} /></button>
    </section>
  );
}
