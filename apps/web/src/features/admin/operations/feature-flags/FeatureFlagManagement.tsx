"use client";
import { useState } from "react";
import { Btn, Card, Input, SampleNote, Select } from "../components/ops-ui";
import { useFeatureFlags } from "../hooks/useFeatureFlags";
import type { FeatureFlag } from "../types/operations.types";
import { FeatureFlagEditor } from "./FeatureFlagEditor";
import { FeatureFlagHistory } from "./FeatureFlagHistory";
import { FeatureFlagTable } from "./FeatureFlagTable";

/** State P30-S: feature flags. */
export function FeatureFlagManagement() {
  const { flags, query, setQuery, env, setEnv } = useFeatureFlags();
  const [editing, setEditing] = useState<FeatureFlag | null>(null);
  const [creating, setCreating] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Feature Flags</h2>
          <p className="mt-1 text-sm text-muted">Controlled releases with gradual rollout and kill switches.</p>
        </div>
        <Btn variant="primary" onClick={() => setCreating(true)}>Create flag</Btn>
      </div>
      <SampleNote />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <Input aria-label="Search flags" placeholder="Search flags…" value={query}
            onChange={(e) => setQuery(e.target.value)} className="w-auto min-w-[200px]" />
          <Select aria-label="Environment" value={env} onChange={(e) => setEnv(e.target.value)} className="w-auto">
            {["All", "Production", "Staging"].map((s) => <option key={s}>{s}</option>)}
          </Select>
        </div>
        <FeatureFlagTable flags={flags} onEdit={setEditing} />
      </Card>
      <FeatureFlagHistory />
      {creating ? <FeatureFlagEditor flag={null} onClose={() => setCreating(false)} /> : null}
      {editing ? <FeatureFlagEditor flag={editing} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
