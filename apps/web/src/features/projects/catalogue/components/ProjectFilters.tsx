"use client";
import { SlidersHorizontal } from "lucide-react";
import { DIFFICULTY_OPTIONS } from "../data/catalogue.constants";

interface Props {
  level: string;
  tech: string;
  technologies: string[];
  onLevelChange: (level: string) => void;
  onTechChange: (tech: string) => void;
  onOpenFilters: () => void;
}

export function ProjectFilters({ level, tech, technologies, onLevelChange, onTechChange, onOpenFilters }: Props) {
  return (
    <>
      <select value={level} onChange={(e) => onLevelChange(e.target.value)} aria-label="Difficulty" className="rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm font-medium">
        {DIFFICULTY_OPTIONS.map((o) => <option key={o}>{o}</option>)}
      </select>
      <select value={tech} onChange={(e) => onTechChange(e.target.value)} aria-label="Technology" className="rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm font-medium">
        {["Technology", ...technologies].map((o) => <option key={o}>{o}</option>)}
      </select>
      <button onClick={onOpenFilters} className="flex items-center gap-2 rounded-[10px] border border-border bg-surface px-3 py-2.5 text-sm font-semibold"><SlidersHorizontal size={15} /> Filters</button>
    </>
  );
}
