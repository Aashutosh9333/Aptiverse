"use client";
import { Card, EmptyState } from "../components/ops-ui";

export function AIUsageChart() {
  return (
    <Card title="Tokens by Feature" desc="Available when an AI provider is connected (B17).">
      <EmptyState title="No AI usage data" desc="The current tutor is template-based; nothing is metered or billed." />
    </Card>
  );
}
