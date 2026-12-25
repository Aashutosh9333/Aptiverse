export interface ConnectedAccount { id: string; provider: string; handle: string | null; connected: boolean; configured: boolean; scopes: string[] }
export interface AuthorizedIntegration { id: string; name: string; detail: string; permissions: string[]; authorizedAt: string }
export interface WorkspaceMembership { id: string; name: string; role: string; members: number; personal: boolean; slug?: string }
export interface PendingInvitation { id: string; workspace: string; invitedBy: string; role: string; expires: string }
export interface BlockedUser { id: string; name: string; handle: string; blockedAt: string; reason: string }
export interface DataExport { id: string; requestedAt: string; status: "pending" | "processing" | "ready" | "failed" | "expired"; size: string; format: string }
