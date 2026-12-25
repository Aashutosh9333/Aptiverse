"use client";
import { Briefcase } from "lucide-react";
import { Card, Btn, Badge } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";

/** Reported target summary from the case aggregate (no fabricated listing). */
export function ReportedResourceCard() {
  const caseData = useModerationStore((s) => s.caseData);
  const reports = useModerationStore((s) => s.reports);
  const evidence = useModerationStore((s) => s.evidence);
  const priorCases = useModerationStore((s) => s.priorCases);
  const openDrawer = useModerationStore((s) => s.openDrawer);
  const first = reports[0];
  return (
    <Card title="Reported Resource" action={<Badge tone="muted">{first?.channel ?? "case"}</Badge>}>
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-pill p-2 text-primary-strong"><Briefcase className="h-5 w-5" /></span>
        <div>
          <p className="font-display text-base font-bold text-ink">{caseData.title}</p>
          <p className="mt-0.5 text-sm text-muted">
            {caseData.category} · {reports.length} linked report{reports.length === 1 ? "" : "s"} ·
            {" "}{evidence.length} evidence item{evidence.length === 1 ? "" : "s"} · {priorCases} prior case{priorCases === 1 ? "" : "s"} for this subject
          </p>
          {caseData.issue ? <p className="mt-1 text-sm text-ink">{caseData.issue}</p> : null}
          <p className="mt-0.5 text-xs text-muted">
            An allegation is not proof. Capture a server snapshot in Evidence before deciding.
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Btn onClick={() => openDrawer("snapshot")}>View Evidence Snapshots</Btn>
        <Btn onClick={() => openDrawer("related")}>Search Related Cases</Btn>
      </div>
    </Card>
  );
}
