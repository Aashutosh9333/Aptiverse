import type { FlatReply, Reply } from "../types/reply.types";
export function flattenReplyTree(replies: Reply[], depth = 0): FlatReply[] {
  return replies.flatMap((r) => [{ ...r, depth }, ...flattenReplyTree(r.children, depth + 1)]);
}
export function countReplies(replies: Reply[]): number {
  return replies.reduce((sum, r) => sum + 1 + countReplies(r.children), 0);
}
