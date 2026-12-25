"use client";
import { Dialog } from "../components/studio-ui";
import { AICurriculumGenerator } from "../ai-generator/AICurriculumGenerator";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function AICurriculumGeneratorDialog() {
  const s = useCurriculumStore();
  if (s.dialog !== "ai-generator") return null;
  return <Dialog title="AI Curriculum Generator" wide onClose={() => s.set({ dialog: null })}><AICurriculumGenerator /></Dialog>;
}
