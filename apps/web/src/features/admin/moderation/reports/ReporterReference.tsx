import { ShieldCheck } from "lucide-react";
import { redactReporterInformation, REPORTER_PRIVACY_NOTE } from "../utils/redactReporterInformation";
export function ReporterReference({ alias }: { alias: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-medium text-ink" title={REPORTER_PRIVACY_NOTE}>
      {redactReporterInformation(alias)}
      <ShieldCheck className="h-3.5 w-3.5 text-success-strong" aria-label="Identity protected" />
    </span>
  );
}
