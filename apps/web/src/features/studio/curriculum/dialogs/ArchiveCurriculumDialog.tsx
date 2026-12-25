"use client";
import { Btn, Dialog } from "../components/studio-ui";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function ArchiveCurriculumDialog() {
  const s = useCurriculumStore();
  const { selected } = useLearningPaths();
  if (s.dialog !== "archive" || !selected) return null;
  return (
    <Dialog title="Archive Learning Path" onClose={() => s.set({ dialog: null })}>
      <p className="text-sm text-muted">Archive <strong className="text-ink">{selected.title}</strong>? It disappears from the catalogue.
        Enrolled learners keep access to their pinned version. You can restore it from the Archived tab.</p>
      <div className="mt-4 flex gap-2">
        <Btn variant="danger" onClick={() => {
          s.updatePath(selected.id, { archived: true, status: "Archived" });
          s.set({ dialog: null }); s.notify(`"${selected.title}" archived.`);
        }}>Archive</Btn>
        <Btn onClick={() => s.set({ dialog: null })}>Cancel</Btn>
      </div>
    </Dialog>
  );
}
