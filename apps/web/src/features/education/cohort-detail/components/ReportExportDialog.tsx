"use client";
import {useState} from "react";
import {DialogShell,Field,inputCls,Btn} from "./cohort-ui";
import {downloadCsv} from "../utils/cohort-utils";
import {downloadReport} from "../../shared/services/institutions.api";
import {useCohortStore} from "../store/cohort-ui.store";
export function ReportExportDialog(){
  const open=useCohortStore(s=>s.exportOpen);const set=useCohortStore(s=>s.set);
  const students=useCohortStore(s=>s.students);const assignments=useCohortStore(s=>s.assignments);
  const mode=useCohortStore(s=>s.mode);const orgId=useCohortStore(s=>s.orgId);const cohortId=useCohortStore(s=>s.cohortId);const notify=useCohortStore(s=>s.notify);
  const [kind,setKind]=useState("progress");const [format,setFormat]=useState<"csv"|"json">("csv");const [busy,setBusy]=useState(false);
  if(!open)return null;
  const run=()=>{
    if(mode==="live"){
      setBusy(true);
      void downloadReport(orgId,kind,format,cohortId)
        .then(()=>{notify(`Report downloaded (${format.toUpperCase()}).`);set({exportOpen:false});})
        .catch((e:unknown)=>notify(e instanceof Error?e.message:"Report export failed."))
        .finally(()=>setBusy(false));
      return;
    }
    if(kind==="progress")downloadCsv("cohort-students-demo.csv",[["Name","Roll","Progress %","Assignments","Evidence","Status"],...students.map(s=>[s.name,s.roll,s.progress,s.assignments,s.evidence,s.status])]);
    else downloadCsv("cohort-assignments-demo.csv",[["Assignment","Due","Submitted","Total","Status"],...assignments.map(a=>[a.title,a.due,a.submitted,a.total,a.status])]);
    set({exportOpen:false});
  };
  return <DialogShell title="Export Cohort Report" onClose={()=>set({exportOpen:false})}>
    <div className="grid gap-3 sm:grid-cols-2">
    <Field label="Report"><select className={inputCls} value={kind} onChange={e=>setKind(e.target.value)}><option value="progress">Student progress</option><option value="gradebook">Gradebook</option><option value="attendance">Attendance</option></select></Field>
    {mode==="live"?<Field label="Format"><select className={inputCls} value={format} onChange={e=>setFormat(e.target.value as "csv"|"json")}><option value="csv">CSV</option><option value="json">JSON</option></select></Field>:null}
    </div>
    <p className="mt-3 text-xs text-muted">{mode==="live"?"Downloads the server-generated cohort report.":"Downloads a real CSV of the demo preview data currently in this workspace."}</p>
    <div className="mt-5 flex justify-end gap-2"><Btn onClick={()=>set({exportOpen:false})}>Cancel</Btn><Btn variant="primary" disabled={busy} onClick={run}>{busy?"Exporting…":`Download ${format.toUpperCase()}`}</Btn></div>
  </DialogShell>;
}
