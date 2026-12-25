"use client";
import { Card, Btn } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";
export function AuditHistory() {
  const audit = useModerationStore((s) => s.audit);
  const exportCsv = () => {
    const csv = ["time,actor,action,detail", ...audit.map((a) =>
      [a.time, a.actor, a.action, `"${a.detail.replace(/"/g, '""')}"`].join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "MOD-2026-0142-audit.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Card title="Audit History" desc="Append-only administrative history. Entries cannot be edited or deleted."
      action={<Btn onClick={exportCsv}>Export CSV</Btn>}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead><tr className="border-b border-border text-xs text-muted">
            <th className="py-2 pr-3 font-medium">Time</th><th className="py-2 pr-3 font-medium">Actor</th>
            <th className="py-2 pr-3 font-medium">Action</th><th className="py-2 font-medium">Detail</th>
          </tr></thead>
          <tbody>
            {audit.map((a) => (
              <tr key={a.id} className="border-b border-border last:border-0">
                <td className="py-2.5 pr-3 text-muted">{a.time}</td>
                <td className="py-2.5 pr-3 text-ink">{a.actor}</td>
                <td className="py-2.5 pr-3 font-mono text-xs text-primary-strong">{a.action}</td>
                <td className="py-2.5 text-muted">{a.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
