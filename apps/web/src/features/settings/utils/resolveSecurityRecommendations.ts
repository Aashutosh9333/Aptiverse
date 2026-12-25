import type { SecurityRecommendation, SecurityState } from "../types/security.types";
// Concrete next actions only — deliberately no arbitrary "security score".
export function resolveSecurityRecommendations(security: SecurityState, sessionCount: number): SecurityRecommendation[] {
  const recs: SecurityRecommendation[] = [];
  if (!security.emailVerified) recs.push({ id: "verify", title: "Verify your email", detail: "A verified email is required for password reset and account recovery.", actionLabel: "Verify email", target: "account" });
  if (!security.hasPassword) recs.push({ id: "password", title: "Set a password", detail: "Add a password so you can sign in even if a connected account is unavailable.", actionLabel: "Set password", target: "changePassword" });
  if (!security.twoFactor) recs.push({ id: "2fa", title: "Enable two-factor authentication", detail: "Add an authenticator app so a stolen password alone cannot sign in.", actionLabel: "Enable 2FA", target: "twoFactor" });
  if (sessionCount > 1) recs.push({ id: "sessions", title: "Review active sessions", detail: `${sessionCount} devices are signed in. Revoke any you do not recognise.`, actionLabel: "Review sessions", target: "sessions" });
  return recs;
}
