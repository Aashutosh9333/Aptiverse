"use client";
import Link from "next/link";
import { CircleHelp, User } from "lucide-react";
import { Btn } from "./SettingsCard";
import { SettingsSearch } from "./SettingsSearch";
import { useSettingsStore } from "../store/settings-ui.store";
export function SettingsHeader({ query, onQuery }: { query: string; onQuery: (q: string) => void }) {
  const handle = useSettingsStore((s) => s.summary.handle);
  return (
    <header className="mb-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Settings</h1>
          <p className="mt-1 text-sm text-muted">Manage your account, personalize your workspace and keep your Aptiverse experience secure.</p>
        </div>
        <div className="flex gap-2">
          {handle ? <Link href={`/p/${handle}`}><Btn><User size={16} /> View My Profile</Btn></Link> : null}
          <Link href="/info/help"><Btn><CircleHelp size={16} /> Help &amp; Support</Btn></Link>
        </div>
      </div>
      <div className="mt-4 max-w-md"><SettingsSearch value={query} onChange={onQuery} /></div>
      <p className="mt-3 text-xs text-muted">Your real account settings. Security changes are confirmed by the server.</p>
    </header>
  );
}
