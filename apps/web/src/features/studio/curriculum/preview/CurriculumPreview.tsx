"use client";
import { useState } from "react";
import { StatusBadge } from "../components/studio-ui";
import { useCurriculumTree } from "../hooks/useCurriculumTree";
import { useLearningPaths } from "../hooks/useLearningPaths";
import { DraftPreviewIndicator } from "./DraftPreviewIndicator";
import { LearnerPreviewToolbar } from "./LearnerPreviewToolbar";
export function CurriculumPreview() {
  const { selected } = useLearningPaths();
  const { rows } = useCurriculumTree();
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  if (!selected) return null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <DraftPreviewIndicator version={selected.draftVersion} />
        <LearnerPreviewToolbar onDevice={setDevice} />
      </div>
      <div className={`mx-auto rounded-2xl border border-border bg-canvas p-5 ${device === "mobile" ? "max-w-sm" : "max-w-none"}`}>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{selected.category} · {selected.difficulty}</p>
        <h3 className="mt-1 font-display text-2xl font-bold text-ink">{selected.title}</h3>
        <p className="mt-2 text-sm text-muted">{selected.description}</p>
        <p className="mt-3 text-sm text-muted">{selected.courses} courses · {selected.lessons} lessons · {selected.hours} hrs</p>
        <ul className="mt-4 space-y-1.5">
          {rows.filter((r) => r.depth <= 1).map(({ node, depth }) => (
            <li key={node.id} style={{ paddingLeft: depth * 16 }} className="flex items-center justify-between gap-2 text-sm">
              <span className={depth === 0 ? "font-bold text-ink" : "text-muted"}>{node.title}</span>
              {node.status && <StatusBadge status={node.status} />}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-muted">Shared learner preview components keep studio and P03–P05 consistent.</p>
    </div>
  );
}
