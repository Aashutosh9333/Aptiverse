"use client";
import { Btn, DialogShell } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
export function RemovePaperDialog() {
  const papers = useResearchStore((s) => s.papers);
  const dialogPaperId = useResearchStore((s) => s.dialogPaperId);
  const removePaper = useResearchStore((s) => s.removePaper);
  const setDialog = useResearchStore((s) => s.setDialog);
  const paper = papers.find((p) => p.id === dialogPaperId);
  if (!paper) return null;
  return (
    <DialogShell title="Remove from library?" onClose={() => setDialog(null)}>
      <p className="text-sm text-muted">
        “{paper.title}” will be removed from your personal library, including your reading progress
        and queue position. The canonical paper record remains for other users and shared collections.
      </p>
      <div className="mt-5 flex gap-2">
        <Btn className="flex-1" onClick={() => setDialog(null)}>Cancel</Btn>
        <Btn variant="danger" className="flex-1" onClick={() => { removePaper(paper.id); setDialog(null); }}>
          Remove paper
        </Btn>
      </div>
    </DialogShell>
  );
}
