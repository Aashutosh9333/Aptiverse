"use client";
import Link from "next/link";
import { AlertTriangle, Lock, SearchX } from "lucide-react";
import { ApiError } from "@/lib/api";
import { Btn, Card } from "../../shared/components/community-ui";
import { useThreadData } from "../../hooks/useCommunity";
import { useCommunityStore } from "../../store/community-ui.store";
export function DiscussionErrorState() {
  const { error, refetch } = useThreadData();
  const set = useCommunityStore((s) => s.set);
  const status = error instanceof ApiError ? error.status : 0;
  const notFound = status === 404;
  const denied = status === 401 || status === 403;
  const Icon = notFound ? SearchX : denied ? Lock : AlertTriangle;
  return (
    <Card className="text-center">
      <Icon className="mx-auto text-error" aria-hidden />
      <h3 className="mt-2 font-display text-base font-bold text-ink">
        {notFound ? "Discussion not found"
          : denied ? "You do not have access to this discussion"
          : "Could not load this discussion"}
      </h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted">
        {notFound
          ? "It may have been removed, or the link is incorrect. Published discussions are listed in the community feed."
          : denied
            ? "This discussion may be a draft, restricted, or require sign-in. Signing in may restore access."
            : "The community service did not respond. Please retry."}
      </p>
      <div className="mt-4 flex justify-center gap-2">
        {denied ? (
          <Btn variant="primary" onClick={() => set({ signInPrompt: true })}>Sign in</Btn>
        ) : !notFound ? (
          <Btn variant="primary" onClick={() => void refetch()}>Retry</Btn>
        ) : null}
        <Link href="/community"
          className="inline-flex items-center rounded-[10px] border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle">
          Back to Community
        </Link>
      </div>
    </Card>
  );
}
