"use client";
import { useState } from "react";
import { Btn, Card, Field, Input } from "../components/ops-ui";
import { useOperationsStore } from "../store/operations-ui.store";

export function AIQuotaSettings() {
  const quota = useOperationsStore((s) => s.aiQuota);
  const [monthly, setMonthly] = useState(quota.monthlyTokenCap);
  const [daily, setDaily] = useState(quota.perUserDailyCap);
  const [alertAt, setAlertAt] = useState(quota.alertAtPercent);
  return (
    <Card title="Quota & Rate Limits" desc="AI provider quotas arrive with B17. The current tutor is template-based; no provider tokens are consumed.">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Monthly token cap">
          <Input type="number" min={100000} step={100000} value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} />
        </Field>
        <Field label="Per-user daily cap">
          <Input type="number" min={1000} step={1000} value={daily} onChange={(e) => setDaily(Number(e.target.value))} />
        </Field>
        <Field label="Alert at (% of cap)">
          <Input type="number" min={10} max={100} value={alertAt} onChange={(e) => setAlertAt(Number(e.target.value))} />
        </Field>
      </div>
      <div className="mt-4 flex justify-end">
        <Btn variant="primary" disabled title="Available with B17 AI integration">Save quotas (B17)</Btn>
      </div>
    </Card>
  );
}
