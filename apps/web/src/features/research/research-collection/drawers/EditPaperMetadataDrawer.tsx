"use client";
import { useState } from "react";
import { Btn, DrawerShell, Field, inputCls } from "../../shared/components/research-ui";
import { usePaperInspector } from "../../hooks/usePaperInspector";
import { useResearchStore } from "../../store/research-ui.store";
import { paperMetadataSchema } from "../../validation/research.schema";
export function EditPaperMetadataDrawer() {
  const { paper } = usePaperInspector();
  const updatePaper = useResearchStore((s) => s.updatePaper);
  const setDrawer = useResearchStore((s) => s.setDrawer);
  const showToast = useResearchStore((s) => s.showToast);
  const [values, setValues] = useState(() => paper ? {
    title: paper.title, authors: paper.authors.join(", "), year: paper.year,
    venue: paper.venue, field: paper.field, abstract: paper.abstract, tags: paper.tags.join(", "),
  } : null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (!paper || !values) return null;
  const submit = () => {
    const parsed = paperMetadataSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    updatePaper(paper.id, {
      title: parsed.data.title,
      authors: parsed.data.authors.split(",").map((a) => a.trim()).filter(Boolean),
      year: parsed.data.year, venue: parsed.data.venue, field: parsed.data.field,
      abstract: parsed.data.abstract ?? "",
      tags: (parsed.data.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
    });
    setDrawer(null); showToast("Paper metadata updated (sample state).");
  };
  return (
    <DrawerShell title="Edit Paper Metadata" onClose={() => setDrawer(null)}>
      <div className="space-y-4">
        <p className="text-xs text-muted">Edits apply to your library copy in this prototype. Canonical metadata corrections go through review in production.</p>
        <Field label="Title" error={errors.title}>
          <input className={inputCls} value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} /></Field>
        <Field label="Authors (comma separated)" error={errors.authors}>
          <input className={inputCls} value={values.authors} onChange={(e) => setValues({ ...values, authors: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Year" error={errors.year}>
            <input type="number" className={inputCls} value={values.year}
              onChange={(e) => setValues({ ...values, year: Number(e.target.value) })} /></Field>
          <Field label="Venue" error={errors.venue}>
            <input className={inputCls} value={values.venue} onChange={(e) => setValues({ ...values, venue: e.target.value })} /></Field>
        </div>
        <Field label="Field" error={errors.field}>
          <input className={inputCls} value={values.field} onChange={(e) => setValues({ ...values, field: e.target.value })} /></Field>
        <Field label="Tags (comma separated)">
          <input className={inputCls} value={values.tags} onChange={(e) => setValues({ ...values, tags: e.target.value })} /></Field>
        <Field label="Abstract" error={errors.abstract}>
          <textarea className={inputCls} rows={5} value={values.abstract}
            onChange={(e) => setValues({ ...values, abstract: e.target.value })} /></Field>
        <Btn variant="primary" className="w-full" onClick={submit}>Save metadata</Btn>
      </div>
    </DrawerShell>
  );
}
