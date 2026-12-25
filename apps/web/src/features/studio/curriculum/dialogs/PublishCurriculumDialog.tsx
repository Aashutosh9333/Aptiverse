"use client";
import { Dialog } from "../components/studio-ui";
import { PublishConfirmation } from "../publishing/PublishConfirmation";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function PublishCurriculumDialog() {
  const s = useCurriculumStore();
  if (s.dialog !== "publish") return null;
  return <Dialog title="Publish Curriculum" wide onClose={() => s.set({ dialog: null })}><PublishConfirmation /></Dialog>;
}
