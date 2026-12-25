"use client";
import { Dialog } from "../components/studio-ui";
import { CurriculumPreview } from "../preview/CurriculumPreview";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function CurriculumPreviewDialog() {
  const s = useCurriculumStore();
  if (s.dialog !== "preview") return null;
  return <Dialog title="Learner Preview" wide onClose={() => s.set({ dialog: null })}><CurriculumPreview /></Dialog>;
}
