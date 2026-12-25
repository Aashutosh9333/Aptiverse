"use client";
import { Badge, Card } from "../components/ops-ui";
import { useBackgroundJobs } from "../hooks/useBackgroundJobs";

/** There is no background worker yet; jobs run via operator-triggered runs. */
export function WorkerHealth() {
  const { counts } = useBackgroundJobs();
  return (
    <Card title="Background Job Workers" desc="No worker process is deployed; allowlisted jobs run on operator trigger.">
      <div className="space-y-2.5 text-sm">
        <p className="flex items-center justify-between">
          <span className="text-ink">Worker process</span><Badge tone="warning">Not deployed</Badge>
        </p>
        <p className="flex items-center justify-between">
          <span className="text-ink">Operator job runs</span><Badge tone="success">Available</Badge>
        </p>
      </div>
      <p className="mt-3 border-t border-border pt-3 text-sm text-muted">
        Recorded runs — queued {counts.queued} · running {counts.running} · failed {counts.failed}
      </p>
    </Card>
  );
}
