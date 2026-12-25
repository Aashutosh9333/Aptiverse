"use client";
import { useState } from "react";
import { Avatar, Btn, Input, SettingsCard } from "../components/SettingsCard";
import { SettingsSection } from "../components/SettingsSection";
import { usePrivacyPreferences } from "../hooks/usePrivacyPreferences";
import { useSettingsStore } from "../store/settings-ui.store";
export function BlockedUsers() {
  const { blocked, unblock } = usePrivacyPreferences();
  const loadBlocked = useSettingsStore((s) => s.loadBlocked);
  const [q, setQ] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  return (
    <SettingsSection title="Blocked Users" desc="Blocked users cannot message you. Unblocking does not restore old conversations or invitations.">
      <SettingsCard>
        <div className="mb-3 flex gap-2">
          <Input aria-label="Search blocked users" placeholder="Search blocked users" value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadBlocked(q || undefined)} />
          <Btn onClick={() => loadBlocked(q || undefined)}>Search</Btn>
        </div>
        {blocked.length === 0 ? <p className="text-sm text-muted">No blocked users found.</p> : (
          <ul className="divide-y divide-border">
            {blocked.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3"><Avatar name={b.name} size={40} />
                  <div><p className="text-sm font-semibold text-ink">{b.name} <span className="font-normal text-muted">{b.handle}</span></p>
                  <p className="text-xs text-muted">Blocked {b.blockedAt}</p></div></div>
                {confirmId === b.id ? (
                  <div className="flex gap-2">
                    <Btn onClick={() => setConfirmId(null)}>Cancel</Btn>
                    <Btn variant="primary" onClick={async () => { await unblock(b.id); setConfirmId(null); }}>Confirm Unblock</Btn>
                  </div>
                ) : <Btn onClick={() => setConfirmId(b.id)}>Unblock</Btn>}
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>
    </SettingsSection>
  );
}
