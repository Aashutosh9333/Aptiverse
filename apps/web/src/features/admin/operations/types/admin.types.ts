import type { Capability, PermissionLevel } from "./permissions.types";

export type AdminRoleId =
  | "SUPER_ADMIN" | "PLATFORM_ADMIN" | "MODERATOR" | "SUPPORT_AGENT" | "AUDITOR";

export interface AdminRole {
  id: string;
  key: string;
  name: string;
  description: string;
  members: number;
  system: boolean;
  privileged?: boolean;
  version?: number;
  permissions?: string[];
}

export type PermissionMatrix = Record<string, Record<Capability, PermissionLevel>>;

export interface RoleAssignment {
  id: string;
  userId?: string;
  adminName: string;
  email: string;
  roleId: string;
  roleName?: string;
  scope: string;
  assignedAt: string;
  assignedBy: string;
  expiresAt?: string | null;
  revokedAt?: string | null;
  reason?: string;
}

export interface AdminActor {
  userId: string;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
  twoFactorEnabled: boolean;
}
