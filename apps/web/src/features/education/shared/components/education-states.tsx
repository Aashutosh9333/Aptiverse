"use client";
// Shared B14 states for P37/P38: demo-preview banner (guests only),
// sign-in prompt (401), permission-denied (403, tenant data purged),
// and honest gated notices for surfaces without a live contract.
import Link from "next/link";
import { Btn, Card, DialogShell, EmptyState } from "./education-ui";

export function DemoPreviewBanner() {
  return (
    <div role="note" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning bg-warning-soft px-4 py-3 text-sm text-warning-strong">
      <p><strong>Demo preview — sample data, sign in for your institution.</strong>{" "}
        Everything below is fictional and changes are not saved.</p>
      <Link href="/home" className="shrink-0 font-semibold underline underline-offset-2">
        Sign in from the Account panel
      </Link>
    </div>
  );
}

export function EducationSignInPrompt({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <DialogShell title="Sign in to continue" onClose={onClose}>
      <p className="text-sm leading-relaxed text-muted">
        Your institution workspace needs an account. Sign in from the{" "}
        <strong className="text-ink">Account</strong> panel in the top bar,
        then open your institution again. Guests can browse the labelled
        demo preview, but no changes are saved there.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <Btn onClick={onClose}>Browse demo preview</Btn>
        <Btn variant="primary" onClick={onClose}>Got it</Btn>
      </div>
    </DialogShell>
  );
}

export function PermissionDeniedState({ what = "this institution" }: { what?: string }) {
  return (
    <Card className="text-center">
      <h2 className="font-display text-lg font-bold text-ink">Permission denied</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted">
        You are not a member of {what}, or your membership was removed.
        Cached data for it has been cleared. Ask an institution
        administrator for an invitation if you should have access.
      </p>
      <Link href="/home"><Btn variant="primary" className="mt-4">Back to your workspace</Btn></Link>
    </Card>
  );
}

export function LiveGatedNotice({ title, detail }: { title: string; detail: string }) {
  return <EmptyState title={title} detail={detail} />;
}
