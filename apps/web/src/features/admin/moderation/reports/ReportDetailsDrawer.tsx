"use client";
import { Drawer, Badge } from "../components/moderation-ui";
import { ReporterReference } from "./ReporterReference";
import { REPORTER_PRIVACY_NOTE } from "../utils/redactReporterInformation";
import { useModerationStore } from "../store/moderation-ui.store";
export function ReportDetailsDrawer() {
  const drawer = useModerationStore((s) => s.drawer);
  const selectedId = useModerationStore((s) => s.selectedReportId);
  const reports = useModerationStore((s) => s.reports);
  const close = useModerationStore((s) => s.closeOverlays);
  const report = reports.find((r) => r.id === selectedId);
  if (drawer !== "report" || !report) return null;
  return (
    <Drawer title={`Report ${report.id}`} onClose={close}>
      <div className="space-y-3 text-sm">
        <p><span className="text-muted">Reporter:</span> <ReporterReference alias={report.reporterAlias} /></p>
        <p className="text-xs text-muted">{REPORTER_PRIVACY_NOTE}</p>
        <p><span className="text-muted">Received:</span> {report.time} · via {report.channel}</p>
        <p><span className="text-muted">Reason:</span> {report.reason}</p>
        <p><span className="text-muted">Attachments:</span> {report.attachments} (stored as case evidence)</p>
        <p><span className="text-muted">Status:</span> <Badge tone="muted">{report.status}</Badge></p>
        <div className="rounded-xl bg-surface-subtle p-3">
          <p className="text-xs font-semibold text-muted">Reporter statement (allegation)</p>
          <p className="mt-1 text-ink">{report.description}</p>
        </div>
      </div>
    </Drawer>
  );
}
