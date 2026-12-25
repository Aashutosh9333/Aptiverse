export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  actorRole: string;
  action: string;
  target: string;
  detail: string;
  ip: string;
  outcome: "success" | "denied" | "failed";
}

export type SecuritySeverity = "critical" | "high" | "medium" | "low";
export interface SecurityEvent {
  id: string;
  at: string;
  type: string;
  severity: SecuritySeverity;
  subject: string;
  detail: string;
  ip: string;
  userId?: string;
  status: "open" | "acknowledged" | "resolved";
}
