"use client";
import { phases } from "../data/roadmap.mock";
import { CurriculumPhase } from "./CurriculumPhase";

interface Props { query: string; open: string | null; onToggle: (n: string) => void }

export function CurriculumTree({ query, open, onToggle }: Props) {
  return (
    <>
      {phases.map((phase) => (
        <CurriculumPhase key={phase.title} phase={phase} query={query} open={open} onToggle={onToggle} />
      ))}
    </>
  );
}
