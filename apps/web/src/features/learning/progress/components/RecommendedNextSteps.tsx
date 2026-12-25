"use client";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import type { NextStep } from "../types/progress.types";
export function RecommendedNextSteps({ steps }: { steps: NextStep[] }) {
  return (
    <article className="rounded-2xl border border-primary bg-surface p-5">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-accent-purple"><Sparkles size={14} /> Recommended Next Steps</p>
      <h2 className="mt-1 font-display text-lg font-bold">Keep Moving Forward</h2>
      <p className="mt-1 text-sm text-muted">{steps.length ? "Based on your enrolled paths and completed lessons." : "Enroll in a path to get a next lesson here."}</p>
      <div className="mt-4 space-y-2">
        {steps.map((n, i) => (
          <Link key={n.t} href={n.href} title={`${n.why} · ${n.dur}`}
            className={`block rounded-[10px] py-2.5 text-center text-sm font-semibold ${i === 0 ? "bg-primary-filled text-white" : "border border-border"}`}>{n.t}</Link>
        ))}
      </div>
    </article>
  );
}
