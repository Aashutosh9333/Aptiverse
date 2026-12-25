"use client";
import { useState } from "react";
import { Btn, Dialog, inputCls, labelCls } from "../components/studio-ui";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { importCurriculumSchema } from "../validation/curriculum.schema";
const SAMPLE = JSON.stringify({ title: "Go Backend Engineering", category: "Backend Development",
  courses: [{ title: "Go Foundations", modules: ["Syntax", "Concurrency"] }, { title: "APIs with Go", modules: ["HTTP Services"] }] }, null, 2);
export function ImportCurriculumDialog() {
  const s = useCurriculumStore();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  if (s.dialog !== "import") return null;
  const run = () => {
    let json: unknown;
    try { json = JSON.parse(text); } catch { setError("That is not valid JSON."); return; }
    const parsed = importCurriculumSchema.safeParse(json);
    if (!parsed.success) { setError(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" · ")); return; }
    const hierarchy = { path: { title: parsed.data.title, description: "Imported curriculum draft. Review structure and objectives before submitting.",
      courses: parsed.data.courses.map((c) => ({ title: c.title, modules: (c.modules ?? []).map((m) => ({ title: m, lessons: [] })) })) } };
    s.importJson(JSON.stringify(hierarchy));
  };
  return (
    <Dialog title="Import Curriculum" wide onClose={() => s.set({ dialog: null })}>
      <div className="space-y-4">
        <div><label className={labelCls}>Curriculum JSON</label>
          <textarea rows={10} className={`${inputCls} font-mono text-xs`} value={text} onChange={(e) => setText(e.target.value)} placeholder={SAMPLE} />
          {error && <p className="mt-1 text-xs font-medium text-error-strong">{error}</p>}</div>
        <div className="flex flex-wrap gap-2">
          <Btn variant="primary" onClick={run}>Validate & Import as Draft</Btn>
          <Btn onClick={() => setText(SAMPLE)}>Load Example JSON</Btn>
          <label className="inline-flex cursor-pointer items-center rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle">
            Choose File
            <input type="file" accept=".json,application/json" className="hidden" onChange={async (e) => {
              const file = e.target.files?.[0]; if (file) setText(await file.text());
            }} />
          </label>
        </div>
        <p className="text-xs text-muted">Imports always land as drafts and need human review before publishing.</p>
      </div>
    </Dialog>
  );
}
