"use client";
import { useState } from "react";
import { FileUp } from "lucide-react";
import { Btn } from "../../shared/components/research-ui";
import { usePaperImport } from "../../hooks/usePaperImport";
export function PDFUploader() {
  const { setDraft, runProcessing, setStep, setError } = usePaperImport();
  const [fileName, setFileName] = useState("");
  const start = () => {
    if (!fileName) { setError("Choose a PDF file first."); return; }
    const title = fileName.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim();
    setDraft({ title: title ? title[0].toUpperCase() + title.slice(1) : "Untitled paper",
      identifierLabel: `Uploaded PDF · ${fileName}`, identifierUrl: "#" });
    runProcessing("Reading PDF text layer…", () => setStep("review"));
  };
  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-8 text-center hover:border-primary">
        <FileUp aria-hidden className="h-10 w-10 text-primary" />
        <span className="font-display font-bold text-ink">{fileName || "Choose a paper PDF"}</span>
        <span className="text-xs text-muted">Simulated processing — the file is not uploaded anywhere in this prototype.</span>
        <input type="file" accept="application/pdf" className="sr-only"
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} />
      </label>
      <Btn variant="primary" className="w-full" onClick={start}>Process PDF</Btn>
    </div>
  );
}
