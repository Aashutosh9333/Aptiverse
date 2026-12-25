import { Laptop, Smartphone } from "lucide-react";
import { SettingsCard } from "../components/SettingsCard";
import { CurrentSessionIndicator } from "./CurrentSessionIndicator";
import { SessionActions } from "./SessionActions";
import type { DeviceSession } from "../types/session.types";
export function SessionCard({ session }: { session: DeviceSession }) {
  const Icon = /phone|android|iphone|ios|mobile/i.test(session.device) ? Smartphone : Laptop;
  return (
    <SettingsCard>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-pill p-2.5 text-primary"><Icon size={20} /></span>
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">{session.device} <CurrentSessionIndicator current={session.current} /></p>
            <p className="text-sm text-muted">{session.browser} · {session.location} · IP {session.ip}</p>
            <p className="text-xs text-muted">Last active: {session.lastActive}</p>
          </div>
        </div>
        <SessionActions session={session} />
      </div>
    </SettingsCard>
  );
}
