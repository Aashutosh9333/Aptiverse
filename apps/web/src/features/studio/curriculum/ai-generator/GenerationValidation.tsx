"use client";
import { CheckCircle2, Circle } from "lucide-react";
export function GenerationValidation() {
  const checks = [
    { label: "Hierarchy structure valid", passed: true },
    { label: "Prerequisite order valid", passed: true },
    { label: "Learning objectives present", passed: true },
    { label: "Human review required before publishing", passed: false },
  ];
  return (
    <ul className="space-y-1.5 text-sm">
      {checks.map((c) => (
        <li key={c.label} className="flex items-center gap-2 text-ink">
          {c.passed ? <CheckCircle2 size={16} className="text-success" /> : <Circle size={16} className="text-muted" />}
          {c.label}
        </li>
      ))}
    </ul>
  );
}
