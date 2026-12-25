import type { AuthMethod, SecurityState } from "../types/security.types";
import type { ConnectedAccount } from "../types/integration.types";
export function resolveAuthenticationMethods(security: SecurityState, connected: ConnectedAccount[], emailVerified: boolean): AuthMethod[] {
  const gh = connected.find((c) => c.provider === "GitHub");
  const google = connected.find((c) => c.provider === "Google");
  const oauth = (a: ConnectedAccount | undefined, name: string) =>
    a?.connected ? "Connected" : a?.configured ? "Not connected" : `${name} sign-in is not configured on this deployment`;
  return [
    { id: "email", label: "Email & password", detail: !security.hasPassword ? "No password set — you sign in another way" : emailVerified ? "Verified email sign-in" : "Email not verified", status: security.hasPassword && emailVerified ? "complete" : "not-enabled" },
    { id: "google", label: "Google", detail: oauth(google, "Google"), status: google?.connected ? "connected" : "not-connected" },
    { id: "github", label: "GitHub", detail: oauth(gh, "GitHub"), status: gh?.connected ? "connected" : "not-connected" },
    { id: "totp", label: "Two-factor (TOTP)", detail: security.twoFactor ? "Authenticator app enabled" : "Protect your account with an authenticator app", status: security.twoFactor ? "complete" : "not-enabled" },
    { id: "passkey", label: "Passkeys", detail: "Not available on this deployment yet", status: "not-enabled" },
    { id: "recovery", label: "Recovery codes", detail: security.twoFactor ? "Generated at setup — regenerate any time" : "Available after enabling two-factor", status: security.twoFactor ? "complete" : "not-generated" },
  ];
}
