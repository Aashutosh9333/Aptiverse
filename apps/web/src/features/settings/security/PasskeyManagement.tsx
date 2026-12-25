"use client";
import { Btn, SettingsCard } from "../components/SettingsCard";
export function PasskeyManagement() {
  return (
    <SettingsCard title="Passkeys" desc="Sign in with device biometrics (WebAuthn).">
      <p className="text-sm text-muted">Passkeys are not available on this deployment yet. Password, email code, Google and GitHub sign-in remain available.</p>
      <Btn variant="primary" className="mt-4" disabled>Add Passkey</Btn>
    </SettingsCard>
  );
}
