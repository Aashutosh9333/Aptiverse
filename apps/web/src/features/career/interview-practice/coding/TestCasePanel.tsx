"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import type { PracticeProblemDto } from "../services/interview.api";

export interface TestResult { name: string; input: string; expected: string; actual: string; pass: boolean }
export const sampleTests = [
  { name: "Example 1", nums: [2, 7, 11, 15], target: 9, expected: [0, 1] },
  { name: "Example 2", nums: [3, 2, 4], target: 6, expected: [1, 2] },
  { name: "Duplicates", nums: [3, 3], target: 6, expected: [0, 1] },
  { name: "Negatives", nums: [-1, -2, -3, -4, -5], target: -8, expected: [2, 4] },
];
export function TestCasePanel({ problem }: { problem?: PracticeProblemDto | null }) {
  const mode = useInterviewStore((s) => s.mode);
  if (mode === "live") {
    const examples = problem?.examples ?? [];
    return (
      <div className="rounded-xl bg-surface-subtle p-4">
        <h4 className="font-display text-sm font-bold text-ink">Example test cases</h4>
        {examples.length ? (
          <ul className="mt-2 space-y-1 font-mono text-xs text-muted">
            {examples.map((e, i) => <li key={i}>Example {i + 1}: {e.input} → {e.output}</li>)}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">No examples provided for this problem.</p>}
        <p className="mt-2 text-xs text-muted">Hidden tests, if any, run only on the server execution provider.</p>
      </div>
    );
  }
  return (
    <div className="rounded-xl bg-surface-subtle p-4">
      <h4 className="font-display text-sm font-bold text-ink">Sample test cases</h4>
      <ul className="mt-2 space-y-1 font-mono text-xs text-muted">
        {sampleTests.map((t) => <li key={t.name}>{t.name}: twoSum([{t.nums.join(", ")}], {t.target}) → [{t.expected.join(", ")}]</li>)}
      </ul>
      <p className="mt-2 text-xs text-muted">Illustrative example tests for the demo problem.</p>
    </div>
  );
}
