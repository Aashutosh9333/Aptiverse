"use client";
import { ModuleAccordion } from "./ModuleAccordion";
import type { RoadmapPhase } from "../types/roadmap.types";

interface Props { phase: RoadmapPhase; query: string; open: string | null; onToggle: (n: string) => void }

export function CurriculumPhase({ phase, query, open, onToggle }: Props) {
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{phase.title}</h3>
        <span className="text-xs font-medium text-muted">{phase.progress}</span>
      </div>
      <div className="space-y-3">
        {phase.modules
          .filter((m) => !query || m.title.toLowerCase().includes(query.toLowerCase()))
          .map((m) => <ModuleAccordion key={m.n} m={m} open={open} onToggle={onToggle} />)}
      </div>
    </section>
  );
}
