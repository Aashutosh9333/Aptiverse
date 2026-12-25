import type { SecurityEvent } from "../types/session.types";
const LABELS: Record<SecurityEvent["kind"], string> = {
  "sign-in": "Sign-in", password: "Password", "two-factor": "Two-factor", session: "Session",
  email: "Email", export: "Data export", account: "Account",
};
export function formatSecurityEvent(event: SecurityEvent): { label: string; tone: "primary" | "success" | "warning" | "error" } {
  const tone = event.kind === "email" ? "success" : event.kind === "session" ? "warning" : "primary";
  return { label: LABELS[event.kind], tone };
}
