"use client";
import { useState } from "react";
import { Btn, inputCls, labelCls } from "../components/studio-ui";
import { useResources } from "../hooks/useResources";
import { useCurriculumStore } from "../store/curriculum-ui.store";
export function ResourcePicker() {
  const { resources } = useResources();
  const s = useCurriculumStore();
  const [id, setId] = useState(resources[0]?.id ?? "");
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <h3 className="font-display text-sm font-bold text-ink">Attach Resource to Curriculum</h3>
      <div className="mt-3 flex gap-2">
        <label className="flex-1"><span className={labelCls}>Resource</span>
          <select className={inputCls} value={id} onChange={(e) => setId(e.target.value)}>
            {resources.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select></label>
        <div className="self-end"><Btn variant="primary" onClick={() => {
          if (id) s.attachResource(id);
        }}>Attach</Btn></div>
      </div>
    </div>
  );
}
