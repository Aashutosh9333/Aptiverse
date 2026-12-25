"use client";
import { useState } from "react";
import { btnGhost } from "../components/interview-ui";
import type { DesignNode } from "./ArchitectureCanvas";

export function DiagramVersionHistory({ nodes, onRestore }: { nodes: DesignNode[]; onRestore: (n: DesignNode[]) => void }) {
  const [versions, setVersions] = useState<{ at: string; nodes: DesignNode[] }[]>([]);
  return (
    <div>
      <div className="flex items-center justify-between">
        <h4 className="font-display text-sm font-bold text-ink">Diagram versions</h4>
        <button className={btnGhost} onClick={() => setVersions((v) => [{ at: new Date().toLocaleTimeString(), nodes }, ...v])}>Save version</button>
      </div>
      {versions.length === 0 ? <p className="mt-2 text-sm text-muted">No saved versions yet.</p> : (
        <ul className="mt-2 space-y-1.5">
          {versions.map((v, i) => (
            <li key={i} className="flex items-center justify-between text-sm">
              <span className="text-muted">v{versions.length - i} · {v.at} · {v.nodes.length} components</span>
              <button className="font-medium text-primary" onClick={() => onRestore(v.nodes)}>Restore</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
