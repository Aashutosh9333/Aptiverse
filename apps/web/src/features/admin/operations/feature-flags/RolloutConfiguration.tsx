"use client";
import { Field, Input } from "../components/ops-ui";

export function RolloutConfiguration({ rollout, setRollout, enabled }: {
  rollout: number; setRollout: (v: number) => void; enabled: boolean;
}) {
  return (
    <div className="space-y-2">
      <Field label={`Rollout — ${enabled ? rollout : 0}% of users`}>
        <input type="range" min={0} max={100} step={5} value={rollout} disabled={!enabled}
          onChange={(e) => setRollout(Number(e.target.value))}
          className="w-full accent-primary" aria-label="Rollout percentage" />
      </Field>
      <div className="flex items-center gap-2">
        <Input type="number" min={0} max={100} value={rollout} disabled={!enabled}
          onChange={(e) => setRollout(Math.max(0, Math.min(100, Number(e.target.value))))}
          className="w-24" aria-label="Rollout percent number" />
        <span className="text-xs text-muted">Gradual rollout with instant kill switch. Bucketing is stable per user.</span>
      </div>
    </div>
  );
}
