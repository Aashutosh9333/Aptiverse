"use client";
import { useState } from "react";
import { Btn, Field, inputCls } from "../../shared/components/research-ui";
import { usePaperImport } from "../../hooks/usePaperImport";
import { normalizeDOI } from "../../utils/normalizeDOI";
import { doiSchema } from "../../validation/research.schema";
export function DOIImportForm() {
  const { setDraft, runProcessing, setStep } = usePaperImport();
  const [doi, setDoi] = useState("");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = doiSchema.safeParse({ doi });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    const clean = normalizeDOI(doi);
    setDraft({ identifierLabel: `doi:${clean}`, identifierUrl: `https://doi.org/${clean}`,
      title: clean === "10.1145/1327452.1327492" ? "MapReduce: Simplified Data Processing on Large Clusters" : "",
      authors: clean === "10.1145/1327452.1327492" ? "Jeffrey Dean, Sanjay Ghemawat" : "",
      year: clean === "10.1145/1327452.1327492" ? 2004 : new Date().getFullYear(),
      venue: clean === "10.1145/1327452.1327492" ? "OSDI" : "" });
    runProcessing("Resolving DOI via Crossref (simulated)…", () => setStep("review"));
  };
  return (
    <div className="space-y-4">
      <Field label="DOI" error={error}>
        <input className={inputCls} value={doi} onChange={(e) => setDoi(e.target.value)}
          placeholder="10.1145/1327452.1327492" />
      </Field>
      <p className="text-xs text-muted">Try the MapReduce DOI above to see duplicate detection. Lookup is simulated — Crossref is not connected.</p>
      <Btn variant="primary" className="w-full" onClick={submit}>Resolve DOI</Btn>
    </div>
  );
}
