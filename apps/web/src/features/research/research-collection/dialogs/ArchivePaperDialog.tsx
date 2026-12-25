"use client";
import { Btn, DialogShell } from "../../shared/components/research-ui";
import { useResearchStore } from "../../store/research-ui.store";
export function ArchivePaperDialog() {
  const papers = useResearchStore((s) => s.papers);
  const dialogPaperId = useResearchStore((s) => s.dialogPaperId);
  const archivePaper = useResearchStore((s) => s.archivePaper);
  const setDialog = useResearchStore((s) => s.setDialog);
  const paper = papers.find((p) => p.id === dialogPaperId);
  if (!paper) return null;
  return (
    <DialogShell title={paper.archived ? "Restore paper?" : "Archive paper?"} onClose={() => setDialog(null)}>
      <p className="text-sm text-muted">
        {paper.archived
          ? <>“{paper.title}” will return to your active library.</>
          : <>“{paper.title}” will move to Archived. Notes, annotations and citations are kept.</>}
      </p>
      <div className="mt-5 flex gap-2">
        <Btn className="flex-1" onClick={() => setDialog(null)}>Cancel</Btn>
        <Btn variant="primary" className="flex-1" onClick={() => { archivePaper(paper.id, !paper.archived); setDialog(null); }}>
          {paper.archived ? "Restore" : "Archive"}
        </Btn>
      </div>
    </DialogShell>
  );
}
