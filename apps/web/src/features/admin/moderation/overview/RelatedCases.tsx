"use client";
import { Card, Btn } from "../components/moderation-ui";
import { useModerationStore } from "../store/moderation-ui.store";

export function RelatedCases() {
  const priorCases = useModerationStore((s) => s.priorCases);
  const openDrawer = useModerationStore((s) => s.openDrawer);
  return (
    <Card title="Related Cases">
      <p className="text-sm text-muted">
        {priorCases > 0
          ? `${priorCases} other case${priorCases === 1 ? "" : "s"} exist for this subject. Search the queue to review them.`
          : "No other cases for this subject."}
      </p>
      <Btn className="mt-3 w-full" onClick={() => openDrawer("related")}>Search Related Cases</Btn>
    </Card>
  );
}
