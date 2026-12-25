"use client";
import { useState } from "react";
import { Btn, DrawerShell, Field, inputCls } from "../../shared/components/education-ui";
import { downloadReport } from "../../shared/services/institutions.api";
import { useDepartments } from "../hooks/useDepartments";
import { useInstitutionStore } from "../store/institution-ui.store";
import { downloadCsv } from "../utils/institution-utils";
export function ReportExportDialog() {
  const closeDrawer = useInstitutionStore((s) => s.closeDrawer);
  const showToast = useInstitutionStore((s) => s.showToast);
  const mode = useInstitutionStore((s) => s.mode);
  const orgId = useInstitutionStore((s) => s.orgId);
  const { departments } = useDepartments();
  const cohorts = useInstitutionStore((s) => s.cohorts);
  const [cohortId, setCohortId] = useState("");
  const [kind, setKind] = useState("overview");
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [busy, setBusy] = useState(false);
  const exportNow = () => {
    if (mode === "live") {
      setBusy(true);
      void downloadReport(orgId, kind, format, cohortId || undefined)
        .then(() => { showToast(`Report downloaded (${format.toUpperCase()}).`); closeDrawer(); })
        .catch((e: unknown) => showToast(e instanceof Error ? e.message : "Report export failed."))
        .finally(() => setBusy(false));
      return;
    }
    downloadCsv("institution-overview.csv", [["Department", "Students", "Completion %", "Evidence"], ...departments.map((d) => [d.name, d.students, d.learningCompletion, d.validEvidence])]);
    showToast("Overview CSV downloaded (demo preview data).");
    closeDrawer();
  };
  return (
    <DrawerShell title="Export Report" onClose={closeDrawer}>
      <p className="text-sm text-muted">Exports contain aggregate institution data only — no individual student records.</p>
      {mode === "live" ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Report"><select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="overview">Overview</option><option value="roster">Roster</option>
            <option value="completion">Completion</option><option value="progress">Progress (per cohort)</option>
            <option value="gradebook">Gradebook (per cohort)</option><option value="attendance">Attendance (per cohort)</option>
          </select></Field>
          {["progress", "gradebook", "attendance"].includes(kind) ? (
            <Field label="Cohort"><select className={inputCls} value={cohortId} onChange={(e) => setCohortId(e.target.value)}>
              <option value="">Select a cohort…</option>
              {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></Field>
          ) : null}
          <Field label="Format"><select className={inputCls} value={format} onChange={(e) => setFormat(e.target.value as "csv" | "json")}>
            <option value="csv">CSV</option><option value="json">JSON</option>
          </select></Field>
        </div>
      ) : null}
      <div className="mt-5 flex justify-end gap-2"><Btn onClick={closeDrawer}>Cancel</Btn>
        <Btn variant="primary" disabled={busy || (mode === "live" && ["progress", "gradebook", "attendance"].includes(kind) && !cohortId)} onClick={exportNow}>{busy ? "Exporting…" : `Download ${format.toUpperCase()}`}</Btn></div>
    </DrawerShell>
  );
}
