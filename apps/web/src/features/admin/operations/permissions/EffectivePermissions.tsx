"use client";
import { Badge, Card } from "../components/ops-ui";
import { useAdminPermissions } from "../hooks/useAdminPermissions";
import { CAPABILITIES } from "../types/permissions.types";

export function EffectivePermissions() {
  const { actor, level } = useAdminPermissions();
  return (
    <Card title="Your Effective Permissions"
      desc={`Signed in as ${actor?.name ?? "—"} (${actor?.roles.join(", ") || "no platform role"}). Server-enforced; this view is advisory.`}>
      <ul className="grid gap-2 sm:grid-cols-2">
        {CAPABILITIES.map((cap) => {
          const l = level(cap);
          return (
            <li key={cap} className="flex items-center justify-between rounded-[10px] border border-border px-3 py-2 text-sm">
              <span className="text-ink">{cap}</span>
              <Badge tone={l === "None" ? "muted" : l === "Full" ? "success" : "pill"}>
                {l === "None" ? "—" : l}
              </Badge>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
