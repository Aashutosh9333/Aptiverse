import { FileText } from "lucide-react";
export function PublicResumeCard({ resume, onPreview, onDownload }: {
  resume: { fileName: string; updated: string }; onPreview: () => void; onDownload: () => void;
}) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Resume</h2>
      <p className="mt-3 flex items-center gap-3 rounded-xl bg-surface-subtle p-3 text-sm">
        <FileText size={20} className="text-primary" />
        <span><b>{resume.fileName}</b><span className="block text-xs text-muted">{resume.updated}</span></span>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={onPreview} className="rounded-[10px] border border-border py-2.5 text-sm font-semibold">Preview Resume</button>
        <button onClick={onDownload} className="rounded-[10px] border border-border py-2.5 text-sm font-semibold">Download Resume</button>
      </div>
    </article>
  );
}
