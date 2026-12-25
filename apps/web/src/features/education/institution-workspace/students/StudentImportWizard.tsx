"use client";
// Bulk enrollment: paste or upload CSV -> server preview with per-row
// errors -> commit. Demo preview validates locally and imports into the
// roster only. Authenticated failures surface as errors; there
// is no silent local fallback.
import { useMemo, useState } from "react";
import { Btn, DialogShell, Field, inputCls } from "../../shared/components/education-ui";
import { institutionsApi, type BulkRowResult } from "../../shared/services/institutions.api";
import { str } from "../../shared/services/institutions.adapters";
import { useDepartments } from "../hooks/useDepartments";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { parseStudentCsv } from "../utils/institution-utils";
const SAMPLE_CSV = "name,email,department\nTest Student One,one@student.example.edu,CSE\nTest Student Two,two@student.example.edu,IT\nBad Row,not-an-email,CSE";
export function StudentImportWizard() {
  const closeDialog = useInstitutionStore((s) => s.closeDialog);
  const addStudents = useInstitutionStore((s) => s.addStudents);
  const showToast = useInstitutionStore((s) => s.showToast);
  const cohorts = useInstitutionStore((s) => s.cohorts);
  const mode = useInstitutionStore((s) => s.mode);
  const orgId = useInstitutionStore((s) => s.orgId);
  const { departments } = useDepartments();
  const [step, setStep] = useState(1); const [csv, setCsv] = useState("");
  const [busy, setBusy] = useState(false);
  const [serverRows, setServerRows] = useState<BulkRowResult[] | null>(null);
  const rows = useMemo(() => parseStudentCsv(csv), [csv]);
  const valid = rows.filter((r) => !r.error);
  const deptId = (code: string) => departments.find((d) => d.code.toLowerCase() === code.toLowerCase() || d.name.toLowerCase() === code.toLowerCase())?.id ?? departments[0]?.id ?? "";

  const bulkRows = () => rows.map((r) => ({
    name: r.name, email: r.email, role: "STUDENT", departmentCode: r.department,
  }));
  const mergeServerRows = (validRows: BulkRowResult[], errors: BulkRowResult[]) => [
    ...validRows.map((r) => ({ ...r, department: str(r.departmentCode) })),
    ...errors.map((r) => ({
      ...r, name: "", department: "",
      error: str(r.message, "Row rejected by server"),
    })),
  ];
  const preview = async () => {
    if (mode !== "live") { setStep(2); return; }
    setBusy(true);
    try {
      const result = await institutionsApi.bulkPreview(orgId, { rows: bulkRows() });
      setServerRows(mergeServerRows(result.rows ?? [], (result.errors as BulkRowResult[] | undefined) ?? []));
      setStep(2);
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Bulk preview failed. Check the CSV and retry.");
    } finally { setBusy(false); }
  };
  const commit = async () => {
    if (mode !== "live") {
      addStudents(valid.map((r) => ({ id: nextId("stu"), name: r.name, email: r.email, departmentId: deptId(r.department), cohortId: cohorts[0]?.id ?? "", year: "Third Year", status: "Invited" as const, completion: 0, projects: 0, evidence: 0, lastActive: "—" })));
      showToast(`${valid.length} students imported as Invited (demo preview).`);
      closeDialog();
      return;
    }
    setBusy(true);
    try {
      const result = await institutionsApi.bulkCommit(orgId, { rows: bulkRows() });
      const errors = (result.errors as BulkRowResult[] | undefined) ?? [];
      const created = Number(result.createdCount ?? 0);
      if (errors.length > 0) {
        setServerRows(mergeServerRows(
          ((result.invitations as BulkRowResult[] | undefined) ?? []).map((r) => ({ ...r, name: "" })),
          errors,
        ));
        showToast(`Bulk enrollment created ${created} invitation(s) with ${errors.length} row error(s) — review them below.`);
        setStep(2);
      } else {
        showToast(`Bulk enrollment committed — ${created} invitation(s) created.`);
        closeDialog();
      }
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Bulk enrollment failed. Nothing was committed.");
    } finally { setBusy(false); }
  };
  const onFile = (file: File | undefined) => {
    if (!file) return;
    void file.text().then((text) => setCsv(text)).catch(() => showToast("Could not read that file."));
  };
  const displayRows = serverRows && serverRows.length > 0
    ? serverRows.map((r, i) => ({
      name: str(r.name), email: str(r.email),
      department: str(r.department),
      error: str(r.error) || (r.errors ?? []).join("; ") || (r.ok === false || /error|fail|invalid/i.test(str(r.status)) ? str(r.message, "Row rejected by server") : undefined),
      key: i,
    }))
    : rows.map((r, i) => ({ ...r, key: i }));
  const displayValid = displayRows.filter((r) => !r.error).length;

  return (
    <DialogShell title="Bulk Student Import" onClose={closeDialog}>
      <ol className="mb-4 flex gap-2 text-xs font-semibold">{["1. Paste CSV", "2. Validate", "3. Import"].map((s, i) => <li key={s} className={`rounded-full px-3 py-1 ${step === i + 1 ? "bg-pill text-primary-strong" : "bg-surface-subtle text-muted"}`}>{s}</li>)}</ol>
      {step === 1 && (
        <div className="space-y-4">
          <Field label="CSV — name,email,department (department code)"><textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={7} placeholder={SAMPLE_CSV} className={`${inputCls} font-mono text-xs`} /></Field>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-medium text-primary hover:underline">
              Upload CSV file
              <input type="file" accept=".csv,text/csv,text/plain" className="sr-only" aria-label="Upload CSV file"
                onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            {mode === "demo" ? <Btn variant="ghost" onClick={() => setCsv(SAMPLE_CSV)}>Load sample CSV</Btn> : null}
          </div>
          <div className="flex justify-end gap-2"><Btn onClick={closeDialog}>Cancel</Btn>
            <Btn variant="primary" disabled={rows.length === 0 || busy} onClick={() => void preview()}>{busy ? "Validating…" : "Validate rows"}</Btn></div>
        </div>
      )}
      {step === 2 && (
        <div className="space-y-4">
          <p className="text-sm text-ink">{displayValid} of {displayRows.length} rows are valid. Invalid rows are skipped, never silently corrected.</p>
          <ul className="max-h-56 space-y-1.5 overflow-y-auto text-sm">
            {displayRows.map((r) => <li key={r.key} className={`rounded-lg px-3 py-2 ${r.error ? "bg-error-soft text-error-strong" : "bg-success-soft text-success-strong"}`}>{r.name || "(no name)"} · {r.email || "(no email)"} · {r.department}{r.error ? ` — ${r.error}` : ""}</li>)}
          </ul>
          <div className="flex justify-end gap-2"><Btn onClick={() => setStep(1)}>Back</Btn><Btn variant="primary" disabled={displayValid === 0} onClick={() => setStep(3)}>Review import</Btn></div>
        </div>
      )}
      {step === 3 && (
        <div className="space-y-4">
          <p className="text-sm text-ink">Import {displayValid} students as <strong>Invited</strong>? They join only after accepting their invitation.</p>
          <div className="flex justify-end gap-2"><Btn onClick={() => setStep(2)}>Back</Btn>
            <Btn variant="primary" disabled={busy} onClick={() => void commit()}>{busy ? "Importing…" : "Import students"}</Btn></div>
        </div>
      )}
    </DialogShell>
  );
}
