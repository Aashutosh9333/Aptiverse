"use client";
// Demo: local revision log. Live: pick a graded cell to load its server
// history (GET /academic-grades/:id/history); revisions themselves are
// made by editing a released grade cell, which requires a reason.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Btn, Field, inputCls } from "../components/cohort-ui";
import { institutionsApi } from "../../shared/services/institutions.api";
import { fmtDate, str } from "../../shared/services/institutions.adapters";
import { useGradebook } from "../hooks/useGradebook";
import { useCohortStore } from "../store/cohort-ui.store";

export function GradeRevisionHistory() {
  const { revisions, gradebook } = useGradebook();
  const mode = useCohortStore((s) => s.mode);
  const [gradeId, setGradeId] = useState("");
  const history = useQuery({
    queryKey: ["cohort", "grade-history", gradeId],
    queryFn: () => institutionsApi.gradeHistory(gradeId),
    enabled: mode === "live" && Boolean(gradeId),
    retry: false,
  });
  if (mode !== "live") {
    if (revisions.length === 0) return <p className="text-sm text-muted">No grade revisions yet. Editing a grade cell records a revision here.</p>;
    return <ul className="space-y-2 text-sm">{revisions.map((r, i) => (
      <li key={i} className="rounded-xl bg-surface-subtle p-3 text-ink">{r.student} · {r.assessment}: {r.from} → <strong>{r.to}</strong>
        <span className="block text-xs text-muted">{r.reason} · Today</span></li>))}</ul>;
  }
  const graded = gradebook.rows.flatMap((row) =>
    gradebook.assignments.flatMap((a) => {
      const cell = row.cells[a.id];
      return cell?.gradeId ? [{ gradeId: cell.gradeId, label: `${row.name} · ${a.title} (${cell.status})` }] : [];
    }));
  if (graded.length === 0) return <p className="text-sm text-muted">No graded submissions yet. Grade history appears once grades exist.</p>;
  return (
    <div className="space-y-3">
      <Field label="Grade">
        <select className={inputCls} value={gradeId} onChange={(e) => setGradeId(e.target.value)}>
          <option value="">Select a grade to view history</option>
          {graded.map((g) => <option key={g.gradeId} value={g.gradeId}>{g.label}</option>)}
        </select>
      </Field>
      {gradeId && history.isLoading ? <p className="text-sm text-muted">Loading history…</p> : null}
      {gradeId && history.isError ? <p className="text-sm text-error-strong">Could not load grade history.</p> : null}
      {gradeId && history.data ? (
        history.data.length === 0
          ? <p className="text-sm text-muted">No revisions recorded for this grade.</p>
          : <ul className="space-y-2 text-sm">{history.data.map((h, i) => (
            <li key={str(h.id, String(i))} className="rounded-xl bg-surface-subtle p-3 text-ink">
              {str((h.previousValue as { pointsAwarded?: unknown } | undefined)?.pointsAwarded ?? h.fromScore, "—")} → <strong>{str((h.updatedValue as { pointsAwarded?: unknown } | undefined)?.pointsAwarded ?? h.toScore, "—")}</strong>
              <span className="block text-xs text-muted">{str(h.reason, "Revision")} · {fmtDate(str(h.createdAt) || undefined)}{h.actorName ? ` · ${str(h.actorName)}` : ""}</span>
            </li>))}</ul>
      ) : null}
      <p className="text-xs text-muted">To revise a released grade, edit its cell in the gradebook — a reason is required and recorded here.</p>
      <Btn variant="ghost" onClick={() => setGradeId("")}>Clear</Btn>
    </div>
  );
}
