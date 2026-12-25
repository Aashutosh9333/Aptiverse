import { Copy } from "lucide-react";

interface EvidenceDetailsCardProps {
  evidenceId: string;
  copied: boolean;
  onCopyId: () => void;
}

/** P12 right rail: evidence identity details + copy ID. */
export function EvidenceDetailsCard({ evidenceId, copied, onCopyId }: EvidenceDetailsCardProps) {
  const rows: [string, string][] = [
    ["Evidence ID", evidenceId],
    ["Type", "Engineering Contribution"],
    ["Status", "Active"],
    ["Issued", "Dec 24, 2026"],
    ["Revision", "v2"],
    ["Task Ref", "APT-104"],
    ["Submission", "SUB-1042"],
    ["Review Ref", "REV-1042-02"],
    ["Issuer", "Aptiverse"],
  ];
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display font-bold">Evidence Details</h2>
      <dl className="mt-3 space-y-2.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-muted">{k}</dt>
            <dd className={`text-right font-semibold ${v === "Active" ? "text-success-strong" : ""}`}>{v}</dd>
          </div>
        ))}
      </dl>
      <button onClick={onCopyId}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-[10px] border border-border py-2.5 text-sm font-semibold hover:border-primary">
        <Copy size={15} />{copied ? "Copied" : "Copy Evidence ID"}
      </button>
    </section>
  );
}
