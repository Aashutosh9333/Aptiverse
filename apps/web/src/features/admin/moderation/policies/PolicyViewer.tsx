"use client";
import { Drawer } from "../components/moderation-ui";
import { PolicyVersionDetails } from "./PolicyVersionDetails";
import { useModerationStore } from "../store/moderation-ui.store";

export function PolicyViewer() {
  const drawer = useModerationStore((s) => s.drawer);
  const code = useModerationStore((s) => s.selectedPolicyCode);
  const policies = useModerationStore((s) => s.policies);
  const close = useModerationStore((s) => s.closeOverlays);
  const policy = policies.find((p) => p.code === code);
  if (drawer !== "policy" || !policy) return null;
  return (
    <Drawer title={`${policy.code} — ${policy.title}`} onClose={close}>
      <div className="space-y-4">
        <PolicyVersionDetails policy={policy} />
        <p className="text-sm font-medium text-ink">{policy.summary}</p>
        <ul className="list-disc space-y-2 pl-5 text-sm text-ink">
          {policy.body.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </div>
    </Drawer>
  );
}
