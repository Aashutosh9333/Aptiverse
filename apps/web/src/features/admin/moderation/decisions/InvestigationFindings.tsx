"use client";
import { Field, Textarea } from "../components/moderation-ui";
export function InvestigationFindings({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Field label="Investigation findings (what the evidence establishes)" error={error}>
      <Textarea rows={4} value={value} onChange={(e) => onChange(e.target.value)}
        placeholder="Separate established facts from allegations. Cite evidence IDs (e.g. EVD-MOD-0142-03)." />
    </Field>
  );
}
