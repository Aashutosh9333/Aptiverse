"use client";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { Btn, DialogShell, Field, Input } from "../components/ops-ui";
import { adminErrorMessage, setRecentPassword } from "../services/admin.api";
import { useOperationsStore } from "../store/operations-ui.store";

/** Real recent-auth gate: password verified server-side (Better Auth). */
export function RecentAuthForm({ onVerified }: { onVerified: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const markRecentAuth = useOperationsStore((s) => s.markRecentAuth);
  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-[10px] bg-pill px-3 py-2 text-sm text-primary-strong">
        <ShieldCheck size={16} className="mt-0.5 shrink-0" />
        Sensitive operations need recent authentication. Your password is verified
        by the server and held only in memory for this action.
      </p>
      <Field label="Confirm your password" error={error}>
        <Input type="password" value={password} autoComplete="current-password"
          onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
      </Field>
      <Btn variant="primary" className="w-full" disabled={busy || !password} onClick={async () => {
        setBusy(true); setError("");
        try {
          await api("/api/v1/admin/reauth", {
            method: "POST", body: JSON.stringify({ currentPassword: password }),
          });
          setRecentPassword(password);
          markRecentAuth();
          onVerified();
        } catch (err) {
          setError(adminErrorMessage(err));
        } finally { setBusy(false); }
      }}>{busy ? "Verifying…" : "Verify identity"}</Btn>
    </div>
  );
}

export function RecentAuthenticationDialog() {
  const open = useOperationsStore((s) => s.recentAuthOpen);
  const setOpen = useOperationsStore((s) => s.setRecentAuthOpen);
  const setToast = useOperationsStore((s) => s.setToast);
  if (!open) return null;
  return (
    <DialogShell title="Confirm it's you" desc="Reauthenticate to unlock sensitive actions for 10 minutes." onClose={() => setOpen(false)}>
      <RecentAuthForm onVerified={() => { setOpen(false); setToast("Identity verified for 10 minutes."); }} />
    </DialogShell>
  );
}
