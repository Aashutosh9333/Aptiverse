"use client";
import { Btn } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import type { AiGenerationInput, } from "../validation/curriculum.schema";
import type { GeneratedCourse } from "../hooks/useAICurriculumGeneration";
export function GenerationActions({ onReset }: { input: AiGenerationInput; courses: GeneratedCourse[]; onReset: () => void }) {
  const s = useCurriculumStore();
  return (
    <div className="flex flex-wrap gap-2">
      <Btn variant="primary" onClick={() => s.importGeneration()}>Accept as Draft</Btn>
      <Btn onClick={onReset}>Regenerate</Btn>
      <Btn onClick={() => s.set({ dialog: null })}>Discard</Btn>
    </div>
  );
}
