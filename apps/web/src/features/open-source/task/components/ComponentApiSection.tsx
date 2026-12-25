"use client";
import { Copy } from "lucide-react";
import { apiCode, progressDemos } from "../data/task.mock";
import { ProgressDemo } from "./ProgressDemo";

/** P09 suggested component API (with copy action) + expected behaviour demos. */
export function ComponentApiSection() {
  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center justify-between px-6 pt-5">
          <h2 className="font-display text-lg font-bold">Suggested Component API</h2>
          <span className="text-xs text-muted">TypeScript interface &amp; usage</span>
        </div>
        <div className="relative m-5 mt-4 rounded-xl bg-code p-5">
          <button onClick={() => navigator.clipboard?.writeText(apiCode)}
            className="absolute right-3 top-3 flex items-center gap-1 text-xs font-medium text-white/70 hover:text-white">
            <Copy size={13} />Copy
          </button>
          <pre className="overflow-x-auto font-mono text-sm leading-6 text-white">{apiCode}</pre>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-bold">Expected Component Behaviour</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {progressDemos.map((demo) => (
            <ProgressDemo key={demo.label} label={demo.label} value={demo.value} />
          ))}
        </div>
      </section>
    </>
  );
}
