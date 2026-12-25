"use client";
import { Btn } from "../../shared/components/research-ui";
import { usePaperImport } from "../../hooks/usePaperImport";
export function ManualPaperForm() {
  const { setStep } = usePaperImport();
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Enter the bibliographic details yourself in the metadata review step. A source link is
        recommended so the canonical record stays verifiable.
      </p>
      <Btn variant="primary" className="w-full" onClick={() => setStep("review")}>Enter metadata</Btn>
    </div>
  );
}
