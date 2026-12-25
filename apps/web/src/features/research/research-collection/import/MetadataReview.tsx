"use client";
import { useState } from "react";
import { Btn, Field, inputCls } from "../../shared/components/research-ui";
import { usePaperImport } from "../../hooks/usePaperImport";
import { paperMetadataSchema } from "../../validation/research.schema";
export function MetadataReview() {
  const { draft, setDraft, confirmImport, setStep } = usePaperImport();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const parsed = paperMetadataSchema.safeParse(draft);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    confirmImport();
  };
  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-pill/60 p-3 text-xs text-ink">
        Review the extracted metadata before saving. Identifier: <strong>{draft.identifierLabel || "none"}</strong>
      </p>
      <Field label="Title" error={errors.title}>
        <input className={inputCls} value={draft.title} onChange={(e) => setDraft({ title: e.target.value })} /></Field>
      <Field label="Authors (comma separated)" error={errors.authors}>
        <input className={inputCls} value={draft.authors} onChange={(e) => setDraft({ authors: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Year" error={errors.year}>
          <input type="number" className={inputCls} value={draft.year}
            onChange={(e) => setDraft({ year: Number(e.target.value) })} /></Field>
        <Field label="Venue" error={errors.venue}>
          <input className={inputCls} value={draft.venue} onChange={(e) => setDraft({ venue: e.target.value })} /></Field>
      </div>
      <Field label="Field" error={errors.field}>
        <input className={inputCls} value={draft.field} onChange={(e) => setDraft({ field: e.target.value })} /></Field>
      <Field label="Tags (comma separated)">
        <input className={inputCls} value={draft.tags} onChange={(e) => setDraft({ tags: e.target.value })}
          placeholder="Distributed Systems, Consensus" /></Field>
      <Field label="Abstract" error={errors.abstract}>
        <textarea className={inputCls} rows={4} value={draft.abstract}
          onChange={(e) => setDraft({ abstract: e.target.value })} /></Field>
      <div className="flex gap-2">
        <Btn className="flex-1" onClick={() => setStep("form")}>Back</Btn>
        <Btn variant="primary" className="flex-[2]" onClick={submit}>Save to library</Btn>
      </div>
    </div>
  );
}
