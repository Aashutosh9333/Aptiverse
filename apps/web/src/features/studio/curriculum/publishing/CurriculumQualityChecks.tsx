"use client";
import { CheckCircle2, Circle } from "lucide-react";
import { useCurriculumPublishing } from "../hooks/useCurriculumPublishing";
export function CurriculumQualityChecks() {
  const { checks } = useCurriculumPublishing();
  return (
    <ul className="space-y-2.5">
      {checks.map((c) => (
        <li key={c.id} className="flex gap-2 text-sm">
          {c.passed ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-success" /> : <Circle size={17} className="mt-0.5 shrink-0 text-muted" />}
          <span><span className="font-medium text-ink">{c.label}{c.passed ? "" : " (Pending)"}</span>
            <span className="block text-xs text-muted">{c.detail}</span></span>
        </li>
      ))}
    </ul>
  );
}
