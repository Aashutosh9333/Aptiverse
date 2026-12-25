"use client";
import { useState } from "react";
import { Btn, Field, inputCls } from "../../shared/components/research-ui";
import { collectionSchema } from "../../validation/research.schema";
export function CollectionForm({ initial, submitLabel, onSubmit }: {
  initial: { name: string; description: string; visibility: "personal" | "shared" };
  submitLabel: string;
  onSubmit: (values: { name: string; description: string; visibility: "personal" | "shared" }) => void;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = () => {
    const parsed = collectionSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    onSubmit({ name: parsed.data.name, description: parsed.data.description ?? "", visibility: parsed.data.visibility });
  };
  return (
    <div className="space-y-4">
      <Field label="Collection name" error={errors.name}>
        <input className={inputCls} value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })}
          placeholder="e.g. Distributed Systems" />
      </Field>
      <Field label="Description" error={errors.description}>
        <textarea className={inputCls} rows={3} value={values.description}
          onChange={(e) => setValues({ ...values, description: e.target.value })}
          placeholder="What belongs in this collection?" />
      </Field>
      <Field label="Visibility">
        <select className={inputCls} value={values.visibility}
          onChange={(e) => setValues({ ...values, visibility: e.target.value as "personal" | "shared" })}>
          <option value="personal">Personal — only you</option>
          <option value="shared">Shared — invite collaborators</option>
        </select>
      </Field>
      <p className="text-xs text-muted">Shared collections expose paper metadata only. Your private notes and annotations are never shared.</p>
      <Btn variant="primary" className="w-full" onClick={submit}>{submitLabel}</Btn>
    </div>
  );
}
