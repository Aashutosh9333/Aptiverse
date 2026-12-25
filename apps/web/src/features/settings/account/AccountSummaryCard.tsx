"use client";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Avatar, Badge, Btn, SettingsCard } from "../components/SettingsCard";
import { useAccountProfile } from "../hooks/useAccountProfile";
import { useAuthenticationMethods } from "../hooks/useAuthenticationMethods";
import { useActiveSessions } from "../hooks/useActiveSessions";
import { useSettingsStore } from "../store/settings-ui.store";

export function AccountSummaryCard() {
  const { profile, avatarUrl } = useAccountProfile();
  const summary = useSettingsStore((s) => s.summary);
  const memberships = useSettingsStore((s) => s.memberships);
  return (
    <SettingsCard title="Your Account">
      <div className="flex items-center gap-3">
        <Avatar name={`${profile.firstName} ${profile.lastName}`} url={avatarUrl} size={44} />
        <div><p className="font-display font-bold text-ink">{profile.firstName} {profile.lastName}</p>
        <p className="text-sm text-muted">{summary.handle ? `@${summary.handle}` : "No username yet"}</p></div>
      </div>
      <dl className="mt-4 space-y-2 text-sm">
        {[["Account status", summary.status], ["Member since", summary.memberSince], ["Email status", summary.emailStatus]].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2"><dt className="text-muted">{k}</dt><dd className="font-medium text-ink">{v}</dd></div>
        ))}
      </dl>
      {summary.handle ? <Link href={`/p/${summary.handle}`} className="mt-4 block"><Btn className="w-full">View Profile</Btn></Link> : null}
      <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Organization memberships</p>
      <div className="flex flex-wrap gap-1.5">
        {memberships.length ? memberships.map((m) => <Badge key={m.id} tone="muted">{m.name}</Badge>)
          : <span className="text-sm text-muted">None</span>}
      </div>
    </SettingsCard>
  );
}

export function SecuritySummaryCard() {
  const { security } = useAuthenticationMethods();
  const { sessions } = useActiveSessions();
  const requireReauth = useSettingsStore((s) => s.requireReauth);
  const requestSection = useSettingsStore((s) => s.requestSection);
  const rows: [string, string, "cyan" | "pill" | "muted"][] = [
    ["Email verification", security.emailVerified ? "Complete" : "Not verified", security.emailVerified ? "cyan" : "pill"],
    ["Password configured", security.hasPassword ? "Complete" : "Not set", security.hasPassword ? "cyan" : "pill"],
    ["Two-factor auth", security.twoFactor ? "Enabled" : "Not enabled", security.twoFactor ? "cyan" : "pill"],
    ["Recovery codes", security.recoveryGenerated ? "Generated" : "Not generated", security.recoveryGenerated ? "cyan" : "muted"],
  ];
  return (
    <SettingsCard title="Account Security">
      <ShieldCheck className="mb-2 text-primary" size={20} />
      <dl className="space-y-2.5 text-sm">
        {rows.map(([k, v, tone]) => (
          <div key={k} className="flex items-center justify-between gap-2"><dt className="text-muted">{k}</dt><dd><Badge tone={tone}>{v}</Badge></dd></div>
        ))}
        <div className="flex justify-between"><dt className="text-muted">Active sessions</dt><dd className="font-semibold text-ink">{sessions.length}</dd></div>
      </dl>
      {!security.twoFactor ? (
        <>
          <p className="mt-4 rounded-xl bg-pill p-3 text-sm text-primary-strong">Protect your account with two-factor authentication.</p>
          <Btn variant="primary" className="mt-3 w-full" onClick={() => requireReauth("twoFactor")}>Enable Two-Factor Authentication</Btn>
        </>
      ) : null}
      <Btn className="mt-2 w-full" onClick={() => requestSection("sessions")}>Review Active Sessions</Btn>
    </SettingsCard>
  );
}

export function HelpCard() {
  return (
    <SettingsCard title="Need Help?">
      <p className="text-sm text-muted">Learn how to manage your account, protect your information and resolve security issues.</p>
      <ul className="mt-3 space-y-1.5 text-sm font-medium text-primary-strong">
        <li><Link href="/info/account-security">Account Security Guide ↗</Link></li>
        <li><Link href="/info/privacy">Privacy Policy ↗</Link></li>
        <li><Link href="/info/help">Contact Support ↗</Link></li>
      </ul>
    </SettingsCard>
  );
}
