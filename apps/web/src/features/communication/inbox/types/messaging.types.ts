// B07 messaging DTOs — mirror apps/api/src/modules/messaging DTOs exactly.
export type ConversationType = "DIRECT" | "GROUP" | "PROJECT" | "REVIEW" | "RECRUITMENT" | "SUPPORT";
export type MessageType = "TEXT" | "IMAGE" | "FILE" | "LINK" | "SYSTEM";
export type ParticipantRole = "OWNER" | "ADMIN" | "MEMBER";
export type ParticipantStatus = "ACTIVE" | "LEFT" | "REMOVED";
export interface PresenceView { online: boolean; lastSeenAt: string | null }
export interface UserSummary { userId: string; name: string; handle: string | null; headline: string; avatarUrl: string | null }
export interface ConversationParticipant extends UserSummary {
  role: ParticipantRole; status: ParticipantStatus; joinedAt: string;
  presence: PresenceView | null; readUpToSequence: number; deliveredUpToSequence: number;
}
export interface ConversationContext { kind: string; title: string; subtitle: string; href: string | null; referenceId: string | null; status: string | null }
export interface Conversation {
  id: string; type: ConversationType; title: string; subtitle: string; description: string;
  avatarUrl: string | null; isDemo: boolean; demoLabel: string | null;
  createdAt: string; updatedAt: string; lastMessageAt: string | null; preview: string;
  lastMessageSenderId: string | null; lastSequence: number; unreadCount: number; participantCount: number;
  participants: ConversationParticipant[];
  me: { role: ParticipantRole; status: ParticipantStatus; archived: boolean; muted: boolean; mutedUntil: string | null; pinned: boolean; readUpToSequence: number; deliveredUpToSequence: number; visibleFromSequence: number };
  context?: ConversationContext | null; canSend: boolean;
  sendBlockedReason: { code: string; message: string } | null; blockedByMe: boolean; version: number;
}
export interface MessageAttachment { id: string; kind: string; mimeType: string; fileName: string; sizeBytes: number; width: number | null; height: number | null; downloadUrl: string }
export interface MessageReaction { emoji: string; count: number; byMe: boolean; userIds: string[] }
export interface Message {
  id: string; conversationId: string; sequence: number; clientMessageId: string | null;
  sender: { userId: string; name: string; handle: string | null; avatarUrl: string | null } | null;
  senderId: string | null; type: MessageType; body: string; linkUrl: string | null;
  replyTo: { id: string; senderId: string | null; senderName: string; preview: string; deleted: boolean } | null;
  attachments: MessageAttachment[]; reactions: MessageReaction[];
  editedAt: string | null; editCount: number; deleted: boolean; deletionScope: string | null;
  systemEvent: string | null; systemMeta: unknown; systemText: string | null; senderBlockedByMe: boolean;
  receipts: { deliveredCount: number; readCount: number; othersCount: number } | null;
  createdAt: string; clientStatus?: "pending" | "failed"; clientError?: string;
}
export interface Invitation { id: string; kind: string; from: UserSummary; conversationId: string | null; conversationTitle: string | null; conversationType: string | null; preview: string; createdAt: string; expiresAt: string }
export interface SearchHit { messageId: string; conversationId: string; conversationTitle: string; conversationType: string; sender: UserSummary | null; type: string; snippet: string; fileName: string | null; sequence: number; createdAt: string; href: string }
export interface UserSearchItem extends UserSummary { allowContact: boolean }
export type Audience = "everyone" | "connections" | "nobody";
export interface MessagingPreferences { directMessages: Audience; recruiterMessages: Audience; groupInvitations: Audience; messageRequests: boolean; presenceVisibility: Audience; readReceipts: boolean; typingIndicators: boolean; messageNotifications: boolean }
export interface BlockItem { user: UserSummary; createdAt: string }
export type InboxFilter = "all" | "unread" | "pinned" | "archived" | "requests";
export const CATEGORY_BY_TYPE: Record<ConversationType, string> = { DIRECT: "Direct Message", GROUP: "Group", PROJECT: "Projects", REVIEW: "Engineering Review", RECRUITMENT: "Career & Hiring", SUPPORT: "Support" };
export const CATEGORY_TONE: Record<string, string> = { "Career & Hiring": "bg-pill text-primary-strong", "Engineering Review": "bg-pill text-accent-purple", "Direct Message": "bg-success-soft text-success-strong", Projects: "bg-warning-soft text-warning-strong", Group: "bg-surface-subtle text-muted", Support: "bg-surface-subtle text-muted" };
export function isGroupLike(c: Conversation): boolean { return c.type !== "DIRECT" }
export function otherParticipant(c: Conversation, meId: string): ConversationParticipant | undefined {
  return c.participants.find((p) => p.userId !== meId && p.status === "ACTIVE") ?? c.participants.find((p) => p.userId !== meId);
}
