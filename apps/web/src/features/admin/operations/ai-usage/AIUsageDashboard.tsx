"use client";
import { SampleNote } from "../components/ops-ui";
import { AIQuotaSettings } from "./AIQuotaSettings";
import { AIUsageChart } from "./AIUsageChart";
import { AIUsageMetrics } from "./AIUsageMetrics";
import { AIUsageTable } from "./AIUsageTable";

/** State P30-O: AI usage analytics. */
export function AIUsageDashboard() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">AI Usage</h2>
        <p className="mt-1 text-sm text-muted">Consumption, estimated cost and quota guardrails.</p>
      </div>
      <SampleNote>AI provider usage arrives with B17. The current tutor is template-based and consumes no tokens.</SampleNote>
      <AIUsageMetrics />
      <AIUsageChart />
      <AIUsageTable />
      <AIQuotaSettings />
    </div>
  );
}
