"use client";
import { useState } from "react";
import { Btn, Card, Field, inputCls } from "../../shared/components/education-ui";
import { useDepartments } from "../hooks/useDepartments";
import { nextId, useInstitutionStore } from "../store/institution-ui.store";
import { downloadCsv } from "../utils/institution-utils";
import { reportSchema } from "../validation/institution.schema";
import { downloadReport } from "../../shared/services/institutions.api";
export function ReportBuilder() {
  const { departments } = useDepartments();
  const addReport = useInstitutionStore((s) => s.addReport);
  const completeReport = useInstitutionStore((s) => s.completeReport);
  const showToast = useInstitutionStore((s) => s.showToast);
  const cohorts = useInstitutionStore((s) => s.cohorts);
  const mode = useInstitutionStore((s) => s.mode);
  const orgId = useInstitutionStore((s) => s.orgId);
  const [name, setName] = useState("Department Performance Report"); const [scope, setScope] = useState("departments");
  const [format, setFormat] = useState<"CSV" | "PDF summary">("CSV"); const [error, setError] = useState<string | undefined>();
  const generate = () => {
    const parsed = reportSchema.safeParse({ name, scope, format });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message); return; }
    const id = nextId("rep");
    addReport({ id, name: parsed.data.name, format, status: "Processing", createdAt: "Just now" });
    if (mode === "live") {
      void downloadReport(orgId, scope, "csv")
        .then(() => { completeReport(id); showToast("Report downloaded (CSV)."); })
        .catch((e: unknown) => showToast(e instanceof Error ? e.message : "Report export failed."));
      return;
    }
    if (scope === "departments") {
      downloadCsv("institution-departments.csv", [["Department", "Students", "Cohorts", "Completion %", "Projects", "Evidence"], ...departments.map((d) => [d.name, d.students, d.activeCohorts, d.learningCompletion, d.projectsCompleted, d.validEvidence])]);
    } else {
      downloadCsv("institution-cohorts.csv", [["Cohort", "Code", "Students", "Completion %", "Program", "Status"], ...cohorts.map((c) => [c.name, c.code, c.students, c.completion, c.program, c.status])]);
    }
    setTimeout(() => completeReport(id), 1200);
    showToast(format === "CSV" ? "Report generated — CSV downloaded (demo preview data)." : "PDF summary queued; CSV data downloaded as interim export (demo preview).");
  };
  return (
    <Card>
      <h2 className="font-display text-lg font-bold text-ink">Report Builder</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Field label="Report name" error={error}><input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Field>
        <Field label="Scope"><select value={scope} onChange={(e) => setScope(e.target.value)} className={inputCls}><option value="departments">Departments</option><option value="cohorts">Cohorts</option></select></Field>
        <Field label="Format"><select value={format} onChange={(e) => setFormat(e.target.value as "CSV" | "PDF summary")} className={inputCls}><option>CSV</option><option>PDF summary</option></select></Field>
      </div>
      <Btn variant="primary" className="mt-4" onClick={generate}>Generate report</Btn>
    </Card>
  );
}
