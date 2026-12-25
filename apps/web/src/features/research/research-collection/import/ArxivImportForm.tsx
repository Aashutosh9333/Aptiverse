"use client";
import { useState } from "react";
import { Btn, Field, inputCls } from "../../shared/components/research-ui";
import { usePaperImport } from "../../hooks/usePaperImport";
import { normalizeArxivId } from "../../utils/normalizeArxivId";
import { arxivSchema } from "../../validation/research.schema";
export function ArxivImportForm() {
  const { setDraft, runProcessing, setStep } = usePaperImport();
  const [arxivId, setArxivId] = useState("");
  const [error, setError] = useState<string | undefined>();
  const submit = () => {
    const parsed = arxivSchema.safeParse({ arxivId });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    const clean = normalizeArxivId(arxivId);
    const known = clean === "1706.03762";
    setDraft({ identifierLabel: `arXiv:${clean}`, identifierUrl: `https://arxiv.org/abs/${clean}`,
      title: known ? "Attention Is All You Need" : "",
      authors: known ? "Ashish Vaswani, Noam Shazeer, Niki Parmar" : "",
      year: known ? 2017 : new Date().getFullYear(), venue: known ? "NeurIPS" : "arXiv" });
    runProcessing("Fetching arXiv metadata (simulated)…", () => setStep("review"));
  };
  return (
    <div className="space-y-4">
      <Field label="arXiv ID" error={error}>
        <input className={inputCls} value={arxivId} onChange={(e) => setArxivId(e.target.value)}
          placeholder="1706.03762" />
      </Field>
      <p className="text-xs text-muted">Try 1706.03762 to see duplicate detection. Lookup is simulated — the arXiv API is not connected.</p>
      <Btn variant="primary" className="w-full" onClick={submit}>Fetch paper</Btn>
    </div>
  );
}
