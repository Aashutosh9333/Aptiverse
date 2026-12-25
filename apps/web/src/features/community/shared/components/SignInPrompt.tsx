"use client";
import { Btn, DialogShell } from "./community-ui";

/** Shown when a guest (or expired session) tries a participation action.
 *  Reading published community content never requires sign-in. */
export function SignInPrompt({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <DialogShell title="Sign in to participate" onClose={onClose}>
      <p className="text-sm leading-relaxed text-muted">
        You can read published discussions as a guest. Voting, bookmarking,
        answering, following topics and starting discussions need an account —
        sign in from the <strong className="text-ink">Account</strong> panel in
        the top bar, then try again.
      </p>
      <div className="mt-5 flex justify-end">
        <Btn variant="primary" onClick={onClose}>Got it</Btn>
      </div>
    </DialogShell>
  );
}

/**
 * Community reputation (B12) is its own indicator. It is NOT learning
 * progress (B01), NOT verified skill evidence (B03) and NOT the
 * professional portfolio (B04) — always label it distinctly.
 */
export function CommunityReputationNote({ value }: { value?: number }) {
  return (
    <p className="text-xs leading-relaxed text-muted">
      <span className="font-semibold text-ink">
        Community reputation{value !== undefined ? `: ${value}` : ""}
      </span>{" "}
      — earned in discussions only (+2 per upvote received, −1 per downvote,
      +10 for an accepted answer; reversals undo it; creating or answering
      earns 0). Separate from learning progress, verified skill evidence and
      your portfolio.
    </p>
  );
}
