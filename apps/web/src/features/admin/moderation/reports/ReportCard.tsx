"use client";
import { Paperclip } from "lucide-react";
import { Btn, Badge } from "../components/moderation-ui";
import { ReporterReference } from "./ReporterReference";
import type { ModerationReport } from "../types/moderationReport.types";
import { useModerationStore } from "../store/moderation-ui.store";
export function ReportCard({ report }: { report: ModerationReport }) {
  const openDrawer = useModerationStore((s) => s.openDrawer);
  return (
    <article className="rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink"><span className="font-semibold">{report.id}</span> · <ReporterReference alias={report.reporterAlias} /> <span className="text-muted">· {report.time}</span></p>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs text-muted"><Paperclip className="h-3.5 w-3.5" />{report.attachments} attachment{report.attachments === 1 ? "" : "s"}</span>
          <Badge tone="muted">{report.status}</Badge>
          <Btn onClick={() => openDrawer("report", report.id)}>View Report</Btn>
        </div>
      </div>
      <p className="mt-1.5 text-sm text-muted">{report.reason}</p>
    </article>
  );
}
