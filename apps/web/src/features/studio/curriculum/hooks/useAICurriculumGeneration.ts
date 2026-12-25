"use client";
import { useState } from "react";
import type { AiGenerationInput } from "../validation/curriculum.schema";
import { curriculumApi, difficultyValue } from "../services/curriculum.api";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export interface GeneratedCourse { title: string; modules: string[] }
/** B09 template generation: the backend returns a deterministic,
 *  labelled simulation (no AI provider until B17). Output is a proposal;
 *  importing it creates drafts only and needs human review. */
export function useAICurriculumGeneration() {
  const [phase, setPhase] = useState<"form" | "generating" | "preview">("form");
  const [progress, setProgress] = useState(0);
  const [input, setInput] = useState<AiGenerationInput | null>(null);
  const [generated, setGenerated] = useState<GeneratedCourse[]>([]);
  const [error, setError] = useState("");
  const setStore = useCurriculumStore((s) => s.set);
  const start = (v: AiGenerationInput) => {
    setInput(v); setPhase("generating"); setProgress(40); setError("");
    void curriculumApi.generate({
      topic: v.topic, audience: v.audience, difficulty: difficultyValue(v.difficulty),
    }).then((res) => {
      setStore({ generationId: res.item.id });
      setGenerated(res.item.output.path.courses.map((c) => ({
        title: c.title, modules: c.modules.map((m) => m.title),
      })));
      setProgress(100); setPhase("preview");
    }).catch((e: unknown) => {
      setError(e instanceof Error ? e.message : "Generation failed.");
      setPhase("form");
    });
  };
  return { phase, progress, generated, input, error, start,
    reset: () => { setPhase("form"); setProgress(0); setInput(null); setGenerated([]); } };
}
