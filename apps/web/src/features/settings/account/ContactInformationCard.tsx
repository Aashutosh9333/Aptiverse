"use client";
import { BadgeCheck } from "lucide-react";
import { Badge, Btn, SettingsCard } from "../components/SettingsCard";
import { useAccountProfile } from "../hooks/useAccountProfile";
import { useSettingsStore } from "../store/settings-ui.store";
import { settingsApi } from "../services/settings.api";
export function ContactInformationCard() {
  const { email } = useAccountProfile();
  const security = useSettingsStore((s) => s.security);
  const requireReauth = useSettingsStore((s) => s.requireReauth);
  const setToast = useSettingsStore((s) => s.setToast);
  const resend = async () => {
    try { await settingsApi.resendVerification(); setToast("Verification email sent."); }
    catch (e) { setToast(e instanceof Error ? e.message : "Could not send verification email."); }
  };
  return (
    <SettingsCard title="Contact Information">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-ink">Primary Email
            {security.emailVerified
              ? <Badge tone="cyan"><BadgeCheck size={12} /> Verified Email</Badge>
              : <Badge tone="warning">Not verified</Badge>}</p>
          <p className="mt-0.5 text-sm text-muted">{email}</p>
        </div>
        <div className="flex gap-2">
          {!security.emailVerified ? <Btn onClick={resend}>Resend Verification</Btn> : null}
          <Btn onClick={() => requireReauth("changeEmail")}>Change Email</Btn>
        </div>
      </div>
      <div className="mt-5 border-t border-border pt-4">
        <p className="text-sm font-medium text-ink">Phone Number</p>
        <p className="mt-0.5 text-sm text-muted">Phone sign-in is not available on this deployment yet.</p>
        <Btn className="mt-3" disabled>Add Phone Number</Btn>
      </div>
    </SettingsCard>
  );
}
