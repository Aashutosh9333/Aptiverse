/** Reporter identities are protected: only an alias is ever shown to moderators. */
export function redactReporterInformation(alias: string): string {
  return alias.replace(/[^A-Za-z ]/g, "").trim() || "Reporter";
}
export const REPORTER_PRIVACY_NOTE =
  "Reporter identity is protected. Moderators see an alias only; contact happens through a protected relay (P26 Inbox).";
