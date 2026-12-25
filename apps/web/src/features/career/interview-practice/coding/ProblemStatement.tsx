"use client";
import { useInterviewStore } from "../store/interview-ui.store";
import type { PracticeProblemDto } from "../services/interview.api";
import { categoryLabel, difficultyFromApi } from "../services/interview.adapters";
import { Badge, card } from "../components/interview-ui";

export function ProblemStatement({ problem }: { problem?: PracticeProblemDto | null }) {
  const mode = useInterviewStore((s) => s.mode);
  if (mode === "live") {
    if (!problem) {
      return (
        <section className={card}>
          <h3 className="font-display text-lg font-bold text-ink">Coding problem</h3>
          <p className="mt-2 text-sm text-muted">No coding problem is available from the server for this session yet. You can still write and save code below; execution results are never fabricated.</p>
        </section>
      );
    }
    return (
      <section className={card}>
        <p className="flex flex-wrap gap-2">
          {problem.topic ? <Badge>{problem.topic}</Badge> : null}
          <Badge tone="success">{difficultyFromApi(problem.difficulty)}</Badge>
          {(problem.languages ?? []).map((l) => <Badge key={l}>{categoryLabel(l)}</Badge>)}
        </p>
        <h3 className="mt-2 font-display text-lg font-bold text-ink">{problem.title}</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">{problem.statement}</p>
        {problem.inputSpec ? <p className="mt-3 text-sm text-ink"><strong>Input:</strong> <span className="whitespace-pre-wrap text-muted">{problem.inputSpec}</span></p> : null}
        {problem.outputSpec ? <p className="mt-1 text-sm text-ink"><strong>Output:</strong> <span className="whitespace-pre-wrap text-muted">{problem.outputSpec}</span></p> : null}
        {(problem.examples ?? []).length ? (
          <pre className="mt-3 overflow-x-auto rounded-xl bg-code-surface p-3 font-mono text-xs text-white">
            {(problem.examples ?? []).map((e, i) => `Example ${i + 1}\nInput: ${e.input}\nOutput: ${e.output}`).join("\n\n")}
          </pre>
        ) : null}
        {problem.constraints ? <p className="mt-3 whitespace-pre-wrap text-xs text-muted">Constraints: {problem.constraints}</p> : null}
      </section>
    );
  }
  return (
    <section className={card}>
      <p className="flex flex-wrap gap-2"><Badge>Arrays</Badge><Badge>Hash Map</Badge><Badge tone="success">Beginner</Badge></p>
      <h3 className="mt-2 font-display text-lg font-bold text-ink">Two Sum</h3>
      <p className="mt-2 text-sm leading-relaxed text-ink">
        Given an array of integers <code className="font-mono">nums</code> and an integer <code className="font-mono">target</code>,
        return the indices of the two numbers that add up to <code className="font-mono">target</code>.
        Assume exactly one solution exists and you may not use the same element twice.
      </p>
      <pre className="mt-3 overflow-x-auto rounded-xl bg-code-surface p-3 font-mono text-xs text-white">{`twoSum([2, 7, 11, 15], 9)  // [0, 1]
twoSum([3, 2, 4], 6)       // [1, 2]`}</pre>
      <p className="mt-3 text-xs text-muted">Constraints: 2 ≤ nums.length ≤ 10⁴ · Exactly one valid answer. Explain time/space complexity after solving. (Illustrative example problem — demo.)</p>
    </section>
  );
}
