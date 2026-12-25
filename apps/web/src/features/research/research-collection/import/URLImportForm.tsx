"use client";
import { useState } from "react";
import { Btn, Field, inputCls } from "../../shared/components/research-ui";
import { usePaperImport } from "../../hooks/usePaperImport";
import { urlImportSchema } from "../../validation/research.schema";
export function URLImportForm() {
  const { setDraft, runProcessing, setStep } = usePaperImport();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = urlImportSchema.safeParse({ url });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    setDraft({ identifierLabel: new URL(url).hostname, identifierUrl: url });
    runProcessing("Reading page metadata (simulated)…", () => setStep("review"));
  };
  return (
    <div className="space-y-4">
      <Field label="Paper URL" error={error}>
        <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)}
          placeholder="https://dl.acm.org/doi/…" />
      </Field>
      <Btn variant="primary" className="w-full" onClick={submit}>Import from URL</Btn>
    </div>
  );
}
