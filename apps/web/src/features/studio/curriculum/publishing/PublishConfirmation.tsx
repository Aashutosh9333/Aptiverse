"use client";
import { useState } from "react";
import { Btn, FieldError } from "../components/studio-ui";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { useCurriculumPublishing } from "../hooks/useCurriculumPublishing";
import { useCurriculumStore } from "../store/curriculum-ui.store";
import { publishingSchema } from "../validation/publishing.schema";
import { LearnerImpactPreview } from "./LearnerImpactPreview";
import { PublishingConfiguration } from "./PublishingConfiguration";
import { ReleaseNotesEditor } from "./ReleaseNotesEditor";
export function PublishConfirmation() {
  const { selected } = useLearningPaths();
  const { readiness } = useCurriculumPublishing();
  const s = useCurriculumStore();
  const [version, setVersion] = useState(selected?.draftVersion ?? "v1.4");
  const [notes, setNotes] = useState("");
  const [migrate, setMigrate] = useState(true);
  const [notify, setNotify] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (!selected) return null;
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      const parsed = publishingSchema.safeParse({ version, releaseNotes: notes, confirmHumanApproval: confirm });
      if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
      s.updatePath(selected.id, { status: "Published", version: parsed.data.version, draftVersion: undefined, updated: "" });
      s.set({ dialog: null });
    }}>
      <p className="text-sm text-muted">Publishing <strong className="text-ink">{selected.title}</strong> creates an immutable version snapshot.
        Readiness: {readiness.passed}/{readiness.total} checks passed.</p>
      <PublishingConfiguration version={version} setVersion={setVersion} migrate={migrate} setMigrate={setMigrate} notify={notify} setNotify={setNotify} />
      <FieldError message={errors.version} />
      <ReleaseNotesEditor value={notes} onChange={setNotes} />
      <FieldError message={errors.releaseNotes} />
      <LearnerImpactPreview />
      <label className="flex items-start gap-2 text-sm text-ink">
        <input type="checkbox" className="mt-0.5" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />
        A human reviewer has approved this content for publishing.
      </label>
      <FieldError message={errors.confirmHumanApproval} />
      <div className="flex gap-2">
        <Btn variant="primary" type="submit">Publish {version}</Btn>
        <Btn onClick={() => s.set({ dialog: null })}>Cancel</Btn>
      </div>
    </form>
  );
}
