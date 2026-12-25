"use client";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { LearningPathCard } from "./LearningPathCard";
export function LearningPathGrid() {
  const { pageItems, visible } = useLearningPaths();
  if (!visible.length) return <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted">No learning paths match.</div>;
  return <div className="grid gap-3 sm:grid-cols-2">{pageItems.map((p) => <LearningPathCard key={p.id} path={p} />)}</div>;
}
