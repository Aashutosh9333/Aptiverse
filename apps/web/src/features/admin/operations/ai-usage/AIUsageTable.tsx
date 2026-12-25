"use client";
import { Card, EmptyState } from "../components/ops-ui";

export function AIUsageTable() {
  return (
    <Card title="Usage by Feature">
      <EmptyState title="No AI usage data" desc="Per-feature metering arrives with B17. No fabricated usage is shown." />
    </Card>
  );
}
