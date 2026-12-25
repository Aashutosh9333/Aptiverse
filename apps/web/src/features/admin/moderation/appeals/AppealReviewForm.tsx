"use client";
import { useState } from "react";
import { Btn, Field, Textarea } from "../components/moderation-ui";
import { appealReviewSchema } from "../validation/appeal.schema";
import { useAppealReview } from "../hooks/useAppealReview";
export function AppealReviewForm({ appealId }: { appealId: string }) {
  const { decideAppeal } = useAppealReview();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const submit = (outcome: "Upheld" | "Reversed") => {
    const parsed = appealReviewSchema.safeParse({ outcome, note });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Explain the outcome"); return; }
    decideAppeal(appealId, outcome, note);
  };
  return (
    <div className="space-y-3 border-t border-border pt-3">
      <Field label="Appeal review note" error={error ?? undefined}>
        <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="Assess the appeal evidence against the original findings." />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Btn variant="primary" onClick={() => submit("Reversed")}>Reverse Decision (appeal succeeds)</Btn>
        <Btn onClick={() => submit("Upheld")}>Uphold Decision</Btn>
      </div>
    </div>
  );
}
