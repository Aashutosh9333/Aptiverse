import type { ThreadPermissions } from "../services/community.api";
export interface ContributionPermissions {
  canAnswer: boolean; canReply: boolean; canAccept: boolean;
  canEditOwn: boolean; canModerate: boolean;
}
/** Server permissions (thread.permissions) are authoritative; locked or
 *  removed threads and guests cannot contribute. */
export function resolveContributionPermissions(opts: {
  permissions: ThreadPermissions; locked: boolean; removed: boolean;
  mode: string; signedIn: boolean;
}): ContributionPermissions {
  const open = !opts.locked && !opts.removed && opts.signedIn;
  return {
    canAnswer: open, canReply: open,
    canAccept: open && opts.permissions.canAccept && opts.mode === "question",
    canEditOwn: open, canModerate: opts.permissions.canModerate,
  };
}
