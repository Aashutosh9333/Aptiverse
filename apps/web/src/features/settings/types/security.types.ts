export interface AuthMethod { id: string; label: string; detail: string; status: "complete" | "not-enabled" | "not-generated" | "connected" | "not-connected" }
export interface Passkey { id: string; label: string; createdAt: string; lastUsed: string }
export interface SecurityState { twoFactor: boolean; recoveryGenerated: boolean; passkeys: Passkey[]; hasPassword: boolean; emailVerified: boolean }
export interface SecurityRecommendation { id: string; title: string; detail: string; actionLabel: string; target: string }
