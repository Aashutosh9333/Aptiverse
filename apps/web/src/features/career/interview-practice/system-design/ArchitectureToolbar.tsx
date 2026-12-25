"use client";
import { Plus } from "lucide-react";
import { btnGhost } from "../components/interview-ui";

export const nodeKinds = ["Client", "Load Balancer", "API Service", "Cache", "PostgreSQL", "Queue", "Worker", "Object Storage"];
export function ArchitectureToolbar({ onAdd, onClear }: { onAdd: (kind: string) => void; onClear: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {nodeKinds.map((k) => (
        <button key={k} className={btnGhost} onClick={() => onAdd(k)}><Plus size={13} />{k}</button>
      ))}
      <button className="text-sm font-medium text-error" onClick={onClear}>Clear canvas</button>
    </div>
  );
}
