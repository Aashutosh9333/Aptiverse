"use client";
import { Field, Textarea } from "../components/moderation-ui";
export function DecisionRationale({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Field label="Decision rationale (how findings + policies support this action)" error={error}>
      <Textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}
