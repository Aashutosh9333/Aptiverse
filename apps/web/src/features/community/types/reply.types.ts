import type { Author } from "../shared/types/community.types";
export interface Reply {
  id: string; parentId: string; author: Author; ago: string; createdAt: string;
  upvotes: number; myVote: 1 | -1 | 0;
  body: string; children: Reply[]; removed?: boolean; edited?: boolean;
}
export interface FlatReply extends Omit<Reply, "children"> { depth: number; }
