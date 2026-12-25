"use client";
import Link from "next/link";
import type { PathProgress } from "../types/progress.types";
import { LearningPathProgressCard } from "./LearningPathProgressCard";
export function LearningPathProgressGrid({ paths, onDetails }: { paths: PathProgress[]; onDetails: (p: PathProgress) => void }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <div><h2 className="font-display text-lg font-bold">My Learning Paths</h2>
        <p className="text-sm text-muted">Continue building your technical knowledge.</p></div>
        <Link href="/learn" className="text-sm font-semibold text-primary">View All Paths →</Link>
      </div>
      {paths.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="font-display font-bold">No enrolled paths yet</p>
          <p className="mt-1 text-sm text-muted">Enroll in a learning path and your real progress will appear here.</p>
          <Link href="/learn" className="mt-4 inline-block rounded-[10px] bg-primary-filled px-5 py-2.5 text-sm font-semibold text-white">Browse Paths</Link>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {paths.map((p) => <LearningPathProgressCard key={p.id} path={p} onDetails={onDetails} />)}
        </div>
      )}
    </section>
  );
}
