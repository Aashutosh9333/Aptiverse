"use client";
import { Dialog } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function ContentGuidelinesDialog() {
  const s = useCurriculumStore();
  if (s.dialog !== "guidelines") return null;
  const rules = [
    "Every course declares measurable learning objectives.",
    "Prerequisites must reference earlier content — no cycles.",
    "Each module ends with a practice exercise with public and protected test cases.",
    "AI-generated drafts are labelled and need human review before publishing.",
    "Published versions are immutable; fixes ship as new versions.",
    "Accessibility review (alt text, heading order) is required before approval.",
  ];
  return (
    <Dialog title="Content Guidelines" onClose={() => s.set({ dialog: null })}>
      <ul className="list-disc space-y-2 pl-5 text-sm text-muted">{rules.map((r) => <li key={r}>{r}</li>)}</ul>
    </Dialog>
  );
}
