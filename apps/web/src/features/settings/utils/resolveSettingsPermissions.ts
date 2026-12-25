export interface SettingsPermissions {
  canEditProfile: boolean; canManageSecurity: boolean; canManageIntegrations: boolean;
  canDeleteAccount: boolean; requiresReauth: string[];
}
// Personal settings are owner-only; sensitive operations additionally require
// recent authentication. The server enforces this — UI gating is advisory.
export function resolveSettingsPermissions(role: "owner" | "member" | "guest"): SettingsPermissions {
  if (role === "guest") return { canEditProfile: true, canManageSecurity: false, canManageIntegrations: false, canDeleteAccount: false, requiresReauth: [] };
  return {
    canEditProfile: true, canManageSecurity: true, canManageIntegrations: true,
    canDeleteAccount: role === "owner",
    requiresReauth: ["changeEmail", "changePassword", "recovery", "disconnect", "deletion", "twoFactor"],
  };
}
