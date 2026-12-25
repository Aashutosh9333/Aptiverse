"use client";
import { useAICurriculumGeneration } from "../hooks/useAICurriculumGeneration";
import { CurriculumGenerationForm } from "./CurriculumGenerationForm";
import { GeneratedCurriculumPreview } from "./GeneratedCurriculumPreview";
import { GenerationActions } from "./GenerationActions";
import { GenerationProgress } from "./GenerationProgress";
import { GenerationValidation } from "./GenerationValidation";
export function AICurriculumGenerator() {
  const gen = useAICurriculumGeneration();
  if (gen.phase === "form") return <CurriculumGenerationForm onGenerate={gen.start} />;
  if (gen.phase === "generating") return <GenerationProgress progress={gen.progress} />;
  return (
    <div className="space-y-4">
      <GeneratedCurriculumPreview courses={gen.generated} />
      <GenerationValidation />
      {gen.input && <GenerationActions input={gen.input} courses={gen.generated} onReset={gen.reset} />}
    </div>
  );
}
