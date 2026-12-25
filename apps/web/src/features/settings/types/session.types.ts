export interface DeviceSession {
  id: string; device: string; browser: string; location: string; ip: string;
  lastActive: string; current: boolean;
}
export type SecurityEventKind = "sign-in" | "password" | "two-factor" | "session" | "email" | "export" | "account";
export interface SecurityEvent { id: string; kind: SecurityEventKind; title: string; detail: string; at: string }
