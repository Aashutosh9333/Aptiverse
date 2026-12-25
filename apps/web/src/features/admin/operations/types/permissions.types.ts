// B10 authoritative permission matrix vocabulary (server-rendered truth;
// advisory UI gating only — the API enforces every permission).
export type Capability =
  | "Dashboard" | "Users" | "Privileged roles" | "Permissions"
  | "Organizations" | "Reports" | "Investigation" | "Content removal"
  | "Temporary suspension" | "Permanent suspension" | "Appeals"
  | "Configuration" | "Audit";

export type PermissionLevel =
  | "Full" | "Limited" | "Read" | "Authorized" | "Approval" | "None";

export const CAPABILITIES: Capability[] = [
  "Dashboard", "Users", "Privileged roles", "Permissions", "Organizations",
  "Reports", "Investigation", "Content removal", "Temporary suspension",
  "Permanent suspension", "Appeals", "Configuration", "Audit",
];

const RANK: Record<PermissionLevel, number> = {
  Full: 5, Approval: 4, Authorized: 3, Limited: 2, Read: 1, None: 0,
};
export function permissionRank(level: PermissionLevel): number {
  return RANK[level] ?? 0;
}
