"use client";
import { useState } from "react";
import { Card, Btn, Badge } from "../components/moderation-ui";
import { EvidenceUploader } from "./EvidenceUploader";
import { useCaseEvidence } from "../hooks/useCaseEvidence";
import { useModerationStore } from "../store/moderation-ui.store";
export function EvidenceTable({ compact }: { compact?: boolean }) {
  const evidence = useCaseEvidence();
  const openDrawer = useModerationStore((s) => s.openDrawer);
  const [adding, setAdding] = useState(false);
  return (
    <Card title="Evidence" desc={`${evidence.length} evidence records associated with this investigation`}
      action={<Btn onClick={() => setAdding((v) => !v)}>+ Add Evidence</Btn>}>
      {adding ? <EvidenceUploader onDone={() => setAdding(false)} /> : null}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead><tr className="border-b border-border text-xs text-muted">
            <th className="py-2 pr-3 font-medium">Evidence</th><th className="py-2 pr-3 font-medium">Type</th>
            <th className="py-2 pr-3 font-medium">Source</th><th className="py-2 pr-3 font-medium">Review Status</th>
            <th className="py-2 font-medium">Actions</th>
          </tr></thead>
          <tbody>
            {evidence.map((e) => (
              <tr key={e.id} className="border-b border-border last:border-0">
                <td className="py-2.5 pr-3"><span className="font-medium text-ink">{e.id}</span><br /><span className="text-muted">{e.title}</span></td>
                <td className="py-2.5 pr-3 text-muted">{e.type}</td>
                <td className="py-2.5 pr-3 text-muted">{e.source}</td>
                <td className="py-2.5 pr-3"><Badge tone={e.reviewStatus === "Reviewed" ? "success" : e.reviewStatus === "Rejected" ? "error" : "warning"}>{e.reviewStatus}</Badge></td>
                <td className="py-2.5"><button className="font-semibold text-primary-strong hover:underline" onClick={() => openDrawer("evidence", e.id)}>Inspect</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {compact ? <p className="mt-2 text-xs text-muted">Open the Evidence tab for upload and review tools.</p> : null}
    </Card>
  );
}
