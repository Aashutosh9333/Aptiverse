"use client";
import { ArrowLeft } from "lucide-react";
import { DrawerShell } from "../../shared/components/research-ui";
import { useImportStore } from "../../store/research-import.store";
import { useResearchStore } from "../../store/research-ui.store";
import { ImportErrorState } from "../states/ImportErrorState";
import { ArxivImportForm } from "./ArxivImportForm";
import { BibTeXImporter } from "./BibTeXImporter";
import { DOIImportForm } from "./DOIImportForm";
import { ImportMethodSelector } from "./ImportMethodSelector";
import { ImportProgress } from "./ImportProgress";
import { ManualPaperForm } from "./ManualPaperForm";
import { MetadataReview } from "./MetadataReview";
import { PDFUploader } from "./PDFUploader";
import { RISImporter } from "./RISImporter";
import { URLImportForm } from "./URLImportForm";

const titles: Record<string, string> = {
  method: "Import Paper", form: "Import Paper", processing: "Processing", review: "Review Metadata",
};
export function ImportPaperDrawer() {
  const step = useImportStore((s) => s.step);
  const method = useImportStore((s) => s.method);
  const progress = useImportStore((s) => s.progress);
  const processingLabel = useImportStore((s) => s.processingLabel);
  const error = useImportStore((s) => s.error);
  const setError = useImportStore((s) => s.setError);
  const setStep = useImportStore((s) => s.setStep);
  const reset = useImportStore((s) => s.reset);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const close = () => { reset(); setDrawer(null); };
  return (
    <DrawerShell title={titles[step]} onClose={close}>
      {step !== "method" && step !== "processing" ? (
        <button type="button" onClick={() => setStep("method")}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <ArrowLeft aria-hidden className="h-4 w-4" />All import methods
        </button>
      ) : null}
      {error ? <div className="mb-4"><ImportErrorState message={error} onRetry={() => setError(null)} /></div> : null}
      {step === "method" ? <ImportMethodSelector /> : null}
      {step === "form" && method === "pdf" ? <PDFUploader /> : null}
      {step === "form" && method === "doi" ? <DOIImportForm /> : null}
      {step === "form" && method === "arxiv" ? <ArxivImportForm /> : null}
      {step === "form" && method === "url" ? <URLImportForm /> : null}
      {step === "form" && method === "bibtex" ? <BibTeXImporter /> : null}
      {step === "form" && method === "ris" ? <RISImporter /> : null}
      {step === "form" && method === "manual" ? <ManualPaperForm /> : null}
      {step === "processing" ? <ImportProgress progress={progress} label={processingLabel} /> : null}
      {step === "review" ? <MetadataReview /> : null}
    </DrawerShell>
  );
}
