"use client";
import { CopyCheck } from "lucide-react";
import { Btn, DialogShell } from "../../shared/components/research-ui";
import { useImportStore } from "../../store/research-import.store";
import { useResearchStore } from "../../store/research-ui.store";
export function DuplicateDetection() {
  const duplicateId = useImportStore((s) => s.duplicateId);
  const reset = useImportStore((s) => s.reset);
  const papers = useResearchStore((s) => s.papers);
  const setDialog = useResearchStore((s) => s.setDialog);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const selectPaper = useResearchStore((s) => s.selectPaper);
  const existing = papers.find((p) => p.id === duplicateId);
  const close = () => { setDialog(null); };
  return (
    <DialogShell title="Possible duplicate paper" onClose={close}>
      <div className="flex items-start gap-3">
        <CopyCheck aria-hidden className="mt-0.5 h-6 w-6 shrink-0 text-warning" />
        <div>
          <p className="text-sm text-ink">
            This paper already exists in your library as a canonical record
            {existing ? <>: <strong>“{existing.title}”</strong> ({existing.identifier.label})</> : null}.
            Aptiverse keeps one canonical paper per identifier so annotations and citations stay unified.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn variant="primary" onClick={() => {
              if (existing) selectPaper(existing.id);
              close(); reset(); setDrawer(null);
            }}>Open existing paper</Btn>
            <Btn onClick={close}>Keep reviewing import</Btn>
          </div>
        </div>
      </div>
    </DialogShell>
  );
}
