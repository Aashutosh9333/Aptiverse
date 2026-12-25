"use client";
import Link from "next/link";
import { ArrowLeft, Scale } from "lucide-react";
import { Btn, Badge } from "./moderation-ui";
import { CaseStatusBadge } from "./CaseStatusBadge";
import { CasePriorityBadge } from "./CasePriorityBadge";
import { useModerationStore } from "../store/moderation-ui.store";
export function ModerationCaseHeader() {
  const caseData = useModerationStore((s) => s.caseData);
  const openDialog = useModerationStore((s) => s.openDialog);
  return (
    <header>
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to Moderation Queue
      </Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-ink">{caseData.title}</h1>
            <Badge tone="muted">{caseData.id}</Badge>
            <CaseStatusBadge status={caseData.status} />
            <CasePriorityBadge priority={caseData.priority} />
            {caseData.assigned ? <Badge tone="muted">Assigned</Badge> : null}
            <Badge tone="success">Live case</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">{caseData.issue}</p>
          <p className="mt-0.5 text-xs text-muted">
            Created: {caseData.createdAt} · Updated: {caseData.updatedAt} · Assigned moderator: {caseData.assignedModerator}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => openDialog("assign")}>Reassign</Btn>
          <Btn onClick={() => openDialog("escalate")}>Escalate</Btn>
          <Btn variant="primary" onClick={() => openDialog("decision")}><Scale className="h-4 w-4" /> Record Decision</Btn>
        </div>
      </div>
    </header>
  );
}
