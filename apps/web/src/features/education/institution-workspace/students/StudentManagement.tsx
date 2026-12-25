"use client";
import { useState } from "react";
import { LayoutGrid, List, Upload, UserPlus } from "lucide-react";
import { Btn, Card } from "../../shared/components/education-ui";
import { InstitutionPageHeader } from "../components/InstitutionPageHeader";
import { useStudents } from "../hooks/useStudents";
import { useInstitutionStore } from "../store/institution-ui.store";
import { StudentCard } from "./StudentCard";
import { StudentFilters } from "./StudentFilters";
import { StudentTable } from "./StudentTable";
export function StudentManagement() {
  const { filtered } = useStudents();
  const openDialog = useInstitutionStore((s) => s.openDialog);
  const [status, setStatus] = useState("All"); const [grid, setGrid] = useState(false);
  const rows = status === "All" ? filtered : filtered.filter((s) => s.status === status);
  return (
    <div className="space-y-5">
      <InstitutionPageHeader title="Students" subtitle="Student invitations, membership and academic progress.">
        <Btn onClick={() => openDialog("bulk-import")}><Upload className="h-4 w-4" />Bulk Import</Btn>
        <Btn variant="primary" onClick={() => openDialog("invite-students")}><UserPlus className="h-4 w-4" />Invite Students</Btn>
      </InstitutionPageHeader>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StudentFilters status={status} setStatus={setStatus} />
        <div className="flex rounded-[10px] border border-border p-1">
          <button aria-label="List view" onClick={() => setGrid(false)} className={`rounded-lg p-1.5 ${!grid ? "bg-pill text-primary-strong" : "text-muted"}`}><List className="h-4 w-4" /></button>
          <button aria-label="Grid view" onClick={() => setGrid(true)} className={`rounded-lg p-1.5 ${grid ? "bg-pill text-primary-strong" : "text-muted"}`}><LayoutGrid className="h-4 w-4" /></button>
        </div>
      </div>
      {grid ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.map((s) => <StudentCard key={s.id} student={s} />)}</div>
        : <Card><StudentTable students={rows} /></Card>}
    </div>
  );
}
